import { NextRequest, NextResponse } from "next/server";
import { Type } from "@google/genai";
import {
  FLAGSHIP_GEMINI_MODELS,
  formatGeminiError,
  getGeminiClient,
} from "@/lib/server/gemini-client";

export const maxDuration = 90;

interface TranscribeScoreRequestBody {
  audioDataUrl: string;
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
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

/**
 * Listens directly to a rendered audio recording (e.g., Lyria 3 MP3) using
 * Gemini multimodal audio understanding and transcribes the actual heard
 * melody, countermelody, chords, and bass line into Conductor Multi-Stave notation.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as TranscribeScoreRequestBody;
    if (!body?.audioDataUrl || !body?.actors?.length) {
      return NextResponse.json(
        { error: "audioDataUrl and actors are required to transcribe audio to score." },
        { status: 400 }
      );
    }

    const parsedAudio = parseDataUrl(body.audioDataUrl);
    if (!parsedAudio) {
      return NextResponse.json(
        { error: "Invalid base64 audioDataUrl." },
        { status: 400 }
      );
    }

    const ai = getGeminiClient();
    const targetBars = Math.min(Math.max(4, body.barCount || 16), 32);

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
      return NextResponse.json(
        { error: "Audio-to-score transcription returned an empty payload." },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(rawText) as { staves?: unknown[] };
    if (!Array.isArray(parsed.staves) || parsed.staves.length === 0) {
      return NextResponse.json(
        { error: "Audio-to-score transcription did not return valid staves." },
        { status: 502 }
      );
    }

    return NextResponse.json({ staves: parsed.staves });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
