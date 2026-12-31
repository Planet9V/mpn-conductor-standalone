"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Music2, Mic2, ArrowRight } from "lucide-react";
import {
  DRAMATIC_VOICE_CAST,
  ORCHESTRATION_STYLES,
  buildDefaultVocalProfileForMode,
  formatDramaticVoiceOptionLabel,
  type ActorConfig,
  type DramaticVoiceName,
  type VocalPerformanceMode,
  type VocalStyle,
} from "@/lib/psychometric-calculus";
import { HISTORICAL_EPOCHS, CHURCH_MODES, type ChurchModeId } from "@/lib/historical-epochs";

export interface VoiceMusicPairingStripProps {
  title: string;
  actors: ActorConfig[];
  styleId: string;
  keyRoot: string;
  singText: boolean;
  vocalStyle: VocalStyle;
  onChangeStyleId: (nextStyleId: string) => void;
  onChangeKeyRoot: (nextKeyRoot: string) => void;
  onChangeSingText: (nextSing: boolean) => void;
  onChangeVocalStyle: (nextVocalStyle: VocalStyle) => void;
  onUpdateActors: React.Dispatch<React.SetStateAction<ActorConfig[]>>;
}

type GenderFilter = "all" | "female" | "male";

/**
 * Always-visible, thumb-friendly (44px+ hitboxes on mobile) Voice Gender, Voice Type,
 * Delivery Mode, and Historical Epoch / Musical Style bar for Studio & Wizard.
 * Eliminates hunting inside collapsed accordions on iPhone.
 */
