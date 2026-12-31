import { BIBLE_BOOKS_META, type BibleBookMeta } from "./bible-corpus";
import type { SavedPlayScript } from "./firestore-service";
import type { ScenarioPreset } from "./psychometric-calculus";
import { listLocalPlays } from "./local-conservatory-store";
import type { ChurchModeId, HistoricalEpochId } from "./historical-epochs";

export interface ConductorLaunchParams {
  preset?: string | null;
  script?: string | null;
  book?: string | null;
  chapter?: number | null;
  from?: number | null;
  to?: number | null;
  epoch?: HistoricalEpochId | null;
  mode?: ChurchModeId | null;
}

export function buildConductorUrl(
  target: "/studio" | "/mpn-conductor",
  params: ConductorLaunchParams
): string {
  const qs = new URLSearchParams();
  if (params.preset) qs.set("preset", params.preset);
  if (params.script) qs.set("script", params.script);
  if (params.book) qs.set("book", params.book);
  if (typeof params.chapter === "number" && params.chapter >= 1) {
    qs.set("chapter", String(Math.floor(params.chapter)));
  }
  if (typeof params.from === "number" && params.from >= 1) {
    qs.set("from", String(Math.floor(params.from)));
  }
  if (typeof params.to === "number" && params.to >= 1) {
    qs.set("to", String(Math.floor(params.to)));
  }
  if (params.epoch) qs.set("epoch", params.epoch);
  if (params.mode) qs.set("mode", params.mode);
  const str = qs.toString();
  return str ? `${target}?${str}` : target;
}

export function parseConductorLaunchParams(
  searchParams: URLSearchParams | { get(name: string): string | null }
): ConductorLaunchParams {
  const preset = searchParams.get("preset");
  const script = searchParams.get("script");
  const book = searchParams.get("book");
  const chapterRaw = Number(searchParams.get("chapter"));
  const fromRaw = Number(searchParams.get("from"));
  const toRaw = Number(searchParams.get("to"));
  const epoch = searchParams.get("epoch") as HistoricalEpochId | null;
  const mode = searchParams.get("mode") as ChurchModeId | null;

  return {
    preset: preset || null,
    script: script || null,
    book: book || null,
    chapter: Number.isFinite(chapterRaw) && chapterRaw >= 1 ? Math.floor(chapterRaw) : null,
    from: Number.isFinite(fromRaw) && fromRaw >= 1 ? Math.floor(fromRaw) : null,
    to: Number.isFinite(toRaw) && toRaw >= 1 ? Math.floor(toRaw) : null,
    epoch: epoch || null,
    mode: mode || null,
  };
}

/**
 * Merges cloud-synced saved scripts with browser-local saved scripts (deduplicated by ID),
 * so saved & imported scripts are always visible whether signed in or offline.
 */
export function mergeCloudAndLocalScripts(
  cloudScripts: SavedPlayScript[],
  localScripts?: SavedPlayScript[]
): SavedPlayScript[] {
  const local = localScripts ?? (typeof window !== "undefined" ? listLocalPlays() : []);
  const seen = new Set<string>();
  const merged: SavedPlayScript[] = [];
  for (const s of [...cloudScripts, ...local]) {
    if (!s?.id || seen.has(s.id)) continue;
    seen.add(s.id);
    merged.push(s);
  }
  return merged;
}

export interface GroupedRepertoire {
  savedScripts: SavedPlayScript[];
  classicPlays: ScenarioPreset[];
  oldTestament: BibleBookMeta[];
  newTestament: BibleBookMeta[];
}

export function buildGroupedRepertoire(
  allPresets: ScenarioPreset[],
  savedScripts: SavedPlayScript[]
): GroupedRepertoire {
  const classicPlays = allPresets.filter(
    (p) => !p.id.startsWith("ot_") && !p.id.startsWith("nt_")
  );
  const oldTestament = BIBLE_BOOKS_META.filter((b) => b.testament === "Old Testament");
  const newTestament = BIBLE_BOOKS_META.filter((b) => b.testament === "New Testament");
  return {
    savedScripts,
    classicPlays,
    oldTestament,
    newTestament,
  };
}
