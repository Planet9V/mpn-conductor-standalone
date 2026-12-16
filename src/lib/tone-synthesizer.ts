import * as Tone from "tone";
import {
  resolveInstrumentSynthMapping,
  type ResolvedInstrumentSynthMapping,
  type ResolvedToneSynthSpec,
} from "./instrument-mapper";
import {
  DEFAULT_PRACTICUM_CONFIG,
  HALL_ACOUSTIC_SPECS,
  sanitizePracticumConfig,
  type PracticumConfig,
} from "./practicum-musicality";
import { getScoreTotalDurationSec } from "./dialogue-tempo-map";
import type { DialogueCueSheet } from "./play-script-parser";
import type {
  Articulation,
  GeneratedScore,
  PsychometricVocalMod,
  VocalProfile,
} from "./psychometric-calculus";

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function midiToHz(midi: number, detuneCents = 0): number {
  return 440 * Math.pow(2, (midi - 69) / 12) * Math.pow(2, detuneCents / 1200);
}

function dbToLinear(db: number): number {
  return Math.pow(10, db / 20);
}

function computeSwungBeatPosition(startBeat: number, swingRatio: number): number {
  if (swingRatio <= 0.01) return startBeat;
  const whole = Math.floor(startBeat);
  const frac = startBeat - whole;
  if (Math.abs(frac - 0.5) < 0.08) {
    return whole + 0.5 + swingRatio * 0.167;
  }
  return startBeat;
}

function buildOscillatorOptions(
  spec: ResolvedToneSynthSpec
): Record<string, unknown> {
  if (spec.oscillatorType.startsWith("fat")) {
    return {
      type: spec.oscillatorType,
      count: spec.oscillatorCount,
      spread: spec.oscillatorSpreadCents,
    };
  }
  return {
    type: spec.oscillatorType,
  };
}

function getActorKeyFromMapping(mapping: ResolvedInstrumentSynthMapping): string {
  return mapping.actorId ?? mapping.cacheKey.split(":")[0] ?? mapping.patchId;
}

function getTopologySignature(spec: ResolvedToneSynthSpec): string {
  return [
    spec.patchId,
    spec.synthType,
    spec.oscillatorType,
    spec.highpassHz > 40 ? "hp" : "nohp",
    spec.distortionAmount > 0.04 ? "dist" : "nodist",
    spec.vibrato.enabled && spec.vibrato.depth > 0.015 ? "vib" : "novib",
    spec.formantPeaks.length,
  ].join("|");
}

interface ToneVoicePoolEntry {
  actorKey: string;
  cacheKey: string;
  topologyKey: string;
  spec: ResolvedToneSynthSpec;
  lastUsedMs: number;
  polySynth?: Tone.PolySynth;
  pluckPool?: Tone.PluckSynth[];
  pluckCursor: number;
  brushKick?: Tone.MembraneSynth;
  brushSnare?: Tone.NoiseSynth;
  brushSnareFilter?: Tone.BiquadFilter;
  brushRide?: Tone.MetalSynth;
  disposables: Array<{ dispose: () => void }>;
  panner: Tone.Panner;
  outputGain: Tone.Gain;
  reverbTap: Tone.Gain;
  mainFilter: Tone.Filter;
  formantFilters: Tone.BiquadFilter[];
  distortionNode?: Tone.Distortion;
  vibratoNode?: Tone.Vibrato;
}

