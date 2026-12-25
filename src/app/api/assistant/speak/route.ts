import { NextRequest, NextResponse } from "next/server";
import {
  ALLOWED_ASSISTANT_VOICES,
  type AssistantVoiceName,
} from "@/lib/assistant-types";
import {
  checkAssistantRateLimit,
  getCallerKeyFromRequest,
} from "@/lib/server/assistant-knowledge";
import {
  formatGeminiError,
  getGeminiBetaClient,
} from "@/lib/server/gemini-client";
import { extractBearerToken } from "@/lib/server/api-quota-guard";
import { verifyFirebaseIdToken } from "@/lib/server/firebase-token-verify";

export const maxDuration = 45;

export async function POST(req: NextRequest) {
  try {
    let verifiedUid: string | undefined;
    const bearer = extractBearerToken(req);
    if (bearer) {
      try {
        const identity = await verifyFirebaseIdToken(bearer);
        verifiedUid = identity.uid;
      } catch {
        // Optional auth
      }
    }

    const rate = checkAssistantRateLimit(getCallerKeyFromRequest(req, verifiedUid));
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Voice rate limit reached. Please retry in ${rate.retryAfterSec ?? 30}s.` },
        { status: 429 }
      );
    }

    const body = (await req.json()) as {
      text?: string;
      voice?: string;
    };

    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (!text) {
      return NextResponse.json({ error: "No text provided to speak." }, { status: 400 });
    }

    const voice: AssistantVoiceName =
      typeof body.voice === "string" && ALLOWED_ASSISTANT_VOICES.has(body.voice)
        ? (body.voice as AssistantVoiceName)
        : "Kore";

    const audioAi = getGeminiBetaClient();
    const interaction = await audioAi.interactions.create({
      model: "gemini-3.8-flash-lite-tts",
      input: [
        {
          type: "text",
          text: text.slice(0, 1500),
          annotations: [
            {
              type: "speech_metadata",
              style: "Warm, clear, calm conservatory assistant",
            },
          ],
        },
      ],
      response_format: { type: "audio" },
      generation_config: {
        speech_config: [
          {
            language: "en-US",
            voice,
          },
        ],
      },
      store: false,
    });

    if (!interaction.output_audio?.data) {
      return NextResponse.json(
        { error: "Speech synthesis returned no audio." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      audioBase64: interaction.output_audio.data,
      mimeType: interaction.output_audio.mime_type || "audio/wav",
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
