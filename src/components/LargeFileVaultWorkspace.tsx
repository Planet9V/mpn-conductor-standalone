"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  Check,
  Cloud,
  CloudUpload,
  Download,
  FileAudio,
  FileText,
  Film,
  FolderArchive,
  FolderPlus,
  HardDrive,
  Image as ImageIcon,
  Loader2,
  Mic2,
  Music,
  Play,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AppProviders";
import { HelpTipInfoButton, WorkspaceTipsBar } from "@/components/HelpTip";
import {
  MAX_FIREBASE_STORAGE_BYTES,
  MAX_FIRESTORE_CHUNKED_BYTES,
  deleteProfileVaultFile,
  downloadProfileVaultFile,
  formatFileBytes,
  inferVaultCategory,
  listProfileVaultFiles,
  resolveProfileFileMediaUrl,
  resolveSafeVaultMime,
  uploadLargeProfileFile,
  type ProfileVaultFile,
  type VaultFileCategory,
  type VaultUploadProgress,
} from "@/lib/large-file-storage";
import {
  listUserRenderedAudioMeta,
  publishAllCachedDefaultsToQuickStart,
  type CloudRenderedAudioMeta,
} from "@/lib/firestore-audio-service";
import {
  listConcertFilms,
  listVisualAssets,
  type SavedConcertFilm,
  type SavedVisualAsset,
} from "@/lib/studio-session-cache";
import {
  TOTAL_KJV_BOOKS,
  TOTAL_KJV_CHAPTERS,
  TOTAL_KJV_VERSES,
} from "@/lib/bible-corpus";
import { copyKjvBundleToVault } from "@/lib/kjv-vault-transfer";
const CATEGORY_TABS: Array<{ id: "all" | VaultFileCategory; label: string }> = [
  { id: "all", label: "All Files" },
  { id: "audio_master", label: "Audio Masters" },
  { id: "concert_film", label: "Concert Films" },
  { id: "stage_visual", label: "Stage Visuals" },
  { id: "score_document", label: "Scores & MIDI" },
  { id: "play_script", label: "Scripts" },
];


const UPLOAD_CATEGORY_OPTIONS: Array<{
  id: "auto" | VaultFileCategory;
  label: string;
}> = [
  { id: "auto", label: "Auto-detect category" },
  { id: "audio_master", label: "Audio Master (MP3 / WAV / FLAC)" },
  { id: "voice_stem", label: "Cast Voice Stem (WAV / MP3)" },
  { id: "concert_film", label: "Concert Film (MP4 / WebM / MOV)" },
  { id: "stage_visual", label: "Stage Visual / Key Art (PNG / WebP / JPG)" },
  { id: "score_document", label: "Score / Sheet Music (PDF / MIDI)" },
  { id: "play_script", label: "Play Script / Libretto (TXT)" },
  { id: "other", label: "Other Archive File" },
];

function categoryLabel(cat: VaultFileCategory): string {
  switch (cat) {
    case "audio_master":
      return "Audio Master";
    case "voice_stem":
      return "Voice Stem";
    case "concert_film":
      return "Concert Film";
    case "stage_visual":
      return "Stage Visual";
    case "score_document":
      return "Score / MIDI";
    case "play_script":
      return "Script";
    default:
      return "Archive";
  }
}

function CategoryIcon({ category }: { category: VaultFileCategory }) {
  switch (category) {
    case "audio_master":
      return <FileAudio className="h-4 w-4 text-[var(--ui-accent)]" />;
    case "voice_stem":
      return <Mic2 className="h-4 w-4 text-[var(--ui-accent)]" />;
    case "concert_film":
      return <Film className="h-4 w-4 text-[var(--ui-accent)]" />;
    case "stage_visual":
      return <ImageIcon className="h-4 w-4 text-[var(--ui-accent)]" />;
    case "score_document":
      return <Music className="h-4 w-4 text-[var(--ui-accent)]" />;
    case "play_script":
      return <FileText className="h-4 w-4 text-[var(--ui-accent)]" />;
    default:
      return <FolderArchive className="h-4 w-4 text-[var(--ui-accent)]" />;
  }
}

function formatDateLabel(iso?: string): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

interface PreviewState {
  file: ProfileVaultFile;
  url: string;
  shouldRevoke: boolean;
}

