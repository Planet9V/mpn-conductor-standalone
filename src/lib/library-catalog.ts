import { BIBLE_BOOKS_META, type BibleBookMeta } from "./bible-corpus";
import {
  HISTORICAL_EPOCHS,
  findChurchMode,
  findHistoricalEpoch,
  type ChurchModeId,
  type HistoricalEpochId,
} from "./historical-epochs";
import type { SavedPlayScript } from "./firestore-service";
import type { ScenarioPreset } from "./psychometric-calculus";

export type LibraryCollectionId =
  | "all"
  | "my_scripts"
  | "classic_plays"
  | "old_testament"
  | "new_testament";

export type LibraryViewMode = "kanban" | "large" | "compact" | "list";

export type LibrarySortKey =
  | "chronological"
  | "canonical"
  | "title_asc"
  | "title_desc"
  | "chapters_desc"
  | "verses_desc";

export type KanbanGroupBy = "collection" | "epoch" | "division" | "mode";

export interface UnifiedLibraryItem {
  id: string;
  collection: Exclude<LibraryCollectionId, "all">;
  collectionLabel: string;
  canonicalOrder: number;
  title: string;
  subtitle: string;
  author: string;
  division: string;
  epochId: HistoricalEpochId;
  epochOrder: number;
  epochLabel: string;
  epochEra: string;
  mode: ChurchModeId;
  unitCount: number;
  unitLabel: string;
  verseCount: number;
  summary: string;
  keyRoot: string;
  timeSignature: string;
  bookMeta?: BibleBookMeta;
  preset?: ScenarioPreset;
  savedScript?: SavedPlayScript;
}

function inferPlayEpochAndMode(
  styleId?: string,
  title?: string
): { epochId: HistoricalEpochId; mode: ChurchModeId } {
  const lowerStyle = (styleId || "").toLowerCase();
  const lowerTitle = (title || "").toLowerCase();
  if (lowerStyle.includes("greek") || lowerTitle.includes("antigone") || lowerTitle.includes("medea")) {
    return { epochId: "ancient_greek", mode: "Phrygian" };
  }
  if (lowerStyle.includes("gregorian") || lowerStyle.includes("chant")) {
    return { epochId: "early_christian_gregorian", mode: "Dorian" };
  }
  if (lowerStyle.includes("renaissance") || lowerStyle.includes("polyphony")) {
    return { epochId: "renaissance_polyphony", mode: "Dorian" };
  }
  if (lowerStyle.includes("baroque")) {
    return { epochId: "baroque_tonal", mode: "Aeolian" };
  }
  if (lowerStyle.includes("mozart") || lowerStyle.includes("classical")) {
    return { epochId: "classical_mozart", mode: "Ionian" };
  }
  if (lowerStyle.includes("modern_modal") || lowerTitle.includes("tempest")) {
    return { epochId: "modern_modal", mode: "Dorian" };
  }
  if (lowerTitle.includes("hamlet") || lowerTitle.includes("macbeth")) {
    return { epochId: "baroque_tonal", mode: "Aeolian" };
  }
  return { epochId: "classical_mozart", mode: "Dorian" };
}

export function buildUnifiedLibraryItems(
  classicPresets: ScenarioPreset[],
  savedScripts: SavedPlayScript[]
): UnifiedLibraryItem[] {
  const items: UnifiedLibraryItem[] = [];

  savedScripts.forEach((sc, idx) => {
    const inferred = inferPlayEpochAndMode(sc.styleId, sc.title);
    const epoch = findHistoricalEpoch(inferred.epochId);
    const sceneCount = sc.scenes?.length || 1;
    const lineCount = (sc.scenes || []).reduce(
      (sum, s) => sum + (s.dialogueLines?.length || 0),
      0
    );
    items.push({
      id: `saved:${sc.id}`,
      collection: "my_scripts",
      collectionLabel: "My Scripts",
      canonicalOrder: idx + 1,
      title: sc.title,
      subtitle: sc.theme || "Saved script",
      author: sc.author || "Personal Archive",
      division: "Saved Scripts",
      epochId: epoch.id,
      epochOrder: epoch.order,
      epochLabel: epoch.shortName,
      epochEra: epoch.eraRange,
      mode: inferred.mode,
      unitCount: sceneCount,
      unitLabel: sceneCount === 1 ? "scene" : "scenes",
      verseCount: lineCount,
      summary: sc.playIntro || sc.playSetting || "Custom saved play or scripture passage.",
      keyRoot: sc.keyRoot || "D",
      timeSignature: sc.timeSignature || "4/4",
      savedScript: sc,
    });
  });

  const nonBiblePresets = classicPresets.filter(
    (p) => !p.id.startsWith("ot_") && !p.id.startsWith("nt_")
  );

  nonBiblePresets.forEach((preset, idx) => {
    const inferred = inferPlayEpochAndMode(preset.styleId, preset.title);
    const epoch = findHistoricalEpoch(inferred.epochId);
    const lineCount = preset.scenes.reduce(
      (sum, s) => sum + (s.dialogueLines?.length || 0),
      0
    );
    items.push({
      id: `preset:${preset.id}`,
      collection: "classic_plays",
      collectionLabel: "Classic Plays",
      canonicalOrder: 100 + idx,
      title: preset.title,
      subtitle: preset.theme,
      author: preset.author,
      division: "Dramatic Plays",
      epochId: epoch.id,
      epochOrder: epoch.order,
      epochLabel: epoch.shortName,
      epochEra: epoch.eraRange,
      mode: inferred.mode,
      unitCount: preset.scenes.length,
      unitLabel: preset.scenes.length === 1 ? "movement" : "movements",
      verseCount: lineCount,
      summary: preset.playIntro,
      keyRoot: preset.keyRoot,
      timeSignature: preset.timeSignature,
      preset,
    });
  });

  BIBLE_BOOKS_META.forEach((book) => {
    const epoch = findHistoricalEpoch(book.recommendedEpochId);
    const mode = findChurchMode(book.recommendedMode);
    const isOt = book.testament === "Old Testament";
    items.push({
      id: `bible:${book.id}`,
      collection: isOt ? "old_testament" : "new_testament",
      collectionLabel: isOt ? "Old Testament" : "New Testament",
      canonicalOrder: 200 + book.bookNumber,
      title: book.name,
      subtitle: `${book.testament} · ${book.category}`,
      author: "King James Version (KJV)",
      division: book.category,
      epochId: epoch.id,
      epochOrder: epoch.order,
      epochLabel: epoch.shortName,
      epochEra: epoch.eraRange,
      mode: mode.id,
      unitCount: book.chapterCount,
      unitLabel: book.chapterCount === 1 ? "chapter" : "chapters",
      verseCount: book.verseCount,
      summary: book.summary,
      keyRoot: mode.keyRoot,
      timeSignature: epoch.defaultTimeSignature,
      bookMeta: book,
    });
  });

  return items;
}

