"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function SiteFooter() {
  const pathname = usePathname();
  const isPublicShowcase = pathname === "/" || pathname === "/wiki";

  return (
    <footer
      data-testid="site-footer"
      className="mt-auto w-full border-t border-[var(--ui-border)] bg-[var(--ui-surface-glass)] backdrop-blur-md"
    >
      <div
        className={`mx-auto flex w-full flex-col gap-3 py-5 text-xs text-[var(--ui-ink-secondary)] sm:flex-row sm:items-center sm:justify-between pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] lg:pl-[max(2rem,env(safe-area-inset-left))] lg:pr-[max(2rem,env(safe-area-inset-right))] ${
          isPublicShowcase ? "max-w-[1320px]" : "max-w-[1680px]"
        }`}
      >
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-display text-sm font-semibold tracking-tight text-[var(--ui-ink)]">
            MPN Conservatory
          </span>
          <span aria-hidden="true" className="text-[var(--ui-border-strong)]">
            ·
          </span>
          <span className="text-[11px] text-[var(--ui-ink-muted)]">
            The McKenney–Lacan Engine
          </span>
        </div>

        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-medium"
        >
          <Link
            href="/studio"
            className="link-archival text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
          >
            Studio
          </Link>
          <Link
            href="/observatory"
            className="link-archival text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
          >
            Observatory
          </Link>
          <Link
            href="/vault"
            className="link-archival text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
          >
            File Vault
          </Link>
          <Link
            href="/pricing"
            className="link-archival text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
          >
            Plans
          </Link>
        </nav>

        <div className="flex items-center gap-2 font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
          <span>Powered by</span>
          <span className="font-sans text-xs font-semibold tracking-wide text-[var(--ui-ink)]">
            Eigenia
          </span>
          <span
            aria-hidden="true"
            className="inline-block h-1.5 w-1.5 rounded-[1px] bg-[var(--ui-accent-vivid)]"
          />
        </div>
      </div>
    </footer>
  );
}
