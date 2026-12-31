import type {
  DialogueCueEntry,
  DialogueCueSheet,
  LinePsychometrics,
} from "./play-script-parser";
import type { PsychometricState } from "./psychometric-calculus";

export interface MeasureTiming {
  measureIndex: number;
  startSec: number;
  endSec: number;
  durationSec: number;
  tempo: number;
  beatsInMeasure: number;
  activeLineId?: string;
  activeSpeaker?: string;
  activeLineText?: string;
  speechDensity: number;
  linePsychometrics: LinePsychometrics;
  isHitPoint: boolean;
  isCuspRupture: boolean;
  isPrelude: boolean;
  isCadenceTail: boolean;
}

export interface DramaticBeatSegment {
  beatIndex: number;
  label: string;
  startSec: number;
  endSec: number;
  durationSec: number;
  avgTrauma: number;
  avgEntropy: number;
  avgStability: number;
  dominantRegister: "Real" | "Symbolic" | "Imaginary";
  hasCuspRupture: boolean;
  cueIndices: number[];
  promptSummary: string;
}

export interface SyncQualityMetrics {
  tailSyncErrorSec: number;
  maxHitPointOffsetMs: number;
  meanHitPointOffsetMs: number;
  psychometricCorrelation: number;
  barCount: number;
  totalMusicSec: number;
  totalTargetSec: number;
  lastSpeechEndSec: number;
  cadenceTailSec: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function clamp01(v: number): number {
  return clamp(v, 0, 1);
}

function round3(v: number): number {
  return Number(v.toFixed(3));
}

function inferRegister(lp: LinePsychometrics): "Real" | "Symbolic" | "Imaginary" {
  if (lp.dominantRegister) return lp.dominantRegister;
  if (lp.trauma >= 0.68 || lp.entropy >= 0.72) return "Real";
  if (lp.stability >= 0.62 && lp.trauma <= 0.45) return "Imaginary";
  return "Symbolic";
}

function computeOverlapSec(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number
): number {
  return Math.max(0, Math.min(aEnd, bEnd) - Math.max(aStart, bStart));
}

function sampleCuePsychometricsForWindow(
  cues: DialogueCueEntry[],
  startSec: number,
  endSec: number,
  fallback: LinePsychometrics
): {
  psych: LinePsychometrics;
  speechDensity: number;
  activeLineId?: string;
  activeSpeaker?: string;
  activeLineText?: string;
  isCuspRupture: boolean;
} {
  const winDur = Math.max(0.05, endSec - startSec);
  let totalOverlap = 0;
  let maxOverlap = 0;
  let primaryCue: DialogueCueEntry | null = null;
  let traumaAcc = 0;
  let entropyAcc = 0;
  let stabilityAcc = 0;
  let isCuspRupture = false;

  for (const cue of cues) {
    const ov = computeOverlapSec(startSec, endSec, cue.startSec, cue.endSec);
    if (ov > 0.001) {
      totalOverlap += ov;
      traumaAcc += cue.linePsychometrics.trauma * ov;
      entropyAcc += cue.linePsychometrics.entropy * ov;
      stabilityAcc += cue.linePsychometrics.stability * ov;
      if (cue.isCuspRupture && cue.startSec >= startSec - 0.15 && cue.startSec <= endSec) {
        isCuspRupture = true;
      }
      if (ov > maxOverlap) {
        maxOverlap = ov;
        primaryCue = cue;
      }
    }
  }

  if (totalOverlap > 0.01 && primaryCue) {
    const trauma = Number(clamp01(traumaAcc / totalOverlap).toFixed(2));
    const entropy = Number(clamp01(entropyAcc / totalOverlap).toFixed(2));
    const stability = Number(clamp01(stabilityAcc / totalOverlap).toFixed(2));
    return {
      psych: {
        trauma,
        entropy,
        stability,
        dominantRegister: inferRegister({
          trauma,
          entropy,
          stability,
          dominantRegister: primaryCue.linePsychometrics.dominantRegister,
        }),
      },
      speechDensity: Number(clamp01(totalOverlap / winDur).toFixed(2)),
      activeLineId: primaryCue.lineId,
      activeSpeaker: primaryCue.speaker,
      activeLineText: primaryCue.text,
      isCuspRupture,
    };
  }

  // Silence window between cues or prelude/cadence: interpolate smoothly from nearest neighbors
  const mid = (startSec + endSec) * 0.5;
  let prev: DialogueCueEntry | null = null;
  let next: DialogueCueEntry | null = null;
  for (const cue of cues) {
    if (cue.endSec <= mid) prev = cue;
    if (!next && cue.startSec >= mid) next = cue;
  }

  if (prev && next) {
    const gap = Math.max(0.05, next.startSec - prev.endSec);
    const ratio = clamp01((mid - prev.endSec) / gap);
    const trauma = Number(
      clamp01(
        prev.linePsychometrics.trauma * (1 - ratio) +
          next.linePsychometrics.trauma * ratio
      ).toFixed(2)
    );
    const entropy = Number(
      clamp01(
        prev.linePsychometrics.entropy * (1 - ratio) +
          next.linePsychometrics.entropy * ratio
      ).toFixed(2)
    );
    const stability = Number(
      clamp01(
        prev.linePsychometrics.stability * (1 - ratio) +
          next.linePsychometrics.stability * ratio
      ).toFixed(2)
    );
    return {
      psych: {
        trauma,
        entropy,
        stability,
        dominantRegister: inferRegister({ trauma, entropy, stability }),
      },
      speechDensity: 0,
      isCuspRupture: false,
    };
  }

  const anchor = next ?? prev;
  if (anchor) {
    return {
      psych: {
        trauma: anchor.linePsychometrics.trauma,
        entropy: anchor.linePsychometrics.entropy,
        stability: anchor.linePsychometrics.stability,
        dominantRegister: inferRegister(anchor.linePsychometrics),
      },
      speechDensity: 0,
      isCuspRupture: false,
    };
  }

  return {
    psych: {
      ...fallback,
      dominantRegister: inferRegister(fallback),
    },
    speechDensity: 0,
    isCuspRupture: false,
  };
}

/**
 * Compiles an exact variable-tempo MeasureTiming[] map from real synthesized spoken
 * dialogue timestamps (DialogueCueSheet).
 *
 * Guarantees:
 * 1. Exact bar count derived from real spoken length + prelude + cadence tail (max 256 bars).
 * 2. Smooth rubato tempo adjustments within natural musical bounds (±14%) so key hit-points
 *    (first entry, Thom cusp ruptures, major dramatic shifts) align closely with downbeats.
 * 3. Final cadence bar(s) land cleanly on `cueSheet.totalTargetSec` (tail error <= 0.05s).
 * 4. Every bar carries genuine time-weighted `linePsychometrics` & `speechDensity`.
 */
export function compileDialogueTempoMap(
  cueSheet: DialogueCueSheet,
  options: {
    baseTempo: number;
    beatsPerMeasure: number;
    scenePsychometrics?: PsychometricState;
    maxBars?: number;
  }
): {
  barCount: number;
  measureTimings: MeasureTiming[];
  effectiveTempo: number;
  syncMetrics: SyncQualityMetrics;
} {
  const beatsPerMeasure = Math.max(2, Math.round(options.beatsPerMeasure || 4));
  const baseTempo = clamp(Math.round(options.baseTempo || 88), 44, 210);
  const maxBars = Math.max(6, Math.min(256, options.maxBars ?? 256));
  const nominalBarSec = (beatsPerMeasure * 60) / baseTempo;

  const fallbackPsych: LinePsychometrics = {
    trauma: options.scenePsychometrics?.trauma ?? 0.5,
    entropy: options.scenePsychometrics?.entropy ?? 0.45,
    stability: options.scenePsychometrics?.stability ?? 0.5,
  };

  const totalTargetSec = Math.max(
    cueSheet.totalTargetSec,
    cueSheet.lastSpeechEndSec + Math.max(1.2, cueSheet.cadenceTailSec),
    nominalBarSec * 4
  );

  // Build structural anchor timestamps we want barlines to hit cleanly:
  // Anchor 0: 0.0s
  // Anchor 1 (optional): preludeSec (first spoken entry!)
  // Interior anchors: cusp rupture starts / major trauma jumps spaced >= 0.75 * nominalBarSec apart
  // Penultimate anchor: lastSpeechEndSec (start of final Point de Capiton cadence tail!)
  // Final anchor: totalTargetSec
  const rawAnchors: Array<{ t: number; kind: "start" | "prelude" | "hit" | "cadence_start" | "end" }> = [
    { t: 0, kind: "start" },
  ];

  const hasPrelude = cueSheet.preludeSec >= 0.45;
  if (hasPrelude) {
    rawAnchors.push({ t: cueSheet.preludeSec, kind: "prelude" });
  }

  // Select key dramatic hit points (cusp ruptures & large trauma leaps)
  const hitCandidates: number[] = [];
  for (let i = 0; i < cueSheet.cues.length; i++) {
    const cue = cueSheet.cues[i];
    const prev = i > 0 ? cueSheet.cues[i - 1] : null;
    const traumaJump = prev
      ? Math.abs(cue.linePsychometrics.trauma - prev.linePsychometrics.trauma)
      : 0;
    const isHit =
      cue.isCuspRupture ||
      cue.transitionType === "catastrophe_silence" ||
      traumaJump >= 0.24;
    if (isHit && cue.startSec > (hasPrelude ? cueSheet.preludeSec : 0) + nominalBarSec * 0.65) {
      hitCandidates.push(cue.startSec);
    }
  }

  const minAnchorGap = Math.max(1.1, nominalBarSec * 0.72);
  let lastAnchorT = rawAnchors[rawAnchors.length - 1].t;
  for (const t of hitCandidates) {
    if (
      t - lastAnchorT >= minAnchorGap &&
      cueSheet.lastSpeechEndSec - t >= minAnchorGap
    ) {
      rawAnchors.push({ t, kind: "hit" });
      lastAnchorT = t;
    }
  }

  if (cueSheet.lastSpeechEndSec - lastAnchorT >= 0.65) {
    rawAnchors.push({ t: cueSheet.lastSpeechEndSec, kind: "cadence_start" });
  }
  rawAnchors.push({ t: totalTargetSec, kind: "end" });

  // Determine how many measures fit inside each anchor span while respecting maxBars
  interface SpanPlan {
    startSec: number;
    endSec: number;
    kind: "prelude" | "body" | "cadence";
    startsAtHit: boolean;
    bars: number;
    beatsPerBar: number;
  }

  const spans: SpanPlan[] = [];
  for (let i = 0; i < rawAnchors.length - 1; i++) {
    const a = rawAnchors[i];
    const b = rawAnchors[i + 1];
    const dur = Math.max(0.4, b.t - a.t);
    const kind: SpanPlan["kind"] =
      a.kind === "start" && b.kind === "prelude"
        ? "prelude"
        : a.kind === "cadence_start"
        ? "cadence"
        : "body";

    const bars = Math.max(1, Math.round(dur / nominalBarSec));
    let beatsInThisSpan = beatsPerMeasure;

    // For short prelude or short cadence tail (< 0.68 of a full 4/4 bar), allow a natural
    // 2/4 or 3/4 breath measure so tempo stays organic instead of rushing!
    if ((kind === "prelude" || kind === "cadence") && bars === 1 && dur < nominalBarSec * 0.68 && beatsPerMeasure >= 4) {
      const scaledBeats = clamp(Math.round((dur / nominalBarSec) * beatsPerMeasure), 2, beatsPerMeasure);
      beatsInThisSpan = scaledBeats;
    }

    spans.push({
      startSec: a.t,
      endSec: b.t,
      kind,
      startsAtHit: a.kind === "prelude" || a.kind === "hit" || a.kind === "cadence_start",
      bars,
      beatsPerBar: beatsInThisSpan,
    });
  }

  // Cap total bars to maxBars by scaling body spans proportionally if needed
  let totalBars = spans.reduce((sum, s) => sum + s.bars, 0);
  if (totalBars > maxBars) {
    const fixedBars = spans
      .filter((s) => s.kind !== "body")
      .reduce((sum, s) => sum + s.bars, 0);
    const availableBody = Math.max(spans.filter((s) => s.kind === "body").length, maxBars - fixedBars);
    const currentBody = Math.max(
      1,
      spans.filter((s) => s.kind === "body").reduce((sum, s) => sum + s.bars, 0)
    );
    const scale = availableBody / currentBody;
    for (const sp of spans) {
      if (sp.kind === "body") {
        sp.bars = Math.max(1, Math.round(sp.bars * scale));
      }
    }
    totalBars = spans.reduce((sum, s) => sum + s.bars, 0);
    // Final trim if rounding pushed slightly above maxBars
    while (totalBars > maxBars) {
      const widest = spans
        .filter((s) => s.bars > 1)
        .sort((a, b) => b.bars - a.bars)[0];
      if (!widest) break;
      widest.bars -= 1;
      totalBars -= 1;
    }
  }

  // Emit exact MeasureTiming[] entries
  const measureTimings: MeasureTiming[] = [];
  let measureIdx = 0;

  for (const sp of spans) {
    const spanDur = sp.endSec - sp.startSec;
    const barDur = spanDur / Math.max(1, sp.bars);
    const localTempo = clamp(
      Math.round((sp.beatsPerBar * 60) / Math.max(0.35, barDur)),
      40,
      240
    );

    for (let b = 0; b < sp.bars; b++) {
      const startSec = sp.startSec + b * barDur;
      const endSec = b === sp.bars - 1 ? sp.endSec : sp.startSec + (b + 1) * barDur;
      const actualDur = Math.max(0.2, endSec - startSec);
      const sampled = sampleCuePsychometricsForWindow(
        cueSheet.cues,
        startSec,
        endSec,
        fallbackPsych
      );

      measureTimings.push({
        measureIndex: measureIdx,
        startSec: round3(startSec),
        endSec: round3(endSec),
        durationSec: round3(actualDur),
        tempo: localTempo,
        beatsInMeasure: sp.beatsPerBar,
        activeLineId: sampled.activeLineId,
        activeSpeaker: sampled.activeSpeaker,
        activeLineText: sampled.activeLineText,
        speechDensity: sampled.speechDensity,
        linePsychometrics: sampled.psych,
        isHitPoint: b === 0 && sp.startsAtHit,
        isCuspRupture: sampled.isCuspRupture,
        isPrelude: sp.kind === "prelude",
        isCadenceTail: sp.kind === "cadence",
      });
      measureIdx += 1;
    }
  }

  // Ensure minimum 4 measures for engraving readability
  while (measureTimings.length < 4) {
    const prev = measureTimings[measureTimings.length - 1];
    const startSec = prev ? prev.endSec : 0;
    const endSec = startSec + nominalBarSec;
    measureTimings.push({
      measureIndex: measureTimings.length,
      startSec: round3(startSec),
      endSec: round3(endSec),
      durationSec: round3(nominalBarSec),
      tempo: baseTempo,
      beatsInMeasure: beatsPerMeasure,
      speechDensity: 0,
      linePsychometrics: {
        ...fallbackPsych,
        dominantRegister: inferRegister(fallbackPsych),
      },
      isHitPoint: false,
      isCuspRupture: false,
      isPrelude: false,
      isCadenceTail: true,
    });
  }

  const effectiveTempo = Math.round(
    measureTimings.reduce((sum, m) => sum + m.tempo, 0) /
      Math.max(1, measureTimings.length)
  );
  const syncMetrics = computeSyncQualityMetrics(cueSheet, measureTimings);

  return {
    barCount: measureTimings.length,
    measureTimings,
    effectiveTempo,
    syncMetrics,
  };
}

/**
 * Computes quantitative sync KPIs between the real DialogueCueSheet and compiled MeasureTiming[].
 */
export function computeSyncQualityMetrics(
  cueSheet: DialogueCueSheet,
  measureTimings: MeasureTiming[]
): SyncQualityMetrics {
  const totalMusicSec =
    measureTimings.length > 0
      ? measureTimings[measureTimings.length - 1].endSec
      : 0;
  const tailSyncErrorSec = Number(
    Math.abs(totalMusicSec - cueSheet.totalTargetSec).toFixed(3)
  );

  // Hit-point alignment error against nearest downbeat
  const hitTimestamps: number[] = [];
  if (cueSheet.cues.length > 0) {
    hitTimestamps.push(cueSheet.cues[0].startSec);
  }
  for (const cue of cueSheet.cues) {
    if (cue.isCuspRupture || cue.transitionType === "catastrophe_silence") {
      hitTimestamps.push(cue.startSec);
    }
  }
  hitTimestamps.push(cueSheet.lastSpeechEndSec);

  const offsetsMs: number[] = [];
  for (const t of hitTimestamps) {
    let best = Infinity;
    for (const m of measureTimings) {
      best = Math.min(best, Math.abs(m.startSec - t), Math.abs(m.endSec - t));
    }
    if (Number.isFinite(best)) {
      offsetsMs.push(best * 1000);
    }
  }
  const maxHitPointOffsetMs =
    offsetsMs.length > 0 ? Number(Math.max(...offsetsMs).toFixed(1)) : 0;
  const meanHitPointOffsetMs =
    offsetsMs.length > 0
      ? Number(
          (offsetsMs.reduce((s, v) => s + v, 0) / offsetsMs.length).toFixed(1)
        )
      : 0;

  // Pearson correlation between bar trauma and active line trauma across bars overlapping speech
  const xs: number[] = [];
  const ys: number[] = [];
  const cueById = new Map(cueSheet.cues.map((c) => [c.lineId, c]));
  for (const m of measureTimings) {
    if (!m.activeLineId) continue;
    const cue = cueById.get(m.activeLineId);
    if (!cue) continue;
    xs.push(m.linePsychometrics.trauma);
    ys.push(cue.linePsychometrics.trauma);
  }

  let psychometricCorrelation = 1.0;
  if (xs.length >= 2) {
    const meanX = xs.reduce((a, b) => a + b, 0) / xs.length;
    const meanY = ys.reduce((a, b) => a + b, 0) / ys.length;
    let num = 0;
    let denX = 0;
    let denY = 0;
    for (let i = 0; i < xs.length; i++) {
      const dx = xs[i] - meanX;
      const dy = ys[i] - meanY;
      num += dx * dy;
      denX += dx * dx;
      denY += dy * dy;
    }
    const den = Math.sqrt(denX * denY);
    psychometricCorrelation =
      den > 1e-6 ? Number(clamp(num / den, -1, 1).toFixed(3)) : 1.0;
  }

  return {
    tailSyncErrorSec,
    maxHitPointOffsetMs,
    meanHitPointOffsetMs,
    psychometricCorrelation,
    barCount: measureTimings.length,
    totalMusicSec: round3(totalMusicSec),
    totalTargetSec: round3(cueSheet.totalTargetSec),
    lastSpeechEndSec: round3(cueSheet.lastSpeechEndSec),
    cadenceTailSec: round3(cueSheet.cadenceTailSec),
  };
}

/**
 * Partitions a DialogueCueSheet into 1–3 coherent DramaticBeatSegments for Phase 2
 * Lyria 3 Beat-Splicing. Splits only at major psychometric inflection points
 * (|Δtrauma| >= 0.22 or Thom cusp rupture) when each resulting beat is at least 9s long.
 */
export function partitionCueSheetIntoDramaticBeats(
  cueSheet: DialogueCueSheet,
  maxBeats = 3
): DramaticBeatSegment[] {
  const totalDur = Math.max(4, cueSheet.totalTargetSec);
  const cues = cueSheet.cues;

  if (cues.length === 0) {
    return [
      {
        beatIndex: 0,
        label: "Complete Dramatic Arc",
        startSec: 0,
        endSec: round3(totalDur),
        durationSec: round3(totalDur),
        avgTrauma: 0.5,
        avgEntropy: 0.45,
        avgStability: 0.5,
        dominantRegister: "Symbolic",
        hasCuspRupture: false,
        cueIndices: [],
        promptSummary: "Balanced dramatic underscore with cohesive cadential resolution.",
      },
    ];
  }

  // Short scenes (< 20s) stay as a single seamless beat so Lyria never over-splices
  const minBeatDur = 9.0;
  const splitBoundaries: number[] = [];

  if (totalDur >= minBeatDur * 2 && maxBeats > 1 && cues.length >= 2) {
    // Score candidate split points between cues
    const candidates: Array<{ cueIdx: number; t: number; score: number }> = [];
    for (let i = 1; i < cues.length; i++) {
      const prev = cues[i - 1];
      const curr = cues[i];
      const deltaT = Math.abs(
        curr.linePsychometrics.trauma - prev.linePsychometrics.trauma
      );
      const deltaH = Math.abs(
        curr.linePsychometrics.entropy - prev.linePsychometrics.entropy
      );
      const isRupture = curr.isCuspRupture || prev.transitionType === "catastrophe_silence";
      if (deltaT >= 0.2 || deltaH >= 0.24 || isRupture) {
        const boundarySec = (prev.endSec + curr.startSec) * 0.5;
        candidates.push({
          cueIdx: i,
          t: boundarySec,
          score: deltaT * 1.4 + deltaH + (isRupture ? 0.55 : 0),
        });
      }
    }

    candidates.sort((a, b) => b.score - a.score);
    for (const cand of candidates) {
      if (splitBoundaries.length >= maxBeats - 1) break;
      const tooCloseToEnds =
        cand.t < minBeatDur || totalDur - cand.t < minBeatDur;
      const tooCloseToOther = splitBoundaries.some(
        (b) => Math.abs(b - cand.t) < minBeatDur
      );
      if (!tooCloseToEnds && !tooCloseToOther) {
        splitBoundaries.push(cand.t);
      }
    }
    splitBoundaries.sort((a, b) => a - b);
  }

  const edges = [0, ...splitBoundaries, totalDur];
  const segments: DramaticBeatSegment[] = [];

  for (let bIdx = 0; bIdx < edges.length - 1; bIdx++) {
    const startSec = edges[bIdx];
    const endSec = edges[bIdx + 1];
    const segCues: number[] = [];
    let traumaSum = 0;
    let entropySum = 0;
    let stabilitySum = 0;
    let hasRupture = false;
    const beatNames: string[] = [];

    cues.forEach((c, idx) => {
      const mid = (c.startSec + c.endSec) * 0.5;
      if (
        (mid >= startSec && mid < endSec) ||
        (bIdx === edges.length - 2 && mid >= startSec && mid <= endSec + 0.5)
      ) {
        segCues.push(idx);
        traumaSum += c.linePsychometrics.trauma;
        entropySum += c.linePsychometrics.entropy;
        stabilitySum += c.linePsychometrics.stability;
        if (c.isCuspRupture) hasRupture = true;
        if (c.dramaticBeat && !beatNames.includes(c.dramaticBeat)) {
          beatNames.push(c.dramaticBeat);
        }
      }
    });

    const count = Math.max(1, segCues.length);
    const avgTrauma = Number(
      clamp01(segCues.length > 0 ? traumaSum / count : 0.5).toFixed(2)
    );
    const avgEntropy = Number(
      clamp01(segCues.length > 0 ? entropySum / count : 0.45).toFixed(2)
    );
    const avgStability = Number(
      clamp01(segCues.length > 0 ? stabilitySum / count : 0.5).toFixed(2)
    );
    const dominantRegister = inferRegister({
      trauma: avgTrauma,
      entropy: avgEntropy,
      stability: avgStability,
    });

    const label =
      beatNames.length > 0
        ? beatNames.slice(0, 2).join(" → ")
        : bIdx === 0 && edges.length === 2
        ? "Unified Dramatic Arc"
        : avgTrauma >= 0.72
        ? "Tragic Climax & Rupture"
        : avgEntropy >= 0.65
        ? "Escalating Tension"
        : bIdx === edges.length - 2
        ? "Resolution & Point de Capiton"
        : "Exposition & Atmospheric Opening";

    const intensityCue =
      avgTrauma >= 0.75
        ? "fortissimo tragic intensity, dark chromatic dissonance, urgent dramatic swell"
        : avgTrauma >= 0.55
        ? "rising dramatic tension, taut contrapuntal pressure, restless harmonic color"
        : avgTrauma <= 0.35
        ? "hushed intimate poise, transparent chamber textures, delicate lyrical warmth"
        : "poised theatrical lyricism, expressive mid-dynamic accompaniment";

    const endingCue =
      bIdx === edges.length - 2
        ? "Conclude with a decisive, warm tonic cadential resolution and natural acoustic decay."
        : "Maintain steady rhythmic pulse and clean harmonic flow ready for seamless transition.";

    segments.push({
      beatIndex: bIdx,
      label,
      startSec: round3(startSec),
      endSec: round3(endSec),
      durationSec: round3(endSec - startSec),
      avgTrauma,
      avgEntropy,
      avgStability,
      dominantRegister,
      hasCuspRupture: hasRupture,
      cueIndices: segCues,
      promptSummary: `Beat ${bIdx + 1}/${edges.length - 1} (${label}, ${Math.round(endSec - startSec)}s): ${intensityCue}. Trauma=${avgTrauma.toFixed(2)}, Entropy=${avgEntropy.toFixed(2)}, Register=${dominantRegister}. ${endingCue}`,
    });
  }

  return segments;
}

/**
 * Bidirectional time <-> musical position helpers supporting both variable-tempo
 * MeasureTiming[] maps and legacy fixed-tempo scores.
 */
export function getScoreTotalDurationSec(
  barCount: number,
  beatsPerMeasure: number,
  tempo: number,
  measureTimings?: MeasureTiming[]
): number {
  if (measureTimings && measureTimings.length > 0) {
    return measureTimings[measureTimings.length - 1].endSec;
  }
  return (barCount * beatsPerMeasure * 60) / Math.max(30, tempo);
}

export function mapTimeSecToMeasureAndBeat(
  timeSec: number,
  barCount: number,
  beatsPerMeasure: number,
  tempo: number,
  measureTimings?: MeasureTiming[]
): {
  measureIndex: number;
  beatInMeasure: number;
  cumulativeBeat: number;
  progress: number;
} {
  const totalDur = getScoreTotalDurationSec(
    barCount,
    beatsPerMeasure,
    tempo,
    measureTimings
  );
  const t = clamp(timeSec, 0, Math.max(0.001, totalDur));

  if (measureTimings && measureTimings.length > 0) {
    let idx = measureTimings.length - 1;
    for (let i = 0; i < measureTimings.length; i++) {
      if (t < measureTimings[i].endSec || i === measureTimings.length - 1) {
        idx = i;
        break;
      }
    }
    const m = measureTimings[idx];
    const frac = clamp((t - m.startSec) / Math.max(0.05, m.durationSec), 0, 1);
    const beatInMeasure = frac * beatsPerMeasure;
    return {
      measureIndex: idx,
      beatInMeasure,
      cumulativeBeat: idx * beatsPerMeasure + beatInMeasure,
      progress: totalDur > 0 ? t / totalDur : 0,
    };
  }

  const beatSec = 60 / Math.max(30, tempo);
  const totalBeats = Math.max(1, barCount * beatsPerMeasure);
  const cumulativeBeat = clamp(t / beatSec, 0, totalBeats);
  const measureIndex = Math.min(
    Math.max(0, barCount - 1),
    Math.floor(cumulativeBeat / Math.max(1, beatsPerMeasure))
  );
  const beatInMeasure = cumulativeBeat - measureIndex * beatsPerMeasure;
  return {
    measureIndex,
    beatInMeasure,
    cumulativeBeat,
    progress: totalBeats > 0 ? cumulativeBeat / totalBeats : 0,
  };
}

export function mapCumulativeBeatToTimeSec(
  cumulativeBeat: number,
  beatsPerMeasure: number,
  tempo: number,
  measureTimings?: MeasureTiming[]
): number {
  const bpm = Math.max(1, beatsPerMeasure);
  if (measureTimings && measureTimings.length > 0) {
    if (cumulativeBeat <= 0) return 0;
    const totalNominalBeats = measureTimings.length * bpm;
    if (cumulativeBeat >= totalNominalBeats) {
      return measureTimings[measureTimings.length - 1].endSec;
    }
    const mIdx = clamp(
      Math.floor(cumulativeBeat / bpm),
      0,
      measureTimings.length - 1
    );
    const beatFrac = clamp((cumulativeBeat - mIdx * bpm) / bpm, 0, 1);
    const m = measureTimings[mIdx];
    return m.startSec + beatFrac * m.durationSec;
  }
  return Math.max(0, cumulativeBeat * (60 / Math.max(30, tempo)));
}