function buildToneVoiceEntry(
  mapping: ResolvedInstrumentSynthMapping,
  masterInput: Tone.Gain,
  reverbBus: Tone.Gain
): ToneVoicePoolEntry {
  const spec = mapping.toneSpec;
  const disposables: Array<{ dispose: () => void }> = [];
  const formantFilters: Tone.BiquadFilter[] = [];

  const voiceInput = new Tone.Gain(1.0);
  disposables.push(voiceInput);
  let chainHead: Tone.ToneAudioNode = voiceInput;

  if (spec.highpassHz > 40) {
    const hp = new Tone.BiquadFilter({
      type: "highpass",
      frequency: spec.highpassHz,
      Q: 0.85,
    });
    chainHead.connect(hp);
    chainHead = hp;
    disposables.push(hp);
  }

  for (const pk of spec.formantPeaks) {
    const formant = new Tone.BiquadFilter({
      type: "peaking",
      frequency: clamp(pk.frequency, 80, 7500),
      Q: clamp(pk.Q, 0.6, 6.0),
      gain: clamp(pk.gainDb, -3, 10),
    });
    chainHead.connect(formant);
    chainHead = formant;
    formantFilters.push(formant);
    disposables.push(formant);
  }

  const mainFilter = new Tone.Filter({
    type: spec.filter.type,
    frequency: clamp(spec.filter.frequency, 320, 12000),
    Q: clamp(spec.filter.Q, 0.5, 8.0),
    rolloff: spec.filter.rolloff,
  });
  chainHead.connect(mainFilter);
  chainHead = mainFilter;
  disposables.push(mainFilter);

  let distortionNode: Tone.Distortion | undefined;
  if (spec.distortionAmount > 0.04) {
    distortionNode = new Tone.Distortion({
      distortion: clamp(spec.distortionAmount, 0, 0.65),
      oversample: "2x",
      wet: clamp(0.32 + spec.distortionAmount * 0.75, 0.15, 0.85),
    });
    chainHead.connect(distortionNode);
    chainHead = distortionNode;
    disposables.push(distortionNode);
  }

  let vibratoNode: Tone.Vibrato | undefined;
  if (spec.vibrato.enabled && spec.vibrato.depth > 0.015) {
    vibratoNode = new Tone.Vibrato({
      frequency: clamp(spec.vibrato.frequency, 3.2, 8.5),
      depth: clamp(spec.vibrato.depth, 0.02, 0.42),
      wet: 0.72,
    });
    chainHead.connect(vibratoNode);
    chainHead = vibratoNode;
    disposables.push(vibratoNode);
  }

  const panner = new Tone.Panner(clamp(spec.pan, -1, 1));
  const outputGain = new Tone.Gain(clamp(dbToLinear(spec.gainTrimDb), 0.2, 1.5));
  const reverbTap = new Tone.Gain(clamp(spec.reverbSend, 0.04, 0.9));

  chainHead.connect(panner);
  panner.connect(outputGain);
  outputGain.connect(masterInput);
  outputGain.connect(reverbTap);
  reverbTap.connect(reverbBus);

  disposables.push(panner, outputGain, reverbTap);

  const entry: ToneVoicePoolEntry = {
    actorKey: getActorKeyFromMapping(mapping),
    cacheKey: mapping.cacheKey,
    topologyKey: getTopologySignature(spec),
    spec,
    lastUsedMs: Date.now(),
    pluckCursor: 0,
    disposables,
    panner,
    outputGain,
    reverbTap,
    mainFilter,
    formantFilters,
    distortionNode,
    vibratoNode,
  };

  const oscOpts = buildOscillatorOptions(spec);

  switch (spec.synthType) {
    case "fmsynth": {
      const poly = new Tone.PolySynth(Tone.FMSynth, {
        harmonicity: spec.harmonicity,
        modulationIndex: spec.modulationIndex,
        oscillator: oscOpts as never,
        modulation: { type: spec.modulationType },
        envelope: spec.envelope,
        modulationEnvelope: {
          attack: Math.max(0.003, spec.envelope.attack * 0.8),
          decay: Math.max(0.08, spec.envelope.decay * 0.75),
          sustain: clamp(spec.envelope.sustain * 0.65, 0.05, 0.9),
          release: spec.envelope.release,
        },
      });
      poly.maxPolyphony = 10;
      poly.connect(voiceInput);
      entry.polySynth = poly;
      disposables.push(poly);
      break;
    }

    case "amsynth": {
      const poly = new Tone.PolySynth(Tone.AMSynth, {
        harmonicity: spec.harmonicity,
        oscillator: oscOpts as never,
        modulation: { type: spec.modulationType },
        envelope: spec.envelope,
        modulationEnvelope: {
          attack: Math.max(0.004, spec.envelope.attack * 1.1),
          decay: spec.envelope.decay,
          sustain: spec.envelope.sustain,
          release: spec.envelope.release,
        },
      });
      poly.maxPolyphony = 10;
      poly.connect(voiceInput);
      entry.polySynth = poly;
      disposables.push(poly);
      break;
    }

    case "monosynth": {
      const poly = new Tone.PolySynth(Tone.MonoSynth, {
        oscillator: oscOpts as never,
        envelope: spec.envelope,
        filter: {
          type: spec.filter.type,
          Q: clamp(spec.filter.Q, 0.6, 6.0),
          rolloff: spec.filter.rolloff,
        },
        filterEnvelope: spec.filterEnvelope ?? {
          attack: spec.envelope.attack,
          decay: spec.envelope.decay,
          sustain: 0.55,
          release: spec.envelope.release,
          baseFrequency: clamp(spec.filter.frequency * 0.35, 180, 2200),
          octaves: 2.2,
        },
      });
      poly.maxPolyphony = 8;
      poly.connect(voiceInput);
      entry.polySynth = poly;
      disposables.push(poly);
      break;
    }

    case "pluck": {
      const pool: Tone.PluckSynth[] = [];
      for (let i = 0; i < 4; i++) {
        const pluck = new Tone.PluckSynth({
          attackNoise: spec.patchId === "upright_bass_pizz" ? 0.85 : 1.15,
          dampening: clamp(spec.pluckDampeningHz, 800, 9000),
          resonance: clamp(spec.pluckResonance, 0.9, 0.995),
        });
        pluck.connect(voiceInput);
        pool.push(pluck);
        disposables.push(pluck);
      }
      entry.pluckPool = pool;
      break;
    }

    case "membrane": {
      const poly = new Tone.PolySynth(Tone.MembraneSynth, {
        pitchDecay: 0.065,
        octaves: 2.1,
        oscillator: { type: "sine" },
        envelope: spec.envelope,
      });
      poly.maxPolyphony = 6;
      poly.connect(voiceInput);
      entry.polySynth = poly;
      disposables.push(poly);
      break;
    }

    case "brush_kit": {
      const kick = new Tone.MembraneSynth({
        pitchDecay: 0.06,
        octaves: 2.0,
        envelope: { attack: 0.004, decay: 0.22, sustain: 0.01, release: 0.14 },
      });
      const snareFilter = new Tone.BiquadFilter({
        type: "bandpass",
        frequency: clamp(spec.filter.frequency * 0.42, 1600, 4800),
        Q: 1.1,
      });
      const snare = new Tone.NoiseSynth({
        noise: { type: "pink" },
        envelope: { attack: 0.012, decay: 0.16, sustain: 0, release: 0.08 },
      });
      const ride = new Tone.MetalSynth({
        envelope: { attack: 0.002, decay: 0.24, release: 0.16 },
        harmonicity: 5.1,
        modulationIndex: 28,
        resonance: clamp(spec.filter.frequency * 0.65, 2200, 6200),
        octaves: 1.4,
      });
      kick.connect(voiceInput);
      snare.connect(snareFilter);
      snareFilter.connect(voiceInput);
      ride.connect(voiceInput);
      entry.brushKick = kick;
      entry.brushSnare = snare;
      entry.brushSnareFilter = snareFilter;
      entry.brushRide = ride;
      disposables.push(kick, snare, snareFilter, ride);
      break;
    }

    case "polysynth":
    default: {
      const poly = new Tone.PolySynth(Tone.Synth, {
        oscillator: oscOpts as never,
        envelope: spec.envelope,
      });
      poly.maxPolyphony = 10;
      poly.connect(voiceInput);
      entry.polySynth = poly;
      disposables.push(poly);
      break;
    }
  }

  return entry;
}

