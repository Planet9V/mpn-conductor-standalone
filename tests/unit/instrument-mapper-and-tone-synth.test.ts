import { describe, expect, it, vi } from "vitest";
import {
  ALL_INSTRUMENT_PATCH_IDS,
  INSTRUMENT_TIMBRE_PRESETS,
  INSTRUMENT_TIMBRE_PRESET_LIST,
  TONE_INSTRUMENT_PATCH_MAP,
  buildDefaultTimbreConfig,
  isNeutralTimbreConfig,
  normalizeInstrumentId,
  resolveInstrumentSynthMapping,
  sanitizeActorTimbreConfig,
  type ResolvedInstrumentSynthMapping,
} from "@/lib/instrument-mapper";
import {
  INSTRUMENTS,
  SCENARIO_PRESETS,
  compileLyriaOrchestrationPrompt,
  generateOrchestratedScore,
  type ActorConfig,
  type ActorTimbreConfig,
} from "@/lib/psychometric-calculus";
import {
  MPNPlaybackEngine,
  buildAcousticBus,
  renderScoreToWavDataUrl,
  resolveInstrumentPatch,
  triggerAcousticVoice,
} from "@/lib/playback-engine";
import { ToneInstrumentSynthesizer } from "@/lib/tone-synthesizer";
import { renderScoreToNodeWav } from "@/lib/node-wav-renderer";
import { applyTimbrePickerSelectionToActors } from "@/components/TimbreInstrumentPicker";

function createMinimalMockAudioContext() {
  const filters: Array<{ type: string; frequency: { value: number }; Q: { value: number } }> = [];
  const waveShapers: Array<{ curve: Float32Array | null }> = [];
  const makeParam = (initial = 0) => ({
    value: initial,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
  });
  const ctx = {
    currentTime: 0,
    sampleRate: 24000,
    state: "running",
    destination: { connect: vi.fn() },
    resume: vi.fn(async () => undefined),
    close: vi.fn(async () => undefined),
    createGain: () => ({ gain: makeParam(1), connect: vi.fn() }),
    createOscillator: () => ({
      type: "sine",
      frequency: makeParam(440),
      detune: makeParam(0),
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    }),
    createBiquadFilter: () => {
      const node = {
        type: "lowpass",
        frequency: makeParam(1000),
        Q: makeParam(1),
        gain: makeParam(0),
        connect: vi.fn(),
      };
      filters.push(node);
      return node;
    },
    createStereoPanner: () => ({ pan: makeParam(0), connect: vi.fn() }),
    createConvolver: () => ({ buffer: null, connect: vi.fn() }),
    createDynamicsCompressor: () => ({
      threshold: makeParam(-10),
      knee: makeParam(18),
      ratio: makeParam(3.2),
      attack: makeParam(0.008),
      release: makeParam(0.18),
      connect: vi.fn(),
    }),
    createWaveShaper: () => {
      const node = { curve: null, oversample: "none", connect: vi.fn() };
      waveShapers.push(node);
      return node;
    },
    createBuffer: (channels: number, length: number) => ({
      numberOfChannels: channels,
      length,
      sampleRate: 24000,
      getChannelData: () => new Float32Array(length),
    }),
    createBufferSource: () => ({
      buffer: null,
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    }),
  };
  return { ctx: ctx as unknown as AudioContext, filters, waveShapers };
}

