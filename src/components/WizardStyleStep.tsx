"use client";

import React, { useState } from "react";
import { Sparkles } from "lucide-react";
import {
  INSTRUMENTS,
  ORCHESTRATION_STYLES,
  type GenreCategory,
  type OrchestrationStyle,
  type VocalStyle,
} from "@/lib/psychometric-calculus";
import {
  CHURCH_MODES,
  HISTORICAL_EPOCHS,
  findChurchMode,
  type ChurchModeId,
  type HistoricalEpochSpec,
} from "@/lib/historical-epochs";

export interface WizardStyleStepProps {
  genreFilters: ReadonlyArray<"All" | GenreCategory>;
  genreFilter: "All" | GenreCategory;
  onSelectGenreFilter: (cat: "All" | GenreCategory) => void;
  activeStyle: OrchestrationStyle;
  selectedStyleId: string;
  onSelectStyle: (styleId: string) => void;
  onApplyEpochPreset: (preset: {
    styleId: string;
    keyRoot: string;
    timeSignature: string;
    singText: boolean;
    vocalStyle: VocalStyle;
    epochName: string;
    modeId: ChurchModeId;
  }) => void;
  hasPreviousActors: boolean;
  onRevertCast: () => void;
  onApplyStyleEnsemble: (styleId: string) => void;
}

export function WizardStyleStep({
  genreFilters,
  genreFilter,
  onSelectGenreFilter,
  activeStyle,
  selectedStyleId,
  onSelectStyle,
  onApplyEpochPreset,
  hasPreviousActors,
  onRevertCast,
  onApplyStyleEnsemble,
}: WizardStyleStepProps) {
  const [presetModeId, setPresetModeId] = useState<ChurchModeId>("Dorian");
  const [activeEpochId, setActiveEpochId] = useState<string | null>(null);

  const handleEpochClick = (epoch: HistoricalEpochSpec) => {
    const chosenMode = findChurchMode(presetModeId);
    setActiveEpochId(epoch.id);
    onApplyEpochPreset({
      styleId: epoch.styleId,
      keyRoot: chosenMode.keyRoot || epoch.defaultKeyRoot,
      timeSignature: epoch.defaultTimeSignature,
      singText: epoch.defaultSingText,
      vocalStyle: epoch.defaultVocalStyle,
      epochName: epoch.shortName,
      modeId: chosenMode.id,
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[var(--ui-ink)]">
          Select Musical Genre &amp; Orchestration Idiom
        </h2>
        <p className="mt-1 text-sm text-[var(--ui-ink-secondary)]">
          Choose from 17 distinct musical genres spanning classical, opera, jazz
          noir, chamber folk, modular ambient, and art rock. Selecting an idiom
          immediately updates the Conductor Multi-Stave Score and governs every
          movement rendered by Lyria 3.
        </p>
      </div>

      {/* Historical Epoch & Church Mode Quick-Presets */}
      <div className="space-y-2.5 rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-mono-tabular text-[11px] font-semibold text-[var(--ui-accent)]">
              Historical Epoch &amp; Church Mode Quick-Presets
            </div>
            <p className="text-[11px] text-[var(--ui-ink-muted)]">
              Pick a church mode, then click any era to apply its style, key center, meter, and idiomatic cast.
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs text-[var(--ui-ink-secondary)]">
            <span>Mode:</span>
            <select
              aria-label="Church mode for quick preset"
              value={presetModeId}
              onChange={(e) => setPresetModeId(e.target.value as ChurchModeId)}
              className="rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2 py-1 text-xs font-medium text-[var(--ui-ink)]"
            >
              {CHURCH_MODES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id} ({m.finalis})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
          {HISTORICAL_EPOCHS.map((ep) => {
            const selected = activeEpochId === ep.id;
            return (
              <button
                key={ep.id}
                type="button"
                onClick={() => handleEpochClick(ep)}
                className={`rounded border px-2.5 py-2 text-left transition-colors ${
                  selected
                    ? "border-[var(--ui-accent)] bg-[var(--ui-accent-soft)]"
                    : "border-[var(--ui-border)] bg-[var(--ui-surface)] hover:border-[var(--ui-accent)]"
                }`}
              >
                <div className="font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                  0{ep.order} · {ep.eraRange}
                </div>
                <div className="mt-0.5 truncate text-xs font-semibold text-[var(--ui-ink)]">
                  {ep.shortName}
                </div>
                <div className="text-[10px] text-[var(--ui-ink-secondary)]">
                  {presetModeId} · {ep.defaultTimeSignature}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-[var(--ui-border)] pb-3">
        {genreFilters.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => onSelectGenreFilter(cat)}
            className={`whitespace-nowrap rounded border px-2.5 py-1 text-xs font-medium transition-colors ${
              genreFilter === cat
                ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Active Genre Signature Summary & Optional Idiomatic Ensemble Loader */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] pb-3 text-xs">
        <div className="space-y-0.5">
          <div className="font-semibold text-[var(--ui-ink)]">
            Active Genre: {activeStyle.name} ({activeStyle.defaultTimeSignature}{" "}
            · {activeStyle.baseTempo} BPM · {activeStyle.preferredArticulation}
            {activeStyle.swingRatio > 0 ? " · Swung" : ""})
          </div>
          <div className="text-[var(--ui-ink-secondary)]">
            {activeStyle.harmonyFlavor} · Recommended ensemble:{" "}
            {activeStyle.recommendedInstruments
              .map((id) => INSTRUMENTS.find((x) => x.id === id)?.name ?? id)
              .join(", ")}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {hasPreviousActors && (
            <button
              type="button"
              onClick={onRevertCast}
              className="inline-flex shrink-0 items-center whitespace-nowrap rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
            >
              Revert Cast
            </button>
          )}
          <button
            type="button"
            onClick={() => onApplyStyleEnsemble(activeStyle.id)}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-accent)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-accent)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Re-Apply {activeStyle.name} Ensemble</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {ORCHESTRATION_STYLES.filter(
          (st) => genreFilter === "All" || st.genreCategory === genreFilter
        ).map((st) => {
          const selected = selectedStyleId === st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => {
                setActiveEpochId(null);
                onSelectStyle(st.id);
              }}
              className={`rounded border p-4 text-left transition-colors ${
                selected
                  ? "border-[var(--ui-accent)] bg-[var(--ui-accent-soft)]"
                  : "border-[var(--ui-border)] bg-[var(--ui-bg)] hover:border-[var(--ui-border-strong)]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tabular text-[10px] uppercase tracking-wider text-[var(--ui-accent-secondary)]">
                  {st.genreCategory}
                </span>
                <span className="font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                  {st.defaultTimeSignature} · {st.baseTempo} BPM
                  {st.swingRatio > 0 ? " · Swing" : ""}
                </span>
              </div>
              <div className="mt-1 font-display text-lg font-semibold text-[var(--ui-ink)]">
                {st.name}
              </div>
              <div className="mt-0.5 text-xs font-medium text-[var(--ui-accent)]">
                {st.subtitle}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
                {st.description}
              </p>
              <div className="mt-2.5 border-t border-[var(--ui-border)]/70 pt-2 text-[11px] text-[var(--ui-ink-muted)]">
                <span className="font-medium text-[var(--ui-ink)]">Idiom:</span>{" "}
                {st.harmonyFlavor}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
