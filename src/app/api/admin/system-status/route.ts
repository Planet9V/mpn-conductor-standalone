import { NextResponse } from "next/server";
import {
  extractBearerToken,
  getUserQuotaSnapshot,
} from "@/lib/server/api-quota-guard";
import { verifyFirebaseIdToken } from "@/lib/server/firebase-token-verify";
import { getServerAnalyticsSummary } from "@/lib/server/site-analytics-store";
import { getSmtpVaultMetadata } from "@/lib/server/smtp-vault";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export interface ServerIntegrationStatusItem {
  envVar: string;
  label: string;
  category: "ai" | "email" | "governance";
  configured: boolean;
  description: string;
}

export async function GET(request: Request) {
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

  const smtpVault = getSmtpVaultMetadata();

  const integrations: ServerIntegrationStatusItem[] = [
    {
      envVar: "GEMINI_API_KEY",
      label: "Gemini & Lyria 3 Engine",
      category: "ai",
      configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      description:
        "Server-side key powering script analysis, multi-stave composition, dramatic voices, and Lyria 3 orchestral audio.",
    },
    {
      envVar: "RESEND_API_KEY",
      label: "Resend Transactional Email",
      category: "email",
      configured: Boolean(process.env.RESEND_API_KEY?.trim()),
      description:
        "HTTPS transactional email API key for instant notifications, welcome mail, and support auto-replies.",
    },
    {
      envVar: "SENDGRID_API_KEY",
      label: "SendGrid Mail Relay",
      category: "email",
      configured: Boolean(process.env.SENDGRID_API_KEY?.trim()),
      description:
        "Alternative HTTPS transactional email delivery provider via SendGrid v3 Mail Send.",
    },
    {
      envVar: "SMTP_PASS",
      label: "Custom SMTP Relay Password",
      category: "email",
      configured: smtpVault.hasPassword,
      description:
        smtpVault.source === "vault"
          ? "Encrypted with AES-256-GCM in the server Admin Vault."
          : "Secret credential paired with your configured SMTP Host & Username (stored strictly in server environment or Admin Vault).",
    },
    {
      envVar: "ELEVENLABS_API_KEY",
      label: "ElevenLabs Voice Synthesis (Optional)",
      category: "ai",
      configured: Boolean(process.env.ELEVENLABS_API_KEY?.trim()),
      description:
        "Optional external vocal synthesis integration key kept strictly server-side.",
    },
    {
      envVar: "OPENROUTER_API_KEY",
      label: "OpenRouter Gateway (Optional)",
      category: "ai",
      configured: Boolean(process.env.OPENROUTER_API_KEY?.trim()),
      description:
        "Optional secondary model gateway credential stored strictly on the server.",
    },
    {
      envVar: "GEMINI_DAILY_GLOBAL_CREDIT_CAP",
      label: "Daily Global AI Spend Guard",
      category: "governance",
      configured: Boolean(process.env.GEMINI_DAILY_GLOBAL_CREDIT_CAP?.trim()),
      description: `Global daily AI credit ceiling (active cap: ${
        process.env.GEMINI_DAILY_GLOBAL_CREDIT_CAP?.trim() || "25000"
      } credits/day).`,
    },
  ];

  const quota = getUserQuotaSnapshot(identity, "admin");
  const analytics = getServerAnalyticsSummary(14);

  return NextResponse.json({
    ok: true,
    integrations,
    quota,
    analytics,
    smtpVault,
    serverInfo: {
      uptimeSec: Math.round(process.uptime()),
      nodeVersion: process.version,
      defaultSmtpHost: process.env.SMTP_HOST?.trim() || "",
      defaultSmtpPort: Number(process.env.SMTP_PORT || 465) || 465,
      defaultSmtpUser: process.env.SMTP_USER?.trim() || "",
      defaultFromEmail: process.env.SMTP_FROM_EMAIL?.trim() || "",
    },
  });
}
