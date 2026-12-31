"use client";

import React from "react";
import { ChevronDown, SlidersHorizontal, Sparkles } from "lucide-react";
import {
  DRAMATIC_VOICE_CAST,
  INSTRUMENTS,
  VOCAL_FACH_LIST,
  VOCAL_PERFORMANCE_MODES,
  buildDefaultVocalProfileForMode,
  formatDramaticVoiceOptionLabel,
  recommendVocalFachForActor,
  resolveActorVocalProfile,
  type ActorConfig,
  type DramaticVoiceName,
  type VocalFach,
  type VocalPerformanceMode,
  type VocalStyle,
} from "@/lib/psychometric-calculus";
import type { ResolvedInstrumentSynthMapping } from "@/lib/instrument-mapper";
import { VelvetAccordion } from "./VelvetDisclosure";
import {
  TimbreInstrumentPicker,
  applyTimbrePickerSelectionToActors,
} from "./TimbreInstrumentPicker";
import { HelpTip, HelpTipInfoButton } from "./HelpTip";

export interface StudioCastSectionProps {
  actors: ActorConfig[];
  styleId: string;
  singText: boolean;
  vocalStyle: VocalStyle;
  castSectionOpen: boolean;
  onToggleCastSection: () => void;
  expandedActorId: string | null;
  onToggleExpandActor: (actorId: string) => void;
  onUpdateActors: React.Dispatch<React.SetStateAction<ActorConfig[]>>;
  onOpenDiscModal: (actorId?: string | null) => void;
  onOpenPsychometricDrawer: (actorId: string) => void;
  onSyncTimbreMapping: (mapping: ResolvedInstrumentSynthMapping) => void;
  onAuditionTimbreMapping: (mapping: ResolvedInstrumentSynthMapping) => void;
}

/**
 * Memoized, flattened Studio Cast & Vocal Soloists list.
 * - Eliminates nested 3rd/4th-level bordered boxes by using clean hairline dividers.
 * - Isolates Cast controls from live playback/playhead ticks via React.memo.
 * - Exposes direct access to the full DISC + Timbre Audition modal right inside Studio.
 */
