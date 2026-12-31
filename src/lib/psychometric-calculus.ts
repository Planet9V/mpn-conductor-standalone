import {
  extractPerformanceLibretto,
  type DialecticalInteraction,
  type DialogueCueSheet,
  type DialogueTurn,
  type PlayScene,
  type PlayStagingContext,
} from "./play-script-parser";
import {
  compileDialogueTempoMap,
  computeSyncQualityMetrics,
  type MeasureTiming,
  type SyncQualityMetrics,
} from "./dialogue-tempo-map";
import {
  computeBiasSusceptibilityScore,
  computeDarkTriadComposite,
  deriveDefaultBiases,
  deriveDefaultDarkTriad,
  deriveDefaultOceanFromDisc,
} from "./p57-dialectic";
import { stripProtectedNamesForLyria } from "./lyria-prompt-recovery";
import { BIBLE_SCENARIO_PRESETS } from "./bible-corpus";


export type {
  DialecticalInteraction,
  DialogueCueSheet,
  DialogueTurn,
  MeasureTiming,
  PlayScene,
  PlayStagingContext,
  SyncQualityMetrics,
};

export type InstrumentFamily =
  | "strings"
  | "woodwinds"
  | "brass"
  | "keyboard"
  | "percussion";

export type Articulation =
  | "legato"
  | "staccato"
  | "marcato"
  | "tenuto"
  | "pizzicato";

export type VocalStyle =
  | "art_song"
  | "operatic"
  | "chamber_choir"
  | "dramatic_recitative";

export type PerformanceLanguageId = "en" | "nl" | "de" | "fr" | "it" | "es";

export interface PerformanceLanguageSpec {
  id: PerformanceLanguageId;
  bcp47: string;
  label: string;
  nativeName: string;
  speechDirective: string;
  singingDirective: string;
}

export const PERFORMANCE_LANGUAGES: PerformanceLanguageSpec[] = [
  {
    id: "en",
    bcp47: "en-US",
    label: "English",
    nativeName: "English",
    speechDirective: "Clear theatrical English stage diction",
    singingDirective: "Sing all vocal lyrics in clear classical English diction",
  },
  {
    id: "nl",
    bcp47: "nl-NL",
    label: "Dutch (Nederlands)",
    nativeName: "Nederlands",
    speechDirective:
      "Native Dutch (Nederlands) classical stage actor speaking authentic Algemeen Nederlands with crisp theatrical diction",
    singingDirective:
      "Sing all vocal lyrics in authentic native Dutch (Nederlands) with clear classical vocal diction",
  },
  {
    id: "de",
    bcp47: "de-DE",
    label: "German (Deutsch)",
    nativeName: "Deutsch",
    speechDirective:
      "Native German (Deutsch) classical stage actor speaking authentic Bühnendeutsch with resonant theatrical diction",
    singingDirective:
      "Sing all vocal lyrics in authentic native German (Deutsch) with classical Kunstlied and operatic diction",
  },
  {
    id: "fr",
    bcp47: "fr-FR",
    label: "French (Français)",
    nativeName: "Français",
    speechDirective:
      "Native French (Français) classical theatrical actor with poised Comédie-Française diction",
    singingDirective:
      "Sing all vocal lyrics in authentic native French (Français) with classical mélodie diction",
  },
  {
    id: "it",
    bcp47: "it-IT",
    label: "Italian (Italiano)",
    nativeName: "Italiano",
    speechDirective:
      "Native Italian (Italiano) classical stage actor with lyrical theatrical diction",
    singingDirective:
      "Sing all vocal lyrics in authentic native Italian (Italiano) with bel canto operatic diction",
  },
  {
    id: "es",
    bcp47: "es-ES",
    label: "Spanish (Español)",
    nativeName: "Español",
    speechDirective:
      "Native Spanish (Español) classical stage actor with resonant theatrical diction",
    singingDirective:
      "Sing all vocal lyrics in authentic native Spanish (Español) with classical vocal diction",
  },
];

export function getPerformanceLanguageSpec(
  code?: string | null
): PerformanceLanguageSpec {
  return (
    PERFORMANCE_LANGUAGES.find((l) => l.id === code) ?? PERFORMANCE_LANGUAGES[0]
  );
}

export type VocalPerformanceMode = "spoken" | VocalStyle;

export type VocalFach =
  | "soprano"
  | "mezzo"
  | "alto"
  | "tenor"
  | "baritone"
  | "bass";

export type DramaticVoiceName =
  | "Charon"
  | "Kore"
  | "Fenrir"
  | "Zephyr"
  | "Puck"
  | "Aoede"
  | "Orus"
  | "Leda";

export type LacanianDiscourse = "Master" | "University" | "Hysteric" | "Analyst";

export type LacanianRegister = "Real" | "Symbolic" | "Imaginary";

export type EngravingTier =
  | "concert"
  | "symbolic"
  | "full"
  | "clean"
  | "ledger"
  | "conductor"
  | "forensic";

export type LyriaModelId = "lyria-3-pro-preview" | "lyria-3-clip-preview";

export type GenreCategory =
  | "Classical & Symphonic"
  | "Theatrical & Choral"
  | "Jazz & Noir"
  | "Folk & Acoustic"
  | "Electronic & Ambient"
  | "Art Rock & Avant-Garde"
  | "Contemporary & Art Rock";

export interface DISCProfile {
  D: number;
  I: number;
  S: number;
  C: number;
}

export interface OCEANProfile {
  O: number;
  C: number;
  E: number;
  A: number;
  N: number;
}

export interface DarkTriadProfile {
  machiavellianism: number;
  narcissism: number;
  psychopathy: number;
}

export interface CognitiveBiasProfile {
  authority: number;
  scarcity: number;
  confirmation: number;
  anchoring: number;
  optimism: number;
  sunkCost: number;
  affectHeuristic: number;
}

export interface RSIProfile {
  real: number;
  symbolic: number;
  imaginary: number;
}

export interface PsychometricState {
  trauma: number;
  entropy: number;
  stability: number;
  rsi: RSIProfile;
  disc: DISCProfile;
}

export interface ActorVocalProfile {
  mode: VocalPerformanceMode;
  fach: VocalFach;
  tuningCents: number;
  vibratoDepth: number;
  vibratoRateHz: number;
  timbreBrightness: number;
  breathiness: number;
  projectionGain: number;
  psychometricCoupling: number;
}

export type VocalProfile = ActorVocalProfile;

export type InstrumentTimbrePresetId =
  | "natural_concert"
  | "warm_velvet"
  | "bright_crystalline"
  | "dark_brooding"
  | "baroque_period"
  | "vintage_ribbon"
  | "analog_saturated"
  | "ethereal_shimmer";

export interface ActorTimbreConfig {
  preset: InstrumentTimbrePresetId;
  /** 0..1 spectral brightness tilt (0.5 = neutral patch default) */
  brightness: number;
  /** 0..1 body/filter resonance emphasis (0.5 = neutral) */
  resonance: number;
  /** 0.4..2.2 envelope attack multiplier (1.0 = neutral) */
  attackScale: number;
  /** -25..+25 cents micro-detune coloration (0 = neutral) */
  detuneCents: number;
}

export interface ActorConfig {
  id: string;
  name: string;
  role: string;
  disc: DISCProfile;
  ocean?: OCEANProfile;
  darkTriad?: DarkTriadProfile;
  biases?: CognitiveBiasProfile;
  discourse?: LacanianDiscourse;
  instrumentId: string;
  timbre?: ActorTimbreConfig;
  voiceName?: DramaticVoiceName;
  voicePersona?: string;
  vocalProfile?: ActorVocalProfile;
}

export interface InstrumentDef {
  id: string;
  name: string;
  shortName: string;
  family: InstrumentFamily;
  clef: "treble" | "bass";
  minMidi: number;
  maxMidi: number;
  gmProgram: number;
  pan: number;
  discAffinity: "D" | "I" | "S" | "C";
}

export type HarmonySystem =
  | "romantic_neoriemannian"
  | "jazz_extended"
  | "baroque_functional"
  | "impressionist_planing"
  | "modal_drone"
  | "dark_kinetic";

export type RhythmArchetype =
  | "symphonic_arc"
  | "chamber_polyphony"
  | "baroque_motoric"
  | "romantic_waltz"
  | "impressionist_ripple"
  | "opera_recitative"
  | "choral_cantus"
  | "brass_fanfare"
  | "minimalist_ostinato"
  | "post_rock_swell"
  | "jazz_noir_swing"
  | "cool_jazz_five"
  | "folk_lilt"
  | "ballad_barcarolle"
  | "spectral_stasis"
  | "electro_hybrid_pulse"
  | "analog_sixteenth_pulse"
  | "modal_plainchant";

export type StyleHallPreset =
  | "dry_studio"
  | "recital_salon"
  | "chamber_opera"
  | "symphonic_hall"
  | "cathedral_vault";

export interface OrchestrationStyle {
  id: string;
  name: string;
  subtitle: string;
  category: GenreCategory;
  genreCategory: GenreCategory;
  description: string;
  baseTempo: number;
  defaultTimeSignature: string;
  defaultArticulation: Articulation;
  preferredArticulation?: Articulation;
  swingRatio: number;
  reverbWet: number;
  hallPreset: StyleHallPreset;
  harmonySystem: HarmonySystem;
  rhythmArchetype: RhythmArchetype;
  rhythmProfile: string;
  harmonyFlavor: string;
  grooveDirective: string;
  lyriaCategoryPrefix: string;
  lyriaIdiom: string;
  defaultChoralEnsemble?: boolean;
  recommendedInstruments: string[];
}

export interface LacanianDiscourseSpec {
  id: LacanianDiscourse;
  code: string;
  matheme: string;
  agent: string;
  musicalLaw: string;
}

export interface ActorPsychometricDossier {
  actorId: string;
  actorName: string;
  disc: DISCProfile;
  ocean: OCEANProfile;
  darkTriad: DarkTriadProfile;
  darkTriadComposite: number;
  dominantDarkTriad: "Mach" | "Narc" | "Psyc" | null;
  biases: CognitiveBiasProfile;
  biasSusceptibility: number;
  dominantBias: { key: keyof CognitiveBiasProfile; name: string; glyph: string; score: number } | null;
  discourse: LacanianDiscourse;
  discourseSpec: LacanianDiscourseSpec;
  gruResetGate: number;
  gruUpdateGate: number;
}

export interface PsychometricAudioMod {
  filterCutoffScale: number;
  gritAmount: number;
  detuneCents: number;
  vibratoRateHz: number;
  vibratoDepthCents: number;
  attackScale: number;
  releaseScale: number;
  rubatoOffsetMs: number;
  reverbSendOffset: number;
  panBias: number;
  presenceGainScale: number;
}

export interface MeasureVocalMod {
  singingEnabled: boolean;
  mode: VocalPerformanceMode;
  fach: VocalFach;
  effectiveDetuneCents: number;
  effectiveVibratoDepth: number;
  effectiveVibratoRateHz: number;
  effectiveBrightness: number;
  effectiveBreathiness: number;
  effectiveProjectionGain: number;
}

export type PsychometricVocalMod = MeasureVocalMod;

export interface RealizedMeasureAudit {
  noteCount: number;
  restRatio: number;
  meanIntervalSemitones: number;
  maxLeapSemitones: number;
  dissonanceRatio: number;
  syncopationRatio: number;
  urlinieAnchored: boolean;
}

export interface MeasureCalculus {
  discourse: LacanianDiscourse;
  matheme: string;
  dominantRegister: LacanianRegister;
  calculusAuthority: number;
  localTrauma: number;
  localEntropy: number;
  localLyapunov: number;
  borromeanJ: number;
  gruResetGate: number;
  gruUpdateGate: number;
  gottmanPartner: string | null;
  gottmanInfluence: number;
  cuspAlpha: number;
  cuspBeta: number;
  cuspDiscriminant: number;
  isScansion: boolean;
  pointDeCapiton: boolean;
  schenkerianDegree: string;
  schenkerianDecoupled: boolean;
  dominantDarkTriad: "Mach" | "Narc" | "Psyc" | null;
  activeBias: string | null;
  biasGlyph: string | null;
  symbolicBadge: string;
  ledgerRow1: string;
  ledgerRow2: string;
  realizedAudit: RealizedMeasureAudit;
  audioMod: PsychometricAudioMod;
  vocalMod?: MeasureVocalMod;
}

export interface ScoreNote {
  midi: number;
  pitchName: string;
  step: string;
  accidental: "#" | "b" | null;
  octave: number;
  startBeat: number;
  durationBeats: number;
  velocity: number;
  articulation: Articulation;
}

export interface StaveMeasure {
  measureIndex: number;
  chordSymbol: string;
  operation: string;
  dynamic: string;
  lyricPhrase?: string;
  notes: ScoreNote[];
  calculus?: MeasureCalculus;
}

export interface ActorStave {
  actorId: string;
  actorName: string;
  role: string;
  instrument: InstrumentDef;
  timbre?: ActorTimbreConfig;
  voiceName?: DramaticVoiceName;
  vocalProfile?: ActorVocalProfile;
  psychometricDossier?: ActorPsychometricDossier;
  measures: StaveMeasure[];
}

export interface ChordEvent {
  measure: number;
  rootMidi: number;
  symbol: string;
  quality: "major" | "minor" | "diminished" | "augmented";
  operation: string;
  tones: number[];
}

export interface DialecticTelemetry {
  borromeanStabilityIndex: number;
  isingCouplingJ: number;
  couplingRegime: "ferromagnetic_blend" | "borromean_repulsion" | "transitional";
  groupDissonance: number;
  arrhythmia: number;
  dLambdaDt: number;
  momentumRegime: "smooth_flow" | "fracture_mfdcca";
  schenkerianDegree: string;
  schenkerianDecoupled: boolean;
  clinicalHealth: number;
  clinicalHealthLabel: string;
  seldonAlert: "NOMINAL" | "ALERT" | "CRISIS";
  seldonCrisisScore: number;
  meanDarkTriad: number;
  dominantBiases: Array<{ name: string; score: number }>;
  interactions: DialecticalInteraction[];
}

export interface LyricSegment {
  measureIndex: number;
  text: string;
  startRatio: number;
  endRatio: number;
}

export interface GeneratedScore {
  title: string;
  styleId: string;
  styleName: string;
  style: OrchestrationStyle;
  genreCategory: GenreCategory;
  keyRoot: string;
  mode: string;
  tempo: number;
  timeSignature: string;
  beatsPerMeasure: number;
  barCount: number;
  articulation: Articulation;
  dynamicMarking: string;
  dominantRegister: LacanianRegister;
  lyapunovExponent: number;
  calculusAuthority: number;
  singText: boolean;
  vocalStyle: VocalStyle;
  lyricText: string;
  lyricSegments: LyricSegment[];
  stagingContext?: PlayStagingContext | null;
  compositionSource: "algorithmic" | "ai-symbolic";
  psychometrics: PsychometricState;
  dialecticTelemetry: DialecticTelemetry;
  progression: ChordEvent[];
  staves: ActorStave[];
  measureTimings?: MeasureTiming[];
  cueSheet?: DialogueCueSheet | null;
  syncMetrics?: SyncQualityMetrics | null;
}

export interface AiComposedNotePayload {
  midi: number;
  startBeat: number;
  durationBeats: number;
  velocity: number;
}

export interface AiComposedMeasurePayload {
  measureIndex: number;
  lyricPhrase?: string;
  notes: AiComposedNotePayload[];
}

export interface AiComposedStavePayload {
  actorId: string;
  measures: AiComposedMeasurePayload[];
}

export interface CounterfactualDeltaSummary {
  actorId: string;
  totalMeasures: number;
  changedMeasures: number;
  pitchDivergencePct: number;
  meanDissonanceDelta: number;
  scansionCountA: number;
  scansionCountB: number;
  restRatioDelta: number;
  spectralTiltDeltaHz: number;
  detuneDeltaCents: number;
}

export interface ScenarioPreset {
  id: string;
  title: string;
  author: string;
  theme: string;
  playIntro: string;
  playSetting: string;
  excerpt: string;
  styleId: string;
  keyRoot: string;
  timeSignature: string;
  singText: boolean;
  vocalStyle: VocalStyle;
  psychometrics: PsychometricState;
  actors: ActorConfig[];
  scenes: PlayScene[];
}

// ============================================================================
// Constants: Instruments, Genres, Keys, Meters, Voices, Fach, Discourses
// ============================================================================

export const KEY_ROOTS = [
  "C",
  "Db",
  "D",
  "Eb",
  "E",
  "F",
  "F#",
  "G",
  "Ab",
  "A",
  "Bb",
  "B",
] as const;

export const TIME_SIGNATURES = [
  "4/4",
  "3/4",
  "6/8",
  "2/4",
  "5/4",
  "7/8",
  "12/8",
] as const;

export const INSTRUMENTS: InstrumentDef[] = [
  { id: "violin", name: "Solo Violin", shortName: "Vln.", family: "strings", clef: "treble", minMidi: 55, maxMidi: 96, gmProgram: 40, pan: -0.35, discAffinity: "I" },
  { id: "viola", name: "Viola", shortName: "Vla.", family: "strings", clef: "treble", minMidi: 48, maxMidi: 84, gmProgram: 41, pan: -0.18, discAffinity: "S" },
  { id: "cello", name: "Violoncello", shortName: "Vc.", family: "strings", clef: "bass", minMidi: 36, maxMidi: 72, gmProgram: 42, pan: 0.2, discAffinity: "C" },
  { id: "double_bass", name: "Double Bass", shortName: "Cb.", family: "strings", clef: "bass", minMidi: 28, maxMidi: 58, gmProgram: 43, pan: 0.35, discAffinity: "D" },
  { id: "flute", name: "Concert Flute", shortName: "Fl.", family: "woodwinds", clef: "treble", minMidi: 60, maxMidi: 96, gmProgram: 73, pan: -0.25, discAffinity: "I" },
  { id: "oboe", name: "Oboe", shortName: "Ob.", family: "woodwinds", clef: "treble", minMidi: 58, maxMidi: 91, gmProgram: 68, pan: -0.1, discAffinity: "C" },
  { id: "clarinet", name: "Clarinet in Bb", shortName: "Cl.", family: "woodwinds", clef: "treble", minMidi: 50, maxMidi: 89, gmProgram: 71, pan: 0.12, discAffinity: "S" },
  { id: "bassoon", name: "Bassoon", shortName: "Bsn.", family: "woodwinds", clef: "bass", minMidi: 34, maxMidi: 72, gmProgram: 70, pan: 0.24, discAffinity: "C" },
  { id: "tenor_saxophone", name: "Tenor Saxophone", shortName: "T.Sax", family: "woodwinds", clef: "treble", minMidi: 44, maxMidi: 78, gmProgram: 66, pan: 0.16, discAffinity: "I" },
  { id: "french_horn", name: "French Horn in F", shortName: "Hn.", family: "brass", clef: "bass", minMidi: 41, maxMidi: 77, gmProgram: 60, pan: -0.28, discAffinity: "D" },
  { id: "trumpet", name: "Trumpet in C", shortName: "Tpt.", family: "brass", clef: "treble", minMidi: 52, maxMidi: 84, gmProgram: 56, pan: 0.28, discAffinity: "D" },
  { id: "trombone", name: "Tenor Trombone", shortName: "Tbn.", family: "brass", clef: "bass", minMidi: 40, maxMidi: 72, gmProgram: 57, pan: 0.32, discAffinity: "D" },
  { id: "piano", name: "Concert Grand Piano", shortName: "Pno.", family: "keyboard", clef: "treble", minMidi: 36, maxMidi: 96, gmProgram: 0, pan: 0.0, discAffinity: "C" },
  { id: "harp", name: "Concert Harp", shortName: "Hp.", family: "strings", clef: "treble", minMidi: 40, maxMidi: 92, gmProgram: 46, pan: -0.4, discAffinity: "S" },
  { id: "timpani", name: "Concert Timpani", shortName: "Timp.", family: "percussion", clef: "bass", minMidi: 36, maxMidi: 55, gmProgram: 47, pan: 0.0, discAffinity: "D" },
  // 8 Native Genre-Authentic Instruments
  { id: "upright_bass_pizz", name: "Upright Pizzicato Bass", shortName: "U.Bs.", family: "strings", clef: "bass", minMidi: 28, maxMidi: 58, gmProgram: 32, pan: 0.22, discAffinity: "D" },
  { id: "muted_trumpet", name: "Muted Jazz Trumpet", shortName: "M.Tpt.", family: "brass", clef: "treble", minMidi: 54, maxMidi: 84, gmProgram: 59, pan: 0.26, discAffinity: "I" },
  { id: "jazz_brush_kit", name: "Jazz Brush & Ride Kit", shortName: "Brsh.", family: "percussion", clef: "bass", minMidi: 36, maxMidi: 68, gmProgram: 118, pan: -0.14, discAffinity: "S" },
  { id: "harpsichord", name: "Concert Harpsichord", shortName: "Hpd.", family: "keyboard", clef: "treble", minMidi: 41, maxMidi: 89, gmProgram: 6, pan: 0.08, discAffinity: "C" },
  { id: "pipe_organ", name: "Cathedral Pipe Organ", shortName: "Org.", family: "keyboard", clef: "bass", minMidi: 36, maxMidi: 84, gmProgram: 19, pan: 0.0, discAffinity: "S" },
  { id: "acoustic_guitar", name: "Acoustic Folk Guitar", shortName: "A.Gtr.", family: "strings", clef: "treble", minMidi: 40, maxMidi: 79, gmProgram: 25, pan: -0.22, discAffinity: "S" },
  { id: "analog_synth", name: "Analog Sub-Bass & Synth Pad", shortName: "Syn.", family: "keyboard", clef: "bass", minMidi: 28, maxMidi: 84, gmProgram: 81, pan: 0.04, discAffinity: "D" },
  { id: "ambient_electric_guitar", name: "Ambient Electric Guitar", shortName: "E.Gtr.", family: "strings", clef: "treble", minMidi: 45, maxMidi: 86, gmProgram: 27, pan: -0.3, discAffinity: "I" },
];

