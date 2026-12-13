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
      className="mt-4 rounded-md border border-[#D4CBB9] bg-[#FBF9F5] p-5 text-[#1C1917]"
    >
      {/* Card Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DFD3] pb-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C]">
            <span className="font-mono-tabular font-semibold text-[#7C2D36]">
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
          <h4 className="mt-1 font-display text-lg font-semibold text-[#1C1917]">
            {stave.actorName} — {calc.discourse} Discourse ({calc.matheme})
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onAuditionCharacterBar(measure.measureIndex, stave.actorId)
            }
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[#7C2D36] bg-[#7C2D36] px-3 py-1.5 text-xs font-medium text-[#FBF9F5] transition-colors hover:bg-[#63222A]"
          >
            <Play className="h-3.5 w-3.5" />
            Audition Character Bar
          </button>
          <button
            type="button"
            onClick={() => onAuditionFullBar(measure.measureIndex)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[#D4CBB9] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#1C1917] transition-colors hover:border-[#7C2D36]"
          >
            <Volume2 className="h-3.5 w-3.5 text-[#7C2D36]" />
            Audition Ensemble Bar
          </button>
          {onOpenPsychometricDrawer && (
            <button
              type="button"
              onClick={() => onOpenPsychometricDrawer(stave.actorId)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[#D4CBB9] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#1C1917] transition-colors hover:border-[#7C2D36]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#8A692C]" />
              Edit Psychometrics
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close measure derivation inspector"
            className="inline-flex items-center justify-center rounded border border-[#E5DFD3] bg-[#FFFFFF] p-1.5 text-[#57534E] transition-colors hover:border-[#7C2D36] hover:text-[#1C1917]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Four-Stage Chain of Custody */}
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Stage 1: Input Dynamical Vector */}
        <div className="space-y-2 border-b border-[#E5DFD3] pb-3 md:border-b-0 md:border-r md:pr-4 md:pb-0">
          <div className="text-xs font-semibold tracking-wide text-[#57534E]">
            01. Dynamical State Vector Ψ(i,m)
          </div>
          <dl className="space-y-1.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Local Trauma (τ)</dt>
              <dd className="font-mono-tabular font-semibold text-[#1C1917]">
                {calc.localTrauma.toFixed(2)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Entropy (H) / Lyapunov (λ)</dt>
              <dd className="font-mono-tabular text-[#1C1917]">
                {calc.localEntropy.toFixed(2)} / {calc.localLyapunov.toFixed(2)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Borromean Coupling (J)</dt>
              <dd
                className={`font-mono-tabular font-semibold ${
                  calc.borromeanJ < -0.25
                    ? "text-[#7C2D36]"
                    : calc.borromeanJ > 0.35
                    ? "text-[#1E3A8A]"
                    : "text-[#1C1917]"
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
              <dt className="text-[#78716C]">CB5T GRU Gates (r / z)</dt>
              <dd className="font-mono-tabular text-[#1C1917]">
                r={calc.gruResetGate.toFixed(2)} · z={calc.gruUpdateGate.toFixed(2)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Gottman Coupling R(j→i)</dt>
              <dd className="font-mono-tabular text-[#1C1917]">
                {calc.gottmanPartner
                  ? `${calc.gottmanInfluence >= 0 ? "+" : ""}${calc.gottmanInfluence.toFixed(2)} (${calc.gottmanPartner})`
                  : "Self-Coupled (0.00)"}
              </dd>
            </div>
          </dl>
        </div>

        {/* Stage 2: Formal Equations & Thom Cusp Catastrophe */}
        <div className="space-y-2 border-b border-[#E5DFD3] pb-3 lg:border-b-0 lg:border-r lg:pr-4 lg:pb-0">
          <div className="text-xs font-semibold tracking-wide text-[#57534E]">
            02. Lacanian &amp; Catastrophe Laws
          </div>
          <dl className="space-y-1.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Cusp Controls (α / β)</dt>
              <dd className="font-mono-tabular text-[#1C1917]">
                α={calc.cuspAlpha.toFixed(2)} · β={calc.cuspBeta.toFixed(2)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Discriminant 27α²−4β³</dt>
              <dd
                className={`font-mono-tabular font-semibold ${
                  calc.isScansion ? "text-[#7C2D36]" : "text-[#1C1917]"
                }`}
              >
                {calc.cuspDiscriminant.toFixed(2)}{" "}
                {calc.isScansion ? "⚡ Scansion Cut" : "(Continuous)"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Schenkerian Urlinie</dt>
              <dd className="font-mono-tabular text-[#8A692C]">
                {calc.schenkerianDegree}{" "}
                {calc.schenkerianDecoupled ? "(Decoupled H>0.72)" : "(Anchored)"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Dark Triad / Active Bias</dt>
              <dd className="font-mono-tabular text-[#1C1917]">
                {calc.dominantDarkTriad ?? "Low"} ·{" "}
                {calc.activeBias ? `${calc.biasGlyph ?? ""} ${calc.activeBias}` : "None"}
              </dd>
            </div>
          </dl>
          <p className="pt-1 text-[11px] leading-relaxed text-[#57534E]">
            {discourseSpec.musicalLaw}.
          </p>
        </div>

        {/* Stage 3: Empirical Audit of Realized Notes */}
        <div className="space-y-2 border-b border-[#E5DFD3] pb-3 md:border-b-0 md:border-r md:pr-4 md:pb-0">
          <div className="text-xs font-semibold tracking-wide text-[#57534E]">
            03. Realized Score Audit ({score.compositionSource === "ai-symbolic" ? "AI Composed" : "Calculus Engine"})
          </div>
          <dl className="space-y-1.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Realized Notes / Rests</dt>
              <dd className="font-mono-tabular text-[#1C1917]">
                {calc.realizedAudit.noteCount} notes ·{" "}
                {Math.round(calc.realizedAudit.restRatio * 100)}% rest
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Mean Interval / Max Leap</dt>
              <dd className="font-mono-tabular text-[#1C1917]">
                {calc.realizedAudit.meanIntervalSemitones.toFixed(1)} st /{" "}
                {calc.realizedAudit.maxLeapSemitones} st
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Dissonance / Syncopation</dt>
              <dd className="font-mono-tabular text-[#1C1917]">
                {Math.round(calc.realizedAudit.dissonanceRatio * 100)}% /{" "}
                {Math.round(calc.realizedAudit.syncopationRatio * 100)}%
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Urlinie Pitch Present</dt>
              <dd className="font-mono-tabular text-[#1C1917]">
                {calc.realizedAudit.urlinieAnchored ? "Verified" : "Free Foreground"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Engraved Pitches</dt>
              <dd className="truncate font-mono-tabular text-[#1C1917]">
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
          <div className="text-xs font-semibold tracking-wide text-[#57534E]">
            04. Acoustic Synthesis Modulation
          </div>
          <dl className="space-y-1.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Spectral Brightness Tilt</dt>
              <dd className="font-mono-tabular text-[#1C1917]">
                {cutoffPct >= 0 ? "+" : ""}
                {cutoffPct}% cutoff
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Harmonic Grit Saturation</dt>
              <dd className="font-mono-tabular text-[#1C1917]">{gritPct}% drive</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Borromean Intonation</dt>
              <dd className="font-mono-tabular text-[#1C1917]">
                {calc.audioMod.detuneCents >= 0 ? "+" : ""}
                {calc.audioMod.detuneCents.toFixed(1)} cents
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Vibrato (N vs. Psyc)</dt>
              <dd className="font-mono-tabular text-[#1C1917]">
                {calc.audioMod.vibratoRateHz.toFixed(1)} Hz ·{" "}
                {calc.audioMod.vibratoDepthCents.toFixed(0)}¢
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Arrhythmia Timing / Pan</dt>
              <dd className="font-mono-tabular text-[#1C1917]">
                {calc.audioMod.rubatoOffsetMs >= 0 ? "+" : ""}
                {calc.audioMod.rubatoOffsetMs.toFixed(0)} ms · pan{" "}
                {calc.audioMod.panBias >= 0 ? "+" : ""}
                {calc.audioMod.panBias.toFixed(2)}
              </dd>
            </div>
          </dl>
          {dossier && (
            <p className="pt-1 font-mono-tabular text-[11px] text-[#78716C]">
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
