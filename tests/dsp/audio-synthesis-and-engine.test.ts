import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  INSTRUMENTS,
  SCENARIO_PRESETS,
  VOCAL_FACH_SPECS,
  buildDefaultVocalProfileForMode,
  generateOrchestratedScore,
} from "@/lib/psychometric-calculus";
import {
  MPNPlaybackEngine,
  buildAcousticBus,
  encodeAudioBufferToWavBytes,
  foldMidiToVocalFach,
  triggerAcousticVoice,
  triggerVocalSoloistVoice,
} from "@/lib/playback-engine";
import {
  computeVoiceEnvelopeCarvePoints,
  normalizePcmChannels,
} from "@/lib/suite-audio";
import { DEFAULT_PRACTICUM_CONFIG } from "@/lib/practicum-musicality";

interface RecordedParamCall {
  method: string;
  args: number[];
}

class MockAudioParam {
  public value: number;
  public calls: RecordedParamCall[] = [];
  constructor(initial = 0) {
    this.value = initial;
  }
  setValueAtTime(v: number, t: number) {
    this.value = v;
    this.calls.push({ method: "setValueAtTime", args: [v, t] });
    return this;
  }
  linearRampToValueAtTime(v: number, t: number) {
    this.value = v;
    this.calls.push({ method: "linearRampToValueAtTime", args: [v, t] });
    return this;
  }
  exponentialRampToValueAtTime(v: number, t: number) {
    this.value = v;
    this.calls.push({ method: "exponentialRampToValueAtTime", args: [v, t] });
    return this;
  }
  setTargetAtTime(v: number, t: number, tc: number) {
    this.value = v;
    this.calls.push({ method: "setTargetAtTime", args: [v, t, tc] });
    return this;
  }
}

class MockNode {
  connect(dest: unknown) {
    return dest;
  }
}

class MockGainNode extends MockNode {
  gain = new MockAudioParam(1);
}

class MockOscillatorNode extends MockNode {
  type: OscillatorType = "sine";
  frequency = new MockAudioParam(440);
  detune = new MockAudioParam(0);
  startedAt: number | null = null;
  stoppedAt: number | null = null;
  start(t = 0) {
    this.startedAt = t;
  }
  stop(t = 0) {
    this.stoppedAt = t;
  }
}

class MockBiquadFilterNode extends MockNode {
  type: BiquadFilterType = "lowpass";
  frequency = new MockAudioParam(1000);
  Q = new MockAudioParam(1);
  gain = new MockAudioParam(0);
}

class MockBufferSourceNode extends MockNode {
  buffer: AudioBuffer | null = null;
  startedAt: number | null = null;
  stoppedAt: number | null = null;
  start(t = 0) {
    this.startedAt = t;
  }
  stop(t = 0) {
    this.stoppedAt = t;
  }
}

class MockStereoPannerNode extends MockNode {
  pan = new MockAudioParam(0);
}

class MockWaveShaperNode extends MockNode {
  curve: Float32Array | null = null;
  oversample: OverSampleType = "none";
}

class MockConvolverNode extends MockNode {
  buffer: AudioBuffer | null = null;
}

class MockCompressorNode extends MockNode {
  threshold = new MockAudioParam(-12);
  knee = new MockAudioParam(22);
  ratio = new MockAudioParam(3);
  attack = new MockAudioParam(0.01);
  release = new MockAudioParam(0.2);
}

class MockAudioBuffer {
  public numberOfChannels: number;
  public length: number;
  public sampleRate: number;
  private channels: Float32Array[];
  constructor(channels: number, length: number, sampleRate: number) {
    this.numberOfChannels = channels;
    this.length = length;
    this.sampleRate = sampleRate;
    this.channels = Array.from({ length: channels }, () => new Float32Array(length));
  }
  getChannelData(ch: number): Float32Array {
    return this.channels[ch];
  }
}

class MockAudioContext {
  public sampleRate = 24000;
  public currentTime = 0;
  public state: AudioContextState = "running";
  public destination = new MockNode();

