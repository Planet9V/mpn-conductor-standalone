import { NextRequest, NextResponse } from "next/server";
import { runWithGeminiQuota } from "@/lib/server/api-quota-guard";
import { ThinkingLevel, Type } from "@google/genai";
import {
  FLAGSHIP_GEMINI_MODELS,
  formatGeminiError,
  getGeminiClient,
} from "@/lib/server/gemini-client";
import {
  canAccessRenderJob,
  completeRenderJob,
  createRenderJob,
  failRenderJob,
  getRenderJob,
  updateRenderJobStage,
} from "@/lib/server/render-jobs";
import { createNdjsonStreamResponse } from "@/lib/server/ndjson-stream";

export const maxDuration = 300;

interface TranscribeScoreRequestBody {
  audioDataUrl?: string;
  /** Prefer referencing a server-side render job buffer to avoid re-uploading multi-MB base64 payloads over the proxy. */
  sourceJobId?: string;
  title: string;
  keyRoot: string;
  mode: string;
  tempo: number;
  timeSignature: string;
  beatsPerMeasure: number;
  barCount: number;
  styleName?: string;
  actors: Array<{
    actorId: string;
    actorName: string;
    role: string;
    instrumentName: string;
    minMidi: number;
    maxMidi: number;
    clef: string;
  }>;
  async?: boolean;
  stream?: boolean;
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

function resolveAudioPayload(
  body: TranscribeScoreRequestBody,
  callerUid?: string,
  isAdmin = false
): { mimeType: string; data: string } | null {
  if (body.sourceJobId) {
    const srcJob = getRenderJob(body.sourceJobId);
    if (
      srcJob &&
      canAccessRenderJob(srcJob, callerUid, isAdmin) &&
      srcJob.audioBuffer &&
      srcJob.audioBuffer.length > 0
    ) {
      return {
        mimeType: srcJob.mimeType || "audio/mpeg",
        data: srcJob.audioBuffer.toString("base64"),
      };
    }
  }
  if (body.audioDataUrl) {
    return parseDataUrl(body.audioDataUrl);
  }
  return null;
}

async function executeTranscribePipeline(
  body: TranscribeScoreRequestBody,
  parsedAudio: { mimeType: string; data: string },
  onStage?: (stage: string, pct: number) => void
): Promise<{ staves: unknown[] }> {
  const ai = getGeminiClient();
  const targetBars = Math.min(Math.max(4, body.barCount || 16), 256);

  onStage?.(
    `Listening to audio master and engraving ${targetBars} bars across ${body.actors.length} staves…`,
    35
  );

  const prompt = [
    `You are an expert conservatory music transcriber with absolute pitch.`,
    `LISTEN CAREFULLY to the attached audio recording of "${body.title}"${body.styleName ? ` (${body.styleName})` : ""} and transcribe the ACTUAL melody, countermelodies, harmonic accompaniment, and bass line that you hear in this audio into multi-stave symbolic notation across ${targetBars} measures (${body.timeSignature}, ${body.beatsPerMeasure} beats per measure, tonal reference ${body.keyRoot} ${body.mode}, ~${body.tempo} BPM).`,
    `Map the musical layers you hear onto these character staves, staying strictly within each instrument's MIDI range:`,
    body.actors
      .map(
        (a, idx) =>
          `- actorId="${a.actorId}" (${a.actorName}, ${a.instrumentName}, ${a.clef} clef, MIDI ${a.minMidi}..${a.maxMidi}) -> ${
            idx === 0
              ? "Primary audible lead melody"
              : a.clef === "bass"
              ? "Audible bass line / low foundation"
              : "Audible harmonic inner voice / countermelody"
          }`
      )
      .join("\n"),
    `TRANSCRIPTION RULES:`,
    `1. Transcribe the REAL pitches, rhythms, phrasing, rests, and melodic contour actually present in the recording — do NOT write repetitive generic patterns.`,
    `2. Return measures 0..${targetBars - 1} for every actorId.`,
    `3. Keep startBeat in [0, ${body.beatsPerMeasure - 0.25}] and startBeat + durationBeats <= ${body.beatsPerMeasure}, and velocity in [38, 118].`,
  ].join("\n\n");

  let lastErr: unknown = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: FLAGSHIP_GEMINI_MODELS.complexReasoning,
        contents: [
          {
            inlineData: {
              mimeType: parsedAudio.mimeType,
              data: parsedAudio.data,
            },
          },
          { text: prompt },
        ],
        config: {
          responseMimeType: "application/json",
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              staves: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    actorId: { type: Type.STRING },
                    measures: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          measureIndex: { type: Type.INTEGER },
                          lyricPhrase: { type: Type.STRING },
                          notes: {
                            type: Type.ARRAY,
                            items: {
                              type: Type.OBJECT,
                              properties: {
                                midi: { type: Type.INTEGER },
                                startBeat: { type: Type.NUMBER },
                                durationBeats: { type: Type.NUMBER },
                                velocity: { type: Type.INTEGER },
                              },
                              required: [
                                "midi",
                                "startBeat",
                                "durationBeats",
                                "velocity",
                              ],
                            },
                          },
                        },
                        required: ["measureIndex", "notes"],
                      },
                    },
                  },
                  required: ["actorId", "measures"],
                },
              },
            },
            required: ["staves"],
          },
        },
      });

      const rawText = response.text;
      if (!rawText) {
        throw new Error("Audio-to-score transcription returned an empty payload.");
      }

      const parsed = JSON.parse(rawText) as { staves?: unknown[] };
      if (!Array.isArray(parsed.staves) || parsed.staves.length === 0) {
        throw new Error("Audio-to-score transcription did not return valid staves.");
      }

      return { staves: parsed.staves };
    } catch (err) {
      lastErr = err;
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
  }
  throw lastErr instanceof Error
    ? lastErr
    : new Error("Audio-to-score transcription failed.");
}

