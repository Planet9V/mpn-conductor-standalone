import {
  compileLyriaOrchestrationPrompt,
  generateOrchestratedScore,
  type ActorConfig,
  type Articulation,
  type GeneratedScore,
  type LyriaModelId,
  type PerformanceLanguageId,
  type PlayStagingContext,
  type PsychometricState,
  type VocalStyle,
} from "./psychometric-calculus";
import {
  formatSceneForDisplay,
  type DialogueCueSheet,
  type ParsedPlayScene,
} from "./play-script-parser";
import {
  generateNeoRiemannianPivotBridge,
  type SceneTransitionPolicy,
} from "./narrative-continuity";
import {
  encodeAudioBufferToWavBytes,
  renderScoreToWavDataUrl,
} from "./playback-engine";
import type { PracticumConfig } from "./practicum-musicality";

export function toRomanNumeral(num: number): string {
  const n = Math.max(1, Math.min(3999, Math.floor(num)));
  const map: Array<[number, string]> = [
    [1000, "M"],
    [900, "CM"],
    [500, "D"],
    [400, "CD"],
    [100, "C"],
    [90, "XC"],
    [50, "L"],
    [40, "XL"],
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let rem = n;
  let out = "";
  for (const [val, sym] of map) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return out;
}

export interface BuildSceneMovementSpecArgs {
  playTitle: string;
  playIntro?: string;
  playSetting?: string;
  scenes: ParsedPlayScene[];
  sceneIndex: number;
  fallbackStyleId: string;
  fallbackKeyRoot: string;
  fallbackTimeSignature: string;
  fallbackPsychometrics: PsychometricState;
  actors: ActorConfig[];
  barCount: number;
  singText: boolean;
  vocalStyle: VocalStyle;
  tempoOverride?: number;
  articulationOverride?: Articulation;
  calculusAuthority?: number;
  model?: LyriaModelId;
  directorNote?: string;
  forceInstrumental?: boolean;
  language?: PerformanceLanguageId;
  cueSheet?: DialogueCueSheet | null;
}

export interface SceneMovementSpec {
  sceneKey: string;
  movementLabel: string;
  score: GeneratedScore;
  prompt: string;
  compiledPrompt: string;
}

export function buildSceneMovementSpec(
  args: BuildSceneMovementSpecArgs
): SceneMovementSpec {
  const sc = args.scenes[args.sceneIndex];
  const sceneKey = sc?.id ?? `scene-${args.sceneIndex}`;
  const movementLabel = sc
    ? `${sc.act}, ${sc.sceneNumber} — ${sc.title}`
    : `${args.playTitle} · Movement ${toRomanNumeral(args.sceneIndex + 1)}`;

  const stagingContext: PlayStagingContext | null = sc
    ? {
        playIntro: args.playIntro,
        playSetting: args.playSetting,
        sceneLabel: movementLabel,
        sceneIntro: sc.intro,
        sceneSetting: sc.setting,
        stageDirections: sc.stageDirections,
        dialogueLines: sc.dialogueLines,
        interactions: sc.interactions,
      }
    : null;

  const score = generateOrchestratedScore({
    title: movementLabel,
    psychometrics: sc?.psychometrics ?? args.fallbackPsychometrics,
    styleId: sc?.styleId ?? args.fallbackStyleId,
    actors: args.actors,
    keyRoot: sc?.keyRoot ?? args.fallbackKeyRoot,
    timeSignature: sc?.timeSignature ?? args.fallbackTimeSignature,
    tempoOverride: args.tempoOverride,
    articulationOverride: args.articulationOverride,
    barCount: args.barCount,
    singText: args.forceInstrumental ? false : args.singText,
    vocalStyle: args.vocalStyle,
    lyricText: sc ? formatSceneForDisplay(sc) : "",
    stagingContext,
    sceneIndex: args.sceneIndex,
    totalScenes: Math.max(1, args.scenes.length),
    calculusAuthority: args.calculusAuthority,
    cueSheet: args.cueSheet ?? null,
  });

  const prompt = compileLyriaOrchestrationPrompt(score, {
    directorNote: args.directorNote,
    model: args.model,
    forceInstrumental: args.forceInstrumental,
    language: args.language,
  });

  return {
    sceneKey,
    movementLabel,
    score,
    prompt,
    compiledPrompt: prompt,
  };
}

export interface PcmNormalizationResult {
  appliedGain: number;
  preRms: number;
  postPeak: number;
}

export function normalizePcmChannels(
  channels: Float32Array[],
  targetRms = 0.15
): PcmNormalizationResult {
  if (channels.length === 0) {
    return { appliedGain: 1, preRms: 0, postPeak: 0 };
  }

  let sumSq = 0;
  let totalSamples = 0;
  for (const ch of channels) {
    for (let i = 0; i < ch.length; i++) {
      sumSq += ch[i] * ch[i];
    }
    totalSamples += ch.length;
  }

  const preRms = totalSamples > 0 ? Math.sqrt(sumSq / totalSamples) : 0;
  const appliedGain =
    preRms > 1e-6 ? Math.min(8, Math.max(0.2, targetRms / preRms)) : 1;

  let postPeak = 0;
  const ceiling = 0.985;
  for (const ch of channels) {
    for (let i = 0; i < ch.length; i++) {
      let sample = ch[i] * appliedGain;
      // Transparent peak protection: stays 100% linear below 0.90, softly rounds rare transients
      if (Math.abs(sample) > 0.9) {
        sample = ceiling * Math.tanh(sample / ceiling);
      }
      if (sample > 0.99) sample = 0.99;
      if (sample < -0.99) sample = -0.99;
      ch[i] = sample;
      const abs = Math.abs(sample);
      if (abs > postPeak) postPeak = abs;
    }
  }

  return { appliedGain, preRms, postPeak };
}

export interface VoiceEnvelopeCarvePoint {
  timeSec: number;
  gainDb: number;
}

export function computeVoiceEnvelopeCarvePoints(
  voiceMono: Float32Array,
  sampleRate: number,
  maxCarveDb = -4.2,
  windowSec = 0.08
): VoiceEnvelopeCarvePoint[] {
  const sr = Math.max(8000, sampleRate);
  const winLen = Math.max(64, Math.floor(sr * windowSec));
  const points: VoiceEnvelopeCarvePoint[] = [];
  const floorCarve = Math.min(0, maxCarveDb);

  let currentDb = 0;
  const attackAlpha = 0.68;
  const releaseAlpha = 0.35;

  for (let start = 0; start < voiceMono.length; start += winLen) {
    const end = Math.min(voiceMono.length, start + winLen);
    let sumSq = 0;
    for (let i = start; i < end; i++) {
      sumSq += voiceMono[i] * voiceMono[i];
    }
    const rms = Math.sqrt(sumSq / Math.max(1, end - start));

    // Gate silent regions strictly to 0 dB target
    let targetDb = 0;
    if (rms > 0.015) {
      const activity = Math.min(1, (rms - 0.015) / 0.16);
      targetDb = floorCarve * activity;
    }

    if (targetDb < currentDb) {
      // Attack toward deeper carve
      currentDb = currentDb + (targetDb - currentDb) * attackAlpha;
    } else if (currentDb < 0) {
      // Exponential release back toward 0 dB
      currentDb = currentDb + (targetDb - currentDb) * releaseAlpha;
      if (Math.abs(currentDb) < 0.01 && targetDb === 0) {
        currentDb = 0;
      }
    }

    points.push({
      timeSec: Number((start / sr).toFixed(4)),
      gainDb: Math.max(floorCarve, Math.min(0, currentDb)),
    });
  }

  return points;
}

function dataUrlToBytes(dataUrl: string): { mimeType: string; bytes: Uint8Array } {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) {
    throw new Error("Invalid audio data URL.");
  }
  const mimeType = match[1];
  const b64 = match[2];
  if (typeof Buffer !== "undefined") {
    return { mimeType, bytes: new Uint8Array(Buffer.from(b64, "base64")) };
  }
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return { mimeType, bytes };
}