function updateToneVoiceParametersInPlace(
  entry: ToneVoicePoolEntry,
  mapping: ResolvedInstrumentSynthMapping
): void {
  const spec = mapping.toneSpec;
  entry.spec = spec;
  entry.cacheKey = mapping.cacheKey;
  entry.lastUsedMs = Date.now();
  entry.panner.pan.value = clamp(spec.pan, -1, 1);
  entry.outputGain.gain.value = clamp(dbToLinear(spec.gainTrimDb), 0.2, 1.5);
  entry.reverbTap.gain.value = clamp(spec.reverbSend, 0.04, 0.9);
  entry.mainFilter.frequency.value = clamp(spec.filter.frequency, 320, 12000);
  entry.mainFilter.Q.value = clamp(spec.filter.Q, 0.5, 8.0);

  spec.formantPeaks.forEach((pk, idx) => {
    const f = entry.formantFilters[idx];
    if (!f) return;
    f.frequency.value = clamp(pk.frequency, 80, 7500);
    f.Q.value = clamp(pk.Q, 0.6, 6.0);
    f.gain.value = clamp(pk.gainDb, -3, 10);
  });

  if (entry.distortionNode) {
    entry.distortionNode.distortion = clamp(spec.distortionAmount, 0, 0.65);
    entry.distortionNode.wet.value = clamp(
      0.32 + spec.distortionAmount * 0.75,
      0.15,
      0.85
    );
  }

  if (entry.vibratoNode) {
    entry.vibratoNode.frequency.value = clamp(spec.vibrato.frequency, 3.2, 8.5);
    entry.vibratoNode.depth.value = clamp(spec.vibrato.depth, 0.02, 0.42);
  }

  if (entry.polySynth) {
    try {
      if (spec.synthType === "fmsynth") {
        entry.polySynth.set({
          harmonicity: spec.harmonicity,
          modulationIndex: spec.modulationIndex,
          envelope: spec.envelope,
        } as never);
      } else if (spec.synthType === "amsynth") {
        entry.polySynth.set({
          harmonicity: spec.harmonicity,
          envelope: spec.envelope,
        } as never);
      } else {
        entry.polySynth.set({
          envelope: spec.envelope,
        } as never);
      }
    } catch {
      // Ignore partial parameter updates on synth subtypes
    }
  }
}

function triggerNoteOnVoiceEntry(
  entry: ToneVoicePoolEntry,
  mapping: ResolvedInstrumentSynthMapping,
  midi: number,
  t0: number,
  durationSec: number,
  velocityGain: number,
  articulation: Articulation
): boolean {
  const artScale =
    articulation === "staccato"
      ? 0.52
      : articulation === "pizzicato"
      ? 0.45
      : articulation === "marcato"
      ? 0.85
      : 1.02;
  const effDur = Math.max(0.08, durationSec * artScale);
  const vel = clamp(
    velocityGain *
      2.35 *
      (mapping.effectiveAudioMod?.presenceGainScale ?? 1),
    0.08,
    1.0
  );
  const freq = Math.max(24, midiToHz(midi, mapping.toneSpec.detuneCents));

  try {
    if (entry.spec.synthType === "brush_kit") {
      if (midi < 44 && entry.brushKick) {
        entry.brushKick.triggerAttackRelease(54, Math.min(0.24, effDur), t0, vel);
      } else if (midi < 56 && entry.brushSnare) {
        entry.brushSnare.triggerAttackRelease(Math.min(0.2, effDur), t0, vel * 0.72);
      } else if (entry.brushRide) {
        entry.brushRide.triggerAttackRelease(
          midi >= 64 ? 610 : 520,
          Math.min(0.28, effDur),
          t0,
          vel * 0.42
        );
      }
    } else if (entry.spec.synthType === "pluck" && entry.pluckPool?.length) {
      const voice = entry.pluckPool[entry.pluckCursor % entry.pluckPool.length];
      entry.pluckCursor += 1;
      voice.dampening = clamp(entry.spec.pluckDampeningHz, 800, 9000);
      voice.resonance = clamp(entry.spec.pluckResonance, 0.9, 0.995);
      voice.volume.value = clamp(20 * Math.log10(Math.max(0.05, vel)), -24, 0);
      voice.triggerAttack(freq, t0);
    } else if (entry.polySynth) {
      entry.polySynth.triggerAttackRelease(freq, effDur, t0, vel);
    }
    return true;
  } catch {
    return false;
  }
}

