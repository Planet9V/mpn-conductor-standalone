import {
  INSTRUMENTS,
  VOCAL_FACH_SPECS,
  type ActorTimbreConfig,
  type Articulation,
  type DialogueCueSheet,
  type GeneratedScore,
  type InstrumentFamily,
  type PsychometricAudioMod,
  type PsychometricVocalMod,
  type VocalFach,
  type VocalProfile,
} from "./psychometric-calculus";
import {
  getScoreTotalDurationSec,
  mapCumulativeBeatToTimeSec,
  mapTimeSecToMeasureAndBeat,
} from "./dialogue-tempo-map";
import {
  DEFAULT_PRACTICUM_CONFIG,
  HALL_ACOUSTIC_SPECS,
  sanitizePracticumConfig,
  type HallAcousticPreset,
  type PracticumConfig,
} from "./practicum-musicality";
import {
  ALL_INSTRUMENT_PATCH_IDS,
  isNeutralTimbreConfig,
  normalizeInstrumentId,
  resolveInstrumentSynthMapping,
  type ResolvedInstrumentSynthMapping,
} from "./instrument-mapper";
import {
  isToneSynthesizerSupported,
  renderScoreWithToneOffline,
  ToneInstrumentSynthesizer,
  type ToneOfflineRenderOptions,
} from "./tone-synthesizer";

export { ALL_INSTRUMENT_PATCH_IDS };

/**
 * Applies authentic musical swing to off-beat eighth-note positions.
 * At swingRatio = 0.28, an off-beat 0.5 delays to 0.64 (classic triplet jazz feel).
 * Straight meters (swingRatio <= 0) return startBeat unmodified.
 */
export function computeSwungBeatTime(startBeat: number, swingRatio = 0): number {
  if (!Number.isFinite(startBeat) || !Number.isFinite(swingRatio) || swingRatio <= 0.001) {
    return startBeat;
  }
  const clampedSwing = Math.max(0, Math.min(0.45, swingRatio));
  const beatFloor = Math.floor(startBeat);
  const frac = startBeat - beatFloor;
  // Delay off-beat eighth notes (around frac === 0.5) cleanly
  if (Math.abs(frac - 0.5) <= 0.08) {
    return beatFloor + frac + clampedSwing * 0.5;
  }
  return startBeat;
}

export function resolveInstrumentPatch(
  instrumentId?: string,
  family?: InstrumentFamily
): string {
  return normalizeInstrumentId(instrumentId, family);
}

export interface PlaybackPosition {
  isPlaying: boolean;
  currentMeasure: number;
  currentBeat: number;
  totalBeats: number;
  progress: number;
  currentTimeSec?: number;
  totalDurationSec?: number;
}

export interface AcousticBus {
  input: GainNode;
  dryGain: GainNode;
  reverbSend: GainNode;
  reverbTone: BiquadFilterNode;
  masterGain: GainNode;
  bedDuckGain: GainNode;
  vocalCarve: BiquadFilterNode;
  lowShelf: BiquadFilterNode;
  midCarve: BiquadFilterNode;
  presenceShelf: BiquadFilterNode;
  hallPreset: HallAcousticPreset;
  analyser: AnalyserNode | null;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function midiToHz(midi: number, detuneCents = 0): number {
  return 440 * Math.pow(2, (midi - 69) / 12) * Math.pow(2, detuneCents / 1200);
}

/**
 * Generates a realistic stereo concert-hall impulse response combining
 * discrete early reflections (11–54ms with L/R spatial decorrelation) and
 * frequency-damped late reverberation tail.
 */
function buildImpulseResponse(
  ctx: BaseAudioContext,
  decaySec: number,
  preDelaySec: number
): AudioBuffer {
  const sr = Math.max(8000, ctx.sampleRate || 24000);
  const length = Math.max(256, Math.min(sr * 3, Math.floor((decaySec + preDelaySec) * sr)));
  const preDelaySamples = Math.floor(preDelaySec * sr);
  const buffer = ctx.createBuffer(2, length, sr);

  const earlyTapsL = [
    { ms: 11, gain: 0.42 },
    { ms: 19, gain: -0.34 },
    { ms: 28, gain: 0.28 },
    { ms: 41, gain: -0.22 },
    { ms: 54, gain: 0.16 },
  ];
  const earlyTapsR = [
    { ms: 13, gain: -0.4 },
    { ms: 22, gain: 0.33 },
    { ms: 31, gain: -0.26 },
    { ms: 45, gain: 0.21 },
    { ms: 58, gain: -0.15 },
  ];

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    const taps = ch === 0 ? earlyTapsL : earlyTapsR;
    for (const tap of taps) {
      const idx = preDelaySamples + Math.floor((tap.ms / 1000) * sr);
      if (idx >= 0 && idx < length) {
        data[idx] += tap.gain * 0.55;
      }
    }

    let seed = ch === 0 ? 1234567 : 7654321;
    let lpState = 0;
    for (let i = preDelaySamples; i < length; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const white = (seed / 0xffffffff) * 2 - 1;
      const t = (i - preDelaySamples) / Math.max(1, length - preDelaySamples);
      // Progressive high-frequency air absorption as reverb tail decays
      const lpCoeff = 0.25 + t * 0.62;
      lpState = lpState * lpCoeff + white * (1 - lpCoeff);
      const decay = Math.pow(1 - t, 2.35);
      data[i] += lpState * decay * 0.4;
    }
  }
  return buffer;
}

function buildNoiseBuffer(
  ctx: BaseAudioContext,
  durationSec = 0.08
): AudioBuffer {
  const sr = Math.max(8000, ctx.sampleRate || 24000);
  const length = Math.max(128, Math.floor(sr * durationSec));
  const buffer = ctx.createBuffer(1, length, sr);
  const data = buffer.getChannelData(0);
  let seed = 987654321;
  for (let i = 0; i < length; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const white = (seed / 0xffffffff) * 2 - 1;
    const env = Math.exp((-i / Math.max(1, length)) * 5.2);
    data[i] = white * env;
  }
  return buffer;
}

function makeGritCurve(amount: number): Float32Array<ArrayBuffer> {
  const samples = 256;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  const k = Math.max(1, amount * 42);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
  }
  return curve;
}

export function buildAcousticBus(
  ctx: BaseAudioContext,
  reverbWet: number,
  masterVolume: number,
  practicum?: Partial<PracticumConfig>
): AcousticBus {
  const cfg = sanitizePracticumConfig(practicum);
  const hallSpec = HALL_ACOUSTIC_SPECS[cfg.hallPreset];

  const input = ctx.createGain();
  const dryGain = ctx.createGain();
  const reverbSend = ctx.createGain();
  const convolver = ctx.createConvolver();
  const reverbTone = ctx.createBiquadFilter();
  const lowShelf = ctx.createBiquadFilter();
  const midCarve = ctx.createBiquadFilter();
  const vocalCarve = ctx.createBiquadFilter();
  const presenceShelf = ctx.createBiquadFilter();
  const compressor = ctx.createDynamicsCompressor();
  const bedDuckGain = ctx.createGain();
  const masterGain = ctx.createGain();

  dryGain.gain.value = clamp(1 - reverbWet * 0.25, 0.45, 1);
  reverbSend.gain.value = clamp(
    reverbWet * hallSpec.wetScale * cfg.masterEq.reverbTrim,
    0.04,
    0.95
  );

  convolver.buffer = buildImpulseResponse(
    ctx,
    hallSpec.decaySec,
    hallSpec.preDelaySec
  );

  reverbTone.type = "lowpass";
  reverbTone.frequency.value = hallSpec.reverbLowpassHz;
  reverbTone.Q.value = 0.7;

  lowShelf.type = "lowshelf";
  lowShelf.frequency.value = 120;
  lowShelf.gain.value = cfg.masterEq.lowShelfDb;

  midCarve.type = "peaking";
  midCarve.frequency.value = cfg.masterEq.midCarveHz;
  midCarve.Q.value = 1.1;
  midCarve.gain.value = cfg.masterEq.midCarveDb;

  // Dynamic spectral sidechain pocket (1.2kHz–4.2kHz speech intelligibility band)
  vocalCarve.type = "peaking";
  vocalCarve.frequency.value = 2400;
  vocalCarve.Q.value = 0.85;
  vocalCarve.gain.value = 0;

  presenceShelf.type = "highshelf";
  presenceShelf.frequency.value = 4200;
  presenceShelf.gain.value = cfg.masterEq.presenceShelfDb;

  compressor.threshold.value = -10;
  compressor.knee.value = 18;
  compressor.ratio.value = 3.2;
  compressor.attack.value = 0.008;
  compressor.release.value = 0.18;

  bedDuckGain.gain.value = 1.0;
  masterGain.gain.value = clamp(masterVolume, 0, 1.5);

  input.connect(dryGain);
  dryGain.connect(lowShelf);

  input.connect(reverbSend);
  reverbSend.connect(convolver);
  convolver.connect(reverbTone);
  reverbTone.connect(lowShelf);

  lowShelf.connect(midCarve);
  midCarve.connect(vocalCarve);
  vocalCarve.connect(presenceShelf);
  presenceShelf.connect(compressor);
  compressor.connect(bedDuckGain);
  bedDuckGain.connect(masterGain);

  let analyser: AnalyserNode | null = null;
  if (typeof (ctx as AudioContext).createAnalyser === "function") {
    analyser = (ctx as AudioContext).createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.65;
    masterGain.connect(analyser);
    analyser.connect(ctx.destination);
  } else {
    masterGain.connect(ctx.destination);
  }

  return {
    input,
    dryGain,
    reverbSend,
    reverbTone,
    masterGain,
    bedDuckGain,
    vocalCarve,
    lowShelf,
    midCarve,
    presenceShelf,
    hallPreset: cfg.hallPreset,
    analyser,
  };
}

