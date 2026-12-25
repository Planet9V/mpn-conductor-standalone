"use client";

import React, { useState } from "react";
import {
  Activity,
  BookmarkPlus,
  GitBranch,
  RotateCcw,
  Scissors,
  Trash2,
  Zap,
} from "lucide-react";
import { useStudio } from "@/context/AppProviders";
import type { LacanianDiscourse } from "@/lib/psychometric-calculus";
import { HelpTip, HelpTipInfoButton } from "./HelpTip";

interface LivePerturbationPodiumProps {
  currentMeasure: number;
  isPlaying: boolean;
  onImmediateScansionTrigger?: () => void;
}

const DISCOURSES: LacanianDiscourse[] = [
  "Master",
  "University",
  "Hysteric",
  "Analyst",
];

export function LivePerturbationPodium({
  currentMeasure,
  isPlaying,
  onImmediateScansionTrigger,
}: LivePerturbationPodiumProps) {
  const studio = useStudio();
  const [shockMagnitude, setShockMagnitude] = useState(0.68);
  const [selectedActorId, setSelectedActorId] = useState(
    studio.actors[0]?.id ?? ""
  );
  const [selectedDiscourse, setSelectedDiscourse] =
    useState<LacanianDiscourse>("Hysteric");
  const [dyadSource, setDyadSource] = useState(studio.actors[0]?.name ?? "");
  const [dyadTarget, setDyadTarget] = useState(
    studio.actors[1]?.name ?? studio.actors[0]?.name ?? ""
  );

  // Multi-Take Conservatory Versioning inputs
  const [takeName, setTakeName] = useState("");
  const [takeNote, setTakeNote] = useState("");
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const effectiveActorId =
    studio.actors.some((a) => a.id === selectedActorId)
      ? selectedActorId
      : studio.actors[0]?.id ?? "";
  const effectiveDyadSrc =
    studio.actors.some((a) => a.name === dyadSource)
      ? dyadSource
      : studio.actors[0]?.name ?? "";
  const effectiveDyadTgt =
    studio.actors.some((a) => a.name === dyadTarget && a.name !== effectiveDyadSrc)
      ? dyadTarget
      : studio.actors.find((a) => a.name !== effectiveDyadSrc)?.name ??
        effectiveDyadSrc;

  const triggerTraumaShock = () => {
    studio.addPerturbation({
      sceneIndex: studio.activeSceneIndex,
      measureIndex: currentMeasure,
      kind: "trauma_shock",
      label: `Trauma Shock (+${Math.round(shockMagnitude * 28)}%) at m.${currentMeasure + 1}`,
      magnitude: shockMagnitude,
    });
    setStatusNotice(
      isPlaying
        ? `Scheduled Trauma Shock at next barline (m.${currentMeasure + 2}) with multi-act carry-over.`
        : `Injected Trauma Shock into Scene ${studio.activeSceneIndex + 1} with downstream branching.`
    );
  };

  const triggerThomScansion = () => {
    studio.addPerturbation({
      sceneIndex: studio.activeSceneIndex,
      measureIndex: currentMeasure,
      kind: "thom_scansion_cut",
      label: `Thom Cusp Scansion Cut at m.${currentMeasure + 1}`,
      magnitude: 0.85,
      immediateScansion: true,
    });
    onImmediateScansionTrigger?.();
    setStatusNotice(
      `Triggered immediate Thom Cusp Scansion Cut at measure ${currentMeasure + 1}.`
    );
  };

  const triggerDyadAction = (kind: "sever_gottman" | "reconcile_gottman") => {
    if (!effectiveDyadSrc || !effectiveDyadTgt || effectiveDyadSrc === effectiveDyadTgt) {
      return;
    }
    studio.addPerturbation({
      sceneIndex: studio.activeSceneIndex,
      measureIndex: currentMeasure,
      kind,
      label:
        kind === "sever_gottman"
          ? `Severed Bond: ${effectiveDyadSrc} ✕ ${effectiveDyadTgt}`
          : `Reconciled Bond: ${effectiveDyadSrc} ↔ ${effectiveDyadTgt}`,
      magnitude: shockMagnitude,
      sourceActorName: effectiveDyadSrc,
      targetActorName: effectiveDyadTgt,
    });
    setStatusNotice(
      `${kind === "sever_gottman" ? "Severed" : "Reconciled"} ${effectiveDyadSrc} & ${effectiveDyadTgt} from Scene ${studio.activeSceneIndex + 1} onward.`
    );
  };

  const triggerDiscourseInversion = () => {
    const actor = studio.actors.find((a) => a.id === effectiveActorId);
    if (!actor) return;
    studio.addPerturbation({
      sceneIndex: studio.activeSceneIndex,
      measureIndex: currentMeasure,
      kind: "invert_discourse",
      label: `${actor.name} → ${selectedDiscourse} Discourse`,
      magnitude: 0.7,
      actorId: actor.id,
      newDiscourse: selectedDiscourse,
    });
    setStatusNotice(
      `Inverted ${actor.name} to ${selectedDiscourse} Discourse across downstream scenes.`
    );
  };

  const handleSaveTake = () => {
    const autoName =
      takeName.trim() ||
      `Take ${studio.takes.length + 1}: ${
        studio.perturbations.length > 0
          ? studio.perturbations[studio.perturbations.length - 1].label.slice(0, 32)
          : "Baseline Reading"
      }`;
    studio.saveTakeSnapshot(autoName, takeNote.trim());
    setTakeName("");
    setTakeNote("");
    setStatusNotice(`Saved Conservatory Take "${autoName}".`);
  };

  return (
    <div className="space-y-4">
      {/* Podium Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-3 font-mono-tabular text-[11px]">
          <span className="inline-flex items-center gap-1.5">
            <HelpTip id="psychometric.perturbation">
              <span className="font-semibold text-[var(--ui-accent)]">
                {isPlaying
                  ? `LIVE PODIUM · Barline-Quantized (m.${currentMeasure + 1})`
                  : `COUNTERFACTUAL PODIUM · Standby (m.${currentMeasure + 1})`}
              </span>
            </HelpTip>
            <HelpTipInfoButton id="psychometric.perturbation" />
          </span>
          <span className="text-[var(--ui-ink-secondary)]">
            Diverged Scenes: {studio.counterfactualImpact.divergedScenes}/
            {studio.scenes.length}
          </span>
          <span className="text-[var(--ui-ink-secondary)]">
            Max Δτ: +{studio.counterfactualImpact.maxTraumaDelta.toFixed(2)}
          </span>
          <span className="text-[var(--ui-accent-secondary)]">
            Active Perturbations: {studio.perturbations.length}
          </span>
        </div>
        {studio.perturbations.length > 0 && (
          <button
            type="button"
            onClick={() => {
              studio.clearPerturbations();
              setStatusNotice("Reset all counterfactual branches to baseline.");
            }}
            className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset Branch</span>
          </button>
        )}
      </div>

      {/* 3 Counterfactual Intervention Controls */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {/* 1. Trauma Shock & Thom Cusp Scansion Cut */}
        <div className="space-y-2.5 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-3">
          <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-accent)]">
            1. Shock &amp; Thom Cusp Scansion
          </div>
          <label className="block font-mono-tabular text-[11px] text-[var(--ui-ink-secondary)]">
            Impulse Magnitude: {Math.round(shockMagnitude * 100)}%
            <input
              type="range"
              min={0.15}
              max={1}
              step={0.05}
              value={shockMagnitude}
              onChange={(e) => setShockMagnitude(Number(e.target.value))}
              className="mt-1 w-full accent-[var(--ui-accent)]"
            />
          </label>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={triggerTraumaShock}
              className="inline-flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded bg-[var(--ui-inverse-bg)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--ui-inverse-ink)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)]"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>Trauma Shock</span>
            </button>
            <button
              type="button"
              onClick={triggerThomScansion}
              className="inline-flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded bg-[var(--ui-accent)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
            >
              <Scissors className="h-3.5 w-3.5" />
              <span>Scansion Cut</span>
            </button>
          </div>
        </div>

        {/* 2. Sever / Reconcile Gottman Alliance */}
        <div className="space-y-2.5 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-3">
          <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-accent-secondary)]">
            2. Multi-Act Gottman Dyad Branch
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <select
              aria-label="Dyad Source Actor"
              value={effectiveDyadSrc}
              onChange={(e) => setDyadSource(e.target.value)}
              className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 py-1 text-[11px]"
            >
              {studio.actors.map((a) => (
                <option key={a.id} value={a.name}>
                  {a.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Dyad Target Actor"
              value={effectiveDyadTgt}
              onChange={(e) => setDyadTarget(e.target.value)}
              className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 py-1 text-[11px]"
            >
              {studio.actors.map((a) => (
                <option key={a.id} value={a.name}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => triggerDyadAction("sever_gottman")}
              disabled={effectiveDyadSrc === effectiveDyadTgt}
              className="flex-1 whitespace-nowrap rounded border border-[var(--ui-accent)] bg-[var(--ui-bg)] px-2 py-1.5 text-[11px] font-semibold text-[var(--ui-accent)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] disabled:opacity-40"
            >
              Sever Bond
            </button>
            <button
              type="button"
              onClick={() => triggerDyadAction("reconcile_gottman")}
              disabled={effectiveDyadSrc === effectiveDyadTgt}
              className="flex-1 whitespace-nowrap rounded border border-[#2F5D50] bg-[var(--ui-bg)] px-2 py-1.5 text-[11px] font-semibold text-[#2F5D50] hover:bg-[#2F5D50] hover:text-white disabled:opacity-40"
            >
              Reconcile
            </button>
          </div>
        </div>

        {/* 3. Lacanian Discourse Inversion */}
        <div className="space-y-2.5 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-3">
          <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
            3. Lacanian Discourse Inversion
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <select
              aria-label="Target Character"
              value={effectiveActorId}
              onChange={(e) => setSelectedActorId(e.target.value)}
              className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 py-1 text-[11px]"
            >
              {studio.actors.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            <select
              aria-label="New Lacanian Discourse"
              value={selectedDiscourse}
              onChange={(e) =>
                setSelectedDiscourse(e.target.value as LacanianDiscourse)
              }
              className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 py-1 text-[11px]"
            >
              {DISCOURSES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={triggerDiscourseInversion}
            className="glow-outline-hover inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-ink)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--ui-ink)] hover:bg-[var(--ui-inverse-bg)] hover:text-[var(--ui-inverse-ink)]"
          >
            <GitBranch className="h-3.5 w-3.5" />
            <span>Invert Downstream Discourse</span>
          </button>
        </div>
      </div>

      {/* Active Perturbation Ledger & Persistent Character Leitmotif Evolution */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3">
          <div className="mb-2 font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
            Active Counterfactual Events ({studio.perturbations.length})
          </div>
          {studio.perturbations.length === 0 ? (
            <p className="text-xs italic text-[var(--ui-ink-muted)]">
              No live perturbations active. Inject a Trauma Shock, Sever a
              Gottman Bond, or trigger a Scansion Cut above to branch downstream
              acts.
            </p>
          ) : (
            <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
              {studio.perturbations.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between gap-2 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-mono-tabular text-[10px] font-semibold text-[var(--ui-accent)]">
                      Sc.{ev.sceneIndex + 1} · m.{ev.measureIndex + 1}
                    </span>
                    <span className="ml-2 truncate text-[var(--ui-ink)]">
                      {ev.label}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => studio.removePerturbation(ev.id)}
                    className="text-[var(--ui-ink-muted)] hover:text-[var(--ui-accent)]"
                    title="Remove perturbation"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
              Persistent Character Leitmotif Cells (Neo-Riemannian Act State)
            </span>
            <Activity className="h-3.5 w-3.5 text-[var(--ui-accent-secondary)]" />
          </div>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {(studio.activeContinuity?.leitmotifs ?? []).map((lm) => (
              <div
                key={lm.actorId}
                className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-[11px]"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate font-semibold text-[var(--ui-ink)]">
                    {lm.actorName}
                  </span>
                  <span className="font-mono-tabular text-[10px] text-[var(--ui-accent-secondary)]">
                    {lm.transformationTag}
                  </span>
                </div>
                <div className="font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                  PC Cell: [{lm.transformedPitchClasses.join(", ")}]
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Multi-Take Conservatory Versioning */}
      <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-accent)]">
              Conservatory Multi-Take Versioning ({studio.takes.length})
            </span>
            <p className="text-[11px] text-[var(--ui-ink-secondary)]">
              Archive and compare distinct psychoanalytic readings (e.g.,
              &ldquo;Take A: Master Hegemony&rdquo; vs. &ldquo;Take B: Hysteric
              Rupture&rdquo;).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
          <input
            type="text"
            value={takeName}
            onChange={(e) => setTakeName(e.target.value)}
            placeholder="Take label (e.g., Take B: Hysteric Rupture)…"
            className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs sm:col-span-5"
          />
          <input
            type="text"
            value={takeNote}
            onChange={(e) => setTakeNote(e.target.value)}
            placeholder="Interpretive note…"
            className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs sm:col-span-5"
          />
          <button
            type="button"
            onClick={handleSaveTake}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded bg-[var(--ui-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)] sm:col-span-2"
          >
            <BookmarkPlus className="h-3.5 w-3.5" />
            <span>Save Take</span>
          </button>
        </div>

        {studio.takes.length > 0 && (
          <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
            {studio.takes.map((t) => {
              const isActive = studio.activeTakeId === t.id;
              return (
                <div
                  key={t.id}
                  className={`flex items-center justify-between gap-2 rounded border px-3 py-2 text-xs ${
                    isActive
                      ? "border-[var(--ui-accent)] bg-[var(--ui-bg)]"
                      : "border-[var(--ui-border)] bg-[var(--ui-surface)]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-[var(--ui-ink)]">
                      {t.name}
                    </div>
                    <div className="truncate font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                      τ={t.psychometrics.trauma.toFixed(2)} · γ=
                      {t.continuityGamma.toFixed(2)} · {t.perturbations.length}{" "}
                      perturbations
                      {t.note ? ` · ${t.note}` : ""}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        studio.loadTakeSnapshot(t.id);
                        setStatusNotice(`Restored "${t.name}".`);
                      }}
                      className="whitespace-nowrap rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-2 py-1 text-[11px] font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                    >
                      Restore
                    </button>
                    <button
                      type="button"
                      onClick={() => studio.deleteTakeSnapshot(t.id)}
                      title="Delete take"
                      className="rounded p-1 text-[var(--ui-ink-muted)] hover:text-[var(--ui-accent)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {statusNotice && (
        <div className="font-mono-tabular text-[11px] text-[var(--ui-accent)]">
          {statusNotice}
        </div>
      )}
    </div>
  );
}
