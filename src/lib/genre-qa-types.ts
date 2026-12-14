import { ORCHESTRATION_STYLES } from "./psychometric-calculus";

export type GenreQaEngineTarget = "score_exact" | "lyria3";

export interface WavSignalTelemetry {
  analyzed: boolean;
  sampleRate: number;
  channels: number;
  durationSec: number;
  rmsDb: number;
  peakDb: number;
  crestFactorDb: number;
  spectralCentroidHz: number;
  tailDecayRatio: number;
  transientDensityPerSec: number;
  bandEnergyPct: {
    subBass: number;
    lowMid: number;
    midPresence: number;
    highBrilliance: number;
  };
  nonSilent: boolean;
}

export interface GenreListenerReport {
  model: string;
  timbralFidelity: number;
  grooveSwingPacing: number;
  harmonicIdiom: number;
  acousticSpace: number;
  overallScore: number;
  whatIsHeard: string;
  acousticCritique: string;
}

export interface CalibratedRubricScore {
  key: string;
  label: string;
  scoreOutOf10: number;
  confidence: number;
  topLabel: string;
}

export interface GenreRubricReport {
  model: string;
  rubrics: CalibratedRubricScore[];
  calibratedAverage10: number;
  passBarProbability: number;
  primaryRemediationTarget: string;
}

export interface GenreRemediationReport {
  model: string;
  executiveVerdict: string;
  correctiveLyriaNote: string;
  dspRecommendations: string[];
  scoreRecommendations: string[];
}

export interface GenreQaEvaluationResult {
  styleId: string;
  styleName: string;
  engine: GenreQaEngineTarget;
  evaluatedAtIso: string;
  compositeScore: number;
  passGate: boolean;
  minimumBar: number;
  dspTelemetry: WavSignalTelemetry;
  listenerAgent: GenreListenerReport;
  rubricAgent: GenreRubricReport;
  remediationAgent: GenreRemediationReport;
}

export interface GenreBenchmarkEntry {
  styleId: string;
  styleName: string;
  category: string;
  exactScoreRating: number | null;
  lyria3Rating: number | null;
  overallRating: number | null;
  passGate: boolean;
  exactVerdict: string;
  lyriaVerdict: string;
  dspCentroidHz: number | null;
  dspTailDecay: number | null;
  lastAuditedIso: string | null;
}

export interface GenreBenchmarkSnapshot {
  generatedAtIso: string | null;
  minimumBar: number;
  passedCount: number;
  totalGenres: number;
  entries: GenreBenchmarkEntry[];
}

export const GENRE_QA_MINIMUM_BAR = 8.0;

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Agent 1 (Deterministic DSP Signal Analyzer):
 * Parses a 16-bit PCM RIFF/WAVE binary buffer and extracts objective acoustic metrics:
 * RMS/Peak/Crest factor, 4-band biquad energy distribution, spectral centroid estimate,
 * transient onset flux density, and reverb tail decay ratio.
 */