interface PatchSpec {
  peakingFreqs: number[];
  peakingGains: number[];
  lowpassBaseHz: number;
  highpassHz?: number;
  attackSec: number;
  releaseSec: number;
  oscTypes: OscillatorType[];
  harmonics: number[];
  detuneSpreadCents?: number[];
  partialWeights?: number[];
  hasVibratoLfo: boolean;
  noiseTransient?: "pluck" | "mallet" | "breath" | "hammer" | "brush" | "pick" | "chiff";
  isTimpani?: boolean;
  isPluckedDecay?: boolean;
  isBrushKit?: boolean;
  isAnalogSynth?: boolean;
  isPipeOrgan?: boolean;
  isAmbientGuitar?: boolean;
  filterQ?: number;
}

const PATCH_SPECS: Record<string, PatchSpec> = {
  violin: {
    peakingFreqs: [520, 2600],
    peakingGains: [4.2, 3.6],
    lowpassBaseHz: 5400,
    attackSec: 0.055,
    releaseSec: 0.18,
    oscTypes: ["sawtooth", "sawtooth", "triangle"],
    harmonics: [1, 1, 2],
    detuneSpreadCents: [-4.5, 4.5, 1.5],
    partialWeights: [0.44, 0.42, 0.22],
    hasVibratoLfo: true,
    noiseTransient: "breath",
  },
  viola: {
    peakingFreqs: [380, 1900],
    peakingGains: [4.5, 3.0],
    lowpassBaseHz: 4300,
    attackSec: 0.065,
    releaseSec: 0.2,
    oscTypes: ["sawtooth", "sawtooth", "triangle"],
    harmonics: [1, 1, 2],
    detuneSpreadCents: [-4, 4, 0],
    partialWeights: [0.46, 0.42, 0.22],
    hasVibratoLfo: true,
  },
  cello: {
    peakingFreqs: [240, 1150],
    peakingGains: [4.8, 3.2],
    lowpassBaseHz: 3300,
    attackSec: 0.075,
    releaseSec: 0.24,
    oscTypes: ["sawtooth", "sawtooth", "triangle"],
    harmonics: [1, 1, 2],
    detuneSpreadCents: [-3.5, 3.5, 0],
    partialWeights: [0.48, 0.42, 0.24],
    hasVibratoLfo: true,
  },
  double_bass: {
    peakingFreqs: [135, 620],
    peakingGains: [5.0, 2.8],
    lowpassBaseHz: 1950,
    attackSec: 0.09,
    releaseSec: 0.26,
    oscTypes: ["sawtooth", "triangle", "sine"],
    harmonics: [1, 1, 2],
    detuneSpreadCents: [-2.5, 2.5, 0],
    partialWeights: [0.5, 0.42, 0.22],
    hasVibratoLfo: true,
  },
  flute: {
    peakingFreqs: [],
    peakingGains: [],
    lowpassBaseHz: 4800,
    attackSec: 0.045,
    releaseSec: 0.14,
    oscTypes: ["sine", "triangle"],
    harmonics: [1, 2],
    hasVibratoLfo: true,
    noiseTransient: "breath",
  },
  oboe: {
    peakingFreqs: [1100, 2800],
    peakingGains: [5.5, 4.0],
    lowpassBaseHz: 4600,
    attackSec: 0.038,
    releaseSec: 0.12,
    oscTypes: ["sawtooth", "square"],
    harmonics: [1, 2],
    hasVibratoLfo: true,
  },
  clarinet: {
    peakingFreqs: [850, 2100],
    peakingGains: [3.6, 2.5],
    lowpassBaseHz: 3800,
    attackSec: 0.035,
    releaseSec: 0.14,
    oscTypes: ["square", "triangle"],
    harmonics: [1, 3],
    hasVibratoLfo: true,
  },
  bassoon: {
    peakingFreqs: [460, 1250],
    peakingGains: [4.8, 3.2],
    lowpassBaseHz: 2600,
    attackSec: 0.05,
    releaseSec: 0.16,
    oscTypes: ["sawtooth", "triangle"],
    harmonics: [1, 2],
    hasVibratoLfo: true,
  },
  tenor_saxophone: {
    peakingFreqs: [680, 1950],
    peakingGains: [4.6, 3.8],
    lowpassBaseHz: 3900,
    attackSec: 0.032,
    releaseSec: 0.15,
    oscTypes: ["sawtooth", "square"],
    harmonics: [1, 2],
    hasVibratoLfo: true,
  },
  french_horn: {
    peakingFreqs: [440, 1450],
    peakingGains: [4.5, 2.4],
    lowpassBaseHz: 2600,
    attackSec: 0.065,
    releaseSec: 0.18,
    oscTypes: ["sawtooth", "triangle"],
    harmonics: [1, 2],
    hasVibratoLfo: false,
  },
  trumpet: {
    peakingFreqs: [1200, 2900],
    peakingGains: [5.2, 4.2],
    lowpassBaseHz: 5800,
    attackSec: 0.025,
    releaseSec: 0.11,
    oscTypes: ["sawtooth", "square"],
    harmonics: [1, 2],
    hasVibratoLfo: false,
  },
  trombone: {
    peakingFreqs: [580, 1750],
    peakingGains: [4.8, 3.4],
    lowpassBaseHz: 3400,
    attackSec: 0.045,
    releaseSec: 0.16,
    oscTypes: ["sawtooth", "triangle"],
    harmonics: [1, 2],
    hasVibratoLfo: false,
  },
  piano: {
    peakingFreqs: [920, 2400],
    peakingGains: [2.4, 1.4],
    lowpassBaseHz: 5200,
    attackSec: 0.007,
    releaseSec: 0.36,
    oscTypes: ["triangle", "triangle", "sine", "sawtooth"],
    harmonics: [1, 1, 2, 3],
    detuneSpreadCents: [-2, 2, 0, 1],
    partialWeights: [0.46, 0.44, 0.24, 0.12],
    hasVibratoLfo: false,
    noiseTransient: "hammer",
  },
  harp: {
    peakingFreqs: [720],
    peakingGains: [2.4],
    lowpassBaseHz: 4600,
    attackSec: 0.005,
    releaseSec: 0.55,
    oscTypes: ["triangle", "sine", "sine", "sine"],
    harmonics: [1, 2, 3, 4],
    hasVibratoLfo: false,
    noiseTransient: "pluck",
  },
  timpani: {
    peakingFreqs: [180],
    peakingGains: [4.0],
    lowpassBaseHz: 1100,
    attackSec: 0.004,
    releaseSec: 0.62,
    oscTypes: ["sine", "triangle", "sine"],
    harmonics: [1, 1.5, 1.98],
    hasVibratoLfo: false,
    noiseTransient: "mallet",
    isTimpani: true,
  },
  // 8 Native Multi-Layer Physical & Analog DSP Instruments
  upright_bass_pizz: {
    peakingFreqs: [115, 290],
    peakingGains: [5.2, 2.8],
    lowpassBaseHz: 1350,
    attackSec: 0.006,
    releaseSec: 0.34,
    oscTypes: ["triangle", "sine", "sawtooth"],
    harmonics: [1, 2, 3],
    partialWeights: [0.76, 0.28, 0.1],
    hasVibratoLfo: false,
    noiseTransient: "pluck",
    isPluckedDecay: true,
  },
  muted_trumpet: {
    peakingFreqs: [1850, 3450],
    peakingGains: [7.8, 5.5],
    lowpassBaseHz: 4600,
    highpassHz: 340,
    attackSec: 0.022,
    releaseSec: 0.12,
    oscTypes: ["sawtooth", "square"],
    harmonics: [1, 2],
    partialWeights: [0.62, 0.36],
    hasVibratoLfo: true,
    noiseTransient: "breath",
  },
  jazz_brush_kit: {
    peakingFreqs: [3600],
    peakingGains: [3.2],
    lowpassBaseHz: 7800,
    attackSec: 0.003,
    releaseSec: 0.24,
    oscTypes: ["sine"],
    harmonics: [1],
    hasVibratoLfo: false,
    noiseTransient: "brush",
    isBrushKit: true,
  },
  harpsichord: {
    peakingFreqs: [1450, 3600],
    peakingGains: [4.2, 4.6],
    lowpassBaseHz: 6600,
    highpassHz: 160,
    attackSec: 0.003,
    releaseSec: 0.24,
    oscTypes: ["sawtooth", "square", "sawtooth", "triangle"],
    harmonics: [1, 2, 3, 4],
    partialWeights: [0.52, 0.34, 0.22, 0.14],
    hasVibratoLfo: false,
    noiseTransient: "pluck",
    isPluckedDecay: true,
  },
  pipe_organ: {
    peakingFreqs: [320, 1280],
    peakingGains: [3.4, 2.2],
    lowpassBaseHz: 4400,
    attackSec: 0.042,
    releaseSec: 0.32,
    oscTypes: ["sine", "triangle", "sine", "sine", "sine"],
    harmonics: [0.5, 1, 2, 2.996, 4],
    partialWeights: [0.42, 0.6, 0.34, 0.18, 0.16],
    hasVibratoLfo: false,
    noiseTransient: "chiff",
    isPipeOrgan: true,
  },
  acoustic_guitar: {
    peakingFreqs: [110, 240, 520],
    peakingGains: [3.8, 3.2, 2.4],
    lowpassBaseHz: 4200,
    attackSec: 0.004,
    releaseSec: 0.42,
    oscTypes: ["triangle", "sawtooth", "sine"],
    harmonics: [1, 2, 3],
    partialWeights: [0.68, 0.28, 0.15],
    hasVibratoLfo: false,
    noiseTransient: "pick",
    isPluckedDecay: true,
  },
  analog_synth: {
    peakingFreqs: [140],
    peakingGains: [4.0],
    lowpassBaseHz: 1650,
    attackSec: 0.012,
    releaseSec: 0.26,
    oscTypes: ["sawtooth", "sawtooth", "sine"],
    harmonics: [1, 1, 0.5],
    detuneSpreadCents: [-8, 8, 0],
    partialWeights: [0.5, 0.48, 0.56],
    hasVibratoLfo: false,
    isAnalogSynth: true,
    filterQ: 3.6,
  },
  ambient_electric_guitar: {
    peakingFreqs: [420, 1950],
    peakingGains: [2.8, 3.4],
    lowpassBaseHz: 4600,
    attackSec: 0.11,
    releaseSec: 0.72,
    oscTypes: ["triangle", "triangle", "sine"],
    harmonics: [1, 1, 2],
    detuneSpreadCents: [-6, 6, 3],
    partialWeights: [0.56, 0.5, 0.26],
    hasVibratoLfo: true,
    isAmbientGuitar: true,
  },
};

