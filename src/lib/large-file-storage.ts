import {
  Bytes,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import {
  deleteObject,
  getDownloadURL,
  ref as storageRef,
  uploadBytesResumable,
  type UploadTask,
} from "firebase/storage";
import { db, storage } from "./firebase";
import { handleFirestoreError, OperationType } from "./firestore-service";

const PROFILE_FILES_COLLECTION = "profileFiles";
const CHUNK_BYTE_SIZE = 491_520; // 480 KiB per native Firestore Bytes chunk (< 512 KiB rule cap)
export const MAX_FIRESTORE_CHUNKS = 264; // ~126.6 MiB fallback cap
export const MAX_FIRESTORE_CHUNKED_BYTES = CHUNK_BYTE_SIZE * MAX_FIRESTORE_CHUNKS;
export const MAX_FIREBASE_STORAGE_BYTES = 2 * 1024 * 1024 * 1024; // 2 GiB via Cloud Storage

export type VaultFileCategory =
  | "audio_master"
  | "voice_stem"
  | "concert_film"
  | "stage_visual"
  | "score_document"
  | "play_script"
  | "other";

export type VaultStorageBackend = "firebase_storage" | "firestore_chunks";

export interface ProfileVaultFile {
  id: string;
  ownerId: string;
  fileName: string;
  category: VaultFileCategory;
  mimeType: string;
  byteLength: number;
  storageBackend: VaultStorageBackend;
  storagePath: string;
  downloadUrl: string;
  chunkCount: number;
  playKey: string;
  sceneId: string;
  description: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface VaultUploadProgress {
  bytesTransferred: number;
  totalBytes: number;
  percent: number;
  backend: VaultStorageBackend;
  stage: string;
}

const ALLOWED_MIME_REGEX =
  /^(audio\/(mpeg|mp3|wav|x-wav|ogg|flac|mp4|aac|webm|midi|x-midi)|video\/(mp4|webm|quicktime)|image\/(png|jpeg|jpg|webp)|application\/pdf|application\/octet-stream|text\/plain)$/;

const EXT_TO_MIME: Record<string, string> = {
  mp3: "audio/mpeg",
  wav: "audio/wav",
  ogg: "audio/ogg",
  flac: "audio/flac",
  m4a: "audio/mp4",
  aac: "audio/aac",
  mid: "audio/midi",
  midi: "audio/midi",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  pdf: "application/pdf",
  txt: "text/plain",
  md: "text/plain",
};

const BLOCKED_EXTENSIONS = new Set([
  "html",
  "htm",
  "svg",
  "js",
  "mjs",
  "cjs",
  "jsx",
  "tsx",
  "exe",
  "sh",
  "bat",
  "cmd",
  "php",
  "xml",
]);

function clampString(raw: unknown, maxLen: number): string {
  return String(raw ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .trim()
    .slice(0, maxLen);
}

function sanitizeIdPart(raw: string, maxLen: number): string {
  const cleaned = String(raw ?? "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, maxLen);
  return cleaned || "file";
}

export function sanitizeStorageFileName(fileName: string): string {
  const base = clampString(fileName, 180)
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^[._]+/, "");
  return base || "conservatory_asset.bin";
}

export function formatFileBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex++;
  }
  return `${value >= 100 || unitIndex === 0 ? Math.round(value) : value.toFixed(1)} ${units[unitIndex]}`;
}

export function resolveSafeVaultMime(fileName: string, rawType?: string): string | null {
  const extMatch = fileName.toLowerCase().match(/\.([a-z0-9]+)$/);
  const ext = extMatch ? extMatch[1] : "";
  if (ext && BLOCKED_EXTENSIONS.has(ext)) {
    return null;
  }

  const normalizedRaw = String(rawType ?? "")
    .split(";")[0]
    .trim()
    .toLowerCase();

  if (normalizedRaw && ALLOWED_MIME_REGEX.test(normalizedRaw)) {
    return normalizedRaw;
  }

  if (ext && EXT_TO_MIME[ext]) {
    return EXT_TO_MIME[ext];
  }

  return null;
}

export function inferVaultCategory(
  mimeType: string,
  fileName: string
): VaultFileCategory {
  const lowerMime = mimeType.toLowerCase();
  const lowerName = fileName.toLowerCase();
  if (lowerMime.startsWith("video/")) return "concert_film";
  if (lowerMime.startsWith("image/")) return "stage_visual";
  if (lowerMime === "audio/midi" || lowerMime === "audio/x-midi" || lowerMime === "application/pdf") {
    return "score_document";
  }
  if (lowerMime === "text/plain") return "play_script";
  if (lowerMime.startsWith("audio/")) {
    if (lowerName.includes("voice") || lowerName.includes("cast") || lowerName.includes("dialogue")) {
      return "voice_stem";
    }
    return "audio_master";
  }
  return "other";
}

export function makeProfileFileId(
  ownerId: string,
  fileName: string,
  deterministicKey?: string
): string {
  const cleanOwner = sanitizeIdPart(ownerId, 48);
  const slug = sanitizeIdPart(
    deterministicKey || `${fileName.replace(/\.[^.]+$/, "")}_${Date.now().toString(36)}`,
    64
  );
  return `file_${cleanOwner}_${slug}`.slice(0, 128);
}

export function isTrustedCloudStorageUrl(url: string): boolean {
  return /^https:\/\/(firebasestorage\.googleapis\.com|storage\.googleapis\.com)\//.test(
    url
  );
}

