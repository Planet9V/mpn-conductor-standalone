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
  targetRms = 0.16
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
    preRms > 1e-6 ? Math.min(12, Math.max(0.1, targetRms / preRms)) : 1;

  let postPeak = 0;
  const ceiling = 0.99;
  for (const ch of channels) {
    for (let i = 0; i < ch.length; i++) {
      let sample = ch[i] * appliedGain;
      // Soft knee hyperbolic tangent limiter keeps all peaks safely <= 0.995
      if (Math.abs(sample) > 0.85) {
        sample = ceiling * Math.tanh(sample / ceiling);
      }
      if (sample > 0.995) sample = 0.995;
      if (sample < -0.995) sample = -0.995;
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

function resampleChannel(
  input: Float32Array,
  fromRate: number,
  toRate: number
): Float32Array {
  if (fromRate === toRate || input.length === 0) return input;
  const ratio = fromRate / toRate;
  const outLen = Math.max(1, Math.round(input.length / ratio));
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const a = input[Math.min(idx, input.length - 1)];
    const b = input[Math.min(idx + 1, input.length - 1)];
    out[i] = a + (b - a) * frac;
  }
  return out;
}

async function decodeAnyAudioDataUrlToStereo(
  dataUrl: string,
  targetSampleRate = 24000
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
  const targetRate = 24000;
  const decoded = wavDataUrls.map((url) => {
    const { bytes } = dataUrlToBytes(url);
    const parsed = parseWavBytes(bytes);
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
  const targetRate = 24000;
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

  normalizePcmChannels([outL, outR], 0.16);
  const wavBytes = encodeStereoFloatChannelsToWavBytes(outL, outR, targetRate);
  const ab = wavBytes.buffer.slice(
    wavBytes.byteOffset,
    wavBytes.byteOffset + wavBytes.byteLength
  ) as ArrayBuffer;
  return { blob: new Blob([ab], { type: "audio/wav" }), ext: "wav" };
}

/**
 * Applies a time-varying 2nd-order peaking EQ carve at 2400 Hz (Q = 0.85) plus
 * gentle dynamic ducking underneath active voice energy, allowing the orchestra
 * to swell naturally during preludes, dramatic silences, and closing cadences.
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

  const monoVoice = new Float32Array(voiceL.length);
  for (let i = 0; i < monoVoice.length; i++) {
    monoVoice[i] = 0.5 * (voiceL[i] + voiceR[i]);
  }
  const winSec = 0.06;
  const winLen = Math.max(64, Math.floor(sampleRate * winSec));
  const carvePoints = computeVoiceEnvelopeCarvePoints(
    monoVoice,
    sampleRate,
    carveDb,
    winSec
  );

  // Peaking biquad state at 2400 Hz, Q = 0.85 (updated per 60ms window)
  const f0 = 2400;
  const Q = 0.85;
  const w0 = (2 * Math.PI * f0) / sampleRate;
  const cosW0 = Math.cos(w0);
  const alpha = Math.sin(w0) / (2 * Q);

  let b0 = 1,
    b1 = 0,
    b2 = 0,
    a1 = 0,
    a2 = 0;
  let z1L = 0,
    z2L = 0,
    z1R = 0,
    z2R = 0;

  const updatePeakingCoeffs = (gainDb: number) => {
    if (Math.abs(gainDb) < 0.08) {
      b0 = 1;
      b1 = 0;
      b2 = 0;
      a1 = 0;
      a2 = 0;
      return;
    }
    const A = Math.pow(10, gainDb / 40);
    const a0 = 1 + alpha / A;
    b0 = (1 + alpha * A) / a0;
    b1 = (-2 * cosW0) / a0;
    b2 = (1 - alpha * A) / a0;
    a1 = (-2 * cosW0) / a0;
    a2 = (1 - alpha / A) / a0;
  };

  let lastWindowIdx = -2;
  let smoothWideGain = 0.94;
  const duckFloor = Math.max(0.22, Math.min(0.95, musicDuckGain));
  const fadeOutSamples =
    effectiveMusicLen < musicL.length
      ? Math.min(Math.round(0.45 * sampleRate), Math.floor(effectiveMusicLen / 4))
      : 0;

  for (let i = 0; i < effectiveMusicLen; i++) {
    let curCarveDb = 0;
    let activity = 0;
    if (i >= voiceOffsetFrames && i < voiceEndFrames && carvePoints.length > 0) {
      const vIdx = Math.min(
        carvePoints.length - 1,
        Math.floor((i - voiceOffsetFrames) / winLen)
      );
      if (vIdx !== lastWindowIdx) {
        lastWindowIdx = vIdx;
        curCarveDb = carvePoints[vIdx]?.gainDb ?? 0;
        updatePeakingCoeffs(curCarveDb);
      } else {
        curCarveDb = carvePoints[vIdx]?.gainDb ?? 0;
      }
      activity = carveDb < -0.1 ? Math.min(1, curCarveDb / carveDb) : 0;
    } else if (lastWindowIdx !== -1) {
      lastWindowIdx = -1;
      updatePeakingCoeffs(0);
    }

    // Orchestra swells to 0.94 in preludes/pauses/cadence and breathes smoothly to duckFloor under active speech
    const targetWideGain = 0.94 - activity * (0.94 - duckFloor);
    smoothWideGain += (targetWideGain - smoothWideGain) * 0.0025;

    let envTail = 1;
    if (fadeOutSamples > 0 && i >= effectiveMusicLen - fadeOutSamples) {
      const u = (effectiveMusicLen - i) / fadeOutSamples;
      envTail = 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, u)));
    }

    const xL = musicL[i];
    const yL = b0 * xL + z1L;
    z1L = b1 * xL - a1 * yL + z2L;
    z2L = b2 * xL - a2 * yL;

    const xR = musicR[i];
    const yR = b0 * xR + z1R;
    z1R = b1 * xR - a1 * yR + z2R;
    z2R = b2 * xR - a2 * yR;

    const g = smoothWideGain * envTail;
    outL[i] += yL * g;
    outR[i] += yR * g;
  }

  for (let i = 0; i < voiceL.length; i++) {
    outL[voiceOffsetFrames + i] += voiceL[i] * 0.98;
    outR[voiceOffsetFrames + i] += voiceR[i] * 0.98;
  }

  return { left: outL, right: outR };
}

export async function mixMusicAndVoiceScenesToWavBlob(args: {
  scenes: Array<{
    musicDataUrl?: string | null;
    voiceDataUrl?: string | null;
    cueSheet?: DialogueCueSheet | null;
    hasBakedPrelude?: boolean;
  }>;
  voiceOffsetSec?: number;
  musicDuckGain?: number;
  sidechainCarveDb?: number;
}): Promise<Blob> {
  const targetRate = 24000;
  const defaultVoiceOffsetFrames = Math.max(
    0,
    Math.round((args.voiceOffsetSec ?? 1.5) * targetRate)
  );
  const musicDuckGain = args.musicDuckGain ?? 0.58;
  const carveDb = args.sidechainCarveDb ?? -4.5;

  const sceneBuffers: Array<{ left: Float32Array; right: Float32Array }> = [];

  for (const sc of args.scenes) {
    const music = sc.musicDataUrl
      ? await decodeAnyAudioDataUrlToStereo(sc.musicDataUrl, targetRate)
      : null;
    const voice = sc.voiceDataUrl
      ? await decodeAnyAudioDataUrlToStereo(sc.voiceDataUrl, targetRate)
      : null;

    if (music && voice) {
      const sceneOffsetFrames =
        sc.cueSheet || sc.hasBakedPrelude ? 0 : defaultVoiceOffsetFrames;
      sceneBuffers.push(
        mixMusicWithSpectralVocalCarve({
          musicL: music.left,
          musicR: music.right,
          voiceL: voice.left,
          voiceR: voice.right,
          voiceOffsetFrames: sceneOffsetFrames,
          sampleRate: targetRate,
          musicDuckGain,
          carveDb,
          cueSheet: sc.cueSheet ?? null,
        })
      );
    } else if (music) {
      sceneBuffers.push({ left: music.left, right: music.right });
    } else if (voice) {
      sceneBuffers.push({ left: voice.left, right: voice.right });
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

  normalizePcmChannels([masterL, masterR], 0.16);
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
  const targetRate = 24000;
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
