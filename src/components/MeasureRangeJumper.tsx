"use client";

import React, { useEffect, useMemo, useRef } from "react";
import {
  buildMeasureWindows,
  findActiveMeasureWindowIndex,
} from "@/lib/workspace-shortcuts";

interface MeasureRangeJumperProps {
  barCount: number;
  currentMeasure0Based: number;
  windowSize?: number;
  onJumpToRatio: (ratio: number) => void;
}

export function MeasureRangeJumper({
  barCount,
  currentMeasure0Based,
  windowSize = 16,
  onJumpToRatio,
}: MeasureRangeJumperProps) {
  const effectiveWindowSize = barCount > 128 ? 32 : windowSize;
  const windows = useMemo(
    () => buildMeasureWindows(barCount, effectiveWindowSize),
    [barCount, effectiveWindowSize]
  );

  const activeIdx = findActiveMeasureWindowIndex(
    windows,
    currentMeasure0Based + 1
  );
  const activeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    activeBtnRef.current?.scrollIntoView({
      inline: "center",
      block: "nearest",
      behavior: "smooth",
    });
  }, [activeIdx, barCount]);

  if (windows.length <= 1) return null;

  return (
    <div
      role="navigation"
      aria-label="Measure range jumper"
      className="flex items-center gap-2 border-t border-[var(--ui-border)] pt-2.5"
    >
      <span className="shrink-0 font-mono-tabular text-[11px] font-medium text-[var(--ui-ink-muted)]">
        Bars
      </span>
      <div className="touch-scroll-x flex min-w-0 flex-1 items-center gap-1 overflow-x-auto pb-0.5">
        {windows.map((win, idx) => {
          const isActive = idx === activeIdx;
          const ratio = barCount > 1 ? (win.startBar - 1) / barCount : 0;
          return (
            <button
              key={win.label}
              ref={isActive ? activeBtnRef : undefined}
              type="button"
              onClick={() => onJumpToRatio(Math.max(0, Math.min(0.995, ratio)))}
              aria-current={isActive ? "true" : undefined}
              className={`min-h-[30px] shrink-0 whitespace-nowrap rounded border px-2 font-mono-tabular text-[11px] transition-colors ${
                isActive
                  ? "border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] font-semibold text-[var(--ui-accent)]"
                  : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-secondary)] hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-ink)]"
              }`}
            >
              {win.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
