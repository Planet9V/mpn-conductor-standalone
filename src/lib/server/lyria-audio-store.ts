import crypto from "crypto";
import fs from "fs/promises";
import os from "os";
import path from "path";
import type { LyriaModelId } from "@/lib/psychometric-calculus";

export interface SavedLyriaTrackMeta {
  trackId: string;
  ownerId: string;
  playKey: string;
  sceneId: string;
  model: LyriaModelId;
  mimeType: string;
  byteLength: number;
  durationSec?: number;
  lyrics: string;
  compiledPrompt: string;
  notice?: string;
  filename: string;
  createdAtIso: string;
  updatedAtMs: number;
}

const TRACK_ID_PATTERN = /^[a-zA-Z0-9_-]{8,80}$/;
const MAX_SAVED_TRACKS = 200;
const MAX_TOTAL_STORE_BYTES = 1024 * 1024 * 1024; // 1 GB safety cap

function getStoreDir(): string {
  const configured = process.env.MPN_LYRIA_STORE_DIR?.trim();
  if (configured) {
    return path.resolve(configured);
  }
  return path.resolve(os.tmpdir(), "mpn-lyria-saved-music");
}

function getIndexFilePath(storeDir: string): string {
  return path.join(storeDir, "index.json");
}

function resolveSafeChildPath(storeDir: string, filename: string): string {
  const base = path.resolve(storeDir);
  const resolved = path.resolve(base, filename);
  if (resolved !== base && !resolved.startsWith(base + path.sep)) {
    throw new Error("Invalid storage path.");
  }
  return resolved;
}

export function isValidSavedTrackId(trackId: string): boolean {
  return TRACK_ID_PATTERN.test(trackId);
}

function sanitizeKey(value: string | undefined, fallback: string): string {
  const clean = String(value ?? "")
    .trim()
    .slice(0, 128)
    .replace(/[^a-zA-Z0-9_.:-]/g, "-");
  return clean || fallback;
}

function extensionForMime(mimeType: string): "mp3" | "wav" {
  return mimeType.toLowerCase().includes("wav") ? "wav" : "mp3";
}

async function ensureStoreDir(storeDir: string): Promise<void> {
  await fs.mkdir(storeDir, { recursive: true });
}

async function readIndex(storeDir: string): Promise<SavedLyriaTrackMeta[]> {
  try {
    const raw = await fs.readFile(getIndexFilePath(storeDir), "utf8");
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as SavedLyriaTrackMeta[]) : [];
  } catch {
    return [];
  }
}

