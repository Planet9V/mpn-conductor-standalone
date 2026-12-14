import {
  midiToPitchParts,
  type GeneratedScore,
} from "./psychometric-calculus";

export type HallAcousticPreset =
  | "dry_studio"
  | "recital_salon"
  | "chamber_opera"
  | "symphonic_hall"
  | "cathedral_vault";

export interface MasterEqSettings {
  lowShelfDb: number;
  midCarveHz: number;
  midCarveDb: number;
  presenceShelfDb: number;
  reverbTrim: number;
  targetRms: number;
}

export interface PracticumConfig {
  spotlightDucking: number;
  phraseArcDepth: number;
  lowIntervalGuard: boolean;
  hallPreset: HallAcousticPreset;
  sidechainVocalCarveDb: number;
  masterEq: MasterEqSettings;
}

export interface CounterpointIssue {
  id: string;
  measureIndex: number;
  severity: "warning" | "critical";
  kind:
    | "low_interval_mud"
    | "parallel_perfect"
    | "tessitura_strain"
    | "crowded_accompaniment"
    | "prosody_mismatch";
  detail: string;
}

export interface CounterpointAuditReport {
  clarityScore: number;
  lowIntervalViolations: number;
  parallelPerfectViolations: number;
  tessituraStrainCount: number;
  crowdedMeasuresCount: number;
  prosodyMismatchCount: number;
  issues: CounterpointIssue[];
}

export interface AdjudicationRubricResult {
  key: string;
  label: string;
  rawScore: number;
  maxScore: number;
  scoreNormalized: number;
  topLabel: string;
  confidence: number;
}

export interface ConservatoryAdjudicationReport {
  model: string;
  evaluatedAudioIncluded: boolean;
  evaluatedAtIso: string;
  overallScore: number;
  passGate: boolean;
  rubrics: AdjudicationRubricResult[];
  lowRegisterMudProb: number;
  contrapuntalCrowdingProb: number;
  recommendedIntervention: string;
  interventionConfidence: number;
  deterministicAudit: CounterpointAuditReport;
}

export interface MultimodalMasterCritique {
  model: string;
  evaluatedAtIso: string;
  acousticDiagnosis: string;
  recommendedHallPreset: HallAcousticPreset;
  recommendedSpotlightDucking: number;
  recommendedSidechainVocalCarveDb: number;
  recommendedMasterEq: MasterEqSettings;
  correctiveLyriaPrompt: string;
}

export interface HallAcousticSpec {
  id: HallAcousticPreset;
  label: string;
  shortLabel: string;
  description: string;
  decaySec: number;
  preDelaySec: number;
  reverbToneHz: number;
  reverbLowpassHz: number;
  wetScale: number;
}

export const HALL_ACOUSTIC_SPECS: Record<HallAcousticPreset, HallAcousticSpec> = {
  dry_studio: {
    id: "dry_studio",
    label: "Dry Scoring Stage",
    shortLabel: "Dry Studio",
    description: "Tight, analytical close-miked room for surgical counterpoint clarity.",
    decaySec: 0.9,
    preDelaySec: 0.008,
    reverbToneHz: 4200,
    reverbLowpassHz: 4200,
    wetScale: 0.52,
  },
  recital_salon: {
    id: "recital_salon",
    label: "Recital Salon",
    shortLabel: "Recital Salon",
    description: "Warm timbered chamber room ideal for art song and string quartets.",
    decaySec: 1.55,
    preDelaySec: 0.015,
    reverbToneHz: 3400,
    reverbLowpassHz: 3400,
    wetScale: 0.82,
  },
  chamber_opera: {
    id: "chamber_opera",
    label: "Chamber Opera Pit",
    shortLabel: "Opera Pit",
    description: "Balanced theatrical pit acoustics preserving vocal intelligibility.",
    decaySec: 2.05,
    preDelaySec: 0.022,
    reverbToneHz: 2950,
    reverbLowpassHz: 2950,
    wetScale: 1.0,
  },
  symphonic_hall: {
    id: "symphonic_hall",
    label: "Symphonic Concert Hall",
    shortLabel: "Concert Hall",
    description: "Lush golden-ratio reverberant tail with warm low-mid bloom.",
    decaySec: 2.85,
    preDelaySec: 0.032,
    reverbToneHz: 2450,
    reverbLowpassHz: 2450,
    wetScale: 1.25,
  },
  cathedral_vault: {
    id: "cathedral_vault",
    label: "Vaulted Stone Cathedral",
    shortLabel: "Cathedral",
    description: "Expansive stone-nave acoustic with long harmonic decay for sacred polyphony and ambient stasis.",
    decaySec: 3.65,
    preDelaySec: 0.045,
    reverbToneHz: 2150,
    reverbLowpassHz: 2150,
    wetScale: 1.48,
  },
};

