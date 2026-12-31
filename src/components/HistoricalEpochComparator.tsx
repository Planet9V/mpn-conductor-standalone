"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  Play,
  Sparkles,
  Square,
  Upload,
  Volume2,
} from "lucide-react";
import {
  BIBLE_BOOKS_META,
  findBibleBookByIdOrSlug,
  type BibleBookMeta,
  type KjvStoredBook,
} from "@/lib/bible-corpus";
import {
  CHURCH_MODES,
  HISTORICAL_EPOCHS,
  PHILIPPIANS_CASE_STUDY_PASSAGE,
  buildEpochAdaptedPlayPayload,
  findChurchMode,
  type ChurchModeId,
  type HistoricalEpochId,
} from "@/lib/historical-epochs";
import {
  buildEpochPreviewScore,
  buildModeScaleSequence,
  playPreviewSequence,
  stopEpochAudioPreview,
} from "@/lib/epoch-audio-preview";
import { ChapterJumpStrip } from "@/components/ChapterJumpStrip";
import { postJsonWithRetry } from "@/lib/safe-fetch";
import {
  DRAMATIC_VOICE_CAST,
  formatDramaticVoiceOptionLabel,
  type DramaticVoiceName,
} from "@/lib/psychometric-calculus";
import { recordLastWork, recordRecentItem } from "@/lib/workspace-resume";

export type AcademyTabId = "timeline" | "mode_lab" | "compare";

export interface HistoricalEpochComparatorProps {
  initialTitle?: string;
  initialText?: string;
  initialBookSlug?: string;
  initialChapter?: number;
  initialTab?: AcademyTabId;
  standaloneAcademy?: boolean;
  onConductEpoch: (
    payload: ReturnType<typeof buildEpochAdaptedPlayPayload>
  ) => void;
}

interface AiVariantNote {
  eraId: string;
  eraName?: string;
  historicalContext?: string;
  rationale?: string;
}

