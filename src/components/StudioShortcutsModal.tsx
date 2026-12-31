"use client";

import React from "react";
import { Keyboard, X } from "lucide-react";

const SHORTCUTS = [
  { keys: "Space", desc: "Play or pause active score" },
  { keys: "← / [", desc: "Step back one measure" },
  { keys: "→ / ]", desc: "Step forward one measure" },
  { keys: "Esc", desc: "Exit Focus Score or close this panel" },
  { keys: "?", desc: "Toggle keyboard shortcuts" },
];

export function StudioShortcutsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Studio keyboard shortcuts"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-5 shadow-[var(--ui-shadow-elevated)]"
      >
        <div className="flex items-center justify-between border-b border-[var(--ui-border)] pb-3">
          <div className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-[var(--ui-accent)]" />
            <h2 className="font-display text-lg font-semibold text-[var(--ui-ink)]">
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts"
            className="inline-flex h-8 w-8 items-center justify-center rounded border border-transparent text-[var(--ui-ink-muted)] hover:border-[var(--ui-border)] hover:text-[var(--ui-ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ul className="mt-3 divide-y divide-[var(--ui-border)]/70 text-xs">
          {SHORTCUTS.map((s) => (
            <li
              key={s.keys}
              className="flex items-center justify-between gap-4 py-2.5"
            >
              <span className="text-[var(--ui-ink-secondary)]">{s.desc}</span>
              <kbd className="font-mono-tabular shrink-0 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ui-ink)]">
                {s.keys}
              </kbd>
            </li>
          ))}
        </ul>

        <p className="mt-3 text-[11px] text-[var(--ui-ink-muted)]">
          Shortcuts stay inactive while typing inside forms, text boxes, or dropdowns.
        </p>
      </div>
    </div>
  );
}
