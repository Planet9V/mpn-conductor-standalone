export interface MeasureWindow {
  index: number;
  startBar: number; // 1-based inclusive
  endBar: number; // 1-based inclusive
  label: string;
}

export interface DrawerLayoutPrefs {
  leftDrawerOpen: boolean;
  rightDrawerOpen: boolean;
}

const DRAWER_PREFS_STORAGE_KEY = "mpn_conductor_drawer_prefs_v1";

/**
 * Returns true when a Spacebar keydown event should be left to the browser
 * (e.g., while typing inside an input, textarea, select, contenteditable,
 * pressing an already-focused button/link, or holding modifier keys).
 */
export function shouldIgnoreTransportSpaceKey(event: {
  key: string;
  code?: string;
  repeat?: boolean;
  metaKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
  defaultPrevented?: boolean;
  target?: {
    tagName?: string;
    isContentEditable?: boolean;
    getAttribute?: (name: string) => string | null;
    closest?: (selector: string) => unknown;
  } | null;
}): boolean {
  const isSpace = event.code === "Space" || event.key === " ";
  if (!isSpace) return true;
  if (event.defaultPrevented || event.repeat) return true;
  if (event.metaKey || event.ctrlKey || event.altKey) return true;

  const target = event.target;
  if (!target) return false;

  const tag = (target.tagName || "").toUpperCase();
  if (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    tag === "OPTION" ||
    tag === "BUTTON" ||
    tag === "SUMMARY"
  ) {
    return true;
  }

  if (tag === "A" && target.getAttribute?.("href")) {
    return true;
  }

  if (target.isContentEditable) return true;

  const role = (target.getAttribute?.("role") || "").toLowerCase();
  if (
    role === "textbox" ||
    role === "combobox" ||
    role === "searchbox" ||
    role === "listbox" ||
    role === "button" ||
    role === "slider"
  ) {
    return true;
  }

  if (
    typeof target.closest === "function" &&
    target.closest(
      'input, textarea, select, button, a[href], [contenteditable="true"], [role="textbox"], [role="combobox"], [role="dialog"] input, [role="dialog"] textarea'
    )
  ) {
    return true;
  }

  return false;
}

/**
 * Splits a score of 1..256 bars into evenly sized, 1-indexed measure jump windows.
 */
export function buildMeasureWindows(
  barCount: number,
  windowSize = 16
): MeasureWindow[] {
  const total = Math.max(1, Math.min(256, Math.round(barCount || 16)));
  const size = Math.max(4, Math.min(64, Math.round(windowSize || 16)));
  const windows: MeasureWindow[] = [];

  for (let start = 1, idx = 0; start <= total; start += size, idx += 1) {
    const end = Math.min(total, start + size - 1);
    windows.push({
      index: idx,
      startBar: start,
      endBar: end,
      label: start === end ? `${start}` : `${start}–${end}`,
    });
  }

  return windows;
}

/**
 * Finds the index of the measure window containing a 1-based measure number.
 */
export function findActiveMeasureWindowIndex(
  windows: MeasureWindow[],
  currentBar1Based: number
): number {
  if (windows.length === 0) return 0;
  const bar = Math.max(1, Math.round(currentBar1Based || 1));
  const hit = windows.findIndex((w) => bar >= w.startBar && bar <= w.endBar);
  if (hit >= 0) return hit;
  return bar > windows[windows.length - 1].endBar ? windows.length - 1 : 0;
}

export function loadDrawerPrefs(fallback: DrawerLayoutPrefs): DrawerLayoutPrefs {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(DRAWER_PREFS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<DrawerLayoutPrefs>;
    return {
      leftDrawerOpen:
        typeof parsed.leftDrawerOpen === "boolean"
          ? parsed.leftDrawerOpen
          : fallback.leftDrawerOpen,
      rightDrawerOpen:
        typeof parsed.rightDrawerOpen === "boolean"
          ? parsed.rightDrawerOpen
          : fallback.rightDrawerOpen,
    };
  } catch {
    return fallback;
  }
}

export function saveDrawerPrefs(prefs: DrawerLayoutPrefs): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DRAWER_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota/privacy failures
  }
}

export type StudioShortcutAction =
  | "toggle_play"
  | "exit_focus"
  | "prev_measure"
  | "next_measure"
  | "toggle_shortcuts"
  | null;

interface ShortcutKeyEventLike {
  key: string;
  code?: string;
  repeat?: boolean;
  metaKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
  defaultPrevented?: boolean;
  target?: {
    tagName?: string;
    isContentEditable?: boolean;
    getAttribute?: (name: string) => string | null;
    closest?: (selector: string) => unknown;
  } | null;
}

function isInteractiveShortcutTarget(
  target: ShortcutKeyEventLike["target"]
): boolean {
  if (!target) return false;
  const tag = (target.tagName || "").toUpperCase();
  if (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    tag === "OPTION" ||
    tag === "BUTTON" ||
    tag === "SUMMARY"
  ) {
    return true;
  }
  if (tag === "A" && target.getAttribute?.("href")) return true;
  if (target.isContentEditable) return true;
  const role = (target.getAttribute?.("role") || "").toLowerCase();
  if (
    role === "textbox" ||
    role === "combobox" ||
    role === "searchbox" ||
    role === "listbox" ||
    role === "button" ||
    role === "slider"
  ) {
    return true;
  }
  if (
    typeof target.closest === "function" &&
    target.closest(
      'input, textarea, select, button, a[href], [contenteditable="true"], [role="textbox"], [role="combobox"], [role="dialog"] input, [role="dialog"] textarea'
    )
  ) {
    return true;
  }
  return false;
}

export function getStudioShortcutAction(
  event: ShortcutKeyEventLike
): StudioShortcutAction {
  if (event.defaultPrevented || event.repeat) return null;
  if (event.metaKey || event.ctrlKey || event.altKey) return null;

  if (event.key === "Escape") {
    return "exit_focus";
  }

  if (isInteractiveShortcutTarget(event.target)) return null;

  if (event.code === "Space" || event.key === " ") return "toggle_play";
  if (event.key === "[" || event.key === "ArrowLeft") return "prev_measure";
  if (event.key === "]" || event.key === "ArrowRight") return "next_measure";
  if (event.key === "?") return "toggle_shortcuts";

  return null;
}