function bytesToDataUrl(bytes: Uint8Array, mimeType: string): string {
  if (typeof Buffer !== "undefined") {
    return `data:${mimeType};base64,${Buffer.from(bytes).toString("base64")}`;
  }
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return `data:${mimeType};base64,${btoa(binary)}`;
}

interface ParsedWav {
  sampleRate: number;
  numChannels: number;
  channels: Float32Array[];
}

function parseWavBytes(bytes: Uint8Array): ParsedWav {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const numChannels = Math.max(1, view.getUint16(22, true));
  const sampleRate = Math.max(8000, view.getUint32(24, true));
  const bitsPerSample = view.getUint16(34, true) || 16;

  // Locate 'data' chunk
  let offset = 12;
  let dataOffset = 44;
  let dataSize = Math.max(0, bytes.byteLength - 44);
  while (offset + 8 <= bytes.byteLength) {
    const id = String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3]
    );
    const size = view.getUint32(offset + 4, true);
    if (id === "data") {
      dataOffset = offset + 8;
      dataSize = Math.min(size, bytes.byteLength - dataOffset);
      break;
    }
    offset += 8 + size + (size % 2);
  }

  const bytesPerSample = bitsPerSample / 8;
  const frameCount = Math.floor(dataSize / (numChannels * bytesPerSample));
  const channels = Array.from({ length: numChannels }, () => new Float32Array(frameCount));

  let cursor = dataOffset;
  for (let i = 0; i < frameCount; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      if (bitsPerSample === 16) {
        channels[ch][i] = view.getInt16(cursor, true) / 32768;
      } else {
        channels[ch][i] = (bytes[cursor] - 128) / 128;
      }
      cursor += bytesPerSample;
    }
  }

  return { sampleRate, numChannels, channels };
}

function encodeStereoFloatChannelsToWavBytes(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number
): Uint8Array {
  const pseudoBuffer = {
    numberOfChannels: 2,
    length: left.length,
    sampleRate,
    getChannelData: (ch: number) => (ch === 0 ? left : right),
  } as unknown as AudioBuffer;
  return encodeAudioBufferToWavBytes(pseudoBuffer);
}

const MASTER_SAMPLE_RATE = 48000;

/**
 * 4-point Catmull-Rom cubic interpolation for smooth, alias-free sample-rate conversion.
 * When downsampling, applies a zero-phase 2nd-order Butterworth low-pass anti-aliasing filter
 * at 0.45 * toRate prior to decimation so high frequencies never fold back as metallic aliasing.
 */
