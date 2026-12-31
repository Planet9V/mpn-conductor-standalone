"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Clock, Trash2 } from "lucide-react";
import {
  formatWorkKindLabel,
  type RecentWorkItem,
} from "@/lib/workspace-resume";

export function RecentLibraryStrip({
  items,
  onClear,
}: {
  items: RecentWorkItem[];
  onClear: () => void;
}) {
  const router = useRouter();

  if (items.length === 0) return null;

  return (
    <div
      data-testid="recent-library-strip"
      className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3.5 py-2.5 text-xs"
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        <span className="inline-flex shrink-0 items-center gap-1.5 font-mono-tabular text-[11px] font-medium text-[var(--ui-ink-muted)]">
          <Clock className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
          <span>Recently Opened:</span>
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => router.push(item.href)}
              title={item.subtitle ? `${item.title} · ${item.subtitle}` : item.title}
              className="inline-flex min-h-[28px] max-w-[220px] items-center gap-1.5 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 text-[11px] text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
            >
              <span className="shrink-0 font-mono-tabular text-[10px] text-[var(--ui-accent)]">
                {formatWorkKindLabel(item.kind)}
              </span>
              <span className="truncate font-medium">{item.title}</span>
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={onClear}
        aria-label="Clear recently opened list"
        className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 text-[11px] text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
      >
        <Trash2 className="h-3 w-3" />
        <span>Clear</span>
      </button>
    </div>
  );
}