export function analyzeWavBytesTelemetry(wavBytes: Uint8Array): WavSignalTelemetry {
  const empty: WavSignalTelemetry = {
    analyzed: false,
    sampleRate: 0,
    channels: 0,
    durationSec: 0,
    rmsDb: -96,
    peakDb: -96,
    crestFactorDb: 0,
    spectralCentroidHz: 0,
    tailDecayRatio: 0,
    transientDensityPerSec: 0,
    bandEnergyPct: { subBass: 0, lowMid: 0, midPresence: 0, highBrilliance: 0 },
    nonSilent: false,
  };

  if (!wavBytes || wavBytes.byteLength < 44) return empty;
  const view = new DataView(wavBytes.buffer, wavBytes.byteOffset, wavBytes.byteLength);
  const riff = String.fromCharCode(
    view.getUint8(0),
    view.getUint8(1),
    view.getUint8(2),
    view.getUint8(3)
  );
  const wave = String.fromCharCode(
    view.getUint8(8),
    view.getUint8(9),
    view.getUint8(10),
    view.getUint8(11)
  );
  if (riff !== "RIFF" || wave !== "WAVE") return empty;

  const channels = Math.max(1, view.getUint16(22, true));
  const sampleRate = Math.max(8000, view.getUint32(24, true));
  const bitsPerSample = view.getUint16(34, true);
  if (bitsPerSample !== 16) return empty;

  // Locate data chunk cleanly
  let dataOffset = 12;
  let dataLength = 0;
  while (dataOffset + 8 <= wavBytes.byteLength) {
    const id = String.fromCharCode(
      view.getUint8(dataOffset),
      view.getUint8(dataOffset + 1),
      view.getUint8(dataOffset + 2),
      view.getUint8(dataOffset + 3)
    );
    const size = view.getUint32(dataOffset + 4, true);
    if (id === "data") {
      dataOffset += 8;
      dataLength = Math.min(size, wavBytes.byteLength - dataOffset);
      break;
    }
    dataOffset += 8 + size;
  }
  if (dataLength < 4) return empty;

  const bytesPerFrame = channels * 2;
  const frameCount = Math.floor(dataLength / bytesPerFrame);
  if (frameCount < 64) return empty;

  // Convert to mono Float32 for fast deterministic signal analysis
  const mono = new Float32Array(frameCount);
  let sumSq = 0;
  let peak = 0;
  for (let i = 0; i < frameCount; i++) {
    let acc = 0;
    const base = dataOffset + i * bytesPerFrame;
    for (let ch = 0; ch < channels; ch++) {
      acc += view.getInt16(base + ch * 2, true) / 32768;
    }
    const s = acc / channels;
    mono[i] = s;
    sumSq += s * s;
    const a = Math.abs(s);
    if (a > peak) peak = a;
  }

  const rms = Math.sqrt(sumSq / frameCount);
  const rmsDb = rms > 1e-6 ? Number((20 * Math.log10(rms)).toFixed(1)) : -96;
  const peakDb = peak > 1e-6 ? Number((20 * Math.log10(peak)).toFixed(1)) : -96;
  const crestFactorDb = Number(clamp(peakDb - rmsDb, 0, 36).toFixed(1));
  const durationSec = Number((frameCount / sampleRate).toFixed(2));

  // 4-band crossover filterbank (1-pole cascade splits at 150 Hz, 650 Hz, 2400 Hz)
  const a1 = 1 - Math.exp((-2 * Math.PI * 150) / sampleRate);
  const a2 = 1 - Math.exp((-2 * Math.PI * 650) / sampleRate);
  const a3 = 1 - Math.exp((-2 * Math.PI * 2400) / sampleRate);

  let lp1 = 0;
  let lp2 = 0;
  let lp3 = 0;
  let eSub = 0;
  let eLowMid = 0;
  let eMid = 0;
  let eHigh = 0;
  let zeroCrossings = 0;

  for (let i = 0; i < frameCount; i++) {
    const x = mono[i];
    if (i > 0 && ((mono[i - 1] >= 0 && x < 0) || (mono[i - 1] < 0 && x >= 0))) {
      zeroCrossings += 1;
    }
    lp1 += a1 * (x - lp1);
    lp2 += a2 * (x - lp2);
    lp3 += a3 * (x - lp3);

    const sub = lp1;
    const lowMid = lp2 - lp1;
    const mid = lp3 - lp2;
    const high = x - lp3;

    eSub += sub * sub;
    eLowMid += lowMid * lowMid;
    eMid += mid * mid;
    eHigh += high * high;
  }

  const eTotal = Math.max(1e-9, eSub + eLowMid + eMid + eHigh);
  const bandEnergyPct = {
    subBass: Number(((eSub / eTotal) * 100).toFixed(1)),
    lowMid: Number(((eLowMid / eTotal) * 100).toFixed(1)),
    midPresence: Number(((eMid / eTotal) * 100).toFixed(1)),
    highBrilliance: Number(((eHigh / eTotal) * 100).toFixed(1)),
  };

  // Weighted spectral centroid from 4-band energies + ZCR calibration
  const bandCentroid =
    (eSub * 85 + eLowMid * 360 + eMid * 1350 + eHigh * 4100) / eTotal;
  const zcrHz = (zeroCrossings / Math.max(0.05, durationSec)) * 0.5;
  const spectralCentroidHz = Math.round(bandCentroid * 0.65 + clamp(zcrHz, 60, 8000) * 0.35);

  // Reverb tail decay ratio: RMS of final 0.75s vs body RMS (first 75% of track)
  const tailFrames = Math.min(Math.floor(sampleRate * 0.75), Math.floor(frameCount * 0.25));
  const bodyEnd = Math.max(1, frameCount - tailFrames);
  let bodySq = 0;
  for (let i = 0; i < bodyEnd; i++) bodySq += mono[i] * mono[i];
  let tailSq = 0;
  for (let i = bodyEnd; i < frameCount; i++) tailSq += mono[i] * mono[i];
  const bodyRms = Math.sqrt(bodySq / bodyEnd);
  const tailRms = Math.sqrt(tailSq / Math.max(1, tailFrames));
  const tailDecayRatio = Number(clamp(tailRms / Math.max(1e-6, bodyRms), 0, 1.5).toFixed(3));

  // Transient onset density via 25ms RMS hop flux
  const hop = Math.max(128, Math.floor(sampleRate * 0.025));
  let prevHopRms = 0;
  let onsets = 0;
  const onsetThresh = Math.max(0.015, rms * 0.32);
  let cooldown = 0;
  for (let start = 0; start + hop < frameCount; start += hop) {
    let s2 = 0;
    for (let j = 0; j < hop; j++) {
      const v = mono[start + j];
      s2 += v * v;
    }
    const hRms = Math.sqrt(s2 / hop);
    if (cooldown > 0) {
      cooldown -= 1;
    } else if (hRms - prevHopRms > onsetThresh) {
      onsets += 1;
      cooldown = 2; // 50ms refractory window
    }
    prevHopRms = hRms;
  }
  const transientDensityPerSec = Number((onsets / Math.max(0.5, durationSec)).toFixed(2));

  return {
    analyzed: true,
    sampleRate,
    channels,
    durationSec,
    rmsDb,
    peakDb,
    crestFactorDb,
    spectralCentroidHz,
    tailDecayRatio,
    transientDensityPerSec,
    bandEnergyPct,
    nonSilent: rms > 0.004 && peak > 0.02,
  };
}

