import { type GeneratedScore } from "./psychometric-calculus";
import { HALL_ACOUSTIC_SPECS } from "./practicum-musicality";
import { computeSwungBeatTime } from "./playback-engine";
import { resolveInstrumentSynthMapping } from "./instrument-mapper";

export interface NodeWavRenderResult {
  wavBytes: Uint8Array;
  base64: string;
  audioDataUrl: string;
  sampleRate: number;
  durationSec: number;
  channels: number;
  left: Float32Array;
  right: Float32Array;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function midiToHz(midi: number, detuneCents = 0): number {
  return 440 * Math.pow(2, (midi - 69) / 12) * Math.pow(2, detuneCents / 1200);
}

// Fast deterministic PRNG for acoustic noise transients & brush kit synthesis
function nextNoise(state: { s: number }): number {
  state.s = (state.s * 1664525 + 1013904223) >>> 0;
  return (state.s / 0xffffffff) * 2 - 1;
}

/**
 * Pure-TypeScript 24 kHz 16-bit Stereo Physical & Analog Acoustic Synthesizer.
 *
 * Uses Karplus-Strong waveguide synthesis for plucked strings (upright pizzicato bass,
 * acoustic folk guitar, concert harp, harpsichord, ambient electric guitar), an inharmonic
 * 6-partial felt-hammer model for concert grand piano, band-limited additive harmonic &
 * breath/bow-noise synthesis for woodwinds, brass, bowed strings, and pipe organ, a
 * resonant 4-pole ladder filter model for nocturnal analog synth, and an early-reflection
 * + Schroeder comb/allpass stereo room reverberator scaled by genre hallPreset & reverbWet.
 */
export function renderScoreToNodeWav(
  score: GeneratedScore,
  options?: { sampleRate?: number; maxBars?: number }
): NodeWavRenderResult {
  const sampleRate = options?.sampleRate ?? 24000;
  const barsToRender = Math.min(
    score.barCount,
    Math.max(4, options?.maxBars ?? score.barCount)
  );
  const beatSec = 60 / Math.max(30, score.tempo);
  const styleWet = clamp(score.style?.reverbWet ?? 0.34, 0.12, 0.78);
  const hallSpec =
    HALL_ACOUSTIC_SPECS[score.style?.hallPreset ?? "chamber_opera"] ??
    HALL_ACOUSTIC_SPECS.chamber_opera;
  const swingRatio = score.style?.swingRatio ?? 0;

  // Uniform 0.95s post-score tail window captures early-to-mid room decay cleanly
  const tailSec = 0.95;
  const totalSec = barsToRender * score.beatsPerMeasure * beatSec + tailSec;
  const frameCount = Math.max(sampleRate, Math.ceil(totalSec * sampleRate));

  const dryL = new Float32Array(frameCount);
  const dryR = new Float32Array(frameCount);

  const staves = score.staves;
  const panStep = staves.length > 1 ? 1.05 / (staves.length - 1) : 0;
  const noiseRng = { s: 42198765 };

  staves.forEach((stave, sIdx) => {
    const pan = staves.length > 1 ? -0.52 + sIdx * panStep : 0;
    const baseGain = clamp(
      0.54 / Math.sqrt(Math.max(1, staves.length)),
      0.2,
      0.42
    );
    for (const measure of stave.measures) {
      if (measure.measureIndex >= barsToRender) continue;
      const mStartBeat = measure.measureIndex * score.beatsPerMeasure;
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
        reverbWet: styleWet,
      });
      const patchId = mapping.patchId;
      const audioMod = mapping.effectiveAudioMod;

      for (const note of measure.notes) {
        const swungBeat = computeSwungBeatTime(note.startBeat, swingRatio);
        // Subtle deterministic human micro-timing (+/- 6ms) for organic pocket
        const microTimingSec =
          patchId === "jazz_brush_kit" || swingRatio > 0.1
            ? nextNoise(noiseRng) * 0.005
            : nextNoise(noiseRng) * 0.0025;
        const startSec = Math.max(
          0.01,
          (mStartBeat + swungBeat) * beatSec +
            0.025 +
            microTimingSec +
            Math.max(0, (audioMod?.rubatoOffsetMs ?? 0) / 1000)
        );
        const artScale =
          note.articulation === "staccato"
            ? 0.44
            : note.articulation === "pizzicato"
            ? 0.54
            : note.articulation === "marcato"
            ? 0.72
            : 0.88;
        const durSec = Math.max(0.08, note.durationBeats * beatSec * artScale);
        const velGain =
          baseGain *
          clamp(note.velocity / 100, 0.28, 1.18) *
          (audioMod?.presenceGainScale ?? 1);
        const effPan = clamp(pan + (audioMod?.panBias ?? 0), -0.92, 0.92);
        const gainL = velGain * Math.cos(((effPan + 1) * Math.PI) / 4);
        const gainR = velGain * Math.sin(((effPan + 1) * Math.PI) / 4);
        const baseHz = midiToHz(note.midi, audioMod?.detuneCents ?? 0);

        synthesizePatchIntoStereo(
          dryL,
          dryR,
          sampleRate,
          patchId,
          note.midi,
          baseHz,
          startSec,
          durSec,
          gainL,
          gainR,
          audioMod?.filterCutoffScale ?? 1,
          audioMod?.vibratoRateHz ?? 5.1,
          audioMod?.vibratoDepthCents ?? 8,
          beatSec,
          noiseRng
        );

        // Layer warm choral/solo vocal formants when singing is active
        if (stave.vocalProfile && stave.vocalProfile.mode !== "spoken") {
          synthesizeVocalFormantIntoStereo(
            dryL,
            dryR,
            sampleRate,
            baseHz,
            startSec,
            durSec,
            gainL * 0.85,
            gainR * 0.85,
            stave.vocalProfile.mode === "chamber_choir",
            noiseRng
          );
        }
      }
    }
  });

  // Stereo Early Reflections + 6-Comb FDN + Allpass Diffused Room Reverberator
  const effectiveDecaySec =
    score.style?.hallPreset === "dry_studio"
      ? 1.45
      : score.style?.hallPreset === "recital_salon"
      ? 2.65
      : score.style?.hallPreset === "chamber_opera"
      ? 3.15
      : score.style?.hallPreset === "symphonic_hall"
      ? 4.25
      : 6.4; // cathedral_vault

  const wetGain = clamp(
    styleWet * hallSpec.wetScale * 1.52 +
      (score.style?.hallPreset === "dry_studio" ? 0.2 : 0) +
      (score.style?.hallPreset === "recital_salon" ? 0.38 : 0) +
      (score.style?.hallPreset === "chamber_opera" ? 0.28 : 0) +
      (score.style?.hallPreset === "symphonic_hall" ? 0.34 : 0) +
      (score.style?.hallPreset === "cathedral_vault" ? 0.56 : 0),
    0.3,
    1.62
  );
  const dryMix = clamp(1 - styleWet * 0.22, 0.52, 1.0);
  const outL = new Float32Array(frameCount);
  const outR = new Float32Array(frameCount);

  const roomScale = clamp(effectiveDecaySec / 1.85, 0.85, 1.9);
  const combDelaysL = [
    Math.round(0.0297 * roomScale * sampleRate),
    Math.round(0.0371 * roomScale * sampleRate),
    Math.round(0.0419 * roomScale * sampleRate),
    Math.round(0.0467 * roomScale * sampleRate),
    Math.round(0.0541 * roomScale * sampleRate),
    Math.round(0.0613 * roomScale * sampleRate),
  ];
  const combDelaysR = [
    Math.round(0.0313 * roomScale * sampleRate),
    Math.round(0.0389 * roomScale * sampleRate),
    Math.round(0.0437 * roomScale * sampleRate),
    Math.round(0.0487 * roomScale * sampleRate),
    Math.round(0.0563 * roomScale * sampleRate),
    Math.round(0.0637 * roomScale * sampleRate),
  ];
  const avgDelaySec = 0.046 * roomScale;
  const feedbackBase = clamp(
    Math.pow(0.001, avgDelaySec / Math.max(0.75, effectiveDecaySec)),
    0.76,
    0.978
  );
  // Natural acoustic room HF air absorption (preserves warm mid/low tail decay)
  const dampAlpha = clamp(
    hallSpec.reverbLowpassHz / (sampleRate * 0.22),
    0.62,
    0.92
  );

  const combsL = combDelaysL.map((len) => ({
    buf: new Float32Array(len),
    idx: 0,
    lp: 0,
    fb: feedbackBase,
  }));
  const combsR = combDelaysR.map((len) => ({
    buf: new Float32Array(len),
    idx: 0,
    lp: 0,
    fb: feedbackBase,
  }));

  // 2 stereo Schroeder allpass diffusers for lush, metallic-free acoustic tail
  const ap1L = { buf: new Float32Array(Math.round(0.0051 * sampleRate)), idx: 0 };
  const ap2L = { buf: new Float32Array(Math.round(0.0017 * sampleRate)), idx: 0 };
  const ap1R = { buf: new Float32Array(Math.round(0.0055 * sampleRate)), idx: 0 };
  const ap2R = { buf: new Float32Array(Math.round(0.0019 * sampleRate)), idx: 0 };

  // Early reflections taps (intimate wood club / concert hall / cathedral pre-delay cues)
  const preDelay =
    score.style?.hallPreset === "cathedral_vault"
      ? Math.round(0.038 * sampleRate)
      : score.style?.hallPreset === "symphonic_hall"
      ? Math.round(0.022 * sampleRate)
      : Math.round(0.011 * sampleRate);
  const er1 = preDelay + Math.round(0.013 * roomScale * sampleRate);
  const er2 = preDelay + Math.round(0.024 * roomScale * sampleRate);
  const er3 = preDelay + Math.round(0.037 * roomScale * sampleRate);

  for (let i = 0; i < frameCount; i++) {
    const inL = dryL[i];
    const inR = dryR[i];
    const monoIn = (inL + inR) * 0.5;

    // Early reflections
    const earlyL =
      (i >= er1 ? dryR[i - er1] * 0.28 : 0) +
      (i >= er2 ? dryL[i - er2] * 0.2 : 0) +
      (i >= er3 ? dryR[i - er3] * 0.14 : 0);
    const earlyR =
      (i >= er1 ? dryL[i - er1] * 0.28 : 0) +
      (i >= er2 ? dryR[i - er2] * 0.2 : 0) +
      (i >= er3 ? dryL[i - er3] * 0.14 : 0);

    let revL = 0;
    let revR = 0;
    for (let c = 0; c < combsL.length; c++) {
      const cm = combsL[c];
      const delayed = cm.buf[cm.idx];
      cm.lp = cm.lp + dampAlpha * (delayed - cm.lp);
      const damped = delayed * 0.62 + cm.lp * 0.38;
      cm.buf[cm.idx] = monoIn * 0.86 + inL * 0.26 + damped * cm.fb;
      cm.idx = (cm.idx + 1) % cm.buf.length;
      revL += delayed;
    }
    for (let c = 0; c < combsR.length; c++) {
      const cm = combsR[c];
      const delayed = cm.buf[cm.idx];
      cm.lp = cm.lp + dampAlpha * (delayed - cm.lp);
      const damped = delayed * 0.62 + cm.lp * 0.38;
      cm.buf[cm.idx] = monoIn * 0.86 + inR * 0.26 + damped * cm.fb;
      cm.idx = (cm.idx + 1) % cm.buf.length;
      revR += delayed;
    }
    revL *= 0.26;
    revR *= 0.26;

    // Allpass diffusion stage L
    const ap1OutL = ap1L.buf[ap1L.idx] - 0.5 * revL;
    ap1L.buf[ap1L.idx] = revL + 0.5 * ap1OutL;
    ap1L.idx = (ap1L.idx + 1) % ap1L.buf.length;
    const ap2OutL = ap2L.buf[ap2L.idx] - 0.5 * ap1OutL;
    ap2L.buf[ap2L.idx] = ap1OutL + 0.5 * ap2OutL;
    ap2L.idx = (ap2L.idx + 1) % ap2L.buf.length;

    // Allpass diffusion stage R
    const ap1OutR = ap1R.buf[ap1R.idx] - 0.5 * revR;
    ap1R.buf[ap1R.idx] = revR + 0.5 * ap1OutR;
    ap1R.idx = (ap1R.idx + 1) % ap1R.buf.length;
    const ap2OutR = ap2R.buf[ap2R.idx] - 0.5 * ap1OutR;
    ap2R.buf[ap2R.idx] = ap1OutR + 0.5 * ap2OutR;
    ap2R.idx = (ap2R.idx + 1) % ap2R.buf.length;

    outL[i] = inL * dryMix + (ap2OutL + earlyL * 0.52) * wetGain;
    outR[i] = inR * dryMix + (ap2OutR + earlyR * 0.52) * wetGain;
  }

  // Mastering acoustic clarity stage: 68 Hz sub-tightening highpass, gentle 230 Hz mud trim,
  // silky 2.5 kHz studio presence bell, and natural 7.2 kHz ribbon air ceiling
  let hpInL = 0, hpOutL = 0, hpInR = 0, hpOutR = 0;
  let mudLpL = 0, mudLpR = 0;
  let presLpL = 0, presLpR = 0;
  let airLpL = 0, airLpR = 0;
  const hpCoeff = Math.exp((-2 * Math.PI * 68) / sampleRate);
  const mudAlpha = 1 - Math.exp((-2 * Math.PI * 235) / sampleRate);
  const presAlpha = 1 - Math.exp((-2 * Math.PI * 2150) / sampleRate);
  const airAlpha = 1 - Math.exp((-2 * Math.PI * 7200) / sampleRate);
  for (let i = 0; i < frameCount; i++) {
    const xL = outL[i];
    const xR = outR[i];
    hpOutL = hpCoeff * (hpOutL + xL - hpInL);
    hpInL = xL;
    hpOutR = hpCoeff * (hpOutR + xR - hpInR);
    hpInR = xR;

    // Gentle low-mid de-muddying so spectral centroid stays open and articulated (1000–1600 Hz)
    mudLpL += mudAlpha * (hpOutL - mudLpL);
    mudLpR += mudAlpha * (hpOutR - mudLpR);
    const cleanL = hpOutL - mudLpL * 0.26;
    const cleanR = hpOutR - mudLpR * 0.26;

    // Silky studio presence band (2.15–7.2 kHz) without harsh ultrasonic fizz
    presLpL += presAlpha * (cleanL - presLpL);
    presLpR += presAlpha * (cleanR - presLpR);
    const hiL = cleanL - presLpL;
    const hiR = cleanR - presLpR;
    const brightL = cleanL + hiL * 0.34;
    const brightR = cleanR + hiR * 0.34;

    airLpL += airAlpha * (brightL - airLpL);
    airLpR += airAlpha * (brightR - airLpR);

    outL[i] = airLpL;
    outR[i] = airLpR;
  }

  // Concert RMS normalization + gentle transparent soft-limiter (no harsh odd-harmonic clipping)
  let sumSq = 0;
  let peak = 0;
  for (let i = 0; i < frameCount; i++) {
    const l = outL[i];
    const r = outR[i];
    sumSq += l * l + r * r;
    const a = Math.max(Math.abs(l), Math.abs(r));
    if (a > peak) peak = a;
  }
  const rms = Math.sqrt(sumSq / (frameCount * 2));
  const targetRms = 0.168;
  const gain = rms > 1e-5 ? clamp(targetRms / rms, 0.4, 5.2) : 1;
  for (let i = 0; i < frameCount; i++) {
    const gL = outL[i] * gain;
    const gR = outR[i] * gain;
    outL[i] = Math.tanh(gL * 0.88) * 1.04;
    outR[i] = Math.tanh(gR * 0.88) * 1.04;
  }

  const wavBytes = encodeStereoFloatToWav(outL, outR, sampleRate);
  const base64 = Buffer.from(wavBytes).toString("base64");

  return {
    wavBytes,
    base64,
    audioDataUrl: `data:audio/wav;base64,${base64}`,
    sampleRate,
    durationSec: Number((frameCount / sampleRate).toFixed(2)),
    channels: 2,
    left: outL,
    right: outR,
  };
}

