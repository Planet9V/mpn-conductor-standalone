import { describe, expect, it } from "vitest";
import {
  INSTRUMENTS,
  ORCHESTRATION_STYLES,
  PERFORMANCE_LANGUAGES,
  SCENARIO_PRESETS,
  applyAiComposedMeasures,
  applyGenreEnsembleToActors,
  buildActorPsychometricDossier,
  buildDefaultVocalProfileForMode,
  buildGenreAwareProgression,
  compileLyriaOrchestrationPrompt,
  computeCounterfactualDelta,
  exportScoreToMidi,
  findMatchingActor,
  generateOrchestratedScore,
  getPerformanceLanguageSpec,
  normalizeCharacterName,
  type ActorConfig,
  type AiComposedStavePayload,
  type HarmonySystem,
  type LacanianDiscourse,
} from "@/lib/psychometric-calculus";
import {
  ALL_INSTRUMENT_PATCH_IDS,
  computeSwungBeatTime,
  resolveInstrumentPatch,
} from "@/lib/playback-engine";
import { renderScoreToNodeWav } from "@/lib/node-wav-renderer";
import { analyzeWavBytesTelemetry } from "@/lib/genre-qa-types";
import {
  computeBeamGroups,
  computeMeasureRests,
  getKeySignatureLayout,
  isDottedDuration,
  noteToStaffOffset,
} from "@/lib/notation-engraving";
import {
  extractPerformanceLibretto,
  parseRawPlayText,
} from "@/lib/play-script-parser";
import {
  serializeActorsForFirestore,
  serializeProgramItemsForFirestore,
  serializeTakesForFirestore,
} from "@/lib/firestore-service";
import {
  buildCacheEntryKey,
  normalizePlayCacheKey,
  selectLruKeysToEvict,
} from "@/lib/studio-session-cache";
import {
  computeMultiActContinuityChain,
  deriveActorLeitmotifCell,
  generateNeoRiemannianPivotBridge,
  transformLeitmotifAcrossScenes,
  type PerturbationEvent,
} from "@/lib/narrative-continuity";
import {
  classifyGenerationError,
  computeAuditAnalytics,
  exportAuditRecordsAsJson,
  exportAuditRecordsAsMarkdown,
  type GenerationAuditRecord,
} from "@/lib/generation-audit-log";
import {
  exportMultiMovementMidi,
  normalizePcmChannels,
} from "@/lib/suite-audio";
import { buildOfflineExhibitHtml } from "@/lib/exhibit-exporter";
import {
  DEFAULT_PRACTICUM_CONFIG,
  applyPracticumRefinements,
  auditScoreCounterpoint,
  buildCompactScoreDigest,
  sanitizePracticumConfig,
} from "@/lib/practicum-musicality";
import {
  buildDiscGruTooltip,
  buildDiscourseTooltip,
  buildMeasureCalculusTooltip,
  buildNeoRiemannianTooltip,
} from "@/lib/psychometric-tooltips";
import {
  DEFAULT_UI_THEME,
  UI_THEMES,
  getUiThemeDefinition,
  resolveStoredUiTheme,
} from "@/lib/ui-theme";
import {
  buildPsychohistoricalAtlasSeries,
  computeBorromeanRingPoint,
  computeThomDiscriminant,
  deriveEmotionalCinemaPalette,
  evaluateThomCuspPotential,
  extractAudioEnergyBands,
} from "@/lib/observatory-renderer";
import {
  FastAttackEnvelopeTracker,
  computeActiveCharacterImpulses,
  resolveAudiblePlaybackTimeSec,
} from "@/lib/audio-sync-clock";
import {
  buildDistilledInstrumentalFallback,
  buildUltraSafeConcertFallback,
  convertPromptToPureInstrumental,
  softenTragicLyricsForAudioFilter,
  stripProtectedNamesForLyria,
} from "@/lib/lyria-prompt-recovery";

