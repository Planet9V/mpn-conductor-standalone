import type {
  RenderedLyriaTrack,
  VoiceAuditionTrack,
} from "@/context/AppProviders";
import type { AiComposedStavePayload } from "./psychometric-calculus";

export type ObservatoryScopeKind = "scene" | "act" | "play" | "actor" | "part";

export interface SavedVisualAsset {
  key: string;
  playKey: string;
  playTitle: string;
  scope: ObservatoryScopeKind;
  scopeLabel: string;
  kind: "keyframe_plate" | "cinema_clip";
  name: string;
  mimeType: string;
  dataUrl: string;
  model: string;
  interactionId?: string | null;
  promptUsed: string;
  byteLength: number;
  updatedAt: number;
}

export interface SavedConcertFilm {
  key: string;
  playKey: string;
  playTitle: string;
  scope: ObservatoryScopeKind;
  scopeLabel: string;
  name: string;
  mimeType: string;
  durationSec: number;
  audioSourceLabel: string;
  hasCinemaBackdrop: boolean;
  resolutionLabel?: string;
  venueLabel?: string;
  directorPresetName?: string;
  thumbnailDataUrl?: string;
  blob: Blob;
  byteLength: number;
  updatedAt: number;
}

export interface PlayAudioCacheSummary {
  playKey: string;
  musicSceneKeys: string[];
  voiceSceneKeys: string[];
  composedSceneKeys: string[];
  totalTracks: number;
  latestUpdatedAt: number;
}

export interface PlaySessionCacheSnapshot {
  composedStavesByScene: Record<string, AiComposedStavePayload[]>;
  renderedSuite: Record<string, RenderedLyriaTrack>;
  renderedVoiceSuite: Record<string, VoiceAuditionTrack>;
  totalEntries: number;
}

interface CacheEntryRecord<T = unknown> {
  key: string;
  playKey: string;
  sceneKey: string;
  kind: "score" | "music" | "voice";
  payload: T;
  updatedAt: number;
}

const DB_NAME = "mpn_conservatory_session_cache_v2";
const DB_VERSION = 1;
const STORE_SESSION = "session_entries";
const STORE_VISUALS = "visual_assets";
const STORE_FILMS = "concert_films";
const MAX_SESSION_ENTRIES = 80;

/**
 * Deterministic play cache key normalizer (prefers explicit ID, else slugified title).
 */