// ============================================================================
// Physical Karplus-Strong Plucked String Engine
// (Upright Pizzicato Bass, Acoustic Guitar, Harp, Harpsichord, Ambient Guitar)
// ============================================================================

function synthesizeKarplusPluck(
  L: Float32Array,
  R: Float32Array,
  sr: number,
  patchId: string,
  baseHz: number,
  startIdx: number,
  durSec: number,
  gL: number,
  gR: number,
  beatSec: number,
  rng: { s: number }
): void {
  const isBass = patchId === "upright_bass_pizz";
  const isHarpsichord = patchId === "harpsichord";
  const isGuitar = patchId === "acoustic_guitar";
  const isAmbient = patchId === "ambient_electric_guitar";
  const isHarp = patchId === "harp";

  const clampedHz = clamp(baseHz, 34, 2400);
  const delayLen = Math.max(8, Math.round(sr / clampedHz));
  const ring = new Float32Array(delayLen);

  // Shape initial string excitation burst according to pluck mechanism
  let excLp = 0;
  const excAlpha = isBass
    ? 0.24 // warm fleshy finger pluck on gut/steel double-bass string
    : isHarp
    ? 0.38
    : isGuitar
    ? 0.56 // nylon/steel pick attack
    : isAmbient
    ? 0.48
    : 0.86; // bright harpsichord quill plectrum

  for (let i = 0; i < delayLen; i++) {
    const raw = nextNoise(rng);
    excLp += excAlpha * (raw - excLp);
    // Add fundamental sine warmth into initial excitation so low notes never sound clicky
    const sineWarm =
      Math.sin((2 * Math.PI * i) / delayLen) *
      (isBass ? 0.55 : isHarp ? 0.42 : isAmbient ? 0.35 : 0.2);
    ring[i] = excLp * 0.78 + sineWarm;
  }
  // Remove DC offset from excitation
  let mean = 0;
  for (let i = 0; i < delayLen; i++) mean += ring[i];
  mean /= delayLen;
  for (let i = 0; i < delayLen; i++) ring[i] -= mean;

  const extraTail = isAmbient
    ? 1.35
    : isHarp
    ? 0.95
    : isGuitar
    ? 0.65
    : isBass
    ? 0.48
    : 0.34;
  const totalSamples = Math.floor((durSec + extraTail) * sr);
  const sustainS = Math.floor(durSec * sr);

  // Waveguide loop damping (controls brightness decay and sustain length)
  const loopDecay = isBass
    ? 0.9935
    : isHarp
    ? 0.9968
    : isAmbient
    ? 0.9975
    : isGuitar
    ? 0.9952
    : 0.9932; // harpsichord
  const brightBlend = isBass
    ? 0.34 // heavily damped warm wood pluck
    : isHarp
    ? 0.52
    : isGuitar
    ? 0.58
    : isAmbient
    ? 0.66
    : 0.72; // warm Flemish wooden harpsichord treble

  // Optional 2x octave-coupler string for Harpsichord & Ambient Electric Shimmer
  const octDelay = Math.max(6, Math.round(delayLen / 2));
  const ringOct = isHarpsichord || isAmbient ? new Float32Array(octDelay) : null;
  if (ringOct) {
    for (let i = 0; i < octDelay; i++) {
      ringOct[i] = ring[i % delayLen] * (isHarpsichord ? 0.44 : 0.42);
    }
  }

  // Body resonator SVF state
  let bpBody = 0;
  let lpBody = 0;
  const bodyFreq = isBass ? 112 : isGuitar ? 215 : isHarp ? 310 : isHarpsichord ? 1650 : 1200;
  const bodyF = clamp((2 * Math.PI * bodyFreq) / sr, 0.015, 0.65);

  let idx = 0;
  let octIdx = 0;
  let prevSample = ring[delayLen - 1];
  let prevOct = ringOct ? ringOct[octDelay - 1] : 0;

  // Ambient electric guitar dotted-eighth stereo tape delay
  const delaySamplesL = isAmbient ? Math.round(beatSec * 0.75 * sr) : 0;
  const delaySamplesR = isAmbient ? Math.round(beatSec * 0.5 * sr) : 0;

  for (let i = 0; i < totalSamples; i++) {
    const pos = startIdx + i;
    if (pos >= L.length) break;
    const t = i / sr;

    const cur = ring[idx];
    const filtered = (cur * brightBlend + prevSample * (1 - brightBlend)) * loopDecay;
    prevSample = cur;
    ring[idx] = filtered;
    idx = (idx + 1) % delayLen;

    let sample = cur;

    if (ringOct) {
      const oc = ringOct[octIdx];
      const oFilt = (oc * 0.72 + prevOct * 0.28) * (isAmbient ? 0.996 : 0.991);
      prevOct = oc;
      ringOct[octIdx] = oFilt;
      octIdx = (octIdx + 1) % octDelay;
      if (isHarpsichord) {
        sample = sample * 0.76 + oc * 0.36;
      } else if (isAmbient) {
        // Shimmer octave blooms gently after attack
        const shimEnv = clamp(t / 0.28, 0, 1);
        sample = sample * 0.78 + oc * 0.34 * shimEnv;
      }
    }

    // Add crisp acoustic pick / quill / finger-snap transient on attack (first 16ms)
    if (t < 0.016) {
      const snapEnv = Math.exp(-t * 195);
      if (isBass) {
        const thump = Math.sin(2 * Math.PI * (82 + 44 * Math.exp(-t * 55)) * t) * Math.exp(-t * 44) * 0.42;
        const fingerSnap = nextNoise(rng) * snapEnv * 0.22;
        sample += thump + fingerSnap;
      } else if (isHarpsichord || isGuitar || isHarp) {
        const quillSnap =
          (nextNoise(rng) * 0.45 + Math.sin(2 * Math.PI * (isHarpsichord ? 2250 : 1850) * t) * 0.55) *
          snapEnv *
          (isHarpsichord ? 0.38 : isGuitar ? 0.36 : 0.28);
        sample += quillSnap;
      }
    }

    // Acoustic body resonance shaping
    const hpB = sample - lpBody - 0.55 * bpBody;
    bpBody += bodyF * hpB;
    lpBody += bodyF * bpBody;
    const bodyOut = isBass
      ? lpBody * 0.62 + bpBody * 0.55 + sample * 0.46
      : isGuitar
      ? sample * 0.78 + bpBody * 0.42
      : isHarpsichord
      ? sample * 0.88 + bpBody * 0.36
      : sample * 0.84 + lpBody * 0.22;

    // Gentle attack & release smoothing
    let env = 1;
    if (isAmbient && t < 0.12) {
      env = t / 0.12;
    } else if (t < 0.002) {
      env = t / 0.002;
    }
    if (i > sustainS && !isHarp && !isAmbient) {
      env *= Math.max(0, 1 - (i - sustainS) / Math.max(1, totalSamples - sustainS));
    }

    const out = bodyOut * env * (isBass ? 0.88 : isGuitar ? 1.24 : isHarpsichord ? 1.18 : 1.08);
    L[pos] += out * gL;
    R[pos] += out * gR;

    // Ping-pong stereo tape echoes for Ambient Electric Guitar
    if (isAmbient) {
      const echo1 = pos + delaySamplesL;
      const echo2 = pos + delaySamplesR;
      if (echo1 < L.length) {
        L[echo1] += out * gL * 0.36;
        R[echo1] += out * gR * 0.18;
      }
      if (echo2 < R.length) {
        R[echo2] += out * gR * 0.32;
        L[echo2] += out * gL * 0.14;
      }
    }
  }
}

