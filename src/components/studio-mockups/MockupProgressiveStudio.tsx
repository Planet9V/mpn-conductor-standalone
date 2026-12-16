"use client";

import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Focus,
  GripVertical,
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

type StudioSectionId = "setup" | "production" | "score" | "psych" | "review";

interface StudioSectionDef {
  id: StudioSectionId;
  num: string;
  title: string;
  collapsedSummary: (s: MockupStudioLiveState) => string;
}

const STUDIO_SECTIONS: StudioSectionDef[] = [
  {
    id: "setup",
    num: "01",
    title: "Setup, Cast & Scene Libretto",
    collapsedSummary: (s) =>
      `${s.genreStyle} · ${s.keyRoot} · ${s.activeScene.cast.length} cast roles`,
  },
  {
    id: "production",
    num: "02",
    title: "Production Suite, Lyria 3 & Audio Mixer",
    collapsedSummary: (s) =>
      `${s.lyriaEngine === "score_exact" ? "Exact Score" : "Lyria 3"} · ${
        s.activeScene.hasLyriaAudio ? "Master Saved" : "Ready to Render"
      }`,
  },
  {
    id: "score",
    num: "03",
    title: "Engraved Conductor Score",
    collapsedSummary: (s) =>
      `${s.activeScene.title} · ${s.timeSig} · κ ${Math.round(
        s.calculusAuthority * 100
      )}%`,
  },
  {
    id: "psych",
    num: "04",
    title: "Psychometric Lab (Perturbations, Gottman & Topology)",
    collapsedSummary: (s) =>
      `Trauma ${s.activeScene.trauma.toFixed(
        2
      )} · Entropy ${s.activeScene.entropy.toFixed(2)} · ${
        s.activeScene.register
      } Register`,
  },
  {
    id: "review",
    num: "05",
    title: "Conservatory Review (Practicum, QA Jury, Continuity & Audit)",
    collapsedSummary: (s) =>
      `γ ${s.continuityGamma.toFixed(2)} · ${s.scenes.length} scenes in continuity chain`,
  },
];

