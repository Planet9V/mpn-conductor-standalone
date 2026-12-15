import { spawn } from "child_process";
import type { DialogueCueSheet } from "@/lib/play-script-parser";
import type { DramaticBeatSegment } from "@/lib/dialogue-tempo-map";

const TARGET_SAMPLE_RATE = 24000;

export interface StereoPcmBuffer {
  left: Float32Array;
  right: Float32Array;
  sampleRate: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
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
    const l = pcm.readInt16LE((i * numChannels) * 2) / 32768;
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

  // Linear resample to TARGET_SAMPLE_RATE
  const ratio = sampleRate / TARGET_SAMPLE_RATE;
  const outFrames = Math.max(1, Math.floor(srcFrames / ratio));
  const outL = new Float32Array(outFrames);
  const outR = new Float32Array(outFrames);
  for (let i = 0; i < outFrames; i++) {
    const pos = i * ratio;
    const i0 = Math.min(srcFrames - 1, Math.floor(pos));
    const i1 = Math.min(srcFrames - 1, i0 + 1);
    const frac = pos - i0;
    outL[i] = srcL[i0] + (srcL[i1] - srcL[i0]) * frac;
    outR[i] = srcR[i0] + (srcR[i1] - srcR[i0]) * frac;
  }
  return { left: outL, right: outR, sampleRate: TARGET_SAMPLE_RATE };
}

/**
 * Decodes any encoded audio buffer (MP3, WAV, OGG, AAC) to 24kHz stereo Float32Array
 * via a fast native WAV parser or piped /usr/bin/ffmpeg (zero temporary files).
 */
export async function decodeAudioBufferToStereoFloat(
  raw: Buffer,
  mimeType?: string
): Promise<StereoPcmBuffer> {
  const nativeWav = parseRiffWavToStereoFloat(raw);
  if (nativeWav) return nativeWav;

  const inputFormatArgs: string[] = [];
  if (mimeType?.includes("mpeg") || mimeType?.includes("mp3")) {
    inputFormatArgs.push("-f", "mp3");
  } else if (mimeType?.includes("ogg")) {
    inputFormatArgs.push("-f", "ogg");
  }

  const pcmBuf = await new Promise<Buffer>((resolve, reject) => {
    const proc = spawn(
      "/usr/bin/ffmpeg",
      [
        "-hide_banner",
        "-loglevel",
        "error",
        ...inputFormatArgs,
        "-i",
        "pipe:0",
        "-ac",
        "2",
        "-ar",
        String(TARGET_SAMPLE_RATE),
        "-f",
        "s16le",
        "pipe:1",
      ],
      { stdio: ["pipe", "pipe", "pipe"] }
    );

    const outChunks: Buffer[] = [];
    const errChunks: Buffer[] = [];
    proc.stdout.on("data", (d: Buffer) => outChunks.push(d));
    proc.stderr.on("data", (d: Buffer) => errChunks.push(d));
    proc.on("error", (err) => reject(err));
    proc.on("close", (code) => {
      if (code !== 0) {
        const errMsg = Buffer.concat(errChunks).toString("utf8").trim();
        reject(new Error(`ffmpeg decode failed (${code}): ${errMsg}`));
        return;
      }
      resolve(Buffer.concat(outChunks));
    });

    proc.stdin.on("error", () => {
      // Ignore EPIPE if ffmpeg closes stdin early
    });
    proc.stdin.end(raw);
  });

  const frames = Math.floor(pcmBuf.length / 4);
  const left = new Float32Array(frames);
  const right = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    left[i] = pcmBuf.readInt16LE(i * 4) / 32768;
    right[i] = pcmBuf.readInt16LE(i * 4 + 2) / 32768;
  }
  return { left, right, sampleRate: TARGET_SAMPLE_RATE };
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
      // Keep 280ms natural hall tail after final audible chord
      return Math.min(buf.left.length, end + Math.round(sr * 0.28));
    }
  }
  return buf.left.length;
}

/**
 * Finds the lowest-energy rhythmic valley within ±searchSec of targetFrame so
 * musical splices never chop through a percussive or bowed transient.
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
    // Prefer low energy close to targetFrame
    const distPenalty = Math.abs(pos - targetFrame) / Math.max(1, radius) * 0.12;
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
 * Fits a single Lyria recording precisely to `targetDurationSec` by splicing Lyria's
 * OWN real musical ending cadence (final ~4.5s) onto the beat-aligned body cut so
 * the music resolves naturally with zero overhang and zero abrupt fade-out.
 */
