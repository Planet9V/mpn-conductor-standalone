import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { extractBearerToken } from "@/lib/server/api-quota-guard";
import { verifyFirebaseIdToken } from "@/lib/server/firebase-token-verify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const token = extractBearerToken(request);
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let identity;
  try {
    identity = await verifyFirebaseIdToken(token);
  } catch {
    return NextResponse.json(
      { error: "Invalid or expired session token." },
      { status: 401 }
    );
  }

  if (!identity.isAdmin) {
    return NextResponse.json(
      { error: "Admin privileges required." },
      { status: 403 }
    );
  }

  const rawSecret = crypto.randomBytes(24).toString("base64url");
  const plaintextKey = `mpn_live_${rawSecret}`;
  const keyPrefix = plaintextKey.slice(0, 15);
  const keyHash = crypto
    .createHash("sha256")
    .update(plaintextKey)
    .digest("hex");

  return NextResponse.json({
    ok: true,
    plaintextKey,
    keyPrefix,
    keyHash,
  });
}
