"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mail } from "lucide-react";
import {
  APP_VERSION,
  SUPPORT_EMAIL,
  buildSupportMailtoHref,
} from "@/lib/app-meta";

export function SiteFooter() {
  const pathname = usePathname();
  const isPublicShowcase = pathname === "/" || pathname === "/wiki";
  const currentYear = new Date().getFullYear();

  return (
    <footer
      data-testid="site-footer"
      className="mt-auto w-full border-t border-[var(--ui-border)] bg-[var(--ui-surface-glass)] backdrop-blur-md"
    >
      <div
        className={`mx-auto flex w-full flex-col gap-4 py-6 text-xs text-[var(--ui-ink-secondary)] md:flex-row md:items-center md:justify-between pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] lg:pl-[max(2rem,env(safe-area-inset-left))] lg:pr-[max(2rem,env(safe-area-inset-right))] ${
          isPublicShowcase ? "max-w-[1320px]" : "max-w-[1680px]"
        }`}
      >
        {/* Left: House Identity + Quiet Version & Support Contact */}
        <div className="flex flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="font-display text-[15px] font-semibold tracking-tight text-[var(--ui-ink)]">
              MPN Conservatory
            </span>
            <span aria-hidden="true" className="text-[var(--ui-border-strong)]">
              ·
            </span>
            <span className="text-[11px] text-[var(--ui-ink-muted)]">
              The McKenney–Lacan Engine
            </span>
            <span
              data-testid="app-version-badge"
              className="font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]/85"
            >
              v{APP_VERSION}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[var(--ui-ink-muted)]">
            <span>
              Musical Psychometric Notation &amp; Dramatic Orchestration · ©{" "}
              {currentYear} Eigenia
            </span>
            <span aria-hidden="true" className="text-[var(--ui-border-strong)]">
              ·
            </span>
            <a
              href={buildSupportMailtoHref(`Page: ${pathname || "/"}`)}
              data-testid="footer-support-email"
              className="inline-flex items-center gap-1 text-[var(--ui-ink-secondary)] transition-colors hover:text-[var(--ui-accent-vivid)]"
            >
              <Mail className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Support: {SUPPORT_EMAIL}</span>
            </a>
          </div>
        </div>

        {/* Center: Primary Workspace Links */}
        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] font-medium"
        >
          <Link
            href="/studio"
            className="link-archival text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
          >
            Studio
          </Link>
          <Link
            href="/mpn-conductor"
            className="link-archival text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
          >
            Wizard
          </Link>
          <Link
            href="/voice-lab"
            className="link-archival text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
          >
            Voice Lab
          </Link>
          <Link
            href="/vault"
            className="link-archival text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
          >
            File Vault
          </Link>
          <Link
            href="/wiki"
            className="link-archival text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
          >
            Theory Wiki
          </Link>
          <Link
            href="/pricing"
            className="link-archival text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
          >
            Plans
          </Link>
        </nav>

        {/* Right: Tasteful Eigenia Colophon Signature */}
        <div className="flex items-center gap-2.5 border-t border-[var(--ui-border)] pt-3 md:border-l md:border-t-0 md:pl-5 md:pt-0">
          <span
            aria-hidden="true"
            className="inline-block h-4 w-[2px] rounded-full bg-[var(--ui-accent-vivid)]"
          />
          <div className="flex flex-col leading-tight">
            <span className="font-mono-tabular text-[9px] font-medium uppercase tracking-[0.18em] text-[var(--ui-ink-muted)]">
              Powered by
            </span>
            <span className="font-display text-[15px] font-semibold tracking-[0.04em] text-[var(--ui-ink)]">
              Eigenia
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
