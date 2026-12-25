import { NextRequest, NextResponse } from "next/server";
import {
  ALLOWED_ASSISTANT_PATHS,
  ALLOWED_ASSISTANT_THEMES,
  ALLOWED_ASSISTANT_VOICES,
  ALLOWED_STUDIO_PARAMS,
  type AssistantAction,
  type AssistantAttachmentInput,
  type AssistantContextSnapshot,
  type AssistantHistoryTurn,
  type AssistantVoiceName,
} from "@/lib/assistant-types";
import {
  buildAssistantSystemInstruction,
  checkAssistantRateLimit,
  getCallerKeyFromRequest,
} from "@/lib/server/assistant-knowledge";
import {
  formatGeminiError,
  getGeminiBetaClient,
  getGeminiClient,
} from "@/lib/server/gemini-client";
import { extractBearerToken } from "@/lib/server/api-quota-guard";
import { verifyFirebaseIdToken } from "@/lib/server/firebase-token-verify";

export const maxDuration = 60;

const MAX_MESSAGE_LEN = 8000;
const MAX_HISTORY_TURNS = 16;
const MAX_ATTACHMENTS = 4;
const MAX_ATTACHMENT_BASE64_LEN = 8_500_000; // ~6 MB decoded

const ALLOWED_IMAGE_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);
const ALLOWED_AUDIO_MIMES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/webm",
  "audio/mp4",
  "audio/ogg",
]);
const ALLOWED_TEXT_MIMES = new Set([
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/json",
]);

function sanitizeActions(
  rawActions: unknown,
  isAdmin: boolean
): AssistantAction[] {
  if (!Array.isArray(rawActions)) return [];
  const valid: AssistantAction[] = [];

  for (const item of rawActions.slice(0, 3)) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const label =
      typeof rec.label === "string" && rec.label.trim()
        ? rec.label.trim().slice(0, 48)
        : "";
    if (!label) continue;

    if (rec.type === "navigate" && typeof rec.path === "string") {
      if (rec.path === "/admin" && !isAdmin) continue;
      if (ALLOWED_ASSISTANT_PATHS.has(rec.path)) {
        valid.push({
          type: "navigate",
          path: rec.path as Extract<AssistantAction, { type: "navigate" }>["path"],
          label,
        });
      }
    } else if (rec.type === "set_theme" && typeof rec.theme === "string") {
      if (ALLOWED_ASSISTANT_THEMES.has(rec.theme)) {
        valid.push({
          type: "set_theme",
          theme: rec.theme as "cupertino" | "obsidian" | "monolith",
          label,
        });
      }
    } else if (
      rec.type === "set_studio_param" &&
      typeof rec.param === "string" &&
      (typeof rec.value === "string" || typeof rec.value === "number")
    ) {
      if (ALLOWED_STUDIO_PARAMS.has(rec.param)) {
        valid.push({
          type: "set_studio_param",
          param: rec.param as Extract<
            AssistantAction,
            { type: "set_studio_param" }
          >["param"],
          value: String(rec.value).slice(0, 80),
          label,
        });
      }
    }
  }

  return valid;
}

