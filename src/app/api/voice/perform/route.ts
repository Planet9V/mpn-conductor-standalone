import { NextRequest, NextResponse } from "next/server";
import {
  FLAGSHIP_GEMINI_MODELS,
  formatGeminiError,
  getGeminiTtsClient,
} from "@/lib/server/gemini-client";
import {
  completeRenderJob,
  createRenderJob,
  failRenderJob,
  updateRenderJobStage,
} from "@/lib/server/render-jobs";
import {
  extractPerformanceLibretto,
  type PlayStagingContext,
} from "@/lib/play-script-parser";
import {
  VOCAL_FACH_SPECS,
  VOCAL_STYLES,
  findMatchingActor,
  normalizeCharacterName,
  recommendVoiceForActor,
  type ActorConfig,
  type ActorVocalProfile,
  type DramaticVoiceName,
  type PsychometricState,
} from "@/lib/psychometric-calculus";

type SpokenLine = ReturnType<
  typeof extractPerformanceLibretto
>["spokenLines"][number];

export const maxDuration = 180;

interface VoicePerformBody {
  rawText?: string;
  stagingContext?: PlayStagingContext | null;
  actors?: ActorConfig[];
  psychometrics?: PsychometricState;
  /** Optional target orchestral duration (seconds) so spoken turns pace dramatically across the full movement. */
  targetDurationSec?: number;
  async?: boolean;
}

interface ParsedWav {
  pcm: Buffer;
  sampleRate: number;
  numChannels: number;
  bitsPerSample: number;
}

interface SpeakerTurnBatch {
  speaker: string;
  voiceName: DramaticVoiceName;
  actor: ActorConfig | undefined;
  lines: SpokenLine[];
}

function buildPsychometricStyleDirective(
  actor: ActorConfig | undefined,
  psych: PsychometricState | undefined,
  tone?: string,
  pace?: string,
  cueDirection?: string
): string {
  const vp = actor?.vocalProfile;
  const fachLabel = vp ? VOCAL_FACH_SPECS[vp.fach]?.label ?? "Mezzo-Soprano" : "";
  const styleDef = vp
    ? VOCAL_STYLES.find((s) => s.id === vp.mode)
    : undefined;

  let openingCue =
    "Classical theatrical stage actor delivering dramatic dialogue clearly without reading character names or stage cues";
  if (vp?.mode === "art_song") {
    openingCue = `Classical ${fachLabel} art-song recital vocalist delivering lines with lyrical musical phrasing, poised breath support, and intimate chamber warmth — never reading character names or stage cues`;
  } else if (vp?.mode === "operatic") {
    openingCue = `Commanding ${fachLabel} operatic dramatic soloist projecting lines with resonant bel canto intensity, expressive sostenuto, and theatrical grandeur — never reading character names or stage cues`;
  } else if (vp?.mode === "chamber_choir") {
    openingCue = `Refined chamber-choir (${fachLabel} section) vocal ensemble intonation delivering lines with luminous, sustained polyphonic poise — never reading character names or stage cues`;
  } else if (vp?.mode === "dramatic_recitative") {
    openingCue = `Theatrical ${fachLabel} operatic recitative performer blending crisp dramatic speech inflection with poised musical cadence — never reading character names or stage cues`;
  }

  const cues: string[] = [openingCue];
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
  if (tone) cues.push(`emotional tone: ${tone}`);
  if (pace) cues.push(`vocal pacing: ${pace}`);
  if (cueDirection) cues.push(`delivery nuance: ${cueDirection}`);
  if (actor?.discourse) {
    cues.push(`Lacanian ${actor.discourse} rhetorical stance`);
  }
  if (psych) {
    if (psych.trauma >= 0.72) cues.push("grave, tense tragic intensity");
    else if (psych.trauma <= 0.35) cues.push("poised, lucid composure");
    if (psych.entropy >= 0.7) cues.push("agitated, urgent cadence");
  }
  return cues.join("; ");
}

/**
 * Applies real per-character 16-bit PCM acoustic shaping (micro-tuning resampling,
 * 1-pole brightness spectral tilt, and projection gain with soft saturation) so
 * each character's individual vocal adjustments are audibly realized in the master WAV.
 */