export function triggerAcousticVoice(
  ctx: BaseAudioContext,
  bus: AcousticBus,
  midi: number,
  startTime: number,
  durationSec: number,
  gainLevel: number,
  family: InstrumentFamily,
  articulation: Articulation,
  pan: number,
  reverbSend: number,
  instrumentId?: string,
  audioMod?: PsychometricAudioMod,
  dominantRegister?: "Real" | "Symbolic" | "Imaginary",
  timbre?: ActorTimbreConfig,
  styleId?: string
): string {
  const mapping = resolveInstrumentSynthMapping({
    instrumentId,
    family,
    timbre,
    styleId,
    audioMod,
    dominantRegister,
    pan,
    reverbWet: reverbSend,
  });
  const patchId = mapping.patchId;
  const effectiveMod = mapping.effectiveAudioMod;
  const timbreActive = !isNeutralTimbreConfig(mapping.timbre);
  const spec = PATCH_SPECS[patchId] ?? PATCH_SPECS.piano;

  const detuneCents = effectiveMod?.detuneCents ?? 0;
  const baseFreq = midiToHz(midi, detuneCents);
  const rubatoSec = Math.max(0, (effectiveMod?.rubatoOffsetMs ?? 0) / 1000);
  const t0 = Math.max(0, startTime + rubatoSec);
  const artScale =
    articulation === "staccato"
      ? 0.52
      : articulation === "pizzicato"
      ? 0.45
      : articulation === "marcato"
      ? 0.85
      : 1.02;
  const effDur = Math.max(0.08, durationSec * artScale);
  const attack = Math.max(
    0.003,
    spec.attackSec * (effectiveMod?.attackScale ?? 1)
  );
  const release = Math.max(
    0.04,
    spec.releaseSec * (effectiveMod?.releaseScale ?? 1)
  );
  const tEnd = t0 + effDur + release;

  const voiceSum = ctx.createGain();
  voiceSum.gain.value = 1;

  // Dedicated Jazz Brush & Ride Kit physical percussion synth (pitch-mapped)
  if (spec.isBrushKit) {
    if (midi < 44) {
      // Warm damped jazz acoustic kick
      const kickOsc = ctx.createOscillator();
      kickOsc.type = "sine";
      kickOsc.frequency.setValueAtTime(118, t0);
      kickOsc.frequency.exponentialRampToValueAtTime(46, t0 + 0.065);
      const kg = ctx.createGain();
      kg.gain.setValueAtTime(0.001, t0);
      kg.gain.linearRampToValueAtTime(0.88, t0 + 0.004);
      kg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
      kickOsc.connect(kg);
      kg.connect(voiceSum);
      kickOsc.start(t0);
      kickOsc.stop(t0 + 0.24);
    } else if (midi < 56) {
      // Brushed jazz snare swish + warm shell
      const brushSrc = ctx.createBufferSource();
      brushSrc.buffer = buildNoiseBuffer(ctx, 0.16);
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(2200, t0);
      bp.frequency.exponentialRampToValueAtTime(4200, t0 + 0.12);
      bp.Q.value = 1.1;
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.001, t0);
      bg.gain.linearRampToValueAtTime(0.55, t0 + 0.014);
      bg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
      brushSrc.connect(bp);
      bp.connect(bg);
      bg.connect(voiceSum);
      brushSrc.start(t0);
      brushSrc.stop(t0 + 0.17);

      const shellOsc = ctx.createOscillator();
      shellOsc.type = "triangle";
      shellOsc.frequency.value = 192;
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.22, t0);
      sg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.075);
      shellOsc.connect(sg);
      sg.connect(voiceSum);
      shellOsc.start(t0);
      shellOsc.stop(t0 + 0.08);
    } else {
      // Ride cymbal metallic shimmer + stick ping
      const ratios = [1.0, 1.47, 2.11, 2.94];
      const baseMetallic = midi >= 64 ? 610 : 540;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 3800;
      hp.connect(voiceSum);
      ratios.forEach((r, idx) => {
        const osc = ctx.createOscillator();
        osc.type = "square";
        osc.frequency.value = baseMetallic * r * 5.2;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.14 / (idx + 1), t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
        osc.connect(g);
        g.connect(hp);
        osc.start(t0);
        osc.stop(t0 + 0.25);
      });
      const pingNoise = ctx.createBufferSource();
      pingNoise.buffer = buildNoiseBuffer(ctx, 0.055);
      const pingGain = ctx.createGain();
      pingGain.gain.value = 0.28;
      pingNoise.connect(pingGain);
      pingGain.connect(hp);
      pingNoise.start(t0);
      pingNoise.stop(t0 + 0.06);
    }
  } else {
    // Instrument oscillators
    let primaryOsc: OscillatorNode | null = null;
    spec.oscTypes.forEach((oscType, idx) => {
      const osc = ctx.createOscillator();
      osc.type = oscType;
      const harmonic = spec.harmonics[idx] ?? 1;
      const freq = Math.max(24, baseFreq * harmonic);
      if (spec.isTimpani) {
        osc.frequency.setValueAtTime(freq * 1.18, t0);
        osc.frequency.exponentialRampToValueAtTime(freq, t0 + 0.065);
      } else if (patchId === "upright_bass_pizz") {
        // Acoustic string pluck pitch settle
        osc.frequency.setValueAtTime(freq * 1.035, t0);
        osc.frequency.exponentialRampToValueAtTime(freq, t0 + 0.028);
      } else {
        osc.frequency.setValueAtTime(freq, t0);
        osc.frequency.value = freq;
      }

      if (spec.detuneSpreadCents && typeof spec.detuneSpreadCents[idx] === "number") {
        osc.detune.value = spec.detuneSpreadCents[idx];
      }

      const partialGain = ctx.createGain();
      partialGain.gain.value =
        spec.partialWeights?.[idx] ?? (idx === 0 ? 0.65 : 0.28 / (idx + 0.5));
      osc.connect(partialGain);
      partialGain.connect(voiceSum);
      osc.start(t0);
      osc.stop(tEnd);
      if (idx === 0) primaryOsc = osc;
    });

    // Vibrato LFO for expressive bowed/wind/ambient patches
    if (spec.hasVibratoLfo && primaryOsc) {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = "sine";
      lfo.frequency.value = clamp(effectiveMod?.vibratoRateHz ?? 5.2, 3.2, 8.5);
      lfoGain.gain.value = clamp(effectiveMod?.vibratoDepthCents ?? 9, 2, 35);
      lfo.connect(lfoGain);
      lfoGain.connect((primaryOsc as OscillatorNode).detune);
      lfo.start(t0);
      lfo.stop(tEnd);
    }

    // Transient burst (harp/harpsichord/bass pluck, guitar pick, timpani mallet, flute/trumpet breath, organ chiff, piano hammer)
    if (spec.noiseTransient) {
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = buildNoiseBuffer(
        ctx,
        spec.noiseTransient === "breath" || spec.noiseTransient === "chiff" ? 0.095 : 0.045
      );
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = "bandpass";
      noiseFilter.frequency.value =
        spec.noiseTransient === "mallet"
          ? 420
          : spec.noiseTransient === "pluck"
          ? patchId === "harpsichord"
            ? 3400
            : patchId === "upright_bass_pizz"
            ? 950
            : 1800
          : spec.noiseTransient === "pick"
          ? 2400
          : spec.noiseTransient === "chiff"
          ? 1850
          : spec.noiseTransient === "breath"
          ? 2600
          : 1400;
      noiseFilter.Q.value = patchId === "harpsichord" ? 1.8 : 1.2;
      const noiseGain = ctx.createGain();
      noiseGain.gain.value =
        spec.noiseTransient === "breath" || spec.noiseTransient === "chiff"
          ? 0.09
          : patchId === "harpsichord"
          ? 0.34
          : 0.24;
      noiseSrc.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(voiceSum);
      noiseSrc.start(t0);
      noiseSrc.stop(Math.min(tEnd, t0 + 0.12));
    }
  }

  let chainNode: AudioNode = voiceSum;

  // Optional highpass for Harmon-muted trumpet / harpsichord clarity
  if (spec.highpassHz && spec.highpassHz > 40) {
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = spec.highpassHz;
    hp.Q.value = 0.85;
    chainNode.connect(hp);
    chainNode = hp;
  }

  // Instrument formant peaking filters
  spec.peakingFreqs.forEach((pf, idx) => {
    const peak = ctx.createBiquadFilter();
    peak.type = "peaking";
    peak.frequency.value = pf;
    peak.Q.value = patchId === "muted_trumpet" ? 3.8 : 2.4;
    peak.gain.value = spec.peakingGains[idx] ?? 3.0;
    chainNode.connect(peak);
    chainNode = peak;
  });

  // RSI acoustic depth EQ
  if (dominantRegister === "Symbolic") {
    const symEq = ctx.createBiquadFilter();
    symEq.type = "peaking";
    symEq.frequency.value = 2800;
    symEq.Q.value = 1.6;
    symEq.gain.value = 2.8;
    chainNode.connect(symEq);
    chainNode = symEq;
  } else if (dominantRegister === "Real") {
    const realEq = ctx.createBiquadFilter();
    realEq.type = "peaking";
    realEq.frequency.value = 220;
    realEq.Q.value = 1.3;
    realEq.gain.value = 3.2;
    chainNode.connect(realEq);
    chainNode = realEq;
  }

  // Main tonal lowpass (with resonant filter envelope sweep for Analog Synth)
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  const baseCutoff = clamp(
    spec.lowpassBaseHz * (effectiveMod?.filterCutoffScale ?? 1),
    420,
    9500
  );
  const resolvedFilterQ = timbreActive
    ? clamp(mapping.toneSpec.filter.Q, 0.5, 8.0)
    : spec.filterQ ?? 0.85;
  if (spec.isAnalogSynth) {
    lp.Q.value = timbreActive ? resolvedFilterQ : spec.filterQ ?? 3.6;
    lp.frequency.setValueAtTime(clamp(baseCutoff * 2.8, 900, 8200), t0);
    lp.frequency.exponentialRampToValueAtTime(
      clamp(baseCutoff * 0.72, 360, 4800),
      t0 + Math.min(0.22, effDur * 0.85)
    );
  } else {
    lp.frequency.value = baseCutoff;
    lp.Q.value = resolvedFilterQ;
  }
  chainNode.connect(lp);
  chainNode = lp;

  // Psychometric dark-triad/repulsion grit WaveShaper (or warm analog saturation for analog_synth / analog timbre)
  const effectiveGrit = Math.max(
    effectiveMod?.gritAmount ?? 0,
    spec.isAnalogSynth ? 0.24 : 0
  );
  if (effectiveGrit > 0.05) {
    const shaper = ctx.createWaveShaper();
    shaper.curve = makeGritCurve(effectiveGrit);
    shaper.oversample = "2x";
    chainNode.connect(shaper);
    chainNode = shaper;
  }

  if (effectiveMod && effectiveMod.filterCutoffScale < 0.95) {
    const shelf = ctx.createBiquadFilter();
    shelf.type = "highshelf";
    shelf.frequency.value = 2400;
    shelf.gain.value = -6 * (1 - effectiveMod.filterCutoffScale);
    chainNode.connect(shelf);
    chainNode = shelf;
  }

  // Amplitude envelope (plucked decay vs flat pipe-organ sustain vs expressive swell)
  const envGain = ctx.createGain();
  const peakGain = clamp(
    gainLevel * (effectiveMod?.presenceGainScale ?? 1),
    0.01,
    0.9
  );
  envGain.gain.setValueAtTime(0.0001, t0);
  envGain.gain.linearRampToValueAtTime(peakGain, t0 + attack);
  if (spec.isPluckedDecay) {
    envGain.gain.exponentialRampToValueAtTime(
      Math.max(0.0005, peakGain * 0.28),
      t0 + Math.max(attack + 0.02, effDur)
    );
  } else if (spec.isPipeOrgan) {
    envGain.gain.linearRampToValueAtTime(
      peakGain * 0.96,
      t0 + Math.max(attack + 0.01, effDur)
    );
  } else {
    envGain.gain.linearRampToValueAtTime(
      peakGain * 0.78,
      t0 + Math.max(attack + 0.01, effDur)
    );
  }
  envGain.gain.exponentialRampToValueAtTime(0.0001, tEnd);
  chainNode.connect(envGain);

  // Stereo panner
  const panner = ctx.createStereoPanner();
  panner.pan.value = clamp(pan + (effectiveMod?.panBias ?? 0), -1, 1);
  envGain.connect(panner);

  // Dry + reverb trim send into AcousticBus
  const outTrim = ctx.createGain();
  const effReverbBoost = clamp(
    1 + (reverbSend + (effectiveMod?.reverbSendOffset ?? 0)) * 0.22 + (spec.isAmbientGuitar ? 0.14 : 0),
    0.65,
    1.35
  );
  outTrim.gain.value = effReverbBoost;
  panner.connect(outTrim);
  outTrim.connect(bus.input);

  return patchId;
}