export function HistoricalEpochComparator({
  initialTitle,
  initialText,
  initialBookSlug,
  initialChapter,
  initialTab,
  standaloneAcademy = false,
  onConductEpoch,
}: HistoricalEpochComparatorProps) {
  const [academyTab, setAcademyTab] = useState<AcademyTabId>(
    initialTab ?? (initialBookSlug || initialText ? "compare" : "timeline")
  );
  const [sourceMode, setSourceMode] = useState<"passage" | "full_book">(
    initialBookSlug ? "full_book" : "passage"
  );
  const [selectedBookSlug, setSelectedBookSlug] = useState<string>(
    initialBookSlug || "philippians"
  );
  const [loadedBook, setLoadedBook] = useState<KjvStoredBook | null>(null);
  const [bookChapter, setBookChapter] = useState<number>(initialChapter || 2);
  const [loadingBook, setLoadingBook] = useState(false);

  const [sourceTitle, setSourceTitle] = useState(
    initialTitle || PHILIPPIANS_CASE_STUDY_PASSAGE.reference
  );
  const [sourceText, setSourceText] = useState(
    initialText || PHILIPPIANS_CASE_STUDY_PASSAGE.text
  );

  // Strictly ordered chronological progression selection (defaults to key Christian music evolution)
  const [selectedEpochIds, setSelectedEpochIds] = useState<HistoricalEpochId[]>([
    "early_christian_gregorian",
    "renaissance_polyphony",
    "baroque_tonal",
  ]);
  const [selectedMode, setSelectedMode] = useState<ChurchModeId>("Dorian");
  const [compareModeA, setCompareModeA] = useState<ChurchModeId>("Dorian");
  const [compareModeB, setCompareModeB] = useState<ChurchModeId>("Phrygian");

  const [voiceFilter, setVoiceFilter] = useState<"all" | "female" | "male">("all");
  const [preferredVoice, setPreferredVoice] = useState<DramaticVoiceName>("Orus");
  const [playingKey, setPlayingKey] = useState<string | null>(null);

  const [aiNotes, setAiNotes] = useState<Record<string, AiVariantNote>>({});
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [expandFullText, setExpandFullText] = useState(false);
  const [copyStatus, setCopyStatus] = useState<"link" | "text" | null>(null);

  const handleCopyComparisonLink = async () => {
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const url =
        sourceMode === "full_book" && loadedBook
          ? `${origin}/epochs?tab=compare&book=${encodeURIComponent(
              loadedBook.slug
            )}&chapter=${bookChapter}`
          : `${origin}/epochs?tab=compare`;
      await navigator.clipboard.writeText(url);
      setCopyStatus("link");
      window.setTimeout(() => setCopyStatus(null), 1800);
    } catch {
      setErrorMsg("Could not copy link to clipboard.");
    }
  };

  const handleCopyComparisonText = async () => {
    if (!effectiveText.trim()) return;
    try {
      const eraSummary = activeEpochs
        .map((e) => `0${e.order}. ${e.name} (${e.eraRange})`)
        .join(" | ");
      await navigator.clipboard.writeText(
        `${effectiveTitle} — Lens: ${activeModeSpec.id} (${activeModeSpec.finalis})\nEras: ${eraSummary}\n\n${effectiveText}`
      );
      setCopyStatus("text");
      window.setTimeout(() => setCopyStatus(null), 1800);
    } catch {
      setErrorMsg("Could not copy passage text to clipboard.");
    }
  };

  useEffect(() => {
    return () => stopEpochAudioPreview();
  }, []);

  useEffect(() => {
    if (initialTab) setAcademyTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (initialBookSlug) {
      setSourceMode("full_book");
      setSelectedBookSlug(initialBookSlug);
      if (initialChapter) setBookChapter(initialChapter);
      setAcademyTab("compare");
    } else if (initialText) {
      setSourceMode("passage");
      setSourceText(initialText);
      if (initialTitle) setSourceTitle(initialTitle);
      setAcademyTab("compare");
    }
  }, [initialBookSlug, initialChapter, initialTitle, initialText]);

  // Fetch COMPLETE KJV book (all chapters, zero truncation) whenever in full_book mode
  useEffect(() => {
    if (sourceMode !== "full_book") return;
    let active = true;
    const bookMeta: BibleBookMeta | null = findBibleBookByIdOrSlug(selectedBookSlug);
    if (!bookMeta) return;
    setLoadingBook(true);
    setErrorMsg(null);
    fetch(`/api/scripture/kjv?book=${encodeURIComponent(bookMeta.slug)}&full=1`)
      .then(async (r) => {
        const d = (await r.json()) as KjvStoredBook & { error?: string };
        if (!r.ok || !Array.isArray(d.chapters)) {
          throw new Error(d.error || `Failed to load full text of ${bookMeta.name}.`);
        }
        if (!active) return;
        setLoadedBook(d);
        const safeCh =
          initialBookSlug === bookMeta.slug && initialChapter
            ? Math.max(1, Math.min(d.chapterCount, initialChapter))
            : Math.max(1, Math.min(d.chapterCount, bookChapter > d.chapterCount ? bookMeta.defaultChapter : bookChapter));
        setBookChapter(safeCh);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : "Could not load full book.");
      })
      .finally(() => {
        if (active) setLoadingBook(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceMode, selectedBookSlug]);

  const activeChapterVerses =
    sourceMode === "full_book" && loadedBook
      ? loadedBook.chapters[bookChapter - 1] ?? []
      : [];

  const effectiveTitle =
    sourceMode === "full_book" && loadedBook
      ? `${loadedBook.name} — Chapter ${bookChapter} of ${loadedBook.chapterCount} (KJV)`
      : sourceTitle;

  const effectiveText =
    sourceMode === "full_book" && loadedBook
      ? activeChapterVerses.map((v, i) => `${i + 1} ${v}`).join("\n")
      : sourceText;

  // Record active Academy study target for cross-tab Resume Last Work ribbon
  useEffect(() => {
    if (academyTab !== "compare") return;
    if (sourceMode === "full_book" && loadedBook) {
      const href = `/epochs?tab=compare&book=${encodeURIComponent(
        loadedBook.slug
      )}&chapter=${bookChapter}`;
      recordLastWork({
        kind: "academy",
        title: `${loadedBook.name} ${bookChapter}`,
        subtitle: `${selectedMode} · ${selectedEpochIds.length} eras`,
        href,
      });
      recordRecentItem({
        id: `academy:${loadedBook.slug}:${bookChapter}`,
        kind: "bible",
        title: `${loadedBook.name} ${bookChapter}`,
        subtitle: `${selectedMode} comparison`,
        href,
      });
    } else if (sourceTitle.trim()) {
      recordLastWork({
        kind: "academy",
        title: sourceTitle.trim(),
        subtitle: `${selectedMode} · ${selectedEpochIds.length} eras`,
        href: "/epochs?tab=compare",
      });
    }
  }, [
    academyTab,
    sourceMode,
    loadedBook,
    bookChapter,
    sourceTitle,
    selectedMode,
    selectedEpochIds.length,
  ]);

  const toggleEpoch = (id: HistoricalEpochId) => {
    setSelectedEpochIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      }
      const next = prev.length >= 3 ? [...prev.slice(1), id] : [...prev, id];
      // Keep selected columns strictly sorted in chronological evolution order
      return HISTORICAL_EPOCHS.filter((e) => next.includes(e.id)).map((e) => e.id);
    });
  };

  const toggleAudioPreview = (key: string, playFn: () => void) => {
    if (playingKey === key) {
      stopEpochAudioPreview();
      setPlayingKey(null);
      return;
    }
    setPlayingKey(key);
    playFn();
  };

  const activeEpochs = HISTORICAL_EPOCHS.filter((e) =>
    selectedEpochIds.includes(e.id)
  );
  const modeA = findChurchMode(compareModeA);
  const modeB = findChurchMode(compareModeB);
  const activeModeSpec = findChurchMode(selectedMode);
  const isPhilippiansStudy = effectiveTitle.toLowerCase().includes("philippians");

  const availableVoices =
    voiceFilter === "all"
      ? DRAMATIC_VOICE_CAST
      : DRAMATIC_VOICE_CAST.filter((v) => v.gender === voiceFilter);

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setSourceMode("passage");
      setSourceTitle(file.name.replace(/\.[^.]+$/, ""));
      setSourceText(text); // Zero truncation — complete file preserved
      setAiNotes({});
      setErrorMsg(null);
    } catch {
      setErrorMsg("Could not read that text file.");
    } finally {
      e.target.value = "";
    }
  };

  const handleRunAiAdaptation = async () => {
    if (!effectiveText.trim()) {
      setErrorMsg("Select a book/chapter or enter a passage first.");
      return;
    }
    setIsAnalyzing(true);
    setErrorMsg(null);
    try {
      const res = await postJsonWithRetry<{
        timeline?: { historicalVariants?: AiVariantNote[] };
        error?: string;
      }>("/api/script/historical-timeline", {
        rawText: effectiveText,
        fileName: effectiveTitle,
        epochIds: selectedEpochIds,
        modeId: selectedMode,
      });
      if (!res.ok || res.data.error || !res.data.timeline?.historicalVariants) {
        throw new Error(res.data.error || "Epoch analysis failed.");
      }
      const mapped: Record<string, AiVariantNote> = {};
      for (const item of res.data.timeline.historicalVariants) {
        if (item.eraId) mapped[item.eraId] = item;
      }
      setAiNotes(mapped);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not generate AI epoch notes."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Focused 3-Tab Academy Navigation */}
      <div
        role="tablist"
        aria-label="Academy study sections"
        className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] pb-3"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "timeline", label: "1. Chronological Timeline" },
              { id: "mode_lab", label: "2. Mode Lab: Dorian vs Phrygian" },
              { id: "compare", label: "3. Compare a Book" },
            ] as const
          ).map((t) => {
            const active = academyTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setAcademyTab(t.id)}
                className={`min-h-[38px] whitespace-nowrap rounded border px-3.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                    : "border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
          <span>
            Active Lens: <strong className="text-[var(--ui-ink)]">{activeModeSpec.id}</strong> ({activeModeSpec.finalis})
          </span>
          {!standaloneAcademy && (
            <Link
              href="/epochs"
              className="inline-flex min-h-[32px] items-center gap-1 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2.5 text-[11px] font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
            >
              <ExternalLink className="h-3 w-3 text-[var(--ui-accent)]" />
              <span>Full Academy</span>
            </Link>
          )}
        </div>
      </div>

      {/* Tab 1: Chronological Progression Timeline */}
      {academyTab === "timeline" && (
      <section className="rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--ui-border)] pb-4">
          <div className="max-w-3xl">
            <p className="font-mono-tabular text-[11px] font-semibold text-[var(--ui-accent)]">
              Chronological Evolution of Sacred &amp; Dramatic Music
            </p>
            <h2 className="mt-0.5 font-display text-2xl sm:text-3xl font-semibold text-[var(--ui-ink)]">
              Six Historical Eras — In Order
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
              Ordered chronologically from Ancient Greek harmoniai through Early Christian plainchant,
              Renaissance polyphony, Baroque tonality, Mozart Classical, and Modern Modal Revival.
              Select 2–3 eras below, listen to each voicing, then compare them side by side on any full book.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setAcademyTab("compare")}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded bg-[var(--ui-accent)] px-3.5 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
          >
            <span>Compare Selected Eras</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Chronological Progression Timeline (Click 1–3 eras to compare in order) */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[var(--ui-ink)]">
              Historical Progression (click 2–3 eras to compare side by side):
            </span>
            <span className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
              {selectedEpochIds.length} of 3 columns active · Chronological order
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-6">
            {HISTORICAL_EPOCHS.map((ep, idx) => {
              const active = selectedEpochIds.includes(ep.id);
              const previewKey = `rail_${ep.id}`;
              const isPlaying = playingKey === previewKey;
              return (
                <div
                  key={ep.id}
                  className={`flex flex-col justify-between rounded border p-2.5 transition-colors ${
                    active
                      ? "border-[var(--ui-accent)] bg-[var(--ui-accent-soft)]"
                      : "border-[var(--ui-border)] bg-[var(--ui-bg)] hover:border-[var(--ui-border-strong)]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleEpoch(ep.id)}
                    className="text-left"
                  >
                    <div className="flex items-center justify-between gap-1 font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                      <span>
                        0{ep.order} · {ep.eraRange}
                      </span>
                      {idx < HISTORICAL_EPOCHS.length - 1 && (
                        <ArrowRight className="hidden lg:inline h-3 w-3 opacity-50" />
                      )}
                    </div>
                    <div
                      className={`mt-1 text-xs font-semibold leading-snug ${
                        active ? "text-[var(--ui-accent)]" : "text-[var(--ui-ink)]"
                      }`}
                    >
                      {ep.shortName}
                    </div>
                    <div className="mt-0.5 text-[10px] text-[var(--ui-ink-muted)]">
                      {ep.defaultMode} · {ep.defaultKeyRoot}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      toggleAudioPreview(previewKey, () => {
                        const seq = buildEpochPreviewScore(ep.id, selectedMode);
                        playPreviewSequence(seq, () => setPlayingKey(null));
                      })
                    }
                    className="mt-2 inline-flex min-h-[30px] w-full items-center justify-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 text-[10px] font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                  >
                    {isPlaying ? (
                      <>
                        <Square className="h-2.5 w-2.5 text-[var(--ui-accent)]" />
                        <span>Stop</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3 w-3 text-[var(--ui-accent)]" />
                        <span>Hear Era</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>
      )}

      {/* Tab 2: Interactive Church Mode Comparison Lab (Default: Dorian vs. Phrygian) */}
      {academyTab === "mode_lab" && (
        <section className="rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ui-border)] pb-3">
            <div>
              <h3 className="font-display text-xl font-semibold text-[var(--ui-ink)]">
                Church Mode Comparison Lab — Hear the Difference
              </h3>
              <p className="text-xs text-[var(--ui-ink-secondary)]">
                Compare two ecclesiastical modes side by side (defaulting to Dorian vs. Phrygian) and audition their scales over a modal drone before applying them to a passage.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label className="text-[var(--ui-ink-muted)]" htmlFor="mode-a-select">
                Mode A
              </label>
              <select
                id="mode-a-select"
                value={compareModeA}
                onChange={(e) => setCompareModeA(e.target.value as ChurchModeId)}
                className="min-h-[36px] rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-2.5 text-xs font-medium text-[var(--ui-ink)]"
              >
                {CHURCH_MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.id} ({m.finalis})
                  </option>
                ))}
              </select>
              <span className="text-[var(--ui-ink-muted)]">vs.</span>
              <label className="text-[var(--ui-ink-muted)]" htmlFor="mode-b-select">
                Mode B
              </label>
              <select
                id="mode-b-select"
                value={compareModeB}
                onChange={(e) => setCompareModeB(e.target.value as ChurchModeId)}
                className="min-h-[36px] rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-2.5 text-xs font-medium text-[var(--ui-ink)]"
              >
                {CHURCH_MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.id} ({m.finalis})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[
              { spec: modeA, key: "modeA", label: "Mode A" },
              { spec: modeB, key: "modeB", label: "Mode B" },
            ].map(({ spec, key, label }) => {
              const isPlaying = playingKey === key;
              const applied = selectedMode === spec.id;
              return (
                <article
                  key={key}
                  className={`rounded border p-4 space-y-2.5 ${
                    applied
                      ? "border-[var(--ui-accent)] bg-[var(--ui-accent-soft)]/50"
                      : "border-[var(--ui-border)] bg-[var(--ui-bg)]"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                        {label} · {spec.greekName} · Finalis {spec.finalis}
                      </div>
                      <h4 className="font-display text-xl font-semibold text-[var(--ui-ink)]">
                        {spec.id}
                      </h4>
                      <p className="font-mono-tabular text-[11px] text-[var(--ui-accent)]">
                        {spec.intervals}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          toggleAudioPreview(key, () => {
                            const seq = buildModeScaleSequence(spec.id);
                            playPreviewSequence(seq, () => setPlayingKey(null));
                          })
                        }
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded bg-[var(--ui-accent)] px-3 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
                      >
                        {isPlaying ? (
                          <>
                            <Square className="h-3 w-3" />
                            <span>Stop</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3.5 w-3.5" />
                            <span>Listen</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedMode(spec.id)}
                        className={`min-h-[36px] rounded border px-2.5 text-xs font-medium ${
                          applied
                            ? "border-[var(--ui-accent)] text-[var(--ui-accent)] bg-[var(--ui-surface)]"
                            : "border-[var(--ui-border-strong)] bg-[var(--ui-surface)] text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                        }`}
                      >
                        {applied ? "Active Lens" : "Apply to Eras"}
                      </button>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
                    <strong className="text-[var(--ui-ink)]">Character:</strong> {spec.character}.{" "}
                    <strong className="text-[var(--ui-ink)]">Liturgical use:</strong> {spec.liturgicalUse}.
                  </p>
                  <p className="text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
                    <strong className="text-[var(--ui-ink)]">Effect on Philippians 2:5–11:</strong>{" "}
                    {spec.philippiansEffect}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Tab 3: Source Work Chooser + Side-by-Side Era Comparison */}
      {academyTab === "compare" && (
      <div className="space-y-5">
      <section className="rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-1 text-xs">
            <button
              type="button"
              onClick={() => setSourceMode("full_book")}
              className={`min-h-[34px] rounded px-3 font-medium transition-colors ${
                sourceMode === "full_book"
                  ? "bg-[var(--ui-surface)] text-[var(--ui-ink)] shadow-sm"
                  : "text-[var(--ui-ink-secondary)]"
              }`}
            >
              Full Bible Book (66 KJV)
            </button>
            <button
              type="button"
              onClick={() => setSourceMode("passage")}
              className={`min-h-[34px] rounded px-3 font-medium transition-colors ${
                sourceMode === "passage"
                  ? "bg-[var(--ui-surface)] text-[var(--ui-ink)] shadow-sm"
                  : "text-[var(--ui-ink-secondary)]"
              }`}
            >
              Passage / Uploaded Play
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSourceMode("passage");
                setSourceTitle(PHILIPPIANS_CASE_STUDY_PASSAGE.reference);
                setSourceText(PHILIPPIANS_CASE_STUDY_PASSAGE.text);
                setSelectedMode("Phrygian");
                setAiNotes({});
              }}
              className="min-h-[36px] rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
            >
              Philippians 2:5–11
            </button>
            <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]">
              <Upload className="h-3.5 w-3.5" />
              <span>Upload Full .txt / .md</span>
              <input
                type="file"
                accept=".txt,.md,.fountain,.csv"
                onChange={(e) => void handleFileImport(e)}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={() => void handleCopyComparisonLink()}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
            >
              {copyStatus === "link" ? (
                <Check className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
              ) : (
                <Link2 className="h-3.5 w-3.5" />
              )}
              <span>{copyStatus === "link" ? "Link Copied" : "Copy Link"}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCopyComparisonText()}
              disabled={!effectiveText.trim()}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-50"
            >
              {copyStatus === "text" ? (
                <Check className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copyStatus === "text" ? "Text Copied" : "Copy Text"}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-2.5">
            {sourceMode === "full_book" ? (
              <div className="flex flex-wrap items-center gap-2">
                <BookOpen className="h-4 w-4 text-[var(--ui-accent)] shrink-0" />
                <select
                  aria-label="Select complete KJV Bible book"
                  value={selectedBookSlug}
                  onChange={(e) => {
                    setSelectedBookSlug(e.target.value);
                    setAiNotes({});
                  }}
                  className="min-h-[40px] flex-1 min-w-[200px] rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 text-xs font-medium text-[var(--ui-ink)]"
                >
                  <optgroup label="Old Testament (39 Complete Books)">
                    {BIBLE_BOOKS_META.filter((b) => b.testament === "Old Testament").map((b) => (
                      <option key={b.id} value={b.slug}>
                        {b.bookNumber}. {b.name} ({b.chapterCount} ch · {b.verseCount.toLocaleString()} verses)
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="New Testament (27 Complete Books)">
                    {BIBLE_BOOKS_META.filter((b) => b.testament === "New Testament").map((b) => (
                      <option key={b.id} value={b.slug}>
                        {b.bookNumber}. {b.name} ({b.chapterCount} ch · {b.verseCount.toLocaleString()} verses)
                      </option>
                    ))}
                  </optgroup>
                </select>

                {loadedBook && (
                  <select
                    aria-label="Select chapter synced across all columns"
                    value={bookChapter}
                    onChange={(e) => {
                      setBookChapter(Number(e.target.value));
                      setAiNotes({});
                    }}
                    className="min-h-[40px] rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 text-xs font-medium text-[var(--ui-ink)]"
                  >
                    {loadedBook.chapters.map((ch, idx) => (
                      <option key={idx + 1} value={idx + 1}>
                        Chapter {idx + 1} ({ch.length} vv)
                      </option>
                    ))}
                  </select>
                )}

                {loadingBook && (
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--ui-accent)]" />
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <input
                  type="text"
                  aria-label="Source title"
                  value={sourceTitle}
                  onChange={(e) => setSourceTitle(e.target.value)}
                  placeholder="Title (e.g., Philippians 2:5–11, Hamlet Act III)"
                  className="min-h-[38px] w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 text-xs font-semibold text-[var(--ui-ink)]"
                />
                <textarea
                  rows={4}
                  aria-label="Full source text to compare"
                  value={sourceText}
                  onChange={(e) => setSourceText(e.target.value)}
                  placeholder="Paste any full passage, chapter, hymn, or play — nothing is truncated."
                  className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3 text-xs leading-relaxed text-[var(--ui-ink)]"
                />
              </div>
            )}

            {sourceMode === "full_book" && loadedBook && (
              <div className="space-y-2">
                <p className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                  Loaded complete book: {loadedBook.name} ({loadedBook.chapterCount} chapters,{" "}
                  {loadedBook.verseCount.toLocaleString()} total verses). Showing full Chapter{" "}
                  {bookChapter} ({activeChapterVerses.length} verses) synchronized across every epoch column below.
                </p>
                <ChapterJumpStrip
                  bookName={loadedBook.name}
                  chapterCount={loadedBook.chapterCount}
                  activeChapter={bookChapter}
                  compact
                  onSelectChapter={(ch) => {
                    setBookChapter(ch);
                    setAiNotes({});
                  }}
                />
              </div>
            )}
          </div>

          <div className="lg:col-span-4 space-y-2.5 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3">
            <button
              type="button"
              disabled={isAnalyzing || !effectiveText.trim()}
              onClick={() => void handleRunAiAdaptation()}
              className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded border border-[var(--ui-accent)] bg-[var(--ui-surface)] px-3 text-xs font-semibold text-[var(--ui-accent)] hover:bg-[var(--ui-accent-soft)] disabled:opacity-50"
            >
              {isAnalyzing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>{isAnalyzing ? "Analyzing…" : "AI Deep Notes for Current Text"}</span>
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ui-ink-muted)]">
              <span>Comparing {activeEpochs.length} eras in order</span>
              <button
                type="button"
                onClick={() => setAcademyTab("timeline")}
                className="font-medium text-[var(--ui-accent)] hover:underline"
              >
                Change eras
              </button>
            </div>

            <details className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-2 text-xs">
              <summary className="cursor-pointer select-none text-[11px] font-medium text-[var(--ui-ink-secondary)]">
                Optional narration voice
              </summary>
              <div className="mt-2 space-y-2">
                <div className="grid grid-cols-3 gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-0.5">
                  {(["all", "female", "male"] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        setVoiceFilter(g);
                        const match =
                          g === "all"
                            ? availableVoices[0]
                            : DRAMATIC_VOICE_CAST.find((v) => v.gender === g);
                        if (match && g !== "all") setPreferredVoice(match.id);
                      }}
                      className={`min-h-[30px] rounded text-xs font-medium capitalize ${
                        voiceFilter === g
                          ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                          : "text-[var(--ui-ink-secondary)]"
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
                <select
                  aria-label="Voice for conducting epoch"
                  value={preferredVoice}
                  onChange={(e) => setPreferredVoice(e.target.value as DramaticVoiceName)}
                  className="min-h-[36px] w-full rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-2.5 text-xs text-[var(--ui-ink)]"
                >
                  {availableVoices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {formatDramaticVoiceOptionLabel(v)}
                    </option>
                  ))}
                </select>
              </div>
            </details>
          </div>
        </div>

        {errorMsg && (
          <div role="alert" className="rounded border border-red-500/40 bg-red-950/15 p-3 text-xs text-red-400">
            {errorMsg}
          </div>
        )}
      </section>

      {/* Side-by-Side Synchronized Comparison Matrix */}
      <div
        className={`grid grid-cols-1 gap-4 ${
          activeEpochs.length === 2
            ? "lg:grid-cols-2"
            : activeEpochs.length >= 3
            ? "lg:grid-cols-3"
            : ""
        }`}
      >
        {activeEpochs.map((ep) => {
          const customNote = aiNotes[ep.id];
          const previewKey = `col_${ep.id}_${selectedMode}`;
          const isPlaying = playingKey === previewKey;
          return (
            <article
              key={ep.id}
              className="flex flex-col justify-between rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-5 space-y-4"
            >
              <div className="space-y-3">
                <div className="sticky top-16 z-10 -mx-5 -mt-5 rounded-t-[var(--ui-radius-card)] border-b border-[var(--ui-border)] bg-[var(--ui-surface)] px-5 pb-3 pt-4">
                  <div className="font-mono-tabular text-[11px] text-[var(--ui-accent)]">
                    0{ep.order}. {ep.eraRange} · Lens: {activeModeSpec.id} ({activeModeSpec.finalis})
                  </div>
                  <h3 className="mt-1 font-display text-xl font-semibold leading-snug text-[var(--ui-ink)]">
                    {ep.name}
                  </h3>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        toggleAudioPreview(previewKey, () => {
                          const seq = buildEpochPreviewScore(ep.id, selectedMode);
                          playPreviewSequence(seq, () => setPlayingKey(null));
                        })
                      }
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded border border-[var(--ui-accent)] bg-[var(--ui-bg)] px-3 text-xs font-semibold text-[var(--ui-accent)] hover:bg-[var(--ui-accent-soft)]"
                    >
                      {isPlaying ? (
                        <>
                          <Square className="h-3 w-3" />
                          <span>Stop Preview</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>Preview {ep.shortName} ({selectedMode})</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAcademyTab("mode_lab")}
                      className="inline-flex min-h-[34px] items-center rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 text-[11px] font-medium text-[var(--ui-ink-secondary)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-ink)]"
                    >
                      Dorian vs Phrygian
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
                  <div>
                    <strong className="text-[var(--ui-ink)]">What Was Normal:</strong>{" "}
                    {ep.whatWasNormal}
                  </div>
                  <div>
                    <strong className="text-[var(--ui-ink)]">What Sounds Different:</strong>{" "}
                    {ep.musicalSignature}
                  </div>
                  <div>
                    <strong className="text-[var(--ui-ink)]">Voices &amp; Instruments:</strong>{" "}
                    {ep.typicalVoicesAndInstruments}
                  </div>
                  <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3">
                    <strong className="block text-[var(--ui-ink)]">
                      {isPhilippiansStudy
                        ? "Philippians 2:5–11 Expression:"
                        : "Why Passages Are Expressed This Way:"}
                    </strong>
                    <p className="mt-1">
                      {customNote?.historicalContext ||
                        (isPhilippiansStudy ? ep.philippiansReading : ep.theologicalContext)}
                    </p>
                    <p className="mt-1 italic text-[var(--ui-ink-muted)]">
                      {customNote?.rationale || ep.philippiansWhyExpressedThisWay}
                    </p>
                  </div>

                  {/* Synchronized Full Uncut Chapter / Passage Text inside each column */}
                  <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3">
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular text-[var(--ui-ink-muted)]">
                      <span className="truncate">{effectiveTitle}</span>
                      <button
                        type="button"
                        onClick={() => setExpandFullText((v) => !v)}
                        className="shrink-0 font-semibold text-[var(--ui-accent)] hover:underline"
                      >
                        {expandFullText ? "Compact view" : "Expand full chapter"}
                      </button>
                    </div>
                    <div
                      className={`${
                        expandFullText ? "" : "max-h-64 overflow-y-auto"
                      } whitespace-pre-wrap text-[12px] leading-relaxed text-[var(--ui-ink)]`}
                    >
                      {effectiveText}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ui-border)] pt-3">
                <span className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                  {activeModeSpec.keyRoot} · {ep.defaultTimeSignature} ·{" "}
                  {ep.defaultSingText ? "Sung/Chant" : "Spoken"}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onConductEpoch(
                      buildEpochAdaptedPlayPayload({
                        sourceTitle: effectiveTitle,
                        sourceText: effectiveText,
                        epochId: ep.id,
                        modeId: selectedMode,
                        voiceIdOverride: preferredVoice,
                      })
                    )
                  }
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded bg-[var(--ui-accent)] px-3.5 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Conduct This Epoch</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
      </div>
      )}
    </div>
  );
}