export async function POST(req: NextRequest) {
  try {
    let verifiedUid: string | undefined;
    let verifiedIsAdmin = false;
    const bearer = extractBearerToken(req);
    if (bearer) {
      try {
        const identity = await verifyFirebaseIdToken(bearer);
        verifiedUid = identity.uid;
        verifiedIsAdmin =
          identity.email?.toLowerCase() === "mckenneyengineers@gmail.com";
      } catch {
        // Optional auth: allow signed-out visitors on public pages while keeping admin actions locked
      }
    }

    const callerKey = getCallerKeyFromRequest(req, verifiedUid);
    const rate = checkAssistantRateLimit(callerKey);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Assistant rate limit reached. Please wait ${rate.retryAfterSec ?? 30}s and try again.`,
        },
        { status: 429 }
      );
    }

    const body = (await req.json()) as {
      message?: string;
      history?: AssistantHistoryTurn[];
      attachments?: AssistantAttachmentInput[];
      context?: AssistantContextSnapshot;
      speakReply?: boolean;
      voice?: string;
    };

    const message = typeof body.message === "string" ? body.message.trim() : "";
    const attachments = Array.isArray(body.attachments)
      ? body.attachments.slice(0, MAX_ATTACHMENTS)
      : [];

    if (!message && attachments.length === 0) {
      return NextResponse.json(
        { error: "Please enter a question or attach a file." },
        { status: 400 }
      );
    }

    if (message.length > MAX_MESSAGE_LEN) {
      return NextResponse.json(
        { error: `Message is too long (max ${MAX_MESSAGE_LEN} characters).` },
        { status: 400 }
      );
    }

    const voice: AssistantVoiceName =
      typeof body.voice === "string" && ALLOWED_ASSISTANT_VOICES.has(body.voice)
        ? (body.voice as AssistantVoiceName)
        : "Kore";

    const speakReply = Boolean(body.speakReply);
    const history = Array.isArray(body.history)
      ? body.history.slice(-MAX_HISTORY_TURNS)
      : [];

    // Build multimodal content blocks for current user turn
    const currentTurnBlocks: Array<Record<string, unknown>> = [];

    for (const att of attachments) {
      if (!att || typeof att.dataBase64 !== "string" || typeof att.mimeType !== "string") {
        continue;
      }
      if (att.dataBase64.length > MAX_ATTACHMENT_BASE64_LEN) {
        return NextResponse.json(
          { error: `Attachment "${att.name || "file"}" exceeds the 6 MB limit.` },
          { status: 400 }
        );
      }

      const mime = att.mimeType.toLowerCase().trim();
      const safeName = (att.name || "attachment").slice(0, 120);

      if (ALLOWED_IMAGE_MIMES.has(mime)) {
        currentTurnBlocks.push({
          type: "image",
          mime_type: mime,
          data: att.dataBase64,
        });
      } else if (mime === "application/pdf") {
        currentTurnBlocks.push({
          type: "document",
          mime_type: "application/pdf",
          data: att.dataBase64,
        });
      } else if (ALLOWED_AUDIO_MIMES.has(mime)) {
        currentTurnBlocks.push({
          type: "audio",
          mime_type: mime === "audio/mp3" ? "audio/mpeg" : mime,
          data: att.dataBase64,
        });
      } else if (ALLOWED_TEXT_MIMES.has(mime)) {
        const decoded = Buffer.from(att.dataBase64, "base64")
          .toString("utf8")
          .slice(0, 24000);
        currentTurnBlocks.push({
          type: "text",
          text: `[Attached file: ${safeName}]\n${decoded}`,
        });
      } else {
        return NextResponse.json(
          {
            error: `Unsupported file type (${mime}) for "${safeName}". Supported: PNG, JPG, WebP, PDF, TXT, MD, JSON, CSV, MP3, WAV, WebM.`,
          },
          { status: 400 }
        );
      }
    }

    if (message) {
      currentTurnBlocks.push({
        type: "text",
        text: message,
      });
    } else {
      currentTurnBlocks.push({
        type: "text",
        text: "Please analyze the attached file(s) in the context of my current workspace.",
      });
    }

    // Build stateless multi-turn conversation history for Interactions API
    const historyTranscript = history
      .filter(
        (t) =>
          t &&
          (t.role === "user" || t.role === "assistant") &&
          typeof t.text === "string" &&
          t.text.trim().length > 0
      )
      .map((t) => `${t.role === "user" ? "User" : "Assistant"}: ${t.text.trim().slice(0, 1500)}`)
      .join("\n");

    const inputBlocks: Array<Record<string, unknown>> = [];
    if (historyTranscript) {
      inputBlocks.push({
        type: "text",
        text: `Recent conversation history:\n${historyTranscript}\n\nRespond to the user's latest message below.`,
      });
    }
    inputBlocks.push(...currentTurnBlocks);

    const systemInstruction = buildAssistantSystemInstruction(
      body.context,
      speakReply
    );

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      input: inputBlocks as any,
      system_instruction: systemInstruction,
      generation_config: {
        thinking_level: "low",
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            reply: {
              type: "string",
              description: "Clear, helpful answer to the user's question.",
            },
            spokenSummary: {
              type: "string",
              description:
                "Concise, natural spoken version of the answer (1-3 sentences, plain speech with no markdown or special formatting).",
            },
            actions: {
              type: "array",
              description:
                "Optional up to 3 one-click actions (navigate, set_theme, or set_studio_param) when helpful.",
              items: {
                type: "object",
                properties: {
                  type: {
                    type: "string",
                    description: "navigate | set_theme | set_studio_param",
                  },
                  path: { type: "string" },
                  theme: { type: "string" },
                  param: { type: "string" },
                  value: { type: "string" },
                  label: { type: "string" },
                },
                required: ["type", "label"],
              },
            },
          },
          required: ["reply", "spokenSummary"],
        },
      },
      store: false,
    });

    const rawText = interaction.output_text?.trim() || "";
    let reply = "I am here to help—could you rephrase that question?";
    let spokenSummary = reply;
    let actions: AssistantAction[] = [];

    try {
      const parsed = JSON.parse(rawText) as {
        reply?: string;
        spokenSummary?: string;
        actions?: unknown;
      };
      if (typeof parsed.reply === "string" && parsed.reply.trim()) {
        reply = parsed.reply.trim();
      }
      if (
        typeof parsed.spokenSummary === "string" &&
        parsed.spokenSummary.trim()
      ) {
        spokenSummary = parsed.spokenSummary.trim();
      } else {
        spokenSummary = reply.replace(/[*_`#]/g, "").slice(0, 420);
      }
      actions = sanitizeActions(
        parsed.actions,
        verifiedIsAdmin || Boolean(body.context?.user?.isAdmin && verifiedUid)
      );
    } catch {
      if (rawText) {
        reply = rawText;
        spokenSummary = rawText.replace(/[*_`#]/g, "").slice(0, 420);
      }
    }

    let audioBase64: string | undefined;
    let audioMimeType: string | undefined;

    if (speakReply && spokenSummary) {
      try {
        const audioAi = getGeminiBetaClient();
        const ttsInteraction = await audioAi.interactions.create({
          model: "gemini-3.8-flash-lite-tts",
          input: [
            {
              type: "text",
              text: spokenSummary.slice(0, 1200),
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

        if (ttsInteraction.output_audio?.data) {
          audioBase64 = ttsInteraction.output_audio.data;
          audioMimeType = ttsInteraction.output_audio.mime_type || "audio/wav";
        }
      } catch (ttsErr) {
        console.warn("[assistant/chat] TTS synthesis fallback:", ttsErr);
      }
    }

    return NextResponse.json({
      reply,
      spokenSummary,
      actions,
      audioBase64,
      audioMimeType,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
