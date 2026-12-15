import { createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { ThinkingLevel, Type } from "@google/genai";
import {
  FLAGSHIP_GEMINI_MODELS,
  formatGeminiError,
  getGeminiClient,
  getGeminiTtsClient,
} from "@/lib/server/gemini-client";
import {
  completeRenderJob,
  createRenderJob,
  failRenderJob,
  updateRenderJobStage,
} from "@/lib/server/render-jobs";
import {
  estimateLinePsychometrics,
  extractPerformanceLibretto,
  type DialogueCueEntry,
  type DialogueCueSheet,
  type DialogueTransitionType,
  type LinePsychometrics,
  type PlayStagingContext,
} from "@/lib/play-script-parser";
import {
  VOCAL_FACH_SPECS,
  VOCAL_STYLES,
  findMatchingActor,
  getPerformanceLanguageSpec,
  normalizeCharacterName,
  recommendVoiceForActor,
  type ActorConfig,
  type ActorVocalProfile,
  type DramaticVoiceName,
  type PerformanceLanguageId,
  type PerformanceLanguageSpec,
  type PsychometricState,
} from "@/lib/psychometric-calculus";

type SpokenLine = ReturnType<
  typeof extractPerformanceLibretto
>["spokenLines"][number];

export const maxDuration = 180;

const SAMPLE_RATE = 24000;
const STEREO_CHANNELS = 2;
const BITS_PER_SAMPLE = 16;

interface VoicePerformBody {
  rawText?: string;
  stagingContext?: PlayStagingContext | null;
  actors?: ActorConfig[];
  psychometrics?: PsychometricState;
  /** Optional orchestral prelude lead-in before the first spoken line (default 1.5s). */
  preludeSec?: number;
  /** Legacy target duration hint (unused for artificial stretching; speech is now master clock). */
  targetDurationSec?: number;
  /** Target theatrical performance language (e.g. "en", "nl" Dutch, "de" German). */
  language?: PerformanceLanguageId;
  async?: boolean;
}

interface ParsedWav {
  pcm: Buffer;
  sampleRate: number;
  numChannels: number;
  bitsPerSample: number;
}

interface SynthesizedLineItem {
  line: SpokenLine;
  order: number;
  speaker: string;
  voiceName: DramaticVoiceName;
  actor: ActorConfig | undefined;
  linePsychometrics: LinePsychometrics;
  transitionType: DialogueTransitionType;
  isCuspRupture: boolean;
  pcmMonoFloat: Float32Array;
  speechDurationSec: number;
  stagePan: number;
}

const BCP47_BY_LANGUAGE: Record<PerformanceLanguageId, string> = {
  en: "en-US",
  nl: "nl-NL",
  de: "de-DE",
  fr: "fr-FR",
  it: "it-IT",
  es: "es-ES",
};

// Per-line LRU cache so iterative score regenerations reuse unchanged actor deliveries instantaneously
const MAX_LINE_CACHE = 120;
const lineAudioCache = new Map<string, ParsedWav>();

function getCachedLineAudio(key: string): ParsedWav | undefined {
  const hit = lineAudioCache.get(key);
  if (!hit) return undefined;
  // Refresh LRU order
  lineAudioCache.delete(key);
  lineAudioCache.set(key, hit);
  return hit;
}

function setCachedLineAudio(key: string, val: ParsedWav): void {
  if (lineAudioCache.size >= MAX_LINE_CACHE) {
    const oldest = lineAudioCache.keys().next().value;
    if (oldest) lineAudioCache.delete(oldest);
  }
  lineAudioCache.set(key, val);
}

function buildLineCacheKey(parts: Record<string, unknown>): string {
  return createHash("sha256").update(JSON.stringify(parts)).digest("hex");
}

function inferTransitionType(
  line: SpokenLine,
  nextLine: SpokenLine | undefined,
  linePsych: LinePsychometrics,
  nextPsych: LinePsychometrics | undefined
): DialogueTransitionType {
  if (line.transitionType) return line.transitionType;
  const text = line.text.trim();
  const cue = (line.cueDirection ?? "").toLowerCase();
  if (
    text.endsWith("—") ||
    text.endsWith("--") ||
    cue.includes("interrupt") ||
    cue.includes("cuts in")
  ) {
    return "interruption";
  }
  if (
    cue.includes("silence") ||
    cue.includes("long pause") ||
    (linePsych.trauma >= 0.8 && linePsych.entropy >= 0.72)
  ) {
    return "catastrophe_silence";
  }
  if (
    cue.includes("beat") ||
    cue.includes("pause") ||
    (nextPsych && Math.abs(nextPsych.trauma - linePsych.trauma) >= 0.22)
  ) {
    return "dramatic_beat";
  }
  return "normal";
}

function computeDramaturgicalPauseSec(
  transition: DialogueTransitionType,
  line: SpokenLine,
  nextLine: SpokenLine | undefined,
  isCuspRupture: boolean
): number {
  if (!nextLine) return 0;
  if (transition === "interruption") return -0.12; // Natural overlapping interruption!
  if (transition === "catastrophe_silence" || isCuspRupture) return 1.05;
  if (transition === "dramatic_beat") return 0.65;
  if (
    nextLine.speaker.toLowerCase() === line.speaker.toLowerCase()
  ) {
    return 0.24; // Natural breath between consecutive thoughts by same speaker
  }
  if (line.pace === "presto" || line.pace === "allegro") return 0.28;
  if (line.pace === "largo" || line.pace === "adagio") return 0.52;
  return 0.38;
}

function buildConversationalStyleDirective(args: {
  actor: ActorConfig | undefined;
  linePsych: LinePsychometrics;
  scenePsych: PsychometricState | undefined;
  line: SpokenLine;
  prevLine?: SpokenLine;
  langSpec?: PerformanceLanguageSpec;
}): string {
  const { actor, linePsych, line, prevLine, langSpec } = args;
  const vp = actor?.vocalProfile;
  const fachLabel = vp ? VOCAL_FACH_SPECS[vp.fach]?.label ?? "Mezzo-Soprano" : "";
  const styleDef = vp
    ? VOCAL_STYLES.find((s) => s.id === vp.mode)
    : undefined;

  let openingCue =
    "Natural, emotionally truthful stage actor delivering live dramatic dialogue with organic human breath and conversational presence — never reading character names or stage cues";
  if (vp?.mode === "art_song") {
    openingCue = `Classical ${fachLabel} art-song recital vocalist delivering lines with lyrical musical phrasing, poised breath support, and intimate chamber warmth — never reading character names or stage cues`;
  } else if (vp?.mode === "operatic") {
    openingCue = `Commanding ${fachLabel} operatic dramatic soloist projecting lines with resonant bel canto intensity, expressive sostenuto, and theatrical grandeur — never reading character names or stage cues`;
  } else if (vp?.mode === "chamber_choir") {
    openingCue = `Refined chamber-choir (${fachLabel} section) vocal ensemble intonation delivering lines with luminous, sustained polyphonic poise — never reading character names or stage cues`;
  } else if (vp?.mode === "dramatic_recitative") {
    openingCue = `Theatrical ${fachLabel} operatic recitative performer blending crisp dramatic speech inflection with poised musical cadence — never reading character names or stage cues`;
  }

  const cues: string[] = [];
  if (langSpec && langSpec.id !== "en") {
    cues.push(langSpec.speechDirective);
  }
  cues.push(openingCue);
  if (styleDef && vp && vp.mode !== "spoken") {
    cues.push(`vocal idiom: ${styleDef.promptCue}`);
    if (vp.timbreBrightness >= 0.7) cues.push("bright crystalline vocal timbre");
    else if (vp.timbreBrightness <= 0.32) cues.push("dark velvety warm vocal timbre");
    if (vp.breathiness >= 0.45) cues.push("intimate airy breath inflection");
    if (vp.vibratoDepth >= 0.7) cues.push("rich sustained vocal vibrato");
  }
  if (actor?.role) cues.push(`character role: ${actor.role}`);
  if (actor?.voicePersona?.trim()) {
    cues.push(`character voice persona: ${actor.voicePersona.trim()}`);
  }
  if (prevLine) {
    if (prevLine.speaker.toLowerCase() !== line.speaker.toLowerCase()) {
      cues.push(
        `responding naturally in live conversation directly after ${prevLine.speaker}`
      );
    } else {
      cues.push("continuing the same thought seamlessly");
    }
  }
  if (line.targetSpeaker) cues.push(`addressed directly to ${line.targetSpeaker}`);
  if (line.dramaticBeat) cues.push(`dramatic beat: ${line.dramaticBeat}`);
  if (line.tone) cues.push(`emotional tone: ${line.tone}`);
  if (line.pace) cues.push(`vocal pacing: ${line.pace}`);
  if (line.cueDirection) cues.push(`delivery nuance: ${line.cueDirection}`);
  if (actor?.discourse) {
    cues.push(`Lacanian ${actor.discourse} rhetorical stance`);
  }

  // Per-line dynamic psychometric emotion direction (not flat scene-wide!)
  if (linePsych.trauma >= 0.75) {
    cues.push("raw, tense tragic urgency with restrained weight");
  } else if (linePsych.trauma >= 0.56) {
    cues.push("charged emotional gravity and rising inner tension");
  } else if (linePsych.trauma <= 0.34) {
    cues.push("poised, lucid, intimate composure");
  }
  if (linePsych.entropy >= 0.72) {
    cues.push("breathless, agitated momentum");
  } else if (linePsych.stability >= 0.7) {
    cues.push("grounded, unhurried stillness");
  }

  return cues.join("; ");
}

function prepareSpokenTextWithOrganicBurst(line: SpokenLine): string {
  const base = line.text.trim();
  if (!base) return base;
  const burst = line.vocalBurst;
  if (!burst || burst === "none") return base;
  // gemini-3.8-flash-tts natively supports <breath>, <gasp>, <laugh>
  const tag =
    burst === "gasp"
      ? "<gasp>"
      : burst === "laugh"
      ? "<laugh>"
      : "<breath>";
  if (base.includes(tag)) return base;
  return `${tag} ${base}`;
}

/**
 * Translates spoken dialogue lines into the requested performance language (e.g. Dutch or German)
 * while preserving exact line count, dramatic poetry, and natural stage cadence.
 */
async function translateLinesForPerformance(
  lines: SpokenLine[],
  langSpec: PerformanceLanguageSpec
): Promise<SpokenLine[]> {
  if (langSpec.id === "en" || lines.length === 0) {
    return lines;
  }

  const ai = getGeminiClient();
  const payload = lines.map((l, idx) => ({
    index: idx,
    speaker: l.speaker,
    text: l.text,
  }));

  const response = await ai.models.generateContent({
    model: FLAGSHIP_GEMINI_MODELS.fastText,
    contents: [
      `Translate each theatrical dialogue line below into authentic, stage-ready literary ${langSpec.label} (${langSpec.nativeName}) for live dramatic actors.`,
      `If a line is already in ${langSpec.label}, preserve its natural ${langSpec.label} phrasing unchanged.`,
      "Do NOT include character names or stage directions in the translated strings—output strictly the spoken words for each index in exact 1-to-1 order.",
      JSON.stringify(payload),
    ].join("\n\n"),
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.STRING,
        },
      },
    },
  });

  const rawJson = (response.text ?? "[]").trim();
  const parsed = JSON.parse(rawJson) as unknown;
  if (!Array.isArray(parsed) || parsed.length !== lines.length) {
    throw new Error(
      `Could not align ${langSpec.label} dialogue translation (${Array.isArray(parsed) ? parsed.length : 0}/${lines.length} lines).`
    );
  }

  return lines.map((line, idx) => {
    const translated =
      typeof parsed[idx] === "string" && parsed[idx].trim()
        ? parsed[idx].trim()
        : line.text;
    return {
      ...line,
      text: translated,
    };
  });
}