export const ORCHESTRATION_STYLES: OrchestrationStyle[] = [
  {
    id: "full_orchestra",
    name: "Symphonic Drama Orchestra",
    subtitle: "Late-Romantic full symphonic canvas",
    category: "Classical & Symphonic",
    genreCategory: "Classical & Symphonic",
    description: "Late-Romantic full symphonic canvas with deep string beds, noble horns, and dramatic brass swells.",
    baseTempo: 78,
    defaultTimeSignature: "4/4",
    defaultArticulation: "legato",
    swingRatio: 0,
    reverbWet: 0.36,
    hallPreset: "symphonic_hall",
    harmonySystem: "romantic_neoriemannian",
    rhythmArchetype: "symphonic_arc",
    rhythmProfile: "Broad symphonic phrases with dramatic timpani punctuation",
    harmonyFlavor: "Chromatic Romantic triads and expressive Neo-Riemannian mediants",
    grooveDirective: "Expansive concert-hall rubato with resolute downbeat arrivals",
    lyriaCategoryPrefix: "Compose a studio-quality late-Romantic symphonic orchestral recording in the idiom of",
    lyriaIdiom: "lush late-romantic symphonic orchestra recorded in a grand wooden concert hall with natural uncompressed dynamics, singing legato violins and cellos leading noble French horns, clearly articulated poignant solo oboe melody, and dramatic resonant concert timpani",
    recommendedInstruments: ["violin", "cello", "french_horn", "oboe", "timpani"],
  },
  {
    id: "chamber_drama",
    name: "Intimate Chamber Ensemble",
    subtitle: "Close-miked string & woodwind dialogue",
    category: "Classical & Symphonic",
    genreCategory: "Classical & Symphonic",
    description: "Close-miked string quartet and woodwind interplay built for psychological proximity.",
    baseTempo: 84,
    defaultTimeSignature: "4/4",
    defaultArticulation: "tenuto",
    swingRatio: 0,
    reverbWet: 0.24,
    hallPreset: "recital_salon",
    harmonySystem: "romantic_neoriemannian",
    rhythmArchetype: "chamber_polyphony",
    rhythmProfile: "Conversational polyphonic exchanges with crisp inner-voice phrasing",
    harmonyFlavor: "Transparent four-part counterpoint with poignant suspended resolutions",
    grooveDirective: "Breath-led chamber dialogue balancing delicate silence and taut urgency",
    lyriaCategoryPrefix: "Compose a studio-quality intimate acoustic chamber music recording in the idiom of",
    lyriaIdiom: "intimate classical chamber quartet with prominent lyrical woody solo Bb clarinet trading phrases immediately with close-miked solo violin, warm viola, and expressive cello in a dry timbered recital salon",
    recommendedInstruments: ["violin", "viola", "cello", "clarinet"],
  },
  {
    id: "baroque_chamber",
    name: "Baroque Counterpoint Consort",
    subtitle: "Harpsichord continuo, fugal polyphony & terraced dynamics",
    category: "Classical & Symphonic",
    genreCategory: "Classical & Symphonic",
    description: "Period Baroque consort driven by crisp harpsichord continuo, fugal string/oboe imitation, and terraced dynamics.",
    baseTempo: 104,
    defaultTimeSignature: "4/4",
    defaultArticulation: "staccato",
    swingRatio: 0,
    reverbWet: 0.22,
    hallPreset: "recital_salon",
    harmonySystem: "baroque_functional",
    rhythmArchetype: "baroque_motoric",
    rhythmProfile: "Motoric eighth-note harpsichord continuo pulse with imitative subject entries",
    harmonyFlavor: "Rigorous Baroque figured-bass counterpoint, circle-of-fifths sequences, and crisp authentic V7–i cadences",
    grooveDirective: "Crisp historically informed Baroque articulation with clear metric hierarchy and terraced dynamics",
    lyriaCategoryPrefix: "Compose a studio-quality historically informed Baroque chamber music recording in the idiom of",
    lyriaIdiom: "period Baroque chamber consort in a warm resonant wooden hall: prominent forward solo Baroque oboe trading imitative fugal subjects with gut-string solo violin over a crisp, driving concert harpsichord continuo and nimble baroque cello in strict minor-key counterpoint",
    recommendedInstruments: ["violin", "harpsichord", "oboe", "cello"],
  },
  {
    id: "chamber_romantic",
    name: "Chamber Romanticism",
    subtitle: "Poetic salon piano & solo strings",
    category: "Classical & Symphonic",
    genreCategory: "Classical & Symphonic",
    description: "Expressive piano-and-strings lyricism steeped in poetic 3/4 rubato and aching nineteenth-century harmonic color.",
    baseTempo: 74,
    defaultTimeSignature: "3/4",
    defaultArticulation: "legato",
    swingRatio: 0,
    reverbWet: 0.32,
    hallPreset: "recital_salon",
    harmonySystem: "romantic_neoriemannian",
    rhythmArchetype: "romantic_waltz",
    rhythmProfile: "Singing cantabile lines over undulating 3/4 arpeggiated grand piano accompaniment",
    harmonyFlavor: "Rich nineteenth-century Romantic chromaticism, Neapolitan inflections, and warm expressive ninths",
    grooveDirective: "Poetic Viennese salon rubato breathing smoothly across four-bar lyric arcs",
    lyriaCategoryPrefix: "Compose a studio-quality nineteenth-century Romantic chamber salon recording in the idiom of",
    lyriaIdiom: "poetic nineteenth-century Viennese recital salon recording featuring flowing 3/4 concert grand piano arpeggios, raw expressive solo violin and singing cello with natural bow-hair nuance, and warm viola inner harmonies in a resonant wood parlor",
    recommendedInstruments: ["piano", "cello", "violin", "viola"],
  },
  {
    id: "impressionist_color",
    name: "Impressionist Colorist",
    subtitle: "Luminous harp, flute & parallel modal planing",
    category: "Classical & Symphonic",
    genreCategory: "Classical & Symphonic",
    description: "Luminous harp arpeggios, airy flutes, and shimmering Debussian parallel modal harmonies.",
    baseTempo: 72,
    defaultTimeSignature: "6/8",
    defaultArticulation: "legato",
    swingRatio: 0,
    reverbWet: 0.44,
    hallPreset: "symphonic_hall",
    harmonySystem: "impressionist_planing",
    rhythmArchetype: "impressionist_ripple",
    rhythmProfile: "Fluid 6/8 compound-meter harp ripples and weightless cross-rhythmic woodwind washes",
    harmonyFlavor: "Whole-tone colorings, Lydian maj9 blooms, pentatonic reflections, and parallel planing chords",
    grooveDirective: "Suspended, luminous French impressionist phrasing with gentle aquatic ebb and flow",
    lyriaCategoryPrefix: "Compose a studio-quality French Impressionist tone poem recording in the idiom of",
    lyriaIdiom: "luminous French impressionist chamber ensemble in a sunlit concert hall with crystalline rippling concert harp glissandi, distinctly separated airy solo flute, lyrical woody clarinet, and delicate solo violin harmonics",
    recommendedInstruments: ["harp", "flute", "violin", "clarinet"],
  },
  {
    id: "grand_opera",
    name: "Grand Verismo Opera Pit",
    subtitle: "Theatrical pit supporting soaring voices",
    category: "Theatrical & Choral",
    genreCategory: "Theatrical & Choral",
    description: "Theatrical orchestra pit engineered to support soaring dramatic vocalists and impassioned recitative.",
    baseTempo: 80,
    defaultTimeSignature: "4/4",
    defaultArticulation: "marcato",
    swingRatio: 0,
    reverbWet: 0.3,
    hallPreset: "chamber_opera",
    harmonySystem: "romantic_neoriemannian",
    rhythmArchetype: "opera_recitative",
    rhythmProfile: "Sweeping operatic string swells alternating with taut dramatic recitative chords",
    harmonyFlavor: "High-stakes tragic minor progressions, Italianate sixths, and blazing diminished-seventh climaxes",
    grooveDirective: "Stage-responsive theatrical pacing leaving clear mid-band space for soaring dramatic voices",
    lyriaCategoryPrefix: "Compose a studio-quality Italianate grand opera house pit recording in the idiom of",
    lyriaIdiom: "dramatic Italianate verismo opera house orchestra pit (strictly NO pipe organ and NO cavernous cathedral reverb — controlled warm wooden theatre pit acoustics only): impassioned solo and section strings, noble French horns, articulate concert harp arpeggios, and taut theatrical timpani",
    recommendedInstruments: ["violin", "cello", "french_horn", "harp", "timpani"],
  },
  {
    id: "sacred_choral",
    name: "Cathedral Choral Litany",
    subtitle: "Cathedral pipe organ, modal polyphony & vaulted nave",
    category: "Theatrical & Choral",
    genreCategory: "Theatrical & Choral",
    description: "Reverent sacred modal polyphony anchored by cathedral pipe organ and cavernous stone-nave reverberation.",
    baseTempo: 60,
    defaultTimeSignature: "3/4",
    defaultArticulation: "tenuto",
    swingRatio: 0,
    reverbWet: 0.62,
    hallPreset: "cathedral_vault",
    harmonySystem: "modal_drone",
    rhythmArchetype: "choral_cantus",
    rhythmProfile: "Slow ceremonial half-note and dotted-half cantus firmus progressions with suspended resolutions",
    harmonyFlavor: "Austere Dorian and Aeolian sacred modal polyphony with glowing open-fifth cathedral consonances",
    grooveDirective: "Unrushed sacred breath phrasing enveloped in long vaulted stone cathedral decay",
    lyriaCategoryPrefix: "Compose a studio-quality sacred cathedral choral and pipe-organ recording in the idiom of",
    lyriaIdiom: "solemn stone cathedral liturgical recording with deeply cavernous 4-second vaulted stone-nave reverberation: austere Dorian and Aeolian mixed SATB choir with antiphonal breath pauses, deep resonant cathedral pipe organ pedal points, and clearly audible warmly bowed solo cello cantus firmus lines",
    defaultChoralEnsemble: true,
    recommendedInstruments: ["pipe_organ", "cello", "pipe_organ", "cello"],
  },
  {
    id: "brass_fanfare",
    name: "Ceremonial Brass & Timpani",
    subtitle: "Commanding royal brass choir & kettledrums",
    category: "Theatrical & Choral",
    genreCategory: "Theatrical & Choral",
    description: "Commanding royal brass choir and resonant kettledrums built for court edicts and crisis.",
    baseTempo: 96,
    defaultTimeSignature: "4/4",
    defaultArticulation: "marcato",
    swingRatio: 0,
    reverbWet: 0.42,
    hallPreset: "symphonic_hall",
    harmonySystem: "baroque_functional",
    rhythmArchetype: "brass_fanfare",
    rhythmProfile: "Dotted heraldic brass figures, declamatory fanfare calls, and resonant timpani punctuation",
    harmonyFlavor: "Open fourths, bold royal fifths, crisp functional dominants, and antiphonal brass chorale voicings",
    grooveDirective: "Commanding declamatory pulse with stark terraced dynamic contrast",
    lyriaCategoryPrefix: "Compose a studio-quality ceremonial royal brass ensemble recording in the idiom of",
    lyriaIdiom: "strictly Baroque ceremonial royal brass ensemble and kettledrums (NO cymbals, NO percussion other than timpani): gleaming trumpets in C, noble French horns, resonant tenor trombones in crisp open-fifth fanfare counterpoint with sharp resonant timpani punctuation",
    recommendedInstruments: ["trumpet", "french_horn", "trombone", "timpani"],
  },
  {
    id: "minimalist_pulse",
    name: "Kinetic Minimalist Pulse",
    subtitle: "Interlocking arpeggiated ostinato cells",
    category: "Art Rock & Avant-Garde",
    genreCategory: "Art Rock & Avant-Garde",
    description: "Interlocking arpeggiated ostinatos and gradual harmonic phase shifts in tight acoustic space.",
    baseTempo: 124,
    defaultTimeSignature: "4/4",
    defaultArticulation: "staccato",
    swingRatio: 0,
    reverbWet: 0.18,
    hallPreset: "dry_studio",
    harmonySystem: "modal_drone",
    rhythmArchetype: "minimalist_ostinato",
    rhythmProfile: "Relentless interlocking eighth and sixteenth arpeggiated ostinato cells",
    harmonyFlavor: "Hypnotic diatonic modal cycles evolving smoothly through additive bass shifts and sus2 cells",
    grooveDirective: "Precision clockwork motor with subtle accent displacement every four bars",
    lyriaCategoryPrefix: "Compose a studio-quality strict hypnotic contemporary American minimalist ensemble recording (zero classical melody or scherzo flourishes) in the idiom of",
    lyriaIdiom: "relentless clockwork minimalist chamber pulse in a dry close-miked studio: locked repetitive 16th-note interlocking piano arpeggio cells, crisp staccato pulsing violin and cello ostinatos, and rhythmic repeated clarinet motor patterns shifting gradually across static modal harmony",
    recommendedInstruments: ["piano", "violin", "cello", "clarinet"],
  },
  {
    id: "nordic_post_rock",
    name: "Atmospheric Chamber Art-Rock",
    subtitle: "Ambient electric guitar swells, piano & brooding cello",
    category: "Art Rock & Avant-Garde",
    genreCategory: "Art Rock & Avant-Garde",
    description: "Brooding slow-burn crescendos blending shimmering ambient electric guitar, cavernous piano, and bowed cello.",
    baseTempo: 84,
    defaultTimeSignature: "4/4",
    defaultArticulation: "tenuto",
    swingRatio: 0,
    reverbWet: 0.48,
    hallPreset: "symphonic_hall",
    harmonySystem: "modal_drone",
    rhythmArchetype: "post_rock_swell",
    rhythmProfile: "Expansive slow-burn delayed guitar arpeggios building from fragile whispers to cavernous swells",
    harmonyFlavor: "Suspended minor-ninth clouds, open add9 guitars, and dark Nordic modal pedal drones",
    grooveDirective: "Patient post-rock atmospheric arc with heavy emotional weight on bar transitions",
    lyriaCategoryPrefix: "Compose a studio-quality atmospheric chamber Nordic post-rock recording (NO drum kit, purely chamber strings, piano, bass, and guitar) in the idiom of",
    lyriaIdiom: "sparse atmospheric Nordic post-rock chamber quartet (NO orchestral string symphony, NO drum kit): foreground bright shimmering clean delayed electric guitar arpeggios, deep woody plucked upright bass foundation, cavernous felt grand piano chords, and lone brooding solo bowed cello swells",
    recommendedInstruments: ["ambient_electric_guitar", "piano", "cello", "upright_bass_pizz"],
  },
  {
    id: "jazz_noir",
    name: "Midnight Jazz Noir",
    subtitle: "Swung upright pizzicato bass, muted trumpet, sax & brushes",
    category: "Jazz & Noir",
    genreCategory: "Jazz & Noir",
    description: "Smoky late-night jazz quartet with swung walking upright bass, brushed ride cymbal, muted trumpet, and breathy tenor sax.",
    baseTempo: 78,
    defaultTimeSignature: "4/4",
    defaultArticulation: "legato",
    swingRatio: 0.28,
    reverbWet: 0.3,
    hallPreset: "recital_salon",
    harmonySystem: "jazz_extended",
    rhythmArchetype: "jazz_noir_swing",
    rhythmProfile: "Laid-back triplet-swung ride brushes, walking upright bass quarters, and sparse syncopated piano comping",
    harmonyFlavor: "Authentic jazz minor-major sevenths, iiø7–V7alt–im9 turnarounds, and smoky tritone substitutions",
    grooveDirective: "Deep after-hours jazz club swing feel with unhurried walking-bass pocket",
    lyriaCategoryPrefix: "Compose a studio-quality smoky late-night small-combo jazz quartet recording (zero orchestral strings) in the idiom of",
    lyriaIdiom: "sparse, raw midnight jazz noir quartet in a dim intimate wood-paneled late-night club: breathy subtone tenor saxophone lead lagging deliberately behind the beat with dark smoky phrasing, moody minor-ninth piano stabs, woody walking plucked upright bass, and crisp continuous swung wire-brush snare swirls with bronze ride cymbal",
    recommendedInstruments: ["tenor_saxophone", "upright_bass_pizz", "piano", "jazz_brush_kit", "muted_trumpet"],
  },
  {
    id: "cool_quartet",
    name: "Cool Chamber Jazz Quartet",
    subtitle: "5/4 West-Coast jazz swing, upright bass & brushes",
    category: "Jazz & Noir",
    genreCategory: "Jazz & Noir",
    description: "Dry, intellectual 5/4 modern cool jazz quartet with crisp swung ride brushes, walking upright bass, and contrapuntal horns.",
    baseTempo: 116,
    defaultTimeSignature: "5/4",
    defaultArticulation: "tenuto",
    swingRatio: 0.24,
    reverbWet: 0.18,
    hallPreset: "dry_studio",
    harmonySystem: "jazz_extended",
    rhythmArchetype: "cool_jazz_five",
    rhythmProfile: "Asymmetric 5/4 (3+2) swung studio groove with crisp ride cymbal pattern and interactive piano comping",
    harmonyFlavor: "Extended Dorian m9/13 voicings, quartal piano stacks, and sleek ii–V–I modal jazz progressions",
    grooveDirective: "Dry 1959 West-Coast studio cool jazz swing with nimble interactive conversation",
    lyriaCategoryPrefix: "Compose a studio-quality mid-century West-Coast cool jazz quartet recording in STRICT ASYMMETRICAL 5/4 METER (3+2 five-beat cycle throughout, NEVER 4/4, zero orchestral strings) in the idiom of",
    lyriaIdiom: "intimate mid-century wooden studio cool jazz quartet locked tightly in elastic asymmetrical 5/4 time (counted 1-2-3, 1-2): breathy subtly reed-textured tenor saxophone phrasing, crystalline quartal jazz piano vamp repeating the 5/4 ostinato, woody upright bass resonance, and elastic micro-timed brush-and-ride 5/4 swing",
    recommendedInstruments: ["tenor_saxophone", "piano", "upright_bass_pizz", "jazz_brush_kit", "clarinet"],
  },
  {
    id: "chamber_folk",
    name: "Acoustic Chamber Folk",
    subtitle: "Fingerpicked acoustic guitar, fiddle & cello drone",
    category: "Folk & Acoustic",
    genreCategory: "Folk & Acoustic",
    description: "Earthy wooden resonance pairing fingerpicked acoustic folk guitar, lyrical fiddle, open cello drone, and wooden flute.",
    baseTempo: 94,
    defaultTimeSignature: "3/4",
    defaultArticulation: "legato",
    swingRatio: 0.06,
    reverbWet: 0.24,
    hallPreset: "recital_salon",
    harmonySystem: "modal_drone",
    rhythmArchetype: "folk_lilt",
    rhythmProfile: "Lilting 3/4 acoustic guitar fingerpicking and strumming cadence over earthy open-fifth drones",
    harmonyFlavor: "Open modal fifths, warm Mixolydian and Dorian folk progressions, and resonant natural drones",
    grooveDirective: "Organic fireside acoustic storyteller pulse with intimate raw wood-body warmth",
    lyriaCategoryPrefix: "Compose a studio-quality intimate raw acoustic folk band recording (non-orchestral, dry wooden parlor room) in the idiom of",
    lyriaIdiom: "unvarnished close-miked acoustic chamber folk quartet in a dry timbered parlor (NO glossy studio polish): foreground breathy wooden folk flute trading phrases with rustic woody fiddle over crisp fingerpicked steel-string acoustic guitar in 3/4 lilt and earthy open-string cello drone",
    recommendedInstruments: ["acoustic_guitar", "violin", "cello", "flute"],
  },
  {
    id: "celtic_ballad",
    name: "Northern Modal Ballad",
    subtitle: "6/8 wooden flute, Celtic harp, acoustic guitar & drone",
    category: "Folk & Acoustic",
    genreCategory: "Folk & Acoustic",
    description: "Windswept northern coastal balladry carried by airy flute, rippling harp, fingerpicked acoustic guitar, and low drone.",
    baseTempo: 68,
    defaultTimeSignature: "6/8",
    defaultArticulation: "legato",
    swingRatio: 0.05,
    reverbWet: 0.34,
    hallPreset: "recital_salon",
    harmonySystem: "modal_drone",
    rhythmArchetype: "ballad_barcarolle",
    rhythmProfile: "Swaying 6/8 barcarolle harp and acoustic guitar arpeggios with ornamental flute grace notes",
    harmonyFlavor: "Aeolian and Dorian northern modal cadences anchored over deep tonic pedal drones",
    grooveDirective: "Windswept lyrical Celtic-Nordic acoustic balladry with unhurried melodic breathing",
    lyriaCategoryPrefix: "Compose a studio-quality acoustic Northern Celtic folk ballad recording (non-orchestral) in the idiom of",
    lyriaIdiom: "haunting acoustic Northern Celtic folk ballad in swaying 6/8 time anchored over a resonant sustained cello tonic pedal drone: breath-led ornamental wooden flute, crisp plucked rippling Celtic harp, and articulate fingerpicked acoustic guitar in a warm wooden salon",
    recommendedInstruments: ["flute", "harp", "acoustic_guitar", "cello"],
  },
  {
    id: "spectral_ambient",
    name: "Spectral Acoustic Ambient",
    subtitle: "Glacial analog synth pads, overtone clouds & vast space",
    category: "Electronic & Ambient",
    genreCategory: "Electronic & Ambient",
    description: "Slowly evolving warm analog harmonic pads, glacial bowed cello overtones, and crystalline accents suspended in vast space.",
    baseTempo: 56,
    defaultTimeSignature: "4/4",
    defaultArticulation: "legato",
    swingRatio: 0,
    reverbWet: 0.62,
    hallPreset: "cathedral_vault",
    harmonySystem: "impressionist_planing",
    rhythmArchetype: "spectral_stasis",
    rhythmProfile: "Glacial multi-bar sustained analog drone swells with sparse crystalline harp overtone bells",
    harmonyFlavor: "Shimmering sustained fifths, luminous maj9 overtone clouds, and floating spectral planing",
    grooveDirective: "Weightless meditative ambient stasis prioritizing timbral evolution over beat pulse",
    lyriaCategoryPrefix: "Compose a studio-quality ethereal ambient electronic-acoustic soundscape recording in the idiom of",
    lyriaIdiom: "continuous unbroken ethereal spectral ambient soundscape (zero mid-clip pauses or fade-outs) inside a vast reverberant cathedral space: overlapping sustained solo cello bow harmonics, breathy acoustic flute swells, crystalline plucked harp overtone bells, and a warm evolving analog synthesizer pad",
    recommendedInstruments: ["analog_synth", "cello", "harp", "flute"],
  },
  {
    id: "electro_acoustic",
    name: "Electro-Acoustic Soundstage",
    subtitle: "Analog sub-bass synth beds & tactile solo cello",
    category: "Electronic & Ambient",
    genreCategory: "Electronic & Ambient",
    description: "Hybrid modern cinema scoring weaving tactile solo strings and felt piano into pulsing warm analog synth beds.",
    baseTempo: 98,
    defaultTimeSignature: "4/4",
    defaultArticulation: "marcato",
    swingRatio: 0,
    reverbWet: 0.34,
    hallPreset: "chamber_opera",
    harmonySystem: "dark_kinetic",
    rhythmArchetype: "electro_hybrid_pulse",
    rhythmProfile: "Taut syncopated analog synth eighth-note pulse layered beneath soaring solo cello and piano",
    harmonyFlavor: "Dark cinematic minor progressions, Phrygian inflections, and deep analog sub-bass pedal tension",
    grooveDirective: "Precision modern hybrid electronic-acoustic momentum balancing analog pulse and human bow",
    lyriaCategoryPrefix: "Compose a studio-quality modern hybrid electro-acoustic electronic cinema track in the idiom of",
    lyriaIdiom: "modern hybrid electro-acoustic score in a dry controlled studio room (NO glossy orchestral ensemble sheen): raw close-miked solo bowed cello and solo violin transients and damped felt grand piano chords sitting sharply in front of a tight pulsing warm analog synth bassline",
    recommendedInstruments: ["analog_synth", "cello", "piano", "violin"],
  },
  {
    id: "dark_synth_pulse",
    name: "Nocturnal Analog Pulse",
    subtitle: "Driving 16th-note analog synth bass, dark pads & stark cuts",
    category: "Electronic & Ambient",
    genreCategory: "Electronic & Ambient",
    description: "Shadowy nocturnal electronic tension built on driving 16th-note analog synth basslines, dark resonant filters, and stark cuts.",
    baseTempo: 112,
    defaultTimeSignature: "4/4",
    defaultArticulation: "staccato",
    swingRatio: 0,
    reverbWet: 0.24,
    hallPreset: "dry_studio",
    harmonySystem: "dark_kinetic",
    rhythmArchetype: "analog_sixteenth_pulse",
    rhythmProfile: "Driving sixteenth-note nocturnal analog synth bass ostinato with sharp dramatic drop-outs",
    harmonyFlavor: "Phrygian-inflected dark minor harmony, ominous flat-II shifts, and tense tritone pivots",
    grooveDirective: "Relentless nocturnal analog synthesizer sequencer drive punctuated by stark silent caesuras",
    lyriaCategoryPrefix: "Compose a studio-quality bone-dry gated nocturnal analog electronic synthesizer recording (NO lush reverb tails, zero orchestra) in the idiom of",
    lyriaIdiom: "bone-dry tightly gated nocturnal analog synthesizer studio track: raw driving 16th-note Phrygian analog synth bass sequencer, crisp dry electronic percussion, dry foreground plucked electric guitar arpeggio, stark dead-silent structural caesuras, and zero lush ambient reverb tails",
    recommendedInstruments: ["analog_synth", "ambient_electric_guitar", "analog_synth", "ambient_electric_guitar"],
  },
  {
    id: "ancient_greek_dithyramb",
    name: "Ancient Greek Dithyramb & Tragedy",
    subtitle: "Aulos, kithara, strophe/antistrophe & modal ethos",
    category: "Theatrical & Choral",
    genreCategory: "Theatrical & Choral",
    description: "Reconstructed 5th-century BCE Greek tragic aesthetic utilizing modal ethos, unison chorus strophes, and double-reed aulos accompaniment.",
    baseTempo: 72,
    defaultTimeSignature: "4/4",
    defaultArticulation: "tenuto",
    swingRatio: 0,
    reverbWet: 0.35,
    hallPreset: "recital_salon",
    harmonySystem: "modal_drone",
    rhythmArchetype: "modal_plainchant",
    rhythmProfile: "Unmetered rhythmic declamation mirroring classical Greek poetic meters (iambic trimeter)",
    harmonyFlavor: "Ancient Dorian and Phrygian tetrachordal gravity centered on finalis without tertian thirds",
    grooveDirective: "Solemn choral strophe and antistrophe echoing across outdoor stone amphitheaters",
    lyriaCategoryPrefix: "Compose a historically informed ancient Greek tragic dithyramb recording in the idiom of",
    lyriaIdiom: "ancient Greek tragic dithyramb in an open-air stone amphitheater: unison male and female chorus chanting modal strophes accompanied by a piercing primitive double-reed aulos and plucked wooden kithara",
    recommendedInstruments: ["flute", "acoustic_guitar", "harp", "cello"],
  },
  {
    id: "gregorian_plainchant",
    name: "Gregorian Plainchant & Church Modes",
    subtitle: "Unaccompanied sacred plainchant, Dorian & Phrygian sanctity",
    category: "Theatrical & Choral",
    genreCategory: "Theatrical & Choral",
    description: "Monophonic liturgical plainchant and sacred hymnal setting anchored in authentic and plagal church modes (Dorian & Phrygian).",
    baseTempo: 60,
    defaultTimeSignature: "4/4",
    defaultArticulation: "legato",
    swingRatio: 0,
    reverbWet: 0.55,
    hallPreset: "cathedral_vault",
    harmonySystem: "modal_drone",
    rhythmArchetype: "modal_plainchant",
    rhythmProfile: "Unmetered fluid plainchant neumes following the natural cadence of Latin or vernacular scripture",
    harmonyFlavor: "Authentic and plagal church modes with haunting Phrygian half-step drops and contemplative Dorian gravity",
    grooveDirective: "Meditative monastic plainchant breathing freely within vaulted medieval cathedral acoustics",
    lyriaCategoryPrefix: "Compose a studio-quality sacred Gregorian plainchant choir recording in the idiom of",
    lyriaIdiom: "a cappella Gregorian plainchant monastic choir singing in unison inside a vast echoing stone cathedral vault: pure resonant unaccompanied tenor and bass voices floating in serene modal harmony without instrumental accompaniment",
    recommendedInstruments: ["pipe_organ", "cello", "harp", "flute"],
  },
  {
    id: "renaissance_polyphony",
    name: "Renaissance Sacred Polyphony",
    subtitle: "Palestrina-style 4-part unaccompanied vocal counterpoint & musica ficta",
    category: "Theatrical & Choral",
    genreCategory: "Theatrical & Choral",
    description: "Pristine Renaissance vocal counterpoint featuring independent voice leading, smooth suspension resolutions, and musica ficta cadence touches.",
    baseTempo: 76,
    defaultTimeSignature: "4/4",
    defaultArticulation: "legato",
    swingRatio: 0,
    reverbWet: 0.42,
    hallPreset: "cathedral_vault",
    harmonySystem: "modal_drone",
    rhythmArchetype: "chamber_polyphony",
    rhythmProfile: "Flowing imitative polyphonic counterpoint where each vocal voice enters at staggered intervals",
    harmonyFlavor: "Modal counterpoint with pristine consonant intervals and delicate suspended passing tones",
    grooveDirective: "Serene, weightless Renaissance choral architecture floating across resonant holy spaces",
    lyriaCategoryPrefix: "Compose a studio-quality Renaissance sacred polyphony choral recording in the idiom of",
    lyriaIdiom: "pristine Renaissance a cappella sacred polyphony choir in a cathedral: four independent vocal parts (soprano, alto, tenor, bass) weaving transparent imitative counterpoint with smooth suspension resolutions",
    recommendedInstruments: ["pipe_organ", "harpsichord", "cello", "violin"],
  },
  {
    id: "mozart_classical",
    name: "Mozartian Classical & Galant Style",
    subtitle: "Elegant periodic phrasing, harpsichord continuo & operatic recitative",
    category: "Classical & Symphonic",
    genreCategory: "Classical & Symphonic",
    description: "Enlightenment-era galant style featuring elegant periodic phrasing, bright string dialogue, harpsichord continuo, and operatic recitative/aria clarity.",
    baseTempo: 108,
    defaultTimeSignature: "4/4",
    defaultArticulation: "staccato",
    swingRatio: 0,
    reverbWet: 0.25,
    hallPreset: "recital_salon",
    harmonySystem: "baroque_functional",
    rhythmArchetype: "baroque_motoric",
    rhythmProfile: "Crisp antecedent-consequent periodic phrasing with sparkling violin countermelodies",
    harmonyFlavor: "Clean Classical tonic-dominant harmonic polarity, Alberti bass figures, and elegant cadence arrivals",
    grooveDirective: "Sparkling, buoyant Classical poise with effortless theatrical grace and wit",
    lyriaCategoryPrefix: "Compose a studio-quality 18th-century Classical Mozartian chamber orchestra recording in the idiom of",
    lyriaIdiom: "crisp 18th-century Classical period chamber orchestra in an elegant wood-paneled salon: bright articulating gut-string violins, sparkling concert harpsichord continuo, graceful classical oboe, and nimble cello playing elegant periodic phrases",
    recommendedInstruments: ["violin", "harpsichord", "oboe", "cello", "flute"],
  },
  {
    id: "modern_modal_revival",
    name: "Modernist Modal Revival",
    subtitle: "20th-century folk modes, Vaughan Williams & Stravinsky orchestral color",
    category: "Classical & Symphonic",
    genreCategory: "Classical & Symphonic",
    description: "20th-century modal revival fusing ancient Dorian/Phrygian church modes with modern impressionist orchestral coloring and rich parallel harmonies.",
    baseTempo: 88,
    defaultTimeSignature: "3/4",
    defaultArticulation: "tenuto",
    swingRatio: 0,
    reverbWet: 0.4,
    hallPreset: "symphonic_hall",
    harmonySystem: "modal_drone",
    rhythmArchetype: "symphonic_arc",
    rhythmProfile: "Lyrical shifting meters with expansive orchestral string and woodwind modal harmonies",
    harmonyFlavor: "Earthy modal folk harmonies, pentatonic and Dorian/Mixolydian modal parallelism, and rich scoring",
    grooveDirective: "Evocative English pastoral or modernist folk modal movement with glowing timber colors",
    lyriaCategoryPrefix: "Compose a studio-quality 20th-century modernist modal orchestral recording in the idiom of",
    lyriaIdiom: "20th-century modernist modal revival orchestral suite in a grand wood hall: lush open string chords playing ancient Dorian and Mixolydian folk modes, soaring expressive solo English horn, and shimmering harp",
    recommendedInstruments: ["violin", "viola", "cello", "oboe", "harp"],
  },
];