export const HALL_ACOUSTIC_LIST: HallAcousticSpec[] = Object.values(HALL_ACOUSTIC_SPECS);

export const DEFAULT_PRACTICUM_CONFIG: PracticumConfig = {
  spotlightDucking: 0.55,
  phraseArcDepth: 0.55,
  lowIntervalGuard: true,
  hallPreset: "chamber_opera",
  sidechainVocalCarveDb: -3.6,
  masterEq: {
    lowShelfDb: 0.8,
    midCarveHz: 1650,
    midCarveDb: -1.8,
    presenceShelfDb: 1.0,
    reverbTrim: 1.0,
    targetRms: 0.16,
  },
};

const clamp = (v: unknown, lo: number, hi: number, fallback: number): number => {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Number(Math.max(lo, Math.min(hi, n)).toFixed(3));
};

const VALID_HALLS = new Set<HallAcousticPreset>([
  "dry_studio",
  "recital_salon",
  "chamber_opera",
  "symphonic_hall",
  "cathedral_vault",
]);

export function sanitizePracticumConfig(
  raw?: Partial<PracticumConfig> | null
): PracticumConfig {
  const eq = raw?.masterEq;
  const hallPreset: HallAcousticPreset =
    raw?.hallPreset && VALID_HALLS.has(raw.hallPreset)
      ? raw.hallPreset
      : "chamber_opera";

  return {
    spotlightDucking: clamp(
      raw?.spotlightDucking,
      0,
      1,
      DEFAULT_PRACTICUM_CONFIG.spotlightDucking
    ),
    phraseArcDepth: clamp(
      raw?.phraseArcDepth,
      0,
      1,
      DEFAULT_PRACTICUM_CONFIG.phraseArcDepth
    ),
    lowIntervalGuard:
      typeof raw?.lowIntervalGuard === "boolean"
        ? raw.lowIntervalGuard
        : DEFAULT_PRACTICUM_CONFIG.lowIntervalGuard,
    hallPreset,
    sidechainVocalCarveDb: clamp(
      raw?.sidechainVocalCarveDb,
      -9,
      0,
      DEFAULT_PRACTICUM_CONFIG.sidechainVocalCarveDb
    ),
    masterEq: {
      lowShelfDb: clamp(
        eq?.lowShelfDb,
        -4,
        4,
        DEFAULT_PRACTICUM_CONFIG.masterEq.lowShelfDb
      ),
      midCarveHz: clamp(
        eq?.midCarveHz,
        900,
        2800,
        DEFAULT_PRACTICUM_CONFIG.masterEq.midCarveHz
      ),
      midCarveDb: clamp(
        eq?.midCarveDb,
        -7,
        0,
        DEFAULT_PRACTICUM_CONFIG.masterEq.midCarveDb
      ),
      presenceShelfDb: clamp(
        eq?.presenceShelfDb,
        -3,
        4,
        DEFAULT_PRACTICUM_CONFIG.masterEq.presenceShelfDb
      ),
      reverbTrim: clamp(
        eq?.reverbTrim,
        0.65,
        1.35,
        DEFAULT_PRACTICUM_CONFIG.masterEq.reverbTrim
      ),
      targetRms: clamp(
        eq?.targetRms,
        0.12,
        0.22,
        DEFAULT_PRACTICUM_CONFIG.masterEq.targetRms
      ),
    },
  };
}

