import { beforeEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  ADMIN_EMAIL,
  AI_ACTION_COSTS,
  DEFAULT_FOUNDER_CAP,
  PLAN_CATALOG,
  getActionCost,
  isAdminEmail,
} from "@/lib/saas-plans";
import {
  evaluateUserQuotaInMemory,
  resetQuotaStateForTests,
} from "@/lib/server/api-quota-guard";
import manifest from "@/app/manifest";

const ROOT = process.cwd();

describe("SaaS Plans, 50-Founder Cap, Admin Privileges & Gemini Quota Guard", () => {
  beforeEach(() => {
    resetQuotaStateForTests();
  });

  it("configures 50-seat Founder Free cap and recognizes mckenneyengineers@gmail.com as Admin", () => {
    expect(DEFAULT_FOUNDER_CAP).toBe(50);
    expect(ADMIN_EMAIL).toBe("mckenneyengineers@gmail.com");
    expect(isAdminEmail("mckenneyengineers@gmail.com")).toBe(true);
    expect(isAdminEmail("  McKenneyEngineers@Gmail.com ")).toBe(true);
    expect(isAdminEmail("other@example.com")).toBe(false);
    expect(isAdminEmail(null)).toBe(false);

    expect(PLAN_CATALOG.founder.monthlyPriceUsd).toBe(0);
    expect(PLAN_CATALOG.founder.monthlyCredits).toBe(150);
    expect(PLAN_CATALOG.creator.monthlyPriceUsd).toBe(19);
    expect(PLAN_CATALOG.creator.annualMonthlyEquivalentUsd).toBe(15);
    expect(PLAN_CATALOG.pro.monthlyPriceUsd).toBe(49);
    expect(PLAN_CATALOG.pro.annualMonthlyEquivalentUsd).toBe(39);
    expect(PLAN_CATALOG.ensemble.monthlyPriceUsd).toBe(129);
    expect(PLAN_CATALOG.ensemble.annualMonthlyEquivalentUsd).toBe(99);
  });

  it("grants unrestricted bypass to Admin across all Gemini actions", () => {
    for (let i = 0; i < 30; i++) {
      const res = evaluateUserQuotaInMemory({
        uid: "admin-uid",
        isAdmin: true,
        tier: "admin",
        action: "visual_cinema",
      });
      expect(res.allowed).toBe(true);
      expect(res.creditCost).toBe(AI_ACTION_COSTS.visual_cinema.credits);
    }
  });

  it("blocks waitlisted accounts with HTTP 402", () => {
    const res = evaluateUserQuotaInMemory({
      uid: "user-51",
      isAdmin: false,
      tier: "waitlist",
      action: "analyze_script",
    });
    expect(res.allowed).toBe(false);
    expect(res.status).toBe(402);
  });

  it("enforces Founder sliding-window hourly burst limit (20/hr -> HTTP 429)", () => {
    const baseTime = Date.UTC(2026, 5, 1, 12, 0, 0);
    for (let i = 0; i < 20; i++) {
      const res = evaluateUserQuotaInMemory({
        uid: "founder-1",
        isAdmin: false,
        tier: "founder",
        action: "analyze_script",
        nowMs: baseTime + i * 1000,
      });
      expect(res.allowed).toBe(true);
    }

    const blocked = evaluateUserQuotaInMemory({
      uid: "founder-1",
      isAdmin: false,
      tier: "founder",
      action: "analyze_script",
      nowMs: baseTime + 25_000,
    });
    expect(blocked.allowed).toBe(false);
    expect(blocked.status).toBe(429);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);

    // After 1 hour slides past, requests succeed again
    const allowedLater = evaluateUserQuotaInMemory({
      uid: "founder-1",
      isAdmin: false,
      tier: "founder",
      action: "analyze_script",
      nowMs: baseTime + 3_605_000,
    });
    expect(allowedLater.allowed).toBe(true);
  });

  it("enforces Founder daily cinema clip cap and monthly 150-credit ceiling", () => {
    const baseTime = Date.UTC(2026, 5, 2, 10, 0, 0);
    const firstCinema = evaluateUserQuotaInMemory({
      uid: "founder-2",
      isAdmin: false,
      tier: "founder",
      action: "visual_cinema",
      nowMs: baseTime,
    });
    expect(firstCinema.allowed).toBe(true);
    expect(firstCinema.remainingCredits).toBe(150 - getActionCost("visual_cinema"));

    // 2nd cinema clip same day blocked with 429
    const secondCinema = evaluateUserQuotaInMemory({
      uid: "founder-2",
      isAdmin: false,
      tier: "founder",
      action: "visual_cinema",
      nowMs: baseTime + 60_000,
    });
    expect(secondCinema.allowed).toBe(false);
    expect(secondCinema.status).toBe(429);

    // Exhaust remaining monthly credits via synced spend -> 402
    const exhausted = evaluateUserQuotaInMemory({
      uid: "founder-3",
      isAdmin: false,
      tier: "founder",
      action: "music_render",
      syncedMonthlyUsed: 145,
      nowMs: baseTime,
    });
    expect(exhausted.allowed).toBe(false);
    expect(exhausted.status).toBe(402);
  });

  it("keeps Firestore rules hardened for 50-Founder atomicity and mckenneyengineers@gmail.com admin", () => {
    const rules = fs.readFileSync(path.join(ROOT, "firestore.rules"), "utf8");
    expect(rules).toContain("request.auth.token.email == 'mckenneyengineers@gmail.com'");
    expect(rules).toContain("match /systemConfig/{configId}");
    expect(rules).toContain("match /memberships/{userId}");
    expect(rules).toContain("match /usageEvents/{eventId}");
    expect(rules).toContain("match /waitlist/{entryId}");
    expect(rules).toContain("incoming().founderCount <= existing().founderCap");
  });

  it("ships compliant Android & iPhone PWA manifest and real binary PNG icons", () => {
    const m = manifest();
    expect(m.display).toBe("standalone");
    expect(m.short_name?.length).toBeLessThanOrEqual(12);
    expect(m.start_url).toBe("/");

    const pngMagic = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    for (const file of [
      "public/apple-touch-icon.png",
      "public/pwa-192x192.png",
      "public/pwa-512x512.png",
      "public/pwa-maskable-512x512.png",
    ]) {
      const buf = fs.readFileSync(path.join(ROOT, file));
      expect(buf.subarray(0, 8).equals(pngMagic)).toBe(true);
      expect(buf.length).toBeGreaterThan(500);
    }
  });
});