function shapePcmWithVocalProfile(
  seg: ParsedWav,
  vocalProfile: ActorVocalProfile | undefined
): ParsedWav {
  if (!vocalProfile || seg.bitsPerSample !== 16 || seg.pcm.length < 4) {
    return seg;
  }

  const tuningCents = Math.max(-50, Math.min(50, vocalProfile.tuningCents ?? 0));
  const brightness = Math.max(0, Math.min(1, vocalProfile.timbreBrightness ?? 0.55));
  const gain = Math.max(0.45, Math.min(1.5, vocalProfile.projectionGain ?? 1.0));

  const needsTuning = Math.abs(tuningCents) >= 1.5;
  const needsTone = Math.abs(brightness - 0.55) >= 0.08;
  const needsGain = Math.abs(gain - 1.0) >= 0.03;
  if (!needsTuning && !needsTone && !needsGain) {
    return seg;
  }

  const chCount = Math.max(1, seg.numChannels);
  const frameCount = Math.floor(seg.pcm.length / (2 * chCount));
  if (frameCount < 8) return seg;

  // 1. Optional micro-tuning resample (pitch ratio 2^(cents/1200))
  const pitchRatio = needsTuning ? Math.pow(2, tuningCents / 1200) : 1.0;
  const outFrames = Math.max(1, Math.floor(frameCount / pitchRatio));
  const outBuf = Buffer.alloc(outFrames * chCount * 2);

  // 2. 1-pole brightness high-shelf tilt coefficient
  const tiltAmount = (brightness - 0.55) * 0.85; // negative = warmer, positive = brighter
  const prevIn = new Float64Array(chCount);

  for (let f = 0; f < outFrames; f++) {
    const srcPos = f * pitchRatio;
    const idx0 = Math.min(frameCount - 1, Math.floor(srcPos));
    const idx1 = Math.min(frameCount - 1, idx0 + 1);
    const frac = srcPos - idx0;

    for (let ch = 0; ch < chCount; ch++) {
      const s0 = seg.pcm.readInt16LE((idx0 * chCount + ch) * 2) / 32768;
      const s1 = seg.pcm.readInt16LE((idx1 * chCount + ch) * 2) / 32768;
      const sample = s0 + (s1 - s0) * frac;

      const diff = sample - prevIn[ch];
      prevIn[ch] = sample;
      const tilted = needsTone ? sample + tiltAmount * diff : sample;

      const amplified = tilted * gain;
      const limited =
        Math.abs(amplified) > 0.92
          ? Math.tanh(amplified * 1.15) / Math.tanh(1.15)
          : amplified;
      const clamped = Math.max(-1, Math.min(1, limited));
      outBuf.writeInt16LE(
        clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767),
        (f * chCount + ch) * 2
      );
    }
  }

  return {
    ...seg,
    pcm: outBuf,
  };
}

/**
 * Extracts raw PCM and format metadata from a RIFF/WAVE buffer (or treats
 * headerless audio as 24kHz 16-bit mono PCM returned by Gemini TTS).
 */
