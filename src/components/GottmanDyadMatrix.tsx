"use client";

import React, { useMemo, useState } from "react";
import { useStudio } from "@/context/AppProviders";
import type { DialecticalInteraction } from "@/lib/psychometric-calculus";
import { HelpTipInfoButton } from "./HelpTip";

export function GottmanDyadMatrix() {
  const studio = useStudio();
  const actors = studio.actors;
  const activeScene = studio.activeScene;
  const effectiveInteractions = useMemo(
    () =>
      studio.activeContinuity?.effectiveInteractions ??
      activeScene?.interactions ??
      [],
    [studio.activeContinuity?.effectiveInteractions, activeScene?.interactions]
  );

  const [selectedPair, setSelectedPair] = useState<{
    source: string;
    target: string;
  } | null>(null);

  const findEdge = (
    source: string,
    target: string
  ): DialecticalInteraction | undefined =>
    effectiveInteractions.find(
      (e) =>
        (e.source === source && e.target === target) ||
        (e.source === target && e.target === source)
    );

  const upsertPairInteraction = (
    source: string,
    target: string,
    dissonance: number,
    tone: string
  ) => {
    if (!activeScene) return;
    const clamped = Number(Math.max(0, Math.min(1, dissonance)).toFixed(2));
    const current = [...(activeScene.interactions ?? [])];
    const idx = current.findIndex(
      (e) =>
        (e.source === source && e.target === target) ||
        (e.source === target && e.target === source)
    );
    const updatedEdge: DialecticalInteraction = {
      id:
        idx >= 0
          ? current[idx].id
          : `dyad_${source.toLowerCase().replace(/\s+/g, "_")}_${target
              .toLowerCase()
              .replace(/\s+/g, "_")}`,
      source,
      target,
      relationType: clamped >= 0.55 ? "tension_bond" : "alliance",
      dissonance: clamped,
      tone,
      pace: clamped >= 0.7 ? "rapid" : clamped <= 0.3 ? "deliberate" : "measured",
      biasesExploited: idx >= 0 ? current[idx].biasesExploited : [],
      summary: `${source} ↔ ${target}: ${tone}`,
    };
    if (idx >= 0) {
      current[idx] = updatedEdge;
    } else {
      current.push(updatedEdge);
    }
    studio.updateSceneInteractions(studio.activeSceneIndex, current);
  };

  if (actors.length < 2) {
    return (
      <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-4 text-xs text-[var(--ui-ink-muted)]">
        Add at least two characters in the Cast Roster to edit pairwise Gottman
        relational coupling.
      </div>
    );
  }

  const activeEdge = selectedPair
    ? findEdge(selectedPair.source, selectedPair.target)
    : undefined;
  const activeDissonance = activeEdge?.dissonance ?? 0.45;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="inline-flex flex-wrap items-center gap-1 text-xs text-[var(--ui-ink-secondary)]">
          <span>
            Click any character dyad cell to tune directional hostility or
            alliance. Updates flow immediately into Borromean Ising{" "}
            <span className="font-mono-tabular font-semibold text-[var(--ui-ink)]">
              J
            </span>
            , vocal detune, harmonic friction, and stereo staging.
          </span>
          <HelpTipInfoButton id="psychometric.gottman" />
        </p>
        <div className="flex items-center gap-3 font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 border border-[#2F5D50] bg-[#2F5D50]/15" />
            Ally (&lt;0.35)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 border border-[var(--ui-accent-secondary)] bg-[var(--ui-accent-soft)]" />
            Tension (0.35–0.69)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 border border-[var(--ui-accent)] bg-[var(--ui-accent-soft)]" />
            Rupture (≥0.70)
          </span>
        </div>
      </div>

      {/* N x N Matrix Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr>
              <th className="border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-2 text-left font-mono-tabular text-[10px] uppercase tracking-wider text-[var(--ui-ink-muted)]">
                Source \ Target
              </th>
              {actors.map((col) => (
                <th
                  key={col.id}
                  className="border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-2 text-center font-semibold text-[var(--ui-ink)]"
                >
                  {col.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {actors.map((row) => (
              <tr key={row.id}>
                <th className="border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-2 text-left font-semibold text-[var(--ui-ink)]">
                  {row.name}
                </th>
                {actors.map((col) => {
                  if (row.id === col.id) {
                    return (
                      <td
                        key={col.id}
                        className="border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] px-2 py-2 text-center font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]"
                      >
                        —
                      </td>
                    );
                  }
                  const edge = findEdge(row.name, col.name);
                  const d = edge ? edge.dissonance : 0.45;
                  const isSelected =
                    selectedPair?.source === row.name &&
                    selectedPair?.target === col.name;

                  const toneClass =
                    d >= 0.7
                      ? "bg-[var(--ui-accent-soft)] text-[var(--ui-accent)]"
                      : d <= 0.35
                      ? "bg-[#2F5D50]/12 text-[#2F5D50]"
                      : "bg-[var(--ui-accent-secondary)]/12 text-[var(--ui-accent-secondary)]";

                  return (
                    <td
                      key={col.id}
                      className="border border-[var(--ui-border)] p-0 text-center"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedPair({
                            source: row.name,
                            target: col.name,
                          })
                        }
                        className={`flex w-full flex-col items-center justify-center px-2 py-2 transition-colors ${toneClass} ${
                          isSelected
                            ? "ring-2 ring-inset ring-[var(--ui-accent-vivid)]"
                            : "hover:opacity-85"
                        }`}
                      >
                        <span className="font-mono-tabular text-xs font-bold">
                          D={d.toFixed(2)}
                        </span>
                        <span className="font-mono-tabular text-[9px] uppercase">
                          {d >= 0.7
                            ? "Rupture"
                            : d <= 0.35
                            ? "Ally"
                            : "Tension"}
                        </span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Inline Dyad Editor */}
      {selectedPair && (
        <div className="rounded border border-[var(--ui-accent)]/50 bg-[var(--ui-bg)] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-[var(--ui-ink)]">
              Editing Dyad:{" "}
              <span className="text-[var(--ui-accent)]">
                {selectedPair.source} ↔ {selectedPair.target}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { label: "Alliance (0.15)", val: 0.15, tone: "consonant alliance" },
                { label: "Dialectical (0.48)", val: 0.48, tone: "measured debate" },
                { label: "Rivalry (0.76)", val: 0.76, tone: "sharpened rivalry" },
                { label: "Betrayal (0.95)", val: 0.95, tone: "acute betrayal rupture" },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    upsertPairInteraction(
                      selectedPair.source,
                      selectedPair.target,
                      preset.val,
                      preset.tone
                    )
                  }
                  className="glow-outline-hover whitespace-nowrap rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2 py-1 text-[11px] font-medium text-[var(--ui-ink)]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-3">
            <label className="font-mono-tabular text-[11px] text-[var(--ui-ink-secondary)]">
              Dissonance: {activeDissonance.toFixed(2)}
            </label>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={activeDissonance}
              onChange={(e) =>
                upsertPairInteraction(
                  selectedPair.source,
                  selectedPair.target,
                  Number(e.target.value),
                  Number(e.target.value) >= 0.7
                    ? "hostile rupture"
                    : Number(e.target.value) <= 0.35
                    ? "trusting alliance"
                    : "dialectical tension"
                )
              }
              className="archival-slider flex-1"
            />
            <span className="font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
              Ising J ≈ {(1 - activeDissonance * 2).toFixed(2)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