// ============================================================================
// Concert Grand Piano (Inharmonic 6-Partial Felt-Hammer Model)
// ============================================================================

function synthesizeConcertPiano(
  L: Float32Array,
  R: Float32Array,
  sr: number,
  baseHz: number,
  startIdx: number,
  durSec: number,
  gL: number,
  gR: number,
  rng: { s: number }
): void {
  const totalSamples = Math.floor((durSec + 0.55) * sr);
  const sustainS = Math.floor(durSec * sr);
  const nyq = sr * 0.44;
  // Piano string stiffness inharmonicity coefficient
  const B = 0.00022;
  const weights = [1.0, 0.58, 0.34, 0.18, 0.09, 0.045];
  const decayRates = [1.45, 2.3, 3.6, 5.2, 7.4, 9.8];

  let p1 = 0, p2 = 0, p3 = 0, p4 = 0, p5 = 0, p6 = 0;
  let hammerLp = 0;

  for (let i = 0; i < totalSamples; i++) {
    const pos = startIdx + i;
    if (pos >= L.length) break;
    const t = i / sr;

    const f1 = baseHz;
    const f2 = baseHz * 2 * Math.sqrt(1 + B * 4);
    const f3 = baseHz * 3 * Math.sqrt(1 + B * 9);
    const f4 = baseHz * 4 * Math.sqrt(1 + B * 16);
    const f5 = baseHz * 5 * Math.sqrt(1 + B * 25);
    const f6 = baseHz * 6 * Math.sqrt(1 + B * 36);

    p1 += (2 * Math.PI * f1) / sr;
    p2 += (2 * Math.PI * f2) / sr;
    p3 += (2 * Math.PI * f3) / sr;
    p4 += (2 * Math.PI * f4) / sr;
    p5 += (2 * Math.PI * f5) / sr;
    p6 += (2 * Math.PI * f6) / sr;

    let sig = Math.sin(p1) * weights[0] * Math.exp(-t * decayRates[0]);
    if (f2 < nyq) sig += Math.sin(p2) * weights[1] * Math.exp(-t * decayRates[1]);
    if (f3 < nyq) sig += Math.sin(p3) * weights[2] * Math.exp(-t * decayRates[2]);
    if (f4 < nyq) sig += Math.sin(p4) * weights[3] * Math.exp(-t * decayRates[3]);
    if (f5 < nyq) sig += Math.sin(p5) * weights[4] * Math.exp(-t * decayRates[4]);
    if (f6 < nyq) sig += Math.sin(p6) * weights[5] * Math.exp(-t * decayRates[5]);

    // Soft felt hammer thud (first 16ms)
    if (t < 0.018) {
      const n = nextNoise(rng);
      hammerLp += 0.25 * (n - hammerLp);
      sig += hammerLp * Math.exp(-t * 165) * 0.28;
    }

    let env = t < 0.005 ? t / 0.005 : 1;
    if (i > sustainS) {
      env *= Math.max(0, 1 - (i - sustainS) / Math.max(1, totalSamples - sustainS));
    }

    const out = sig * env * 0.68;
    L[pos] += out * gL;
    R[pos] += out * gR;
  }
}

