import {
  INSTRUMENTS,
  type ActorConfig,
  type ActorTimbreConfig,
  type ActorVocalProfile,
  type InstrumentDef,
  type InstrumentFamily,
  type InstrumentTimbrePresetId,
  type LacanianRegister,
  type PsychometricAudioMod,
} from "./psychometric-calculus";

export const ALL_INSTRUMENT_PATCH_IDS = [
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
  "upright_bass_pizz",
  "muted_trumpet",
  "jazz_brush_kit",
  "harpsichord",
  "pipe_organ",
  "acoustic_guitar",
  "analog_synth",
  "ambient_electric_guitar",
] as const;

export type InstrumentPatchId = (typeof ALL_INSTRUMENT_PATCH_IDS)[number];

const PATCH_SET = new Set<string>(ALL_INSTRUMENT_PATCH_IDS);

export type ToneSynthEngineType =
  | "fmsynth"
  | "amsynth"
  | "monosynth"
  | "polysynth"
  | "pluck"
  | "membrane"
  | "brush_kit";

export type ToneOscillatorKind =
  | "sine"
  | "triangle"
  | "sawtooth"
  | "square"
  | "fatsawtooth"
  | "fattriangle"
  | "fatsquare"
  | "fatsine"
  | "amsawtooth"
  | "fmsine"
  | "pulse";

export interface ToneFormantPeakSpec {
  frequency: number;
  gainDb: number;
  Q: number;
}

export interface ToneInstrumentBaseSpec {
  patchId: InstrumentPatchId;
  synthType: ToneSynthEngineType;
  oscillatorType: ToneOscillatorKind;
  oscillatorSpreadCents?: number;
  oscillatorCount?: number;
  modulationType?: "sine" | "triangle" | "sawtooth" | "square";
  harmonicity?: number;
  modulationIndex?: number;
  envelope: {
    attack: number;
    decay: number;
    sustain: number;
    release: number;
  };
  filter: {
    type: BiquadFilterType;
    frequency: number;
    Q: number;
    rolloff?: -12 | -24 | -48 | -96;
  };
  filterEnvelope?: {
    attack: number;
    decay: number;
    sustain: number;
    release: number;
    baseFrequency: number;
    octaves: number;
  };
  highpassHz?: number;
  formantPeaks: ToneFormantPeakSpec[];
  vibrato: {
    enabled: boolean;
    frequency: number;
    depth: number;
  };
  distortionAmount: number;
  reverbSend: number;
  defaultPan: number;
  gainTrimDb: number;
  pluckResonance?: number;
  pluckDampeningHz?: number;
}

export interface InstrumentTimbrePresetSpec {
  id: InstrumentTimbrePresetId;
  label: string;
  shortLabel: string;
  description: string;
  cutoffMultiplier: number;
  resonanceOffset: number;
  attackMultiplier: number;
  releaseMultiplier: number;
  harmonicityScale: number;
  modulationIndexScale: number;
  distortionBoost: number;
  reverbSendOffset: number;
  vibratoDepthScale: number;
  defaultBrightness: number;
  defaultResonance: number;
  promptCue: string;
}

export const INSTRUMENT_TIMBRE_PRESETS: Record<
  InstrumentTimbrePresetId,
  InstrumentTimbrePresetSpec
> = {
  natural_concert: {
    id: "natural_concert",
    label: "Natural Concert",
    shortLabel: "Natural",
    description: "Uncolored acoustic studio/concert-hall patch voicing.",
    cutoffMultiplier: 1.0,
    resonanceOffset: 0.0,
    attackMultiplier: 1.0,
    releaseMultiplier: 1.0,
    harmonicityScale: 1.0,
    modulationIndexScale: 1.0,
    distortionBoost: 0.0,
    reverbSendOffset: 0.0,
    vibratoDepthScale: 1.0,
    defaultBrightness: 0.5,
    defaultResonance: 0.5,
    promptCue: "natural uncolored concert acoustics",
  },
  warm_velvet: {
    id: "warm_velvet",
    label: "Warm Velvet",
    shortLabel: "Velvet",
    description: "Rounded upper harmonics, silky bowed/wood warmth, and lush decay.",
    cutoffMultiplier: 0.74,
    resonanceOffset: -0.35,
    attackMultiplier: 1.28,
    releaseMultiplier: 1.24,
    harmonicityScale: 0.98,
    modulationIndexScale: 0.76,
    distortionBoost: 0.0,
    reverbSendOffset: 0.1,
    vibratoDepthScale: 1.18,
    defaultBrightness: 0.34,
    defaultResonance: 0.42,
    promptCue: "warm velvety dark-wood resonance with rounded upper harmonics",
  },
  bright_crystalline: {
    id: "bright_crystalline",
    label: "Bright Crystalline",
    shortLabel: "Crystalline",
    description: "Sparkling upper-partial clarity, crisp transient bite, and open presence.",
    cutoffMultiplier: 1.42,
    resonanceOffset: 0.75,
    attackMultiplier: 0.76,
    releaseMultiplier: 0.94,
    harmonicityScale: 1.02,
    modulationIndexScale: 1.28,
    distortionBoost: 0.0,
    reverbSendOffset: 0.06,
    vibratoDepthScale: 0.92,
    defaultBrightness: 0.78,
    defaultResonance: 0.64,
    promptCue: "bright crystalline articulation with shimmering overtone presence",
  },
  dark_brooding: {
    id: "dark_brooding",
    label: "Dark Brooding",
    shortLabel: "Brooding",
    description: "Shadowed low-pass weight, restrained edge, and solemn low-mid gravity.",
    cutoffMultiplier: 0.58,
    resonanceOffset: 0.35,
    attackMultiplier: 1.38,
    releaseMultiplier: 1.32,
    harmonicityScale: 0.95,
    modulationIndexScale: 0.85,
    distortionBoost: 0.06,
    reverbSendOffset: 0.14,
    vibratoDepthScale: 0.82,
    defaultBrightness: 0.22,
    defaultResonance: 0.58,
    promptCue: "dark brooding low-mid shadow and solemn acoustic gravity",
  },
  baroque_period: {
    id: "baroque_period",
    label: "Baroque Period Gut",
    shortLabel: "Baroque",
    description: "Dry historical gut-string / quill clarity, minimal vibrato, crisp attack.",
    cutoffMultiplier: 1.18,
    resonanceOffset: 0.6,
    attackMultiplier: 0.7,
    releaseMultiplier: 0.76,
    harmonicityScale: 1.0,
    modulationIndexScale: 1.15,
    distortionBoost: 0.0,
    reverbSendOffset: -0.1,
    vibratoDepthScale: 0.32,
    defaultBrightness: 0.64,
    defaultResonance: 0.62,
    promptCue: "historically informed Baroque period clarity with dry articulation and minimal vibrato",
  },
  vintage_ribbon: {
    id: "vintage_ribbon",
    label: "Vintage Ribbon Club",
    shortLabel: "Ribbon",
    description: "Smoky mid-century ribbon-mic warmth with intimate club breath and smooth roll-off.",
    cutoffMultiplier: 0.82,
    resonanceOffset: 0.45,
    attackMultiplier: 0.92,
    releaseMultiplier: 1.06,
    harmonicityScale: 1.0,
    modulationIndexScale: 0.92,
    distortionBoost: 0.08,
    reverbSendOffset: -0.04,
    vibratoDepthScale: 1.15,
    defaultBrightness: 0.42,
    defaultResonance: 0.56,
    promptCue: "vintage ribbon-microphone smoky warmth and intimate close-miked presence",
  },
  analog_saturated: {
    id: "analog_saturated",
    label: "Analog Saturated",
    shortLabel: "Analog Drive",
    description: "Warm harmonic saturation, resonant ladder edge, and assertive electronic bite.",
    cutoffMultiplier: 1.12,
    resonanceOffset: 1.45,
    attackMultiplier: 0.82,
    releaseMultiplier: 1.04,
    harmonicityScale: 1.04,
    modulationIndexScale: 1.36,
    distortionBoost: 0.24,
    reverbSendOffset: 0.02,
    vibratoDepthScale: 0.88,
    defaultBrightness: 0.62,
    defaultResonance: 0.76,
    promptCue: "warm analog harmonic saturation with resonant filter bite",
  },
  ethereal_shimmer: {
    id: "ethereal_shimmer",
    label: "Ethereal Shimmer",
    shortLabel: "Shimmer",
    description: "Weightless slow-blooming swells, airy upper halo, and expansive hall tail.",
    cutoffMultiplier: 1.24,
    resonanceOffset: 0.2,
    attackMultiplier: 1.65,
    releaseMultiplier: 1.65,
    harmonicityScale: 1.0,
    modulationIndexScale: 0.84,
    distortionBoost: 0.0,
    reverbSendOffset: 0.26,
    vibratoDepthScale: 1.25,
    defaultBrightness: 0.68,
    defaultResonance: 0.52,
    promptCue: "ethereal slow-blooming harmonic shimmer suspended in cavernous reverb",
  },
};