/**
 * Pure ensemble adaptation helper: assigns a musical genre's native recommendedInstruments
 * across the cast while preserving all actor identities, voices, and psychometric vectors.
 * For Cathedral Choral Litany (`defaultChoralEnsemble`), enables SATB Chamber Choir on the
 * lead stave if the actor was previously spoken-only.
 */
export function applyGenreEnsembleToActors(
  actors: ActorConfig[],
  styleId: string
): { actors: ActorConfig[]; appliedStyle: OrchestrationStyle | null } {
  const styleObj = ORCHESTRATION_STYLES.find((s) => s.id === styleId) ?? null;
  if (!styleObj || styleObj.recommendedInstruments.length === 0) {
    return { actors, appliedStyle: styleObj };
  }
  const updated = actors.map((actor, idx) => {
    const nextInst =
      styleObj.recommendedInstruments[
        idx % styleObj.recommendedInstruments.length
      ];
    const nextVocalProfile =
      styleObj.defaultChoralEnsemble &&
      idx === 0 &&
      (!actor.vocalProfile || actor.vocalProfile.mode === "spoken")
        ? buildDefaultVocalProfileForMode("chamber_choir", actor.vocalProfile?.fach ?? "mezzo")
        : actor.vocalProfile;
    return {
      ...actor,
      instrumentId: nextInst,
      ...(nextVocalProfile ? { vocalProfile: nextVocalProfile } : {}),
    };
  });
  return { actors: updated, appliedStyle: styleObj };
}

export const VOCAL_STYLES: Array<{
  id: VocalStyle;
  name: string;
  shortLabel: string;
  registerHint: string;
  description: string;
  promptCue: string;
}> = [
  {
    id: "art_song",
    name: "Art Song Soloist",
    shortLabel: "Art Song",
    registerHint: "Intimate recital voice",
    description: "Intimate conservatory recital lyricism with poetic phrasing and clear diction.",
    promptCue: "intimate classical art-song recital phrasing with poised legato and clear poetic diction",
  },
  {
    id: "operatic",
    name: "Operatic Dramatic",
    shortLabel: "Operatic",
    registerHint: "Bel canto dramatic projection",
    description: "Resonant bel canto projection built for sweeping tragic monologues and duets.",
    promptCue: "resonant dramatic operatic vocal projection with lush sustained vibrato and soaring emotional arcs",
  },
  {
    id: "chamber_choir",
    name: "SATB Chamber Choir",
    shortLabel: "SATB Choir",
    registerHint: "4-part polyphonic chorus",
    description: "Luminous four-part choral ensemble blending polyphonic warmth and solemnity.",
    promptCue: "luminous four-part SATB chamber choir delivering serene harmonized polyphonic lines",
  },
  {
    id: "dramatic_recitative",
    name: "Dramatic Recitative",
    shortLabel: "Recitative",
    registerHint: "Speech-inflected declamation",
    description: "Speech-inflected theatrical declamation bridging spoken drama and pitched cadence.",
    promptCue: "speech-inflected theatrical dramatic recitative with incisive declamatory cadence",
  },
];

export const VOCAL_PERFORMANCE_MODES: Array<{
  id: VocalPerformanceMode;
  name: string;
  hint: string;
}> = [
  { id: "spoken", name: "Spoken Actor", hint: "Theatrical spoken dialogue (TTS voice over underscore)" },
  { id: "art_song", name: "Art Song Soloist", hint: "Intimate lyrical singing with warm recital phrasing" },
  { id: "operatic", name: "Operatic Dramatic", hint: "Projecting dramatic soloist with singer's formant bloom" },
  { id: "chamber_choir", name: "SATB Chamber Choir", hint: "4-part stereo-panned choral vocal ensemble" },
  { id: "dramatic_recitative", name: "Dramatic Recitative", hint: "Speech-driven pitched declamation with inflection" },
];

export const VOCAL_FACH_SPECS: Record<
  VocalFach,
  {
    id: VocalFach;
    label: string;
    shortLabel: string;
    rangeLabel: string;
    minMidi: number;
    maxMidi: number;
    formantsHz: [number, number, number];
    singersFormantHz: number;
  }
> = {
  soprano: {
    id: "soprano",
    label: "Soprano",
    shortLabel: "Sop.",
    rangeLabel: "C4–A5",
    minMidi: 60,
    maxMidi: 81,
    formantsHz: [780, 1320, 2950],
    singersFormantHz: 3100,
  },
  mezzo: {
    id: "mezzo",
    label: "Mezzo-Soprano",
    shortLabel: "Mezzo",
    rangeLabel: "A3–F5",
    minMidi: 57,
    maxMidi: 77,
    formantsHz: [710, 1210, 2750],
    singersFormantHz: 2950,
  },
  alto: {
    id: "alto",
    label: "Alto",
    shortLabel: "Alto",
    rangeLabel: "F3–D5",
    minMidi: 53,
    maxMidi: 74,
    formantsHz: [650, 1140, 2600],
    singersFormantHz: 2800,
  },
  tenor: {
    id: "tenor",
    label: "Tenor",
    shortLabel: "Ten.",
    rangeLabel: "C3–A4",
    minMidi: 48,
    maxMidi: 69,
    formantsHz: [610, 1080, 2550],
    singersFormantHz: 2850,
  },
  baritone: {
    id: "baritone",
    label: "Baritone",
    shortLabel: "Bar.",
    rangeLabel: "A2–F4",
    minMidi: 45,
    maxMidi: 65,
    formantsHz: [550, 980, 2400],
    singersFormantHz: 2650,
  },
  bass: {
    id: "bass",
    label: "Bass",
    shortLabel: "Bass",
    rangeLabel: "E2–D4",
    minMidi: 40,
    maxMidi: 62,
    formantsHz: [490, 900, 2250],
    singersFormantHz: 2450,
  },
};

export const VOCAL_FACH_LIST = Object.values(VOCAL_FACH_SPECS);

export const DRAMATIC_VOICE_CAST: Array<{
  id: DramaticVoiceName;
  label: string;
  gender: "male" | "female";
  fach: VocalFach;
  timbre: string;
  registerHint: "low" | "mid" | "high";
}> = [
  { id: "Charon", label: "Charon", gender: "male", fach: "baritone", timbre: "Grave resonant baritone", registerHint: "low" },
  { id: "Kore", label: "Kore", gender: "female", fach: "soprano", timbre: "Clear lyrical soprano", registerHint: "high" },
  { id: "Fenrir", label: "Fenrir", gender: "male", fach: "bass", timbre: "Commanding deep bass", registerHint: "low" },
  { id: "Zephyr", label: "Zephyr", gender: "female", fach: "alto", timbre: "Airy poised alto", registerHint: "high" },
  { id: "Puck", label: "Puck", gender: "male", fach: "tenor", timbre: "Agile expressive tenor", registerHint: "mid" },
  { id: "Aoede", label: "Aoede", gender: "female", fach: "mezzo", timbre: "Warm dramatic mezzo", registerHint: "high" },
  { id: "Orus", label: "Orus", gender: "male", fach: "baritone", timbre: "Measured noble baritone", registerHint: "low" },
  { id: "Leda", label: "Leda", gender: "female", fach: "soprano", timbre: "Intimate translucent soprano", registerHint: "high" },
];

export function formatDramaticVoiceOptionLabel(
  voice: (typeof DRAMATIC_VOICE_CAST)[number]
): string {
  const genderLabel = voice.gender === "male" ? "Male" : "Female";
  const fachSpec = VOCAL_FACH_SPECS[voice.fach];
  return `${voice.label} — ${genderLabel} · ${fachSpec.label} (${voice.timbre})`;
}

export const LACANIAN_DISCOURSE_SPECS: Record<
  LacanianDiscourse,
  LacanianDiscourseSpec
> = {
  Master: {
    id: "Master",
    code: "M",
    matheme: "S₁/S₂ → $/a",
    agent: "Master Signifier (S₁)",
    musicalLaw: "Downbeat marcato command, root-fifth authority, and forceful registral assertion",
  },
  University: {
    id: "University",
    code: "U",
    matheme: "S₂/a → S₁/$",
    agent: "Systematic Knowledge (S₂)",
    musicalLaw: "Methodical scalar exposition, strict metric subdivision, and continuous contrapuntal density",
  },
  Hysteric: {
    id: "Hysteric",
    code: "H",
    matheme: "$/a → S₁/S₂",
    agent: "Divided Subject ($)",
    musicalLaw: "Syncopated interrogation, wide expressive leaps, chromatic appoggiaturas, and restless rubato",
  },
  Analyst: {
    id: "Analyst",
    code: "A",
    matheme: "a/S₂ → $/S₁",
    agent: "Objet Petit a (a)",
    musicalLaw: "Spacious listening rests, aphoristic motif distillation, and poised harmonic suspensions",
  },
};

export function getDiscourseSpecification(
  discourse: LacanianDiscourse
): LacanianDiscourseSpec {
  return LACANIAN_DISCOURSE_SPECS[discourse] ?? LACANIAN_DISCOURSE_SPECS.Hysteric;
}

// ============================================================================
// Scenario Presets (Hamlet, Macbeth, Oedipus Rex, Antigone)
// ============================================================================

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: "hamlet",
    title: "Hamlet, Prince of Denmark",
    author: "William Shakespeare",
    theme: "Spectral Injunction, Doubt & Sovereign Fracture",
    playIntro:
      "At midnight upon the frozen ramparts of Elsinore, the apparition of a slain king commands his son to avenge a secret usurpation, fracturing language, love, and royal succession.",
    playSetting:
      "Elsinore Castle, Denmark — wind-swept coastal battlements, torchlit stone halls, and echoing galleries.",
    excerpt:
      "HAMLET: To be, or not to be, that is the question.\nOPHELIA: Good my lord, how does your honour for this many a day?",
    styleId: "full_orchestra",
    keyRoot: "D",
    timeSignature: "4/4",
    singText: false,
    vocalStyle: "art_song",
    psychometrics: {
      trauma: 0.78,
      entropy: 0.69,
      stability: 0.31,
      rsi: { real: 0.52, symbolic: 0.31, imaginary: 0.17 },
      disc: { D: 0.56, I: 0.44, S: 0.36, C: 0.74 },
    },
    actors: [
      {
        id: "hamlet",
        name: "Hamlet",
        role: "Melancholic Prince & Divided Subject",
        instrumentId: "cello",
        voiceName: "Charon",
        voicePersona: "Introspective, razor-sharp theatrical baritone",
        disc: { D: 0.58, I: 0.46, S: 0.32, C: 0.78 },
        ocean: { O: 0.91, C: 0.52, E: 0.44, A: 0.36, N: 0.86 },
        darkTriad: { machiavellianism: 0.54, narcissism: 0.48, psychopathy: 0.34 },
        discourse: "Hysteric",
      },
      {
        id: "ophelia",
        name: "Ophelia",
        role: "Lyric Confidante Caught in Court Surveillance",
        instrumentId: "harp",
        voiceName: "Kore",
        voicePersona: "Fragile, crystalline lyrical soprano",
        disc: { D: 0.22, I: 0.58, S: 0.82, C: 0.64 },
        ocean: { O: 0.74, C: 0.68, E: 0.42, A: 0.88, N: 0.76 },
        darkTriad: { machiavellianism: 0.12, narcissism: 0.16, psychopathy: 0.08 },
        discourse: "Analyst",
      },
      {
        id: "ghost",
        name: "Ghost",
        role: "Spectral Sovereign of Elsinore",
        instrumentId: "french_horn",
        voiceName: "Fenrir",
        voicePersona: "Hollow, subterranean resonant bass",
        disc: { D: 0.88, I: 0.32, S: 0.44, C: 0.68 },
        ocean: { O: 0.42, C: 0.78, E: 0.52, A: 0.18, N: 0.64 },
        darkTriad: { machiavellianism: 0.62, narcissism: 0.74, psychopathy: 0.48 },
        discourse: "Master",
      },
      {
        id: "claudius",
        name: "Claudius",
        role: "Usurping King of Denmark",
        instrumentId: "trombone",
        voiceName: "Orus",
        voicePersona: "Polished, authoritative diplomatic baritone",
        disc: { D: 0.84, I: 0.66, S: 0.34, C: 0.72 },
        ocean: { O: 0.54, C: 0.82, E: 0.76, A: 0.22, N: 0.58 },
        darkTriad: { machiavellianism: 0.92, narcissism: 0.78, psychopathy: 0.71 },
        discourse: "Master",
      },
    ],
    scenes: [
      {
        id: "hamlet-1-5",
        act: "Act I",
        sceneNumber: "Scene 5",
        title: "The Spectral Injunction on the Ramparts",
        intro:
          "Upon a desolate bastion overlooking the black sea, the Ghost reveals the poisoned usurpation and binds Hamlet to an oath of remembrance.",
        setting:
          "A more remote part of the castle platform; sea mist and biting midnight wind.",
        stageDirections: [
          "Midnight wind sweeps across the cold stone battlements as mist thickens over the dark sea",
          "A pale figure stands motionless beside the parapet while distant waves strike the cliffs below",
        ],
        dialogueLines: [
          {
            id: "h15-1",
            speaker: "Ghost",
            targetSpeaker: "Hamlet",
            cueDirection: "hollow, echoing from the mist",
            tone: "solemn command",
            pace: "largo",
            text: "Mark me. My hour is almost come, when I to sulphurous and tormenting flames must render up myself.",
          },
          {
            id: "h15-2",
            speaker: "Hamlet",
            targetSpeaker: "Ghost",
            cueDirection: "trembling, breathless",
            tone: "awed dread",
            pace: "adagio",
            text: "Speak, I am bound to hear.",
          },
          {
            id: "h15-3",
            speaker: "Ghost",
            targetSpeaker: "Hamlet",
            cueDirection: "grave, implacable",
            tone: "spectral indictment",
            pace: "adagio",
            text: "Revenge his foul and most unnatural murder. The serpent that did sting thy father's life now wears his crown.",
          },
          {
            id: "h15-4",
            speaker: "Hamlet",
            targetSpeaker: "Ghost",
            cueDirection: "fervent oath",
            tone: "shattered resolve",
            pace: "andante",
            text: "Remember thee? Ay, thou poor ghost, whiles memory holds a seat in this distracted globe.",
          },
        ],
        interactions: [
          {
            id: "h15-int-1",
            source: "Ghost",
            target: "Hamlet",
            relationType: "tension_bond",
            dissonance: 0.88,
            tone: "imperative spectral injunction",
            pace: "largo",
            biasesExploited: ["Authority Bias", "Sunk Cost"],
            summary: "The paternal Master Signifier binds Hamlet to an impossible debt of vengeance.",
          },
        ],
        styleId: "full_orchestra",
        keyRoot: "D",
        timeSignature: "4/4",
        psychometrics: {
          trauma: 0.86,
          entropy: 0.72,
          stability: 0.24,
          rsi: { real: 0.64, symbolic: 0.24, imaginary: 0.12 },
          disc: { D: 0.74, I: 0.34, S: 0.32, C: 0.68 },
        },
      },
      {
        id: "hamlet-3-1",
        act: "Act III",
        sceneNumber: "Scene 1",
        title: "The Lobby & The Question of Being",
        intro:
          "Under hidden surveillance behind the arras, Hamlet meditates upon existence before confronting Ophelia in a fractured exchange of tenderness and distrust.",
        setting:
          "A shadowed stone gallery inside Elsinore; tall leaded windows cast pale northern light.",
        stageDirections: [
          "Footsteps echo faintly along the vaulted corridor; heavy tapestries conceal listeners",
        ],
        dialogueLines: [
          {
            id: "h31-1",
            speaker: "Hamlet",
            cueDirection: "measured, inward",
            tone: "existential inquiry",
            pace: "adagio",
            text: "To be, or not to be, that is the question: whether 'tis nobler in the mind to suffer the slings and arrows of outrageous fortune, or to take arms against a sea of troubles.",
          },
          {
            id: "h31-2",
            speaker: "Ophelia",
            targetSpeaker: "Hamlet",
            cueDirection: "softly, hesitant",
            tone: "tender apprehension",
            pace: "andante",
            text: "Good my lord, how does your honour for this many a day? My lord, I have remembrances of yours that I have longed long to redeliver.",
          },
          {
            id: "h31-3",
            speaker: "Hamlet",
            targetSpeaker: "Ophelia",
            cueDirection: "guarded, sudden edge",
            tone: "suspicious recoil",
            pace: "allegro",
            text: "No, not I; I never gave you aught. Where's your father? Let the doors be shut upon him, that he may play the fool nowhere but in's own house.",
          },
          {
            id: "h31-4",
            speaker: "Ophelia",
            cueDirection: "grieving aloud",
            tone: "elegiac lament",
            pace: "adagio",
            text: "O, what a noble mind is here o'erthrown! Like sweet bells jangled, out of tune and harsh.",
          },
        ],
        interactions: [
          {
            id: "h31-int-1",
            source: "Hamlet",
            target: "Ophelia",
            relationType: "tension_bond",
            dissonance: 0.79,
            tone: "wounded interrogation",
            pace: "andante",
            biasesExploited: ["Confirmation Bias", "Affect Heuristic"],
            summary: "Hamlet projects court betrayal onto Ophelia, fracturing their shared Imaginary bond.",
          },
        ],
        styleId: "chamber_drama",
        keyRoot: "D",
        timeSignature: "4/4",
        psychometrics: {
          trauma: 0.76,
          entropy: 0.68,
          stability: 0.34,
          rsi: { real: 0.48, symbolic: 0.34, imaginary: 0.18 },
          disc: { D: 0.54, I: 0.45, S: 0.42, C: 0.74 },
        },
      },
      {
        id: "hamlet-3-3",
        act: "Act III",
        sceneNumber: "Scene 3",
        title: "The Chapel & The Suspended Blade",
        intro:
          "Claudius kneels alone in guilty prayer while Hamlet hesitates behind him, trapped in recursive calculation.",
        setting:
          "The candlelit royal oratory; incense smoke drifts across cold marble.",
        stageDirections: [
          "Single altar tapers flicker against dark oak wainscoting",
        ],
        dialogueLines: [
          {
            id: "h33-1",
            speaker: "Claudius",
            cueDirection: "kneeling, strained",
            tone: "tormented confession",
            pace: "largo",
            text: "O, my offence is rank, it smells to heaven. Pray can I not, though inclination be as sharp as will.",
          },
          {
            id: "h33-2",
            speaker: "Hamlet",
            targetSpeaker: "Claudius",
            cueDirection: "hushed aside",
            tone: "calculating hesitation",
            pace: "andante",
            text: "Now might I do it pat, now he is praying; and now I'll do't — and so he goes to heaven, and so am I revenged. That would be scanned.",
          },
          {
            id: "h33-3",
            speaker: "Claudius",
            cueDirection: "rising hollowly",
            tone: "hollow despair",
            pace: "adagio",
            text: "My words fly up, my thoughts remain below: words without thoughts never to heaven go.",
          },
        ],
        interactions: [
          {
            id: "h33-int-1",
            source: "Hamlet",
            target: "Claudius",
            relationType: "implicit_reference",
            dissonance: 0.84,
            tone: "suspended vengeance",
            pace: "adagio",
            biasesExploited: ["Anchoring", "Confirmation Bias"],
            summary: "Obsessive symbolic scruple delays decisive action at the moment of proximity.",
          },
        ],
        styleId: "sacred_choral",
        keyRoot: "G",
        timeSignature: "3/4",
        psychometrics: {
          trauma: 0.72,
          entropy: 0.58,
          stability: 0.42,
          rsi: { real: 0.42, symbolic: 0.44, imaginary: 0.14 },
          disc: { D: 0.66, I: 0.35, S: 0.44, C: 0.82 },
        },
      },
    ],
  },
  {
    id: "macbeth",
    title: "The Tragedy of Macbeth",
    author: "William Shakespeare",
    theme: "Ambition, Hallucination & Unraveling Sovereignty",
    playIntro:
      "Driven by prophetic whispers and ruthless ambition, a Scottish general crosses an irreversible moral threshold inside Inverness castle, descending into insomnia and paranoid tyranny.",
    playSetting:
      "Inverness Castle, Scotland — storm-lashed courtyards, damp stone corridors, and flickering midnight torches.",
    excerpt:
      "BANQUO: How goes the night, boy?\nMACBETH: Is this a dagger which I see before me, the handle toward my hand?",
    styleId: "chamber_romantic",
    keyRoot: "C",
    timeSignature: "4/4",
    singText: false,
    vocalStyle: "operatic",
    psychometrics: {
      trauma: 0.84,
      entropy: 0.76,
      stability: 0.24,
      rsi: { real: 0.58, symbolic: 0.22, imaginary: 0.2 },
      disc: { D: 0.82, I: 0.38, S: 0.26, C: 0.58 },
    },
    actors: [
      {
        id: "macbeth",
        name: "Macbeth",
        role: "Thane Caught Between Conscience and Ambition",
        instrumentId: "cello",
        voiceName: "Charon",
        voicePersona: "Haunted, taut dramatic baritone",
        disc: { D: 0.82, I: 0.36, S: 0.24, C: 0.56 },
        ocean: { O: 0.72, C: 0.54, E: 0.58, A: 0.24, N: 0.88 },
        darkTriad: { machiavellianism: 0.74, narcissism: 0.68, psychopathy: 0.62 },
        discourse: "Hysteric",
      },
      {
        id: "lady_macbeth",
        name: "Lady Macbeth",
        role: "Architect of Sovereign Resolve",
        instrumentId: "violin",
        voiceName: "Aoede",
        voicePersona: "Incisive, commanding dramatic mezzo-soprano",
        disc: { D: 0.92, I: 0.54, S: 0.22, C: 0.76 },
        ocean: { O: 0.64, C: 0.82, E: 0.72, A: 0.16, N: 0.74 },
        darkTriad: { machiavellianism: 0.94, narcissism: 0.82, psychopathy: 0.72 },
        discourse: "Master",
      },
      {
        id: "banquo",
        name: "Banquo",
        role: "Watchful Fellow General",
        instrumentId: "french_horn",
        voiceName: "Orus",
        voicePersona: "Steadfast, noble bass-baritone",
        disc: { D: 0.62, I: 0.44, S: 0.76, C: 0.78 },
        ocean: { O: 0.58, C: 0.84, E: 0.52, A: 0.72, N: 0.38 },
        darkTriad: { machiavellianism: 0.22, narcissism: 0.28, psychopathy: 0.14 },
        discourse: "University",
      },
      {
        id: "fleance",
        name: "Fleance",
        role: "Torchbearer & Heir of Prophecy",
        instrumentId: "flute",
        voiceName: "Puck",
        voicePersona: "Clear, watchful youthful tenor",
        disc: { D: 0.32, I: 0.56, S: 0.72, C: 0.6 },
        ocean: { O: 0.68, C: 0.64, E: 0.54, A: 0.78, N: 0.42 },
        darkTriad: { machiavellianism: 0.1, narcissism: 0.15, psychopathy: 0.08 },
        discourse: "Analyst",
      },
    ],
    scenes: [
      {
        id: "macbeth-2-1",
        act: "Act II",
        sceneNumber: "Scene 1",
        title: "The Vision of the Dagger",
        intro:
          "In the pitch-black courtyard of Inverness, Banquo senses heavy unease before leaving Macbeth alone to confront a spectral hovering blade as the midnight bell tolls.",
        setting:
          "The inner stone court of Inverness Castle after midnight; starless sky and a single swaying torch.",
        stageDirections: [
          "The moon has set beneath heavy highland clouds; a lone torch throws long shadows across wet flagstones",
          "A distant chamber bell strikes once in the stillness",
        ],
        dialogueLines: [
          {
            id: "m21-1",
            speaker: "Banquo",
            targetSpeaker: "Fleance",
            cueDirection: "low, watchful in the dark",
            tone: "uneasy vigilance",
            pace: "adagio",
            text: "How goes the night, boy? A heavy summons lies like lead upon me, and yet I would not sleep. Hold, take my sword; there's husbandry in heaven, their candles are all out.",
          },
          {
            id: "m21-2",
            speaker: "Fleance",
            targetSpeaker: "Banquo",
            cueDirection: "quietly holding the lantern",
            tone: "hushed attentiveness",
            pace: "andante",
            text: "The moon is down; I have not heard the clock.",
          },
          {
            id: "m21-3",
            speaker: "Banquo",
            targetSpeaker: "Macbeth",
            cueDirection: "alert, turning toward footsteps",
            tone: "guarded courtesy",
            pace: "andante",
            text: "Who's there? Give me my sword. What, sir, not yet at rest? I dreamt last night of the three weird sisters; to you they have showed some truth.",
          },
          {
            id: "m21-4",
            speaker: "Macbeth",
            targetSpeaker: "Banquo",
            cueDirection: "measured, concealing agitation",
            tone: "veiled diplomacy",
            pace: "andante",
            text: "I think not of them. Yet, when we can entreat an hour to serve, we would spend it in some words upon that business, if you would grant the time.",
          },
          {
            id: "m21-5",
            speaker: "Macbeth",
            cueDirection: "alone, transfixed by the air",
            tone: "hallucinatory dread",
            pace: "largo",
            text: "Is this a dagger which I see before me, the handle toward my hand? Come, let me clutch thee. I have thee not, and yet I see thee still. Art thou not, fatal vision, sensible to feeling as to sight?",
          },
          {
            id: "m21-6",
            speaker: "Macbeth",
            cueDirection: "as the bell tolls softly",
            tone: "tragic threshold",
            pace: "adagio",
            text: "I go, and it is done; the bell invites me. Hear it not, Duncan, for it is a knell that summons thee to heaven or to hell.",
          },
        ],
        interactions: [
          {
            id: "m21-int-1",
            source: "Banquo",
            target: "Macbeth",
            relationType: "tension_bond",
            dissonance: 0.72,
            tone: "guarded suspicion beneath courtesy",
            pace: "andante",
            biasesExploited: ["Confirmation Bias", "Anchoring"],
            summary: "Banquo tests Macbeth's composure regarding the prophecy in the dark courtyard.",
          },
        ],
        styleId: "chamber_romantic",
        keyRoot: "C",
        timeSignature: "4/4",
        psychometrics: {
          trauma: 0.84,
          entropy: 0.76,
          stability: 0.24,
          rsi: { real: 0.56, symbolic: 0.22, imaginary: 0.22 },
          disc: { D: 0.78, I: 0.36, S: 0.32, C: 0.62 },
        },
      },
      {
        id: "macbeth-2-2",
        act: "Act II",
        sceneNumber: "Scene 2",
        title: "The Sleepless Voice & The Knocking at the Gate",
        intro:
          "Immediately after the deed, Macbeth staggers into the courtyard hearing phantom cries of eternal insomnia while Lady Macbeth demands cold composure.",
        setting:
          "The dark stair landing outside the royal chamber; an owl shrieks and knocking shakes the south gate.",
        stageDirections: [
          "Sharp knocking echoes from the outer stone gate",
        ],
        dialogueLines: [
          {
            id: "m22-1",
            speaker: "Lady Macbeth",
            targetSpeaker: "Macbeth",
            cueDirection: "whispering urgently",
            tone: "steely command",
            pace: "allegro",
            text: "Hark, peace! It was the owl that shrieked, the fatal bellman. My husband, did you not speak?",
          },
          {
            id: "m22-2",
            speaker: "Macbeth",
            targetSpeaker: "Lady Macbeth",
            cueDirection: "shaken, staring at his palms",
            tone: "shattered terror",
            pace: "adagio",
            text: "Methought I heard a voice cry, Sleep no more! Innocent sleep, sleep that knits up the ravelled sleave of care.",
          },
          {
            id: "m22-3",
            speaker: "Lady Macbeth",
            targetSpeaker: "Macbeth",
            cueDirection: "firm, cutting across panic",
            tone: "cold pragmatism",
            pace: "allegro",
            text: "Consider it not so deeply. A little water clears us of this deed: how easy is it then!",
          },
        ],
        interactions: [
          {
            id: "m22-int-1",
            source: "Lady Macbeth",
            target: "Macbeth",
            relationType: "tension_bond",
            dissonance: 0.91,
            tone: "commanding repression of panic",
            pace: "allegro",
            biasesExploited: ["Authority Bias", "Optimism Bias"],
            summary: "Lady Macbeth overrides Macbeth's hallucinatory guilt with Master-discourse urgency.",
          },
        ],
        styleId: "electro_acoustic",
        keyRoot: "Eb",
        timeSignature: "4/4",
        psychometrics: {
          trauma: 0.92,
          entropy: 0.84,
          stability: 0.16,
          rsi: { real: 0.68, symbolic: 0.18, imaginary: 0.14 },
          disc: { D: 0.86, I: 0.34, S: 0.18, C: 0.52 },
        },
      },
    ],
  },
  {
    id: "oedipus",
    title: "Oedipus Tyrannus",
    author: "Sophocles",
    theme: "Prophetic Inquiry, Blindness & Tragic Recognition",
    playIntro:
      "As plague ravages Thebes, King Oedipus conducts an inexorable judicial inquiry whose truth dismantles his own identity.",
    playSetting:
      "The limestone steps of the Royal Palace of Thebes under a scorching Aegean sun.",
    excerpt:
      "TIRESIAS: How dreadful is wisdom when it brings no profit to the wise.\nOEDIPUS: Speak then, and hide nothing from the city.",
    styleId: "grand_opera",
    keyRoot: "A",
    timeSignature: "3/4",
    singText: false,
    vocalStyle: "operatic",
    psychometrics: {
      trauma: 0.82,
      entropy: 0.66,
      stability: 0.28,
      rsi: { real: 0.54, symbolic: 0.34, imaginary: 0.12 },
      disc: { D: 0.86, I: 0.42, S: 0.3, C: 0.72 },
    },
    actors: [
      {
        id: "oedipus",
        name: "Oedipus",
        role: "Sovereign Investigator of Thebes",
        instrumentId: "french_horn",
        voiceName: "Charon",
        disc: { D: 0.9, I: 0.48, S: 0.24, C: 0.74 },
        discourse: "Master",
      },
      {
        id: "tiresias",
        name: "Tiresias",
        role: "Blind Seer of Apollo",
        instrumentId: "bassoon",
        voiceName: "Fenrir",
        disc: { D: 0.52, I: 0.36, S: 0.78, C: 0.84 },
        discourse: "Analyst",
      },
      {
        id: "jocasta",
        name: "Jocasta",
        role: "Queen of Thebes",
        instrumentId: "oboe",
        voiceName: "Aoede",
        disc: { D: 0.56, I: 0.62, S: 0.68, C: 0.54 },
        discourse: "University",
      },
    ],
    scenes: [
      {
        id: "oedipus-1-1",
        act: "Act I",
        sceneNumber: "Scene 1",
        title: "The Confrontation with Tiresias",
        intro:
          "Oedipus summons the blind prophet Tiresias to name the source of the Theban plague, provoking a devastating clash between royal certainty and oracular truth.",
        setting: "Before the great bronze gates of Thebes; incense rises from suppliant altars.",
        stageDirections: [
          "The blind seer is led slowly up the marble steps as the citizens watch in silence",
        ],
        dialogueLines: [
          {
            id: "oe-1",
            speaker: "Tiresias",
            targetSpeaker: "Oedipus",
            cueDirection: "sorrowful, turning away",
            tone: "oracular warning",
            pace: "largo",
            text: "How dreadful is the knowledge of the truth when there is no help in truth. Send me home; bear your own burden and I will bear mine.",
          },
          {
            id: "oe-2",
            speaker: "Oedipus",
            targetSpeaker: "Tiresias",
            cueDirection: "imperious, rising anger",
            tone: "sovereign challenge",
            pace: "allegro",
            text: "What? Knowing the answer, you refuse to speak? You would betray the city and leave Thebes to perish?",
          },
          {
            id: "oe-3",
            speaker: "Tiresias",
            targetSpeaker: "Oedipus",
            cueDirection: "unflinching, piercing",
            tone: "prophetic indictment",
            pace: "adagio",
            text: "You have eyes, yet you do not see the ruin in which you dwell. You yourself are the pollution of this land.",
          },
          {
            id: "oe-4",
            speaker: "Jocasta",
            targetSpeaker: "Oedipus",
            cueDirection: "intervening urgently",
            tone: "pleading mediation",
            pace: "andante",
            text: "Unhappy men, why have you roused this senseless strife of tongues? Come inside and leave these bitter riddles behind.",
          },
        ],
        interactions: [
          {
            id: "oe-int-1",
            source: "Oedipus",
            target: "Tiresias",
            relationType: "tension_bond",
            dissonance: 0.86,
            tone: "collision of Master and Analyst",
            pace: "allegro",
            biasesExploited: ["Confirmation Bias", "Authority Bias"],
            summary: "Oedipus's sovereign hubris collides directly with Tiresias's unadorned truth.",
          },
        ],
        styleId: "grand_opera",
        keyRoot: "A",
        timeSignature: "3/4",
        psychometrics: {
          trauma: 0.82,
          entropy: 0.66,
          stability: 0.28,
          rsi: { real: 0.54, symbolic: 0.34, imaginary: 0.12 },
          disc: { D: 0.84, I: 0.42, S: 0.34, C: 0.72 },
        },
      },
    ],
  },
  {
    id: "antigone",
    title: "Antigone",
    author: "Sophocles",
    theme: "Unwritten Moral Law vs. State Decree",
    playIntro:
      "In the aftermath of civil war, Antigone defies King Creon's decree forbidding her brother's burial, pitting sacred kinship against civic order.",
    playSetting: "The dawn courtyard before the Royal Palace of Thebes.",
    excerpt:
      "CREON: And yet you dared to transgress these laws?\nANTIGONE: Yes, for it was not Zeus who published that edict.",
    styleId: "sacred_choral",
    keyRoot: "E",
    timeSignature: "4/4",
    singText: false,
    vocalStyle: "chamber_choir",
    psychometrics: {
      trauma: 0.74,
      entropy: 0.54,
      stability: 0.42,
      rsi: { real: 0.44, symbolic: 0.42, imaginary: 0.14 },
      disc: { D: 0.82, I: 0.38, S: 0.52, C: 0.84 },
    },
    actors: [
      {
        id: "antigone",
        name: "Antigone",
        role: "Keeper of Unwritten Kinship Law",
        instrumentId: "viola",
        voiceName: "Kore",
        disc: { D: 0.82, I: 0.44, S: 0.58, C: 0.84 },
        discourse: "Hysteric",
      },
      {
        id: "creon",
        name: "Creon",
        role: "Regent of Thebes",
        instrumentId: "trombone",
        voiceName: "Orus",
        disc: { D: 0.92, I: 0.36, S: 0.34, C: 0.88 },
        discourse: "Master",
      },
      {
        id: "ismene",
        name: "Ismene",
        role: "Cautious Sister",
        instrumentId: "clarinet",
        voiceName: "Zephyr",
        disc: { D: 0.28, I: 0.54, S: 0.84, C: 0.72 },
        discourse: "University",
      },
    ],
    scenes: [
      {
        id: "antigone-1-1",
        act: "Act I",
        sceneNumber: "Scene 1",
        title: "The Trial Before the Decree",
        intro:
          "Brought before Creon after sprinkling ritual dust over her fallen brother, Antigone refuses to renounce the unwritten laws of conscience.",
        setting: "The high stone council terrace of Thebes under clear morning light.",
        stageDirections: [
          "Guards step back as Antigone stands quietly facing the regent's throne",
        ],
        dialogueLines: [
          {
            id: "ant-1",
            speaker: "Creon",
            targetSpeaker: "Antigone",
            cueDirection: "stern, formal",
            tone: "judicial decree",
            pace: "andante",
            text: "Tell me briefly and plainly: did you know the proclamation forbidding this rite? And yet you dared to break these laws?",
          },
          {
            id: "ant-2",
            speaker: "Antigone",
            targetSpeaker: "Creon",
            cueDirection: "clear, unyielding",
            tone: "moral defiance",
            pace: "andante",
            text: "Yes, for it was not heaven that announced this edict. Nor did I think your mortal decrees possessed such strength that they could override the unwritten and unfailing laws.",
          },
          {
            id: "ant-3",
            speaker: "Ismene",
            targetSpeaker: "Antigone",
            cueDirection: "tearful, stepping forward",
            tone: "compassionate solidarity",
            pace: "adagio",
            text: "Sister, do not dishonour me by refusing to let me share your fate and honour the dead beside you.",
          },
        ],
        interactions: [
          {
            id: "ant-int-1",
            source: "Antigone",
            target: "Creon",
            relationType: "tension_bond",
            dissonance: 0.84,
            tone: "irreconcilable ethical collision",
            pace: "andante",
            biasesExploited: ["Authority Bias", "Sunk Cost"],
            summary: "Unwritten ethical fidelity confronts rigid state sovereignty.",
          },
        ],
        styleId: "sacred_choral",
        keyRoot: "E",
        timeSignature: "4/4",
        psychometrics: {
          trauma: 0.74,
          entropy: 0.54,
          stability: 0.42,
          rsi: { real: 0.44, symbolic: 0.42, imaginary: 0.14 },
          disc: { D: 0.82, I: 0.38, S: 0.52, C: 0.84 },
        },
      },
    ],
  },
  ...BIBLE_SCENARIO_PRESETS,
];


