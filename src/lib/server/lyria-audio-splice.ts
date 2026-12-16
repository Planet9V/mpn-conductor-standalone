import type { DialogueCueSheet } from "@/lib/play-script-parser";
import type { DramaticBeatSegment } from "@/lib/dialogue-tempo-map";

/**
 * Native 48 kHz studio stereo sample rate matching Lyria 3 Pro's native output.
 * Keeping 48 kHz end-to-end preserves full orchestral brilliance (up to 24 kHz Nyquist)
 * and eliminates downsampling aliasing artifacts.
 */
const TARGET_SAMPLE_RATE = 48000;

function isLikelyMp3Buffer(raw: Buffer, mimeType?: string): boolean {
  const mt = (mimeType || "").toLowerCase();
  if (mt.includes("mpeg") || mt.includes("mp3")) return true;
  if (raw.length >= 3 && raw.toString("ascii", 0, 3) === "ID3") return true;
  if (raw.length >= 2 && raw[0] === 0xff && (raw[1] & 0xe0) === 0xe0) return true;
  return false;
}

export interface StereoPcmBuffer {
  left: Float32Array;
  right: Float32Array;
  sampleRate: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * 4-point Catmull-Rom cubic interpolation for smooth, alias-free resampling.
 */
function cubicSample(arr: Float32Array, pos: number): number {
  const n = arr.length;
  if (n === 0) return 0;
  const i1 = Math.max(0, Math.min(n - 1, Math.floor(pos)));
  const t = pos - i1;
  const i0 = Math.max(0, i1 - 1);
  const i2 = Math.min(n - 1, i1 + 1);
  const i3 = Math.min(n - 1, i1 + 2);
  const p0 = arr[i0];
  const p1 = arr[i1];
  const p2 = arr[i2];
  const p3 = arr[i3];
  const a0 = -0.5 * p0 + 1.5 * p1 - 1.5 * p2 + 0.5 * p3;
  const a1 = p0 - 2.5 * p1 + 2.0 * p2 - 0.5 * p3;
  const a2 = -0.5 * p0 + 0.5 * p2;
  const a3 = p1;
  return ((a0 * t + a1) * t + a2) * t + a3;
}

function resampleFloatChannel(
  input: Float32Array,
  fromRate: number,
  toRate: number
): Float32Array {
  if (fromRate === toRate || input.length === 0) return input;
  const ratio = fromRate / toRate;
  const outFrames = Math.max(1, Math.round(input.length / ratio));
  const out = new Float32Array(outFrames);
  for (let i = 0; i < outFrames; i++) {
    out[i] = cubicSample(input, i * ratio);
  }
  return out;
}

function parseRiffWavToStereoFloat(raw: Buffer): StereoPcmBuffer | null {
  if (
    raw.length < 44 ||
    raw.toString("ascii", 0, 4) !== "RIFF" ||
    raw.toString("ascii", 8, 12) !== "WAVE"
  ) {
    return null;
  }

  let sampleRate = TARGET_SAMPLE_RATE;
  let numChannels = 2;
  let bitsPerSample = 16;
  let audioFormat = 1;
  let offset = 12;
  const dataChunks: Buffer[] = [];

  while (offset + 8 <= raw.length) {
    const chunkId = raw.toString("ascii", offset, offset + 4);
    const chunkSize = raw.readUInt32LE(offset + 4);
    const dataStart = offset + 8;
    const dataEnd = Math.min(raw.length, dataStart + chunkSize);

    if (chunkId === "fmt " && chunkSize >= 16 && dataEnd - dataStart >= 16) {
      audioFormat = raw.readUInt16LE(dataStart);
      numChannels = raw.readUInt16LE(dataStart + 2) || 1;
      sampleRate = raw.readUInt32LE(dataStart + 4) || TARGET_SAMPLE_RATE;
      bitsPerSample = raw.readUInt16LE(dataStart + 14) || 16;
    } else if (chunkId === "data") {
      dataChunks.push(raw.subarray(dataStart, dataEnd));
    }
    offset = dataStart + chunkSize + (chunkSize % 2);
  }

  if (audioFormat !== 1 || bitsPerSample !== 16 || dataChunks.length === 0) {
    return null;
  }

  const pcm = Buffer.concat(dataChunks);
  const srcFrames = Math.floor(pcm.length / (2 * numChannels));
  const srcL = new Float32Array(srcFrames);
  const srcR = new Float32Array(srcFrames);
  for (let i = 0; i < srcFrames; i++) {
    const l = pcm.readInt16LE(i * numChannels * 2) / 32768;
    const r =
      numChannels > 1
        ? pcm.readInt16LE((i * numChannels + 1) * 2) / 32768
        : l;
    srcL[i] = l;
    srcR[i] = r;
  }

  if (sampleRate === TARGET_SAMPLE_RATE) {
    return { left: srcL, right: srcR, sampleRate: TARGET_SAMPLE_RATE };
  }

  return {
    left: resampleFloatChannel(srcL, sampleRate, TARGET_SAMPLE_RATE),
    right: resampleFloatChannel(srcR, sampleRate, TARGET_SAMPLE_RATE),
    sampleRate: TARGET_SAMPLE_RATE,
  };
}

/**
 * Pure in-process WebAssembly MP3 decoder (mpg123-decoder) requiring zero OS binaries.
 * Works identically on Cloud Run, Alpine, Debian, macOS, and serverless runtimes.
 */
async function decodeMp3BufferInProcess(raw: Buffer): Promise<StereoPcmBuffer> {
  const { MPEGDecoder } = await import("mpg123-decoder");
  const decoder = new MPEGDecoder();
  try {
    await decoder.ready;
    const decoded = decoder.decode(
      new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength)
    );
    const channelData = decoded.channelData;
    const srcRate = decoded.sampleRate || TARGET_SAMPLE_RATE;
    if (!channelData || channelData.length === 0 || decoded.samplesDecoded === 0) {
      throw new Error("In-process MP3 decoder returned 0 audio frames.");
    }
    const rawL = new Float32Array(channelData[0]);
    const rawR =
      channelData.length > 1
        ? new Float32Array(channelData[1])
        : new Float32Array(rawL);

    if (srcRate === TARGET_SAMPLE_RATE) {
      return { left: rawL, right: rawR, sampleRate: TARGET_SAMPLE_RATE };
    }
    return {
      left: resampleFloatChannel(rawL, srcRate, TARGET_SAMPLE_RATE),
      right: resampleFloatChannel(rawR, srcRate, TARGET_SAMPLE_RATE),
      sampleRate: TARGET_SAMPLE_RATE,
    };
  } finally {
    decoder.free();
  }
}

