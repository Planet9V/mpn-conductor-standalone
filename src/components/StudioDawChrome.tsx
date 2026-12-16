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
  Music,
  Pause,
  Play,
  SlidersHorizontal,
  Square,
  X,
} from "lucide-react";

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
  icon: React.ReactNode;
}

const DAW_MODES: DawModeMeta[] = [
  {
    id: "compose",
    label: "Compose",
    shortLabel: "Compose",
    summary: "Genre, Cast, Voices, Scene Libretto & Live Engraved Score",
    icon: <Music className="h-3.5 w-3.5 shrink-0" />,
  },
  {
    id: "produce",
    label: "Produce",
    shortLabel: "Produce",
    summary: "Lyria 3 AI Orchestra, Dramatic Voices, Audio Mixer & Downloads",
    icon: <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />,
  },
  {
    id: "analyze",
    label: "Analyze",
    shortLabel: "Analyze",
    summary:
      "Live Perturbation Podium, Gottman Dyad Matrix & P57 Dialectic Topology",
    icon: <Activity className="h-3.5 w-3.5 shrink-0" />,
  },
  {
    id: "review",
    label: "Review & Export",
    shortLabel: "Review",
    summary:
      "Practicum Quality, 17-Genre QA Jury, Master Timeline & Audit Log",
    icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />,
  },
  {
    id: "all",
    label: "All Panels",
    shortLabel: "All",
    summary: "Full expanded workspace showing all Studio sections together",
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
  } = props;

  const activeMeta = DAW_MODES.find((m) => m.id === mode) ?? DAW_MODES[0];
  const supportsScoreSplit =
    mode === "produce" || mode === "analyze" || mode === "review";

  return (
    <div
      data-testid="studio-daw-mode-bar"
      className="rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3.5 py-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Focused DAW Mode Tabs */}
        <div
          role="tablist"
          aria-label="Studio workspace modes"
          className="touch-scroll-x flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0"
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
              <button
                key={m.id}
                type="button"
                role="tab"
                data-testid={`daw-mode-${m.id}`}
                aria-selected={active}
                onClick={() => onSelectMode(m.id)}
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-3 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                    : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-secondary)] hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-ink)]"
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
            );
          })}
        </div>

        {/* Right Utility Controls: Live Render Indicator + Desktop Score Split Toggle */}
        <div className="flex shrink-0 items-center gap-2">
          {isGenerating && mode !== "produce" && mode !== "all" && (
            <button
              type="button"
              onClick={onJumpToProduction}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] px-3 font-mono-tabular text-xs font-semibold text-[var(--ui-accent)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)]"
            >
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>
                Rendering {generationProgressPct}% · View
              </span>
            </button>
          )}

          {supportsScoreSplit && (
            <button
              type="button"
              data-testid="toggle-score-split"
              onClick={onTogglePinScoreSplit}
              title="Keep the live Engraved Score pinned side-by-side on wide screens"
              className={`hidden h-9 items-center gap-1.5 whitespace-nowrap rounded-md border px-3 text-xs font-medium transition-colors lg:inline-flex ${
                pinScoreSplit
                  ? "border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent)]"
                  : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-secondary)] hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-ink)]"
              }`}
            >
              {pinScoreSplit ? (
                <Columns2 className="h-3.5 w-3.5" />
              ) : (
                <LayoutPanelTop className="h-3.5 w-3.5" />
              )}
              <span>{pinScoreSplit ? "Score Split: On" : "Pin Score Split"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Quiet Unboxed Mode Context & Metadata Line */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ui-border)]/70 pt-2 text-[11px] text-[var(--ui-ink-muted)]">
        <span className="truncate">
          {isGenerating && generationLabel ? generationLabel : activeMeta.summary}
        </span>
        <span className="font-mono-tabular shrink-0">
          {sceneCount} {sceneCount === 1 ? "scene" : "scenes"} ·{" "}
          {hasLyriaAudio ? "Lyria 3 saved" : "Exact score ready"}
        </span>
      </div>
    </div>
  );
}

export function StudioPersistentTransportBar(props: {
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
      className="fixed inset-x-0 bottom-[calc(3.35rem+env(safe-area-inset-bottom))] z-30 border-t border-[var(--ui-border-strong)] bg-[var(--ui-surface)]/95 backdrop-blur-md md:bottom-0"
    >
      <div className="mx-auto flex max-w-[1680px] items-center justify-between gap-2 px-3 py-2 sm:px-6 lg:px-8">
        {/* Left: Transport Controls + Active Scene Switcher */}
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? "Pause Studio playback" : "Play active scene"}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] transition-colors hover:bg-[var(--ui-accent-hover)]"
          >
            {isPlaying ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="ml-0.5 h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onStop}
            aria-label="Stop playback and rewind"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-secondary)] transition-colors hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-ink)]"
          >
            <Square className="h-3.5 w-3.5" />
          </button>

          <span className="font-mono-tabular hidden shrink-0 text-xs font-medium text-[var(--ui-ink)] sm:inline">
            {elapsedClock}
            {durationClock ? ` / ${durationClock}` : ""}
          </span>

          {scenes.length > 0 && (
            <select
              aria-label="Transport scene selector"
              value={activeSceneIndex}
              onChange={(e) => onSelectScene(Number(e.target.value))}
              className="h-9 min-w-0 max-w-[180px] flex-1 truncate rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 text-xs font-medium text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none sm:max-w-[260px]"
            >
              {scenes.map((sc, idx) => (
                <option key={sc.id} value={idx}>
                  {sc.act}, {sc.sceneNumber}: {sc.title}
                </option>
              ))}
            </select>
          )}

          {/* Quiet Tabular Musical Telemetry (Desktop) */}
          <span className="font-mono-tabular hidden truncate text-xs text-[var(--ui-ink-muted)] xl:inline">
            {keyLabel} · {timeSignature} · {tempo} BPM · κ {calculusAuthorityPct}%
            · {audioSourceLabel}
          </span>
        </div>

        {/* Right: Quick Score Popout + Render / Cancel Action */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenScorePopout}
            title="Open full-screen Engraved Score"
            className="hidden h-9 items-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 text-xs font-medium text-[var(--ui-ink-secondary)] transition-colors hover:border-[var(--ui-accent)] hover:text-[var(--ui-ink)] sm:inline-flex"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Full Score</span>
          </button>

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
            <button
              type="button"
              onClick={onQuickRenderSuite}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md bg-[var(--ui-inverse-bg)] px-3 text-xs font-semibold text-[var(--ui-inverse-ink)] transition-colors hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)]"
            >
              <Music className="h-3.5 w-3.5" />
              <span>Render Suite</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
