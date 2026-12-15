"use client";

import React, { Component, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cloud,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/context/AppProviders";
import conservatoryLibraryImg from "@/assets/images/venue_conservatory_library_1797284766454.jpg";

function GoogleMark({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45c-.28 1.49-1.12 2.75-2.38 3.6v2.99h3.85c2.25-2.07 3.57-5.12 3.57-8.62Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.85-2.99c-1.07.72-2.44 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.28v3.08A11.99 11.99 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.25 14.28A7.2 7.2 0 0 1 4.87 12c0-.79.14-1.56.38-2.28V6.64H1.28A12 12 0 0 0 0 12c0 1.94.46 3.78 1.28 5.36l3.97-3.08Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A11.99 11.99 0 0 0 1.28 6.64l3.97 3.08C6.2 6.87 8.86 4.75 12 4.75Z"
      />
    </svg>
  );
}

interface BoundaryProps {
  children: ReactNode;
}

interface BoundaryState {
  hasError: boolean;
  message: string;
}

class WorkspaceErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  constructor(props: BoundaryProps) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): BoundaryState {
    return {
      hasError: true,
      message: error?.message || "An unexpected workspace error occurred.",
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="velvet-modal mx-auto my-12 max-w-xl rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-8">
          <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ui-accent-secondary)]">
            Workspace Recovery
          </p>
          <h2 className="mt-2 font-display text-2xl font-semibold text-[var(--ui-ink)]">
            Unable to Render Studio Session
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--ui-ink-secondary)]">
            {this.state.message}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: "" })}
              className="btn-sheen inline-flex shrink-0 items-center whitespace-nowrap rounded bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
            >
              Retry Workspace
            </button>
            <Link
              href="/"
              className="link-archival inline-flex shrink-0 items-center whitespace-nowrap px-2 py-2 text-xs font-medium text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
            >
              Return Home
            </Link>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const ACCOUNT_BENEFITS = [
  {
    index: "I",
    title: "Automatic Private Archive",
    detail:
      "Every composition, dramatic cast, ensemble choice, and named edition is preserved automatically under your Google account.",
  },
  {
    index: "II",
    title: "Seventeen Musical Traditions",
    detail:
      "Full rehearsal playback across twenty-three distinct instruments with authentic genre casting and one-click Revert Cast.",
  },
  {
    index: "III",
    title: "Spoken Drama & Sung Libretto",
    detail:
      "Up to sixteen character voices speaking or singing your script in six languages alongside engraved multi-stave scores.",
  },
  {
    index: "IV",
    title: "Strict Personal Privacy",
    detail:
      "Complimentary house membership with owner-isolated privacy so your scripts, analyses, and works remain visible only to you.",
  },
];

export function StudioAuthGate({
  workspaceLabel = "Conservatory Studio",
  children,
}: {
  workspaceLabel?: string;
  children: ReactNode;
}) {
  const { user, authReady, authError, signIn } = useAuth();
  const [signingIn, setSigningIn] = useState(false);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    try {
      await signIn();
    } finally {
      setSigningIn(false);
    }
  };

  if (!authReady) {
    return (
      <div
        data-testid="studio-auth-loading"
        className="velvet-modal mx-auto my-16 max-w-lg rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] p-8 text-center"
      >
        <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-[var(--ui-border-strong)] border-t-[var(--ui-accent)]" />
        <p className="mt-4 font-mono-tabular text-xs uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">
          Verifying Conservatory Admission
        </p>
        <p className="mt-1.5 text-sm text-[var(--ui-ink-secondary)]">
          Preparing your private {workspaceLabel}…
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <section
        data-testid="studio-auth-gate"
        aria-labelledby="studio-auth-gate-heading"
        className="velvet-modal mx-auto my-6 max-w-5xl lg:my-10"
      >
        <div className="overflow-hidden rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] shadow-[var(--ui-shadow-elevated)]">
          {/* Architectural Conservatory Library Banner */}
          <div className="folio-frame relative h-48 w-full rounded-none border-b border-[var(--ui-border)] bg-[#0f1012] sm:h-56">
            <Image
              src={conservatoryLibraryImg}
              alt="Double-height limestone conservatory music library and score archive"
              priority
              className="folio-drift h-full w-full object-cover"
            />
            <div
              className="pointer-events-none absolute inset-0 flex items-end justify-between px-6 py-4 sm:px-10"
              style={{
                background:
                  "linear-gradient(to top, rgba(12, 13, 16, 0.82) 0%, rgba(12, 13, 16, 0.22) 60%, transparent 100%)",
              }}
            >
              <div className="flex items-center gap-2 font-mono-tabular text-[11px] font-medium tracking-[0.12em] text-[#f8f7f4]">
                <Lock className="h-3.5 w-3.5 text-white/80" />
                <span>Complimentary Google Admission</span>
              </div>
              <div className="hidden items-center gap-1.5 font-mono-tabular text-[11px] text-white/75 sm:flex">
                <Cloud className="h-3.5 w-3.5 text-white/75" />
                <span>Private Archive Included</span>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-10">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <h1
                  id="studio-auth-gate-heading"
                  className="font-display text-3xl font-semibold leading-tight tracking-tight text-[var(--ui-ink)] sm:text-4xl"
                  style={{ textWrap: "balance" }}
                >
                  Sign in with Google to Enter {workspaceLabel}
                </h1>
                <p className="mt-4 text-sm leading-relaxed text-[var(--ui-ink-secondary)] sm:text-[15px]">
                  Membership in MPN Conservatory is completely complimentary.
                  Sign in with your Google account to unlock every rehearsal
                  desk, dramatic voice hall, observatory, and your private
                  permanent archive across devices.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    data-testid="google-signin-gate-btn"
                    disabled={signingIn}
                    onClick={() => void handleGoogleSignIn()}
                    className="btn-sheen group inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-[var(--ui-radius-card)] bg-[var(--ui-accent)] px-6 py-3 text-sm font-semibold text-[var(--ui-accent-ink)] shadow-sm hover:bg-[var(--ui-accent-hover)] disabled:opacity-60"
                  >
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-sm bg-white p-0.5">
                      <GoogleMark className="h-3.5 w-3.5" />
                    </span>
                    <span>
                      {signingIn
                        ? "Opening Google Sign-In…"
                        : "Continue Free with Google"}
                    </span>
                    <ArrowRight className="arrow-glide h-4 w-4" />
                  </button>

                  <Link
                    href="/#capabilities-tour"
                    className="btn-sheen inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-4 py-3 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Season Programme Tour</span>
                  </Link>
                </div>

                {authError && (
                  <p
                    role="alert"
                    className="mt-4 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ui-ink)]"
                  >
                    {authError}
                  </p>
                )}

                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--ui-ink-muted)]">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
                    No credit card required
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
                    Instant desk restoration
                  </span>
                  <Link
                    href="/wiki"
                    className="link-archival inline-flex items-center gap-1.5 text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Public Reference Archive</span>
                    <ArrowRight className="arrow-glide h-3 w-3" />
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 border-t border-[var(--ui-border)] pt-6 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
                {ACCOUNT_BENEFITS.map((item, idx) => (
                  <div
                    key={item.index}
                    className="arch-cascade-item rounded border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] p-3.5"
                    style={{ "--stagger": idx } as React.CSSProperties}
                  >
                    <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ui-accent-secondary)]">
                      {item.index} · {item.title}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return <WorkspaceErrorBoundary>{children}</WorkspaceErrorBoundary>;
}
