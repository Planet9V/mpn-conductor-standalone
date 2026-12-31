import { NextRequest, NextResponse } from "next/server";
import { Type } from "@google/genai";
import { runWithGeminiQuota } from "@/lib/server/api-quota-guard";
import {
  FLAGSHIP_GEMINI_MODELS,
  formatGeminiError,
  getGeminiClient,
} from "@/lib/server/gemini-client";
import {
  ORCHESTRATION_STYLES,
  VOCAL_STYLES,
  type PsychometricState,
  type VocalStyle,
} from "@/lib/psychometric-calculus";

export const maxDuration = 300;

const clamp01 = (v: unknown, fallback = 0.5): number => {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Number(Math.max(0, Math.min(1, n)).toFixed(2));
};

export async function POST(req: NextRequest) {
  return runWithGeminiQuota(req, "analyze_voice", () => handlePost(req));
}

async function handlePost(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      audioBase64?: string;
      mimeType?: string;
      durationSeconds?: number;
      label?: string;
      acousticMetrics?: {
        rmsEnergy: number;
        spectralCentroidHz: number;
        zeroCrossingRate: number;
        speechCadence: number;
      };
    };

    if (!body.audioBase64 || typeof body.audioBase64 !== "string") {
      return NextResponse.json(
        { error: "Encoded audio data is required for voice psychometric analysis." },
        { status: 400 }
      );
    }

    const mimeType = body.mimeType || "audio/webm";
    const metrics = body.acousticMetrics ?? {
      rmsEnergy: 0.12,
      spectralCentroidHz: 1100,
      zeroCrossingRate: 0.08,
      speechCadence: 2.4,
    };

    const ai = getGeminiClient();

    // Step 1: Verbatim audio transcription via gemini-3.5-transcribe
    const transcribeRes = await ai.models.generateContent({
      model: FLAGSHIP_GEMINI_MODELS.transcribe,
      contents: [
        {
          parts: [
            {
              inlineData: {
                mimeType,
                data: body.audioBase64,
              },
            },
            {
              text: "Transcribe this spoken performance verbatim with accurate punctuation. Return only the spoken words without speaker labels or timestamps.",
            },
          ],
        },
      ],
    });

    const transcript = (transcribeRes.text ?? "").trim();

    // Step 2: Psychometric inference combining verbatim transcript + acoustic DSP features via gemini-4-hydrogen
    const validStyleIds = ORCHESTRATION_STYLES.map((s) => s.id);
    const validVocalStyles = VOCAL_STYLES.map((v) => v.id);

    const analysisPrompt = [
      `You are a clinical musicologist specializing in the McKenney-Lacan Musical Psychometric Notation (MPN) calculus.`,
      `Analyze the following spoken recording's verbatim transcript and measured Web Audio DSP acoustic metrics to infer its 0..1 psychometric coordinates.`,
      `Acoustic DSP Telemetry:`,
      `- RMS Vocal Energy: ${metrics.rmsEnergy.toFixed(4)} (higher = louder / higher Dominance & arousal)`,
      `- Spectral Centroid: ${metrics.spectralCentroidHz.toFixed(1)} Hz (higher = brighter, tenser timbre)`,
      `- Zero-Crossing Rate: ${metrics.zeroCrossingRate.toFixed(4)} (higher = sharp consonantal/fricative edge / entropy)`,
      `- Speech Cadence: ${metrics.speechCadence.toFixed(2)} onset peaks/sec`,
      `- Duration: ${Number(body.durationSeconds || 0).toFixed(1)} seconds`,
      `Verbatim Transcript:\n"${transcript || "[Non-verbal or quiet vocalization]"}"`,
      `Return a concise formal academic rationale, the inferred McKenney-Lacan psychometric state, recommendedStyleId from [${validStyleIds.join(", ")}], and recommendedVocalStyle from [${validVocalStyles.join(", ")}].`,
    ].join("\n");

    const inferenceRes = await ai.models.generateContent({
      model: FLAGSHIP_GEMINI_MODELS.complexReasoning,
      contents: analysisPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            rationale: { type: Type.STRING },
            recommendedStyleId: { type: Type.STRING },
            recommendedVocalStyle: { type: Type.STRING },
            psychometrics: {
              type: Type.OBJECT,
              properties: {
                trauma: { type: Type.NUMBER },
                entropy: { type: Type.NUMBER },
                stability: { type: Type.NUMBER },
                rsi: {
                  type: Type.OBJECT,
                  properties: {
                    real: { type: Type.NUMBER },
                    symbolic: { type: Type.NUMBER },
                    imaginary: { type: Type.NUMBER },
                  },
                  required: ["real", "symbolic", "imaginary"],
                },
                disc: {
                  type: Type.OBJECT,
                  properties: {
                    D: { type: Type.NUMBER },
                    I: { type: Type.NUMBER },
                    S: { type: Type.NUMBER },
                    C: { type: Type.NUMBER },
                  },
                  required: ["D", "I", "S", "C"],
                },
              },
              required: ["trauma", "entropy", "stability", "rsi", "disc"],
            },
          },
          required: [
            "rationale",
            "recommendedStyleId",
            "recommendedVocalStyle",
            "psychometrics",
          ],
        },
      },
    });

    const infText = inferenceRes.text;
    if (!infText) {
      return NextResponse.json(
        { error: "Psychometric voice inference returned an empty response." },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(infText) as Record<string, unknown>;
    const rawP = (parsed.psychometrics as Record<string, unknown>) ?? {};
    const rsi = (rawP.rsi as Record<string, unknown>) ?? {};
    const disc = (rawP.disc as Record<string, unknown>) ?? {};

    const psychometrics: PsychometricState = {
      trauma: clamp01(rawP.trauma, 0.5),
      entropy: clamp01(rawP.entropy, 0.45),
      stability: clamp01(rawP.stability, 0.52),
      rsi: {
        real: clamp01(rsi.real, 0.5),
        symbolic: clamp01(rsi.symbolic, 0.55),
        imaginary: clamp01(rsi.imaginary, 0.45),
      },
      disc: {
        D: clamp01(disc.D, 0.5),
        I: clamp01(disc.I, 0.5),
        S: clamp01(disc.S, 0.5),
        C: clamp01(disc.C, 0.5),
      },
    };

    const recommendedStyleId = validStyleIds.includes(
      String(parsed.recommendedStyleId)
    )
      ? String(parsed.recommendedStyleId)
      : "chamber_quartet";

    const recommendedVocalStyle: VocalStyle = validVocalStyles.includes(
      String(parsed.recommendedVocalStyle) as VocalStyle
    )
      ? (String(parsed.recommendedVocalStyle) as VocalStyle)
      : "art_song";

    return NextResponse.json({
      transcript,
      rationale: String(parsed.rationale || "").slice(0, 4000),
      recommendedStyleId,
      recommendedVocalStyle,
      psychometrics,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