function resampleChannel(
  input: Float32Array,
  fromRate: number,
  toRate: number
): Float32Array {
  if (fromRate === toRate || input.length === 0) return input;

  let src = input;
  if (toRate < fromRate) {
    // Anti-aliasing 2nd-order Butterworth LPF at 0.45 * toRate before decimation
    const fc = 0.45 * toRate;
    const w0 = (2 * Math.PI * fc) / fromRate;
    const cosW0 = Math.cos(w0);
    const alpha = Math.sin(w0) / Math.SQRT2;
    const a0 = 1 + alpha;
    const b0 = ((1 - cosW0) / 2) / a0;
    const b1 = (1 - cosW0) / a0;
    const b2 = b0;
    const a1 = (-2 * cosW0) / a0;
    const a2 = (1 - alpha) / a0;

    const filtered = new Float32Array(input.length);
    let z1 = 0;
    let z2 = 0;
    for (let i = 0; i < input.length; i++) {
      const x = input[i];
      const y = b0 * x + z1;
      z1 = b1 * x - a1 * y + z2;
      z2 = b2 * x - a2 * y;
      filtered[i] = y;
    }
    src = filtered;
  }

  const ratio = fromRate / toRate;
  const outLen = Math.max(1, Math.round(src.length / ratio));
  const out = new Float32Array(outLen);
  const n = src.length;
  for (let i = 0; i < outLen; i++) {
    const pos = i * ratio;
    const i1 = Math.max(0, Math.min(n - 1, Math.floor(pos)));
    const t = pos - i1;
    const i0 = Math.max(0, i1 - 1);
    const i2 = Math.min(n - 1, i1 + 1);
    const i3 = Math.min(n - 1, i1 + 2);
    const p0 = src[i0];
    const p1 = src[i1];
    const p2 = src[i2];
    const p3 = src[i3];
    const a0 = -0.5 * p0 + 1.5 * p1 - 1.5 * p2 + 0.5 * p3;
    const a1 = p0 - 2.5 * p1 + 2.0 * p2 - 0.5 * p3;
    const a2 = -0.5 * p0 + 0.5 * p2;
    const a3 = p1;
    out[i] = ((a0 * t + a1) * t + a2) * t + a3;
  }
  return out;
}

async function decodeAnyAudioDataUrlToStereo(
  dataUrl: string,
  targetSampleRate = MASTER_SAMPLE_RATE
): Promise<{ left: Float32Array; right: Float32Array; sampleRate: number }> {
  const { mimeType, bytes } = dataUrlToBytes(dataUrl);
  if (mimeType.includes("wav") || (bytes[0] === 0x52 && bytes[1] === 0x49)) {
    const parsed = parseWavBytes(bytes);
    const rawL = parsed.channels[0] ?? new Float32Array(0);
    const rawR = parsed.channels[1] ?? rawL;
    return {
      left: resampleChannel(rawL, parsed.sampleRate, targetSampleRate),
      right: resampleChannel(rawR, parsed.sampleRate, targetSampleRate),
      sampleRate: targetSampleRate,
    };
  }

  const AudioCtx =
    typeof AudioContext !== "undefined"
      ? AudioContext
      : (globalThis as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;

  if (!AudioCtx) {
    throw new Error("AudioContext decoding is unavailable for compressed tracks.");
  }

  const ctx = new AudioCtx();
  try {
    const ab = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength
    ) as ArrayBuffer;
    const decoded = await ctx.decodeAudioData(ab);
    const rawL = decoded.getChannelData(0);
    const rawR = decoded.numberOfChannels > 1 ? decoded.getChannelData(1) : rawL;
    return {
      left: resampleChannel(rawL, decoded.sampleRate, targetSampleRate),
      right: resampleChannel(rawR, decoded.sampleRate, targetSampleRate),
      sampleRate: targetSampleRate,
    };
  } finally {
    if (ctx.state !== "closed") {
      void ctx.close();
    }
  }
}

export function concatenateSuiteWavTracksToWavBlob(
  wavDataUrls: string[],
  gapSec = 0.75
): Blob {
  const parsedTracks = wavDataUrls.map((url) => {
    const { bytes } = dataUrlToBytes(url);
    return parseWavBytes(bytes);
  });
  // Preserve highest native sample rate across inputs (never downsample 48 kHz to 24 kHz)
  const targetRate = parsedTracks.reduce(
    (maxRate, p) => Math.max(maxRate, p.sampleRate),
    24000
  );
  const decoded = parsedTracks.map((parsed) => {
    const rawL = parsed.channels[0] ?? new Float32Array(0);
    const rawR = parsed.channels[1] ?? rawL;
    return {
      left: resampleChannel(rawL, parsed.sampleRate, targetRate),
      right: resampleChannel(rawR, parsed.sampleRate, targetRate),
    };
  });

  const gapFrames = Math.max(0, Math.round(gapSec * targetRate));
  const totalFrames = decoded.reduce(
    (sum, item, idx) => sum + item.left.length + (idx < decoded.length - 1 ? gapFrames : 0),
    0
  );

  const outL = new Float32Array(Math.max(1, totalFrames));
  const outR = new Float32Array(Math.max(1, totalFrames));
  let offset = 0;
  decoded.forEach((item, idx) => {
    outL.set(item.left, offset);
    outR.set(item.right, offset);
    offset += item.left.length + (idx < decoded.length - 1 ? gapFrames : 0);
  });

  const wavBytes = encodeStereoFloatChannelsToWavBytes(outL, outR, targetRate);
  const ab = wavBytes.buffer.slice(
    wavBytes.byteOffset,
    wavBytes.byteOffset + wavBytes.byteLength
  ) as ArrayBuffer;
  return new Blob([ab], { type: "audio/wav" });
}