export function createInitialBenchmarkSnapshot(): GenreBenchmarkSnapshot {
  return {
    generatedAtIso: null,
    minimumBar: GENRE_QA_MINIMUM_BAR,
    passedCount: 0,
    totalGenres: ORCHESTRATION_STYLES.length,
    entries: ORCHESTRATION_STYLES.map((st) => ({
      styleId: st.id,
      styleName: st.name,
      category: st.genreCategory,
      exactScoreRating: null,
      lyria3Rating: null,
      overallRating: null,
      passGate: false,
      exactVerdict: "Awaiting 4-agent listening audition.",
      lyriaVerdict: "Awaiting 4-agent listening audition.",
      dspCentroidHz: null,
      dspTailDecay: null,
      lastAuditedIso: null,
    })),
  };
}

export function formatGenreQaReportAsMarkdown(
  snapshot: GenreBenchmarkSnapshot
): string {
  const lines: string[] = [
    "# MPN Conductor — 17-Genre Audio Authenticity QA Policy Report",
    "",
    `- **Audited At**: ${snapshot.generatedAtIso ?? "Live Session"}`,
    `- **Policy Authenticity Floor**: ${snapshot.minimumBar.toFixed(1)} / 10.0`,
    `- **Genres Meeting Gate**: ${snapshot.passedCount} / ${snapshot.totalGenres}`,
    "",
    "| Genre | Category | Exact Score (/10) | Lyria 3 (/10) | Overall (/10) | Gate |",
    "| :--- | :--- | :---: | :---: | :---: | :---: |",
  ];

  for (const e of snapshot.entries) {
    const ex = e.exactScoreRating !== null ? e.exactScoreRating.toFixed(1) : "—";
    const ly = e.lyria3Rating !== null ? e.lyria3Rating.toFixed(1) : "—";
    const ov = e.overallRating !== null ? e.overallRating.toFixed(1) : "—";
    const gate = e.overallRating === null ? "PENDING" : e.passGate ? "PASS" : "BELOW BAR";
    lines.push(`| ${e.styleName} | ${e.category} | ${ex} | ${ly} | ${ov} | ${gate} |`);
  }

  return lines.join("\n");
}