export function normalizePlayCacheKey(
  scriptId: string | null | undefined,
  title: string
): string {
  const cleanId = String(scriptId ?? "").trim();
  if (cleanId) return cleanId;
  const slug = String(title ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "untitled-play";
}

export function buildCacheEntryKey(playKey: string, sceneKey: string): string {
  return `${playKey}::${sceneKey}`;
}

/**
 * Deterministically selects the oldest keys to evict when an entry store exceeds maxEntries.
 */
export function selectLruKeysToEvict(
  entries: Array<{ key: string; updatedAt: number }>,
  maxEntries: number
): string[] {
  const cap = Math.max(0, Math.floor(maxEntries));
  if (entries.length <= cap) return [];
  const sorted = [...entries].sort((a, b) => a.updatedAt - b.updatedAt);
  return sorted.slice(0, entries.length - cap).map((e) => e.key);
}

function openCacheDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_SESSION)) {
          db.createObjectStore(STORE_SESSION, { keyPath: "key" });
        }
        if (!db.objectStoreNames.contains(STORE_VISUALS)) {
          db.createObjectStore(STORE_VISUALS, { keyPath: "key" });
        }
        if (!db.objectStoreNames.contains(STORE_FILMS)) {
          db.createObjectStore(STORE_FILMS, { keyPath: "key" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

const memorySessionFallback = new Map<string, CacheEntryRecord>();

async function getAllFromStore<T>(storeName: string): Promise<T[]> {
  const db = await openCacheDb();
  if (!db) {
    if (storeName === STORE_SESSION) {
      return Array.from(memorySessionFallback.values()) as unknown as T[];
    }
    return [];
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, "readonly");
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve((req.result as T[]) ?? []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

async function putInStore<T>(
  storeName: string,
  value: T
): Promise<{ saved: boolean; error?: string }> {
  if (storeName === STORE_SESSION) {
    const rec = value as unknown as CacheEntryRecord;
    if (rec?.key) {
      memorySessionFallback.set(rec.key, rec);
    }
  }
  const db = await openCacheDb();
  if (!db) {
    return {
      saved: storeName === STORE_SESSION,
      error: "IndexedDB unavailable in this browser context; kept in active session memory.",
    };
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => resolve({ saved: true });
      tx.onerror = () => {
        const errMsg = tx.error?.message || "IndexedDB write transaction failed.";
        console.warn(`[studio-session-cache] Failed writing to ${storeName}:`, errMsg);
        resolve({ saved: false, error: errMsg });
      };
      tx.onabort = () => {
        const errMsg = tx.error?.message || "IndexedDB write transaction aborted (quota exceeded).";
        console.warn(`[studio-session-cache] Write aborted on ${storeName}:`, errMsg);
        resolve({ saved: false, error: errMsg });
      };
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "IndexedDB put error.";
      console.warn(`[studio-session-cache] Exception writing to ${storeName}:`, errMsg);
      resolve({ saved: false, error: errMsg });
    }
  });
}

async function deleteFromStore(storeName: string, key: string): Promise<void> {
  if (storeName === STORE_SESSION) {
    memorySessionFallback.delete(key);
  }
  const db = await openCacheDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function enforceSessionLru(): Promise<void> {
  const all = await getAllFromStore<CacheEntryRecord>(STORE_SESSION);
  const toEvict = selectLruKeysToEvict(
    all.map((r) => ({ key: r.key, updatedAt: r.updatedAt })),
    MAX_SESSION_ENTRIES
  );
  for (const k of toEvict) {
    await deleteFromStore(STORE_SESSION, k);
  }
}

export async function loadPlaySessionCache(
  playKey: string,
  fallbackPlayKeys?: string[]
): Promise<PlaySessionCacheSnapshot> {
  const all = await getAllFromStore<CacheEntryRecord>(STORE_SESSION);
  const composedStavesByScene: Record<string, AiComposedStavePayload[]> = {};
  const renderedSuite: Record<string, RenderedLyriaTrack> = {};
  const renderedVoiceSuite: Record<string, VoiceAuditionTrack> = {};
  let totalEntries = 0;

  // Apply fallback keys first (e.g. title slug before Firestore scriptId assignment),
  // then let the primary playKey overwrite with any newer entries.
  const orderedKeys = [
    ...(fallbackPlayKeys ?? []).filter((k) => Boolean(k) && k !== playKey),
    playKey,
  ];
  const keyRank = new Map<string, number>();
  orderedKeys.forEach((k, idx) => keyRank.set(k, idx));

  const matching = all
    .filter((row) => keyRank.has(row.playKey))
    .sort((a, b) => {
      const rankDiff = (keyRank.get(a.playKey) ?? 0) - (keyRank.get(b.playKey) ?? 0);
      return rankDiff !== 0 ? rankDiff : a.updatedAt - b.updatedAt;
    });

  for (const row of matching) {
    totalEntries += 1;
    if (row.kind === "score") {
      composedStavesByScene[row.sceneKey] =
        row.payload as AiComposedStavePayload[];
    } else if (row.kind === "music") {
      renderedSuite[row.sceneKey] = row.payload as RenderedLyriaTrack;
    } else if (row.kind === "voice") {
      renderedVoiceSuite[row.sceneKey] = row.payload as VoiceAuditionTrack;
    }
  }

  return {
    composedStavesByScene,
    renderedSuite,
    renderedVoiceSuite,
    totalEntries,
  };
}

export async function saveComposedScoreToCache(
  playKey: string,
  sceneKey: string,
  staves: AiComposedStavePayload[]
): Promise<void> {
  await putInStore<CacheEntryRecord<AiComposedStavePayload[]>>(STORE_SESSION, {
    key: `score::${buildCacheEntryKey(playKey, sceneKey)}`,
    playKey,
    sceneKey,
    kind: "score",
    payload: staves,
    updatedAt: Date.now(),
  });
  await enforceSessionLru();
}

export async function deleteComposedScoreFromCache(
  playKey: string,
  sceneKey: string
): Promise<void> {
  await deleteFromStore(
    STORE_SESSION,
    `score::${buildCacheEntryKey(playKey, sceneKey)}`
  );
}

export async function saveMusicRenderToCache(
  playKey: string,
  sceneKey: string,
  track: RenderedLyriaTrack
): Promise<{ saved: boolean; error?: string }> {
  const result = await putInStore<CacheEntryRecord<RenderedLyriaTrack>>(
    STORE_SESSION,
    {
      key: `music::${buildCacheEntryKey(playKey, sceneKey)}`,
      playKey,
      sceneKey,
      kind: "music",
      payload: track,
      updatedAt: Date.now(),
    }
  );
  if (result.saved) {
    await enforceSessionLru();
  }
  return result;
}

export async function getMusicRenderFromCache(
  playKey: string,
  sceneKey: string
): Promise<RenderedLyriaTrack | null> {
  const snapshot = await loadPlaySessionCache(playKey);
  return snapshot.renderedSuite[sceneKey] ?? null;
}

export async function saveVoiceRenderToCache(
  playKey: string,
  sceneKey: string,
  track: VoiceAuditionTrack
): Promise<{ saved: boolean; error?: string }> {
  const result = await putInStore<CacheEntryRecord<VoiceAuditionTrack>>(
    STORE_SESSION,
    {
      key: `voice::${buildCacheEntryKey(playKey, sceneKey)}`,
      playKey,
      sceneKey,
      kind: "voice",
      payload: track,
      updatedAt: Date.now(),
    }
  );
  if (result.saved) {
    await enforceSessionLru();
  }
  return result;
}

export async function clearPlaySessionCache(
  playKey: string,
  fallbackPlayKeys?: string[]
): Promise<void> {
  const keySet = new Set([playKey, ...(fallbackPlayKeys ?? [])].filter(Boolean));
  const all = await getAllFromStore<CacheEntryRecord>(STORE_SESSION);
  for (const row of all) {
    if (keySet.has(row.playKey)) {
      await deleteFromStore(STORE_SESSION, row.key);
    }
  }
}

export async function listAllCachedAudioIndex(): Promise<
  Record<string, PlayAudioCacheSummary>
> {
  const all = await getAllFromStore<CacheEntryRecord>(STORE_SESSION);
  const index: Record<string, PlayAudioCacheSummary> = {};
  for (const row of all) {
    if (!index[row.playKey]) {
      index[row.playKey] = {
        playKey: row.playKey,
        musicSceneKeys: [],
        voiceSceneKeys: [],
        composedSceneKeys: [],
        totalTracks: 0,
        latestUpdatedAt: row.updatedAt,
      };
    }
    const entry = index[row.playKey];
    entry.latestUpdatedAt = Math.max(entry.latestUpdatedAt, row.updatedAt);
    if (row.kind === "music" && !entry.musicSceneKeys.includes(row.sceneKey)) {
      entry.musicSceneKeys.push(row.sceneKey);
    } else if (row.kind === "voice" && !entry.voiceSceneKeys.includes(row.sceneKey)) {
      entry.voiceSceneKeys.push(row.sceneKey);
    } else if (row.kind === "score" && !entry.composedSceneKeys.includes(row.sceneKey)) {
      entry.composedSceneKeys.push(row.sceneKey);
    }
    entry.totalTracks = entry.musicSceneKeys.length + entry.voiceSceneKeys.length;
  }
  return index;
}

export interface CachedHeroSceneAudio {
  playKey: string;
  sceneKey: string;
  music: RenderedLyriaTrack | null;
  voice: VoiceAuditionTrack | null;
  matchedExactChapel: boolean;
}

/**
 * Locates the cached Hamlet Act III, Scene 3 ("The Chapel & The Suspended Blade",
 * sceneKey "hamlet-3-3") orchestral Lyria MP3 and paired cast voices WAV in the
 * browser's IndexedDB session cache.
 */
export async function findHeroChapelAudioInCache(): Promise<CachedHeroSceneAudio | null> {
  const all = await getAllFromStore<CacheEntryRecord>(STORE_SESSION);
  if (!all.length) return null;

  const musicRows = all.filter((r) => r.kind === "music");
  const voiceRows = all.filter((r) => r.kind === "voice");

  const scoreMusicRow = (row: CacheEntryRecord): number => {
    const track = row.payload as RenderedLyriaTrack | undefined;
    if (!track?.audioDataUrl) return -1;
    let score = 0;
    const sk = `${row.sceneKey} ${track.sceneId ?? ""}`.toLowerCase();
    const prompt = `${track.compiledPrompt ?? ""} ${track.lyrics ?? ""}`.toLowerCase();

    if (sk.includes("hamlet-3-3")) score += 2000;
    else if (prompt.includes("chapel") || prompt.includes("suspended blade")) score += 1000;
    if (track.model !== "score-exact-wav") score += 200;
    return score;
  };

  const rankedMusic = musicRows
    .map((row) => ({ row, score: scoreMusicRow(row) }))
    .filter((item) => item.score >= 0)
    .sort((a, b) =>
      b.score !== a.score ? b.score - a.score : b.row.updatedAt - a.row.updatedAt
    );

  // Strictly prefer an exact Act III, Scene 3 (The Chapel & The Suspended Blade) match
  const exactMusic = rankedMusic.find((item) => item.score >= 1000);
  const chosenMusic = exactMusic ?? rankedMusic[0] ?? null;

  if (chosenMusic) {
    const { playKey, sceneKey } = chosenMusic.row;
    const matchingVoices = voiceRows
      .filter((v) => v.playKey === playKey && v.sceneKey === sceneKey)
      .sort((a, b) => b.updatedAt - a.updatedAt);
    const fallbackChapelVoices = voiceRows
      .filter((v) => {
        const vt = v.payload as VoiceAuditionTrack | undefined;
        return `${v.sceneKey} ${vt?.sceneId ?? ""}`.toLowerCase().includes("hamlet-3-3");
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);
    const pairedVoice = matchingVoices[0] ?? fallbackChapelVoices[0] ?? null;

    return {
      playKey,
      sceneKey,
      music: chosenMusic.row.payload as RenderedLyriaTrack,
      voice: pairedVoice ? (pairedVoice.payload as VoiceAuditionTrack) : null,
      matchedExactChapel: chosenMusic.score >= 1000,
    };
  }

  // Fallback if only voice track for hamlet-3-3 is cached
  const exactVoice = voiceRows.find((v) => {
    const vt = v.payload as VoiceAuditionTrack | undefined;
    return `${v.sceneKey} ${vt?.sceneId ?? ""}`.toLowerCase().includes("hamlet-3-3");
  });
  if (exactVoice) {
    return {
      playKey: exactVoice.playKey,
      sceneKey: exactVoice.sceneKey,
      music: null,
      voice: exactVoice.payload as VoiceAuditionTrack,
      matchedExactChapel: true,
    };
  }

  return null;
}

export interface CachedAudioCandidate {
  id: string;
  playKey: string;
  sceneKey: string;
  music: RenderedLyriaTrack;
  voice: VoiceAuditionTrack | null;
  updatedAt: number;
  byteLength: number;
  model: string;
  language: string;
  isDefaultPresetPlay: boolean;
}

const DEFAULT_PRESET_SCENE_PREFIXES = [
  "hamlet-",
  "macbeth-",
  "oedipus-",
  "antigone-",
];

const DEFAULT_PRESET_PLAY_KEYWORDS = [
  "hamlet",
  "macbeth",
  "oedipus",
  "antigone",
];

export function isDefaultPresetKeyOrScene(
  playKey: string,
  sceneKey: string
): boolean {
  const pk = String(playKey || "").toLowerCase();
  const sk = String(sceneKey || "").toLowerCase();
  if (DEFAULT_PRESET_SCENE_PREFIXES.some((p) => sk.startsWith(p))) return true;
  if (DEFAULT_PRESET_PLAY_KEYWORDS.some((k) => pk.includes(k))) return true;
  return false;
}

/**
 * Lists EVERY cached music track in IndexedDB (sorted newest-first) along with
 * any paired cast voice track so the administrator can audition and explicitly
 * choose the exact recording for the Front Page Hero or Quick-Start library.
 */
export async function listAllCachedAudioCandidates(): Promise<
  CachedAudioCandidate[]
> {
  const all = await getAllFromStore<CacheEntryRecord>(STORE_SESSION);
  if (!all.length) return [];

  const musicRows = all
    .filter((r) => r.kind === "music")
    .sort((a, b) => b.updatedAt - a.updatedAt);
  const voiceRows = all
    .filter((r) => r.kind === "voice")
    .sort((a, b) => b.updatedAt - a.updatedAt);

  const candidates: CachedAudioCandidate[] = [];
  for (const row of musicRows) {
    const track = row.payload as RenderedLyriaTrack | undefined;
    if (!track?.audioDataUrl) continue;

    const pairedVoice =
      voiceRows.find(
        (v) => v.playKey === row.playKey && v.sceneKey === row.sceneKey
      ) ??
      voiceRows.find((v) => v.sceneKey === row.sceneKey) ??
      null;

    const voicePayload = pairedVoice
      ? (pairedVoice.payload as VoiceAuditionTrack)
      : null;

    candidates.push({
      id: row.key,
      playKey: row.playKey,
      sceneKey: row.sceneKey,
      music: track,
      voice: voicePayload,
      updatedAt: row.updatedAt,
      byteLength:
        track.byteLength || Math.round((track.audioDataUrl.length * 3) / 4),
      model: track.model || "lyria-3-pro-preview",
      language: voicePayload?.language || "",
      isDefaultPresetPlay: isDefaultPresetKeyOrScene(row.playKey, row.sceneKey),
    });
  }

  return candidates;
}

export interface CachedDefaultQuickStartBundle {
  music: Array<{
    playKey: string;
    sceneKey: string;
    track: RenderedLyriaTrack;
    updatedAt: number;
  }>;
  voices: Array<{
    playKey: string;
    sceneKey: string;
    track: VoiceAuditionTrack;
    updatedAt: number;
  }>;
  scores: Array<{
    playKey: string;
    sceneKey: string;
    staves: AiComposedStavePayload[];
    updatedAt: number;
  }>;
}

/**
 * Extracts all locally cached music tracks, voice tracks, and composed scores
 * belonging to the built-in default Conservatory scripts so the admin can
 * publish them as shared Quick-Start assets for every user profile.
 */
export async function listAllCachedDefaultQuickStartItems(): Promise<CachedDefaultQuickStartBundle> {
  const all = await getAllFromStore<CacheEntryRecord>(STORE_SESSION);
  const music: CachedDefaultQuickStartBundle["music"] = [];
  const voices: CachedDefaultQuickStartBundle["voices"] = [];
  const scores: CachedDefaultQuickStartBundle["scores"] = [];

  for (const row of all) {
    if (!isDefaultPresetKeyOrScene(row.playKey, row.sceneKey)) continue;
    if (row.kind === "music") {
      const track = row.payload as RenderedLyriaTrack | undefined;
      if (track?.audioDataUrl) {
        music.push({
          playKey: row.playKey,
          sceneKey: row.sceneKey,
          track,
          updatedAt: row.updatedAt,
        });
      }
    } else if (row.kind === "voice") {
      const track = row.payload as VoiceAuditionTrack | undefined;
      if (track?.audioDataUrl) {
        voices.push({
          playKey: row.playKey,
          sceneKey: row.sceneKey,
          track,
          updatedAt: row.updatedAt,
        });
      }
    } else if (row.kind === "score") {
      const staves = row.payload as AiComposedStavePayload[] | undefined;
      if (Array.isArray(staves) && staves.length > 0) {
        scores.push({
          playKey: row.playKey,
          sceneKey: row.sceneKey,
          staves,
          updatedAt: row.updatedAt,
        });
      }
    }
  }

  music.sort((a, b) => b.updatedAt - a.updatedAt);
  voices.sort((a, b) => b.updatedAt - a.updatedAt);
  scores.sort((a, b) => b.updatedAt - a.updatedAt);

  return { music, voices, scores };
}

export async function listVisualAssets(): Promise<SavedVisualAsset[]> {
  const rows = await getAllFromStore<SavedVisualAsset>(STORE_VISUALS);
  return rows.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveVisualAsset(asset: SavedVisualAsset): Promise<void> {
  await putInStore(STORE_VISUALS, asset);
}

export async function deleteVisualAsset(key: string): Promise<void> {
  await deleteFromStore(STORE_VISUALS, key);
}

export async function renameVisualAsset(
  key: string,
  newName: string
): Promise<void> {
  const all = await listVisualAssets();
  const target = all.find((a) => a.key === key);
  if (!target) return;
  await putInStore(STORE_VISUALS, {
    ...target,
    name: newName.trim() || target.name,
    updatedAt: Date.now(),
  });
}

export async function listConcertFilms(): Promise<SavedConcertFilm[]> {
  const rows = await getAllFromStore<SavedConcertFilm>(STORE_FILMS);
  return rows.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveConcertFilm(film: SavedConcertFilm): Promise<void> {
  await putInStore(STORE_FILMS, film);
}

export async function deleteConcertFilm(key: string): Promise<void> {
  await deleteFromStore(STORE_FILMS, key);
}

export async function renameConcertFilm(
  key: string,
  newName: string
): Promise<void> {
  const all = await listConcertFilms();
  const target = all.find((f) => f.key === key);
  if (!target) return;
  await putInStore(STORE_FILMS, {
    ...target,
    name: newName.trim() || target.name,
    updatedAt: Date.now(),
  });
}
