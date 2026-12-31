import { createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { runWithGeminiQuota } from "@/lib/server/api-quota-guard";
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
import { createNdjsonStreamResponse } from "@/lib/server/ndjson-stream";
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

export const maxDuration = 300;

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
  stream?: boolean;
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
const MAX_LINE_CACHE = 600;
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
  const { actor, linePsych, line, langSpec } = args;
  const vp = actor?.vocalProfile;
  const fachLabel = vp ? VOCAL_FACH_SPECS[vp.fach]?.label ?? "Mezzo-Soprano" : "";

  let openingCue =
    "Natural, clear, emotionally truthful stage actor delivering dramatic dialogue with warm human presence and natural pacing";
  if (vp?.mode === "art_song") {
    openingCue = `Classical ${fachLabel} art-song vocalist delivering lines with lyrical phrasing and intimate concert-hall warmth`;
  } else if (vp?.mode === "operatic") {
    openingCue = `Expressive ${fachLabel} operatic soloist projecting lines with poised bel canto resonance and theatrical clarity`;
  } else if (vp?.mode === "chamber_choir") {
    openingCue = `Refined chamber-choir ${fachLabel} ensemble intonation with luminous, poised clarity`;
  } else if (vp?.mode === "dramatic_recitative") {
    openingCue = `Theatrical ${fachLabel} dramatic recitative blending crisp natural speech inflection with poised musical cadence`;
  }

  const cues: string[] = [];
  if (langSpec && langSpec.id !== "en") {
    cues.push(langSpec.speechDirective);
  }
  cues.push(openingCue);
  if (actor?.voicePersona?.trim()) {
    cues.push(actor.voicePersona.trim());
  } else if (actor?.role) {
    cues.push(`role: ${actor.role}`);
  }
  if (line.tone) cues.push(`tone: ${line.tone}`);
  if (line.cueDirection) cues.push(line.cueDirection);

  // Subtle, natural per-line dramatic weight without overloading TTS prosody
  if (linePsych.trauma >= 0.75) {
    cues.push("deep tragic urgency and emotional weight");
  } else if (linePsych.trauma >= 0.56) {
    cues.push("quietly charged emotional gravity");
  } else if (linePsych.trauma <= 0.34) {
    cues.push("calm, lucid, intimate composure");
  }

  return cues.join(", ");
}

function prepareSpokenTextWithOrganicBurst(line: SpokenLine): string {
  // Keep dialogue text clean and natural without synthetic vocal-burst tags that disrupt phrasing
  return line.text.trim();
}

function stripMarkdownCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function splitLongSpokenText(text: string, maxChars = 700): string[] {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxChars) return [cleaned];

  const sentences = cleaned.split(/(?<=[.!?;:])\s+/);
  const chunks: string[] = [];
  let current = "";
  for (const s of sentences) {
    if (!s.trim()) continue;
    if (current && current.length + s.length + 1 > maxChars) {
      chunks.push(current.trim());
      current = s;
    } else {
      current = current ? `${current} ${s}` : s;
    }
  }
  if (current.trim()) chunks.push(current.trim());

  // Safety split if a single sentence without punctuation still exceeds maxChars
  const finalChunks: string[] = [];
  for (const c of chunks) {
    if (c.length <= maxChars) {
      finalChunks.push(c);
    } else {
      const words = c.split(/\s+/);
      let acc = "";
      for (const w of words) {
        if (acc && acc.length + w.length + 1 > maxChars) {
          finalChunks.push(acc.trim());
          acc = w;
        } else {
          acc = acc ? `${acc} ${w}` : w;
        }
      }
      if (acc.trim()) finalChunks.push(acc.trim());
    }
  }
  return finalChunks.length > 0 ? finalChunks : [cleaned];
}