export function fitSingleTrackWithCadenceSplice(
  track: StereoPcmBuffer,
  targetDurationSec: number
): StereoPcmBuffer {
  const sr = track.sampleRate;
  const targetFrames = Math.max(Math.round(sr * 2.0), Math.round(targetDurationSec * sr));
  const realEnd = detectRealAudioEndFrame(track);
  const trimmed: StereoPcmBuffer = {
    left: track.left.subarray(0, realEnd),
    right: track.right.subarray(0, realEnd),
    sampleRate: sr,
  };

  // Already within ±0.35s of target: gently shape fade-out and return exact length
  if (trimmed.left.length <= targetFrames + Math.round(sr * 0.35)) {
    const outL = new Float32Array(targetFrames);
    const outR = new Float32Array(targetFrames);
    const copyLen = Math.min(trimmed.left.length, targetFrames);
    outL.set(trimmed.left.subarray(0, copyLen), 0);
    outR.set(trimmed.right.subarray(0, copyLen), 0);
    const fadeLen = Math.min(copyLen, Math.round(sr * 0.35));
    for (let i = 0; i < fadeLen; i++) {
      const w = i / Math.max(1, fadeLen);
      outL[copyLen - 1 - i] *= w;
      outR[copyLen - 1 - i] *= w;
    }
    return { left: outL, right: outR, sampleRate: sr };
  }

  // Track is longer than target: splice real ending cadence onto beat-aligned body!
  const desiredTailSec = clamp(targetDurationSec * 0.24, 3.0, 5.2);
  const desiredXfadeSec = clamp(desiredTailSec * 0.35, 1.0, 1.8);
  const tailFrames = Math.min(
    Math.floor(trimmed.left.length * 0.4),
    Math.round(desiredTailSec * sr)
  );
  const xfadeFrames = Math.min(
    Math.floor(tailFrames * 0.45),
    Math.round(desiredXfadeSec * sr)
  );

  const idealBodyEnd = targetFrames - tailFrames + xfadeFrames;
  if (idealBodyEnd <= xfadeFrames + Math.round(sr * 1.0)) {
    // Very short target: use ending cadence directly with gentle fade-in
    const start = Math.max(0, trimmed.left.length - targetFrames);
    const outL = trimmed.left.slice(start, start + targetFrames);
    const outR = trimmed.right.slice(start, start + targetFrames);
    const fadeIn = Math.min(outL.length, Math.round(sr * 0.25));
    for (let i = 0; i < fadeIn; i++) {
      const w = i / Math.max(1, fadeIn);
      outL[i] *= w;
      outR[i] *= w;
    }
    return { left: outL, right: outR, sampleRate: sr };
  }

  const cutFrame = findNearestLowTransientCut(trimmed, idealBodyEnd, 0.75);
  const tailStart = Math.max(cutFrame, trimmed.left.length - tailFrames);

  const body: StereoPcmBuffer = {
    left: trimmed.left.subarray(0, cutFrame),
    right: trimmed.right.subarray(0, cutFrame),
    sampleRate: sr,
  };
  const cadenceTail: StereoPcmBuffer = {
    left: trimmed.left.subarray(tailStart),
    right: trimmed.right.subarray(tailStart),
    sampleRate: sr,
  };

  const joined = crossfadeStereoSegments(body, cadenceTail, xfadeFrames);

  // Final micro-trim or pad to hit exact targetFrames cleanly
  if (Math.abs(joined.left.length - targetFrames) <= Math.round(sr * 0.12)) {
    return joined;
  }
  const finalL = new Float32Array(targetFrames);
  const finalR = new Float32Array(targetFrames);
  const copyLen = Math.min(joined.left.length, targetFrames);
  finalL.set(joined.left.subarray(0, copyLen), 0);
  finalR.set(joined.right.subarray(0, copyLen), 0);
  const endFade = Math.min(copyLen, Math.round(sr * 0.25));
  for (let i = 0; i < endFade; i++) {
    const w = i / Math.max(1, endFade);
    finalL[copyLen - 1 - i] *= w;
    finalR[copyLen - 1 - i] *= w;
  }
  return { left: finalL, right: finalR, sampleRate: sr };
}

function normalizeStereoBroadcast(buf: StereoPcmBuffer, targetRms = 0.16): void {
  let sq = 0;
  const n = buf.left.length;
  for (let i = 0; i < n; i++) {
    sq += buf.left[i] * buf.left[i] + buf.right[i] * buf.right[i];
  }
  const rms = n > 0 ? Math.sqrt(sq / (2 * n)) : 0;
  const gain = rms > 1e-5 ? clamp(targetRms / rms, 0.25, 4.5) : 1.0;
  const ceiling = 0.94;
  for (let i = 0; i < n; i++) {
    let l = buf.left[i] * gain;
    let r = buf.right[i] * gain;
    if (Math.abs(l) > 0.84) l = ceiling * Math.tanh(l / ceiling);
    if (Math.abs(r) > 0.84) r = ceiling * Math.tanh(r / ceiling);
    buf.left[i] = clamp(l, -0.96, 0.96);
    buf.right[i] = clamp(r, -0.96, 0.96);
  }
}

/**
 * Stitches 1–3 key- and tempo-locked Lyria dramatic beat recordings onto the exact
 * `DialogueCueSheet` timeline with beat-valley equal-power crossfades at dramatic
 * turning points and Lyria's real ending cadence spliced onto the final bar.
 */
export async function spliceLyriaBeatsToCueSheet(args: {
  beatTracks: Array<{ audioBuffer: Buffer; mimeType: string }>;
  targetDurationSec: number;
  cueSheet?: DialogueCueSheet | null;
  beats?: DramaticBeatSegment[];
}): Promise<{
  wavBuffer: Buffer;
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

  normalizeStereoBroadcast(master, 0.16);
  const wavBuffer = encodeStereoFloatToWavBuffer(master);
  const durationSec = Number((master.left.length / master.sampleRate).toFixed(2));
  const tailSyncErrorSec = Number(Math.abs(durationSec - targetSec).toFixed(3));

  return {
    wavBuffer,
    durationSec,
    tailSyncErrorSec,
  };
}
