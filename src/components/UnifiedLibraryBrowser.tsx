"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BookOpen,
  Columns3,
  Copy,
  Edit3,
  FileCode2,
  FolderPlus,
  GitCompareArrows,
  Grid2x2,
  LayoutGrid,
  List,
  Loader2,
  Play,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  CHURCH_MODES,
  HISTORICAL_EPOCHS,
  type ChurchModeId,
  type HistoricalEpochId,
} from "@/lib/historical-epochs";
import {
  buildUnifiedLibraryItems,
  filterAndSortLibraryItems,
  groupLibraryForKanban,
  type KanbanGroupBy,
  type LibraryCollectionId,
  type LibrarySortKey,
  type LibraryViewMode,
  type UnifiedLibraryItem,
} from "@/lib/library-catalog";
import type { SavedPlayScript } from "@/lib/firestore-service";
import type { ScenarioPreset } from "@/lib/psychometric-calculus";
import type { BibleBookMeta } from "@/lib/bible-corpus";
import { BibleKjvReader } from "./BibleKjvReader";

export interface UnifiedLibraryBrowserProps {
  classicPresets: ScenarioPreset[];
  savedScripts: SavedPlayScript[];
  loadingLibrary: boolean;
  initialCollection?: LibraryCollectionId;
  onOpenSavedInStudio: (script: SavedPlayScript) => void;
  onEditSaved: (script: SavedPlayScript) => void;
  onDuplicateSaved: (script: SavedPlayScript) => void;
  onDeleteSaved: (scriptId: string) => void;
  onExportSavedPdf: (script: SavedPlayScript) => void;
  onExportSavedExhibit: (script: SavedPlayScript) => void;
  onExportSavedJson: (script: SavedPlayScript) => void;
  onOpenPresetInStudio: (preset: ScenarioPreset) => void;
  onClonePreset: (preset: ScenarioPreset) => void;
  onCompareBibleBook: (book: BibleBookMeta, chapter?: number, sourceTitle?: string, sourceText?: string) => void;
  onCompareTextItem: (title: string, text: string) => void;
  onSaveBiblePassage: (payload: {
    book: BibleBookMeta;
    chapter: number;
    verses: Array<{ verse: number; text: string }>;
    verseStart: number;
    verseEnd: number;
  }) => Promise<void> | void;
  onOpenBibleInStudio: (payload: {
    book: BibleBookMeta;
    chapter: number;
    verses: Array<{ verse: number; text: string }>;
    verseStart: number;
    verseEnd: number;
  }) => void;
  onCopyBibleBookToVault: (book: BibleBookMeta) => Promise<void> | void;
  onCopyBibleBundleToVault: (scope: "ot" | "nt" | "all") => Promise<void> | void;
}

const COLLECTIONS: Array<{ id: LibraryCollectionId; label: string }> = [
  { id: "all", label: "All Works" },
  { id: "my_scripts", label: "My Scripts" },
  { id: "classic_plays", label: "Plays" },
  { id: "old_testament", label: "Old Testament (39)" },
  { id: "new_testament", label: "New Testament (27)" },
];