export function LargeFileVaultWorkspace() {
  const { user, isAdmin } = useAuth();
  const userUid = user?.uid ?? null;
  const [files, setFiles] = useState<ProfileVaultFile[]>([]);
  const [cloudAudioMeta, setCloudAudioMeta] = useState<CloudRenderedAudioMeta[]>([]);
  const [localFilms, setLocalFilms] = useState<SavedConcertFilm[]>([]);
  const [localVisuals, setLocalVisuals] = useState<SavedVisualAsset[]>([]);

  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<"all" | VaultFileCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "largest" | "name">("newest");
  const [uploadCategory, setUploadCategory] = useState<"auto" | VaultFileCategory>("auto");
  const [uploadDescription, setUploadDescription] = useState("");
  const [dragActive, setDragActive] = useState(false);

  const [uploadProgress, setUploadProgress] = useState<
    (VaultUploadProgress & { fileName: string }) | null
  >(null);
  const [syncingLocal, setSyncingLocal] = useState(false);
  const [publishingQuickStart, setPublishingQuickStart] = useState(false);
  const [quickStartStatus, setQuickStartStatus] = useState<string | null>(null);
  const [busyFileId, setBusyFileId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewState | null>(null);

  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copyingBibleScope, setCopyingBibleScope] = useState<null | "all" | "ot" | "nt">(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const previewRef = useRef<PreviewState | null>(null);

  useEffect(() => {
    previewRef.current = preview;
  }, [preview]);

  useEffect(() => {
    return () => {
      if (previewRef.current?.shouldRevoke) {
        URL.revokeObjectURL(previewRef.current.url);
      }
      abortControllerRef.current?.abort();
    };
  }, []);

  const refreshVault = useCallback(async () => {
    if (!userUid) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const [vaultRows, audioRows, films, visuals] = await Promise.all([
        listProfileVaultFiles(userUid),
        listUserRenderedAudioMeta(userUid).catch(() => []),
        listConcertFilms().catch(() => []),
        listVisualAssets().catch(() => []),
      ]);
      setFiles(vaultRows);
      setCloudAudioMeta(audioRows);
      setLocalFilms(films);
      setLocalVisuals(visuals);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Could not load your Cloud File Vault."
      );
    } finally {
      setLoading(false);
    }
  }, [userUid]);

  useEffect(() => {
    if (!userUid) return;
    let cancelled = false;
    void (async () => {
      try {
        const [vaultRows, audioRows, films, visuals] = await Promise.all([
          listProfileVaultFiles(userUid),
          listUserRenderedAudioMeta(userUid).catch(() => []),
          listConcertFilms().catch(() => []),
          listVisualAssets().catch(() => []),
        ]);
        if (cancelled) return;
        setFiles(vaultRows);
        setCloudAudioMeta(audioRows);
        setLocalFilms(films);
        setLocalVisuals(visuals);
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : "Could not load your Cloud File Vault."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userUid]);

  const handleUploadFiles = useCallback(
    async (fileList: FileList | File[]) => {
      if (!userUid) return;
      const incoming = Array.from(fileList);
      if (incoming.length === 0) return;

      setErrorMsg(null);
      setNotice(null);

      let uploadedCount = 0;
      for (const file of incoming) {
        const safeMime = resolveSafeVaultMime(file.name, file.type);
        if (!safeMime) {
          setErrorMsg(
            `Skipped "${file.name}": unsupported or blocked file format.`
          );
          continue;
        }

        const controller = new AbortController();
        abortControllerRef.current = controller;

        try {
          const chosenCategory =
            uploadCategory === "auto"
              ? inferVaultCategory(safeMime, file.name)
              : uploadCategory;

          const saved = await uploadLargeProfileFile({
            ownerId: userUid,
            file,
            fileName: file.name,
            mimeType: safeMime,
            category: chosenCategory,
            description: uploadDescription.trim(),
            signal: controller.signal,
            onProgress: (p) => {
              setUploadProgress({ ...p, fileName: file.name });
            },
          });

          setFiles((prev) => [saved, ...prev.filter((f) => f.id !== saved.id)]);
          uploadedCount++;
        } catch (err) {
          const message =
            err instanceof Error ? err.message : `Failed to upload ${file.name}.`;
          setErrorMsg(message);
          if (message === "Upload cancelled.") break;
        } finally {
          abortControllerRef.current = null;
          setUploadProgress(null);
        }
      }

      if (uploadedCount > 0) {
        setUploadDescription("");
        setNotice(
          uploadedCount === 1
            ? "Saved file permanently to your Cloud Profile Vault."
            : `Saved ${uploadedCount} files permanently to your Cloud Profile Vault.`
        );
      }
    },
    [userUid, uploadCategory, uploadDescription]
  );

  // Detect local Observatory concert films and stage visuals not yet backed up in the cloud vault
  const unsyncedLocalItems = useMemo(() => {
    const existingNames = new Set(
      files.map((f) => f.fileName.toLowerCase())
    );
    const missingFilms = localFilms.filter(
      (f) => !existingNames.has(`${f.name}.webm`.toLowerCase()) &&
             !existingNames.has(`${f.name}.mp4`.toLowerCase()) &&
             !existingNames.has(f.name.toLowerCase())
    );
    const missingVisuals = localVisuals.filter(
      (v) => !existingNames.has(`${v.name}.png`.toLowerCase()) &&
             !existingNames.has(`${v.name}.webp`.toLowerCase()) &&
             !existingNames.has(v.name.toLowerCase())
    );
    return { missingFilms, missingVisuals };
  }, [files, localFilms, localVisuals]);

  const handleSyncLocalMediaToCloud = async () => {
    if (!user?.uid) return;
    setSyncingLocal(true);
    setErrorMsg(null);
    setNotice(null);
    let synced = 0;

    try {
      for (const film of unsyncedLocalItems.missingFilms) {
        if (!film.blob) continue;
        const ext = film.mimeType.includes("mp4") ? "mp4" : "webm";
        const fileName = `${film.name}.${ext}`;
        const saved = await uploadLargeProfileFile({
          ownerId: user.uid,
          file: film.blob,
          fileName,
          mimeType: film.mimeType || "video/webm",
          category: "concert_film",
          playKey: film.playKey,
          description: `${film.venueLabel || "Observatory"} · ${film.resolutionLabel}`,
          deterministicKey: `film_${film.key}`,
          onProgress: (p) => setUploadProgress({ ...p, fileName }),
        });
        setFiles((prev) => [saved, ...prev.filter((f) => f.id !== saved.id)]);
        synced++;
      }

      for (const visual of unsyncedLocalItems.missingVisuals) {
        if (!visual.dataUrl) continue;
        const blob = await (await fetch(visual.dataUrl)).blob();
        const ext = visual.mimeType.includes("webp")
          ? "webp"
          : visual.mimeType.includes("jpeg") || visual.mimeType.includes("jpg")
          ? "jpg"
          : "png";
        const fileName = `${visual.name}.${ext}`;
        const saved = await uploadLargeProfileFile({
          ownerId: user.uid,
          file: blob,
          fileName,
          mimeType: visual.mimeType || "image/png",
          category: "stage_visual",
          playKey: visual.playKey,
          description: `${visual.playTitle} · ${visual.scopeLabel}`,
          deterministicKey: `vis_${visual.key}`,
          onProgress: (p) => setUploadProgress({ ...p, fileName }),
        });
        setFiles((prev) => [saved, ...prev.filter((f) => f.id !== saved.id)]);
        synced++;
      }

      if (synced > 0) {
        setNotice(
          `Backed up ${synced} local Conservatory media ${
            synced === 1 ? "file" : "files"
          } to your Cloud Profile Vault.`
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not sync local media."
      );
    } finally {
      setUploadProgress(null);
      setSyncingLocal(false);
    }
  };

  const handleOpenPreview = async (file: ProfileVaultFile) => {
    if (!user?.uid) return;
    setBusyFileId(file.id);
    setErrorMsg(null);
    try {
      const resolved = await resolveProfileFileMediaUrl(file, user.uid);
      if (previewRef.current?.shouldRevoke) {
        URL.revokeObjectURL(previewRef.current.url);
      }
      setPreview({ file, url: resolved.url, shouldRevoke: resolved.shouldRevoke });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not load file preview."
      );
    } finally {
      setBusyFileId(null);
    }
  };

  const handleClosePreview = () => {
    if (preview?.shouldRevoke) {
      URL.revokeObjectURL(preview.url);
    }
    setPreview(null);
  };

  const handleDownload = async (file: ProfileVaultFile) => {
    if (!user?.uid) return;
    setBusyFileId(file.id);
    setErrorMsg(null);
    try {
      await downloadProfileVaultFile(file, user.uid);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not download file."
      );
    } finally {
      setBusyFileId(null);
    }
  };

  const handleDelete = async (file: ProfileVaultFile) => {
    if (!user?.uid) return;
    setBusyFileId(file.id);
    setErrorMsg(null);
    setConfirmDeleteId(null);
    try {
      await deleteProfileVaultFile(file, user.uid);
      setFiles((prev) => prev.filter((f) => f.id !== file.id));
      if (preview?.file.id === file.id) {
        handleClosePreview();
      }
      setNotice(`Removed "${file.fileName}" from your cloud vault.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not delete file."
      );
    } finally {
      setBusyFileId(null);
    }
  };

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = files.filter((f) => {
      if (activeCategory !== "all" && f.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        f.fileName.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        f.mimeType.toLowerCase().includes(q) ||
        f.playKey.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === "largest") {
        return (b.byteLength || 0) - (a.byteLength || 0);
      }
      if (sortBy === "name") {
        return a.fileName.localeCompare(b.fileName);
      }
      return String(b.updatedAtIso || b.createdAtIso || "").localeCompare(
        String(a.updatedAtIso || a.createdAtIso || "")
      );
    });
  }, [files, activeCategory, searchQuery, sortBy]);


  const totalVaultBytes = useMemo(
    () => files.reduce((sum, f) => sum + (f.byteLength || 0), 0),
    [files]
  );
  const totalCloudAudioBytes = useMemo(
    () => cloudAudioMeta.reduce((sum, a) => sum + (a.byteLength || 0), 0),
    [cloudAudioMeta]
  );
  const hasCloudStorageFiles = files.some(
    (f) => f.storageBackend === "firebase_storage"
  );
  const unsyncedCount =
    unsyncedLocalItems.missingFilms.length +
    unsyncedLocalItems.missingVisuals.length;

  return (
    <div className="w-full space-y-6 pb-10">
      <WorkspaceTipsBar
        workspaceLabel="Cloud File Vault"
        hint="Store orchestral masters, stems, scores, and play manuscripts"
      />

      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--ui-border)] pb-5">
        <div>
          <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--ui-ink-muted)]">
            Cloud Profile Media Storage
          </p>
          <div className="mt-1 flex items-center gap-2">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--ui-ink)]">
              Large File Vault
            </h1>
            <HelpTipInfoButton id="vault.uploads" />
          </div>
          <p className="mt-1.5 max-w-2xl text-sm text-[var(--ui-ink-secondary)]">
            Store and stream large orchestral WAV/MP3 masters, concert films, stage visuals,
            PDF scores, MIDI files, and scripts directly in your signed-in cloud profile.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void refreshVault()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          <Link
            href="/studio"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-ink-secondary)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-ink)]"
          >
            <span>Return to Studio</span>
          </Link>
        </div>
      </div>

      {/* Compact Built-in KJV Bible Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3.5 py-2.5 text-xs">
        <div className="flex min-w-0 items-center gap-2 text-[var(--ui-ink-secondary)]">
          <BookOpen className="h-4 w-4 shrink-0 text-[var(--ui-accent)]" />
          <span className="truncate font-mono-tabular">
            <strong className="text-[var(--ui-ink)]">Complete KJV Bible</strong> ·{" "}
            {TOTAL_KJV_BOOKS} books · {TOTAL_KJV_CHAPTERS.toLocaleString()} ch ·{" "}
            {TOTAL_KJV_VERSES.toLocaleString()} verses
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={copyingBibleScope !== null || !userUid}
            onClick={() => {
              if (!userUid) return;
              setErrorMsg(null);
              setCopyingBibleScope("ot");
              setNotice("Copying complete Old Testament (39 books, 23,145 verses) to your Vault…");
              void copyKjvBundleToVault({
                ownerId: userUid,
                scope: "ot",
                onProgress: (p) => setNotice(p.stage),
              })
                .then((saved) => {
                  setNotice(`Copied Old Testament (39 books, 23,145 verses) as "${saved.fileName}" into your Vault.`);
                  return refreshVault();
                })
                .catch((err) => {
                  setErrorMsg(err instanceof Error ? err.message : "Failed to copy Old Testament to Vault.");
                  setNotice(null);
                })
                .finally(() => setCopyingBibleScope(null));
            }}
            className="inline-flex min-h-[32px] items-center gap-1 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-2.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-50"
          >
            {copyingBibleScope === "ot" ? (
              <Loader2 className="h-3 w-3 animate-spin text-[var(--ui-accent)]" />
            ) : (
              <FolderPlus className="h-3 w-3 text-[var(--ui-accent)]" />
            )}
            <span>Copy OT</span>
          </button>
          <button
            type="button"
            disabled={copyingBibleScope !== null || !userUid}
            onClick={() => {
              if (!userUid) return;
              setErrorMsg(null);
              setCopyingBibleScope("nt");
              setNotice("Copying complete New Testament (27 books, 7,957 verses) to your Vault…");
              void copyKjvBundleToVault({
                ownerId: userUid,
                scope: "nt",
                onProgress: (p) => setNotice(p.stage),
              })
                .then((saved) => {
                  setNotice(`Copied New Testament (27 books, 7,957 verses) as "${saved.fileName}" into your Vault.`);
                  return refreshVault();
                })
                .catch((err) => {
                  setErrorMsg(err instanceof Error ? err.message : "Failed to copy New Testament to Vault.");
                  setNotice(null);
                })
                .finally(() => setCopyingBibleScope(null));
            }}
            className="inline-flex min-h-[32px] items-center gap-1 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-2.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-50"
          >
            {copyingBibleScope === "nt" ? (
              <Loader2 className="h-3 w-3 animate-spin text-[var(--ui-accent)]" />
            ) : (
              <FolderPlus className="h-3 w-3 text-[var(--ui-accent)]" />
            )}
            <span>Copy NT</span>
          </button>
          <button
            type="button"
            disabled={copyingBibleScope !== null || !userUid}
            onClick={() => {
              if (!userUid) return;
              setErrorMsg(null);
              setCopyingBibleScope("all");
              setNotice("Copying complete KJV Bible (66 books, 31,102 verses) to your Vault…");
              void copyKjvBundleToVault({
                ownerId: userUid,
                scope: "all",
                onProgress: (p) => setNotice(p.stage),
              })
                .then((saved) => {
                  setNotice(`Copied complete KJV Bible (66 books, 31,102 verses) as "${saved.fileName}" into your Vault.`);
                  return refreshVault();
                })
                .catch((err) => {
                  setErrorMsg(err instanceof Error ? err.message : "Failed to copy complete KJV Bible to Vault.");
                  setNotice(null);
                })
                .finally(() => setCopyingBibleScope(null));
            }}
            className="inline-flex min-h-[32px] items-center gap-1 rounded bg-[var(--ui-accent)] px-2.5 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)] disabled:opacity-50"
          >
            {copyingBibleScope === "all" ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <FolderPlus className="h-3 w-3" />
            )}
            <span>Copy Full</span>
          </button>
          <Link
            href="/scripts?section=old_testament"
            className="inline-flex min-h-[32px] items-center rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-2.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
          >
            Scripts
          </Link>
          <Link
            href="/epochs?tab=compare"
            className="inline-flex min-h-[32px] items-center rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
          >
            Academy
          </Link>
        </div>
      </div>

      {/* Storage Metrics Strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--ui-ink-muted)]">
            <span className="inline-flex items-center gap-1.5 font-mono-tabular uppercase tracking-[0.12em]">
              <span>Vault Files</span>
              <HelpTipInfoButton id="vault.uploads" />
            </span>
            <FolderArchive className="h-4 w-4 text-[var(--ui-accent)]" />
          </div>
          <div className="font-mono-tabular mt-2 text-2xl font-semibold text-[var(--ui-ink)]">
            {files.length}
          </div>
          <div className="mt-0.5 text-xs text-[var(--ui-ink-secondary)]">
            {formatFileBytes(totalVaultBytes)} stored in your cloud vault
          </div>
        </div>

        <div className="rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--ui-ink-muted)]">
            <span className="inline-flex items-center gap-1.5 font-mono-tabular uppercase tracking-[0.12em]">
              <span>Studio Renders</span>
              <HelpTipInfoButton id="vault.exports" />
            </span>
            <FileAudio className="h-4 w-4 text-[var(--ui-accent)]" />
          </div>
          <div className="font-mono-tabular mt-2 text-2xl font-semibold text-[var(--ui-ink)]">
            {cloudAudioMeta.length}
          </div>
          <div className="mt-0.5 text-xs text-[var(--ui-ink-secondary)]">
            {formatFileBytes(totalCloudAudioBytes)} auto-synced music &amp; cast voices
          </div>
        </div>

        <div className="rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--ui-ink-muted)]">
            <span className="font-mono-tabular uppercase tracking-[0.12em]">
              Max File Capacity
            </span>
            <Cloud className="h-4 w-4 text-[var(--ui-accent)]" />
          </div>
          <div className="font-mono-tabular mt-2 text-2xl font-semibold text-[var(--ui-ink)]">
            {formatFileBytes(MAX_FIREBASE_STORAGE_BYTES)}
          </div>
          <div className="mt-0.5 text-xs text-[var(--ui-ink-secondary)]">
            Resumable Cloud Storage ({formatFileBytes(MAX_FIRESTORE_CHUNKED_BYTES)} instant chunked fallback)
          </div>
        </div>
      </div>

      {/* Notices & Errors */}
      {notice && (
        <div className="flex items-center justify-between gap-2 rounded border border-[var(--ui-accent)]/40 bg-[var(--ui-surface)] px-3.5 py-2.5 text-xs text-[var(--ui-ink)]">
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0 text-[var(--ui-accent)]" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notice"
            className="text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded border border-red-500/40 bg-red-950/20 px-3.5 py-2.5 text-xs text-red-400"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            aria-label="Dismiss error"
            className="opacity-75 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Admin Quick-Start Default Library Publisher */}
      {isAdmin && userUid && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] px-4 py-3.5">
          <div className="flex items-center gap-3">
            <Music className="h-4 w-4 shrink-0 text-[var(--ui-accent)]" />
            <div className="text-xs">
              <div className="font-semibold text-[var(--ui-ink)]">
                Shared Quick-Start Defaults for All User Profiles
              </div>
              <div className="text-[var(--ui-ink-secondary)]">
                {quickStartStatus ||
                  "Publish locally cached default-script MP3s, cast voices, and composed scores to every profile as a quick start. User-generated tracks remain strictly private."}
              </div>
            </div>
          </div>
          <button
            type="button"
            data-testid="vault-publish-quickstart-btn"
            disabled={publishingQuickStart}
            onClick={() => {
              setPublishingQuickStart(true);
              setErrorMsg(null);
              setNotice(null);
              setQuickStartStatus("Scanning cached default plays…");
              void (async () => {
                try {
                  const res = await publishAllCachedDefaultsToQuickStart(
                    userUid,
                    (msg) => setQuickStartStatus(msg)
                  );
                  const total =
                    res.musicPublished +
                    res.voicePublished +
                    res.scoresPublished;
                  setQuickStartStatus(null);
                  setNotice(
                    total > 0
                      ? `Published Quick-Start defaults to all user profiles: ${res.musicPublished} music MP3(s), ${res.voicePublished} cast voice track(s), and ${res.scoresPublished} composed score(s).`
                      : "No cached default-play recordings were found in this browser yet."
                  );
                  await refreshVault();
                } catch (err) {
                  setQuickStartStatus(null);
                  setErrorMsg(
                    err instanceof Error
                      ? err.message
                      : "Could not publish Quick-Start default tracks."
                  );
                } finally {
                  setPublishingQuickStart(false);
                }
              })();
            }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-accent)] bg-[var(--ui-accent)] px-3 py-1.5 text-xs font-medium text-[var(--ui-accent-ink)] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {publishingQuickStart ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CloudUpload className="h-3.5 w-3.5" />
            )}
            <span>
              {publishingQuickStart
                ? "Publishing Defaults…"
                : "Publish Cached Defaults to All Profiles"}
            </span>
          </button>
        </div>
      )}

      {/* One-Click Sync for Local Observatory Films & Visuals */}
      {unsyncedCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--ui-radius-card)] border border-[var(--ui-accent)]/35 bg-[var(--ui-surface-subtle)] px-4 py-3">
          <div className="flex items-center gap-3">
            <HardDrive className="h-4 w-4 shrink-0 text-[var(--ui-accent)]" />
            <div className="text-xs">
              <div className="font-semibold text-[var(--ui-ink)]">
                {unsyncedCount} local Observatory{" "}
                {unsyncedCount === 1 ? "media file" : "media files"} ready for cloud backup
              </div>
              <div className="text-[var(--ui-ink-secondary)]">
                {unsyncedLocalItems.missingFilms.length} concert{" "}
                {unsyncedLocalItems.missingFilms.length === 1 ? "film" : "films"} ·{" "}
                {unsyncedLocalItems.missingVisuals.length} stage{" "}
                {unsyncedLocalItems.missingVisuals.length === 1 ? "visual" : "visuals"} currently saved only in this browser.
              </div>
            </div>
          </div>
          <button
            type="button"
            disabled={syncingLocal || Boolean(uploadProgress)}
            onClick={() => void handleSyncLocalMediaToCloud()}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded bg-[var(--ui-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)] disabled:opacity-50"
          >
            {syncingLocal ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CloudUpload className="h-3.5 w-3.5" />
            )}
            <span>
              {syncingLocal ? "Backing up…" : "Back Up Local Media to Cloud"}
            </span>
          </button>
        </div>
      )}

      {/* Drag & Drop Large File Uploader */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          if (e.dataTransfer.files?.length) {
            void handleUploadFiles(e.dataTransfer.files);
          }
        }}
        className={`rounded-[var(--ui-radius-card)] border border-dashed p-5 transition-colors ${
          dragActive
            ? "border-[var(--ui-accent)] bg-[var(--ui-surface-subtle)]"
            : "border-[var(--ui-border-strong)] bg-[var(--ui-surface)]"
        }`}
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-[var(--ui-border)] bg-[var(--ui-bg)]">
              <CloudUpload className="h-5 w-5 text-[var(--ui-accent)]" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[var(--ui-ink)]">
                Upload Large Media or Conservatory Files
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ui-ink-secondary)]">
                Drag and drop files here or browse. Supports WAV, MP3, FLAC, OGG, M4A,
                MP4, WebM, MOV, PNG, JPG, WebP, PDF, MIDI, and TXT (up to 2 GiB per file).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Upload file category"
              value={uploadCategory}
              onChange={(e) =>
                setUploadCategory(e.target.value as "auto" | VaultFileCategory)
              }
              className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
            >
              {UPLOAD_CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={uploadDescription}
              onChange={(e) => setUploadDescription(e.target.value)}
              placeholder="Optional note (act, take, conductor…)"
              maxLength={200}
              className="w-52 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
            />

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="audio/*,video/mp4,video/webm,video/quicktime,image/png,image/jpeg,image/webp,application/pdf,.mid,.midi,.txt"
              onChange={(e) => {
                if (e.target.files?.length) {
                  void handleUploadFiles(e.target.files);
                  e.target.value = "";
                }
              }}
              className="hidden"
            />

            <button
              type="button"
              data-testid="vault-upload-btn"
              disabled={Boolean(uploadProgress)}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded bg-[var(--ui-accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)] disabled:opacity-50"
            >
              <CloudUpload className="h-3.5 w-3.5" />
              <span>Choose Files</span>
            </button>
          </div>
        </div>

        {/* Active Upload Progress Bar */}
        {uploadProgress && (
          <div className="mt-4 space-y-2 border-t border-[var(--ui-border)] pt-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-medium text-[var(--ui-ink)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--ui-accent)]" />
                <span className="truncate">{uploadProgress.fileName}</span>
              </div>
              <div className="flex items-center gap-3 font-mono-tabular text-[11px] text-[var(--ui-ink-secondary)]">
                <span>
                  {formatFileBytes(uploadProgress.bytesTransferred)} /{" "}
                  {formatFileBytes(uploadProgress.totalBytes)} ({uploadProgress.percent}%)
                </span>
                <button
                  type="button"
                  onClick={() => abortControllerRef.current?.abort()}
                  className="rounded border border-[var(--ui-border)] px-2 py-0.5 text-[11px] text-[var(--ui-ink)] hover:border-red-400 hover:text-red-400"
                >
                  Cancel
                </button>
              </div>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded bg-[var(--ui-bg)]">
              <div
                className="h-full bg-[var(--ui-accent)] transition-[width] duration-200"
                style={{ width: `${uploadProgress.percent}%` }}
              />
            </div>
            <div className="text-[11px] text-[var(--ui-ink-muted)]">
              {uploadProgress.stage}
            </div>
          </div>
        )}
      </div>

      {/* Inline Media Preview Panel */}
      {preview && (
        <div className="rounded-[var(--ui-radius-card)] border border-[var(--ui-accent)]/40 bg-[var(--ui-surface)] p-4">
          <div className="mb-3 flex items-center justify-between gap-3 border-b border-[var(--ui-border)] pb-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <CategoryIcon category={preview.file.category} />
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-[var(--ui-ink)]">
                  {preview.file.fileName}
                </div>
                <div className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                  {formatFileBytes(preview.file.byteLength)} · {preview.file.mimeType} ·{" "}
                  {preview.file.storageBackend === "firebase_storage"
                    ? "Firebase Cloud Storage"
                    : `Firestore Cloud (${preview.file.chunkCount} chunks)`}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleDownload(preview.file)}
                className="inline-flex items-center gap-1 rounded border border-[var(--ui-border)] px-2.5 py-1 text-xs text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download</span>
              </button>
              <button
                type="button"
                onClick={handleClosePreview}
                aria-label="Close preview"
                className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--ui-border)] text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {preview.file.mimeType.startsWith("audio/") && (
            <audio
              src={preview.url}
              controls
              autoPlay
              className="w-full"
            />
          )}
          {preview.file.mimeType.startsWith("video/") && (
            <video
              src={preview.url}
              controls
              autoPlay
              className="max-h-[440px] w-full rounded bg-black"
            />
          )}
          {preview.file.mimeType.startsWith("image/") && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview.url}
              alt={preview.file.fileName}
              className="mx-auto max-h-[460px] rounded border border-[var(--ui-border)] object-contain"
            />
          )}
          {!preview.file.mimeType.startsWith("audio/") &&
            !preview.file.mimeType.startsWith("video/") &&
            !preview.file.mimeType.startsWith("image/") && (
              <div className="py-4 text-center text-xs text-[var(--ui-ink-secondary)]">
                Inline preview is not available for {preview.file.mimeType}. Use the
                Download button above to open this file locally.
              </div>
            )}
        </div>
      )}

      {/* Filter Bar & File List */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORY_TABS.map((tab) => {
              const active = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveCategory(tab.id)}
                  className={`whitespace-nowrap rounded border px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                      : "border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-ink-secondary)] hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-ink)]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ui-ink-muted)]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search files…"
                className="w-48 sm:w-56 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] py-1.5 pl-8 pr-3 text-xs text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
              />
            </div>
            <select
              aria-label="Sort vault files"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "newest" | "largest" | "name")
              }
              className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
            >
              <option value="newest">Sort: Newest</option>
              <option value="largest">Sort: Largest</option>
              <option value="name">Sort: Name (A–Z)</option>
            </select>
          </div>
        </div>

        <div className="overflow-hidden rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)]">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-14 text-xs text-[var(--ui-ink-muted)]">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Loading your Cloud File Vault…</span>
            </div>
          ) : filteredFiles.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <FolderArchive className="mx-auto h-7 w-7 text-[var(--ui-ink-muted)] opacity-60" />
              <div className="mt-2 text-sm font-medium text-[var(--ui-ink)]">
                {files.length === 0
                  ? "Your Cloud File Vault is ready"
                  : "No files match your current filter"}
              </div>
              <p className="mx-auto mt-1 max-w-md text-xs text-[var(--ui-ink-secondary)]">
                Upload large orchestral masters, concert films, stage visuals, or master
                score PDFs above. Generated Studio concert films and stage visuals also
                back up here automatically when you are signed in.
              </p>
              {(searchQuery.trim() !== "" || activeCategory !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setActiveCategory("all");
                  }}
                  className="mt-4 inline-flex min-h-[34px] items-center rounded border border-[var(--ui-accent)] bg-[var(--ui-bg)] px-3.5 text-xs font-semibold text-[var(--ui-accent)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)]"
                >
                  Clear search &amp; filter
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-[var(--ui-border)]">
              {filteredFiles.map((file) => {
                const isBusy = busyFileId === file.id;
                const canPreview =
                  file.mimeType.startsWith("audio/") ||
                  file.mimeType.startsWith("video/") ||
                  file.mimeType.startsWith("image/");

                return (
                  <div
                    key={file.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[var(--ui-surface-subtle)]/50"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-[var(--ui-border)] bg-[var(--ui-bg)]">
                        <CategoryIcon category={file.category} />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-[var(--ui-ink)]">
                          {file.fileName}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                          <span>{categoryLabel(file.category)}</span>
                          <span>·</span>
                          <span>{formatFileBytes(file.byteLength)}</span>
                          <span>·</span>
                          <span>
                            {file.storageBackend === "firebase_storage"
                              ? "Cloud Storage"
                              : "Cloud Profile"}
                          </span>
                          {file.updatedAtIso && (
                            <>
                              <span>·</span>
                              <span>{formatDateLabel(file.updatedAtIso)}</span>
                            </>
                          )}
                        </div>
                        {file.description && (
                          <div className="mt-0.5 truncate text-xs text-[var(--ui-ink-secondary)]">
                            {file.description}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {canPreview && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleOpenPreview(file)}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-50"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Play className="h-3 w-3" />
                          )}
                          <span>Preview</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDownload(file)}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-50"
                      >
                        <Download className="h-3 w-3" />
                        <span>Download</span>
                      </button>

                      {confirmDeleteId === file.id ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDelete(file)}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-red-500/60 bg-red-950/30 px-2.5 py-1 text-xs font-semibold text-red-400 hover:bg-red-950/50"
                        >
                          <span>Confirm Delete</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(file.id)}
                          aria-label={`Delete ${file.fileName}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-muted)] hover:border-red-400 hover:text-red-400 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Subtle Storage Capacity Note */}
      {!hasCloudStorageFiles && (
        <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-4 py-3 text-xs text-[var(--ui-ink-secondary)]">
          <span className="font-semibold text-[var(--ui-ink)]">
            Up to 2 GiB per file:
          </span>{" "}
          Uploads automatically use Firebase Cloud Storage when enabled on your Firebase
          project bucket (<span className="font-mono-tabular">storage.rules</span> is
          included in this project), and seamlessly use chunked cloud profile storage (up
          to 126.6 MiB per file) out of the box with zero extra setup.
        </div>
      )}
    </div>
  );
}