/**
 * Listens directly to a rendered audio recording (e.g., Lyria 3 MP3) using
 * Gemini multimodal audio understanding and transcribes the actual heard
 * melody, countermelody, chords, and bass line into Conductor Multi-Stave notation.
 */
export async function POST(req: NextRequest) {
  return runWithGeminiQuota(req, "score_transcribe", (quota) =>
    handlePost(req, quota.identity?.uid, Boolean(quota.identity?.isAdmin))
  );
}

async function handlePost(
  req: NextRequest,
  ownerUid?: string,
  isAdmin = false
): Promise<Response> {
  try {
    const body = (await req.json()) as TranscribeScoreRequestBody;
    if (!body?.actors?.length || (!body.audioDataUrl && !body.sourceJobId)) {
      return NextResponse.json(
        { error: "audioDataUrl or sourceJobId and actors are required to transcribe audio to score." },
        { status: 400 }
      );
    }

    const parsedAudio = resolveAudioPayload(body, ownerUid, isAdmin);
    if (!parsedAudio) {
      return NextResponse.json(
        { error: "Unable to resolve audio buffer for transcription." },
        { status: 400 }
      );
    }

    if (body.stream) {
      return createNdjsonStreamResponse(async ({ emitStage, emitResult }) => {
        emitStage("Analyzing audio master for multi-stave transcription…", 10);
        const out = await executeTranscribePipeline(
          body,
          parsedAudio,
          (stage, pct) => emitStage(stage, pct)
        );
        emitResult({ meta: out });
      });
    }

    if (body.async) {
      const job = createRenderJob(
        "transcribe",
        "Analyzing audio master for multi-stave transcription…",
        10,
        ownerUid
      );
      void (async () => {
        try {
          const out = await executeTranscribePipeline(
            body,
            parsedAudio,
            (stage, pct) => updateRenderJobStage(job.id, stage, pct)
          );
          completeRenderJob(job.id, { meta: out });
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

    const out = await executeTranscribePipeline(body, parsedAudio);
    return NextResponse.json(out);
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