export interface ToneSynthesizerDiagnostics {
  activeVoiceCount: number;
  triggeredCount: number;
  lastMapping: ResolvedInstrumentSynthMapping | null;
  syncedActorCount: number;
}

const MAX_VOICE_POOL_SIZE = 28;

export class ToneInstrumentSynthesizer {
  private initialized = false;
  private disposed = false;

  // Master acoustic bus
  private masterInput: Tone.Gain | null = null;
  private dryGain: Tone.Gain | null = null;
  private reverbBus: Tone.Gain | null = null;
  private reverb: Tone.Reverb | null = null;
  private reverbTone: Tone.BiquadFilter | null = null;
  private lowShelf: Tone.BiquadFilter | null = null;
  private midCarve: Tone.BiquadFilter | null = null;
  private vocalCarve: Tone.BiquadFilter | null = null;
  private presenceShelf: Tone.BiquadFilter | null = null;
  private compressor: Tone.Compressor | null = null;
  private bedDuckGain: Tone.Gain | null = null;
  private masterGain: Tone.Gain | null = null;
  private nativeAnalyser: AnalyserNode | null = null;

  private masterVolume = 0.85;
  private styleReverbWet = 0.34;
  private practicum: PracticumConfig = { ...DEFAULT_PRACTICUM_CONFIG };

  private voicePool = new Map<string, ToneVoicePoolEntry>();
  private actorMappings = new Map<string, ResolvedInstrumentSynthMapping>();
  private triggeredCount = 0;
  private lastMapping: ResolvedInstrumentSynthMapping | null = null;

  public ensureInitialized(): boolean {
    if (this.disposed) return false;
    if (this.initialized) return true;
    if (typeof window === "undefined") return false;

    try {
      const cfg = sanitizePracticumConfig(this.practicum);
      const hallSpec = HALL_ACOUSTIC_SPECS[cfg.hallPreset];

      this.masterInput = new Tone.Gain(1.0);
      this.dryGain = new Tone.Gain(clamp(1 - this.styleReverbWet * 0.25, 0.45, 1));
      this.reverbBus = new Tone.Gain(
        clamp(
          this.styleReverbWet * hallSpec.wetScale * cfg.masterEq.reverbTrim,
          0.04,
          0.95
        )
      );
      this.reverb = new Tone.Reverb({
        decay: clamp(hallSpec.decaySec, 0.4, 4.2),
        preDelay: clamp(hallSpec.preDelaySec, 0.005, 0.08),
        wet: 1.0,
      });
      // Pre-generate impulse response immediately so wet hall reverb is warm and ready
      void this.reverb.generate().catch(() => undefined);

      this.reverbTone = new Tone.BiquadFilter({
        type: "lowpass",
        frequency: hallSpec.reverbLowpassHz,
        Q: 0.7,
      });

      this.lowShelf = new Tone.BiquadFilter({
        type: "lowshelf",
        frequency: 120,
        gain: cfg.masterEq.lowShelfDb,
      });
      this.midCarve = new Tone.BiquadFilter({
        type: "peaking",
        frequency: cfg.masterEq.midCarveHz,
        Q: 1.1,
        gain: cfg.masterEq.midCarveDb,
      });
      this.vocalCarve = new Tone.BiquadFilter({
        type: "peaking",
        frequency: 2400,
        Q: 0.85,
        gain: 0,
      });
      this.presenceShelf = new Tone.BiquadFilter({
        type: "highshelf",
        frequency: 4200,
        gain: cfg.masterEq.presenceShelfDb,
      });
      this.compressor = new Tone.Compressor({
        threshold: -10,
        knee: 18,
        ratio: 3.2,
        attack: 0.008,
        release: 0.18,
      });
      this.bedDuckGain = new Tone.Gain(1.0);
      this.masterGain = new Tone.Gain(clamp(this.masterVolume, 0, 1.5));

      this.masterInput.connect(this.dryGain);
      this.dryGain.connect(this.lowShelf);

      this.reverbBus.connect(this.reverb);
      this.reverb.connect(this.reverbTone);
      this.reverbTone.connect(this.lowShelf);

      this.lowShelf.connect(this.midCarve);
      this.midCarve.connect(this.vocalCarve);
      this.vocalCarve.connect(this.presenceShelf);
      this.presenceShelf.connect(this.compressor);
      this.compressor.connect(this.bedDuckGain);
      this.bedDuckGain.connect(this.masterGain);

      // Always route masterGain directly to Tone.Destination so audio never breaks
      this.masterGain.toDestination();

      // Attach optional parallel native AnalyserNode side-tap (never in series)
      try {
        const rawCtx = Tone.getContext().rawContext as AudioContext | undefined;
        if (rawCtx && typeof rawCtx.createAnalyser === "function") {
          const analyser = rawCtx.createAnalyser();
          analyser.fftSize = 512;
          analyser.smoothingTimeConstant = 0.65;
          Tone.connect(this.masterGain, analyser);
          this.nativeAnalyser = analyser;
        }
      } catch {
        this.nativeAnalyser = null;
      }

      this.initialized = true;
      return true;
    } catch {
      return false;
    }
  }