export async function concatenateMusicTracksToMasterBlob(
  tracks: Array<{ audioDataUrl: string; mimeType: string }>
): Promise<{ blob: Blob; ext: string }> {
  const targetRate = MASTER_SAMPLE_RATE;
  const decoded = await Promise.all(
    tracks.map((t) => decodeAnyAudioDataUrlToStereo(t.audioDataUrl, targetRate))
  );
  const gapFrames = Math.round(0.6 * targetRate);
  const totalFrames = decoded.reduce(
    (sum, d, idx) => sum + d.left.length + (idx < decoded.length - 1 ? gapFrames : 0),
    0
  );

  const outL = new Float32Array(Math.max(1, totalFrames));
  const outR = new Float32Array(Math.max(1, totalFrames));
  let offset = 0;
  decoded.forEach((d, idx) => {
    outL.set(d.left, offset);
    outR.set(d.right, offset);
    offset += d.left.length + (idx < decoded.length - 1 ? gapFrames : 0);
  });

  normalizePcmChannels([outL, outR], 0.15);
  const wavBytes = encodeStereoFloatChannelsToWavBytes(outL, outR, targetRate);
  const ab = wavBytes.buffer.slice(
    wavBytes.byteOffset,
    wavBytes.byteOffset + wavBytes.byteLength
  ) as ArrayBuffer;
  return { blob: new Blob([ab], { type: "audio/wav" }), ext: "wav" };
}

/**
 * Studio-transparent parallel spectral vocal carve + smooth wide-band ducking.
 *
 * Uses ONE static, time-invariant 2nd-order peaking EQ (2200 Hz, Q = 0.75) running
 * continuously on the stereo music bed, crossfaded per-sample against the dry music
 * via a smooth lookahead voice-activity envelope. Because the biquad coefficients
 * NEVER change mid-stream, zipper noise and filter-state pops are mathematically impossible.
 */
function mixMusicWithSpectralVocalCarve(args: {
  musicL: Float32Array;
  musicR: Float32Array;
  voiceL: Float32Array;
  voiceR: Float32Array;
  voiceOffsetFrames: number;
  sampleRate: number;
  musicDuckGain: number;
  carveDb: number;
  cueSheet?: DialogueCueSheet | null;
  voiceGain?: number;
}): { left: Float32Array; right: Float32Array } {
  const {
    musicL,
    musicR,
    voiceL,
    voiceR,
    voiceOffsetFrames,
    sampleRate,
    musicDuckGain,
    carveDb,
    cueSheet,
    voiceGain = 1.0,
  } = args;

  const voiceEndFrames = voiceOffsetFrames + voiceL.length;
  // On cue-synced scenes, guard against any residual overhang past totalTargetSec + 0.85s
  const maxSyncedLen = cueSheet
    ? Math.max(
        voiceEndFrames,
        Math.round((cueSheet.totalTargetSec + 0.85) * sampleRate)
      )
    : Infinity;
  const effectiveMusicLen = Math.min(musicL.length, maxSyncedLen);
  const totalLen = Math.max(1, effectiveMusicLen, voiceEndFrames);

  const outL = new Float32Array(totalLen);
  const outR = new Float32Array(totalLen);

  // Static time-invariant peaking EQ at 2200 Hz, Q = 0.75 (vocal intelligibility band)
  const clampedCarveDb = Math.max(-12, Math.min(0, carveDb));
  const useCarve = clampedCarveDb <= -0.15;
  const f0 = 2200;
  const Q = 0.75;
  const w0 = (2 * Math.PI * f0) / sampleRate;
  const cosW0 = Math.cos(w0);
  const alpha = Math.sin(w0) / (2 * Q);
  const A = Math.pow(10, clampedCarveDb / 40);
  const a0 = 1 + alpha / A;
  const b0 = useCarve ? (1 + alpha * A) / a0 : 1;
  const b1 = useCarve ? (-2 * cosW0) / a0 : 0;
  const b2 = useCarve ? (1 - alpha * A) / a0 : 0;
  const a1 = useCarve ? (-2 * cosW0) / a0 : 0;
  const a2 = useCarve ? (1 - alpha / A) / a0 : 0;

  let z1L = 0;
  let z2L = 0;
  let z1R = 0;
  let z2R = 0;

  // Smooth per-sample voice envelope follower with 45ms lookahead
  const lookaheadFrames = Math.round(0.045 * sampleRate);
  const rmsAlpha = 1 - Math.exp(-1 / Math.max(1, sampleRate * 0.02));
  const attackAlpha = 1 - Math.exp(-1 / Math.max(1, sampleRate * 0.035));
  const releaseAlpha = 1 - Math.exp(-1 / Math.max(1, sampleRate * 0.28));

  let voiceSqEnv = 0;
  let smoothActivity = 0;
  const duckFloor = Math.max(0.12, Math.min(1.0, musicDuckGain));
  const fadeOutSamples =
    effectiveMusicLen < musicL.length
      ? Math.min(Math.round(0.55 * sampleRate), Math.floor(effectiveMusicLen / 4))
      : 0;

  for (let i = 0; i < effectiveMusicLen; i++) {
    // Look ahead slightly into the voice track so the orchestra yields gracefully before speech hits
    const vPos = i + lookaheadFrames - voiceOffsetFrames;
    let vSample = 0;
    if (vPos >= 0 && vPos < voiceL.length) {
      vSample = 0.5 * (voiceL[vPos] + voiceR[vPos]) * voiceGain;
    }
    voiceSqEnv += rmsAlpha * (vSample * vSample - voiceSqEnv);
    const vRms = Math.sqrt(Math.max(0, voiceSqEnv));

    const targetActivity =
      vRms > 0.012 ? Math.min(1, (vRms - 0.012) / 0.14) : 0;
    const envAlpha = targetActivity > smoothActivity ? attackAlpha : releaseAlpha;
    smoothActivity += envAlpha * (targetActivity - smoothActivity);

    // Run static peaking EQ continuously (zero coefficient discontinuities!)
    const xL = musicL[i];
    const carvedL = b0 * xL + z1L;
    z1L = b1 * xL - a1 * carvedL + z2L;
    z2L = b2 * xL - a2 * carvedL;

    const xR = musicR[i];
    const carvedR = b0 * xR + z1R;
    z1R = b1 * xR - a1 * carvedR + z2R;
    z2R = b2 * xR - a2 * carvedR;

    // Crossfade smoothly between dry orchestral tone and spectrally carved tone
    const eqL = xL + smoothActivity * (carvedL - xL);
    const eqR = xR + smoothActivity * (carvedR - xR);

    // Orchestra swells cleanly to 0.94 in preludes/pauses/cadence and yields smoothly to duckFloor under speech
    const wideGain = 0.94 - smoothActivity * (0.94 - duckFloor);

    let envTail = 1;
    if (fadeOutSamples > 0 && i >= effectiveMusicLen - fadeOutSamples) {
      const u = (effectiveMusicLen - i) / fadeOutSamples;
      envTail = 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, u)));
    }

    const g = wideGain * envTail;
    outL[i] += eqL * g;
    outR[i] += eqR * g;
  }

  for (let i = 0; i < voiceL.length; i++) {
    outL[voiceOffsetFrames + i] += voiceL[i] * voiceGain;
    outR[voiceOffsetFrames + i] += voiceR[i] * voiceGain;
  }

  return { left: outL, right: outR };
}