/**
 * Decodes WAV or MP3 audio buffers to native 48 kHz stereo Float32Array completely in-process
 * (zero OS binaries or child processes required).
 */
export async function decodeAudioBufferToStereoFloat(
  raw: Buffer,
  mimeType?: string
): Promise<StereoPcmBuffer> {
  const nativeWav = parseRiffWavToStereoFloat(raw);
  if (nativeWav) return nativeWav;

  if (isLikelyMp3Buffer(raw, mimeType)) {
    return decodeMp3BufferInProcess(raw);
  }

  throw new Error(
    `Unsupported audio format (${mimeType || "unknown"}) for in-process cue-sheet alignment.`
  );
}

export function encodeStereoFloatToWavBuffer(buf: StereoPcmBuffer): Buffer {
  const numFrames = Math.min(buf.left.length, buf.right.length);
  const numChannels = 2;
  const bitsPerSample = 16;
  const blockAlign = numChannels * (bitsPerSample / 8);
  const byteRate = buf.sampleRate * blockAlign;
  const dataSize = numFrames * blockAlign;
  const out = Buffer.alloc(44 + dataSize);

  out.write("RIFF", 0, "ascii");
  out.writeUInt32LE(36 + dataSize, 4);
  out.write("WAVE", 8, "ascii");
  out.write("fmt ", 12, "ascii");
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(numChannels, 22);
  out.writeUInt32LE(buf.sampleRate, 24);
  out.writeUInt32LE(byteRate, 28);
  out.writeUInt16LE(blockAlign, 32);
  out.writeUInt16LE(bitsPerSample, 34);
  out.write("data", 36, "ascii");
  out.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    const l = clamp(buf.left[i], -1, 1);
    const r = clamp(buf.right[i], -1, 1);
    out.writeInt16LE(l < 0 ? Math.round(l * 32768) : Math.round(l * 32767), offset);
    out.writeInt16LE(r < 0 ? Math.round(r * 32768) : Math.round(r * 32767), offset + 2);
    offset += 4;
  }

  return out;
}

/**
 * Pure-JS in-process MP3 encoder (@breezystack/lamejs) requiring zero OS binaries.
 * Yields to the Node.js event loop every ~40 MP3 frames (~1s of audio) so
 * keepalive heartbeats, health checks, and concurrent requests never stall.
 */
