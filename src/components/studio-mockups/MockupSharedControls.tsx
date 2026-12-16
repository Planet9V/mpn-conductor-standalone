"use client";

import React from "react";
import {
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  Columns3,
  LayoutGrid,
  List,
  Pause,
  Play,
  Search,
  Square,
} from "lucide-react";
import type {
  CardDensity,
  KanbanStageId,
  RegisterFilter,
  SortField,
  StudioSceneCard,
  ViewportPreset,
} from "@/lib/studio-mockup-data";

export function isCompactViewport(vp: ViewportPreset): boolean {
  return vp === "phone";
}

export function isMediumViewport(vp: ViewportPreset): boolean {
  return vp === "tablet";
}

/**
 * Clean, single-row responsive filter, sort, view density, and collapse bar.
 * Adapts smoothly across Phone (stacked compact controls), Tablet, and Desktop.
 */
export function StudioFilterToolbar(props: {
  viewport: ViewportPreset;
  query: string;
  onQueryChange: (q: string) => void;
  registerFilter: RegisterFilter;
  onRegisterChange: (r: RegisterFilter) => void;
  stageFilter?: "all" | KanbanStageId;
  onStageFilterChange?: (s: "all" | KanbanStageId) => void;
  sortField: SortField;
  onSortChange: (s: SortField) => void;
  viewMode: "kanban" | CardDensity;
  onViewModeChange: (v: "kanban" | CardDensity) => void;
  availableViews?: Array<"kanban" | CardDensity>;
  allCollapsed: boolean;
  onToggleCollapseAll: () => void;
  resultCount: number;
}) {
  const {
    viewport,
    query,
    onQueryChange,
    registerFilter,
    onRegisterChange,
    stageFilter,
    onStageFilterChange,
    sortField,
    onSortChange,
    viewMode,
    onViewModeChange,
    availableViews = ["kanban", "small", "large", "list"],
    allCollapsed,
    onToggleCollapseAll,
    resultCount,
  } = props;

  const isPhone = viewport === "phone";

  const viewLabels: Record<"kanban" | CardDensity, { label: string; icon: React.ReactNode }> = {
    kanban: { label: "Kanban", icon: <Columns3 className="h-3.5 w-3.5" /> },
    small: { label: "Small", icon: <LayoutGrid className="h-3.5 w-3.5" /> },
    large: { label: "Large", icon: <Square className="h-3.5 w-3.5" /> },
    list: { label: "List", icon: <List className="h-3.5 w-3.5" /> },
  };

  return (
    <div className="border-b border-[var(--ui-border)] bg-[var(--ui-surface)] px-4 py-3">
      <div
        className={`flex flex-wrap items-center gap-2.5 ${
          isPhone ? "flex-col items-stretch" : "justify-between"
        }`}
      >
        {/* Search + Filter Group */}
        <div
          className={`flex flex-wrap items-center gap-2 ${
            isPhone ? "w-full flex-col items-stretch" : "min-w-0 flex-1"
          }`}
        >
          <div className={`relative ${isPhone ? "w-full" : "w-56 max-w-full"}`}>
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ui-ink-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Filter scenes, cast, style..."
              aria-label="Filter studio cards"
              className="h-9 w-full rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] pl-8 pr-3 text-xs text-[var(--ui-ink)] placeholder:text-[var(--ui-ink-muted)] focus:border-[var(--ui-accent)] focus:outline-none"
            />
          </div>

          {/* Register Segmented Filter */}
          <div
            role="group"
            aria-label="Filter by Lacanian register"
            className="inline-flex items-center rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] p-0.5"
          >
            {(["all", "Real", "Symbolic", "Imaginary"] as const).map((reg) => {
              const active = registerFilter === reg;
              return (
                <button
                  key={reg}
                  type="button"
                  onClick={() => onRegisterChange(reg)}
                  className={`whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[var(--ui-surface)] text-[var(--ui-ink)] shadow-xs"
                      : "text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
                  }`}
                >
                  {reg === "all" ? "All" : reg}
                </button>
              );
            })}
          </div>

          {onStageFilterChange && stageFilter !== undefined && (
            <select
              value={stageFilter}
              onChange={(e) =>
                onStageFilterChange(e.target.value as "all" | KanbanStageId)
              }
              aria-label="Filter by workflow stage"
              className="h-9 rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 text-xs font-medium text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
            >
              <option value="all">All stages</option>
              <option value="script">Script & Cast</option>
              <option value="scored">Scored & Engraved</option>
              <option value="lyria">Lyria 3 & Voices</option>
              <option value="mastered">Ready to Export</option>
            </select>
          )}
        </div>

        {/* Sort + View Density + Collapse Group */}
        <div
          className={`flex flex-wrap items-center gap-2 ${
            isPhone ? "justify-between" : "shrink-0"
          }`}
        >
          <label className="inline-flex items-center gap-1.5 text-xs text-[var(--ui-ink-muted)]">
            <ArrowUpDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <select
              value={sortField}
              onChange={(e) => onSortChange(e.target.value as SortField)}
              aria-label="Sort studio cards"
              className="h-9 rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 text-xs font-medium text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
            >
              <option value="order">Scene Order</option>
              <option value="trauma">Trauma (High-Low)</option>
              <option value="tempo">Tempo (Fast-Slow)</option>
              <option value="title">Title (A-Z)</option>
            </select>
          </label>

          {/* View Mode / Card Size Switcher */}
          <div
            role="group"
            aria-label="Card layout and size"
            className="inline-flex items-center rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] p-0.5"
          >
            {availableViews.map((mode) => {
              const active = viewMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onViewModeChange(mode)}
                  className={`inline-flex items-center gap-1 whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                      : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                  }`}
                >
                  {viewLabels[mode].icon}
                  {!isPhone && <span>{viewLabels[mode].label}</span>}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleCollapseAll}
            className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 text-xs font-medium text-[var(--ui-ink-secondary)] transition-colors hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-ink)]"
          >
            {allCollapsed ? (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                <span>Expand All</span>
              </>
            ) : (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span>Collapse All</span>
              </>
            )}
          </button>

          {!isPhone && (
            <span className="font-mono-tabular pl-1 text-xs text-[var(--ui-ink-muted)]">
              {resultCount} {resultCount === 1 ? "item" : "items"}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Clean, lightweight engraved multi-stave preview canvas used across all 3 mockups
 * so the Conductor's musical score remains immediately legible without visual clutter.
 */
export function MiniScoreStage(props: {
  scene: StudioSceneCard;
  isPlaying: boolean;
  onTogglePlay: () => void;
  compact?: boolean;
}) {
  const { scene, isPlaying, onTogglePlay, compact = false } = props;

  // Deterministic note contour derived from scene trauma & tempo
  const noteYPositions = React.useMemo(() => {
    const seed = Math.round(scene.trauma * 100 + scene.tempo);
    return Array.from({ length: 12 }, (_, idx) => {
      const wave = Math.sin((idx + 1) * 0.72 + seed * 0.05);
      return Math.round(34 + wave * 14);
    });
  }, [scene.trauma, scene.tempo]);

  return (
    <div className="score-paper-stage border p-4 text-[#1d1d1f]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dfdfe5] pb-3">
        <div className="min-w-0">
          <div className="font-mono-tabular text-[11px] text-[#5c5c62]">
            {scene.act} · {scene.sceneNumber} · {scene.keySignature} ·{" "}
            {scene.timeSignature} · {scene.tempo} BPM
          </div>
          <h4 className="font-display truncate text-lg font-semibold text-[#1d1d1f]">
            {scene.title}
          </h4>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md bg-[#1d3557] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#142640]"
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                <span>Audition</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Crisp SVG Staff Lines */}
      <div className="mt-3 overflow-x-auto">
        <svg
          viewBox={`0 0 640 ${compact ? 74 : 112}`}
          className="w-full min-w-[340px]"
          role="img"
          aria-label={`Musical notation preview for ${scene.title}`}
        >
          {/* Treble Stave */}
          {[18, 26, 34, 42, 50].map((y) => (
            <line
              key={`t-${y}`}
              x1="12"
              y1={y}
              x2="628"
              y2={y}
              stroke="#c8cad2"
              strokeWidth="1"
            />
          ))}
          {/* Barlines */}
          {[12, 166, 320, 474, 628].map((x) => (
            <line
              key={`b-${x}`}
              x1={x}
              y1="18"
              x2={x}
              y2={compact ? 50 : 98}
              stroke="#8c909c"
              strokeWidth={x === 628 ? "2" : "1"}
            />
          ))}

          {/* Notes on Treble Stave */}
          {noteYPositions.map((ny, idx) => {
            const x = 44 + idx * 48;
            return (
              <g key={`n-${idx}`}>
                <ellipse
                  cx={x}
                  cy={ny}
                  rx="4.6"
                  ry="3.4"
                  transform={`rotate(-18 ${x} ${ny})`}
                  fill="#1d1d1f"
                />
                <line
                  x1={x + 4}
                  y1={ny}
                  x2={x + 4}
                  y2={ny - 20}
                  stroke="#1d1d1f"
                  strokeWidth="1.2"
                />
              </g>
            );
          })}

          {/* Bass Stave when not compact */}
          {!compact && (
            <>
              {[66, 74, 82, 90, 98].map((y) => (
                <line
                  key={`bs-${y}`}
                  x1="12"
                  y1={y}
                  x2="628"
                  y2={y}
                  stroke="#c8cad2"
                  strokeWidth="1"
                />
              ))}
              {[58, 212, 366, 520].map((x, idx) => (
                <ellipse
                  key={`bn-${idx}`}
                  cx={x}
                  cy={74 + (idx % 3) * 8}
                  rx="5.4"
                  ry="3.8"
                  fill="none"
                  stroke="#1d1d1f"
                  strokeWidth="1.5"
                />
              ))}
            </>
          )}

          {/* Subtle Playhead */}
          <line
            x1={isPlaying ? 268 : 44}
            y1="12"
            x2={isPlaying ? 268 : 44}
            y2={compact ? 56 : 104}
            stroke="#1d3557"
            strokeWidth="1.75"
            strokeDasharray={isPlaying ? undefined : "3 3"}
          />
        </svg>
      </div>

      {/* Unboxed Metadata Line (Zero Pills) */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5c5c62]">
        <span>
          {scene.cast.map((c) => `${c.name} (${c.instrument})`).join(" · ")}
        </span>
        <span className="font-mono-tabular">
          Trauma {scene.trauma.toFixed(2)} · Entropy {scene.entropy.toFixed(2)} ·{" "}
          {scene.hasLyriaAudio ? "Lyria 3 Saved" : "Lyria Pending"}
        </span>
      </div>
    </div>
  );
}

/**
 * Clean hover-over quick-inspect popover for any scene card.
 * Appears smoothly on hover or focus without crowding the resting card surface.
 */
export function SceneHoverPopover(props: {
  scene: StudioSceneCard;
  onSelect: () => void;
}) {
  const { scene, onSelect } = props;
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute left-0 right-0 top-full z-30 mt-1.5 hidden rounded-lg border border-[var(--ui-border-strong)] bg-[var(--ui-surface-elevated)] p-3.5 text-left shadow-xl group-hover/card:block group-focus-within/card:block"
    >
      <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[var(--ui-ink-muted)]">
        <span>Quick Inspect</span>
        <span className="font-mono-tabular">
          {scene.register} · {scene.durationSec}s
        </span>
      </div>
      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--ui-ink-body)]">
        &ldquo;{scene.excerpt}&rdquo;
      </p>
      <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-[var(--ui-border)] pt-2 font-mono-tabular text-[11px]">
        <div>
          <div className="text-[var(--ui-ink-muted)]">Real</div>
          <div className="font-semibold text-[var(--ui-ink)]">
            {Math.round(scene.rsi.real * 100)}%
          </div>
        </div>
        <div>
          <div className="text-[var(--ui-ink-muted)]">Symbolic</div>
          <div className="font-semibold text-[var(--ui-ink)]">
            {Math.round(scene.rsi.symbolic * 100)}%
          </div>
        </div>
        <div>
          <div className="text-[var(--ui-ink-muted)]">Imaginary</div>
          <div className="font-semibold text-[var(--ui-ink)]">
            {Math.round(scene.rsi.imaginary * 100)}%
          </div>
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between border-t border-[var(--ui-border)] pt-2 text-[11px] text-[var(--ui-ink-secondary)]">
        <span className="truncate">
          {scene.cast.map((c) => c.instrument).join(", ")}
        </span>
        <button
          type="button"
          onClick={onSelect}
          className="pointer-events-auto shrink-0 font-semibold text-[var(--ui-accent)] hover:underline"
        >
          Open Scene
        </button>
      </div>
    </div>
  );
}
