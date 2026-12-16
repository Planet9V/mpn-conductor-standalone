"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const SESSION_STORAGE_KEY = "mpn_conservatory_visit_session_v1";

function getOrCreateSessionId(): string {
  try {
    const existing = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `ses_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `ses_${Date.now().toString(36)}`;
  }
}

function detectDeviceCategory(): "desktop" | "tablet" | "mobile" {
  if (typeof window === "undefined") return "desktop";
  const w = window.innerWidth;
  if (w < 640) return "mobile";
  if (w < 1024) return "tablet";
  return "desktop";
}

export function SiteVisitTracker() {
  const pathname = usePathname();
  const lastTrackedRef = useRef<{ route: string; at: number } | null>(null);

  useEffect(() => {
    if (!pathname) return;
    const now = Date.now();
    const prev = lastTrackedRef.current;
    // Avoid duplicate beacons for the exact same route within 60 seconds
    if (prev && prev.route === pathname && now - prev.at < 60_000) {
      return;
    }
    lastTrackedRef.current = { route: pathname, at: now };

    const sessionId = getOrCreateSessionId();
    const device = detectDeviceCategory();

    void fetch("/api/analytics/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ route: pathname, device, sessionId }),
      keepalive: true,
    }).catch(() => {
      // Non-blocking telemetry
    });
  }, [pathname]);

  return null;
}
