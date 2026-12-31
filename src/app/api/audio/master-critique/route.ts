import { NextRequest, NextResponse } from "next/server";
import { Type } from "@google/genai";
import { runWithGeminiQuota } from "@/lib/server/api-quota-guard";
import {
  FLAGSHIP_GEMINI_MODELS,
  formatGeminiError,
  getGeminiClient,
} from "@/lib/server/gemini-client";
import {
  sanitizePracticumConfig,
  type HallAcousticPreset,
  type MultimodalMasterCritique,
  type PracticumConfig,
} from "@/lib/practicum-musicality";
import type { PsychometricState } from "@/lib/psychometric-calculus";

export const maxDuration = 300;

const ALLOWED_AUDIO_MIMES = new Set([
  "audio/wav",
  "audio/wave",
  "audio/x-wav",
  "audio/mpeg",
  "audio/mp3",
  "audio/webm",
  "audio/ogg",
]);

const MAX_AUDIO_BASE64_CHARS = 14_000_000;

interface MasterCritiqueRequestBody {
  audioBase64?: string;
  audioMimeType?: string;
  title?: string;
  styleName?: string;
  dominantRegister?: string;
  psychometrics?: PsychometricState;
  currentPracticum?: Partial<PracticumConfig>;
  currentLyriaPrompt?: string;
}

const CRITIQUE_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    acousticDiagnosis: { type: Type.STRING },
    recommendedHallPreset: {
      type: Type.STRING,
      description:
        "One of: dry_studio, recital_salon, chamber_opera, symphonic_hall",
    },
    recommendedSpotlightDucking: { type: Type.NUMBER },
    recommendedSidechainVocalCarveDb: { type: Type.NUMBER },
    recommendedMasterEq: {
      type: Type.OBJECT,
      properties: {
        lowShelfDb: { type: Type.NUMBER },
        midCarveHz: { type: Type.NUMBER },
        midCarveDb: { type: Type.NUMBER },
        presenceShelfDb: { type: Type.NUMBER },
        reverbTrim: { type: Type.NUMBER },
        targetRms: { type: Type.NUMBER },
      },
      required: [
        "lowShelfDb",
        "midCarveHz",
        "midCarveDb",
        "presenceShelfDb",
        "reverbTrim",
        "targetRms",
      ],
    },
    correctiveLyriaPrompt: { type: Type.STRING },
  },
  required: [
    "acousticDiagnosis",
    "recommendedHallPreset",
    "recommendedSpotlightDucking",
    "recommendedSidechainVocalCarveDb",
    "recommendedMasterEq",
    "correctiveLyriaPrompt",
  ],
};

export async function POST(req: NextRequest) {
  return runWithGeminiQuota(req, "audio_critique", () => handlePost(req));
}