function parseWavOrPcm(raw: Buffer, mimeType?: string): ParsedWav {
  if (
    raw.length >= 44 &&
    raw.toString("ascii", 0, 4) === "RIFF" &&
    raw.toString("ascii", 8, 12) === "WAVE"
  ) {
    let sampleRate = SAMPLE_RATE;
    let numChannels = 1;
    let bitsPerSample = 16;
    let offset = 12;
    const dataChunks: Buffer[] = [];

    while (offset + 8 <= raw.length) {
      const chunkId = raw.toString("ascii", offset, offset + 4);
      const chunkSize = raw.readUInt32LE(offset + 4);
      const dataStart = offset + 8;
      const dataEnd = Math.min(raw.length, dataStart + chunkSize);

      if (chunkId === "fmt " && chunkSize >= 16 && dataEnd - dataStart >= 16) {
        numChannels = raw.readUInt16LE(dataStart + 2) || 1;
        sampleRate = raw.readUInt32LE(dataStart + 4) || SAMPLE_RATE;
        bitsPerSample = raw.readUInt16LE(dataStart + 14) || 16;
      } else if (chunkId === "data") {
        dataChunks.push(raw.subarray(dataStart, dataEnd));
      }

      offset = dataStart + chunkSize + (chunkSize % 2);
    }

    if (dataChunks.length > 0) {
      return {
        pcm: Buffer.concat(dataChunks),
        sampleRate,
        numChannels,
        bitsPerSample,
      };
    }
  }

  let sampleRate = SAMPLE_RATE;
  if (mimeType) {
    const rateMatch = mimeType.match(/rate=(\d+)/i);
    if (rateMatch) {
      const parsedRate = Number(rateMatch[1]);
      if (Number.isFinite(parsedRate) && parsedRate >= 8000) {
        sampleRate = parsedRate;
      }
    }
  }
  return { pcm: raw, sampleRate, numChannels: 1, bitsPerSample: 16 };
}