export function foldMidiToVocalFach(midi: number, fach: VocalFach): number {
  const spec = VOCAL_FACH_SPECS[fach] ?? VOCAL_FACH_SPECS.baritone;
  let m = Math.round(midi);
  while (m < spec.minMidi) m += 12;
  while (m > spec.maxMidi) m -= 12;
  return clamp(m, spec.minMidi, spec.maxMidi);
}

export interface TriggerVocalResult {
  mode: VocalProfile["mode"];
  fach: VocalFach;
  voiceCount: number;
  effectiveDetuneCents: number;
}

export function triggerVocalSoloistVoice(
  ctx: BaseAudioContext,
  bus: AcousticBus,
  midi: number,
  startTime: number,
  durationSec: number,
  gainLevel: number,
  vocalProfile: VocalProfile,
  vocalMod: PsychometricVocalMod | undefined,
  pan: number,
  articulation: Articulation
): TriggerVocalResult | null {
  if (!vocalProfile || vocalProfile.mode === "spoken") {
    return null;
  }

  const effectiveDetuneCents =
    vocalMod?.effectiveDetuneCents ?? vocalProfile.tuningCents ?? 0;
  const effRate = clamp(
    vocalMod?.effectiveVibratoRateHz ?? vocalProfile.vibratoRateHz ?? 5.4,
    3.5,
    8.5
  );
  const effDepthCents = clamp(
    (vocalMod?.effectiveVibratoDepth ?? vocalProfile.vibratoDepth ?? 0.5) * 32,
    4,
    42
  );
  const t0 = Math.max(0, startTime);
  const effDur = Math.max(
    0.1,
    durationSec * (articulation === "staccato" ? 0.65 : 1.0)
  );
  const tEnd = t0 + effDur + 0.18;

  const spawnSingleSinger = (
    singerMidi: number,
    fach: VocalFach,
    singerPan: number,
    voiceGain: number
  ) => {
    const spec = VOCAL_FACH_SPECS[fach] ?? VOCAL_FACH_SPECS.baritone;
    const folded = foldMidiToVocalFach(singerMidi, fach);
    const freq = midiToHz(folded, effectiveDetuneCents);

    const primary = ctx.createOscillator();
    primary.type = "sawtooth";
    const warm = ctx.createOscillator();
    warm.type = "triangle";

    if (vocalProfile.mode === "dramatic_recitative") {
      primary.frequency.setValueAtTime(freq * 1.06, t0);
      primary.frequency.exponentialRampToValueAtTime(freq, t0 + 0.055);
      warm.frequency.setValueAtTime(freq * 0.53, t0);
      warm.frequency.exponentialRampToValueAtTime(freq * 0.5, t0 + 0.055);
    } else {
      primary.frequency.setValueAtTime(freq, t0);
      primary.frequency.value = freq;
      warm.frequency.setValueAtTime(freq * 0.5, t0);
      warm.frequency.value = freq * 0.5;
    }

    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = effRate;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = effDepthCents;
    lfo.connect(lfoGain);
    lfoGain.connect(primary.detune);

    const glottalSum = ctx.createGain();
    glottalSum.gain.value = 1;
    const primGain = ctx.createGain();
    primGain.gain.value = 0.72;
    const warmGain = ctx.createGain();
    warmGain.gain.value = 0.28;

    primary.connect(primGain);
    primGain.connect(glottalSum);
    warm.connect(warmGain);
    warmGain.connect(glottalSum);

    // 3 parallel vocal tract formant bandpass filters
    const formantSum = ctx.createGain();
    formantSum.gain.value = 1;
    const brightnessScale = 0.88 + (vocalProfile.timbreBrightness ?? 0.55) * 0.28;

    spec.formantsHz.forEach((fHz, idx) => {
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = clamp(fHz * brightnessScale, 180, 4800);
      bp.Q.value = idx === 0 ? 4.5 : idx === 1 ? 6.0 : 7.5;
      const fg = ctx.createGain();
      fg.gain.value = idx === 0 ? 0.65 : idx === 1 ? 0.45 : 0.28;
      glottalSum.connect(bp);
      bp.connect(fg);
      fg.connect(formantSum);
    });

    let postNode: AudioNode = formantSum;
    if (vocalProfile.mode === "operatic") {
      const singersFormant = ctx.createBiquadFilter();
      singersFormant.type = "peaking";
      singersFormant.frequency.value = spec.singersFormantHz;
      singersFormant.Q.value = 3.2;
      singersFormant.gain.value = 6.5;
      postNode.connect(singersFormant);
      postNode = singersFormant;
    }

    const env = ctx.createGain();
    const peak = clamp(
      voiceGain * (vocalProfile.projectionGain ?? 1),
      0.01,
      0.85
    );
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(peak, t0 + 0.055);
    env.gain.linearRampToValueAtTime(peak * 0.82, t0 + effDur);
    env.gain.exponentialRampToValueAtTime(0.0001, tEnd);
    postNode.connect(env);

    const panner = ctx.createStereoPanner();
    panner.pan.value = clamp(singerPan, -1, 1);
    env.connect(panner);
    panner.connect(bus.input);

    primary.start(t0);
    primary.stop(tEnd);
    warm.start(t0);
    warm.stop(tEnd);
    lfo.start(t0);
    lfo.stop(tEnd);
  };

  if (vocalProfile.mode === "chamber_choir") {
    const satb: Array<{ fach: VocalFach; interval: number; pan: number }> = [
      { fach: "soprano", interval: 12, pan: -0.55 },
      { fach: "alto", interval: 4, pan: -0.18 },
      { fach: "tenor", interval: 0, pan: 0.18 },
      { fach: "bass", interval: -12, pan: 0.55 },
    ];
    for (const part of satb) {
      spawnSingleSinger(midi + part.interval, part.fach, part.pan, gainLevel * 0.34);
    }
    return {
      mode: vocalProfile.mode,
      fach: vocalProfile.fach,
      voiceCount: 4,
      effectiveDetuneCents,
    };
  }

  spawnSingleSinger(midi, vocalProfile.fach, pan, gainLevel * 0.65);
  return {
    mode: vocalProfile.mode,
    fach: vocalProfile.fach,
    voiceCount: 1,
    effectiveDetuneCents,
  };
}

