"use client";

import React from "react";
import type {
  ActorStave,
  GeneratedScore,
  StaveMeasure,
} from "@/lib/psychometric-calculus";
import { getDiscourseSpecification } from "@/lib/psychometric-calculus";
import { Play, SlidersHorizontal, Volume2, X } from "lucide-react";

interface MeasureDerivationCardProps {
  score: GeneratedScore;
  stave: ActorStave;
  measure: StaveMeasure;
  onAuditionCharacterBar: (measureIndex: number, actorId: string) => void;
  onAuditionFullBar: (measureIndex: number) => void;
  onOpenPsychometricDrawer?: (actorId: string) => void;
  onClose: () => void;
}

export function MeasureDerivationCard({
  score,
  stave,
  measure,
  onAuditionCharacterBar,
  onAuditionFullBar,
  onOpenPsychometricDrawer,
  onClose,
}: MeasureDerivationCardProps) {
  const calc = measure.calculus;
  const dossier = stave.psychometricDossier;
  if (!calc) return null;

  const discourseSpec = getDiscourseSpecification(calc.discourse);
  const cutoffPct = Math.round((calc.audioMod.filterCutoffScale - 1) * 100);
  const gritPct = Math.round(calc.audioMod.gritAmount * 100);

  return (
    <section
      aria-label={`McKenney-Lacan derivation for ${stave.actorName}, measure ${measure.measureIndex + 1}`}
      className="mt-4 rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] p-5 text-[var(--ui-ink)]"
    >
      {/* Card Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] pb-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ui-ink-muted)]">
            <span className="font-mono-tabular font-semibold text-[var(--ui-accent)]">
              Measure {measure.measureIndex + 1}
            </span>
            <span aria-hidden="true">·</span>
            <span>{stave.instrument.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              Chord {measure.chordSymbol} [{measure.operation}]
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              Authority κ={Math.round(calc.calculusAuthority * 100)}%
            </span>
          </div>
          <h4 className="mt-1 font-display text-lg font-semibold text-[var(--ui-ink)]">
            {stave.actorName} — {calc.discourse} Discourse ({calc.matheme})
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onAuditionCharacterBar(measure.measureIndex, stave.actorId)
            }
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-accent)] bg-[var(--ui-accent)] px-3 py-1.5 text-xs font-medium text-[var(--ui-accent-ink)] transition-colors hover:bg-[var(--ui-accent-hover)]"
          >
            <Play className="h-3.5 w-3.5" />
            Audition Character Bar
          </button>
          <button
            type="button"
            onClick={() => onAuditionFullBar(measure.measureIndex)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-ink)] transition-colors hover:border-[var(--ui-accent)]"
          >
            <Volume2 className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
            Audition Ensemble Bar
          </button>
          {onOpenPsychometricDrawer && (
            <button
              type="button"
              onClick={() => onOpenPsychometricDrawer(stave.actorId)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-ink)] transition-colors hover:border-[var(--ui-accent)]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--ui-accent-secondary)]" />
              Edit Psychometrics
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close measure derivation inspector"
            className="inline-flex items-center justify-center rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-1.5 text-[var(--ui-ink-secondary)] transition-colors hover:border-[var(--ui-accent)] hover:text-[var(--ui-ink)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Four-Stage Chain of Custody */}
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Stage 1: Input Dynamical Vector */}
        <div className="space-y-2 border-b border-[var(--ui-border)] pb-3 md:border-b-0 md:border-r md:pr-4 md:pb-0">
          <div className="text-xs font-semibold tracking-wide text-[var(--ui-ink-secondary)]">
            01. Dynamical State Vector Ψ(i,m)
          </div>
          <dl className="space-y-1.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ui-ink-muted)]">Local Trauma (τ)</dt>
              <dd className="font-mono-tabular font-semibold text-[var(--ui-ink)]">
                {calc.localTrauma.toFixed(2)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ui-ink-muted)]">Entropy (H) / Lyapunov (λ)</dt>
              <dd className="font-mono-tabular text-[var(--ui-ink)]">
                {calc.localEntropy.toFixed(2)} / {calc.localLyapunov.toFixed(2)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ui-ink-muted)]">Borromean Coupling (J)</dt>
              <dd
                className={`font-mono-tabular font-semibold ${
                  calc.borromeanJ < -0.25
                    ? "text-[var(--ui-accent)]"
                    : calc.borromeanJ > 0.35
                    ? "text-[#1E3A8A]"
                    : "text-[var(--ui-ink)]"
                }`}
              >
                {calc.borromeanJ >= 0 ? "+" : ""}
                {calc.borromeanJ.toFixed(2)}{" "}
                {calc.borromeanJ < -0.25
                  ? "(Repulsion)"
                  : calc.borromeanJ > 0.35
                  ? "(Ferromagnetic)"
                  : "(Transitional)"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ui-ink-muted)]">CB5T GRU Gates (r / z)</dt>
              <dd className="font-mono-tabular text-[var(--ui-ink)]">
                r={calc.gruResetGate.toFixed(2)} · z={calc.gruUpdateGate.toFixed(2)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ui-ink-muted)]">Gottman Coupling R(j→i)</dt>
              <dd className="font-mono-tabular text-[var(--ui-ink)]">
                {calc.gottmanPartner
                  ? `${calc.gottmanInfluence >= 0 ? "+" : ""}${calc.gottmanInfluence.toFixed(2)} (${calc.gottmanPartner})`
                  : "Self-Coupled (0.00)"}
              </dd>
            </div>
          </dl>
        </div>

        {/* Stage 2: Formal Equations & Thom Cusp Catastrophe */}
        <div className="space-y-2 border-b border-[var(--ui-border)] pb-3 lg:border-b-0 lg:border-r lg:pr-4 lg:pb-0">
          <div className="text-xs font-semibold tracking-wide text-[var(--ui-ink-secondary)]">
            02. Lacanian &amp; Catastrophe Laws
          </div>
          <dl className="space-y-1.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ui-ink-muted)]">Cusp Controls (α / β)</dt>
              <dd className="font-mono-tabular text-[var(--ui-ink)]">
                α={calc.cuspAlpha.toFixed(2)} · β={calc.cuspBeta.toFixed(2)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ui-ink-muted)]">Discriminant 27α²−4β³</dt>
              <dd
                className={`font-mono-tabular font-semibold ${
                  calc.isScansion ? "text-[var(--ui-accent)]" : "text-[var(--ui-ink)]"
                }`}
              >
                {calc.cuspDiscriminant.toFixed(2)}{" "}
                {calc.isScansion ? "⚡ Scansion Cut" : "(Continuous)"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ui-ink-muted)]">Schenkerian Urlinie</dt>
              <dd className="font-mono-tabular text-[var(--ui-accent-secondary)]">
                {calc.schenkerianDegree}{" "}
                {calc.schenkerianDecoupled ? "(Decoupled H>0.72)" : "(Anchored)"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ui-ink-muted)]">Dark Triad / Active Bias</dt>
              <dd className="font-mono-tabular text-[var(--ui-ink)]">
                {calc.dominantDarkTriad ?? "Low"} ·{" "}
                {calc.activeBias ? `${calc.biasGlyph ?? ""} ${calc.activeBias}` : "None"}
              </dd>
            </div>
          </dl>
          <p className="pt-1 text-[11px] leading-relaxed text-[var(--ui-ink-secondary)]">
            {discourseSpec.musicalLaw}.
          </p>
        </div>

        {/* Stage 3: Empirical Audit of Realized Notes */}
        <div className="space-y-2 border-b border-[var(--ui-border)] pb-3 md:border-b-0 md:border-r md:pr-4 md:pb-0">
          <div className="text-xs font-semibold tracking-wide text-[var(--ui-ink-secondary)]">
            03. Realized Score Audit ({score.compositionSource === "ai-symbolic" ? "AI Composed" : "Calculus Engine"})
          </div>
          <dl className="space-y-1.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ui-ink-muted)]">Realized Notes / Rests</dt>
              <dd className="font-mono-tabular text-[var(--ui-ink)]">
                {calc.realizedAudit.noteCount} notes ·{" "}
                {Math.round(calc.realizedAudit.restRatio * 100)}% rest
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ui-ink-muted)]">Mean Interval / Max Leap</dt>
              <dd className="font-mono-tabular text-[var(--ui-ink)]">
                {calc.realizedAudit.meanIntervalSemitones.toFixed(1)} st /{" "}
                {calc.realizedAudit.maxLeapSemitones} st
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ui-ink-muted)]">Dissonance / Syncopation</dt>
              <dd className="font-mono-tabular text-[var(--ui-ink)]">
                {Math.round(calc.realizedAudit.dissonanceRatio * 100)}% /{" "}
                {Math.round(calc.realizedAudit.syncopationRatio * 100)}%
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ui-ink-muted)]">Urlinie Pitch Present</dt>
              <dd className="font-mono-tabular text-[var(--ui-ink)]">
                {calc.realizedAudit.urlinieAnchored ? "Verified" : "Free Foreground"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ui-ink-muted)]">Engraved Pitches</dt>
              <dd className="truncate font-mono-tabular text-[var(--ui-ink)]">
                {measure.notes.length > 0
                  ? measure.notes
                      .slice(0, 6)
                      .map((n) => n.pitchName)
                      .join(" ")
                  : "Tacet"}
              </dd>
            </div>
          </dl>
        </div>

        {/* Stage 4: Audible Acoustic DSP Modulators */}
        <div className="space-y-2">
          <div className="text-xs font-semibold tracking-wide text-[var(--ui-ink-secondary)]">
            04. Acoustic Synthesis Modulation
          </div>
          <dl className="space-y-1.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ui-ink-muted)]">Spectral Brightness Tilt</dt>
              <dd className="font-mono-tabular text-[var(--ui-ink)]">
                {cutoffPct >= 0 ? "+" : ""}
                {cutoffPct}% cutoff
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ui-ink-muted)]">Harmonic Grit Saturation</dt>
              <dd className="font-mono-tabular text-[var(--ui-ink)]">{gritPct}% drive</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ui-ink-muted)]">Borromean Intonation</dt>
              <dd className="font-mono-tabular text-[var(--ui-ink)]">
                {calc.audioMod.detuneCents >= 0 ? "+" : ""}
                {calc.audioMod.detuneCents.toFixed(1)} cents
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ui-ink-muted)]">Vibrato (N vs. Psyc)</dt>
              <dd className="font-mono-tabular text-[var(--ui-ink)]">
                {calc.audioMod.vibratoRateHz.toFixed(1)} Hz ·{" "}
                {calc.audioMod.vibratoDepthCents.toFixed(0)}¢
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ui-ink-muted)]">Arrhythmia Timing / Pan</dt>
              <dd className="font-mono-tabular text-[var(--ui-ink)]">
                {calc.audioMod.rubatoOffsetMs >= 0 ? "+" : ""}
                {calc.audioMod.rubatoOffsetMs.toFixed(0)} ms · pan{" "}
                {calc.audioMod.panBias >= 0 ? "+" : ""}
                {calc.audioMod.panBias.toFixed(2)}
              </dd>
            </div>
          </dl>
          {dossier && (
            <p className="pt-1 font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
              DISC({dossier.disc.D.toFixed(2)},{dossier.disc.I.toFixed(2)},
              {dossier.disc.S.toFixed(2)},{dossier.disc.C.toFixed(2)}) · DT=
              {dossier.darkTriadComposite.toFixed(2)}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