/**
 * Applies per-character acoustic shaping (micro-tuning, spectral tilt, projection gain),
 * resamples cleanly to 24kHz mono Float32Array, and trims dead TTS leading/trailing silence
 * via 10ms RMS gating (-42 dBFS) while preserving natural breath attack & decay.
 */
function processAndTrimLineToMonoFloat(
  seg: ParsedWav,
  vocalProfile: ActorVocalProfile | undefined
): Float32Array {
  const chCount = Math.max(1, seg.numChannels);
  const srcFrames = Math.floor(seg.pcm.length / (2 * chCount));
  if (srcFrames < 8) return new Float32Array(0);

  // Decode to mono float at source rate
  const monoSrc = new Float32Array(srcFrames);
  for (let f = 0; f < srcFrames; f++) {
    let sum = 0;
    for (let ch = 0; ch < chCount; ch++) {
      sum += seg.pcm.readInt16LE((f * chCount + ch) * 2) / 32768;
    }
    monoSrc[f] = sum / chCount;
  }

  // Optional per-character micro-tuning + resample to target SAMPLE_RATE
  const tuningCents = Math.max(-50, Math.min(50, vocalProfile?.tuningCents ?? 0));
  const brightness = Math.max(0, Math.min(1, vocalProfile?.timbreBrightness ?? 0.55));
  const gain = Math.max(0.45, Math.min(1.5, vocalProfile?.projectionGain ?? 1.0));

  const pitchRatio = Math.abs(tuningCents) >= 1.5 ? Math.pow(2, tuningCents / 1200) : 1.0;
  const rateRatio = (seg.sampleRate / SAMPLE_RATE) * pitchRatio;
  const outFrames = Math.max(1, Math.floor(srcFrames / rateRatio));
  const resampled = new Float32Array(outFrames);

  const needsTone = Math.abs(brightness - 0.55) >= 0.08;
  const tiltAmount = (brightness - 0.55) * 0.72;
  let prevIn = 0;

  for (let f = 0; f < outFrames; f++) {
    const srcPos = f * rateRatio;
    const idx0 = Math.min(srcFrames - 1, Math.floor(srcPos));
    const idx1 = Math.min(srcFrames - 1, idx0 + 1);
    const frac = srcPos - idx0;
    const sample = monoSrc[idx0] + (monoSrc[idx1] - monoSrc[idx0]) * frac;
    const diff = sample - prevIn;
    prevIn = sample;
    const tilted = needsTone ? sample + tiltAmount * diff : sample;
    const amplified = tilted * gain;
    resampled[f] =
      Math.abs(amplified) > 0.92
        ? Math.tanh(amplified * 1.15) / Math.tanh(1.15)
        : amplified;
  }

  // RMS silence trimming (-42 dBFS threshold = ~0.0079 linear)
  const winSamples = Math.max(1, Math.round(SAMPLE_RATE * 0.01)); // 10ms frames
  const threshold = 0.008;
  let firstActive = 0;
  let lastActive = resampled.length - 1;
  let foundVoice = false;

  for (let i = 0; i < resampled.length; i += winSamples) {
    const end = Math.min(resampled.length, i + winSamples);
    let sq = 0;
    for (let j = i; j < end; j++) sq += resampled[j] * resampled[j];
    const rms = Math.sqrt(sq / Math.max(1, end - i));
    if (rms >= threshold) {
      firstActive = i;
      foundVoice = true;
      break;
    }
  }

  if (foundVoice) {
    for (let i = resampled.length - winSamples; i >= 0; i -= winSamples) {
      const start = Math.max(0, i);
      const end = Math.min(resampled.length, start + winSamples);
      let sq = 0;
      for (let j = start; j < end; j++) sq += resampled[j] * resampled[j];
      const rms = Math.sqrt(sq / Math.max(1, end - start));
      if (rms >= threshold) {
        lastActive = end;
        break;
      }
    }
  }

  // Preserve 35ms natural breath attack and 75ms natural vocal tail decay
  const padHead = Math.round(SAMPLE_RATE * 0.035);
  const padTail = Math.round(SAMPLE_RATE * 0.075);
  const trimStart = Math.max(0, firstActive - padHead);
  const trimEnd = Math.min(resampled.length, lastActive + padTail);
  const trimmed = resampled.slice(trimStart, Math.max(trimStart + 1, trimEnd));

  // Apply 8ms raised-cosine micro-fade at boundaries to prevent any click
  const fadeSamples = Math.min(
    Math.floor(trimmed.length / 4),
    Math.round(SAMPLE_RATE * 0.008)
  );
  for (let i = 0; i < fadeSamples; i++) {
    const w = 0.5 - 0.5 * Math.cos((Math.PI * i) / Math.max(1, fadeSamples));
    trimmed[i] *= w;
    trimmed[trimmed.length - 1 - i] *= w;
  }

  return trimmed;
}

