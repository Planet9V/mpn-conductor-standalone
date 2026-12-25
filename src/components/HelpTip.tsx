"use client";

import React, { useRef } from "react";
import { HelpCircle } from "lucide-react";
import { useHelpTips } from "@/context/HelpTipProvider";
import {
  HELP_TIP_MODES,
  getHelpTip,
  type HelpTipId,
  type HelpTipMode,
} from "@/lib/help-tips-registry";

/**
 * Wraps any interactive control or label with contextual desktop hover + keyboard focus tips.
 * - Zero overhead when mode === "none"
 * - On touch devices (pointer: coarse), hover never triggers spuriously; optional inline '?' info icon opens a bottom sheet
 * - Immediately dismisses on pointer-down so sliders, drags, and clicks are never obstructed
 */
export function HelpTip({
  id,
  children,
  side = "bottom",
  className = "",
  showMobileIcon = false,
  block = false,
}: {
  id: HelpTipId;
  children: React.ReactNode;
  side?: "top" | "bottom";
  className?: string;
  showMobileIcon?: boolean;
  block?: boolean;
}) {
  const {
    mode,
    activeTipId,
    isCoarsePointer,
    scheduleShowTip,
    showTipImmediate,
    scheduleHideTip,
    dismissImmediately,
  } = useHelpTips();

  const triggerRef = useRef<HTMLSpanElement | null>(null);
  const isActive = activeTipId === id && mode !== "none";

  if (mode === "none") {
    return <>{children}</>;
  }

  return (
    <span
      ref={triggerRef}
      aria-describedby={isActive ? `mpn-tip-${id}` : undefined}
      onPointerEnter={(e) => {
        if (e.pointerType === "touch" || isCoarsePointer) return;
        if (triggerRef.current) {
          scheduleShowTip(id, triggerRef.current, side);
        }
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "touch" || isCoarsePointer) return;
        scheduleHideTip();
      }}
      onPointerDown={() => {
        dismissImmediately();
      }}
      onFocus={(e) => {
        if (isCoarsePointer) return;
        const target = e.target as HTMLElement | null;
        if (target && target.matches(":focus-visible") && triggerRef.current) {
          showTipImmediate(id, triggerRef.current, side);
        }
      }}
      onBlur={() => {
        scheduleHideTip();
      }}
      className={`${block ? "flex" : "inline-flex"} items-center gap-1 ${className}`}
    >
      {children}
      {showMobileIcon && <HelpTipInfoButton id={id} mobileOnly />}
    </span>
  );
}

/**
 * Subtle '?' info button ideal beside section headings and complex controls.
 * - Hidden completely when tips mode is "none"
 * - Desktop: 400ms hover preview OR click to open detail sheet
 * - Mobile: >=44px accessible touch target via expanded hit area opening the bottom sheet
 */
export function HelpTipInfoButton({
  id,
  className = "",
  side = "bottom",
  mobileOnly = false,
}: {
  id: HelpTipId;
  className?: string;
  side?: "top" | "bottom";
  mobileOnly?: boolean;
}) {
  const {
    mode,
    isCoarsePointer,
    scheduleShowTip,
    scheduleHideTip,
    openMobileSheet,
  } = useHelpTips();

  const btnRef = useRef<HTMLButtonElement | null>(null);

  if (mode === "none") return null;

  const tip = getHelpTip(id);

  return (
    <button
      ref={btnRef}
      type="button"
      data-testid={`help-info-btn-${id}`}
      aria-label={`Help about ${tip.title}`}
      onPointerEnter={(e) => {
        if (e.pointerType === "touch" || isCoarsePointer) return;
        if (btnRef.current) {
          scheduleShowTip(id, btnRef.current, side);
        }
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "touch" || isCoarsePointer) return;
        scheduleHideTip();
      }}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        openMobileSheet(id);
      }}
      className={`relative inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm text-[var(--ui-ink-muted)] transition-colors hover:text-[var(--ui-accent-vivid)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--ui-accent-vivid)] before:absolute before:-inset-3 before:content-[''] md:before:-inset-1.5 ${
        mobileOnly ? "md:hidden" : ""
      } ${className}`}
    >
      <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
    </button>
  );
}

