"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Cloud,
  Lock,
  LogIn,
  LogOut,
  Palette,
  Upload,
} from "lucide-react";
import { useAuth, useStudio, useUiTheme } from "@/context/AppProviders";
import { UI_THEMES } from "@/lib/ui-theme";
import { PWAInstallButton } from "@/components/PWAInstallButton";

const NAV_ITEMS = [
  { href: "/studio", label: "Studio", requiresAuth: true },
  { href: "/observatory", label: "Observatory", requiresAuth: true },
  { href: "/mpn-conductor", label: "Wizard", requiresAuth: true },
  { href: "/scripts", label: "Scripts", requiresAuth: true },
  { href: "/voice-lab", label: "Voice Lab", requiresAuth: true },
  { href: "/vault", label: "File Vault", requiresAuth: true },
  { href: "/pricing", label: "Plans", requiresAuth: false },
];

export function NavigationHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, authReady, membership, isAdmin, signIn, signOut } = useAuth();
  const { cloudSyncStatus } = useStudio();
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
  const isPublicShowcase = pathname === "/" || pathname === "/wiki";

  const handleHeaderSignIn = async () => {
    const signedIn = await signIn();
    if (signedIn && isLanding) {
      router.push("/studio");
    }
  };

  return (
    <header className="conservatory-header sticky top-0 z-40 border-b border-[var(--ui-border)] pt-[env(safe-area-inset-top)]">
      {/* Razor-thin Dutch Orange reading line gliding across header */}
      <div
        aria-hidden="true"
        data-testid="header-reading-progress"
        className="header-reading-progress"
      />

      <div
        className={`conservatory-header-inner mx-auto flex w-full items-center justify-between gap-3 sm:gap-5 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] lg:pl-[max(2rem,env(safe-area-inset-left))] lg:pr-[max(2rem,env(safe-area-inset-right))] ${
          isPublicShowcase ? "max-w-[1320px]" : "max-w-[1680px]"
        }`}
      >
        {/* Zone 1: Single-element typographic wordmark */}
        <Link
          href="/"
          title="MPN Conservatory — Powered by Eigenia"
          className="font-display shrink-0 whitespace-nowrap text-xl font-semibold tracking-tight text-[var(--ui-ink)] transition-colors hover:text-[var(--ui-accent)] sm:text-2xl"
        >
          MPN Conservatory
        </Link>

        {/* Zone 2: Clean single-line navigation links (scrollable on compact tablets without wrapping) */}
        <nav
          aria-label="Primary"
          className="touch-scroll-x hidden min-w-0 items-center gap-3.5 overflow-x-auto py-1 md:flex lg:gap-5"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const showLock = authReady && !user && item.requiresAuth;
            return (
              <Link
                key={item.href}
                href={item.href}
                data-active={active ? "true" : "false"}
                title={
                  showLock
                    ? `${item.label} — Free Google sign-in required`
                    : item.label
                }
                className={`link-archival shrink-0 gap-1.5 whitespace-nowrap py-1 text-sm font-medium ${
                  active
                    ? "text-[var(--ui-ink)]"
                    : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                }`}
              >
                <span>{item.label}</span>
                {showLock && (
                  <Lock
                    className="h-3 w-3 text-[var(--ui-ink-muted)] opacity-75"
                    aria-hidden="true"
                  />
                )}
              </Link>
            );
          })}
          {isAdmin && (
            <Link
              href="/admin"
              data-active={
                pathname === "/admin" || pathname.startsWith("/admin/")
                  ? "true"
                  : "false"
              }
              className={`link-archival shrink-0 gap-1.5 whitespace-nowrap py-1 text-sm font-semibold ${
                pathname === "/admin" || pathname.startsWith("/admin/")
                  ? "text-[var(--ui-accent)]"
                  : "text-[var(--ui-accent)]/85 hover:text-[var(--ui-accent)]"
              }`}
            >
              <span>Admin</span>
            </Link>
          )}
        </nav>

        {/* Zone 3: Aesthetic Preference Menu (Internal Workspaces Only), Install, Auth & Primary Action */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <PWAInstallButton />
          {user && membership && (
            <Link
              href={isAdmin ? "/admin" : "/pricing"}
              title={
                isAdmin
                  ? "Open Conservatory Admin Control Center"
                  : "View your Conservatory plan, AI credit balance, and rate limits"
              }
              className="glow-outline-hover hidden items-center gap-1.5 rounded border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] px-2.5 py-1.5 font-mono-tabular text-[11px] font-medium text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)] xl:inline-flex"
            >
              <span>
                {isAdmin
                  ? "Admin · ∞"
                  : `${Math.max(
                      0,
                      membership.monthlyCreditLimit +
                        membership.bonusCredits -
                        membership.creditsUsedThisMonth
                    )} cr`}
              </span>
            </Link>
          )}
          {!isPublicShowcase && (
            <div ref={prefsRef} className="relative">
              <button
                type="button"
                onClick={() => setPrefsOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={prefsOpen}
                aria-label={`UI Appearance Preference: ${themeDef.name}`}
                title={`Workspace Aesthetic: ${themeDef.name}`}
                className={`btn-sheen inline-flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded border px-2.5 py-1.5 text-xs font-medium sm:min-h-0 sm:min-w-0 ${
                  prefsOpen
                    ? "border-[var(--ui-accent)] bg-[var(--ui-surface)] text-[var(--ui-ink)]"
                    : "border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                }`}
              >
                <Palette className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
                <span className="hidden sm:inline">{themeDef.shortName}</span>
              </button>

              {prefsOpen && (
                <div
                  role="menu"
                  aria-label="Conservatory Aesthetic Preferences"
                  className="velvet-modal absolute right-0 mt-2 w-[310px] rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)] bg-[var(--ui-surface-elevated)] p-3 shadow-2xl"
                >
                  <div className="border-b border-[var(--ui-border)] pb-2">
                    <div className="font-mono-tabular text-[10px] font-semibold tracking-[0.14em] text-[var(--ui-ink-muted)]">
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
          )}

          {authReady && (
            <>
              {user ? (
                <button
                  type="button"
                  onClick={() => void signOut()}
                  title={`Signed in as ${user.email ?? user.displayName ?? "Composer"} (${cloudSyncStatus === "saved" ? "Cloud session saved" : cloudSyncStatus === "saving" ? "Syncing session…" : "Auto-save ready"}) — click to sign out`}
                  className="btn-sheen inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink-secondary)] hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-ink)]"
                >
                  <Cloud
                    className={`h-3.5 w-3.5 ${
                      cloudSyncStatus === "saved"
                        ? "text-[var(--ui-accent)]"
                        : "text-[var(--ui-ink-muted)]"
                    }`}
                    aria-hidden="true"
                  />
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
                  data-testid="nav-google-signin-btn"
                  onClick={() => void handleHeaderSignIn()}
                  className="btn-sheen inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Sign In Free</span>
                </button>
              )}
            </>
          )}

          {isLanding ? (
            user ? (
              <Link
                href="/studio"
                className="btn-sheen group inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded bg-[var(--ui-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
              >
                <span>Enter Studio</span>
                <ArrowRight className="arrow-glide h-3.5 w-3.5" />
              </Link>
            ) : (
              <a
                href="#walkthrough-cinema"
                className="btn-sheen group inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded bg-[var(--ui-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
              >
                <span>Watch Film Tour</span>
                <ArrowRight className="arrow-glide h-3.5 w-3.5" />
              </a>
            )
          ) : user ? (
            <Link
              href="/scripts?import=1"
              className="btn-sheen inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded bg-[var(--ui-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import Play</span>
            </Link>
          ) : (
            <Link
              href="/#walkthrough-cinema"
              className="btn-sheen group inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded bg-[var(--ui-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
            >
              <span>Watch Film Tour</span>
              <ArrowRight className="arrow-glide h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