function encodeStereoFloatToWav(
  left: Float32Array,
  right: Float32Array,
  sampleRate = SAMPLE_RATE
): Buffer {
  const numFrames = Math.min(left.length, right.length);
  const blockAlign = STEREO_CHANNELS * (BITS_PER_SAMPLE / 8);
  const byteRate = sampleRate * blockAlign;
  const dataSize = numFrames * blockAlign;
  const out = Buffer.alloc(44 + dataSize);

  out.write("RIFF", 0, "ascii");
  out.writeUInt32LE(36 + dataSize, 4);
  out.write("WAVE", 8, "ascii");
  out.write("fmt ", 12, "ascii");
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(STEREO_CHANNELS, 22);
  out.writeUInt32LE(sampleRate, 24);
  out.writeUInt32LE(byteRate, 28);
  out.writeUInt16LE(blockAlign, 32);
  out.writeUInt16LE(BITS_PER_SAMPLE, 34);
  out.write("data", 36, "ascii");
  out.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    out.writeInt16LE(l < 0 ? Math.round(l * 32768) : Math.round(l * 32767), offset);
    out.writeInt16LE(r < 0 ? Math.round(r * 32768) : Math.round(r * 32767), offset + 2);
    offset += 4;
  }

  return out;
}

/**
 * Stitches trimmed individual actor lines onto a stereo theatrical soundstage with:
 * - Natural orchestral preludeSec baked in so t=0 aligns sample-accurately with the score
 * - Dramaturgical inter-turn pauses (including -0.12s overlapping interruptions)
 * - Subtle stereo stage blocking per character (-0.22..+0.22)
 * - Warm -62 dBFS low-passed theatre room tone so pauses never sound like digital blackouts
 * - Sample-accurate DialogueCueSheet returned for speech-first score compilation
 */
