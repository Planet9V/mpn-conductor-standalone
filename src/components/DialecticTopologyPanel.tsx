"use client";

import React, { useMemo, useState } from "react";
import { Network } from "lucide-react";
import type { ActorConfig, GeneratedScore } from "@/lib/psychometric-calculus";
import {
  computeBiasSusceptibilityScore,
  computeDarkTriadComposite,
  deriveDefaultBiases,
  deriveDefaultDarkTriad,
  deriveDefaultOceanFromDisc,
} from "@/lib/p57-dialectic";
import { HelpTip, HelpTipInfoButton } from "./HelpTip";

interface DialecticTopologyPanelProps {
  score: GeneratedScore;
  actors: ActorConfig[];
}

const BIAS_LABELS: Record<string, string> = {
  authority: "Authority",
  scarcity: "Scarcity",
  confirmation: "Confirmation",
  anchoring: "Anchoring",
  optimism: "Optimism",
  sunkCost: "Sunk Cost",
  affectHeuristic: "Affect Heuristic",
};

function formatCouplingLabel(regime: string): string {
  if (regime === "ferromagnetic_blend") return "Ferromagnetic Blend (J > 0)";
  if (regime === "borromean_repulsion") return "Borromean Repulsion (J < 0)";
  return "Transitional Coupling";
}

function formatRelationLabel(rel: string): string {
  if (rel === "tension_bond") return "Tension Bond";
  if (rel === "implicit_reference") return "Implicit Reference";
  return "Explicit Address";
}

