"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  Check,
  Copy,
  Download,
  FolderPlus,
  GitCompareArrows,
  Loader2,
  Play,
  RefreshCw,
  Save,
  Search,
  Wand2,
} from "lucide-react";
import { useAuth } from "@/context/AppProviders";
import {
  BIBLE_BOOKS_META,
  TOTAL_KJV_BOOKS,
  TOTAL_KJV_CHAPTERS,
  TOTAL_KJV_NT_VERSES,
  TOTAL_KJV_OT_VERSES,
  TOTAL_KJV_VERSES,
  formatKjvVerseRange,
  type BibleBookMeta,
  type KjvChapterResult,
  type Testament,
} from "@/lib/bible-corpus";
import {
  copyKjvBundleToVault,
  copyKjvFullBookToVault,
  copyKjvPassageToVault,
} from "@/lib/kjv-vault-transfer";
import { ChapterJumpStrip } from "@/components/ChapterJumpStrip";
import { buildConductorUrl } from "@/lib/repertoire-catalog";

export interface BibleKjvReaderProps {
  testament: Testament;
  initialBookSlug?: string;
  onComparePassage: (payload: {
    sourceTitle: string;
    sourceText: string;
    book: BibleBookMeta;
    chapter: number;
    verseStart: number;
    verseEnd: number;
  }) => void;
  onSavePassageAsScript: (payload: {
    book: BibleBookMeta;
    chapter: number;
    verses: KjvChapterResult["verses"];
    verseStart: number;
    verseEnd: number;
  }) => Promise<void> | void;
  onOpenInStudio: (payload: {
    book: BibleBookMeta;
    chapter: number;
    verses: KjvChapterResult["verses"];
    verseStart: number;
    verseEnd: number;
  }) => void;
}

const CHAPTER_CACHE_PREFIX = "mpn_kjv_full_v2_";

function readCachedChapter(slug: string, chapter: number): KjvChapterResult | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${CHAPTER_CACHE_PREFIX}${slug}_${chapter}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as KjvChapterResult;
    return Array.isArray(parsed.verses) && parsed.verses.length > 0 && parsed.source === "local_kjv"
      ? parsed
      : null;
  } catch {
    return null;
  }
}

function writeCachedChapter(result: KjvChapterResult): void {
  if (typeof window === "undefined" || result.isOfflineFallback) return;
  try {
    window.localStorage.setItem(
      `${CHAPTER_CACHE_PREFIX}${result.bookSlug}_${result.chapter}`,
      JSON.stringify(result)
    );
  } catch {
    // Ignore storage quota issues — complete corpus stays served instantaneously from app storage
  }
}

