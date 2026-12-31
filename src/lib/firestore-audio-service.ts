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
import { db } from "./firebase";
import { handleFirestoreError, OperationType } from "./firestore-service";
import type {
  RenderedLyriaTrack,
  VoiceAuditionTrack,
} from "@/context/AppProviders";
import {
  SCENARIO_PRESETS,
  type AiComposedStavePayload,
  type LyriaModelId,
  type PerformanceLanguageId,
} from "./psychometric-calculus";
import {
  listAllCachedDefaultQuickStartItems,
  normalizePlayCacheKey,
} from "./studio-session-cache";

const RENDERED_AUDIO_COLLECTION = "renderedAudio";
const QUICK_START_SCORES_COLLECTION = "quickStartScores";
const CHUNK_BYTE_SIZE = 491_520; // 480 KiB per native Firestore Bytes chunk (< 512 KiB rule cap)
const MAX_CHUNKS = 264; // Up to ~126.6 MiB per recording
const MAX_TOTAL_BYTES = 134_217_728; // 128 MiB rule cap

export type CloudAudioKind = "music" | "voice";
export type CloudAudioMime =
  | "audio/mpeg"
  | "audio/mp3"
  | "audio/wav"
  | "audio/x-wav";

export interface CloudRenderedAudioMeta {
  id: string;
  ownerId: string;
  playKey: string;
  sceneId: string;
  kind: CloudAudioKind;
  mimeType: CloudAudioMime;
  byteLength: number;
  chunkCount: number;
  title: string;
  sceneTitle: string;
  model: string;
  language: string;
  voiceOffsetSec: number;
  isPublicHero: boolean;
  isSharedQuickStart: boolean;
  createdAtIso?: string;
  updatedAtIso?: string;
}

function sanitizeIdPart(raw: string, maxLen: number): string {
  const cleaned = String(raw ?? "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, maxLen);
  return cleaned || "item";
}

function normalizeMime(raw: string | undefined, kind: CloudAudioKind): CloudAudioMime {
  const lower = String(raw ?? "").toLowerCase();
  if (lower.includes("mpeg")) return "audio/mpeg";
  if (lower.includes("mp3")) return "audio/mp3";
  if (lower.includes("x-wav")) return "audio/x-wav";
  if (lower.includes("wav")) return "audio/wav";
  return kind === "voice" ? "audio/wav" : "audio/mpeg";
}

function clampString(raw: unknown, maxLen: number): string {
  return String(raw ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .trim()
    .slice(0, maxLen);
}

/**
 * Deterministic Firestore document ID prefixed with `aud_${ownerId}_`
 * matching `firestore.rules` ownership get-gate and <= 128 chars.
 */
export function makeRenderedAudioAssetId(
  ownerId: string,
  playKey: string,
  sceneId: string,
  kind: CloudAudioKind
): string {
  const cleanOwner = sanitizeIdPart(ownerId, 48);
  const cleanPlay = sanitizeIdPart(playKey, 28);
  const cleanScene = sanitizeIdPart(sceneId, 28);
  const suffix = kind === "voice" ? "v" : "m";
  return `aud_${cleanOwner}_${cleanPlay}_${cleanScene}_${suffix}`.slice(0, 128);
}

function decodeDataUrlToBytes(
  dataUrl: string,
  kind: CloudAudioKind
): { bytes: Uint8Array; mimeType: CloudAudioMime } | null {
  const match = dataUrl.match(/^data:(audio\/[a-z0-9.+-]+);base64,(.+)$/i);
  if (!match) return null;
  const mimeType = normalizeMime(match[1], kind);
  const b64 = match[2].replace(/\s+/g, "");
  const binStr = atob(b64);
  const len = binStr.length;
  if (len < 256 || len > MAX_TOTAL_BYTES) return null;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  return { bytes, mimeType };
}

function encodeBytesToDataUrl(bytes: Uint8Array, mimeType: string): string {
  const CHUNK = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += CHUNK) {
    const sub = bytes.subarray(i, i + CHUNK);
    parts.push(String.fromCharCode(...sub));
  }
  return `data:${mimeType};base64,${btoa(parts.join(""))}`;
}

async function readChunksToBytes(
  assetId: string,
  expectedCount: number,
  ownerIdForQuery?: string
): Promise<Uint8Array | null> {
  const chunksCol = collection(db, RENDERED_AUDIO_COLLECTION, assetId, "chunks");
  const q = ownerIdForQuery
    ? query(
        chunksCol,
        where("ownerId", "==", ownerIdForQuery),
        limit(MAX_CHUNKS)
      )
    : query(chunksCol, limit(MAX_CHUNKS));

  const snap = await getDocs(q);
  if (snap.empty) return null;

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

  if (chunks.length < expectedCount) return null;
  chunks.sort((a, b) => a.index - b.index);

  const totalLen = chunks.reduce((sum, c) => sum + c.bytes.length, 0);
  const merged = new Uint8Array(totalLen);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c.bytes, offset);
    offset += c.bytes.length;
  }
  return merged;
}