async function encodeStereoFloatToMp3InProcess(
  buf: StereoPcmBuffer,
  bitrateKbps = 192
): Promise<Buffer> {
  const lameMod = await import("@breezystack/lamejs");
  const Mp3EncoderCtor =
    lameMod.Mp3Encoder ??
    (lameMod as unknown as { default?: { Mp3Encoder?: typeof lameMod.Mp3Encoder } }).default
      ?.Mp3Encoder;
  if (!Mp3EncoderCtor) {
    throw new Error("Pure-JS MP3 encoder unavailable.");
  }

  const numFrames = Math.min(buf.left.length, buf.right.length);
  const leftInt16 = new Int16Array(numFrames);
  const rightInt16 = new Int16Array(numFrames);
  for (let i = 0; i < numFrames; i++) {
    const l = clamp(buf.left[i], -1, 1);
    const r = clamp(buf.right[i], -1, 1);
    leftInt16[i] = l < 0 ? Math.round(l * 32768) : Math.round(l * 32767);
    rightInt16[i] = r < 0 ? Math.round(r * 32768) : Math.round(r * 32767);
  }

  const encoder = new Mp3EncoderCtor(2, buf.sampleRate, bitrateKbps);
  const chunks: Buffer[] = [];
  const blockSize = 1152;
  let blocksEncoded = 0;
  for (let i = 0; i < numFrames; i += blockSize) {
    const end = Math.min(numFrames, i + blockSize);
    const encoded = encoder.encodeBuffer(
      leftInt16.subarray(i, end),
      rightInt16.subarray(i, end)
    );
    if (encoded.length > 0) {
      chunks.push(Buffer.from(encoded));
    }
    blocksEncoded += 1;
    if (blocksEncoded % 40 === 0) {
      await new Promise<void>((resolve) => setImmediate(resolve));
    }
  }
  const flushed = encoder.flush();
  if (flushed.length > 0) {
    chunks.push(Buffer.from(flushed));
  }
  return Buffer.concat(chunks);
}

/**
 * Encodes a 48 kHz stereo Float32 buffer into a compact, studio-transparent MP3
 * completely in-process via pure-JS lamejs (zero OS binaries or child processes).
 */
export async function encodeStereoFloatToMp3Buffer(
  buf: StereoPcmBuffer,
  bitrateKbps = 192
): Promise<Buffer> {
  return encodeStereoFloatToMp3InProcess(buf, bitrateKbps);
}

/**
 * Walks backward past trailing digital silence (-44 dBFS) to locate the real
 * musical ending cadence of a Lyria recording.
 */
export function detectRealAudioEndFrame(buf: StereoPcmBuffer): number {
  const sr = buf.sampleRate;
  const win = Math.max(1, Math.round(sr * 0.02));
  const threshold = 0.0063; // ~ -44 dBFS
  for (let i = buf.left.length - win; i >= 0; i -= win) {
    let sq = 0;
    const end = Math.min(buf.left.length, i + win);
    for (let j = i; j < end; j++) {
      const m = 0.5 * (buf.left[j] + buf.right[j]);
      sq += m * m;
    }
    const rms = Math.sqrt(sq / Math.max(1, end - i));
    if (rms >= threshold) {
      // Keep 320ms natural hall tail after final audible chord
      return Math.min(buf.left.length, end + Math.round(sr * 0.32));
    }
  }
  return buf.left.length;
}

/**
 * Finds the lowest-energy rhythmic valley within ±searchSec of targetFrame so
 * musical transitions never chop through a percussive or bowed transient.
 */
export function findNearestLowTransientCut(
  buf: StereoPcmBuffer,
  targetFrame: number,
  searchSec = 0.85
): number {
  const sr = buf.sampleRate;
  const win = Math.max(1, Math.round(sr * 0.025));
  const radius = Math.round(searchSec * sr);
  const start = Math.max(win, targetFrame - radius);
  const end = Math.min(buf.left.length - win, targetFrame + radius);
  if (end <= start) return clamp(targetFrame, 0, buf.left.length);

  let bestFrame = clamp(targetFrame, start, end);
  let bestScore = Infinity;

  for (let pos = start; pos <= end; pos += win) {
    let sq = 0;
    for (let j = pos; j < pos + win; j++) {
      const m = 0.5 * (buf.left[j] + buf.right[j]);
      sq += m * m;
    }
    const rms = Math.sqrt(sq / win);
    const distPenalty = (Math.abs(pos - targetFrame) / Math.max(1, radius)) * 0.12;
    const score = rms + distPenalty;
    if (score < bestScore) {
      bestScore = score;
      bestFrame = pos;
    }
  }
  return bestFrame;
}

/**
 * Equal-power cosine crossfade joining segment A into segment B over xfadeFrames.
 */