// ============================================================================
// Vocal Formant Choir / Soloist Synthesizer
// ============================================================================

function synthesizeVocalFormantIntoStereo(
  L: Float32Array,
  R: Float32Array,
  sr: number,
  baseHz: number,
  startSec: number,
  durSec: number,
  gL: number,
  gR: number,
  isChoir: boolean,
  rng: { s: number }
): void {
  const startIdx = Math.max(0, Math.floor(startSec * sr));
  const len = Math.floor((durSec + 0.35) * sr);
  const voices = isChoir ? [-11, -3.5, 4, 11.5] : [0];
  const formants = [640, 1150, 2650]; // warm open liturgical "ah/oh" vowel formants

  for (let v = 0; v < voices.length; v++) {
    const detune = Math.pow(2, voices[v] / 1200);
    const freq = clamp(baseHz * detune, 110, 920);
    const vGain = 1 / Math.sqrt(voices.length);
    const spread = isChoir ? (v / (voices.length - 1) - 0.5) * 0.7 : 0;
    const vL = gL * vGain * (1 - spread * 0.38);
    const vR = gR * vGain * (1 + spread * 0.38);

    const bp = [0, 0, 0];
    const lp = [0, 0, 0];
    let phase = 0;

    for (let i = 0; i < len; i++) {
      const pos = startIdx + i;
      if (pos >= L.length) break;
      const t = i / sr;
      const vibRamp = clamp((t - 0.14) / 0.25, 0, 1);
      const vib = 1 + Math.sin(2 * Math.PI * (5.2 + v * 0.22) * t) * 0.0055 * vibRamp;
      phase += (freq * vib) / sr;
      const pRad = phase * 2 * Math.PI;

      // Soft glottal pulse (band-limited 5-harmonic voice source + breath air)
      const glottal =
        Math.sin(pRad) * 0.58 +
        Math.sin(pRad * 2) * 0.36 +
        Math.sin(pRad * 3) * 0.22 +
        Math.sin(pRad * 4) * 0.12 +
        Math.sin(pRad * 5) * 0.06 +
        nextNoise(rng) * 0.05;

      let out = 0;
      for (let fIdx = 0; fIdx < 3; fIdx++) {
        const fc = formants[fIdx];
        const fCoeff = clamp((2 * Math.PI * fc) / sr, 0.03, 0.78);
        const q = fIdx === 0 ? 0.16 : fIdx === 1 ? 0.18 : 0.22;
        const hp = glottal - lp[fIdx] - q * bp[fIdx];
        bp[fIdx] += fCoeff * hp;
        lp[fIdx] += fCoeff * bp[fIdx];
        out += bp[fIdx] * (fIdx === 0 ? 0.65 : fIdx === 1 ? 0.42 : 0.22);
      }

      const attack = Math.min(1, t / 0.11);
      const release =
        t > durSec ? Math.max(0, 1 - (t - durSec) / 0.35) : 1;
      const env = attack * release;
      L[pos] += out * env * vL;
      R[pos] += out * env * vR;
    }
  }
}

