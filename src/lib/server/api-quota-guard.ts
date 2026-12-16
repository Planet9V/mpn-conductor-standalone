import { NextResponse } from "next/server";
import {
  AI_ACTION_COSTS,
  getCurrentBillingPeriodKey,
  getPlanDefinition,
  isHeavyAction,
  type AiActionKey,
  type PlanTier,
} from "../saas-plans";
import {
  verifyFirebaseIdToken,
  type VerifiedFirebaseIdentity,
} from "./firebase-token-verify";

interface UserQuotaWindow {
  hourlyTimestamps: number[];
  dailyKey: string;
  dailyHeavyCount: number;
  dailyCinemaCount: number;
  billingPeriodKey: string;
  monthlyCreditsUsed: number;
  tier: PlanTier;
  monthlyCreditLimit: number;
  bonusCredits: number;
}

interface GlobalDailySpend {
  dayKey: string;
  creditsSpent: number;
}

const DEFAULT_GLOBAL_DAILY_CREDIT_CAP = 25_000;

const globalState = globalThis as unknown as {
  __mpnQuotaMap?: Map<string, UserQuotaWindow>;
  __mpnGlobalSpend?: GlobalDailySpend;
};

function getQuotaMap(): Map<string, UserQuotaWindow> {
  if (!globalState.__mpnQuotaMap) {
    globalState.__mpnQuotaMap = new Map<string, UserQuotaWindow>();
  }
  return globalState.__mpnQuotaMap;
}