export function DialecticTopologyPanel({
  score,
  actors,
}: DialecticTopologyPanelProps) {
  const [selectedActorName, setSelectedActorName] = useState<string | null>(
    null
  );
  const [activeSubTab, setActiveSubTab] = useState<
    "topology" | "psychometrics"
  >("topology");

  const t = score.dialecticTelemetry;

  // Radial SVG coordinates for cast interaction graph
  const graphNodes = useMemo(() => {
    const cx = 180;
    const cy = 128;
    const radius = actors.length <= 2 ? 78 : 88;
    return actors.map((actor, i) => {
      const angle = (i / Math.max(1, actors.length)) * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      const dt = actor.darkTriad ?? deriveDefaultDarkTriad(actor.disc);
      const dtComp = computeDarkTriadComposite(dt);
      const biases = actor.biases ?? deriveDefaultBiases(actor.disc);
      const bss = computeBiasSusceptibilityScore(biases);
      return {
        actor,
        x,
        y,
        dtComp,
        bss,
      };
    });
  }, [actors]);

  const nodeByName = useMemo(() => {
    const map = new Map<string, (typeof graphNodes)[number]>();
    for (const n of graphNodes) {
      map.set(n.actor.name.toLowerCase(), n);
    }
    return map;
  }, [graphNodes]);

  const visibleInteractions = useMemo(() => {
    if (!selectedActorName) return t.interactions;
    const target = selectedActorName.toLowerCase();
    return t.interactions.filter(
      (edge) =>
        edge.source.toLowerCase() === target ||
        edge.target.toLowerCase() === target
    );
  }, [t.interactions, selectedActorName]);

  const seldonColor =
    t.seldonAlert === "CRISIS"
      ? "text-[var(--ui-accent)]"
      : t.seldonAlert === "ALERT"
      ? "text-[var(--ui-accent-secondary)]"
      : "text-[var(--ui-ink)]";

  return (
    <section className="arch-card rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--ui-border)] pb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <Network className="h-4 w-4 text-[var(--ui-accent)]" />
            <HelpTip id="psychometric.dialectic">
              <h2 className="font-display text-xl font-semibold text-[var(--ui-ink)]">
                McKenney-Lacan P57 Dialectic &amp; Interaction Calculus
              </h2>
            </HelpTip>
            <HelpTipInfoButton id="psychometric.dialectic" />
          </div>
          <p className="mt-0.5 text-xs text-[var(--ui-ink-secondary)]">
            Live interpersonal dissonance D_ij, Kahneman-Tversky cognitive
            biases, Dark Triad tensor, Schenkerian Ursatz decoupling, and
            Ising-Borromean coupling.
          </p>
        </div>

        <div className="inline-flex rounded border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setActiveSubTab("topology")}
            className={`rounded px-2.5 py-1 font-medium transition-colors ${
              activeSubTab === "topology"
                ? "bg-[var(--ui-surface)] text-[var(--ui-ink)] shadow-xs"
                : "text-[var(--ui-ink-secondary)]"
            }`}
          >
            Dialectical Topology
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab("psychometrics")}
            className={`rounded px-2.5 py-1 font-medium transition-colors ${
              activeSubTab === "psychometrics"
                ? "bg-[var(--ui-surface)] text-[var(--ui-ink)] shadow-xs"
                : "text-[var(--ui-ink-secondary)]"
            }`}
          >
            Cast Biases &amp; Dark Triad
          </button>
        </div>
      </div>

      {/* Unboxed P57 Telemetry Ribbon */}
      <div className="mt-4 grid grid-cols-2 gap-3 border-b border-[var(--ui-border)] pb-4 sm:grid-cols-3 lg:grid-cols-6">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-muted)]">
            Borromean BSI / J
          </div>
          <div className="font-mono-tabular mt-0.5 text-sm font-semibold text-[var(--ui-ink)]">
            {t.borromeanStabilityIndex.toFixed(2)} · J=
            {t.isingCouplingJ >= 0 ? "+" : ""}
            {t.isingCouplingJ.toFixed(2)}
          </div>
          <div className="text-[10px] text-[var(--ui-ink-muted)]">
            {formatCouplingLabel(t.couplingRegime)}
          </div>
        </div>

        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-muted)]">
            Group Dissonance
          </div>
          <div className="font-mono-tabular mt-0.5 text-sm font-semibold text-[var(--ui-accent)]">
            D={t.groupDissonance.toFixed(2)}
          </div>
          <div className="text-[10px] text-[var(--ui-ink-muted)]">
            Arrhythmia α={t.arrhythmia.toFixed(2)}
          </div>
        </div>

        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-muted)]">
            Phase Momentum
          </div>
          <div className="font-mono-tabular mt-0.5 text-sm font-semibold text-[var(--ui-ink)]">
            dλ/dt {t.dLambdaDt >= 0 ? "+" : ""}
            {t.dLambdaDt.toFixed(2)}
          </div>
          <div className="text-[10px] text-[var(--ui-ink-muted)]">
            {t.momentumRegime === "fracture_mfdcca"
              ? "MF-DCCA Fracture (PLP)"
              : "Smooth Flow (R/L/P)"}
          </div>
        </div>

        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-muted)]">
            Schenkerian Urlinie
          </div>
          <div className="font-mono-tabular mt-0.5 text-xs font-semibold text-[var(--ui-ink)]">
            {t.schenkerianDegree.split(" ")[0]}
          </div>
          <div className="text-[10px] text-[var(--ui-ink-muted)]">
            {t.schenkerianDecoupled
              ? "Ursatz Decoupled (H>0.72)"
              : "Coherent Foreground"}
          </div>
        </div>

        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-muted)]">
            Clinical Health
          </div>
          <div className="font-mono-tabular mt-0.5 text-sm font-semibold text-[var(--ui-ink)]">
            {t.clinicalHealth}/10
          </div>
          <div className="text-[10px] text-[var(--ui-ink-muted)]">
            {t.clinicalHealthLabel}
          </div>
        </div>

        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-muted)]">
            Seldon Crisis Index
          </div>
          <div
            className={`font-mono-tabular mt-0.5 text-sm font-semibold ${seldonColor}`}
          >
            {t.seldonAlert} ({t.seldonCrisisScore.toFixed(2)})
          </div>
          <div className="text-[10px] text-[var(--ui-ink-muted)]">
            Mean Dark Triad {t.meanDarkTriad.toFixed(2)}
          </div>
        </div>
      </div>

      {activeSubTab === "topology" ? (
        <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Interactive Interpersonal Graph SVG (RSCH-43) */}
          <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3 lg:col-span-5">
            <div className="mb-2 flex items-center justify-between text-[11px]">
              <span className="font-mono-tabular font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                Interpersonal Tension Topology
              </span>
              {selectedActorName && (
                <button
                  type="button"
                  onClick={() => setSelectedActorName(null)}
                  className="text-[var(--ui-accent)] underline"
                >
                  Show all
                </button>
              )}
            </div>

            <svg
              viewBox="0 0 360 256"
              className="h-56 w-full select-none"
              role="img"
              aria-label="Dialectical interaction graph between dramatic characters"
            >
              <defs>
                <marker
                  id="arrow-tension"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--ui-accent-vivid)" />
                </marker>
                <marker
                  id="arrow-explicit"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--ui-ink)" />
                </marker>
                <marker
                  id="arrow-implicit"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--ui-accent-secondary)" />
                </marker>
              </defs>

              {/* Subtle Borromean guide ring */}
              <circle
                cx={180}
                cy={128}
                r={88}
                fill="none"
                stroke="var(--ui-border)"
                strokeDasharray="3 4"
                strokeWidth={1}
              />

              {/* Directed Dialectical Edges */}
              {visibleInteractions.map((edge) => {
                const src = nodeByName.get(edge.source.toLowerCase());
                const dst = nodeByName.get(edge.target.toLowerCase());
                if (!src || !dst || src === dst) return null;

                const dx = dst.x - src.x;
                const dy = dst.y - src.y;
                const dist = Math.hypot(dx, dy) || 1;
                const pad = 22;
                const x1 = src.x + (dx / dist) * pad;
                const y1 = src.y + (dy / dist) * pad;
                const x2 = dst.x - (dx / dist) * pad;
                const y2 = dst.y - (dy / dist) * pad;

                // Gentle quadratic curve offset so bidirectional edges remain legible
                const mx = (x1 + x2) / 2 - (dy / dist) * 14;
                const my = (y1 + y2) / 2 + (dx / dist) * 14;

                const stroke =
                  edge.relationType === "tension_bond"
                    ? "var(--ui-accent-vivid)"
                    : edge.relationType === "implicit_reference"
                    ? "var(--ui-accent-secondary)"
                    : "var(--ui-ink)";
                const marker =
                  edge.relationType === "tension_bond"
                    ? "url(#arrow-tension)"
                    : edge.relationType === "implicit_reference"
                    ? "url(#arrow-implicit)"
                    : "url(#arrow-explicit)";
                const strokeWidth = 1.2 + edge.dissonance * 2.2;

                return (
                  <g key={edge.id}>
                    <path
                      d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={strokeWidth}
                      strokeDasharray={
                        edge.relationType === "implicit_reference"
                          ? "4 3"
                          : undefined
                      }
                      markerEnd={marker}
                      opacity={0.85}
                    />
                    <text
                      x={mx}
                      y={my - 3}
                      textAnchor="middle"
                      fill={stroke}
                      fontSize="9"
                      fontFamily="var(--font-mono), monospace"
                    >
                      D={edge.dissonance.toFixed(2)}
                    </text>
                  </g>
                );
              })}

              {/* Cast Actor Nodes */}
              {graphNodes.map((node) => {
                const isSelected =
                  selectedActorName?.toLowerCase() ===
                  node.actor.name.toLowerCase();
                return (
                  <g
                    key={node.actor.id}
                    onClick={() =>
                      setSelectedActorName((prev) =>
                        prev === node.actor.name ? null : node.actor.name
                      )
                    }
                    className="topology-node-interactive cursor-pointer"
                  >
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={18}
                      fill={isSelected ? "var(--ui-accent)" : "var(--ui-surface)"}
                      stroke={node.dtComp >= 0.6 ? "var(--ui-accent-vivid)" : "var(--ui-ink)"}
                      strokeWidth={isSelected ? 2 : 1.4}
                    />
                    <text
                      x={node.x}
                      y={node.y + 3}
                      textAnchor="middle"
                      fill={isSelected ? "var(--ui-accent-ink)" : "var(--ui-ink)"}
                      fontSize="9"
                      fontWeight="600"
                      fontFamily="var(--font-mono), monospace"
                    >
                      {node.actor.name.slice(0, 3).toUpperCase()}
                    </text>
                    <text
                      x={node.x}
                      y={node.y + 30}
                      textAnchor="middle"
                      fill="var(--ui-ink)"
                      fontSize="10"
                      fontWeight="600"
                    >
                      {node.actor.name.length > 14
                        ? `${node.actor.name.slice(0, 13)}…`
                        : node.actor.name}
                    </text>
                  </g>
                );
              })}
            </svg>

            <div className="mt-2 flex flex-wrap items-center gap-3 border-t border-[var(--ui-border)] pt-2 text-[10px] text-[var(--ui-ink-muted)]">
              <span className="text-[var(--ui-accent)]">— Tension Bond</span>
              <span className="text-[var(--ui-ink)]">— Explicit Address</span>
              <span className="text-[var(--ui-accent-secondary)]">-- Implicit Reference</span>
              <span className="ml-auto">Click node to filter</span>
            </div>
          </div>

          {/* Directed Interaction & Cognitive Bias Ledger */}
          <div className="space-y-2.5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-mono-tabular font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                Scene Dialectical Exchanges ({visibleInteractions.length})
              </span>
              {t.dominantBiases.length > 0 && (
                <span className="font-mono-tabular text-[11px] text-[var(--ui-accent-secondary)]">
                  Top Scene Biases:{" "}
                  {t.dominantBiases
                    .map((b) => `${b.name} (${b.score.toFixed(2)})`)
                    .join(" · ")}
                </span>
              )}
            </div>

            {visibleInteractions.length === 0 ? (
              <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-4 text-xs text-[var(--ui-ink-muted)]">
                Solo monologue or uncoupled scene — interpersonal dissonance is
                internalized within the protagonist&apos;s Borromean RSI knot.
              </div>
            ) : (
              <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {visibleInteractions.map((edge) => (
                  <div
                    key={edge.id}
                    className="glow-outline-hover rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="font-semibold text-[var(--ui-ink)]">
                        {edge.source} → {edge.target}
                        <span className="ml-2 font-mono-tabular text-[10px] font-normal uppercase text-[var(--ui-ink-muted)]">
                          {formatRelationLabel(edge.relationType)}
                        </span>
                      </div>
                      <span className="font-mono-tabular text-[11px] text-[var(--ui-accent)]">
                        D={edge.dissonance.toFixed(2)} · {edge.pace}
                      </span>
                    </div>

                    <div className="mt-1 text-[11px] text-[var(--ui-ink-secondary)]">
                      <span className="font-medium text-[var(--ui-ink)]">Tone:</span>{" "}
                      {edge.tone}
                      {edge.biasesExploited.length > 0 && (
                        <>
                          <span className="mx-1.5 text-[var(--ui-border-strong)]">·</span>
                          <span className="font-medium text-[var(--ui-accent-secondary)]">
                            Biases:
                          </span>{" "}
                          {edge.biasesExploited.join(", ")}
                        </>
                      )}
                    </div>

                    {edge.summary && (
                      <p className="mt-1 text-[11px] leading-relaxed text-[var(--ui-ink-muted)]">
                        {edge.summary}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Cast P57 Psychometric Matrix: Discourse, OCEAN, Dark Triad & Kahneman-Tversky BSS */
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--ui-border)] font-mono-tabular text-[10px] uppercase tracking-wider text-[var(--ui-ink-muted)]">
                <th className="py-2 pr-3">Character &amp; Discourse</th>
                <th className="px-2 py-2">OCEAN (O·C·E·A·N)</th>
                <th className="px-2 py-2">Dark Triad (M·N·P)</th>
                <th className="px-2 py-2">Bias BSS</th>
                <th className="py-2 pl-2">Dominant Cognitive Biases</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ui-border)]">
              {actors.map((actor) => {
                const ocean =
                  actor.ocean ?? deriveDefaultOceanFromDisc(actor.disc);
                const dt =
                  actor.darkTriad ?? deriveDefaultDarkTriad(actor.disc);
                const dtComp = computeDarkTriadComposite(dt);
                const biases =
                  actor.biases ?? deriveDefaultBiases(actor.disc);
                const bss = computeBiasSusceptibilityScore(biases);
                const topBiases = Object.entries(biases)
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 3)
                  .map(
                    ([k, v]) => `${BIAS_LABELS[k] ?? k} (${v.toFixed(2)})`
                  );

                return (
                  <tr key={actor.id} className="align-top">
                    <td className="py-2.5 pr-3">
                      <div className="font-semibold text-[var(--ui-ink)]">
                        {actor.name}
                      </div>
                      <div className="font-mono-tabular text-[10px] text-[var(--ui-accent)]">
                        {actor.discourse ?? "Hysteric"} Discourse
                      </div>
                    </td>
                    <td className="px-2 py-2.5 font-mono-tabular text-[11px] text-[var(--ui-ink-secondary)]">
                      {ocean.O.toFixed(2)} · {ocean.C.toFixed(2)} ·{" "}
                      {ocean.E.toFixed(2)} · {ocean.A.toFixed(2)} ·{" "}
                      {ocean.N.toFixed(2)}
                    </td>
                    <td className="px-2 py-2.5 font-mono-tabular text-[11px]">
                      <span
                        className={
                          dtComp >= 0.6
                            ? "font-semibold text-[var(--ui-accent)]"
                            : "text-[var(--ui-ink)]"
                        }
                      >
                        {dtComp.toFixed(2)}
                      </span>
                      <div className="text-[10px] text-[var(--ui-ink-muted)]">
                        M:{dt.machiavellianism.toFixed(2)} N:
                        {dt.narcissism.toFixed(2)} P:{dt.psychopathy.toFixed(2)}
                      </div>
                    </td>
                    <td className="px-2 py-2.5 font-mono-tabular text-[11px] font-semibold text-[var(--ui-accent-secondary)]">
                      {bss.toFixed(2)}
                    </td>
                    <td className="py-2.5 pl-2 text-[11px] text-[var(--ui-ink-secondary)]">
                      {topBiases.join(" · ")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
