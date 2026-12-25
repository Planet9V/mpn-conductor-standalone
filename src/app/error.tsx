"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home, Mail } from "lucide-react";
import {
  APP_NAME,
  APP_VERSION,
  SUPPORT_EMAIL,
  buildSupportMailtoHref,
} from "@/lib/app-meta";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[MPN Conservatory Route Error]", error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[65dvh] max-w-xl flex-col items-center justify-center px-5 py-14 text-center">
      <div className="w-full rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] p-7 shadow-[var(--ui-shadow-elevated)]">
        <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--ui-accent-soft)] text-[var(--ui-accent)]">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <p className="font-mono-tabular text-[11px] uppercase tracking-[0.16em] text-[var(--ui-ink-muted)]">
          {APP_NAME} · v{APP_VERSION}
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold text-[var(--ui-ink)]">
          This workspace encountered an interruption
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[var(--ui-ink-secondary)]">
          Your score drafts and cached audio remain safe. Retry loading this view or return to the Conductor Studio.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => reset()}
            className="btn-sheen inline-flex items-center gap-2 rounded-lg bg-[var(--ui-accent)] px-4 py-2 text-sm font-medium text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
          >
            <RotateCcw className="h-4 w-4" />
            Retry View
          </button>
          <Link
            href="/studio"
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] px-4 py-2 text-sm font-medium text-[var(--ui-ink)] hover:border-[var(--ui-border-strong)]"
          >
            <Home className="h-4 w-4" />
            Return to Studio
          </Link>
        </div>

        <div className="mt-6 border-t border-[var(--ui-border)] pt-4 text-xs text-[var(--ui-ink-muted)]">
          Need assistance?{" "}
          <a
            href={buildSupportMailtoHref(
              `Route interruption${error.digest ? ` (Ref ${error.digest})` : ""}`
            )}
            className="inline-flex items-center gap-1 font-medium text-[var(--ui-accent)] hover:underline"
          >
            <Mail className="h-3.5 w-3.5" />
            {SUPPORT_EMAIL}
          </a>
        </div>
      </div>
    </div>
  );
}
