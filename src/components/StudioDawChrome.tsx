"use client";

import React from "react";
import {
  Activity,
  CheckCircle2,
  Columns2,
  LayoutGrid,
  LayoutPanelTop,
  Loader2,
  Maximize2,
  Minimize2,
  Music,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  SlidersHorizontal,
  Square,
  X,
} from "lucide-react";

import { HelpTip, HelpTipModeToggle } from "@/components/HelpTip";
import type { HelpTipId } from "@/lib/help-tips-registry";

export type StudioDawMode =
  | "compose"
  | "produce"
  | "analyze"
  | "review"
  | "all";

interface DawModeMeta {
  id: StudioDawMode;
  label: string;
  shortLabel: string;
  summary: string;
  tipId: HelpTipId;
  icon: React.ReactNode;
}

const DAW_MODES: DawModeMeta[] = [
  {
    id: "compose",
    label: "Compose",
    shortLabel: "Compose",
    summary: "Genre, Cast, Voices, Scene Libretto & Live Engraved Score",
    tipId: "studio.mode.compose",
    icon: <Music className="h-3.5 w-3.5 shrink-0" />,
  },
  {
    id: "produce",
    label: "Produce",
    shortLabel: "Produce",
    summary: "Lyria 3 AI Orchestra, Dramatic Voices, Audio Mixer & Downloads",
    tipId: "studio.mode.produce",
    icon: <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />,
  },
  {
    id: "analyze",
    label: "Analyze",
    shortLabel: "Analyze",
    summary:
      "Live Perturbation Podium, Gottman Dyad Matrix & P57 Dialectic Topology",
    tipId: "studio.mode.analyze",
    icon: <Activity className="h-3.5 w-3.5 shrink-0" />,
  },
  {
    id: "review",
    label: "Review & Export",
    shortLabel: "Review",
    summary:
      "Practicum Quality, 17-Genre QA Jury, Master Timeline & Audit Log",
    tipId: "studio.mode.review",
    icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />,
  },
  {
    id: "all",
    label: "All Panels",
    shortLabel: "All",
    summary: "Full expanded workspace showing all Studio sections together",
    tipId: "studio.mode.all",
    icon: <LayoutGrid className="h-3.5 w-3.5 shrink-0" />,
  },
];