export function MockupProgressiveStudio(props: {
  playTitle: string;
  state: MockupStudioLiveState;
  viewport: ViewportPreset;
}) {
  const { playTitle, state, viewport } = props;
  const [sectionOrder, setSectionOrder] = useState<StudioSectionId[]>([
    "score",
    "production",
    "setup",
    "psych",
    "review",
  ]);
  const [focusOneMode, setFocusOneMode] = useState(true);
  const [openMap, setOpenMap] = useState<Record<StudioSectionId, boolean>>({
    score: true,
    production: false,
    setup: false,
    psych: false,
    review: false,
  });
  const [draggedId, setDraggedId] = useState<StudioSectionId | null>(null);

  const isPhone = viewport === "phone";

  const toggleSection = (id: StudioSectionId) => {
    setOpenMap((prev) => {
      const willOpen = !prev[id];
      if (focusOneMode && willOpen) {
        return {
          setup: id === "setup",
          production: id === "production",
          score: id === "score",
          psych: id === "psych",
          review: id === "review",
        };
      }
      return { ...prev, [id]: willOpen };
    });
  };

  const jumpToSection = (id: StudioSectionId) => {
    if (focusOneMode) {
      setOpenMap({
        setup: id === "setup",
        production: id === "production",
        score: id === "score",
        psych: id === "psych",
        review: id === "review",
      });
    } else {
      setOpenMap((prev) => ({ ...prev, [id]: true }));
    }
  };

  const expandAll = () => {
    setFocusOneMode(false);
    setOpenMap({
      setup: true,
      production: true,
      score: true,
      psych: true,
      review: true,
    });
  };

  const collapseAll = () => {
    setOpenMap({
      setup: false,
      production: false,
      score: false,
      psych: false,
      review: false,
    });
  };

  const nudgeSection = (id: StudioSectionId, delta: -1 | 1) => {
    setSectionOrder((prev) => {
      const idx = prev.indexOf(id);
      const next = idx + delta;
      if (idx === -1 || next < 0 || next >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(next, 0, moved);
      return copy;
    });
  };

  const handleDropSection = (targetId: StudioSectionId) => {
    if (!draggedId || draggedId === targetId) return;
    setSectionOrder((prev) => {
      const wrapped = prev.map((id) => ({ id }));
      return reorderItems(wrapped, draggedId, targetId).map((x) => x.id);
    });
    setDraggedId(null);
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-bg)]">
      {/* Familiar Cloud Sessions + Sticky Section Jump & Focus Bar */}
      <div className="space-y-3 border-b border-[var(--ui-border)] bg-[var(--ui-surface)] px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
              Progressive Current Studio · Zero Learning Curve
            </div>
            <h3 className="font-display truncate text-xl font-semibold text-[var(--ui-ink)]">
              {playTitle}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Active scene"
              value={state.activeScene.id}
              onChange={(e) => state.onSelectScene(e.target.value)}
              className="h-9 max-w-[200px] truncate rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 text-xs font-medium text-[var(--ui-ink)]"
            >
              {state.scenes.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.act} {sc.sceneNumber} — {sc.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setFocusOneMode((v) => !v)}
              className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md border px-3 text-xs font-semibold transition-colors ${
                focusOneMode
                  ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                  : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
              }`}
            >
              <Focus className="h-3.5 w-3.5" />
              <span>{focusOneMode ? "Focus Mode: 1 Open" : "Multi-Open Mode"}</span>
            </button>
          </div>
        </div>

        {/* Sticky Section Jump Ribbon + Expand/Collapse */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ui-border)] pt-2.5">
          <div className="touch-scroll-x flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {sectionOrder.map((id) => {
              const def = STUDIO_SECTIONS.find((s) => s.id === id)!;
              const isOpen = openMap[id];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => jumpToSection(id)}
                  className={`shrink-0 whitespace-nowrap rounded border px-2.5 py-1 text-xs font-medium transition-colors ${
                    isOpen
                      ? "border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-ink)]"
                      : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
                  }`}
                >
                  {def.num}. {def.title.split("(")[0].split(",")[0].trim()}
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={expandAll}
              className="h-7 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 text-xs text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
            >
              Expand All
            </button>
            <button
              type="button"
              onClick={collapseAll}
              className="h-7 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 text-xs text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
            >
              Collapse All
            </button>
          </div>
        </div>
      </div>

      {/* Reorderable Progressive Accordion Sections */}
      <div className="space-y-3 p-4">
        {sectionOrder.map((id, idx) => {
          const def = STUDIO_SECTIONS.find((s) => s.id === id)!;
          const isOpen = openMap[id];

          return (
            <section
              key={id}
              draggable
              onDragStart={() => setDraggedId(id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleDropSection(id);
              }}
              onDragEnd={() => setDraggedId(null)}
              className={`rounded-lg border bg-[var(--ui-surface)] transition-colors ${
                isOpen
                  ? "border-[var(--ui-accent)]/60"
                  : "border-[var(--ui-border)] hover:border-[var(--ui-border-strong)]"
              } ${draggedId === id ? "opacity-55" : ""}`}
            >
              <div className="flex items-center justify-between gap-2 px-3.5 py-3">
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-[var(--ui-ink-muted)]" />
                  <button
                    type="button"
                    onClick={() => toggleSection(id)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 shrink-0 text-[var(--ui-accent)]" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-[var(--ui-ink-muted)]" />
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[var(--ui-ink)]">
                        {def.num}. {def.title}
                      </div>
                      {!isOpen && (
                        <div className="font-mono-tabular truncate text-[11px] text-[var(--ui-ink-muted)]">
                          {def.collapsedSummary(state)}
                        </div>
                      )}
                    </div>
                  </button>
                </div>

                {!isPhone && (
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => nudgeSection(id, -1)}
                      aria-label={`Move ${def.title} up`}
                      className="flex h-7 w-7 items-center justify-center rounded text-[var(--ui-ink-muted)] hover:bg-[var(--ui-surface-subtle)] hover:text-[var(--ui-ink)] disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === sectionOrder.length - 1}
                      onClick={() => nudgeSection(id, 1)}
                      aria-label={`Move ${def.title} down`}
                      className="flex h-7 w-7 items-center justify-center rounded text-[var(--ui-ink-muted)] hover:bg-[var(--ui-surface-subtle)] hover:text-[var(--ui-ink)] disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {isOpen && (
                <div className="border-t border-[var(--ui-border)] p-4">
                  {id === "setup" && (
                    <PanelSetupCast state={state} viewport={viewport} />
                  )}
                  {id === "production" && (
                    <PanelProductionMixer state={state} viewport={viewport} />
                  )}
                  {id === "score" && (
                    <PanelConductorScore state={state} viewport={viewport} />
                  )}
                  {id === "psych" && (
                    <PanelPsychometricLab state={state} viewport={viewport} />
                  )}
                  {id === "review" && (
                    <PanelReviewExport state={state} viewport={viewport} />
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