  public oscillators: MockOscillatorNode[] = [];
  public filters: MockBiquadFilterNode[] = [];
  public gains: MockGainNode[] = [];
  public bufferSources: MockBufferSourceNode[] = [];
  public panners: MockStereoPannerNode[] = [];
  public waveShapers: MockWaveShaperNode[] = [];

  createGain() {
    const n = new MockGainNode();
    this.gains.push(n);
    return n as unknown as GainNode;
  }
  createOscillator() {
    const n = new MockOscillatorNode();
    this.oscillators.push(n);
    return n as unknown as OscillatorNode;
  }
  createBiquadFilter() {
    const n = new MockBiquadFilterNode();
    this.filters.push(n);
    return n as unknown as BiquadFilterNode;
  }
  createBufferSource() {
    const n = new MockBufferSourceNode();
    this.bufferSources.push(n);
    return n as unknown as AudioBufferSourceNode;
  }
  createStereoPanner() {
    const n = new MockStereoPannerNode();
    this.panners.push(n);
    return n as unknown as StereoPannerNode;
  }
  createWaveShaper() {
    const n = new MockWaveShaperNode();
    this.waveShapers.push(n);
    return n as unknown as WaveShaperNode;
  }
  createConvolver() {
    return new MockConvolverNode() as unknown as ConvolverNode;
  }
  createDynamicsCompressor() {
    return new MockCompressorNode() as unknown as DynamicsCompressorNode;
  }
  createBuffer(channels: number, length: number, sampleRate: number) {
    return new MockAudioBuffer(
      channels,
      length,
      sampleRate
    ) as unknown as AudioBuffer;
  }
  async resume() {
    this.state = "running";
  }
  async close() {
    this.state = "closed";
  }
}

