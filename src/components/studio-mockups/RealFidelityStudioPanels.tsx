"use client";

import React, { useState } from "react";
import {
  Download,
  FileAudio,
  FileCode,
  FileText,
  Mic2,
  Music,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import type {
  StudioSceneCard,
  ViewportPreset,
} from "@/lib/studio-mockup-data";
import { MiniScoreStage } from "./MockupSharedControls";

export interface MockupStudioLiveState {
  scenes: StudioSceneCard[];
  activeScene: StudioSceneCard;
  onSelectScene: (id: string) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  calculusAuthority: number;
  onCalculusAuthorityChange: (val: number) => void;
  traumaDelta: number;
  entropyDelta: number;
  onInjectPerturbation: (dTrauma: number, dEntropy: number, label: string) => void;
  onResetPerturbations: () => void;
  activePerturbations: string[];
  lyriaEngine: "lyria-3-pro-preview" | "lyria-3-clip-preview" | "score_exact";
  onLyriaEngineChange: (
    engine: "lyria-3-pro-preview" | "lyria-3-clip-preview" | "score_exact"
  ) => void;
  renderStatusMsg: string | null;
  onTriggerRender: (mode: "music_and_voices" | "music_only" | "voices_only") => void;
  genreStyle: string;
  onGenreStyleChange: (style: string) => void;
  language: string;
  onLanguageChange: (lang: string) => void;
  keyRoot: string;
  onKeyRootChange: (key: string) => void;
  timeSig: string;
  onTimeSigChange: (sig: string) => void;
  scriptDraft: string;
  onScriptDraftChange: (text: string) => void;
  continuityGamma: number;
  onContinuityGammaChange: (v: number) => void;
}

const GENRE_OPTIONS = [
  "Symphonic Tragedy",
  "Chamber Noir",
  "Expressionist Pit",
  "Baroque Counterpoint",
  "Minimalist Glass",
  "Jazz Noir Ensemble",
];

const LANGUAGE_OPTIONS = [
  "English (Original)",
  "Italian (Opera)",
  "German (Lieder)",
  "French (Chanson)",
];

const INSTRUMENT_OPTIONS = [
  "Solo Cello",
  "Violin I",
  "Viola",
  "French Horn",
  "Bass Clarinet",
  "Oboe",
  "Bassoon",
  "Concert Harp",
  "Piano",
];

const VOICE_OPTIONS = ["Algenib", "Aoede", "Charon", "Despina", "Fenrir", "Orus"];

/**
 * Full-fidelity Setup, Cast & Script Panel (Genre, Language, Key, Meter,
 * Cast Instruments & Voices with hover RSI preview, and live Script Libretto Editor).
 */
export function PanelSetupCast(props: {
  state: MockupStudioLiveState;
  viewport: ViewportPreset;
  compact?: boolean;
}) {
  const { state, viewport, compact = false } = props;
  const { activeScene } = state;
  const isPhone = viewport === "phone";
  const [castAssignments, setCastAssignments] = useState<
    Record<string, { instrument: string; voice: string }>
  >({});

  const getCast = (name: string, fallbackInst: string, fallbackVoice: string) =>
    castAssignments[name] ?? { instrument: fallbackInst, voice: fallbackVoice };

  return (
    <div className="space-y-4">
      {/* Orchestration Parameters Grid */}
      <div
        className={`grid gap-2.5 ${
          isPhone ? "grid-cols-1" : compact ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-4"
        }`}
      >
        <label className="block text-xs">
          <span className="text-[11px] text-[var(--ui-ink-muted)]">
            Orchestration Style
          </span>
          <select
            value={state.genreStyle}
            onChange={(e) => state.onGenreStyleChange(e.target.value)}
            className="mt-1 h-9 w-full rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 text-xs font-medium text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
          >
            {GENRE_OPTIONS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs">
          <span className="text-[11px] text-[var(--ui-ink-muted)]">
            Performance Language
          </span>
          <select
            value={state.language}
            onChange={(e) => state.onLanguageChange(e.target.value)}
            className="mt-1 h-9 w-full rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 text-xs font-medium text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
          >
            {LANGUAGE_OPTIONS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs">
          <span className="text-[11px] text-[var(--ui-ink-muted)]">
            Key Center
          </span>
          <select
            value={state.keyRoot}
            onChange={(e) => state.onKeyRootChange(e.target.value)}
            className="mt-1 h-9 w-full rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 text-xs font-medium text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
          >
            {["C Minor", "D Minor", "F# Minor", "G Minor", "B Minor", "Eb Major"].map(
              (k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              )
            )}
          </select>
        </label>

        <label className="block text-xs">
          <span className="text-[11px] text-[var(--ui-ink-muted)]">Meter</span>
          <select
            value={state.timeSig}
            onChange={(e) => state.onTimeSigChange(e.target.value)}
            className="mt-1 h-9 w-full rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 text-xs font-medium text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
          >
            {["4/4", "3/4", "6/8", "5/4", "7/8"].map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Cast Instruments & Voices Mapping */}
      <div className="border-t border-[var(--ui-border)] pt-3">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-semibold text-[var(--ui-ink)]">
            Cast Instruments & Dramatic Voices
          </span>
          <span className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
            {activeScene.cast.length} active roles
          </span>
        </div>
        <div className="divide-y divide-[var(--ui-border)] rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)]/50">
          {activeScene.cast.map((actor) => {
            const current = getCast(actor.name, actor.instrument, actor.voice);
            return (
              <div
                key={actor.name}
                className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 ${
                  isPhone ? "flex-col items-stretch" : ""
                }`}
              >
                <div className="min-w-[110px]">
                  <div className="text-xs font-semibold text-[var(--ui-ink)]">
                    {actor.name}
                  </div>
                  <div className="font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                    {activeScene.register} Register · Speech-First
                  </div>
                </div>
                <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
                  <select
                    aria-label={`${actor.name} instrument`}
                    value={current.instrument}
                    onChange={(e) =>
                      setCastAssignments((prev) => ({
                        ...prev,
                        [actor.name]: { ...current, instrument: e.target.value },
                      }))
                    }
                    className="h-8 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 text-xs text-[var(--ui-ink)]"
                  >
                    {INSTRUMENT_OPTIONS.map((inst) => (
                      <option key={inst} value={inst}>
                        {inst}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label={`${actor.name} dramatic voice`}
                    value={current.voice}
                    onChange={(e) =>
                      setCastAssignments((prev) => ({
                        ...prev,
                        [actor.name]: { ...current, voice: e.target.value },
                      }))
                    }
                    className="h-8 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 text-xs text-[var(--ui-ink)]"
                  >
                    {VOICE_OPTIONS.map((v) => (
                      <option key={v} value={v}>
                        Voice: {v}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Script Libretto Editor */}
      <div className="border-t border-[var(--ui-border)] pt-3">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <label
            htmlFor="mockup-libretto-editor"
            className="font-semibold text-[var(--ui-ink)]"
          >
            Scene Libretto & Dialogue
          </label>
          <span className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
            {state.scriptDraft.trim().split(/\s+/).filter(Boolean).length} words
            · Live McKenney-Lacan sync
          </span>
        </div>
        <textarea
          id="mockup-libretto-editor"
          rows={compact ? 3 : 4}
          value={state.scriptDraft}
          onChange={(e) => state.onScriptDraftChange(e.target.value)}
          className="w-full rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] p-2.5 text-xs leading-relaxed text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
        />
      </div>
    </div>
  );
}

/**
 * Full-fidelity Production & Multi-Track Studio Audio Mixer Panel
 * (Lyria 3 Pro / Clip / Exact Score engine, render actions, stem faders, mute/solo, voice ducking).
 */
export function PanelProductionMixer(props: {
  state: MockupStudioLiveState;
  viewport: ViewportPreset;
  compact?: boolean;
}) {
  const { state, viewport, compact = false } = props;
  const isPhone = viewport === "phone";
  const [renderScope, setRenderScope] = useState<"scene" | "act" | "play">(
    "scene"
  );
  const [stems, setStems] = useState([
    { id: "lyria", label: "Lyria 3 Orchestra", gain: 82, muted: false, solo: false },
    { id: "voices", label: "Dramatic Voices", gain: 92, muted: false, solo: false },
    { id: "synth", label: "Score Synth Guide", gain: 45, muted: true, solo: false },
    { id: "reverb", label: "Concert Hall Bus", gain: 58, muted: false, solo: false },
  ]);
  const [duckingDb, setDuckingDb] = useState(-6);

  const updateStem = (
    id: string,
    patch: Partial<{ gain: number; muted: boolean; solo: boolean }>
  ) => {
    setStems((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  return (
    <div className="space-y-4">
      {/* Engine & Scope Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          role="group"
          aria-label="Audio engine selector"
          className="inline-flex flex-wrap items-center rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] p-0.5"
        >
          {(
            [
              { id: "lyria-3-pro-preview", label: "Lyria 3 Pro" },
              { id: "lyria-3-clip-preview", label: "Lyria 3 Clip" },
              { id: "score_exact", label: "Exact Score Synth" },
            ] as const
          ).map((eng) => (
            <button
              key={eng.id}
              type="button"
              onClick={() => state.onLyriaEngineChange(eng.id)}
              className={`whitespace-nowrap rounded px-2.5 py-1.5 text-xs font-medium transition-colors ${
                state.lyriaEngine === eng.id
                  ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                  : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
              }`}
            >
              {eng.label}
            </button>
          ))}
        </div>

        <select
          aria-label="Render scope"
          value={renderScope}
          onChange={(e) =>
            setRenderScope(e.target.value as "scene" | "act" | "play")
          }
          className="h-9 rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 text-xs font-medium text-[var(--ui-ink)]"
        >
          <option value="scene">Scope: Active Scene</option>
          <option value="act">Scope: Current Act</option>
          <option value="play">Scope: Entire Play Suite</option>
        </select>
      </div>

      {/* Render Action Buttons */}
      <div
        className={`grid gap-2 ${
          isPhone ? "grid-cols-1" : "grid-cols-3"
        }`}
      >
        <button
          type="button"
          onClick={() => state.onTriggerRender("music_and_voices")}
          className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-[var(--ui-accent)] px-3 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
        >
          <Music className="h-3.5 w-3.5" />
          <span>Render Music + Voices</span>
        </button>
        <button
          type="button"
          onClick={() => state.onTriggerRender("music_only")}
          className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
        >
          <FileAudio className="h-3.5 w-3.5" />
          <span>Lyria 3 Music Only</span>
        </button>
        <button
          type="button"
          onClick={() => state.onTriggerRender("voices_only")}
          className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
        >
          <Mic2 className="h-3.5 w-3.5" />
          <span>Dramatic Voices Only</span>
        </button>
      </div>

      {state.renderStatusMsg && (
        <div className="font-mono-tabular rounded-md border border-[var(--ui-border)] bg-[var(--ui-accent-soft)] px-3 py-2 text-xs text-[var(--ui-ink)]">
          {state.renderStatusMsg}
        </div>
      )}

      {/* Multi-Track Studio Audio Mixer */}
      <div className="border-t border-[var(--ui-border)] pt-3">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[var(--ui-ink)]">
            Studio Audio Mixer & Stem Balance
          </span>
          <label className="inline-flex items-center gap-2 font-mono-tabular text-[11px] text-[var(--ui-ink-secondary)]">
            <span>Voice Ducking {duckingDb} dB</span>
            <input
              type="range"
              min={-14}
              max={0}
              value={duckingDb}
              onChange={(e) => setDuckingDb(Number(e.target.value))}
              className="archival-slider w-20"
            />
          </label>
        </div>

        <div
          className={`grid gap-2.5 ${
            isPhone || compact ? "grid-cols-1" : "grid-cols-2"
          }`}
        >
          {stems.map((stem) => (
            <div
              key={stem.id}
              className="rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)]/60 p-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-medium text-[var(--ui-ink)]">
                  {stem.label}
                </span>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => updateStem(stem.id, { muted: !stem.muted })}
                    aria-label={`Mute ${stem.label}`}
                    className={`flex h-6 w-6 items-center justify-center rounded border text-[10px] font-semibold ${
                      stem.muted
                        ? "border-red-500/50 bg-red-500/10 text-red-600 dark:text-red-400"
                        : "border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-ink-muted)]"
                    }`}
                  >
                    {stem.muted ? (
                      <VolumeX className="h-3 w-3" />
                    ) : (
                      <Volume2 className="h-3 w-3" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateStem(stem.id, { solo: !stem.solo })}
                    aria-label={`Solo ${stem.label}`}
                    className={`h-6 rounded border px-1.5 font-mono-tabular text-[10px] font-semibold ${
                      stem.solo
                        ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                        : "border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-ink-muted)]"
                    }`}
                  >
                    S
                  </button>
                </div>
              </div>
              <div className="mt-2 flex items-center gap-2.5">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={stem.muted ? 0 : stem.gain}
                  onChange={(e) =>
                    updateStem(stem.id, {
                      gain: Number(e.target.value),
                      muted: false,
                    })
                  }
                  aria-label={`${stem.label} gain`}
                  className="archival-slider flex-1"
                />
                <span className="font-mono-tabular w-9 text-right text-[11px] text-[var(--ui-ink-secondary)]">
                  {stem.muted ? "MUTE" : `${stem.gain}%`}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Export Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ui-border)] pt-3 text-xs">
        <span className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
          Archive: {state.activeScene.hasLyriaAudio ? "Saved in browser & server" : "Not yet saved"}
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => state.onTriggerRender("music_only")}
            className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 text-xs text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
          >
            <Download className="h-3 w-3" />
            <span>Master MP3</span>
          </button>
          <button
            type="button"
            onClick={() => state.onTriggerRender("music_and_voices")}
            className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 text-xs text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
          >
            <Download className="h-3 w-3" />
            <span>Mixed WAV</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Full-fidelity Engraved Conductor Score Panel with Calculus Authority κ slider,
 * live McKenney-Lacan telemetry, and MIDI/PDF exports.
 */
export function PanelConductorScore(props: {
  state: MockupStudioLiveState;
  viewport: ViewportPreset;
  compact?: boolean;
}) {
  const { state, viewport, compact = false } = props;
  const isPhone = viewport === "phone";
  const effectiveTrauma = Math.min(
    1,
    Math.max(0, state.activeScene.trauma + state.traumaDelta)
  );
  const effectiveEntropy = Math.min(
    1,
    Math.max(0, state.activeScene.entropy + state.entropyDelta)
  );
  const lyapunov = Number(
    (
      effectiveTrauma * 0.72 +
      effectiveEntropy * 0.64 -
      state.activeScene.stability * 0.78
    ).toFixed(2)
  );

  const previewScene: StudioSceneCard = {
    ...state.activeScene,
    trauma: effectiveTrauma,
    entropy: effectiveEntropy,
    keySignature: state.keyRoot,
    timeSignature: state.timeSig,
    styleName: state.genreStyle,
  };

  return (
    <div className="space-y-3">
      {/* Score Control Strip: Calculus Authority κ + Exports */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex min-w-[210px] flex-1 items-center gap-2.5 text-xs">
          <Sliders className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent)]" />
          <span className="shrink-0 font-medium text-[var(--ui-ink)]">
            Calculus Authority (κ)
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(state.calculusAuthority * 100)}
            onChange={(e) =>
              state.onCalculusAuthorityChange(Number(e.target.value) / 100)
            }
            className="archival-slider max-w-[160px]"
          />
          <span className="font-mono-tabular w-9 text-[11px] font-semibold text-[var(--ui-ink)]">
            {Math.round(state.calculusAuthority * 100)}%
          </span>
        </label>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => state.onTriggerRender("music_only")}
            className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 text-xs font-medium text-[var(--ui-ink-secondary)] hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-ink)]"
          >
            <FileCode className="h-3.5 w-3.5" />
            <span>MIDI</span>
          </button>
          <button
            type="button"
            onClick={() => state.onTriggerRender("music_only")}
            className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 text-xs font-medium text-[var(--ui-ink-secondary)] hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-ink)]"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>PDF Score</span>
          </button>
        </div>
      </div>

      {/* Engraved Multi-Stave Canvas */}
      <MiniScoreStage
        scene={previewScene}
        isPlaying={state.isPlaying}
        onTogglePlay={state.onTogglePlay}
        compact={compact || isPhone}
      />

      {/* Tabular Psychometric & Catastrophe Strip */}
      <div
        className={`grid gap-2 border-t border-[var(--ui-border)] pt-2.5 font-mono-tabular text-xs ${
          isPhone ? "grid-cols-2" : "grid-cols-4"
        }`}
      >
        <div>
          <span className="block text-[10px] text-[var(--ui-ink-muted)]">
            Trauma / Entropy
          </span>
          <span className="font-semibold text-[var(--ui-ink)]">
            {effectiveTrauma.toFixed(2)} / {effectiveEntropy.toFixed(2)}
          </span>
        </div>
        <div>
          <span className="block text-[10px] text-[var(--ui-ink-muted)]">
            Lyapunov λ
          </span>
          <span className="font-semibold text-[var(--ui-ink)]">
            {lyapunov >= 0 ? `+${lyapunov}` : lyapunov}
          </span>
        </div>
        <div>
          <span className="block text-[10px] text-[var(--ui-ink-muted)]">
            Borromean R/S/I
          </span>
          <span className="font-semibold text-[var(--ui-ink)]">
            {Math.round(state.activeScene.rsi.real * 100)}/
            {Math.round(state.activeScene.rsi.symbolic * 100)}/
            {Math.round(state.activeScene.rsi.imaginary * 100)}
          </span>
        </div>
        <div>
          <span className="block text-[10px] text-[var(--ui-ink-muted)]">
            Thom Cusp State
          </span>
          <span className="font-semibold text-[var(--ui-ink)]">
            {effectiveTrauma > 0.72 && effectiveEntropy > 0.65
              ? "Bifurcation Fold"
              : "Smooth Manifold"}
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Full-fidelity Psychometric Lab Panel:
 * Live Perturbation Podium + Gottman Dyad Matrix + Dialectic Topology.
 */
export function PanelPsychometricLab(props: {
  state: MockupStudioLiveState;
  viewport: ViewportPreset;
}) {
  const { state, viewport } = props;
  const isPhone = viewport === "phone";
  const [subTab, setSubTab] = useState<"perturbations" | "gottman" | "topology">(
    "perturbations"
  );

  const effectiveTrauma = Math.min(
    1,
    Math.max(0, state.activeScene.trauma + state.traumaDelta)
  );

  return (
    <div className="space-y-3.5">
      {/* Sub-module Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ui-border)] pb-2.5">
        <div className="inline-flex flex-wrap items-center gap-1">
          {(
            [
              { id: "perturbations", label: "Live Perturbation Podium" },
              { id: "gottman", label: "Gottman Dyad Matrix" },
              { id: "topology", label: "Dialectic Topology" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                subTab === t.id
                  ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                  : "text-[var(--ui-ink-secondary)] hover:bg-[var(--ui-surface-subtle)] hover:text-[var(--ui-ink)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        {state.activePerturbations.length > 0 && (
          <button
            type="button"
            onClick={state.onResetPerturbations}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ui-accent)] hover:underline"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset Shocks ({state.activePerturbations.length})</span>
          </button>
        )}
      </div>

      {subTab === "perturbations" && (
        <div className="space-y-3">
          <p className="text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
            Inject counterfactual dramatic shocks into the active scene and watch
            the score contour, Lyapunov exponent, and Thom Cusp fold update
            immediately.
          </p>
          <div
            className={`grid gap-2 ${
              isPhone ? "grid-cols-1" : "grid-cols-3"
            }`}
          >
            <button
              type="button"
              onClick={() =>
                state.onInjectPerturbation(0.16, 0.12, "Real Rupture (+0.16 T)")
              }
              className="flex flex-col items-start rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3 text-left transition-colors hover:border-[var(--ui-accent)]"
            >
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ui-ink)]">
                <Zap className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
                Real Rupture Shock
              </span>
              <span className="font-mono-tabular mt-1 text-[11px] text-[var(--ui-ink-muted)]">
                +0.16 Trauma · +0.12 Entropy
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                state.onInjectPerturbation(
                  -0.14,
                  -0.1,
                  "Symbolic Resolution (-0.14 T)"
                )
              }
              className="flex flex-col items-start rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3 text-left transition-colors hover:border-[var(--ui-accent)]"
            >
              <span className="text-xs font-semibold text-[var(--ui-ink)]">
                Symbolic Decree Stabilizer
              </span>
              <span className="font-mono-tabular mt-1 text-[11px] text-[var(--ui-ink-muted)]">
                -0.14 Trauma · -0.10 Entropy
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                state.onInjectPerturbation(
                  0.06,
                  0.22,
                  "Cusp Chaos Surge (+0.22 H)"
                )
              }
              className="flex flex-col items-start rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3 text-left transition-colors hover:border-[var(--ui-accent)]"
            >
              <span className="text-xs font-semibold text-[var(--ui-ink)]">
                Entropy Cascade Surge
              </span>
              <span className="font-mono-tabular mt-1 text-[11px] text-[var(--ui-ink-muted)]">
                +0.06 Trauma · +0.22 Entropy
              </span>
            </button>
          </div>

          {state.activePerturbations.length > 0 && (
            <div className="font-mono-tabular text-xs text-[var(--ui-ink-secondary)]">
              Active shocks: {state.activePerturbations.join(" · ")}
            </div>
          )}
        </div>
      )}

      {subTab === "gottman" && (
        <div className="space-y-2.5">
          <div className="text-xs text-[var(--ui-ink-secondary)]">
            Interpersonal conflict & repair coupling between active cast pairs
            (Gottman positive-to-negative ratio).
          </div>
          <div className="divide-y divide-[var(--ui-border)] rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)]/60 text-xs">
            {state.activeScene.cast.map((actor, idx) => {
              const partner =
                state.activeScene.cast[
                  (idx + 1) % state.activeScene.cast.length
                ];
              const tension = Number(
                Math.min(0.98, effectiveTrauma * (0.85 + idx * 0.1)).toFixed(2)
              );
              const repair = Number(Math.max(0.08, 1 - tension * 0.85).toFixed(2));
              return (
                <div
                  key={`${actor.name}-${partner.name}`}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                >
                  <span className="font-medium text-[var(--ui-ink)]">
                    {actor.name} ↔ {partner.name}
                  </span>
                  <span className="font-mono-tabular text-[11px] text-[var(--ui-ink-secondary)]">
                    Hostility {tension.toFixed(2)} · Repair {repair.toFixed(2)} ·{" "}
                    {tension > 0.72 ? "Contempt Cascade" : "Negotiated Tension"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === "topology" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {(
            [
              {
                label: "Real (R)",
                val: state.activeScene.rsi.real,
                desc: "Somatic rupture, dissonance, low brass",
              },
              {
                label: "Symbolic (S)",
                val: state.activeScene.rsi.symbolic,
                desc: "Counterpoint, law, functional cadence",
              },
              {
                label: "Imaginary (I)",
                val: state.activeScene.rsi.imaginary,
                desc: "Lyric mirror, harp/woodwind shimmer",
              },
            ] as const
          ).map((r) => (
            <div
              key={r.label}
              className="rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)]/60 p-3"
            >
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold text-[var(--ui-ink)]">
                  {r.label}
                </span>
                <span className="font-mono-tabular text-sm font-semibold text-[var(--ui-accent)]">
                  {Math.round(r.val * 100)}%
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--ui-surface-subtle)]">
                <div
                  className="h-full bg-[var(--ui-accent)]"
                  style={{ width: `${Math.round(r.val * 100)}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-[var(--ui-ink-muted)]">
                {r.desc}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Full-fidelity Review, QA Jury, Multi-Act Continuity & Audit Log Panel.
 */
export function PanelReviewExport(props: {
  state: MockupStudioLiveState;
  viewport: ViewportPreset;
}) {
  const { state } = props;
  const [subTab, setSubTab] = useState<
    "practicum" | "qa" | "continuity" | "audit"
  >("practicum");

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center gap-1 border-b border-[var(--ui-border)] pb-2.5">
        {(
          [
            { id: "practicum", label: "Practicum Quality" },
            { id: "qa", label: "Genre QA Jury" },
            { id: "continuity", label: "Multi-Act Continuity" },
            { id: "audit", label: "Generation Audit Log" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
              subTab === t.id
                ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                : "text-[var(--ui-ink-secondary)] hover:bg-[var(--ui-surface-subtle)] hover:text-[var(--ui-ink)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === "practicum" && (
        <div className="divide-y divide-[var(--ui-border)] rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)]/50 text-xs">
          {[
            {
              criterion: "Voice Leading & Tessitura Safety",
              reading: "All staves within acoustic range",
              metric: "Pass",
            },
            {
              criterion: "Harmonic Cadence Alignment",
              reading: `${state.keyRoot} · ${state.genreStyle} cadence verified`,
              metric: "Aligned",
            },
            {
              criterion: "Speech-First Dialogue Pacing",
              reading: "Lyria dramatic beats locked to cue sheet",
              metric: `${state.activeScene.durationSec}s`,
            },
          ].map((row) => (
            <div
              key={row.criterion}
              className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
            >
              <div>
                <div className="font-medium text-[var(--ui-ink)]">
                  {row.criterion}
                </div>
                <div className="text-[11px] text-[var(--ui-ink-muted)]">
                  {row.reading}
                </div>
              </div>
              <span className="font-mono-tabular font-semibold text-[var(--ui-ink)]">
                {row.metric}
              </span>
            </div>
          ))}
        </div>
      )}

      {subTab === "qa" && (
        <div className="space-y-2 text-xs text-[var(--ui-ink-secondary)]">
          <div className="flex items-center justify-between">
            <span>Evaluated Idiom: {state.genreStyle}</span>
            <span className="font-mono-tabular font-semibold text-[var(--ui-ink)]">
              κ = {Math.round(state.calculusAuthority * 100)}%
            </span>
          </div>
          <p className="leading-relaxed">
            Ensemble instrumentation, articulation envelope, and harmonic density
            match {state.genreStyle} conventions while preserving McKenney-Lacan
            dynamic tension across {state.activeScene.act},{" "}
            {state.activeScene.sceneNumber}.
          </p>
        </div>
      )}

      {subTab === "continuity" && (
        <div className="space-y-3 text-xs">
          <label className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium text-[var(--ui-ink)]">
              Cross-Scene Carry-Over (γ = {state.continuityGamma.toFixed(2)})
            </span>
            <input
              type="range"
              min={50}
              max={85}
              value={Math.round(state.continuityGamma * 100)}
              onChange={(e) =>
                state.onContinuityGammaChange(Number(e.target.value) / 100)
              }
              className="archival-slider w-40"
            />
          </label>
          <div className="divide-y divide-[var(--ui-border)] rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)]/50">
            {state.scenes.slice(0, 4).map((sc) => (
              <div
                key={sc.id}
                className="flex items-center justify-between px-3 py-1.5"
              >
                <span className="truncate text-[var(--ui-ink)]">
                  {sc.act} {sc.sceneNumber} · {sc.title}
                </span>
                <span className="font-mono-tabular shrink-0 text-[11px] text-[var(--ui-ink-muted)]">
                  T {sc.trauma.toFixed(2)} · {sc.tempo} BPM
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === "audit" && (
        <div className="divide-y divide-[var(--ui-border)] rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)]/50 font-mono-tabular text-[11px]">
          {[
            {
              time: "Just now",
              op: `Lyria 3 (${state.lyriaEngine})`,
              detail: `${state.activeScene.title} · Saved to studio & server archive`,
            },
            {
              time: "2m ago",
              op: "McKenney-Lacan Calculus",
              detail: `Deterministic evaluation · ${state.scenes.length} scenes · 0 random drift`,
            },
            {
              time: "5m ago",
              op: "Multi-Voice Cast",
              detail: `${state.activeScene.cast.length} speakers rendered · Speech-First cue sheet`,
            },
          ].map((ev) => (
            <div
              key={ev.op}
              className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
            >
              <span className="font-semibold text-[var(--ui-ink)]">{ev.op}</span>
              <span className="text-[var(--ui-ink-secondary)]">{ev.detail}</span>
              <span className="text-[var(--ui-ink-muted)]">{ev.time}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Slim Persistent DAW Transport Bar shared by DAW Mode-Bar & Workbench mockups.
 */
export function PersistentTransportBar(props: {
  state: MockupStudioLiveState;
  viewport: ViewportPreset;
}) {
  const { state, viewport } = props;
  const isPhone = viewport === "phone";

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--ui-border)] bg-[var(--ui-surface)] px-4 py-2.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={state.onTogglePlay}
          aria-label={state.isPlaying ? "Pause playback" : "Play active scene"}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
        >
          {state.isPlaying ? (
            <Pause className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4" />
          )}
        </button>

        <select
          aria-label="Active scene"
          value={state.activeScene.id}
          onChange={(e) => state.onSelectScene(e.target.value)}
          className="h-9 max-w-[220px] truncate rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 text-xs font-medium text-[var(--ui-ink)]"
        >
          {state.scenes.map((sc) => (
            <option key={sc.id} value={sc.id}>
              {sc.act} {sc.sceneNumber} — {sc.title}
            </option>
          ))}
        </select>

        {!isPhone && (
          <span className="font-mono-tabular truncate text-xs text-[var(--ui-ink-muted)]">
            {state.keyRoot} · {state.timeSig} · {state.activeScene.tempo} BPM · κ{" "}
            {Math.round(state.calculusAuthority * 100)}%
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {!isPhone && (
          <span className="font-mono-tabular text-xs text-[var(--ui-ink-secondary)]">
            {state.activeScene.hasLyriaAudio ? "Lyria 3 Saved" : "Lyria Ready"}
          </span>
        )}
        <button
          type="button"
          onClick={() => state.onTriggerRender("music_and_voices")}
          className="h-9 whitespace-nowrap rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 text-xs font-semibold text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
        >
          Render Suite
        </button>
      </div>
    </div>
  );
}