function getTodayUtcKey(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

function getGlobalDailyCap(): number {
  const raw = Number(process.env.GEMINI_DAILY_GLOBAL_CREDIT_CAP);
  if (Number.isFinite(raw) && raw >= 100) {
    return Math.round(raw);
  }
  return DEFAULT_GLOBAL_DAILY_CREDIT_CAP;
}

function getGlobalSpend(dayKey: string): GlobalDailySpend {
  if (!globalState.__mpnGlobalSpend || globalState.__mpnGlobalSpend.dayKey !== dayKey) {
    globalState.__mpnGlobalSpend = { dayKey, creditsSpent: 0 };
  }
  return globalState.__mpnGlobalSpend;
}

export interface QuotaCheckResult {
  allowed: boolean;
  identity?: VerifiedFirebaseIdentity;
  action?: AiActionKey;
  creditCost?: number;
  remainingCredits?: number;
  hourlyRemaining?: number;
  tier?: PlanTier;
  headers?: Record<string, string>;
  response?: NextResponse;
}

export interface QuotaSnapshot {
  uid: string;
  email: string;
  isAdmin: boolean;
  tier: PlanTier;
  billingPeriodKey: string;
  monthlyCreditLimit: number;
  bonusCredits: number;
  monthlyCreditsUsed: number;
  remainingCredits: number;
  hourlyUsed: number;
  hourlyLimit: number;
  dailyHeavyUsed: number;
  dailyHeavyLimit: number;
  dailyCinemaUsed: number;
  dailyCinemaLimit: number;
  globalDailyCreditsUsed?: number;
  globalDailyCreditCap?: number;
}

export function extractBearerToken(request: Request): string | null {
  const header = request.headers.get("authorization") ?? request.headers.get("Authorization");
  if (!header) return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || null;
}

/**
 * Pure quota evaluation logic (also unit-tested directly).
 */
export function evaluateUserQuotaInMemory(params: {
  uid: string;
  isAdmin: boolean;
  tier: PlanTier;
  action: AiActionKey;
  nowMs?: number;
  monthlyCreditLimitOverride?: number;
  bonusCreditsOverride?: number;
  syncedMonthlyUsed?: number;
}): {
  allowed: boolean;
  status?: 402 | 429 | 503;
  error?: string;
  retryAfterSec?: number;
  creditCost: number;
  remainingCredits: number;
  hourlyRemaining: number;
} {
  const nowMs = params.nowMs ?? Date.now();
  const nowDate = new Date(nowMs);
  const dayKey = getTodayUtcKey(nowDate);
  const periodKey = getCurrentBillingPeriodKey(nowDate);
  const actionDef = AI_ACTION_COSTS[params.action];
  const creditCost = actionDef?.credits ?? 1;

  if (params.isAdmin) {
    const globalSpend = getGlobalSpend(dayKey);
    globalSpend.creditsSpent += creditCost;
    return {
      allowed: true,
      creditCost,
      remainingCredits: 999_999,
      hourlyRemaining: 9_999,
    };
  }

  const plan = getPlanDefinition(params.tier);

  if (params.tier === "waitlist" || plan.monthlyCredits <= 0) {
    return {
      allowed: false,
      status: 402,
      error:
        "The 50-seat Founding Cohort is currently full. Join the waitlist or upgrade to a Creator plan to unlock Gemini AI studio rendering.",
      creditCost,
      remainingCredits: 0,
      hourlyRemaining: 0,
    };
  }

  // Global daily emergency circuit-breaker to protect platform API spend
  const globalCap = getGlobalDailyCap();
  const globalSpend = getGlobalSpend(dayKey);
  if (globalSpend.creditsSpent + creditCost > globalCap) {
    return {
      allowed: false,
      status: 503,
      error:
        "Conservatory AI compute reached its daily safety ceiling. Local engraving, Exact Score WAV, and the 3D Observatory stage remain 100% available.",
      retryAfterSec: 3600,
      creditCost,
      remainingCredits: 0,
      hourlyRemaining: 0,
    };
  }

  const map = getQuotaMap();
  let state = map.get(params.uid);
  const effectiveMonthlyLimit =
    typeof params.monthlyCreditLimitOverride === "number" &&
    params.monthlyCreditLimitOverride >= 0
      ? params.monthlyCreditLimitOverride
      : plan.monthlyCredits;
  const effectiveBonus =
    typeof params.bonusCreditsOverride === "number" && params.bonusCreditsOverride >= 0
      ? params.bonusCreditsOverride
      : 0;

  if (!state) {
    state = {
      hourlyTimestamps: [],
      dailyKey: dayKey,
      dailyHeavyCount: 0,
      dailyCinemaCount: 0,
      billingPeriodKey: periodKey,
      monthlyCreditsUsed: Math.max(0, params.syncedMonthlyUsed ?? 0),
      tier: params.tier,
      monthlyCreditLimit: effectiveMonthlyLimit,
      bonusCredits: effectiveBonus,
    };
    map.set(params.uid, state);
  }

  // Reset rolled-over day / month windows
  if (state.dailyKey !== dayKey) {
    state.dailyKey = dayKey;
    state.dailyHeavyCount = 0;
    state.dailyCinemaCount = 0;
  }
  if (state.billingPeriodKey !== periodKey) {
    state.billingPeriodKey = periodKey;
    state.monthlyCreditsUsed = 0;
  }
  // Never allow client sync to reduce server's observed spend within same period
  if (
    typeof params.syncedMonthlyUsed === "number" &&
    Number.isFinite(params.syncedMonthlyUsed) &&
    params.syncedMonthlyUsed > state.monthlyCreditsUsed
  ) {
    state.monthlyCreditsUsed = Math.round(params.syncedMonthlyUsed);
  }
  state.tier = params.tier;
  state.monthlyCreditLimit = effectiveMonthlyLimit;
  state.bonusCredits = effectiveBonus;

  // Prune sliding 1-hour window
  const oneHourAgo = nowMs - 3600_000;
  state.hourlyTimestamps = state.hourlyTimestamps.filter((ts) => ts > oneHourAgo);

  if (state.hourlyTimestamps.length >= plan.hourlyRequestsLimit) {
    const oldest = state.hourlyTimestamps[0] ?? nowMs;
    const retryAfterSec = Math.max(15, Math.ceil((oldest + 3600_000 - nowMs) / 1000));
    return {
      allowed: false,
      status: 429,
      error: `Hourly AI rate limit reached (${plan.hourlyRequestsLimit} requests/hour on ${plan.name}). Please retry in ${Math.ceil(retryAfterSec / 60)} minute(s) or upgrade your plan.`,
      retryAfterSec,
      creditCost,
      remainingCredits: Math.max(
        0,
        state.monthlyCreditLimit + state.bonusCredits - state.monthlyCreditsUsed
      ),
      hourlyRemaining: 0,
    };
  }

  if (params.action === "visual_cinema" && state.dailyCinemaCount >= plan.dailyCinemaLimit) {
    return {
      allowed: false,
      status: 429,
      error: `Daily AI cinema clip limit reached (${plan.dailyCinemaLimit}/day on ${plan.name}). Real-time 3D Observatory stage renders remain unlimited.`,
      retryAfterSec: 3600,
      creditCost,
      remainingCredits: Math.max(
        0,
        state.monthlyCreditLimit + state.bonusCredits - state.monthlyCreditsUsed
      ),
      hourlyRemaining: Math.max(0, plan.hourlyRequestsLimit - state.hourlyTimestamps.length),
    };
  }

  if (isHeavyAction(params.action) && state.dailyHeavyCount >= plan.dailyHeavyActionLimit) {
    return {
      allowed: false,
      status: 429,
      error: `Daily heavy studio render limit reached (${plan.dailyHeavyActionLimit}/day on ${plan.name}). Switch to Exact Score WAV (0 credits) or upgrade your plan.`,
      retryAfterSec: 3600,
      creditCost,
      remainingCredits: Math.max(
        0,
        state.monthlyCreditLimit + state.bonusCredits - state.monthlyCreditsUsed
      ),
      hourlyRemaining: Math.max(0, plan.hourlyRequestsLimit - state.hourlyTimestamps.length),
    };
  }

  const totalPool = state.monthlyCreditLimit + state.bonusCredits;
  if (state.monthlyCreditsUsed + creditCost > totalPool) {
    return {
      allowed: false,
      status: 402,
      error: `Monthly AI credit pool exhausted (${state.monthlyCreditsUsed}/${totalPool} credits used on ${plan.name}). This action requires ${creditCost} credit(s). Upgrade your plan or add an Encore Top-Up pack — local engraving and 3D Cinema export remain free.`,
      creditCost,
      remainingCredits: Math.max(0, totalPool - state.monthlyCreditsUsed),
      hourlyRemaining: Math.max(0, plan.hourlyRequestsLimit - state.hourlyTimestamps.length),
    };
  }

  // Commit debit
  state.hourlyTimestamps.push(nowMs);
  state.monthlyCreditsUsed += creditCost;
  if (isHeavyAction(params.action)) {
    state.dailyHeavyCount += 1;
  }
  if (params.action === "visual_cinema") {
    state.dailyCinemaCount += 1;
  }
  globalSpend.creditsSpent += creditCost;

  return {
    allowed: true,
    creditCost,
    remainingCredits: Math.max(0, totalPool - state.monthlyCreditsUsed),
    hourlyRemaining: Math.max(0, plan.hourlyRequestsLimit - state.hourlyTimestamps.length),
  };
}

export function resetQuotaStateForTests(): void {
  globalState.__mpnQuotaMap?.clear();
  globalState.__mpnGlobalSpend = undefined;
}

/**
 * Inspects current server-side rate-limit and credit state for an authenticated user.
 */
export function getUserQuotaSnapshot(
  identity: VerifiedFirebaseIdentity,
  tier: PlanTier = "founder"
): QuotaSnapshot {
  const effectiveTier: PlanTier = identity.isAdmin ? "admin" : tier;
  const plan = getPlanDefinition(effectiveTier);
  const nowMs = Date.now();
  const dayKey = getTodayUtcKey(new Date(nowMs));
  const periodKey = getCurrentBillingPeriodKey(new Date(nowMs));
  const state = getQuotaMap().get(identity.uid);
  const oneHourAgo = nowMs - 3600_000;

  const hourlyUsed = state
    ? state.hourlyTimestamps.filter((ts) => ts > oneHourAgo).length
    : 0;
  const dailyHeavyUsed = state && state.dailyKey === dayKey ? state.dailyHeavyCount : 0;
  const dailyCinemaUsed = state && state.dailyKey === dayKey ? state.dailyCinemaCount : 0;
  const monthlyCreditsUsed =
    state && state.billingPeriodKey === periodKey ? state.monthlyCreditsUsed : 0;
  const monthlyCreditLimit = state?.monthlyCreditLimit ?? plan.monthlyCredits;
  const bonusCredits = state?.bonusCredits ?? 0;

  const snap: QuotaSnapshot = {
    uid: identity.uid,
    email: identity.email,
    isAdmin: identity.isAdmin,
    tier: effectiveTier,
    billingPeriodKey: periodKey,
    monthlyCreditLimit,
    bonusCredits,
    monthlyCreditsUsed,
    remainingCredits: identity.isAdmin
      ? 999_999
      : Math.max(0, monthlyCreditLimit + bonusCredits - monthlyCreditsUsed),
    hourlyUsed,
    hourlyLimit: plan.hourlyRequestsLimit,
    dailyHeavyUsed,
    dailyHeavyLimit: plan.dailyHeavyActionLimit,
    dailyCinemaUsed,
    dailyCinemaLimit: plan.dailyCinemaLimit,
  };

  if (identity.isAdmin) {
    const globalSpend = getGlobalSpend(dayKey);
    snap.globalDailyCreditsUsed = globalSpend.creditsSpent;
    snap.globalDailyCreditCap = getGlobalDailyCap();
  }

  return snap;
}

/**
 * Server-side middleware guard invoked at the start of every Gemini API route.
 * - Verifies cryptographic Firebase ID Token (`Authorization: Bearer <token>`)
 * - Grants unrestricted Admin bypass to `mckenneyengineers@gmail.com` (verified email)
 * - Enforces sliding-window hourly burst limits, daily heavy-render caps,
 *   monthly AI credit ceilings, and global daily spend protection.
 */
export async function enforceGeminiQuota(
  request: Request,
  action: AiActionKey
): Promise<QuotaCheckResult> {
  const token = extractBearerToken(request);
  if (!token) {
    return {
      allowed: false,
      response: NextResponse.json(
        {
          error:
            "Authentication required. Please sign in with Google in the Conservatory Studio to run Gemini AI generation.",
          code: "AUTH_REQUIRED",
        },
        { status: 401 }
      ),
    };
  }

  let identity: VerifiedFirebaseIdentity;
  try {
    identity = await verifyFirebaseIdToken(token);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid authentication token.";
    return {
      allowed: false,
      response: NextResponse.json(
        {
          error: message,
          code: "AUTH_INVALID",
        },
        { status: 401 }
      ),
    };
  }

  if (!identity.emailVerified && !identity.isAdmin) {
    return {
      allowed: false,
      response: NextResponse.json(
        {
          error: "A verified Google email address is required to access AI studio compute.",
          code: "EMAIL_UNVERIFIED",
        },
        { status: 403 }
      ),
    };
  }

  // Safely derive tier: non-admin clients cannot self-escalate above "founder"
  // unless an explicit server-trusted header is validated; waitlist clients can
  // only restrict themselves, never elevate.
  const clientTierHint = (request.headers.get("x-mpn-plan-tier") ?? "").trim().toLowerCase();
  const syncedUsedRaw = Number(request.headers.get("x-mpn-credits-used") ?? "");
  let resolvedTier: PlanTier = "founder";
  if (identity.isAdmin) {
    resolvedTier = "admin";
  } else if (clientTierHint === "waitlist") {
    resolvedTier = "waitlist";
  } else {
    // Non-admin verified accounts default to founder limits on the stateless
    // server guard (paid tiers upgraded via Admin console are enforced in Firestore
    // and can be expanded with Stripe webhook signing when billing launches).
    resolvedTier = "founder";
  }

  const evalResult = evaluateUserQuotaInMemory({
    uid: identity.uid,
    isAdmin: identity.isAdmin,
    tier: resolvedTier,
    action,
    syncedMonthlyUsed:
      Number.isFinite(syncedUsedRaw) && syncedUsedRaw >= 0 ? syncedUsedRaw : undefined,
  });

  if (!evalResult.allowed) {
    const headers: Record<string, string> = {
      "X-MPN-Action-Key": action,
      "X-MPN-Credit-Cost": String(evalResult.creditCost),
      "X-MPN-Credits-Remaining": String(evalResult.remainingCredits),
      "X-MPN-Plan-Tier": resolvedTier,
    };
    if (evalResult.retryAfterSec) {
      headers["Retry-After"] = String(evalResult.retryAfterSec);
    }
    return {
      allowed: false,
      identity,
      action,
      creditCost: evalResult.creditCost,
      remainingCredits: evalResult.remainingCredits,
      hourlyRemaining: evalResult.hourlyRemaining,
      tier: resolvedTier,
      headers,
      response: NextResponse.json(
        {
          error: evalResult.error,
          code:
            evalResult.status === 402
              ? "CREDITS_EXHAUSTED"
              : evalResult.status === 503
              ? "GLOBAL_CAP_REACHED"
              : "RATE_LIMITED",
          action,
          creditCost: evalResult.creditCost,
          remainingCredits: evalResult.remainingCredits,
          retryAfterSec: evalResult.retryAfterSec ?? null,
        },
        { status: evalResult.status ?? 429, headers }
      ),
    };
  }

  const headers: Record<string, string> = {
    "X-MPN-Action-Key": action,
    "X-MPN-Credit-Cost": String(evalResult.creditCost),
    "X-MPN-Credits-Remaining": String(evalResult.remainingCredits),
    "X-MPN-Hourly-Remaining": String(evalResult.hourlyRemaining),
    "X-MPN-Plan-Tier": resolvedTier,
  };

  return {
    allowed: true,
    identity,
    action,
    creditCost: evalResult.creditCost,
    remainingCredits: evalResult.remainingCredits,
    hourlyRemaining: evalResult.hourlyRemaining,
    tier: resolvedTier,
    headers,
  };
}

/**
 * Helper to merge quota response headers onto any NextResponse cleanly.
 */
export function attachQuotaHeaders(
  response: NextResponse,
  quota: QuotaCheckResult
): NextResponse {
  if (quota.headers) {
    for (const [k, v] of Object.entries(quota.headers)) {
      response.headers.set(k, v);
    }
  }
  return response;
}

/**
 * Wraps a Gemini API route handler so auth, rate-limiting, credit metering,
 * and `X-MPN-*` quota headers are enforced consistently on every response.
 */
export async function runWithGeminiQuota(
  request: Request,
  action: AiActionKey,
  handler: (quota: QuotaCheckResult) => Promise<NextResponse>
): Promise<NextResponse> {
  const quota = await enforceGeminiQuota(request, action);
  if (!quota.allowed && quota.response) {
    return quota.response;
  }
  const response = await handler(quota);
  return attachQuotaHeaders(response, quota);
}