describe("Tier 1: Musicology, Notation, Parser & Persistence Invariants", () => {
  it("defines 17 distinct musical genres with valid instrument allocations", () => {
    expect(ORCHESTRATION_STYLES.length).toBe(17);

    const validInstrumentIds = new Set(INSTRUMENTS.map((i) => i.id));
    const uniqueIds = new Set(ORCHESTRATION_STYLES.map((s) => s.id));
    const uniqueNames = new Set(ORCHESTRATION_STYLES.map((s) => s.name));
    const uniqueIdioms = new Set(ORCHESTRATION_STYLES.map((s) => s.lyriaIdiom));

    expect(uniqueIds.size).toBe(17);
    expect(uniqueNames.size).toBe(17);
    expect(uniqueIdioms.size).toBe(17);

    for (const style of ORCHESTRATION_STYLES) {
      expect(style.recommendedInstruments.length).toBeGreaterThanOrEqual(2);
      for (const instId of style.recommendedInstruments) {
        expect(validInstrumentIds.has(instId)).toBe(true);
      }
      expect(style.baseTempo).toBeGreaterThanOrEqual(45);
      expect(style.baseTempo).toBeLessThanOrEqual(200);
      expect(style.rhythmProfile.trim().length).toBeGreaterThan(2);
      expect(style.harmonyFlavor.trim().length).toBeGreaterThan(5);
      expect(style.grooveDirective.trim().length).toBeGreaterThan(5);
    }
  });

  it("maps all 23 instruments (15 original orchestral + 8 native genre) 1-to-1 to dedicated Web Audio patches", () => {
    expect(INSTRUMENTS.length).toBe(23);
    expect(ALL_INSTRUMENT_PATCH_IDS.length).toBe(23);

    const original15 = [
      "violin",
      "viola",
      "cello",
      "double_bass",
      "flute",
      "oboe",
      "clarinet",
      "bassoon",
      "tenor_saxophone",
      "french_horn",
      "trumpet",
      "trombone",
      "piano",
      "harp",
      "timpani",
    ];
    const native8 = [
      "upright_bass_pizz",
      "muted_trumpet",
      "jazz_brush_kit",
      "harpsichord",
      "pipe_organ",
      "acoustic_guitar",
      "analog_synth",
      "ambient_electric_guitar",
    ];
    const ids = new Set(INSTRUMENTS.map((i) => i.id));
    for (const id of [...original15, ...native8]) {
      expect(ids.has(id)).toBe(true);
    }

    const mappedPatches = new Set<string>();
    for (const inst of INSTRUMENTS) {
      expect(inst.minMidi).toBeLessThan(inst.maxMidi);
      const patch = resolveInstrumentPatch(inst.id, inst.family);
      expect(patch).toBe(inst.id);
      mappedPatches.add(patch);
    }
    expect(mappedPatches.size).toBe(23);
  });

  it("preserves whole-measure rests and sixteenth-note (0.25) subdivisions in applyAiComposedMeasures", () => {
    const preset = SCENARIO_PRESETS[0];
    const baseScore = generateOrchestratedScore({
      title: preset.title,
      psychometrics: preset.psychometrics,
      styleId: preset.styleId,
      actors: preset.actors.slice(0, 2),
      keyRoot: "D",
      timeSignature: "4/4",
      barCount: 4,
    });

    const leadId = baseScore.staves[0].actorId;
    const secondId = baseScore.staves[1].actorId;

    const aiPayload: AiComposedStavePayload[] = [
      {
        actorId: leadId,
        measures: [
          {
            measureIndex: 0,
            notes: [
              { midi: 62, startBeat: 0, durationBeats: 0.25, velocity: 88 },
              { midi: 64, startBeat: 0.25, durationBeats: 0.25, velocity: 84 },
              { midi: 65, startBeat: 0.5, durationBeats: 0.25, velocity: 90 },
              { midi: 67, startBeat: 0.75, durationBeats: 0.25, velocity: 92 },
              { midi: 69, startBeat: 1.0, durationBeats: 1.5, velocity: 96 },
            ],
          },
          // Intentional whole-measure rest
          { measureIndex: 1, notes: [] },
          // Out-of-range MIDI should clamp to instrument bounds
          {
            measureIndex: 2,
            notes: [
              { midi: 120, startBeat: 0, durationBeats: 2, velocity: 100 },
              { midi: 10, startBeat: 2, durationBeats: 2, velocity: 70 },
            ],
          },
        ],
      },
      {
        actorId: secondId,
        measures: [{ measureIndex: 0, notes: [] }],
      },
    ];

    const applied = applyAiComposedMeasures(baseScore, aiPayload);
    expect(applied.compositionSource).toBe("ai-symbolic");

    // Sixteenth notes preserved at 0.25 duration and quarter-beat positions
    const bar0Notes = applied.staves[0].measures[0].notes;
    expect(bar0Notes.length).toBe(5);
    expect(bar0Notes[0].durationBeats).toBe(0.25);
    expect(bar0Notes[1].startBeat).toBe(0.25);
    expect(bar0Notes[2].startBeat).toBe(0.5);
    expect(bar0Notes[3].startBeat).toBe(0.75);
    expect(bar0Notes[4].durationBeats).toBe(1.5);

    // Intentional whole-measure rests preserved (NOT overwritten by algorithmic fallback)
    expect(applied.staves[0].measures[1].notes).toEqual([]);
    expect(applied.staves[1].measures[0].notes).toEqual([]);

    // MIDI bounds clamped cleanly
    const leadInst = applied.staves[0].instrument;
    expect(applied.staves[0].measures[2].notes[0].midi).toBe(leadInst.maxMidi);
    expect(applied.staves[0].measures[2].notes[1].midi).toBe(leadInst.minMidi);
  });

  it("computes consistent notation engraving: Double Bass octave parity, key signatures, rests, dots, and beams", () => {
    // Double Bass transposes +1 octave for bass clef reading parity across SVG & PDF
    const c2 = { step: "C", octave: 2 };
    const celloOffset = noteToStaffOffset(c2, "bass", "cello");
    const bassOffset = noteToStaffOffset(c2, "bass", "double_bass");
    expect(bassOffset - celloOffset).toBe(7);

    // Key signatures
    expect(getKeySignatureLayout("C", "Ionian", "treble")).toEqual({
      type: null,
      count: 0,
      offsets: [],
    });
    expect(getKeySignatureLayout("D", "Ionian", "treble").type).toBe("#");
    expect(getKeySignatureLayout("D", "Ionian", "treble").count).toBe(2);
    expect(getKeySignatureLayout("D", "Aeolian", "bass").type).toBe("b");
    expect(getKeySignatureLayout("D", "Aeolian", "bass").count).toBe(1);

    // Dotted durations
    expect(isDottedDuration(0.75)).toBe(true);
    expect(isDottedDuration(1.5)).toBe(true);
    expect(isDottedDuration(3.0)).toBe(true);
    expect(isDottedDuration(1.0)).toBe(false);
    expect(isDottedDuration(0.5)).toBe(false);

    // Whole rest on empty bar
    const emptyRests = computeMeasureRests([], 4);
    expect(emptyRests.length).toBe(1);
    expect(emptyRests[0].kind).toBe("whole");

    // Partial gaps produce quarter + half rests
    const partialRests = computeMeasureRests(
      [{ startBeat: 1, durationBeats: 1 }],
      4
    );
    expect(partialRests.map((r) => r.kind)).toEqual(["quarter", "half"]);

    // Beaming contiguous eighths/sixteenths within metric group
    const { groups, beamedIndices } = computeBeamGroups(
      [
        { startBeat: 0, durationBeats: 0.5 },
        { startBeat: 0.5, durationBeats: 0.25 },
        { startBeat: 0.75, durationBeats: 0.25 },
        { startBeat: 2.0, durationBeats: 1.0 },
        { startBeat: 3.5, durationBeats: 0.5 },
      ],
      4
    );
    expect(groups.length).toBe(1);
    expect(groups[0].noteIndices).toEqual([0, 1, 2]);
    expect(groups[0].hasSixteenth).toBe(true);
    expect(beamedIndices.has(0)).toBe(true);
    expect(beamedIndices.has(4)).toBe(false);
  });

  it("parses theatrical scripts cleanly, stripping silent cues while preserving speaker order", () => {
    const rawPlay = `
ACT I
SCENE 1. The Ramparts at Midnight.
[Thunder rolls across Elsinore.]

HAMLET
(whispering slowly)
To be, or not to be, that is the question.

OPHELIA
My lord, I have remembrances of yours.
`;
    const parsed = parseRawPlayText(rawPlay);
    expect(parsed.scenes.length).toBeGreaterThanOrEqual(1);
    const lines = parsed.scenes.flatMap((s) => s.dialogueLines);
    expect(lines.length).toBe(2);
    expect(lines[0].speaker.toUpperCase()).toContain("HAMLET");
    expect(lines[0].text).not.toContain("whispering");
    expect(lines[1].speaker.toUpperCase()).toContain("OPHELIA");

    const libretto = extractPerformanceLibretto({ rawText: rawPlay });
    expect(libretto.pureSpokenText).toContain("To be, or not to be");
    expect(libretto.pureSpokenText).not.toContain("Thunder rolls");
  });

  it("exports valid Standard MIDI File bytes with MThd header and MTrk chunks", () => {
    const preset = SCENARIO_PRESETS[0];
    const score = generateOrchestratedScore({
      title: "MIDI Verification Study",
      psychometrics: preset.psychometrics,
      styleId: preset.styleId,
      actors: preset.actors.slice(0, 3),
      keyRoot: "D",
      timeSignature: "4/4",
      barCount: 8,
    });
    const bytes = exportScoreToMidi(score);
    expect(bytes.byteLength).toBeGreaterThan(64);
    const header = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
    expect(header).toBe("MThd");
    const ascii = String.fromCharCode(...bytes);
    expect(ascii.split("MTrk").length - 1).toBeGreaterThanOrEqual(
      score.staves.length
    );
  });

  it("preserves character voiceName and voicePersona in Firestore actor serialization", () => {
    const actors: ActorConfig[] = [
      {
        id: "actor-1",
        name: "Hamlet",
        role: "Protagonist",
        disc: { D: 0.7, I: 0.4, S: 0.3, C: 0.8 },
        instrumentId: "cello",
        voiceName: "Charon",
        voicePersona: "Brooding, measured theatrical baritone",
      },
      {
        id: "actor-2",
        name: "Ophelia",
        role: "Confidante",
        disc: { D: 0.2, I: 0.6, S: 0.8, C: 0.5 },
        instrumentId: "harp",
        voiceName: "Kore",
        voicePersona: "Delicate lyrical soprano",
      },
    ];

    const serialized = serializeActorsForFirestore(actors);
    expect(serialized).toHaveLength(2);
    expect(serialized[0].voiceName).toBe("Charon");
    expect(serialized[0].voicePersona).toBe(
      "Brooding, measured theatrical baritone"
    );
    expect(serialized[1].voiceName).toBe("Kore");
    expect(serialized[1].voicePersona).toBe("Delicate lyrical soprano");
  });

  it("plans deterministic LRU eviction and cache keys for the IndexedDB session cache", () => {
    expect(normalizePlayCacheKey("play_123", "Hamlet")).toBe("play_123");
    expect(normalizePlayCacheKey(null, "Hamlet: Act III")).toBe(
      "hamlet-act-iii"
    );
    expect(buildCacheEntryKey("hamlet", "scene-1")).toBe("hamlet::scene-1");

    const evict = selectLruKeysToEvict(
      [
        { key: "k3", updatedAt: 300 },
        { key: "k1", updatedAt: 100 },
        { key: "k4", updatedAt: 400 },
        { key: "k2", updatedAt: 200 },
      ],
      2
    );
    expect(evict).toEqual(["k1", "k2"]);
  });

  it("computes McKenney-Lacan GRU gates, Thom cusp scansion, and per-measure annotations across every stave", () => {
    const preset = SCENARIO_PRESETS[0];
    const score = generateOrchestratedScore({
      title: "McKenney-Lacan Dynamical Audit",
      psychometrics: {
        trauma: 0.88,
        entropy: 0.82,
        rsi: { real: 0.62, symbolic: 0.2, imaginary: 0.18 },
        disc: { D: 0.72, I: 0.45, S: 0.28, C: 0.65 },
        stability: 0.22,
      },
      styleId: preset.styleId,
      actors: preset.actors.slice(0, 3),
      keyRoot: "D",
      timeSignature: "4/4",
      barCount: 8,
      calculusAuthority: 1.0,
    });

    expect(score.calculusAuthority).toBe(1);
    let scansionCount = 0;

    for (const stave of score.staves) {
      const dossier = stave.psychometricDossier;
      expect(dossier).toBeDefined();
      expect(dossier!.gruResetGate).toBeGreaterThan(0);
      expect(dossier!.gruResetGate).toBeLessThan(1);
      expect(dossier!.gruUpdateGate).toBeGreaterThan(0);
      expect(dossier!.gruUpdateGate).toBeLessThan(1);
      expect(stave.measures.length).toBe(8);

      for (const m of stave.measures) {
        expect(m.calculus).toBeDefined();
        const calc = m.calculus!;
        expect(calc.symbolicBadge.length).toBeGreaterThan(3);
        expect(calc.ledgerRow1.length).toBeGreaterThan(5);
        expect(calc.ledgerRow2.length).toBeGreaterThan(5);
        expect(calc.realizedAudit.noteCount).toBe(m.notes.length);
        // Verify exact Thom cusp discriminant formula: 27*alpha^2 - 4*beta^3
        const expectedDisc =
          27 * calc.cuspAlpha * calc.cuspAlpha -
          4 * calc.cuspBeta * calc.cuspBeta * calc.cuspBeta;
        expect(calc.cuspDiscriminant).toBeCloseTo(expectedDisc, 2);
        if (calc.isScansion) scansionCount += 1;
      }
    }

    expect(scansionCount).toBeGreaterThan(0);
  });

  it("produces concrete musical divergence across all 4 Lacanian Discourses and Calculus Authority kappa", () => {
    const baseActor: ActorConfig = {
      id: "subject-1",
      name: "Hamlet",
      role: "Protagonist",
      disc: { D: 0.68, I: 0.42, S: 0.35, C: 0.62 },
      ocean: { O: 0.78, C: 0.55, E: 0.52, A: 0.32, N: 0.84 },
      darkTriad: { machiavellianism: 0.72, narcissism: 0.58, psychopathy: 0.64 },
      instrumentId: "cello",
    };

    const discourses: LacanianDiscourse[] = [
      "Master",
      "University",
      "Hysteric",
      "Analyst",
    ];

    const scoresByDiscourse = discourses.map((discourse) =>
      generateOrchestratedScore({
        title: `Discourse ${discourse}`,
        psychometrics: {
          trauma: 0.72,
          entropy: 0.64,
          rsi: { real: 0.48, symbolic: 0.32, imaginary: 0.2 },
          disc: { D: 0.68, I: 0.42, S: 0.35, C: 0.62 },
          stability: 0.38,
        },
        styleId: "baroque_chamber",
        actors: [{ ...baseActor, discourse }],
        keyRoot: "D",
        timeSignature: "4/4",
        barCount: 8,
        calculusAuthority: 1.0,
      })
    );

    // Master vs Hysteric must diverge materially in pitches / syncopation
    const masterVsHysteric = computeCounterfactualDelta(
      scoresByDiscourse[0],
      scoresByDiscourse[2],
      "subject-1"
    );
    expect(masterVsHysteric.changedMeasures).toBeGreaterThan(0);
    expect(masterVsHysteric.pitchDivergencePct).toBeGreaterThan(0);

    // Analyst must preserve greater breathing rest ratio than University's methodical scalar exposition
    const universityRests =
      scoresByDiscourse[1].staves[0].measures.reduce(
        (acc, m) => acc + (m.calculus?.realizedAudit.restRatio ?? 0),
        0
      ) / 8;
    const analystRests =
      scoresByDiscourse[3].staves[0].measures.reduce(
        (acc, m) => acc + (m.calculus?.realizedAudit.restRatio ?? 0),
        0
      ) / 8;
    expect(analystRests).toBeGreaterThan(universityRests);

    // Calculus Authority kappa=0 vs kappa=1 must scale both notes and audioMod DSP parameters
    const scoreGenrePure = generateOrchestratedScore({
      title: "Kappa 0",
      psychometrics: {
        trauma: 0.8,
        entropy: 0.75,
        rsi: { real: 0.55, symbolic: 0.25, imaginary: 0.2 },
        disc: { D: 0.68, I: 0.42, S: 0.35, C: 0.62 },
        stability: 0.3,
      },
      styleId: "baroque_chamber",
      actors: [{ ...baseActor, discourse: "Hysteric" }],
      keyRoot: "D",
      timeSignature: "4/4",
      barCount: 8,
      calculusAuthority: 0.0,
    });
    const scorePureCalculus = scoresByDiscourse[2];

    const kappaDelta = computeCounterfactualDelta(
      scoreGenrePure,
      scorePureCalculus,
      "subject-1"
    );
    expect(kappaDelta.changedMeasures).toBeGreaterThan(0);

    const gritAtZero =
      scoreGenrePure.staves[0].measures[0].calculus?.audioMod.gritAmount ?? 0;
    const gritAtOne =
      scorePureCalculus.staves[0].measures[0].calculus?.audioMod.gritAmount ?? 0;
    expect(gritAtOne).toBeGreaterThan(gritAtZero);

    // Dossier builder must respect explicit discourse override
    const dossier = buildActorPsychometricDossier({
      ...baseActor,
      discourse: "Analyst",
    });
    expect(dossier.discourse).toBe("Analyst");
    expect(dossier.discourseSpec.matheme).toBe("a/S₂ → $/S₁");
  });

  it("re-audits AI-composed measures truthfully in applyAiComposedMeasures", () => {
    const preset = SCENARIO_PRESETS[0];
    const baseScore = generateOrchestratedScore({
      title: "Truthful AI Audit Test",
      psychometrics: preset.psychometrics,
      styleId: preset.styleId,
      actors: preset.actors.slice(0, 1),
      keyRoot: "C",
      timeSignature: "4/4",
      barCount: 4,
      calculusAuthority: 0.8,
    });
    const leadId = baseScore.staves[0].actorId;

    const applied = applyAiComposedMeasures(baseScore, [
      {
        actorId: leadId,
        measures: [
          { measureIndex: 0, notes: [] },
          {
            measureIndex: 1,
            notes: [
              // Off-beat syncopated tritone inside cello range (C3 -> F#3)
              { midi: 48, startBeat: 0.5, durationBeats: 0.5, velocity: 95 },
              { midi: 54, startBeat: 1.5, durationBeats: 0.5, velocity: 95 },
            ],
          },
        ],
      },
    ]);

    const bar0Audit = applied.staves[0].measures[0].calculus?.realizedAudit;
    const bar1Audit = applied.staves[0].measures[1].calculus?.realizedAudit;
    expect(bar0Audit).toBeDefined();
    expect(bar0Audit!.noteCount).toBe(0);
    expect(bar0Audit!.restRatio).toBe(1);

    expect(bar1Audit).toBeDefined();
    expect(bar1Audit!.noteCount).toBe(2);
    expect(bar1Audit!.syncopationRatio).toBe(1);
    expect(bar1Audit!.maxLeapSemitones).toBe(6);
    expect(bar1Audit!.dissonanceRatio).toBeGreaterThan(0);
  });

  it("persists and clamps extended McKenney-Lacan character psychometrics in Firestore serialization", () => {
    const actors: ActorConfig[] = [
      {
        id: "actor-ml",
        name: "Claudius",
        role: "Antagonist",
        disc: { D: 1.4, I: -0.2, S: 0.3, C: 0.7 },
        ocean: { O: 0.65, C: 0.82, E: 0.71, A: 0.14, N: 0.58 },
        darkTriad: {
          machiavellianism: 0.94,
          narcissism: 0.88,
          psychopathy: 0.76,
        },
        biases: {
          authority: 0.91,
          scarcity: 0.6,
          confirmation: 0.85,
          anchoring: 0.72,
          optimism: 0.4,
          sunkCost: 0.78,
          affectHeuristic: 0.52,
        },
        discourse: "Master",
        instrumentId: "french_horn",
      },
    ];

    const serialized = serializeActorsForFirestore(actors);
    expect(serialized[0].discourse).toBe("Master");
    expect(serialized[0].disc.D).toBe(1);
    expect(serialized[0].disc.I).toBe(0);
    expect(serialized[0].ocean?.A).toBe(0.14);
    expect(serialized[0].darkTriad?.machiavellianism).toBe(0.94);
    expect(serialized[0].biases?.confirmation).toBe(0.85);
    expect(Object.values(serialized[0]).includes(undefined)).toBe(false);
  });

  it("assigns speaker-aligned sung lyrics independently across all 4 singing character staves and preserves them in AI composition and Lyria prompts", () => {
    const fourSpeakerScript = `
ELENA
The lanterns tremble along the stone arcade tonight.

MARCUS
We swore no oath would fracture before the dawn breaks.

SOPHIA
Listen closely to the distant bells beneath the river fog.

VICTOR
Every hidden ledger shall answer before this court adjourns.
`;

    const baseActors: ActorConfig[] = [
      {
        id: "a-elena",
        name: "Elena",
        role: "Lyric Protagonist",
        disc: { D: 0.35, I: 0.72, S: 0.65, C: 0.5 },
        instrumentId: "violin",
        voiceName: "Kore",
      },
      {
        id: "a-marcus",
        name: "Marcus",
        role: "Dramatic Foil",
        disc: { D: 0.84, I: 0.45, S: 0.28, C: 0.62 },
        instrumentId: "cello",
        voiceName: "Charon",
      },
      {
        id: "a-sophia",
        name: "Sophia",
        role: "Chorus Seer",
        disc: { D: 0.25, I: 0.55, S: 0.82, C: 0.7 },
        instrumentId: "harp",
        voiceName: "Zephyr",
      },
      {
        id: "a-victor",
        name: "Victor",
        role: "Magistrate",
        disc: { D: 0.78, I: 0.3, S: 0.4, C: 0.88 },
        instrumentId: "trombone",
        voiceName: "Fenrir",
      },
    ];

    const singingCast: ActorConfig[] = [
      {
        ...baseActors[0],
        vocalProfile: {
          ...buildDefaultVocalProfileForMode("art_song", "soprano"),
          tuningCents: 6,
        },
      },
      {
        ...baseActors[1],
        vocalProfile: {
          ...buildDefaultVocalProfileForMode("operatic", "tenor"),
          tuningCents: -8,
        },
      },
      {
        ...baseActors[2],
        vocalProfile: buildDefaultVocalProfileForMode("chamber_choir", "alto"),
      },
      {
        ...baseActors[3],
        vocalProfile: {
          ...buildDefaultVocalProfileForMode("dramatic_recitative", "bass"),
          tuningCents: -12,
        },
      },
    ];

    const score = generateOrchestratedScore({
      title: "Quartet of Four Singing Soloists",
      psychometrics: {
        trauma: 0.68,
        entropy: 0.58,
        rsi: { real: 0.42, symbolic: 0.36, imaginary: 0.22 },
        disc: { D: 0.62, I: 0.51, S: 0.54, C: 0.68 },
        stability: 0.44,
      },
      styleId: "chamber_drama",
      actors: singingCast,
      keyRoot: "D",
      timeSignature: "4/4",
      barCount: 8,
      singText: false, // Even when global singText is false, per-character vocalProfile enables singing!
      lyricText: fourSpeakerScript,
      calculusAuthority: 0.8,
    });

    expect(score.singText).toBe(true);
    expect(score.staves).toHaveLength(4);

    // Every single one of the 4 staves must carry its own distinct vocal mode, Fach, vocalMod, and speaker-aligned lyricPhrase!
    const expectedKeywords = ["lanterns", "oath", "bells", "ledger"];
    score.staves.forEach((stave, idx) => {
      expect(stave.vocalProfile?.mode).toBe(singingCast[idx].vocalProfile!.mode);
      expect(stave.vocalProfile?.fach).toBe(singingCast[idx].vocalProfile!.fach);
      const joinedLyrics = stave.measures
        .map((m) => m.lyricPhrase ?? "")
        .join(" ")
        .toLowerCase();
      expect(joinedLyrics).toContain(expectedKeywords[idx]);
      expect(stave.measures[0].calculus?.vocalMod?.singingEnabled).toBe(true);
    });

    // Individual tuningCents must carry into vocalMod.effectiveDetuneCents
    const elenaDetune =
      score.staves[0].measures[0].calculus?.vocalMod?.effectiveDetuneCents ?? 0;
    const victorDetune =
      score.staves[3].measures[0].calculus?.vocalMod?.effectiveDetuneCents ?? 0;
    expect(elenaDetune).toBeGreaterThan(victorDetune);

    // applyAiComposedMeasures must preserve lyricPhrase on ALL 4 singing staves (not wipe staves 1..3)
    const aiPayload: AiComposedStavePayload[] = score.staves.map((st) => ({
      actorId: st.actorId,
      measures: st.measures.map((m) => ({
        measureIndex: m.measureIndex,
        lyricPhrase: m.lyricPhrase,
        notes: m.notes.map((n) => ({
          midi: n.midi,
          startBeat: n.startBeat,
          durationBeats: n.durationBeats,
          velocity: n.velocity,
        })),
      })),
    }));
    const applied = applyAiComposedMeasures(score, aiPayload);
    applied.staves.forEach((stave, idx) => {
      const joined = stave.measures
        .map((m) => m.lyricPhrase ?? "")
        .join(" ")
        .toLowerCase();
      expect(joined).toContain(expectedKeywords[idx]);
    });

    // Lyria prompt must list all 4 vocal roles using anonymous register/style headers and zero character-name leaks
    const lyriaPrompt = compileLyriaOrchestrationPrompt(score);
    expect(lyriaPrompt).toContain("4 distinct singing parts");
    expect(lyriaPrompt).toContain("[Soprano — Art Song]");
    expect(lyriaPrompt).toContain("[Tenor — Operatic]");
    expect(lyriaPrompt).toContain("[SATB Chamber Choir]");
    expect(lyriaPrompt).toContain("[Bass — Recitative]");
    expect(lyriaPrompt).not.toContain("Elena");
    expect(lyriaPrompt).not.toContain("Marcus");
    expect(lyriaPrompt).not.toContain("Sophia");
    expect(lyriaPrompt).not.toContain("Victor");
  });

  it("persists and clamps per-character vocalProfile safely in Firestore serialization", () => {
    const actors: ActorConfig[] = [
      {
        id: "actor-singer",
        name: "Isolde",
        role: "Operatic Lead",
        disc: { D: 0.72, I: 0.65, S: 0.4, C: 0.5 },
        instrumentId: "violin",
        vocalProfile: {
          mode: "operatic",
          fach: "soprano",
          tuningCents: 120, // should clamp to 50
          vibratoDepth: 1.8, // should clamp to 1
          vibratoRateHz: 15, // should clamp to 8.2
          timbreBrightness: -0.5, // should clamp to 0
          breathiness: 0.25,
          projectionGain: 2.5, // should clamp to 1.5
          psychometricCoupling: 0.9,
        },
      },
    ];

    const serialized = serializeActorsForFirestore(actors);
    const vp = serialized[0].vocalProfile!;
    expect(vp).toBeDefined();
    expect(vp.mode).toBe("operatic");
    expect(vp.fach).toBe("soprano");
    expect(vp.tuningCents).toBe(50);
    expect(vp.vibratoDepth).toBe(1);
    expect(vp.vibratoRateHz).toBe(8.2);
    expect(vp.timbreBrightness).toBe(0);
    expect(vp.projectionGain).toBe(1.5);
    expect(vp.psychometricCoupling).toBe(0.9);
  });

  it("enforces bounded inter-scene psychometric continuity, Act-boundary catharsis, and Neo-Riemannian leitmotif mutation", () => {
    const preset = SCENARIO_PRESETS[0];
    const scenes = Array.from({ length: 6 }, (_, idx) => ({
      id: `s-${idx + 1}`,
      act: idx < 3 ? "Act I" : "Act II",
      sceneNumber: `Scene ${(idx % 3) + 1}`,
      title: `Crisis Movement ${idx + 1}`,
      intro: "High dramatic intensity.",
      setting: "Elsinore Hall",
      stageDirections: ["Thunder outside."],
      dialogueLines: [
        {
          id: `l-${idx + 1}`,
          speaker: preset.actors[0].name,
          cueDirection: "strained",
          text: "The fracture deepens without mercy across the court.",
        },
      ],
      psychometrics: {
        trauma: 0.94,
        entropy: 0.88,
        stability: 0.14,
        rsi: { real: 0.62, symbolic: 0.23, imaginary: 0.15 },
        disc: { D: 0.7, I: 0.4, S: 0.3, C: 0.6 },
      },
      interactions: [
        {
          id: `edge-${idx + 1}`,
          source: preset.actors[0].name,
          target: preset.actors[1]?.name ?? "Ophelia",
          relationType: "tension_bond" as const,
          tone: "hostile confrontation",
          pace: "rapid",
          dissonance: 0.85,
          biasesExploited: [],
          summary: "High-dissonance courtroom confrontation",
        },
      ],
    }));

    const { chain } = computeMultiActContinuityChain({
      scenes,
      basePsychometrics: preset.psychometrics,
      actors: preset.actors,
      continuityGamma: 0.75,
      keyRoot: "D",
    });

    expect(chain.length).toBe(6);
    for (const item of chain) {
      expect(item.effectivePsychometrics.trauma).toBeGreaterThanOrEqual(0);
      expect(item.effectivePsychometrics.trauma).toBeLessThanOrEqual(1);
      expect(item.effectivePsychometrics.entropy).toBeGreaterThanOrEqual(0);
      expect(item.effectivePsychometrics.entropy).toBeLessThanOrEqual(1);
    }

    // Act II boundary (index 3) applies cathartic attenuation
    expect(chain[0].actBoundaryCatharsisApplied).toBe(false);
    expect(chain[3].actBoundaryCatharsisApplied).toBe(true);
    expect(chain[3].actIndex).toBe(1);

    // Persistent 4-note Character Leitmotif Cell mutates across Acts
    const baseCell = deriveActorLeitmotifCell(preset.actors[0], 0, "D");
    expect(baseCell.basePitchClasses.length).toBe(4);
    const act1Cell = transformLeitmotifAcrossScenes(baseCell, 0, 0.35, false);
    const act2Cell = transformLeitmotifAcrossScenes(baseCell, 1, 0.78, false);
    expect(act1Cell.transformedPitchClasses.length).toBe(4);
    expect(act2Cell.transformedPitchClasses.length).toBe(4);
    expect(act2Cell.transformationTag).not.toBe(act1Cell.transformationTag);
  });

  it("propagates Live Perturbation counterfactual events across acts and applies forced Thom Cusp Scansion cuts", () => {
    const preset = SCENARIO_PRESETS[0];
    const actor0 = preset.actors[0];
    const actor1 = preset.actors[1];
    const scenes = preset.scenes.slice(0, 3);

    const perturbations: PerturbationEvent[] = [
      {
        id: "p-trauma",
        sceneIndex: 0,
        measureIndex: 2,
        kind: "trauma_shock",
        label: "Trauma Shock",
        magnitude: 0.85,
      },
      {
        id: "p-gottman",
        sceneIndex: 0,
        measureIndex: 2,
        kind: "sever_gottman",
        label: "Sever Dyad",
        magnitude: 0.9,
        sourceActorName: actor0.name,
        targetActorName: actor1.name,
      },
      {
        id: "p-discourse",
        sceneIndex: 0,
        measureIndex: 3,
        kind: "invert_discourse",
        label: "Invert Discourse",
        magnitude: 0.7,
        actorId: actor0.id,
        newDiscourse: "Analyst",
      },
      {
        id: "p-scansion",
        sceneIndex: 0,
        measureIndex: 0,
        kind: "thom_scansion_cut",
        label: "Thom Scansion Cut",
        magnitude: 0.95,
        immediateScansion: true,
      },
    ];

    const { chain, impact } = computeMultiActContinuityChain({
      scenes,
      basePsychometrics: preset.psychometrics,
      actors: preset.actors,
      continuityGamma: 0.78,
      perturbations,
      keyRoot: preset.keyRoot,
    });

    expect(impact.divergedScenes).toBeGreaterThan(0);
    expect(impact.alteredDyads).toBe(1);
    expect(impact.discourseInversions).toBe(1);
    expect(impact.scansionCuts).toBe(1);

    // Downstream scene inherits inverted discourse for actor0
    const lastSceneActor0 = chain[chain.length - 1].effectiveActors.find(
      (a) => a.id === actor0.id
    );
    expect(lastSceneActor0?.discourse).toBe("Analyst");

    // Forced scansion cut marks measure 0 with isScansion === true
    const score = generateOrchestratedScore({
      title: "Counterfactual Scansion Study",
      psychometrics: chain[0].effectivePsychometrics,
      styleId: preset.styleId,
      actors: chain[0].effectiveActors,
      keyRoot: preset.keyRoot,
      timeSignature: preset.timeSignature,
      barCount: 8,
      leitmotifPitchClasses: chain[0].leitmotifMap,
      forcedScansionMeasures: [0],
    });

    expect(score.staves[0].measures[0].calculus?.isScansion).toBe(true);
  });

  it("constructs a 2-bar Neo-Riemannian Pivot Bridge and exports a valid multi-movement Type-1 Standard MIDI File", () => {
    const bridge = generateNeoRiemannianPivotBridge("D", "Ab", 88);
    expect(bridge.barCount).toBe(2);
    expect(bridge.chords.length).toBe(4);
    expect(bridge.chords[bridge.chords.length - 1].symbol).toBe("Abm");

    const preset = SCENARIO_PRESETS[0];
    const scoreA = generateOrchestratedScore({
      title: "Movement I",
      psychometrics: preset.psychometrics,
      styleId: preset.styleId,
      actors: preset.actors,
      keyRoot: "D",
      timeSignature: "4/4",
      barCount: 6,
    });
    const scoreB = generateOrchestratedScore({
      title: "Movement II",
      psychometrics: {
        trauma: 0.75,
        entropy: 0.68,
        stability: 0.28,
        rsi: { real: 0.45, symbolic: 0.35, imaginary: 0.2 },
        disc: { D: 0.6, I: 0.5, S: 0.4, C: 0.5 },
      },
      styleId: preset.styleId,
      actors: preset.actors,
      keyRoot: "Ab",
      timeSignature: "3/4",
      barCount: 6,
    });

    const singleMidi = exportMultiMovementMidi([{ label: "Act I", score: scoreA }]);
    const multiMidi = exportMultiMovementMidi([
      { label: "Act I", score: scoreA },
      { label: "Act II", score: scoreB },
    ]);

    const header = String.fromCharCode(
      multiMidi[0],
      multiMidi[1],
      multiMidi[2],
      multiMidi[3]
    );
    expect(header).toBe("MThd");
    expect(multiMidi.length).toBeGreaterThan(singleMidi.length);
  });

  it("generates a self-contained Offline Interactive Archival Exhibit HTML with strict XSS escaping and zero SVG title tags", () => {
    const preset = SCENARIO_PRESETS[0];
    const score = generateOrchestratedScore({
      title: "Exhibit Movement",
      psychometrics: preset.psychometrics,
      styleId: preset.styleId,
      actors: preset.actors,
      keyRoot: preset.keyRoot,
      timeSignature: preset.timeSignature,
      barCount: 6,
    });

    const html = buildOfflineExhibitHtml({
      title: 'Elsinore <script>alert(1)</script> "Archive"',
      author: "W. Shakespeare </script>",
      transitionLabel: "2-Bar Neo-Riemannian Pivot Bridge",
      continuityGamma: 0.72,
      audioDataUrl: "data:audio/wav;base64,UklGRg==",
      chapters: [
        {
          index: 0,
          act: "Act I",
          label: "Act I, Scene 1",
          startSec: 0,
          endSec: 12.5,
          bridgeApplied: false,
        },
      ],
      movements: [
        {
          act: "Act I",
          sceneNumber: "Scene 1",
          title: "The Battlements </script>",
          score,
          startSec: 0,
          endSec: 12.5,
        },
      ],
    });

    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html).toContain("data:audio/wav;base64,UklGRg==");
    expect(html).toContain("<svg ");
    expect(html).not.toContain("<script>alert(1)</script>");
    // Ensure zero <title> elements exist inside SVG engraving blocks
    const svgBlocks = html.match(/<svg[\s\S]*?<\/svg>/g) ?? [];
    expect(svgBlocks.length).toBeGreaterThan(0);
    for (const svg of svgBlocks) {
      expect(svg).not.toContain("<title>");
    }
    // Ensure inline JSON payload escaped closing script tags
    expect(html).toContain("\\u003c/script\\u003e");
  });

  it("sanitizes Multi-Take snapshots and Cross-Play Modular Program items for Firestore rule compliance", () => {
    const preset = SCENARIO_PRESETS[0];
    const takes = serializeTakesForFirestore([
      {
        id: "take-1",
        name: "  Counterfactual High Trauma  ",
        note: "Test take",
        createdAtIso: "2026-01-01T00:00:00.000Z",
        calculusAuthority: 1.9, // clamps to 1
        continuityGamma: 0.1, // clamps to 0.5
        psychometrics: {
          trauma: 1.5,
          entropy: -0.2,
          stability: 0.5,
          rsi: { real: 0.5, symbolic: 0.3, imaginary: 0.2 },
          disc: { D: 0.6, I: 0.5, S: 0.4, C: 0.5 },
        },
        actors: preset.actors,
        scenes: preset.scenes,
        perturbations: [
          {
            id: "p1",
            sceneIndex: -4, // clamps to 0
            measureIndex: 200, // clamps to 63
            kind: "trauma_shock",
            label: "Shock",
            magnitude: 2.5, // clamps to 1.0
          },
        ],
      },
    ]);

    expect(takes[0].calculusAuthority).toBe(1);
    expect(takes[0].continuityGamma).toBe(0.5);
    expect(takes[0].psychometrics.trauma).toBe(1);
    expect(takes[0].psychometrics.entropy).toBe(0);
    expect(takes[0].perturbations[0].sceneIndex).toBe(0);
    expect(takes[0].perturbations[0].measureIndex).toBe(63);
    expect(takes[0].perturbations[0].magnitude).toBe(1);

    const items = serializeProgramItemsForFirestore([
      {
        id: "item-1",
        sourcePlayId: "hamlet",
        sourcePlayTitle: "Hamlet",
        sourceAuthor: "Shakespeare",
        act: "Act I",
        sceneNumber: "Scene 1",
        title: "Battlements",
        scene: preset.scenes[0],
        styleId: preset.styleId,
        keyRoot: "D",
        timeSignature: "4/4",
        singText: true,
        vocalStyle: "art_song",
        psychometrics: {
          trauma: 2.0,
          entropy: 0.4,
          stability: 0.3,
          rsi: { real: 0.4, symbolic: 0.4, imaginary: 0.2 },
          disc: { D: 0.6, I: 0.5, S: 0.4, C: 0.5 },
        },
        actors: preset.actors,
      },
    ]);

    expect(items.length).toBe(1);
    expect(items[0].psychometrics.trauma).toBe(1);

    // Quick sanity check that normalizePcmChannels is exported and functional
    const ch = new Float32Array([0.05, -0.05, 0.05, -0.05]);
    const norm = normalizePcmChannels([ch], 0.16);
    expect(norm.appliedGain).toBeGreaterThan(1);
  });

  it("audits counterpoint/low-interval mud/parallel fifths and applies Priority 1 practicum refinements cleanly", () => {
    const preset = SCENARIO_PRESETS[0];
    const baseScore = generateOrchestratedScore({
      title: "Practicum Refinement Audit",
      psychometrics: preset.psychometrics,
      styleId: preset.styleId,
      actors: preset.actors.slice(0, 3),
      keyRoot: "C",
      timeSignature: "4/4",
      barCount: 8,
      singText: true,
      lyricText: "Hold the silence before the storm breaks over the hall.",
    });

    // Inject intentional low-interval mud (< MIDI 48 minor 3rd: C2=36 & Eb2=39)
    // and outer-voice parallel 5ths (bar 1: C2+G3 -> D2+A3) plus crowded companion notes under a lyric measure
    const muddyScore = structuredClone(baseScore);
    muddyScore.staves[0].measures[0].lyricPhrase =
      "Hold the silence before the storm breaks";
    muddyScore.staves[0].measures[0].notes = [
      {
        midi: 39,
        pitchName: "Eb2",
        step: "E",
        accidental: "b",
        octave: 2,
        startBeat: 0,
        durationBeats: 2,
        velocity: 88,
        articulation: "legato",
      },
      {
        midi: 55,
        pitchName: "G3",
        step: "G",
        accidental: null,
        octave: 3,
        startBeat: 0,
        durationBeats: 2,
        velocity: 86,
        articulation: "legato",
      },
      {
        midi: 57,
        pitchName: "A3",
        step: "A",
        accidental: null,
        octave: 3,
        startBeat: 2,
        durationBeats: 2,
        velocity: 86,
        articulation: "legato",
      },
    ];
    muddyScore.staves[1].measures[0].notes = [
      {
        midi: 36,
        pitchName: "C2",
        step: "C",
        accidental: null,
        octave: 2,
        startBeat: 0,
        durationBeats: 2,
        velocity: 92,
        articulation: "legato",
      },
      {
        midi: 38,
        pitchName: "D2",
        step: "D",
        accidental: null,
        octave: 2,
        startBeat: 2,
        durationBeats: 2,
        velocity: 92,
        articulation: "legato",
      },
      {
        midi: 52,
        pitchName: "E3",
        step: "E",
        accidental: null,
        octave: 3,
        startBeat: 0.5,
        durationBeats: 0.5,
        velocity: 84,
        articulation: "staccato",
      },
      {
        midi: 55,
        pitchName: "G3",
        step: "G",
        accidental: null,
        octave: 3,
        startBeat: 1.0,
        durationBeats: 0.5,
        velocity: 84,
        articulation: "staccato",
      },
      {
        midi: 57,
        pitchName: "A3",
        step: "A",
        accidental: null,
        octave: 3,
        startBeat: 1.5,
        durationBeats: 0.5,
        velocity: 84,
        articulation: "staccato",
      },
      {
        midi: 59,
        pitchName: "B3",
        step: "B",
        accidental: null,
        octave: 3,
        startBeat: 2.5,
        durationBeats: 0.5,
        velocity: 84,
        articulation: "staccato",
      },
    ];
    muddyScore.staves[2].measures[0].notes = [
      {
        midi: 60,
        pitchName: "C4",
        step: "C",
        accidental: null,
        octave: 4,
        startBeat: 0,
        durationBeats: 0.5,
        velocity: 84,
        articulation: "staccato",
      },
      {
        midi: 62,
        pitchName: "D4",
        step: "D",
        accidental: null,
        octave: 4,
        startBeat: 0.5,
        durationBeats: 0.5,
        velocity: 84,
        articulation: "staccato",
      },
      {
        midi: 64,
        pitchName: "E4",
        step: "E",
        accidental: null,
        octave: 4,
        startBeat: 1.0,
        durationBeats: 0.5,
        velocity: 84,
        articulation: "staccato",
      },
      {
        midi: 65,
        pitchName: "F4",
        step: "F",
        accidental: null,
        octave: 4,
        startBeat: 1.5,
        durationBeats: 0.5,
        velocity: 84,
        articulation: "staccato",
      },
      {
        midi: 67,
        pitchName: "G4",
        step: "G",
        accidental: null,
        octave: 4,
        startBeat: 2.0,
        durationBeats: 0.5,
        velocity: 84,
        articulation: "staccato",
      },
      {
        midi: 69,
        pitchName: "A4",
        step: "A",
        accidental: null,
        octave: 4,
        startBeat: 2.5,
        durationBeats: 0.5,
        velocity: 84,
        articulation: "staccato",
      },
    ];

    const preAudit = auditScoreCounterpoint(muddyScore);
    expect(preAudit.lowIntervalViolations).toBeGreaterThanOrEqual(1);
    expect(preAudit.clarityScore).toBeLessThan(100);

    const refined = applyPracticumRefinements(muddyScore, {
      ...DEFAULT_PRACTICUM_CONFIG,
      spotlightDucking: 0.85,
      phraseArcDepth: 0.8,
      lowIntervalGuard: true,
    });

    const postAudit = auditScoreCounterpoint(refined);
    // Low-interval guard must resolve the C2/Eb2 mud clash
    expect(postAudit.lowIntervalViolations).toBeLessThan(
      preAudit.lowIntervalViolations
    );
    // Spotlight ducking must thin dense companion staves in bar 0
    const preCompanionCount =
      muddyScore.staves[1].measures[0].notes.length +
      muddyScore.staves[2].measures[0].notes.length;
    const postCompanionCount =
      refined.staves[1].measures[0].notes.length +
      refined.staves[2].measures[0].notes.length;
    expect(postCompanionCount).toBeLessThan(preCompanionCount);
  });

  it("clamps PracticumConfig bounds safely and builds a bounded compact score digest for AI jury passes", () => {
    const sanitized = sanitizePracticumConfig({
      spotlightDucking: 3.4,
      phraseArcDepth: -2.0,
      lowIntervalGuard: false,
      hallPreset: "invalid_room" as unknown as "dry_studio",
      sidechainVocalCarveDb: -32,
      masterEq: {
        lowShelfDb: 18,
        midCarveHz: 200,
        midCarveDb: -24,
        presenceShelfDb: -12,
        reverbTrim: 5,
        targetRms: 0.9,
      },
    });

    expect(sanitized.spotlightDucking).toBe(1);
    expect(sanitized.phraseArcDepth).toBe(0);
    expect(sanitized.lowIntervalGuard).toBe(false);
    expect(sanitized.hallPreset).toBe("chamber_opera");
    expect(sanitized.sidechainVocalCarveDb).toBe(-9);
    expect(sanitized.masterEq.lowShelfDb).toBe(4);
    expect(sanitized.masterEq.midCarveHz).toBe(900);
    expect(sanitized.masterEq.midCarveDb).toBe(-7);
    expect(sanitized.masterEq.presenceShelfDb).toBe(-3);
    expect(sanitized.masterEq.reverbTrim).toBe(1.35);
    expect(sanitized.masterEq.targetRms).toBe(0.22);

    const preset = SCENARIO_PRESETS[0];
    const score = generateOrchestratedScore({
      title: "Compact Digest Study",
      psychometrics: preset.psychometrics,
      styleId: preset.styleId,
      actors: preset.actors.slice(0, 2),
      keyRoot: "D",
      timeSignature: "4/4",
      barCount: 6,
    });
    const audit = auditScoreCounterpoint(score);
    const digest = buildCompactScoreDigest(score, audit);
    expect(digest.title).toBe("Compact Digest Study");
    const serialized = JSON.stringify(digest);
    expect(serialized).toContain("clarityScore");
    expect(serialized.length).toBeGreaterThan(120);
    expect(serialized.length).toBeLessThan(12000);
  });

  it("computes Observatory Thom Cusp potential, Borromean RSI decoupling, audio energy bands, and macro atlas series", () => {
    // Thom cusp potential V(x) = 0.25*x^4 + 0.5*alpha*x^2 + beta*x
    expect(evaluateThomCuspPotential(2, -1, 0.5)).toBeCloseTo(3.0, 5);
    expect(computeThomDiscriminant(1, 2)).toBeCloseTo(27 - 32, 5);

    // Borromean ring 0 shifts outward along +x as stability drops from 1.0 to 0.1
    const stablePt = computeBorromeanRingPoint(0, 0, 1.0, 0, 0);
    const fracturedPt = computeBorromeanRingPoint(0, 0, 0.1, 0, 0);
    expect(fracturedPt.x).toBeGreaterThan(stablePt.x);

    // Audio energy extraction scales cleanly with frequency and time-domain amplitude
    const silentFreq = new Uint8Array(64).fill(0);
    const loudFreq = new Uint8Array(64).fill(220);
    const loudTime = new Uint8Array(64).map((_, i) => (i % 2 === 0 ? 220 : 36));
    const quietBands = extractAudioEnergyBands(silentFreq, null);
    const loudBands = extractAudioEnergyBands(loudFreq, loudTime);
    expect(loudBands.bass).toBeGreaterThan(quietBands.bass);
    expect(loudBands.mid).toBeGreaterThan(quietBands.mid);
    expect(loudBands.rms).toBeGreaterThan(0.5);

    // Macro psychohistorical atlas builds one bounded point per compiled movement
    const preset = SCENARIO_PRESETS[0];
    const scoreA = generateOrchestratedScore({
      title: "Act I Sc 1",
      psychometrics: preset.psychometrics,
      styleId: preset.styleId,
      actors: preset.actors.slice(0, 2),
      keyRoot: "D",
      timeSignature: "4/4",
      barCount: 4,
    });
    const series = buildPsychohistoricalAtlasSeries([
      {
        sceneIndex: 0,
        sceneId: "s1",
        act: "Act I",
        sceneNumber: "Scene 1",
        title: "Opening",
        setting: "Hall",
        score: scoreA,
        continuity: {
          sceneIndex: 0,
          sceneId: "s1",
          actIndex: 0,
          actLabel: "Act I",
          sceneLabel: "Scene 1",
          basePsychometrics: preset.psychometrics,
          effectivePsychometrics: preset.psychometrics,
          finalTrauma: preset.psychometrics.trauma,
          carriedTraumaDelta: 0,
          actBoundaryCatharsisApplied: false,
          activePerturbationIds: [],
          forcedScansionMeasures: [],
          effectiveActors: preset.actors.slice(0, 2),
          effectiveInteractions: [],
          leitmotifs: [],
          leitmotifMap: {},
          priorLyapunov: 0,
          lyapunov: 0.12,
        },
      },
    ]);
    expect(series).toHaveLength(1);
    expect(series[0].trauma).toBeGreaterThanOrEqual(0);
    expect(series[0].trauma).toBeLessThanOrEqual(1);
  });

  it("builds accurate McKenney-Lacan score hover descriptions for Discourse, DISC/GRU, measure calculus strips, and Neo-Riemannian operators", () => {
    const preset = SCENARIO_PRESETS[0];
    const score = generateOrchestratedScore({
      title: "Hamlet Hover Verification",
      psychometrics: {
        trauma: 0.82,
        entropy: 0.78,
        rsi: { real: 0.62, symbolic: 0.24, imaginary: 0.14 },
        disc: { D: 0.5, I: 0.3, S: 0.6, C: 0.8 },
        stability: 0.28,
      },
      styleId: preset.styleId,
      actors: [
        {
          id: "hamlet",
          name: "Hamlet",
          role: "Protagonist",
          disc: { D: 0.5, I: 0.3, S: 0.6, C: 0.8 },
          discourse: "Hysteric",
          darkTriad: {
            machiavellianism: 0.72,
            narcissism: 0.4,
            psychopathy: 0.3,
          },
          biases: {
            confirmation: 0.4,
            anchoring: 0.35,
            scarcity: 0.3,
            sunkCost: 0.4,
            authority: 0.25,
            affectHeuristic: 0.78,
            optimism: 0.2,
          },
          instrumentId: "cello",
        },
      ],
      keyRoot: "G",
      timeSignature: "4/4",
      barCount: 8,
      calculusAuthority: 0.85,
    });

    const stave = score.staves[0];
    const dossier = stave.psychometricDossier!;
    const discourseTip = buildDiscourseTooltip(dossier, stave.actorName);
    expect(discourseTip.title).toContain("Hysteric");
    expect(discourseTip.items.some((i) => i.symbol === "$/a → S₁/S₂")).toBe(true);
    expect(discourseTip.items.some((i) => i.symbol === "DT:Mach")).toBe(true);

    const discGruTip = buildDiscGruTooltip(dossier, stave.actorName);
    expect(discGruTip.items.some((i) => i.symbol.startsWith("D0.5"))).toBe(true);
    expect(discGruTip.items.some((i) => i.symbol.startsWith("r"))).toBe(true);
    expect(discGruTip.items.some((i) => i.symbol.startsWith("z"))).toBe(true);

    const measureCalc = stave.measures[0].calculus!;
    const measureTip = buildMeasureCalculusTooltip({
      calc: measureCalc,
      actorName: stave.actorName,
      measureNumber: 1,
      chordSymbol: stave.measures[0].chordSymbol,
      engravingTier: "symbolic",
      canInspect: true,
    });
    expect(measureTip.items.some((i) => i.symbol === "H·R")).toBe(true);
    expect(measureTip.items.some((i) => i.symbol.startsWith("τ"))).toBe(true);
    expect(measureTip.items.some((i) => i.symbol.startsWith("J"))).toBe(true);
    expect(measureTip.items.some((i) => i.symbol === "◈")).toBe(true);
    expect(measureTip.items.some((i) => i.symbol === "DT:Mach")).toBe(true);
    expect(measureTip.footer).toContain("Click");

    const neoTip = buildNeoRiemannianTooltip(
      {
        measure: 2,
        rootMidi: 55,
        symbol: "Gm",
        quality: "minor",
        operation: "PLP",
        tones: [7, 10, 2],
      },
      2
    );
    expect(neoTip.items[0].symbol).toBe("[PLP]");
    expect(neoTip.items[0].label).toContain("Hexatonic Pole");
  });

  it("provides three switchable conservatory UI preferences while preserving archival paper score legibility", () => {
    expect(UI_THEMES.map((t) => t.id)).toEqual([
      "cupertino",
      "obsidian",
      "monolith",
    ]);
    expect(resolveStoredUiTheme("obsidian")).toBe("obsidian");
    expect(resolveStoredUiTheme("monolith")).toBe("monolith");
    expect(resolveStoredUiTheme("unknown-value")).toBe(DEFAULT_UI_THEME);

    const obsidian = getUiThemeDefinition("obsidian");
    expect(obsidian.isDarkChrome).toBe(true);
    expect(obsidian.swatches.scorePaper).toBe("#FAFAF8");
    expect(obsidian.swatches.accent).toBe("#FF6A14");
    expect(getUiThemeDefinition("cupertino").swatches.scorePaper).toBe("#FFFFFF");
    expect(getUiThemeDefinition("monolith").swatches.scorePaper).toBe("#FFFFFF");
  });

  it("derives distinct emotion-mapped theatrical cinema palettes across RSI registers with clamped trauma", () => {
    const realHigh = deriveEmotionalCinemaPalette("Real", 0.92, 0.78, 0.25);
    const symbolicCalm = deriveEmotionalCinemaPalette("Symbolic", 0.3, 0.35, 0.8);
    const imaginaryWarm = deriveEmotionalCinemaPalette("Imaginary", 0.45, 0.5, 0.72);
    const clamped = deriveEmotionalCinemaPalette("Real", 4.5, -2.0, 99);

    expect(realHigh.register).toBe("real");
    expect(realHigh.moodLabel).toBe("Incandescent Rupture");
    expect(realHigh.primaryGlowRgb[0]).toBeGreaterThan(realHigh.primaryGlowRgb[2]);

    expect(symbolicCalm.register).toBe("symbolic");
    expect(symbolicCalm.primaryGlowRgb[2]).toBeGreaterThan(symbolicCalm.primaryGlowRgb[0]);

    expect(imaginaryWarm.register).toBe("imaginary");
    expect(imaginaryWarm.moodLabel).toBe("Luminous Reverie");
    expect(imaginaryWarm.deepBg).not.toBe(symbolicCalm.deepBg);

    for (const channel of clamped.primaryGlowRgb) {
      expect(channel).toBeGreaterThanOrEqual(0);
      expect(channel).toBeLessThanOrEqual(255);
    }
  });

  it("achieves sub-50ms hardware-compensated audio-visual sync, single-frame attack tracking, and character note impulses", () => {
    // 1. Hardware DAC timestamp compensation (48ms pipeline ahead of speakers)
    const mockDacCtx = {
      currentTime: 10.048,
      baseLatency: 0.012,
      outputLatency: 0.036,
      getOutputTimestamp: () => ({
        contextTime: 10.0,
        performanceTime: 5000.0,
      }),
    } as unknown as AudioContext;

    const dacResolved = resolveAudiblePlaybackTimeSec({
      ctx: mockDacCtx,
      playbackStartCtxTime: 8.0,
      frameNowMs: 5008.0, // 8ms into display frame
      durationSec: 30,
      avOffsetMs: 0,
    });
    expect(dacResolved.dacLocked).toBe(true);
    expect(dacResolved.audibleTimeSec).toBeCloseTo(2.008, 3);
    expect(dacResolved.compensatedLatencyMs).toBeCloseTo(48, 0);
    expect(dacResolved.effectiveSkewMs).toBeLessThan(50);

    // Fallback path without getOutputTimestamp still subtracts baseLatency + outputLatency
    const mockFallbackCtx = {
      currentTime: 10.04,
      baseLatency: 0.01,
      outputLatency: 0.03,
    } as unknown as AudioContext;
    const fallbackResolved = resolveAudiblePlaybackTimeSec({
      ctx: mockFallbackCtx,
      playbackStartCtxTime: 8.0,
      frameNowMs: 5008.0,
      durationSec: 30,
      avOffsetMs: 10,
    });
    expect(fallbackResolved.dacLocked).toBe(false);
    expect(fallbackResolved.audibleTimeSec).toBeCloseTo(2.01, 3);
    expect(fallbackResolved.effectiveSkewMs).toBeLessThan(50);

    // 2. FastAttackEnvelopeTracker reaches >85% of transient step within a single 16.6ms frame
    const tracker = new FastAttackEnvelopeTracker();
    tracker.update(
      { bass: 0.05, mid: 0.05, treble: 0.05, rms: 0.05, peak: 0.05 },
      1000
    );
    const hit = tracker.update(
      { bass: 0.95, mid: 0.88, treble: 0.72, rms: 0.9, peak: 0.96 },
      1016.6
    );
    expect(hit.bands.bass).toBeGreaterThan(0.84);
    expect(hit.onsetFlux).toBeGreaterThan(0.5);

    // 3. Per-character note impulses peak at exact written note onset
    const preset = SCENARIO_PRESETS[0];
    const score = generateOrchestratedScore({
      title: "Sync Impulse Test",
      psychometrics: preset.psychometrics,
      styleId: preset.styleId,
      actors: preset.actors.slice(0, 2),
      keyRoot: "D",
      timeSignature: "4/4",
      barCount: 4,
    });
    const firstStave = score.staves[0];
    const firstNote = firstStave.measures[0].notes[0];
    const noteTimeSec = (firstNote.startBeat * 60) / score.tempo;
    const impulses = computeActiveCharacterImpulses(score, noteTimeSec + 0.004);
    expect(impulses[firstStave.actorId].attack).toBeGreaterThan(0.45);
    expect(impulses[firstStave.actorId].sustain).toBeGreaterThan(0.35);
  });

  it("sanitizes Hamlet Act I Scene 5 tragic lyrics and strips multi-voice vocal blocks cleanly during Lyria 3 recovery", () => {
    const preset = SCENARIO_PRESETS[0];
    const scene5 = preset.scenes.find((s) => s.id === "hamlet-1-5")!;
    expect(scene5).toBeDefined();

    const rawScene5Text = scene5.dialogueLines
      .map((l) => `${l.speaker.toUpperCase()}\n${l.text}`)
      .join("\n\n");

    const multiVoiceActors: ActorConfig[] = preset.actors
      .slice(0, 2)
      .map((a, idx) => ({
        ...a,
        vocalProfile: buildDefaultVocalProfileForMode(
          idx === 0 ? "dramatic_recitative" : "art_song",
          idx === 0 ? "baritone" : "tenor"
        ),
      }));

    const score = generateOrchestratedScore({
      title: `${preset.title} — ${scene5.act}, ${scene5.sceneNumber}: ${scene5.title}`,
      psychometrics: scene5.psychometrics ?? preset.psychometrics,
      styleId: scene5.styleId ?? preset.styleId,
      actors: multiVoiceActors,
      keyRoot: scene5.keyRoot ?? "D",
      timeSignature: scene5.timeSignature ?? "4/4",
      barCount: 8,
      singText: true,
      lyricText: rawScene5Text,
      stagingContext: {
        playIntro: preset.playIntro,
        playSetting: preset.playSetting,
        sceneLabel: `${scene5.act}, ${scene5.sceneNumber} — ${scene5.title}`,
        sceneIntro: scene5.intro,
        sceneSetting: scene5.setting,
        stageDirections: scene5.stageDirections,
        dialogueLines: scene5.dialogueLines,
      },
    });

    const compiled = compileLyriaOrchestrationPrompt(score, {
      model: "lyria-3-pro-preview",
    });

    // Stage directions in atmosphere line must not leak actor names ("Ghost" or "Hamlet")
    const atmosphereLine =
      compiled
        .split("\n")
        .find((line) => line.startsWith("Evoke the cinematic atmosphere of:")) ??
      "";
    expect(atmosphereLine.toLowerCase()).not.toContain("hamlet");

    // Softening tragic vocabulary adapts Hamlet Act I Scene 5 trigger words cleanly
    const softened = softenTragicLyricsForAudioFilter(compiled);
    expect(softened.toLowerCase()).not.toContain("murder");
    expect(softened.toLowerCase()).not.toContain("revenge");
    expect(softened.toLowerCase()).not.toContain("tormenting flames");

    // Multi-voice vocal blocks MUST be completely stripped during pure instrumental fallback
    expect(compiled).toContain("Multi-voice vocal ensemble performance");
    const pureInstrumental = convertPromptToPureInstrumental(compiled);
    expect(pureInstrumental).not.toContain("Multi-voice vocal ensemble performance");
    expect(pureInstrumental).not.toContain("Lyrics:");
    expect(pureInstrumental).toContain("Purely instrumental acoustic recording");

    // Distilled fallback produces a clean compact acoustic master prompt preserving key and style
    const distilled = buildDistilledInstrumentalFallback(compiled);
    expect(distilled.length).toBeLessThan(700);
    expect(distilled).toContain("Key of ");
    expect(distilled).toContain("Purely instrumental");
  });

  it("scrubs all composer/artist/brand proper nouns across all 17 Lyria styles and compiles Macbeth Act II Scene 1 cleanly for multi-voice play staging", () => {
    const macbethPreset = SCENARIO_PRESETS.find((p) => p.id === "macbeth")!;
    expect(macbethPreset).toBeDefined();
    const daggerScene = macbethPreset.scenes.find((s) => s.id === "macbeth-2-1")!;
    expect(daggerScene).toBeDefined();

    // Macbeth Act II Scene 1 now includes authentic multi-character dialogue (Banquo + Macbeth)
    const distinctSpeakers = new Set(daggerScene.dialogueLines.map((l) => l.speaker));
    expect(distinctSpeakers.size).toBeGreaterThanOrEqual(2);
    expect(distinctSpeakers.has("Banquo")).toBe(true);
    expect(distinctSpeakers.has("Macbeth")).toBe(true);

    // Every one of the 17 orchestration styles must compile to a Lyria 3 prompt with ZERO protected artist/composer/brand names
    const forbiddenNames = [
      /\bWagner(?:ian)?\b/i,
      /\bBayreuth\b/i,
      /\bJ\.?\s*S\.?\s*Bach\b/i,
      /\bHaydn\b/i,
      /\bMozart\b/i,
      /\bPhilip\s+Glass\b/i,
      /\bSteve\s+Reich\b/i,
      /\bRadiohead\b/i,
      /\bSigur\s+Rós\b/i,
      /\bChopin\b/i,
      /\bSteinway\b/i,
      /\bGabrieli\b/i,
      /\bCopland\b/i,
      /\bArvo\s+Pärt\b/i,
      /\bMorton\s+Feldman\b/i,
      /\bLigeti\b/i,
      /\bAbbey\s+Road\b/i,
      /\bMusikverein\b/i,
      /\bMoog\b/i,
      /\bRainbow\s+Studio\b/i,
      /\bDolby\b/i,
    ];

    for (const style of ORCHESTRATION_STYLES) {
      const score = generateOrchestratedScore({
        title: `${macbethPreset.title} — ${daggerScene.act}, ${daggerScene.sceneNumber}: ${daggerScene.title}`,
        psychometrics: daggerScene.psychometrics ?? macbethPreset.psychometrics,
        styleId: style.id,
        actors: macbethPreset.actors,
        keyRoot: daggerScene.keyRoot ?? "C",
        timeSignature: daggerScene.timeSignature ?? "4/4",
        barCount: 8,
        singText: true,
        lyricText: daggerScene.dialogueLines
          .map((l) => `${l.speaker.toUpperCase()}\n${l.text}`)
          .join("\n\n"),
        stagingContext: {
          playIntro: macbethPreset.playIntro,
          playSetting: macbethPreset.playSetting,
          sceneLabel: `${daggerScene.act}, ${daggerScene.sceneNumber} — ${daggerScene.title}`,
          sceneIntro: daggerScene.intro,
          sceneSetting: daggerScene.setting,
          stageDirections: daggerScene.stageDirections,
          dialogueLines: daggerScene.dialogueLines,
        },
      });

      const stagedUnderscorePrompt = compileLyriaOrchestrationPrompt(score, {
        model: "lyria-3-pro-preview",
        forceInstrumental: true,
      });

      // forceInstrumental strips sung lyrics so multi-voice TTS actors perform cleanly over the ensemble
      expect(stagedUnderscorePrompt).not.toContain("Lyrics:");
      expect(stagedUnderscorePrompt).toContain("Purely instrumental");
      expect(stagedUnderscorePrompt).toContain("zero vocals");
      for (const rx of forbiddenNames) {
        expect(stagedUnderscorePrompt).not.toMatch(rx);
      }
    }

    // Ultra-safe emergency fallback extracts key/BPM/meter cleanly even from arbitrary custom prompts
    const scrubbed = stripProtectedNamesForLyria(
      "Wagnerian Bayreuth recording in the style of Radiohead and Philip Glass."
    );
    expect(scrubbed).not.toMatch(/Wagnerian|Bayreuth|Radiohead|Philip Glass/i);

    const emergency = buildUltraSafeConcertFallback(
      "Key of C minor, 74 BPM in 4/4 time, custom director text."
    );
    expect(emergency).toContain("Key of C minor, 74 BPM in 4/4 time.");
    expect(emergency).toContain("Purely instrumental");
  });

  it("classifies Safari Load failed faults and exports structured JSON/Markdown audit dossiers for 4 singing voices", () => {
    const loadFailed = classifyGenerationError(new TypeError("Load failed"));
    expect(loadFailed.category).toBe("network_load_failed");
    expect(loadFailed.diagnosticHint).toContain("WebKit/Safari");

    const safetyErr = classifyGenerationError(
      new Error("Lyria 3 completed without returning audio data.")
    );
    expect(safetyErr.category).toBe("safety_or_recitation");

    const sampleRecords: GenerationAuditRecord[] = [
      {
        id: "gen_test_4sing_ok",
        startedAtIso: "2026-12-13T17:00:00.000Z",
        completedAtIso: "2026-12-13T17:00:42.000Z",
        durationMs: 42000,
        source: "conductor",
        status: "succeeded",
        scope: "music",
        engine: "exact-score-audio",
        sceneTitle: "Act II, Scene 1 — The Vision of the Dagger",
        playTitle: "Macbeth",
        styleName: "Chamber Romanticism",
        styleId: "chamber_romantic",
        tempoBpm: 76,
        totalBars: 16,
        singLyrics: true,
        singingVoiceCount: 4,
        spokenVoiceCount: 0,
        cast: [
          { name: "Macbeth", vocalMode: "operatic", vocalFach: "tenor", isSinging: true },
          { name: "Lady Macbeth", vocalMode: "art_song", vocalFach: "soprano", isSinging: true },
          { name: "Banquo", vocalMode: "dramatic_recitative", vocalFach: "bass", isSinging: true },
          { name: "Fleance", vocalMode: "chamber_choir", vocalFach: "alto", isSinging: true },
        ],
        requestPayloadBytes: 9400,
        compiledPrompt: "Exact Score Multi-Stave Composition · 4 singing roles",
        promptCharacterCount: 53,
        composeJobId: "job-compose-4v",
        musicOutputBytes: 4200000,
        musicDurationSec: 50.5,
        staveCount: 4,
        notices: [],
        stages: [
          { atMs: 0, label: "Queued /api/score/compose", status: "info" },
          { atMs: 42000, label: "Rendered exact-score WAV", status: "ok" },
        ],
      },
      {
        id: "gen_test_4sing_fail",
        startedAtIso: "2026-12-13T16:50:00.000Z",
        completedAtIso: "2026-12-13T16:50:31.000Z",
        durationMs: 31000,
        source: "conductor",
        status: "failed",
        scope: "music",
        engine: "exact-score-audio",
        sceneTitle: "Act II, Scene 1 — The Vision of the Dagger",
        playTitle: "Macbeth",
        styleName: "Chamber Romanticism",
        styleId: "chamber_romantic",
        tempoBpm: 76,
        totalBars: 16,
        singLyrics: true,
        singingVoiceCount: 4,
        spokenVoiceCount: 0,
        cast: [
          { name: "Macbeth", vocalMode: "operatic", vocalFach: "tenor", isSinging: true },
          { name: "Lady Macbeth", vocalMode: "art_song", vocalFach: "soprano", isSinging: true },
          { name: "Banquo", vocalMode: "dramatic_recitative", vocalFach: "bass", isSinging: true },
          { name: "Fleance", vocalMode: "chamber_choir", vocalFach: "alto", isSinging: true },
        ],
        requestPayloadBytes: 9400,
        compiledPrompt: "Exact Score Multi-Stave Composition · 4 singing roles",
        promptCharacterCount: 53,
        notices: [],
        stages: [{ atMs: 31000, label: "Failed: Load failed", status: "error" }],
        errorMessage: "Load failed",
        errorCategory: "network_load_failed",
        diagnosticHint: loadFailed.diagnosticHint,
      },
    ];

    const analytics = computeAuditAnalytics(sampleRecords);
    expect(analytics.totalRuns).toBe(2);
    expect(analytics.succeededRuns).toBe(1);
    expect(analytics.failedRuns).toBe(1);
    expect(analytics.multiSingingVoiceRuns).toBe(2);
    expect(analytics.multiSingingSuccessRatePct).toBe(50);
    expect(analytics.categoryBreakdown.network_load_failed).toBe(1);

    const jsonExport = JSON.parse(exportAuditRecordsAsJson(sampleRecords));
    expect(jsonExport.analytics.totalRuns).toBe(2);
    expect(jsonExport.records).toHaveLength(2);

    const mdExport = exportAuditRecordsAsMarkdown(sampleRecords);
    expect(mdExport).toContain("# Generation Forensic Audit & Diagnostic Report");
    expect(mdExport).toContain("4 sing / 0 spoken");
    expect(mdExport).toContain("network_load_failed");
    expect(mdExport).toContain("job-compose-4v");
  });

  it("prioritizes edited rawText over stale staging dialogueLines in extractPerformanceLibretto while preserving matching metadata", () => {
    const libretto = extractPerformanceLibretto({
      rawText: [
        "[Thunder over the battlements]",
        "GHOST (hollow): Remember me when the bells toll.",
        "HAMLET: I swear upon my father's sword.",
        "HORATIO: My lord, what vision speaks to you?",
        "MARCELLUS: Look how it stalks away!",
      ].join("\n"),
      staging: {
        sceneLabel: "Act I, Scene 5",
        sceneIntro: "Preset intro",
        sceneSetting: "Battlements",
        stageDirections: ["Wind howls"],
        dialogueLines: [
          {
            id: "old-1",
            speaker: "Ghost",
            cueDirection: "spectral",
            tone: "haunting",
            pace: "largo",
            text: "Remember me when the bells toll.",
          },
          {
            id: "old-2",
            speaker: "StaleCharacter",
            cueDirection: "",
            text: "This stale line was replaced by the user.",
          },
        ],
      },
    });

    expect(libretto.spokenLines).toHaveLength(4);
    expect(libretto.distinctSpeakers).toEqual([
      "Ghost",
      "Hamlet",
      "Horatio",
      "Marcellus",
    ]);
    expect(libretto.spokenLines[0].tone).toBe("haunting");
    expect(libretto.spokenLines[0].pace).toBe("largo");
    expect(libretto.pureSpokenText).not.toContain("stale line");
    expect(libretto.pureSpokenText).toContain("I swear upon my father's sword.");
    expect(libretto.stageDirections).toContain("Wind howls");
    expect(libretto.stageDirections).toContain("Thunder over the battlements");
  });

  it("parses multi-actor scripts with wrapped speeches, mixed-case speakers, and Shakespearean folio periods without losing speaker attribution", () => {
    const parsed = parseRawPlayText(
      [
        "ACT II, SCENE 1: Courtyard of Inverness",
        "MACBETH: Is this a dagger which I see before me,",
        "The handle toward my hand? Come, let me clutch thee.",
        "",
        "LADY MACBETH. My hands are of your colour, yet I shame to wear a heart so white.",
        "banquo (guarded): Who's there? Give me my sword.",
        "FLEANCE",
        "The moon is down; I have not heard the clock.",
      ].join("\n")
    );

    expect(parsed.scenes).toHaveLength(1);
    const lines = parsed.scenes[0].dialogueLines;
    expect(lines).toHaveLength(4);
    expect(lines.map((l) => l.speaker)).toEqual([
      "Macbeth",
      "Lady Macbeth",
      "Banquo",
      "Fleance",
    ]);
    expect(lines[0].text).toContain("Is this a dagger");
    expect(lines[0].text).toContain("Come, let me clutch thee.");
    expect(lines[1].text).toContain("wear a heart so white.");
    expect(lines[2].cueDirection).toBe("guarded");
    expect(lines[3].text).toContain("The moon is down");

    // Verify honorific-distinct characters never collapse onto the same actor/voice
    const cast: ActorConfig[] = [
      {
        id: "m1",
        name: "Macbeth",
        role: "Protagonist",
        disc: { D: 0.8, I: 0.4, S: 0.3, C: 0.5 },
        instrumentId: "french_horn",
        voiceName: "Orus",
      },
      {
        id: "m2",
        name: "Lady Macbeth",
        role: "Instigator",
        disc: { D: 0.9, I: 0.6, S: 0.2, C: 0.7 },
        instrumentId: "violin",
        voiceName: "Kore",
      },
    ];
    expect(normalizeCharacterName("Macbeth")).not.toBe(
      normalizeCharacterName("Lady Macbeth")
    );
    expect(findMatchingActor(cast, "Macbeth")?.voiceName).toBe("Orus");
    expect(findMatchingActor(cast, "Lady Macbeth")?.voiceName).toBe("Kore");
  });

  it("enables Lyria 3 singing from per-actor vocal roles without requiring the global singText checkbox and supports Dutch and German vocal directives", () => {
    const langIds = PERFORMANCE_LANGUAGES.map((l) => l.id);
    expect(langIds).toContain("en");
    expect(langIds).toContain("nl");
    expect(langIds).toContain("de");
    expect(getPerformanceLanguageSpec("nl").label).toContain("Dutch");
    expect(getPerformanceLanguageSpec("de").label).toContain("German");
    expect(getPerformanceLanguageSpec("unknown").id).toBe("en");

    const actorsWithExplicitSinger: ActorConfig[] = [
      {
        id: "singer-1",
        name: "Macbeth",
        role: "Protagonist",
        disc: { D: 0.8, I: 0.4, S: 0.3, C: 0.6 },
        instrumentId: "cello",
        vocalProfile: buildDefaultVocalProfileForMode("operatic", "baritone"),
      },
      {
        id: "spoken-2",
        name: "Lady Macbeth",
        role: "Instigator",
        disc: { D: 0.85, I: 0.55, S: 0.25, C: 0.7 },
        instrumentId: "violin",
        vocalProfile: buildDefaultVocalProfileForMode("spoken", "soprano"),
      },
    ];

    const score = generateOrchestratedScore({
      title: "Macbeth Act II",
      psychometrics: SCENARIO_PRESETS[0].psychometrics,
      styleId: "chamber_classical",
      actors: actorsWithExplicitSinger,
      keyRoot: "D",
      timeSignature: "4/4",
      barCount: 8,
      singText: false,
      lyricText: "MACBETH: Is this a dagger which I see before me?",
    });

    const dutchPrompt = compileLyriaOrchestrationPrompt(score, {
      language: "nl",
    });
    expect(dutchPrompt).not.toContain("Purely instrumental, no vocals");
    expect(dutchPrompt).toContain("Vocal soloist direction:");
    expect(dutchPrompt).toContain("Lyrics:");
    expect(dutchPrompt).toContain("Vocal performance language:");
    expect(dutchPrompt).toContain("Dutch (Nederlands)");

    const germanPrompt = compileLyriaOrchestrationPrompt(score, {
      language: "de",
    });
    expect(germanPrompt).toContain("Vocal performance language:");
    expect(germanPrompt).toContain("German (Deutsch)");

    const instrumentalOverridePrompt = compileLyriaOrchestrationPrompt(score, {
      language: "de",
      forceInstrumental: true,
    });
    expect(instrumentalOverridePrompt).toContain("Purely instrumental");
    expect(instrumentalOverridePrompt).not.toContain(
      "Vocal performance language:"
    );
  });

  it("delivers idiom-faithful harmony systems, genre ensemble auto-adaptation, swing timing, idiom-pure Lyria prompts, and distinct Node WAV telemetry across genres", () => {
    const basePsych = SCENARIO_PRESETS[0].psychometrics;
    const baseActors = SCENARIO_PRESETS[0].actors;

    // 1. All 6 harmony systems produce distinct, idiom-accurate chord vocabularies
    const systems: HarmonySystem[] = [
      "romantic_neoriemannian",
      "jazz_extended",
      "baroque_functional",
      "impressionist_planing",
      "modal_drone",
      "dark_kinetic",
    ];
    for (const sys of systems) {
      const st = ORCHESTRATION_STYLES.find((o) => o.harmonySystem === sys);
      expect(st).toBeDefined();
      const prog = buildGenreAwareProgression({
        style: st!,
        rootPc: 2,
        initialQuality: "minor",
        dominantRegister: "Symbolic",
        barCount: 8,
        preferFlat: true,
        calculusAuthority: 0.5,
      });
      expect(prog).toHaveLength(8);
    }
    const jazzStyle = ORCHESTRATION_STYLES.find((o) => o.id === "jazz_noir")!;
    const jazzProg = buildGenreAwareProgression({
      style: jazzStyle,
      rootPc: 2,
      initialQuality: "minor",
      dominantRegister: "Symbolic",
      barCount: 8,
      preferFlat: true,
      calculusAuthority: 0.5,
    });
    expect(jazzProg.some((c) => /7|9|alt|ø/.test(c.symbol))).toBe(true);

    const impStyle = ORCHESTRATION_STYLES.find(
      (o) => o.harmonySystem === "impressionist_planing"
    )!;
    const impProg = buildGenreAwareProgression({
      style: impStyle,
      rootPc: 2,
      initialQuality: "major",
      dominantRegister: "Imaginary",
      barCount: 8,
      preferFlat: false,
      calculusAuthority: 0.5,
    });
    expect(impProg.some((c) => /maj9|#11|9/.test(c.symbol))).toBe(true);

    const modalStyle = ORCHESTRATION_STYLES.find(
      (o) => o.harmonySystem === "modal_drone"
    )!;
    const modalProg = buildGenreAwareProgression({
      style: modalStyle,
      rootPc: 2,
      initialQuality: "minor",
      dominantRegister: "Symbolic",
      barCount: 8,
      preferFlat: false,
      calculusAuthority: 0.5,
    });
    expect(modalProg.some((c) => /sus2|add9|5/.test(c.symbol))).toBe(true);

    // 2. applyGenreEnsembleToActors maps native instruments & activates SATB choir on sacred_choral
    const jazzCast = applyGenreEnsembleToActors(baseActors, "jazz_noir").actors;
    expect(jazzCast[0].instrumentId).toBe("tenor_saxophone");
    expect(jazzCast[1].instrumentId).toBe("upright_bass_pizz");

    const choirCast = applyGenreEnsembleToActors(
      baseActors,
      "sacred_choral"
    ).actors;
    expect(choirCast[0].instrumentId).toBe("pipe_organ");
    expect(choirCast.some((a) => a.vocalProfile?.mode === "chamber_choir")).toBe(
      true
    );

    // 3. Real swing beat calculation shifts off-beat eighths cleanly when swingRatio > 0
    expect(computeSwungBeatTime(0, 0.28)).toBe(0);
    expect(computeSwungBeatTime(0.5, 0)).toBe(0.5);
    expect(computeSwungBeatTime(0.5, 0.28)).toBeCloseTo(0.64, 4);
    expect(computeSwungBeatTime(1.5, 0.28)).toBeCloseTo(1.64, 4);

    // 4. Idiom-pure Lyria prompts never inject "theatrical orchestral piece" into Jazz or Electronic genres
    const jazzScore = generateOrchestratedScore({
      title: "Midnight Jazz Study",
      psychometrics: basePsych,
      styleId: "jazz_noir",
      actors: jazzCast,
      keyRoot: "D",
      timeSignature: "4/4",
      barCount: 8,
      calculusAuthority: 0.5,
    });
    const jazzLyria = compileLyriaOrchestrationPrompt(jazzScore);
    expect(jazzLyria.toLowerCase()).not.toContain("theatrical orchestral piece");
    expect(jazzLyria.toLowerCase()).toContain("jazz");
    expect(jazzLyria.toLowerCase()).toContain("swing");

    const synthCast = applyGenreEnsembleToActors(
      baseActors,
      "dark_synth_pulse"
    ).actors;
    const synthScore = generateOrchestratedScore({
      title: "Analog Pulse Study",
      psychometrics: basePsych,
      styleId: "dark_synth_pulse",
      actors: synthCast,
      keyRoot: "D",
      timeSignature: "4/4",
      barCount: 8,
      calculusAuthority: 0.5,
    });
    const synthLyria = compileLyriaOrchestrationPrompt(synthScore);
    expect(synthLyria.toLowerCase()).not.toContain("theatrical orchestral piece");
    expect(synthLyria.toLowerCase()).toContain("electronic");

    // 5. Pure-TS Node WAV renderer + Agent 1 acoustic telemetry produce valid non-silent stereo WAVs
    const coolCast = applyGenreEnsembleToActors(
      baseActors,
      "cool_quartet"
    ).actors;
    const coolScore = generateOrchestratedScore({
      title: "Cool Quartet Dry Study",
      psychometrics: basePsych,
      styleId: "cool_quartet",
      actors: coolCast,
      keyRoot: "F",
      timeSignature: "4/4",
      barCount: 4,
      calculusAuthority: 0.5,
    });
    const sacredScore = generateOrchestratedScore({
      title: "Cathedral Choir Vault Study",
      psychometrics: basePsych,
      styleId: "sacred_choral",
      actors: choirCast,
      keyRoot: "D",
      timeSignature: "4/4",
      barCount: 4,
      calculusAuthority: 0.5,
    });

    const coolWav = renderScoreToNodeWav(coolScore, { maxBars: 4 });
    const sacredWav = renderScoreToNodeWav(sacredScore, { maxBars: 4 });
    const coolTel = analyzeWavBytesTelemetry(coolWav.wavBytes);
    const sacredTel = analyzeWavBytesTelemetry(sacredWav.wavBytes);

    expect(coolTel.durationSec).toBeGreaterThan(2);
    expect(coolTel.rmsDb).toBeGreaterThan(-32);
    expect(sacredTel.rmsDb).toBeGreaterThan(-32);
    expect(sacredTel.tailDecayRatio).toBeGreaterThan(coolTel.tailDecayRatio);
  });
});