async function handlePost(req: NextRequest) {
  try {
    const body = (await req.json()) as MasterCritiqueRequestBody;
    if (!body?.audioBase64 || typeof body.audioBase64 !== "string") {
      return NextResponse.json(
        { error: "Rendered audio data is required for multimodal mastering critique." },
        { status: 400 }
      );
    }

    const cleaned = body.audioBase64.replace(/^data:[^;]+;base64,/, "").trim();
    if (!cleaned || cleaned.length > MAX_AUDIO_BASE64_CHARS) {
      return NextResponse.json(
        { error: "Audio payload is empty or exceeds the 10 MB critique limit." },
        { status: 413 }
      );
    }

    const rawMime = (body.audioMimeType || "audio/wav").toLowerCase().trim();
    if (!ALLOWED_AUDIO_MIMES.has(rawMime)) {
      return NextResponse.json(
        { error: `Unsupported audio MIME type: ${rawMime}` },
        { status: 400 }
      );
    }
    const mimeType = rawMime === "audio/mp3" ? "audio/mpeg" : rawMime;

    const currentCfg = sanitizePracticumConfig(body.currentPracticum);

    const promptText = [
      `You are a senior classical mastering engineer and psychoacoustic specialist evaluating a realized MPN Conductor performance.`,
      `Listen closely to the attached audio recording and diagnose its tonal balance, stereo hall depth, low-frequency clarity, mid-band vocal intelligibility, and fidelity to the declared McKenney-Lacan psychometric state.`,
      ``,
      `CONTEXT:`,
      `- Movement: ${String(body.title || "Untitled Movement").slice(0, 160)}`,
      `- Style Idiom: ${String(body.styleName || "Chamber Orchestral").slice(0, 80)}`,
      `- Dominant Lacanian Register: ${String(body.dominantRegister || "symbolic")}`,
      `- Psychometrics: Trauma=${body.psychometrics?.trauma ?? 0.5}, Entropy=${body.psychometrics?.entropy ?? 0.5}`,
      `- Current Practicum Settings: ${JSON.stringify(currentCfg)}`,
      body.currentLyriaPrompt
        ? `- Current Lyria Prompt: ${body.currentLyriaPrompt.slice(0, 1200)}`
        : "",
      ``,
      `OUTPUT REQUIREMENTS:`,
      `- acousticDiagnosis: 2-3 concise formal academic sentences describing what you actually hear (spectral balance, low-end clarity, vocal space, hall bloom) and the exact acoustic rationale for your adjustments.`,
      `- recommendedHallPreset: choose strictly from ["dry_studio", "recital_salon", "chamber_opera", "symphonic_hall"].`,
      `- recommendedSpotlightDucking: 0.0..1.0.`,
      `- recommendedSidechainVocalCarveDb: -9.0..0.0 dB.`,
      `- recommendedMasterEq: lowShelfDb (-4..4), midCarveHz (900..2800), midCarveDb (-7..0), presenceShelfDb (-3..4), reverbTrim (0.65..1.35), targetRms (0.12..0.22).`,
      `- correctiveLyriaPrompt: a refined single-paragraph orchestration prompt correcting any tonal, tempo, or vocal-balance drift you heard (for optional Pass-2 Lyria re-rendering).`,
    ]
      .filter(Boolean)
      .join("\n");

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: FLAGSHIP_GEMINI_MODELS.complexReasoning,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: cleaned,
            },
          },
          { text: promptText },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: CRITIQUE_RESPONSE_SCHEMA,
      },
    });

    const raw = (response.text ?? "").trim();
    if (!raw) {
      return NextResponse.json(
        { error: "Multimodal mastering critic returned an empty response." },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(raw) as {
      acousticDiagnosis?: string;
      recommendedHallPreset?: HallAcousticPreset;
      recommendedSpotlightDucking?: number;
      recommendedSidechainVocalCarveDb?: number;
      recommendedMasterEq?: Partial<PracticumConfig["masterEq"]>;
      correctiveLyriaPrompt?: string;
    };

    const sanitized = sanitizePracticumConfig({
      ...currentCfg,
      hallPreset: parsed.recommendedHallPreset,
      spotlightDucking: parsed.recommendedSpotlightDucking,
      sidechainVocalCarveDb: parsed.recommendedSidechainVocalCarveDb,
      masterEq: {
        ...currentCfg.masterEq,
        ...(parsed.recommendedMasterEq ?? {}),
      },
    });

    const critique: MultimodalMasterCritique = {
      model: FLAGSHIP_GEMINI_MODELS.complexReasoning,
      evaluatedAtIso: new Date().toISOString(),
      acousticDiagnosis:
        String(parsed.acousticDiagnosis || "").trim() ||
        "Spectral balance evaluated; conservative conservatory mastering trim recommended.",
      recommendedHallPreset: sanitized.hallPreset,
      recommendedSpotlightDucking: sanitized.spotlightDucking,
      recommendedSidechainVocalCarveDb: sanitized.sidechainVocalCarveDb,
      recommendedMasterEq: sanitized.masterEq,
      correctiveLyriaPrompt: String(parsed.correctiveLyriaPrompt || "").trim(),
    };

    return NextResponse.json(critique);
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