// Track whether Firebase Cloud Storage bucket responded as unavailable in this session
// so subsequent batch uploads skip the initial connection timeout cleanly.
let storageBucketUnavailableInSession = false;

export function resetStorageBucketProbe(): void {
  storageBucketUnavailableInSession = false;
}

async function tryUploadToFirebaseStorage(args: {
  ownerId: string;
  fileId: string;
  safeFileName: string;
  blob: Blob;
  mimeType: string;
  signal?: AbortSignal;
  onProgress?: (p: VaultUploadProgress) => void;
}): Promise<{ storagePath: string; downloadUrl: string } | null> {
  if (storageBucketUnavailableInSession) return null;

  const storagePath = `users/${args.ownerId}/vault/${args.fileId}/${args.safeFileName}`;
  const objectRef = storageRef(storage, storagePath);

  return new Promise((resolve, reject) => {
    let settled = false;
    let task: UploadTask;

    try {
      task = uploadBytesResumable(objectRef, args.blob, {
        contentType: args.mimeType,
      });
    } catch {
      storageBucketUnavailableInSession = true;
      resolve(null);
      return;
    }

    let madeProgress = false;
    // If Firebase Storage bucket isn't enabled or CORS blocks preflight, abort cleanly within 7s
    const stallTimer = window.setTimeout(() => {
      if (!madeProgress && !settled) {
        settled = true;
        storageBucketUnavailableInSession = true;
        try {
          task.cancel();
        } catch {
          // ignore
        }
        resolve(null);
      }
    }, 7000);

    const onAbort = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(stallTimer);
        try {
          task.cancel();
        } catch {
          // ignore
        }
        reject(new Error("Upload cancelled."));
      }
    };

    if (args.signal) {
      if (args.signal.aborted) {
        onAbort();
        return;
      }
      args.signal.addEventListener("abort", onAbort, { once: true });
    }

    const cleanup = () => {
      window.clearTimeout(stallTimer);
      args.signal?.removeEventListener("abort", onAbort);
    };

    task.on(
      "state_changed",
      (snap) => {
        if (snap.bytesTransferred > 0) {
          madeProgress = true;
          window.clearTimeout(stallTimer);
        }
        const percent =
          snap.totalBytes > 0
            ? Math.min(99, Math.round((snap.bytesTransferred / snap.totalBytes) * 100))
            : 0;
        args.onProgress?.({
          bytesTransferred: snap.bytesTransferred,
          totalBytes: snap.totalBytes || args.blob.size,
          percent,
          backend: "firebase_storage",
          stage: `Uploading to Cloud Storage (${percent}%)…`,
        });
      },
      (error) => {
        if (settled) return;
        settled = true;
        cleanup();
        const code = (error as { code?: string })?.code || "";
        if (code === "storage/canceled") {
          reject(new Error("Upload cancelled."));
          return;
        }
        // Bucket not initialized, rules not deployed, or CORS rejected -> fall back cleanly
        if (
          code === "storage/unauthorized" ||
          code === "storage/bucket-not-found" ||
          code === "storage/project-not-found" ||
          code === "storage/unknown" ||
          code === "storage/retry-limit-exceeded" ||
          code === "storage/unauthenticated"
        ) {
          storageBucketUnavailableInSession = true;
          resolve(null);
          return;
        }
        resolve(null);
      },
      () => {
        if (settled) return;
        settled = true;
        cleanup();
        void getDownloadURL(task.snapshot.ref)
          .then((downloadUrl) => {
            args.onProgress?.({
              bytesTransferred: args.blob.size,
              totalBytes: args.blob.size,
              percent: 100,
              backend: "firebase_storage",
              stage: "Finalizing Cloud Storage metadata…",
            });
            resolve({ storagePath, downloadUrl });
          })
          .catch(() => {
            resolve(null);
          });
      }
    );
  });
}