// ============================================================================
// Pure Utilities: Math, Pitch, Actors, Voices, Psychometrics
// ============================================================================

const clamp = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, v));
const clamp01 = (v: number): number => clamp(v, 0, 1);
const sigmoid = (x: number): number => 1 / (1 + Math.exp(-x));

const NOTE_NAMES_SHARP = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const NOTE_NAMES_FLAT = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];

const ROOT_TO_PC: Record<string, number> = {
  C: 0,
  "C#": 1,
  Db: 1,
  D: 2,
  "D#": 3,
  Eb: 3,
  E: 4,
  F: 5,
  "F#": 6,
  Gb: 6,
  G: 7,
  "G#": 8,
  Ab: 8,
  A: 9,
  "A#": 10,
  Bb: 10,
  B: 11,
};

const FLAT_KEYS = new Set(["F", "Bb", "Eb", "Ab", "Db", "Gb", "C", "D", "G"]);

export function midiToPitchParts(
  midi: number,
  preferFlat = false
): { pitchName: string; step: string; accidental: "#" | "b" | null; octave: number } {
  const clamped = Math.max(21, Math.min(108, Math.round(midi)));
  const pc = ((clamped % 12) + 12) % 12;
  const octave = Math.floor(clamped / 12) - 1;
  const label = (preferFlat ? NOTE_NAMES_FLAT : NOTE_NAMES_SHARP)[pc];
  const step = label[0];
  const acc = label.length > 1 ? (label[1] as "#" | "b") : null;
  return { pitchName: `${label}${octave}`, step, accidental: acc, octave };
}

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export function normalizeCharacterName(name: string): string {
  return String(name ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .trim();
}

function stripOptionalTitlePrefix(name: string): string {
  return String(name ?? "")
    .toLowerCase()
    .replace(/^(king|queen|prince|princess|lord|lady|sir|dr\.?|captain|father|mother)\s+/i, "")
    .replace(/[^a-z0-9]/g, "")
    .trim();
}

export function findMatchingActor(
  actors: ActorConfig[],
  speakerName: string
): ActorConfig | undefined {
  if (!speakerName || actors.length === 0) return undefined;
  const lower = speakerName.trim().toLowerCase();
  const exact = actors.find((a) => a.name.trim().toLowerCase() === lower);
  if (exact) return exact;

  const norm = normalizeCharacterName(speakerName);
  if (!norm) return undefined;
  const exactNorm = actors.find((a) => normalizeCharacterName(a.name) === norm);
  if (exactNorm) return exactNorm;

  // Fallback: match by title-stripped surname/given name ONLY when unambiguous
  // (e.g. "King Claudius" -> "Claudius" if no other actor shares "claudius",
  // while NEVER collapsing "Lady Macbeth" onto "Macbeth").
  const stripped = stripOptionalTitlePrefix(speakerName);
  if (!stripped) return undefined;
  const candidates = actors.filter(
    (a) => stripOptionalTitlePrefix(a.name) === stripped
  );
  if (
    candidates.length === 1 &&
    !/^(lady|queen|princess|mother)\b/i.test(lower) ===
      !/^(lady|queen|princess|mother)\b/i.test(candidates[0].name.trim())
  ) {
    return candidates[0];
  }
  return undefined;
}

export function recommendInstrumentsForDISC(disc: DISCProfile): InstrumentDef[] {
  const ranked: Array<{ id: string; score: number }> = [
    { id: "french_horn", score: disc.D * 0.9 + disc.S * 0.2 },
    { id: "trombone", score: disc.D * 0.85 + disc.C * 0.2 },
    { id: "trumpet", score: disc.D * 0.8 + disc.I * 0.4 },
    { id: "cello", score: disc.C * 0.55 + disc.D * 0.45 + disc.S * 0.3 },
    { id: "violin", score: disc.I * 0.7 + disc.D * 0.35 },
    { id: "flute", score: disc.I * 0.8 + disc.S * 0.35 },
    { id: "harp", score: disc.S * 0.85 + disc.I * 0.45 },
    { id: "clarinet", score: disc.S * 0.65 + disc.C * 0.55 },
    { id: "oboe", score: disc.C * 0.75 + disc.I * 0.35 },
    { id: "piano", score: disc.C * 0.8 + disc.S * 0.35 },
    { id: "viola", score: disc.S * 0.7 + disc.C * 0.45 },
    { id: "bassoon", score: disc.C * 0.7 + disc.D * 0.35 },
  ];
  return ranked
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((r) => INSTRUMENTS.find((i) => i.id === r.id) ?? INSTRUMENTS[0]);
}

export function recommendVocalFachForActor(
  actor: ActorConfig | undefined,
  actorIndex = 0
): VocalFach {
  if (actor?.vocalProfile?.fach) return actor.vocalProfile.fach;
  const lower = `${actor?.name ?? ""} ${actor?.role ?? ""} ${actor?.voicePersona ?? ""}`.toLowerCase();
  if (/soprano|ophelia|miranda|juliet|elena|desdemona/.test(lower)) return "soprano";
  if (/mezzo|lady macbeth|jocasta|carmen|antigone/.test(lower)) return "mezzo";
  if (/alto|sophia|ismene|nurse|chorus/.test(lower)) return "alto";
  if (/bass|ghost|tiresias|victor|magistrate|king/.test(lower)) return "bass";
  if (/tenor|fleance|romeo|puck|marcus/.test(lower)) return "tenor";
  if (/baritone|hamlet|macbeth|claudius|creon|oedipus|banquo/.test(lower)) return "baritone";

  const inst = INSTRUMENTS.find((i) => i.id === actor?.instrumentId);
  if (inst?.clef === "bass") {
    return actorIndex % 2 === 0 ? "baritone" : "bass";
  }
  const cycle: VocalFach[] = ["soprano", "tenor", "alto", "baritone", "mezzo", "bass"];
  return cycle[actorIndex % cycle.length];
}

export function recommendVoiceForActor(
  actor: ActorConfig | undefined,
  actorIndex = 0,
  usedVoices?: Set<DramaticVoiceName>
): DramaticVoiceName {
  if (actor?.voiceName) return actor.voiceName;
  const fach = recommendVocalFachForActor(actor, actorIndex);
  const preferredByFach: Record<VocalFach, DramaticVoiceName[]> = {
    soprano: ["Kore", "Leda", "Aoede", "Zephyr"],
    mezzo: ["Aoede", "Kore", "Zephyr", "Leda"],
    alto: ["Zephyr", "Aoede", "Leda", "Kore"],
    tenor: ["Puck", "Charon", "Orus", "Fenrir"],
    baritone: ["Charon", "Orus", "Fenrir", "Puck"],
    bass: ["Fenrir", "Orus", "Charon", "Puck"],
  };
  const candidates = [
    ...preferredByFach[fach],
    ...DRAMATIC_VOICE_CAST.map((v) => v.id),
  ];
  for (const v of candidates) {
    if (!usedVoices || !usedVoices.has(v)) return v;
  }
  return DRAMATIC_VOICE_CAST[actorIndex % DRAMATIC_VOICE_CAST.length].id;
}

export function buildDefaultVocalProfileForMode(
  mode: VocalPerformanceMode,
  fach: VocalFach = "baritone"
): ActorVocalProfile {
  switch (mode) {
    case "operatic":
      return {
        mode,
        fach,
        tuningCents: 0,
        vibratoDepth: 0.74,
        vibratoRateHz: 5.8,
        timbreBrightness: 0.72,
        breathiness: 0.14,
        projectionGain: 1.18,
        psychometricCoupling: 0.78,
      };
    case "art_song":
      return {
        mode,
        fach,
        tuningCents: 0,
        vibratoDepth: 0.46,
        vibratoRateHz: 5.1,
        timbreBrightness: 0.58,
        breathiness: 0.24,
        projectionGain: 1.04,
        psychometricCoupling: 0.72,
      };
    case "chamber_choir":
      return {
        mode,
        fach,
        tuningCents: 0,
        vibratoDepth: 0.34,
        vibratoRateHz: 4.8,
        timbreBrightness: 0.54,
        breathiness: 0.28,
        projectionGain: 1.0,
        psychometricCoupling: 0.65,
      };
    case "dramatic_recitative":
      return {
        mode,
        fach,
        tuningCents: 0,
        vibratoDepth: 0.22,
        vibratoRateHz: 5.4,
        timbreBrightness: 0.62,
        breathiness: 0.18,
        projectionGain: 1.1,
        psychometricCoupling: 0.82,
      };
    default:
      return {
        mode: "spoken",
        fach,
        tuningCents: 0,
        vibratoDepth: 0,
        vibratoRateHz: 4.8,
        timbreBrightness: 0.55,
        breathiness: 0.15,
        projectionGain: 1.0,
        psychometricCoupling: 0.6,
      };
  }
}

export function resolveActorVocalProfile(
  actor: ActorConfig,
  actorIndex: number,
  globalSingText: boolean,
  globalVocalStyle: VocalStyle
): ActorVocalProfile {
  const defaultFach = recommendVocalFachForActor(actor, actorIndex);
  if (actor.vocalProfile) {
    return {
      ...buildDefaultVocalProfileForMode(actor.vocalProfile.mode, actor.vocalProfile.fach ?? defaultFach),
      ...actor.vocalProfile,
      fach: actor.vocalProfile.fach ?? defaultFach,
    };
  }
  if (globalSingText && actorIndex === 0) {
    return buildDefaultVocalProfileForMode(globalVocalStyle, defaultFach);
  }
  return buildDefaultVocalProfileForMode("spoken", defaultFach);
}

export function reconcileActorsWithScenes(
  actors: ActorConfig[],
  scenes: PlayScene[]
): ActorConfig[] {
  const result: ActorConfig[] = actors.map((a) => ({ ...a }));
  const usedVoices = new Set<DramaticVoiceName>();
  for (const a of result) {
    if (a.voiceName) usedVoices.add(a.voiceName);
  }
  // Ensure every actor has an assigned voice
  result.forEach((a, idx) => {
    if (!a.voiceName) {
      a.voiceName = recommendVoiceForActor(a, idx, usedVoices);
      usedVoices.add(a.voiceName);
    }
  });

  // Add any speaking characters from scenes missing from actors roster (up to 12)
  const sceneSpeakers: string[] = [];
  for (const sc of scenes) {
    for (const dl of sc.dialogueLines) {
      const sp = dl.speaker?.trim();
      if (sp && !sceneSpeakers.some((s) => s.toLowerCase() === sp.toLowerCase())) {
        sceneSpeakers.push(sp);
      }
    }
  }

  for (const speaker of sceneSpeakers) {
    if (result.length >= 12) break;
    if (!findMatchingActor(result, speaker)) {
      const idx = result.length;
      const disc: DISCProfile = { D: 0.5, I: 0.5, S: 0.5, C: 0.5 };
      const voice = recommendVoiceForActor(undefined, idx, usedVoices);
      usedVoices.add(voice);
      result.push({
        id: speaker.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 40) || `actor_${idx + 1}`,
        name: speaker,
        role: "Dramatic Speaker",
        disc,
        ocean: deriveDefaultOceanFromDisc(disc),
        darkTriad: deriveDefaultDarkTriad(disc),
        biases: deriveDefaultBiases(disc),
        discourse: "Hysteric",
        instrumentId: INSTRUMENTS[idx % INSTRUMENTS.length].id,
        voiceName: voice,
      });
    }
  }

  return result;
}

export function computeLyapunovExponent(psych: PsychometricState): number {
  const raw =
    psych.trauma * 0.72 +
    psych.entropy * 0.64 -
    psych.stability * 0.78 +
    (psych.rsi.real - psych.rsi.symbolic) * 0.35;
  return Number(clamp(raw, -0.85, 1.45).toFixed(3));
}

export interface McKenneyLacanStyleModifier {
  rhythmDensity?: number;
  harmonyTension?: number;
  textureDensity?: number;
}

export interface McKenneyLacanCalculusReport {
  psychometrics: PsychometricState;
  shannonEntropy: number;
  lexicalDiversity: number;
  punctuationTurbulence: number;
  borromeanStabilityIndex: number;
  dominantRegister: LacanianRegister;
  lyapunovExponent: number;
  cuspAlpha: number;
  cuspBeta: number;
  cuspDiscriminant: number;
  inBifurcationZone: boolean;
  isingCouplingJ: number;
  couplingRegime: DialecticTelemetry["couplingRegime"];
  discourse: LacanianDiscourse;
  ocean: OCEANProfile;
  darkTriad: DarkTriadProfile;
  biases: CognitiveBiasProfile;
  seldonCrisisScore: number;
  seldonAlert: DialecticTelemetry["seldonAlert"];
}

const TRAUMA_LEXICON: ReadonlyArray<[string, number]> = [
  ["death", 1.0], ["die", 0.95], ["blood", 1.0], ["dagger", 1.0], ["murder", 1.15],
  ["revenge", 0.9], ["ghost", 0.85], ["grave", 0.9], ["sorrow", 0.8], ["grief", 0.85],
  ["weeping", 0.75], ["plague", 0.95], ["curse", 0.95], ["ruin", 0.9], ["torment", 1.0],
  ["flames", 0.75], ["kill", 1.05], ["doom", 0.95], ["hell", 0.9], ["fear", 0.85],
  ["terror", 1.0], ["wound", 0.9], ["broken", 0.75], ["betray", 0.95], ["poison", 0.95],
  ["guilt", 0.85], ["despair", 0.95], ["agon", 0.9], ["corpse", 1.0], ["slaughter", 1.1],
  ["shatter", 0.85], ["weep", 0.75], ["horror", 1.0], ["dread", 0.9], ["bleed", 0.95],
];

const ENTROPY_LEXICON: ReadonlyArray<[string, number]> = [
  ["mad", 0.95], ["storm", 0.85], ["thunder", 0.85], ["chaos", 1.0], ["question", 0.7],
  ["doubt", 0.8], ["jangled", 0.95], ["wild", 0.8], ["shriek", 0.95], ["distracted", 0.85],
  ["vision", 0.75], ["dream", 0.65], ["shadow", 0.75], ["midnight", 0.7], ["panic", 1.0],
  ["frenzy", 1.0], ["tempest", 0.9], ["riddle", 0.8], ["sleep no more", 1.1],
  ["fracture", 0.9], ["bewilder", 0.85], ["tremble", 0.8], ["hallucin", 1.0], ["unravel", 0.9],
];