export function UnifiedLibraryBrowser(props: UnifiedLibraryBrowserProps) {
  const {
    classicPresets,
    savedScripts,
    loadingLibrary,
    initialCollection = "all",
  } = props;

  const [collection, setCollection] = useState<LibraryCollectionId>(initialCollection);
  const [searchQuery, setSearchQuery] = useState("");
  const [modeFilter, setModeFilter] = useState<"all" | ChurchModeId>("all");
  const [epochFilter, setEpochFilter] = useState<"all" | HistoricalEpochId>("all");
  const [divisionFilter, setDivisionFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<LibrarySortKey>("canonical");
  const [viewMode, setViewMode] = useState<LibraryViewMode>("compact");
  const [kanbanGroupBy, setKanbanGroupBy] = useState<KanbanGroupBy>("epoch");
  const [activeBookReader, setActiveBookReader] = useState<BibleBookMeta | null>(null);
  const [copyingBookId, setCopyingBookId] = useState<string | null>(null);
  const [copyingBundle, setCopyingBundle] = useState<null | "ot" | "nt" | "all">(null);

  const allItems = useMemo(
    () => buildUnifiedLibraryItems(classicPresets, savedScripts),
    [classicPresets, savedScripts]
  );

  const divisions = useMemo(() => {
    const set = new Set<string>();
    allItems.forEach((it) => {
      if (collection === "all" || it.collection === collection) {
        set.add(it.division);
      }
    });
    return Array.from(set);
  }, [allItems, collection]);

  const filteredItems = useMemo(
    () =>
      filterAndSortLibraryItems(allItems, {
        collection,
        searchQuery,
        modeFilter,
        epochFilter,
        divisionFilter,
        sortBy,
      }),
    [allItems, collection, searchQuery, modeFilter, epochFilter, divisionFilter, sortBy]
  );

  const kanbanColumns = useMemo(
    () => groupLibraryForKanban(filteredItems, kanbanGroupBy),
    [filteredItems, kanbanGroupBy]
  );

  const handleToggleSortHeader = (col: "title" | "epoch" | "chapters" | "verses") => {
    if (col === "title") {
      setSortBy((prev) => (prev === "title_asc" ? "title_desc" : "title_asc"));
    } else if (col === "epoch") {
      setSortBy((prev) => (prev === "chronological" ? "canonical" : "chronological"));
    } else if (col === "chapters") {
      setSortBy("chapters_desc");
    } else {
      setSortBy("verses_desc");
    }
  };

  const renderPrimaryAction = (item: UnifiedLibraryItem, compact = false) => {
    if (item.savedScript) {
      return (
        <button
          type="button"
          onClick={() => props.onOpenSavedInStudio(item.savedScript!)}
          className={`inline-flex items-center justify-center gap-1 rounded bg-[var(--ui-accent)] font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)] whitespace-nowrap shrink-0 ${
            compact ? "min-h-[34px] px-2.5 text-[11px]" : "min-h-[38px] px-3 text-xs"
          }`}
        >
          <Play className="h-3 w-3" />
          <span>Open</span>
        </button>
      );
    }
    if (item.preset) {
      return (
        <button
          type="button"
          onClick={() => props.onOpenPresetInStudio(item.preset!)}
          className={`inline-flex items-center justify-center gap-1 rounded bg-[var(--ui-accent)] font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)] whitespace-nowrap shrink-0 ${
            compact ? "min-h-[34px] px-2.5 text-[11px]" : "min-h-[38px] px-3 text-xs"
          }`}
        >
          <Play className="h-3 w-3" />
          <span>Perform</span>
        </button>
      );
    }
    if (item.bookMeta) {
      return (
        <button
          type="button"
          onClick={() => setActiveBookReader(item.bookMeta!)}
          className={`inline-flex items-center justify-center gap-1 rounded bg-[var(--ui-accent)] font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)] whitespace-nowrap shrink-0 ${
            compact ? "min-h-[34px] px-2.5 text-[11px]" : "min-h-[38px] px-3 text-xs"
          }`}
        >
          <BookOpen className="h-3 w-3" />
          <span>Read</span>
        </button>
      );
    }
    return null;
  };

  const renderSecondaryActions = (item: UnifiedLibraryItem) => {
    if (item.savedScript) {
      const sc = item.savedScript;
      return (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => props.onEditSaved(sc)}
            title="Edit play"
            aria-label={`Edit ${sc.title}`}
            className="rounded p-1.5 text-[var(--ui-ink-secondary)] hover:bg-[var(--ui-bg)] hover:text-[var(--ui-accent)]"
          >
            <Edit3 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => props.onCompareTextItem(sc.title, sc.sourceText || sc.scenes.map((s) => s.dialogueLines.map((l) => l.text).join("\n")).join("\n"))}
            title="Compare across epochs"
            aria-label={`Compare ${sc.title} across epochs`}
            className="rounded p-1.5 text-[var(--ui-ink-secondary)] hover:bg-[var(--ui-bg)] hover:text-[var(--ui-accent)]"
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => props.onDuplicateSaved(sc)}
            title="Duplicate"
            aria-label={`Duplicate ${sc.title}`}
            className="rounded p-1.5 text-[var(--ui-ink-secondary)] hover:bg-[var(--ui-bg)] hover:text-[var(--ui-accent)]"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => props.onDeleteSaved(sc.id)}
            title="Delete"
            aria-label={`Delete ${sc.title}`}
            className="rounded p-1.5 text-[var(--ui-ink-muted)] hover:bg-[var(--ui-bg)] hover:text-red-500"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      );
    }

    if (item.preset) {
      const p = item.preset;
      return (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              props.onCompareTextItem(
                p.title,
                p.scenes.map((s) => `## ${s.sceneNumber}: ${s.title}\n${s.dialogueLines.map((l) => `${l.speaker}: ${l.text}`).join("\n")}`).join("\n\n")
              )
            }
            title="Compare across epochs"
            aria-label={`Compare ${p.title} across epochs`}
            className="rounded p-1.5 text-[var(--ui-ink-secondary)] hover:bg-[var(--ui-bg)] hover:text-[var(--ui-accent)]"
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => props.onClonePreset(p)}
            title="Clone to My Scripts"
            aria-label={`Clone ${p.title} to My Scripts`}
            className="rounded p-1.5 text-[var(--ui-ink-secondary)] hover:bg-[var(--ui-bg)] hover:text-[var(--ui-accent)]"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
        </div>
      );
    }

    if (item.bookMeta) {
      const book = item.bookMeta;
      const busy = copyingBookId === book.id;
      return (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => props.onCompareBibleBook(book, book.defaultChapter)}
            title={`Compare full Book of ${book.name} across eras`}
            aria-label={`Compare ${book.name} across epochs`}
            className="rounded p-1.5 text-[var(--ui-ink-secondary)] hover:bg-[var(--ui-bg)] hover:text-[var(--ui-accent)]"
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setCopyingBookId(book.id);
              void Promise.resolve(props.onCopyBibleBookToVault(book)).finally(() =>
                setCopyingBookId(null)
              );
            }}
            title={`Copy full Book of ${book.name} to Vault`}
            aria-label={`Copy full Book of ${book.name} to Vault`}
            className="rounded p-1.5 text-[var(--ui-ink-secondary)] hover:bg-[var(--ui-bg)] hover:text-[var(--ui-accent)] disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FolderPlus className="h-3.5 w-3.5" />}
          </button>
        </div>
      );
    }

    return null;
  };

  if (activeBookReader) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] px-4 py-3">
          <div className="text-xs text-[var(--ui-ink-secondary)]">
            Reading complete <strong className="text-[var(--ui-ink)]">{activeBookReader.name}</strong> ({activeBookReader.testament} · {activeBookReader.chapterCount} chapters · {activeBookReader.verseCount.toLocaleString()} verses)
          </div>
          <button
            type="button"
            onClick={() => setActiveBookReader(null)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
          >
            <X className="h-3.5 w-3.5" />
            <span>Back to Library</span>
          </button>
        </div>

        <BibleKjvReader
          testament={activeBookReader.testament}
          initialBookSlug={activeBookReader.slug}
          onComparePassage={({ sourceTitle, sourceText, book, chapter }) => {
            props.onCompareBibleBook(book, chapter, sourceTitle, sourceText);
          }}
          onSavePassageAsScript={props.onSaveBiblePassage}
          onOpenInStudio={props.onOpenBibleInStudio}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Shared Standard Library Toolbar */}
      <div className="rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] p-3.5 sm:p-4 space-y-3">
        {/* Row 1: Collection Filter + Search + View Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-1">
            {COLLECTIONS.map((col) => {
              const active = collection === col.id;
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => {
                    setCollection(col.id);
                    setDivisionFilter("all");
                  }}
                  className={`min-h-[34px] whitespace-nowrap rounded px-2.5 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[var(--ui-surface)] text-[var(--ui-ink)] shadow-sm"
                      : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                  }`}
                >
                  {col.label}
                </button>
              );
            })}
          </div>

          {/* View Switcher: Kanban | Large Box | Small Box | List */}
          <div
            role="group"
            aria-label="Library view mode"
            className="inline-flex items-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-1"
          >
            {(
              [
                { id: "kanban", label: "Kanban", icon: Columns3 },
                { id: "large", label: "Box", icon: LayoutGrid },
                { id: "compact", label: "Small Box", icon: Grid2x2 },
                { id: "list", label: "List", icon: List },
              ] as const
            ).map((vm) => {
              const Icon = vm.icon;
              const active = viewMode === vm.id;
              return (
                <button
                  key={vm.id}
                  type="button"
                  onClick={() => setViewMode(vm.id)}
                  title={`${vm.label} view`}
                  aria-label={`${vm.label} view`}
                  aria-pressed={active}
                  className={`inline-flex min-h-[34px] items-center gap-1 whitespace-nowrap rounded px-2.5 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                      : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{vm.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 2: Search, Mode/Epoch/Division Filters, Sort Order, Quick Vault Copy */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ui-ink-muted)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search plays, Bible books, modes, divisions…"
              className="min-h-[38px] w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] pl-8 pr-3 text-xs text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by church mode"
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value as "all" | ChurchModeId)}
            className="min-h-[38px] rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 text-xs text-[var(--ui-ink)]"
          >
            <option value="all">All Modes</option>
            {CHURCH_MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.id} ({m.finalis})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by historical epoch"
            value={epochFilter}
            onChange={(e) => setEpochFilter(e.target.value as "all" | HistoricalEpochId)}
            className="min-h-[38px] rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 text-xs text-[var(--ui-ink)]"
          >
            <option value="all">All Eras</option>
            {HISTORICAL_EPOCHS.map((ep) => (
              <option key={ep.id} value={ep.id}>
                {ep.order}. {ep.shortName}
              </option>
            ))}
          </select>

          {divisions.length > 1 && (
            <select
              aria-label="Filter by literary division"
              value={divisionFilter}
              onChange={(e) => setDivisionFilter(e.target.value)}
              className="min-h-[38px] rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 text-xs text-[var(--ui-ink)]"
            >
              <option value="all">All Divisions</option>
              {divisions.map((div) => (
                <option key={div} value={div}>
                  {div}
                </option>
              ))}
            </select>
          )}

          <select
            aria-label="Sort library items"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as LibrarySortKey)}
            className="min-h-[38px] rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-2.5 text-xs font-medium text-[var(--ui-ink)]"
          >
            <option value="canonical">Order: Canonical</option>
            <option value="chronological">Order: Church Music Evolution</option>
            <option value="title_asc">Title: A → Z</option>
            <option value="title_desc">Title: Z → A</option>
            <option value="chapters_desc">Most Chapters / Scenes</option>
            <option value="verses_desc">Most Verses / Lines</option>
          </select>

          {viewMode === "kanban" && (
            <select
              aria-label="Group Kanban columns by"
              value={kanbanGroupBy}
              onChange={(e) => setKanbanGroupBy(e.target.value as KanbanGroupBy)}
              className="min-h-[38px] rounded border border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] px-2.5 text-xs font-medium text-[var(--ui-ink)]"
            >
              <option value="epoch">Columns: Historical Era</option>
              <option value="division">Columns: Literary Division</option>
              <option value="mode">Columns: Church Mode</option>
              <option value="collection">Columns: Collection</option>
            </select>
          )}
        </div>

        {/* Row 3: Count & Compact Built-in Bible Copy-to-Vault Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ui-border)] pt-2.5 text-xs text-[var(--ui-ink-muted)]">
          <div className="font-mono-tabular">
            Showing <strong className="text-[var(--ui-ink)]">{filteredItems.length}</strong> of{" "}
            {allItems.length} works · 66 full KJV books (31,102 verses) stored locally
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(["ot", "nt", "all"] as const).map((scope) => (
              <button
                key={scope}
                type="button"
                disabled={copyingBundle !== null}
                onClick={() => {
                  setCopyingBundle(scope);
                  void Promise.resolve(props.onCopyBibleBundleToVault(scope)).finally(() =>
                    setCopyingBundle(null)
                  );
                }}
                className="inline-flex min-h-[30px] items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 text-[11px] font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-50"
              >
                {copyingBundle === scope ? (
                  <Loader2 className="h-3 w-3 animate-spin text-[var(--ui-accent)]" />
                ) : (
                  <FolderPlus className="h-3 w-3 text-[var(--ui-accent)]" />
                )}
                <span>
                  {scope === "ot"
                    ? "Copy OT to Vault"
                    : scope === "nt"
                    ? "Copy NT to Vault"
                    : "Copy Full Bible"}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Loading / Empty states */}
      {loadingLibrary && savedScripts.length === 0 && (
        <div className="flex items-center gap-2 py-2 text-xs text-[var(--ui-ink-muted)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--ui-accent)]" />
          <span>Syncing saved scripts…</span>
        </div>
      )}

      {filteredItems.length === 0 ? (
        <div className="rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] p-8 text-center text-xs text-[var(--ui-ink-muted)]">
          No works match your current filters. Clear search or switch back to All Works.
        </div>
      ) : viewMode === "kanban" ? (
        /* KANBAN VIEW */
        <div className="flex gap-4 overflow-x-auto pb-3 items-start">
          {kanbanColumns.map((col) => (
            <section
              key={col.id}
              className="flex w-[290px] shrink-0 flex-col rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)]"
            >
              <header className="border-b border-[var(--ui-border)] px-3.5 py-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="truncate text-xs font-semibold text-[var(--ui-ink)]">
                    {col.label}
                  </h3>
                  <span className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                    {col.items.length}
                  </span>
                </div>
                {col.subtitle && (
                  <p className="mt-0.5 truncate text-[11px] text-[var(--ui-ink-muted)]">
                    {col.subtitle}
                  </p>
                )}
              </header>
              <div className="max-h-[560px] divide-y divide-[var(--ui-border)]/70 overflow-y-auto px-3 py-1">
                {col.items.map((item) => (
                  <article key={item.id} className="space-y-2 py-2.5">
                    <div>
                      <div className="text-[10px] text-[var(--ui-ink-muted)] font-mono-tabular">
                        {item.collectionLabel} · {item.mode} · {item.unitCount} {item.unitLabel}
                      </div>
                      <h4 className="mt-0.5 text-sm font-semibold leading-snug text-[var(--ui-ink)]">
                        {item.title}
                      </h4>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[var(--ui-ink-secondary)]">
                        {item.summary}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-1.5">
                      {renderPrimaryAction(item, true)}
                      {renderSecondaryActions(item)}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : viewMode === "large" ? (
        /* LARGE BOX (CARD) VIEW */
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] p-5"
            >
              <div>
                <div className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                  {item.collectionLabel} · {item.division} · {item.epochOrder}. {item.epochLabel}
                </div>
                <h3 className="mt-1 font-display text-xl font-semibold leading-snug text-[var(--ui-ink)]">
                  {item.title}
                </h3>
                <p className="mt-0.5 text-[11px] text-[var(--ui-ink-muted)]">
                  {item.author} · {item.mode} mode · {item.keyRoot} · {item.unitCount} {item.unitLabel} ·{" "}
                  {item.verseCount.toLocaleString()} {item.bookMeta ? "verses" : "lines"}
                </p>
                <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
                  {item.summary}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ui-border)] pt-3">
                <div className="flex items-center gap-1">
                  {item.savedScript && (
                    <>
                      <button
                        type="button"
                        onClick={() => props.onExportSavedPdf(item.savedScript!)}
                        className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 py-1 text-[11px] text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                      >
                        PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onExportSavedExhibit(item.savedScript!)}
                        className="inline-flex items-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 py-1 text-[11px] text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                      >
                        <FileCode2 className="h-3 w-3" />
                        <span>Exhibit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onExportSavedJson(item.savedScript!)}
                        className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 py-1 text-[11px] text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                      >
                        JSON
                      </button>
                    </>
                  )}
                  {!item.savedScript && renderSecondaryActions(item)}
                </div>
                <div className="flex items-center gap-1.5">
                  {item.savedScript && renderSecondaryActions(item)}
                  {renderPrimaryAction(item)}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : viewMode === "compact" ? (
        /* SMALL BOX (COMPACT DENSITY) VIEW */
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-3.5"
            >
              <div>
                <div className="flex items-baseline justify-between gap-2 text-[10px] text-[var(--ui-ink-muted)] font-mono-tabular">
                  <span className="truncate">{item.division}</span>
                  <span className="shrink-0">{item.mode}</span>
                </div>
                <h3 className="mt-0.5 truncate text-sm font-semibold text-[var(--ui-ink)]">
                  {item.title}
                </h3>
                <div className="mt-0.5 font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                  {item.unitCount} {item.unitLabel} · {item.verseCount.toLocaleString()} {item.bookMeta ? "vv" : "ln"} ·{" "}
                  {item.epochLabel}
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-1.5 border-t border-[var(--ui-border)]/70 pt-2">
                {renderPrimaryAction(item, true)}
                {renderSecondaryActions(item)}
              </div>
            </article>
          ))}
        </div>
      ) : (
        /* SORTABLE LIST / TABLE VIEW */
        <div className="overflow-x-auto rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)]">
          <table className="w-full min-w-[740px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--ui-border)] bg-[var(--ui-bg)] text-[11px] text-[var(--ui-ink-secondary)]">
                <th className="px-3.5 py-2.5 font-semibold">
                  <button
                    type="button"
                    onClick={() => handleToggleSortHeader("title")}
                    className="inline-flex items-center gap-1 hover:text-[var(--ui-ink)]"
                  >
                    <span>Title</span>
                    {sortBy === "title_asc" ? (
                      <ArrowUp className="h-3 w-3" />
                    ) : sortBy === "title_desc" ? (
                      <ArrowDown className="h-3 w-3" />
                    ) : (
                      <ArrowUpDown className="h-3 w-3 opacity-50" />
                    )}
                  </button>
                </th>
                <th className="px-3 py-2.5 font-semibold">Division</th>
                <th className="px-3 py-2.5 font-semibold">
                  <button
                    type="button"
                    onClick={() => handleToggleSortHeader("epoch")}
                    className="inline-flex items-center gap-1 hover:text-[var(--ui-ink)]"
                  >
                    <span>Epoch (Order)</span>
                    <ArrowUpDown className="h-3 w-3 opacity-50" />
                  </button>
                </th>
                <th className="px-3 py-2.5 font-semibold">Mode</th>
                <th className="px-3 py-2.5 text-right font-semibold">
                  <button
                    type="button"
                    onClick={() => handleToggleSortHeader("chapters")}
                    className="inline-flex items-center gap-1 hover:text-[var(--ui-ink)]"
                  >
                    <span>Ch / Sc</span>
                    <ArrowUpDown className="h-3 w-3 opacity-50" />
                  </button>
                </th>
                <th className="px-3 py-2.5 text-right font-semibold">
                  <button
                    type="button"
                    onClick={() => handleToggleSortHeader("verses")}
                    className="inline-flex items-center gap-1 hover:text-[var(--ui-ink)]"
                  >
                    <span>Verses / Lines</span>
                    <ArrowUpDown className="h-3 w-3 opacity-50" />
                  </button>
                </th>
                <th className="px-3.5 py-2.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ui-border)]/70">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-[var(--ui-bg)]/60 transition-colors">
                  <td className="px-3.5 py-2.5">
                    <div className="font-semibold text-[var(--ui-ink)]">{item.title}</div>
                    <div className="text-[11px] text-[var(--ui-ink-muted)] truncate max-w-[260px]">
                      {item.author}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-[var(--ui-ink-secondary)] whitespace-nowrap">
                    {item.division}
                  </td>
                  <td className="px-3 py-2.5 font-mono-tabular text-[var(--ui-ink-secondary)] whitespace-nowrap">
                    {item.epochOrder}. {item.epochLabel}
                  </td>
                  <td className="px-3 py-2.5 text-[var(--ui-ink)] whitespace-nowrap">
                    {item.mode} ({item.keyRoot})
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono-tabular text-[var(--ui-ink-secondary)]">
                    {item.unitCount}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono-tabular text-[var(--ui-ink-secondary)]">
                    {item.verseCount.toLocaleString()}
                  </td>
                  <td className="px-3.5 py-2.5">
                    <div className="flex items-center justify-end gap-1.5">
                      {renderSecondaryActions(item)}
                      {renderPrimaryAction(item, true)}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