export function encodeAudioBufferToWavBytes(buffer: AudioBuffer): Uint8Array {
  const numChannels = Math.max(1, buffer.numberOfChannels);
  const sampleRate = Math.max(8000, Math.round(buffer.sampleRate));
  const numFrames = buffer.length;
  const bitsPerSample = 16;
  const blockAlign = numChannels * (bitsPerSample / 8);
  const byteRate = sampleRate * blockAlign;
  const dataSize = numFrames * blockAlign;

  const out = new Uint8Array(44 + dataSize);
  const view = new DataView(out.buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      out[offset + i] = str.charCodeAt(i);
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let ch = 0; ch < numChannels; ch++) {
    channels.push(buffer.getChannelData(ch));
  }

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const s = clamp(channels[ch][i] ?? 0, -1, 1);
      view.setInt16(offset, s < 0 ? Math.round(s * 32768) : Math.round(s * 32767), true);
      offset += 2;
    }
  }

  return out;
}

function uint8ToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export async function renderScoreToWavDataUrl(
  score: GeneratedScore,
  options?: {
    sampleRate?: number;
    mutedActors?: Set<string>;
    soloActorId?: string | null;
    practicum?: Partial<PracticumConfig>;
    cueSheet?: DialogueCueSheet | null;
    useToneOffline?: boolean;
    toneOfflineRenderer?: (
      score: GeneratedScore,
      opts?: ToneOfflineRenderOptions
    ) => Promise<AudioBuffer | null>;
  }
): Promise<{
  audioDataUrl: string;
  byteLength: number;
  durationSec: number;
  mimeType: "audio/wav";
  synthesizerBackend: "tonejs" | "webaudio";
}> {
  const sampleRate = options?.sampleRate ?? 24000;
  const timings = score.measureTimings;
  const activeCueSheet = options?.cueSheet ?? score.cueSheet ?? null;
  const fallbackBeatSec = 60 / Math.max(30, score.tempo);
  const scoreEndSec = getScoreTotalDurationSec(
    score.barCount,
    score.beatsPerMeasure,
    score.tempo,
    timings
  );
  // Keep tight acoustic ringout tail (0.75s when speech-synced so music never overhangs!)
  const ringTailSec = activeCueSheet ? 0.65 : 1.1;
  const durationSec = Math.max(1.2, scoreEndSec + ringTailSec);
  const frameCount = Math.ceil(durationSec * sampleRate);

  const shouldTryToneOffline =
    options?.useToneOffline ??
    (Boolean(options?.toneOfflineRenderer) || isToneSynthesizerSupported());

  let rendered: AudioBuffer | null = null;
  let synthesizerBackend: "tonejs" | "webaudio" = "webaudio";

  if (shouldTryToneOffline) {
    const offlineFn = options?.toneOfflineRenderer ?? renderScoreWithToneOffline;
    try {
      rendered = await offlineFn(score, {
        sampleRate,
        mutedActors: options?.mutedActors,
        soloActorId: options?.soloActorId,
        practicum: options?.practicum,
        cueSheet: activeCueSheet,
        onScheduleVocalSoloist: ({
          ctx,
          destinationNode,
          midi,
          startTime,
          durationSec: vDur,
          gainLevel,
          vocalProfile,
          vocalMod,
          pan,
          articulation,
        }) => {
          const vocalBus: AcousticBus = {
            input: destinationNode as GainNode,
            dryGain: destinationNode as GainNode,
            masterGain: destinationNode as GainNode,
            reverbSend: destinationNode as GainNode,
            reverbTone: ctx.createBiquadFilter(),
            lowShelf: ctx.createBiquadFilter(),
            midCarve: ctx.createBiquadFilter(),
            vocalCarve: ctx.createBiquadFilter(),
            presenceShelf: ctx.createBiquadFilter(),
            bedDuckGain: destinationNode as GainNode,
            hallPreset:
              options?.practicum?.hallPreset ??
              score.style?.hallPreset ??
              "chamber_opera",
            analyser: null,
          };
          triggerVocalSoloistVoice(
            ctx,
            vocalBus,
            midi,
            startTime,
            vDur,
            gainLevel,
            vocalProfile,
            vocalMod,
            pan,
            articulation
          );
        },
      });
      if (rendered) {
        synthesizerBackend = "tonejs";
      }
    } catch {
      rendered = null;
    }
  }

  if (!rendered) {
    const OfflineCtx =
      typeof OfflineAudioContext !== "undefined"
        ? OfflineAudioContext
        : (globalThis as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext })
            .webkitOfflineAudioContext;

    if (!OfflineCtx) {
      throw new Error("OfflineAudioContext is not available in this environment.");
    }

    const ctx = new OfflineCtx(2, frameCount, sampleRate);
    const styleReverbWet = clamp(score.style?.reverbWet ?? 0.34, 0.08, 0.75);
    const effectivePracticum: Partial<PracticumConfig> = {
      ...options?.practicum,
      hallPreset: options?.practicum?.hallPreset ?? score.style?.hallPreset ?? "chamber_opera",
    };
    const bus = buildAcousticBus(ctx, styleReverbWet, 0.86, effectivePracticum);

    // Schedule smooth spectral vocal-carve (2.4 kHz, -4.8 dB) and subtle bed breath around spoken cues
    if (activeCueSheet && activeCueSheet.cues.length > 0 && !score.singText) {
      bus.vocalCarve.gain.setValueAtTime(0, 0);
      bus.bedDuckGain.gain.setValueAtTime(1.0, 0);
      for (const cue of activeCueSheet.cues) {
        const atkStart = Math.max(0, cue.startSec - 0.11);
        const atkEnd = Math.max(atkStart + 0.01, cue.startSec + 0.02);
        const relStart = Math.max(atkEnd + 0.02, cue.endSec - 0.04);
        const relEnd = Math.min(durationSec, cue.endSec + 0.24);
        bus.vocalCarve.gain.setValueAtTime(0, atkStart);
        bus.vocalCarve.gain.linearRampToValueAtTime(-4.8, atkEnd);
        bus.vocalCarve.gain.setValueAtTime(-4.8, relStart);
        bus.vocalCarve.gain.linearRampToValueAtTime(0, relEnd);

        bus.bedDuckGain.gain.setValueAtTime(1.0, atkStart);
        bus.bedDuckGain.gain.linearRampToValueAtTime(0.76, atkEnd);
        bus.bedDuckGain.gain.setValueAtTime(0.76, relStart);
        bus.bedDuckGain.gain.linearRampToValueAtTime(1.0, relEnd);
      }
    }

    const swingRatio = score.style?.swingRatio ?? 0;
    const muted = options?.mutedActors ?? new Set<string>();
    const soloId = options?.soloActorId ?? null;

    const staves = score.staves.filter((st) => {
      if (soloId) return st.actorId === soloId;
      return !muted.has(st.actorId);
    });

    const panStep = staves.length > 1 ? 1.1 / (staves.length - 1) : 0;

    staves.forEach((stave, sIdx) => {
      const pan = staves.length > 1 ? -0.55 + sIdx * panStep : 0;
      const baseGain = clamp(0.42 / Math.sqrt(Math.max(1, staves.length)), 0.14, 0.34);

      for (const measure of stave.measures) {
        const mTiming = timings?.[measure.measureIndex];
        const mStartSec = mTiming
          ? mTiming.startSec
          : measure.measureIndex * score.beatsPerMeasure * fallbackBeatSec;
        const localBeatSec = mTiming
          ? mTiming.durationSec / Math.max(1, score.beatsPerMeasure)
          : fallbackBeatSec;
        const calc = measure.calculus;

        for (const note of measure.notes) {
          const swungStart = computeSwungBeatTime(note.startBeat, swingRatio);
          const startTime = mStartSec + swungStart * localBeatSec + 0.02;
          const noteDur = Math.max(0.08, note.durationBeats * localBeatSec);
          const velGain = baseGain * clamp(note.velocity / 100, 0.25, 1.15);

          triggerAcousticVoice(
            ctx,
            bus,
            note.midi,
            startTime,
            noteDur,
            velGain,
            stave.instrument.family,
            note.articulation,
            pan,
            styleReverbWet,
            stave.instrument.id,
            calc?.audioMod,
            calc?.dominantRegister,
            stave.timbre,
            score.styleId
          );

          if (stave.vocalProfile && stave.vocalProfile.mode !== "spoken") {
            triggerVocalSoloistVoice(
              ctx,
              bus,
              note.midi,
              startTime,
              noteDur,
              velGain * 0.72,
              stave.vocalProfile,
              calc?.vocalMod,
              pan * 0.6,
              note.articulation
            );
          }
        }
      }
    });

    rendered = await ctx.startRendering();
    synthesizerBackend = "webaudio";
  }

  // Peak normalize gently if over 0.96
  let peak = 0;
  for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
    const data = rendered.getChannelData(ch);
    for (let i = 0; i < data.length; i++) {
      const a = Math.abs(data[i]);
      if (a > peak) peak = a;
    }
  }
  if (peak > 0.96) {
    const scale = 0.94 / peak;
    for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
      const data = rendered.getChannelData(ch);
      for (let i = 0; i < data.length; i++) {
        data[i] *= scale;
      }
    }
  }

  const wavBytes = encodeAudioBufferToWavBytes(rendered);
  const b64 = uint8ToBase64(wavBytes);
  return {
    audioDataUrl: `data:audio/wav;base64,${b64}`,
    byteLength: wavBytes.byteLength,
    durationSec: rendered.duration,
    mimeType: "audio/wav",
    synthesizerBackend,
  };
}