/**
 * Deterministically audits a multi-stave score for conservatory orchestration clarity:
 * low-interval limit violations below MIDI 48, outer-voice parallel 5ths/8ves,
 * vocal crowding, and tessitura strain.
 */
export function auditScoreCounterpoint(
  score: GeneratedScore
): CounterpointAuditReport {
  const issues: CounterpointIssue[] = [];
  let lowIntervalViolations = 0;
  let parallelPerfectViolations = 0;
  let tessituraStrainCount = 0;
  let crowdedMeasuresCount = 0;
  let prosodyMismatchCount = 0;

  for (let m = 0; m < score.barCount; m++) {
    // Collect sounding notes per beat slice for low-interval mud detection
    const barNotes: Array<{ staveIdx: number; midi: number; startBeat: number; endBeat: number }> = [];
    const lyricStaveIndices = new Set<number>();

    score.staves.forEach((stave, sIdx) => {
      const meas = stave.measures[m];
      if (!meas) return;
      if (meas.lyricPhrase && meas.lyricPhrase.trim().length > 0) {
        lyricStaveIndices.add(sIdx);
        const words = meas.lyricPhrase.trim().split(/\s+/).length;
        if (meas.notes.length === 0 && words > 1) {
          prosodyMismatchCount += 1;
        }
      }
      for (const n of meas.notes) {
        barNotes.push({
          staveIdx: sIdx,
          midi: n.midi,
          startBeat: n.startBeat,
          endBeat: n.startBeat + n.durationBeats,
        });
        if (
          n.midi <= stave.instrument.minMidi + 1 ||
          n.midi >= stave.instrument.maxMidi - 1
        ) {
          tessituraStrainCount += 1;
        }
      }
    });

    // Check pairwise simultaneous low-register mud (both pitches <= MIDI 48 and interval 1..6 semitones)
    let mudInBar = false;
    for (let i = 0; i < barNotes.length && !mudInBar; i++) {
      for (let j = i + 1; j < barNotes.length; j++) {
        const a = barNotes[i];
        const b = barNotes[j];
        if (a.staveIdx === b.staveIdx) continue;
        const overlaps = a.startBeat < b.endBeat && b.startBeat < a.endBeat;
        if (!overlaps) continue;
        const lo = Math.min(a.midi, b.midi);
        const hi = Math.max(a.midi, b.midi);
        const diff = hi - lo;
        if (lo < 48 && hi <= 52 && diff > 0 && diff < 7) {
          lowIntervalViolations += 1;
          mudInBar = true;
          issues.push({
            id: `mud-m${m}-${lo}-${hi}`,
            measureIndex: m,
            severity: "critical",
            kind: "low_interval_mud",
            detail: `Low-interval congestion in m.${m + 1} (MIDI ${lo} & ${hi}, ${diff} st below C3).`,
          });
          break;
        }
      }
    }

    // Check outer-voice parallel 5ths / 8ves across beat pairs within measure
    if (score.staves.length >= 2) {
      const beatPoints = Array.from(
        new Set(barNotes.map((n) => n.startBeat))
      ).sort((a, b) => a - b);
      let prevOuter: { low: number; high: number } | null = null;
      for (const bp of beatPoints) {
        const active = barNotes.filter((n) => n.startBeat <= bp && n.endBeat > bp);
        if (active.length < 2) continue;
        const low = Math.min(...active.map((n) => n.midi));
        const high = Math.max(...active.map((n) => n.midi));
        if (prevOuter && low !== prevOuter.low && high !== prevOuter.high) {
          const prevIv = (prevOuter.high - prevOuter.low) % 12;
          const curIv = (high - low) % 12;
          const sameDir =
            Math.sign(low - prevOuter.low) === Math.sign(high - prevOuter.high);
          if (sameDir && prevIv === curIv && (curIv === 7 || curIv === 0)) {
            parallelPerfectViolations += 1;
            issues.push({
              id: `par-m${m}-${curIv}`,
              measureIndex: m,
              severity: "warning",
              kind: "parallel_perfect",
              detail: `Outer-voice parallel ${curIv === 7 ? "5th" : "octave"} at m.${m + 1}.`,
            });
            break;
          }
        }
        prevOuter = { low, high };
      }
    }

    // Check accompaniment crowding under lyric bars
    if (lyricStaveIndices.size > 0 && score.staves.length > lyricStaveIndices.size) {
      const companionNotes = score.staves.reduce((sum, st, idx) => {
        if (lyricStaveIndices.has(idx)) return sum;
        return sum + (st.measures[m]?.notes.length ?? 0);
      }, 0);
      const companionCount = score.staves.length - lyricStaveIndices.size;
      if (companionNotes / Math.max(1, companionCount) >= 4) {
        crowdedMeasuresCount += 1;
        issues.push({
          id: `crowd-m${m}`,
          measureIndex: m,
          severity: "warning",
          kind: "crowded_accompaniment",
          detail: `Dense companion texture (${companionNotes} notes) under active lyric bar m.${m + 1}.`,
        });
      }
    }
  }

  const penalty =
    lowIntervalViolations * 12 +
    parallelPerfectViolations * 6 +
    crowdedMeasuresCount * 5 +
    Math.min(15, tessituraStrainCount * 1.5) +
    prosodyMismatchCount * 4;
  const clarityScore = Math.max(15, Math.min(100, Math.round(100 - penalty)));

  return {
    clarityScore,
    lowIntervalViolations,
    parallelPerfectViolations,
    tessituraStrainCount,
    crowdedMeasuresCount,
    prosodyMismatchCount,
    issues: issues.slice(0, 40),
  };
}

