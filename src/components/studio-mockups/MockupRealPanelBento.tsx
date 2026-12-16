"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  GripVertical,
  Search,
} from "lucide-react";
import { reorderItems, type ViewportPreset } from "@/lib/studio-mockup-data";
import {
  PanelConductorScore,
  PanelProductionMixer,
  PanelPsychometricLab,
  PanelReviewExport,
  PanelSetupCast,
  type MockupStudioLiveState,
} from "./RealFidelityStudioPanels";

type BentoPanelId = "score" | "setup" | "production" | "psych" | "review";
type PanelWidthSize = "half" | "full";
type PresetId = "composing" | "mixing" | "psych_lab" | "everything";

interface BentoPanelDef {
  id: BentoPanelId;
  title: string;
  category: string;
  hoverSummary: string;
  defaultSize: PanelWidthSize;
}

const PANEL_DEFS: BentoPanelDef[] = [
  {
    id: "score",
    title: "Engraved Conductor Score",
    category: "Composition",
    hoverSummary:
      "Live multi-stave notation, Calculus Authority κ slider, audition transport, and MIDI/PDF score exports.",
    defaultSize: "full",
  },
  {
    id: "setup",
    title: "Setup, Cast & Script Libretto",
    category: "Composition",
    hoverSummary:
      "Genre style, language, key/meter, character instruments & voices, and live script editor.",
    defaultSize: "half",
  },
  {
    id: "production",
    title: "Lyria 3, Voices & Audio Mixer",
    category: "Audio",
    hoverSummary:
      "Lyria 3 Pro/Clip and Exact Score renderers, stem faders, mute/solo, voice ducking, and MP3/WAV exports.",
    defaultSize: "half",
  },
  {
    id: "psych",
    title: "Psychometric Lab & Perturbations",
    category: "Analysis",
    hoverSummary:
      "Live Perturbation Podium, Gottman Dyad Matrix, and Borromean RSI / Thom Cusp Dialectic Topology.",
    defaultSize: "half",
  },
  {
    id: "review",
    title: "Practicum, QA Jury, Continuity & Audit",
    category: "Review",
    hoverSummary:
      "Conservatory quality checks, Genre QA Jury, cross-scene continuity γ, and generation audit history.",
    defaultSize: "half",
  },
];

const WORKSPACE_PRESETS: Record<
  PresetId,
  {
    label: string;
    visible: BentoPanelId[];
    sizes: Record<BentoPanelId, PanelWidthSize>;
    collapsed: BentoPanelId[];
  }
> = {
  composing: {
    label: "Composing",
    visible: ["score", "setup", "production"],
    sizes: {
      score: "full",
      setup: "half",
      production: "half",
      psych: "half",
      review: "half",
    },
    collapsed: ["production"],
  },
  mixing: {
    label: "Audio Mixing",
    visible: ["production", "score", "review"],
    sizes: {
      production: "full",
      score: "half",
      review: "half",
      setup: "half",
      psych: "half",
    },
    collapsed: [],
  },
  psych_lab: {
    label: "Psychometric Lab",
    visible: ["psych", "score", "setup"],
    sizes: {
      psych: "full",
      score: "half",
      setup: "half",
      production: "half",
      review: "half",
    },
    collapsed: [],
  },
  everything: {
    label: "All Panels",
    visible: ["score", "setup", "production", "psych", "review"],
    sizes: {
      score: "full",
      setup: "half",
      production: "half",
      psych: "half",
      review: "half",
    },
    collapsed: ["psych", "review"],
  },
};

