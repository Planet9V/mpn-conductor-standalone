import { NextRequest, NextResponse } from "next/server";
import {
  extractBearerToken,
  getUserQuotaSnapshot,
} from "@/lib/server/api-quota-guard";
import { verifyFirebaseIdToken } from "@/lib/server/firebase-token-verify";
import type { PlanTier } from "@/lib/saas-plans";

const ALLOWED_CLIENT_TIERS = new Set<PlanTier>([
  "founder",
  "creator",
  "pro",
  "ensemble",
  "waitlist",
]);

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
    const tierHint = (req.headers.get("x-mpn-plan-tier") ?? "founder")
      .trim()
      .toLowerCase() as PlanTier;
    const safeTier: PlanTier = identity.isAdmin
      ? "admin"
      : ALLOWED_CLIENT_TIERS.has(tierHint)
      ? tierHint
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