  public isContextRunning(): boolean {
    try {
      return Tone.getContext().state === "running";
    } catch {
      return false;
    }
  }

  public async ensureStarted(): Promise<boolean> {
    if (!this.ensureInitialized()) return false;
    try {
      const ctx = Tone.getContext();
      if (ctx.state !== "running") {
        await Tone.start();
      }
      return true;
    } catch {
      return this.initialized;
    }
  }

  public getCurrentTime(): number {
    try {
      return Tone.now();
    } catch {
      return 0;
    }
  }

  public getRawAudioContext(): AudioContext | null {
    try {
      return (Tone.getContext().rawContext as AudioContext) ?? null;
    } catch {
      return null;
    }
  }

  public getAnalyserNode(): AnalyserNode | null {
    return this.nativeAnalyser;
  }

  public setMasterVolume(volume: number): void {
    this.masterVolume = clamp(volume, 0, 1.5);
    if (this.masterGain) {
      this.masterGain.gain.value = this.masterVolume;
    }
  }

  public setStyleReverbWet(
    reverbWet: number,
    hallPreset?: PracticumConfig["hallPreset"]
  ): void {
    this.styleReverbWet = clamp(reverbWet, 0.08, 0.75);
    if (hallPreset) {
      this.practicum = sanitizePracticumConfig({ ...this.practicum, hallPreset });
    }
    this.syncBusParams();
  }

  public setPracticumMastering(config: Partial<PracticumConfig>): void {
    this.practicum = sanitizePracticumConfig(config);
    this.syncBusParams();
  }

  private syncBusParams(): void {
    if (!this.initialized) return;
    const hallSpec = HALL_ACOUSTIC_SPECS[this.practicum.hallPreset];
    if (this.dryGain) {
      this.dryGain.gain.value = clamp(1 - this.styleReverbWet * 0.25, 0.45, 1);
    }
    if (this.reverbBus) {
      this.reverbBus.gain.value = clamp(
        this.styleReverbWet * hallSpec.wetScale * this.practicum.masterEq.reverbTrim,
        0.04,
        0.95
      );
    }
    if (this.reverbTone) {
      this.reverbTone.frequency.value = hallSpec.reverbLowpassHz;
    }
    if (this.lowShelf) {
      this.lowShelf.gain.value = this.practicum.masterEq.lowShelfDb;
    }
    if (this.midCarve) {
      this.midCarve.frequency.value = this.practicum.masterEq.midCarveHz;
      this.midCarve.gain.value = this.practicum.masterEq.midCarveDb;
    }
    if (this.presenceShelf) {
      this.presenceShelf.gain.value = this.practicum.masterEq.presenceShelfDb;
    }
  }

  public setSpeechPresence(speaking: boolean): void {
    if (!this.initialized || !this.vocalCarve || !this.bedDuckGain) return;
    const now = this.getCurrentTime();
    const targetCarveDb = speaking ? -4.5 : 0;
    const targetBed = speaking ? 0.78 : 1.0;
    const rampSec = speaking ? 0.06 : 0.18;
    try {
      this.vocalCarve.gain.rampTo(targetCarveDb, rampSec, now);
      this.bedDuckGain.gain.rampTo(targetBed, rampSec, now);
    } catch {
      this.vocalCarve.gain.value = targetCarveDb;
      this.bedDuckGain.gain.value = targetBed;
    }
  }

  /**
   * Synchronizes live TimbreInstrumentPicker / Wizard instrument & timbre edits directly
   * into the active Tone.js voice pool. When the actor's synth topology is unchanged,
   * updates filter cutoff, resonance, envelope, distortion, vibrato, pan, and reverb send
   * in-place without clicking or recreating nodes; otherwise evicts the stale voice.
   */
  public syncActorMapping(mapping: ResolvedInstrumentSynthMapping): void {
    const actorKey = getActorKeyFromMapping(mapping);
    this.actorMappings.set(actorKey, mapping);
    this.lastMapping = mapping;

    const existing = this.voicePool.get(actorKey);
    if (!existing) return;

    const nextTopology = getTopologySignature(mapping.toneSpec);
    if (existing.topologyKey === nextTopology) {
      updateToneVoiceParametersInPlace(existing, mapping);
    } else {
      this.disposeVoiceEntry(actorKey);
    }
  }

