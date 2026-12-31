"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface ChapterJumpStripProps {
  bookName: string;
  chapterCount: number;
  activeChapter: number;
  onSelectChapter: (chapter: number) => void;
  compact?: boolean;
}

export function ChapterJumpStrip({
  bookName,
  chapterCount,
  activeChapter,
  onSelectChapter,
  compact = false,
}: ChapterJumpStripProps) {
  if (chapterCount <= 1) return null;

  const canPrev = activeChapter > 1;
  const canNext = activeChapter < chapterCount;

  return (
    <div
      role="navigation"
      aria-label={`${bookName} chapter jump`}
      className={`flex items-center gap-2 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 ${
        compact ? "py-1.5" : "py-2"
      }`}
    >
      <button
        type="button"
        onClick={() => onSelectChapter(Math.max(1, activeChapter - 1))}
        disabled={!canPrev}
        aria-label="Previous chapter"
        className="inline-flex min-h-[34px] min-w-[34px] shrink-0 items-center justify-center rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-35"
      >
        <ChevronLeft className="h-3.5 w-3.5" />
      </button>

      <div className="touch-scroll-x flex min-w-0 flex-1 items-center gap-1 overflow-x-auto py-0.5">
        {Array.from({ length: chapterCount }, (_, idx) => idx + 1).map((ch) => {
          const isActive = ch === activeChapter;
          return (
            <button
              key={ch}
              type="button"
              onClick={() => onSelectChapter(ch)}
              aria-current={isActive ? "true" : undefined}
              className={`min-h-[32px] min-w-[32px] shrink-0 rounded border px-2 font-mono-tabular text-[11px] transition-colors ${
                isActive
                  ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] font-semibold text-[var(--ui-accent-ink)]"
                  : "border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-ink-secondary)] hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-ink)]"
              }`}
            >
              {ch}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => onSelectChapter(Math.min(chapterCount, activeChapter + 1))}
        disabled={!canNext}
        aria-label="Next chapter"
        className="inline-flex min-h-[34px] min-w-[34px] shrink-0 items-center justify-center rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-35"
      >
        <ChevronRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