describe("Instrument Mapper & Tone.js Synthesizer Pipeline", () => {
  it("maps every one of the 23 canonical instruments 1:1 to a complete Tone.js patch spec", () => {
    expect(ALL_INSTRUMENT_PATCH_IDS).toHaveLength(23);
    expect(INSTRUMENTS).toHaveLength(23);

    for (const inst of INSTRUMENTS) {
      const patchId = normalizeInstrumentId(inst.id);
      expect(patchId).toBe(inst.id);
      const spec = TONE_INSTRUMENT_PATCH_MAP[patchId];
      expect(spec).toBeDefined();
      expect(spec.patchId).toBe(inst.id);
      expect(spec.filter.frequency).toBeGreaterThanOrEqual(400);
      expect(spec.envelope.attack).toBeGreaterThan(0);
      expect(spec.envelope.release).toBeGreaterThan(0);
    }
  });

  it("normalizes display names, engraving short names, aliases, and GM programs without collapsing to generic defaults", () => {
    expect(normalizeInstrumentId("Muted Jazz Trumpet")).toBe("muted_trumpet");
    expect(normalizeInstrumentId("M.Tpt.")).toBe("muted_trumpet");
    expect(normalizeInstrumentId("Harmon Trumpet")).toBe("muted_trumpet");
    expect(normalizeInstrumentId("Cathedral Pipe Organ")).toBe("pipe_organ");
    expect(normalizeInstrumentId("Jazz Brush & Ride Kit")).toBe("jazz_brush_kit");
    expect(normalizeInstrumentId("Upright Pizzicato Bass")).toBe("upright_bass_pizz");
    expect(normalizeInstrumentId("Ambient Electric Guitar")).toBe("ambient_electric_guitar");
    expect(normalizeInstrumentId("Analog Sub Bass & Synth Pad")).toBe("analog_synth");
    expect(normalizeInstrumentId("French Horn in F")).toBe("french_horn");
    expect(normalizeInstrumentId("Tenor Sax")).toBe("tenor_saxophone");
    expect(normalizeInstrumentId("Concert Harpsichord")).toBe("harpsichord");
    expect(normalizeInstrumentId(undefined, undefined, 42)).toBe("cello");
    expect(resolveInstrumentPatch("Concert Harpsichord", "keyboard")).toBe("harpsichord");
  });

  it("applies all 8 Wizard timbre presets cleanly while keeping natural_concert neutral identity", () => {
    expect(INSTRUMENT_TIMBRE_PRESET_LIST).toHaveLength(8);

    const neutralTimbre = buildDefaultTimbreConfig("natural_concert");
    expect(isNeutralTimbreConfig(neutralTimbre)).toBe(true);
    const neutralMapping = resolveInstrumentSynthMapping({
      instrumentId: "cello",
      timbre: neutralTimbre,
    });
    expect(neutralMapping.effectiveAudioMod).toBeUndefined();
    expect(neutralMapping.promptTimbreCue).toBe("Violoncello");

    const darkMapping = resolveInstrumentSynthMapping({
      instrumentId: "cello",
      timbre: buildDefaultTimbreConfig("dark_brooding"),
    });
    const brightMapping = resolveInstrumentSynthMapping({
      instrumentId: "cello",
      timbre: buildDefaultTimbreConfig("bright_crystalline"),
    });
    const analogMapping = resolveInstrumentSynthMapping({
      instrumentId: "cello",
      timbre: buildDefaultTimbreConfig("analog_saturated"),
    });
    const shimmerMapping = resolveInstrumentSynthMapping({
      instrumentId: "cello",
      timbre: buildDefaultTimbreConfig("ethereal_shimmer"),
    });

    expect(darkMapping.toneSpec.filter.frequency).toBeLessThan(
      neutralMapping.toneSpec.filter.frequency
    );
    expect(brightMapping.toneSpec.filter.frequency).toBeGreaterThan(
      neutralMapping.toneSpec.filter.frequency
    );
    expect(analogMapping.toneSpec.distortionAmount).toBeGreaterThan(0.2);
    expect(analogMapping.toneSpec.filter.Q).toBeGreaterThan(
      neutralMapping.toneSpec.filter.Q
    );
    expect(shimmerMapping.toneSpec.envelope.attack).toBeGreaterThan(
      neutralMapping.toneSpec.envelope.attack
    );
    expect(shimmerMapping.toneSpec.reverbSend).toBeGreaterThan(
      neutralMapping.toneSpec.reverbSend
    );

    // Every preset yields a distinct cache key and non-empty prompt cue
    const keys = new Set(
      Object.keys(INSTRUMENT_TIMBRE_PRESETS).map(
        (preset) =>
          resolveInstrumentSynthMapping({
            actorId: "actor-1",
            instrumentId: "violin",
            timbre: buildDefaultTimbreConfig(preset as ActorTimbreConfig["preset"]),
          }).cacheKey
      )
    );
    expect(keys.size).toBe(8);
  });

  it("sanitizes and clamps out-of-range timbre settings safely", () => {
    const clean = sanitizeActorTimbreConfig({
      preset: "warm_velvet",
      brightness: 9.5,
      resonance: -2,
      attackScale: 10,
      detuneCents: -99,
    });
    expect(clean.preset).toBe("warm_velvet");
    expect(clean.brightness).toBe(1);
    expect(clean.resonance).toBe(0);
    expect(clean.attackScale).toBe(2.2);
    expect(clean.detuneCents).toBe(-25);
  });

  it("propagates Wizard instrument and timbre selections through generateOrchestratedScore into the Tone.js synthesizer", () => {
    const basePreset = SCENARIO_PRESETS[0];
    const wizardActors: ActorConfig[] = [
      {
        ...basePreset.actors[0],
        instrumentId: "harpsichord",
        timbre: {
          preset: "baroque_period",
          brightness: 0.85,
          resonance: 0.72,
          attackScale: 0.65,
          detuneCents: -4,
        },
      },
      {
        ...basePreset.actors[1],
        instrumentId: "Muted Jazz Trumpet",
        timbre: {
          preset: "analog_saturated",
          brightness: 0.35,
          resonance: 0.8,
          attackScale: 1.15,
          detuneCents: 6,
        },
      },
    ];

    const score = generateOrchestratedScore({
      title: "Wizard Timbre Flow Verification",
      psychometrics: basePreset.psychometrics,
      styleId: "baroque_chamber",
      actors: wizardActors,
      barCount: 4,
    });

    // Normalized instrument lookup & timbre propagation on ActorStave
    expect(score.staves[0].instrument.id).toBe("harpsichord");
    expect(score.staves[0].timbre?.preset).toBe("baroque_period");
    expect(score.staves[1].instrument.id).toBe("muted_trumpet");
    expect(score.staves[1].timbre?.preset).toBe("analog_saturated");

    // Lyria orchestration prompt also receives the timbre cues
    const lyriaPrompt = compileLyriaOrchestrationPrompt(score);
    expect(lyriaPrompt).toContain("Harpsichord");
    expect(lyriaPrompt).toContain("Baroque");
    expect(lyriaPrompt).toContain("analog resonant saturation");

    // Spy ToneInstrumentSynthesizer to assert exact ResolvedInstrumentSynthMapping handoff
    const triggeredMappings: ResolvedInstrumentSynthMapping[] = [];
    const fakeToneSynth = {
      ensureInitialized: vi.fn(() => true),
      ensureStarted: vi.fn(async () => true),
      isContextRunning: vi.fn(() => true),
      getCurrentTime: vi.fn(() => 0.5),
      getRawAudioContext: vi.fn(() => null),
      getAnalyserNode: vi.fn(() => null),
      setMasterVolume: vi.fn(),
      setStyleReverbWet: vi.fn(),
      setPracticumMastering: vi.fn(),
      setSpeechPresence: vi.fn(),
      syncActorMapping: vi.fn(),
      triggerNote: vi.fn((mapping: ResolvedInstrumentSynthMapping) => {
        triggeredMappings.push(mapping);
        return true;
      }),
      auditionMotif: vi.fn((mapping: ResolvedInstrumentSynthMapping) => {
        triggeredMappings.push(mapping);
        return true;
      }),
      releaseAll: vi.fn(),
      dispose: vi.fn(),
    } as unknown as ToneInstrumentSynthesizer;

    const engine = new MPNPlaybackEngine({
      useToneJs: true,
      toneSynthesizer: fakeToneSynth,
    });
    expect(engine.getActiveSynthesizerBackend()).toBe("tonejs");

    engine.loadScore(score);
    engine.auditionMeasure(0);

    expect(triggeredMappings.length).toBeGreaterThan(0);
    const harpsiCall = triggeredMappings.find((m) => m.patchId === "harpsichord");
    const mutedTptCall = triggeredMappings.find((m) => m.patchId === "muted_trumpet");

    expect(harpsiCall).toBeDefined();
    expect(harpsiCall!.toneSpec.synthType).toBe("fmsynth");
    expect(harpsiCall!.timbre.preset).toBe("baroque_period");
    expect(harpsiCall!.timbre.brightness).toBe(0.85);

    expect(mutedTptCall).toBeDefined();
    expect(mutedTptCall!.toneSpec.synthType).toBe("fmsynth");
    expect(mutedTptCall!.timbre.preset).toBe("analog_saturated");
    expect(mutedTptCall!.toneSpec.distortionAmount).toBeGreaterThanOrEqual(0.24);

    // Direct Wizard Step 2 "Audition" motif call also reaches Tone.js with exact timbre
    const auditioned = engine.auditionInstrumentTimbre(
      "ambient_electric_guitar",
      "strings",
      buildDefaultTimbreConfig("ethereal_shimmer"),
      "nordic_post_rock"
    );
    expect(auditioned.patchId).toBe("ambient_electric_guitar");
    expect(auditioned.toneSpec.synthType).toBe("polysynth");
    expect(auditioned.timbre.preset).toBe("ethereal_shimmer");
    expect(fakeToneSynth.auditionMotif).toHaveBeenCalledTimes(1);

    engine.dispose();
  });

  it("wires TimbreInstrumentPicker state updates cleanly into auditionMappedInstrument and Tone.js synthesis", () => {
    const basePreset = SCENARIO_PRESETS[0];
    const originalActors: ActorConfig[] = basePreset.actors.slice(0, 2).map((actor) => ({
      ...actor,
    }));
    const targetId = originalActors[0].id;
    const untouchedId = originalActors[1].id;
    const originalUntouchedInstrument = originalActors[1].instrumentId;

    const updatedActors = applyTimbrePickerSelectionToActors(originalActors, targetId, {
      instrumentId: "Muted Jazz Trumpet",
      timbre: {
        preset: "analog_saturated",
        brightness: 1.8, // intentionally out-of-range to verify clamping
        resonance: -0.5,
        attackScale: 1.25,
        detuneCents: 40,
      },
    });

    // Only the targeted actor is updated, alias is normalized, and timbre is clamped
    expect(updatedActors[0].instrumentId).toBe("muted_trumpet");
    expect(updatedActors[0].timbre).toEqual({
      preset: "analog_saturated",
      brightness: 1,
      resonance: 0,
      attackScale: 1.25,
      detuneCents: 25,
    });
    expect(updatedActors[1].id).toBe(untouchedId);
    expect(updatedActors[1].instrumentId).toBe(originalUntouchedInstrument);

    // Picker resolves mapping and forwards directly via MPNPlaybackEngine.auditionMappedInstrument
    const resolvedFromPicker = resolveInstrumentSynthMapping({
      actorId: updatedActors[0].id,
      instrumentId: updatedActors[0].instrumentId,
      timbre: updatedActors[0].timbre,
      styleId: "jazz_noir",
    });

    const auditionSpy = vi.fn(() => true);
    const syncSpy = vi.fn();
    const fakeToneSynth = {
      ensureInitialized: vi.fn(() => true),
      ensureStarted: vi.fn(async () => true),
      isContextRunning: vi.fn(() => true),
      getCurrentTime: vi.fn(() => 1.0),
      getRawAudioContext: vi.fn(() => null),
      getAnalyserNode: vi.fn(() => null),
      setMasterVolume: vi.fn(),
      setStyleReverbWet: vi.fn(),
      setPracticumMastering: vi.fn(),
      setSpeechPresence: vi.fn(),
      syncActorMapping: syncSpy,
      triggerNote: vi.fn(() => true),
      auditionMotif: auditionSpy,
      releaseAll: vi.fn(),
      dispose: vi.fn(),
    } as unknown as ToneInstrumentSynthesizer;

    const engine = new MPNPlaybackEngine({
      useToneJs: true,
      toneSynthesizer: fakeToneSynth,
    });
    engine.syncActorTimbreMapping(resolvedFromPicker);
    expect(syncSpy).toHaveBeenCalledTimes(1);
    expect(syncSpy).toHaveBeenCalledWith(resolvedFromPicker);
    expect(resolvedFromPicker.actorId).toBe(targetId);

    const returnedMapping = engine.auditionMappedInstrument(resolvedFromPicker);
    expect(returnedMapping).toBe(resolvedFromPicker);
    expect(auditionSpy).toHaveBeenCalledTimes(1);
    expect(auditionSpy).toHaveBeenCalledWith(resolvedFromPicker, [69, 73, 76]);

    // Generating a score from updatedActors preserves picker state end-to-end
    const score = generateOrchestratedScore({
      title: "Picker-to-Tone Pipeline",
      psychometrics: basePreset.psychometrics,
      styleId: "jazz_noir",
      actors: updatedActors,
      barCount: 2,
    });
    expect(score.staves[0].instrument.id).toBe("muted_trumpet");
    expect(score.staves[0].timbre?.preset).toBe("analog_saturated");

    engine.dispose();
  });

  it("awaits suspended Tone.js AudioContext resume before scheduling measure 0 in MPNPlaybackEngine.play()", async () => {
    const basePreset = SCENARIO_PRESETS[0];
    const actors = applyTimbrePickerSelectionToActors(
      basePreset.actors.slice(0, 1),
      basePreset.actors[0].id,
      {
        instrumentId: "pipe_organ",
        timbre: buildDefaultTimbreConfig("bright_crystalline"),
      }
    );
    const score = generateOrchestratedScore({
      title: "Suspended Resume Playback Test",
      psychometrics: basePreset.psychometrics,
      styleId: "baroque_chamber",
      actors,
      barCount: 2,
    });

    let running = false;
    let resolveStart!: (ok: boolean) => void;
    const startPromise = new Promise<boolean>((resolve) => {
      resolveStart = resolve;
    });
    const triggered: ResolvedInstrumentSynthMapping[] = [];

    const fakeToneSynth = {
      ensureInitialized: vi.fn(() => true),
      ensureStarted: vi.fn(() => startPromise),
      isContextRunning: vi.fn(() => running),
      getCurrentTime: vi.fn(() => (running ? 0.25 : 0)),
      getRawAudioContext: vi.fn(() => null),
      getAnalyserNode: vi.fn(() => null),
      setMasterVolume: vi.fn(),
      setStyleReverbWet: vi.fn(),
      setPracticumMastering: vi.fn(),
      setSpeechPresence: vi.fn(),
      syncActorMapping: vi.fn(),
      triggerNote: vi.fn((mapping: ResolvedInstrumentSynthMapping) => {
        triggered.push(mapping);
        return true;
      }),
      auditionMotif: vi.fn(() => true),
      releaseAll: vi.fn(),
      dispose: vi.fn(),
    } as unknown as ToneInstrumentSynthesizer;

    const engine = new MPNPlaybackEngine({
      useToneJs: true,
      toneSynthesizer: fakeToneSynth,
    });
    engine.loadScore(score);
    engine.play();

    // Before AudioContext finishes resuming, measure 0 must not be prematurely dropped
    expect(fakeToneSynth.ensureStarted).toHaveBeenCalledTimes(1);
    expect(triggered).toHaveLength(0);

    running = true;
    resolveStart(true);
    await startPromise;
    await Promise.resolve();

    // Once resumed, measure 0 schedules onto Tone.js with the exact picker instrument & timbre
    expect(triggered.length).toBeGreaterThan(0);
    expect(triggered[0].patchId).toBe("pipe_organ");
    expect(triggered[0].timbre.preset).toBe("bright_crystalline");

    engine.stop();
    engine.dispose();
  });

  it("modulates Web Audio fallback DSP filter & WaveShaper and Node WAV output when Wizard timbre is customized", () => {
    const mockDark = createMinimalMockAudioContext();
    const busDark = buildAcousticBus(mockDark.ctx, 0.3, 0.85);
    triggerAcousticVoice(
      mockDark.ctx,
      busDark,
      60,
      0,
      0.5,
      0.35,
      "strings",
      "legato",
      0,
      0.3,
      "violin",
      undefined,
      undefined,
      buildDefaultTimbreConfig("dark_brooding")
    );

    const mockBright = createMinimalMockAudioContext();
    const busBright = buildAcousticBus(mockBright.ctx, 0.3, 0.85);
    triggerAcousticVoice(
      mockBright.ctx,
      busBright,
      60,
      0,
      0.5,
      0.35,
      "strings",
      "legato",
      0,
      0.3,
      "violin",
      undefined,
      undefined,
      buildDefaultTimbreConfig("analog_saturated")
    );

    const darkLp = mockDark.filters.filter((f) => f.type === "lowpass").at(-1)!;
    const brightLp = mockBright.filters.filter((f) => f.type === "lowpass").at(-1)!;
    expect(darkLp.frequency.value).toBeLessThan(brightLp.frequency.value);
    expect(mockBright.waveShapers.length).toBeGreaterThan(0);

    // Verify Node WAV renderer handles custom timbre cleanly without NaN
    const basePreset = SCENARIO_PRESETS[0];
    const score = generateOrchestratedScore({
      title: "Node Timbre Render Test",
      psychometrics: basePreset.psychometrics,
      styleId: "chamber_romantic",
      actors: basePreset.actors.slice(0, 2).map((a, idx) => ({
        ...a,
        timbre: buildDefaultTimbreConfig(idx === 0 ? "warm_velvet" : "bright_crystalline"),
      })),
      barCount: 4,
    });
    const rendered = renderScoreToNodeWav(score, { sampleRate: 12000, maxBars: 4 });
    expect(rendered.wavBytes.byteLength).toBeGreaterThan(44);
    expect(Number.isFinite(rendered.left[100])).toBe(true);
  });

  it("routes Exact Score WAV audio generation through Tone.Offline with Wizard picker timbres intact", async () => {
    const basePreset = SCENARIO_PRESETS[0];
    const actors = applyTimbrePickerSelectionToActors(
      basePreset.actors.slice(0, 2),
      basePreset.actors[0].id,
      {
        instrumentId: "harpsichord",
        timbre: {
          preset: "baroque_period",
          brightness: 0.85,
          resonance: 0.65,
          attackScale: 0.7,
          detuneCents: -3,
        },
      }
    );
    const score = generateOrchestratedScore({
      title: "Tone.Offline WAV Pipeline Test",
      psychometrics: basePreset.psychometrics,
      styleId: "baroque_chamber",
      actors,
      barCount: 2,
    });

    const sampleCount = 2400;
    const left = new Float32Array(sampleCount);
    const right = new Float32Array(sampleCount);
    for (let i = 0; i < sampleCount; i++) {
      left[i] = Math.sin((2 * Math.PI * 440 * i) / 24000) * 0.35;
      right[i] = Math.sin((2 * Math.PI * 440 * i) / 24000) * 0.35;
    }
    const fakeToneAudioBuffer = {
      numberOfChannels: 2,
      length: sampleCount,
      sampleRate: 24000,
      duration: sampleCount / 24000,
      getChannelData: (ch: number) => (ch === 0 ? left : right),
    } as unknown as AudioBuffer;

    const toneOfflineSpy = vi.fn(async (passedScore) => {
      expect(passedScore.staves[0].instrument.id).toBe("harpsichord");
      expect(passedScore.staves[0].timbre?.preset).toBe("baroque_period");
      expect(passedScore.staves[0].timbre?.brightness).toBe(0.85);
      return fakeToneAudioBuffer;
    });

    const wav = await renderScoreToWavDataUrl(score, {
      sampleRate: 24000,
      useToneOffline: true,
      toneOfflineRenderer: toneOfflineSpy,
    });

    expect(toneOfflineSpy).toHaveBeenCalledTimes(1);
    expect(wav.synthesizerBackend).toBe("tonejs");
    expect(wav.mimeType).toBe("audio/wav");
    expect(wav.audioDataUrl.startsWith("data:audio/wav;base64,")).toBe(true);
    expect(wav.byteLength).toBe(44 + sampleCount * 2 * 2);
  });
});
