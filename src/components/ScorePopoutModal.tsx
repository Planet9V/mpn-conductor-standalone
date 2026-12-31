"use client";

import React, { useEffect, useState } from "react";
import {
  FileText,
  Music,
  Pause,
  Play,
  Square,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type {
  ActorTimbreConfig,
  EngravingTier,
  GeneratedScore,
  InstrumentFamily,
  PsychometricAudioMod,
} from "@/lib/psychometric-calculus";
import { exportScoreToPdf } from "@/lib/pdf-exporter";
import { ScoreCanvas } from "./ScoreCanvas";

interface ScorePopoutModalProps {
  open: boolean;
  onClose: () => void;
  score: GeneratedScore;
  currentMeasure: number;
  currentBeat: number;
  isPlaying: boolean;
  mutedActorIds: Set<string>;
  soloActorId: string | null;
  onToggleMute: (actorId: string) => void;
  onToggleSolo: (actorId: string) => void;
  onTogglePlay?: () => void;
  onStop?: () => void;
  barCount?: number;
  onChangeBarCount?: (bars: number) => void;
  activeLyricSegmentIdx?: number;
  onSeekRatio?: (ratio: number) => void;
  onSeekMeasure?: (measureIndex: number) => void;
  onAuditionNote?: (
    midi: number,
    family: InstrumentFamily,
    instrumentId: string,
    audioMod?: PsychometricAudioMod,
    timbre?: ActorTimbreConfig
  ) => void;
  engravingTier?: EngravingTier;
  onChangeEngravingTier?: (tier: EngravingTier) => void;
  inspectedCell?: { actorId: string; measureIndex: number } | null;
  onInspectMeasure?: (actorId: string, measureIndex: number) => void;
  onOpenPsychometricDrawer?: (actorId: string) => void;
}

/**
 * Full-viewport Conductor Podium Score Popout overlay (iframe-safe alternative to window.open).
 * Provides large-scale horizontal score reading, zoom up to 180%, synced transport controls,
 * and immediate Conductor 11x17 PDF export.
 */
export function ScorePopoutModal({
  open,
  onClose,
  score,
  currentMeasure,
  currentBeat,
  isPlaying,
  mutedActorIds,
  soloActorId,
  onToggleMute,
  onToggleSolo,
  onTogglePlay,
  onStop,
  barCount,
  onChangeBarCount,
  activeLyricSegmentIdx = -1,
  onSeekRatio,
  onSeekMeasure,
  onAuditionNote,
  engravingTier = "symbolic",
  onChangeEngravingTier,
  inspectedCell = null,
  onInspectMeasure,
  onOpenPsychometricDrawer,
}: ScorePopoutModalProps) {
  const [popoutZoom, setPopoutZoom] = useState(1.25);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="velvet-modal fixed inset-0 z-50 flex flex-col bg-[var(--ui-bg)]"
      role="dialog"
      aria-modal="true"
      aria-label={`Conductor Podium Popout Score — ${score.title}`}
    >
      {/* Top Podium Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] bg-[var(--ui-surface)] px-5 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Music className="h-5 w-5 shrink-0 text-[var(--ui-accent)]" />
          <div className="min-w-0">
            <h2 className="font-display truncate text-xl font-semibold text-[var(--ui-ink)]">
              {score.title}
            </h2>
            <p className="font-mono-tabular truncate text-[11px] text-[var(--ui-ink-secondary)]">
              {score.keyRoot} {score.mode} · {score.tempo} BPM ·{" "}
              {score.timeSignature} · {score.dynamicMarking} · λ=
              {score.lyapunovExponent.toFixed(2)} · m.{currentMeasure + 1}/
              {score.barCount}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onTogglePlay && (
            <button
              type="button"
              onClick={onTogglePlay}
              className="btn-sheen inline-flex items-center gap-1.5 rounded bg-[var(--ui-inverse-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-inverse-ink)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)]"
            >
              {isPlaying ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              <span>{isPlaying ? "Pause" : "Play"}</span>
            </button>
          )}
          {onStop && (
            <button
              type="button"
              onClick={onStop}
              className="inline-flex items-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
              aria-label="Stop"
            >
              <Square className="h-3.5 w-3.5" />
            </button>
          )}

          {barCount !== undefined && onChangeBarCount && (
            <select
              aria-label="Popout bar count"
              value={barCount}
              onChange={(e) => onChangeBarCount(Number(e.target.value))}
              className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 py-1.5 text-xs text-[var(--ui-ink)]"
            >
              <option value={4}>4 Bars</option>
              <option value={8}>8 Bars</option>
              <option value={12}>12 Bars</option>
              <option value={16}>16 Bars</option>
              <option value={24}>24 Bars</option>
              <option value={32}>32 Bars</option>
              <option value={48}>48 Bars</option>
              <option value={64}>64 Bars</option>
              <option value={96}>96 Bars</option>
              <option value={128}>128 Bars</option>
              <option value={192}>192 Bars</option>
              <option value={256}>256 Bars</option>
            </select>
          )}

          <div className="inline-flex items-center gap-1.5 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 py-1">
            <button
              type="button"
              onClick={() =>
                setPopoutZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))
              }
              aria-label="Zoom out popout score"
              className="p-0.5 text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono-tabular w-10 text-center text-xs text-[var(--ui-ink)]">
              {Math.round(popoutZoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() =>
                setPopoutZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))
              }
              aria-label="Zoom in popout score"
              className="p-0.5 text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          {onChangeEngravingTier && (
            <div
              className="inline-flex rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-0.5"
              role="group"
              aria-label="Calculus engraving tier"
            >
              {(
                [
                  { id: "concert", label: "Concert" },
                  { id: "symbolic", label: "Symbolic" },
                  { id: "full", label: "Full Calculus" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChangeEngravingTier(t.id)}
                  className={`whitespace-nowrap rounded-sm px-2 py-1 text-[11px] font-medium transition-colors ${
                    engravingTier === t.id
                      ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                      : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => exportScoreToPdf(score, "conductor", engravingTier)}
            className="btn-sheen inline-flex items-center gap-1.5 rounded border border-[var(--ui-accent)] bg-[var(--ui-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>11×17 PDF</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-ink)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
          >
            <X className="h-4 w-4" />
            <span>Close (Esc)</span>
          </button>
        </div>
      </header>

      {/* Panoramic Full-Viewport Score Body */}
      <div className="flex-1 overflow-auto p-5">
        <ScoreCanvas
          score={score}
          currentMeasure={currentMeasure}
          currentBeat={currentBeat}
          isPlaying={isPlaying}
          mutedActorIds={mutedActorIds}
          soloActorId={soloActorId}
          onToggleMute={onToggleMute}
          onToggleSolo={onToggleSolo}
          onSeekMeasure={onSeekMeasure}
          onAuditionNote={onAuditionNote}
          engravingTier={engravingTier}
          inspectedCell={inspectedCell}
          onInspectMeasure={onInspectMeasure}
          onOpenPsychometricDrawer={onOpenPsychometricDrawer}
          zoom={popoutZoom}
        />

        {score.singText && score.lyricSegments.length > 0 && (
          <div className="mt-4 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4">
            <div className="mb-2 font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-accent)]">
              Synchronized Sung Libretto
            </div>
            <div className="flex flex-wrap gap-2">
              {score.lyricSegments
                .filter((seg) => seg.text.trim().length > 0)
                .map((seg, idx) => {
                  const isActive = idx === activeLyricSegmentIdx;
                  return (
                    <button
                      key={`pop-seg-${seg.measureIndex}`}
                      type="button"
                      onClick={() => onSeekRatio?.(seg.startRatio + 0.005)}
                      className={`rounded border px-2.5 py-1 font-display text-base italic transition-colors ${
                        isActive
                          ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                          : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                      }`}
                    >
                      {seg.text}
                    </button>
                  );
                })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
