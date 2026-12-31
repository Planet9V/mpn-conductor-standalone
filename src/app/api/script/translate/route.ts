import { NextRequest, NextResponse } from "next/server";
import { ThinkingLevel } from "@google/genai";
import { runWithGeminiQuota } from "@/lib/server/api-quota-guard";
import {
  FLAGSHIP_GEMINI_MODELS,
  formatGeminiError,
  getGeminiClient,
} from "@/lib/server/gemini-client";
import {
  getPerformanceLanguageSpec,
  type PerformanceLanguageId,
} from "@/lib/psychometric-calculus";

export const maxDuration = 300;

interface TranslateScriptBody {
  scriptText?: string;
  targetLanguage?: PerformanceLanguageId;
}

export async function POST(req: NextRequest) {
  return runWithGeminiQuota(req, "translate_script", () => handlePost(req));
}

async function handlePost(req: NextRequest) {
  try {
    const body = (await req.json()) as TranslateScriptBody;
    const raw = String(body.scriptText ?? "").trim();
    if (!raw) {
      return NextResponse.json(
        { error: "Script text is required for translation." },
        { status: 400 }
      );
    }

    const langSpec = getPerformanceLanguageSpec(body.targetLanguage);
    const ai = getGeminiClient();

    const prompt = [
      `Translate the following theatrical play scene into authentic, stage-ready literary ${langSpec.label} (${langSpec.nativeName}).`,
      "STRICT FORMATTING RULES:",
      "1. Preserve every character speaker prefix (e.g. HAMLET:, OPHELIA:, LADY MACBETH:) and every line break in exact chronological order.",
      "2. Keep any parenthetical delivery cues (...) or bracketed stage directions [...] intact in their exact positions, translating their interior text into the target language.",
      "3. Preserve dramatic meter, poetic gravity, and natural theatrical idiom suitable for live actors and classical singing.",
      "4. Output ONLY the translated theatrical script text—no markdown fences, no commentary, no preamble.",
      "",
      raw,
    ].join("\n");

    const response = await ai.models.generateContent({
      model: FLAGSHIP_GEMINI_MODELS.fastText,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const translatedText = (response.text ?? "")
      .replace(/^```[a-z]*\n?/i, "")
      .replace(/\n?```$/i, "")
      .trim();

    if (!translatedText) {
      return NextResponse.json(
        { error: `Translation into ${langSpec.label} returned empty text.` },
        { status: 502 }
      );
    }

    return NextResponse.json({
      translatedText,
      language: langSpec.id,
      languageLabel: langSpec.label,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