/**
 * Persists a generated Music (MP3) or Voice (WAV) recording directly into the
 * authenticated user's Firestore cloud profile (`/renderedAudio/{assetId}` +
 * native Firestore `Bytes` chunks in `/chunks/{chunkId}`).
 */
export async function saveRenderedAudioToProfile(args: {
  ownerId: string;
  playKey: string;
  sceneId: string;
  kind: CloudAudioKind;
  audioDataUrl: string;
  mimeType?: string;
  title?: string;
  sceneTitle?: string;
  model?: string;
  language?: string;
  voiceOffsetSec?: number;
  isPublicHero?: boolean;
  isSharedQuickStart?: boolean;
}): Promise<string | null> {
  if (!args.ownerId || !args.audioDataUrl) return null;

  const decoded = decodeDataUrlToBytes(args.audioDataUrl, args.kind);
  if (!decoded) return null;

  const { bytes } = decoded;
  const mimeType = normalizeMime(args.mimeType || decoded.mimeType, args.kind);
  const chunkCount = Math.ceil(bytes.length / CHUNK_BYTE_SIZE);
  if (chunkCount < 1 || chunkCount > MAX_CHUNKS) return null;

  const assetId = makeRenderedAudioAssetId(
    args.ownerId,
    args.playKey,
    args.sceneId,
    args.kind
  );
  const assetPath = `${RENDERED_AUDIO_COLLECTION}/${assetId}`;
  const assetRef = doc(db, RENDERED_AUDIO_COLLECTION, assetId);

  const rawOffset = Number(args.voiceOffsetSec ?? 0.5);
  const voiceOffsetSec = Number.isFinite(rawOffset)
    ? Math.max(0, Math.min(10, rawOffset))
    : 0.5;

  const baseFields = {
    ownerId: args.ownerId,
    playKey: clampString(args.playKey, 128) || "default-play",
    sceneId: clampString(args.sceneId, 128) || "scene-0",
    kind: args.kind,
    mimeType,
    byteLength: bytes.length,
    chunkCount,
    title: clampString(args.title, 200),
    sceneTitle: clampString(args.sceneTitle, 200),
    model: clampString(args.model, 80),
    language: clampString(args.language, 16),
    voiceOffsetSec,
    isPublicHero: Boolean(args.isPublicHero),
    isSharedQuickStart: Boolean(args.isSharedQuickStart),
  };

  let prevChunkCount = 0;
  try {
    const existingSnap = await getDoc(assetRef);
    if (existingSnap.exists()) {
      const prevData = existingSnap.data();
      prevChunkCount =
        typeof prevData.chunkCount === "number" ? prevData.chunkCount : 0;
      const preservedPublicHero =
        typeof args.isPublicHero === "boolean"
          ? args.isPublicHero
          : Boolean(prevData.isPublicHero);
      const preservedQuickStart =
        typeof args.isSharedQuickStart === "boolean"
          ? args.isSharedQuickStart
          : Boolean(prevData.isSharedQuickStart);
      await updateDoc(assetRef, {
        playKey: baseFields.playKey,
        sceneId: baseFields.sceneId,
        kind: baseFields.kind,
        mimeType: baseFields.mimeType,
        byteLength: baseFields.byteLength,
        chunkCount: baseFields.chunkCount,
        title: baseFields.title,
        sceneTitle: baseFields.sceneTitle,
        model: baseFields.model,
        language: baseFields.language,
        voiceOffsetSec: baseFields.voiceOffsetSec,
        isPublicHero: preservedPublicHero,
        isSharedQuickStart: preservedQuickStart,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(assetRef, {
        ...baseFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, assetPath);
  }

  // Write binary Bytes chunks
  for (let i = 0; i < chunkCount; i++) {
    const start = i * CHUNK_BYTE_SIZE;
    const slice = bytes.subarray(start, Math.min(bytes.length, start + CHUNK_BYTE_SIZE));
    const chunkRef = doc(
      db,
      RENDERED_AUDIO_COLLECTION,
      assetId,
      "chunks",
      String(i)
    );
    const chunkPath = `${assetPath}/chunks/${i}`;
    try {
      await setDoc(chunkRef, {
        ownerId: args.ownerId,
        index: i,
        payload: Bytes.fromUint8Array(slice),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, chunkPath);
    }
  }

  // Clean up any stale trailing chunks from a longer earlier take
  for (let i = chunkCount; i < prevChunkCount; i++) {
    const staleRef = doc(
      db,
      RENDERED_AUDIO_COLLECTION,
      assetId,
      "chunks",
      String(i)
    );
    try {
      await deleteDoc(staleRef);
    } catch {
      // Ignore already-deleted trailing chunks
    }
  }

  return assetId;
}

/**
 * Lists metadata of all saved audio recordings in the signed-in user's profile.
 */
export async function listUserRenderedAudioMeta(
  ownerId: string
): Promise<CloudRenderedAudioMeta[]> {
  if (!ownerId) return [];
  try {
    const q = query(
      collection(db, RENDERED_AUDIO_COLLECTION),
      where("ownerId", "==", ownerId),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? ownerId),
        playKey: String(data.playKey ?? ""),
        sceneId: String(data.sceneId ?? ""),
        kind: data.kind === "voice" ? "voice" : "music",
        mimeType: normalizeMime(
          String(data.mimeType ?? ""),
          data.kind === "voice" ? "voice" : "music"
        ),
        byteLength: Number(data.byteLength ?? 0),
        chunkCount: Number(data.chunkCount ?? 1),
        title: String(data.title ?? ""),
        sceneTitle: String(data.sceneTitle ?? ""),
        model: String(data.model ?? ""),
        language: String(data.language ?? ""),
        voiceOffsetSec: Number(data.voiceOffsetSec ?? 0.5),
        isPublicHero: Boolean(data.isPublicHero),
        isSharedQuickStart: Boolean(data.isSharedQuickStart),
        createdAtIso: data.createdAt?.toDate?.()?.toISOString?.(),
        updatedAtIso: data.updatedAt?.toDate?.()?.toISOString?.(),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, RENDERED_AUDIO_COLLECTION);
  }
}

export async function loadRenderedAudioDataUrlById(
  assetId: string,
  chunkCount: number,
  mimeType: string,
  ownerIdForQuery?: string
): Promise<string | null> {
  const bytes = await readChunksToBytes(assetId, chunkCount, ownerIdForQuery);
  if (!bytes) return null;
  return encodeBytesToDataUrl(bytes, mimeType);
}

/**
 * Loads persisted music and voice audio tracks for a play from the user's
 * Firestore profile, skipping scenes already present in `existingMusicKeys` / `existingVoiceKeys`.
 */
export async function loadPlayAudioFromProfile(args: {
  ownerId: string;
  playKeys: string[];
  existingMusicSceneIds?: Set<string>;
  existingVoiceSceneIds?: Set<string>;
}): Promise<{
  musicByScene: Record<string, RenderedLyriaTrack>;
  voiceByScene: Record<string, VoiceAuditionTrack>;
  cloudScenePairs: Set<string>;
}> {
  const musicByScene: Record<string, RenderedLyriaTrack> = {};
  const voiceByScene: Record<string, VoiceAuditionTrack> = {};
  const cloudScenePairs = new Set<string>();

  if (!args.ownerId || args.playKeys.length === 0) {
    return { musicByScene, voiceByScene, cloudScenePairs };
  }

  const keySet = new Set(args.playKeys.filter(Boolean));
  const allMeta = await listUserRenderedAudioMeta(args.ownerId);
  const matching = allMeta.filter((m) => keySet.has(m.playKey));

  for (const meta of matching) {
    cloudScenePairs.add(`${meta.kind}::${meta.sceneId}`);

    if (
      meta.kind === "music" &&
      !args.existingMusicSceneIds?.has(meta.sceneId)
    ) {
      try {
        const bytes = await readChunksToBytes(
          meta.id,
          meta.chunkCount,
          args.ownerId
        );
        if (!bytes) continue;
        const audioDataUrl = encodeBytesToDataUrl(bytes, meta.mimeType);
        musicByScene[meta.sceneId] = {
          audioDataUrl,
          mimeType: meta.mimeType,
          model: (meta.model || "lyria-3-pro-preview") as
            | LyriaModelId
            | "score-exact-wav",
          lyrics: "",
          compiledPrompt: "",
          singText: false,
          vocalStyle: "art_song",
          byteLength: meta.byteLength || bytes.length,
          createdAtIso: meta.updatedAtIso || new Date().toISOString(),
          sceneId: meta.sceneId,
          savedTrackId: meta.id,
          savedToServer: true,
        };
      } catch {
        // Skip corrupt/incomplete track without blocking other scenes
      }
    } else if (
      meta.kind === "voice" &&
      !args.existingVoiceSceneIds?.has(meta.sceneId)
    ) {
      try {
        const bytes = await readChunksToBytes(
          meta.id,
          meta.chunkCount,
          args.ownerId
        );
        if (!bytes) continue;
        const audioDataUrl = encodeBytesToDataUrl(bytes, meta.mimeType);
        voiceByScene[meta.sceneId] = {
          audioDataUrl,
          mode: "cloud-profile",
          voiceAssignments: [],
          sceneId: meta.sceneId,
          language: (meta.language || "en") as PerformanceLanguageId,
        };
      } catch {
        // Skip corrupt/incomplete voice track
      }
    }
  }

  return { musicByScene, voiceByScene, cloudScenePairs };
}

export interface PublishedFirestoreHeroAudio {
  orchestraSrc: string;
  voicesSrc: string | null;
  label: string;
  subtitle: string;
  voiceOffsetSec: number;
  playKey: string;
  sceneId: string;
}

/**
 * Loads the admin-published public Front Page Hero audio directly from Firestore
 * so every visitor on every load hears the exact pinned recording permanently.
 */
export async function loadPublicHeroAudioFromFirestore(): Promise<PublishedFirestoreHeroAudio | null> {
  try {
    const q = query(
      collection(db, RENDERED_AUDIO_COLLECTION),
      where("isPublicHero", "==", true),
      limit(4)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;

    const docs: Array<Record<string, unknown> & { id: string }> = snap.docs.map(
      (d) => ({
        ...(d.data() as Record<string, unknown>),
        id: d.id,
      })
    );

    const musicDoc = docs.find((d) => d.kind === "music");
    if (!musicDoc) return null;

    const musicBytes = await readChunksToBytes(
      musicDoc.id,
      Number(musicDoc.chunkCount ?? 1)
    );
    if (!musicBytes) return null;

    const musicMime = normalizeMime(String(musicDoc.mimeType ?? ""), "music");
    const orchestraSrc = encodeBytesToDataUrl(musicBytes, musicMime);

    const voiceDoc = docs.find(
      (d) =>
        d.kind === "voice" &&
        String(d.sceneId ?? "") === String(musicDoc.sceneId ?? "")
    );
    let voicesSrc: string | null = null;
    if (voiceDoc) {
      const voiceBytes = await readChunksToBytes(
        voiceDoc.id,
        Number(voiceDoc.chunkCount ?? 1)
      );
      if (voiceBytes) {
        const voiceMime = normalizeMime(String(voiceDoc.mimeType ?? ""), "voice");
        voicesSrc = encodeBytesToDataUrl(voiceBytes, voiceMime);
      }
    }

    const sceneTitle = String(musicDoc.sceneTitle ?? "").trim();
    const title = String(musicDoc.title ?? "").trim();
    const lang = String(musicDoc.language ?? "").trim().toLowerCase();
    const langLabel =
      lang === "nl"
        ? "Dutch"
        : lang === "de"
        ? "German"
        : lang === "fr"
        ? "French"
        : lang === "it"
        ? "Italian"
        : lang === "es"
        ? "Spanish"
        : "";

    const label = sceneTitle
      ? `${title ? `${title} · ` : ""}${sceneTitle}`
      : "Hamlet · Act III, Scene 3: The Chapel & The Suspended Blade";
    const subtitle = `${langLabel ? `${langLabel} · ` : ""}${
      voicesSrc
        ? "Lyria 3 Pro Orchestra & Cast Voices"
        : "Lyria 3 Pro Orchestra"
    }`;

    return {
      orchestraSrc,
      voicesSrc,
      label,
      subtitle,
      voiceOffsetSec: Number(musicDoc.voiceOffsetSec ?? 0.5),
      playKey: String(musicDoc.playKey ?? ""),
      sceneId: String(musicDoc.sceneId ?? ""),
    };
  } catch {
    return null;
  }
}

/**
 * Admin-only: persists the exact chosen scene's orchestra + optional voices
 * directly to the admin's Firestore profile and marks them as the active
 * public Front Page Hero recording (clearing `isPublicHero` on ALL older tracks).
 */
export async function publishHeroAudioToFirestoreProfile(args: {
  ownerId: string;
  playKey: string;
  sceneId: string;
  title: string;
  sceneTitle: string;
  musicDataUrl: string;
  musicMimeType?: string;
  model?: string;
  language?: string;
  voiceDataUrl?: string | null;
  voiceMimeType?: string;
  voiceOffsetSec?: number;
  isSharedQuickStart?: boolean;
}): Promise<void> {
  // Clear isPublicHero on ANY previously flagged hero docs owned by admin
  const existing = await listUserRenderedAudioMeta(args.ownerId);
  const newMusicId = makeRenderedAudioAssetId(
    args.ownerId,
    args.playKey,
    args.sceneId,
    "music"
  );
  const newVoiceId = args.voiceDataUrl
    ? makeRenderedAudioAssetId(args.ownerId, args.playKey, args.sceneId, "voice")
    : null;

  for (const item of existing) {
    if (item.isPublicHero && item.id !== newMusicId && item.id !== newVoiceId) {
      try {
        await updateDoc(doc(db, RENDERED_AUDIO_COLLECTION, item.id), {
          isPublicHero: false,
          isSharedQuickStart: item.isSharedQuickStart,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Ignore stale hero cleanup failure
      }
    }
  }

  const shareDefault =
    typeof args.isSharedQuickStart === "boolean"
      ? args.isSharedQuickStart
      : true;

  await saveRenderedAudioToProfile({
    ownerId: args.ownerId,
    playKey: args.playKey,
    sceneId: args.sceneId,
    kind: "music",
    audioDataUrl: args.musicDataUrl,
    mimeType: args.musicMimeType,
    title: args.title,
    sceneTitle: args.sceneTitle,
    model: args.model || "lyria-3-pro-preview",
    language: args.language || "nl",
    voiceOffsetSec: args.voiceOffsetSec ?? 0.5,
    isPublicHero: true,
    isSharedQuickStart: shareDefault,
  });

  if (args.voiceDataUrl) {
    await saveRenderedAudioToProfile({
      ownerId: args.ownerId,
      playKey: args.playKey,
      sceneId: args.sceneId,
      kind: "voice",
      audioDataUrl: args.voiceDataUrl,
      mimeType: args.voiceMimeType || "audio/wav",
      title: args.title,
      sceneTitle: args.sceneTitle,
      model: "gemini-dramatic-voices",
      language: args.language || "nl",
      voiceOffsetSec: args.voiceOffsetSec ?? 0.5,
      isPublicHero: true,
      isSharedQuickStart: shareDefault,
    });
  }
}

function makeQuickStartScoreId(playKey: string, sceneId: string): string {
  const cleanPlay = sanitizeIdPart(playKey, 48);
  const cleanScene = sanitizeIdPart(sceneId, 48);
  return `qs_${cleanPlay}_${cleanScene}`.slice(0, 128);
}

function resolveDefaultPresetMeta(playKey: string, sceneId: string): {
  title: string;
  sceneTitle: string;
  canonicalPlayKey: string;
} {
  for (const preset of SCENARIO_PRESETS) {
    const presetSlug = normalizePlayCacheKey(null, preset.title);
    const matchedScene = preset.scenes.find((s) => s.id === sceneId);
    if (
      matchedScene ||
      playKey.toLowerCase().includes(preset.id.toLowerCase()) ||
      playKey === presetSlug
    ) {
      return {
        title: preset.title,
        sceneTitle: matchedScene
          ? `${matchedScene.act} — ${matchedScene.title}`
          : sceneId,
        canonicalPlayKey: presetSlug,
      };
    }
  }
  return {
    title: playKey,
    sceneTitle: sceneId,
    canonicalPlayKey: playKey,
  };
}

/**
 * Admin-only: saves a default preset play's composed multi-stave score to
 * `/quickStartScores` so every signed-in user gets it automatically.
 */
export async function saveQuickStartScoreToCloud(args: {
  ownerId: string;
  playKey: string;
  sceneId: string;
  title: string;
  sceneTitle: string;
  staves: AiComposedStavePayload[];
}): Promise<void> {
  if (!args.ownerId || !Array.isArray(args.staves) || args.staves.length === 0) {
    return;
  }
  const scoreId = makeQuickStartScoreId(args.playKey, args.sceneId);
  const scoreRef = doc(db, QUICK_START_SCORES_COLLECTION, scoreId);
  const scorePath = `${QUICK_START_SCORES_COLLECTION}/${scoreId}`;
  const boundedStaves = args.staves.slice(0, 32);

  try {
    const existing = await getDoc(scoreRef);
    if (existing.exists()) {
      await updateDoc(scoreRef, {
        playKey: clampString(args.playKey, 128) || "default-play",
        sceneId: clampString(args.sceneId, 128) || "scene-0",
        title: clampString(args.title, 200),
        sceneTitle: clampString(args.sceneTitle, 200),
        isSharedQuickStart: true,
        staves: boundedStaves,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(scoreRef, {
        ownerId: args.ownerId,
        playKey: clampString(args.playKey, 128) || "default-play",
        sceneId: clampString(args.sceneId, 128) || "scene-0",
        title: clampString(args.title, 200),
        sceneTitle: clampString(args.sceneTitle, 200),
        isSharedQuickStart: true,
        staves: boundedStaves,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, scorePath);
  }
}

/**
 * Loads admin-published shared Quick-Start default music, cast voices, and
 * composed scores for the active play onto ANY signed-in user's profile
 * (never overriding scenes the user has already generated privately).
 */
export async function loadSharedQuickStartForPlay(args: {
  playKeys: string[];
  sceneIds: string[];
  existingMusicSceneIds?: Set<string>;
  existingVoiceSceneIds?: Set<string>;
  existingScoreSceneIds?: Set<string>;
}): Promise<{
  musicByScene: Record<string, RenderedLyriaTrack>;
  voiceByScene: Record<string, VoiceAuditionTrack>;
  scoresByScene: Record<string, AiComposedStavePayload[]>;
}> {
  const musicByScene: Record<string, RenderedLyriaTrack> = {};
  const voiceByScene: Record<string, VoiceAuditionTrack> = {};
  const scoresByScene: Record<string, AiComposedStavePayload[]> = {};

  const playKeySet = new Set(args.playKeys.filter(Boolean).map((k) => k.toLowerCase()));
  const sceneIdSet = new Set(args.sceneIds.filter(Boolean));
  if (playKeySet.size === 0 && sceneIdSet.size === 0) {
    return { musicByScene, voiceByScene, scoresByScene };
  }

  try {
    const audioQuery = query(
      collection(db, RENDERED_AUDIO_COLLECTION),
      where("isSharedQuickStart", "==", true),
      limit(60)
    );
    const audioSnap = await getDocs(audioQuery);

    for (const d of audioSnap.docs) {
      const data = d.data();
      const sceneId = String(data.sceneId ?? "");
      const playKey = String(data.playKey ?? "").toLowerCase();
      if (!sceneId) continue;
      if (!sceneIdSet.has(sceneId) && !playKeySet.has(playKey)) continue;

      const kind = data.kind === "voice" ? "voice" : "music";
      const chunkCount = Number(data.chunkCount ?? 1);
      const mimeType = normalizeMime(String(data.mimeType ?? ""), kind);

      if (kind === "music" && !args.existingMusicSceneIds?.has(sceneId) && !musicByScene[sceneId]) {
        try {
          const bytes = await readChunksToBytes(d.id, chunkCount);
          if (!bytes) continue;
          const audioDataUrl = encodeBytesToDataUrl(bytes, mimeType);
          musicByScene[sceneId] = {
            audioDataUrl,
            mimeType,
            model: (String(data.model ?? "") || "lyria-3-pro-preview") as
              | LyriaModelId
              | "score-exact-wav",
            lyrics: "",
            compiledPrompt: "",
            singText: false,
            vocalStyle: "art_song",
            byteLength: Number(data.byteLength ?? bytes.length),
            createdAtIso:
              data.updatedAt?.toDate?.()?.toISOString?.() ||
              new Date().toISOString(),
            sceneId,
            savedTrackId: d.id,
            savedToServer: true,
          };
        } catch {
          // Skip unreadable shared track
        }
      } else if (
        kind === "voice" &&
        !args.existingVoiceSceneIds?.has(sceneId) &&
        !voiceByScene[sceneId]
      ) {
        try {
          const bytes = await readChunksToBytes(d.id, chunkCount);
          if (!bytes) continue;
          const audioDataUrl = encodeBytesToDataUrl(bytes, mimeType);
          voiceByScene[sceneId] = {
            audioDataUrl,
            mode: "quick-start",
            voiceAssignments: [],
            sceneId,
            language: (String(data.language ?? "") || "en") as PerformanceLanguageId,
          };
        } catch {
          // Skip unreadable shared voice
        }
      }
    }
  } catch {
    // Non-blocking quick-start audio hydration
  }

  try {
    const scoreQuery = query(
      collection(db, QUICK_START_SCORES_COLLECTION),
      where("isSharedQuickStart", "==", true),
      limit(60)
    );
    const scoreSnap = await getDocs(scoreQuery);
    for (const d of scoreSnap.docs) {
      const data = d.data();
      const sceneId = String(data.sceneId ?? "");
      const playKey = String(data.playKey ?? "").toLowerCase();
      if (!sceneId) continue;
      if (!sceneIdSet.has(sceneId) && !playKeySet.has(playKey)) continue;
      if (args.existingScoreSceneIds?.has(sceneId) || scoresByScene[sceneId]) {
        continue;
      }
      if (Array.isArray(data.staves) && data.staves.length > 0) {
        scoresByScene[sceneId] = data.staves as AiComposedStavePayload[];
      }
    }
  } catch {
    // Non-blocking quick-start score hydration
  }

  return { musicByScene, voiceByScene, scoresByScene };
}

/**
 * Admin-only: publishes all locally cached default-play MP3 music tracks,
 * cast voice WAVs, and composed AI scores to Firestore as shared Quick-Start
 * recordings available on every user's profile (while users' own renders stay private).
 */
export async function publishAllCachedDefaultsToQuickStart(
  ownerId: string,
  onProgress?: (status: string) => void
): Promise<{
  musicPublished: number;
  voicePublished: number;
  scoresPublished: number;
}> {
  const bundle = await listAllCachedDefaultQuickStartItems();
  let musicPublished = 0;
  let voicePublished = 0;
  let scoresPublished = 0;

  // Deduplicate by sceneId keeping newest take per default scene
  const seenMusicScenes = new Set<string>();
  for (const item of bundle.music) {
    if (seenMusicScenes.has(item.sceneKey)) continue;
    seenMusicScenes.add(item.sceneKey);
    const meta = resolveDefaultPresetMeta(item.playKey, item.sceneKey);
    onProgress?.(`Publishing Quick-Start Music: ${meta.sceneTitle}…`);
    await saveRenderedAudioToProfile({
      ownerId,
      playKey: meta.canonicalPlayKey,
      sceneId: item.sceneKey,
      kind: "music",
      audioDataUrl: item.track.audioDataUrl,
      mimeType: item.track.mimeType,
      title: meta.title,
      sceneTitle: meta.sceneTitle,
      model: item.track.model,
      language: "nl",
      voiceOffsetSec: 0.5,
      isSharedQuickStart: true,
    });
    musicPublished++;
  }

  const seenVoiceScenes = new Set<string>();
  for (const item of bundle.voices) {
    if (seenVoiceScenes.has(item.sceneKey)) continue;
    seenVoiceScenes.add(item.sceneKey);
    const meta = resolveDefaultPresetMeta(item.playKey, item.sceneKey);
    onProgress?.(`Publishing Quick-Start Voices: ${meta.sceneTitle}…`);
    await saveRenderedAudioToProfile({
      ownerId,
      playKey: meta.canonicalPlayKey,
      sceneId: item.sceneKey,
      kind: "voice",
      audioDataUrl: item.track.audioDataUrl,
      mimeType: "audio/wav",
      title: meta.title,
      sceneTitle: meta.sceneTitle,
      model: item.track.mode || "gemini-dramatic-voices",
      language: item.track.language || "nl",
      voiceOffsetSec: 0.5,
      isSharedQuickStart: true,
    });
    voicePublished++;
  }

  const seenScoreScenes = new Set<string>();
  for (const item of bundle.scores) {
    if (seenScoreScenes.has(item.sceneKey)) continue;
    seenScoreScenes.add(item.sceneKey);
    const meta = resolveDefaultPresetMeta(item.playKey, item.sceneKey);
    onProgress?.(`Publishing Quick-Start Score: ${meta.sceneTitle}…`);
    await saveQuickStartScoreToCloud({
      ownerId,
      playKey: meta.canonicalPlayKey,
      sceneId: item.sceneKey,
      title: meta.title,
      sceneTitle: meta.sceneTitle,
      staves: item.staves,
    });
    scoresPublished++;
  }

  return { musicPublished, voicePublished, scoresPublished };
}