export const INSTRUMENT_TIMBRE_PRESET_LIST: InstrumentTimbrePresetSpec[] =
  Object.values(INSTRUMENT_TIMBRE_PRESETS);

const VALID_TIMBRE_PRESETS = new Set<InstrumentTimbrePresetId>(
  Object.keys(INSTRUMENT_TIMBRE_PRESETS) as InstrumentTimbrePresetId[]
);

export const TONE_INSTRUMENT_PATCH_MAP: Record<
  InstrumentPatchId,
  ToneInstrumentBaseSpec
> = {
  violin: {
    patchId: "violin",
    synthType: "polysynth",
    oscillatorType: "fatsawtooth",
    oscillatorCount: 3,
    oscillatorSpreadCents: 10,
    envelope: { attack: 0.06, decay: 0.22, sustain: 0.82, release: 0.28 },
    filter: { type: "lowpass", frequency: 5200, Q: 1.1, rolloff: -12 },
    formantPeaks: [
      { frequency: 520, gainDb: 4.2, Q: 2.2 },
      { frequency: 2600, gainDb: 3.4, Q: 2.5 },
    ],
    vibrato: { enabled: true, frequency: 5.4, depth: 0.14 },
    distortionAmount: 0.02,
    reverbSend: 0.34,
    defaultPan: -0.35,
    gainTrimDb: -2.0,
  },
  viola: {
    patchId: "viola",
    synthType: "polysynth",
    oscillatorType: "fatsawtooth",
    oscillatorCount: 3,
    oscillatorSpreadCents: 9,
    envelope: { attack: 0.072, decay: 0.24, sustain: 0.84, release: 0.32 },
    filter: { type: "lowpass", frequency: 4100, Q: 1.0, rolloff: -12 },
    formantPeaks: [
      { frequency: 380, gainDb: 4.5, Q: 2.2 },
      { frequency: 1900, gainDb: 2.9, Q: 2.3 },
    ],
    vibrato: { enabled: true, frequency: 5.1, depth: 0.13 },
    distortionAmount: 0.02,
    reverbSend: 0.34,
    defaultPan: -0.18,
    gainTrimDb: -1.8,
  },
  cello: {
    patchId: "cello",
    synthType: "polysynth",
    oscillatorType: "fatsawtooth",
    oscillatorCount: 3,
    oscillatorSpreadCents: 8,
    envelope: { attack: 0.082, decay: 0.28, sustain: 0.86, release: 0.36 },
    filter: { type: "lowpass", frequency: 3100, Q: 1.05, rolloff: -12 },
    formantPeaks: [
      { frequency: 240, gainDb: 4.8, Q: 2.1 },
      { frequency: 1150, gainDb: 3.1, Q: 2.2 },
    ],
    vibrato: { enabled: true, frequency: 4.8, depth: 0.14 },
    distortionAmount: 0.02,
    reverbSend: 0.36,
    defaultPan: 0.2,
    gainTrimDb: -1.2,
  },
  double_bass: {
    patchId: "double_bass",
    synthType: "monosynth",
    oscillatorType: "fatsawtooth",
    oscillatorCount: 2,
    oscillatorSpreadCents: 6,
    envelope: { attack: 0.095, decay: 0.32, sustain: 0.84, release: 0.38 },
    filter: { type: "lowpass", frequency: 1850, Q: 1.0, rolloff: -24 },
    filterEnvelope: {
      attack: 0.09,
      decay: 0.25,
      sustain: 0.65,
      release: 0.35,
      baseFrequency: 320,
      octaves: 2.2,
    },
    formantPeaks: [
      { frequency: 135, gainDb: 5.0, Q: 1.9 },
      { frequency: 620, gainDb: 2.8, Q: 2.1 },
    ],
    vibrato: { enabled: true, frequency: 4.4, depth: 0.09 },
    distortionAmount: 0.01,
    reverbSend: 0.26,
    defaultPan: 0.35,
    gainTrimDb: -0.5,
  },
  flute: {
    patchId: "flute",
    synthType: "amsynth",
    oscillatorType: "sine",
    modulationType: "triangle",
    harmonicity: 2.0,
    envelope: { attack: 0.052, decay: 0.16, sustain: 0.8, release: 0.22 },
    filter: { type: "lowpass", frequency: 4700, Q: 0.7, rolloff: -12 },
    formantPeaks: [{ frequency: 2350, gainDb: 2.2, Q: 1.8 }],
    vibrato: { enabled: true, frequency: 5.6, depth: 0.13 },
    distortionAmount: 0.0,
    reverbSend: 0.38,
    defaultPan: -0.25,
    gainTrimDb: -2.2,
  },
  oboe: {
    patchId: "oboe",
    synthType: "fmsynth",
    oscillatorType: "sawtooth",
    modulationType: "square",
    harmonicity: 2.0,
    modulationIndex: 3.4,
    envelope: { attack: 0.04, decay: 0.18, sustain: 0.82, release: 0.18 },
    filter: { type: "lowpass", frequency: 4400, Q: 1.4, rolloff: -12 },
    formantPeaks: [
      { frequency: 1100, gainDb: 5.4, Q: 2.8 },
      { frequency: 2800, gainDb: 3.8, Q: 2.6 },
    ],
    vibrato: { enabled: true, frequency: 5.5, depth: 0.11 },
    distortionAmount: 0.03,
    reverbSend: 0.32,
    defaultPan: -0.1,
    gainTrimDb: -3.2,
  },
  clarinet: {
    patchId: "clarinet",
    synthType: "fmsynth",
    oscillatorType: "square",
    modulationType: "triangle",
    harmonicity: 3.0,
    modulationIndex: 1.8,
    envelope: { attack: 0.038, decay: 0.18, sustain: 0.82, release: 0.2 },
    filter: { type: "lowpass", frequency: 3600, Q: 1.1, rolloff: -12 },
    formantPeaks: [
      { frequency: 850, gainDb: 3.6, Q: 2.2 },
      { frequency: 2100, gainDb: 2.4, Q: 2.4 },
    ],
    vibrato: { enabled: true, frequency: 5.0, depth: 0.08 },
    distortionAmount: 0.0,
    reverbSend: 0.3,
    defaultPan: 0.12,
    gainTrimDb: -2.6,
  },
  bassoon: {
    patchId: "bassoon",
    synthType: "fmsynth",
    oscillatorType: "sawtooth",
    modulationType: "triangle",
    harmonicity: 2.0,
    modulationIndex: 2.6,
    envelope: { attack: 0.052, decay: 0.2, sustain: 0.82, release: 0.24 },
    filter: { type: "lowpass", frequency: 2500, Q: 1.25, rolloff: -12 },
    formantPeaks: [
      { frequency: 460, gainDb: 4.8, Q: 2.4 },
      { frequency: 1250, gainDb: 3.1, Q: 2.3 },
    ],
    vibrato: { enabled: true, frequency: 4.9, depth: 0.09 },
    distortionAmount: 0.02,
    reverbSend: 0.3,
    defaultPan: 0.24,
    gainTrimDb: -2.2,
  },
  tenor_saxophone: {
    patchId: "tenor_saxophone",
    synthType: "fmsynth",
    oscillatorType: "sawtooth",
    modulationType: "sine",
    harmonicity: 1.5,
    modulationIndex: 3.1,
    envelope: { attack: 0.036, decay: 0.22, sustain: 0.84, release: 0.22 },
    filter: { type: "lowpass", frequency: 3500, Q: 1.35, rolloff: -12 },
    formantPeaks: [
      { frequency: 680, gainDb: 4.6, Q: 2.2 },
      { frequency: 1950, gainDb: 3.6, Q: 2.4 },
    ],
    vibrato: { enabled: true, frequency: 5.3, depth: 0.16 },
    distortionAmount: 0.06,
    reverbSend: 0.32,
    defaultPan: 0.16,
    gainTrimDb: -2.0,
  },
  french_horn: {
    patchId: "french_horn",
    synthType: "monosynth",
    oscillatorType: "fatsawtooth",
    oscillatorCount: 2,
    oscillatorSpreadCents: 6,
    envelope: { attack: 0.068, decay: 0.26, sustain: 0.82, release: 0.28 },
    filter: { type: "lowpass", frequency: 2450, Q: 1.1, rolloff: -24 },
    filterEnvelope: {
      attack: 0.075,
      decay: 0.28,
      sustain: 0.58,
      release: 0.3,
      baseFrequency: 460,
      octaves: 2.3,
    },
    formantPeaks: [
      { frequency: 440, gainDb: 4.5, Q: 2.0 },
      { frequency: 1450, gainDb: 2.4, Q: 2.2 },
    ],
    vibrato: { enabled: false, frequency: 4.6, depth: 0.04 },
    distortionAmount: 0.02,
    reverbSend: 0.4,
    defaultPan: -0.28,
    gainTrimDb: -1.6,
  },
  trumpet: {
    patchId: "trumpet",
    synthType: "monosynth",
    oscillatorType: "sawtooth",
    envelope: { attack: 0.026, decay: 0.18, sustain: 0.84, release: 0.16 },
    filter: { type: "lowpass", frequency: 5600, Q: 1.4, rolloff: -12 },
    filterEnvelope: {
      attack: 0.032,
      decay: 0.2,
      sustain: 0.72,
      release: 0.18,
      baseFrequency: 980,
      octaves: 2.6,
    },
    formantPeaks: [
      { frequency: 1200, gainDb: 5.2, Q: 2.5 },
      { frequency: 2900, gainDb: 4.1, Q: 2.6 },
    ],
    vibrato: { enabled: false, frequency: 5.2, depth: 0.05 },
    distortionAmount: 0.04,
    reverbSend: 0.36,
    defaultPan: 0.28,
    gainTrimDb: -3.2,
  },
  trombone: {
    patchId: "trombone",
    synthType: "monosynth",
    oscillatorType: "fatsawtooth",
    oscillatorCount: 2,
    oscillatorSpreadCents: 5,
    envelope: { attack: 0.048, decay: 0.22, sustain: 0.84, release: 0.22 },
    filter: { type: "lowpass", frequency: 3250, Q: 1.2, rolloff: -24 },
    filterEnvelope: {
      attack: 0.055,
      decay: 0.22,
      sustain: 0.66,
      release: 0.24,
      baseFrequency: 520,
      octaves: 2.5,
    },
    formantPeaks: [
      { frequency: 580, gainDb: 4.8, Q: 2.1 },
      { frequency: 1750, gainDb: 3.3, Q: 2.3 },
    ],
    vibrato: { enabled: false, frequency: 4.7, depth: 0.04 },
    distortionAmount: 0.03,
    reverbSend: 0.38,
    defaultPan: 0.32,
    gainTrimDb: -2.0,
  },
  piano: {
    patchId: "piano",
    synthType: "fmsynth",
    oscillatorType: "triangle",
    modulationType: "sine",
    harmonicity: 2.0,
    modulationIndex: 1.65,
    envelope: { attack: 0.006, decay: 0.68, sustain: 0.28, release: 0.52 },
    filter: { type: "lowpass", frequency: 5200, Q: 0.85, rolloff: -12 },
    formantPeaks: [
      { frequency: 920, gainDb: 2.4, Q: 1.8 },
      { frequency: 2400, gainDb: 1.4, Q: 2.0 },
    ],
    vibrato: { enabled: false, frequency: 4.5, depth: 0 },
    distortionAmount: 0.0,
    reverbSend: 0.32,
    defaultPan: 0.0,
    gainTrimDb: -1.5,
  },
  harp: {
    patchId: "harp",
    synthType: "pluck",
    oscillatorType: "triangle",
    envelope: { attack: 0.004, decay: 0.85, sustain: 0.14, release: 0.88 },
    filter: { type: "lowpass", frequency: 4600, Q: 0.8, rolloff: -12 },
    formantPeaks: [{ frequency: 720, gainDb: 2.4, Q: 1.8 }],
    vibrato: { enabled: false, frequency: 4.5, depth: 0 },
    distortionAmount: 0.0,
    reverbSend: 0.44,
    defaultPan: -0.4,
    gainTrimDb: -1.2,
    pluckResonance: 0.982,
    pluckDampeningHz: 4200,
  },
  timpani: {
    patchId: "timpani",
    synthType: "membrane",
    oscillatorType: "sine",
    envelope: { attack: 0.004, decay: 0.62, sustain: 0.05, release: 0.72 },
    filter: { type: "lowpass", frequency: 1150, Q: 0.9, rolloff: -12 },
    formantPeaks: [{ frequency: 180, gainDb: 4.0, Q: 1.6 }],
    vibrato: { enabled: false, frequency: 4.0, depth: 0 },
    distortionAmount: 0.0,
    reverbSend: 0.4,
    defaultPan: 0.0,
    gainTrimDb: 0.0,
  },
  upright_bass_pizz: {
    patchId: "upright_bass_pizz",
    synthType: "pluck",
    oscillatorType: "triangle",
    envelope: { attack: 0.006, decay: 0.44, sustain: 0.1, release: 0.42 },
    filter: { type: "lowpass", frequency: 1350, Q: 1.0, rolloff: -24 },
    formantPeaks: [
      { frequency: 115, gainDb: 5.2, Q: 1.8 },
      { frequency: 290, gainDb: 2.8, Q: 2.0 },
    ],
    vibrato: { enabled: false, frequency: 4.0, depth: 0 },
    distortionAmount: 0.01,
    reverbSend: 0.2,
    defaultPan: 0.22,
    gainTrimDb: 1.2,
    pluckResonance: 0.962,
    pluckDampeningHz: 1450,
  },
  muted_trumpet: {
    patchId: "muted_trumpet",
    synthType: "fmsynth",
    oscillatorType: "sawtooth",
    modulationType: "square",
    harmonicity: 2.0,
    modulationIndex: 4.2,
    envelope: { attack: 0.022, decay: 0.18, sustain: 0.78, release: 0.16 },
    filter: { type: "lowpass", frequency: 4500, Q: 1.6, rolloff: -12 },
    highpassHz: 340,
    formantPeaks: [
      { frequency: 1850, gainDb: 7.5, Q: 3.6 },
      { frequency: 3450, gainDb: 5.2, Q: 3.2 },
    ],
    vibrato: { enabled: true, frequency: 5.4, depth: 0.11 },
    distortionAmount: 0.07,
    reverbSend: 0.34,
    defaultPan: 0.26,
    gainTrimDb: -3.5,
  },
  jazz_brush_kit: {
    patchId: "jazz_brush_kit",
    synthType: "brush_kit",
    oscillatorType: "sine",
    envelope: { attack: 0.003, decay: 0.24, sustain: 0.02, release: 0.22 },
    filter: { type: "lowpass", frequency: 7600, Q: 0.9, rolloff: -12 },
    formantPeaks: [{ frequency: 3600, gainDb: 3.0, Q: 1.8 }],
    vibrato: { enabled: false, frequency: 4.0, depth: 0 },
    distortionAmount: 0.0,
    reverbSend: 0.22,
    defaultPan: -0.14,
    gainTrimDb: -2.0,
  },
  harpsichord: {
    patchId: "harpsichord",
    synthType: "fmsynth",
    oscillatorType: "sawtooth",
    modulationType: "square",
    harmonicity: 3.0,
    modulationIndex: 4.8,
    envelope: { attack: 0.003, decay: 0.36, sustain: 0.16, release: 0.28 },
    filter: { type: "lowpass", frequency: 6600, Q: 1.25, rolloff: -12 },
    highpassHz: 160,
    formantPeaks: [
      { frequency: 1450, gainDb: 4.2, Q: 2.3 },
      { frequency: 3600, gainDb: 4.4, Q: 2.5 },
    ],
    vibrato: { enabled: false, frequency: 4.0, depth: 0 },
    distortionAmount: 0.03,
    reverbSend: 0.24,
    defaultPan: 0.08,
    gainTrimDb: -3.4,
  },
  pipe_organ: {
    patchId: "pipe_organ",
    synthType: "amsynth",
    oscillatorType: "fatsawtooth",
    oscillatorCount: 3,
    oscillatorSpreadCents: 4,
    modulationType: "sine",
    harmonicity: 2.0,
    envelope: { attack: 0.042, decay: 0.08, sustain: 0.96, release: 0.38 },
    filter: { type: "lowpass", frequency: 4300, Q: 0.85, rolloff: -12 },
    formantPeaks: [
      { frequency: 320, gainDb: 3.4, Q: 1.8 },
      { frequency: 1280, gainDb: 2.2, Q: 2.0 },
    ],
    vibrato: { enabled: false, frequency: 4.0, depth: 0 },
    distortionAmount: 0.01,
    reverbSend: 0.58,
    defaultPan: 0.0,
    gainTrimDb: -2.2,
  },
  acoustic_guitar: {
    patchId: "acoustic_guitar",
    synthType: "pluck",
    oscillatorType: "triangle",
    envelope: { attack: 0.004, decay: 0.55, sustain: 0.16, release: 0.52 },
    filter: { type: "lowpass", frequency: 4200, Q: 0.95, rolloff: -12 },
    formantPeaks: [
      { frequency: 110, gainDb: 3.6, Q: 1.8 },
      { frequency: 240, gainDb: 3.0, Q: 2.0 },
      { frequency: 520, gainDb: 2.2, Q: 2.2 },
    ],
    vibrato: { enabled: false, frequency: 4.0, depth: 0 },
    distortionAmount: 0.0,
    reverbSend: 0.28,
    defaultPan: -0.22,
    gainTrimDb: -0.8,
    pluckResonance: 0.974,
    pluckDampeningHz: 3600,
  },
  analog_synth: {
    patchId: "analog_synth",
    synthType: "monosynth",
    oscillatorType: "fatsawtooth",
    oscillatorCount: 3,
    oscillatorSpreadCents: 18,
    envelope: { attack: 0.012, decay: 0.28, sustain: 0.72, release: 0.32 },
    filter: { type: "lowpass", frequency: 1650, Q: 3.6, rolloff: -24 },
    filterEnvelope: {
      attack: 0.012,
      decay: 0.22,
      sustain: 0.35,
      release: 0.28,
      baseFrequency: 340,
      octaves: 3.1,
    },
    formantPeaks: [{ frequency: 140, gainDb: 4.0, Q: 1.6 }],
    vibrato: { enabled: false, frequency: 4.8, depth: 0.04 },
    distortionAmount: 0.24,
    reverbSend: 0.32,
    defaultPan: 0.04,
    gainTrimDb: -2.4,
  },
  ambient_electric_guitar: {
    patchId: "ambient_electric_guitar",
    synthType: "polysynth",
    oscillatorType: "fattriangle",
    oscillatorCount: 3,
    oscillatorSpreadCents: 12,
    envelope: { attack: 0.11, decay: 0.36, sustain: 0.72, release: 0.84 },
    filter: { type: "lowpass", frequency: 4500, Q: 1.0, rolloff: -12 },
    formantPeaks: [
      { frequency: 420, gainDb: 2.8, Q: 1.9 },
      { frequency: 1950, gainDb: 3.4, Q: 2.2 },
    ],
    vibrato: { enabled: true, frequency: 4.9, depth: 0.16 },
    distortionAmount: 0.05,
    reverbSend: 0.54,
    defaultPan: -0.3,
    gainTrimDb: -1.8,
  },
};