async function writeIndex(
  storeDir: string,
  records: SavedLyriaTrackMeta[]
): Promise<void> {
  const target = getIndexFilePath(storeDir);
  const tmp = `${target}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(records, null, 2), "utf8");
  await fs.rename(tmp, target);
}

async function pruneStore(
  storeDir: string,
  records: SavedLyriaTrackMeta[]
): Promise<SavedLyriaTrackMeta[]> {
  const sorted = [...records].sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  const kept: SavedLyriaTrackMeta[] = [];
  const evicted: SavedLyriaTrackMeta[] = [];
  let runningBytes = 0;

  for (const item of sorted) {
    if (
      kept.length < MAX_SAVED_TRACKS &&
      runningBytes + item.byteLength <= MAX_TOTAL_STORE_BYTES
    ) {
      kept.push(item);
      runningBytes += item.byteLength;
    } else {
      evicted.push(item);
    }
  }

  for (const old of evicted) {
    try {
      const target = resolveSafeChildPath(storeDir, old.filename);
      await fs.unlink(target);
    } catch {
      // Ignore already-deleted files
    }
  }

  return kept;
}

/**
 * Persists a genuinely rendered Lyria 3 audio master buffer to server-side disk
 * storage scoped to the authenticated owner, returning its durable track metadata.
 */
export async function saveLyriaAudioRecord(args: {
  ownerId: string;
  playKey?: string;
  sceneId?: string;
  model: LyriaModelId;
  mimeType: string;
  audioBuffer: Buffer;
  durationSec?: number;
  lyrics?: string;
  compiledPrompt?: string;
  notice?: string;
}): Promise<SavedLyriaTrackMeta> {
  if (!args.audioBuffer || args.audioBuffer.length < 256) {
    throw new Error("Cannot save empty or truncated Lyria 3 audio buffer.");
  }

  const storeDir = getStoreDir();
  await ensureStoreDir(storeDir);

  const ownerId = sanitizeKey(args.ownerId, "anonymous");
  const playKey = sanitizeKey(args.playKey, "default-play");
  const sceneId = sanitizeKey(args.sceneId, "scene-0");
  const ext = extensionForMime(args.mimeType);
  const trackId = `lyria_${Date.now().toString(36)}_${crypto.randomBytes(6).toString("hex")}`;
  const filename = `${trackId}.${ext}`;
  const filePath = resolveSafeChildPath(storeDir, filename);

  await fs.writeFile(filePath, args.audioBuffer);

  const nowMs = Date.now();
  const record: SavedLyriaTrackMeta = {
    trackId,
    ownerId,
    playKey,
    sceneId,
    model: args.model,
    mimeType: args.mimeType || (ext === "wav" ? "audio/wav" : "audio/mpeg"),
    byteLength: args.audioBuffer.length,
    durationSec: args.durationSec,
    lyrics: String(args.lyrics ?? "").slice(0, 24000),
    compiledPrompt: String(args.compiledPrompt ?? "").slice(0, 16000),
    notice: args.notice ? String(args.notice).slice(0, 500) : undefined,
    filename,
    createdAtIso: new Date(nowMs).toISOString(),
    updatedAtMs: nowMs,
  };

  const existing = await readIndex(storeDir);
  // Replace any older saved take for the exact same (ownerId, playKey, sceneId) while keeping disk clean
  const superseded = existing.filter(
    (r) =>
      r.ownerId === ownerId && r.playKey === playKey && r.sceneId === sceneId
  );
  for (const old of superseded) {
    try {
      await fs.unlink(resolveSafeChildPath(storeDir, old.filename));
    } catch {
      // Ignore missing old audio file
    }
  }

  const remaining = existing.filter(
    (r) =>
      !(r.ownerId === ownerId && r.playKey === playKey && r.sceneId === sceneId)
  );
  const pruned = await pruneStore(storeDir, [record, ...remaining]);
  await writeIndex(storeDir, pruned);

  return record;
}

export async function listSavedLyriaTracksForOwner(
  ownerId: string,
  playKeys?: string[]
): Promise<SavedLyriaTrackMeta[]> {
  const storeDir = getStoreDir();
  const all = await readIndex(storeDir);
  const cleanOwner = sanitizeKey(ownerId, "anonymous");
  const keySet =
    playKeys && playKeys.length > 0
      ? new Set(playKeys.map((k) => sanitizeKey(k, "")).filter(Boolean))
      : null;

  return all
    .filter((r) => {
      if (r.ownerId !== cleanOwner) return false;
      if (keySet && !keySet.has(r.playKey)) return false;
      return true;
    })
    .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
}

export async function readSavedLyriaAudioBuffer(
  trackId: string,
  ownerId: string
): Promise<{ meta: SavedLyriaTrackMeta; audioBuffer: Buffer } | null> {
  if (!isValidSavedTrackId(trackId)) return null;
  const storeDir = getStoreDir();
  const all = await readIndex(storeDir);
  const cleanOwner = sanitizeKey(ownerId, "anonymous");
  const meta = all.find(
    (r) => r.trackId === trackId && r.ownerId === cleanOwner
  );
  if (!meta) return null;

  try {
    const filePath = resolveSafeChildPath(storeDir, meta.filename);
    const audioBuffer = await fs.readFile(filePath);
    if (!audioBuffer || audioBuffer.length === 0) return null;
    return { meta, audioBuffer };
  } catch {
    return null;
  }
}
