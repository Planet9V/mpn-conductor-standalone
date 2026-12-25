"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { ArrowRight, AudioLines, Sparkles, X } from "lucide-react";
import {
  DEFAULT_HELP_TIP_MODE,
  HELP_TIPS_REGISTRY,
  HELP_TIP_BRIEF_LEAVE_GRACE_MS,
  HELP_TIP_CHANGE_EVENT,
  HELP_TIP_ENTER_DELAY_MS,
  HELP_TIP_FULL_LEAVE_GRACE_MS,
  HELP_TIP_STORAGE_KEY,
  HELP_TIP_WARM_HANDOFF_MS,
  HELP_TIP_WARM_WINDOW_MS,
  computeTipPosition,
  cycleHelpTipMode,
  dispatchOpenGuide,
  getHelpTip,
  resolveStoredHelpTipMode,
  type HelpTipId,
  type HelpTipMode,
  type TipPositionResult,
} from "@/lib/help-tips-registry";

interface HelpTipContextValue {
  mode: HelpTipMode;
  setMode: (next: HelpTipMode) => void;
  cycleMode: () => void;
  activeTipId: HelpTipId | null;
  mobileSheetTipId: HelpTipId | null;
  isCoarsePointer: boolean;
  scheduleShowTip: (
    tipId: HelpTipId,
    anchorEl: HTMLElement,
    preferredSide?: "top" | "bottom"
  ) => void;
  showTipImmediate: (
    tipId: HelpTipId,
    anchorEl: HTMLElement,
    preferredSide?: "top" | "bottom"
  ) => void;
  scheduleHideTip: () => void;
  cancelHideTip: () => void;
  dismissImmediately: () => void;
  openMobileSheet: (tipId: HelpTipId) => void;
  closeMobileSheet: () => void;
}

const HelpTipContext = createContext<HelpTipContextValue | null>(null);

function subscribeHelpTipMode(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === HELP_TIP_STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(HELP_TIP_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(HELP_TIP_CHANGE_EVENT, callback);
  };
}

function getClientHelpTipModeSnapshot(): HelpTipMode {
  if (typeof window === "undefined") return DEFAULT_HELP_TIP_MODE;
  try {
    return resolveStoredHelpTipMode(window.localStorage.getItem(HELP_TIP_STORAGE_KEY));
  } catch {
    return DEFAULT_HELP_TIP_MODE;
  }
}

function getServerHelpTipModeSnapshot(): HelpTipMode {
  return DEFAULT_HELP_TIP_MODE;
}

interface ActiveTipState {
  tipId: HelpTipId;
  anchorEl: HTMLElement;
  preferredSide: "top" | "bottom";
}

function subscribeNoop(): () => void {
  return () => {};
}

function getClientMountedSnapshot(): boolean {
  return true;
}

function getServerMountedSnapshot(): boolean {
  return false;
}

function subscribeCoarsePointer(callback: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia("(pointer: coarse)");
  if (typeof mq.addEventListener === "function") {
    mq.addEventListener("change", callback);
    return () => mq.removeEventListener("change", callback);
  }
  return () => {};
}

function getClientCoarsePointerSnapshot(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(pointer: coarse)").matches;
}

function getServerCoarsePointerSnapshot(): boolean {
  return false;
}