const ALIAS_TO_PATCH: Record<string, InstrumentPatchId> = {
  // Exact & display-name normalized lookups
  violin: "violin",
  "solo violin": "violin",
  fiddle: "violin",
  "gut violin": "violin",
  vln: "violin",
  strings: "violin",
  viola: "viola",
  vla: "viola",
  cello: "cello",
  violoncello: "cello",
  vc: "cello",
  "double bass": "double_bass",
  contrabass: "double_bass",
  "string bass": "double_bass",
  cb: "double_bass",
  flute: "flute",
  "concert flute": "flute",
  "wooden flute": "flute",
  fl: "flute",
  oboe: "oboe",
  "baroque oboe": "oboe",
  ob: "oboe",
  clarinet: "clarinet",
  "clarinet in bb": "clarinet",
  "bb clarinet": "clarinet",
  cl: "clarinet",
  bassoon: "bassoon",
  bsn: "bassoon",
  "tenor saxophone": "tenor_saxophone",
  "tenor sax": "tenor_saxophone",
  saxophone: "tenor_saxophone",
  sax: "tenor_saxophone",
  tsax: "tenor_saxophone",
  "t sax": "tenor_saxophone",
  "french horn": "french_horn",
  "french horn in f": "french_horn",
  horn: "french_horn",
  hn: "french_horn",
  trumpet: "trumpet",
  "trumpet in c": "trumpet",
  tpt: "trumpet",
  trombone: "trombone",
  "tenor trombone": "trombone",
  tbn: "trombone",
  piano: "piano",
  "concert grand piano": "piano",
  "grand piano": "piano",
  "felt piano": "piano",
  pno: "piano",
  harp: "harp",
  "concert harp": "harp",
  "celtic harp": "harp",
  hp: "harp",
  timpani: "timpani",
  "concert timpani": "timpani",
  kettledrums: "timpani",
  timp: "timpani",
  "upright bass pizz": "upright_bass_pizz",
  "upright pizzicato bass": "upright_bass_pizz",
  "upright bass": "upright_bass_pizz",
  "pizzicato bass": "upright_bass_pizz",
  "walking bass": "upright_bass_pizz",
  ubs: "upright_bass_pizz",
  "u bs": "upright_bass_pizz",
  "muted trumpet": "muted_trumpet",
  "muted jazz trumpet": "muted_trumpet",
  "harmon trumpet": "muted_trumpet",
  mtpt: "muted_trumpet",
  "m tpt": "muted_trumpet",
  "jazz brush kit": "jazz_brush_kit",
  "jazz brush and ride kit": "jazz_brush_kit",
  "jazz brush & ride kit": "jazz_brush_kit",
  "brush kit": "jazz_brush_kit",
  brushes: "jazz_brush_kit",
  "jazz drums": "jazz_brush_kit",
  brsh: "jazz_brush_kit",
  harpsichord: "harpsichord",
  "concert harpsichord": "harpsichord",
  hpd: "harpsichord",
  "pipe organ": "pipe_organ",
  "cathedral pipe organ": "pipe_organ",
  organ: "pipe_organ",
  org: "pipe_organ",
  "acoustic guitar": "acoustic_guitar",
  "acoustic folk guitar": "acoustic_guitar",
  "folk guitar": "acoustic_guitar",
  guitar: "acoustic_guitar",
  agtr: "acoustic_guitar",
  "a gtr": "acoustic_guitar",
  "analog synth": "analog_synth",
  "analog sub bass & synth pad": "analog_synth",
  "analog sub bass and synth pad": "analog_synth",
  "analog synthesizer": "analog_synth",
  "synth pad": "analog_synth",
  "sub bass": "analog_synth",
  synth: "analog_synth",
  syn: "analog_synth",
  "ambient electric guitar": "ambient_electric_guitar",
  "electric guitar": "ambient_electric_guitar",
  "ambient guitar": "ambient_electric_guitar",
  egtr: "ambient_electric_guitar",
  "e gtr": "ambient_electric_guitar",
};

