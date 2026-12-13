"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Award,
  CheckCircle2,
  Headphones,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Sparkles,
  Undo2,
} from "lucide-react";
import { useStudio } from "@/context/AppProviders";
import {
  HALL_ACOUSTIC_LIST,
  auditScoreCounterpoint,
  buildCompactScoreDigest,
  type ConservatoryAdjudicationReport,
  type HallAcousticPreset,
  type MultimodalMasterCritique,
} from "@/lib/practicum-musicality";
import {
  renderScoreToWavDataUrl,
} from "@/lib/playback-engine";
import { postJsonWithRetry } from "@/lib/safe-fetch";
import type {
  AiComposedStavePayload,
  GeneratedScore,
} from "@/lib/psychometric-calculus";

interface PracticumQualityDeckProps {
  score: GeneratedScore;
  compiledLyriaPrompt: string;
  onApplyCorrectiveLyriaNote?: (note: string) => void;
}

const INTERVENTION_LABELS: Record<string, string> = {
  ready_for_concert: "Concert Ready — No Urgent Intervention",
  thin_accompaniment: "Thin Accompaniment Under Soloist",
  smooth_voice_leading: "Smooth Outer Voice-Leading & Low Spacing",
  rebalance_master_eq: "Rebalance Hall & Master Spectral EQ",
  full_orchestration_pass: "Run Pass-3 Deep Orchestration Refinement",
};

