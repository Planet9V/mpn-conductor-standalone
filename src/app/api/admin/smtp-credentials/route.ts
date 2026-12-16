import { NextResponse } from "next/server";
import { extractBearerToken } from "@/lib/server/api-quota-guard";
import { verifyFirebaseIdToken } from "@/lib/server/firebase-token-verify";
import {
  clearSmtpVaultCredentials,
  getSmtpVaultMetadata,
  saveSmtpVaultCredentials,
} from "@/lib/server/smtp-vault";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function requireAdmin(request: Request) {
  const token = extractBearerToken(request);
  if (!token) {
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  try {
    const identity = await verifyFirebaseIdToken(token);
    if (!identity.isAdmin) {
      return {
        error: NextResponse.json(
          { error: "Admin privileges required." },
          { status: 403 }
        ),
      };
    }
    return { identity };
  } catch {
    return {
      error: NextResponse.json(
        { error: "Invalid or expired session token." },
        { status: 401 }
      ),
    };
  }
}

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (auth.error) return auth.error;

  return NextResponse.json({
    ok: true,
    vault: getSmtpVaultMetadata(),
  });
}

export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (auth.error) return auth.error;

  let payload: { smtpUser?: unknown; smtpPass?: unknown };
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const smtpUser =
    typeof payload.smtpUser === "string" ? payload.smtpUser.trim() : "";
  const smtpPass =
    typeof payload.smtpPass === "string" ? payload.smtpPass.trim() : "";

  if (!smtpUser || smtpUser.length > 200) {
    return NextResponse.json(
      { error: "Please provide a valid SMTP username (1–200 characters)." },
      { status: 400 }
    );
  }

  if (smtpPass.length > 512) {
    return NextResponse.json(
      { error: "SMTP password exceeds maximum allowed length." },
      { status: 400 }
    );
  }

  const existing = getSmtpVaultMetadata();
  if (!smtpPass && !existing.hasPassword) {
    return NextResponse.json(
      {
        error:
          "Please enter an SMTP password (no existing encrypted password is stored yet).",
      },
      { status: 400 }
    );
  }

  const vault = saveSmtpVaultCredentials({
    smtpUser,
    smtpPass: smtpPass || undefined,
    updatedBy: auth.identity.email,
  });

  return NextResponse.json({
    ok: true,
    vault,
  });
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin(request);
  if (auth.error) return auth.error;

  const vault = clearSmtpVaultCredentials();
  return NextResponse.json({
    ok: true,
    vault,
  });
}
