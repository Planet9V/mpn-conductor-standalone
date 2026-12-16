import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { extractBearerToken } from "@/lib/server/api-quota-guard";
import { verifyFirebaseIdToken } from "@/lib/server/firebase-token-verify";
import { resolveEffectiveSmtpAuth } from "@/lib/server/smtp-vault";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isBlockedInternalHost(host: string): boolean {
  const lower = host.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!lower || lower.length > 200) return true;
  if (!/^[a-z0-9.-]+$/.test(lower) || !lower.includes(".")) return true;
  if (
    lower === "localhost" ||
    lower === "::1" ||
    lower === "0.0.0.0" ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal") ||
    lower.endsWith(".localhost")
  ) {
    return true;
  }
  // Block loopback, private RFC1918, and cloud metadata IPv4 ranges
  if (
    /^127\./.test(lower) ||
    /^10\./.test(lower) ||
    /^169\.254\./.test(lower) ||
    /^192\.168\./.test(lower) ||
    /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(lower) ||
    /^0\./.test(lower)
  ) {
    return true;
  }
  return false;
}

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

  let payload: {
    to?: unknown;
    subject?: unknown;
    body?: unknown;
    provider?: unknown;
    fromName?: unknown;
    fromEmail?: unknown;
    replyTo?: unknown;
    smtpHost?: unknown;
    smtpPort?: unknown;
    smtpSecure?: unknown;
    smtpUser?: unknown;
    verifyConnection?: unknown;
  };

  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const to = typeof payload.to === "string" ? payload.to.trim().toLowerCase() : "";
  const subject = typeof payload.subject === "string" ? payload.subject.trim() : "";
  const textBody = typeof payload.body === "string" ? payload.body.trim() : "";
  const provider =
    payload.provider === "resend" ||
    payload.provider === "sendgrid" ||
    payload.provider === "smtp"
      ? payload.provider
      : "smtp";

  if (!EMAIL_REGEX.test(to) || to.length > 254) {
    return NextResponse.json(
      { error: "Please provide a valid recipient email address." },
      { status: 400 }
    );
  }
  if (!subject || subject.length > 200) {
    return NextResponse.json(
      { error: "Email subject must be between 1 and 200 characters." },
      { status: 400 }
    );
  }
  if (!textBody || textBody.length > 8000) {
    return NextResponse.json(
      { error: "Email body must be between 1 and 8,000 characters." },
      { status: 400 }
    );
  }

  const fromName =
    typeof payload.fromName === "string" && payload.fromName.trim()
      ? payload.fromName.trim().slice(0, 120).replace(/[\r\n<>"]/g, "")
      : "MPN Conservatory";
  const fromEmailRaw =
    typeof payload.fromEmail === "string" && payload.fromEmail.trim()
      ? payload.fromEmail.trim().toLowerCase()
      : process.env.SMTP_FROM_EMAIL?.trim().toLowerCase() || "";
  const replyToRaw =
    typeof payload.replyTo === "string" && payload.replyTo.trim()
      ? payload.replyTo.trim().toLowerCase()
      : "";

  const fromEmail = EMAIL_REGEX.test(fromEmailRaw)
    ? fromEmailRaw
    : identity.email;
  const replyTo = EMAIL_REGEX.test(replyToRaw) ? replyToRaw : undefined;
  const formattedFrom = `"${fromName}" <${fromEmail}>`;

  const htmlBody = `<div style="font-family:Georgia,serif;max-width:600px;margin:0 auto;padding:24px;color:#18181b;line-height:1.6;">
    <p style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#71717a;margin:0 0 12px;">${escapeHtml(
      fromName
    )}</p>
    <h2 style="font-size:20px;font-weight:600;margin:0 0 16px;color:#09090b;">${escapeHtml(
      subject
    )}</h2>
    ${textBody
      .split(/\n{2,}/)
      .map(
        (para) =>
          `<p style="margin:0 0 12px;font-family:-apple-system,BlinkMacSystemFont,sans-serif;font-size:14px;">${escapeHtml(
            para
          ).replace(/\n/g, "<br/>")}</p>`
      )
      .join("")}
  </div>`;

  // 1. Resend HTTPS API
  if (provider === "resend") {
    const apiKey = process.env.RESEND_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json({
        ok: true,
        delivered: false,
        status: "not_configured",
        provider: "unconfigured",
        detail:
          "RESEND_API_KEY is not configured in server environment secrets yet. Add RESEND_API_KEY to enable live Resend dispatch.",
      });
    }

    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: formattedFrom,
          to: [to],
          subject,
          text: textBody,
          html: htmlBody,
          ...(replyTo ? { reply_to: replyTo } : {}),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        id?: string;
        message?: string;
      };
      if (!res.ok) {
        return NextResponse.json({
          ok: true,
          delivered: false,
          status: "failed",
          provider: "resend",
          detail: json.message || `Resend returned HTTP ${res.status}.`,
        });
      }
      return NextResponse.json({
        ok: true,
        delivered: true,
        status: "sent",
        provider: "resend",
        detail: `Delivered via Resend (ID: ${json.id || "ok"}).`,
      });
    } catch (err) {
      return NextResponse.json({
        ok: true,
        delivered: false,
        status: "failed",
        provider: "resend",
        detail: err instanceof Error ? err.message : "Resend dispatch failed.",
      });
    }
  }

  // 2. SendGrid HTTPS API
  if (provider === "sendgrid") {
    const apiKey = process.env.SENDGRID_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json({
        ok: true,
        delivered: false,
        status: "not_configured",
        provider: "unconfigured",
        detail:
          "SENDGRID_API_KEY is not configured in server environment secrets yet. Add SENDGRID_API_KEY to enable live SendGrid dispatch.",
      });
    }

    try {
      const res = await fetch("https://api.sendgrid.com/v3/mail/send", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: to }] }],
          from: { email: fromEmail, name: fromName },
          ...(replyTo ? { reply_to: { email: replyTo } } : {}),
          subject,
          content: [
            { type: "text/plain", value: textBody },
            { type: "text/html", value: htmlBody },
          ],
        }),
      });
      if (!res.ok) {
        const errText = (await res.text().catch(() => "")).slice(0, 240);
        return NextResponse.json({
          ok: true,
          delivered: false,
          status: "failed",
          provider: "sendgrid",
          detail: errText || `SendGrid returned HTTP ${res.status}.`,
        });
      }
      return NextResponse.json({
        ok: true,
        delivered: true,
        status: "sent",
        provider: "sendgrid",
        detail: "Delivered via SendGrid v3 Mail API.",
      });
    } catch (err) {
      return NextResponse.json({
        ok: true,
        delivered: false,
        status: "failed",
        provider: "sendgrid",
        detail:
          err instanceof Error ? err.message : "SendGrid dispatch failed.",
      });
    }
  }

  // 3. Custom SMTP Relay via Nodemailer (password read exclusively from encrypted server vault or process.env.SMTP_PASS)
  const smtpHost =
    (typeof payload.smtpHost === "string" && payload.smtpHost.trim()) ||
    process.env.SMTP_HOST?.trim() ||
    "";
  const payloadSmtpUser =
    typeof payload.smtpUser === "string" ? payload.smtpUser.trim() : "";
  const effectiveAuth = resolveEffectiveSmtpAuth(payloadSmtpUser);
  const smtpUser = effectiveAuth.user;
  const smtpPass = effectiveAuth.pass;
  const smtpPort = Math.max(
    1,
    Math.min(
      65535,
      Math.round(Number(payload.smtpPort ?? process.env.SMTP_PORT ?? 465) || 465)
    )
  );
  const smtpSecure =
    typeof payload.smtpSecure === "boolean"
      ? payload.smtpSecure
      : smtpPort === 465;
  const verifyConnection = payload.verifyConnection === true;

  if (!smtpHost || !smtpUser || !smtpPass) {
    return NextResponse.json({
      ok: true,
      delivered: false,
      status: "not_configured",
      provider: "unconfigured",
      detail:
        "SMTP relay requires SMTP Hostname, SMTP Username, and an encrypted SMTP Password in the Admin Vault (or server SMTP_PASS secret).",
    });
  }

  if (isBlockedInternalHost(smtpHost)) {
    return NextResponse.json(
      { error: "SMTP host must be a valid public external mail relay hostname." },
      { status: 400 }
    );
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecure,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
      connectionTimeout: 10_000,
      socketTimeout: 10_000,
    });

    if (verifyConnection) {
      await transporter.verify();
    }

    const info = await transporter.sendMail({
      from: formattedFrom,
      to,
      replyTo,
      subject,
      text: textBody,
      html: htmlBody,
    });

    return NextResponse.json({
      ok: true,
      delivered: true,
      status: "sent",
      provider: "smtp",
      detail: verifyConnection
        ? `Live SMTP handshake verified & test email delivered via ${smtpHost}:${smtpPort} (ID: ${info.messageId || "ok"}).`
        : `Delivered via SMTP (${smtpHost}, messageId: ${info.messageId || "ok"}).`,
    });
  } catch (err) {
    return NextResponse.json({
      ok: true,
      delivered: false,
      status: "failed",
      provider: "smtp",
      detail: err instanceof Error ? err.message : "SMTP relay dispatch failed.",
    });
  }
}