export function MockupRealPanelBento(props: {
  playTitle: string;
  state: MockupStudioLiveState;
  viewport: ViewportPreset;
}) {
  const { playTitle, state, viewport } = props;
  const [activePreset, setActivePreset] = useState<PresetId>("composing");
  const [order, setOrder] = useState<BentoPanelId[]>([
    "score",
    "setup",
    "production",
    "psych",
    "review",
  ]);
  const [hiddenPanels, setHiddenPanels] = useState<Record<BentoPanelId, boolean>>({
    score: false,
    setup: false,
    production: false,
    psych: true,
    review: true,
  });
  const [sizes, setSizes] = useState<Record<BentoPanelId, PanelWidthSize>>(
    WORKSPACE_PRESETS.composing.sizes
  );
  const [collapsed, setCollapsed] = useState<Record<BentoPanelId, boolean>>({
    score: false,
    setup: false,
    production: true,
    psych: false,
    review: false,
  });
  const [query, setQuery] = useState("");
  const [draggedId, setDraggedId] = useState<BentoPanelId | null>(null);

  const isPhone = viewport === "phone";
  const isTablet = viewport === "tablet";

  const applyPreset = (presetId: PresetId) => {
    const p = WORKSPACE_PRESETS[presetId];
    setActivePreset(presetId);
    setOrder([
      ...p.visible,
      ...PANEL_DEFS.map((d) => d.id).filter((id) => !p.visible.includes(id)),
    ]);
    setHiddenPanels({
      score: !p.visible.includes("score"),
      setup: !p.visible.includes("setup"),
      production: !p.visible.includes("production"),
      psych: !p.visible.includes("psych"),
      review: !p.visible.includes("review"),
    });
    setSizes(p.sizes);
    setCollapsed({
      score: p.collapsed.includes("score"),
      setup: p.collapsed.includes("setup"),
      production: p.collapsed.includes("production"),
      psych: p.collapsed.includes("psych"),
      review: p.collapsed.includes("review"),
    });
  };

  const visibleOrderedPanels = useMemo(() => {
    const q = query.trim().toLowerCase();
    return order
      .map((id) => PANEL_DEFS.find((d) => d.id === id)!)
      .filter((def) => {
        if (hiddenPanels[def.id]) return false;
        if (!q) return true;
        return (
          def.title.toLowerCase().includes(q) ||
          def.category.toLowerCase().includes(q) ||
          def.hoverSummary.toLowerCase().includes(q)
        );
      });
  }, [order, hiddenPanels, query]);

  const allCollapsed =
    visibleOrderedPanels.length > 0 &&
    visibleOrderedPanels.every((p) => collapsed[p.id]);

  const toggleCollapseAll = () => {
    const nextVal = !allCollapsed;
    setCollapsed({
      score: nextVal,
      setup: nextVal,
      production: nextVal,
      psych: nextVal,
      review: nextVal,
    });
  };

  const nudgePanel = (id: BentoPanelId, delta: -1 | 1) => {
    setOrder((prev) => {
      const idx = prev.indexOf(id);
      const nextIdx = idx + delta;
      if (idx === -1 || nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, moved);
      return copy;
    });
  };

  const handleDropPanel = (targetId: BentoPanelId) => {
    if (!draggedId || draggedId === targetId) return;
    setOrder((prev) => {
      const wrapped = prev.map((id) => ({ id }));
      return reorderItems(wrapped, draggedId, targetId).map((x) => x.id);
    });
    setDraggedId(null);
  };

  const renderPanelContent = (id: BentoPanelId, compact: boolean) => {
    if (id === "score") {
      return (
        <PanelConductorScore state={state} viewport={viewport} compact={compact} />
      );
    }
    if (id === "setup") {
      return <PanelSetupCast state={state} viewport={viewport} compact={compact} />;
    }
    if (id === "production") {
      return (
        <PanelProductionMixer
          state={state}
          viewport={viewport}
          compact={compact}
        />
      );
    }
    if (id === "psych") {
      return <PanelPsychometricLab state={state} viewport={viewport} />;
    }
    return <PanelReviewExport state={state} viewport={viewport} />;
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-bg)]">
      {/* Top Bar: Workspace Presets + Panel Filter & Visibility Toggles */}
      <div className="space-y-3 border-b border-[var(--ui-border)] bg-[var(--ui-surface)] px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
              Real-Panel Bento Canvas · Drag, Resize & Save Presets
            </div>
            <h3 className="font-display truncate text-xl font-semibold text-[var(--ui-ink)]">
              {playTitle}
            </h3>
          </div>

          {/* Preset Switcher */}
          <div
            role="group"
            aria-label="Workspace presets"
            className="inline-flex flex-wrap items-center gap-1 rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] p-0.5"
          >
            {(Object.keys(WORKSPACE_PRESETS) as PresetId[]).map((pid) => (
              <button
                key={pid}
                type="button"
                onClick={() => applyPreset(pid)}
                className={`whitespace-nowrap rounded px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  activePreset === pid
                    ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                    : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                }`}
              >
                {WORKSPACE_PRESETS[pid].label}
              </button>
            ))}
          </div>
        </div>

        {/* Panel Filter + Show/Hide Toggles + Collapse All */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--ui-border)] pt-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="relative w-44">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ui-ink-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter panels..."
                aria-label="Filter Studio panels"
                className="h-8 w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] pl-8 pr-2 text-xs text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
              />
            </div>

            {PANEL_DEFS.map((def) => {
              const visible = !hiddenPanels[def.id];
              return (
                <button
                  key={def.id}
                  type="button"
                  onClick={() =>
                    setHiddenPanels((prev) => ({
                      ...prev,
                      [def.id]: !prev[def.id],
                    }))
                  }
                  className={`inline-flex h-8 items-center gap-1 whitespace-nowrap rounded border px-2 text-xs font-medium transition-colors ${
                    visible
                      ? "border-[var(--ui-accent)]/50 bg-[var(--ui-accent-soft)] text-[var(--ui-ink)]"
                      : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
                  }`}
                >
                  {visible ? (
                    <Eye className="h-3 w-3" />
                  ) : (
                    <EyeOff className="h-3 w-3" />
                  )}
                  <span>{def.title.split(",")[0]}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={toggleCollapseAll}
            className="h-8 shrink-0 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 text-xs font-medium text-[var(--ui-ink-secondary)] hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-ink)]"
          >
            {allCollapsed ? "Expand All" : "Collapse All"}
          </button>
        </div>
      </div>

      {/* Draggable, Resizable Real-Panel Bento Grid */}
      <div className="p-4">
        <div
          className={`grid gap-4 ${
            isPhone || isTablet ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-12"
          }`}
        >
          {visibleOrderedPanels.map((def, idx) => {
            const isCollapsed = collapsed[def.id];
            const size = sizes[def.id];
            const spanClass =
              isPhone || isTablet
                ? ""
                : size === "full"
                ? "lg:col-span-12"
                : "lg:col-span-6";

            return (
              <section
                key={def.id}
                draggable
                onDragStart={() => setDraggedId(def.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropPanel(def.id);
                }}
                onDragEnd={() => setDraggedId(null)}
                className={`group/panel relative rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] transition-colors hover:border-[var(--ui-border-strong)] ${
                  draggedId === def.id ? "opacity-55" : ""
                } ${spanClass}`}
              >
                {/* Panel Chrome Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ui-border)] px-3.5 py-2.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <GripVertical
                      className="h-4 w-4 shrink-0 cursor-grab text-[var(--ui-ink-muted)]"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <span className="font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                        {def.category}
                      </span>
                      <h4 className="truncate text-sm font-semibold text-[var(--ui-ink)]">
                        {def.title}
                      </h4>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {!isPhone && !isTablet && (
                      <div className="mr-1 inline-flex rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-0.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() =>
                            setSizes((p) => ({ ...p, [def.id]: "half" }))
                          }
                          className={`rounded px-2 py-0.5 font-medium ${
                            size === "half"
                              ? "bg-[var(--ui-surface)] text-[var(--ui-ink)] shadow-xs"
                              : "text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
                          }`}
                        >
                          Half
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSizes((p) => ({ ...p, [def.id]: "full" }))
                          }
                          className={`rounded px-2 py-0.5 font-medium ${
                            size === "full"
                              ? "bg-[var(--ui-surface)] text-[var(--ui-ink)] shadow-xs"
                              : "text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
                          }`}
                        >
                          Full
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => nudgePanel(def.id, -1)}
                      aria-label={`Move ${def.title} earlier`}
                      className="flex h-7 w-7 items-center justify-center rounded text-[var(--ui-ink-muted)] hover:bg-[var(--ui-surface-subtle)] hover:text-[var(--ui-ink)] disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === visibleOrderedPanels.length - 1}
                      onClick={() => nudgePanel(def.id, 1)}
                      aria-label={`Move ${def.title} later`}
                      className="flex h-7 w-7 items-center justify-center rounded text-[var(--ui-ink-muted)] hover:bg-[var(--ui-surface-subtle)] hover:text-[var(--ui-ink)] disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsed((p) => ({ ...p, [def.id]: !p[def.id] }))
                      }
                      aria-label={
                        isCollapsed
                          ? `Expand ${def.title}`
                          : `Collapse ${def.title}`
                      }
                      className="flex h-7 w-7 items-center justify-center rounded text-[var(--ui-ink-muted)] hover:bg-[var(--ui-surface-subtle)] hover:text-[var(--ui-ink)]"
                    >
                      {isCollapsed ? (
                        <ChevronRight className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Hover Summary Popover when Panel is Collapsed */}
                {isCollapsed && !isPhone && (
                  <div
                    role="tooltip"
                    className="pointer-events-none absolute left-4 right-4 top-full z-30 mt-1 hidden rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-surface-elevated)] p-3 text-xs text-[var(--ui-ink-body)] shadow-xl group-hover/panel:block"
                  >
                    {def.hoverSummary}
                  </div>
                )}

                {!isCollapsed && (
                  <div className="p-4">
                    {renderPanelContent(def.id, size === "half")}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