function renderSoundstageAndCueSheet(
  items: SynthesizedLineItem[],
  preludeSec: number
): {
  wavBuffer: Buffer;
  cueSheet: DialogueCueSheet;
  audioDurationSec: number;
} {
  const cues: DialogueCueEntry[] = [];
  let cursorSec = Math.max(0, preludeSec);
  let speechOnlySec = 0;

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const nextItem = items[i + 1];
    const startSec = Math.max(0, cursorSec);
    const durSec = item.speechDurationSec;
    const endSec = startSec + durSec;
    speechOnlySec += durSec;

    const pauseAfterSec = computeDramaturgicalPauseSec(
      item.transitionType,
      item.line,
      nextItem?.line,
      item.isCuspRupture
    );

    cues.push({
      order: item.order,
      lineId: item.line.id,
      speaker: item.speaker,
      voiceName: item.voiceName,
      text: item.line.text,
      startSec: Number(startSec.toFixed(3)),
      endSec: Number(endSec.toFixed(3)),
      speechDurationSec: Number(durSec.toFixed(3)),
      pauseAfterSec: Number(pauseAfterSec.toFixed(3)),
      transitionType: item.transitionType,
      dramaticBeat: item.line.dramaticBeat,
      tone: item.line.tone,
      pace: item.line.pace,
      linePsychometrics: item.linePsychometrics,
      isCuspRupture: item.isCuspRupture,
    });

    cursorSec = Math.max(startSec + 0.12, endSec + pauseAfterSec);
  }

  const lastSpeechEndSec =
    cues.length > 0 ? Math.max(...cues.map((c) => c.endSec)) : preludeSec;
  const finalCue = cues[cues.length - 1];
  // Authentic musical resolution tail (Point de Capiton) after final spoken word
  const cadenceTailSec = finalCue
    ? finalCue.linePsychometrics.trauma >= 0.72
      ? 3.1
      : finalCue.linePsychometrics.stability >= 0.65
      ? 2.8
      : 2.4
    : 2.4;
  const totalTargetSec = Number((lastSpeechEndSec + cadenceTailSec).toFixed(3));

  // Voice WAV carries prelude + all dialogue + 0.35s natural acoustic decay
  const voiceAudioDurationSec = lastSpeechEndSec + 0.35;
  const totalFrames = Math.max(1, Math.ceil(voiceAudioDurationSec * SAMPLE_RATE));
  const outL = new Float32Array(totalFrames);
  const outR = new Float32Array(totalFrames);

  // Subtle warm low-pass theatre room tone (-62 dBFS ≈ 0.00078)
  let seed = 4242421;
  let lpL = 0;
  let lpR = 0;
  const roomLevel = 0.00075;
  for (let i = 0; i < totalFrames; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const wL = (seed / 0xffffffff) * 2 - 1;
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const wR = (seed / 0xffffffff) * 2 - 1;
    lpL = lpL * 0.92 + wL * 0.08;
    lpR = lpR * 0.92 + wR * 0.08;
    outL[i] = lpL * roomLevel;
    outR[i] = lpR * roomLevel;
  }

  // Mix each spoken line onto the stereo soundstage at its exact cue startSec
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const cue = cues[i];
    const startFrame = Math.max(0, Math.round(cue.startSec * SAMPLE_RATE));
    // Constant-power stereo panning
    const angle = ((item.stagePan + 1) * Math.PI) / 4;
    const gainL = Math.cos(angle) * 1.18;
    const gainR = Math.sin(angle) * 1.18;

    const src = item.pcmMonoFloat;
    const len = Math.min(src.length, totalFrames - startFrame);
    for (let j = 0; j < len; j++) {
      outL[startFrame + j] += src[j] * gainL;
      outR[startFrame + j] += src[j] * gainR;
    }
  }

  // Soft peak protection (preserve natural vocal headroom around -1.5 dBFS)
  let peak = 0;
  for (let i = 0; i < totalFrames; i++) {
    const aL = Math.abs(outL[i]);
    const aR = Math.abs(outR[i]);
    if (aL > peak) peak = aL;
    if (aR > peak) peak = aR;
  }
  if (peak > 0.94) {
    const scale = 0.92 / peak;
    for (let i = 0; i < totalFrames; i++) {
      outL[i] *= scale;
      outR[i] *= scale;
    }
  }

  // Fade out final 120ms of room tone cleanly
  const tailFade = Math.min(totalFrames, Math.round(SAMPLE_RATE * 0.12));
  for (let i = 0; i < tailFade; i++) {
    const w = i / Math.max(1, tailFade);
    outL[totalFrames - 1 - i] *= w;
    outR[totalFrames - 1 - i] *= w;
  }

  const wavBuffer = encodeStereoFloatToWav(outL, outR, SAMPLE_RATE);

  const cueSheet: DialogueCueSheet = {
    preludeSec: Number(preludeSec.toFixed(3)),
    cues,
    lastSpeechEndSec: Number(lastSpeechEndSec.toFixed(3)),
    cadenceTailSec: Number(cadenceTailSec.toFixed(3)),
    totalTargetSec,
    speechOnlySec: Number(speechOnlySec.toFixed(3)),
    sampleRate: SAMPLE_RATE,
    channels: STEREO_CHANNELS,
  };

  return {
    wavBuffer,
    cueSheet,
    audioDurationSec: totalFrames / SAMPLE_RATE,
  };
}

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, idx: number) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  async function next() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx], idx);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, () => next())
  );
  return results;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as VoicePerformBody;
    const perf = extractPerformanceLibretto({
      rawText: body.rawText ?? "",
      staging: body.stagingContext,
    });

    if (perf.spokenLines.length === 0 || !perf.pureSpokenText.trim()) {
      return NextResponse.json(
        {
          error:
            "This scene has no spoken dialogue lines to perform (only silent staging cues).",
        },
        { status: 400 }
      );
    }

    const actors = Array.isArray(body.actors) ? body.actors : [];
    const findActor = (name: string) => findMatchingActor(actors, name);

    const distinctSpeakers: string[] = [];
    for (const line of perf.spokenLines) {
      if (
        !distinctSpeakers.some(
          (s) =>
            s.toLowerCase() === line.speaker.toLowerCase() ||
            normalizeCharacterName(s) === normalizeCharacterName(line.speaker)
        )
      ) {
        distinctSpeakers.push(line.speaker);
      }
    }

    const usedVoices = new Set<DramaticVoiceName>();
    for (const a of actors) {
      if (a.voiceName) usedVoices.add(a.voiceName);
    }
    const speakerVoiceMap = new Map<string, DramaticVoiceName>();
    const speakerPanMap = new Map<string, number>();
    const voiceAssignments: Array<{
      speaker: string;
      voiceName: string;
      vocalMode: string;
      vocalFach?: string;
    }> = [];

    distinctSpeakers.forEach((speaker, idx) => {
      const actor = findActor(speaker);
      const voice = actor?.voiceName ?? recommendVoiceForActor(actor, idx, usedVoices);
      usedVoices.add(voice);
      speakerVoiceMap.set(speaker.toLowerCase(), voice);
      speakerVoiceMap.set(normalizeCharacterName(speaker), voice);
      // Subtle theatrical stage blocking (-0.22 to +0.22)
      const pan =
        distinctSpeakers.length <= 1
          ? 0
          : -0.22 + (idx / (distinctSpeakers.length - 1)) * 0.44;
      speakerPanMap.set(speaker.toLowerCase(), pan);
      speakerPanMap.set(normalizeCharacterName(speaker), pan);
      voiceAssignments.push({
        speaker,
        voiceName: voice,
        vocalMode: actor?.vocalProfile?.mode ?? "spoken",
        vocalFach: actor?.vocalProfile?.fach,
      });
    });

    const langSpec = getPerformanceLanguageSpec(body.language);
    const bcp47Lang = BCP47_BY_LANGUAGE[langSpec.id] ?? "en-US";
    const defaultPrelude = perf.spokenLines.length <= 1 ? 1.0 : 1.5;
    const preludeSec =
      typeof body.preludeSec === "number" &&
      Number.isFinite(body.preludeSec) &&
      body.preludeSec >= 0 &&
      body.preludeSec <= 6
        ? body.preludeSec
        : defaultPrelude;

    const runVoicePipeline = async (onStage?: (stage: string) => void) => {
      let activeLines = perf.spokenLines;
      if (langSpec.id !== "en") {
        onStage?.(
          `Translating ${perf.spokenLines.length} dialogue lines into ${langSpec.label}…`
        );
        activeLines = await translateLinesForPerformance(
          perf.spokenLines,
          langSpec
        );
      }

      // Estimate or preserve genuine per-line psychometric trajectory
      const linePsychs = activeLines.map((line, idx) =>
        estimateLinePsychometrics(
          line,
          body.psychometrics,
          idx,
          activeLines.length
        )
      );

      const ttsAi = getGeminiTtsClient();
      let completedCount = 0;

      const synthesized = await runWithConcurrency(
        activeLines,
        3,
        async (line, idx): Promise<SynthesizedLineItem> => {
          const speaker = line.speaker || "Narrator";
          const voiceName =
            speakerVoiceMap.get(speaker.toLowerCase()) ??
            speakerVoiceMap.get(normalizeCharacterName(speaker)) ??
            "Charon";
          const actor = findActor(speaker);
          const stagePan =
            speakerPanMap.get(speaker.toLowerCase()) ??
            speakerPanMap.get(normalizeCharacterName(speaker)) ??
            0;
          const linePsych = linePsychs[idx];
          const prevLine = idx > 0 ? activeLines[idx - 1] : undefined;
          const nextLine =
            idx < activeLines.length - 1 ? activeLines[idx + 1] : undefined;
          const nextPsych =
            idx < linePsychs.length - 1 ? linePsychs[idx + 1] : undefined;
          const prevPsych = idx > 0 ? linePsychs[idx - 1] : undefined;

          const transitionType = inferTransitionType(
            line,
            nextLine,
            linePsych,
            nextPsych
          );
          const traumaJump = prevPsych
            ? linePsych.trauma - prevPsych.trauma
            : 0;
          const isCuspRupture =
            transitionType === "catastrophe_silence" ||
            (linePsych.trauma >= 0.78 && linePsych.entropy >= 0.65) ||
            traumaJump >= 0.28;

          const styleDirective = buildConversationalStyleDirective({
            actor,
            linePsych,
            scenePsych: body.psychometrics,
            line,
            prevLine,
            langSpec,
          });
          const spokenText = prepareSpokenTextWithOrganicBurst(line);

          const cacheKey = buildLineCacheKey({
            v: 2,
            model: FLAGSHIP_GEMINI_MODELS.dramaticTts,
            voiceName,
            bcp47Lang,
            styleDirective,
            spokenText,
            vp: actor?.vocalProfile ?? null,
          });

          onStage?.(
            `Recording ${speaker} (${voiceName}, ${langSpec.nativeName}) · line ${completedCount + 1}/${activeLines.length}…`
          );

          let parsedSeg = getCachedLineAudio(cacheKey);
          if (!parsedSeg) {
            let lastErr: unknown = null;
            for (let attempt = 1; attempt <= 2; attempt++) {
              try {
                // Dedicated v1beta Interactions API (gemini-3.8-flash-tts)
                const interaction = await ttsAi.interactions.create({
                  model: FLAGSHIP_GEMINI_MODELS.dramaticTts,
                  input: [
                    {
                      type: "text",
                      text: spokenText,
                      annotations: [
                        {
                          type: "speech_metadata",
                          style: styleDirective,
                        },
                      ],
                    },
                  ],
                  response_format: {
                    type: "audio",
                    mime_type: "audio/l16",
                    sample_rate: SAMPLE_RATE,
                  },
                  generation_config: {
                    speech_config: [
                      {
                        language: bcp47Lang,
                        voice: voiceName,
                      },
                    ],
                  },
                });

                const outAudio = interaction.output_audio;
                if (outAudio?.data) {
                  parsedSeg = parseWavOrPcm(
                    Buffer.from(outAudio.data, "base64"),
                    outAudio.mime_type
                  );
                  setCachedLineAudio(cacheKey, parsedSeg);
                  break;
                }
                lastErr = new Error(
                  `Gemini 3.8 Flash TTS returned empty audio for ${speaker} (line ${idx + 1}).`
                );
              } catch (err) {
                lastErr = err;
              }
              if (attempt < 2) {
                await new Promise((r) => setTimeout(r, 450));
              }
            }
            if (!parsedSeg) {
              throw lastErr instanceof Error
                ? lastErr
                : new Error(`Voice synthesis failed for ${speaker}.`);
            }
          }

          const pcmMonoFloat = processAndTrimLineToMonoFloat(
            parsedSeg,
            actor?.vocalProfile
          );
          const speechDurationSec = pcmMonoFloat.length / SAMPLE_RATE;
          completedCount += 1;

          return {
            line,
            order: idx + 1,
            speaker,
            voiceName,
            actor,
            linePsychometrics: linePsych,
            transitionType,
            isCuspRupture,
            pcmMonoFloat,
            speechDurationSec,
            stagePan,
          };
        }
      );

      onStage?.(
        "Mastering stereo theatrical soundstage & compiling Dialogue Cue Sheet…"
      );
      const rendered = renderSoundstageAndCueSheet(synthesized, preludeSec);

      const modeLabel =
        distinctSpeakers.length === 1
          ? "single-speaker"
          : distinctSpeakers.length === 2
          ? "dual-cast"
          : `ensemble-${distinctSpeakers.length}-voices`;

      return {
        wavBuffer: rendered.wavBuffer,
        meta: {
          mimeType: "audio/wav",
          model: FLAGSHIP_GEMINI_MODELS.dramaticTts,
          mode: modeLabel,
          language: langSpec.id,
          languageLabel: langSpec.label,
          lineCount: activeLines.length,
          stanzaCount: synthesized.length,
          durationSec: Number(rendered.audioDurationSec.toFixed(2)),
          speechOnlySec: rendered.cueSheet.speechOnlySec,
          cueSheet: rendered.cueSheet,
          voiceAssignments,
          orderedTurns: rendered.cueSheet.cues.map((c) => ({
            order: c.order,
            speaker: c.speaker,
            voiceName: c.voiceName,
            lineCount: 1,
            text: c.text,
            preview: c.text.slice(0, 96),
            startSec: c.startSec,
            endSec: c.endSec,
            trauma: c.linePsychometrics.trauma,
            entropy: c.linePsychometrics.entropy,
            isCuspRupture: c.isCuspRupture,
          })),
        },
      };
    };

    if (body.async) {
      const job = createRenderJob(
        "voice",
        `Casting ${distinctSpeakers.length} character ${
          distinctSpeakers.length === 1 ? "voice" : "voices"
        } in ${langSpec.label}…`
      );

      void (async () => {
        try {
          const out = await runVoicePipeline((stage) =>
            updateRenderJobStage(job.id, stage)
          );
          completeRenderJob(job.id, {
            audioBuffer: out.wavBuffer,
            mimeType: "audio/wav",
            meta: out.meta,
          });
        } catch (err) {
          const formatted = formatGeminiError(err);
          failRenderJob(job.id, formatted.message, formatted.status);
        }
      })();

      return NextResponse.json(
        {
          jobId: job.id,
          status: job.status,
          stage: job.stage,
        },
        { status: 202 }
      );
    }

    const out = await runVoicePipeline();
    return NextResponse.json({
      audioDataUrl: `data:audio/wav;base64,${out.wavBuffer.toString("base64")}`,
      ...out.meta,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
