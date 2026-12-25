import { NextRequest, NextResponse } from "next/server";
import {
  extractBearerToken,
  getUserQuotaSnapshot,
} from "@/lib/server/api-quota-guard";
import { verifyFirebaseIdToken } from "@/lib/server/firebase-token-verify";
import type { PlanTier } from "@/lib/saas-plans";

export async function GET(req: NextRequest) {
  const token = extractBearerToken(req);
  if (!token) {
    return NextResponse.json(
      { error: "Authentication required.", code: "AUTH_REQUIRED" },
      { status: 401 }
    );
  }

  try {
    const identity = await verifyFirebaseIdToken(token);
    const tierHint = (req.headers.get("x-mpn-plan-tier") ?? "")
      .trim()
      .toLowerCase();
    // Mirror enforceGeminiQuota: non-admin callers may only self-restrict to waitlist,
    // never elevate to higher tiers via client-controlled headers.
    const safeTier: PlanTier = identity.isAdmin
      ? "admin"
      : tierHint === "waitlist"
      ? "waitlist"
      : "founder";
    const snapshot = getUserQuotaSnapshot(identity, safeTier);
    return NextResponse.json(snapshot, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Invalid authentication token.",
        code: "AUTH_INVALID",
      },
      { status: 401 }
    );
  }
}
