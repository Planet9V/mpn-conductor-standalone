"use client";

import React, { useEffect, useMemo } from "react";
import {
  Check,
  Mic2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  X,
} from "lucide-react";
import {
  DRAMATIC_VOICE_CAST,
  LACANIAN_DISCOURSE_SPECS,
  VOCAL_FACH_LIST,
  VOCAL_PERFORMANCE_MODES,
  buildActorPsychometricDossier,
  buildDefaultVocalProfileForMode,
  recommendVocalFachForActor,
  resolveActorVocalProfile,
  type ActorConfig,
  type ActorVocalProfile,
  type CognitiveBiasProfile,
  type CounterfactualDeltaSummary,
  type DISCProfile,
  type DarkTriadProfile,
  type DramaticVoiceName,
  type LacanianDiscourse,
  type OCEANProfile,
  type VocalFach,
  type VocalPerformanceMode,
} from "@/lib/psychometric-calculus";
import {
  deriveDefaultBiases,
  deriveDefaultDarkTriad,
  deriveDefaultOceanFromDisc,
} from "@/lib/p57-dialectic";
import type { ResolvedInstrumentSynthMapping } from "@/lib/instrument-mapper";
import { TimbreInstrumentPicker } from "./TimbreInstrumentPicker";
import { HelpTip, HelpTipInfoButton } from "./HelpTip";

interface PsychometricDrawerProps {
  open: boolean;
  actors: ActorConfig[];
  selectedActorId: string | null;
  onSelectActor: (actorId: string) => void;
  compareMode: "A" | "B";
  onChangeCompareMode: (mode: "A" | "B") => void;
  deltaSummary: CounterfactualDeltaSummary | null;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onAuditionCharacterBar?: () => void;
  onAuditionVocalSoloist?: (vocalProfile: ActorVocalProfile) => void;
  onAuditionInstrumentTimbre?: (mapping: ResolvedInstrumentSynthMapping) => void;
  onSyncInstrumentTimbre?: (mapping: ResolvedInstrumentSynthMapping) => void;
  styleId?: string;
  calculusAuthority: number;
  onUpdateDraftActor: (
    actorId: string,
    updater: (actor: ActorConfig) => ActorConfig
  ) => void;
  onRevertToBaseline: () => void;
  onApply: () => void;
  onClose: () => void;
}

const DISCOURSE_ORDER: LacanianDiscourse[] = [
  "Master",
  "University",
  "Hysteric",
  "Analyst",
];

function SliderRow({
  label,
  hint,
  value,
  min = 0.05,
  max = 0.98,
  step = 0.01,
  onChange,
}: {
  label: string;
  hint?: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[11px] font-medium text-[var(--ui-ink)]">
          {label}
          {hint && (
            <span className="ml-1.5 text-[10px] font-normal text-[var(--ui-ink-muted)]">
              {hint}
            </span>
          )}
        </span>
        <span className="font-mono-tabular text-[11px] font-semibold text-[var(--ui-ink-secondary)]">
          {value.toFixed(2)}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 w-full cursor-pointer accent-[var(--ui-accent)]"
      />
    </div>
  );
}