/**
 * Applies deterministic Priority-1 conservatory orchestration refinements:
 * 1. Low-Interval Guard (lifts mud-producing upper notes < MIDI 48 by an octave)
 * 2. Spotlight Vocal Ducking (thins dense companion staves under active lyric bars)
 * 3. Four-bar Phrase Arc Sculpting (organic velocity swell & cadential breath)
 */
export function applyPracticumRefinements(
  score: GeneratedScore,
  rawConfig?: Partial<PracticumConfig> | null
): GeneratedScore {
  const cfg = sanitizePracticumConfig(rawConfig);
  const cloned: GeneratedScore = structuredClone(score);
  const preferFlat = ["F", "Bb", "Eb", "Ab", "Db", "Gb", "C", "D", "G"].includes(
    cloned.keyRoot
  );

  for (let m = 0; m < cloned.barCount; m++) {
    // Identify staves carrying active lyrics in this bar
    const lyricStaveIndices = new Set<number>();
    cloned.staves.forEach((st, idx) => {
      if (st.measures[m]?.lyricPhrase?.trim()) {
        lyricStaveIndices.add(idx);
      }
    });

    // 1. Low-Interval Guard: resolve narrow intervals below MIDI 48
    if (cfg.lowIntervalGuard && cloned.staves.length >= 2) {
      for (let i = 0; i < cloned.staves.length; i++) {
        for (let j = i + 1; j < cloned.staves.length; j++) {
          const notesA = cloned.staves[i].measures[m]?.notes ?? [];
          const notesB = cloned.staves[j].measures[m]?.notes ?? [];
          for (const na of notesA) {
            for (const nb of notesB) {
              const overlaps =
                na.startBeat < nb.startBeat + nb.durationBeats &&
                nb.startBeat < na.startBeat + na.durationBeats;
              if (!overlaps) continue;
              const lo = Math.min(na.midi, nb.midi);
              const hi = Math.max(na.midi, nb.midi);
              const diff = hi - lo;
              if (lo < 48 && hi <= 52 && diff > 0 && diff < 7) {
                // Lift the higher note by +12 semitones if within instrument range
                const targetNote = na.midi >= nb.midi ? na : nb;
                const targetInst =
                  na.midi >= nb.midi
                    ? cloned.staves[i].instrument
                    : cloned.staves[j].instrument;
                const lifted = Math.min(targetInst.maxMidi, targetNote.midi + 12);
                const parts = midiToPitchParts(lifted, preferFlat);
                targetNote.midi = lifted;
                targetNote.pitchName = parts.pitchName;
                targetNote.step = parts.step;
                targetNote.accidental = parts.accidental;
                targetNote.octave = parts.octave;
              }
            }
          }
        }
      }
    }

    // 2. Spotlight Vocal Ducking under active lyric bars
    if (cfg.spotlightDucking > 0.1 && lyricStaveIndices.size > 0) {
      const maxCompanionNotes = Math.max(
        1,
        Math.round(5 - cfg.spotlightDucking * 3.6)
      );
      cloned.staves.forEach((st, idx) => {
        if (lyricStaveIndices.has(idx)) return;
        const meas = st.measures[m];
        if (!meas) return;
        if (meas.notes.length > maxCompanionNotes) {
          // Retain downbeat and strong metric anchors, extend sustain gently
          const kept = meas.notes
            .filter((_, nIdx) => nIdx === 0 || nIdx % 2 === 0)
            .slice(0, maxCompanionNotes);
          meas.notes = kept.map((n) => ({
            ...n,
            velocity: Math.max(30, Math.round(n.velocity * (1 - cfg.spotlightDucking * 0.25))),
          }));
        } else {
          meas.notes = meas.notes.map((n) => ({
            ...n,
            velocity: Math.max(30, Math.round(n.velocity * (1 - cfg.spotlightDucking * 0.16))),
          }));
        }
      });
    }

    // 3. Four-bar Phrase Arc Sculpting
    if (cfg.phraseArcDepth > 0.05) {
      const barInPhrase = m % 4;
      const arcCurve = [0.9, 1.0, 1.1, 0.94][barInPhrase];
      const scale = 1 + (arcCurve - 1) * cfg.phraseArcDepth;
      cloned.staves.forEach((st) => {
        const meas = st.measures[m];
        if (!meas) return;
        meas.notes.forEach((n) => {
          n.velocity = Math.max(28, Math.min(124, Math.round(n.velocity * scale)));
        });
      });
    }
  }

  return cloned;
}

