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

async function getAllFromStore<T>(storeName: string): Promise<T[]> {
  const db = await openCacheDb();
  if (!db) return [];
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

async function putInStore<T>(storeName: string, value: T): Promise<void> {
  const db = await openCacheDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function deleteFromStore(storeName: string, key: string): Promise<void> {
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
  playKey: string
): Promise<PlaySessionCacheSnapshot> {
  const all = await getAllFromStore<CacheEntryRecord>(STORE_SESSION);
  const composedStavesByScene: Record<string, AiComposedStavePayload[]> = {};
  const renderedSuite: Record<string, RenderedLyriaTrack> = {};
  const renderedVoiceSuite: Record<string, VoiceAuditionTrack> = {};
  let totalEntries = 0;

  for (const row of all) {
    if (row.playKey !== playKey) continue;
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
): Promise<void> {
  await putInStore<CacheEntryRecord<RenderedLyriaTrack>>(STORE_SESSION, {
    key: `music::${buildCacheEntryKey(playKey, sceneKey)}`,
    playKey,
    sceneKey,
    kind: "music",
    payload: track,
    updatedAt: Date.now(),
  });
  await enforceSessionLru();
}

export async function saveVoiceRenderToCache(
  playKey: string,
  sceneKey: string,
  track: VoiceAuditionTrack
): Promise<void> {
  await putInStore<CacheEntryRecord<VoiceAuditionTrack>>(STORE_SESSION, {
    key: `voice::${buildCacheEntryKey(playKey, sceneKey)}`,
    playKey,
    sceneKey,
    kind: "voice",
    payload: track,
    updatedAt: Date.now(),
  });
  await enforceSessionLru();
}

export async function clearPlaySessionCache(playKey: string): Promise<void> {
  const all = await getAllFromStore<CacheEntryRecord>(STORE_SESSION);
  for (const row of all) {
    if (row.playKey === playKey) {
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