// ============================================================================
// Master 23-Instrument Patch Dispatcher
// ============================================================================

function synthesizePatchIntoStereo(
  L: Float32Array,
  R: Float32Array,
  sr: number,
  patchId: string,
  midi: number,
  baseHz: number,
  startSec: number,
  durSec: number,
  gL: number,
  gR: number,
  cutoffScale: number,
  vibRateHz: number,
  vibDepthCents: number,
  beatSec: number,
  rng: { s: number }
): void {
  const startIdx = Math.max(0, Math.floor(startSec * sr));

  // 1. Dedicated Jazz Brush & Ride Kit (Acoustic Wood Kick + Swish Brushed Snare + Bronze Ride)
  if (patchId === "jazz_brush_kit") {
    if (midi < 44) {
      // Warm acoustic feathered jazz bass drum
      const len = Math.floor(0.28 * sr);
      let phase = 0;
      for (let i = 0; i < len; i++) {
        const pos = startIdx + i;
        if (pos >= L.length) break;
        const t = i / sr;
        const f = 52 + 68 * Math.exp(-t * 36);
        phase += f / sr;
        const env = Math.exp(-t * 11.5) * Math.min(1, t / 0.004);
        const val = Math.sin(phase * Math.PI * 2) * env * 1.05;
        L[pos] += val * gL;
        R[pos] += val * gR;
      }
      return;
    }
    if (midi < 56) {
      // Continuous organic jazz wire-brush snare sweep + warm wood shell (ribbon-mic warmth)
      const len = Math.floor(0.31 * sr);
      let bp = 0;
      let lp = 0;
      const fSwish = (2 * Math.PI * 2450) / sr;
      for (let i = 0; i < len; i++) {
        const pos = startIdx + i;
        if (pos >= L.length) break;
        const t = i / sr;
        const n = nextNoise(rng);
        const hp = n - lp - 0.62 * bp;
        bp += fSwish * hp;
        lp += fSwish * bp;
        const shell = Math.sin(2 * Math.PI * 182 * t) * Math.exp(-t * 32) * 0.18;
        const brushEnv = Math.min(1, t / 0.026) * Math.exp(-t * 8.6);
        const val = (bp * 0.64 * brushEnv + shell) * 0.92;
        L[pos] += val * gL;
        R[pos] += val * gR;
      }
      return;
    }
    // Hand-hammered vintage jazz bronze ride cymbal (clear bronze stick ping + silky shimmer)
    const len = Math.floor(0.42 * sr);
    let bp = 0;
    let lp = 0;
    const baseM = midi >= 64 ? 3100 : 2650;
    const fCym = (2 * Math.PI * 4400) / sr;
    for (let i = 0; i < len; i++) {
      const pos = startIdx + i;
      if (pos >= L.length) break;
      const t = i / sr;
      const bell =
        (Math.sin(2 * Math.PI * baseM * t) * 0.46 +
          Math.sin(2 * Math.PI * baseM * 1.473 * t) * 0.34 +
          Math.sin(2 * Math.PI * baseM * 2.09 * t) * 0.22 +
          nextNoise(rng) * 0.58) *
        0.34;
      const hp = bell - lp - 0.44 * bp;
      bp += fCym * hp;
      lp += fCym * bp;
      const ping = Math.exp(-t * 34) * 0.58;
      const wash = Math.exp(-t * 6.5) * 0.52;
      const val = (bp * 0.92 + hp * 0.3) * (ping + wash) * Math.min(1, t / 0.002) * 0.84;
      L[pos] += val * gL;
      R[pos] += val * gR;
    }
    return;
  }

  // 2. Concert Timpani (Circular membrane pitch drop + crisp felt-mallet impact transient)
  if (patchId === "timpani") {
    const len = Math.floor(0.88 * sr);
    let p1 = 0;
    let p2 = 0;
    let p3 = 0;
    for (let i = 0; i < len; i++) {
      const pos = startIdx + i;
      if (pos >= L.length) break;
      const t = i / sr;
      const f = baseHz * (1 + 0.2 * Math.exp(-t * 32));
      p1 += (2 * Math.PI * f) / sr;
      p2 += (2 * Math.PI * f * 1.504) / sr;
      p3 += (2 * Math.PI * f * 1.99) / sr;
      const mallet = t < 0.03 ? (nextNoise(rng) * 0.55 + Math.sin(2 * Math.PI * 420 * t) * 0.45) * Math.exp(-t * 95) * 0.56 : 0;
      const env = Math.min(1, t / 0.003) * Math.exp(-t * 3.4);
      const val =
        (Math.sin(p1) * 0.78 +
          Math.sin(p2) * 0.28 * Math.exp(-t * 2.1) +
          Math.sin(p3) * 0.16 * Math.exp(-t * 3.2) +
          mallet) *
        env *
        1.15;
      L[pos] += val * gL;
      R[pos] += val * gR;
    }
    return;
  }

  // 3. Physical Karplus-Strong Plucked Strings
  if (
    patchId === "upright_bass_pizz" ||
    patchId === "acoustic_guitar" ||
    patchId === "harp" ||
    patchId === "harpsichord" ||
    patchId === "ambient_electric_guitar"
  ) {
    synthesizeKarplusPluck(
      L,
      R,
      sr,
      patchId,
      baseHz,
      startIdx,
      durSec,
      gL,
      gR,
      beatSec,
      rng
    );
    return;
  }

  // 4. Concert Grand Piano
  if (patchId === "piano") {
    synthesizeConcertPiano(L, R, sr, baseHz, startIdx, durSec, gL, gR, rng);
    return;
  }

  // 5. Nocturnal Analog Synth (Wide Detuned Triple-Saw + Fat Sub-Octave + 4-Pole Moog Ladder Filter)
  if (patchId === "analog_synth") {
    const releaseSec = 0.28;
    const totalSamples = Math.floor((durSec + releaseSec) * sr);
    const sustainS = Math.floor(durSec * sr);
    let p1 = 0, p2 = 0, p3 = 0, pSub = 0;
    let s1 = 0, s2 = 0, s3 = 0, s4 = 0;

    for (let i = 0; i < totalSamples; i++) {
      const pos = startIdx + i;
      if (pos >= L.length) break;
      const t = i / sr;

      p1 += baseHz / sr;
      p2 += (baseHz * 1.0064) / sr; // +11 cents
      p3 += (baseHz * 0.9938) / sr; // -11 cents stereo analog unison
      pSub += (baseHz * 0.5) / sr;

      const rad1 = p1 * 6.2831853;
      const rad2 = p2 * 6.2831853;
      const rad3 = p3 * 6.2831853;
      let saw = 0;
      for (let h = 1; h <= 10; h++) {
        if (baseHz * h >= sr * 0.42) break;
        const w = 1 / Math.pow(h, 0.85);
        saw += (Math.sin(rad1 * h) + Math.sin(rad2 * h) + Math.sin(rad3 * h)) * w * 0.3;
      }
      const sub = Math.sin(pSub * 6.2831853) * 0.44;
      const raw = saw + sub;

      const cutHz = clamp(
        2200 * cutoffScale * (0.55 + 2.6 * Math.exp(-t * 7.5)),
        320,
        8200
      );
      const f = clamp((2 * Math.PI * cutHz) / sr, 0.04, 0.78);
      const res = 2.45;
      const fb = raw - res * s4;
      s1 += f * (Math.tanh(fb * 1.15) - s1);
      s2 += f * (s1 - s2);
      s3 += f * (s2 - s3);
      s4 += f * (s3 - s4);

      let env = t < 0.006 ? t / 0.006 : 1;
      if (i > sustainS) {
        env *= Math.max(0, 1 - (i - sustainS) / Math.max(1, totalSamples - sustainS));
      }
      const val = Math.tanh((s4 * 1.55 + saw * 0.24)) * env * 1.0;
      L[pos] += val * gL;
      R[pos] += val * gR;
    }
    return;
  }

  // 6. Band-Limited Additive Acoustic Model for Woodwinds, Brass, Bowed Strings & Pipe Organ
  const isOrgan = patchId === "pipe_organ";
  const isMutedTpt = patchId === "muted_trumpet";
  const isSax = patchId === "tenor_saxophone";
  const isFlute = patchId === "flute";
  const isClarinet = patchId === "clarinet";
  const isDoubleReed = patchId === "oboe" || patchId === "bassoon";
  const isBrass =
    patchId === "trumpet" ||
    patchId === "french_horn" ||
    patchId === "trombone";
  const isBowedString =
    patchId === "violin" ||
    patchId === "viola" ||
    patchId === "cello" ||
    patchId === "double_bass";

  // Acoustic harmonic amplitude spectra (eliminates synthetic sawtooth buzz)
  let harmonicRatios: number[];
  let harmonicWeights: number[];
  let formantHz = 1200;
  let formantGain = 0.25;
  let breathAmount = 0.03;
  let attackSec = 0.055;
  let releaseSec = 0.22;

  if (isOrgan) {
    // 5-rank cathedral principal/octave/quint/superoctave pipe organ stops + audible windchest chiff
    harmonicRatios = [0.5, 1, 2, 3, 4, 6, 8];
    harmonicWeights = [0.42, 0.76, 0.62, 0.42, 0.32, 0.16, 0.09];
    formantHz = 2400;
    formantGain = 0.28;
    breathAmount = 0.11; // crisp windchest chiff transient
    attackSec = 0.036;
    releaseSec = 0.34;
  } else if (isSax) {
    // Velvet, smoky subtone tenor saxophone (warm chest fundamentals + silk reed air)
    harmonicRatios = [1, 2, 3, 4];
    harmonicWeights = [0.98, 0.66, 0.3, 0.11];
    formantHz = 880;
    formantGain = 0.38;
    breathAmount = 0.09; // smoky subtone breath air
    attackSec = 0.052;
    releaseSec = 0.24;
  } else if (isMutedTpt) {
    // Miles-style Harmon mute: attenuated low fundamental, warm stem-out mid presence
    harmonicRatios = [1, 2, 3, 4, 5];
    harmonicWeights = [0.36, 0.64, 0.88, 0.58, 0.26];
    formantHz = 1850;
    formantGain = 0.56;
    breathAmount = 0.06;
    attackSec = 0.028;
    releaseSec = 0.18;
  } else if (isFlute) {
    // Pure airy concert/wooden flute with crisp chiff attack
    harmonicRatios = [1, 2, 3, 4];
    harmonicWeights = [0.95, 0.38, 0.14, 0.05];
    formantHz = 2400;
    formantGain = 0.18;
    breathAmount = 0.12;
    attackSec = 0.048;
    releaseSec = 0.19;
  } else if (isClarinet) {
    // Cylindrical-bore odd-harmonic woody clarinet
    harmonicRatios = [1, 2, 3, 4, 5, 7];
    harmonicWeights = [0.92, 0.14, 0.62, 0.08, 0.24, 0.08];
    formantHz = 1320;
    formantGain = 0.34;
    breathAmount = 0.05;
    attackSec = 0.036;
    releaseSec = 0.18;
  } else if (isDoubleReed) {
    // Expressive warm wooden oboe / bassoon contour
    harmonicRatios = [1, 2, 3, 4, 5];
    harmonicWeights = [0.68, 0.86, 0.6, 0.32, 0.14];
    formantHz = patchId === "oboe" ? 1240 : 520;
    formantGain = 0.46;
    breathAmount = 0.045;
    attackSec = 0.036;
    releaseSec = 0.19;
  } else if (isBrass) {
    // Bright gleaming Trumpet / noble French Horn / resonant Trombone with warm brass body
    harmonicRatios = [1, 2, 3, 4, 5, 6, 7];
    harmonicWeights =
      patchId === "french_horn"
        ? [0.94, 0.78, 0.5, 0.28, 0.15, 0.07, 0.03]
        : [0.84, 0.86, 0.68, 0.48, 0.3, 0.16, 0.08];
    formantHz = patchId === "trumpet" ? 1900 : patchId === "french_horn" ? 740 : 980;
    formantGain = 0.42;
    breathAmount = 0.05;
    attackSec = 0.026;
    releaseSec = 0.19;
  } else {
    // Ensemble bowed strings (Violin, Viola, Cello, Double Bass) with lush wooden body warmth
    harmonicRatios = [1, 2, 3, 4, 5, 6];
    harmonicWeights = [0.94, 0.72, 0.44, 0.24, 0.12, 0.05];
    formantHz =
      patchId === "violin"
        ? 580
        : patchId === "viola"
        ? 440
        : patchId === "cello"
        ? 295
        : 180;
    formantGain = 0.44;
    breathAmount = 0.055; // warm acoustic bow-hair rosin texture
    attackSec = 0.054;
    releaseSec = 0.22;
  }

  const totalSamples = Math.floor((durSec + releaseSec) * sr);
  const sustainS = Math.floor(durSec * sr);
  const nyq = sr * 0.43;

  // Ensemble bowed strings layer 2 subtly detuned players for lush non-synthetic shimmer
  const voiceDetunes = isBowedString ? [0.9972, 1.0, 1.0031] : [1.0];
  const voiceNorm = 1 / Math.sqrt(voiceDetunes.length);

  for (let vIdx = 0; vIdx < voiceDetunes.length; vIdx++) {
    const vDet = voiceDetunes[vIdx];
    const spread =
      voiceDetunes.length > 1 ? (vIdx - 1) * 0.18 : 0;
    const vL = gL * voiceNorm * (1 - spread);
    const vR = gR * voiceNorm * (1 + spread);

    let phase = 0;
    let bpF = 0;
    let lpF = 0;
    let breathBp = 0;
    let breathLp = 0;
    const fFormant = clamp((2 * Math.PI * formantHz) / sr, 0.02, 0.72);
    const fBreath = clamp(
      (2 * Math.PI * (isFlute || isSax ? 2400 : 1850)) / sr,
      0.04,
      0.72
    );

    for (let i = 0; i < totalSamples; i++) {
      const pos = startIdx + i;
      if (pos >= L.length) break;
      const t = i / sr;

      // Expressive human vibrato blooms naturally after 160ms (never on pipe organ)
      let f = baseHz * vDet;
      if (!isOrgan) {
        const vibOnset = clamp((t - 0.15) / 0.24, 0, 1);
        const vibSemis =
          Math.sin(2 * Math.PI * (vibRateHz + vIdx * 0.18) * t) *
          ((vibDepthCents * 0.9) / 1200) *
          0.693 *
          vibOnset;
        f *= 1 + vibSemis;
      }

      phase += (2 * Math.PI * f) / sr;

      // Brass/Sax upper harmonics swell dynamically with breath pressure
      const bloom =
        isBrass || isSax || isMutedTpt ? clamp(0.45 + t * 5.2, 0.45, 1.0) : 1.0;

      let sig = 0;
      for (let h = 0; h < harmonicRatios.length; h++) {
        const ratio = harmonicRatios[h];
        if (f * ratio >= nyq) continue;
        const dyn = h >= 2 ? bloom : 1.0;
        sig += Math.sin(phase * ratio) * harmonicWeights[h] * dyn;
      }

      // Breath / windchest chiff / bow rosin noise layer
      if (breathAmount > 0) {
        const n = nextNoise(rng);
        const bHp = n - breathLp - 0.45 * breathBp;
        breathBp += fBreath * bHp;
        breathLp += fBreath * breathBp;
        const chiffBoost = isOrgan || isFlute ? 1 + 2.2 * Math.exp(-t * 28) : 1.0;
        sig += breathBp * breathAmount * chiffBoost;
      }

      // Acoustic body / bell formant resonance
      const hp = sig - lpF - (isMutedTpt ? 0.28 : 0.55) * bpF;
      bpF += fFormant * hp;
      lpF += fFormant * bpF;
      let shaped = isMutedTpt
        ? bpF * 0.85 + hp * 0.32
        : sig * (1 - formantGain * 0.45) + bpF * formantGain;

      // Gentle master tonal warmth (scaled by psychometric cutoffScale)
      if (cutoffScale < 0.95) {
        shaped = shaped * cutoffScale + lpF * (1 - cutoffScale);
      }

      // Smooth acoustic envelope
      let env = t < attackSec ? t / attackSec : 1;
      if (i > sustainS) {
        env *= Math.max(
          0,
          1 - (i - sustainS) / Math.max(1, totalSamples - sustainS)
        );
      } else if (!isOrgan) {
        env *= 0.88 + 0.12 * Math.sin(Math.min(1, t / Math.max(0.25, durSec)) * Math.PI);
      }

      const val = shaped * env * 0.52;
      L[pos] += val * vL;
      R[pos] += val * vR;
    }
  }
}

function encodeStereoFloatToWav(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number
): Uint8Array {
  const numFrames = left.length;
  const numChannels = 2;
  const bytesPerSample = 2;
  const dataBytes = numFrames * numChannels * bytesPerSample;
  const buf = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buf);

  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataBytes, true);

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    const sL = clamp(left[i], -1, 1);
    const sR = clamp(right[i], -1, 1);
    view.setInt16(offset, sL < 0 ? sL * 0x8000 : sL * 0x7fff, true);
    offset += 2;
    view.setInt16(offset, sR < 0 ? sR * 0x8000 : sR * 0x7fff, true);
    offset += 2;
  }

  return new Uint8Array(buf);
}
