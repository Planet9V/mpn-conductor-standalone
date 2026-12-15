"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  Ear,
  FileText,
  Loader2,
  Sparkles,
  AlertTriangle,
} from "lucide-react";
import { useStudio } from "@/context/AppProviders";
import {
  INSTRUMENTS,
  ORCHESTRATION_STYLES,
  type GeneratedScore,
} from "@/lib/psychometric-calculus";
import { renderScoreToWavDataUrl } from "@/lib/playback-engine";
import { VERIFIED_GENRE_BENCHMARK_SNAPSHOT } from "@/lib/genre-qa-benchmark-data";
import {
  GENRE_QA_MINIMUM_BAR,
  formatGenreQaReportAsMarkdown,
  type GenreBenchmarkEntry,
  type GenreBenchmarkSnapshot,
  type GenreQaEngineTarget,
  type GenreQaEvaluationResult,
} from "@/lib/genre-qa-types";

interface GenreQaJuryPanelProps {
  score: GeneratedScore;
  compiledLyriaPrompt: string;
  onApplyCorrectiveLyriaNote?: (note: string) => void;
}

export function GenreQaJuryPanel({
  score,
  compiledLyriaPrompt,
  onApplyCorrectiveLyriaNote,
}: GenreQaJuryPanelProps) {
  const studio = useStudio();

  const [snapshot, setSnapshot] = useState<GenreBenchmarkSnapshot>(
    VERIFIED_GENRE_BENCHMARK_SNAPSHOT
  );
  const [liveResult, setLiveResult] = useState<GenreQaEvaluationResult | null>(
    null
  );
  const [auditingEngine, setAuditingEngine] =
    useState<GenreQaEngineTarget | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [appliedNoteFeedback, setAppliedNoteFeedback] = useState(false);

  const summary = useMemo(() => {
    const exactScores = snapshot.entries
      .map((e) => e.exactScoreRating)
      .filter((v): v is number => typeof v === "number");
    const lyriaScores = snapshot.entries
      .map((e) => e.lyria3Rating)
      .filter((v): v is number => typeof v === "number");
    const passed = snapshot.entries.filter((e) => e.passGate).length;
    const meanExact =
      exactScores.length > 0
        ? exactScores.reduce((a, b) => a + b, 0) / exactScores.length
        : null;
    const meanLyria =
      lyriaScores.length > 0
        ? lyriaScores.reduce((a, b) => a + b, 0) / lyriaScores.length
        : null;
    return {
      passed,
      total: snapshot.entries.length,
      meanExact,
      meanLyria,
    };
  }, [snapshot]);

  const updateSnapshotEntry = (result: GenreQaEvaluationResult) => {
    setSnapshot((prev) => {
      const nextEntries: GenreBenchmarkEntry[] = prev.entries.map((entry) => {
        if (entry.styleId !== result.styleId) return entry;
        const nextExact =
          result.engine === "score_exact"
            ? result.compositeScore
            : entry.exactScoreRating;
        const nextLyria =
          result.engine === "lyria3"
            ? result.compositeScore
            : entry.lyria3Rating;
        const bothPresent = nextExact !== null && nextLyria !== null;
        const nextOverall = bothPresent
          ? Number(((nextExact + nextLyria) / 2).toFixed(1))
          : nextExact ?? nextLyria;
        const passes = bothPresent
          ? nextExact >= GENRE_QA_MINIMUM_BAR &&
            nextLyria >= GENRE_QA_MINIMUM_BAR
          : (nextOverall ?? 0) >= GENRE_QA_MINIMUM_BAR;

        return {
          ...entry,
          exactScoreRating: nextExact,
          lyria3Rating: nextLyria,
          overallRating: nextOverall,
          passGate: passes,
          exactVerdict:
            result.engine === "score_exact"
              ? result.remediationAgent.executiveVerdict
              : entry.exactVerdict,
          lyriaVerdict:
            result.engine === "lyria3"
              ? result.remediationAgent.executiveVerdict
              : entry.lyriaVerdict,
          dspCentroidHz: result.dspTelemetry.analyzed
            ? result.dspTelemetry.spectralCentroidHz
            : entry.dspCentroidHz,
          dspTailDecay: result.dspTelemetry.analyzed
            ? result.dspTelemetry.tailDecayRatio
            : entry.dspTailDecay,
          lastAuditedIso: result.evaluatedAtIso,
        };
      });
      return {
        ...prev,
        generatedAtIso: result.evaluatedAtIso,
        passedCount: nextEntries.filter((e) => e.passGate).length,
        entries: nextEntries,
      };
    });
  };

  const runLiveAudit = async (engine: GenreQaEngineTarget) => {
    setErrorMsg(null);
    setAppliedNoteFeedback(false);
    setAuditingEngine(engine);

    try {
      let audioBase64 = "";
      let audioMimeType = "audio/wav";

      if (engine === "score_exact") {
        const rendered = await renderScoreToWavDataUrl(score, {
          sampleRate: 24000,
          practicum: studio.practicumConfig,
        });
        audioBase64 = rendered.audioDataUrl;
        audioMimeType = rendered.mimeType || "audio/wav";
      } else {
        const track = studio.renderedAudio;
        if (
          !track ||
          !track.audioDataUrl ||
          track.model === "score-exact-wav"
        ) {
          throw new Error(
            "Render a Lyria 3 AI Orchestra track for the current scene first, then audition it with the 4-Agent Jury."
          );
        }
        audioBase64 = track.audioDataUrl;
        audioMimeType = track.mimeType || "audio/mpeg";
      }

      const res = await fetch("/api/audio/genre-qa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          styleId: score.styleId,
          engine,
          audioBase64,
          audioMimeType,
          instrumentsUsed: score.staves.map((s) => s.instrument.name),
          chordSymbols: score.progression.slice(0, 12).map((c) => c.symbol),
          tempo: score.tempo,
          timeSignature: score.timeSignature,
          lyriaPrompt: compiledLyriaPrompt,
        }),
      });

      const payload = (await res.json()) as GenreQaEvaluationResult & {
        error?: string;
      };
      if (!res.ok) {
        throw new Error(
          payload?.error || `Genre QA Jury returned HTTP ${res.status}.`
        );
      }

      setLiveResult(payload);
      updateSnapshotEntry(payload);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "4-Agent Genre QA audition failed."
      );
    } finally {
      setAuditingEngine(null);
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mpn-17-genre-qa-report.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadMarkdown = () => {
    const md = formatGenreQaReportAsMarkdown(snapshot);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mpn-17-genre-qa-policy-report.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeStyleInstruments = Array.from(
    new Set(score.staves.map((s) => s.instrument.name))
  ).join(", ");

  return (
    <div className="space-y-4">
      {/* Top Policy KPI Bar (flat single-elevation, tabular numerals, zero pills) */}
      <div className="grid grid-cols-2 gap-3 border-b border-[var(--ui-border)] pb-4 md:grid-cols-4">
        <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-muted)]">
            Verified Pass Gate (≥ {GENRE_QA_MINIMUM_BAR.toFixed(1)})
          </div>
          <div className="font-mono-tabular mt-1 text-xl font-semibold text-[var(--ui-ink)]">
            {summary.passed} / {summary.total}
          </div>
        </div>
        <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-muted)]">
            Exact Score Mean
          </div>
          <div className="font-mono-tabular mt-1 text-xl font-semibold text-[var(--ui-ink)]">
            {summary.meanExact !== null ? `${summary.meanExact.toFixed(1)} / 10` : "—"}
          </div>
        </div>
        <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-muted)]">
            Lyria 3 Orchestra Mean
          </div>
          <div className="font-mono-tabular mt-1 text-xl font-semibold text-[var(--ui-ink)]">
            {summary.meanLyria !== null ? `${summary.meanLyria.toFixed(1)} / 10` : "—"}
          </div>
        </div>
        <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-muted)]">
            Active Genre Under Study
          </div>
          <div className="mt-1 truncate text-sm font-semibold text-[var(--ui-accent)]">
            {score.style.name}
          </div>
          <div className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
            {score.style.harmonySystem.replace(/_/g, " ")} ·{" "}
            {score.style.swingRatio > 0
              ? `${Math.round(score.style.swingRatio * 100)}% swing`
              : "straight"}
          </div>
        </div>
      </div>

      {/* Live 4-Agent Audition Action Bar */}
      <div className="flex flex-col gap-3 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3.5">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[var(--ui-ink)]">
            4-Agent Audio Listening &amp; Genre Authenticity Jury
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[var(--ui-ink-secondary)]">
            Active ensemble: {activeStyleInstruments}. Agent 1 extracts objective
            DSP telemetry; Agent 2 (Gemini 4 Neon) listens directly to the audio;
            Agent 3 (Gemini Decision 1) scores calibrated musicological rubrics;
            Agent 4 (Gemini 4 Hydrogen) enforces the ≥ 8.0/10 gate.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={auditingEngine !== null}
            onClick={() => void runLiveAudit("score_exact")}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-accent)] bg-[var(--ui-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-accent-ink)] disabled:opacity-50"
          >
            {auditingEngine === "score_exact" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Ear className="h-3.5 w-3.5" />
            )}
            <span>Audition Exact Score (4-Agent Jury)</span>
          </button>
          <button
            type="button"
            disabled={auditingEngine !== null}
            onClick={() => void runLiveAudit("lyria3")}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-50"
          >
            {auditingEngine === "lyria3" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>Audition Lyria 3 Track</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Policy MD</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>JSON</span>
          </button>
        </div>
      </div>

      {/* Explicit Loading State */}
      {auditingEngine && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded border border-[var(--ui-accent)]/40 bg-[var(--ui-accent-soft)] p-3 text-xs text-[var(--ui-ink)]"
        >
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--ui-accent)]" />
          <span>
            Rendering {auditingEngine === "score_exact" ? "24 kHz Exact Score WAV" : "Lyria 3 recording"} and
            running 4-Agent Listening Jury (DSP Telemetry + Gemini 4 Neon Audio Listener + Gemini Decision 1 Rubrics + Remediation Director)…
          </span>
        </div>
      )}

      {/* Explicit Error State */}
      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] p-3 text-xs text-[var(--ui-ink)]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Live 4-Agent Audition Result Card */}
      {liveResult && (
        <div
          data-testid="genre-qa-live-result"
          className="space-y-3 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ui-border)] pb-2.5">
            <div>
              <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[var(--ui-ink-muted)]">
                Live 4-Agent Audition ·{" "}
                {liveResult.engine === "score_exact"
                  ? "Exact Score Audio"
                  : "Lyria 3 AI Orchestra"}
              </div>
              <h4 className="font-display text-base font-semibold text-[var(--ui-ink)]">
                {liveResult.styleName}
              </h4>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="font-mono-tabular text-2xl font-bold text-[var(--ui-ink)]">
                  {liveResult.compositeScore.toFixed(1)}
                  <span className="text-xs font-normal text-[var(--ui-ink-muted)]">
                    {" "}
                    / 10
                  </span>
                </div>
                <div
                  className={`font-mono-tabular text-[11px] font-semibold ${
                    liveResult.passGate
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-[var(--ui-ink-secondary)]"
                  }`}
                >
                  {liveResult.passGate
                    ? "PASS (≥ 8.0 POLICY GATE)"
                    : "BELOW 8.0 BAR — TUNING ADVISED"}
                </div>
              </div>
            </div>
          </div>

          {/* 4-Subscore Strip from Agent 2 */}
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-2">
              <div className="text-[10px] uppercase text-[var(--ui-ink-muted)]">
                Timbral Fidelity
              </div>
              <div className="font-mono-tabular text-sm font-semibold text-[var(--ui-ink)]">
                {liveResult.listenerAgent.timbralFidelity.toFixed(1)} / 10
              </div>
            </div>
            <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-2">
              <div className="text-[10px] uppercase text-[var(--ui-ink-muted)]">
                Groove / Swing
              </div>
              <div className="font-mono-tabular text-sm font-semibold text-[var(--ui-ink)]">
                {liveResult.listenerAgent.grooveSwingPacing.toFixed(1)} / 10
              </div>
            </div>
            <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-2">
              <div className="text-[10px] uppercase text-[var(--ui-ink-muted)]">
                Harmonic Idiom
              </div>
              <div className="font-mono-tabular text-sm font-semibold text-[var(--ui-ink)]">
                {liveResult.listenerAgent.harmonicIdiom.toFixed(1)} / 10
              </div>
            </div>
            <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-2">
              <div className="text-[10px] uppercase text-[var(--ui-ink-muted)]">
                Acoustic Space
              </div>
              <div className="font-mono-tabular text-sm font-semibold text-[var(--ui-ink)]">
                {liveResult.listenerAgent.acousticSpace.toFixed(1)} / 10
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="space-y-1.5 text-xs">
              <div className="font-semibold text-[var(--ui-ink)]">
                Agent 2 Multimodal Listening Observation ({liveResult.listenerAgent.model})
              </div>
              <p className="text-[var(--ui-ink-secondary)]">
                {liveResult.listenerAgent.whatIsHeard}
              </p>
              <p className="text-[var(--ui-ink-muted)]">
                {liveResult.listenerAgent.acousticCritique}
              </p>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="font-semibold text-[var(--ui-ink)]">
                Agent 4 Remediation Verdict &amp; Agent 1 DSP Signal
              </div>
              <p className="text-[var(--ui-ink-secondary)]">
                {liveResult.remediationAgent.executiveVerdict}
              </p>
              {liveResult.dspTelemetry.analyzed && (
                <div className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                  Centroid {liveResult.dspTelemetry.spectralCentroidHz} Hz · Crest{" "}
                  {liveResult.dspTelemetry.crestFactorDb} dB · Tail Decay{" "}
                  {liveResult.dspTelemetry.tailDecayRatio} · Onsets{" "}
                  {liveResult.dspTelemetry.transientDensityPerSec}/s
                </div>
              )}
              {onApplyCorrectiveLyriaNote &&
                liveResult.remediationAgent.correctiveLyriaNote && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onApplyCorrectiveLyriaNote(
                          liveResult.remediationAgent.correctiveLyriaNote
                        );
                        setAppliedNoteFeedback(true);
                      }}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-accent)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ui-accent)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>
                        {appliedNoteFeedback
                          ? "Applied Corrective Note to Lyria 3"
                          : "Apply Corrective Note to Lyria 3"}
                      </span>
                    </button>
                  </div>
                )}
            </div>
          </div>
        </div>
      )}

      {/* 17-Genre Authenticity Matrix Table */}
      <div className="overflow-x-auto rounded border border-[var(--ui-border)] bg-[var(--ui-bg)]">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--ui-border)] bg-[var(--ui-surface)] text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-muted)]">
              <th className="px-3 py-2">Musical Genre</th>
              <th className="px-3 py-2">Native Ensemble</th>
              <th className="px-3 py-2 text-right">Exact Score</th>
              <th className="px-3 py-2 text-right">Lyria 3</th>
              <th className="px-3 py-2 text-right">Overall</th>
              <th className="px-3 py-2 text-right">Gate (≥ 8.0)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--ui-border)]">
            {snapshot.entries.map((entry) => {
              const styleDef = ORCHESTRATION_STYLES.find(
                (s) => s.id === entry.styleId
              );
              const isCurrent = entry.styleId === score.styleId;
              const instNames = (styleDef?.recommendedInstruments ?? [])
                .map(
                  (id) =>
                    INSTRUMENTS.find((x) => x.id === id)?.shortName ?? id
                )
                .join(" · ");

              return (
                <tr
                  key={entry.styleId}
                  className={
                    isCurrent
                      ? "bg-[var(--ui-accent-soft)]/60"
                      : "hover:bg-[var(--ui-surface)]"
                  }
                >
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => studio.setStyleId(entry.styleId)}
                      className="text-left hover:underline"
                    >
                      <div className="font-semibold text-[var(--ui-ink)]">
                        {entry.styleName}
                      </div>
                      <div className="text-[10px] text-[var(--ui-ink-muted)]">
                        {entry.category}
                      </div>
                    </button>
                  </td>
                  <td className="font-mono-tabular px-3 py-2 text-[11px] text-[var(--ui-ink-secondary)]">
                    {instNames}
                  </td>
                  <td className="font-mono-tabular px-3 py-2 text-right font-semibold text-[var(--ui-ink)]">
                    {entry.exactScoreRating !== null
                      ? entry.exactScoreRating.toFixed(1)
                      : "—"}
                  </td>
                  <td className="font-mono-tabular px-3 py-2 text-right font-semibold text-[var(--ui-ink)]">
                    {entry.lyria3Rating !== null
                      ? entry.lyria3Rating.toFixed(1)
                      : "—"}
                  </td>
                  <td className="font-mono-tabular px-3 py-2 text-right font-bold text-[var(--ui-ink)]">
                    {entry.overallRating !== null
                      ? entry.overallRating.toFixed(1)
                      : "—"}
                  </td>
                  <td className="font-mono-tabular px-3 py-2 text-right text-[11px] font-semibold">
                    {entry.overallRating === null ? (
                      <span className="text-[var(--ui-ink-muted)]">PENDING</span>
                    ) : entry.passGate ? (
                      <span className="text-emerald-600 dark:text-emerald-400">
                        PASS
                      </span>
                    ) : (
                      <span className="text-[var(--ui-ink-secondary)]">
                        BELOW BAR
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