export function crossfadeStereoSegments(
  a: StereoPcmBuffer,
  b: StereoPcmBuffer,
  xfadeFrames: number
): StereoPcmBuffer {
  const sr = a.sampleRate;
  const xf = Math.max(
    0,
    Math.min(xfadeFrames, Math.floor(a.left.length * 0.45), Math.floor(b.left.length * 0.45))
  );
  const outLen = a.left.length + b.left.length - xf;
  const outL = new Float32Array(outLen);
  const outR = new Float32Array(outLen);

  const aPure = a.left.length - xf;
  outL.set(a.left.subarray(0, aPure), 0);
  outR.set(a.right.subarray(0, aPure), 0);

  for (let i = 0; i < xf; i++) {
    const t = i / Math.max(1, xf);
    const gA = Math.cos(t * Math.PI * 0.5);
    const gB = Math.sin(t * Math.PI * 0.5);
    outL[aPure + i] = a.left[aPure + i] * gA + b.left[i] * gB;
    outR[aPure + i] = a.right[aPure + i] * gA + b.right[i] * gB;
  }

  outL.set(b.left.subarray(xf), a.left.length);
  outR.set(b.right.subarray(xf), a.right.length);

  return { left: outL, right: outR, sampleRate: sr };
}

/**
 * Fits a single cohesive Lyria recording precisely to `targetDurationSec` WITHOUT
 * ever crossfading two unrelated musical passages on top of each other.
 *
 * Keeps one uninterrupted musical take from frame 0 to `targetDurationSec`, then
 * shapes the final 2.0–3.2s with a lush concert-hall diminuendo (raised-cosine S-curve
 * amplitude taper paired with gentle progressive air-absorption high-frequency warmth).
 * Result: exact spoken-cue-sheet duration lock, zero harmonic clashes, zero double melodies.
 */
export function fitSingleTrackWithCadenceSplice(
  track: StereoPcmBuffer,
  targetDurationSec: number
): StereoPcmBuffer {
  const sr = track.sampleRate;
  const targetFrames = Math.max(Math.round(sr * 2.0), Math.round(targetDurationSec * sr));
  const realEnd = detectRealAudioEndFrame(track);
  const trimmedLen = Math.max(1, realEnd);

  const outL = new Float32Array(targetFrames);
  const outR = new Float32Array(targetFrames);
  const copyLen = Math.min(trimmedLen, targetFrames);
  outL.set(track.left.subarray(0, copyLen), 0);
  outR.set(track.right.subarray(0, copyLen), 0);

  // Subtle 20ms click-free fade-in at frame 0
  const fadeInLen = Math.min(copyLen, Math.round(sr * 0.02));
  for (let i = 0; i < fadeInLen; i++) {
    const w = 0.5 - 0.5 * Math.cos((Math.PI * i) / Math.max(1, fadeInLen));
    outL[i] *= w;
    outR[i] *= w;
  }

  // Track naturally ended at or before targetDurationSec: only apply gentle 0.35s safety tail
  if (trimmedLen <= targetFrames + Math.round(sr * 0.35)) {
    const tailLen = Math.min(copyLen, Math.round(sr * 0.35));
    const tailStart = copyLen - tailLen;
    for (let i = 0; i < tailLen; i++) {
      const u = i / Math.max(1, tailLen);
      const env = 0.5 * (1 + Math.cos(Math.PI * u));
      outL[tailStart + i] *= env;
      outR[tailStart + i] *= env;
    }
    return { left: outL, right: outR, sampleRate: sr };
  }

  // Track continues past targetDurationSec: apply concert-hall musical diminuendo
  // with smooth raised-cosine amplitude curve + gentle progressive warm air-absorption LPF
  const dimSec = clamp(targetDurationSec * 0.16, 2.0, 3.2);
  const dimFrames = Math.min(Math.floor(copyLen * 0.4), Math.round(dimSec * sr));
  const dimStart = copyLen - dimFrames;

  let lpL = outL[Math.max(0, dimStart - 1)] ?? 0;
  let lpR = outR[Math.max(0, dimStart - 1)] ?? 0;

  for (let i = 0; i < dimFrames; i++) {
    const idx = dimStart + i;
    const u = i / Math.max(1, dimFrames); // 0 -> 1

    // Raised-cosine S-curve diminuendo (smooth, unhurried concert-hall decay)
    const cosEnv = 0.5 * (1 + Math.cos(Math.PI * u));
    const amp = Math.pow(cosEnv, 1.15);

    // Progressive concert-hall air absorption: cutoff glides smoothly from 18 kHz -> 1.4 kHz
    const fc = 18000 * Math.pow(1400 / 18000, u * u);
    const alpha = 1 - Math.exp((-2 * Math.PI * fc) / sr);

    lpL += alpha * (outL[idx] - lpL);
    lpR += alpha * (outR[idx] - lpR);

    // Blend progressively from full-bandwidth into warm hall-absorbed tail
    const warmMix = u * 0.82;
    const sigL = outL[idx] * (1 - warmMix) + lpL * warmMix;
    const sigR = outR[idx] * (1 - warmMix) + lpR * warmMix;

    outL[idx] = sigL * amp;
    outR[idx] = sigR * amp;
  }

  return { left: outL, right: outR, sampleRate: sr };
}