/**
 * Unmistakable 3-way segmented control: Tips: Full | Brief | None
 * Designed to be immediately scannable across Cupertino, Obsidian, and Monolith themes.
 */
export function HelpTipModeToggle({
  variant = "bar",
  className = "",
}: {
  variant?: "bar" | "compact" | "menu";
  className?: string;
}) {
  const { mode, setMode } = useHelpTips();

  if (variant === "menu") {
    const activeDef =
      HELP_TIP_MODES.find((m) => m.id === mode) ?? HELP_TIP_MODES[0];

    return (
      <div
        data-testid="help-tip-mode-toggle-menu"
        className={`space-y-1.5 ${className}`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">
            <HelpCircle className="h-3 w-3 text-[var(--ui-accent)]" />
            <span>Hover Tips</span>
          </span>
          <kbd className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-1 py-0.5 font-mono-tabular text-[9px] text-[var(--ui-ink-muted)]">
            Alt+T
          </kbd>
        </div>

        <div
          role="radiogroup"
          aria-label="Hover tips detail level"
          className="grid grid-cols-3 gap-0.5 rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] p-0.5"
        >
          {HELP_TIP_MODES.map((opt) => {
            const active = mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setMode(opt.id as HelpTipMode)}
                className={`rounded px-2 py-1.5 text-[11px] font-semibold transition-all ${
                  active
                    ? "bg-[var(--ui-accent-vivid)] text-white shadow-[0_0_10px_var(--ui-accent-glow)]"
                    : "text-[var(--ui-ink-secondary)] hover:bg-[var(--ui-surface-subtle)] hover:text-[var(--ui-ink)]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
        <p className="text-[10.5px] leading-snug text-[var(--ui-ink-muted)]">
          {activeDef.description}
        </p>
      </div>
    );
  }

  const isCompact = variant === "compact";

  return (
    <div
      data-testid="help-tip-mode-toggle"
      className={`inline-flex shrink-0 items-center gap-2 ${className}`}
    >
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-tight text-[var(--ui-ink-secondary)]">
        <HelpCircle
          className={`h-3.5 w-3.5 shrink-0 ${
            mode === "none"
              ? "text-[var(--ui-ink-muted)]"
              : "text-[var(--ui-accent-vivid)]"
          }`}
          aria-hidden="true"
        />
        <span>Tips</span>
      </span>

      <div
        role="radiogroup"
        aria-label="Hover tips detail level"
        className="inline-flex items-center gap-0.5 rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] p-0.5"
      >
        {HELP_TIP_MODES.map((opt) => {
          const active = mode === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              data-testid={`help-tip-mode-${opt.id}`}
              aria-checked={active}
              onClick={() => setMode(opt.id)}
              title={`${opt.label} — ${opt.description} (Shortcut: Alt+T)`}
              className={`whitespace-nowrap rounded-[4px] font-semibold transition-all ${
                isCompact
                  ? "min-h-[32px] px-2.5 text-[11px]"
                  : "h-7 px-2.5 text-[11px]"
              } ${
                active
                  ? "bg-[var(--ui-accent-vivid)] text-white shadow-[0_0_12px_var(--ui-accent-glow)]"
                  : "text-[var(--ui-ink-secondary)] hover:bg-[var(--ui-surface-subtle)] hover:text-[var(--ui-ink)]"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Clean workspace utility ribbon displaying the obvious 3-way Tips toggle bar
 * on pages that don't host the Studio DAW Mode Bar (Wizard, Voice Lab, Scripts, Vault).
 */
export function WorkspaceTipsBar({
  workspaceLabel,
  hint,
  className = "",
}: {
  workspaceLabel: string;
  hint?: string;
  className?: string;
}) {
  return (
    <div
      data-testid="workspace-tips-bar"
      className={`mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)]/80 bg-[var(--ui-surface)]/95 px-3.5 py-2 shadow-[var(--ui-shadow-card)] ${className}`}
    >
      <div className="flex min-w-0 items-center gap-2 text-xs">
        <span className="font-mono-tabular shrink-0 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ui-accent)]">
          {workspaceLabel}
        </span>
        {hint && (
          <span className="hidden truncate text-[11.5px] text-[var(--ui-ink-muted)] sm:inline">
            · {hint}
          </span>
        )}
      </div>

      <HelpTipModeToggle variant="bar" />
    </div>
  );
}
