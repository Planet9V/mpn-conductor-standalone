import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export type DeviceCategory = "desktop" | "tablet" | "mobile";

export interface DailyVisitBucket {
  dateKey: string;
  totalVisits: number;
  uniqueVisitors: number;
  mobileVisits: number;
  tabletVisits: number;
  desktopVisits: number;
  routeCounts: Record<string, number>;
  updatedAtIso: string;
}

interface PersistedAnalyticsStore {
  days: Record<string, DailyVisitBucket>;
  sessionHashesByDay: Record<string, string[]>;
}

const ALLOWED_ROUTES = new Set<string>([
  "/",
  "/studio",
  "/observatory",
  "/mpn-conductor",
  "/scripts",
  "/voice-lab",
  "/vault",
  "/pricing",
  "/wiki",
  "/mpn-reference",
  "/admin",
]);

const ANALYTICS_BASE_DIR = path.resolve(os.tmpdir(), "mpn-conservatory");
const ANALYTICS_FILE_PATH = path.resolve(
  ANALYTICS_BASE_DIR,
  "site-analytics-v1.json"
);

const PROCESS_SALT = crypto.randomBytes(16).toString("hex");
let cachedStore: PersistedAnalyticsStore | null = null;

function todayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function normalizeTrackedRoute(rawRoute: string): string {
  const trimmed = String(rawRoute || "/").trim().split("?")[0] || "/";
  if (ALLOWED_ROUTES.has(trimmed)) return trimmed;
  for (const allowed of ALLOWED_ROUTES) {
    if (allowed !== "/" && trimmed.startsWith(`${allowed}/`)) {
      return allowed;
    }
  }
  return "/";
}

function loadStore(): PersistedAnalyticsStore {
  if (cachedStore) return cachedStore;
  try {
    if (
      ANALYTICS_FILE_PATH.startsWith(ANALYTICS_BASE_DIR + path.sep) &&
      fs.existsSync(ANALYTICS_FILE_PATH)
    ) {
      const raw = fs.readFileSync(ANALYTICS_FILE_PATH, "utf8");
      const parsed = JSON.parse(raw) as Partial<PersistedAnalyticsStore>;
      cachedStore = {
        days: parsed.days && typeof parsed.days === "object" ? parsed.days : {},
        sessionHashesByDay:
          parsed.sessionHashesByDay &&
          typeof parsed.sessionHashesByDay === "object"
            ? parsed.sessionHashesByDay
            : {},
      };
      return cachedStore;
    }
  } catch {
    // Initialize fresh store on unreadable temp file
  }
  cachedStore = { days: {}, sessionHashesByDay: {} };
  return cachedStore;
}

function persistStore(store: PersistedAnalyticsStore): void {
  try {
    if (!ANALYTICS_FILE_PATH.startsWith(ANALYTICS_BASE_DIR + path.sep)) return;
    fs.mkdirSync(ANALYTICS_BASE_DIR, { recursive: true });
    // Prune older than 30 days to keep disk footprint tiny
    const sortedKeys = Object.keys(store.days).sort();
    if (sortedKeys.length > 30) {
      const removeKeys = sortedKeys.slice(0, sortedKeys.length - 30);
      for (const k of removeKeys) {
        delete store.days[k];
        delete store.sessionHashesByDay[k];
      }
    }
    fs.writeFileSync(ANALYTICS_FILE_PATH, JSON.stringify(store), "utf8");
  } catch {
    // Non-blocking best-effort persistence
  }
}

export function recordServerVisitHit(input: {
  route: string;
  device: DeviceCategory;
  sessionToken: string;
}): DailyVisitBucket {
  const store = loadStore();
  const dateKey = todayDateKey();
  const route = normalizeTrackedRoute(input.route);
  const device: DeviceCategory =
    input.device === "mobile" || input.device === "tablet"
      ? input.device
      : "desktop";

  let bucket = store.days[dateKey];
  if (!bucket) {
    bucket = {
      dateKey,
      totalVisits: 0,
      uniqueVisitors: 0,
      mobileVisits: 0,
      tabletVisits: 0,
      desktopVisits: 0,
      routeCounts: {},
      updatedAtIso: new Date().toISOString(),
    };
    store.days[dateKey] = bucket;
  }

  bucket.totalVisits += 1;
  if (device === "mobile") bucket.mobileVisits += 1;
  else if (device === "tablet") bucket.tabletVisits += 1;
  else bucket.desktopVisits += 1;

  bucket.routeCounts[route] = (bucket.routeCounts[route] ?? 0) + 1;
  bucket.updatedAtIso = new Date().toISOString();

  const hashedSession = crypto
    .createHash("sha256")
    .update(`${PROCESS_SALT}:${dateKey}:${input.sessionToken.slice(0, 128)}`)
    .digest("hex")
    .slice(0, 16);

  const dayHashes = store.sessionHashesByDay[dateKey] ?? [];
  if (!dayHashes.includes(hashedSession)) {
    if (dayHashes.length < 5000) {
      dayHashes.push(hashedSession);
    }
    store.sessionHashesByDay[dateKey] = dayHashes;
    bucket.uniqueVisitors = dayHashes.length;
  }

  persistStore(store);
  return {
    ...bucket,
    routeCounts: { ...bucket.routeCounts },
  };
}

export function getServerAnalyticsSummary(days = 14): {
  today: DailyVisitBucket;
  history: DailyVisitBucket[];
  totals: {
    totalVisits: number;
    uniqueVisitors: number;
    mobileVisits: number;
    tabletVisits: number;
    desktopVisits: number;
    routeCounts: Record<string, number>;
  };
} {
  const store = loadStore();
  const boundedDays = Math.max(1, Math.min(30, Math.round(days)));
  const history: DailyVisitBucket[] = [];
  const now = new Date();

  for (let i = boundedDays - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    const existing = store.days[key];
    history.push(
      existing
        ? { ...existing, routeCounts: { ...existing.routeCounts } }
        : {
            dateKey: key,
            totalVisits: 0,
            uniqueVisitors: 0,
            mobileVisits: 0,
            tabletVisits: 0,
            desktopVisits: 0,
            routeCounts: {},
            updatedAtIso: new Date().toISOString(),
          }
    );
  }

  const totals = {
    totalVisits: 0,
    uniqueVisitors: 0,
    mobileVisits: 0,
    tabletVisits: 0,
    desktopVisits: 0,
    routeCounts: {} as Record<string, number>,
  };

  for (const day of history) {
    totals.totalVisits += day.totalVisits;
    totals.uniqueVisitors += day.uniqueVisitors;
    totals.mobileVisits += day.mobileVisits;
    totals.tabletVisits += day.tabletVisits;
    totals.desktopVisits += day.desktopVisits;
    for (const [route, count] of Object.entries(day.routeCounts)) {
      totals.routeCounts[route] = (totals.routeCounts[route] ?? 0) + count;
    }
  }

  return {
    today: history[history.length - 1],
    history,
    totals,
  };
}