export class MPNPlaybackEngine {
  private createContextFn?: () => AudioContext;
  private ctx: AudioContext | null = null;
  private bus: AcousticBus | null = null;
  private useToneJs: boolean;
  private toneSynth: ToneInstrumentSynthesizer | null = null;
  private score: GeneratedScore | null = null;
  private pendingBarlineScore: GeneratedScore | null = null;
  private practicum: PracticumConfig = { ...DEFAULT_PRACTICUM_CONFIG };
  private lastResolvedMappings = new Map<string, ResolvedInstrumentSynthMapping>();

  private mutedActors = new Set<string>();
  private soloActorId: string | null = null;
  private masterVolume = 0.85;

  private isPlaying = false;
  private currentBeat = 0;
  private lastScheduledMeasure = -1;
  private timerId: ReturnType<typeof setInterval> | null = null;
  private lastCtxTime = 0;
  private playStartWallMs = 0;
  private playStartBeat = 0;

  private posListeners = new Set<(pos: PlaybackPosition) => void>();
  private endedListeners = new Set<() => void>();

  constructor(options?: {
    createContext?: () => AudioContext;
    useToneJs?: boolean;
    toneSynthesizer?: ToneInstrumentSynthesizer;
  }) {
    this.createContextFn = options?.createContext;
    if (options?.toneSynthesizer) {
      this.toneSynth = options.toneSynthesizer;
      this.useToneJs = options.useToneJs ?? true;
    } else {
      this.useToneJs =
        options?.useToneJs ??
        (!options?.createContext && isToneSynthesizerSupported());
    }
  }

  private ensureToneSynthesizer(): ToneInstrumentSynthesizer | null {
    if (!this.useToneJs) return null;
    if (!this.toneSynth) {
      this.toneSynth = new ToneInstrumentSynthesizer();
    }
    if (!this.toneSynth.ensureInitialized()) {
      return null;
    }
    this.toneSynth.setMasterVolume(this.masterVolume);
    const styleWet = clamp(this.score?.style?.reverbWet ?? 0.34, 0.08, 0.75);
    this.toneSynth.setStyleReverbWet(
      styleWet,
      this.score?.style?.hallPreset ?? this.practicum.hallPreset
    );
    this.toneSynth.setPracticumMastering(this.practicum);
    return this.toneSynth;
  }

  private ensureContext(): { ctx: AudioContext; bus: AcousticBus } {
    if (!this.ctx || this.ctx.state === "closed") {
      if (this.createContextFn) {
        this.ctx = this.createContextFn();
      } else {
        const AudioCtx =
          typeof AudioContext !== "undefined"
            ? AudioContext
            : (globalThis as unknown as { webkitAudioContext: typeof AudioContext })
                .webkitAudioContext;
        this.ctx = new AudioCtx();
      }
      const styleWet = clamp(this.score?.style?.reverbWet ?? 0.34, 0.08, 0.75);
      this.bus = buildAcousticBus(
        this.ctx,
        styleWet,
        this.masterVolume,
        this.practicum
      );
    }
    if (this.ctx.state === "suspended" && typeof this.ctx.resume === "function") {
      void this.ctx.resume();
    }
    return { ctx: this.ctx, bus: this.bus! };
  }

  private getClockTimeSec(): number {
    const tone = this.ensureToneSynthesizer();
    if (tone) {
      return tone.getCurrentTime();
    }
    return this.ctx?.currentTime ?? 0;
  }

  public getActiveSynthesizerBackend(): "tonejs" | "webaudio" {
    return this.useToneJs && (this.toneSynth !== null || isToneSynthesizerSupported())
      ? "tonejs"
      : "webaudio";
  }

  public getLastResolvedMappings(): ReadonlyMap<
    string,
    ResolvedInstrumentSynthMapping
  > {
    return this.lastResolvedMappings;
  }

  public getAudioContext(): AudioContext | null {
    return this.ctx ?? this.toneSynth?.getRawAudioContext() ?? null;
  }

  public getAnalyserNode(): AnalyserNode | null {
    return this.toneSynth?.getAnalyserNode() ?? this.bus?.analyser ?? null;
  }

  public getCurrentScore(): GeneratedScore | null {
    return this.score;
  }

  public hasPendingBarlineUpdate(): boolean {
    return this.pendingBarlineScore !== null;
  }

  /**
   * Synchronizes a live TimbreInstrumentPicker selection directly into the Tone.js
   * synthesizer voice pool so instrument/timbre parameter changes take effect immediately.
   */
  public syncActorTimbreMapping(mapping: ResolvedInstrumentSynthMapping): void {
    const key = mapping.actorId ?? mapping.patchId;
    this.lastResolvedMappings.set(key, mapping);
    this.toneSynth?.syncActorMapping(mapping);
  }

  public loadScore(score: GeneratedScore): void {
    const wasPlaying = this.isPlaying;
    this.score = score;
    this.pendingBarlineScore = null;
    // Pre-populate resolved instrument-to-Tone.js mappings and push live into Tone.js
    this.lastResolvedMappings.clear();
    const styleWet = clamp(score.style?.reverbWet ?? 0.34, 0.08, 0.75);
    score.staves.forEach((stave, sIdx) => {
      const panStep =
        score.staves.length > 1 ? 1.1 / (score.staves.length - 1) : 0;
      const pan = score.staves.length > 1 ? -0.55 + sIdx * panStep : 0;
      const mapped = resolveInstrumentSynthMapping({
        actorId: stave.actorId,
        instrumentId: stave.instrument.id,
        instrumentName: stave.instrument.name,
        family: stave.instrument.family,
        gmProgram: stave.instrument.gmProgram,
        timbre: stave.timbre,
        styleId: score.styleId,
        pan,
        reverbWet: styleWet,
      });
      this.lastResolvedMappings.set(stave.actorId, mapped);
      this.toneSynth?.syncActorMapping(mapped);
    });
    // Dynamically align AcousticBus & Tone.js reverb send with the loaded genre's acoustic profile
    if (this.bus) {
      const hallSpec =
        HALL_ACOUSTIC_SPECS[score.style?.hallPreset ?? this.practicum.hallPreset] ??
        HALL_ACOUSTIC_SPECS[this.practicum.hallPreset];
      this.bus.reverbTone.frequency.value = hallSpec.reverbLowpassHz;
      this.bus.reverbSend.gain.value = clamp(
        styleWet * hallSpec.wetScale * this.practicum.masterEq.reverbTrim,
        0.04,
        0.95
      );
    }
    if (this.toneSynth) {
      this.toneSynth.setStyleReverbWet(
        styleWet,
        score.style?.hallPreset ?? this.practicum.hallPreset
      );
    }
    const totalBeats = this.getTotalBeats();
    if (this.currentBeat >= totalBeats) {
      this.currentBeat = 0;
    }
    this.lastScheduledMeasure = -1;
    if (!wasPlaying) {
      this.emitPosition();
    }
  }

  public updateScoreAtNextBar(
    nextScore: GeneratedScore,
    opts?: { immediateScansion?: boolean }
  ): { appliedImmediately: boolean } {
    const styleWet = clamp(nextScore.style?.reverbWet ?? 0.34, 0.08, 0.75);
    nextScore.staves.forEach((stave, sIdx) => {
      const panStep =
        nextScore.staves.length > 1 ? 1.1 / (nextScore.staves.length - 1) : 0;
      const pan = nextScore.staves.length > 1 ? -0.55 + sIdx * panStep : 0;
      const mapped = resolveInstrumentSynthMapping({
        actorId: stave.actorId,
        instrumentId: stave.instrument.id,
        instrumentName: stave.instrument.name,
        family: stave.instrument.family,
        gmProgram: stave.instrument.gmProgram,
        timbre: stave.timbre,
        styleId: nextScore.styleId,
        pan,
        reverbWet: styleWet,
      });
      this.lastResolvedMappings.set(stave.actorId, mapped);
      this.toneSynth?.syncActorMapping(mapped);
    });
    if (!this.isPlaying || opts?.immediateScansion) {
      this.score = nextScore;
      this.pendingBarlineScore = null;
      this.lastScheduledMeasure = Math.floor(
        this.currentBeat / Math.max(1, nextScore.beatsPerMeasure)
      ) - 1;
      this.emitPosition();
      return { appliedImmediately: true };
    }
    this.pendingBarlineScore = nextScore;
    return { appliedImmediately: false };
  }

  public setMutedActors(muted: Set<string>): void {
    this.mutedActors = new Set(muted);
  }

  public setSoloActor(actorId: string | null): void {
    this.soloActorId = actorId;
  }

  public setVolume(volume: number): void {
    this.setMasterVolume(volume);
  }

  public setMasterVolume(volume: number): void {
    this.masterVolume = clamp(volume, 0, 1.5);
    if (this.bus) {
      this.bus.masterGain.gain.value = this.masterVolume;
    }
    if (this.toneSynth) {
      this.toneSynth.setMasterVolume(this.masterVolume);
    }
  }

  /**
   * Smoothly engages the 2.4 kHz spectral vocal-carve EQ pocket (-4.5 dB) when
   * live character speech is active so dialogue sits cleanly inside the orchestra
   * without collapsing bass warmth or stereo depth.
   */
  public setSpeechPresence(speaking: boolean): void {
    if (this.toneSynth) {
      this.toneSynth.setSpeechPresence(speaking);
    }
    if (!this.bus || !this.ctx) return;
    const now = this.ctx.currentTime;
    const targetCarveDb = speaking ? -4.5 : 0;
    const targetBed = speaking ? 0.78 : 1.0;
    const tc = speaking ? 0.045 : 0.14;
    if (typeof this.bus.vocalCarve.gain.setTargetAtTime === "function") {
      this.bus.vocalCarve.gain.setTargetAtTime(targetCarveDb, now, tc);
      this.bus.bedDuckGain.gain.setTargetAtTime(targetBed, now, tc);
    } else {
      this.bus.vocalCarve.gain.value = targetCarveDb;
      this.bus.bedDuckGain.gain.value = targetBed;
    }
  }