const GM_PROGRAM_TO_PATCH = new Map<number, InstrumentPatchId>(
  INSTRUMENTS.map((inst) => [inst.gmProgram, inst.id as InstrumentPatchId])
);

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function normalizeToken(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[._-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Resolves any Wizard instrument identifier, display name, short engraving label,
 * human alias, or GM program number to one of the 23 canonical synthesizer patches.
 */
export function normalizeInstrumentId(
  instrumentIdOrName?: string | null,
  family?: InstrumentFamily,
  gmProgram?: number
): InstrumentPatchId {
  if (typeof instrumentIdOrName === "string" && instrumentIdOrName.trim()) {
    const trimmed = instrumentIdOrName.trim();
    if (PATCH_SET.has(trimmed)) {
      return trimmed as InstrumentPatchId;
    }
    const lowerUnderscore = trimmed.toLowerCase().replace(/[\s-]+/g, "_");
    if (PATCH_SET.has(lowerUnderscore)) {
      return lowerUnderscore as InstrumentPatchId;
    }
    const token = normalizeToken(trimmed);
    const aliasHit = ALIAS_TO_PATCH[token];
    if (aliasHit) {
      return aliasHit;
    }
    // Check substring match against canonical INSTRUMENTS metadata
    const matchedDef = INSTRUMENTS.find(
      (inst) =>
        normalizeToken(inst.name) === token ||
        normalizeToken(inst.shortName) === token
    );
    if (matchedDef && PATCH_SET.has(matchedDef.id)) {
      return matchedDef.id as InstrumentPatchId;
    }
    // Partial keyword fallback for descriptive labels (e.g. "Solo Muted Trumpet", "Warm Cello")
    for (const [alias, patchId] of Object.entries(ALIAS_TO_PATCH)) {
      if (alias.length >= 4 && token.includes(alias)) {
        return patchId;
      }
    }
  }

  if (typeof gmProgram === "number" && GM_PROGRAM_TO_PATCH.has(gmProgram)) {
    return GM_PROGRAM_TO_PATCH.get(gmProgram)!;
  }

  switch (family) {
    case "strings":
      return "violin";
    case "woodwinds":
      return "clarinet";
    case "brass":
      return "french_horn";
    case "keyboard":
      return "piano";
    case "percussion":
      return "timpani";
    default:
      return "piano";
  }
}

export function getInstrumentDefForPatch(patchId: InstrumentPatchId): InstrumentDef {
  return (
    INSTRUMENTS.find((inst) => inst.id === patchId) ??
    INSTRUMENTS.find((inst) => inst.id === "piano") ??
    INSTRUMENTS[0]
  );
}

export function getDefaultTimbrePresetForStyle(
  styleId?: string | null
): InstrumentTimbrePresetId {
  switch (styleId) {
    case "baroque_chamber":
      return "baroque_period";
    case "jazz_noir":
    case "cool_quartet":
      return "vintage_ribbon";
    case "dark_synth_pulse":
    case "electro_acoustic":
      return "analog_saturated";
    case "spectral_ambient":
    case "impressionist_color":
      return "ethereal_shimmer";
    case "nordic_post_rock":
      return "dark_brooding";
    case "chamber_romantic":
    case "chamber_folk":
    case "celtic_ballad":
      return "warm_velvet";
    case "brass_fanfare":
    case "minimalist_pulse":
      return "bright_crystalline";
    default:
      return "natural_concert";
  }
}

export function buildDefaultTimbreConfig(
  preset: InstrumentTimbrePresetId = "natural_concert"
): ActorTimbreConfig {
  const spec =
    INSTRUMENT_TIMBRE_PRESETS[preset] ??
    INSTRUMENT_TIMBRE_PRESETS.natural_concert;
  return {
    preset: spec.id,
    brightness: spec.defaultBrightness,
    resonance: spec.defaultResonance,
    attackScale: Number(spec.attackMultiplier.toFixed(2)),
    detuneCents: 0,
  };
}

export function sanitizeActorTimbreConfig(
  raw?: Partial<ActorTimbreConfig> | null
): ActorTimbreConfig {
  const preset: InstrumentTimbrePresetId =
    raw?.preset && VALID_TIMBRE_PRESETS.has(raw.preset)
      ? raw.preset
      : "natural_concert";
  const defaults = buildDefaultTimbreConfig(preset);
  const numOr = (val: unknown, fallback: number, lo: number, hi: number) => {
    const n = Number(val);
    return Number.isFinite(n) ? Number(clamp(n, lo, hi).toFixed(2)) : fallback;
  };
  return {
    preset,
    brightness: numOr(raw?.brightness, defaults.brightness, 0, 1),
    resonance: numOr(raw?.resonance, defaults.resonance, 0, 1),
    attackScale: numOr(raw?.attackScale, defaults.attackScale, 0.4, 2.2),
    detuneCents: numOr(raw?.detuneCents, defaults.detuneCents, -25, 25),
  };
}

export function isNeutralTimbreConfig(timbre?: ActorTimbreConfig | null): boolean {
  if (!timbre) return true;
  return (
    timbre.preset === "natural_concert" &&
    Math.abs(timbre.brightness - 0.5) < 0.015 &&
    Math.abs(timbre.resonance - 0.5) < 0.015 &&
    Math.abs(timbre.attackScale - 1.0) < 0.015 &&
    Math.abs(timbre.detuneCents) < 0.2
  );
}

/**
 * Resolves the active instrument timbre configuration for an actor.
 * Explicitly selected Wizard timbre always wins; otherwise preserves neutral
 * concert voicing (with gentle vocalProfile brightness coupling only when customized).
 */
export function resolveActorTimbreConfig(
  actor?: Pick<ActorConfig, "timbre" | "vocalProfile"> | null,
  styleId?: string | null,
  options?: { inheritStyleDefault?: boolean }
): ActorTimbreConfig {
  if (actor?.timbre) {
    return sanitizeActorTimbreConfig(actor.timbre);
  }
  if (options?.inheritStyleDefault && styleId) {
    return buildDefaultTimbreConfig(getDefaultTimbrePresetForStyle(styleId));
  }
  return buildDefaultTimbreConfig("natural_concert");
}

export interface ResolvedToneSynthSpec {
  patchId: InstrumentPatchId;
  synthType: ToneSynthEngineType;
  oscillatorType: ToneOscillatorKind;
  oscillatorSpreadCents: number;
  oscillatorCount: number;
  modulationType: "sine" | "triangle" | "sawtooth" | "square";
  harmonicity: number;
  modulationIndex: number;
  envelope: {
    attack: number;
    decay: number;
    sustain: number;
    release: number;
  };
  filter: {
    type: BiquadFilterType;
    frequency: number;
    Q: number;
    rolloff: -12 | -24 | -48 | -96;
  };
  filterEnvelope?: {
    attack: number;
    decay: number;
    sustain: number;
    release: number;
    baseFrequency: number;
    octaves: number;
  };
  highpassHz: number;
  formantPeaks: ToneFormantPeakSpec[];
  vibrato: {
    enabled: boolean;
    frequency: number;
    depth: number;
  };
  distortionAmount: number;
  reverbSend: number;
  pan: number;
  gainTrimDb: number;
  detuneCents: number;
  pluckResonance: number;
  pluckDampeningHz: number;
}

export interface ResolvedInstrumentSynthMapping {
  actorId?: string;
  patchId: InstrumentPatchId;
  instrumentDef: InstrumentDef;
  timbre: ActorTimbreConfig;
  timbrePresetSpec: InstrumentTimbrePresetSpec;
  toneSpec: ResolvedToneSynthSpec;
  effectiveAudioMod?: PsychometricAudioMod;
  cacheKey: string;
  promptTimbreCue: string;
}

export interface ResolveInstrumentMappingInput {
  actorId?: string;
  instrumentId?: string | null;
  instrumentName?: string | null;
  family?: InstrumentFamily;
  gmProgram?: number;
  timbre?: ActorTimbreConfig | null;
  vocalProfile?: ActorVocalProfile | null;
  styleId?: string | null;
  audioMod?: PsychometricAudioMod;
  dominantRegister?: LacanianRegister;
  pan?: number;
  reverbWet?: number;
}

/**
 * Canonical instrument & timbre mapping function connecting Wizard selections
 * directly to the Tone.js synthesizer, offline Web Audio WAV renderer, Node DSP
 * synthesizer, and AI score composition prompts.
 */
export function resolveInstrumentSynthMapping(
  input: ResolveInstrumentMappingInput
): ResolvedInstrumentSynthMapping {
  const patchId = normalizeInstrumentId(
    input.instrumentId ?? input.instrumentName,
    input.family,
    input.gmProgram
  );
  const instrumentDef = getInstrumentDefForPatch(patchId);
  const base = TONE_INSTRUMENT_PATCH_MAP[patchId];
  const timbre = input.timbre
    ? sanitizeActorTimbreConfig(input.timbre)
    : buildDefaultTimbreConfig("natural_concert");
  const presetSpec =
    INSTRUMENT_TIMBRE_PRESETS[timbre.preset] ??
    INSTRUMENT_TIMBRE_PRESETS.natural_concert;

  // Compute net timbre scale factors relative to neutral (brightness=0.5, resonance=0.5, attack=1.0)
  const neutral = isNeutralTimbreConfig(timbre);
  const brightnessDelta = timbre.brightness - presetSpec.defaultBrightness;
  const resonanceDelta = timbre.resonance - presetSpec.defaultResonance;

  const timbreCutoffScale = neutral
    ? 1.0
    : clamp(
        presetSpec.cutoffMultiplier * Math.pow(2, brightnessDelta * 1.15),
        0.38,
        2.1
      );

  const timbreAttackScale = neutral
    ? 1.0
    : clamp(timbre.attackScale, 0.4, 2.2);

  const timbreReleaseScale = neutral
    ? 1.0
    : clamp(presetSpec.releaseMultiplier, 0.65, 1.85);

  const timbreQOffset = neutral
    ? 0
    : presetSpec.resonanceOffset + resonanceDelta * 2.4;

  const timbreDistortion = neutral
    ? 0
    : clamp(
        presetSpec.distortionBoost + Math.max(0, resonanceDelta) * 0.08,
        0,
        0.55
      );

  const timbreReverbOffset = neutral ? 0 : presetSpec.reverbSendOffset;
  const timbreDetuneCents = neutral ? 0 : timbre.detuneCents;

  const mod = input.audioMod;
  const combinedCutoffScale = clamp(
    timbreCutoffScale * (mod?.filterCutoffScale ?? 1),
    0.35,
    2.25
  );
  const combinedAttackScale = clamp(
    timbreAttackScale * (mod?.attackScale ?? 1),
    0.35,
    2.6
  );
  const combinedReleaseScale = clamp(
    timbreReleaseScale * (mod?.releaseScale ?? 1),
    0.45,
    2.5
  );
  const combinedDetuneCents = clamp(
    timbreDetuneCents + (mod?.detuneCents ?? 0),
    -60,
    60
  );
  const combinedDistortion = clamp(
    Math.max(base.distortionAmount, timbreDistortion, mod?.gritAmount ?? 0),
    0,
    0.65
  );
  const combinedReverbSend = clamp(
    (input.reverbWet ?? base.reverbSend) +
      timbreReverbOffset +
      (mod?.reverbSendOffset ?? 0),
    0.04,
    0.88
  );

  // Merge RSI dominant register EQ into formant peaks
  const formantPeaks: ToneFormantPeakSpec[] = base.formantPeaks.map((pk) => ({
    frequency: clamp(
      pk.frequency * (1 + (timbre.brightness - 0.5) * 0.22),
      80,
      7200
    ),
    gainDb: clamp(pk.gainDb + (timbre.resonance - 0.5) * 2.5, -2, 10),
    Q: clamp(pk.Q + timbreQOffset * 0.35, 0.7, 6.0),
  }));
  if (input.dominantRegister === "Symbolic") {
    formantPeaks.push({ frequency: 2800, gainDb: 2.6, Q: 1.6 });
  } else if (input.dominantRegister === "Real") {
    formantPeaks.push({ frequency: 220, gainDb: 3.0, Q: 1.3 });
  }

  const filterFreq = clamp(
    base.filter.frequency * combinedCutoffScale,
    380,
    11000
  );
  const filterQ = clamp(base.filter.Q + timbreQOffset, 0.5, 8.0);

  const vibDepth = clamp(
    base.vibrato.depth *
      (neutral ? 1 : presetSpec.vibratoDepthScale) *
      (mod?.vibratoDepthCents ? clamp(mod.vibratoDepthCents / 9, 0.4, 2.2) : 1),
    0,
    0.42
  );
  const vibFreq = clamp(
    mod?.vibratoRateHz ?? base.vibrato.frequency,
    3.2,
    8.5
  );

  const toneSpec: ResolvedToneSynthSpec = {
    patchId,
    synthType: base.synthType,
    oscillatorType: base.oscillatorType,
    oscillatorSpreadCents: base.oscillatorSpreadCents ?? 8,
    oscillatorCount: base.oscillatorCount ?? 3,
    modulationType: base.modulationType ?? "sine",
    harmonicity: clamp(
      (base.harmonicity ?? 2) * (neutral ? 1 : presetSpec.harmonicityScale),
      0.5,
      6.0
    ),
    modulationIndex: clamp(
      (base.modulationIndex ?? 2) *
        (neutral ? 1 : presetSpec.modulationIndexScale) *
        (0.75 + timbre.brightness * 0.5),
      0.4,
      10.0
    ),
    envelope: {
      attack: clamp(base.envelope.attack * combinedAttackScale, 0.002, 0.45),
      decay: clamp(base.envelope.decay, 0.05, 1.5),
      sustain: clamp(base.envelope.sustain, 0.02, 0.98),
      release: clamp(base.envelope.release * combinedReleaseScale, 0.06, 1.8),
    },
    filter: {
      type: base.filter.type,
      frequency: filterFreq,
      Q: filterQ,
      rolloff: base.filter.rolloff ?? -12,
    },
    filterEnvelope: base.filterEnvelope
      ? {
          ...base.filterEnvelope,
          attack: clamp(
            base.filterEnvelope.attack * combinedAttackScale,
            0.003,
            0.35
          ),
          baseFrequency: clamp(
            base.filterEnvelope.baseFrequency * combinedCutoffScale,
            160,
            4500
          ),
        }
      : undefined,
    highpassHz: base.highpassHz ?? 0,
    formantPeaks,
    vibrato: {
      enabled: base.vibrato.enabled && vibDepth > 0.015,
      frequency: vibFreq,
      depth: vibDepth,
    },
    distortionAmount: combinedDistortion,
    reverbSend: combinedReverbSend,
    pan: clamp((input.pan ?? base.defaultPan) + (mod?.panBias ?? 0), -1, 1),
    gainTrimDb: base.gainTrimDb,
    detuneCents: combinedDetuneCents,
    pluckResonance: clamp(
      (base.pluckResonance ?? 0.97) + (timbre.resonance - 0.5) * 0.02,
      0.9,
      0.995
    ),
    pluckDampeningHz: clamp(
      (base.pluckDampeningHz ?? 3600) * combinedCutoffScale,
      800,
      9000
    ),
  };

  // Preserve exact identity when timbre is neutral so existing audioMod tests stay unchanged
  const effectiveAudioMod: PsychometricAudioMod | undefined = neutral
    ? mod
    : {
        filterCutoffScale: combinedCutoffScale,
        gritAmount: clamp(
          Math.max(mod?.gritAmount ?? 0, timbreDistortion),
          0,
          0.95
        ),
        detuneCents: combinedDetuneCents,
        vibratoRateHz: mod?.vibratoRateHz ?? base.vibrato.frequency,
        vibratoDepthCents: clamp(
          (mod?.vibratoDepthCents ?? 9) * presetSpec.vibratoDepthScale,
          2,
          35
        ),
        attackScale: combinedAttackScale,
        releaseScale: combinedReleaseScale,
        rubatoOffsetMs: mod?.rubatoOffsetMs ?? 0,
        reverbSendOffset: clamp(
          (mod?.reverbSendOffset ?? 0) + timbreReverbOffset,
          -0.3,
          0.4
        ),
        panBias: mod?.panBias ?? 0,
        presenceGainScale: mod?.presenceGainScale ?? 1,
      };

  const cacheKey = [
    input.actorId ?? "voice",
    patchId,
    timbre.preset,
    Math.round(timbre.brightness * 20),
    Math.round(timbre.resonance * 20),
    Math.round(timbre.attackScale * 10),
    Math.round(timbre.detuneCents),
    input.dominantRegister ?? "N",
  ].join(":");

  const promptTimbreCue = neutral
    ? instrumentDef.name
    : `${instrumentDef.name} (${presetSpec.promptCue}${
        timbre.brightness >= 0.72
          ? ", bright upper focus"
          : timbre.brightness <= 0.28
          ? ", dark warm focus"
          : ""
      })`;

  return {
    actorId: input.actorId,
    patchId,
    instrumentDef,
    timbre,
    timbrePresetSpec: presetSpec,
    toneSpec,
    effectiveAudioMod,
    cacheKey,
    promptTimbreCue,
  };
}