export const StudioCastSection = React.memo(function StudioCastSection({
  actors,
  styleId,
  singText,
  vocalStyle,
  castSectionOpen,
  onToggleCastSection,
  expandedActorId,
  onToggleExpandActor,
  onUpdateActors,
  onOpenDiscModal,
  onOpenPsychometricDrawer,
  onSyncTimbreMapping,
  onAuditionTimbreMapping,
}: StudioCastSectionProps) {
  return (
    <div className="border-t border-[var(--ui-border)] pt-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggleCastSection}
          aria-expanded={castSectionOpen}
          className="group flex min-w-0 flex-1 items-center gap-1.5 text-left"
        >
          <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)] group-hover:text-[var(--ui-ink)]">
            Cast Instruments &amp; Vocal Soloists ({actors.length})
          </span>
          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 text-[var(--ui-ink-muted)] transition-transform duration-300 ${
              castSectionOpen ? "rotate-180 text-[var(--ui-accent)]" : ""
            }`}
            style={{ transitionTimingFunction: "var(--ease-architectural)" }}
          />
        </button>

        <HelpTip id="studio.castDiscModal">
          <button
            type="button"
            data-testid="studio-open-disc-modal"
            onClick={() => onOpenDiscModal(expandedActorId ?? actors[0]?.id ?? null)}
            className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-[var(--ui-accent)] transition-colors hover:bg-[var(--ui-accent-soft)]"
          >
            <Sparkles className="h-3 w-3" />
            <span>DISC &amp; Audition</span>
          </button>
        </HelpTip>
      </div>

      <VelvetAccordion open={castSectionOpen}>
        <div className="mt-2 divide-y divide-[var(--ui-border)]/70">
          {actors.map((actor, idx) => {
            const resolvedVp = resolveActorVocalProfile(
              actor,
              idx,
              singText,
              vocalStyle
            );
            const isExpanded = expandedActorId === actor.id;
            const instrumentSpec = INSTRUMENTS.find(
              (inst) => inst.id === actor.instrumentId
            );
            const instrumentLabel = instrumentSpec?.name ?? actor.instrumentId;
            const vocalModeLabel =
              VOCAL_PERFORMANCE_MODES.find((m) => m.id === resolvedVp.mode)
                ?.name ?? resolvedVp.mode;
            const voiceLabel =
              DRAMATIC_VOICE_CAST.find((v) => v.id === actor.voiceName)
                ?.label ?? actor.voiceName;

            return (
              <div
                key={actor.id}
                className={`py-2 transition-colors ${
                  isExpanded ? "bg-[var(--ui-bg)]/45 -mx-2 px-2 rounded-md" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => onToggleExpandActor(actor.id)}
                    className="group flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-semibold text-[var(--ui-ink)] group-hover:text-[var(--ui-accent-vivid)]">
                          {actor.name}
                        </span>
                        <span className="shrink-0 font-mono-tabular text-[10px] font-medium text-[var(--ui-accent-vivid)]">
                          {instrumentLabel}
                        </span>
                      </div>
                      <p className="truncate text-[10px] text-[var(--ui-ink-muted)]">
                        {vocalModeLabel} · Voice: {voiceLabel}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-[var(--ui-ink-secondary)] group-hover:text-[var(--ui-ink)]">
                      <span>{isExpanded ? "Done" : "Tune"}</span>
                      <ChevronDown
                        className={`h-3 w-3 transition-transform duration-200 ${
                          isExpanded
                            ? "rotate-180 text-[var(--ui-accent-vivid)]"
                            : ""
                        }`}
                      />
                    </span>
                  </button>

                  <HelpTip id="studio.castDiscModal">
                    <button
                      type="button"
                      onClick={() => onOpenDiscModal(actor.id)}
                      aria-label={`DISC fit & timbre audition for ${actor.name}`}
                      className="shrink-0 rounded p-1 text-[var(--ui-ink-muted)] transition-colors hover:bg-[var(--ui-accent-soft)] hover:text-[var(--ui-accent-vivid)]"
                    >
                      <Sparkles className="h-3 w-3" />
                    </button>
                  </HelpTip>

                  <HelpTip id="studio.castPsychometricDrawer">
                    <button
                      type="button"
                      onClick={() => onOpenPsychometricDrawer(actor.id)}
                      aria-label={`Tune ${actor.name} vocal acoustics & psychometrics`}
                      className="shrink-0 rounded p-1 text-[var(--ui-accent-vivid)] transition-colors hover:bg-[var(--ui-accent-soft)]"
                    >
                      <SlidersHorizontal className="h-3 w-3" />
                    </button>
                  </HelpTip>
                </div>

                <VelvetAccordion open={isExpanded}>
                  <div className="mt-2 space-y-2 border-t border-[var(--ui-border)]/60 pt-2">
                    <TimbreInstrumentPicker
                      compact
                      actorId={actor.id}
                      actorName={actor.name}
                      instrumentId={actor.instrumentId}
                      timbre={actor.timbre}
                      styleId={styleId}
                      onChangeInstrument={(nextInstrumentId) => {
                        onUpdateActors((prev) =>
                          applyTimbrePickerSelectionToActors(prev, actor.id, {
                            instrumentId: nextInstrumentId,
                          })
                        );
                      }}
                      onChangeTimbre={(nextTimbre) => {
                        onUpdateActors((prev) =>
                          applyTimbrePickerSelectionToActors(prev, actor.id, {
                            timbre: nextTimbre,
                          })
                        );
                      }}
                      onMappingChange={onSyncTimbreMapping}
                      onAudition={onAuditionTimbreMapping}
                    />

                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ui-accent-vivid)]">
                        <HelpTip id="studio.castVocalRole">
                          <span>Vocal Role</span>
                        </HelpTip>
                        <HelpTipInfoButton id="studio.castVocalRole" />
                      </span>
                      <select
                        aria-label={`Vocal style for ${actor.name}`}
                        value={resolvedVp.mode}
                        onChange={(e) => {
                          const nextMode = e.target
                            .value as VocalPerformanceMode;
                          onUpdateActors((prev) =>
                            prev.map((a, i) => {
                              if (i !== idx) return a;
                              const fach =
                                a.vocalProfile?.fach ??
                                recommendVocalFachForActor(a, i);
                              const defaults = buildDefaultVocalProfileForMode(
                                nextMode,
                                fach
                              );
                              return {
                                ...a,
                                vocalProfile: {
                                  ...defaults,
                                  tuningCents:
                                    a.vocalProfile?.tuningCents ??
                                    defaults.tuningCents,
                                },
                              };
                            })
                          );
                        }}
                        className="w-40 shrink-0 rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2 py-1 text-[11px] font-medium text-[var(--ui-ink)]"
                      >
                        {VOCAL_PERFORMANCE_MODES.map((mode) => (
                          <option key={mode.id} value={mode.id}>
                            {mode.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {resolvedVp.mode !== "spoken" && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[var(--ui-accent-secondary)]">
                          Vocal Fach
                        </span>
                        <select
                          aria-label={`Vocal fach for ${actor.name}`}
                          value={resolvedVp.fach}
                          onChange={(e) => {
                            const nextFach = e.target.value as VocalFach;
                            onUpdateActors((prev) =>
                              prev.map((a, i) => {
                                if (i !== idx) return a;
                                const base = resolveActorVocalProfile(
                                  a,
                                  idx,
                                  singText,
                                  vocalStyle
                                );
                                return {
                                  ...a,
                                  vocalProfile: { ...base, fach: nextFach },
                                };
                              })
                            );
                          }}
                          className="w-40 shrink-0 rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 py-1 text-[11px] text-[var(--ui-ink)]"
                        >
                          {VOCAL_FACH_LIST.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.label} ({f.rangeLabel})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[var(--ui-ink-muted)]">
                        Cast Voice
                      </span>
                      <select
                        aria-label={`Spoken voice for ${actor.name}`}
                        value={actor.voiceName}
                        onChange={(e) => {
                          const nextVoice = e.target
                            .value as DramaticVoiceName;
                          onUpdateActors((prev) =>
                            prev.map((a, i) =>
                              i === idx ? { ...a, voiceName: nextVoice } : a
                            )
                          );
                        }}
                        className="w-40 shrink-0 rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 py-1 text-[11px] text-[var(--ui-ink)]"
                      >
                        {DRAMATIC_VOICE_CAST.map((v) => (
                          <option key={v.id} value={v.id}>
                            {formatDramaticVoiceOptionLabel(v)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </VelvetAccordion>
              </div>
            );
          })}
        </div>
      </VelvetAccordion>
    </div>
  );
});