  public setPracticumMastering(config: Partial<PracticumConfig>): void {
    this.practicum = sanitizePracticumConfig(config);
    if (this.toneSynth) {
      this.toneSynth.setPracticumMastering(this.practicum);
    }
    if (this.bus) {
      const hallSpec = HALL_ACOUSTIC_SPECS[this.practicum.hallPreset];
      this.bus.hallPreset = this.practicum.hallPreset;
      this.bus.lowShelf.gain.value = this.practicum.masterEq.lowShelfDb;
      this.bus.midCarve.frequency.value = this.practicum.masterEq.midCarveHz;
      this.bus.midCarve.gain.value = this.practicum.masterEq.midCarveDb;
      this.bus.presenceShelf.gain.value = this.practicum.masterEq.presenceShelfDb;
      this.bus.reverbTone.frequency.value = hallSpec.reverbLowpassHz;
      this.bus.reverbSend.gain.value = clamp(
        0.35 * hallSpec.wetScale * this.practicum.masterEq.reverbTrim,
        0.04,
        0.95
      );
    }
  }

  private getTotalBeats(): number {
    if (!this.score) return 64;
    return Math.max(1, this.score.barCount * this.score.beatsPerMeasure);
  }

  private getBeatDurationSec(measureIndex?: number): number {
    const timings = this.score?.measureTimings;
    if (timings && timings.length > 0 && typeof measureIndex === "number") {
      const m = timings[clamp(measureIndex, 0, timings.length - 1)];
      if (m) {
        return m.durationSec / Math.max(1, this.score?.beatsPerMeasure ?? 4);
      }
    }
    const tempo = Math.max(30, this.score?.tempo ?? 90);
    return 60 / tempo;
  }

  private getTotalDurationSec(): number {
    if (!this.score) return 40;
    return getScoreTotalDurationSec(
      this.score.barCount,
      this.score.beatsPerMeasure,
      this.score.tempo,
      this.score.measureTimings
    );
  }

  public getPosition(): PlaybackPosition {
    const totalBeats = this.getTotalBeats();
    const bpm = this.score?.beatsPerMeasure ?? 4;
    const clampedBeat = clamp(this.currentBeat, 0, totalBeats);
    const currentMeasure = Math.min(
      Math.max(0, (this.score?.barCount ?? 1) - 1),
      Math.floor(clampedBeat / Math.max(1, bpm))
    );
    const currentTimeSec = mapCumulativeBeatToTimeSec(
      clampedBeat,
      bpm,
      this.score?.tempo ?? 90,
      this.score?.measureTimings
    );
    const totalDurationSec = this.getTotalDurationSec();
    return {
      isPlaying: this.isPlaying,
      currentMeasure,
      currentBeat: clampedBeat,
      totalBeats,
      progress: totalDurationSec > 0 ? clamp(currentTimeSec / totalDurationSec, 0, 1) : 0,
      currentTimeSec,
      totalDurationSec,
    };
  }

  public getAudibleTimeSec(frameNowMs?: number, avOffsetMs = 0): number {
    const totalDuration = this.getTotalDurationSec();
    const bpm = this.score?.beatsPerMeasure ?? 4;
    const tempo = this.score?.tempo ?? 90;
    const timings = this.score?.measureTimings;
    if (!this.isPlaying) {
      return clamp(
        mapCumulativeBeatToTimeSec(this.currentBeat, bpm, tempo, timings),
        0,
        totalDuration
      );
    }
    const nowMs =
      frameNowMs ?? (typeof performance !== "undefined" ? performance.now() : Date.now());
    const elapsedSec = Math.max(0, (nowMs - this.playStartWallMs) / 1000);
    const startSec = mapCumulativeBeatToTimeSec(
      this.playStartBeat,
      bpm,
      tempo,
      timings
    );
    const baseSec = startSec + elapsedSec + avOffsetMs / 1000;
    return clamp(baseSec, 0, totalDuration);
  }

  public subscribe(cb: (pos: PlaybackPosition) => void): () => void {
    return this.onPosition(cb);
  }

  public onPosition(cb: (pos: PlaybackPosition) => void): () => void {
    this.posListeners.add(cb);
    cb(this.getPosition());
    return () => {
      this.posListeners.delete(cb);
    };
  }

  public onEnded(cb: () => void): () => void {
    this.endedListeners.add(cb);
    return () => {
      this.endedListeners.delete(cb);
    };
  }

  private emitPosition(): void {
    const pos = this.getPosition();
    for (const cb of this.posListeners) {
      cb(pos);
    }
  }

  private scheduleMeasure(measureIndex: number, startTimeSec: number): void {
    if (!this.score) return;
    if (measureIndex < 0 || measureIndex >= this.score.barCount) return;
    const tone = this.ensureToneSynthesizer();
    const webAudio = tone ? null : this.ensureContext();
    const beatSec = this.getBeatDurationSec(measureIndex);

    const activeStaves = this.score.staves.filter((st) => {
      if (this.soloActorId) return st.actorId === this.soloActorId;
      return !this.mutedActors.has(st.actorId);
    });
    const panStep = activeStaves.length > 1 ? 1.1 / (activeStaves.length - 1) : 0;

    activeStaves.forEach((stave, sIdx) => {
      const measure = stave.measures[measureIndex];
      if (!measure) return;
      const pan = activeStaves.length > 1 ? -0.55 + sIdx * panStep : 0;
      const baseGain = clamp(
        0.42 / Math.sqrt(Math.max(1, activeStaves.length)),
        0.14,
        0.34
      );
      const calc = measure.calculus;

      const swingRatio = this.score?.style?.swingRatio ?? 0;
      const styleWet = clamp(this.score?.style?.reverbWet ?? 0.34, 0.08, 0.75);
      const mapping = resolveInstrumentSynthMapping({
        actorId: stave.actorId,
        instrumentId: stave.instrument.id,
        instrumentName: stave.instrument.name,
        family: stave.instrument.family,
        gmProgram: stave.instrument.gmProgram,
        timbre: stave.timbre,
        styleId: this.score?.styleId,
        audioMod: calc?.audioMod,
        dominantRegister: calc?.dominantRegister,
        pan,
        reverbWet: styleWet,
      });
      this.lastResolvedMappings.set(stave.actorId, mapping);

      for (const note of measure.notes) {
        const swungBeat = computeSwungBeatTime(note.startBeat, swingRatio);
        const noteStart = startTimeSec + swungBeat * beatSec;
        const noteDur = Math.max(0.08, note.durationBeats * beatSec);
        const velGain = baseGain * clamp(note.velocity / 100, 0.25, 1.15);

        if (tone) {
          tone.triggerNote(
            mapping,
            note.midi,
            noteStart,
            noteDur,
            velGain,
            note.articulation
          );
        } else if (webAudio) {
          triggerAcousticVoice(
            webAudio.ctx,
            webAudio.bus,
            note.midi,
            noteStart,
            noteDur,
            velGain,
            stave.instrument.family,
            note.articulation,
            pan,
            styleWet,
            stave.instrument.id,
            calc?.audioMod,
            calc?.dominantRegister,
            stave.timbre,
            this.score?.styleId
          );
        }

        if (stave.vocalProfile && stave.vocalProfile.mode !== "spoken") {
          const vocalCtx = webAudio ?? this.ensureContext();
          const vocalStart = tone
            ? vocalCtx.ctx.currentTime + Math.max(0.01, noteStart - tone.getCurrentTime())
            : noteStart;
          triggerVocalSoloistVoice(
            vocalCtx.ctx,
            vocalCtx.bus,
            note.midi,
            vocalStart,
            noteDur,
            velGain * 0.72,
            stave.vocalProfile,
            calc?.vocalMod,
            pan * 0.6,
            note.articulation
          );
        }
      }
    });
  }

  public play(): void {
    if (!this.score) return;
    const tone = this.ensureToneSynthesizer();
    const toneStartPromise = tone ? tone.ensureStarted() : null;
    if (!tone) {
      this.ensureContext();
    }
    const totalBeats = this.getTotalBeats();
    if (this.currentBeat >= totalBeats - 0.01) {
      this.currentBeat = 0;
    }

    this.isPlaying = true;
    this.lastCtxTime = this.getClockTimeSec();
    this.playStartWallMs =
      typeof performance !== "undefined" ? performance.now() : Date.now();
    this.playStartBeat = this.currentBeat;

    const bpm = Math.max(1, this.score.beatsPerMeasure);
    const startMeasure = Math.floor(this.currentBeat / bpm);
    this.lastScheduledMeasure = startMeasure - 1;

    if (tone && toneStartPromise && !tone.isContextRunning()) {
      void toneStartPromise.then((started) => {
        if (!started || !this.isPlaying || !this.score) return;
        this.lastCtxTime = tone.getCurrentTime();
        this.scheduleMeasure(startMeasure, this.lastCtxTime + 0.02);
        this.lastScheduledMeasure = startMeasure;
      });
    } else {
      this.scheduleMeasure(startMeasure, this.lastCtxTime + 0.02);
      this.lastScheduledMeasure = startMeasure;
    }
    this.emitPosition();

    if (this.timerId) {
      clearInterval(this.timerId);
    }

    const tickMs = 40;
    this.timerId = setInterval(() => {
      if (!this.isPlaying || !this.score) return;
      if (this.toneSynth && !this.toneSynth.isContextRunning()) return;
      const nowCtx = this.getClockTimeSec();
      const ctxDelta = nowCtx - this.lastCtxTime;
      this.lastCtxTime = nowCtx;
      // Use real AudioContext/Tone delta when running in a browser; fall back to tickMs in fake-timer/mock environments
      const dtSec = ctxDelta > 0.0005 && ctxDelta < 0.5 ? ctxDelta : tickMs / 1000;
      const curBpm = Math.max(1, this.score.beatsPerMeasure);
      const prevMeasure = Math.floor(this.currentBeat / curBpm);
      const beatSec = this.getBeatDurationSec(prevMeasure);

      this.currentBeat += dtSec / beatSec;
      const total = this.getTotalBeats();

      if (this.currentBeat >= total) {
        this.currentBeat = total;
        this.isPlaying = false;
        if (this.timerId) {
          clearInterval(this.timerId);
          this.timerId = null;
        }
        this.emitPosition();
        for (const cb of this.endedListeners) {
          cb();
        }
        return;
      }

      const curMeasure = Math.floor(this.currentBeat / curBpm);

      // Apply pending barline-quantized hot-swap on barline crossing
      if (curMeasure > prevMeasure && this.pendingBarlineScore) {
        this.score = this.pendingBarlineScore;
        this.pendingBarlineScore = null;
      }

      if (curMeasure > this.lastScheduledMeasure) {
        this.scheduleMeasure(curMeasure, this.getClockTimeSec() + 0.02);
        this.lastScheduledMeasure = curMeasure;
      }

      this.emitPosition();
    }, tickMs);
  }