function extractAudioFromInteraction(interaction: unknown): {
  data: string;
  mimeType?: string;
} | null {
  const rec = interaction as {
    output_audio?: { data?: string; mime_type?: string };
    outputs?: Array<{ type?: string; data?: string; mime_type?: string }>;
    steps?: Array<{
      outputs?: Array<{ type?: string; data?: string; mime_type?: string }>;
    }>;
  } | null;
  if (!rec) return null;

  if (rec.output_audio?.data) {
    return {
      data: rec.output_audio.data,
      mimeType: rec.output_audio.mime_type,
    };
  }
  if (Array.isArray(rec.outputs)) {
    const audioOut = rec.outputs.find(
      (o) => (o.type === "audio" || o.mime_type?.startsWith("audio/")) && o.data
    );
    if (audioOut?.data) {
      return { data: audioOut.data, mimeType: audioOut.mime_type };
    }
  }
  if (Array.isArray(rec.steps)) {
    for (let i = rec.steps.length - 1; i >= 0; i--) {
      const outputs = rec.steps[i]?.outputs;
      if (!Array.isArray(outputs)) continue;
      const audioOut = outputs.find(
        (o) => (o.type === "audio" || o.mime_type?.startsWith("audio/")) && o.data
      );
      if (audioOut?.data) {
        return { data: audioOut.data, mimeType: audioOut.mime_type };
      }
    }
  }
  return null;
}

function isRetriableTtsError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    /\b(429|500|502|503|504)\b/.test(msg) ||
    msg.includes("resource_exhausted") ||
    msg.includes("unavailable") ||
    msg.includes("timeout") ||
    msg.includes("timed out") ||
    msg.includes("fetch failed") ||
    msg.includes("econnreset") ||
    msg.includes("socket") ||
    msg.includes("empty audio")
  );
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

  let lastErr: unknown = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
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

      const rawJson = stripMarkdownCodeFences(response.text ?? "[]");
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
    } catch (err) {
      lastErr = err;
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 1200));
      }
    }
  }
  throw lastErr instanceof Error
    ? lastErr
    : new Error(`Unable to translate dialogue into ${langSpec.label}.`);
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
 * Decodes raw Gemini 3.8 TTS audio transparently to 24kHz mono Float32Array
 * without destructive pitch-warping or harsh first-difference EQ filters,
 * and trims dead leading/trailing silence while preserving full natural breath & decay.
 */