export function PsychometricDrawer({
  open,
  actors,
  selectedActorId,
  onSelectActor,
  compareMode,
  onChangeCompareMode,
  deltaSummary,
  isPlaying,
  onTogglePlay,
  onAuditionCharacterBar,
  onAuditionVocalSoloist,
  onAuditionInstrumentTimbre,
  onSyncInstrumentTimbre,
  styleId,
  calculusAuthority,
  onUpdateDraftActor,
  onRevertToBaseline,
  onApply,
  onClose,
}: PsychometricDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const activeActor = useMemo(
    () => actors.find((a) => a.id === selectedActorId) ?? actors[0] ?? null,
    [actors, selectedActorId]
  );

  const dossier = useMemo(
    () => (activeActor ? buildActorPsychometricDossier(activeActor) : null),
    [activeActor]
  );

  if (!open || !activeActor || !dossier) return null;

  const updateDisc = (key: keyof DISCProfile, val: number) => {
    onUpdateDraftActor(activeActor.id, (prev) => ({
      ...prev,
      disc: { ...prev.disc, [key]: Number(val.toFixed(2)) },
    }));
  };

  const updateOcean = (key: keyof OCEANProfile, val: number) => {
    onUpdateDraftActor(activeActor.id, (prev) => {
      const baseOcean = prev.ocean ?? deriveDefaultOceanFromDisc(prev.disc);
      return {
        ...prev,
        ocean: { ...baseOcean, [key]: Number(val.toFixed(2)) },
      };
    });
  };

  const updateDarkTriad = (key: keyof DarkTriadProfile, val: number) => {
    onUpdateDraftActor(activeActor.id, (prev) => {
      const baseDt = prev.darkTriad ?? deriveDefaultDarkTriad(prev.disc);
      return {
        ...prev,
        darkTriad: { ...baseDt, [key]: Number(val.toFixed(2)) },
      };
    });
  };

  const updateBias = (key: keyof CognitiveBiasProfile, val: number) => {
    onUpdateDraftActor(activeActor.id, (prev) => {
      const baseBiases = prev.biases ?? deriveDefaultBiases(prev.disc);
      return {
        ...prev,
        biases: { ...baseBiases, [key]: Number(val.toFixed(2)) },
      };
    });
  };

  const resolvedVocalProfile = resolveActorVocalProfile(
    activeActor,
    0,
    false,
    "art_song"
  );

  const updateVocalMode = (mode: VocalPerformanceMode) => {
    onUpdateDraftActor(activeActor.id, (prev) => {
      const existing = prev.vocalProfile;
      const fach = existing?.fach ?? recommendVocalFachForActor(prev, 0);
      const defaults = buildDefaultVocalProfileForMode(mode, fach);
      return {
        ...prev,
        vocalProfile: {
          ...defaults,
          tuningCents: existing?.tuningCents ?? defaults.tuningCents,
          psychometricCoupling:
            existing?.psychometricCoupling ?? defaults.psychometricCoupling,
        },
      };
    });
  };

  const updateVocalField = <K extends keyof ActorVocalProfile>(
    key: K,
    val: ActorVocalProfile[K]
  ) => {
    onUpdateDraftActor(activeActor.id, (prev) => {
      const base = resolveActorVocalProfile(prev, 0, false, "art_song");
      return {
        ...prev,
        vocalProfile: {
          ...base,
          [key]: val,
        },
      };
    });
  };

  const updateVoiceName = (voiceName: DramaticVoiceName) => {
    onUpdateDraftActor(activeActor.id, (prev) => ({
      ...prev,
      voiceName,
    }));
  };

  const updateDiscourse = (discourse: LacanianDiscourse) => {
    onUpdateDraftActor(activeActor.id, (prev) => ({
      ...prev,
      discourse,
    }));
  };

  const syncDerivedFromDisc = () => {
    onUpdateDraftActor(activeActor.id, (prev) => ({
      ...prev,
      ocean: deriveDefaultOceanFromDisc(prev.disc),
      darkTriad: deriveDefaultDarkTriad(prev.disc),
      biases: deriveDefaultBiases(prev.disc),
    }));
  };

  const formatSigned = (val: number, suffix = "", digits = 2) => {
    const sign = val > 0 ? "+" : "";
    return `${sign}${val.toFixed(digits)}${suffix}`;
  };

  return (
    <div
      className="velvet-backdrop fixed inset-0 z-40 flex justify-end bg-[var(--ui-inverse-bg)]/30 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Psychometric Editor — ${activeActor.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="velvet-drawer flex h-full w-full max-w-md flex-col border-l border-[var(--ui-border-strong)] bg-[var(--ui-bg)] shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--ui-border)] bg-[var(--ui-surface)] px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-accent)]">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>McKenney–Lacan Psychometric Editor</span>
            </div>
            <h2 className="font-display truncate text-lg font-semibold text-[var(--ui-ink)]">
              {activeActor.name}
            </h2>
            <p className="font-mono-tabular text-[11px] text-[var(--ui-ink-secondary)]">
              {dossier.discourse} [{dossier.discourseSpec.matheme}] · κ=
              {Math.round(calculusAuthority * 100)}%
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close psychometric drawer"
            className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-1.5 text-[var(--ui-ink-secondary)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Cast Switcher */}
        {actors.length > 1 && (
          <div className="flex gap-1.5 overflow-x-auto border-b border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] px-4 py-2">
            {actors.map((actor) => {
              const active = actor.id === activeActor.id;
              return (
                <button
                  key={actor.id}
                  type="button"
                  onClick={() => onSelectActor(actor.id)}
                  className={`shrink-0 whitespace-nowrap rounded border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                      : "border-[var(--ui-border-strong)] bg-[var(--ui-surface)] text-[var(--ui-ink-secondary)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-ink)]"
                  }`}
                >
                  {actor.name}
                </button>
              );
            })}
          </div>
        )}

        {/* Live A/B Counterfactual Bar + Empirical Delta Strip */}
        <div className="space-y-2.5 border-b border-[var(--ui-border)] bg-[var(--ui-surface)] px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <HelpTip id="psychometric.abCompare" showMobileIcon>
              <div
                className="inline-flex rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] p-0.5"
                role="group"
                aria-label="A/B Counterfactual Comparison"
              >
                <button
                  type="button"
                  onClick={() => onChangeCompareMode("A")}
                  className={`whitespace-nowrap rounded-sm px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    compareMode === "A"
                      ? "bg-[var(--ui-inverse-bg)] text-[var(--ui-inverse-ink)]"
                      : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                  }`}
                >
                  State A (Baseline)
                </button>
                <button
                  type="button"
                  onClick={() => onChangeCompareMode("B")}
                  className={`whitespace-nowrap rounded-sm px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    compareMode === "B"
                      ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                      : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                  }`}
                >
                  State B (Counterfactual)
                </button>
              </div>
            </HelpTip>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onTogglePlay}
                className="btn-sheen inline-flex items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-ink)] bg-[var(--ui-inverse-bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ui-inverse-ink)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] hover:border-[var(--ui-accent)]"
              >
                {isPlaying ? (
                  <Pause className="h-3 w-3" />
                ) : (
                  <Play className="h-3 w-3" />
                )}
                <span>{isPlaying ? "Pause" : `Play ${compareMode}`}</span>
              </button>
              {onAuditionCharacterBar && (
                <button
                  type="button"
                  onClick={onAuditionCharacterBar}
                  className="whitespace-nowrap rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-2 py-1 text-[11px] font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
                >
                  Solo Bar
                </button>
              )}
            </div>
          </div>

          {deltaSummary && (
            <div className="grid grid-cols-3 gap-x-3 gap-y-1.5 border-t border-[var(--ui-border)] pt-2 font-mono-tabular text-[10px]">
              <div>
                <div className="uppercase tracking-wider text-[var(--ui-ink-muted)]">
                  Pitch Δ
                </div>
                <div className="font-semibold text-[var(--ui-ink)]">
                  {deltaSummary.pitchDivergencePct.toFixed(1)}% (
                  {deltaSummary.changedMeasures}/{deltaSummary.totalMeasures} m)
                </div>
              </div>
              <div>
                <div className="uppercase tracking-wider text-[var(--ui-ink-muted)]">
                  Dissonance Δ
                </div>
                <div className="font-semibold text-[var(--ui-ink)]">
                  {formatSigned(deltaSummary.meanDissonanceDelta * 100, "%", 1)}
                </div>
              </div>
              <div>
                <div className="uppercase tracking-wider text-[var(--ui-ink-muted)]">
                  Scansions
                </div>
                <div className="font-semibold text-[var(--ui-accent)]">
                  {deltaSummary.scansionCountA} → {deltaSummary.scansionCountB}
                </div>
              </div>
              <div>
                <div className="uppercase tracking-wider text-[var(--ui-ink-muted)]">
                  Rest Δ
                </div>
                <div className="font-semibold text-[var(--ui-ink)]">
                  {formatSigned(deltaSummary.restRatioDelta * 100, "%", 1)}
                </div>
              </div>
              <div>
                <div className="uppercase tracking-wider text-[var(--ui-ink-muted)]">
                  Spectral Δ
                </div>
                <div className="font-semibold text-[var(--ui-ink)]">
                  {formatSigned(deltaSummary.spectralTiltDeltaHz, " Hz", 0)}
                </div>
              </div>
              <div>
                <div className="uppercase tracking-wider text-[var(--ui-ink-muted)]">
                  Detune Δ
                </div>
                <div className="font-semibold text-[var(--ui-ink)]">
                  {formatSigned(deltaSummary.detuneDeltaCents, "¢", 1)}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Scrollable Parameter Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
          {/* 0. Orchestral Instrument & Tone.js Timbre Voicing */}
          <section className="space-y-2.5 border-b border-[var(--ui-border)] pb-4">
            <h3 className="flex items-center gap-1.5 font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Instrument &amp; Tone.js Timbre Voicing</span>
            </h3>
            <TimbreInstrumentPicker
              compact
              actorId={activeActor.id}
              actorName={activeActor.name}
              instrumentId={activeActor.instrumentId}
              timbre={activeActor.timbre}
              styleId={styleId}
              onChangeInstrument={(nextInstrumentId) =>
                onUpdateDraftActor(activeActor.id, (prev) => ({
                  ...prev,
                  instrumentId: nextInstrumentId,
                }))
              }
              onChangeTimbre={(nextTimbre) =>
                onUpdateDraftActor(activeActor.id, (prev) => ({
                  ...prev,
                  timbre: nextTimbre,
                }))
              }
              onMappingChange={onSyncInstrumentTimbre}
              onAudition={onAuditionInstrumentTimbre}
            />
          </section>

          {/* 1. Per-Character Vocal Soloist & Acoustic Tuning */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-accent-secondary)]">
                <Mic2 className="h-3.5 w-3.5" />
                <span>I. Vocal Soloist &amp; Acoustic Tuning</span>
              </h3>
              {resolvedVocalProfile.mode !== "spoken" &&
                onAuditionVocalSoloist && (
                  <button
                    type="button"
                    onClick={() => onAuditionVocalSoloist(resolvedVocalProfile)}
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-accent)] bg-[var(--ui-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ui-accent)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)]"
                  >
                    <Volume2 className="h-3 w-3" />
                    <span>Audition Solo Voice</span>
                  </button>
                )}
            </div>

            {/* 5 Vocal Performance Modes */}
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {VOCAL_PERFORMANCE_MODES.map((m) => {
                const selected = resolvedVocalProfile.mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => updateVocalMode(m.id)}
                    className={`rounded border p-2 text-left transition-colors ${
                      selected
                        ? "border-[var(--ui-accent)] bg-[var(--ui-surface)] text-[var(--ui-ink)]"
                        : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-secondary)] hover:border-[var(--ui-border-strong)]"
                    }`}
                  >
                    <div className="text-[11px] font-semibold">{m.name}</div>
                    <div className="mt-0.5 line-clamp-1 text-[10px] text-[var(--ui-ink-muted)]">
                      {m.hint}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Cast TTS Voice & Vocal Fach Register */}
            <div className="space-y-2 border-t border-[var(--ui-border)] pt-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[var(--ui-ink)]">
                  Cast Voice Timbre (TTS)
                </span>
                <select
                  aria-label={`Cast voice timbre for ${activeActor.name}`}
                  value={activeActor.voiceName ?? "Charon"}
                  onChange={(e) =>
                    updateVoiceName(e.target.value as DramaticVoiceName)
                  }
                  className="w-44 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2 py-1 text-[11px] text-[var(--ui-ink)]"
                >
                  {DRAMATIC_VOICE_CAST.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label} — {v.timbre}
                    </option>
                  ))}
                </select>
              </div>

              {resolvedVocalProfile.mode !== "spoken" && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-[var(--ui-ink)]">
                      Vocal Fach / Tessitura
                    </span>
                    <span className="font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                      Formant &amp; Octave Register
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {VOCAL_FACH_LIST.map((fach) => {
                      const active = resolvedVocalProfile.fach === fach.id;
                      return (
                        <button
                          key={fach.id}
                          type="button"
                          onClick={() =>
                            updateVocalField("fach", fach.id as VocalFach)
                          }
                          className={`rounded border px-2 py-1 text-left transition-colors ${
                            active
                              ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                              : "border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-ink-secondary)] hover:border-[var(--ui-accent)]"
                          }`}
                        >
                          <div className="text-[10.5px] font-semibold">
                            {fach.label}
                          </div>
                          <div
                            className={`font-mono-tabular text-[9.5px] ${
                              active ? "text-[var(--ui-accent-ink)]/85" : "text-[var(--ui-ink-muted)]"
                            }`}
                          >
                            {fach.rangeLabel}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Individual Vocal Acoustic Tuning Sliders */}
            <div className="space-y-2 border-t border-[var(--ui-border)] pt-2.5">
              <div className="space-y-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[11px] font-medium text-[var(--ui-ink)]">
                    Pitch Tuning
                    <span className="ml-1.5 text-[10px] font-normal text-[var(--ui-ink-muted)]">
                      Individual intonation offset (-50¢ to +50¢)
                    </span>
                  </span>
                  <span className="font-mono-tabular text-[11px] font-semibold text-[var(--ui-ink-secondary)]">
                    {resolvedVocalProfile.tuningCents > 0 ? "+" : ""}
                    {Math.round(resolvedVocalProfile.tuningCents)}¢
                  </span>
                </div>
                <input
                  type="range"
                  min={-50}
                  max={50}
                  step={1}
                  value={resolvedVocalProfile.tuningCents}
                  onChange={(e) =>
                    updateVocalField("tuningCents", Number(e.target.value))
                  }
                  className="h-1.5 w-full cursor-pointer accent-[var(--ui-accent)]"
                />
              </div>

              {resolvedVocalProfile.mode !== "spoken" && (
                <>
                  <SliderRow
                    label="Vibrato Depth"
                    hint="Vocal modulation bloom"
                    value={resolvedVocalProfile.vibratoDepth}
                    min={0}
                    max={1}
                    onChange={(v) =>
                      updateVocalField("vibratoDepth", Number(v.toFixed(2)))
                    }
                  />
                  <SliderRow
                    label="Vibrato Rate (Hz)"
                    hint="Oscillation tempo"
                    value={resolvedVocalProfile.vibratoRateHz}
                    min={3.5}
                    max={7.8}
                    step={0.1}
                    onChange={(v) =>
                      updateVocalField("vibratoRateHz", Number(v.toFixed(1)))
                    }
                  />
                  <SliderRow
                    label="Breathiness"
                    hint="Glottal air aspiration"
                    value={resolvedVocalProfile.breathiness}
                    min={0}
                    max={0.85}
                    onChange={(v) =>
                      updateVocalField("breathiness", Number(v.toFixed(2)))
                    }
                  />
                </>
              )}

              <SliderRow
                label="Timbre Brightness"
                hint="Formant & spectral tilt (dark ↔ crystalline)"
                value={resolvedVocalProfile.timbreBrightness}
                min={0.05}
                max={0.98}
                onChange={(v) =>
                  updateVocalField("timbreBrightness", Number(v.toFixed(2)))
                }
              />
              <SliderRow
                label="Projection Gain"
                hint="Soloist balance against ensemble"
                value={resolvedVocalProfile.projectionGain}
                min={0.5}
                max={1.4}
                step={0.02}
                onChange={(v) =>
                  updateVocalField("projectionGain", Number(v.toFixed(2)))
                }
              />
              <SliderRow
                label="Psychometric & Dialogue Coupling"
                hint="How strongly trauma, Ising J & interlocutors reshape voice"
                value={resolvedVocalProfile.psychometricCoupling}
                min={0}
                max={1}
                onChange={(v) =>
                  updateVocalField("psychometricCoupling", Number(v.toFixed(2)))
                }
              />
            </div>
          </section>

          {/* 2. Lacanian Discourse */}
          <section className="space-y-2 border-t border-[var(--ui-border)] pt-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <HelpTip id="psychometric.discourse">
                  <h3 className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-accent)]">
                    II. Lacanian Discourse Structure
                  </h3>
                </HelpTip>
                <HelpTipInfoButton id="psychometric.discourse" />
              </div>
              <span className="font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                {dossier.discourseSpec.agent}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DISCOURSE_ORDER.map((disc) => {
                const spec = LACANIAN_DISCOURSE_SPECS[disc];
                const isSelected = dossier.discourse === disc;
                return (
                  <button
                    key={disc}
                    type="button"
                    onClick={() => updateDiscourse(disc)}
                    className={`rounded border p-2 text-left transition-colors ${
                      isSelected
                        ? "border-[var(--ui-accent)] bg-[var(--ui-surface)] text-[var(--ui-ink)]"
                        : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-secondary)] hover:border-[var(--ui-border-strong)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold">{disc}</span>
                      <span
                        className={`font-mono-tabular text-[10px] ${
                          isSelected ? "text-[var(--ui-accent)]" : "text-[var(--ui-ink-muted)]"
                        }`}
                      >
                        {spec.matheme}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[10px] leading-snug text-[var(--ui-ink-secondary)]">
                      {spec.musicalLaw}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. DISC Behavioral Vector */}
          <section className="space-y-2.5 border-t border-[var(--ui-border)] pt-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <HelpTip id="psychometric.disc">
                  <h3 className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink)]">
                    III. DISC Behavioral Vector
                  </h3>
                </HelpTip>
                <HelpTipInfoButton id="psychometric.disc" />
              </div>
              <button
                type="button"
                onClick={syncDerivedFromDisc}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--ui-ink-secondary)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Sync OCEAN / DT</span>
              </button>
            </div>
            <div className="space-y-2">
              <SliderRow
                label="D · Dominance"
                hint="Register power & velocity"
                value={activeActor.disc.D}
                onChange={(v) => updateDisc("D", v)}
              />
              <SliderRow
                label="I · Influence"
                hint="Ornamental buoyancy"
                value={activeActor.disc.I}
                onChange={(v) => updateDisc("I", v)}
              />
              <SliderRow
                label="S · Steadiness"
                hint="Legato & harmonic grounding"
                value={activeActor.disc.S}
                onChange={(v) => updateDisc("S", v)}
              />
              <SliderRow
                label="C · Compliance"
                hint="Rhythmic quantization"
                value={activeActor.disc.C}
                onChange={(v) => updateDisc("C", v)}
              />
            </div>
          </section>

          {/* 4. Cybernetic Big Five (OCEAN) & GRU Gates */}
          <section className="space-y-2.5 border-t border-[var(--ui-border)] pt-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <HelpTip id="psychometric.ocean">
                  <h3 className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink)]">
                    IV. Cybernetic Big Five &amp; GRU Gates
                  </h3>
                </HelpTip>
                <HelpTipInfoButton id="psychometric.ocean" />
              </div>
              <span className="font-mono-tabular text-[10px] font-semibold text-[var(--ui-accent-secondary)]">
                r={dossier.gruResetGate.toFixed(2)} · z=
                {dossier.gruUpdateGate.toFixed(2)}
              </span>
            </div>
            <div className="space-y-2">
              <SliderRow
                label="O · Openness"
                hint="GRU reset gate rᵢ · harmonic extensions"
                value={dossier.ocean.O}
                onChange={(v) => updateOcean("O", v)}
              />
              <SliderRow
                label="C · Conscientiousness"
                hint="GRU update gate zᵢ · crisp attack"
                value={dossier.ocean.C}
                onChange={(v) => updateOcean("C", v)}
              />
              <SliderRow
                label="E · Extraversion"
                hint="Projection & dynamic presence"
                value={dossier.ocean.E}
                onChange={(v) => updateOcean("E", v)}
              />
              <SliderRow
                label="A · Agreeableness"
                hint="Consonance & spectral warmth"
                value={dossier.ocean.A}
                onChange={(v) => updateOcean("A", v)}
              />
              <SliderRow
                label="N · Neuroticism"
                hint="Vibrato tremor & rubato instability"
                value={dossier.ocean.N}
                onChange={(v) => updateOcean("N", v)}
              />
            </div>
          </section>

          {/* 5. Dark Triad Operators */}
          <section className="space-y-2.5 border-t border-[var(--ui-border)] pt-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <HelpTip id="psychometric.darkTriad">
                  <h3 className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-accent)]">
                    V. Dark Triad Chromatic Operators
                  </h3>
                </HelpTip>
                <HelpTipInfoButton id="psychometric.darkTriad" />
              </div>
              <span className="font-mono-tabular text-[10px] font-semibold text-[var(--ui-accent)]">
                DT={dossier.darkTriadComposite.toFixed(2)}
                {dossier.dominantDarkTriad
                  ? ` (${dossier.dominantDarkTriad})`
                  : ""}
              </span>
            </div>
            <div className="space-y-2">
              <SliderRow
                label="Machiavellianism"
                hint="Semitone chromatic enclosure & grit"
                value={dossier.darkTriad.machiavellianism}
                min={0.02}
                max={0.95}
                onChange={(v) => updateDarkTriad("machiavellianism", v)}
              />
              <SliderRow
                label="Narcissism"
                hint="Registral up-octave dominance & lift"
                value={dossier.darkTriad.narcissism}
                min={0.02}
                max={0.95}
                onChange={(v) => updateDarkTriad("narcissism", v)}
              />
              <SliderRow
                label="Psychopathy"
                hint="Tritone fracture & sharp staccato cut"
                value={dossier.darkTriad.psychopathy}
                min={0.02}
                max={0.95}
                onChange={(v) => updateDarkTriad("psychopathy", v)}
              />
            </div>
          </section>

          {/* 6. Cognitive Biases */}
          <section className="space-y-2.5 border-t border-[var(--ui-border)] pt-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <HelpTip id="psychometric.biases">
                  <h3 className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink)]">
                    VI. Cognitive Bias Modulators
                  </h3>
                </HelpTip>
                <HelpTipInfoButton id="psychometric.biases" />
              </div>
              <span className="font-mono-tabular text-[10px] text-[var(--ui-ink-secondary)]">
                {dossier.dominantBias
                  ? `${dossier.dominantBias.glyph} ${dossier.dominantBias.name}`
                  : "Balanced"}
              </span>
            </div>
            <div className="space-y-2">
              <SliderRow
                label="Confirmation Bias (⟳)"
                hint="Ostinato pitch lock"
                value={dossier.biases.confirmation}
                onChange={(v) => updateBias("confirmation", v)}
              />
              <SliderRow
                label="Anchoring (⚓)"
                hint="Pedal-tone gravity"
                value={dossier.biases.anchoring}
                onChange={(v) => updateBias("anchoring", v)}
              />
              <SliderRow
                label="Scarcity Bias (»)"
                hint="Compressed rhythmic haste"
                value={dossier.biases.scarcity}
                onChange={(v) => updateBias("scarcity", v)}
              />
              <SliderRow
                label="Sunk Cost (↺)"
                hint="Obsessive motif persistence"
                value={dossier.biases.sunkCost}
                onChange={(v) => updateBias("sunkCost", v)}
              />
              <SliderRow
                label="Authority Bias"
                hint="Cadential obedience"
                value={dossier.biases.authority}
                onChange={(v) => updateBias("authority", v)}
              />
              <SliderRow
                label="Affect Heuristic"
                hint="Dynamic & intervallic exaggeration"
                value={dossier.biases.affectHeuristic}
                onChange={(v) => updateBias("affectHeuristic", v)}
              />
            </div>
          </section>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-2 border-t border-[var(--ui-border)] bg-[var(--ui-surface)] px-4 py-3">
          <button
            type="button"
            onClick={onRevertToBaseline}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 py-1.5 text-xs font-medium text-[var(--ui-ink-secondary)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-ink)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Revert to A</span>
          </button>

          <button
            type="button"
            onClick={onApply}
            className="btn-sheen inline-flex items-center gap-1.5 whitespace-nowrap rounded bg-[var(--ui-accent)] px-4 py-1.5 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Apply to Scene</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