export function StudioDawModeBar(props: {
  mode: StudioDawMode;
  onSelectMode: (mode: StudioDawMode) => void;
  pinScoreSplit: boolean;
  onTogglePinScoreSplit: () => void;
  isGenerating: boolean;
  generationProgressPct: number;
  generationLabel: string;
  onJumpToProduction: () => void;
  perturbationCount: number;
  auditCount: number;
  sceneCount: number;
  hasLyriaAudio: boolean;
  leftDrawerOpen?: boolean;
  rightDrawerOpen?: boolean;
  isScoreFocused?: boolean;
  onToggleLeftDrawer?: () => void;
  onToggleRightDrawer?: () => void;
  onToggleFocusScore?: () => void;
  barCount?: number;
  keyModeLabel?: string;
  onOpenShortcuts?: () => void;
}) {
  const {
    mode,
    onSelectMode,
    pinScoreSplit,
    onTogglePinScoreSplit,
    isGenerating,
    generationProgressPct,
    generationLabel,
    onJumpToProduction,
    perturbationCount,
    auditCount,
    sceneCount,
    hasLyriaAudio,
    leftDrawerOpen,
    rightDrawerOpen,
    isScoreFocused,
    onToggleLeftDrawer,
    onToggleRightDrawer,
    onToggleFocusScore,
    barCount,
    keyModeLabel,
    onOpenShortcuts,
  } = props;

  const hasDrawerControls = Boolean(
    onToggleLeftDrawer && onToggleRightDrawer && onToggleFocusScore
  );

  const activeMeta = DAW_MODES.find((m) => m.id === mode) ?? DAW_MODES[0];
  const supportsScoreSplit =
    mode === "produce" || mode === "analyze" || mode === "review";

  return (
    <div
      data-testid="studio-daw-mode-bar"
      className="amorphic-surface rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)]/80 px-3.5 py-2.5 shadow-[var(--ui-shadow-card)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Focused Segmented DAW Mode Tabs (matching Platform Operations segmented tray) */}
        <div
          role="tablist"
          aria-label="Studio workspace modes"
          className="touch-scroll-x inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-[var(--ui-border-strong)]/75 bg-[var(--ui-bg)]/85 p-1"
        >
          {DAW_MODES.map((m) => {
            const active = mode === m.id;
            const countHint =
              m.id === "analyze" && perturbationCount > 0
                ? ` (${perturbationCount})`
                : m.id === "review" && auditCount > 0
                ? ` (${auditCount})`
                : "";

            return (
              <HelpTip key={m.id} id={m.tipId}>
                <button
                  type="button"
                  role="tab"
                  data-testid={`daw-mode-${m.id}`}
                  aria-selected={active}
                  onClick={() => onSelectMode(m.id)}
                  className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-xs font-semibold transition-all ${
                    active
                      ? "bg-[var(--ui-accent-vivid)] text-white shadow-[0_0_16px_var(--ui-accent-glow)]"
                      : "text-[var(--ui-ink-secondary)] hover:bg-[var(--ui-surface-subtle)] hover:text-[var(--ui-ink)]"
                  }`}
                >
                  {m.icon}
                  <span className="hidden sm:inline">
                    {m.label}
                    {countHint}
                  </span>
                  <span className="sm:hidden">
                    {m.shortLabel}
                    {countHint}
                  </span>
                </button>
              </HelpTip>
            );
          })}
        </div>

        {/* Right Utility Controls: Obvious 3-Way Tips Bar + Live Render Indicator + Score Split */}
        <div className="flex flex-wrap items-center gap-2">
          {isGenerating && mode !== "produce" && mode !== "all" && (
            <button
              type="button"
              onClick={onJumpToProduction}
              className="btn-sheen inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--ui-accent-vivid)] bg-[var(--ui-accent-soft)] px-3 font-mono-tabular text-xs font-semibold text-[var(--ui-accent-vivid)] hover:bg-[var(--ui-accent-vivid)] hover:text-white"
            >
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>
                Rendering {generationProgressPct}% · View
              </span>
            </button>
          )}

          {supportsScoreSplit && (
            <HelpTip id="studio.scoreSplit">
              <button
                type="button"
                data-testid="toggle-score-split"
                onClick={onTogglePinScoreSplit}
                className={`glow-outline-hover hidden h-8 items-center gap-1.5 whitespace-nowrap rounded-md border px-3 text-xs font-medium transition-all lg:inline-flex ${
                  pinScoreSplit
                    ? "border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent)]"
                    : "border-[var(--ui-border-strong)] bg-[var(--ui-surface)] text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                }`}
              >
                {pinScoreSplit ? (
                  <Columns2 className="h-3.5 w-3.5" />
                ) : (
                  <LayoutPanelTop className="h-3.5 w-3.5" />
                )}
                <span>{pinScoreSplit ? "Score Split: On" : "Pin Score Split"}</span>
              </button>
            </HelpTip>
          )}

          <div className="hidden h-5 w-px bg-[var(--ui-border)] sm:block" aria-hidden="true" />
          <HelpTipModeToggle variant="bar" />
        </div>
      </div>

      {/* Unified Context, Drawer Controls & Shortcut Row */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ui-border)]/70 pt-2 text-[11px] text-[var(--ui-ink-muted)]">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {hasDrawerControls && (
            <div className="hidden items-center gap-1.5 lg:flex">
              <button
                type="button"
                onClick={onToggleLeftDrawer}
                aria-expanded={leftDrawerOpen}
                className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 text-[11px] font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
              >
                {leftDrawerOpen ? (
                  <PanelLeftClose className="h-3 w-3 text-[var(--ui-ink-secondary)]" />
                ) : (
                  <PanelLeftOpen className="h-3 w-3 text-[var(--ui-accent)]" />
                )}
                <span>{leftDrawerOpen ? "Hide Setup" : "Setup"}</span>
              </button>

              <button
                type="button"
                onClick={onToggleRightDrawer}
                aria-expanded={rightDrawerOpen}
                className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 text-[11px] font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
              >
                {rightDrawerOpen ? (
                  <PanelRightClose className="h-3 w-3 text-[var(--ui-ink-secondary)]" />
                ) : (
                  <PanelRightOpen className="h-3 w-3 text-[var(--ui-accent)]" />
                )}
                <span>{rightDrawerOpen ? "Hide Inspector" : "Inspector"}</span>
              </button>

              <button
                type="button"
                onClick={onToggleFocusScore}
                className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 text-[11px] font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
              >
                {isScoreFocused ? (
                  <Minimize2 className="h-3 w-3 text-[var(--ui-accent)]" />
                ) : (
                  <Maximize2 className="h-3 w-3 text-[var(--ui-ink-secondary)]" />
                )}
                <span>{isScoreFocused ? "Restore Drawers" : "Focus Score"}</span>
              </button>

              <span className="mx-1 h-4 w-px bg-[var(--ui-border)]" aria-hidden="true" />
            </div>
          )}
          <span className="truncate">
            {isGenerating && generationLabel ? generationLabel : activeMeta.summary}
          </span>
        </div>

        <span className="font-mono-tabular shrink-0 text-[var(--ui-ink-secondary)]">
          {barCount ? `${barCount} bars` : ""}
          {keyModeLabel ? ` · ${keyModeLabel}` : ""}
          {barCount || keyModeLabel ? " · " : ""}
          {sceneCount} {sceneCount === 1 ? "scene" : "scenes"} ·{" "}
          {hasLyriaAudio ? "Lyria 3 saved" : "Score ready"}
          {onOpenShortcuts ? (
            <button
              type="button"
              onClick={onOpenShortcuts}
              className="hidden lg:inline ml-1.5 text-[var(--ui-ink-muted)] hover:text-[var(--ui-accent)] hover:underline"
            >
              · Keys (?)
            </button>
          ) : (
            <span className="hidden lg:inline text-[var(--ui-ink-muted)]">
              {" "}· Space: Play/Pause
            </span>
          )}
        </span>
      </div>
    </div>
  );
}

