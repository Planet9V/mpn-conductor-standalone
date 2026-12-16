"use client";

import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, SlidersHorizontal, Volume2 } from "lucide-react";
import {
  INSTRUMENTS,
  type ActorConfig,
  type ActorTimbreConfig,
  type InstrumentFamily,
  type InstrumentTimbrePresetId,
} from "@/lib/psychometric-calculus";
import {
  INSTRUMENT_TIMBRE_PRESET_LIST,
  buildDefaultTimbreConfig,
  normalizeInstrumentId,
  resolveInstrumentSynthMapping,
  sanitizeActorTimbreConfig,
  type ResolvedInstrumentSynthMapping,
} from "@/lib/instrument-mapper";

const FAMILY_LABELS: Array<{ family: InstrumentFamily; label: string }> = [
  { family: "strings", label: "Strings" },
  { family: "woodwinds", label: "Woodwinds" },
  { family: "brass", label: "Brass" },
  { family: "keyboard", label: "Keyboard & Plucked" },
  { family: "percussion", label: "Percussion" },
];

export interface TimbrePickerPatch {
  instrumentId?: string;
  timbre?: ActorTimbreConfig;
}

/**
 * Pure state-updater helper connecting TimbreInstrumentPicker selections back into
 * the studio/wizard ActorConfig[] roster by actorId without corrupting other actors.
 */
export function applyTimbrePickerSelectionToActors(
  actors: ActorConfig[],
  actorId: string,
  patch: TimbrePickerPatch
): ActorConfig[] {
  return actors.map((actor) => {
    if (actor.id !== actorId) return actor;
    const nextInstrumentId =
      patch.instrumentId !== undefined
        ? normalizeInstrumentId(patch.instrumentId)
        : actor.instrumentId;
    const nextTimbre =
      patch.timbre !== undefined
        ? sanitizeActorTimbreConfig(patch.timbre)
        : actor.timbre;
    return {
      ...actor,
      instrumentId: nextInstrumentId,
      ...(nextTimbre ? { timbre: nextTimbre } : {}),
    };
  });
}

export interface TimbreInstrumentPickerProps {
  actorId: string;
  actorName: string;
  instrumentId: string;
  timbre?: ActorTimbreConfig;
  styleId?: string;
  onChangeInstrument: (nextInstrumentId: string) => void;
  onChangeTimbre: (nextTimbre: ActorTimbreConfig) => void;
  onMappingChange?: (mapping: ResolvedInstrumentSynthMapping) => void;
  onAudition?: (mapping: ResolvedInstrumentSynthMapping) => void;
  compact?: boolean;
  hideInstrumentSelect?: boolean;
}