function processAndTrimLineToMonoFloat(
  seg: ParsedWav,
  vocalProfile: ActorVocalProfile | undefined
): Float32Array {
  const chCount = Math.max(1, seg.numChannels);
  const srcFrames = Math.floor(seg.pcm.length / (2 * chCount));
  if (srcFrames < 8) return new Float32Array(0);

  // Decode bit-exact to mono float at source rate
  const monoSrc = new Float32Array(srcFrames);
  for (let f = 0; f < srcFrames; f++) {
    let sum = 0;
    for (let ch = 0; ch < chCount; ch++) {
      sum += seg.pcm.readInt16LE((f * chCount + ch) * 2) / 32768;
    }
    monoSrc[f] = sum / chCount;
  }

  // Only resample when source sample rate genuinely differs from SAMPLE_RATE (cubic Catmull-Rom)
  const gain = Math.max(0.7, Math.min(1.25, vocalProfile?.projectionGain ?? 1.0));
  let resampled: Float32Array;
  if (seg.sampleRate === SAMPLE_RATE) {
    resampled = new Float32Array(srcFrames);
    for (let f = 0; f < srcFrames; f++) {
      resampled[f] = monoSrc[f] * gain;
    }
  } else {
    const ratio = seg.sampleRate / SAMPLE_RATE;
    const outFrames = Math.max(1, Math.floor(srcFrames / ratio));
    resampled = new Float32Array(outFrames);
    for (let f = 0; f < outFrames; f++) {
      const pos = f * ratio;
      const i1 = Math.min(srcFrames - 1, Math.floor(pos));
      const t = pos - i1;
      const y0 = monoSrc[Math.max(0, i1 - 1)];
      const y1 = monoSrc[i1];
      const y2 = monoSrc[Math.min(srcFrames - 1, i1 + 1)];
      const y3 = monoSrc[Math.min(srcFrames - 1, i1 + 2)];
      const a0 = -0.5 * y0 + 1.5 * y1 - 1.5 * y2 + 0.5 * y3;
      const a1 = y0 - 2.5 * y1 + 2 * y2 - 0.5 * y3;
      const a2 = -0.5 * y0 + 0.5 * y2;
      const sample = ((a0 * t + a1) * t + a2) * t + y1;
      resampled[f] = sample * gain;
    }
  }

  // Clean RMS silence trimming (-44 dBFS threshold) preserving natural breath attack & decay
  const winSamples = Math.max(1, Math.round(SAMPLE_RATE * 0.01));
  const threshold = 0.0063;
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

  // Generous 50ms breath head and 120ms vocal resonance tail so syllables never clip
  const padHead = Math.round(SAMPLE_RATE * 0.05);
  const padTail = Math.round(SAMPLE_RATE * 0.12);
  const trimStart = Math.max(0, firstActive - padHead);
  const trimEnd = Math.min(resampled.length, lastActive + padTail);
  const trimmed = resampled.slice(trimStart, Math.max(trimStart + 1, trimEnd));

  // Gentle peak normalization per line so all cast members sit evenly in the mix without distortion
  let linePeak = 0;
  for (let i = 0; i < trimmed.length; i++) {
    const a = Math.abs(trimmed[i]);
    if (a > linePeak) linePeak = a;
  }
  if (linePeak > 0.92) {
    const s = 0.9 / linePeak;
    for (let i = 0; i < trimmed.length; i++) trimmed[i] *= s;
  }

  // Smooth 12ms raised-cosine micro-fade at boundaries to prevent any click
  const fadeSamples = Math.min(
    Math.floor(trimmed.length / 4),
    Math.round(SAMPLE_RATE * 0.012)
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
  // Clean zero-hiss stereo soundstage (orchestra naturally fills room ambience)
  const outL = new Float32Array(totalFrames);
  const outR = new Float32Array(totalFrames);

  // Mix each spoken line onto the stereo soundstage at its exact cue startSec
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const cue = cues[i];
    const startFrame = Math.max(0, Math.round(cue.startSec * SAMPLE_RATE));
    // Constant-power stereo panning
    const angle = ((item.stagePan + 1) * Math.PI) / 4;
    const gainL = Math.cos(angle) * 1.15;
    const gainR = Math.sin(angle) * 1.15;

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
  return runWithGeminiQuota(req, "voice_perform", (quota) =>
    handlePost(req, quota.identity?.uid)
  );
}

async function handlePost(req: NextRequest, ownerUid?: string): Promise<Response> {
  try {
    const body = (await req.json()) as VoicePerformBody;
    const perf = extractPerformanceLibretto({
      rawText: body.rawText ?? "",
      staging: body.stagingContext,
    });

    // Drop any punctuation-only/non-verbal fragments that have zero pronounceable characters
    const speakableLines = perf.spokenLines.filter((l) =>
      /[\p{L}\p{N}]/u.test(l.text)
    );

    if (speakableLines.length === 0 || !perf.pureSpokenText.trim()) {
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
    for (const line of speakableLines) {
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
      // Intimate centered theatrical stage blocking (-0.14 to +0.14)
      const pan =
        distinctSpeakers.length <= 1
          ? 0
          : -0.14 + (idx / (distinctSpeakers.length - 1)) * 0.28;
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
      body.preludeSec <= 15
        ? body.preludeSec
        : defaultPrelude;

    const runVoicePipeline = async (onStage?: (stage: string) => void) => {
      let activeLines = speakableLines;
      if (langSpec.id !== "en") {
        onStage?.(
          `Translating ${speakableLines.length} dialogue lines into ${langSpec.label}…`
        );
        activeLines = await translateLinesForPerformance(
          speakableLines,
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

      const synthesizeSingleChunk = async (args: {
        chunkText: string;
        styleDirective: string;
        voiceName: DramaticVoiceName;
        speaker: string;
        lineIndex: number;
      }): Promise<ParsedWav> => {
        const cacheKey = buildLineCacheKey({
          v: 4,
          model: FLAGSHIP_GEMINI_MODELS.dramaticTts,
          voiceName: args.voiceName,
          bcp47Lang,
          styleDirective: args.styleDirective,
          spokenText: args.chunkText,
        });
        const cached = getCachedLineAudio(cacheKey);
        if (cached) return cached;

        let lastErr: unknown = null;
        let currentStyle = args.styleDirective;
        const maxAttempts = 4;

        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
          try {
            // Dedicated v1beta Interactions API (gemini-3.8-flash-tts) — stateless native WAV master
            const interaction = await ttsAi.interactions.create({
              model: FLAGSHIP_GEMINI_MODELS.dramaticTts,
              store: false,
              input: [
                {
                  type: "text",
                  text: args.chunkText,
                  annotations: [
                    {
                      type: "speech_metadata",
                      style: currentStyle,
                    },
                  ],
                },
              ],
              response_format: {
                type: "audio",
              },
              generation_config: {
                speech_config: [
                  {
                    language: bcp47Lang,
                    voice: args.voiceName,
                  },
                ],
              },
            });

            const outAudio = extractAudioFromInteraction(interaction);
            if (outAudio?.data) {
              const parsed = parseWavOrPcm(
                Buffer.from(outAudio.data, "base64"),
                outAudio.mimeType
              );
              setCachedLineAudio(cacheKey, parsed);
              return parsed;
            }
            lastErr = new Error(
              `Gemini 3.8 Flash TTS returned empty audio for ${args.speaker} (line ${args.lineIndex + 1}).`
            );
          } catch (err) {
            lastErr = err;
            const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
            // If a dense style directive triggered a 400 invalid argument, simplify it and retry
            if (
              attempt === 1 &&
              (msg.includes("400") || msg.includes("invalid_argument"))
            ) {
              currentStyle =
                langSpec.id !== "en"
                  ? `${langSpec.speechDirective}, natural theatrical stage actor`
                  : "Natural, clear dramatic stage actor";
              await new Promise((r) => setTimeout(r, 400));
              continue;
            }
            if (!isRetriableTtsError(err)) {
              throw err;
            }
          }

          if (attempt < maxAttempts) {
            const backoffMs =
              Math.round(1100 * Math.pow(2.1, attempt - 1)) +
              Math.round(Math.random() * 450);
            await new Promise((r) => setTimeout(r, backoffMs));
          }
        }

        throw lastErr instanceof Error
          ? lastErr
          : new Error(`Voice synthesis failed for ${args.speaker}.`);
      };

      const synthesized = await runWithConcurrency(
        activeLines,
        2,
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
          const textChunks = splitLongSpokenText(spokenText, 700);

          onStage?.(
            `Recording ${speaker} (${voiceName}, ${langSpec.nativeName}) · line ${completedCount + 1}/${activeLines.length}…`
          );

          const chunkFloats: Float32Array[] = [];
          for (const chunkText of textChunks) {
            const parsedSeg = await synthesizeSingleChunk({
              chunkText,
              styleDirective,
              voiceName,
              speaker,
              lineIndex: idx,
            });
            chunkFloats.push(
              processAndTrimLineToMonoFloat(parsedSeg, actor?.vocalProfile)
            );
          }

          let pcmMonoFloat: Float32Array;
          if (chunkFloats.length === 1) {
            pcmMonoFloat = chunkFloats[0];
          } else {
            const breathGap = Math.round(SAMPLE_RATE * 0.14);
            const totalLen = chunkFloats.reduce(
              (sum, arr, i) => sum + arr.length + (i < chunkFloats.length - 1 ? breathGap : 0),
              0
            );
            pcmMonoFloat = new Float32Array(totalLen);
            let offset = 0;
            chunkFloats.forEach((arr, i) => {
              pcmMonoFloat.set(arr, offset);
              offset += arr.length + (i < chunkFloats.length - 1 ? breathGap : 0);
            });
          }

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

    if (body.stream) {
      const initialStage = `Casting ${distinctSpeakers.length} character ${
        distinctSpeakers.length === 1 ? "voice" : "voices"
      } in ${langSpec.label}…`;
      return createNdjsonStreamResponse(async ({ emitStage, emitResult }) => {
        emitStage(initialStage, 8);
        const out = await runVoicePipeline((stage) => emitStage(stage));
        const cachedJob = createRenderJob("voice", "Completed", 100, ownerUid);
        completeRenderJob(cachedJob.id, {
          audioBuffer: out.wavBuffer,
          mimeType: "audio/wav",
          meta: out.meta,
        });
        emitResult({
          jobId: cachedJob.id,
          mimeType: "audio/wav",
          audioBase64: out.wavBuffer.toString("base64"),
          meta: out.meta,
        });
      });
    }

    if (body.async) {
      const job = createRenderJob(
        "voice",
        `Casting ${distinctSpeakers.length} character ${
          distinctSpeakers.length === 1 ? "voice" : "voices"
        } in ${langSpec.label}…`,
        5,
        ownerUid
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