/**
 * Builds a compact bounded score digest (< 12 KB) for Gemini Decisions conservatory jury adjudication.
 */
export function buildCompactScoreDigest(
  score: GeneratedScore,
  audit: CounterpointAuditReport
): Record<string, unknown> {
  return {
    title: score.title,
    style: score.styleName,
    key: `${score.keyRoot} ${score.mode}`,
    tempo: score.tempo,
    timeSignature: score.timeSignature,
    barCount: score.barCount,
    dominantRegister: score.dominantRegister,
    psychometrics: score.psychometrics,
    progression: score.progression.slice(0, 16).map((c) => `${c.symbol}[${c.operation}]`),
    clarityScore: audit.clarityScore,
    auditSummary: {
      lowIntervalViolations: audit.lowIntervalViolations,
      parallelPerfectViolations: audit.parallelPerfectViolations,
      crowdedMeasuresCount: audit.crowdedMeasuresCount,
      tessituraStrainCount: audit.tessituraStrainCount,
      topIssues: audit.issues.slice(0, 6).map((i) => i.detail),
    },
    staves: score.staves.slice(0, 8).map((st) => ({
      actor: st.actorName,
      instrument: st.instrument.name,
      vocalMode: st.vocalProfile?.mode ?? "spoken",
      vocalFach: st.vocalProfile?.fach,
      discourse: st.psychometricDossier?.discourse ?? "Hysteric",
      barSample: st.measures.slice(0, 8).map((m) => ({
        m: m.measureIndex + 1,
        n: m.notes.length,
        pitches: m.notes.slice(0, 4).map((n) => n.pitchName).join(" "),
        lyric: m.lyricPhrase ? m.lyricPhrase.slice(0, 36) : undefined,
      })),
    })),
  };
}