function blendStereoStems(
  a: { left: Float32Array; right: Float32Array } | null,
  gainA: number,
  b: { left: Float32Array; right: Float32Array } | null,
  gainB: number
): { left: Float32Array; right: Float32Array } | null {
  const useA = a && gainA > 0.001;
  const useB = b && gainB > 0.001;
  if (!useA && !useB) return null;
  const len = Math.max(useA ? a.left.length : 0, useB ? b.left.length : 0);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  if (useA) {
    for (let i = 0; i < a.left.length; i++) {
      left[i] += a.left[i] * gainA;
      right[i] += a.right[i] * gainA;
    }
  }
  if (useB) {
    for (let i = 0; i < b.left.length; i++) {
      left[i] += b.left[i] * gainB;
      right[i] += b.right[i] * gainB;
    }
  }
  return { left, right };
}

export async function mixMusicAndVoiceScenesToWavBlob(args: {
  scenes: Array<{
    musicDataUrl?: string | null;
    scoreDataUrl?: string | null;
    voiceDataUrl?: string | null;
    cueSheet?: DialogueCueSheet | null;
    hasBakedPrelude?: boolean;
  }>;
  voiceOffsetSec?: number;
  musicDuckGain?: number;
  sidechainCarveDb?: number;
  /** Optional relative gain for the primary music stem (Lyria 3 AI Orchestra, default 1.0). */
  musicGain?: number;
  /** Optional relative gain for the blended Exact Score Audio stem (default 0.0 when unused). */
  scoreGain?: number;
  /** Optional relative gain for the spoken Cast Voices stem (default 1.0). */
  voiceGain?: number;
}): Promise<Blob> {
  const targetRate = MASTER_SAMPLE_RATE;
  const defaultVoiceOffsetFrames = Math.max(
    0,
    Math.round((args.voiceOffsetSec ?? 1.5) * targetRate)
  );
  const musicDuckGain = args.musicDuckGain ?? 0.58;
  const carveDb = args.sidechainCarveDb ?? -4.5;
  const musicGain = args.musicGain ?? 1.0;
  const scoreGain = args.scoreGain ?? 0.0;
  const voiceGain = args.voiceGain ?? 1.0;

  const sceneBuffers: Array<{ left: Float32Array; right: Float32Array }> = [];

  for (const sc of args.scenes) {
    const music =
      sc.musicDataUrl && musicGain > 0.001
        ? await decodeAnyAudioDataUrlToStereo(sc.musicDataUrl, targetRate)
        : null;
    const scoreStem =
      sc.scoreDataUrl && scoreGain > 0.001
        ? await decodeAnyAudioDataUrlToStereo(sc.scoreDataUrl, targetRate)
        : null;
    const voice =
      sc.voiceDataUrl && voiceGain > 0.001
        ? await decodeAnyAudioDataUrlToStereo(sc.voiceDataUrl, targetRate)
        : null;

    const combinedMusic = blendStereoStems(music, musicGain, scoreStem, scoreGain);

    if (combinedMusic && voice) {
      const sceneOffsetFrames =
        sc.cueSheet || sc.hasBakedPrelude ? 0 : defaultVoiceOffsetFrames;
      sceneBuffers.push(
        mixMusicWithSpectralVocalCarve({
          musicL: combinedMusic.left,
          musicR: combinedMusic.right,
          voiceL: voice.left,
          voiceR: voice.right,
          voiceOffsetFrames: sceneOffsetFrames,
          sampleRate: targetRate,
          musicDuckGain,
          carveDb,
          cueSheet: sc.cueSheet ?? null,
          voiceGain,
        })
      );
    } else if (combinedMusic) {
      sceneBuffers.push(combinedMusic);
    } else if (voice) {
      const scaledL = new Float32Array(voice.left.length);
      const scaledR = new Float32Array(voice.right.length);
      for (let i = 0; i < voice.left.length; i++) {
        scaledL[i] = voice.left[i] * voiceGain;
        scaledR[i] = voice.right[i] * voiceGain;
      }
      sceneBuffers.push({ left: scaledL, right: scaledR });
    } else {
      sceneBuffers.push({
        left: new Float32Array(1),
        right: new Float32Array(1),
      });
    }
  }

  const gapFrames = Math.round(0.8 * targetRate);
  const totalFrames = sceneBuffers.reduce(
    (sum, s, idx) => sum + s.left.length + (idx < sceneBuffers.length - 1 ? gapFrames : 0),
    0
  );
  const masterL = new Float32Array(Math.max(1, totalFrames));
  const masterR = new Float32Array(Math.max(1, totalFrames));
  let offset = 0;
  sceneBuffers.forEach((s, idx) => {
    masterL.set(s.left, offset);
    masterR.set(s.right, offset);
    offset += s.left.length + (idx < sceneBuffers.length - 1 ? gapFrames : 0);
  });

  normalizePcmChannels([masterL, masterR], 0.15);
  const wavBytes = encodeStereoFloatChannelsToWavBytes(masterL, masterR, targetRate);
  const ab = wavBytes.buffer.slice(
    wavBytes.byteOffset,
    wavBytes.byteOffset + wavBytes.byteLength
  ) as ArrayBuffer;
  return new Blob([ab], { type: "audio/wav" });
}