/**
 * Uploads a large file to the signed-in user's Cloud Profile Vault.
 * Uses Firebase Cloud Storage resumable uploads (up to 500 MB) as primary,
 * and seamlessly falls back to high-capacity Firestore native Bytes chunks
 * (up to 64 MB) if the Cloud Storage bucket is not yet enabled.
 */
export async function uploadLargeProfileFile(args: {
  ownerId: string;
  file: Blob;
  fileName: string;
  mimeType?: string;
  category?: VaultFileCategory;
  playKey?: string;
  sceneId?: string;
  description?: string;
  deterministicKey?: string;
  signal?: AbortSignal;
  onProgress?: (progress: VaultUploadProgress) => void;
}): Promise<ProfileVaultFile> {
  if (!args.ownerId) {
    throw new Error("Sign in with Google to save files to your profile vault.");
  }

  const safeDisplayName = clampString(args.fileName, 200) || "Untitled Asset";
  const mimeType = resolveSafeVaultMime(
    safeDisplayName,
    args.mimeType || args.file.type
  );
  if (!mimeType) {
    throw new Error(
      "Unsupported or restricted file type. Supported formats: MP3, WAV, FLAC, OGG, M4A, MP4, WebM, MOV, PNG, JPG, WebP, PDF, MIDI, and TXT."
    );
  }

  const totalBytes = args.file.size;
  if (totalBytes <= 0) {
    throw new Error("Cannot upload an empty file.");
  }
  if (totalBytes > MAX_FIREBASE_STORAGE_BYTES) {
    throw new Error(
      `File exceeds the 500 MB per-file cloud storage limit (${formatFileBytes(totalBytes)}).`
    );
  }

  const category = args.category || inferVaultCategory(mimeType, safeDisplayName);
  const fileId = makeProfileFileId(
    args.ownerId,
    safeDisplayName,
    args.deterministicKey
  );
  const safeStorageFileName = sanitizeStorageFileName(safeDisplayName);
  const filePath = `${PROFILE_FILES_COLLECTION}/${fileId}`;
  const fileRef = doc(db, PROFILE_FILES_COLLECTION, fileId);

  args.onProgress?.({
    bytesTransferred: 0,
    totalBytes,
    percent: 1,
    backend: storageBucketUnavailableInSession
      ? "firestore_chunks"
      : "firebase_storage",
    stage: "Preparing cloud upload…",
  });

  // 1. Primary path: Firebase Cloud Storage resumable upload (up to 500 MB)
  const storageResult = await tryUploadToFirebaseStorage({
    ownerId: args.ownerId,
    fileId,
    safeFileName: safeStorageFileName,
    blob: args.file,
    mimeType,
    signal: args.signal,
    onProgress: args.onProgress,
  });

  if (args.signal?.aborted) {
    throw new Error("Upload cancelled.");
  }

  const baseMeta = {
    ownerId: args.ownerId,
    fileName: safeDisplayName,
    category,
    mimeType,
    byteLength: totalBytes,
    playKey: clampString(args.playKey, 128),
    sceneId: clampString(args.sceneId, 128),
    description: clampString(args.description, 500),
  };

  if (storageResult) {
    try {
      const existing = await getDoc(fileRef);
      const recordFields = {
        ...baseMeta,
        storageBackend: "firebase_storage" as const,
        storagePath: storageResult.storagePath,
        downloadUrl: storageResult.downloadUrl,
        chunkCount: 0,
      };
      if (existing.exists()) {
        await updateDoc(fileRef, {
          fileName: recordFields.fileName,
          category: recordFields.category,
          mimeType: recordFields.mimeType,
          byteLength: recordFields.byteLength,
          storageBackend: recordFields.storageBackend,
          storagePath: recordFields.storagePath,
          downloadUrl: recordFields.downloadUrl,
          chunkCount: 0,
          playKey: recordFields.playKey,
          sceneId: recordFields.sceneId,
          description: recordFields.description,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(fileRef, {
          ...recordFields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const nowIso = new Date().toISOString();
      return {
        id: fileId,
        ...recordFields,
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, filePath);
    }
  }

  // 2. Seamless Fallback: High-Capacity Firestore Chunked Binary Storage (up to 64 MB)
  if (totalBytes > MAX_FIRESTORE_CHUNKED_BYTES) {
    throw new Error(
      `This file is ${formatFileBytes(totalBytes)}. Files over ${formatFileBytes(
        MAX_FIRESTORE_CHUNKED_BYTES
      )} require activating Firebase Cloud Storage in your Firebase Console (bucket: gen-lang-client-0489483215.firebasestorage.app) and deploying storage.rules.`
    );
  }

  const arrayBuffer = await args.file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  const chunkCount = Math.ceil(bytes.length / CHUNK_BYTE_SIZE);
  if (chunkCount < 1 || chunkCount > MAX_FIRESTORE_CHUNKS) {
    throw new Error("File exceeds chunked cloud storage bounds.");
  }

  const chunkMetaFields = {
    ...baseMeta,
    storageBackend: "firestore_chunks" as const,
    storagePath: "",
    downloadUrl: "",
    chunkCount,
  };

  let prevChunkCount = 0;
  try {
    const existing = await getDoc(fileRef);
    if (existing.exists()) {
      const prev = existing.data();
      prevChunkCount = typeof prev.chunkCount === "number" ? prev.chunkCount : 0;
      await updateDoc(fileRef, {
        fileName: chunkMetaFields.fileName,
        category: chunkMetaFields.category,
        mimeType: chunkMetaFields.mimeType,
        byteLength: chunkMetaFields.byteLength,
        storageBackend: chunkMetaFields.storageBackend,
        storagePath: "",
        downloadUrl: "",
        chunkCount,
        playKey: chunkMetaFields.playKey,
        sceneId: chunkMetaFields.sceneId,
        description: chunkMetaFields.description,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(fileRef, {
        ...chunkMetaFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, filePath);
  }

  // Stream chunks in small parallel batches of 2 for smooth throughput without overloading quotas
  let uploadedBytes = 0;
  for (let i = 0; i < chunkCount; i += 2) {
    if (args.signal?.aborted) {
      throw new Error("Upload cancelled.");
    }
    const batchIndices = i + 1 < chunkCount ? [i, i + 1] : [i];
    await Promise.all(
      batchIndices.map(async (chunkIndex) => {
        const start = chunkIndex * CHUNK_BYTE_SIZE;
        const slice = bytes.subarray(
          start,
          Math.min(bytes.length, start + CHUNK_BYTE_SIZE)
        );
        const chunkRef = doc(
          db,
          PROFILE_FILES_COLLECTION,
          fileId,
          "chunks",
          String(chunkIndex)
        );
        try {
          await setDoc(chunkRef, {
            ownerId: args.ownerId,
            index: chunkIndex,
            payload: Bytes.fromUint8Array(slice),
            updatedAt: serverTimestamp(),
          });
          uploadedBytes += slice.length;
          const percent = Math.min(
            99,
            Math.round((uploadedBytes / bytes.length) * 100)
          );
          args.onProgress?.({
            bytesTransferred: uploadedBytes,
            totalBytes: bytes.length,
            percent,
            backend: "firestore_chunks",
            stage: `Saving cloud chunk ${Math.min(chunkCount, chunkIndex + 1)} of ${chunkCount} (${percent}%)…`,
          });
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.WRITE,
            `${filePath}/chunks/${chunkIndex}`
          );
        }
      })
    );
  }

  for (let i = chunkCount; i < prevChunkCount; i++) {
    try {
      await deleteDoc(
        doc(db, PROFILE_FILES_COLLECTION, fileId, "chunks", String(i))
      );
    } catch {
      // ignore stale cleanup
    }
  }

  args.onProgress?.({
    bytesTransferred: bytes.length,
    totalBytes: bytes.length,
    percent: 100,
    backend: "firestore_chunks",
    stage: "Saved to Cloud Profile Vault.",
  });

  const nowIso = new Date().toISOString();
  return {
    id: fileId,
    ...chunkMetaFields,
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };
}

export async function listProfileVaultFiles(
  ownerId: string
): Promise<ProfileVaultFile[]> {
  if (!ownerId) return [];
  try {
    const q = query(
      collection(db, PROFILE_FILES_COLLECTION),
      where("ownerId", "==", ownerId),
      limit(100)
    );
    const snap = await getDocs(q);
    const rows: ProfileVaultFile[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? ownerId),
        fileName: String(data.fileName ?? "Untitled"),
        category: (data.category as VaultFileCategory) || "other",
        mimeType: String(data.mimeType ?? "application/octet-stream"),
        byteLength: Number(data.byteLength ?? 0),
        storageBackend:
          data.storageBackend === "firebase_storage"
            ? "firebase_storage"
            : "firestore_chunks",
        storagePath: String(data.storagePath ?? ""),
        downloadUrl: String(data.downloadUrl ?? ""),
        chunkCount: Number(data.chunkCount ?? 0),
        playKey: String(data.playKey ?? ""),
        sceneId: String(data.sceneId ?? ""),
        description: String(data.description ?? ""),
        createdAtIso: data.createdAt?.toDate?.()?.toISOString?.(),
        updatedAtIso: data.updatedAt?.toDate?.()?.toISOString?.(),
      };
    });
    rows.sort((a, b) =>
      String(b.updatedAtIso || "").localeCompare(String(a.updatedAtIso || ""))
    );
    return rows;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, PROFILE_FILES_COLLECTION);
  }
}

export async function loadProfileVaultFileBlob(
  file: ProfileVaultFile,
  ownerId: string,
  onProgress?: (percent: number) => void
): Promise<Blob> {
  if (file.storageBackend === "firebase_storage") {
    let url = file.downloadUrl;
    if (!isTrustedCloudStorageUrl(url) && file.storagePath) {
      url = await getDownloadURL(storageRef(storage, file.storagePath));
    }
    if (!isTrustedCloudStorageUrl(url)) {
      throw new Error("Invalid cloud storage download URL.");
    }
    onProgress?.(20);
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Cloud Storage fetch failed (HTTP ${res.status}).`);
    }
    const blob = await res.blob();
    onProgress?.(100);
    return blob;
  }

  // Reassemble native Firestore Bytes chunks
  const chunksCol = collection(db, PROFILE_FILES_COLLECTION, file.id, "chunks");
  const q = query(
    chunksCol,
    where("ownerId", "==", ownerId),
    limit(MAX_FIRESTORE_CHUNKS)
  );
  onProgress?.(15);
  const snap = await getDocs(q);
  if (snap.empty) {
    throw new Error("File chunks could not be found in your cloud profile.");
  }

  const chunks: Array<{ index: number; bytes: Uint8Array }> = [];
  snap.forEach((docSnap) => {
    const d = docSnap.data();
    const payload = d.payload as Bytes | undefined;
    if (payload && typeof payload.toUint8Array === "function") {
      chunks.push({
        index: typeof d.index === "number" ? d.index : Number(docSnap.id) || 0,
        bytes: payload.toUint8Array(),
      });
    }
  });

  if (chunks.length < file.chunkCount) {
    throw new Error(
      `Incomplete cloud file (${chunks.length}/${file.chunkCount} chunks available).`
    );
  }

  chunks.sort((a, b) => a.index - b.index);
  onProgress?.(85);
  const totalLen = chunks.reduce((sum, c) => sum + c.bytes.length, 0);
  const merged = new Uint8Array(totalLen);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c.bytes, offset);
    offset += c.bytes.length;
  }
  onProgress?.(100);
  return new Blob([merged], { type: file.mimeType });
}

export async function resolveProfileFileMediaUrl(
  file: ProfileVaultFile,
  ownerId: string,
  onProgress?: (percent: number) => void
): Promise<{ url: string; shouldRevoke: boolean }> {
  if (
    file.storageBackend === "firebase_storage" &&
    isTrustedCloudStorageUrl(file.downloadUrl)
  ) {
    onProgress?.(100);
    return { url: file.downloadUrl, shouldRevoke: false };
  }
  const blob = await loadProfileVaultFileBlob(file, ownerId, onProgress);
  return { url: URL.createObjectURL(blob), shouldRevoke: true };
}

export async function downloadProfileVaultFile(
  file: ProfileVaultFile,
  ownerId: string,
  onProgress?: (percent: number) => void
): Promise<void> {
  const blob = await loadProfileVaultFileBlob(file, ownerId, onProgress);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function deleteProfileVaultFile(
  file: ProfileVaultFile,
  ownerId: string
): Promise<void> {
  if (!ownerId || file.ownerId !== ownerId) {
    throw new Error("Only the file owner can delete this cloud file.");
  }

  if (file.storageBackend === "firebase_storage" && file.storagePath) {
    try {
      await deleteObject(storageRef(storage, file.storagePath));
    } catch {
      // Continue deleting metadata doc even if object was already removed
    }
  } else if (file.chunkCount > 0) {
    const chunksCol = collection(
      db,
      PROFILE_FILES_COLLECTION,
      file.id,
      "chunks"
    );
    const q = query(
      chunksCol,
      where("ownerId", "==", ownerId),
      limit(MAX_FIRESTORE_CHUNKS)
    );
    try {
      const snap = await getDocs(q);
      await Promise.all(snap.docs.map((c) => deleteDoc(c.ref)));
    } catch {
      // Proceed to delete parent doc
    }
  }

  try {
    await deleteDoc(doc(db, PROFILE_FILES_COLLECTION, file.id));
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.DELETE,
      `${PROFILE_FILES_COLLECTION}/${file.id}`
    );
  }
}