function normalizeStereoBroadcast(buf: StereoPcmBuffer, targetRms = 0.15): void {
  let sq = 0;
  const n = buf.left.length;
  for (let i = 0; i < n; i++) {
    sq += buf.left[i] * buf.left[i] + buf.right[i] * buf.right[i];
  }
  const rms = n > 0 ? Math.sqrt(sq / (2 * n)) : 0;
  const gain = rms > 1e-5 ? clamp(targetRms / rms, 0.35, 3.0) : 1.0;
  const ceiling = 0.96;
  for (let i = 0; i < n; i++) {
    let l = buf.left[i] * gain;
    let r = buf.right[i] * gain;
    if (Math.abs(l) > 0.9) l = ceiling * Math.tanh(l / ceiling);
    if (Math.abs(r) > 0.9) r = ceiling * Math.tanh(r / ceiling);
    buf.left[i] = clamp(l, -0.98, 0.98);
    buf.right[i] = clamp(r, -0.98, 0.98);
  }
}

/**
 * Fits 1 (preferred cohesive single take) or multiple Lyria recordings cleanly onto
 * the exact `DialogueCueSheet` timeline in native 48 kHz studio stereo.
 */
export async function spliceLyriaBeatsToCueSheet(args: {
  beatTracks: Array<{ audioBuffer: Buffer; mimeType: string }>;
  targetDurationSec: number;
  cueSheet?: DialogueCueSheet | null;
  beats?: DramaticBeatSegment[];
}): Promise<{
  wavBuffer: Buffer;
  masterBuffer: StereoPcmBuffer;
  durationSec: number;
  tailSyncErrorSec: number;
}> {
  const decoded = await Promise.all(
    args.beatTracks.map((t) =>
      decodeAudioBufferToStereoFloat(t.audioBuffer, t.mimeType)
    )
  );

  const targetSec = Math.max(
    4.0,
    args.cueSheet?.totalTargetSec ?? args.targetDurationSec
  );

  let master: StereoPcmBuffer;
  if (decoded.length === 1 || !args.beats || args.beats.length !== decoded.length) {
    master = fitSingleTrackWithCadenceSplice(decoded[0], targetSec);
  } else {
    const sr = TARGET_SAMPLE_RATE;
    const xfadeSec = 1.35;
    const xfadeFrames = Math.round(xfadeSec * sr);

    let acc: StereoPcmBuffer | null = null;
    for (let i = 0; i < decoded.length; i++) {
      const seg = decoded[i];
      const beat = args.beats[i];
      const isLast = i === decoded.length - 1;

      if (!isLast) {
        const desiredSec = beat.durationSec + xfadeSec * 0.5;
        const desiredFrames = Math.min(
          seg.left.length,
          Math.max(Math.round(sr * 2.5), Math.round(desiredSec * sr))
        );
        const cut = findNearestLowTransientCut(seg, desiredFrames, 0.65);
        const slice: StereoPcmBuffer = {
          left: seg.left.subarray(0, cut),
          right: seg.right.subarray(0, cut),
          sampleRate: sr,
        };
        acc = acc ? crossfadeStereoSegments(acc, slice, xfadeFrames) : slice;
      } else {
        const currentDurSec = acc ? acc.left.length / sr : 0;
        const remainingSec = Math.max(
          4.0,
          targetSec - currentDurSec + (acc ? xfadeSec : 0)
        );
        const finalFitted = fitSingleTrackWithCadenceSplice(seg, remainingSec);
        acc = acc ? crossfadeStereoSegments(acc, finalFitted, xfadeFrames) : finalFitted;
      }
    }

    master = acc ?? fitSingleTrackWithCadenceSplice(decoded[0], targetSec);
  }

  normalizeStereoBroadcast(master, 0.15);
  const wavBuffer = encodeStereoFloatToWavBuffer(master);
  const durationSec = Number((master.left.length / master.sampleRate).toFixed(2));
  const tailSyncErrorSec = Number(Math.abs(durationSec - targetSec).toFixed(3));

  return {
    wavBuffer,
    masterBuffer: master,
    durationSec,
    tailSyncErrorSec,
  };
}
