"use client";

import React, { Component, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cloud,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/AppProviders";
import {
  getMyWaitlistEntry,
  joinFounderWaitlist,
  type WaitlistEntryRecord,
} from "@/lib/firestore-service";
import { DEFAULT_FOUNDER_CAP } from "@/lib/saas-plans";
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
    title: "50-Seat Founding Cohort",
    detail:
      "The first 50 registered composers receive a permanent Founder Free seat with 150 monthly AI credits and unlimited local score & 3D Cinema rendering.",
  },
  {
    index: "II",
    title: "Seventeen Musical Traditions",
    detail:
      "Full rehearsal playback across twenty-three distinct instruments with authentic genre casting and one-click Revert Cast.",
  },
  {
    index: "III",
    title: "3D Cinema Stage & HD Vault",
    detail:
      "Direct your finished compositions inside six theatrical venues with real-time audio-reactive 3D Thom Fold sculptures and downloadable HD films.",
  },
  {
    index: "IV",
    title: "Strict Personal Privacy",
    detail:
      "Owner-isolated cloud archive so your scripts, voice analyses, presets, and compositions remain strictly private to your account.",
  },
];

export function StudioAuthGate({
  workspaceLabel = "Conservatory Studio",
  children,
}: {
  workspaceLabel?: string;
  children: ReactNode;
}) {
  const {
    user,
    authReady,
    authError,
    membership,
    membershipLoading,
    registrationStatus,
    isAdmin,
    signIn,
    signOut,
  } = useAuth();
  const [signingIn, setSigningIn] = useState(false);
  const [waitlistNote, setWaitlistNote] = useState("");
  const [waitlistEntry, setWaitlistEntry] = useState<WaitlistEntryRecord | null>(
    null
  );
  const [submittingWaitlist, setSubmittingWaitlist] = useState(false);
  const [waitlistError, setWaitlistError] = useState<string | null>(null);

  const isWaitlisted = Boolean(
    user && !isAdmin && !membershipLoading && membership?.tier === "waitlist"
  );

  useEffect(() => {
    if (!user || !isWaitlisted) return;
    let cancelled = false;
    void getMyWaitlistEntry(user.uid).then((entry) => {
      if (!cancelled) setWaitlistEntry(entry);
    });
    return () => {
      cancelled = true;
    };
  }, [user, isWaitlisted]);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    try {
      await signIn();
    } finally {
      setSigningIn(false);
    }
  };

  const handleJoinWaitlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmittingWaitlist(true);
    setWaitlistError(null);
    try {
      await joinFounderWaitlist(
        { uid: user.uid, email: user.email, displayName: user.displayName },
        waitlistNote
      );
      const saved = await getMyWaitlistEntry(user.uid);
      setWaitlistEntry(
        saved ?? {
          id: `wl_${user.uid}`,
          ownerId: user.uid,
          email: user.email || "",
          displayName: user.displayName || "Composer",
          note: waitlistNote,
          status: "pending",
        }
      );
    } catch (err) {
      setWaitlistError(
        err instanceof Error ? err.message : "Unable to submit waitlist request."
      );
    } finally {
      setSubmittingWaitlist(false);
    }
  };

  if (!authReady || (user && membershipLoading)) {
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

  const founderCap = registrationStatus?.founderCap ?? DEFAULT_FOUNDER_CAP;
  const founderCount = registrationStatus?.founderCount ?? 0;
  const seatsRemaining =
    registrationStatus?.seatsRemaining ?? Math.max(0, founderCap - founderCount);
  const cohortFull = seatsRemaining <= 0;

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
                  "linear-gradient(to top, rgba(12, 13, 16, 0.86) 0%, rgba(12, 13, 16, 0.25) 60%, transparent 100%)",
              }}
            >
              <div className="flex items-center gap-2 font-mono-tabular text-[11px] font-medium tracking-[0.12em] text-[#f8f7f4]">
                <Lock className="h-3.5 w-3.5 text-white/80" />
                <span>
                  {cohortFull
                    ? `Founding Cohort Full (${founderCount}/${founderCap})`
                    : `Founding Cohort · ${seatsRemaining} of ${founderCap} Free Seats Open`}
                </span>
              </div>
              <div className="hidden items-center gap-1.5 font-mono-tabular text-[11px] text-white/75 sm:flex">
                <Cloud className="h-3.5 w-3.5 text-white/75" />
                <span>Private Cloud Archive · Powered by Eigenia</span>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-10">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 border-l-2 border-[var(--ui-accent)] pl-3 font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ui-accent)]">
                  <Users className="h-3.5 w-3.5" />
                  <span>
                    {cohortFull
                      ? `${founderCount} / ${founderCap} Founder Seats Claimed · Waitlist Open`
                      : `${seatsRemaining} / ${founderCap} Founder Free Seats Remaining`}
                  </span>
                </div>

                <h1
                  id="studio-auth-gate-heading"
                  className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight text-[var(--ui-ink)] sm:text-4xl"
                  style={{ textWrap: "balance" }}
                >
                  Sign in with Google to Enter {workspaceLabel}
                </h1>
                <p className="mt-4 text-sm leading-relaxed text-[var(--ui-ink-secondary)] sm:text-[15px]">
                  {cohortFull
                    ? "All 50 Founding Composer free seats have been claimed. Sign in with Google to reserve your priority waitlist spot, or view Creator & Conservatory Pro memberships."
                    : `The first ${founderCap} composers receive a complimentary Founder Free membership (150 monthly AI credits + unlimited local engraving & 3D Cinema export). Sign in with Google to claim seat #${Math.min(founderCap, founderCount + 1)}.`}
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
                        : cohortFull
                        ? "Sign in to Join Waitlist"
                        : "Claim Founder Free Seat with Google"}
                    </span>
                    <ArrowRight className="arrow-glide h-4 w-4" />
                  </button>

                  <Link
                    href="/pricing"
                    className="btn-sheen inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-4 py-3 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
                    <span>Plans & Credits</span>
                  </Link>

                  <Link
                    href="/#capabilities-tour"
                    className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2 py-3 text-xs font-medium text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Season Tour</span>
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
                    No credit card for Founder cohort
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
                    Local engraving & 3D stage always 0 credits
                  </span>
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

  // Enforce admin account lock immediately for non-admin users
  const isAccountLocked = Boolean(
    user && !isAdmin && !membershipLoading && membership?.accountStatus === "locked"
  );

  if (isAccountLocked) {
    return (
      <section
        data-testid="account-locked-gate"
        className="velvet-modal mx-auto my-8 max-w-2xl"
      >
        <div className="rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-6 shadow-[var(--ui-shadow-elevated)] sm:p-10">
          <div className="inline-flex items-center gap-2 font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.14em] text-red-500">
            <Lock className="h-3.5 w-3.5" />
            <span>Account Temporarily Locked</span>
          </div>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[var(--ui-ink)]">
            Workspace Access Is Currently Paused
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--ui-ink-secondary)]">
            Access for{" "}
            <span className="font-medium text-[var(--ui-ink)]">
              {user.email}
            </span>{" "}
            has been locked by a Conservatory administrator.
          </p>
          {membership?.lockedReason && (
            <div className="mt-4 rounded border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] p-4 text-xs leading-relaxed text-[var(--ui-ink)]">
              <span className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--ui-ink-muted)]">
                Administrator Note
              </span>
              <p className="mt-1">{membership.lockedReason}</p>
            </div>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void signOut()}
              className="rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-4 py-2 text-xs font-semibold text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
            >
              Sign Out
            </button>
            <Link
              href="/"
              className="px-2 py-2 text-xs text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
            >
              Return Home
            </Link>
          </div>
        </div>
      </section>
    );
  }

  // Waitlist gate for seat #51+ (non-admin)
  if (isWaitlisted) {
    return (
      <section
        data-testid="founder-waitlist-gate"
        className="velvet-modal mx-auto my-8 max-w-3xl"
      >
        <div className="rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-6 shadow-[var(--ui-shadow-elevated)] sm:p-10">
          <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ui-accent)]">
            Founding Cohort At Capacity ({founderCount} / {founderCap})
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[var(--ui-ink)]">
            Reserve Your Place on the Conservatory Waitlist
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--ui-ink-secondary)]">
            Signed in as{" "}
            <span className="font-medium text-[var(--ui-ink)]">
              {user.email}
            </span>
            . All {founderCap} Founding Free seats are currently allocated. Join
            the priority waitlist below and we will admit you as seats open — or
            explore Creator and Conservatory Pro plans for immediate full access.
          </p>

          {waitlistEntry ? (
            <div className="mt-6 rounded border border-[var(--ui-accent)]/40 bg-[var(--ui-accent-soft)] p-5">
              <div className="flex items-center gap-2 font-mono-tabular text-xs font-semibold uppercase tracking-[0.1em] text-[var(--ui-accent)]">
                <CheckCircle2 className="h-4 w-4" />
                <span>Waitlist Request Recorded ({waitlistEntry.status})</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
                Your account ({waitlistEntry.email}) is queued for Conservatory
                admission. Once admitted by the Conservatory administrator,
                simply refresh this page to enter {workspaceLabel}.
              </p>
            </div>
          ) : (
            <form onSubmit={(e) => void handleJoinWaitlist(e)} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="waitlist-note"
                  className="block font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--ui-ink-muted)]"
                >
                  Tell us what you are composing or directing (optional)
                </label>
                <textarea
                  id="waitlist-note"
                  rows={3}
                  maxLength={500}
                  value={waitlistNote}
                  onChange={(e) => setWaitlistNote(e.target.value)}
                  placeholder="e.g., Chamber opera adaptation, university theater workshop, film scoring..."
                  className="mt-2 w-full rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-3.5 py-2.5 text-sm text-[var(--ui-ink)] outline-none focus:border-[var(--ui-accent)]"
                />
              </div>
              {waitlistError && (
                <p role="alert" className="text-xs text-red-500">
                  {waitlistError}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={submittingWaitlist}
                  className="btn-sheen inline-flex items-center gap-2 rounded-[var(--ui-radius-card)] bg-[var(--ui-accent)] px-5 py-2.5 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)] disabled:opacity-60"
                >
                  <span>
                    {submittingWaitlist
                      ? "Submitting Waitlist Request…"
                      : "Join Priority Waitlist"}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <Link
                  href="/pricing"
                  className="inline-flex items-center gap-1.5 rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-4 py-2.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
                  <span>View SaaS Plans</span>
                </Link>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="px-2 py-2 text-xs text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
                >
                  Sign Out
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    );
  }

  return <WorkspaceErrorBoundary>{children}</WorkspaceErrorBoundary>;
}
