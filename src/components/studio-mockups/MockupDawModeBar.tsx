"use client";

import React, { useState } from "react";
import { Columns2, LayoutPanelTop } from "lucide-react";
import type { ViewportPreset } from "@/lib/studio-mockup-data";
import {
  PanelConductorScore,
  PanelProductionMixer,
  PanelPsychometricLab,
  PanelReviewExport,
  PanelSetupCast,
  PersistentTransportBar,
  type MockupStudioLiveState,
} from "./RealFidelityStudioPanels";

type DawModeId = "compose" | "produce" | "analyze" | "review";

const DAW_MODES: Array<{ id: DawModeId; label: string; summary: string }> = [
  {
    id: "compose",
    label: "Compose",
    summary: "Setup, Cast, Libretto & Engraved Score",
  },
  {
    id: "produce",
    label: "Produce",
    summary: "Lyria 3 Pro, Dramatic Voices & Studio Audio Mixer",
  },
  {
    id: "analyze",
    label: "Analyze",
    summary: "Perturbation Podium, Gottman Dyad & Dialectic Topology",
  },
  {
    id: "review",
    label: "Review & Export",
    summary: "Practicum Quality, Genre QA Jury, Continuity & Audit",
  },
];

export function MockupDawModeBar(props: {
  playTitle: string;
  state: MockupStudioLiveState;
  viewport: ViewportPreset;
}) {
  const { playTitle, state, viewport } = props;
  const [mode, setMode] = useState<DawModeId>("compose");
  const [pinScoreSplit, setPinScoreSplit] = useState(true);

  const isPhone = viewport === "phone";
  const isTablet = viewport === "tablet";
  const showSplitScore = pinScoreSplit && !isPhone && !isTablet && mode !== "compose";

  return (
    <div className="flex flex-col overflow-hidden rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-bg)]">
      {/* Top DAW Mode Bar */}
      <div className="border-b border-[var(--ui-border)] bg-[var(--ui-surface)] px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
              DAW Mode Workspace · {state.activeScene.act},{" "}
              {state.activeScene.sceneNumber}
            </div>
            <h3 className="font-display truncate text-xl font-semibold text-[var(--ui-ink)]">
              {playTitle}
            </h3>
          </div>

          {!isPhone && !isTablet && mode !== "compose" && (
            <button
              type="button"
              onClick={() => setPinScoreSplit((v) => !v)}
              className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md border px-3 text-xs font-medium transition-colors ${
                pinScoreSplit
                  ? "border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent)]"
                  : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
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

        {/* 4 Full-Power DAW Modes */}
        <div
          role="tablist"
          aria-label="DAW Studio modes"
          className="touch-scroll-x mt-3 flex items-center gap-1.5 overflow-x-auto pb-0.5"
        >
          {DAW_MODES.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMode(m.id)}
                className={`shrink-0 whitespace-nowrap rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                    : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-secondary)] hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-ink)]"
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        <div className="mt-2 text-xs text-[var(--ui-ink-muted)]">
          {DAW_MODES.find((m) => m.id === mode)?.summary}
        </div>
      </div>

      {/* Focused Full-Power Mode Canvas */}
      <div className="p-4">
        {mode === "compose" && (
          <div
            className={`grid gap-4 ${
              isPhone || isTablet
                ? "grid-cols-1"
                : "grid-cols-1 lg:grid-cols-12"
            }`}
          >
            <section
              className={`rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4 ${
                isPhone || isTablet ? "" : "lg:col-span-5"
              }`}
            >
              <h4 className="mb-3 border-b border-[var(--ui-border)] pb-2 text-xs font-semibold text-[var(--ui-ink)]">
                Setup, Cast & Scene Libretto
              </h4>
              <PanelSetupCast state={state} viewport={viewport} compact />
            </section>

            <section
              className={`rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4 ${
                isPhone || isTablet ? "" : "lg:col-span-7"
              }`}
            >
              <h4 className="mb-3 border-b border-[var(--ui-border)] pb-2 text-xs font-semibold text-[var(--ui-ink)]">
                Engraved Conductor Score
              </h4>
              <PanelConductorScore state={state} viewport={viewport} />
            </section>
          </div>
        )}

        {mode !== "compose" && (
          <div
            className={`grid gap-4 ${
              showSplitScore ? "grid-cols-1 lg:grid-cols-12" : "grid-cols-1"
            }`}
          >
            <section
              className={`rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4 ${
                showSplitScore ? "lg:col-span-7" : ""
              }`}
            >
              {mode === "produce" && (
                <>
                  <h4 className="mb-3 border-b border-[var(--ui-border)] pb-2 text-xs font-semibold text-[var(--ui-ink)]">
                    Lyria 3, Dramatic Voices & Studio Audio Mixer
                  </h4>
                  <PanelProductionMixer state={state} viewport={viewport} />
                </>
              )}

              {mode === "analyze" && (
                <>
                  <h4 className="mb-3 border-b border-[var(--ui-border)] pb-2 text-xs font-semibold text-[var(--ui-ink)]">
                    Psychometric Lab & Counterfactual Dynamics
                  </h4>
                  <PanelPsychometricLab state={state} viewport={viewport} />
                </>
              )}

              {mode === "review" && (
                <>
                  <h4 className="mb-3 border-b border-[var(--ui-border)] pb-2 text-xs font-semibold text-[var(--ui-ink)]">
                    Practicum Quality, QA Jury, Continuity & Audit Log
                  </h4>
                  <PanelReviewExport state={state} viewport={viewport} />
                </>
              )}
            </section>

            {showSplitScore && (
              <section className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4 lg:col-span-5">
                <h4 className="mb-3 border-b border-[var(--ui-border)] pb-2 text-xs font-semibold text-[var(--ui-ink)]">
                  Live Engraved Score (Pinned)
                </h4>
                <PanelConductorScore state={state} viewport={viewport} compact />
              </section>
            )}
          </div>
        )}
      </div>

      {/* Always-Available Slim Transport Bar */}
      <PersistentTransportBar state={state} viewport={viewport} />
    </div>
  );
}
