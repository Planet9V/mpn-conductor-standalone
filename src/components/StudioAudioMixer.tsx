"use client";

import React from "react";
import { Mic2, Music, SlidersHorizontal, Sparkles, Volume2, VolumeX } from "lucide-react";
import { HelpTip, HelpTipInfoButton } from "./HelpTip";

export interface StudioMixerState {
  voiceLevel: number;
  voiceMuted: boolean;
  lyriaLevel: number;
  lyriaMuted: boolean;
  scoreLevel: number;
  scoreMuted: boolean;
  autoDuckUnderSpeech: boolean;
  musicBedLevel: number;
}

export interface StudioAudioMixerProps {
  state: StudioMixerState;
  hasLyriaTrack: boolean;
  hasVoiceTrack: boolean;
  voiceIsSpeaking: boolean;
  onChange: (patch: Partial<StudioMixerState>) => void;
  onApplyPreset: (preset: "dialogue" | "balanced" | "blend" | "orchestra") => void;
}

export function StudioAudioMixer({
  state,
  hasLyriaTrack,
  hasVoiceTrack,
  voiceIsSpeaking,
  onChange,
  onApplyPreset,
}: StudioAudioMixerProps) {
  const effectiveLyriaPct = state.lyriaMuted ? 0 : Math.round(state.lyriaLevel * 100);
  const effectiveScorePct = state.scoreMuted ? 0 : Math.round(state.scoreLevel * 100);
  const effectiveVoicePct = state.voiceMuted ? 0 : Math.round(state.voiceLevel * 100);

  return (
    <div
      data-testid="studio-audio-mixer"
      className="space-y-3 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3.5"
    >
      {/* Header + 4 Instant Mix Presets */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ui-border)] pb-2.5">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
          <HelpTip id="studio.mixer.master">
            <span className="text-xs font-semibold text-[var(--ui-ink)]">
              Studio Audio Mixer
            </span>
          </HelpTip>
          <HelpTipInfoButton id="studio.mixer.master" />
          <span className="hidden text-[11px] text-[var(--ui-ink-muted)] sm:inline">
            · Balance Voices, Lyria 3 Orchestra &amp; Exact Score live and in WAV export
          </span>
        </div>

        <div
          className="inline-flex flex-wrap items-center gap-1"
          role="group"
          aria-label="Mix presets"
        >
          <button
            type="button"
            onClick={() => onApplyPreset("dialogue")}
            className="whitespace-nowrap shrink-0 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-1 text-[11px] font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
          >
            Dialogue First
          </button>
          <button
            type="button"
            onClick={() => onApplyPreset("balanced")}
            className="whitespace-nowrap shrink-0 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-1 text-[11px] font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
          >
            Balanced Stage
          </button>
          <button
            type="button"
            onClick={() => onApplyPreset("blend")}
            className="whitespace-nowrap shrink-0 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-1 text-[11px] font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
          >
            Score + Orchestra
          </button>
          <button
            type="button"
            onClick={() => onApplyPreset("orchestra")}
            className="whitespace-nowrap shrink-0 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-1 text-[11px] font-medium text-[var(--ui-ink-secondary)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
          >
            Orchestra Solo
          </button>
        </div>
      </div>

      {/* 3 Independent Channel Strips */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-0 md:divide-x md:divide-[var(--ui-border)]">
        {/* Channel 1: Cast Voices */}
        <div className="space-y-2 md:pr-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <Mic2 className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent)]" />
              <span className="truncate text-xs font-semibold text-[var(--ui-ink)]">
                Cast Voices
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono-tabular text-xs font-semibold text-[var(--ui-ink)]">
                {effectiveVoicePct}%
              </span>
              <button
                type="button"
                onClick={() => onChange({ voiceMuted: !state.voiceMuted })}
                aria-label={state.voiceMuted ? "Unmute Cast Voices" : "Mute Cast Voices"}
                aria-pressed={state.voiceMuted}
                className={`inline-flex h-6 w-6 items-center justify-center rounded border text-[10px] transition-colors ${
                  state.voiceMuted
                    ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                    : "border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-ink-secondary)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-ink)]"
                }`}
              >
                {state.voiceMuted ? (
                  <VolumeX className="h-3 w-3" />
                ) : (
                  <Volume2 className="h-3 w-3" />
                )}
              </button>
            </div>
          </div>

          <input
            type="range"
            aria-label="Cast Voices volume"
            min={0}
            max={1}
            step={0.02}
            value={state.voiceMuted ? 0 : state.voiceLevel}
            onChange={(e) => {
              const v = Number(e.target.value);
              onChange({ voiceLevel: v, voiceMuted: v === 0 });
            }}
            className="archival-slider"
          />

          <p className="text-[11px] text-[var(--ui-ink-muted)]">
            {hasVoiceTrack
              ? voiceIsSpeaking
                ? "Speaking · Priority foreground lead"
                : "Ready · Priority foreground lead"
              : "Generate voices to activate channel"}
          </p>
        </div>

        {/* Channel 2: Lyria 3 AI Orchestra */}
        <div className="space-y-2 md:px-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent)]" />
              <span className="truncate text-xs font-semibold text-[var(--ui-ink)]">
                Lyria 3 Orchestra
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono-tabular text-xs font-semibold text-[var(--ui-ink)]">
                {effectiveLyriaPct}%
              </span>
              <button
                type="button"
                onClick={() => onChange({ lyriaMuted: !state.lyriaMuted })}
                aria-label={
                  state.lyriaMuted ? "Unmute Lyria 3 Orchestra" : "Mute Lyria 3 Orchestra"
                }
                aria-pressed={state.lyriaMuted}
                className={`inline-flex h-6 w-6 items-center justify-center rounded border text-[10px] transition-colors ${
                  state.lyriaMuted
                    ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                    : "border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-ink-secondary)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-ink)]"
                }`}
              >
                {state.lyriaMuted ? (
                  <VolumeX className="h-3 w-3" />
                ) : (
                  <Volume2 className="h-3 w-3" />
                )}
              </button>
            </div>
          </div>

          <input
            type="range"
            aria-label="Lyria 3 AI Orchestra volume"
            min={0}
            max={1}
            step={0.02}
            value={state.lyriaMuted ? 0 : state.lyriaLevel}
            onChange={(e) => {
              const v = Number(e.target.value);
              onChange({ lyriaLevel: v, lyriaMuted: v === 0 });
            }}
            className="archival-slider"
          />

          <p className="text-[11px] text-[var(--ui-ink-muted)]">
            {hasLyriaTrack
              ? state.autoDuckUnderSpeech && voiceIsSpeaking && !state.lyriaMuted
                ? `48 kHz Stereo · Ducking to ${Math.round(state.lyriaLevel * state.musicBedLevel * 100)}%`
                : "48 kHz Stereo · Full AI orchestra"
              : "Compose music with Lyria 3 to load"}
          </p>
        </div>

        {/* Channel 3: Exact Score Audio */}
        <div className="space-y-2 md:pl-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <Music className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent-secondary)]" />
              <span className="truncate text-xs font-semibold text-[var(--ui-ink)]">
                Exact Score Audio
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono-tabular text-xs font-semibold text-[var(--ui-ink)]">
                {effectiveScorePct}%
              </span>
              <button
                type="button"
                onClick={() => onChange({ scoreMuted: !state.scoreMuted })}
                aria-label={
                  state.scoreMuted ? "Unmute Exact Score Audio" : "Mute Exact Score Audio"
                }
                aria-pressed={state.scoreMuted}
                className={`inline-flex h-6 w-6 items-center justify-center rounded border text-[10px] transition-colors ${
                  state.scoreMuted
                    ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                    : "border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-ink-secondary)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-ink)]"
                }`}
              >
                {state.scoreMuted ? (
                  <VolumeX className="h-3 w-3" />
                ) : (
                  <Volume2 className="h-3 w-3" />
                )}
              </button>
            </div>
          </div>

          <input
            type="range"
            aria-label="Exact Score Audio volume"
            min={0}
            max={1}
            step={0.02}
            value={state.scoreMuted ? 0 : state.scoreLevel}
            onChange={(e) => {
              const v = Number(e.target.value);
              onChange({ scoreLevel: v, scoreMuted: v === 0 });
            }}
            className="archival-slider"
          />

          <p className="text-[11px] text-[var(--ui-ink-muted)]">
            {effectiveScorePct > 0
              ? hasLyriaTrack
                ? "Blended live with Lyria 3 & Voices"
                : "Active note-for-note notation synth"
              : "Raise fader to blend written notes live"}
          </p>
        </div>
      </div>

      {/* Auto-Ducking Under Speech Control Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ui-border)] pt-2.5 text-[11px]">
        <div className="inline-flex items-center gap-1.5">
          <HelpTip id="studio.mixer.ducking">
            <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[var(--ui-ink)]">
              <input
                type="checkbox"
                checked={state.autoDuckUnderSpeech}
                onChange={(e) =>
                  onChange({ autoDuckUnderSpeech: e.target.checked })
                }
                className="accent-[var(--ui-accent)]"
              />
              <span>Auto-duck orchestra under spoken voices</span>
            </label>
          </HelpTip>
          <HelpTipInfoButton id="studio.mixer.ducking" />
        </div>

        {state.autoDuckUnderSpeech && (
          <div className="flex items-center gap-2.5">
            <span className="whitespace-nowrap text-[var(--ui-ink-secondary)]">
              Orchestra Bed Under Speech
            </span>
            <input
              type="range"
              aria-label="Orchestra level under spoken voices"
              min={0.15}
              max={0.95}
              step={0.05}
              value={state.musicBedLevel}
              onChange={(e) =>
                onChange({ musicBedLevel: Number(e.target.value) })
              }
              className="archival-slider w-28"
            />
            <span className="font-mono-tabular w-9 text-right font-semibold text-[var(--ui-ink)]">
              {Math.round(state.musicBedLevel * 100)}%
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