const SYMBOLIC_LEXICON: ReadonlyArray<[string, number]> = [
  ["law", 1.0], ["king", 0.9], ["crown", 0.9], ["decree", 1.0], ["oath", 0.95],
  ["honour", 0.9], ["honor", 0.9], ["court", 0.85], ["father", 0.8], ["truth", 0.85],
  ["order", 0.95], ["justice", 0.95], ["word", 0.7], ["reason", 0.9], ["state", 0.85],
  ["council", 0.85], ["lord", 0.75], ["duty", 0.9], ["command", 0.9], ["verdict", 0.95],
  ["treaty", 0.9], ["sacred", 0.8], ["throne", 0.9], ["authority", 0.95], ["sovereign", 0.95],
];

const IMAGINARY_LEXICON: ReadonlyArray<[string, number]> = [
  ["love", 0.95], ["dream", 0.85], ["mirror", 1.0], ["beauty", 0.9], ["sweet", 0.8],
  ["bell", 0.65], ["moon", 0.8], ["star", 0.8], ["light", 0.8], ["remembrance", 0.9],
  ["heaven", 0.85], ["memory", 0.85], ["gentle", 0.8], ["grace", 0.85], ["kiss", 0.85],
  ["image", 0.95], ["desire", 0.95], ["fantasy", 1.0], ["reflection", 0.95], ["longing", 0.9],
  ["illusion", 1.0], ["glow", 0.75], ["tender", 0.8], ["garden", 0.75], ["echo", 0.8],
];

function computeWeightedLexiconEnergy(
  lowerText: string,
  tokens: string[],
  lexicon: ReadonlyArray<[string, number]>
): number {
  let energy = 0;
  for (const [term, weight] of lexicon) {
    if (term.includes(" ")) {
      if (lowerText.includes(term)) energy += weight;
    } else {
      let termHits = 0;
      for (const tok of tokens) {
        if (tok === term || (term.length >= 4 && tok.startsWith(term))) {
          termHits += 1;
        }
      }
      if (termHits > 0) {
        // Diminishing logarithmic saturation per repeated term: w * (1 + ln(hits))
        energy += weight * (1 + Math.log1p(termHits - 1) * 0.45);
      }
    }
  }
  return energy;
}

/**
 * Genuine deterministic McKenney-Lacan Psychometric Calculus evaluator.
 * Replaces heuristic or random placeholders with closed-form equations:
 *  - Shannon token entropy H = -sum(p_i * log2(p_i)) / log2(N)
 *  - Punctuation/syntactic cadence turbulence
 *  - Sigmoid-saturated affective Trauma index T and Entropy H_eff
 *  - Borromean RSI simplex normalization (R + S + I = 1) & Borromean Stability Index B
 *  - Dynamical Stability Sigma & Lyapunov exponent lambda
 *  - Thom Cusp Catastrophe parameters (alpha, beta, discriminant Delta = 4*alpha^3 + 27*beta^2)
 *  - Ising spin-coupling constant J_ij and Seldon crisis score
 */
export function evaluateMcKenneyLacanCalculus(
  text: string,
  styleMod?: McKenneyLacanStyleModifier
): McKenneyLacanCalculusReport {
  const source = String(text ?? "");
  const lower = source.toLowerCase();
  const tokens = lower.match(/[a-z']{2,}/g) ?? [];
  const tokenCount = tokens.length;

  // 1. Shannon token entropy H_norm in [0, 1]
  const freq = new Map<string, number>();
  for (const tok of tokens) {
    freq.set(tok, (freq.get(tok) ?? 0) + 1);
  }
  let rawShannon = 0;
  if (tokenCount > 1) {
    for (const count of freq.values()) {
      const p = count / tokenCount;
      rawShannon -= p * Math.log2(p);
    }
  }
  const maxShannon = tokenCount > 1 ? Math.log2(tokenCount) : 1;
  const shannonEntropy = Number(
    clamp01(maxShannon > 0 ? rawShannon / maxShannon : 0.35).toFixed(3)
  );
  const lexicalDiversity = Number(
    clamp01(tokenCount > 0 ? freq.size / tokenCount : 0.5).toFixed(3)
  );

  // 2. Syntactic / punctuation cadence turbulence (exclamations, questions, em-dashes, ellipses)
  const exclamations = (source.match(/!/g) ?? []).length;
  const questions = (source.match(/\?/g) ?? []).length;
  const ruptures = (source.match(/—|--|\.\.\.|;/g) ?? []).length;
  const sentenceCount = Math.max(1, (source.match(/[.!?]+/g) ?? []).length);
  const punctuationTurbulence = Number(
    clamp01(
      (exclamations * 0.42 + questions * 0.34 + ruptures * 0.24) /
        Math.max(1.5, sentenceCount * 1.15)
    ).toFixed(3)
  );

  // 3. Weighted register lexicon energies normalized by log-scaled text length
  const lengthScale = Math.max(1.0, Math.log2(tokenCount + 4) / 3.2);
  const traumaEnergy = computeWeightedLexiconEnergy(lower, tokens, TRAUMA_LEXICON);
  const entropyEnergy = computeWeightedLexiconEnergy(lower, tokens, ENTROPY_LEXICON);
  const symbolicEnergy = computeWeightedLexiconEnergy(lower, tokens, SYMBOLIC_LEXICON);
  const imaginaryEnergy = computeWeightedLexiconEnergy(lower, tokens, IMAGINARY_LEXICON);

  const normTraumaSignal = traumaEnergy / lengthScale;
  const normEntropySignal = entropyEnergy / lengthScale;
  const normSymbolicSignal = symbolicEnergy / lengthScale;
  const normImaginarySignal = imaginaryEnergy / lengthScale;

  // Optional musical style vector perturbation (clamped to subtle calculus modulation)
  const styleTensionBoost =
    typeof styleMod?.harmonyTension === "number" && Number.isFinite(styleMod.harmonyTension)
      ? (clamp01(styleMod.harmonyTension) - 0.5) * 0.14
      : 0;
  const styleDensityBoost =
    typeof styleMod?.textureDensity === "number" && Number.isFinite(styleMod.textureDensity)
      ? (clamp01(styleMod.textureDensity) - 0.5) * 0.16
      : 0;
  const styleRhythmBoost =
    typeof styleMod?.rhythmDensity === "number" && Number.isFinite(styleMod.rhythmDensity)
      ? (clamp01(styleMod.rhythmDensity) - 0.5) * 0.1
      : 0;

  // 4. Trauma T and Entropy H via smooth logistic response curves
  const trauma = clamp01(
    0.18 +
      0.78 * (1 - Math.exp(-0.48 * normTraumaSignal)) +
      punctuationTurbulence * 0.14 +
      styleTensionBoost -
      0.08 * (1 - Math.exp(-0.35 * normImaginarySignal))
  );

  const entropy = clamp01(
    0.16 +
      0.46 * (1 - Math.exp(-0.5 * normEntropySignal)) +
      0.24 * shannonEntropy +
      0.22 * punctuationTurbulence +
      styleDensityBoost +
      styleRhythmBoost
  );

  // 5. Borromean RSI Simplex (R + S + I = 1)
  const rRaw = 0.22 + trauma * 0.68 + punctuationTurbulence * 0.16;
  const sRaw =
    0.22 +
    0.58 * (1 - Math.exp(-0.46 * normSymbolicSignal)) +
    (1 - entropy) * 0.26;
  const iRaw =
    0.2 +
    0.58 * (1 - Math.exp(-0.46 * normImaginarySignal)) +
    (1 - trauma) * 0.22;
  const rsiSum = rRaw + sRaw + iRaw || 1;
  const real = Number((rRaw / rsiSum).toFixed(3));
  const symbolic = Number((sRaw / rsiSum).toFixed(3));
  const imaginary = Number(Math.max(0, 1 - real - symbolic).toFixed(3));

  const rsiDiff = Math.max(
    Math.abs(real - symbolic),
    Math.abs(symbolic - imaginary),
    Math.abs(imaginary - real)
  );
  const borromeanStabilityIndex = Number(clamp01(1 - rsiDiff).toFixed(3));

  // 6. System Stability Sigma
  const stability = clamp01(
    1 - (trauma * 0.55 + entropy * 0.45) + symbolic * 0.18 + borromeanStabilityIndex * 0.08 - 0.06
  );

  // 7. DISC vector derived from affective force, relational imaginary, stability, and symbolic order
  const disc: DISCProfile = {
    D: Number(
      clamp01(
        0.26 + trauma * 0.44 + punctuationTurbulence * 0.18 + (exclamations > 0 ? 0.08 : 0)
      ).toFixed(2)
    ),
    I: Number(
      clamp01(
        0.24 + imaginary * 0.56 + lexicalDiversity * 0.16 + (questions > 0 ? 0.06 : 0)
      ).toFixed(2)
    ),
    S: Number(
      clamp01(0.18 + stability * 0.62 + borromeanStabilityIndex * 0.14).toFixed(2)
    ),
    C: Number(
      clamp01(0.24 + symbolic * 0.58 + (1 - punctuationTurbulence) * 0.12).toFixed(2)
    ),
  };

  const psychometrics: PsychometricState = {
    trauma: Number(trauma.toFixed(2)),
    entropy: Number(entropy.toFixed(2)),
    stability: Number(stability.toFixed(2)),
    rsi: {
      real: Number(real.toFixed(2)),
      symbolic: Number(symbolic.toFixed(2)),
      imaginary: Number(Math.max(0, 1 - Number(real.toFixed(2)) - Number(symbolic.toFixed(2))).toFixed(2)),
    },
    disc,
  };

  // 8. Lyapunov Exponent lambda
  const lyapunovExponent = computeLyapunovExponent(psychometrics);

  // 9. Thom Cusp Catastrophe: V(x) = x^4/4 + (alpha/2)x^2 + beta*x, Delta = 4*alpha^3 + 27*beta^2
  const cuspAlpha = Number(
    clamp(-(0.85 * psychometrics.trauma + 0.55 * psychometrics.entropy - 0.5), -1.5, 1.5).toFixed(3)
  );
  const cuspBeta = Number(
    clamp(
      (psychometrics.rsi.real - psychometrics.rsi.symbolic) * 0.9 +
        (0.5 - psychometrics.stability) * 0.45,
      -1.5,
      1.5
    ).toFixed(3)
  );
  const cuspDiscriminant = Number(
    (4 * Math.pow(cuspAlpha, 3) + 27 * Math.pow(cuspBeta, 2)).toFixed(4)
  );
  const inBifurcationZone = cuspAlpha < 0 && cuspDiscriminant <= 0;

  // 10. Ising Spin-Coupling Constant J_ij
  const isingCouplingJ = Number(
    clamp(
      (borromeanStabilityIndex - 0.5) * 1.4 -
        psychometrics.trauma * 0.65 +
        psychometrics.stability * 0.45,
      -1,
      1
    ).toFixed(3)
  );
  const couplingRegime: DialecticTelemetry["couplingRegime"] =
    isingCouplingJ > 0.3
      ? "ferromagnetic_blend"
      : isingCouplingJ < -0.25
      ? "borromean_repulsion"
      : "transitional";

  const dominantRegister: LacanianRegister =
    psychometrics.rsi.real >= psychometrics.rsi.symbolic &&
    psychometrics.rsi.real >= psychometrics.rsi.imaginary
      ? "Real"
      : psychometrics.rsi.symbolic >= psychometrics.rsi.imaginary
      ? "Symbolic"
      : "Imaginary";

  const ocean = deriveDefaultOceanFromDisc(disc);
  const darkTriad = deriveDefaultDarkTriad(disc);
  const biases = deriveDefaultBiases(disc);
  const discourse: LacanianDiscourse =
    disc.D >= 0.68
      ? "Master"
      : disc.C >= 0.68
      ? "University"
      : disc.S >= 0.68
      ? "Analyst"
      : "Hysteric";

  const darkComposite = computeDarkTriadComposite(darkTriad);
  const groupDissonance = clamp01(psychometrics.trauma * 0.65 + psychometrics.entropy * 0.35);
  const seldonCrisisScore = Number(
    clamp01(
      psychometrics.trauma * 0.38 +
        psychometrics.entropy * 0.26 +
        groupDissonance * 0.2 +
        darkComposite * 0.16
    ).toFixed(3)
  );
  const seldonAlert: DialecticTelemetry["seldonAlert"] =
    seldonCrisisScore >= 0.75
      ? "CRISIS"
      : seldonCrisisScore >= 0.52
      ? "ALERT"
      : "NOMINAL";

  return {
    psychometrics,
    shannonEntropy,
    lexicalDiversity,
    punctuationTurbulence,
    borromeanStabilityIndex,
    dominantRegister,
    lyapunovExponent,
    cuspAlpha,
    cuspBeta,
    cuspDiscriminant,
    inBifurcationZone,
    isingCouplingJ,
    couplingRegime,
    discourse,
    ocean,
    darkTriad,
    biases,
    seldonCrisisScore,
    seldonAlert,
  };
}

export function analyzeTextPsychometrics(text: string): PsychometricState {
  return evaluateMcKenneyLacanCalculus(text).psychometrics;
}

const BIAS_META: Record<
  keyof CognitiveBiasProfile,
  { name: string; glyph: string }
> = {
  confirmation: { name: "Confirmation Bias", glyph: "⟳" },
  anchoring: { name: "Anchoring", glyph: "⚓" },
  scarcity: { name: "Scarcity Bias", glyph: "»" },
  sunkCost: { name: "Sunk Cost", glyph: "↺" },
  authority: { name: "Authority Bias", glyph: "⚖" },
  optimism: { name: "Optimism Bias", glyph: "☀" },
  affectHeuristic: { name: "Affect Heuristic", glyph: "◈" },
};

export function buildActorPsychometricDossier(
  actor: ActorConfig
): ActorPsychometricDossier {
  const disc: DISCProfile = {
    D: clamp01(actor.disc?.D ?? 0.5),
    I: clamp01(actor.disc?.I ?? 0.5),
    S: clamp01(actor.disc?.S ?? 0.5),
    C: clamp01(actor.disc?.C ?? 0.5),
  };
  const ocean = actor.ocean ?? deriveDefaultOceanFromDisc(disc);
  const darkTriad = actor.darkTriad ?? deriveDefaultDarkTriad(disc);
  const darkTriadComposite = computeDarkTriadComposite(darkTriad);
  const biases = actor.biases ?? deriveDefaultBiases(disc);
  const biasSusceptibility = computeBiasSusceptibilityScore(biases);

  let dominantDarkTriad: "Mach" | "Narc" | "Psyc" | null = null;
  const maxDt = Math.max(
    darkTriad.machiavellianism,
    darkTriad.narcissism,
    darkTriad.psychopathy
  );
  if (maxDt >= 0.55) {
    if (darkTriad.machiavellianism === maxDt) dominantDarkTriad = "Mach";
    else if (darkTriad.narcissism === maxDt) dominantDarkTriad = "Narc";
    else dominantDarkTriad = "Psyc";
  }

  let dominantBias: ActorPsychometricDossier["dominantBias"] = null;
  const biasEntries = Object.entries(biases) as Array<
    [keyof CognitiveBiasProfile, number]
  >;
  biasEntries.sort((a, b) => b[1] - a[1]);
  if (biasEntries[0] && biasEntries[0][1] >= 0.55) {
    const [key, score] = biasEntries[0];
    dominantBias = {
      key,
      name: BIAS_META[key].name,
      glyph: BIAS_META[key].glyph,
      score: Number(score.toFixed(2)),
    };
  }

  const discourse: LacanianDiscourse =
    actor.discourse ??
    (disc.D >= 0.7
      ? "Master"
      : disc.C >= 0.72
      ? "University"
      : disc.S >= 0.72
      ? "Analyst"
      : "Hysteric");
  const discourseSpec = getDiscourseSpecification(discourse);

  const gruResetGate = Number(
    clamp(sigmoid(2.2 * ocean.O + 1.4 * ocean.N - 1.6), 0.05, 0.95).toFixed(3)
  );
  const gruUpdateGate = Number(
    clamp(sigmoid(2.0 * ocean.C + 1.1 * disc.S - 1.4), 0.05, 0.95).toFixed(3)
  );

  return {
    actorId: actor.id,
    actorName: actor.name,
    disc,
    ocean,
    darkTriad,
    darkTriadComposite,
    dominantDarkTriad,
    biases,
    biasSusceptibility,
    dominantBias,
    discourse,
    discourseSpec,
    gruResetGate,
    gruUpdateGate,
  };
}

// ============================================================================
// Harmonic & Neo-Riemannian Engine
// ============================================================================

function selectModeFromPsychometrics(psych: PsychometricState): {
  mode: string;
  scaleIntervals: number[];
  initialQuality: "major" | "minor";
  dominantRegister: LacanianRegister;
} {
  const { real, symbolic, imaginary } = psych.rsi;
  const dominantRegister: LacanianRegister =
    real >= symbolic && real >= imaginary
      ? "Real"
      : symbolic >= imaginary
      ? "Symbolic"
      : "Imaginary";

  if (dominantRegister === "Real") {
    if (psych.trauma >= 0.78) {
      return {
        mode: "Phrygian",
        scaleIntervals: [0, 1, 3, 5, 7, 8, 10],
        initialQuality: "minor",
        dominantRegister,
      };
    }
    return {
      mode: "Aeolian",
      scaleIntervals: [0, 2, 3, 5, 7, 8, 10],
      initialQuality: "minor",
      dominantRegister,
    };
  }
  if (dominantRegister === "Imaginary") {
    return {
      mode: "Lydian",
      scaleIntervals: [0, 2, 4, 6, 7, 9, 11],
      initialQuality: "major",
      dominantRegister,
    };
  }
  if (psych.trauma >= 0.55) {
    return {
      mode: "Dorian",
      scaleIntervals: [0, 2, 3, 5, 7, 9, 10],
      initialQuality: "minor",
      dominantRegister,
    };
  }
  return {
    mode: "Ionian",
    scaleIntervals: [0, 2, 4, 5, 7, 9, 11],
    initialQuality: "major",
    dominantRegister,
  };
}

function applyNeoRiemannianOp(
  rootPc: number,
  quality: "major" | "minor",
  op: string
): { rootPc: number; quality: "major" | "minor" } {
  const mod12 = (n: number) => ((n % 12) + 12) % 12;
  let r = mod12(rootPc);
  let q = quality;

  const step = (single: string) => {
    if (single === "P") {
      q = q === "major" ? "minor" : "major";
    } else if (single === "L") {
      if (q === "major") {
        r = mod12(r + 4);
        q = "minor";
      } else {
        r = mod12(r + 8);
        q = "major";
      }
    } else if (single === "R") {
      if (q === "major") {
        r = mod12(r + 9);
        q = "minor";
      } else {
        r = mod12(r + 3);
        q = "major";
      }
    }
  };

  if (op === "SLIDE") {
    r = q === "major" ? mod12(r + 1) : mod12(r + 11);
    q = q === "major" ? "minor" : "major";
    return { rootPc: r, quality: q };
  }
  for (const ch of op) {
    if (ch === "P" || ch === "L" || ch === "R") step(ch);
  }
  return { rootPc: r, quality: q };
}

function buildExtendedChordEvent(
  measure: number,
  rootPc: number,
  quality: "major" | "minor" | "diminished" | "augmented",
  suffix: string,
  intervals: number[],
  operation: string,
  preferFlat: boolean
): ChordEvent {
  const pc = ((rootPc % 12) + 12) % 12;
  const rootName = (preferFlat ? NOTE_NAMES_FLAT : NOTE_NAMES_SHARP)[pc];
  const tones = Array.from(
    new Set(intervals.map((iv) => (((pc + iv) % 12) + 12) % 12))
  );
  return {
    measure,
    rootMidi: 48 + pc,
    symbol: `${rootName}${suffix}`,
    quality,
    operation,
    tones,
  };
}

function buildChordEvent(
  measure: number,
  rootPc: number,
  quality: "major" | "minor",
  operation: string,
  preferFlat: boolean
): ChordEvent {
  return buildExtendedChordEvent(
    measure,
    rootPc,
    quality,
    quality === "minor" ? "m" : "",
    quality === "major" ? [0, 4, 7] : [0, 3, 7],
    operation,
    preferFlat
  );
}

export function buildGenreAwareProgression(params: {
  style: OrchestrationStyle;
  rootPc: number;
  initialQuality: "major" | "minor";
  dominantRegister: LacanianRegister;
  barCount: number;
  preferFlat: boolean;
  sceneIndex?: number;
  calculusAuthority: number;
}): ChordEvent[] {
  const {
    style,
    rootPc,
    initialQuality,
    dominantRegister,
    barCount,
    preferFlat,
    sceneIndex = 0,
    calculusAuthority,
  } = params;
  const mod12 = (n: number) => ((n % 12) + 12) % 12;
  const progression: ChordEvent[] = [];

  // At high calculus authority (>= 0.85) or for Romantic/Neo-Riemannian genres, use Neo-Riemannian cycle
  if (
    style.harmonySystem === "romantic_neoriemannian" ||
    calculusAuthority >= 0.85
  ) {
    let curPc = rootPc;
    let curQuality: "major" | "minor" = initialQuality;
    const opPalette =
      dominantRegister === "Real"
        ? ["I", "PLP", "P", "L", "PL", "PR", "SLIDE", "P"]
        : dominantRegister === "Imaginary"
        ? ["I", "L", "R", "PL", "L", "R", "LR", "I"]
        : ["I", "R", "LR", "L", "P", "R", "LR", "I"];
    for (let m = 0; m < barCount; m++) {
      const op =
        m === 0 || m === barCount - 1
          ? "I"
          : opPalette[(m + sceneIndex) % opPalette.length];
      if (m === 0 || m === barCount - 1) {
        curPc = rootPc;
        curQuality = initialQuality;
      } else {
        const next = applyNeoRiemannianOp(curPc, curQuality, op);
        curPc = next.rootPc;
        curQuality = next.quality;
      }
      if (style.id === "grand_opera" && m === barCount - 2) {
        // Dramatic opera diminished-7th climax before tonic
        progression.push(
          buildExtendedChordEvent(
            m,
            mod12(rootPc + 11),
            "diminished",
            "dim7",
            [0, 3, 6, 9],
            "vii°7",
            preferFlat
          )
        );
      } else if (style.id === "chamber_romantic" && m % 4 === 2) {
        progression.push(
          buildExtendedChordEvent(
            m,
            curPc,
            curQuality,
            curQuality === "minor" ? "m9" : "maj9",
            curQuality === "minor" ? [0, 3, 7, 10, 2] : [0, 4, 7, 11, 2],
            op,
            preferFlat
          )
        );
      } else {
        progression.push(buildChordEvent(m, curPc, curQuality, op, preferFlat));
      }
    }
    return progression;
  }

  if (style.harmonySystem === "jazz_extended") {
    const isCool = style.id === "cool_quartet";
    const cycle: Array<{
      offset: number;
      quality: "major" | "minor" | "diminished";
      suffix: string;
      intervals: number[];
      op: string;
    }> = isCool
      ? [
          { offset: 0, quality: "minor", suffix: "m9", intervals: [0, 3, 7, 10, 2], op: "i9" },
          { offset: 5, quality: "major", suffix: "13", intervals: [0, 4, 7, 10, 9], op: "IV13" },
          { offset: 2, quality: "minor", suffix: "m11", intervals: [0, 3, 7, 10, 5], op: "ii11" },
          { offset: 7, quality: "major", suffix: "7alt", intervals: [0, 4, 8, 10, 1], op: "V7alt" },
          { offset: 3, quality: "major", suffix: "maj9", intervals: [0, 4, 7, 11, 2], op: "bIIImaj9" },
          { offset: 8, quality: "major", suffix: "maj7#11", intervals: [0, 4, 7, 11, 6], op: "bVImaj7" },
          { offset: 1, quality: "major", suffix: "7#11", intervals: [0, 4, 7, 10, 6], op: "bII7sub" },
          { offset: 0, quality: "minor", suffix: "m6/9", intervals: [0, 3, 7, 9, 2], op: "i6/9" },
        ]
      : [
          { offset: 0, quality: "minor", suffix: "mMaj7", intervals: [0, 3, 7, 11], op: "i(maj7)" },
          { offset: 0, quality: "minor", suffix: "m7", intervals: [0, 3, 7, 10], op: "i7" },
          { offset: 5, quality: "minor", suffix: "m9", intervals: [0, 3, 7, 10, 2], op: "iv9" },
          { offset: 2, quality: "diminished", suffix: "m7b5", intervals: [0, 3, 6, 10], op: "iiø7" },
          { offset: 7, quality: "major", suffix: "7alt", intervals: [0, 4, 8, 10, 3], op: "V7alt" },
          { offset: 8, quality: "major", suffix: "maj7", intervals: [0, 4, 7, 11], op: "bVImaj7" },
          { offset: 1, quality: "major", suffix: "7b9", intervals: [0, 4, 7, 10, 1], op: "bII7sub" },
          { offset: 0, quality: "minor", suffix: "m9", intervals: [0, 3, 7, 10, 2], op: "i9" },
        ];
    for (let m = 0; m < barCount; m++) {
      const step =
        m === barCount - 1
          ? cycle[cycle.length - 1]
          : cycle[(m + sceneIndex) % cycle.length];
      progression.push(
        buildExtendedChordEvent(
          m,
          mod12(rootPc + step.offset),
          step.quality,
          step.suffix,
          step.intervals,
          step.op,
          preferFlat
        )
      );
    }
    return progression;
  }

  if (style.harmonySystem === "baroque_functional") {
    const isFanfare = style.id === "brass_fanfare";
    const cycle: Array<{
      offset: number;
      quality: "major" | "minor" | "diminished";
      suffix: string;
      intervals: number[];
      op: string;
    }> = isFanfare
      ? [
          { offset: 0, quality: "major", suffix: "5", intervals: [0, 7, 0], op: "I5" },
          { offset: 5, quality: "major", suffix: "", intervals: [0, 4, 7], op: "IV" },
          { offset: 7, quality: "major", suffix: "sus4", intervals: [0, 5, 7], op: "Vsus4" },
          { offset: 7, quality: "major", suffix: "7", intervals: [0, 4, 7, 10], op: "V7" },
          { offset: 10, quality: "major", suffix: "", intervals: [0, 4, 7], op: "bVII" },
          { offset: 2, quality: "major", suffix: "7", intervals: [0, 4, 7, 10], op: "V/V" },
          { offset: 7, quality: "major", suffix: "", intervals: [0, 4, 7], op: "V" },
          { offset: 0, quality: "major", suffix: "", intervals: [0, 4, 7], op: "I" },
        ]
      : [
          { offset: 0, quality: "minor", suffix: "m", intervals: [0, 3, 7], op: "i" },
          { offset: 5, quality: "minor", suffix: "m", intervals: [0, 3, 7], op: "iv" },
          { offset: 10, quality: "major", suffix: "", intervals: [0, 4, 7], op: "VII" },
          { offset: 3, quality: "major", suffix: "", intervals: [0, 4, 7], op: "III" },
          { offset: 8, quality: "major", suffix: "", intervals: [0, 4, 7], op: "VI" },
          { offset: 2, quality: "diminished", suffix: "dim7", intervals: [0, 3, 6, 9], op: "ii°7" },
          { offset: 7, quality: "major", suffix: "7", intervals: [0, 4, 7, 10], op: "V7" },
          { offset: 0, quality: "minor", suffix: "m", intervals: [0, 3, 7], op: "i" },
        ];
    for (let m = 0; m < barCount; m++) {
      const step =
        m === barCount - 1
          ? cycle[cycle.length - 1]
          : cycle[m % cycle.length];
      progression.push(
        buildExtendedChordEvent(
          m,
          mod12(rootPc + step.offset),
          step.quality,
          step.suffix,
          step.intervals,
          step.op,
          preferFlat
        )
      );
    }
    return progression;
  }

  if (style.harmonySystem === "impressionist_planing") {
    const cycle: Array<{
      offset: number;
      quality: "major" | "minor";
      suffix: string;
      intervals: number[];
      op: string;
    }> = [
      { offset: 0, quality: "major", suffix: "maj9", intervals: [0, 4, 7, 11, 2], op: "PLANE-I" },
      { offset: 2, quality: "major", suffix: "9#11", intervals: [0, 4, 6, 10, 2], op: "WT+2" },
      { offset: 4, quality: "major", suffix: "maj7#11", intervals: [0, 4, 6, 11, 7], op: "WT+4" },
      { offset: 6, quality: "major", suffix: "sus2", intervals: [0, 2, 7, 9], op: "LYD-6" },
      { offset: 9, quality: "minor", suffix: "m11", intervals: [0, 3, 7, 10, 5], op: "QUART" },
      { offset: 5, quality: "major", suffix: "maj9", intervals: [0, 4, 7, 11, 2], op: "PLANE-IV" },
      { offset: 10, quality: "major", suffix: "add9", intervals: [0, 4, 7, 2], op: "PLANE-bVII" },
      { offset: 0, quality: "major", suffix: "maj9", intervals: [0, 4, 7, 11, 2], op: "LYD-I" },
    ];
    for (let m = 0; m < barCount; m++) {
      const step =
        m === barCount - 1 ? cycle[cycle.length - 1] : cycle[m % cycle.length];
      progression.push(
        buildExtendedChordEvent(
          m,
          mod12(rootPc + step.offset),
          step.quality,
          step.suffix,
          step.intervals,
          step.op,
          preferFlat
        )
      );
    }
    return progression;
  }

  if (style.harmonySystem === "modal_drone") {
    const cycle: Array<{
      offset: number;
      quality: "major" | "minor";
      suffix: string;
      intervals: number[];
      op: string;
    }> = [
      { offset: 0, quality: "minor", suffix: "sus2", intervals: [0, 2, 7, 10], op: "DRONE-i" },
      { offset: 10, quality: "major", suffix: "add9", intervals: [0, 4, 7, 2], op: "bVII" },
      { offset: 5, quality: "major", suffix: "sus2", intervals: [0, 2, 7], op: "IVsus2" },
      { offset: 0, quality: "minor", suffix: "m7", intervals: [0, 3, 7, 10], op: "i7" },
      { offset: 3, quality: "major", suffix: "add9", intervals: [0, 4, 7, 2], op: "bIII" },
      { offset: 7, quality: "minor", suffix: "m7", intervals: [0, 3, 7, 10], op: "v7" },
      { offset: 10, quality: "major", suffix: "5", intervals: [0, 7, 2], op: "bVII5" },
      { offset: 0, quality: "minor", suffix: "5", intervals: [0, 7, 3], op: "DRONE-I" },
    ];
    for (let m = 0; m < barCount; m++) {
      const step =
        m === barCount - 1 ? cycle[cycle.length - 1] : cycle[m % cycle.length];
      progression.push(
        buildExtendedChordEvent(
          m,
          mod12(rootPc + step.offset),
          step.quality,
          step.suffix,
          step.intervals,
          step.op,
          preferFlat
        )
      );
    }
    return progression;
  }

  // dark_kinetic: Phrygian flat-II, tritone pivot, dark minor-9th pedal
  const darkCycle: Array<{
    offset: number;
    quality: "major" | "minor" | "diminished";
    suffix: string;
    intervals: number[];
    op: string;
  }> = [
    { offset: 0, quality: "minor", suffix: "m9", intervals: [0, 3, 7, 10, 2], op: "i-PEDAL" },
    { offset: 1, quality: "major", suffix: "maj7", intervals: [0, 4, 7, 11], op: "PHRYG-bII" },
    { offset: 0, quality: "minor", suffix: "5", intervals: [0, 7, 1], op: "i5b9" },
    { offset: 6, quality: "diminished", suffix: "dim7", intervals: [0, 3, 6, 10], op: "TRITONE" },
    { offset: 8, quality: "major", suffix: "maj7#11", intervals: [0, 4, 7, 11, 6], op: "bVI" },
    { offset: 5, quality: "minor", suffix: "m7", intervals: [0, 3, 7, 10], op: "iv7" },
    { offset: 1, quality: "major", suffix: "5", intervals: [0, 7, 4], op: "bII5" },
    { offset: 0, quality: "minor", suffix: "m", intervals: [0, 3, 7], op: "i-CUT" },
  ];
  for (let m = 0; m < barCount; m++) {
    const step =
      m === barCount - 1
        ? darkCycle[darkCycle.length - 1]
        : darkCycle[m % darkCycle.length];
    progression.push(
      buildExtendedChordEvent(
        m,
        mod12(rootPc + step.offset),
        step.quality,
        step.suffix,
        step.intervals,
        step.op,
        preferFlat
      )
    );
  }
  return progression;
}

function parseBeatsPerMeasure(timeSig: string): number {
  const [numStr, denStr] = String(timeSig || "4/4").split("/");
  const num = Number(numStr) || 4;
  const den = Number(denStr) || 4;
  if (den === 8) return Math.max(2, Math.round(num / 2));
  return Math.max(2, Math.min(12, num));
}

function computeRealizedAudit(
  notes: ScoreNote[],
  chordTones: number[],
  beatsPerMeasure: number,
  urliniePc: number
): RealizedMeasureAudit {
  if (notes.length === 0) {
    return {
      noteCount: 0,
      restRatio: 1,
      meanIntervalSemitones: 0,
      maxLeapSemitones: 0,
      dissonanceRatio: 0,
      syncopationRatio: 0,
      urlinieAnchored: false,
    };
  }
  const sorted = [...notes].sort((a, b) => a.startBeat - b.startBeat);
  let soundedBeats = 0;
  let totalLeap = 0;
  let maxLeap = 0;
  let dissonantCount = 0;
  let syncopatedCount = 0;
  let urlinieAnchored = false;
  const chordSet = new Set(chordTones.map((t) => ((t % 12) + 12) % 12));

  for (let i = 0; i < sorted.length; i++) {
    const n = sorted[i];
    soundedBeats += Math.max(0, n.durationBeats);
    const pc = ((n.midi % 12) + 12) % 12;
    if (pc === ((urliniePc % 12) + 12) % 12) urlinieAnchored = true;
    if (!chordSet.has(pc)) dissonantCount += 1;
    const beatFrac = Math.abs(n.startBeat - Math.round(n.startBeat));
    if (beatFrac >= 0.15) syncopatedCount += 1;
    if (i > 0) {
      const leap = Math.abs(n.midi - sorted[i - 1].midi);
      totalLeap += leap;
      if (leap > maxLeap) maxLeap = leap;
    }
  }

  const restRatio = clamp01(1 - soundedBeats / Math.max(1, beatsPerMeasure));
  const meanIntervalSemitones =
    sorted.length > 1 ? totalLeap / (sorted.length - 1) : 0;

  return {
    noteCount: sorted.length,
    restRatio: Number(restRatio.toFixed(2)),
    meanIntervalSemitones: Number(meanIntervalSemitones.toFixed(2)),
    maxLeapSemitones: maxLeap,
    dissonanceRatio: Number((dissonantCount / sorted.length).toFixed(2)),
    syncopationRatio: Number((syncopatedCount / sorted.length).toFixed(2)),
    urlinieAnchored,
  };
}

function buildDynamicMarking(trauma: number, dominance: number): string {
  const energy = trauma * 0.6 + dominance * 0.4;
  if (energy >= 0.82) return "ff";
  if (energy >= 0.66) return "f";
  if (energy >= 0.5) return "mf";
  if (energy >= 0.34) return "mp";
  return "p";
}

function splitTextIntoBarPhrases(text: string, barCount: number): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean || barCount <= 0) return [];
  const words = clean.split(" ");
  const phrases: string[] = [];
  const wordsPerBar = Math.max(2, Math.ceil(words.length / barCount));
  for (let b = 0; b < barCount; b++) {
    const slice = words.slice(b * wordsPerBar, (b + 1) * wordsPerBar).join(" ").trim();
    if (slice) phrases.push(slice);
  }
  return phrases;
}