export interface StitchedMasterChapter {
  index: number;
  act: string;
  label: string;
  startSec: number;
  endSec: number;
  bridgeApplied: boolean;
}

export interface StitchedMasterPerformanceResult {
  blob: Blob;
  dataUrl: string;
  durationSec: number;
  normalizationGain: number;
  chapters: StitchedMasterChapter[];
}

function synthesizePivotBridgeStereo(
  fromKey: string,
  toKey: string,
  tempo: number,
  sampleRate: number
): { left: Float32Array; right: Float32Array } {
  const bridge = generateNeoRiemannianPivotBridge(fromKey, toKey, tempo);
  const durSec = Math.max(1.2, (bridge.barCount * 4 * 60) / Math.max(40, tempo));
  const len = Math.floor(durSec * sampleRate);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const segLen = Math.max(1, Math.floor(len / Math.max(1, bridge.chords.length)));

  bridge.chords.forEach((chord, cIdx) => {
    const start = cIdx * segLen;
    const end = cIdx === bridge.chords.length - 1 ? len : Math.min(len, start + segLen);
    for (let i = start; i < end; i++) {
      const localT = (i - start) / Math.max(1, end - start);
      const env = Math.sin(Math.PI * localT);
      let sL = 0;
      let sR = 0;
      const intervals = chord.symbol.includes("dim")
        ? [0, 3, 6]
        : chord.symbol.endsWith("m")
        ? [0, 3, 7]
        : [0, 4, 7];
      const midis = intervals.map((iv, idx) =>
        chord.rootMidi + iv + (idx === 0 ? 0 : 12)
      );
      midis.forEach((m: number, mIdx: number) => {
        const hz = 440 * Math.pow(2, (m - 69) / 12);
        const val = Math.sin((2 * Math.PI * hz * i) / sampleRate) * 0.11;
        const pan = mIdx === 0 ? -0.3 : mIdx === 1 ? 0 : 0.3;
        sL += val * (1 - Math.max(0, pan));
        sR += val * (1 + Math.min(0, pan));
      });
      left[i] = sL * env;
      right[i] = sR * env;
    }
  });

  return { left, right };
}