  public pause(): void {
    this.isPlaying = false;
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this.toneSynth?.releaseAll();
    this.emitPosition();
  }

  public stop(): void {
    this.isPlaying = false;
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this.toneSynth?.releaseAll();
    this.currentBeat = 0;
    this.lastScheduledMeasure = -1;
    this.emitPosition();
  }

  public toggle(): void {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }

  public seekToMeasure(measureIndex: number): void {
    if (!this.score) return;
    const clamped = clamp(measureIndex, 0, Math.max(0, this.score.barCount - 1));
    this.currentBeat = clamped * this.score.beatsPerMeasure;
    this.playStartBeat = this.currentBeat;
    this.playStartWallMs =
      typeof performance !== "undefined" ? performance.now() : Date.now();
    this.lastScheduledMeasure = clamped - 1;
    if (this.isPlaying && (this.ctx || this.toneSynth)) {
      this.scheduleMeasure(clamped, this.getClockTimeSec() + 0.02);
      this.lastScheduledMeasure = clamped;
    }
    this.emitPosition();
  }

  public seekToProgress(progress: number): void {
    const p = clamp(progress, 0, 1);
    if (this.score?.measureTimings && this.score.measureTimings.length > 0) {
      const targetSec = p * this.getTotalDurationSec();
      const mapped = mapTimeSecToMeasureAndBeat(
        targetSec,
        this.score.barCount,
        this.score.beatsPerMeasure,
        this.score.tempo,
        this.score.measureTimings
      );
      this.currentBeat = mapped.cumulativeBeat;
    } else {
      const total = this.getTotalBeats();
      this.currentBeat = p * total;
    }
    this.playStartBeat = this.currentBeat;
    this.playStartWallMs =
      typeof performance !== "undefined" ? performance.now() : Date.now();
    const bpm = Math.max(1, this.score?.beatsPerMeasure ?? 4);
    this.lastScheduledMeasure = Math.floor(this.currentBeat / bpm) - 1;
    this.emitPosition();
  }

  public auditionNote(
    midi: number,
    family: InstrumentFamily,
    instrumentId?: string,
    audioMod?: PsychometricAudioMod,
    timbre?: ActorTimbreConfig,
    styleId?: string
  ): ResolvedInstrumentSynthMapping {
    const mapping = resolveInstrumentSynthMapping({
      actorId: `audition_${instrumentId ?? family}`,
      instrumentId,
      family,
      timbre,
      styleId: styleId ?? this.score?.styleId,
      audioMod,
      pan: 0,
      reverbWet: 0.32,
    });
    this.lastResolvedMappings.set(mapping.patchId, mapping);
    const tone = this.ensureToneSynthesizer();
    if (tone) {
      void tone.ensureStarted();
      tone.triggerNote(mapping, midi, tone.getCurrentTime() + 0.015, 0.7, 0.34, "legato");
      return mapping;
    }
    const { ctx, bus } = this.ensureContext();
    triggerAcousticVoice(
      ctx,
      bus,
      midi,
      ctx.currentTime + 0.01,
      0.7,
      0.34,
      family,
      "legato",
      0,
      0.32,
      instrumentId,
      audioMod,
      undefined,
      timbre,
      styleId ?? this.score?.styleId
    );
    return mapping;
  }

  public auditionMappedInstrument(
    mapping: ResolvedInstrumentSynthMapping
  ): ResolvedInstrumentSynthMapping {
    this.lastResolvedMappings.set(mapping.patchId, mapping);
    const centerMidi = Math.round(
      (mapping.instrumentDef.minMidi + mapping.instrumentDef.maxMidi) / 2
    );
    const motif =
      mapping.patchId === "jazz_brush_kit"
        ? [38, 48, 60]
        : [centerMidi, centerMidi + 4, centerMidi + 7];

    const tone = this.ensureToneSynthesizer();
    if (tone) {
      tone.auditionMotif(mapping, motif);
      return mapping;
    }
    const { ctx, bus } = this.ensureContext();
    const t0 = ctx.currentTime + 0.02;
    motif.forEach((midi, idx) => {
      triggerAcousticVoice(
        ctx,
        bus,
        midi,
        t0 + idx * 0.24,
        idx === motif.length - 1 ? 0.65 : 0.28,
        0.34,
        mapping.instrumentDef.family,
        idx === motif.length - 1 ? "legato" : "marcato",
        0,
        0.34,
        mapping.patchId,
        undefined,
        undefined,
        mapping.timbre,
        this.score?.styleId
      );
    });
    return mapping;
  }

  public auditionInstrumentTimbre(
    instrumentId: string,
    family?: InstrumentFamily,
    timbre?: ActorTimbreConfig,
    styleId?: string
  ): ResolvedInstrumentSynthMapping {
    const mapping = resolveInstrumentSynthMapping({
      actorId: `wizard_${instrumentId}`,
      instrumentId,
      family,
      timbre,
      styleId: styleId ?? this.score?.styleId,
      pan: 0,
      reverbWet: 0.34,
    });
    return this.auditionMappedInstrument(mapping);
  }

  public auditionMeasure(measureIndex: number, actorId?: string): void {
    if (!this.score) return;
    const tone = this.ensureToneSynthesizer();
    if (tone) {
      void tone.ensureStarted();
    }
    const webAudio = tone ? null : this.ensureContext();
    const beatSec = this.getBeatDurationSec(measureIndex);
    const t0 = (tone ? tone.getCurrentTime() : webAudio!.ctx.currentTime) + 0.02;

    const staves = actorId
      ? this.score.staves.filter((st) => st.actorId === actorId)
      : this.score.staves;
    const panStep = staves.length > 1 ? 1.1 / (staves.length - 1) : 0;

    staves.forEach((stave, sIdx) => {
      const measure = stave.measures[measureIndex];
      if (!measure) return;
      const pan = staves.length > 1 ? -0.55 + sIdx * panStep : 0;
      const baseGain = clamp(
        0.42 / Math.sqrt(Math.max(1, staves.length)),
        0.16,
        0.34
      );
      const mapping = resolveInstrumentSynthMapping({
        actorId: stave.actorId,
        instrumentId: stave.instrument.id,
        instrumentName: stave.instrument.name,
        family: stave.instrument.family,
        gmProgram: stave.instrument.gmProgram,
        timbre: stave.timbre,
        styleId: this.score?.styleId,
        audioMod: measure.calculus?.audioMod,
        dominantRegister: measure.calculus?.dominantRegister,
        pan,
        reverbWet: 0.32,
      });
      this.lastResolvedMappings.set(stave.actorId, mapping);
      for (const note of measure.notes) {
        const noteStart = t0 + note.startBeat * beatSec;
        const noteDur = Math.max(0.08, note.durationBeats * beatSec);
        const velGain = baseGain * clamp(note.velocity / 100, 0.25, 1.15);
        if (tone) {
          tone.triggerNote(
            mapping,
            note.midi,
            noteStart,
            noteDur,
            velGain,
            note.articulation
          );
        } else if (webAudio) {
          triggerAcousticVoice(
            webAudio.ctx,
            webAudio.bus,
            note.midi,
            noteStart,
            noteDur,
            velGain,
            stave.instrument.family,
            note.articulation,
            pan,
            0.32,
            stave.instrument.id,
            measure.calculus?.audioMod,
            measure.calculus?.dominantRegister,
            stave.timbre,
            this.score?.styleId
          );
        }
      }
    });
  }

  public auditionVocalSoloist(
    vocalProfile: VocalProfile
  ): TriggerVocalResult | null {
    if (!vocalProfile || vocalProfile.mode === "spoken") return null;
    const { ctx, bus } = this.ensureContext();
    const spec = VOCAL_FACH_SPECS[vocalProfile.fach] ?? VOCAL_FACH_SPECS.baritone;
    const center = Math.round((spec.minMidi + spec.maxMidi) / 2);
    const phrase = [center, center + 3, center + 7];
    const t0 = ctx.currentTime + 0.02;
    let lastRes: TriggerVocalResult | null = null;
    phrase.forEach((midi, idx) => {
      lastRes = triggerVocalSoloistVoice(
        ctx,
        bus,
        midi,
        t0 + idx * 0.42,
        0.38,
        0.34,
        vocalProfile,
        undefined,
        0,
        "legato"
      );
    });
    return lastRes;
  }

  public dispose(): void {
    this.pause();
    this.posListeners.clear();
    this.endedListeners.clear();
    this.toneSynth?.dispose();
    this.toneSynth = null;
    if (this.ctx && this.ctx.state !== "closed" && typeof this.ctx.close === "function") {
      void this.ctx.close();
    }
    this.ctx = null;
    this.bus = null;
  }
}

export function getInstrumentList() {
  return INSTRUMENTS;
}