export function TimbreInstrumentPicker({
  actorId,
  actorName,
  instrumentId,
  timbre,
  styleId,
  onChangeInstrument,
  onChangeTimbre,
  onMappingChange,
  onAudition,
  compact = false,
  hideInstrumentSelect = false,
}: TimbreInstrumentPickerProps) {
  const [showFineShape, setShowFineShape] = useState(false);
  const [auditionPulse, setAuditionPulse] = useState(false);

  const normalizedInstId = useMemo(
    () => normalizeInstrumentId(instrumentId),
    [instrumentId]
  );
  const activeTimbre = useMemo(
    () => sanitizeActorTimbreConfig(timbre),
    [timbre]
  );

  const resolvedMapping = useMemo(
    () =>
      resolveInstrumentSynthMapping({
        actorId,
        instrumentId: normalizedInstId,
        timbre: activeTimbre,
        styleId,
      }),
    [actorId, normalizedInstId, activeTimbre, styleId]
  );

  const instrumentsByFamily = useMemo(
    () =>
      FAMILY_LABELS.map((group) => ({
        ...group,
        items: INSTRUMENTS.filter((inst) => inst.family === group.family),
      })).filter((g) => g.items.length > 0),
    []
  );

  const emitResolvedMapping = (next: {
    instrumentId?: string;
    timbre?: ActorTimbreConfig;
  }): ResolvedInstrumentSynthMapping => {
    const nextMapping = resolveInstrumentSynthMapping({
      actorId,
      instrumentId: next.instrumentId ?? normalizedInstId,
      timbre: next.timbre ?? activeTimbre,
      styleId,
    });
    onMappingChange?.(nextMapping);
    return nextMapping;
  };

  const handleInstrumentChange = (rawInstrumentId: string) => {
    const nextId = normalizeInstrumentId(rawInstrumentId);
    onChangeInstrument(nextId);
    emitResolvedMapping({ instrumentId: nextId });
  };

  const handleTimbreChange = (nextTimbre: ActorTimbreConfig) => {
    const clean = sanitizeActorTimbreConfig(nextTimbre);
    onChangeTimbre(clean);
    emitResolvedMapping({ timbre: clean });
  };

  const triggerAudition = (override?: {
    instrumentId?: string;
    timbre?: ActorTimbreConfig;
  }) => {
    if (!onAudition) return;
    const nextMapping = override
      ? emitResolvedMapping(override)
      : resolvedMapping;
    onAudition(nextMapping);
    setAuditionPulse(true);
    window.setTimeout(() => setAuditionPulse(false), 650);
  };

  return (
    <div
      data-testid={`timbre-instrument-picker-${actorId}`}
      className={compact ? "space-y-2.5" : "space-y-2.5"}
    >
      {!hideInstrumentSelect && (
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
            Assigned Orchestral Instrument
          </label>
          <select
            aria-label={`Instrument for ${actorName}`}
            value={normalizedInstId}
            onChange={(e) => handleInstrumentChange(e.target.value)}
            className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2 text-xs text-[var(--ui-ink)]"
          >
            {instrumentsByFamily.map((group) => (
              <optgroup key={group.family} label={group.label}>
                {group.items.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.name} (DISC {inst.discAffinity})
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
      )}

      <div
        className={
          compact
            ? "space-y-2.5"
            : "grid grid-cols-1 gap-3 border-t border-[var(--ui-border)] pt-2.5 sm:grid-cols-2"
        }
      >
        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
              Instrument Timbre
            </label>
            <span className="font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
              Tone.{resolvedMapping.toneSpec.synthType}
            </span>
          </div>
          <select
            aria-label={`Instrument timbre for ${actorName}`}
            value={activeTimbre.preset}
            onChange={(e) => {
              const nextPreset = e.target.value as InstrumentTimbrePresetId;
              handleTimbreChange(buildDefaultTimbreConfig(nextPreset));
            }}
            className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2 text-xs text-[var(--ui-ink)]"
          >
            {INSTRUMENT_TIMBRE_PRESET_LIST.map((tp) => (
              <option key={tp.id} value={tp.id}>
                {tp.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col justify-between">
          <div className="mb-1 flex items-center justify-between text-[11px]">
            <span className="font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
              Brightness
            </span>
            <span className="font-mono-tabular text-[var(--ui-ink-muted)]">
              {Math.round(activeTimbre.brightness * 100)}% ·{" "}
              {Math.round(resolvedMapping.toneSpec.filter.frequency)} Hz
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="range"
              aria-label={`Timbre brightness for ${actorName}`}
              min={0}
              max={1}
              step={0.05}
              value={activeTimbre.brightness}
              onChange={(e) =>
                handleTimbreChange({
                  ...activeTimbre,
                  brightness: Number(e.target.value),
                })
              }
              className="h-1.5 flex-1 cursor-pointer accent-[var(--ui-accent)]"
            />
            {onAudition && (
              <button
                type="button"
                onClick={() => triggerAudition()}
                className={`inline-flex shrink-0 items-center gap-1 rounded border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                  auditionPulse
                    ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                    : "border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-ink)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
                }`}
                title={`Audition ${resolvedMapping.instrumentDef.name} (${resolvedMapping.timbrePresetSpec.label})`}
              >
                <Volume2 className="h-3 w-3" />
                <span>{auditionPulse ? "Playing" : "Audition"}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Collapsible Fine Timbre Shaping (Resonance, Attack, Detune) */}
      <div>
        <button
          type="button"
          onClick={() => setShowFineShape((v) => !v)}
          className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
        >
          <SlidersHorizontal className="h-3 w-3" />
          <span>
            Fine Timbre Shape (Q {resolvedMapping.toneSpec.filter.Q.toFixed(1)} ·
            Atk {activeTimbre.attackScale.toFixed(2)}× ·{" "}
            {activeTimbre.detuneCents >= 0 ? "+" : ""}
            {Math.round(activeTimbre.detuneCents)}¢)
          </span>
          {showFineShape ? (
            <ChevronUp className="h-3 w-3" />
          ) : (
            <ChevronDown className="h-3 w-3" />
          )}
        </button>

        {showFineShape && (
          <div className="mt-2 grid grid-cols-1 gap-2.5 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-2.5 sm:grid-cols-3">
            <div>
              <div className="mb-1 flex items-center justify-between text-[10px]">
                <span className="font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                  Resonance
                </span>
                <span className="font-mono-tabular text-[var(--ui-ink-muted)]">
                  {Math.round(activeTimbre.resonance * 100)}%
                </span>
              </div>
              <input
                type="range"
                aria-label={`Timbre resonance for ${actorName}`}
                min={0}
                max={1}
                step={0.05}
                value={activeTimbre.resonance}
                onChange={(e) =>
                  handleTimbreChange({
                    ...activeTimbre,
                    resonance: Number(e.target.value),
                  })
                }
                className="h-1.5 w-full cursor-pointer accent-[var(--ui-accent)]"
              />
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between text-[10px]">
                <span className="font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                  Attack
                </span>
                <span className="font-mono-tabular text-[var(--ui-ink-muted)]">
                  {activeTimbre.attackScale.toFixed(2)}×
                </span>
              </div>
              <input
                type="range"
                aria-label={`Timbre attack for ${actorName}`}
                min={0.4}
                max={2.2}
                step={0.05}
                value={activeTimbre.attackScale}
                onChange={(e) =>
                  handleTimbreChange({
                    ...activeTimbre,
                    attackScale: Number(e.target.value),
                  })
                }
                className="h-1.5 w-full cursor-pointer accent-[var(--ui-accent)]"
              />
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between text-[10px]">
                <span className="font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                  Detune
                </span>
                <span className="font-mono-tabular text-[var(--ui-ink-muted)]">
                  {activeTimbre.detuneCents >= 0 ? "+" : ""}
                  {Math.round(activeTimbre.detuneCents)}¢
                </span>
              </div>
              <input
                type="range"
                aria-label={`Timbre detune for ${actorName}`}
                min={-25}
                max={25}
                step={1}
                value={activeTimbre.detuneCents}
                onChange={(e) =>
                  handleTimbreChange({
                    ...activeTimbre,
                    detuneCents: Number(e.target.value),
                  })
                }
                className="h-1.5 w-full cursor-pointer accent-[var(--ui-accent)]"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