export const StudioPersistentTransportBar = React.memo(
  function StudioPersistentTransportBar(props: {
    isPlaying: boolean;
    onTogglePlay: () => void;
    onStop: () => void;
    elapsedClock: string;
    durationClock: string | null;
    scenes: Array<{ id: string; act: string; sceneNumber: string; title: string }>;
    activeSceneIndex: number;
    onSelectScene: (idx: number) => void;
    keyLabel: string;
    timeSignature: string;
    tempo: number;
    calculusAuthorityPct: number;
    audioSourceLabel: string;
    isGenerating: boolean;
    generationProgressPct: number;
    onQuickRenderSuite: () => void;
    onCancelRender: () => void;
    onOpenScorePopout: () => void;
  }) {
  const {
    isPlaying,
    onTogglePlay,
    onStop,
    elapsedClock,
    durationClock,
    scenes,
    activeSceneIndex,
    onSelectScene,
    keyLabel,
    timeSignature,
    tempo,
    calculusAuthorityPct,
    audioSourceLabel,
    isGenerating,
    generationProgressPct,
    onQuickRenderSuite,
    onCancelRender,
    onOpenScorePopout,
  } = props;

  return (
    <div
      data-testid="studio-persistent-transport"
      role="region"
      aria-label="Persistent Studio Transport"
      className="fixed inset-x-0 bottom-[calc(3.35rem+env(safe-area-inset-bottom))] z-30 border-t border-[var(--ui-border-strong)]/80 bg-[var(--ui-surface-glass-scrolled)] shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.35)] backdrop-blur-xl md:bottom-0"
    >
      <div className="mx-auto flex max-w-[1680px] items-center justify-between gap-2 py-2 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] lg:pl-[max(2rem,env(safe-area-inset-left))] lg:pr-[max(2rem,env(safe-area-inset-right))]">
        {/* Left: Transport Controls + Active Scene Switcher */}
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <HelpTip id="studio.transport.play" side="top">
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? "Pause Studio playback" : "Play active scene"}
              className="btn-sheen inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--ui-accent-vivid)] text-white shadow-[0_0_14px_var(--ui-accent-glow)] transition-all hover:bg-[var(--ui-accent-hover)]"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="ml-0.5 h-4 w-4" />
              )}
            </button>
          </HelpTip>

          <HelpTip id="studio.transport.stop" side="top">
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop playback and rewind"
              className="glow-outline-hover inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
            >
              <Square className="h-3.5 w-3.5" />
            </button>
          </HelpTip>

          <span className="font-mono-tabular hidden shrink-0 text-xs font-medium text-[var(--ui-ink)] sm:inline">
            {elapsedClock}
            {durationClock ? ` / ${durationClock}` : ""}
          </span>

          {scenes.length > 0 && (
            <HelpTip id="studio.transport.scene" side="top" className="min-w-0 flex-1 max-w-[180px] sm:max-w-[260px]">
              <select
                aria-label="Transport scene selector"
                value={activeSceneIndex}
                onChange={(e) => onSelectScene(Number(e.target.value))}
                className="h-9 w-full min-w-0 truncate rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2.5 text-xs font-medium text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
              >
                {scenes.map((sc, idx) => (
                  <option key={sc.id} value={idx}>
                    {sc.act}, {sc.sceneNumber}: {sc.title}
                  </option>
                ))}
              </select>
            </HelpTip>
          )}

          {/* Quiet Tabular Musical Telemetry (Desktop) */}
          <span className="font-mono-tabular hidden truncate text-xs text-[var(--ui-ink-muted)] xl:inline">
            {keyLabel} · {timeSignature} · {tempo} BPM · κ {calculusAuthorityPct}%
            · {audioSourceLabel}
          </span>
        </div>

        {/* Right: Quick Score Popout + Render / Cancel Action */}
        <div className="flex shrink-0 items-center gap-2">
          <HelpTip id="studio.transport.fullScore" side="top">
            <button
              type="button"
              onClick={onOpenScorePopout}
              className="glow-outline-hover hidden h-9 items-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2.5 text-xs font-medium text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)] sm:inline-flex"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Full Score</span>
            </button>
          </HelpTip>

          {isGenerating ? (
            <button
              type="button"
              onClick={onCancelRender}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md border border-red-500/40 bg-red-500/10 px-3 font-mono-tabular text-xs font-semibold text-red-700 hover:bg-red-500/20 dark:text-red-300"
            >
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>{generationProgressPct}%</span>
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <HelpTip id="studio.transport.renderSuite" side="top">
              <button
                type="button"
                onClick={onQuickRenderSuite}
                className="btn-sheen inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md bg-[var(--ui-inverse-bg)] px-3.5 text-xs font-semibold text-[var(--ui-inverse-ink)] hover:bg-[var(--ui-accent-vivid)] hover:text-white"
              >
                <Music className="h-3.5 w-3.5" />
                <span>Render Suite</span>
              </button>
            </HelpTip>
          )}
        </div>
      </div>
    </div>
  );
});
