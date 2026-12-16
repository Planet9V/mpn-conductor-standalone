import { GoogleGenAI } from "@google/genai";

export const FLAGSHIP_GEMINI_MODELS = {
  fastText: "gemini-4-hydrogen",
  deepAnalysis: "gemini-4-carbon",
  complexReasoning: "gemini-4-neon",
  decisions: "gemini-decision-1",
  musicPro: "lyria-3-pro-preview",
  musicClip: "lyria-3-clip-preview",
  dramaticTts: "gemini-3.8-flash-tts",
  transcribe: "gemini-3.5-transcribe",
  keyframeImage: "gemini-nano-banana-3",
  cinemaVideo: "gemini-omni-1.2-flash",
} as const;

let cachedClient: GoogleGenAI | null = null;
let cachedTtsClient: GoogleGenAI | null = null;
let cachedApiKey: string | null = null;

function requireGeminiApiKey(): string {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Please attach a billing-enabled Gemini API key in Settings > Secrets."
    );
  }
  if (cachedApiKey && cachedApiKey !== apiKey) {
    cachedClient = null;
    cachedTtsClient = null;
  }
  cachedApiKey = apiKey;
  return apiKey;
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = requireGeminiApiKey();
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        timeout: 300_000,
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedClient;
}

/**
 * Dedicated v1beta client for preview, speech, and Decisions API models
 * (`lyria-3-pro-preview`, `lyria-3-clip-preview`, `gemini-3.8-flash-tts`,
 * and `gemini-decision-1`) because @google/genai >= 3.0.0 defaults to v1.
 */
export function getGeminiBetaClient(): GoogleGenAI {
  const apiKey = requireGeminiApiKey();
  if (!cachedTtsClient) {
    cachedTtsClient = new GoogleGenAI({
      apiKey,
      apiVersion: "v1beta",
      httpOptions: {
        timeout: 300_000,
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedTtsClient;
}

export function getGeminiTtsClient(): GoogleGenAI {
  return getGeminiBetaClient();
}

export function getGeminiDecisionsClient(): GoogleGenAI {
  return getGeminiBetaClient();
}

export function formatGeminiError(err: unknown): {
  message: string;
  status: number;
} {
  if (err instanceof Error) {
    const raw = err.message || "Gemini API request failed.";
    const statusMatch = raw.match(/\b(400|401|403|404|429|500|502|503|504)\b/);
    const status = statusMatch ? Number(statusMatch[1]) : 500;
    const lower = raw.toLowerCase();
    if (status === 429 || lower.includes("quota") || lower.includes("resource_exhausted")) {
      return {
        message: "Gemini API rate or quota limit reached. Please retry in a moment.",
        status: 429,
      };
    }
    if (status === 401 || status === 403 || lower.includes("api key")) {
      return {
        message: "Gemini API authentication failed. Verify GEMINI_API_KEY configuration.",
        status: status === 401 ? 401 : 403,
      };
    }
    return { message: raw, status };
  }
  return {
    message: typeof err === "string" ? err : "Unexpected Gemini API error.",
    status: 500,
  };
}
