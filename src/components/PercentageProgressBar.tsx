"use client";

import React from "react";
import { X } from "lucide-react";

interface PercentageProgressBarProps {
  /** Completion percentage from 0 to 100 */
  percent: number;
  /** Plain-language current stage description */
  stage: string;
  /** Optional title above the bar */
  label?: string;
  /** Optional secondary right-hand metric (e.g. elapsed time or frame count) */
  detail?: string;
  /** Visual surface theme */
  tone?: "light" | "dark";
  /** Accent color family */
  accent?: "crimson" | "cyan" | "amber" | "emerald";
  /** Optional cancel handler for abortable renders */
  onCancel?: () => void;
}

const ACCENT_CLASSES: Record<
  NonNullable<PercentageProgressBarProps["accent"]>,
  string
> = {
  crimson: "bg-[var(--ui-accent-vivid)]",
  cyan: "bg-[var(--ui-accent-vivid)]",
  amber: "bg-[var(--ui-accent-secondary)]",
  emerald: "bg-[#10B981]",
};

export function PercentageProgressBar({
  percent,
  stage,
  label,
  detail,
  tone = "light",
  accent = "crimson",
  onCancel,
}: PercentageProgressBarProps) {
  const clamped = Math.max(
    0,
    Math.min(100, Number.isFinite(percent) ? Math.round(percent) : 0)
  );
  const isDark = tone === "dark";

  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label || stage}
      className={`rounded border px-3 py-2.5 ${
        isDark
          ? "border-[#262932] bg-[#141519] text-[#F6F7F9]"
          : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink)]"
      }`}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          {label && (
            <div
              className={`truncate text-xs font-semibold ${
                isDark ? "text-[#F6F7F9]" : "text-[var(--ui-ink)]"
              }`}
            >
              {label}
            </div>
          )}
          <div
            className={`truncate text-[11px] ${
              isDark ? "text-[#A0A5B1]" : "text-[var(--ui-ink-secondary)]"
            }`}
          >
            {stage}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {detail && (
            <span
              className={`font-mono text-[11px] tabular-nums ${
                isDark ? "text-[#A0A5B1]" : "text-[var(--ui-ink-secondary)]"
              }`}
            >
              {detail}
            </span>
          )}
          <span
            className={`font-mono text-sm font-semibold tabular-nums ${
              isDark ? "text-[#F6F7F9]" : "text-[var(--ui-ink)]"
            }`}
          >
            {clamped}%
          </span>
          {onCancel && clamped < 100 && (
            <button
              type="button"
              onClick={onCancel}
              title="Cancel render"
              className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                isDark
                  ? "border-[#343844] text-[#D2D5DF] hover:border-[#FF6A14] hover:text-[#FF6A14]"
                  : "border-[var(--ui-border-strong)] text-[var(--ui-ink-secondary)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
              }`}
            >
              <X className="h-3 w-3" />
              <span>Cancel</span>
            </button>
          )}
        </div>
      </div>

      <div
        className={`h-2 w-full overflow-hidden rounded-sm ${
          isDark ? "bg-[#22252E]" : "bg-[var(--ui-surface-subtle)]"
        }`}
      >
        <div
          className={`h-full transition-all duration-200 ease-out ${ACCENT_CLASSES[accent]}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
