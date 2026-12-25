"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  Crown,
  Gauge,
  RefreshCw,
  Shield,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import { useAuth } from "@/context/AppProviders";
import {
  ADMIN_EMAIL,
  AI_ACTION_COSTS,
  CREDIT_TOP_UP_PACKS,
  PLAN_CATALOG,
  PUBLIC_PRICING_TIERS,
  getPlanDefinition,
  type BillingCycle,
  type PlanTier,
} from "@/lib/saas-plans";
import {
  adminAdmitWaitlistEntry,
  adminListAllMemberships,
  adminListWaitlist,
  adminUpdateMemberPlan,
  adminUpdateRegistrationConfig,
  listUserUsageEvents,
  type MembershipRecord,
  type UsageEventRecord,
  type WaitlistEntryRecord,
} from "@/lib/firestore-service";
import { getAuthRequestHeaders } from "@/lib/safe-fetch";
import type { QuotaSnapshot } from "@/lib/server/api-quota-guard";

export function PricingAndAdminConsole() {
  const {
    user,
    membership,
    registrationStatus,
    isAdmin,
    refreshMembership,
    signIn,
  } = useAuth();

  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("annual");
  const [quotaSnapshot, setQuotaSnapshot] = useState<QuotaSnapshot | null>(null);
  const [usageEvents, setUsageEvents] = useState<UsageEventRecord[]>([]);
  const [loadingQuota, setLoadingQuota] = useState(false);

  // Admin Console state (only populated when isAdmin === true)
  const [adminMembers, setAdminMembers] = useState<MembershipRecord[]>([]);
  const [adminWaitlist, setAdminWaitlist] = useState<WaitlistEntryRecord[]>([]);
  const [adminBusy, setAdminBusy] = useState(false);
  const [adminStatusMsg, setAdminStatusMsg] = useState<string | null>(null);
  const [capInput, setCapInput] = useState<number>(
    registrationStatus?.founderCap ?? 50
  );
  const [waitlistOpenInput, setWaitlistOpenInput] = useState<boolean>(
    registrationStatus?.waitlistOpen ?? true
  );

  const loadQuotaAndUsage = useCallback(async () => {
    if (!user) return;
    setLoadingQuota(true);
    try {
      const headers = await getAuthRequestHeaders();
      const [quotaRes, events] = await Promise.all([
        fetch("/api/account/quota", {
          method: "GET",
          headers: { Accept: "application/json", ...headers },
          cache: "no-store",
        }),
        listUserUsageEvents(user.uid).catch(() => []),
      ]);
      if (quotaRes.ok) {
        const snap = (await quotaRes.json()) as QuotaSnapshot;
        setQuotaSnapshot(snap);
      }
      setUsageEvents(events);
    } catch {
      // Keep graceful UI if offline
    } finally {
      setLoadingQuota(false);
    }
  }, [user]);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setAdminBusy(true);
    setAdminStatusMsg(null);
    try {
      const [members, waitlist] = await Promise.all([
        adminListAllMemberships(),
        adminListWaitlist(),
      ]);
      setAdminMembers(members);
      setAdminWaitlist(waitlist);
    } catch (err) {
      setAdminStatusMsg(
        err instanceof Error ? err.message : "Could not load admin registry."
      );
    } finally {
      setAdminBusy(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) {
        void loadQuotaAndUsage();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [user, loadQuotaAndUsage]);

  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) {
        void loadAdminData();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isAdmin, loadAdminData]);

  const handleSaveCapConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setAdminBusy(true);
    setAdminStatusMsg(null);
    try {
      const updated = await adminUpdateRegistrationConfig({
        founderCap: capInput,
        waitlistOpen: waitlistOpenInput,
      });
      await refreshMembership();
      setAdminStatusMsg(
        `Registration cap saved: ${updated.founderCount} / ${updated.founderCap} Founder seats claimed.`
      );
    } catch (err) {
      setAdminStatusMsg(
        err instanceof Error ? err.message : "Unable to update Founder cap."
      );
    } finally {
      setAdminBusy(false);
    }
  };

  const handleAdminTierChange = async (
    member: MembershipRecord,
    nextTier: PlanTier
  ) => {
    setAdminBusy(true);
    setAdminStatusMsg(null);
    try {
      const cycle: BillingCycle =
        nextTier === "founder" || nextTier === "waitlist" || nextTier === "admin"
          ? "none"
          : "monthly";
      await adminUpdateMemberPlan(member.ownerId, {
        tier: nextTier,
        billingCycle: cycle,
      });
      await loadAdminData();
      setAdminStatusMsg(`Updated ${member.email} to ${getPlanDefinition(nextTier).name}.`);
    } catch (err) {
      setAdminStatusMsg(
        err instanceof Error ? err.message : "Unable to update member tier."
      );
    } finally {
      setAdminBusy(false);
    }
  };

  const handleAdminGrantBonus = async (member: MembershipRecord, delta: number) => {
    setAdminBusy(true);
    setAdminStatusMsg(null);
    try {
      await adminUpdateMemberPlan(member.ownerId, {
        tier: member.tier,
        bonusCreditsDelta: delta,
      });
      await loadAdminData();
      setAdminStatusMsg(`Granted +${delta} bonus credits to ${member.email}.`);
    } catch (err) {
      setAdminStatusMsg(
        err instanceof Error ? err.message : "Unable to grant bonus credits."
      );
    } finally {
      setAdminBusy(false);
    }
  };

  const handleAdmitWaitlist = async (
    entry: WaitlistEntryRecord,
    tier: PlanTier
  ) => {
    setAdminBusy(true);
    setAdminStatusMsg(null);
    try {
      await adminAdmitWaitlistEntry(entry, tier);
      await Promise.all([loadAdminData(), refreshMembership()]);
      setAdminStatusMsg(`Admitted ${entry.email} as ${getPlanDefinition(tier).name}.`);
    } catch (err) {
      setAdminStatusMsg(
        err instanceof Error ? err.message : "Unable to admit waitlist entry."
      );
    } finally {
      setAdminBusy(false);
    }
  };

  const founderCap = registrationStatus?.founderCap ?? 50;
  const founderCount = registrationStatus?.founderCount ?? 0;
  const seatsRemaining =
    registrationStatus?.seatsRemaining ?? Math.max(0, founderCap - founderCount);

  const activePlan = getPlanDefinition(membership?.tier ?? (isAdmin ? "admin" : "founder"));
  const totalPool =
    (membership?.monthlyCreditLimit ?? activePlan.monthlyCredits) +
    (membership?.bonusCredits ?? 0);
  const usedCredits = membership?.creditsUsedThisMonth ?? 0;
  const remainingCredits = isAdmin
    ? 999999
    : Math.max(0, totalPool - usedCredits);
  const usedPct = isAdmin
    ? 0
    : totalPool > 0
    ? Math.min(100, Math.round((usedCredits / totalPool) * 100))
    : 100;

  return (
    <div className="w-full space-y-8 pb-8">
      {/* Header & Billing Cycle Switch */}
      <section className="arch-card rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-6 shadow-[var(--ui-shadow-card)] sm:p-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ui-accent)]">
              Conservatory Membership &amp; AI Compute Metering · Powered by Eigenia
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[var(--ui-ink)] sm:text-4xl">
              Plans Built for Playwrights, Composers &amp; Stages
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ui-ink-secondary)]">
              Local deterministic engraving, Exact Score WAV playback, real-time
              3D Observatory venues, and HD film export always cost{" "}
              <strong className="font-semibold text-[var(--ui-ink)]">
                0 credits
              </strong>
              . AI credits meter only cloud Gemini, Lyria 3 orchestral audio,
              and generative cinema renders.
            </p>
          </div>

          {/* Monthly / Annual Toggle */}
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <div className="inline-flex rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] p-1">
              <button
                type="button"
                onClick={() => setBillingCycle("monthly")}
                className={`rounded px-4 py-2 text-xs font-semibold transition-colors ${
                  billingCycle === "monthly"
                    ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                    : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle("annual")}
                className={`rounded px-4 py-2 text-xs font-semibold transition-colors ${
                  billingCycle === "annual"
                    ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                    : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                }`}
              >
                Annual · Save 20%
              </button>
            </div>
            <div className="flex items-center gap-2 font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
              <Users className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
              <span>
                Founding Cohort: {founderCount} / {founderCap} claimed ({seatsRemaining} free seats open)
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Signed-in User Live Credit & Rate-Limit Meter */}
      {user && (
        <section className="arch-card rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-6 shadow-[var(--ui-shadow-card)]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ui-accent)]">
                {isAdmin ? <Crown className="h-3.5 w-3.5" /> : <Gauge className="h-3.5 w-3.5" />}
                <span>
                  Active Membership · {activePlan.name}
                  {membership?.founderSeatNumber
                    ? ` · Founder Seat #${membership.founderSeatNumber}`
                    : ""}
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--ui-ink-secondary)]">
                {user.email} · Billing period{" "}
                <span className="font-mono-tabular">
                  {membership?.billingPeriodKey ?? "current"}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => void Promise.all([refreshMembership(), loadQuotaAndUsage()])}
              disabled={loadingQuota}
              className="glow-outline-hover inline-flex items-center gap-1.5 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--ui-ink)]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingQuota ? "animate-spin" : ""}`} />
              <span>Refresh Meter</span>
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] p-4">
              <div className="font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[var(--ui-ink-muted)]">
                Monthly AI Credits
              </div>
              <div className="mt-1.5 font-mono-tabular text-2xl font-semibold text-[var(--ui-ink)]">
                {isAdmin ? "Unlimited" : `${remainingCredits} / ${totalPool}`}
              </div>
              {!isAdmin && (
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[var(--ui-border)]">
                  <div
                    className="h-full bg-[var(--ui-accent)] transition-all"
                    style={{ width: `${Math.max(2, 100 - usedPct)}%` }}
                  />
                </div>
              )}
              <p className="mt-2 text-[11px] text-[var(--ui-ink-muted)]">
                {isAdmin
                  ? `Admin bypass active (${ADMIN_EMAIL})`
                  : `${usedCredits} used this month${membership?.bonusCredits ? ` · ${membership.bonusCredits} bonus credits` : ""}`}
              </p>
            </div>

            <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] p-4">
              <div className="font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[var(--ui-ink-muted)]">
                Hourly API Rate Window
              </div>
              <div className="mt-1.5 font-mono-tabular text-2xl font-semibold text-[var(--ui-ink)]">
                {isAdmin
                  ? "Unthrottled"
                  : `${quotaSnapshot?.hourlyUsed ?? 0} / ${activePlan.hourlyRequestsLimit}`}
              </div>
              <p className="mt-2 text-[11px] text-[var(--ui-ink-muted)]">
                Sliding 60-minute Gemini burst safeguard
              </p>
            </div>

            <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] p-4">
              <div className="font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[var(--ui-ink-muted)]">
                Daily Heavy &amp; Cinema Cap
              </div>
              <div className="mt-1.5 font-mono-tabular text-2xl font-semibold text-[var(--ui-ink)]">
                {isAdmin
                  ? "Unlimited"
                  : `${quotaSnapshot?.dailyHeavyUsed ?? 0} / ${activePlan.dailyHeavyActionLimit}`}
              </div>
              <p className="mt-2 text-[11px] text-[var(--ui-ink-muted)]">
                Cinema clips today:{" "}
                {isAdmin
                  ? "Unlimited"
                  : `${quotaSnapshot?.dailyCinemaUsed ?? 0} / ${activePlan.dailyCinemaLimit}`}{" "}
                · Export up to {activePlan.maxExportResolution}
              </p>
            </div>
          </div>

          {usageEvents.length > 0 && (
            <div className="mt-5 border-t border-[var(--ui-border)] pt-4">
              <p className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">
                Recent Metered AI Actions
              </p>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {usageEvents.slice(0, 6).map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between rounded border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] px-3 py-2 text-xs"
                  >
                    <span className="truncate font-medium text-[var(--ui-ink)]">
                      {AI_ACTION_COSTS[ev.actionKey as keyof typeof AI_ACTION_COSTS]?.label ??
                        ev.actionKey}
                    </span>
                    <span className="ml-2 shrink-0 font-mono-tabular text-[11px] text-[var(--ui-accent)]">
                      -{ev.credits} cr
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 4-Tier SaaS Pricing Grid */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
        {PUBLIC_PRICING_TIERS.map((tierKey) => {
          const plan = PLAN_CATALOG[tierKey];
          const price =
            billingCycle === "annual"
              ? plan.annualMonthlyEquivalentUsd
              : plan.monthlyPriceUsd;
          const isCurrent = membership?.tier === plan.tier;
          const isFounderFull = plan.tier === "founder" && seatsRemaining <= 0;

          return (
            <article
              key={plan.tier}
              className={`arch-card flex flex-col justify-between rounded-[var(--ui-radius-card)] border p-6 shadow-[var(--ui-shadow-card)] ${
                plan.highlighted
                  ? "border-[var(--ui-accent)] bg-[var(--ui-surface)] ring-1 ring-[var(--ui-accent)]/30"
                  : "border-[var(--ui-border-strong)] bg-[var(--ui-surface)]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-xl font-semibold text-[var(--ui-ink)]">
                    {plan.name}
                  </h2>
                  {plan.badge && (
                    <span className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--ui-accent)]">
                      {plan.tier === "founder"
                        ? `${seatsRemaining}/${founderCap} Left`
                        : plan.badge}
                    </span>
                  )}
                </div>
                <p className="mt-2 min-h-[38px] text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
                  {plan.tagline}
                </p>

                <div className="mt-5 border-y border-[var(--ui-border)] py-4">
                  <div className="flex items-baseline gap-1">
                    <span className="font-display text-3xl font-semibold text-[var(--ui-ink)]">
                      ${price}
                    </span>
                    <span className="text-xs text-[var(--ui-ink-muted)]">
                      / month
                    </span>
                  </div>
                  <p className="mt-1 font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                    {plan.monthlyPriceUsd === 0
                      ? "Complimentary for Founding Cohort"
                      : billingCycle === "annual"
                      ? `Billed $${plan.annualTotalUsd} annually`
                      : `Or $${plan.annualMonthlyEquivalentUsd}/mo billed annually`}
                  </p>
                </div>

                <ul className="mt-5 space-y-2.5 text-xs text-[var(--ui-ink-secondary)]">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--ui-accent)]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-2">
                {isCurrent ? (
                  <div className="w-full rounded border border-[var(--ui-accent)]/40 bg-[var(--ui-accent-soft)] py-2.5 text-center font-mono-tabular text-xs font-semibold text-[var(--ui-accent)]">
                    Current Active Plan
                  </div>
                ) : plan.tier === "founder" ? (
                  user ? (
                    <Link
                      href="/studio"
                      className="block w-full rounded bg-[var(--ui-surface-subtle)] border border-[var(--ui-border-strong)] py-2.5 text-center text-xs font-semibold text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                    >
                      {isFounderFull ? "Cohort Full · Join Waitlist" : "Open Studio"}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void signIn()}
                      className="btn-sheen w-full rounded bg-[var(--ui-accent)] py-2.5 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
                    >
                      {isFounderFull ? "Join Priority Waitlist" : "Claim Free Founder Seat"}
                    </button>
                  )
                ) : (
                  <Link
                    href={user ? "/studio" : "/pricing#top-ups"}
                    onClick={(e) => {
                      if (!user) {
                        e.preventDefault();
                        void signIn();
                      }
                    }}
                    className={`block w-full rounded py-2.5 text-center text-xs font-semibold transition-colors ${
                      plan.highlighted
                        ? "btn-sheen bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
                        : "border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                    }`}
                  >
                    {user
                      ? `Request ${plan.name} Upgrade`
                      : `Sign in for ${plan.name}`}
                  </Link>
                )}
              </div>
            </article>
          );
        })}
      </section>

      {/* Credit Top-Up Packs & Transparent Action Credit Table */}
      <section
        id="top-ups"
        className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        <div className="arch-card rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-6 shadow-[var(--ui-shadow-card)] lg:col-span-5">
          <div className="flex items-center gap-2 font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ui-accent)]">
            <Zap className="h-3.5 w-3.5" />
            <span>Rollover Credit Top-Ups</span>
          </div>
          <h2 className="mt-2 font-display text-2xl font-semibold text-[var(--ui-ink)]">
            Non-Expiring Studio Packs
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
            Need extra Lyria 3 orchestral takes or AI cinema backdrops during a
            production sprint? Top-up packs never expire and stack cleanly on
            any active tier.
          </p>
          <div className="mt-5 space-y-3">
            {CREDIT_TOP_UP_PACKS.map((pack) => (
              <div
                key={pack.id}
                className="glow-outline-hover flex items-center justify-between gap-4 rounded border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] p-4"
              >
                <div>
                  <div className="text-sm font-semibold text-[var(--ui-ink)]">
                    {pack.name} ·{" "}
                    <span className="font-mono-tabular text-[var(--ui-accent)]">
                      +{pack.credits} credits
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--ui-ink-secondary)]">
                    {pack.description}
                  </p>
                </div>
                <div className="shrink-0 font-display text-xl font-semibold text-[var(--ui-ink)]">
                  ${pack.priceUsd}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="arch-card rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-6 shadow-[var(--ui-shadow-card)] lg:col-span-7">
          <div className="flex items-center gap-2 font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ui-accent)]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Transparent Gemini API Credit Schedule</span>
          </div>
          <h2 className="mt-2 font-display text-2xl font-semibold text-[var(--ui-ink)]">
            Exact Credit Weight Per Action
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--ui-border)] font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[var(--ui-ink-muted)]">
                  <th className="py-2 pr-3">Studio Action</th>
                  <th className="py-2 pr-3">Tier</th>
                  <th className="py-2 text-right">Credits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ui-border)]/70">
                <tr className="bg-[var(--ui-accent-soft)]/40">
                  <td className="py-2.5 pr-3 font-medium text-[var(--ui-ink)]">
                    Local Score Engraving, Exact Score WAV, 3D Observatory Stage &amp; HD Export
                  </td>
                  <td className="py-2.5 pr-3 font-mono-tabular text-[10px] uppercase text-[var(--ui-accent)]">
                    Local DSP
                  </td>
                  <td className="py-2.5 text-right font-mono-tabular font-semibold text-[var(--ui-accent)]">
                    0 (Free)
                  </td>
                </tr>
                {Object.values(AI_ACTION_COSTS).map((item) => (
                  <tr key={item.key}>
                    <td className="py-2 pr-3">
                      <div className="font-medium text-[var(--ui-ink)]">
                        {item.label}
                      </div>
                      <div className="text-[11px] text-[var(--ui-ink-muted)]">
                        {item.description}
                      </div>
                    </td>
                    <td className="py-2 pr-3 font-mono-tabular text-[10px] uppercase text-[var(--ui-ink-muted)]">
                      {item.category}
                    </td>
                    <td className="py-2 text-right font-mono-tabular font-semibold text-[var(--ui-ink)]">
                      {item.credits}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Admin Governance Console — STRICTLY rendered ONLY for verified mckenneyengineers@gmail.com */}
      {isAdmin && (
        <section
          data-testid="admin-governance-console"
          className="rounded-[var(--ui-radius-card)] border-2 border-[var(--ui-accent)]/60 bg-[var(--ui-surface)] p-6 shadow-[var(--ui-shadow-elevated)] sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--ui-border)] pb-5">
            <div>
              <div className="flex items-center gap-2 font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ui-accent)]">
                <Shield className="h-4 w-4" />
                <span>Conservatory Admin Console · {ADMIN_EMAIL}</span>
              </div>
              <h2 className="mt-1 font-display text-2xl font-semibold text-[var(--ui-ink)]">
                Founding Cohort, Waitlist &amp; SaaS Governance
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/admin"
                className="btn-sheen inline-flex items-center gap-1.5 rounded bg-[var(--ui-accent)] px-3.5 py-2 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
              >
                <span>Open Full Admin Control Center →</span>
              </Link>
              <button
                type="button"
                onClick={() => void Promise.all([loadAdminData(), loadQuotaAndUsage(), refreshMembership()])}
                disabled={adminBusy}
                className="inline-flex items-center gap-1.5 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${adminBusy ? "animate-spin" : ""}`} />
                <span>Sync Registry</span>
              </button>
            </div>
          </div>

          {adminStatusMsg && (
            <div className="mt-4 rounded border border-[var(--ui-accent)]/40 bg-[var(--ui-accent-soft)] px-4 py-2.5 text-xs text-[var(--ui-ink)]">
              {adminStatusMsg}
            </div>
          )}

          {/* Registration Cap Controls & Global Spend Circuit-Breaker */}
          <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
            <form
              onSubmit={(e) => void handleSaveCapConfig(e)}
              className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] p-5 lg:col-span-7"
            >
              <div className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--ui-ink-muted)]">
                50-Seat Founding Cohort Controls
              </div>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="admin-founder-cap"
                    className="block text-xs font-medium text-[var(--ui-ink-secondary)]"
                  >
                    Founder Free Cap
                  </label>
                  <input
                    id="admin-founder-cap"
                    type="number"
                    min={0}
                    max={10000}
                    value={capInput}
                    onChange={(e) => setCapInput(Number(e.target.value))}
                    className="mt-1.5 w-full rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-2 font-mono-tabular text-sm text-[var(--ui-ink)]"
                  />
                </div>
                <div>
                  <span className="block text-xs font-medium text-[var(--ui-ink-secondary)]">
                    Seats Claimed
                  </span>
                  <div className="mt-1.5 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2 font-mono-tabular text-sm font-semibold text-[var(--ui-ink)]">
                    {founderCount} / {founderCap}
                  </div>
                </div>
                <div className="flex flex-col justify-between">
                  <span className="block text-xs font-medium text-[var(--ui-ink-secondary)]">
                    Waitlist Intake
                  </span>
                  <label className="mt-1.5 flex items-center gap-2 text-xs text-[var(--ui-ink)]">
                    <input
                      type="checkbox"
                      checked={waitlistOpenInput}
                      onChange={(e) => setWaitlistOpenInput(e.target.checked)}
                    />
                    <span>Accept Waitlist Entries</span>
                  </label>
                </div>
              </div>
              <button
                type="submit"
                disabled={adminBusy}
                className="btn-sheen mt-4 rounded bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)] disabled:opacity-60"
              >
                Save Cohort Cap
              </button>
            </form>

            <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] p-5 lg:col-span-5">
              <div className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--ui-ink-muted)]">
                Global Daily Gemini Spend Guard
              </div>
              <div className="mt-3 font-mono-tabular text-2xl font-semibold text-[var(--ui-ink)]">
                {quotaSnapshot?.globalDailyCreditsUsed ?? 0} /{" "}
                {quotaSnapshot?.globalDailyCreditCap ?? 25000} cr
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
                Server circuit-breaker configured via{" "}
                <code className="font-mono-tabular">
                  GEMINI_DAILY_GLOBAL_CREDIT_CAP
                </code>
                . Admin calls always bypass user rate limits while remaining
                visible here.
              </p>
            </div>
          </div>

          {/* Waitlist Queue */}
          <div className="mt-8">
            <h3 className="font-mono-tabular text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">
              Priority Waitlist Queue ({adminWaitlist.length})
            </h3>
            {adminWaitlist.length === 0 ? (
              <p className="mt-2 text-xs text-[var(--ui-ink-secondary)]">
                No pending waitlist entries yet.
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto rounded border border-[var(--ui-border)]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--ui-surface-subtle)] font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[var(--ui-ink-muted)]">
                    <tr>
                      <th className="px-3 py-2.5">Applicant</th>
                      <th className="px-3 py-2.5">Note</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--ui-border)]">
                    {adminWaitlist.map((entry) => (
                      <tr key={entry.id}>
                        <td className="px-3 py-2.5">
                          <div className="font-medium text-[var(--ui-ink)]">
                            {entry.displayName}
                          </div>
                          <div className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                            {entry.email}
                          </div>
                        </td>
                        <td className="max-w-xs px-3 py-2.5 text-[var(--ui-ink-secondary)]">
                          {entry.note || "—"}
                        </td>
                        <td className="px-3 py-2.5 font-mono-tabular uppercase text-[var(--ui-accent)]">
                          {entry.status}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          {entry.status !== "admitted" && (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={adminBusy}
                                onClick={() => void handleAdmitWaitlist(entry, "founder")}
                                className="rounded bg-[var(--ui-accent)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ui-accent-ink)]"
                              >
                                Admit Founder
                              </button>
                              <button
                                type="button"
                                disabled={adminBusy}
                                onClick={() => void handleAdmitWaitlist(entry, "creator")}
                                className="rounded border border-[var(--ui-border-strong)] px-2.5 py-1 text-[11px] font-medium text-[var(--ui-ink)]"
                              >
                                Grant Creator
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Registered Members Directory */}
          <div className="mt-8">
            <h3 className="font-mono-tabular text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">
              Registered Members ({adminMembers.length})
            </h3>
            <div className="mt-3 overflow-x-auto rounded border border-[var(--ui-border)]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--ui-surface-subtle)] font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[var(--ui-ink-muted)]">
                  <tr>
                    <th className="px-3 py-2.5">Member</th>
                    <th className="px-3 py-2.5">Seat</th>
                    <th className="px-3 py-2.5">Credits Used</th>
                    <th className="px-3 py-2.5">Plan Tier</th>
                    <th className="px-3 py-2.5 text-right">Top-Up</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ui-border)]">
                  {adminMembers.map((member) => (
                    <tr key={member.ownerId}>
                      <td className="px-3 py-2.5">
                        <div className="font-medium text-[var(--ui-ink)]">
                          {member.displayName}
                        </div>
                        <div className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                          {member.email}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 font-mono-tabular text-[var(--ui-ink-secondary)]">
                        {member.founderSeatNumber > 0
                          ? `#${member.founderSeatNumber}`
                          : "—"}
                      </td>
                      <td className="px-3 py-2.5 font-mono-tabular text-[var(--ui-ink)]">
                        {member.creditsUsedThisMonth} /{" "}
                        {member.monthlyCreditLimit + member.bonusCredits}
                      </td>
                      <td className="px-3 py-2.5">
                        <select
                          aria-label={`Plan tier for ${member.email}`}
                          value={member.tier}
                          disabled={adminBusy || member.email.toLowerCase() === ADMIN_EMAIL}
                          onChange={(e) =>
                            void handleAdminTierChange(member, e.target.value as PlanTier)
                          }
                          className="rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-2 py-1 text-xs text-[var(--ui-ink)]"
                        >
                          <option value="founder">Founder Free</option>
                          <option value="creator">Creator ($19)</option>
                          <option value="pro">Conservatory Pro ($49)</option>
                          <option value="ensemble">Ensemble ($129)</option>
                          <option value="waitlist">Waitlist</option>
                          {member.tier === "admin" && (
                            <option value="admin">Admin</option>
                          )}
                        </select>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          disabled={adminBusy}
                          onClick={() => void handleAdminGrantBonus(member, 400)}
                          className="rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-2.5 py-1 font-mono-tabular text-[11px] font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                        >
                          +400 cr
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