export function HelpTipProvider({ children }: { children: React.ReactNode }) {
  const mode = useSyncExternalStore(
    subscribeHelpTipMode,
    getClientHelpTipModeSnapshot,
    getServerHelpTipModeSnapshot
  );

  const mounted = useSyncExternalStore(
    subscribeNoop,
    getClientMountedSnapshot,
    getServerMountedSnapshot
  );

  const isCoarsePointer = useSyncExternalStore(
    subscribeCoarsePointer,
    getClientCoarsePointerSnapshot,
    getServerCoarsePointerSnapshot
  );

  const [activeTip, setActiveTip] = useState<ActiveTipState | null>(null);
  const [mobileSheetTipId, setMobileSheetTipId] = useState<HelpTipId | null>(null);
  const [modeToast, setModeToast] = useState<string | null>(null);

  const enterTimerRef = useRef<number | null>(null);
  const leaveTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastClosedAtRef = useRef<number>(0);
  const activeTipRef = useRef<ActiveTipState | null>(null);

  useEffect(() => {
    activeTipRef.current = activeTip;
  }, [activeTip]);

  const clearTimers = useCallback(() => {
    if (enterTimerRef.current !== null) {
      window.clearTimeout(enterTimerRef.current);
      enterTimerRef.current = null;
    }
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
  }, []);

  const dismissImmediately = useCallback(() => {
    clearTimers();
    if (activeTipRef.current) {
      lastClosedAtRef.current = Date.now();
    }
    setActiveTip(null);
    setMobileSheetTipId(null);
  }, [clearTimers]);

  const setMode = useCallback(
    (next: HelpTipMode) => {
      const resolved = resolveStoredHelpTipMode(next);
      try {
        window.localStorage.setItem(HELP_TIP_STORAGE_KEY, resolved);
      } catch {
        // Ignore private browsing / storage quota restrictions
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event(HELP_TIP_CHANGE_EVENT));
      }
      if (resolved === "none") {
        dismissImmediately();
      }
    },
    [dismissImmediately]
  );

  const showModeToast = useCallback((nextMode: HelpTipMode) => {
    const label =
      nextMode === "full"
        ? "Hover tips: Full (theory + Ask Guide)"
        : nextMode === "brief"
        ? "Hover tips: Brief (simple 1-line)"
        : "Hover tips: None (off)";
    setModeToast(label);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setModeToast(null);
      toastTimerRef.current = null;
    }, 2000);
  }, []);

  const cycleMode = useCallback(() => {
    const next = cycleHelpTipMode(mode);
    setMode(next);
    showModeToast(next);
  }, [mode, setMode, showModeToast]);

  const scheduleShowTip = useCallback(
    (
      tipId: HelpTipId,
      anchorEl: HTMLElement,
      preferredSide: "top" | "bottom" = "bottom"
    ) => {
      if (mode === "none") return;
      clearTimers();

      const now = Date.now();
      const isWarm =
        activeTipRef.current !== null ||
        now - lastClosedAtRef.current < HELP_TIP_WARM_WINDOW_MS;
      const delayMs = isWarm ? HELP_TIP_WARM_HANDOFF_MS : HELP_TIP_ENTER_DELAY_MS;

      enterTimerRef.current = window.setTimeout(() => {
        enterTimerRef.current = null;
        if (!anchorEl.isConnected) return;
        setActiveTip({ tipId, anchorEl, preferredSide });
      }, delayMs);
    },
    [mode, clearTimers]
  );

  const showTipImmediate = useCallback(
    (
      tipId: HelpTipId,
      anchorEl: HTMLElement,
      preferredSide: "top" | "bottom" = "bottom"
    ) => {
      if (mode === "none") return;
      clearTimers();
      if (!anchorEl.isConnected) return;
      setActiveTip({ tipId, anchorEl, preferredSide });
    },
    [mode, clearTimers]
  );

  const cancelHideTip = useCallback(() => {
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
  }, []);

  const scheduleHideTip = useCallback(() => {
    if (enterTimerRef.current !== null) {
      window.clearTimeout(enterTimerRef.current);
      enterTimerRef.current = null;
    }
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
    }
    const graceMs =
      mode === "full"
        ? HELP_TIP_FULL_LEAVE_GRACE_MS
        : HELP_TIP_BRIEF_LEAVE_GRACE_MS;

    leaveTimerRef.current = window.setTimeout(() => {
      leaveTimerRef.current = null;
      if (activeTipRef.current) {
        lastClosedAtRef.current = Date.now();
      }
      setActiveTip(null);
    }, graceMs);
  }, [mode]);

  const openMobileSheet = useCallback(
    (tipId: HelpTipId) => {
      if (mode === "none") return;
      clearTimers();
      setActiveTip(null);
      setMobileSheetTipId(tipId);
    },
    [mode, clearTimers]
  );

  const closeMobileSheet = useCallback(() => {
    setMobileSheetTipId(null);
  }, []);

  // Global keyboard shortcuts (Escape dismiss, Alt+T cycle mode) & scroll dismiss
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (activeTipRef.current || mobileSheetTipId) {
          dismissImmediately();
        }
        return;
      }

      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "t") {
        const target = e.target as HTMLElement | null;
        const isTyping =
          target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.isContentEditable);
        if (isTyping) return;
        e.preventDefault();
        cycleMode();
      }
    };

    const onScrollOrResize = () => {
      if (activeTipRef.current) {
        clearTimers();
        setActiveTip(null);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [cycleMode, dismissImmediately, clearTimers, mobileSheetTipId]);

  useEffect(() => {
    return () => {
      clearTimers();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [clearTimers]);

  const handleAskGuide = useCallback(
    (tipId: HelpTipId) => {
      const tip = getHelpTip(tipId);
      dismissImmediately();
      dispatchOpenGuide({
        tipId,
        topicTitle: tip.title,
        prompt: tip.guidePrompt,
        autoSend: true,
      });
    },
    [dismissImmediately]
  );

  const value = useMemo<HelpTipContextValue>(
    () => ({
      mode,
      setMode,
      cycleMode,
      activeTipId: activeTip?.tipId ?? null,
      mobileSheetTipId,
      isCoarsePointer,
      scheduleShowTip,
      showTipImmediate,
      scheduleHideTip,
      cancelHideTip,
      dismissImmediately,
      openMobileSheet,
      closeMobileSheet,
    }),
    [
      mode,
      setMode,
      cycleMode,
      activeTip?.tipId,
      mobileSheetTipId,
      isCoarsePointer,
      scheduleShowTip,
      showTipImmediate,
      scheduleHideTip,
      cancelHideTip,
      dismissImmediately,
      openMobileSheet,
      closeMobileSheet,
    ]
  );

  return (
    <HelpTipContext.Provider value={value}>
      {children}

      {mounted &&
        activeTip &&
        mode !== "none" &&
        createPortal(
          <HelpTipFloatingCard
            tipId={activeTip.tipId}
            anchorEl={activeTip.anchorEl}
            preferredSide={activeTip.preferredSide}
            mode={mode}
            onPointerEnter={cancelHideTip}
            onPointerLeave={scheduleHideTip}
            onAskGuide={handleAskGuide}
            onDismiss={dismissImmediately}
          />,
          document.body
        )}

      {mounted &&
        mobileSheetTipId &&
        mode !== "none" &&
        createPortal(
          <HelpTipMobileSheet
            tipId={mobileSheetTipId}
            mode={mode}
            onClose={closeMobileSheet}
            onAskGuide={handleAskGuide}
            onChangeMode={setMode}
          />,
          document.body
        )}

      {mounted &&
        modeToast &&
        createPortal(
          <div
            role="status"
            aria-live="polite"
            data-testid="help-tip-mode-toast"
            className="pointer-events-none fixed bottom-20 left-4 z-[70] inline-flex items-center gap-2 rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-surface-elevated)] px-3 py-2 text-xs font-medium text-[var(--ui-ink)] shadow-[var(--ui-shadow-elevated)] backdrop-blur-xl md:bottom-5"
          >
            <Sparkles className="h-3.5 w-3.5 text-[var(--ui-accent-vivid)]" />
            <span>{modeToast}</span>
          </div>,
          document.body
        )}
    </HelpTipContext.Provider>
  );
}

export function useHelpTips(): HelpTipContextValue {
  const ctx = useContext(HelpTipContext);
  if (!ctx) {
    throw new Error("useHelpTips must be used inside <HelpTipProvider>.");
  }
  return ctx;
}

function HelpTipFloatingCard({
  tipId,
  anchorEl,
  preferredSide,
  mode,
  onPointerEnter,
  onPointerLeave,
  onAskGuide,
  onDismiss,
}: {
  tipId: HelpTipId;
  anchorEl: HTMLElement;
  preferredSide: "top" | "bottom";
  mode: Exclude<HelpTipMode, "none">;
  onPointerEnter: () => void;
  onPointerLeave: () => void;
  onAskGuide: (id: HelpTipId) => void;
  onDismiss: () => void;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState<TipPositionResult | null>(null);
  const tip = HELP_TIPS_REGISTRY[tipId];

  useLayoutEffect(() => {
    if (!anchorEl.isConnected) {
      onDismiss();
      return;
    }
    const cardEl = cardRef.current;
    const rect = anchorEl.getBoundingClientRect();
    const measuredW = cardEl ? cardEl.offsetWidth : mode === "full" ? 312 : 240;
    const measuredH = cardEl ? cardEl.offsetHeight : mode === "full" ? 168 : 48;

    setPos(
      computeTipPosition({
        anchor: rect,
        cardWidth: measuredW,
        cardHeight: measuredH,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        preferredSide,
        bottomReservedPx: 72,
      })
    );
  }, [anchorEl, mode, preferredSide, tipId, onDismiss]);

  const isFull = mode === "full";

  return (
    <div
      ref={cardRef}
      id={`mpn-tip-${tipId}`}
      role="tooltip"
      data-testid="help-tip-floating-card"
      data-tip-mode={mode}
      data-tip-id={tipId}
      onPointerEnter={isFull ? onPointerEnter : undefined}
      onPointerLeave={isFull ? onPointerLeave : undefined}
      style={{
        top: pos ? `${pos.top}px` : "-9999px",
        left: pos ? `${pos.left}px` : "-9999px",
        opacity: pos ? 1 : 0,
      }}
      className={`fixed z-[65] rounded-[8px] border border-[var(--ui-border-strong)] bg-[var(--ui-surface-elevated)] text-[var(--ui-ink)] shadow-[var(--ui-shadow-elevated)] backdrop-blur-xl transition-opacity duration-150 motion-reduce:transition-none ${
        isFull
          ? "pointer-events-auto w-[min(320px,calc(100vw-24px))] p-3.5"
          : "pointer-events-none max-w-[min(256px,calc(100vw-24px))] px-3 py-2"
      }`}
    >
      {isFull ? (
        <div className="space-y-2.5">
          {/* Header: Control Title + Keyboard Shortcut */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[13px] font-semibold leading-snug text-[var(--ui-ink)]">
                {tip.title}
              </div>
            </div>
            {"shortcut" in tip && tip.shortcut && (
              <kbd className="shrink-0 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-1.5 py-0.5 font-mono-tabular text-[10px] font-semibold text-[var(--ui-ink-secondary)]">
                {tip.shortcut}
              </kbd>
            )}
          </div>

          {/* Plain-English Operational Summary */}
          <p className="text-[12.5px] leading-relaxed text-[var(--ui-ink-body)]">
            {tip.brief}
          </p>

          {/* Musical & Psychometric Theory Block */}
          {"theory" in tip && tip.theory && (
            <div className="border-t border-[var(--ui-border)] pt-2">
              <div className="font-mono-tabular text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[var(--ui-accent)]">
                {"theoryTag" in tip && tip.theoryTag ? tip.theoryTag : "Musical Theory"}
              </div>
              <p className="mt-1 text-[12px] leading-relaxed text-[var(--ui-ink-secondary)]">
                {tip.theory}
              </p>
            </div>
          )}

          {/* Ask Conservatory Guide Handoff Footer */}
          <div className="flex items-center justify-between border-t border-[var(--ui-border)] pt-2">
            <button
              type="button"
              data-testid="help-tip-ask-guide"
              onClick={() => onAskGuide(tipId)}
              className="group inline-flex items-center gap-1.5 rounded px-1.5 py-1 -ml-1.5 text-[11.5px] font-semibold text-[var(--ui-accent-vivid)] transition-colors hover:bg-[var(--ui-accent-soft)]"
            >
              <AudioLines className="h-3.5 w-3.5 shrink-0" />
              <span>Ask Conservatory Guide</span>
              <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
            </button>
            <span className="font-mono-tabular text-[9.5px] text-[var(--ui-ink-muted)]">
              Alt+T · Tips
            </span>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <p className="text-[12px] leading-snug text-[var(--ui-ink)]">
            {tip.brief}
          </p>
          {"shortcut" in tip && tip.shortcut && (
            <kbd className="shrink-0 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-1.5 py-0.5 font-mono-tabular text-[10px] font-semibold text-[var(--ui-ink-secondary)]">
              {tip.shortcut}
            </kbd>
          )}
        </div>
      )}
    </div>
  );
}

function HelpTipMobileSheet({
  tipId,
  mode,
  onClose,
  onAskGuide,
  onChangeMode,
}: {
  tipId: HelpTipId;
  mode: Exclude<HelpTipMode, "none">;
  onClose: () => void;
  onAskGuide: (id: HelpTipId) => void;
  onChangeMode: (next: HelpTipMode) => void;
}) {
  const tip = HELP_TIPS_REGISTRY[tipId];
  const isFull = mode === "full";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Help tip: ${tip.title}`}
      data-testid="help-tip-mobile-sheet"
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/45 backdrop-blur-[2px] md:items-center md:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-t-2xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface-elevated)] px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[var(--ui-shadow-elevated)] md:rounded-xl">
        {/* Sheet Handle (mobile) */}
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--ui-border-strong)] md:hidden"
        />

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ui-accent)]">
              {"theoryTag" in tip && tip.theoryTag ? tip.theoryTag : "Guided Tip"}
            </div>
            <h3 className="font-display mt-0.5 text-lg font-semibold leading-snug text-[var(--ui-ink)]">
              {tip.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close help tip"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2.5 text-sm leading-relaxed text-[var(--ui-ink-body)]">
          {tip.brief}
        </p>

        {isFull && "theory" in tip && tip.theory && (
          <div className="mt-3 border-t border-[var(--ui-border)] pt-3">
            <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ui-ink-muted)]">
              Musical &amp; Psychometric Theory
            </div>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--ui-ink-secondary)]">
              {tip.theory}
            </p>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ui-border)] pt-3">
          {isFull ? (
            <button
              type="button"
              onClick={() => onAskGuide(tipId)}
              className="btn-sheen inline-flex min-h-[40px] items-center gap-2 rounded-md bg-[var(--ui-accent-vivid)] px-3.5 py-2 text-xs font-semibold text-white shadow-[0_0_12px_var(--ui-accent-glow)]"
            >
              <AudioLines className="h-3.5 w-3.5" />
              <span>Ask Conservatory Guide</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onChangeMode("full")}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-2 text-xs font-medium text-[var(--ui-ink)]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
              <span>Switch to Full Tips</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onChangeMode("none")}
            className="inline-flex min-h-[40px] items-center rounded-md px-2.5 py-2 text-xs font-medium text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
          >
            Hide all tips
          </button>
        </div>
      </div>
    </div>
  );
}