export function VoiceMusicPairingStrip({
  title,
  actors,
  styleId,
  keyRoot,
  singText,
  vocalStyle,
  onChangeStyleId,
  onChangeKeyRoot,
  onChangeSingText,
  onChangeVocalStyle,
  onUpdateActors,
}: VoiceMusicPairingStripProps) {
  const [genderFilter, setGenderFilter] = useState<GenderFilter>("all");

  const leadActor = actors[0] ?? null;
  const currentVoice = DRAMATIC_VOICE_CAST.find((v) => v.id === leadActor?.voiceName) ?? DRAMATIC_VOICE_CAST[0];

  const filteredVoices = useMemo(() => {
    if (genderFilter === "all") return DRAMATIC_VOICE_CAST;
    return DRAMATIC_VOICE_CAST.filter((v) => v.gender === genderFilter);
  }, [genderFilter]);

  const currentMode: ChurchModeId = useMemo(() => {
    return (
      CHURCH_MODES.find((m) => m.keyRoot === keyRoot)?.id ?? "Dorian"
    );
  }, [keyRoot]);

  const deliveryValue: "spoken" | "art_song" | "chamber_choir" = !singText
    ? "spoken"
    : vocalStyle === "chamber_choir"
    ? "chamber_choir"
    : "art_song";

  const handleSelectVoice = (nextVoiceId: DramaticVoiceName) => {
    const voiceMeta = DRAMATIC_VOICE_CAST.find((v) => v.id === nextVoiceId);
    if (!leadActor) return;
    onUpdateActors((prev) =>
      prev.map((a, idx) => {
        if (idx !== 0) return a;
        const mode: VocalPerformanceMode = singText
          ? vocalStyle === "chamber_choir"
            ? "chamber_choir"
            : vocalStyle === "operatic"
            ? "operatic"
            : vocalStyle === "dramatic_recitative"
            ? "dramatic_recitative"
            : "art_song"
          : "spoken";
        const fach = voiceMeta?.fach ?? a.vocalProfile?.fach ?? "baritone";
        const profile = buildDefaultVocalProfileForMode(mode, fach);
        return {
          ...a,
          voiceName: nextVoiceId,
          voicePersona: voiceMeta
            ? `${voiceMeta.gender === "male" ? "Male" : "Female"} · ${voiceMeta.timbre}`
            : a.voicePersona,
          vocalProfile: {
            ...profile,
            tuningCents: a.vocalProfile?.tuningCents ?? profile.tuningCents,
          },
        };
      })
    );
  };

  const handleSelectDelivery = (next: "spoken" | "art_song" | "chamber_choir") => {
    if (next === "spoken") {
      onChangeSingText(false);
      onUpdateActors((prev) =>
        prev.map((a, idx) =>
          idx === 0
            ? {
                ...a,
                vocalProfile: buildDefaultVocalProfileForMode(
                  "spoken",
                  a.vocalProfile?.fach ?? currentVoice.fach
                ),
              }
            : a
        )
      );
      return;
    }
    onChangeSingText(true);
    onChangeVocalStyle(next);
    onUpdateActors((prev) =>
      prev.map((a, idx) =>
        idx === 0
          ? {
              ...a,
              vocalProfile: buildDefaultVocalProfileForMode(
                next,
                a.vocalProfile?.fach ?? currentVoice.fach
              ),
            }
          : a
      )
    );
  };

  const handleSelectEpochStyle = (nextStyleId: string) => {
    onChangeStyleId(nextStyleId);
    const epoch = HISTORICAL_EPOCHS.find((e) => e.styleId === nextStyleId);
    if (epoch) {
      onChangeKeyRoot(epoch.defaultKeyRoot);
    }
  };

  const epochStyleIds = new Set(HISTORICAL_EPOCHS.map((e) => e.styleId));
  const otherStyles = ORCHESTRATION_STYLES.filter((s) => !epochStyleIds.has(s.id));

  return (
    <section
      aria-label="Voice gender, vocal type, and musical epoch pairing"
      data-testid="voice-music-pairing-strip"
      className="rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-3.5 sm:p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-accent)]">
            <Mic2 className="h-3.5 w-3.5 shrink-0" />
            <span>Voice &amp; Musical Accompaniment</span>
          </div>
          <p className="truncate text-xs text-[var(--ui-ink-secondary)]">
            Lead pairing for <strong className="text-[var(--ui-ink)]">{title}</strong>
          </p>
        </div>

        <Link
          href="/scripts?section=comparator"
          className="inline-flex min-h-[36px] items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
        >
          <span>Compare Epochs</span>
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
        {/* 1. Gender Filter */}
        <div className="space-y-1">
          <span className="block text-[11px] font-medium text-[var(--ui-ink-secondary)]">
            Lead Voice Gender
          </span>
          <div
            role="group"
            aria-label="Filter voice by gender"
            className="grid grid-cols-3 gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-1"
          >
            {(
              [
                { id: "all", label: "All" },
                { id: "female", label: "Female" },
                { id: "male", label: "Male" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setGenderFilter(opt.id);
                  if (opt.id !== "all" && currentVoice.gender !== opt.id) {
                    const firstMatch = DRAMATIC_VOICE_CAST.find((v) => v.gender === opt.id);
                    if (firstMatch) handleSelectVoice(firstMatch.id);
                  }
                }}
                className={`min-h-[36px] rounded px-2 text-xs font-medium transition-colors ${
                  genderFilter === opt.id
                    ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                    : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* 2. Voice Type / Register */}
        <div className="space-y-1">
          <label
            htmlFor="pairing-voice-select"
            className="block text-[11px] font-medium text-[var(--ui-ink-secondary)]"
          >
            Voice Type &amp; Register
          </label>
          <select
            id="pairing-voice-select"
            aria-label="Lead voice type and gender"
            value={currentVoice.id}
            onChange={(e) => handleSelectVoice(e.target.value as DramaticVoiceName)}
            className="min-h-[44px] w-full rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-2.5 text-xs font-medium text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
          >
            {filteredVoices.map((v) => (
              <option key={v.id} value={v.id}>
                {formatDramaticVoiceOptionLabel(v)}
              </option>
            ))}
          </select>
        </div>

        {/* 3. Spoken vs. Sung / Choir */}
        <div className="space-y-1">
          <label
            htmlFor="pairing-delivery-select"
            className="block text-[11px] font-medium text-[var(--ui-ink-secondary)]"
          >
            Reading / Singing Style
          </label>
          <select
            id="pairing-delivery-select"
            aria-label="Reading or singing delivery style"
            value={deliveryValue}
            onChange={(e) =>
              handleSelectDelivery(
                e.target.value as "spoken" | "art_song" | "chamber_choir"
              )
            }
            className="min-h-[44px] w-full rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-2.5 text-xs font-medium text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
          >
            <option value="spoken">Spoken Dramatic Reading</option>
            <option value="art_song">Solo Sung / Chant</option>
            <option value="chamber_choir">Chamber Choir (SATB)</option>
          </select>
        </div>

        {/* 4. Historical Epoch / Musical Style */}
        <div className="space-y-1">
          <label
            htmlFor="pairing-music-select"
            className="flex items-center gap-1 text-[11px] font-medium text-[var(--ui-ink-secondary)]"
          >
            <Music2 className="h-3 w-3 text-[var(--ui-accent)]" />
            <span>Accompanying Epoch / Music</span>
          </label>
          <select
            id="pairing-music-select"
            aria-label="Accompanying historical epoch or musical style"
            value={styleId}
            onChange={(e) => handleSelectEpochStyle(e.target.value)}
            className="min-h-[44px] w-full rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-2.5 text-xs font-medium text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
          >
            <optgroup label="Historical Epochs (Greek → Modern)">
              {HISTORICAL_EPOCHS.map((ep) => (
                <option key={ep.id} value={ep.styleId}>
                  {ep.shortName} ({ep.eraRange} · {ep.defaultMode})
                </option>
              ))}
            </optgroup>
            <optgroup label="All Conservatory Styles">
              {otherStyles.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name}
                </option>
              ))}
            </optgroup>
          </select>
        </div>
      </div>

      {/* Compact Church Mode Quick-Toggle */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[var(--ui-border)] pt-2.5">
        <span className="mr-1 text-[11px] font-medium text-[var(--ui-ink-muted)]">
          Mode:
        </span>
        {CHURCH_MODES.map((m) => {
          const active = currentMode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onChangeKeyRoot(m.keyRoot)}
              className={`min-h-[34px] rounded border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                active
                  ? "border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent)]"
                  : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
              }`}
            >
              {m.id}
            </button>
          );
        })}
      </div>
    </section>
  );
}