export async function stitchMasterPerformanceToWavBlob(args: {
  movements: Array<{
    act: string;
    label: string;
    score: GeneratedScore;
    musicDataUrl?: string | null;
    voiceDataUrl?: string | null;
    cueSheet?: DialogueCueSheet | null;
  }>;
  transitionMode: SceneTransitionPolicy;
  entractePauseSec?: number;
  normalizeLoudness?: boolean;
  practicum?: Partial<PracticumConfig>;
  onProgress?: (cur: number, tot: number, lbl: string) => void;
}): Promise<StitchedMasterPerformanceResult> {
  const targetRate = MASTER_SAMPLE_RATE;
  const segments: Array<{
    left: Float32Array;
    right: Float32Array;
    isBridge: boolean;
    act: string;
    label: string;
    movementIndex: number;
  }> = [];

  for (let i = 0; i < args.movements.length; i++) {
    const mv = args.movements[i];
    args.onProgress?.(i + 1, args.movements.length, mv.label);

    const activeCueSheet = mv.cueSheet ?? mv.score.cueSheet ?? null;
    let musicUrl = mv.musicDataUrl ?? null;
    if (!musicUrl) {
      const rendered = await renderScoreToWavDataUrl(mv.score, {
        sampleRate: targetRate,
        practicum: args.practicum,
        cueSheet: activeCueSheet,
      });
      musicUrl = rendered.audioDataUrl;
    }

    let decoded = await decodeAnyAudioDataUrlToStereo(musicUrl, targetRate);

    if (mv.voiceDataUrl) {
      const voice = await decodeAnyAudioDataUrlToStereo(mv.voiceDataUrl, targetRate);
      const offsetFrames = activeCueSheet ? 0 : Math.round(1.0 * targetRate);
      const mixed = mixMusicWithSpectralVocalCarve({
        musicL: decoded.left,
        musicR: decoded.right,
        voiceL: voice.left,
        voiceR: voice.right,
        voiceOffsetFrames: offsetFrames,
        sampleRate: targetRate,
        musicDuckGain: 0.62,
        carveDb: args.practicum?.sidechainVocalCarveDb ?? -4.5,
        cueSheet: activeCueSheet,
      });
      decoded = { left: mixed.left, right: mixed.right, sampleRate: targetRate };
    }

    segments.push({
      left: decoded.left,
      right: decoded.right,
      isBridge: false,
      act: mv.act,
      label: mv.label,
      movementIndex: i,
    });

    if (i < args.movements.length - 1 && args.transitionMode === "pivot_bridge") {
      const nextMv = args.movements[i + 1];
      const bridgeBuf = synthesizePivotBridgeStereo(
        mv.score.keyRoot,
        nextMv.score.keyRoot,
        mv.score.tempo,
        targetRate
      );
      segments.push({
        left: bridgeBuf.left,
        right: bridgeBuf.right,
        isBridge: true,
        act: mv.act,
        label: `Pivot Bridge → ${nextMv.label}`,
        movementIndex: i,
      });
    }
  }

  const pauseFrames =
    args.transitionMode === "entracte_pause"
      ? Math.round((args.entractePauseSec ?? 1.8) * targetRate)
      : 0;
  const crossfadeFrames =
    args.transitionMode === "crossfade_attacca" ? Math.round(0.65 * targetRate) : 0;

  let totalFrames = 0;
  segments.forEach((seg, idx) => {
    totalFrames += seg.left.length;
    if (idx < segments.length - 1) {
      if (!seg.isBridge) totalFrames += pauseFrames;
      if (crossfadeFrames > 0) {
        totalFrames -= Math.min(
          crossfadeFrames,
          Math.floor(seg.left.length / 3),
          Math.floor(segments[idx + 1].left.length / 3)
        );
      }
    }
  });

  const masterL = new Float32Array(Math.max(1, totalFrames));
  const masterR = new Float32Array(Math.max(1, totalFrames));
  const chapters: StitchedMasterChapter[] = [];

  let cursor = 0;
  segments.forEach((seg, idx) => {
    const startSec = cursor / targetRate;
    const overlap =
      idx > 0 && crossfadeFrames > 0
        ? Math.min(crossfadeFrames, cursor, Math.floor(seg.left.length / 3))
        : 0;
    const writeStart = cursor - overlap;

    for (let i = 0; i < seg.left.length; i++) {
      let w = 1;
      if (overlap > 0 && i < overlap) {
        w = i / overlap;
        const prevW = 1 - w;
        masterL[writeStart + i] = masterL[writeStart + i] * prevW + seg.left[i] * w;
        masterR[writeStart + i] = masterR[writeStart + i] * prevW + seg.right[i] * w;
      } else {
        masterL[writeStart + i] += seg.left[i];
        masterR[writeStart + i] += seg.right[i];
      }
    }

    cursor = writeStart + seg.left.length;
    const endSec = cursor / targetRate;

    if (!seg.isBridge) {
      chapters.push({
        index: seg.movementIndex,
        act: seg.act,
        label: seg.label,
        startSec: Number(startSec.toFixed(2)),
        endSec: Number(endSec.toFixed(2)),
        bridgeApplied:
          args.transitionMode === "pivot_bridge" &&
          seg.movementIndex < args.movements.length - 1,
      });
      if (idx < segments.length - 1) {
        cursor += pauseFrames;
      }
    }
  });

  let normalizationGain = 1;
  if (args.normalizeLoudness !== false) {
    const norm = normalizePcmChannels(
      [masterL, masterR],
      args.practicum?.masterEq?.targetRms ?? 0.16
    );
    normalizationGain = norm.appliedGain;
  }

  const wavBytes = encodeStereoFloatChannelsToWavBytes(masterL, masterR, targetRate);
  const ab = wavBytes.buffer.slice(
    wavBytes.byteOffset,
    wavBytes.byteOffset + wavBytes.byteLength
  ) as ArrayBuffer;
  const blob = new Blob([ab], { type: "audio/wav" });
  const dataUrl = bytesToDataUrl(wavBytes, "audio/wav");

  return {
    blob,
    dataUrl,
    durationSec: masterL.length / targetRate,
    normalizationGain,
    chapters,
  };
}

