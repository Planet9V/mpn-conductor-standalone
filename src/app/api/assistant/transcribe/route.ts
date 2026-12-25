import { NextRequest, NextResponse } from "next/server";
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

const MAX_AUDIO_BASE64_LEN = 11_000_000; // ~8 MB audio clip
const ALLOWED_AUDIO_MIMES = new Set([
  "audio/webm",
  "audio/wav",
  "audio/mpeg",
  "audio/mp3",
  "audio/mp4",
  "audio/ogg",
]);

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
      audioBase64?: string;
      mimeType?: string;
    };

    const audioBase64 =
      typeof body.audioBase64 === "string" ? body.audioBase64.trim() : "";
    const rawMime =
      typeof body.mimeType === "string"
        ? body.mimeType.split(";")[0].toLowerCase().trim()
        : "audio/webm";

    if (!audioBase64) {
      return NextResponse.json(
        { error: "No audio recording was received." },
        { status: 400 }
      );
    }
    if (audioBase64.length > MAX_AUDIO_BASE64_LEN) {
      return NextResponse.json(
        { error: "Audio clip is too large (max 8 MB)." },
        { status: 400 }
      );
    }
    if (!ALLOWED_AUDIO_MIMES.has(rawMime)) {
      return NextResponse.json(
        { error: `Unsupported audio format: ${rawMime}` },
        { status: 400 }
      );
    }

    const audioAi = getGeminiBetaClient();
    const interaction = await audioAi.interactions.create({
      model: "gemini-3.5-transcribe",
      input: [
        {
          type: "audio",
          data: audioBase64,
          mime_type: rawMime === "audio/mp3" ? "audio/mpeg" : rawMime,
        },
        {
          type: "text",
          text: "Transcribe the spoken words accurately into clean plain text. Return only the spoken words with no commentary or timestamps. If only silence or background noise is heard, return an empty string.",
        },
      ],
      store: false,
    });

    const transcript = (interaction.output_text ?? "").trim();
    return NextResponse.json({ transcript });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