export function PracticumQualityDeck({
  score,
  compiledLyriaPrompt,
  onApplyCorrectiveLyriaNote,
}: PracticumQualityDeckProps) {
  const studio = useStudio();
  const cfg = studio.practicumConfig;

  const audit = useMemo(() => auditScoreCounterpoint(score), [score]);

  const [adjudicating, setAdjudicating] = useState(false);
  const [refining, setRefining] = useState(false);
  const [critiquing, setCritiquing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [editorialNotes, setEditorialNotes] = useState<string[]>([]);
  const [previousAiStaves, setPreviousAiStaves] = useState<
    AiComposedStavePayload[] | null
  >(null);
  const [canUndoRefinement, setCanUndoRefinement] = useState(false);
  const [showAllIssues, setShowAllIssues] = useState(false);

  const activeSceneKey =
    studio.activeScene?.id ?? `scene-${studio.activeSceneIndex}`;

  const getAuditionAudioForPass = async (): Promise<{
    base64: string;
    mimeType: string;
  }> => {
    const activeTrack =
      studio.renderedSuite[activeSceneKey] ?? studio.renderedAudio;
    if (activeTrack?.audioDataUrl) {
      const m = activeTrack.audioDataUrl.match(/^data:([^;]+);base64,(.+)$/);
      if (m && m[2].length < 13_000_000) {
        return { mimeType: m[1], base64: m[2] };
      }
    }
    const rendered = await renderScoreToWavDataUrl(score, {
      sampleRate: 24000,
      practicum: cfg,
    });
    const m = rendered.audioDataUrl.match(/^data:([^;]+);base64,(.+)$/);
    return {
      mimeType: m?.[1] ?? "audio/wav",
      base64: m?.[2] ?? "",
    };
  };

  const handleRunAdjudication = async () => {
    setErrorMsg(null);
    setAdjudicating(true);
    try {
      const audio = await getAuditionAudioForPass();
      const scoreDigest = buildCompactScoreDigest(score, audit);
      const res = await postJsonWithRetry<
        ConservatoryAdjudicationReport & { error?: string }
      >("/api/score/adjudicate", {
        scoreDigest,
        deterministicAudit: audit,
        audioBase64: audio.base64,
        audioMimeType: audio.mimeType,
      });
      if (!res.ok) {
        throw new Error(
          res.data?.error ||
            `Conservatory adjudication pass failed (HTTP ${res.status}).`
        );
      }
      studio.setLastAdjudication(res.data);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Conservatory adjudication pass failed."
      );
    } finally {
      setAdjudicating(false);
    }
  };

  const handleRunOrchestratorRefine = async () => {
    setErrorMsg(null);
    setRefining(true);
    try {
      const currentStaves: AiComposedStavePayload[] = score.staves.map((st) => ({
        actorId: st.actorId,
        measures: st.measures.map((m) => ({
          measureIndex: m.measureIndex,
          ...(m.lyricPhrase ? { lyricPhrase: m.lyricPhrase } : {}),
          notes: m.notes.map((n) => ({
            midi: n.midi,
            startBeat: n.startBeat,
            durationBeats: n.durationBeats,
            velocity: n.velocity,
          })),
        })),
      }));

      const res = await postJsonWithRetry<{
        model: string;
        editorialNotes: string[];
        refinedMeasuresCount: number;
        staves: AiComposedStavePayload[];
        error?: string;
      }>("/api/score/refine", {
        title: score.title,
        keyRoot: score.keyRoot,
        mode: score.mode,
        tempo: score.tempo,
        timeSignature: score.timeSignature,
        beatsPerMeasure: score.beatsPerMeasure,
        barCount: score.barCount,
        styleName: score.style.name,
        psychometrics: score.psychometrics,
        progression: score.progression,
        actors: score.staves.map((st) => ({
          actorId: st.actorId,
          actorName: st.actorName,
          role: st.role,
          instrumentName: st.instrument.name,
          minMidi: st.instrument.minMidi,
          maxMidi: st.instrument.maxMidi,
          vocalMode: st.vocalProfile?.mode ?? "spoken",
          vocalFach: st.vocalProfile?.fach,
        })),
        currentStaves,
        deterministicAudit: audit,
        adjudication: studio.lastAdjudication,
      });

      if (!res.ok) {
        throw new Error(
          res.data?.error ||
            `Independent orchestration refinement failed (HTTP ${res.status}).`
        );
      }

      setPreviousAiStaves(studio.aiComposedStaves);
      setCanUndoRefinement(true);
      setEditorialNotes(res.data.editorialNotes ?? []);
      studio.setComposedStavesForScene(activeSceneKey, res.data.staves);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Independent orchestration refinement pass failed."
      );
    } finally {
      setRefining(false);
    }
  };

  const handleUndoRefinement = () => {
    studio.setComposedStavesForScene(activeSceneKey, previousAiStaves);
    setCanUndoRefinement(false);
    setEditorialNotes([]);
  };

  const handleRunMasterCritique = async () => {
    setErrorMsg(null);
    setCritiquing(true);
    try {
      const audio = await getAuditionAudioForPass();
      const res = await postJsonWithRetry<
        MultimodalMasterCritique & { error?: string }
      >("/api/audio/master-critique", {
        audioBase64: audio.base64,
        audioMimeType: audio.mimeType,
        title: score.title,
        styleName: score.style.name,
        dominantRegister: score.dominantRegister,
        psychometrics: score.psychometrics,
        currentPracticum: cfg,
        currentLyriaPrompt: compiledLyriaPrompt,
      });
      if (!res.ok) {
        throw new Error(
          res.data?.error ||
            `Multimodal acoustic mastering critique failed (HTTP ${res.status}).`
        );
      }
      studio.setLastMasterCritique(res.data);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Multimodal acoustic mastering critique failed."
      );
    } finally {
      setCritiquing(false);
    }
  };

  const handleApplyMasterCritique = () => {
    const c = studio.lastMasterCritique;
    if (!c) return;
    studio.setPracticumConfig((prev) => ({
      ...prev,
      hallPreset: c.recommendedHallPreset,
      spotlightDucking: c.recommendedSpotlightDucking,
      sidechainVocalCarveDb: c.recommendedSidechainVocalCarveDb,
      masterEq: c.recommendedMasterEq,
    }));
  };

  const report = studio.lastAdjudication;
  const critique = studio.lastMasterCritique;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* LEFT COLUMN: PRIORITY 1 — PRACTICUM MUSICALITY & ACOUSTIC MASTERING DIALS */}
      <div className="space-y-3 rounded border border-[#E5DFD3] bg-[#FBF9F5] p-3.5 lg:col-span-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DFD3] pb-2">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-[#7C2D36]" />
            <div>
              <h4 className="font-display text-sm font-semibold text-[#1C1917]">
                Practicum Phrasing, Voicing &amp; Hall Acoustics
              </h4>
              <p className="text-[11px] text-[#78716C]">
                Live non-destructive musicality dials applied across playback,
                WAV rendering, and multi-act stitching.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => studio.resetPracticumConfig()}
            className="inline-flex items-center gap-1 rounded border border-[#E5DFD3] bg-[#FFFFFF] px-2 py-1 text-[11px] font-medium text-[#57534E] hover:border-[#7C2D36] hover:text-[#1C1917]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Defaults</span>
          </button>
        </div>

        {/* Concert Hall Acoustic Preset */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#57534E]">
              Concert Space Acoustics
            </span>
            <span className="font-mono-tabular text-[11px] text-[#7C2D36]">
              {HALL_ACOUSTIC_LIST.find((h) => h.id === cfg.hallPreset)?.label}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {HALL_ACOUSTIC_LIST.map((hall) => (
              <button
                key={hall.id}
                type="button"
                onClick={() =>
                  studio.setPracticumConfig((prev) => ({
                    ...prev,
                    hallPreset: hall.id as HallAcousticPreset,
                  }))
                }
                className={`rounded border px-2 py-1.5 text-left text-[11px] font-medium transition-colors ${
                  cfg.hallPreset === hall.id
                    ? "border-[#7C2D36] bg-[#7C2D36] text-[#FBF9F5]"
                    : "border-[#E5DFD3] bg-[#FFFFFF] text-[#1C1917] hover:border-[#7C2D36]"
                }`}
              >
                {hall.shortLabel}
              </button>
            ))}
          </div>
        </div>

        {/* Core Musicality Dials */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block space-y-1 rounded border border-[#E5DFD3] bg-[#FFFFFF] p-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-[#1C1917]">
                Spotlight Texture Ducking
              </span>
              <span className="font-mono-tabular font-semibold text-[#7C2D36]">
                {Math.round(cfg.spotlightDucking * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={cfg.spotlightDucking}
              onChange={(e) =>
                studio.setPracticumConfig((prev) => ({
                  ...prev,
                  spotlightDucking: Number(e.target.value),
                }))
              }
              className="w-full accent-[#7C2D36]"
            />
            <span className="block text-[10px] text-[#78716C]">
              Thins companion staves into sustained support during active vocal
              bars.
            </span>
          </label>

          <label className="block space-y-1 rounded border border-[#E5DFD3] bg-[#FFFFFF] p-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-[#1C1917]">
                4-Bar Phrase Arc &amp; Rubato
              </span>
              <span className="font-mono-tabular font-semibold text-[#7C2D36]">
                {Math.round(cfg.phraseArcDepth * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={cfg.phraseArcDepth}
              onChange={(e) =>
                studio.setPracticumConfig((prev) => ({
                  ...prev,
                  phraseArcDepth: Number(e.target.value),
                }))
              }
              className="w-full accent-[#7C2D36]"
            />
            <span className="block text-[10px] text-[#78716C]">
              Sculpts hairpin velocity contours, cadential ritardando, and vocal
              breath pauses.
            </span>
          </label>

          <label className="block space-y-1 rounded border border-[#E5DFD3] bg-[#FFFFFF] p-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-[#1C1917]">
                Sidechain Vocal-Pocket EQ
              </span>
              <span className="font-mono-tabular font-semibold text-[#7C2D36]">
                {cfg.sidechainVocalCarveDb.toFixed(1)} dB
              </span>
            </div>
            <input
              type="range"
              min={-9}
              max={0}
              step={0.3}
              value={cfg.sidechainVocalCarveDb}
              onChange={(e) =>
                studio.setPracticumConfig((prev) => ({
                  ...prev,
                  sidechainVocalCarveDb: Number(e.target.value),
                }))
              }
              className="w-full accent-[#7C2D36]"
            />
            <span className="block text-[10px] text-[#78716C]">
              Envelope-following mid carve ({cfg.masterEq.midCarveHz} Hz) during
              active speech.
            </span>
          </label>

          <div className="flex flex-col justify-between rounded border border-[#E5DFD3] bg-[#FFFFFF] p-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#1C1917]">
                Low-Interval Limit Guard (&lt; C3)
              </span>
              <input
                type="checkbox"
                checked={cfg.lowIntervalGuard}
                onChange={(e) =>
                  studio.setPracticumConfig((prev) => ({
                    ...prev,
                    lowIntervalGuard: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-[#7C2D36]"
              />
            </div>
            <p className="mt-1 text-[10px] text-[#78716C]">
              Prevents bass-register harmonic mud by opening cramped intervals
              below MIDI 48.
            </p>
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 border-t border-[#F0EAE0] pt-1.5 font-mono-tabular text-[10px] text-[#57534E]">
              <span>Low {cfg.masterEq.lowShelfDb >= 0 ? "+" : ""}{cfg.masterEq.lowShelfDb}dB</span>
              <span>Air {cfg.masterEq.presenceShelfDb >= 0 ? "+" : ""}{cfg.masterEq.presenceShelfDb}dB</span>
              <span>Rev ×{cfg.masterEq.reverbTrim.toFixed(2)}</span>
              <span>RMS {cfg.masterEq.targetRms.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Deterministic Pre-Render Counterpoint & Prosody Linter */}
        <div className="rounded border border-[#E5DFD3] bg-[#FFFFFF] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck
                className={`h-4 w-4 ${
                  audit.clarityScore >= 85
                    ? "text-[#166534]"
                    : audit.clarityScore >= 68
                    ? "text-[#92400E]"
                    : "text-[#991B1B]"
                }`}
              />
              <span className="text-xs font-semibold text-[#1C1917]">
                Deterministic Counterpoint &amp; Prosody Linter
              </span>
            </div>
            <span className="font-mono-tabular text-xs font-bold text-[#1C1917]">
              Clarity Index: {audit.clarityScore}/100
            </span>
          </div>

          <div className="mt-2 grid grid-cols-5 gap-1.5 text-center font-mono-tabular text-[10px]">
            <div className="rounded bg-[#FBF9F5] p-1.5">
              <div className="font-bold text-[#1C1917]">
                {audit.lowIntervalViolations}
              </div>
              <div className="text-[#78716C]">Low Mud</div>
            </div>
            <div className="rounded bg-[#FBF9F5] p-1.5">
              <div className="font-bold text-[#1C1917]">
                {audit.parallelPerfectViolations}
              </div>
              <div className="text-[#78716C]">Parallels</div>
            </div>
            <div className="rounded bg-[#FBF9F5] p-1.5">
              <div className="font-bold text-[#1C1917]">
                {audit.crowdedMeasuresCount}
              </div>
              <div className="text-[#78716C]">Crowded</div>
            </div>
            <div className="rounded bg-[#FBF9F5] p-1.5">
              <div className="font-bold text-[#1C1917]">
                {audit.tessituraStrainCount}
              </div>
              <div className="text-[#78716C]">Tessitura</div>
            </div>
            <div className="rounded bg-[#FBF9F5] p-1.5">
              <div className="font-bold text-[#1C1917]">
                {audit.prosodyMismatchCount}
              </div>
              <div className="text-[#78716C]">Prosody</div>
            </div>
          </div>

          {audit.issues.length > 0 ? (
            <div className="mt-2 space-y-1">
              {(showAllIssues ? audit.issues : audit.issues.slice(0, 3)).map(
                (iss) => (
                  <div
                    key={iss.id}
                    className="flex items-start gap-1.5 text-[11px] text-[#57534E]"
                  >
                    <AlertTriangle
                      className={`mt-0.5 h-3 w-3 shrink-0 ${
                        iss.severity === "warning"
                          ? "text-[#B45309]"
                          : "text-[#78716C]"
                      }`}
                    />
                    <span>{iss.detail}</span>
                  </div>
                )
              )}
              {audit.issues.length > 3 && (
                <button
                  type="button"
                  onClick={() => setShowAllIssues((v) => !v)}
                  className="text-[11px] font-semibold text-[#7C2D36] hover:underline"
                >
                  {showAllIssues
                    ? "Collapse diagnostics"
                    : `Show all ${audit.issues.length} diagnostics`}
                </button>
              )}
            </div>
          ) : (
            <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[#166534]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>
                Zero contrapuntal or low-interval spacing defects detected in
                this movement.
              </span>
            </p>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: PRIORITY 2 — MULTI-PASS INDEPENDENT AI CONSERVATORY JURY */}
      <div className="space-y-3 rounded border border-[#E5DFD3] bg-[#FBF9F5] p-3.5 lg:col-span-6">
        <div className="border-b border-[#E5DFD3] pb-2">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-[#7C2D36]" />
            <h4 className="font-display text-sm font-semibold text-[#1C1917]">
              Closed-Loop Multi-Pass Independent AI Quality Jury
            </h4>
          </div>
          <p className="mt-0.5 text-[11px] text-[#78716C]">
            Separates composition from adjudication: Pass 2 calibrated rubric
            gate, Pass 3 deep-reasoning orchestrator polish, and Pass 4
            multimodal audio mastering critique.
          </p>
        </div>

        {/* Action Strip */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <button
            type="button"
            disabled={adjudicating || refining || critiquing}
            onClick={handleRunAdjudication}
            className="inline-flex items-center justify-center gap-1.5 rounded border border-[#7C2D36] bg-[#7C2D36] px-2.5 py-2 text-xs font-semibold text-[#FBF9F5] transition-colors hover:bg-[#66232B] disabled:opacity-60"
          >
            {adjudicating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Activity className="h-3.5 w-3.5" />
            )}
            <span>Pass 2: Adjudicate</span>
          </button>

          <button
            type="button"
            disabled={adjudicating || refining || critiquing}
            onClick={handleRunOrchestratorRefine}
            className="inline-flex items-center justify-center gap-1.5 rounded border border-[#1C1917] bg-[#1C1917] px-2.5 py-2 text-xs font-semibold text-[#FBF9F5] transition-colors hover:bg-[#292524] disabled:opacity-60"
          >
            {refining ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>Pass 3: Refine Score</span>
          </button>

          <button
            type="button"
            disabled={adjudicating || refining || critiquing}
            onClick={handleRunMasterCritique}
            className="inline-flex items-center justify-center gap-1.5 rounded border border-[#8A692C] bg-[#FFFFFF] px-2.5 py-2 text-xs font-semibold text-[#1C1917] transition-colors hover:bg-[#F5EFE4] disabled:opacity-60"
          >
            {critiquing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Headphones className="h-3.5 w-3.5 text-[#8A692C]" />
            )}
            <span>Pass 4: Master Critic</span>
          </button>
        </div>

        {errorMsg && (
          <div className="rounded border border-[#FCA5A5] bg-[#FEF2F2] p-2.5 text-xs text-[#991B1B]">
            {errorMsg}
          </div>
        )}

        {/* Pass 2 Calibrated Adjudication Report Card */}
        {report && (
          <div className="space-y-2.5 rounded border border-[#E5DFD3] bg-[#FFFFFF] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0EAE0] pb-2">
              <div>
                <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[#78716C]">
                  Pass 2 Adjudication · {report.model}
                  {report.evaluatedAudioIncluded ? " (Multimodal Audio + Score)" : " (Score Only)"}
                </div>
                <div className="text-xs font-semibold text-[#1C1917]">
                  {INTERVENTION_LABELS[report.recommendedIntervention] ??
                    report.recommendedIntervention}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded px-2 py-0.5 font-mono-tabular text-[11px] font-bold ${
                    report.passGate
                      ? "bg-[#DCFCE7] text-[#166534]"
                      : "bg-[#FEF3C7] text-[#92400E]"
                  }`}
                >
                  {report.passGate ? "PASS GATE" : "REFINE ADVISED"} ·{" "}
                  {report.overallScore}/100
                </span>
              </div>
            </div>

            <div className="space-y-2">
              {report.rubrics.map((r) => (
                <div key={r.key} className="space-y-0.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[#1C1917]">{r.label}</span>
                    <span className="font-mono-tabular text-[#57534E]">
                      {r.rawScore.toFixed(1)}/{r.maxScore} ·{" "}
                      {Math.round(r.confidence * 100)}% conf.
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded bg-[#EFEAE0]">
                    <div
                      className="h-full bg-[#7C2D36] transition-all"
                      style={{
                        width: `${Math.round(r.scoreNormalized * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 border-t border-[#F0EAE0] pt-2 font-mono-tabular text-[10px] text-[#57534E]">
              <span>
                P(Low-Register Mud):{" "}
                <strong className="text-[#1C1917]">
                  {Math.round(report.lowRegisterMudProb * 100)}%
                </strong>
              </span>
              <span>
                P(Ensemble Crowding):{" "}
                <strong className="text-[#1C1917]">
                  {Math.round(report.contrapuntalCrowdingProb * 100)}%
                </strong>
              </span>
              <span>
                Intervention Conf.:{" "}
                <strong className="text-[#1C1917]">
                  {Math.round(report.interventionConfidence * 100)}%
                </strong>
              </span>
            </div>
          </div>
        )}

        {/* Pass 3 Orchestrator Editorial Notes + Undo */}
        {editorialNotes.length > 0 && (
          <div className="space-y-1.5 rounded border border-[#E5DFD3] bg-[#FFFFFF] p-3">
            <div className="flex items-center justify-between">
              <span className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[#7C2D36]">
                Pass 3 Orchestration Refinement Applied (gemini-4-carbon)
              </span>
              {canUndoRefinement && (
                <button
                  type="button"
                  onClick={handleUndoRefinement}
                  className="inline-flex items-center gap-1 rounded border border-[#E5DFD3] px-2 py-0.5 text-[11px] font-medium text-[#57534E] hover:border-[#7C2D36] hover:text-[#1C1917]"
                >
                  <Undo2 className="h-3 w-3" />
                  <span>Revert Pass 3</span>
                </button>
              )}
            </div>
            <ul className="list-disc space-y-1 pl-4 text-[11px] text-[#44403C]">
              {editorialNotes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Pass 4 Multimodal Acoustic Mastering Critic */}
        {critique && (
          <div className="space-y-2 rounded border border-[#E5DFD3] bg-[#FFFFFF] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[#8A692C]">
                Pass 4 Multimodal Acoustic Critique ({critique.model})
              </span>
              <button
                type="button"
                onClick={handleApplyMasterCritique}
                className="rounded border border-[#7C2D36] bg-[#7C2D36] px-2.5 py-1 text-[11px] font-semibold text-[#FBF9F5] hover:bg-[#66232B]"
              >
                Apply Mastering Profile
              </button>
            </div>
            <p className="text-xs leading-relaxed text-[#292524]">
              {critique.acousticDiagnosis}
            </p>
            <div className="flex flex-wrap gap-2 font-mono-tabular text-[10px] text-[#57534E]">
              <span>Hall: {critique.recommendedHallPreset}</span>
              <span>
                Spotlight: {Math.round(critique.recommendedSpotlightDucking * 100)}%
              </span>
              <span>
                Sidechain: {critique.recommendedSidechainVocalCarveDb} dB @{" "}
                {critique.recommendedMasterEq.midCarveHz} Hz
              </span>
              <span>
                Low {critique.recommendedMasterEq.lowShelfDb >= 0 ? "+" : ""}
                {critique.recommendedMasterEq.lowShelfDb} dB
              </span>
              <span>
                Air {critique.recommendedMasterEq.presenceShelfDb >= 0 ? "+" : ""}
                {critique.recommendedMasterEq.presenceShelfDb} dB
              </span>
            </div>
            {critique.correctiveLyriaPrompt && onApplyCorrectiveLyriaNote && (
              <div className="border-t border-[#F0EAE0] pt-2">
                <button
                  type="button"
                  onClick={() =>
                    onApplyCorrectiveLyriaNote(critique.correctiveLyriaPrompt)
                  }
                  className="text-[11px] font-semibold text-[#7C2D36] hover:underline"
                >
                  Load Corrective Prompt Into Director Note for Lyria Pass-2 →
                </button>
              </div>
            )}
          </div>
        )}

        {!report && editorialNotes.length === 0 && !critique && !errorMsg && (
          <div className="rounded border border-dashed border-[#D6CEC0] bg-[#FFFFFF] p-4 text-xs text-[#78716C]">
            Run <strong>Pass 2: Adjudicate</strong> to evaluate both the written
            multi-stave score and rendered audio across calibrated conservatory
            rubrics via <code className="font-mono-tabular">gemini-decision-1</code>,
            then optionally apply <strong>Pass 3</strong> surgical counterpoint
            refinement or <strong>Pass 4</strong> multimodal acoustic mastering.
          </div>
        )}
      </div>
    </div>
  );
}