  private getOrCreateVoice(
    mapping: ResolvedInstrumentSynthMapping
  ): ToneVoicePoolEntry | null {
    if (!this.ensureInitialized() || !this.masterInput || !this.reverbBus) {
      return null;
    }

    const actorKey = getActorKeyFromMapping(mapping);
    const nextTopology = getTopologySignature(mapping.toneSpec);
    const existing = this.voicePool.get(actorKey);

    if (existing) {
      if (existing.topologyKey === nextTopology) {
        updateToneVoiceParametersInPlace(existing, mapping);
        return existing;
      }
      this.disposeVoiceEntry(actorKey);
    }

    // LRU eviction when pool is full
    if (this.voicePool.size >= MAX_VOICE_POOL_SIZE) {
      let oldestKey: string | null = null;
      let oldestTime = Infinity;
      for (const [k, entry] of this.voicePool.entries()) {
        if (entry.lastUsedMs < oldestTime) {
          oldestTime = entry.lastUsedMs;
          oldestKey = k;
        }
      }
      if (oldestKey) {
        this.disposeVoiceEntry(oldestKey);
      }
    }

    const entry = buildToneVoiceEntry(mapping, this.masterInput, this.reverbBus);
    this.voicePool.set(actorKey, entry);
    this.actorMappings.set(actorKey, mapping);
    return entry;
  }

  private scheduleNoteNow(
    mapping: ResolvedInstrumentSynthMapping,
    midi: number,
    startTimeSec: number,
    durationSec: number,
    velocityGain: number,
    articulation: Articulation
  ): boolean {
    const entry = this.getOrCreateVoice(mapping);
    if (!entry) return false;

    const now = this.getCurrentTime();
    const rubatoSec = Math.max(
      0,
      (mapping.effectiveAudioMod?.rubatoOffsetMs ?? 0) / 1000
    );
    const t0 = Math.max(now + 0.005, startTimeSec + rubatoSec);

    const ok = triggerNoteOnVoiceEntry(
      entry,
      mapping,
      midi,
      t0,
      durationSec,
      velocityGain,
      articulation
    );
    if (ok) {
      this.triggeredCount += 1;
      this.lastMapping = mapping;
    }
    return ok;
  }

  public triggerNote(
    mapping: ResolvedInstrumentSynthMapping,
    midi: number,
    startTimeSec: number,
    durationSec: number,
    velocityGain: number,
    articulation: Articulation = "legato"
  ): boolean {
    if (!this.ensureInitialized()) return false;
    if (!this.isContextRunning()) {
      const relativeOffset = Math.max(0.01, startTimeSec - this.getCurrentTime());
      void this.ensureStarted().then((started) => {
        if (!started || this.disposed) return;
        this.scheduleNoteNow(
          mapping,
          midi,
          this.getCurrentTime() + relativeOffset,
          durationSec,
          velocityGain,
          articulation
        );
      });
      this.lastMapping = mapping;
      return true;
    }
    return this.scheduleNoteNow(
      mapping,
      midi,
      startTimeSec,
      durationSec,
      velocityGain,
      articulation
    );
  }

  public auditionMotif(
    mapping: ResolvedInstrumentSynthMapping,
    midis: number[]
  ): boolean {
    if (!this.ensureInitialized()) return false;
    this.syncActorMapping(mapping);

    const dispatch = () => {
      if (this.disposed) return false;
      const t0 = this.getCurrentTime() + 0.025;
      let ok = false;
      midis.forEach((midi, idx) => {
        const hit = this.scheduleNoteNow(
          mapping,
          midi,
          t0 + idx * 0.24,
          idx === midis.length - 1 ? 0.65 : 0.28,
          0.34,
          idx === midis.length - 1 ? "legato" : "marcato"
        );
        if (hit) ok = true;
      });
      return ok;
    };

    if (!this.isContextRunning()) {
      this.lastMapping = mapping;
      void this.ensureStarted().then((started) => {
        if (started) dispatch();
      });
      return true;
    }

    return dispatch();
  }

  public releaseAll(): void {
    for (const entry of this.voicePool.values()) {
      try {
        entry.polySynth?.releaseAll();
      } catch {
        // ignore release errors on stopped contexts
      }
    }
  }

  public getDiagnostics(): ToneSynthesizerDiagnostics {
    return {
      activeVoiceCount: this.voicePool.size,
      triggeredCount: this.triggeredCount,
      lastMapping: this.lastMapping,
      syncedActorCount: this.actorMappings.size,
    };
  }