export function BibleKjvReader({
  testament,
  initialBookSlug,
  onComparePassage,
  onSavePassageAsScript,
  onOpenInStudio,
}: BibleKjvReaderProps) {
  const { user, signIn } = useAuth();
  const books = useMemo(
    () => BIBLE_BOOKS_META.filter((b) => b.testament === testament),
    [testament]
  );

  const testamentVerseTotal =
    testament === "Old Testament" ? TOTAL_KJV_OT_VERSES : TOTAL_KJV_NT_VERSES;
  const testamentChapterTotal = useMemo(
    () => books.reduce((sum, b) => sum + b.chapterCount, 0),
    [books]
  );

  const [bookSearch, setBookSearch] = useState("");
  const [selectedBook, setSelectedBook] = useState<BibleBookMeta>(() =>
    books.find((b) => b.slug === (initialBookSlug || (testament === "New Testament" ? "philippians" : "psalms"))) ??
    books[0]
  );
  const [chapter, setChapter] = useState<number>(selectedBook.defaultChapter);
  const [chapterData, setChapterData] = useState<KjvChapterResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [verseStart, setVerseStart] = useState<number>(1);
  const [verseEnd, setVerseEnd] = useState<number>(1);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [vaultBusy, setVaultBusy] = useState<null | "passage" | "book" | "testament" | "all">(null);
  const [vaultStatus, setVaultStatus] = useState<string | null>(null);
  const [vaultError, setVaultError] = useState<string | null>(null);

  // Sync default selected book when switching OT <-> NT or opening a specific book
  useEffect(() => {
    const targetSlug =
      initialBookSlug || (testament === "New Testament" ? "philippians" : "psalms");
    const preferred = books.find((b) => b.slug === targetSlug) ?? books[0];
    setSelectedBook(preferred);
    setChapter(preferred.defaultChapter);
  }, [books, testament, initialBookSlug]);

  const filteredBooks = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    if (!q) return books;
    return books.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        b.summary.toLowerCase().includes(q) ||
        b.recommendedMode.toLowerCase().includes(q)
    );
  }, [books, bookSearch]);

  const loadChapter = useCallback(async (book: BibleBookMeta, ch: number, skipCache = false) => {
    setErrorMsg(null);
    if (!skipCache) {
      const cached = readCachedChapter(book.slug, ch);
      if (cached) {
        setChapterData(cached);
        setVerseStart(1);
        setVerseEnd(cached.verses.length);
        return;
      }
    }

    setLoading(true);
    try {
      const res = await fetch(
        `/api/scripture/kjv?book=${encodeURIComponent(book.slug)}&chapter=${ch}`
      );
      const data = (await res.json()) as KjvChapterResult & { error?: string };
      if (!res.ok || data.error || !Array.isArray(data.verses) || data.verses.length === 0) {
        setErrorMsg(data.error || "Unable to load this chapter right now.");
        setChapterData(null);
        return;
      }
      setChapterData(data);
      writeCachedChapter(data);
      setVerseStart(data.verses[0]?.verse ?? 1);
      setVerseEnd(data.verses[data.verses.length - 1]?.verse ?? data.verses.length);
    } catch {
      setErrorMsg("Error loading KJV scripture from built-in storage. Tap Retry.");
      setChapterData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadChapter(selectedBook, chapter);
  }, [selectedBook, chapter, loadChapter]);

  const activeRange = useMemo(() => {
    if (!chapterData) return null;
    return formatKjvVerseRange(
      selectedBook.name,
      chapter,
      chapterData.verses,
      verseStart,
      verseEnd
    );
  }, [chapterData, selectedBook.name, chapter, verseStart, verseEnd]);

  const handleCopy = async () => {
    if (!activeRange) return;
    try {
      await navigator.clipboard.writeText(`${activeRange.label}\n\n${activeRange.text}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleDownloadChapter = () => {
    if (!chapterData) return;
    const blob = new Blob(
      [
        `${selectedBook.name} Chapter ${chapter} — King James Version (Full Chapter, ${chapterData.verses.length} verses)\n\n${chapterData.fullText}`,
      ],
      { type: "text/plain;charset=utf-8" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kjv_${selectedBook.slug}_ch${chapter}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const requireAuthForVault = (): string | null => {
    if (!user?.uid) {
      setVaultError("Please sign in with Google to copy scripture into your personal Vault.");
      return null;
    }
    setVaultError(null);
    return user.uid;
  };

  const handleCopyPassageToVault = async () => {
    if (!chapterData || !activeRange) return;
    const ownerId = requireAuthForVault();
    if (!ownerId) return;
    setVaultBusy("passage");
    setVaultStatus(`Copying ${activeRange.label} to your Vault…`);
    try {
      const saved = await copyKjvPassageToVault({
        ownerId,
        book: selectedBook,
        chapter,
        verses: chapterData.verses,
        verseStart,
        verseEnd,
        onProgress: (p) => setVaultStatus(p.stage),
      });
      setVaultStatus(`Saved "${saved.fileName}" (${activeRange.selectedVerses.length} verses) to your Vault.`);
    } catch (err) {
      setVaultError(err instanceof Error ? err.message : "Failed to copy passage to Vault.");
      setVaultStatus(null);
    } finally {
      setVaultBusy(null);
    }
  };

  const handleCopyBookToVault = async () => {
    const ownerId = requireAuthForVault();
    if (!ownerId) return;
    setVaultBusy("book");
    setVaultStatus(`Loading all ${selectedBook.chapterCount} chapters of ${selectedBook.name}…`);
    try {
      const saved = await copyKjvFullBookToVault({
        ownerId,
        book: selectedBook,
        onProgress: (p) => setVaultStatus(p.stage),
      });
      setVaultStatus(
        `Saved complete Book of ${selectedBook.name} (${selectedBook.chapterCount} chapters, ${selectedBook.verseCount.toLocaleString()} verses) as "${saved.fileName}" in your Vault.`
      );
    } catch (err) {
      setVaultError(err instanceof Error ? err.message : "Failed to copy full book to Vault.");
      setVaultStatus(null);
    } finally {
      setVaultBusy(null);
    }
  };

  const handleCopyBundleToVault = async (scope: "testament" | "all") => {
    const ownerId = requireAuthForVault();
    if (!ownerId) return;
    setVaultBusy(scope);
    const apiScope: "ot" | "nt" | "all" =
      scope === "all" ? "all" : testament === "Old Testament" ? "ot" : "nt";
    const label =
      apiScope === "all"
        ? `all ${TOTAL_KJV_BOOKS} books (${TOTAL_KJV_VERSES.toLocaleString()} verses)`
        : `${testament} (${books.length} books, ${testamentVerseTotal.toLocaleString()} verses)`;
    setVaultStatus(`Assembling ${label}…`);
    try {
      const saved = await copyKjvBundleToVault({
        ownerId,
        scope: apiScope,
        onProgress: (p) => setVaultStatus(p.stage),
      });
      setVaultStatus(`Saved "${saved.fileName}" (${label}) to your personal Vault.`);
    } catch (err) {
      setVaultError(err instanceof Error ? err.message : "Failed to copy KJV bundle to Vault.");
      setVaultStatus(null);
    } finally {
      setVaultBusy(null);
    }
  };

  const wizardUrl = buildConductorUrl("/mpn-conductor", {
    book: selectedBook.slug,
    chapter,
    from: verseStart,
    to: verseEnd,
    epoch: selectedBook.recommendedEpochId as "early_christian_gregorian",
    mode: selectedBook.recommendedMode,
  });

  const isWholeChapterSelected =
    Boolean(chapterData) && verseStart <= 1 && verseEnd >= (chapterData?.verses.length ?? 0);

  return (
    <div className="space-y-4">
      {/* Built-in Complete KJV Standard Library Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] px-4 py-3 text-xs">
        <div>
          <p className="font-semibold text-[var(--ui-ink)]">
            Complete King James Version (Built-In Application Library)
          </p>
          <p className="mt-0.5 font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
            {TOTAL_KJV_BOOKS} Books · {TOTAL_KJV_CHAPTERS.toLocaleString()} Chapters ·{" "}
            {TOTAL_KJV_VERSES.toLocaleString()} Verses stored natively — copy any book, testament, or the entire Bible into your Vault.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={vaultBusy !== null}
            onClick={() => void handleCopyBundleToVault("testament")}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-50"
          >
            {vaultBusy === "testament" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--ui-accent)]" />
            ) : (
              <FolderPlus className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
            )}
            <span>Copy Full {testament === "Old Testament" ? "OT (39)" : "NT (27)"} to Vault</span>
          </button>

          <button
            type="button"
            disabled={vaultBusy !== null}
            onClick={() => void handleCopyBundleToVault("all")}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded bg-[var(--ui-accent)] px-3 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)] disabled:opacity-50"
          >
            {vaultBusy === "all" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FolderPlus className="h-3.5 w-3.5" />
            )}
            <span>Copy Complete Bible to Vault</span>
          </button>

          <a
            href="/api/scripture/kjv?download=all&format=txt"
            download="king_james_version_complete_kjv.txt"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Full Bible .txt</span>
          </a>
        </div>
      </div>

      {vaultStatus && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--ui-accent)]/40 bg-[var(--ui-accent-soft)] px-4 py-2.5 text-xs text-[var(--ui-ink)]">
          <span>{vaultStatus}</span>
          <div className="flex items-center gap-3">
            <Link href="/vault" className="font-semibold text-[var(--ui-accent)] underline">
              Open Vault
            </Link>
            <button
              type="button"
              onClick={() => setVaultStatus(null)}
              className="text-[11px] font-medium text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {vaultError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded border border-red-500/40 bg-red-950/15 px-4 py-2.5 text-xs text-red-400"
        >
          <span>{vaultError}</span>
          <div className="flex items-center gap-2">
            {!user && (
              <button
                type="button"
                onClick={() => void signIn()}
                className="font-semibold underline"
              >
                Sign in
              </button>
            )}
            <button
              type="button"
              onClick={() => setVaultError(null)}
              className="text-[11px] opacity-80 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left column: Searchable 39 OT / 27 NT Book Index */}
        <aside className="lg:col-span-4 rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--ui-border)]">
            <div>
              <h2 className="font-display text-xl font-semibold text-[var(--ui-ink)]">
                {testament}
              </h2>
              <p className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                {books.length} Books · {testamentChapterTotal} ch ·{" "}
                {testamentVerseTotal.toLocaleString()} verses
              </p>
            </div>
            <BookOpen className="h-4 w-4 text-[var(--ui-accent)]" />
          </div>

          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ui-ink-muted)]" />
            <input
              type="search"
              value={bookSearch}
              onChange={(e) => setBookSearch(e.target.value)}
              placeholder={`Search ${testament} books…`}
              className="min-h-[40px] w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] pl-8 pr-3 text-xs text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
            />
          </div>

          <div className="mt-3 max-h-[360px] lg:max-h-[600px] overflow-y-auto divide-y divide-[var(--ui-border)]/70">
            {filteredBooks.map((book) => {
              const active = selectedBook.id === book.id;
              return (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => {
                    setSelectedBook(book);
                    setChapter(book.defaultChapter);
                  }}
                  className={`flex min-h-[48px] w-full items-start justify-between gap-2 px-2.5 py-2.5 text-left transition-colors ${
                    active
                      ? "bg-[var(--ui-accent-soft)] text-[var(--ui-ink)]"
                      : "hover:bg-[var(--ui-bg)] text-[var(--ui-ink)]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                        {book.bookNumber}.
                      </span>
                      <span
                        className={`truncate text-sm ${
                          active ? "font-semibold text-[var(--ui-accent)]" : "font-medium"
                        }`}
                      >
                        {book.name}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--ui-ink-muted)]">
                      {book.category} · {book.chapterCount} ch · {book.verseCount.toLocaleString()} vv ·{" "}
                      {book.recommendedMode}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono-tabular text-[10px] text-[var(--ui-accent)]">
                    Full
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right column: Full Chapter & Verse-Range Reader */}
        <section className="lg:col-span-8 rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--ui-border)] pb-4">
            <div>
              <p className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                {selectedBook.testament} · {selectedBook.category} ·{" "}
                {selectedBook.chapterCount} ch · {selectedBook.verseCount.toLocaleString()} total verses · Mode:{" "}
                <span className="text-[var(--ui-accent)]">{selectedBook.recommendedMode}</span>
              </p>
              <h3 className="mt-0.5 font-display text-2xl sm:text-3xl font-semibold text-[var(--ui-ink)]">
                {selectedBook.name} {chapter}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
                {selectedBook.summary}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="kjv-chapter-select" className="text-xs text-[var(--ui-ink-secondary)]">
                Chapter
              </label>
              <select
                id="kjv-chapter-select"
                value={chapter}
                onChange={(e) => setChapter(Number(e.target.value))}
                className="min-h-[44px] sm:min-h-[38px] rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 text-xs font-medium text-[var(--ui-ink)]"
              >
                {Array.from({ length: selectedBook.chapterCount }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    Chapter {n} of {selectedBook.chapterCount}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <ChapterJumpStrip
            bookName={selectedBook.name}
            chapterCount={selectedBook.chapterCount}
            activeChapter={chapter}
            onSelectChapter={(ch) => setChapter(ch)}
          />

          {/* Passage Selection & Quick Download Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-medium text-[var(--ui-ink-secondary)]">Verses:</span>
              <input
                type="number"
                aria-label="Start verse"
                min={1}
                max={chapterData?.verses.length || 176}
                value={verseStart}
                onChange={(e) => {
                  const v = Math.max(1, Number(e.target.value) || 1);
                  setVerseStart(v);
                  if (v > verseEnd) setVerseEnd(v);
                }}
                className="min-h-[40px] w-16 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2 text-center font-mono-tabular text-xs text-[var(--ui-ink)]"
              />
              <span className="text-[var(--ui-ink-muted)]">to</span>
              <input
                type="number"
                aria-label="End verse"
                min={verseStart}
                max={chapterData?.verses.length || 176}
                value={verseEnd}
                onChange={(e) =>
                  setVerseEnd(Math.max(verseStart, Number(e.target.value) || verseStart))
                }
                className="min-h-[40px] w-16 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2 text-center font-mono-tabular text-xs text-[var(--ui-ink)]"
              />
              {chapterData && (
                <span className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                  of {chapterData.verses.length} vv ·{" "}
                  {chapterData.source === "local_kjv"
                    ? "Complete Local KJV"
                    : chapterData.isOfflineFallback
                    ? "Verified excerpt"
                    : chapterData.source}
                </span>
              )}
              {chapterData && !isWholeChapterSelected && (
                <button
                  type="button"
                  onClick={() => {
                    setVerseStart(1);
                    setVerseEnd(chapterData.verses.length);
                  }}
                  className="text-[11px] font-semibold text-[var(--ui-accent)] underline"
                >
                  Select all {chapterData.verses.length}
                </button>
              )}
              {selectedBook.slug === "philippians" && chapter === 2 && (
                <button
                  type="button"
                  onClick={() => {
                    setVerseStart(5);
                    setVerseEnd(11);
                  }}
                  className="text-[11px] font-semibold text-[var(--ui-accent)] underline"
                >
                  Highlight 2:5–11
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!activeRange}
                onClick={() => void handleCopy()}
                className="inline-flex min-h-[40px] items-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-50"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
              <button
                type="button"
                disabled={!chapterData}
                onClick={handleDownloadChapter}
                className="inline-flex min-h-[40px] items-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Ch. {chapter} .txt</span>
              </button>
              <a
                href={`/api/scripture/kjv?book=${encodeURIComponent(selectedBook.slug)}&format=txt`}
                download={`kjv_book_${selectedBook.slug}_full.txt`}
                className="inline-flex min-h-[40px] items-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Full Book .txt</span>
              </a>
            </div>
          </div>

          {/* Primary Workflow & Vault Copy Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!chapterData || vaultBusy !== null}
              onClick={() => void handleCopyPassageToVault()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--ui-accent)] bg-[var(--ui-surface)] px-3.5 text-xs font-semibold text-[var(--ui-accent)] hover:bg-[var(--ui-accent-soft)] disabled:opacity-50"
            >
              {vaultBusy === "passage" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FolderPlus className="h-4 w-4" />
              )}
              <span>
                {isWholeChapterSelected ? `Copy Ch. ${chapter} to Vault` : "Copy Passage to Vault"}
              </span>
            </button>

            <button
              type="button"
              disabled={vaultBusy !== null}
              onClick={() => void handleCopyBookToVault()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3.5 text-xs font-semibold text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-50"
            >
              {vaultBusy === "book" ? (
                <Loader2 className="h-4 w-4 animate-spin text-[var(--ui-accent)]" />
              ) : (
                <FolderPlus className="h-4 w-4 text-[var(--ui-accent)]" />
              )}
              <span>Copy Full {selectedBook.name} to Vault</span>
            </button>

            <button
              type="button"
              disabled={!activeRange}
              onClick={() => {
                if (!activeRange) return;
                onComparePassage({
                  sourceTitle: activeRange.label,
                  sourceText: activeRange.text,
                  book: selectedBook,
                  chapter,
                  verseStart,
                  verseEnd,
                });
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-50"
            >
              <GitCompareArrows className="h-4 w-4 text-[var(--ui-accent)]" />
              <span>Compare Across Epochs</span>
            </button>

            <button
              type="button"
              disabled={!chapterData}
              onClick={() => {
                if (!chapterData) return;
                onOpenInStudio({
                  book: selectedBook,
                  chapter,
                  verses: chapterData.verses,
                  verseStart,
                  verseEnd,
                });
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded bg-[var(--ui-accent)] px-4 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)] disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              <span>Open in Conductor Studio</span>
            </button>

            <Link
              href={wizardUrl}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
            >
              <Wand2 className="h-4 w-4 text-[var(--ui-accent)]" />
              <span>4-Step Wizard</span>
            </Link>

            <button
              type="button"
              disabled={!chapterData || saving}
              onClick={() => {
                if (!chapterData) return;
                setSaving(true);
                void Promise.resolve(
                  onSavePassageAsScript({
                    book: selectedBook,
                    chapter,
                    verses: chapterData.verses,
                    verseStart,
                    verseEnd,
                  })
                ).finally(() => setSaving(false));
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              <span>Save to Scripts</span>
            </button>
          </div>

          {/* Authentic KJV Verse Display */}
          {loading && !chapterData && (
            <div className="space-y-2.5 py-6">
              <div className="flex items-center gap-2 text-xs text-[var(--ui-ink-muted)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--ui-accent)]" />
                <span>
                  Loading complete chapter {selectedBook.name} {chapter}…
                </span>
              </div>
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-5 w-full animate-pulse rounded bg-[var(--ui-bg)]" />
              ))}
            </div>
          )}

          {errorMsg && !chapterData && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded border border-red-500/40 bg-red-950/15 p-4 text-xs text-red-400"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => void loadChapter(selectedBook, chapter, true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded border border-red-400/50 px-3 text-xs font-semibold hover:bg-red-950/30"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {chapterData && (
            <div className="max-h-[560px] overflow-y-auto rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-4 sm:p-5 space-y-2.5">
              {chapterData.verses.map((v) => {
                const inRange = v.verse >= verseStart && v.verse <= verseEnd;
                return (
                  <p
                    key={v.verse}
                    onClick={() => {
                      if (v.verse < verseStart) {
                        setVerseStart(v.verse);
                      } else if (v.verse > verseEnd) {
                        setVerseEnd(v.verse);
                      } else if (verseStart === v.verse && verseEnd === v.verse) {
                        setVerseStart(1);
                        setVerseEnd(chapterData.verses.length);
                      } else {
                        setVerseStart(v.verse);
                        setVerseEnd(v.verse);
                      }
                    }}
                    className={`cursor-pointer rounded px-2 py-1 text-sm leading-relaxed transition-colors ${
                      inRange
                        ? "bg-[var(--ui-accent-soft)]/70 text-[var(--ui-ink)]"
                        : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                    }`}
                  >
                    <sup className="mr-1.5 font-mono-tabular text-[11px] font-semibold text-[var(--ui-accent)]">
                      {v.verse}
                    </sup>
                    {v.text}
                  </p>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