export function filterAndSortLibraryItems(
  items: UnifiedLibraryItem[],
  options: {
    collection: LibraryCollectionId;
    searchQuery: string;
    modeFilter: "all" | ChurchModeId;
    epochFilter: "all" | HistoricalEpochId;
    divisionFilter: string;
    sortBy: LibrarySortKey;
  }
): UnifiedLibraryItem[] {
  const q = options.searchQuery.trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (options.collection !== "all" && item.collection !== options.collection) {
      return false;
    }
    if (options.modeFilter !== "all" && item.mode !== options.modeFilter) {
      return false;
    }
    if (options.epochFilter !== "all" && item.epochId !== options.epochFilter) {
      return false;
    }
    if (
      options.divisionFilter !== "all" &&
      item.division !== options.divisionFilter
    ) {
      return false;
    }
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.author.toLowerCase().includes(q) ||
      item.division.toLowerCase().includes(q) ||
      item.mode.toLowerCase().includes(q) ||
      item.epochLabel.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q)
    );
  });

  return [...filtered].sort((a, b) => {
    switch (options.sortBy) {
      case "chronological":
        return a.epochOrder - b.epochOrder || a.canonicalOrder - b.canonicalOrder;
      case "canonical":
        return a.canonicalOrder - b.canonicalOrder;
      case "title_asc":
        return a.title.localeCompare(b.title);
      case "title_desc":
        return b.title.localeCompare(a.title);
      case "chapters_desc":
        return b.unitCount - a.unitCount || a.canonicalOrder - b.canonicalOrder;
      case "verses_desc":
        return b.verseCount - a.verseCount || a.canonicalOrder - b.canonicalOrder;
      default:
        return a.canonicalOrder - b.canonicalOrder;
    }
  });
}

export interface KanbanColumn {
  id: string;
  label: string;
  subtitle: string;
  order: number;
  items: UnifiedLibraryItem[];
}

export function groupLibraryForKanban(
  items: UnifiedLibraryItem[],
  groupBy: KanbanGroupBy
): KanbanColumn[] {
  const buckets = new Map<string, KanbanColumn>();

  const ensureBucket = (id: string, label: string, subtitle: string, order: number) => {
    let col = buckets.get(id);
    if (!col) {
      col = { id, label, subtitle, order, items: [] };
      buckets.set(id, col);
    }
    return col;
  };

  if (groupBy === "epoch") {
    for (const ep of HISTORICAL_EPOCHS) {
      ensureBucket(ep.id, `${ep.order}. ${ep.shortName}`, ep.eraRange, ep.order);
    }
  } else if (groupBy === "collection") {
    ensureBucket("my_scripts", "My Scripts", "Personal saved works", 1);
    ensureBucket("classic_plays", "Classic Plays", "Canonical dramatic works", 2);
    ensureBucket("old_testament", "Old Testament", "39 books · 23,145 verses", 3);
    ensureBucket("new_testament", "New Testament", "27 books · 7,957 verses", 4);
  } else if (groupBy === "mode") {
    const modeOrder: ChurchModeId[] = [
      "Dorian",
      "Phrygian",
      "Lydian",
      "Mixolydian",
      "Aeolian",
      "Ionian",
    ];
    modeOrder.forEach((m, i) => {
      const spec = findChurchMode(m);
      ensureBucket(m, `${m} (${spec.finalis})`, spec.greekName, i + 1);
    });
  }

  for (const item of items) {
    let col: KanbanColumn;
    if (groupBy === "epoch") {
      const ep = findHistoricalEpoch(item.epochId);
      col = ensureBucket(ep.id, `${ep.order}. ${ep.shortName}`, ep.eraRange, ep.order);
    } else if (groupBy === "collection") {
      col = ensureBucket(item.collection, item.collectionLabel, "", 9);
    } else if (groupBy === "mode") {
      const spec = findChurchMode(item.mode);
      col = ensureBucket(item.mode, `${item.mode} (${spec.finalis})`, spec.greekName, 9);
    } else {
      col = ensureBucket(
        item.division,
        item.division,
        item.collectionLabel,
        item.canonicalOrder
      );
    }
    col.items.push(item);
  }

  return Array.from(buckets.values())
    .filter((c) => c.items.length > 0)
    .sort((a, b) => a.order - b.order);
}
