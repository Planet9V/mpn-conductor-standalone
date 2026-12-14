import type {
  ModularConcertProgram,
  SavedPlayScript,
} from "./firestore-service";

const LOCAL_PLAYS_KEY = "mpn_local_plays_v1";
const LOCAL_PROGRAMS_KEY = "mpn_local_programs_v1";

function safeReadArray<T>(key: string): T[] {
  if (typeof window === "undefined" || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function safeWriteArray<T>(key: string, items: T[]): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Gracefully handle quota limits
  }
}

export function listLocalPlays(): SavedPlayScript[] {
  return safeReadArray<SavedPlayScript>(LOCAL_PLAYS_KEY);
}

export function upsertLocalPlay(play: SavedPlayScript): SavedPlayScript[] {
  const now = new Date().toISOString();
  const record: SavedPlayScript = {
    ...play,
    updatedAtIso: now,
    createdAtIso: play.createdAtIso ?? now,
  };
  const existing = listLocalPlays().filter((item) => item.id !== record.id);
  const next = [record, ...existing].slice(0, 50);
  safeWriteArray(LOCAL_PLAYS_KEY, next);
  return next;
}

export function deleteLocalPlay(playId: string): SavedPlayScript[] {
  const next = listLocalPlays().filter((item) => item.id !== playId);
  safeWriteArray(LOCAL_PLAYS_KEY, next);
  return next;
}

export function listLocalPrograms(): ModularConcertProgram[] {
  return safeReadArray<ModularConcertProgram>(LOCAL_PROGRAMS_KEY);
}

export function upsertLocalProgram(
  program: ModularConcertProgram
): ModularConcertProgram[] {
  const now = new Date().toISOString();
  const record: ModularConcertProgram = {
    ...program,
    updatedAtIso: now,
    createdAtIso: program.createdAtIso ?? now,
  };
  const existing = listLocalPrograms().filter((item) => item.id !== record.id);
  const next = [record, ...existing].slice(0, 40);
  safeWriteArray(LOCAL_PROGRAMS_KEY, next);
  return next;
}

export function deleteLocalProgram(programId: string): ModularConcertProgram[] {
  const next = listLocalPrograms().filter((item) => item.id !== programId);
  safeWriteArray(LOCAL_PROGRAMS_KEY, next);
  return next;
}

export function exportArchiveJsonBundle(
  plays: SavedPlayScript[],
  programs: ModularConcertProgram[]
): string {
  return JSON.stringify(
    {
      schemaVersion: "1.0.0",
      exportedAtIso: new Date().toISOString(),
      plays,
      programs,
    },
    null,
    2
  );
}