function buildSpeakerAlignedBarLyrics(
  actors: ActorConfig[],
  barCount: number,
  lyricText: string,
  stagingContext?: PlayStagingContext | null
): Map<string, Map<number, string>> {
  const map = new Map<string, Map<number, string>>();
  for (const a of actors) map.set(a.id, new Map<number, string>());

  const libretto = extractPerformanceLibretto({
    rawText: lyricText,
    staging: stagingContext,
  });
  if (libretto.spokenLines.length === 0) return map;

  // Group lines per matched actor
  const linesByActor = new Map<string, string[]>();
  for (const line of libretto.spokenLines) {
    const matched = findMatchingActor(actors, line.speaker) ?? actors[0];
    if (!matched) continue;
    const arr = linesByActor.get(matched.id) ?? [];
    arr.push(line.text);
    linesByActor.set(matched.id, arr);
  }

  // Assign each actor's lines across measures cleanly so every singing actor gets their own bars
  const activeActorIds = actors
    .map((a) => a.id)
    .filter((id) => (linesByActor.get(id)?.length ?? 0) > 0);

  if (activeActorIds.length === 1) {
    const onlyId = activeActorIds[0];
    const combined = (linesByActor.get(onlyId) ?? []).join(" ");
    const phrases = splitTextIntoBarPhrases(combined, barCount);
    const barMap = map.get(onlyId)!;
    phrases.forEach((p, idx) => {
      if (idx < barCount) barMap.set(idx, p);
    });
    return map;
  }

  // Multiple speakers: allocate sequential turn windows across barCount
  const totalLines = libretto.spokenLines.length;
  libretto.spokenLines.forEach((line, lineIdx) => {
    const matched = findMatchingActor(actors, line.speaker) ?? actors[0];
    if (!matched) return;
    const barMap = map.get(matched.id)!;
    const startBar = Math.min(
      barCount - 1,
      Math.floor((lineIdx / Math.max(1, totalLines)) * barCount)
    );
    const endBar = Math.min(
      barCount,
      Math.max(
        startBar + 1,
        Math.floor(((lineIdx + 1) / Math.max(1, totalLines)) * barCount)
      )
    );
    const span = Math.max(1, endBar - startBar);
    const phrases = splitTextIntoBarPhrases(line.text, span);
    phrases.forEach((p, offset) => {
      const targetBar = Math.min(barCount - 1, startBar + offset);
      const existing = barMap.get(targetBar);
      barMap.set(targetBar, existing ? `${existing} / ${p}` : p);
    });
  });

  return map;
}

// ============================================================================
// Core Score Generator
// ============================================================================

export interface GenerateScoreInput {
  title: string;
  psychometrics: PsychometricState;
  styleId: string;
  actors: ActorConfig[];
  keyRoot?: string;
  timeSignature?: string;
  tempoOverride?: number;
  articulationOverride?: Articulation;
  barCount?: number;
  singText?: boolean;
  vocalStyle?: VocalStyle;
  lyricText?: string;
  stagingContext?: PlayStagingContext | null;
  sceneIndex?: number;
  totalScenes?: number;
  priorLyapunov?: number;
  calculusAuthority?: number;
  leitmotifPitchClasses?: Record<string, number[]>;
  forcedScansionMeasures?: number[];
  cueSheet?: DialogueCueSheet | null;
  measureTimings?: MeasureTiming[];
}

