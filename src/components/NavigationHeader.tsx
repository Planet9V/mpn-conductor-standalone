"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  Check,
  LogIn,
  LogOut,
  Palette,
  Upload,
} from "lucide-react";
import { useAuth, useUiTheme } from "@/context/AppProviders";
import { UI_THEMES } from "@/lib/ui-theme";

const NAV_ITEMS = [
  { href: "/studio", label: "Studio" },
  { href: "/observatory", label: "Observatory" },
  { href: "/mpn-conductor", label: "Wizard" },
  { href: "/scripts", label: "Scripts" },
  { href: "/voice-lab", label: "Voice Lab" },
  { href: "/wiki", label: "Wiki" },
];

export function NavigationHeader() {
  const pathname = usePathname();
  const { user, authReady, signIn, signOut } = useAuth();
  const { uiTheme, themeDef, setUiTheme } = useUiTheme();
  const [prefsOpen, setPrefsOpen] = useState(false);
  const prefsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!prefsOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (prefsRef.current && !prefsRef.current.contains(e.target as Node)) {
        setPrefsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPrefsOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [prefsOpen]);

  const isLanding = pathname === "/";

  return (
    <header
      className="sticky top-0 z-40 border-b border-[var(--ui-border)] backdrop-blur-md transition-colors duration-150"
      style={{ backgroundColor: "var(--ui-surface-glass)" }}
    >
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element typographic wordmark */}
        <Link
          href="/"
          title="MPN Conservatory: The McKenney–Lacan Engine — Catastrophe & Cadence"
          className="font-display shrink-0 whitespace-nowrap text-2xl font-semibold tracking-tight text-[var(--ui-ink)] transition-colors hover:text-[var(--ui-accent)]"
        >
          MPN Conservatory
        </Link>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`shrink-0 whitespace-nowrap px-3 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? "border-b-2 border-[var(--ui-accent)] text-[var(--ui-ink)]"
                    : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Aesthetic Preference Menu, Auth & Primary Action */}
        <div className="flex shrink-0 items-center gap-2">
          {/* UI Aesthetic Preferences Popover */}
          <div ref={prefsRef} className="relative">
            <button
              type="button"
              onClick={() => setPrefsOpen((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={prefsOpen}
              aria-label={`UI Appearance Preference: ${themeDef.name}`}
              title={`Workspace Aesthetic: ${themeDef.name}`}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                prefsOpen
                  ? "border-[var(--ui-accent)] bg-[var(--ui-surface)] text-[var(--ui-ink)]"
                  : "border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-ink-secondary)] hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-ink)]"
              }`}
            >
              <Palette className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
              <span className="hidden sm:inline">{themeDef.shortName}</span>
            </button>

            {prefsOpen && (
              <div
                role="menu"
                aria-label="Conservatory Aesthetic Preferences"
                className="absolute right-0 mt-2 w-[310px] rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)] bg-[var(--ui-surface-elevated)] p-3 shadow-2xl"
              >
                <div className="border-b border-[var(--ui-border)] pb-2">
                  <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ui-ink-muted)]">
                    Interface Preference
                  </div>
                  <div className="mt-0.5 text-xs text-[var(--ui-ink-secondary)]">
                    Choose a studio aesthetic. Engraved scores keep crisp paper
                    legibility in all modes.
                  </div>
                </div>

                <div className="mt-2 space-y-1.5">
                  {UI_THEMES.map((theme) => {
                    const active = uiTheme === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={active}
                        onClick={() => {
                          setUiTheme(theme.id);
                          setPrefsOpen(false);
                        }}
                        className={`flex w-full items-start justify-between gap-2.5 rounded border p-2.5 text-left transition-colors ${
                          active
                            ? "border-[var(--ui-accent)] bg-[var(--ui-accent-soft)]"
                            : "border-transparent hover:border-[var(--ui-border)] hover:bg-[var(--ui-surface-subtle)]"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-[var(--ui-ink)]">
                              {theme.name}
                            </span>
                            {active && (
                              <Check className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent)]" />
                            )}
                          </div>
                          <div className="mt-0.5 font-mono-tabular text-[10px] leading-snug text-[var(--ui-ink-muted)]">
                            {theme.lineage}
                          </div>
                        </div>

                        <div
                          className="mt-0.5 flex shrink-0 items-center gap-1"
                          aria-hidden="true"
                        >
                          <span
                            className="h-3.5 w-3.5 rounded-sm border border-black/20"
                            style={{ backgroundColor: theme.swatches.canvas }}
                          />
                          <span
                            className="h-3.5 w-3.5 rounded-sm border border-black/20"
                            style={{ backgroundColor: theme.swatches.scorePaper }}
                          />
                          <span
                            className="h-3.5 w-3.5 rounded-sm border border-black/20"
                            style={{ backgroundColor: theme.swatches.accent }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {authReady && (
            <>
              {user ? (
                <button
                  type="button"
                  onClick={() => void signOut()}
                  title={`Signed in as ${user.email ?? user.displayName ?? "Composer"} — click to sign out`}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink-secondary)] transition-colors hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-ink)]"
                >
                  <span className="max-w-[100px] truncate">
                    {user.displayName?.split(" ")[0] ||
                      user.email?.split("@")[0] ||
                      "Account"}
                  </span>
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void signIn()}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink)] transition-colors hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Sign In</span>
                </button>
              )}
            </>
          )}

          {isLanding ? (
            <Link
              href="/studio"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded bg-[var(--ui-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-accent-ink)] transition-colors hover:bg-[var(--ui-accent-hover)]"
            >
              <span>Enter Studio</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <Link
              href="/scripts?import=1"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded bg-[var(--ui-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-accent-ink)] transition-colors hover:bg-[var(--ui-accent-hover)]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import Play</span>
            </Link>
          )}
        </div>
      </div>

      {/* Compact mobile nav bar */}
      <nav
        aria-label="Mobile"
        className="flex items-center gap-1 overflow-x-auto border-t border-[var(--ui-border)] px-4 py-1.5 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`shrink-0 whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium ${
                active
                  ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                  : "text-[var(--ui-ink-secondary)] hover:bg-[var(--ui-surface-subtle)]"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