function parseWavOrPcm(raw: Buffer, mimeType?: string): ParsedWav {
  if (
    raw.length >= 44 &&
    raw.toString("ascii", 0, 4) === "RIFF" &&
    raw.toString("ascii", 8, 12) === "WAVE"
  ) {
    let sampleRate = 24000;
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
        sampleRate = raw.readUInt32LE(dataStart + 4) || 24000;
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

  let sampleRate = 24000;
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

function encodeWavFromPcm(
  pcm: Buffer,
  sampleRate: number,
  numChannels: number,
  bitsPerSample: number
): Buffer {
  const blockAlign = numChannels * (bitsPerSample / 8);
  const byteRate = sampleRate * blockAlign;
  const header = Buffer.alloc(44);
  header.write("RIFF", 0, "ascii");
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8, "ascii");
  header.write("fmt ", 12, "ascii");
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36, "ascii");
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

function stitchWavSegments(
  segments: ParsedWav[],
  targetDurationSec?: number
): { wavBuffer: Buffer; durationSec: number; speechOnlySec: number } {
  const first = segments[0];
  const { sampleRate, numChannels, bitsPerSample } = first;
  const blockAlign = Math.max(1, numChannels * (bitsPerSample / 8));
  const bytesPerSec = Math.max(1, sampleRate * blockAlign);

  const speechBytes = segments.reduce((sum, seg) => sum + seg.pcm.length, 0);
  const speechOnlySec = speechBytes / bytesPerSec;

  const numGaps = Math.max(0, segments.length - 1);
  let gapSec = 0.48;
  let leadOutPadSec = 0;

  if (
    typeof targetDurationSec === "number" &&
    Number.isFinite(targetDurationSec) &&
    targetDurationSec > speechOnlySec + 2 &&
    numGaps > 0
  ) {
    const desiredEndSec = Math.max(speechOnlySec + 1, targetDurationSec - 4);
    const remainingSec = Math.max(0, desiredEndSec - speechOnlySec);
    gapSec = Math.min(16, Math.max(0.75, remainingSec / numGaps));
    leadOutPadSec = 0.4;
  }

  const alignedGapBytes =
    Math.floor((gapSec * bytesPerSec) / blockAlign) * blockAlign;
  const gapBuffer = Buffer.alloc(Math.max(0, alignedGapBytes));
  const padBytes =
    Math.floor((leadOutPadSec * bytesPerSec) / blockAlign) * blockAlign;

  const chunks: Buffer[] = [];
  for (let i = 0; i < segments.length; i++) {
    chunks.push(segments[i].pcm);
    if (i < segments.length - 1 && gapBuffer.length > 0) {
      chunks.push(gapBuffer);
    }
  }
  if (padBytes > 0) {
    chunks.push(Buffer.alloc(padBytes));
  }

  const combinedPcm = Buffer.concat(chunks);
  const wavBuffer = encodeWavFromPcm(
    combinedPcm,
    sampleRate,
    numChannels,
    bitsPerSample
  );
  return {
    wavBuffer,
    durationSec: combinedPcm.length / bytesPerSec,
    speechOnlySec,
  };
}

/**
 * Expands long soliloquies/monologues into individual dramatic stanzas when
 * pacing to a full orchestral movement, while preserving every spoken line
 * with zero truncation.
 */
function expandLinesForDramaticPacing(
  lines: SpokenLine[],
  wantsFullMovementPacing: boolean
): SpokenLine[] {
  if (!wantsFullMovementPacing || lines.length >= 6) {
    return lines;
  }
  const expanded: SpokenLine[] = [];
  for (const line of lines) {
    const sentences = line.text
      .split(/(?<=[.!?—;])\s+/)
      .map((s: string) => s.trim())
      .filter((s: string) => s.length > 0);
    if (sentences.length <= 1) {
      expanded.push(line);
      continue;
    }
    let buffer = "";
    for (let i = 0; i < sentences.length; i++) {
      buffer = buffer ? `${buffer} ${sentences[i]}` : sentences[i];
      const isLast = i === sentences.length - 1;
      if (buffer.split(/\s+/).length >= 8 || isLast) {
        expanded.push({ ...line, text: buffer });
        buffer = "";
      }
    }
  }
  return expanded.length > 0 ? expanded : lines;
}

/**
 * Groups consecutive dialogue lines belonging to the same speaker into
 * individual character turns so EVERY character in a 1, 2, 3, 4, 5+ cast
 * speaks in their own distinct voice across 100% of their lines without
 * ever collapsing Speaker 3+ onto Speaker 2.
 */
function buildIndividualSpeakerTurns(
  lines: SpokenLine[],
  speakerVoiceMap: Map<string, DramaticVoiceName>,
  findActor: (name: string) => ActorConfig | undefined,
  wantsFullMovementPacing: boolean
): SpeakerTurnBatch[] {
  const turns: SpeakerTurnBatch[] = [];
  const maxLinesPerTurn = wantsFullMovementPacing ? 2 : 6;

  for (const line of lines) {
    const speaker = line.speaker || "Narrator";
    const voiceName =
      speakerVoiceMap.get(speaker.toLowerCase()) ??
      speakerVoiceMap.get(normalizeCharacterName(speaker)) ??
      "Charon";
    const last = turns[turns.length - 1];

    if (
      last &&
      last.speaker.toLowerCase() === speaker.toLowerCase() &&
      last.lines.length < maxLinesPerTurn &&
      !(wantsFullMovementPacing && lines.length <= 12)
    ) {
      last.lines.push(line);
    } else {
      turns.push({
        speaker,
        voiceName,
        actor: findActor(speaker),
        lines: [line],
      });
    }
  }

  return turns;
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

    // Assign a distinct individual voice to EVERY unique speaker in order of appearance,
    // honoring exact/normalized actor matches so characters NEVER switch voices across scenes.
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
    // Seed with explicit actor voices so fallback assignments never steal another cast member's voice
    for (const a of actors) {
      if (a.voiceName) usedVoices.add(a.voiceName);
    }
    const speakerVoiceMap = new Map<string, DramaticVoiceName>();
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
      voiceAssignments.push({
        speaker,
        voiceName: voice,
        vocalMode: actor?.vocalProfile?.mode ?? "spoken",
        vocalFach: actor?.vocalProfile?.fach,
      });
    });

    const targetDurationSec =
      typeof body.targetDurationSec === "number" &&
      Number.isFinite(body.targetDurationSec) &&
      body.targetDurationSec > 10
        ? body.targetDurationSec
        : undefined;
    const wantsFullMovementPacing = Boolean(targetDurationSec);

    const preparedLines = expandLinesForDramaticPacing(
      perf.spokenLines,
      wantsFullMovementPacing
    );

    // Build chronological individual-character turns so 1, 2, 3, 4, 5+ actors
    // each perform in their own dedicated voice across 100% of their spoken lines.
    const turns = buildIndividualSpeakerTurns(
      preparedLines,
      speakerVoiceMap,
      findActor,
      wantsFullMovementPacing
    );

    const runVoicePipeline = async (onStage?: (stage: string) => void) => {
      const ttsAi = getGeminiTtsClient();
      let completedTurns = 0;

      const wavSegments = await runWithConcurrency(turns, 3, async (turn) => {
        onStage?.(
          `Synthesizing ${turn.speaker} (${turn.voiceName}) · ${completedTurns + 1}/${turns.length}…`
        );
        const parts = turn.lines.map((line) => ({
          text: line.text,
          speechMetadata: {
            style: buildPsychometricStyleDirective(
              turn.actor,
              body.psychometrics,
              line.tone,
              line.pace,
              line.cueDirection
            ),
          },
        }));

        const response = await ttsAi.models.generateContent({
          model: FLAGSHIP_GEMINI_MODELS.dramaticTts,
          contents: [{ role: "user", parts }],
          config: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: turn.voiceName },
              },
            },
          },
        });

        const inlinePart =
          response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
        if (!inlinePart?.data) {
          throw new Error(
            `Gemini 3.8 Flash TTS returned an empty audio segment for ${turn.speaker}.`
          );
        }
        completedTurns += 1;
        const parsedSeg = parseWavOrPcm(
          Buffer.from(inlinePart.data, "base64"),
          inlinePart.mimeType
        );
        return shapePcmWithVocalProfile(parsedSeg, turn.actor?.vocalProfile);
      });

      onStage?.("Stitching chronological multi-character master WAV…");
      const stitched = stitchWavSegments(wavSegments, targetDurationSec);

      const modeLabel =
        distinctSpeakers.length === 1
          ? "single-speaker"
          : distinctSpeakers.length === 2
          ? "dual-cast"
          : `ensemble-${distinctSpeakers.length}-voices`;

      return {
        wavBuffer: stitched.wavBuffer,
        meta: {
          mimeType: "audio/wav",
          model: FLAGSHIP_GEMINI_MODELS.dramaticTts,
          mode: modeLabel,
          lineCount: perf.spokenLines.length,
          stanzaCount: wavSegments.length,
          durationSec: Number(stitched.durationSec.toFixed(2)),
          speechOnlySec: Number(stitched.speechOnlySec.toFixed(2)),
          voiceAssignments,
          orderedTurns: turns.map((t, i) => ({
            order: i + 1,
            speaker: t.speaker,
            voiceName: t.voiceName,
            lineCount: t.lines.length,
            preview: (t.lines[0]?.text ?? "").slice(0, 72),
          })),
        },
      };
    };

    if (body.async) {
      const job = createRenderJob(
        "voice",
        `Casting ${distinctSpeakers.length} character ${
          distinctSpeakers.length === 1 ? "voice" : "voices"
        } across ${turns.length} chronological turns…`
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