export function generateOrchestratedScore(
  input: GenerateScoreInput
): GeneratedScore {
  const style =
    ORCHESTRATION_STYLES.find((s) => s.id === input.styleId) ??
    ORCHESTRATION_STYLES[0];
  const keyRoot = input.keyRoot || "D";
  const timeSignature = input.timeSignature || style.defaultTimeSignature || "4/4";
  const beatsPerMeasure = parseBeatsPerMeasure(timeSignature);
  const calculusAuthority = clamp01(input.calculusAuthority ?? 0.5);
  const psych = input.psychometrics;
  const vocalStyle: VocalStyle = input.vocalStyle ?? "art_song";
  const lyricText = input.lyricText ?? "";

  const actors: ActorConfig[] =
    input.actors && input.actors.length > 0
      ? input.actors
      : SCENARIO_PRESETS[0].actors.slice(0, 2);

  // Per-character vocal profile activates singing even if global singText is false
  const anyActorSings = actors.some(
    (a) => a.vocalProfile && a.vocalProfile.mode !== "spoken"
  );
  const effectiveSingText = Boolean(input.singText || anyActorSings);

  const { mode, scaleIntervals, initialQuality, dominantRegister } =
    selectModeFromPsychometrics(psych);
  const preferFlat = FLAT_KEYS.has(keyRoot);
  const rootPc = ROOT_TO_PC[keyRoot] ?? 2;

  const lyapunov = computeLyapunovExponent(psych);
  const priorLyapunov = input.priorLyapunov ?? lyapunov * 0.85;
  const dLambdaDt = Number((lyapunov - priorLyapunov).toFixed(3));

  const tempoRaw =
    typeof input.tempoOverride === "number" && Number.isFinite(input.tempoOverride)
      ? input.tempoOverride
      : Math.round(
          style.baseTempo *
            (0.9 + psych.entropy * 0.22 - psych.stability * 0.08 + psych.disc.D * 0.06)
        );
  const baseTempo = clamp(tempoRaw, 42, 240);

  // Speech-First Synchronization: derive exact variable-tempo MeasureTiming[] from real DialogueCueSheet
  let resolvedMeasureTimings: MeasureTiming[] | undefined = input.measureTimings;
  let resolvedSyncMetrics: SyncQualityMetrics | null = null;
  let tempo = baseTempo;
  let barCount = Math.max(4, Math.min(256, Math.round(input.barCount ?? 16)));

  if (!resolvedMeasureTimings && input.cueSheet && input.cueSheet.cues.length > 0) {
    const compiledMap = compileDialogueTempoMap(input.cueSheet, {
      baseTempo,
      beatsPerMeasure,
      scenePsychometrics: psych,
      maxBars: 256,
    });
    resolvedMeasureTimings = compiledMap.measureTimings;
    resolvedSyncMetrics = compiledMap.syncMetrics;
    barCount = compiledMap.barCount;
    tempo = compiledMap.effectiveTempo;
  } else if (resolvedMeasureTimings && resolvedMeasureTimings.length > 0) {
    barCount = Math.max(4, Math.min(256, resolvedMeasureTimings.length));
    tempo = Math.round(
      resolvedMeasureTimings.reduce((s, m) => s + m.tempo, 0) /
        resolvedMeasureTimings.length
    );
    if (input.cueSheet) {
      resolvedSyncMetrics = computeSyncQualityMetrics(
        input.cueSheet,
        resolvedMeasureTimings
      );
    }
  }

  // Borromean Stability Index & Ising Coupling J
  const rsiDiff = Math.max(
    Math.abs(psych.rsi.real - psych.rsi.symbolic),
    Math.abs(psych.rsi.symbolic - psych.rsi.imaginary),
    Math.abs(psych.rsi.imaginary - psych.rsi.real)
  );
  const borromeanStabilityIndex = Number(clamp01(1 - rsiDiff).toFixed(2));
  const isingCouplingJ = Number(
    clamp(
      (borromeanStabilityIndex - 0.5) * 1.4 -
        psych.trauma * 0.65 +
        psych.stability * 0.45,
      -1,
      1
    ).toFixed(2)
  );
  const couplingRegime: DialecticTelemetry["couplingRegime"] =
    isingCouplingJ > 0.3
      ? "ferromagnetic_blend"
      : isingCouplingJ < -0.25
      ? "borromean_repulsion"
      : "transitional";

  const interactions = input.stagingContext?.interactions ?? [];
  const groupDissonance =
    interactions.length > 0
      ? Number(
          (
            interactions.reduce((s, e) => s + clamp01(e.dissonance), 0) /
            interactions.length
          ).toFixed(2)
        )
      : Number(clamp01(psych.trauma * 0.65 + psych.entropy * 0.35).toFixed(2));

  const arrhythmia = Number(
    clamp01(psych.entropy * 0.55 + Math.max(0, lyapunov) * 0.35).toFixed(2)
  );

  const dossiers = actors.map((a) => buildActorPsychometricDossier(a));
  const meanDarkTriad = Number(
    (
      dossiers.reduce((s, d) => s + d.darkTriadComposite, 0) /
      Math.max(1, dossiers.length)
    ).toFixed(2)
  );

  // Aggregate dominant biases across cast
  const biasTotals = new Map<string, number>();
  for (const d of dossiers) {
    for (const [k, v] of Object.entries(d.biases)) {
      const label = BIAS_META[k as keyof CognitiveBiasProfile]?.name ?? k;
      biasTotals.set(label, (biasTotals.get(label) ?? 0) + v / dossiers.length);
    }
  }
  const dominantBiases = Array.from(biasTotals.entries())
    .map(([name, score]) => ({ name, score: Number(score.toFixed(2)) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const schenkerianDecoupled = psych.entropy > 0.72;
  const schenkerianDegree = schenkerianDecoupled
    ? "3̂→2̂ (Decoupled)"
    : "5̂→4̂→3̂→2̂→1̂";
  const seldonCrisisScore = Number(
    clamp01(
      psych.trauma * 0.38 +
        psych.entropy * 0.26 +
        groupDissonance * 0.2 +
        meanDarkTriad * 0.16
    ).toFixed(2)
  );
  const seldonAlert: DialecticTelemetry["seldonAlert"] =
    seldonCrisisScore >= 0.75
      ? "CRISIS"
      : seldonCrisisScore >= 0.52
      ? "ALERT"
      : "NOMINAL";
  const clinicalHealth = Math.max(
    1,
    Math.min(10, Math.round((1 - seldonCrisisScore * 0.85) * 10))
  );
  const clinicalHealthLabel =
    clinicalHealth >= 8
      ? "Coherent"
      : clinicalHealth >= 5
      ? "Strained"
      : "Critical";

  const dialecticTelemetry: DialecticTelemetry = {
    borromeanStabilityIndex,
    isingCouplingJ,
    couplingRegime,
    groupDissonance,
    arrhythmia,
    dLambdaDt,
    momentumRegime:
      dLambdaDt > 0.18 || psych.trauma >= 0.8 ? "fracture_mfdcca" : "smooth_flow",
    schenkerianDegree,
    schenkerianDecoupled,
    clinicalHealth,
    clinicalHealthLabel,
    seldonAlert,
    seldonCrisisScore,
    meanDarkTriad,
    dominantBiases,
    interactions,
  };

  // Build genre-aware harmonic progression (6 dedicated harmony systems + Neo-Riemannian)
  const progression = buildGenreAwareProgression({
    style,
    rootPc,
    initialQuality,
    dominantRegister,
    barCount,
    preferFlat,
    sceneIndex: input.sceneIndex ?? 0,
    calculusAuthority,
  });

  const forcedScansions = new Set(input.forcedScansionMeasures ?? []);
  const speakerBarLyrics = buildSpeakerAlignedBarLyrics(
    actors,
    barCount,
    lyricText,
    input.stagingContext
  );
  const urlinieSteps = [7, 5, 4, 2, 0];

  const dynamicMarking = buildDynamicMarking(psych.trauma, psych.disc.D);

  const staves: ActorStave[] = actors.map((actor, actorIdx) => {
    const rawInst = (actor.instrumentId || "").trim();
    const normInst = rawInst.toLowerCase().replace(/[\s-]+/g, "_");
    const normToken = rawInst.toLowerCase().replace(/[._-]+/g, " ").replace(/\s+/g, " ").trim();
    const instrument =
      INSTRUMENTS.find((i) => i.id === rawInst || i.id === normInst) ??
      INSTRUMENTS.find(
        (i) =>
          i.name.toLowerCase() === normToken ||
          i.shortName.toLowerCase().replace(/[._-]+/g, " ").trim() === normToken
      ) ??
      INSTRUMENTS[actorIdx % INSTRUMENTS.length];
    const dossier = dossiers[actorIdx];
    const vocalProfile = resolveActorVocalProfile(
      actor,
      actorIdx,
      Boolean(input.singText),
      vocalStyle
    );
    const isSinging = vocalProfile.mode !== "spoken";
    const actorBarLyrics = speakerBarLyrics.get(actor.id);
    const leitmotifPcs = input.leitmotifPitchClasses?.[actor.id];
    const actorSeed = deterministicHash(`${actor.id}:${dossier.discourse}:${keyRoot}`);

    // Find Gottman partner from interactions
    const partnerEdge = interactions.find(
      (e) =>
        e.source.toLowerCase() === actor.name.toLowerCase() ||
        e.target.toLowerCase() === actor.name.toLowerCase()
    );
    const gottmanPartner = partnerEdge
      ? partnerEdge.source.toLowerCase() === actor.name.toLowerCase()
        ? partnerEdge.target
        : partnerEdge.source
      : null;
    const gottmanInfluence = partnerEdge
      ? Number(
          (
            (partnerEdge.relationType === "tension_bond" ? -1 : 1) *
            partnerEdge.dissonance *
            0.85
          ).toFixed(2)
        )
      : 0;

    const midMidi = Math.round((instrument.minMidi + instrument.maxMidi) / 2);
    const measures: StaveMeasure[] = [];

    for (let m = 0; m < barCount; m++) {
      const chord = progression[m];
      const phrasePos = m / Math.max(1, barCount - 1);
      const timing = resolvedMeasureTimings?.[m];
      const localTrauma = timing
        ? Number(
            clamp01(
              timing.linePsychometrics.trauma +
                (dossier.darkTriadComposite - 0.35) * 0.08 * calculusAuthority
            ).toFixed(2)
          )
        : Number(
            clamp01(
              psych.trauma +
                Math.sin(phrasePos * Math.PI) * 0.12 +
                (dossier.darkTriadComposite - 0.35) * 0.14 * calculusAuthority
            ).toFixed(2)
          );
      const localEntropy = timing
        ? Number(
            clamp01(
              timing.linePsychometrics.entropy +
                (dossier.ocean.N - 0.5) * 0.06 * calculusAuthority
            ).toFixed(2)
          )
        : Number(
            clamp01(
              psych.entropy +
                Math.cos((m + actorIdx) * 0.9) * 0.08 +
                (dossier.ocean.N - 0.5) * 0.12 * calculusAuthority
            ).toFixed(2)
          );
      const localLyapunov = Number(
        clamp(lyapunov + (localTrauma - psych.trauma) * 0.8, -0.8, 1.5).toFixed(2)
      );

      // Exact Thom Cusp Catastrophe parameters & discriminant: 27*alpha^2 - 4*beta^3
      const cuspAlpha = Number(
        clamp((1 - localTrauma) * 1.4 - 0.55 + Math.sin(m * 1.3) * 0.25, -1.2, 1.2).toFixed(3)
      );
      const cuspBeta = Number(
        clamp(localTrauma * 1.55 + localEntropy * 0.65 - 0.35, -0.5, 2.0).toFixed(3)
      );
      const cuspDiscriminant = Number(
        (27 * cuspAlpha * cuspAlpha - 4 * cuspBeta * cuspBeta * cuspBeta).toFixed(3)
      );
      const isScansion =
        forcedScansions.has(m) ||
        Boolean(timing?.isCuspRupture) ||
        (cuspDiscriminant <= 0 && localTrauma >= 0.72 && (m % 3 === 1 || m === barCount - 2));
      const pointDeCapiton =
        m === barCount - 1 ||
        Boolean(timing?.isCadenceTail) ||
        (m > 0 && m % 4 === 3 && !isScansion);

      const urlinieOffset = urlinieSteps[Math.min(urlinieSteps.length - 1, Math.floor(phrasePos * urlinieSteps.length))];
      const urliniePc = (rootPc + urlinieOffset) % 12;
      const urlinieLabel = `${5 - Math.min(4, Math.floor(phrasePos * 5))}̂`;

      // Discourse-driven rhythmic & melodic template
      const discourse = dossier.discourse;
      const notes: ScoreNote[] = [];
      const baseArt: Articulation =
        input.articulationOverride ??
        (discourse === "Master"
          ? "marcato"
          : discourse === "University"
          ? "tenuto"
          : discourse === "Hysteric"
          ? "staccato"
          : style.defaultArticulation);

      // Leave breathing space beneath dense spoken dialogue; swell on pauses & cadence tail
      const speechBreathDelta =
        timing && !effectiveSingText
          ? timing.speechDensity >= 0.55
            ? -12
            : timing.isCadenceTail
            ? 4
            : timing.speechDensity <= 0.15
            ? 6
            : 0
          : 0;

      const baseVel = Math.round(
        clamp(
          58 +
            localTrauma * 28 +
            dossier.disc.D * 22 +
            speechBreathDelta +
            (discourse === "Master" ? 12 : discourse === "Analyst" ? -10 : 0) * calculusAuthority,
          34,
          122
        )
      );

      const chooseMidi = (degreeIdx: number, octaveShift = 0, chromaticOffset = 0): number => {
        const useLeitmotif = leitmotifPcs && leitmotifPcs.length > 0 && degreeIdx % 2 === 0;
        const pc = useLeitmotif
          ? leitmotifPcs[degreeIdx % leitmotifPcs.length]
          : chord.tones[degreeIdx % chord.tones.length] ??
            (rootPc + scaleIntervals[degreeIdx % scaleIntervals.length]) % 12;
        const target =
          Math.floor(midMidi / 12) * 12 +
          pc +
          octaveShift * 12 +
          chromaticOffset;
        return clamp(target, instrument.minMidi, instrument.maxMidi);
      };

      const pushNote = (
        midi: number,
        startBeat: number,
        durationBeats: number,
        velOffset = 0,
        art: Articulation = baseArt
      ) => {
        if (startBeat >= beatsPerMeasure) return;
        const dur = Math.min(durationBeats, beatsPerMeasure - startBeat);
        if (dur < 0.2) return;
        const clampedMidi = clamp(Math.round(midi), instrument.minMidi, instrument.maxMidi);
        const parts = midiToPitchParts(clampedMidi, preferFlat);
        notes.push({
          midi: clampedMidi,
          ...parts,
          startBeat: Number(startBeat.toFixed(2)),
          durationBeats: Number(dur.toFixed(2)),
          velocity: clamp(Math.round(baseVel + velOffset), 28, 127),
          articulation: art,
        });
      };

      // Dark Triad chromatic operators scaled by calculusAuthority
      const dtChrom =
        calculusAuthority >= 0.45
          ? dossier.dominantDarkTriad === "Psyc"
            ? 6 // tritone fracture
            : dossier.dominantDarkTriad === "Mach"
            ? 1 // semitone enclosure
            : 0
          : 0;
      const narcLift =
        calculusAuthority >= 0.45 && dossier.dominantDarkTriad === "Narc" ? 1 : 0;

      // Genre-First Rule: at default κ=50% (< 0.72), the genre's rhythmArchetype leads the
      // foreground groove & instrumentation idioms while psychometrics shape dynamics/nuance.
      // At κ >= 0.72, McKenney-Lacan Discourses & Thom Scansion cuts take primary rhythmic override.
      const calculusOverrideActive = calculusAuthority >= 0.72;
      const isBassRole =
        instrument.id === "upright_bass_pizz" ||
        instrument.id === "double_bass" ||
        instrument.id === "bassoon" ||
        (instrument.clef === "bass" && actorIdx > 0 && instrument.id !== "jazz_brush_kit" && instrument.id !== "timpani");
      const isCompingRole =
        instrument.id === "piano" ||
        instrument.id === "harpsichord" ||
        instrument.id === "harp" ||
        instrument.id === "acoustic_guitar" ||
        instrument.id === "ambient_electric_guitar";
      const isBrushKit = instrument.id === "jazz_brush_kit";
      const isTimpani = instrument.id === "timpani";
      const isAnalogSynth = instrument.id === "analog_synth";
      const isPipeOrgan = instrument.id === "pipe_organ";
      const nextChord = progression[(m + 1) % progression.length];

      if (calculusOverrideActive && isScansion) {
        // Sharp dramatic scansion cut: accented chord tone followed by stark silence
        pushNote(chooseMidi(0, narcLift, dtChrom > 0 ? 1 : 0), 0, 0.5, 16, "marcato");
        if (beatsPerMeasure >= 3) {
          pushNote(chooseMidi(1, 0, dtChrom), 2, 0.5, 10, "staccato");
        }
      } else if (calculusOverrideActive && discourse === "Analyst") {
        // Analyst: generous breathing rests (high rest ratio) & poised suspensions
        const anchorBeat = m % 2 === 0 ? 0 : 1;
        pushNote(chooseMidi((m + actorIdx) % 3, 0, 0), anchorBeat, 1.0, -6, "legato");
        if (m % 2 === 1 && beatsPerMeasure >= 4) {
          pushNote(chooseMidi((m + 2) % 3, 0, 0), 3.0, 0.5, -10, "tenuto");
        }
      } else if (calculusOverrideActive && discourse === "University") {
        // University: methodical continuous scalar exposition with minimal rests
        const subdiv = beatsPerMeasure >= 4 ? 0.5 : 1.0;
        const count = Math.floor(beatsPerMeasure / subdiv);
        for (let k = 0; k < count; k++) {
          const scaleIdx = (m * 2 + k + actorSeed) % scaleIntervals.length;
          const pc = (rootPc + scaleIntervals[scaleIdx]) % 12;
          const midi = Math.floor(midMidi / 12) * 12 + pc;
          pushNote(midi, k * subdiv, subdiv, k === 0 ? 6 : 0, "tenuto");
        }
      } else if (calculusOverrideActive && discourse === "Hysteric") {
        // Hysteric: syncopated off-beat questioning & wide leaps
        pushNote(chooseMidi(0, 0, 0), 0.5, 0.5, 8, "staccato");
        pushNote(chooseMidi(2, narcLift, dtChrom), 1.5, 1.0, 12, "marcato");
        if (beatsPerMeasure >= 4) {
          pushNote(chooseMidi(1, 0, dtChrom > 0 ? -1 : 0), 2.5, 0.5, 4, "staccato");
          pushNote(chooseMidi(0, 1, 0), 3.5, 0.5, 10, "marcato");
        }
      } else {
        // Genre-First Idiomatic Realization (17 archetypes) with psychometric nuance
        const arch = style.rhythmArchetype;
        const nuanceVel =
          discourse === "Master" ? 6 : discourse === "Analyst" ? -6 : 0;

        if (isBrushKit) {
          // Authentic Jazz Brush & Ride Kit: low MIDI = kick (38), mid = brush snare (48), high = swing ride (62/64)
          const rideBeats =
            arch === "cool_jazz_five"
              ? [0, 1, 1.5, 2, 3, 3.5, 4]
              : arch === "analog_sixteenth_pulse"
              ? [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5]
              : [0, 1, 1.5, 2, 3, 3.5];
          for (const rb of rideBeats) {
            if (rb < beatsPerMeasure) {
              const isOff = Math.abs(rb - Math.round(rb)) >= 0.25;
              pushNote(isOff ? 64 : 62, rb, 0.35, isOff ? -4 : 2, "staccato");
            }
          }
          // Kick + brushed backbeat snare on 2 and 4 (or 4 in 5/4)
          pushNote(38, 0, 0.4, 4, "tenuto");
          if (beatsPerMeasure >= 4) {
            pushNote(48, 1, 0.45, -2, "tenuto");
            pushNote(48, 3, 0.45, 0, "tenuto");
          }
        } else if (arch === "jazz_noir_swing" || arch === "cool_jazz_five") {
          if (isBassRole) {
            // Walking upright bass with chromatic approach tone into next chord root
            const targetNextRoot = nextChord.tones[0] ?? rootPc;
            for (let b = 0; b < beatsPerMeasure; b++) {
              const isApproach = b === beatsPerMeasure - 1;
              const pc = isApproach
                ? (targetNextRoot + (m % 2 === 0 ? 11 : 1)) % 12
                : chord.tones[b % chord.tones.length];
              const bassMidi = clamp(36 + pc, instrument.minMidi, Math.min(instrument.maxMidi, 54));
              pushNote(bassMidi, b, 0.85, b === 0 ? 8 : -2, "pizzicato");
            }
          } else if (isCompingRole) {
            // Syncopated jazz piano comping (sparse 7th/9th shell voicings on offbeats)
            const compHits = arch === "cool_jazz_five" ? [0, 1.5, 3.5] : [0.5, 2.5];
            for (const hb of compHits) {
              if (hb < beatsPerMeasure) {
                const thirdOrSeventh = chord.tones[(Math.floor(hb) + 1) % chord.tones.length];
                const ninthOrFifth = chord.tones[(Math.floor(hb) + 3) % chord.tones.length];
                const baseOct = Math.floor(midMidi / 12) * 12;
                pushNote(baseOct + thirdOrSeventh, hb, 0.75, -6, "tenuto");
                pushNote(baseOct + ninthOrFifth, hb, 0.75, -10, "tenuto");
              }
            }
          } else {
            // Sultry swung lead horn / clarinet phrasing with off-beat swing eighths & breathing space
            const phrase =
              arch === "cool_jazz_five"
                ? [
                    { b: 0, d: 1.0, idx: 0 },
                    { b: 1.5, d: 0.5, idx: 2 },
                    { b: 2.0, d: 1.0, idx: 3 },
                    { b: 3.5, d: 1.0, idx: 1 },
                  ]
                : m % 2 === 0
                ? [
                    { b: 0.5, d: 1.0, idx: 1 },
                    { b: 1.5, d: 0.5, idx: 3 },
                    { b: 2.0, d: 1.5, idx: 2 },
                  ]
                : [
                    { b: 0, d: 0.5, idx: 3 },
                    { b: 0.5, d: 1.0, idx: 4 % chord.tones.length },
                    { b: 2.5, d: 1.0, idx: 0 },
                  ];
            for (const step of phrase) {
              pushNote(
                chooseMidi((step.idx + m + actorIdx) % chord.tones.length, 0, step.b === 2.5 ? dtChrom : 0),
                step.b,
                step.d,
                nuanceVel + (step.b % 1 !== 0 ? 4 : 0),
                "legato"
              );
            }
          }
        } else if (arch === "baroque_motoric") {
          // Staggered Baroque fugal counterpoint + crisp motoric harpsichord/cello continuo + terraced dynamics
          const isTerracedForte = m % 4 >= 2;
          const terracedVel = isTerracedForte ? 10 : -8;
          if (!isCompingRole && !isBassRole && m === 0 && actorIdx >= 2) {
            // Stagger fugal entry: upper answer enters on bar 1
          } else {
            const step = isCompingRole || isBassRole ? 0.5 : m % 2 === actorIdx % 2 ? 0.5 : 1.0;
            const totalSteps = Math.floor(beatsPerMeasure / step);
            for (let k = 0; k < totalSteps; k++) {
              const deg = (k + m + actorIdx) % chord.tones.length;
              const octShift = isCompingRole && k % 4 === 2 ? 1 : 0;
              pushNote(
                chooseMidi(deg, octShift, 0),
                k * step,
                step * 0.8,
                (k % 2 === 0 ? 6 : -4) + terracedVel + nuanceVel,
                isCompingRole ? "staccato" : "marcato"
              );
            }
          }
        } else if (arch === "choral_cantus") {
          // Slow ceremonial cathedral pipe organ & vocal cantus firmus (sustained half/dotted-half notes)
          if (isPipeOrgan || isBassRole) {
            pushNote(
              clamp(36 + (chord.tones[0] ?? rootPc), instrument.minMidi, instrument.maxMidi),
              0,
              beatsPerMeasure,
              4,
              "legato"
            );
            if (isPipeOrgan) {
              pushNote(chooseMidi(2, 0, 0), 0, beatsPerMeasure, -4, "legato");
            }
          } else {
            const offset = actorIdx % 2 === 0 ? 0 : 1;
            const span = Math.max(1, beatsPerMeasure - offset);
            pushNote(chooseMidi((m + actorIdx) % chord.tones.length, 0, 0), offset, span, nuanceVel, "tenuto");
          }
        } else if (arch === "minimalist_ostinato") {
          // Relentless interlocking 8th/16th ostinato cells with 4-bar accent shift
          const subdiv = isCompingRole ? 0.25 : 0.5;
          const count = Math.floor(beatsPerMeasure / subdiv);
          const accentMod = m % 4 === 3 ? 3 : 4;
          for (let k = 0; k < count; k++) {
            const deg = (k + actorIdx) % chord.tones.length;
            pushNote(
              chooseMidi(deg, k % 6 === 5 ? 1 : 0, 0),
              k * subdiv,
              subdiv * 0.85,
              k % accentMod === 0 ? 10 : -6,
              "staccato"
            );
          }
        } else if (arch === "analog_sixteenth_pulse" || arch === "electro_hybrid_pulse") {
          const isSixteenth = arch === "analog_sixteenth_pulse";
          const isCaesuraBar = isSixteenth && m % 4 === 3;
          if (isAnalogSynth && actorIdx === 0) {
            const subdiv = isSixteenth ? 0.25 : 0.5;
            const count = Math.floor(beatsPerMeasure / subdiv);
            // Stark 1-beat silent drop-out caesura on every 4th bar
            const dropOutStart = isCaesuraBar ? count - 4 : count;
            for (let k = 0; k < dropOutStart; k++) {
              const pc =
                k % 4 === 3
                  ? chord.tones[1 % chord.tones.length]
                  : k % 8 === 5
                  ? (chord.tones[0] + 1) % 12 // dark Phrygian flat-II pulse accent
                  : chord.tones[0];
              const oct = k % 8 === 6 ? 52 : 40;
              pushNote(
                clamp(oct + pc, instrument.minMidi, instrument.maxMidi),
                k * subdiv,
                subdiv * 0.82,
                k % 4 === 0 ? 14 : -4,
                "staccato"
              );
            }
          } else if (isAnalogSynth || isBassRole) {
            // Upper-register analog synth harmonic pad/stabs clarifying Phrygian chords above the bass pulse
            const hiRoot = clamp(60 + (chord.tones[0] ?? rootPc), instrument.minMidi, instrument.maxMidi);
            const hiThird = clamp(60 + (chord.tones[1 % chord.tones.length] ?? rootPc), instrument.minMidi, instrument.maxMidi);
            const hiFifth = clamp(60 + (chord.tones[2 % chord.tones.length] ?? rootPc), instrument.minMidi, instrument.maxMidi);
            pushNote(hiRoot, 0, isCaesuraBar ? 1.5 : 1.75, 6, "marcato");
            pushNote(hiThird, 0, isCaesuraBar ? 1.5 : 1.75, 2, "tenuto");
            if (!isCaesuraBar && beatsPerMeasure >= 4) {
              pushNote(hiFifth, 2.0, 1.5, 4, "staccato");
              pushNote(hiThird + 12 <= instrument.maxMidi ? hiThird + 12 : hiThird, 3.0, 0.75, 0, "staccato");
            }
          } else if (isTimpani) {
            pushNote(clamp(36 + (chord.tones[0] ?? rootPc), instrument.minMidi, instrument.maxMidi), 0, 0.5, 14, "marcato");
            if (!isCaesuraBar && beatsPerMeasure >= 4) {
              pushNote(clamp(36 + (chord.tones[0] ?? rootPc), instrument.minMidi, instrument.maxMidi), 1.5, 0.4, 8, "staccato");
              pushNote(clamp(36 + ((chord.tones[0] + 7) % 12), instrument.minMidi, instrument.maxMidi), 2.5, 0.5, 10, "marcato");
            }
          } else if (isCompingRole) {
            // Crisp upper-register atmospheric guitar / piano pulse echoes (respecting bar-4 caesura)
            pushNote(chooseMidi(0, 1, 0), 0, isCaesuraBar ? 1.25 : 1.5, 6, "staccato");
            if (!isCaesuraBar && beatsPerMeasure >= 4) {
              pushNote(chooseMidi(2, 1, 0), 1.5, 0.75, 2, "staccato");
              pushNote(chooseMidi(1, 1, 0), 2.5, 1.0, 4, "legato");
            }
          } else {
            // Soaring tactile string melody above the analog bed
            pushNote(chooseMidi(m % chord.tones.length, 0, 0), 0, 2.0, 6 + nuanceVel, "legato");
            if (!isCaesuraBar && beatsPerMeasure >= 4) {
              pushNote(chooseMidi((m + 2) % chord.tones.length, 0, 0), 2.0, 2.0, 2 + nuanceVel, "marcato");
            }
          }
        } else if (arch === "spectral_stasis") {
          // Glacial multi-beat sustained pads + sparse crystalline accents
          if (isAnalogSynth || isBassRole || actorIdx === 0) {
            pushNote(chooseMidi(actorIdx % chord.tones.length, 0, 0), 0, beatsPerMeasure, -6, "legato");
          } else {
            const hitBeat = (m + actorIdx) % Math.max(2, beatsPerMeasure);
            pushNote(chooseMidi((m + 2) % chord.tones.length, 1, 0), hitBeat, Math.min(2.0, beatsPerMeasure - hitBeat), -10, "legato");
          }
        } else if (arch === "post_rock_swell") {
          // Bright shimmering delayed ambient electric guitar 8th arpeggios + brooding swells
          const swellBoost = Math.round((m / Math.max(1, barCount - 1)) * 20) - 8;
          if (instrument.id === "ambient_electric_guitar" || instrument.id === "piano") {
            const count = Math.floor(beatsPerMeasure / 0.5);
            for (let k = 0; k < count; k++) {
              pushNote(
                chooseMidi(
                  (k + m) % chord.tones.length,
                  instrument.id === "ambient_electric_guitar" ? 1 : k % 4 === 3 ? 1 : 0,
                  0
                ),
                k * 0.5,
                0.7,
                swellBoost - (k % 2 === 1 ? 5 : -2),
                "tenuto"
              );
            }
          } else {
            pushNote(chooseMidi(actorIdx % chord.tones.length, 0, 0), 0, beatsPerMeasure, swellBoost + 4, "tenuto");
          }
        } else if (arch === "impressionist_ripple" || arch === "ballad_barcarolle") {
          // Flowing 6/8 harp / acoustic guitar arpeggio cascades + singing flute/violin arc
          if (isCompingRole) {
            const count = Math.floor(beatsPerMeasure / 0.5);
            for (let k = 0; k < count; k++) {
              const deg = (k + m) % chord.tones.length;
              pushNote(chooseMidi(deg, k >= count / 2 ? 1 : 0, 0), k * 0.5, 0.65, -6, "legato");
            }
          } else if (isBassRole) {
            pushNote(
              clamp(36 + (chord.tones[0] ?? rootPc), instrument.minMidi, instrument.maxMidi),
              0,
              beatsPerMeasure,
              -2,
              "legato"
            );
          } else {
            pushNote(chooseMidi((m + actorIdx) % chord.tones.length, 0, 0), 0, Math.min(1.5, beatsPerMeasure), 4 + nuanceVel, "legato");
            if (beatsPerMeasure >= 3) {
              pushNote(chooseMidi((m + 2) % chord.tones.length, 0, 0), 1.5, 1.0, 0, "legato");
              pushNote(chooseMidi((m + 1) % chord.tones.length, 0, 0), 2.5, 0.5, -4, "legato");
            }
          }
        } else if (arch === "folk_lilt" || arch === "romantic_waltz") {
          // 3/4 acoustic guitar fingerpicking / Viennese salon waltz
          if (isCompingRole) {
            pushNote(chooseMidi(0, -1, 0), 0, 1.0, 6, "tenuto");
            for (let b = 1; b < beatsPerMeasure; b++) {
              pushNote(chooseMidi(b % chord.tones.length, 0, 0), b, 0.5, -4, "legato");
              pushNote(chooseMidi((b + 1) % chord.tones.length, 0, 0), b + 0.5, 0.5, -8, "legato");
            }
          } else if (isBassRole) {
            pushNote(clamp(36 + (chord.tones[0] ?? rootPc), instrument.minMidi, instrument.maxMidi), 0, beatsPerMeasure, 2, "legato");
          } else {
            pushNote(chooseMidi((m + actorIdx) % chord.tones.length, 0, 0), 0, 1.5, 6 + nuanceVel, "legato");
            if (beatsPerMeasure >= 3) {
              pushNote(chooseMidi((m + 1) % chord.tones.length, 0, 0), 1.5, 0.5, 2, "legato");
              pushNote(chooseMidi((m + 2) % chord.tones.length, 0, 0), 2.0, 1.0, 0, "legato");
            }
          }
        } else if (arch === "brass_fanfare") {
          // Dotted heraldic brass calls & timpani roll punctuation
          if (isTimpani) {
            pushNote(clamp(36 + (chord.tones[0] ?? rootPc), instrument.minMidi, instrument.maxMidi), 0, 1.0, 14, "marcato");
            if (beatsPerMeasure >= 4) {
              pushNote(clamp(36 + ((chord.tones[0] + 7) % 12), instrument.minMidi, instrument.maxMidi), 2.5, 0.5, 8, "marcato");
              pushNote(clamp(36 + (chord.tones[0] ?? rootPc), instrument.minMidi, instrument.maxMidi), 3.0, 1.0, 12, "marcato");
            }
          } else {
            pushNote(chooseMidi(0, 0, 0), 0, 0.75, 12, "marcato");
            pushNote(chooseMidi(2, 0, 0), 0.75, 0.25, 8, "staccato");
            pushNote(chooseMidi(2, 0, 0), 1.0, 1.0, 10, "marcato");
            if (beatsPerMeasure >= 4) {
              pushNote(chooseMidi(1, 0, 0), 2.0, 1.5, 10, "tenuto");
            }
          }
        } else {
          // symphonic_arc, chamber_polyphony, opera_recitative
          if (isTimpani) {
            pushNote(clamp(36 + (chord.tones[0] ?? rootPc), instrument.minMidi, instrument.maxMidi), 0, 1.0, 10, "marcato");
            if (beatsPerMeasure >= 4 && m % 2 === 1) {
              pushNote(clamp(36 + ((chord.tones[0] + 7) % 12), instrument.minMidi, instrument.maxMidi), 3.0, 1.0, 6, "marcato");
            }
          } else if (isBassRole) {
            pushNote(clamp(36 + (chord.tones[0] ?? rootPc), instrument.minMidi, instrument.maxMidi), 0, Math.min(2, beatsPerMeasure), 4, "legato");
            if (beatsPerMeasure >= 4) {
              pushNote(clamp(36 + (chord.tones[2 % chord.tones.length] ?? rootPc), instrument.minMidi, instrument.maxMidi), 2, 2, 0, "legato");
            }
          } else if (arch === "opera_recitative" && m % 3 === 1) {
            // Dramatic operatic recitative chord stab + soaring phrase
            pushNote(chooseMidi(0, narcLift, 0), 0, 0.5, 12, "marcato");
            pushNote(chooseMidi(2, 0, 0), 1.0, Math.min(2.5, beatsPerMeasure - 1), 6, "legato");
          } else {
            const stepDur = arch === "chamber_polyphony" ? 1.0 : 1.5;
            for (let b = 0; b < beatsPerMeasure; b += stepDur) {
              const deg = (m + Math.floor(b) + actorIdx) % chord.tones.length;
              pushNote(
                chooseMidi(deg, b === 0 ? narcLift : 0, 0),
                b,
                Math.min(stepDur, beatsPerMeasure - b),
                (b === 0 ? 8 : 0) + nuanceVel,
                baseArt
              );
            }
          }
        }
      }

      // Ensure Urlinie pitch presence when coherent (skip percussion kits & bass pedals)
      if (!schenkerianDecoupled && !isBrushKit && !isTimpani && !isBassRole && notes.length > 0 && m % 2 === 0) {
        const uMidi = clamp(
          Math.floor(midMidi / 12) * 12 + urliniePc,
          instrument.minMidi,
          instrument.maxMidi
        );
        const parts = midiToPitchParts(uMidi, preferFlat);
        notes[0] = { ...notes[0], midi: uMidi, ...parts };
      }

      const realizedAudit = computeRealizedAudit(
        notes,
        chord.tones,
        beatsPerMeasure,
        urliniePc
      );

      // Audible DSP Modulation scaled by calculusAuthority
      const audioMod: PsychometricAudioMod = {
        filterCutoffScale: Number(
          clamp(
            1 +
              (0.5 - localTrauma) * 0.42 * calculusAuthority -
              dossier.darkTriadComposite * 0.22 * calculusAuthority,
            0.55,
            1.45
          ).toFixed(3)
        ),
        gritAmount: Number(
          clamp01(
            (dossier.darkTriadComposite * 0.55 +
              Math.max(0, -isingCouplingJ) * 0.45 +
              (isScansion ? 0.25 : 0)) *
              calculusAuthority
          ).toFixed(3)
        ),
        detuneCents: Number(
          clamp(
            isingCouplingJ * -14 * calculusAuthority +
              (isScansion ? -8 * calculusAuthority : 0),
            -25,
            25
          ).toFixed(1)
        ),
        vibratoRateHz: Number(
          clamp(4.6 + dossier.ocean.N * 2.2 * calculusAuthority, 3.6, 7.6).toFixed(2)
        ),
        vibratoDepthCents: Number(
          clamp(
            6 +
              dossier.ocean.N * 18 * calculusAuthority -
              dossier.darkTriad.psychopathy * 8 * calculusAuthority,
            2,
            32
          ).toFixed(1)
        ),
        attackScale: Number(
          clamp(1.15 - dossier.disc.D * 0.4 * calculusAuthority, 0.55, 1.5).toFixed(2)
        ),
        releaseScale: Number(
          clamp(0.75 + dossier.disc.S * 0.5 * calculusAuthority, 0.5, 1.5).toFixed(2)
        ),
        rubatoOffsetMs: Number(
          clamp(
            (localEntropy - 0.4) * 38 * calculusAuthority * (m % 2 === 0 ? 1 : -1),
            -35,
            35
          ).toFixed(1)
        ),
        reverbSendOffset: Number(
          clamp(
            (psych.rsi.imaginary - psych.rsi.real) * 0.28 * calculusAuthority,
            -0.2,
            0.25
          ).toFixed(2)
        ),
        panBias: Number(
          clamp(
            (isingCouplingJ < 0 ? (actorIdx % 2 === 0 ? -0.22 : 0.22) : 0) *
              calculusAuthority,
            -0.35,
            0.35
          ).toFixed(2)
        ),
        presenceGainScale: Number(
          clamp(
            0.94 + dossier.ocean.E * 0.2 * calculusAuthority,
            0.75,
            1.28
          ).toFixed(2)
        ),
      };

      const coupling = vocalProfile.psychometricCoupling ?? 0.7;
      const vocalMod: MeasureVocalMod = {
        singingEnabled: isSinging,
        mode: vocalProfile.mode,
        fach: vocalProfile.fach,
        effectiveDetuneCents: Number(
          clamp(
            vocalProfile.tuningCents + audioMod.detuneCents * coupling * 0.45,
            -55,
            55
          ).toFixed(1)
        ),
        effectiveVibratoDepth: Number(
          clamp01(
            vocalProfile.vibratoDepth +
              (dossier.ocean.N - 0.5) * 0.22 * coupling
          ).toFixed(2)
        ),
        effectiveVibratoRateHz: Number(
          clamp(
            vocalProfile.vibratoRateHz +
              (localEntropy - 0.5) * 1.1 * coupling,
            3.5,
            8.2
          ).toFixed(2)
        ),
        effectiveBrightness: Number(
          clamp01(
            vocalProfile.timbreBrightness +
              (psych.rsi.imaginary - psych.rsi.real) * 0.2 * coupling
          ).toFixed(2)
        ),
        effectiveBreathiness: Number(
          clamp01(
            vocalProfile.breathiness +
              (isScansion ? 0.14 * coupling : 0)
          ).toFixed(2)
        ),
        effectiveProjectionGain: Number(
          clamp(
            vocalProfile.projectionGain *
              (1 + (localTrauma - 0.5) * 0.15 * coupling),
            0.45,
            1.5
          ).toFixed(2)
        ),
      };

      const dCode = dossier.discourseSpec.code;
      const rCode = dominantRegister[0];
      const symbolicBadge = `${dCode}·${rCode} τ${localTrauma.toFixed(2)}${isScansion ? " ⚡" : ""}`;
      const ledgerRow1 = `${dCode}·${rCode} τ${localTrauma.toFixed(2)} J${isingCouplingJ >= 0 ? "+" : ""}${isingCouplingJ.toFixed(2)} ◈${urlinieLabel}`;
      const ledgerRow2 = `Δ${cuspDiscriminant.toFixed(1)} · ${realizedAudit.noteCount}n · ${Math.round(realizedAudit.dissonanceRatio * 100)}%dis${dossier.dominantDarkTriad ? ` · DT:${dossier.dominantDarkTriad}` : ""}`;

      const calculus: MeasureCalculus = {
        discourse: dossier.discourse,
        matheme: dossier.discourseSpec.matheme,
        dominantRegister,
        calculusAuthority,
        localTrauma,
        localEntropy,
        localLyapunov,
        borromeanJ: isingCouplingJ,
        gruResetGate: dossier.gruResetGate,
        gruUpdateGate: dossier.gruUpdateGate,
        gottmanPartner,
        gottmanInfluence,
        cuspAlpha,
        cuspBeta,
        cuspDiscriminant,
        isScansion,
        pointDeCapiton,
        schenkerianDegree: urlinieLabel,
        schenkerianDecoupled,
        dominantDarkTriad: dossier.dominantDarkTriad,
        activeBias: dossier.dominantBias?.name ?? null,
        biasGlyph: dossier.dominantBias?.glyph ?? null,
        symbolicBadge,
        ledgerRow1,
        ledgerRow2,
        realizedAudit,
        audioMod,
        vocalMod,
      };

      const timingSpeakerMatch =
        timing?.activeSpeaker &&
        (timing.activeSpeaker.toLowerCase() === actor.name.toLowerCase() ||
          normalizeCharacterName(timing.activeSpeaker) ===
            normalizeCharacterName(actor.name));
      const rawLyric = isSinging
        ? actorBarLyrics?.get(m)
        : timingSpeakerMatch && timing?.activeLineText
        ? timing.activeLineText.slice(0, 68)
        : undefined;
      measures.push({
        measureIndex: m,
        chordSymbol: chord.symbol,
        operation: chord.operation,
        dynamic: buildDynamicMarking(localTrauma, dossier.disc.D),
        lyricPhrase: rawLyric,
        notes,
        calculus,
      });
    }

    return {
      actorId: actor.id,
      actorName: actor.name,
      role: actor.role,
      instrument,
      timbre: actor.timbre ? { ...actor.timbre } : undefined,
      voiceName: actor.voiceName,
      vocalProfile,
      psychometricDossier: dossier,
      measures,
    };
  });

  const resolvedStyle: OrchestrationStyle = {
    ...style,
    preferredArticulation: style.preferredArticulation ?? style.defaultArticulation,
  };
  const lyricSegments: LyricSegment[] = [];
  for (let m = 0; m < barCount; m++) {
    const barTexts = staves
      .map((st) => st.measures[m]?.lyricPhrase?.trim() ?? "")
      .filter((t) => t.length > 0);
    if (barTexts.length > 0) {
      lyricSegments.push({
        measureIndex: m,
        text: barTexts.join(" / "),
        startRatio: m / Math.max(1, barCount),
        endRatio: (m + 1) / Math.max(1, barCount),
      });
    }
  }

  return {
    title: input.title || "Untitled Movement",
    styleId: resolvedStyle.id,
    styleName: resolvedStyle.name,
    style: resolvedStyle,
    genreCategory: resolvedStyle.category,
    keyRoot,
    mode,
    tempo,
    timeSignature,
    beatsPerMeasure,
    barCount,
    articulation: input.articulationOverride ?? resolvedStyle.defaultArticulation,
    dynamicMarking,
    dominantRegister,
    lyapunovExponent: lyapunov,
    calculusAuthority,
    singText: effectiveSingText,
    vocalStyle,
    lyricText,
    lyricSegments,
    stagingContext: input.stagingContext ?? null,
    compositionSource: "algorithmic",
    psychometrics: psych,
    dialecticTelemetry,
    progression,
    staves,
    measureTimings: resolvedMeasureTimings,
    cueSheet: input.cueSheet ?? null,
    syncMetrics: resolvedSyncMetrics,
  };
}

// ============================================================================
// Apply AI Composed Measures with Truthful Re-Audit & Whole-Rest Preservation
// ============================================================================

export function applyAiComposedMeasures(
  baseScore: GeneratedScore,
  aiStaves: AiComposedStavePayload[]
): GeneratedScore {
  const preferFlat = FLAT_KEYS.has(baseScore.keyRoot);
  const rootPc = ROOT_TO_PC[baseScore.keyRoot] ?? 2;
  const aiMap = new Map(aiStaves.map((s) => [s.actorId, s]));
  const urlinieSteps = [7, 5, 4, 2, 0];

  const updatedStaves: ActorStave[] = baseScore.staves.map((stave) => {
    const aiStave = aiMap.get(stave.actorId);
    if (!aiStave) return stave;

    const measureMap = new Map(aiStave.measures.map((m) => [m.measureIndex, m]));
    const updatedMeasures: StaveMeasure[] = stave.measures.map((orig) => {
      const incoming = measureMap.get(orig.measureIndex);
      if (!incoming) return orig;

      const chord = baseScore.progression[orig.measureIndex];
      const clampedNotes: ScoreNote[] = (incoming.notes ?? [])
        .map((n) => {
          const midi = clamp(
            Math.round(n.midi),
            stave.instrument.minMidi,
            stave.instrument.maxMidi
          );
          const startBeat = clamp(
            Number(n.startBeat) || 0,
            0,
            Math.max(0, baseScore.beatsPerMeasure - 0.25)
          );
          const maxDur = Math.max(0.25, baseScore.beatsPerMeasure - startBeat);
          const durationBeats = clamp(Number(n.durationBeats) || 0.5, 0.25, maxDur);
          const velocity = clamp(Math.round(Number(n.velocity) || 82), 24, 127);
          const parts = midiToPitchParts(midi, preferFlat);
          return {
            midi,
            ...parts,
            startBeat: Number(startBeat.toFixed(2)),
            durationBeats: Number(durationBeats.toFixed(2)),
            velocity,
            articulation: orig.notes[0]?.articulation ?? "legato",
          };
        })
        .sort((a, b) => a.startBeat - b.startBeat);

      const phrasePos = orig.measureIndex / Math.max(1, baseScore.barCount - 1);
      const urliniePc =
        (rootPc +
          urlinieSteps[
            Math.min(urlinieSteps.length - 1, Math.floor(phrasePos * urlinieSteps.length))
          ]) %
        12;

      const nextAudit = computeRealizedAudit(
        clampedNotes,
        chord?.tones ?? [rootPc],
        baseScore.beatsPerMeasure,
        urliniePc
      );

      const nextCalc: MeasureCalculus | undefined = orig.calculus
        ? {
            ...orig.calculus,
            realizedAudit: nextAudit,
            ledgerRow2: `Δ${orig.calculus.cuspDiscriminant.toFixed(1)} · ${nextAudit.noteCount}n · ${Math.round(nextAudit.dissonanceRatio * 100)}%dis${orig.calculus.dominantDarkTriad ? ` · DT:${orig.calculus.dominantDarkTriad}` : ""}`,
          }
        : undefined;

      // Preserve existing lyricPhrase when incoming omits it, or accept non-empty incoming lyricPhrase
      const preservedLyric =
        typeof incoming.lyricPhrase === "string" && incoming.lyricPhrase.trim().length > 0
          ? incoming.lyricPhrase.trim()
          : orig.lyricPhrase;

      return {
        ...orig,
        notes: clampedNotes,
        lyricPhrase: preservedLyric,
        calculus: nextCalc,
      };
    });

    return {
      ...stave,
      measures: updatedMeasures,
    };
  });

  return {
    ...baseScore,
    compositionSource: "ai-symbolic",
    staves: updatedStaves,
  };
}

// ============================================================================
// Counterfactual A/B Delta Computation
// ============================================================================

export function computeCounterfactualDelta(
  scoreA: GeneratedScore,
  scoreB: GeneratedScore,
  actorId: string
): CounterfactualDeltaSummary {
  const staveA = scoreA.staves.find((s) => s.actorId === actorId) ?? scoreA.staves[0];
  const staveB = scoreB.staves.find((s) => s.actorId === actorId) ?? scoreB.staves[0];
  const totalMeasures = Math.min(
    staveA?.measures.length ?? 0,
    staveB?.measures.length ?? 0
  );

  if (!staveA || !staveB || totalMeasures === 0) {
    return {
      actorId,
      totalMeasures: 0,
      changedMeasures: 0,
      pitchDivergencePct: 0,
      meanDissonanceDelta: 0,
      scansionCountA: 0,
      scansionCountB: 0,
      restRatioDelta: 0,
      spectralTiltDeltaHz: 0,
      detuneDeltaCents: 0,
    };
  }

  let changedMeasures = 0;
  let totalPitchSlots = 0;
  let changedPitchSlots = 0;
  let disSumA = 0;
  let disSumB = 0;
  let restSumA = 0;
  let restSumB = 0;
  let cutoffSumA = 0;
  let cutoffSumB = 0;
  let detuneSumA = 0;
  let detuneSumB = 0;
  let scansionCountA = 0;
  let scansionCountB = 0;

  for (let m = 0; m < totalMeasures; m++) {
    const mA = staveA.measures[m];
    const mB = staveB.measures[m];

    const sigA = mA.notes.map((n) => `${n.midi}@${n.startBeat}:${n.durationBeats}`).join(",");
    const sigB = mB.notes.map((n) => `${n.midi}@${n.startBeat}:${n.durationBeats}`).join(",");
    if (sigA !== sigB) changedMeasures += 1;

    const maxNotes = Math.max(mA.notes.length, mB.notes.length, 1);
    totalPitchSlots += maxNotes;
    for (let i = 0; i < maxNotes; i++) {
      const nA = mA.notes[i];
      const nB = mB.notes[i];
      if (!nA || !nB || nA.midi !== nB.midi || nA.startBeat !== nB.startBeat) {
        changedPitchSlots += 1;
      }
    }

    disSumA += mA.calculus?.realizedAudit.dissonanceRatio ?? 0;
    disSumB += mB.calculus?.realizedAudit.dissonanceRatio ?? 0;
    restSumA += mA.calculus?.realizedAudit.restRatio ?? 0;
    restSumB += mB.calculus?.realizedAudit.restRatio ?? 0;
    cutoffSumA += mA.calculus?.audioMod.filterCutoffScale ?? 1;
    cutoffSumB += mB.calculus?.audioMod.filterCutoffScale ?? 1;
    detuneSumA += mA.calculus?.audioMod.detuneCents ?? 0;
    detuneSumB += mB.calculus?.audioMod.detuneCents ?? 0;
    if (mA.calculus?.isScansion) scansionCountA += 1;
    if (mB.calculus?.isScansion) scansionCountB += 1;
  }

  return {
    actorId,
    totalMeasures,
    changedMeasures,
    pitchDivergencePct: Number(
      ((changedPitchSlots / Math.max(1, totalPitchSlots)) * 100).toFixed(1)
    ),
    meanDissonanceDelta: Number(((disSumB - disSumA) / totalMeasures).toFixed(3)),
    scansionCountA,
    scansionCountB,
    restRatioDelta: Number(((restSumB - restSumA) / totalMeasures).toFixed(3)),
    spectralTiltDeltaHz: Number(
      (((cutoffSumB - cutoffSumA) / totalMeasures) * 2400).toFixed(0)
    ),
    detuneDeltaCents: Number(((detuneSumB - detuneSumA) / totalMeasures).toFixed(1)),
  };
}

// ============================================================================
// Lyria 3 Orchestration Prompt Compiler
// ============================================================================

function buildAnonymousVocalTag(profile: ActorVocalProfile): string {
  const fachLabel = VOCAL_FACH_SPECS[profile.fach]?.label ?? "Mezzo-Soprano";
  if (profile.mode === "chamber_choir") return "[SATB Chamber Choir]";
  if (profile.mode === "operatic") return `[${fachLabel} — Operatic]`;
  if (profile.mode === "dramatic_recitative") return `[${fachLabel} — Recitative]`;
  return `[${fachLabel} — Art Song]`;
}

function scrubActorNames(text: string, actorNames: string[]): string {
  let out = text;
  for (const name of actorNames) {
    const clean = name.trim();
    if (clean.length < 2) continue;
    const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(`\\b${escaped}\\b`, "gi"), "the figure");
  }
  return out.replace(/\s+/g, " ").trim();
}

export function compileLyriaOrchestrationPrompt(
  score: GeneratedScore,
  options?: {
    model?: LyriaModelId;
    directorNote?: string;
    customDirectorNote?: string;
    forceInstrumental?: boolean;
    language?: PerformanceLanguageId;
  }
): string {
  const style =
    ORCHESTRATION_STYLES.find((s) => s.id === score.styleId) ??
    ORCHESTRATION_STYLES[0];
  const actorNames = score.staves.map((s) => s.actorName);

  const timbreCueFor = (t?: ActorTimbreConfig): string => {
    if (!t || t.preset === "natural_concert") {
      if (t && Math.abs(t.brightness - 0.5) >= 0.15) {
        return t.brightness > 0.5 ? " (bright upper overtones)" : " (warm dark lowpass)";
      }
      return "";
    }
    const labels: Record<InstrumentTimbrePresetId, string> = {
      natural_concert: "",
      warm_velvet: "warm velvety dark-wood tone",
      bright_crystalline: "bright crystalline overtone clarity",
      dark_brooding: "dark brooding shadowed timbre",
      baroque_period: "historically informed Baroque gut-string clarity",
      vintage_ribbon: "vintage ribbon-mic smoky club warmth",
      analog_saturated: "warm analog resonant saturation",
      ethereal_shimmer: "ethereal slow-blooming shimmer",
    };
    const label = labels[t.preset] ?? "";
    return label ? ` (${label})` : "";
  };

  const instrumentsList = Array.from(
    new Set(score.staves.map((s) => `${s.instrument.name}${timbreCueFor(s.timbre)}`))
  ).join(", ");

  const chordSummary = score.progression
    .slice(0, 8)
    .map((c) => c.symbol)
    .join(" – ");

  const singingStaves = score.staves.filter(
    (s) => s.vocalProfile && s.vocalProfile.mode !== "spoken"
  );
  const forceInstrumental = Boolean(options?.forceInstrumental);
  // Honor explicit per-character singing Vocal Roles directly (even if the global
  // lead checkbox is unchecked) as well as global singText.
  const includeVocals = !forceInstrumental && singingStaves.length > 0;
  const langSpec = getPerformanceLanguageSpec(options?.language);

  const moodDescriptors: string[] = [];
  const isJazz = style.genreCategory === "Jazz & Noir";
  const isFolk = style.genreCategory === "Folk & Acoustic";
  const isElectronic = style.genreCategory === "Electronic & Ambient";
  const isArtRock = style.genreCategory === "Art Rock & Avant-Garde";

  if (score.dominantRegister === "Real") {
    moodDescriptors.push(
      isJazz
        ? "smoky after-hours tension, brooding noir grit"
        : isElectronic
        ? "dark nocturnal voltage, ominous analog pressure"
        : isFolk
        ? "raw weathered melancholy, earthy storytelling weight"
        : "intense tragic weight, shadowed dramatic gravity"
    );
  } else if (score.dominantRegister === "Imaginary") {
    moodDescriptors.push(
      isJazz
        ? "velvet late-night warmth, lyrical blue-note reverie"
        : isElectronic
        ? "luminous floating overtone shimmer, weightless expanse"
        : isFolk
        ? "windswept wistful lyricism, warm acoustic shimmer"
        : "luminous poetic reverie, warm resonant shimmer"
    );
  } else {
    moodDescriptors.push(
      isJazz
        ? "poised cool-jazz sophistication, conversational swing"
        : isElectronic
        ? "hypnotic precision, sculptural analog clarity"
        : isFolk
        ? "intimate fireside poise, organic acoustic phrasing"
        : isArtRock
        ? "taut architectural momentum, brooding dynamic poise"
        : "poised architectural clarity, expressive ensemble eloquence"
    );
  }
  if (score.psychometrics.trauma >= 0.72) moodDescriptors.push("deep emotional tension");
  if (score.psychometrics.entropy >= 0.68) moodDescriptors.push("restless rhythmic urgency");

  const productionCue = isJazz
    ? "Recording & Performance: live acoustic jazz club session with vintage ribbon microphones, natural breathy horn inflection, warm woody upright bass resonance, and loose human pocket — zero orchestral strings or synthetic horns."
    : isFolk
    ? "Recording & Performance: raw close-miked acoustic folk session capturing finger-on-string wood resonance, subtle bow texture, and intimate human breath — zero symphonic polish."
    : isElectronic
    ? "Recording & Performance: authentic hardware analog synthesizer oscillators, resonant ladder filter sweeps, deep warm sub-bass, and lush studio spatial design."
    : isArtRock
    ? "Recording & Performance: modern studio art-rock production with tactile room ambience, crisp rhythmic articulation, and cinematic dynamic swells."
    : "Recording & Performance: natural live acoustic ensemble captured with audiophile concert microphones, expressive human phrasing, and authentic instrument timbres.";

  const hallAcousticCue =
    style.hallPreset === "cathedral_vault"
      ? "Acoustic space: vaulted stone cathedral with long reverberant tail."
      : style.hallPreset === "dry_studio"
      ? "Acoustic space: dry, intimate close-miked studio room with tight punch and crisp transients."
      : style.hallPreset === "recital_salon"
      ? isJazz
        ? "Acoustic space: intimate smoky wood-paneled jazz club with warm 1.2s natural room ambience."
        : "Acoustic space: warm intimate timbered acoustic room with natural close presence."
      : style.hallPreset === "symphonic_hall"
      ? "Acoustic space: grand concert hall with lush stereo depth and warm low-mid bloom."
      : "Acoustic space: balanced theatrical stage pit preserving crisp instrumental separation.";

  const swingCue =
    style.swingRatio > 0.12
      ? `Swing & Pocket: authentic ${Math.round(style.swingRatio * 100)}% swung eighth-note jazz feel with relaxed human groove.`
      : style.swingRatio > 0
      ? `Groove feel: subtle organic acoustic lilt (${Math.round(style.swingRatio * 100)}% micro-swing).`
      : "";

  const lines: string[] = [
    `${style.lyriaCategoryPrefix} ${style.lyriaIdiom}.`,
    `Key & Meter: Strictly maintain ${score.keyRoot} ${score.mode} tonality throughout (do not drift into cheerful major), ${score.tempo} BPM in strict ${score.timeSignature} time, dynamic center ${score.dynamicMarking}.`,
    `Instrumentation: ${instrumentsList}. Introduce every single listed instrument prominently within the opening bars with crisp stereo separation and organic acoustic realism.`,
    `Harmonic arc: ${chordSummary}. ${style.harmonyFlavor}.`,
    `Rhythmic character: ${style.rhythmProfile}. ${style.grooveDirective}.`,
    swingCue,
    hallAcousticCue,
    productionCue,
    `Emotional palette: ${moodDescriptors.join(", ")}.`,
  ].filter(Boolean);

  // Add scrubbed atmosphere line from staging context without leaking actor names
  const rawAtmosphere = [
    score.stagingContext?.sceneSetting,
    score.stagingContext?.stageDirections?.[0],
  ]
    .filter(Boolean)
    .join(". ");
  if (rawAtmosphere) {
    lines.push(
      `Evoke the dramatic atmosphere of: ${scrubActorNames(rawAtmosphere, actorNames)}.`
    );
  }

  if (includeVocals) {
    if (langSpec.id !== "en") {
      lines.push(`Vocal performance language: ${langSpec.singingDirective}.`);
    }
    if (singingStaves.length >= 2) {
      lines.push(
        `Multi-voice vocal ensemble performance featuring ${singingStaves.length} distinct singing parts weaving expressively with the ${style.name} ensemble.`
      );
      const lyricSections: string[] = [];
      for (const st of singingStaves) {
        const tag = buildAnonymousVocalTag(st.vocalProfile!);
        const staffLyrics = st.measures
          .map((m) => m.lyricPhrase ?? "")
          .filter(Boolean)
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();
        if (staffLyrics) {
          lyricSections.push(`${tag}\n${scrubActorNames(staffLyrics, actorNames)}`);
        } else {
          lyricSections.push(`${tag}\n[Wordless expressive vocalise]`);
        }
      }
      lines.push(`Lyrics:\n${lyricSections.join("\n\n")}`);
    } else {
      const solo = singingStaves[0];
      const tag = buildAnonymousVocalTag(solo.vocalProfile!);
      const styleDef = VOCAL_STYLES.find((v) => v.id === solo.vocalProfile!.mode);
      lines.push(
        `Vocal soloist direction: ${styleDef?.promptCue ?? "expressive classical singing"}.`
      );
      const soloLyrics = solo.measures
        .map((m) => m.lyricPhrase ?? "")
        .filter(Boolean)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      if (soloLyrics) {
        lines.push(`Lyrics:\n${tag}\n${scrubActorNames(soloLyrics, actorNames)}`);
      }
    }
  } else if (style.defaultChoralEnsemble && !forceInstrumental) {
    lines.push(
      "Include lush wordless cathedral SATB choral ooh/aah polyphony blending reverently with the cathedral pipe organ and strings."
    );
  } else {
    lines.push(
      `Purely instrumental ${style.name} performance with zero vocals, zero singing, and faithful acoustic clarity.`
    );
  }

  const noteText = (options?.directorNote ?? options?.customDirectorNote ?? "").trim();
  if (noteText) {
    lines.push(`Conductor direction: ${scrubActorNames(noteText, actorNames)}`);
  }

  return stripProtectedNamesForLyria(lines.join("\n"));
}

// ============================================================================
// Standard MIDI File (Type 1) Exporter
// ============================================================================

function writeVarLen(value: number): number[] {
  let v = Math.max(0, Math.floor(value));
  const bytes: number[] = [v & 0x7f];
  while ((v >>= 7) > 0) {
    bytes.unshift((v & 0x7f) | 0x80);
  }
  return bytes;
}

function uint32BE(n: number): number[] {
  return [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
}

function uint16BE(n: number): number[] {
  return [(n >>> 8) & 0xff, n & 0xff];
}

function encodeAscii(str: string): number[] {
  return Array.from(str).map((ch) => ch.charCodeAt(0) & 0x7f);
}

function buildTrackChunk(events: number[]): number[] {
  return [...encodeAscii("MTrk"), ...uint32BE(events.length), ...events];
}

export function exportScoreToMidi(score: GeneratedScore): Uint8Array {
  const ticksPerBeat = 480;
  const tracks: number[][] = [];
  const timings =
    score.measureTimings && score.measureTimings.length === score.barCount
      ? score.measureTimings
      : null;

  // Track 0: Tempo & Time Signature Meta Track
  const [tsNumStr, tsDenStr] = score.timeSignature.split("/");
  const tsNum = Number(tsNumStr) || 4;
  const tsDen = Number(tsDenStr) || 4;
  const tsDenPow = Math.max(0, Math.round(Math.log2(tsDen)));

  const barStartTicks: number[] = [];
  const metaEvs: Array<{ tick: number; bytes: number[] }> = [
    { tick: 0, bytes: [0xff, 0x58, 0x04, tsNum & 0xff, tsDenPow & 0xff, 24, 8] },
  ];

  if (timings) {
    let beatsAccum = 0;
    for (let b = 0; b < timings.length; b++) {
      const mt = timings[b];
      const barTick = Math.round(beatsAccum * ticksPerBeat);
      barStartTicks.push(barTick);
      const mpq = Math.round(60_000_000 / Math.max(30, mt.tempo));
      metaEvs.push({
        tick: barTick,
        bytes: [
          0xff,
          0x51,
          0x03,
          (mpq >>> 16) & 0xff,
          (mpq >>> 8) & 0xff,
          mpq & 0xff,
        ],
      });
      beatsAccum += mt.beatsInMeasure;
    }
  } else {
    const mpq = Math.round(60_000_000 / Math.max(30, score.tempo));
    metaEvs.push({
      tick: 0,
      bytes: [
        0xff,
        0x51,
        0x03,
        (mpq >>> 16) & 0xff,
        (mpq >>> 8) & 0xff,
        mpq & 0xff,
      ],
    });
    for (let b = 0; b < score.barCount; b++) {
      barStartTicks.push(b * score.beatsPerMeasure * ticksPerBeat);
    }
  }

  metaEvs.sort((a, b) => a.tick - b.tick);
  const metaEvents: number[] = [];
  let prevMetaTick = 0;
  for (const e of metaEvs) {
    metaEvents.push(...writeVarLen(Math.max(0, e.tick - prevMetaTick)), ...e.bytes);
    prevMetaTick = e.tick;
  }
  metaEvents.push(0x00, 0xff, 0x2f, 0x00);
  tracks.push(buildTrackChunk(metaEvents));

  // One track per actor stave
  score.staves.forEach((stave, idx) => {
    const channel = idx >= 9 ? (idx + 1) % 16 : idx % 16; // avoid GM percussion ch 9
    interface RawEvent {
      tick: number;
      bytes: number[];
    }
    const evs: RawEvent[] = [];

    // Track Name + Program Change
    const nameBytes = encodeAscii(`${stave.actorName} (${stave.instrument.name})`.slice(0, 48));
    evs.push({ tick: 0, bytes: [0xff, 0x03, nameBytes.length, ...nameBytes] });
    evs.push({ tick: 0, bytes: [0xc0 | channel, stave.instrument.gmProgram & 0x7f] });

    for (const m of stave.measures) {
      const barStartTick =
        barStartTicks[m.measureIndex] ??
        m.measureIndex * score.beatsPerMeasure * ticksPerBeat;
      for (const n of m.notes) {
        const startTick = Math.round(barStartTick + n.startBeat * ticksPerBeat);
        const endTick = Math.max(
          startTick + 30,
          Math.round(startTick + n.durationBeats * ticksPerBeat)
        );
        const pitch = clamp(Math.round(n.midi), 0, 127);
        const vel = clamp(Math.round(n.velocity), 1, 127);
        evs.push({ tick: startTick, bytes: [0x90 | channel, pitch, vel] });
        evs.push({ tick: endTick, bytes: [0x80 | channel, pitch, 0] });
      }
    }

    evs.sort((a, b) => a.tick - b.tick);
    const trackBytes: number[] = [];
    let lastTick = 0;
    for (const e of evs) {
      const delta = Math.max(0, e.tick - lastTick);
      trackBytes.push(...writeVarLen(delta), ...e.bytes);
      lastTick = e.tick;
    }
    trackBytes.push(0x00, 0xff, 0x2f, 0x00);
    tracks.push(buildTrackChunk(trackBytes));
  });

  const header = [
    ...encodeAscii("MThd"),
    ...uint32BE(6),
    ...uint16BE(1),
    ...uint16BE(tracks.length),
    ...uint16BE(ticksPerBeat),
  ];

  const all = [...header, ...tracks.flat()];
  return new Uint8Array(all);
}
