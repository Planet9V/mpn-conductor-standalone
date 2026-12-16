import { NextResponse } from "next/server";
import {
  recordServerVisitHit,
  type DeviceCategory,
} from "@/lib/server/site-analytics-store";

export const runtime = "nodejs";

const ipRateWindow = new Map<string, { count: number; resetAtMs: number }>();

function checkIpRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = ipRateWindow.get(ip);
  if (!entry || entry.resetAtMs <= now) {
    if (ipRateWindow.size > 2000) {
      ipRateWindow.clear();
    }
    ipRateWindow.set(ip, { count: 1, resetAtMs: now + 60_000 });
    return true;
  }
  if (entry.count >= 60) {
    return false;
  }
  entry.count += 1;
  return true;
}

export async function POST(request: Request) {
  try {
    const forwardedFor = request.headers.get("x-forwarded-for") || "";
    const clientIp = forwardedFor.split(",")[0]?.trim() || "local";
    if (!checkIpRateLimit(clientIp)) {
      return NextResponse.json({ ok: false, rateLimited: true }, { status: 429 });
    }

    const body = (await request.json().catch(() => ({}))) as {
      route?: unknown;
      device?: unknown;
      sessionId?: unknown;
    };

    const route = typeof body.route === "string" ? body.route : "/";
    const device: DeviceCategory =
      body.device === "mobile" || body.device === "tablet"
        ? body.device
        : "desktop";
    const sessionToken =
      typeof body.sessionId === "string" && body.sessionId.trim().length > 0
        ? body.sessionId.trim().slice(0, 128)
        : `${clientIp}:${request.headers.get("user-agent")?.slice(0, 40) ?? "ua"}`;

    recordServerVisitHit({ route, device, sessionToken });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
