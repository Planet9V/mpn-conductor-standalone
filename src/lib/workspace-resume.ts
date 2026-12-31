/**
 * Lightweight client-side continuity helper for "Resume Last Work" and
 * "Recently Opened" across Scripts, Academy, and Studio.
 *
 * Safe to import in pure unit tests and SSR environments (guards `window`).
 */

export type ResumeWorkKind = "score" | "script" | "academy";
export type RecentItemKind = "script" | "bible" | "preset" | "academy";

export interface LastWorkEntry {
  kind: ResumeWorkKind;
  title: string;
  subtitle?: string;
  href: string;
  updatedAt: number;
}

export interface RecentWorkItem {
  id: string;
  kind: RecentItemKind;
  title: string;
  subtitle?: string;
  href: string;
  openedAt: number;
}

export const LAST_WORK_STORAGE_KEY = "mpn_last_active_work_v1";
export const RECENT_ITEMS_STORAGE_KEY = "mpn_recent_library_items_v1";
export const MAX_RECENT_ITEMS = 6;

const KIND_LABELS: Record<ResumeWorkKind | RecentItemKind, string> = {
  score: "Studio",
  script: "Script",
  bible: "Scripture",
  preset: "Classic",
  academy: "Academy",
};

export function formatWorkKindLabel(kind: ResumeWorkKind | RecentItemKind): string {
  return KIND_LABELS[kind];
}

export function isValidInternalHref(href: string): boolean {
  return typeof href === "string" && href.startsWith("/") && !href.startsWith("//");
}

export function normalizeLastWork(raw: unknown): LastWorkEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const kind = obj.kind;
  if (kind !== "score" && kind !== "script" && kind !== "academy") return null;
  if (typeof obj.title !== "string" || !obj.title.trim()) return null;
  if (typeof obj.href !== "string" || !isValidInternalHref(obj.href)) return null;
  const updatedAt =
    typeof obj.updatedAt === "number" && Number.isFinite(obj.updatedAt)
      ? obj.updatedAt
      : Date.now();
  return {
    kind,
    title: obj.title.trim().slice(0, 120),
    subtitle:
      typeof obj.subtitle === "string" && obj.subtitle.trim()
        ? obj.subtitle.trim().slice(0, 140)
        : undefined,
    href: obj.href,
    updatedAt,
  };
}

export function normalizeRecentItems(raw: unknown): RecentWorkItem[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: RecentWorkItem[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    const kind = obj.kind;
    if (
      kind !== "script" &&
      kind !== "bible" &&
      kind !== "preset" &&
      kind !== "academy"
    ) {
      continue;
    }
    if (typeof obj.id !== "string" || !obj.id.trim()) continue;
    if (typeof obj.title !== "string" || !obj.title.trim()) continue;
    if (typeof obj.href !== "string" || !isValidInternalHref(obj.href)) continue;
    const id = obj.id.trim();
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      kind,
      title: obj.title.trim().slice(0, 120),
      subtitle:
        typeof obj.subtitle === "string" && obj.subtitle.trim()
          ? obj.subtitle.trim().slice(0, 140)
          : undefined,
      href: obj.href,
      openedAt:
        typeof obj.openedAt === "number" && Number.isFinite(obj.openedAt)
          ? obj.openedAt
          : Date.now(),
    });
    if (out.length >= MAX_RECENT_ITEMS) break;
  }
  return out;
}

export function pushRecentItemPure(
  existing: RecentWorkItem[],
  item: Omit<RecentWorkItem, "openedAt"> & { openedAt?: number }
): RecentWorkItem[] {
  if (!item.id.trim() || !item.title.trim() || !isValidInternalHref(item.href)) {
    return existing;
  }
  const next: RecentWorkItem = {
    id: item.id.trim(),
    kind: item.kind,
    title: item.title.trim().slice(0, 120),
    subtitle: item.subtitle?.trim().slice(0, 140) || undefined,
    href: item.href,
    openedAt: item.openedAt ?? Date.now(),
  };
  return [next, ...existing.filter((x) => x.id !== next.id)].slice(
    0,
    MAX_RECENT_ITEMS
  );
}

export function shouldShowResumeRibbon(
  entry: LastWorkEntry | null,
  currentPath: string
): boolean {
  if (!entry) return false;
  const entryBase = entry.href.split("?")[0];
  const currentBase = currentPath.split("?")[0];
  return entryBase !== currentBase;
}

export function readLastWork(): LastWorkEntry | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LAST_WORK_STORAGE_KEY);
    if (!raw) return null;
    return normalizeLastWork(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function recordLastWork(
  entry: Omit<LastWorkEntry, "updatedAt"> & { updatedAt?: number }
): void {
  if (typeof window === "undefined") return;
  const normalized = normalizeLastWork({
    ...entry,
    updatedAt: entry.updatedAt ?? Date.now(),
  });
  if (!normalized) return;
  try {
    window.localStorage.setItem(
      LAST_WORK_STORAGE_KEY,
      JSON.stringify(normalized)
    );
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function readRecentItems(): RecentWorkItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_ITEMS_STORAGE_KEY);
    if (!raw) return [];
    return normalizeRecentItems(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function recordRecentItem(
  item: Omit<RecentWorkItem, "openedAt"> & { openedAt?: number }
): RecentWorkItem[] {
  const existing = readRecentItems();
  const updated = pushRecentItemPure(existing, item);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        RECENT_ITEMS_STORAGE_KEY,
        JSON.stringify(updated)
      );
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }
  return updated;
}

export function clearRecentItems(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(RECENT_ITEMS_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