function writeVarLen(value: number): number[] {
  let v = Math.max(0, Math.floor(value));
  const out = [v & 0x7f];
  v >>= 7;
  while (v > 0) {
    out.unshift((v & 0x7f) | 0x80);
    v >>= 7;
  }
  return out;
}

function makeMidiTrackChunk(events: Array<{ tick: number; bytes: number[] }>): number[] {
  const sorted = [...events].sort((a, b) => a.tick - b.tick);
  const data: number[] = [];
  let prevTick = 0;
  for (const ev of sorted) {
    data.push(...writeVarLen(ev.tick - prevTick), ...ev.bytes);
    prevTick = ev.tick;
  }
  data.push(0x00, 0xff, 0x2f, 0x00);
  const len = data.length;
  return [
    0x4d,
    0x54,
    0x72,
    0x6b,
    (len >> 24) & 0xff,
    (len >> 16) & 0xff,
    (len >> 8) & 0xff,
    len & 0xff,
    ...data,
  ];
}

export function exportMultiMovementMidi(
  movements: Array<{ label: string; score: GeneratedScore }>
): Uint8Array {
  const ppq = 480;
  const tempoEvents: Array<{ tick: number; bytes: number[] }> = [];

  // Collect unique staves across movements by actorId (or index fallback)
  const actorOrder: string[] = [];
  const actorProgram = new Map<string, number>();
  const actorEvents = new Map<string, Array<{ tick: number; bytes: number[] }>>();

  let tickOffset = 0;
  for (const mv of movements) {
    const sc = mv.score;
    const timings =
      sc.measureTimings && sc.measureTimings.length === sc.barCount
        ? sc.measureTimings
        : null;

    const labelBytes = Array.from(mv.label.slice(0, 60)).map((c) => c.charCodeAt(0) & 0x7f);
    tempoEvents.push({
      tick: tickOffset,
      bytes: [0xff, 0x06, ...writeVarLen(labelBytes.length), ...labelBytes],
    });

    const barTickStarts: number[] = [];
    let mvBeatsAccum = 0;
    if (timings) {
      for (let b = 0; b < timings.length; b++) {
        const mt = timings[b];
        const barStartTick = tickOffset + Math.round(mvBeatsAccum * ppq);
        barTickStarts.push(barStartTick);
        const usPerBeat = Math.round(60_000_000 / Math.max(30, mt.tempo));
        tempoEvents.push({
          tick: barStartTick,
          bytes: [
            0xff,
            0x51,
            0x03,
            (usPerBeat >> 16) & 0xff,
            (usPerBeat >> 8) & 0xff,
            usPerBeat & 0xff,
          ],
        });
        mvBeatsAccum += mt.beatsInMeasure;
      }
    } else {
      const usPerBeat = Math.round(60_000_000 / Math.max(30, sc.tempo));
      tempoEvents.push({
        tick: tickOffset,
        bytes: [
          0xff,
          0x51,
          0x03,
          (usPerBeat >> 16) & 0xff,
          (usPerBeat >> 8) & 0xff,
          usPerBeat & 0xff,
        ],
      });
      for (let b = 0; b < sc.barCount; b++) {
        barTickStarts.push(tickOffset + b * sc.beatsPerMeasure * ppq);
      }
      mvBeatsAccum = sc.barCount * sc.beatsPerMeasure;
    }

    sc.staves.forEach((stave, sIdx) => {
      const key = stave.actorId || `stave-${sIdx}`;
      if (!actorEvents.has(key)) {
        actorOrder.push(key);
        actorProgram.set(key, stave.instrument.gmProgram);
        actorEvents.set(key, []);
      }
      const ch = actorOrder.indexOf(key) % 15;
      const evs = actorEvents.get(key)!;
      if (evs.length === 0) {
        evs.push({ tick: 0, bytes: [0xc0 | ch, (actorProgram.get(key) ?? 0) & 0x7f] });
      }

      for (const m of stave.measures) {
        const mTick =
          barTickStarts[m.measureIndex] ??
          tickOffset + m.measureIndex * sc.beatsPerMeasure * ppq;
        for (const n of m.notes) {
          const onTick = Math.round(mTick + n.startBeat * ppq);
          const offTick = Math.max(onTick + 24, Math.round(onTick + n.durationBeats * ppq));
          evs.push({
            tick: onTick,
            bytes: [0x90 | ch, n.midi & 0x7f, Math.max(1, Math.min(127, n.velocity))],
          });
          evs.push({
            tick: offTick,
            bytes: [0x80 | ch, n.midi & 0x7f, 0],
          });
        }
      }
    });

    tickOffset += Math.round((mvBeatsAccum + 2) * ppq);
  }

  const tracks: number[][] = [makeMidiTrackChunk(tempoEvents)];
  for (const key of actorOrder) {
    tracks.push(makeMidiTrackChunk(actorEvents.get(key) ?? []));
  }

  const numTracks = tracks.length;
  const header = [
    0x4d,
    0x54,
    0x68,
    0x64,
    0x00,
    0x00,
    0x00,
    0x06,
    0x00,
    0x01,
    (numTracks >> 8) & 0xff,
    numTracks & 0xff,
    (ppq >> 8) & 0xff,
    ppq & 0xff,
  ];

  const flat = [...header, ...tracks.flat()];
  return new Uint8Array(flat);
}