  private disposeVoiceEntry(actorKey: string): void {
    const entry = this.voicePool.get(actorKey);
    if (!entry) return;
    this.voicePool.delete(actorKey);
    for (const node of entry.disposables) {
      try {
        node.dispose();
      } catch {
        // ignore disposal errors
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    for (const key of Array.from(this.voicePool.keys())) {
      this.disposeVoiceEntry(key);
    }
    this.actorMappings.clear();
    const busNodes = [
      this.masterInput,
      this.dryGain,
      this.reverbBus,
      this.reverb,
      this.reverbTone,
      this.lowShelf,
      this.midCarve,
      this.vocalCarve,
      this.presenceShelf,
      this.compressor,
      this.bedDuckGain,
      this.masterGain,
    ];
    for (const node of busNodes) {
      try {
        node?.dispose();
      } catch {
        // ignore disposal errors
      }
    }
    this.nativeAnalyser = null;
    this.initialized = false;
  }
}

export interface ToneOfflineRenderOptions {
  sampleRate?: number;
  mutedActors?: Set<string>;
  soloActorId?: string | null;
  practicum?: Partial<PracticumConfig>;
  cueSheet?: DialogueCueSheet | null;
  onScheduleVocalSoloist?: (params: {
    ctx: BaseAudioContext;
    destinationNode: AudioNode;
    midi: number;
    startTime: number;
    durationSec: number;
    gainLevel: number;
    vocalProfile: VocalProfile;
    vocalMod: PsychometricVocalMod | undefined;
    pan: number;
    articulation: Articulation;
  }) => void;
}

/**
 * Renders a complete multi-stave GeneratedScore offline directly through Tone.js (`Tone.Offline`),
 * using the exact same `resolveInstrumentSynthMapping` -> Tone.js synthesizer voices, filters,
 * distortion, vibrato, hall reverb, and practicum EQ as live playback.
 * Returns `null` when running outside a Tone.Offline-capable browser environment.
 */
export async function renderScoreWithToneOffline(
  score: GeneratedScore,
  options?: ToneOfflineRenderOptions
): Promise<AudioBuffer | null> {
  if (
    typeof window === "undefined" ||
    typeof Tone === "undefined" ||
    typeof Tone.Offline !== "function"
  ) {
    return null;
  }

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
  const ringTailSec = activeCueSheet ? 0.65 : 1.1;
  const durationSec = Math.max(1.2, scoreEndSec + ringTailSec);

  const styleReverbWet = clamp(score.style?.reverbWet ?? 0.34, 0.08, 0.75);
  const cfg = sanitizePracticumConfig({
    ...options?.practicum,
    hallPreset:
      options?.practicum?.hallPreset ?? score.style?.hallPreset ?? "chamber_opera",
  });
  const hallSpec = HALL_ACOUSTIC_SPECS[cfg.hallPreset];

  const swingRatio = score.style?.swingRatio ?? 0;
  const muted = options?.mutedActors ?? new Set<string>();
  const soloId = options?.soloActorId ?? null;
  const staves = score.staves.filter((st) => {
    if (soloId) return st.actorId === soloId;
    return !muted.has(st.actorId);
  });
  const panStep = staves.length > 1 ? 1.1 / (staves.length - 1) : 0;

  try {
    const toneBuffer = await Tone.Offline(
      async (offlineContext) => {
        const disposables: Array<{ dispose: () => void }> = [];

        const masterInput = new Tone.Gain(1.0);
        const dryGain = new Tone.Gain(clamp(1 - styleReverbWet * 0.25, 0.45, 1));
        const reverbBus = new Tone.Gain(
          clamp(
            styleReverbWet * hallSpec.wetScale * cfg.masterEq.reverbTrim,
            0.04,
            0.95
          )
        );
        const reverb = new Tone.Reverb({
          decay: clamp(hallSpec.decaySec, 0.4, 4.2),
          preDelay: clamp(hallSpec.preDelaySec, 0.005, 0.08),
          wet: 1.0,
        });
        await reverb.generate();

        const reverbTone = new Tone.BiquadFilter({
          type: "lowpass",
          frequency: hallSpec.reverbLowpassHz,
          Q: 0.7,
        });
        const lowShelf = new Tone.BiquadFilter({
          type: "lowshelf",
          frequency: 120,
          gain: cfg.masterEq.lowShelfDb,
        });
        const midCarve = new Tone.BiquadFilter({
          type: "peaking",
          frequency: cfg.masterEq.midCarveHz,
          Q: 1.1,
          gain: cfg.masterEq.midCarveDb,
        });
        const vocalCarve = new Tone.BiquadFilter({
          type: "peaking",
          frequency: 2400,
          Q: 0.85,
          gain: 0,
        });
        const presenceShelf = new Tone.BiquadFilter({
          type: "highshelf",
          frequency: 4200,
          gain: cfg.masterEq.presenceShelfDb,
        });
        const compressor = new Tone.Compressor({
          threshold: -10,
          knee: 18,
          ratio: 3.2,
          attack: 0.008,
          release: 0.18,
        });
        const bedDuckGain = new Tone.Gain(1.0);
        const masterGain = new Tone.Gain(0.86);

        masterInput.connect(dryGain);
        dryGain.connect(lowShelf);
        reverbBus.connect(reverb);
        reverb.connect(reverbTone);
        reverbTone.connect(lowShelf);
        lowShelf.connect(midCarve);
        midCarve.connect(vocalCarve);
        vocalCarve.connect(presenceShelf);
        presenceShelf.connect(compressor);
        compressor.connect(bedDuckGain);
        bedDuckGain.connect(masterGain);
        masterGain.toDestination();

        disposables.push(
          masterInput,
          dryGain,
          reverbBus,
          reverb,
          reverbTone,
          lowShelf,
          midCarve,
          vocalCarve,
          presenceShelf,
          compressor,
          bedDuckGain,
          masterGain
        );

        // Schedule smooth speech-synced vocal-carve ducking when spoken cues are present
        if (activeCueSheet && activeCueSheet.cues.length > 0 && !score.singText) {
          vocalCarve.gain.setValueAtTime(0, 0);
          bedDuckGain.gain.setValueAtTime(1.0, 0);
          for (const cue of activeCueSheet.cues) {
            const atkStart = Math.max(0, cue.startSec - 0.11);
            const atkEnd = Math.max(atkStart + 0.01, cue.startSec + 0.02);
            const relStart = Math.max(atkEnd + 0.02, cue.endSec - 0.04);
            const relEnd = Math.min(durationSec, cue.endSec + 0.24);
            vocalCarve.gain.setValueAtTime(0, atkStart);
            vocalCarve.gain.linearRampToValueAtTime(-4.8, atkEnd);
            vocalCarve.gain.setValueAtTime(-4.8, relStart);
            vocalCarve.gain.linearRampToValueAtTime(0, relEnd);

            bedDuckGain.gain.setValueAtTime(1.0, atkStart);
            bedDuckGain.gain.linearRampToValueAtTime(0.76, atkEnd);
            bedDuckGain.gain.setValueAtTime(0.76, relStart);
            bedDuckGain.gain.linearRampToValueAtTime(1.0, relEnd);
          }
        }

        const rawOfflineCtx = offlineContext.rawContext as unknown as BaseAudioContext;
        const rawMasterInput = (masterInput.input as unknown as { _nativeAudioNode?: AudioNode })
          ?._nativeAudioNode;

        const offlineVoices = new Map<string, ToneVoicePoolEntry>();

        staves.forEach((stave, sIdx) => {
          const pan = staves.length > 1 ? -0.55 + sIdx * panStep : 0;
          const baseGain = clamp(
            0.42 / Math.sqrt(Math.max(1, staves.length)),
            0.14,
            0.34
          );

          for (const measure of stave.measures) {
            const mTiming = timings?.[measure.measureIndex];
            const mStartSec = mTiming
              ? mTiming.startSec
              : measure.measureIndex * score.beatsPerMeasure * fallbackBeatSec;
            const localBeatSec = mTiming
              ? mTiming.durationSec / Math.max(1, score.beatsPerMeasure)
              : fallbackBeatSec;
            const calc = measure.calculus;

            const mapping = resolveInstrumentSynthMapping({
              actorId: stave.actorId,
              instrumentId: stave.instrument.id,
              instrumentName: stave.instrument.name,
              family: stave.instrument.family,
              gmProgram: stave.instrument.gmProgram,
              timbre: stave.timbre,
              styleId: score.styleId,
              audioMod: calc?.audioMod,
              dominantRegister: calc?.dominantRegister,
              pan,
              reverbWet: styleReverbWet,
            });

            // Reuse voice per (actor, cacheKey) across the offline render timeline
            const voiceKey = `${stave.actorId}::${mapping.cacheKey}`;
            let voice = offlineVoices.get(voiceKey);
            if (!voice) {
              voice = buildToneVoiceEntry(mapping, masterInput, reverbBus);
              offlineVoices.set(voiceKey, voice);
              disposables.push(...voice.disposables);
            }

            for (const note of measure.notes) {
              const swungStart = computeSwungBeatPosition(note.startBeat, swingRatio);
              const rubatoSec = Math.max(
                0,
                (mapping.effectiveAudioMod?.rubatoOffsetMs ?? 0) / 1000
              );
              const startTime = Math.max(
                0.01,
                mStartSec + swungStart * localBeatSec + 0.02 + rubatoSec
              );
              const noteDur = Math.max(0.08, note.durationBeats * localBeatSec);
              const velGain = baseGain * clamp(note.velocity / 100, 0.25, 1.15);

              triggerNoteOnVoiceEntry(
                voice,
                mapping,
                note.midi,
                startTime,
                noteDur,
                velGain,
                note.articulation
              );

              if (
                stave.vocalProfile &&
                stave.vocalProfile.mode !== "spoken" &&
                options?.onScheduleVocalSoloist &&
                rawOfflineCtx &&
                rawMasterInput
              ) {
                options.onScheduleVocalSoloist({
                  ctx: rawOfflineCtx,
                  destinationNode: rawMasterInput,
                  midi: note.midi,
                  startTime,
                  durationSec: noteDur,
                  gainLevel: velGain * 0.72,
                  vocalProfile: stave.vocalProfile,
                  vocalMod: calc?.vocalMod,
                  pan: pan * 0.6,
                  articulation: note.articulation,
                });
              }
            }
          }
        });
      },
      durationSec,
      2,
      sampleRate
    );

    const nativeBuffer = toneBuffer.get();
    return nativeBuffer ?? null;
  } catch {
    return null;
  }
}

export function isToneSynthesizerSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof Tone !== "undefined" &&
    Boolean(Tone.supported)
  );
}
