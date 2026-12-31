"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, History, X } from "lucide-react";
import {
  formatWorkKindLabel,
  readLastWork,
  shouldShowResumeRibbon,
  type LastWorkEntry,
} from "@/lib/workspace-resume";

export function ResumeWorkRibbon({ currentPath }: { currentPath: string }) {
  const [entry, setEntry] = useState<LastWorkEntry | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setEntry(readLastWork());
    setDismissed(false);
  }, [currentPath]);

  if (dismissed || !shouldShowResumeRibbon(entry, currentPath) || !entry) {
    return null;
  }

  return (
    <div
      data-testid="resume-work-ribbon"
      className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3.5 py-2 text-xs"
    >
      <div className="flex min-w-0 items-center gap-2 text-[var(--ui-ink-secondary)]">
        <History className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent)]" />
        <span className="font-mono-tabular shrink-0 text-[11px] text-[var(--ui-ink-muted)]">
          Resume {formatWorkKindLabel(entry.kind)}
        </span>
        <span aria-hidden="true" className="text-[var(--ui-border-strong)]">
          /
        </span>
        <span className="truncate font-medium text-[var(--ui-ink)]">
          {entry.title}
        </span>
        {entry.subtitle && (
          <span className="hidden truncate text-[11px] text-[var(--ui-ink-muted)] sm:inline">
            · {entry.subtitle}
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <Link
          href={entry.href}
          className="inline-flex min-h-[30px] items-center gap-1 rounded border border-[var(--ui-accent)] bg-[var(--ui-bg)] px-2.5 text-[11px] font-semibold text-[var(--ui-accent)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)]"
        >
          <span>Continue</span>
          <ArrowRight className="h-3 w-3" />
        </Link>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss resume ribbon"
          className="inline-flex h-[30px] w-[30px] items-center justify-center rounded border border-transparent text-[var(--ui-ink-muted)] hover:border-[var(--ui-border)] hover:text-[var(--ui-ink)]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