describe("Tier 2: 23-Instrument DSP Synthesis, WAV Encoding & Playback Engine", () => {
  it("dispatches all 23 instruments (15 orchestral + 8 native genre) through distinct acoustic DSP graphs without errors", () => {
    const snapshots = new Map<
      string,
      {
        oscTypes: string[];
        peakingFreqs: number[];
        hasPitchDrop: boolean;
        noiseCount: number;
      }
    >();

    for (const inst of INSTRUMENTS) {
      const ctx = new MockAudioContext();
      const bus = buildAcousticBus(ctx as unknown as BaseAudioContext, 0.4, 0.8);
      // Reset recorders after bus creation so we measure ONLY the instrument patch
      ctx.oscillators = [];
      ctx.filters = [];
      ctx.gains = [];
      ctx.bufferSources = [];

      const midMidi = Math.round((inst.minMidi + inst.maxMidi) / 2);
      const patchUsed = triggerAcousticVoice(
        ctx as unknown as BaseAudioContext,
        bus,
        midMidi,
        0.1,
        0.8,
        0.25,
        inst.family,
        "legato",
        0,
        0.3,
        inst.id
      );

      expect(patchUsed).toBe(inst.id);
      if (inst.id === "jazz_brush_kit") {
        expect(ctx.oscillators.length + ctx.bufferSources.length).toBeGreaterThanOrEqual(2);
      } else {
        expect(ctx.oscillators.length).toBeGreaterThanOrEqual(2);
      }
      for (const osc of ctx.oscillators) {
        expect(osc.startedAt).not.toBeNull();
        expect(osc.stoppedAt).not.toBeNull();
        expect(osc.stoppedAt!).toBeGreaterThan(osc.startedAt!);
      }

      const peakingFreqs = ctx.filters
        .filter((f) => f.type === "peaking")
        .map((f) => f.frequency.value)
        .sort((a, b) => a - b);

      const hasPitchDrop = ctx.oscillators.some((osc) =>
        osc.frequency.calls.some(
          (c) => c.method === "exponentialRampToValueAtTime"
        )
      );

      snapshots.set(inst.id, {
        oscTypes: ctx.oscillators.map((o) => o.type),
        peakingFreqs,
        hasPitchDrop,
        noiseCount: ctx.bufferSources.length,
      });
    }

    // Concert Harp must be a plucked-string patch (noise pluck transient, zero bowed LFO)
    const harp = snapshots.get("harp")!;
    expect(harp.noiseCount).toBe(1);
    expect(harp.oscTypes.length).toBe(4); // 4 plucked partials, no vibrato LFO

    // Timpani must have strike pitch-drop ramps on its circular-membrane oscillators + mallet transient
    const timpani = snapshots.get("timpani")!;
    expect(timpani.hasPitchDrop).toBe(true);
    expect(timpani.noiseCount).toBe(1);

    // Strings family members (violin, viola, cello, double_bass) must have distinct formant peaks
    expect(snapshots.get("violin")!.peakingFreqs).not.toEqual(
      snapshots.get("viola")!.peakingFreqs
    );
    expect(snapshots.get("viola")!.peakingFreqs).not.toEqual(
      snapshots.get("cello")!.peakingFreqs
    );
    expect(snapshots.get("cello")!.peakingFreqs).not.toEqual(
      snapshots.get("double_bass")!.peakingFreqs
    );

    // Brass family members (french_horn, trumpet, trombone) must have distinct bell formants
    expect(snapshots.get("french_horn")!.peakingFreqs).not.toEqual(
      snapshots.get("trumpet")!.peakingFreqs
    );
    expect(snapshots.get("trumpet")!.peakingFreqs).not.toEqual(
      snapshots.get("trombone")!.peakingFreqs
    );

    // Woodwinds (flute, oboe, clarinet, bassoon, tenor_saxophone) must have distinct acoustic profiles
    expect(snapshots.get("oboe")!.peakingFreqs).not.toEqual(
      snapshots.get("clarinet")!.peakingFreqs
    );
    expect(snapshots.get("oboe")!.peakingFreqs).not.toEqual(
      snapshots.get("bassoon")!.peakingFreqs
    );
    expect(snapshots.get("flute")!.peakingFreqs.length).toBe(0);
    expect(snapshots.get("tenor_saxophone")!.peakingFreqs.length).toBe(2);

    // Native genre patches verify distinct physical & analog DSP graphs
    expect(snapshots.get("upright_bass_pizz")!.hasPitchDrop).toBe(true);
    expect(snapshots.get("upright_bass_pizz")!.noiseCount).toBe(1);
    expect(snapshots.get("harpsichord")!.noiseCount).toBe(1);
    expect(snapshots.get("pipe_organ")!.oscTypes.length).toBe(5);
    expect(snapshots.get("muted_trumpet")!.peakingFreqs).not.toEqual(
      snapshots.get("trumpet")!.peakingFreqs
    );
    expect(snapshots.get("analog_synth")!.oscTypes).toContain("sawtooth");
    expect(snapshots.get("ambient_electric_guitar")!.oscTypes.length).toBeGreaterThanOrEqual(4);
  });

  it("encodes stereo AudioBuffer into a valid RIFF/WAVE 16-bit PCM byte stream", () => {
    const sampleRate = 24000;
    const frames = 2400; // 0.1s
    const buf = new MockAudioBuffer(2, frames, sampleRate);
    for (let i = 0; i < frames; i++) {
      const sample = Math.sin((2 * Math.PI * 440 * i) / sampleRate) * 0.5;
      buf.getChannelData(0)[i] = sample;
      buf.getChannelData(1)[i] = sample;
    }

    const wav = encodeAudioBufferToWavBytes(buf as unknown as AudioBuffer);
    const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
    expect(String.fromCharCode(wav[0], wav[1], wav[2], wav[3])).toBe("RIFF");
    expect(String.fromCharCode(wav[8], wav[9], wav[10], wav[11])).toBe("WAVE");
    expect(String.fromCharCode(wav[12], wav[13], wav[14], wav[15])).toBe("fmt ");
    expect(String.fromCharCode(wav[36], wav[37], wav[38], wav[39])).toBe("data");
    expect(view.getUint16(22, true)).toBe(2); // stereo
    expect(view.getUint32(24, true)).toBe(sampleRate);
    expect(view.getUint32(40, true)).toBe(frames * 2 * 2);
    expect(wav.byteLength).toBe(44 + frames * 4);
  });

  describe("MPNPlaybackEngine onEnded lifecycle", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it("fires onEnded naturally at final beat and does NOT fire on manual stop or pause", () => {
      const preset = SCENARIO_PRESETS[0];
      const shortScore = generateOrchestratedScore({
        title: "Short Transport Test",
        psychometrics: preset.psychometrics,
        styleId: preset.styleId,
        actors: preset.actors.slice(0, 2),
        keyRoot: "C",
        timeSignature: "4/4",
        tempoOverride: 240, // 4 beats/sec -> 4 bars (16 beats) completes in 4s
        barCount: 4,
      });

      const engine = new MPNPlaybackEngine({
        createContext: () =>
          new MockAudioContext() as unknown as AudioContext,
      });
      engine.loadScore(shortScore);

      let endedCount = 0;
      engine.onEnded(() => {
        endedCount += 1;
      });

      // Manual play -> stop must NOT fire onEnded
      engine.play();
      vi.advanceTimersByTime(500);
      engine.stop();
      expect(endedCount).toBe(0);

      // Manual play -> pause must NOT fire onEnded
      engine.play();
      vi.advanceTimersByTime(500);
      engine.pause();
      expect(endedCount).toBe(0);

      // Letting playback run past full 4s duration MUST fire onEnded once
      engine.play();
      vi.advanceTimersByTime(4500);
      expect(endedCount).toBe(1);
      expect(engine.getPosition().isPlaying).toBe(false);

      engine.dispose();
    });
  });

  it("modulates Web Audio DSP synthesis audibly from PsychometricAudioMod (detune, spectral filter, grit WaveShaper, pan)", () => {
    const ctxCalm = new MockAudioContext();
    const busCalm = buildAcousticBus(
      ctxCalm as unknown as BaseAudioContext,
      0.4,
      0.8
    );
    ctxCalm.oscillators = [];
    ctxCalm.filters = [];
    ctxCalm.panners = [];
    ctxCalm.waveShapers = [];

    triggerAcousticVoice(
      ctxCalm as unknown as BaseAudioContext,
      busCalm,
      60,
      0.1,
      1.0,
      0.28,
      "strings",
      "legato",
      0,
      0.2,
      "cello",
      {
        filterCutoffScale: 1.0,
        gritAmount: 0.0,
        detuneCents: 0,
        vibratoRateHz: 4.8,
        vibratoDepthCents: 6,
        attackScale: 1.0,
        releaseScale: 1.0,
        rubatoOffsetMs: 0,
        reverbSendOffset: 0.15,
        panBias: 0,
        presenceGainScale: 1.0,
      }
    );

    const ctxFractured = new MockAudioContext();
    const busFractured = buildAcousticBus(
      ctxFractured as unknown as BaseAudioContext,
      0.4,
      0.8
    );
    ctxFractured.oscillators = [];
    ctxFractured.filters = [];
    ctxFractured.panners = [];
    ctxFractured.waveShapers = [];

    triggerAcousticVoice(
      ctxFractured as unknown as BaseAudioContext,
      busFractured,
      60,
      0.1,
      1.0,
      0.28,
      "strings",
      "legato",
      0,
      0.2,
      "cello",
      {
        filterCutoffScale: 0.72,
        gritAmount: 0.65,
        detuneCents: -14,
        vibratoRateHz: 6.8,
        vibratoDepthCents: 24,
        attackScale: 0.7,
        releaseScale: 0.75,
        rubatoOffsetMs: 22,
        reverbSendOffset: -0.14,
        panBias: -0.26,
        presenceGainScale: 1.12,
      }
    );

    // Fractured High-DT / Repulsion state MUST engage harmonic grit WaveShaper & dark spectral filters
    expect(ctxCalm.waveShapers.length).toBe(0);
    expect(ctxFractured.waveShapers.length).toBe(1);
    expect(ctxFractured.waveShapers[0].curve).not.toBeNull();
    expect(
      ctxFractured.filters.some((f) => f.type === "highshelf")
    ).toBe(true);

    // Microtonal Borromean J detuning shifts oscillator frequencies downward cleanly
    const calmFundamental = Math.max(
      ...ctxCalm.oscillators.map((o) => o.frequency.value)
    );
    const fracturedFundamental = Math.max(
      ...ctxFractured.oscillators.map((o) => o.frequency.value)
    );
    expect(fracturedFundamental).toBeLessThan(calmFundamental);

    // Topological stereo pan bias shifts the StereoPannerNode
    expect(ctxFractured.panners[0].pan.value).toBeLessThan(
      ctxCalm.panners[0].pan.value
    );
  });

  it("auditions isolated character bars vs full ensemble bars via MPNPlaybackEngine.auditionMeasure", () => {
    const preset = SCENARIO_PRESETS[0];
    const score = generateOrchestratedScore({
      title: "Measure Audition Isolation",
      psychometrics: preset.psychometrics,
      styleId: preset.styleId,
      actors: preset.actors.slice(0, 3),
      keyRoot: "D",
      timeSignature: "4/4",
      barCount: 4,
      calculusAuthority: 0.75,
    });

    const mockCtx = new MockAudioContext();
    const engine = new MPNPlaybackEngine({
      createContext: () => mockCtx as unknown as AudioContext,
    });
    engine.loadScore(score);

    // Solo single actor bar 0
    engine.auditionMeasure(0, score.staves[0].actorId);
    const soloOscCount = mockCtx.oscillators.length;
    expect(soloOscCount).toBeGreaterThan(0);

    // Reset oscillator recorder and audition full ensemble bar 0
    mockCtx.oscillators = [];
    engine.auditionMeasure(0);
    const ensembleOscCount = mockCtx.oscillators.length;
    expect(ensembleOscCount).toBeGreaterThan(soloOscCount);

    engine.dispose();
  });

  it("synthesizes distinct formant vocal graphs across Soprano/Bass, Operatic, Art Song, SATB Choir, and Recitative", () => {
    // Fach octave folding keeps every singer inside their comfortable tessitura
    const sopranoMidi = foldMidiToVocalFach(40, "soprano");
    const bassMidi = foldMidiToVocalFach(84, "bass");
    expect(sopranoMidi).toBeGreaterThanOrEqual(VOCAL_FACH_SPECS.soprano.minMidi);
    expect(sopranoMidi).toBeLessThanOrEqual(VOCAL_FACH_SPECS.soprano.maxMidi);
    expect(bassMidi).toBeGreaterThanOrEqual(VOCAL_FACH_SPECS.bass.minMidi);
    expect(bassMidi).toBeLessThanOrEqual(VOCAL_FACH_SPECS.bass.maxMidi);
    expect(sopranoMidi).toBeGreaterThan(bassMidi);

    // Spoken mode returns null (no formant singing oscillators)
    const ctxSpoken = new MockAudioContext();
    const busSpoken = buildAcousticBus(
      ctxSpoken as unknown as BaseAudioContext,
      0.4,
      0.8
    );
    ctxSpoken.oscillators = [];
    const spokenRes = triggerVocalSoloistVoice(
      ctxSpoken as unknown as BaseAudioContext,
      busSpoken,
      60,
      0.1,
      0.8,
      0.3,
      buildDefaultVocalProfileForMode("spoken", "baritone"),
      undefined,
      0,
      "legato"
    );
    expect(spokenRes).toBeNull();
    expect(ctxSpoken.oscillators.length).toBe(0);

    // Operatic Soprano engages singer's formant peaking filter and 3 formant bandpasses
    const ctxOpera = new MockAudioContext();
    const busOpera = buildAcousticBus(
      ctxOpera as unknown as BaseAudioContext,
      0.4,
      0.8
    );
    ctxOpera.oscillators = [];
    ctxOpera.filters = [];
    const operaProfile = {
      ...buildDefaultVocalProfileForMode("operatic", "soprano"),
      tuningCents: 18,
    };
    const operaRes = triggerVocalSoloistVoice(
      ctxOpera as unknown as BaseAudioContext,
      busOpera,
      60,
      0.1,
      0.9,
      0.32,
      operaProfile,
      undefined,
      0,
      "legato"
    );
    expect(operaRes?.voiceCount).toBe(1);
    expect(operaRes?.effectiveDetuneCents).toBe(18);
    expect(
      ctxOpera.filters.filter((f) => f.type === "bandpass").length
    ).toBeGreaterThanOrEqual(3);
    expect(ctxOpera.filters.some((f) => f.type === "peaking")).toBe(true);

    // SATB Chamber Choir layers 4 stereo-panned vocal parts (4 * 3 oscillators = 12)
    const ctxChoir = new MockAudioContext();
    const busChoir = buildAcousticBus(
      ctxChoir as unknown as BaseAudioContext,
      0.4,
      0.8
    );
    ctxChoir.oscillators = [];
    ctxChoir.panners = [];
    const choirRes = triggerVocalSoloistVoice(
      ctxChoir as unknown as BaseAudioContext,
      busChoir,
      60,
      0.1,
      1.0,
      0.3,
      buildDefaultVocalProfileForMode("chamber_choir", "alto"),
      undefined,
      0,
      "legato"
    );
    expect(choirRes?.voiceCount).toBe(4);
    expect(ctxChoir.oscillators.length).toBe(12);
    expect(ctxChoir.panners.length).toBe(4);
    expect(ctxChoir.panners[0].pan.value).toBeLessThan(
      ctxChoir.panners[3].pan.value
    );

    // Dramatic Recitative applies crisp initial pitch-inflection ramp
    const ctxRecit = new MockAudioContext();
    const busRecit = buildAcousticBus(
      ctxRecit as unknown as BaseAudioContext,
      0.4,
      0.8
    );
    ctxRecit.oscillators = [];
    triggerVocalSoloistVoice(
      ctxRecit as unknown as BaseAudioContext,
      busRecit,
      55,
      0.1,
      0.5,
      0.3,
      buildDefaultVocalProfileForMode("dramatic_recitative", "baritone"),
      undefined,
      0,
      "marcato"
    );
    expect(
      ctxRecit.oscillators.some((o) =>
        o.frequency.calls.some(
          (c) => c.method === "exponentialRampToValueAtTime"
        )
      )
    ).toBe(true);

    // MPNPlaybackEngine.auditionVocalSoloist schedules a 3-note vocal phrase cleanly
    const mockAudCtx = new MockAudioContext();
    const engine = new MPNPlaybackEngine({
      createContext: () => mockAudCtx as unknown as AudioContext,
    });
    const audSummary = engine.auditionVocalSoloist(operaProfile);
    expect(audSummary?.mode).toBe("operatic");
    expect(mockAudCtx.oscillators.length).toBe(9); // 3 notes * 3 oscillators (primary, warm, vibrato LFO)
    engine.dispose();
  });

  it("supports barline-quantized live score hot-swap, immediate Thom Scansion swaps, and RSI acoustic depth EQ", () => {
    vi.useFakeTimers();
    try {
      const preset = SCENARIO_PRESETS[0];
      const baseScore = generateOrchestratedScore({
        title: "Base Act",
        psychometrics: preset.psychometrics,
        styleId: preset.styleId,
        actors: preset.actors,
        keyRoot: "D",
        timeSignature: "4/4",
        barCount: 8,
      });
      const perturbedScore = generateOrchestratedScore({
        title: "Perturbed Act",
        psychometrics: {
          trauma: 0.92,
          entropy: 0.85,
          stability: 0.14,
          rsi: { real: 0.65, symbolic: 0.2, imaginary: 0.15 },
          disc: { D: 0.72, I: 0.4, S: 0.3, C: 0.6 },
        },
        styleId: preset.styleId,
        actors: preset.actors,
        keyRoot: "Eb",
        timeSignature: "4/4",
        barCount: 8,
        forcedScansionMeasures: [1],
      });

      const mockCtx = new MockAudioContext();
      const engine = new MPNPlaybackEngine({
        createContext: () => mockCtx as unknown as AudioContext,
      });
      engine.loadScore(baseScore);
      engine.play();

      // Queue a barline-quantized update while playing
      const queued = engine.updateScoreAtNextBar(perturbedScore);
      expect(queued.appliedImmediately).toBe(false);
      expect(engine.hasPendingBarlineUpdate()).toBe(true);
      expect(engine.getCurrentScore()?.title).toBe("Base Act");

      // Advance timers across the first barline (~3.5s at default tempo)
      vi.advanceTimersByTime(4500);
      expect(engine.hasPendingBarlineUpdate()).toBe(false);
      expect(engine.getCurrentScore()?.title).toBe("Perturbed Act");

      // Immediate Thom Cusp Scansion Cut swaps without waiting for next barline
      const immediate = engine.updateScoreAtNextBar(baseScore, {
        immediateScansion: true,
      });
      expect(immediate.appliedImmediately).toBe(true);
      expect(engine.getCurrentScore()?.title).toBe("Base Act");
      engine.dispose();
    } finally {
      vi.useRealTimers();
    }

    // RSI acoustic depth: Symbolic adds 2800 Hz clarity peaking filter; Real adds 220 Hz proximity filter
    const symCtx = new MockAudioContext();
    const symBus = buildAcousticBus(symCtx as unknown as BaseAudioContext, 0.3, 0.8);
    symCtx.filters = [];
    triggerAcousticVoice(
      symCtx as unknown as BaseAudioContext,
      symBus,
      62,
      0.1,
      0.6,
      0.3,
      "strings",
      "legato",
      0,
      0.2,
      "violin",
      undefined,
      "Symbolic"
    );
    expect(
      symCtx.filters.some(
        (f) => f.type === "peaking" && Math.abs(f.frequency.value - 2800) < 1
      )
    ).toBe(true);

    const realCtx = new MockAudioContext();
    const realBus = buildAcousticBus(realCtx as unknown as BaseAudioContext, 0.3, 0.8);
    realCtx.filters = [];
    triggerAcousticVoice(
      realCtx as unknown as BaseAudioContext,
      realBus,
      62,
      0.1,
      0.6,
      0.3,
      "strings",
      "legato",
      0,
      0.2,
      "violin",
      undefined,
      "Real"
    );
    expect(
      realCtx.filters.some(
        (f) => f.type === "peaking" && Math.abs(f.frequency.value - 220) < 1
      )
    ).toBe(true);
  });

  it("normalizes quiet stereo PCM channels to concert RMS target and soft-limits loud peaks safely", () => {
    // Quiet 0.02 amplitude sine wave
    const n = 2048;
    const quietL = new Float32Array(n);
    const quietR = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const s = 0.02 * Math.sin((2 * Math.PI * 440 * i) / 44100);
      quietL[i] = s;
      quietR[i] = s;
    }
    const quietRes = normalizePcmChannels([quietL, quietR], 0.16);
    expect(quietRes.appliedGain).toBeGreaterThan(1);
    expect(quietRes.postPeak).toBeLessThanOrEqual(0.995);

    // Overdriven 2.0 amplitude signal must be safely soft-limited under ceiling
    const hotL = new Float32Array(n);
    const hotR = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const s = 2.0 * Math.sin((2 * Math.PI * 220 * i) / 44100);
      hotL[i] = s;
      hotR[i] = s;
    }
    const hotRes = normalizePcmChannels([hotL, hotR], 0.16);
    expect(hotRes.postPeak).toBeLessThanOrEqual(0.995);
    for (let i = 0; i < n; i++) {
      expect(Math.abs(hotL[i])).toBeLessThanOrEqual(1.0);
    }
  });

  it("configures distinct Concert Hall Acoustic Presets and updates live master EQ via setPracticumMastering", () => {
    const dryCtx = new MockAudioContext();
    const dryBus = buildAcousticBus(
      dryCtx as unknown as BaseAudioContext,
      0.4,
      0.85,
      {
        ...DEFAULT_PRACTICUM_CONFIG,
        hallPreset: "dry_studio",
      }
    );
    expect(dryBus.hallPreset).toBe("dry_studio");
    expect(dryBus.reverbTone.frequency.value).toBe(4200);

    const hallCtx = new MockAudioContext();
    const hallBus = buildAcousticBus(
      hallCtx as unknown as BaseAudioContext,
      0.4,
      0.85,
      {
        ...DEFAULT_PRACTICUM_CONFIG,
        hallPreset: "symphonic_hall",
      }
    );
    expect(hallBus.hallPreset).toBe("symphonic_hall");
    expect(hallBus.reverbTone.frequency.value).toBe(2450);

    // MPNPlaybackEngine.setPracticumMastering updates live bus EQ and hall preset cleanly
    const mockEngineCtx = new MockAudioContext();
    const engine = new MPNPlaybackEngine({
      createContext: () => mockEngineCtx as unknown as AudioContext,
    });
    const preset = SCENARIO_PRESETS[0];
    const score = generateOrchestratedScore({
      title: "Hall Switching Study",
      psychometrics: preset.psychometrics,
      styleId: preset.styleId,
      actors: preset.actors.slice(0, 2),
      keyRoot: "D",
      timeSignature: "4/4",
      barCount: 4,
    });
    engine.loadScore(score);
    engine.auditionMeasure(0);

    expect(() =>
      engine.setPracticumMastering({
        ...DEFAULT_PRACTICUM_CONFIG,
        hallPreset: "recital_salon",
        masterEq: {
          lowShelfDb: 2.5,
          midCarveHz: 1850,
          midCarveDb: -3.2,
          presenceShelfDb: 1.6,
          reverbTrim: 1.15,
          targetRms: 0.17,
        },
      })
    ).not.toThrow();

    // Verify live peaking mid-carve filter received the updated frequency & attenuation
    const midPeaking = mockEngineCtx.filters.find(
      (f) => f.type === "peaking" && Math.abs(f.frequency.value - 1850) < 2
    );
    expect(midPeaking).toBeDefined();
    expect(midPeaking!.gain.value).toBeCloseTo(-3.2, 1);

    engine.dispose();
  });

  it("computes envelope-following vocal sidechain carve points (0 dB in silence, deep carve during active speech)", () => {
    const sampleRate = 24000;
    const totalSamples = sampleRate * 2; // 2 seconds
    const voice = new Float32Array(totalSamples);
    // First 0.5s: pure silence; 0.6s..1.4s: strong speech burst; 1.5s..2.0s: silence
    for (let i = Math.floor(0.6 * sampleRate); i < Math.floor(1.4 * sampleRate); i++) {
      voice[i] = 0.45 * Math.sin((2 * Math.PI * 260 * i) / sampleRate);
    }

    const points = computeVoiceEnvelopeCarvePoints(voice, sampleRate, -4.2, 0.08);
    expect(points.length).toBeGreaterThan(10);

    const earlySilent = points.filter((p) => p.timeSec <= 0.35);
    const activeSpeech = points.filter(
      (p) => p.timeSec >= 0.7 && p.timeSec <= 1.25
    );
    const lateSilent = points.filter((p) => p.timeSec >= 1.65);

    expect(earlySilent.every((p) => p.gainDb === 0)).toBe(true);
    expect(Math.min(...activeSpeech.map((p) => p.gainDb))).toBeLessThan(-3.5);
    expect(Math.min(...activeSpeech.map((p) => p.gainDb))).toBeGreaterThanOrEqual(-4.2);
    // Exponential release (alpha=0.35 per 80 ms window) smoothly recovers back toward 0 dB
    expect(lateSilent[lateSilent.length - 1].gainDb).toBeGreaterThan(-0.35);
    expect(lateSilent[lateSilent.length - 1].gainDb).toBeLessThanOrEqual(0);
  });
});
