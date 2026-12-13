import { NextRequest, NextResponse } from "next/server";
import {
  FLAGSHIP_GEMINI_MODELS,
  formatGeminiError,
  getGeminiBetaClient,
} from "@/lib/server/gemini-client";
import {
  completeRenderJob,
  createRenderJob,
  failRenderJob,
  updateRenderJobStage,
} from "@/lib/server/render-jobs";
import type { LyriaModelId } from "@/lib/psychometric-calculus";

export const maxDuration = 180;

/**
 * Softens classical tragic trigger words inside sung lyrics ONLY if Lyria 3's
 * strict vocal audio safety filter silently drops audio on the first pass.
 */
function softenTragicLyricsForAudioFilter(prompt: string): string {
  const replacements: Array<[RegExp, string]> = [
    [/\bto die\b/gi, "to fade"],
    [/\bdie\b/gi, "fade"],
    [/\bdeath\b/gi, "twilight"],
    [/\bmurder(?:er|ed|s)?\b/gi, "betrayal"],
    [/\bkill(?:ed|ing|s)?\b/gi, "silence"],
    [/\bslaughter(?:ed|ing|s)?\b/gi, "ruin"],
    [/\bblood(?:y)?\b/gi, "crimson"],
    [/\bdagger(?:s)?\b/gi, "blade"],
    [/\bpoison(?:ed|ous)?\b/gi, "venom"],
    [/\btormenting flames\b/gi, "shadowed embers"],
    [/\bsuicide\b/gi, "oblivion"],
    [/\bslings and arrows\b/gi, "storms and shadows"],
  ];
  let out = prompt;
  for (const [rx, rep] of replacements) {
    out = out.replace(rx, rep);
  }
  return out;
}

/**
 * Strips any Lyrics block to guarantee a pure instrumental concert fallback
 * if vocal filtering persists.
 */
function convertPromptToPureInstrumental(prompt: string): string {
  const withoutLyrics = prompt.replace(/Vocal performance[\s\S]*$/i, "").trim();
  return `${withoutLyrics}\n\nPurely instrumental acoustic recording with zero vocals and no speech.`;
}

async function runLyriaStream(
  model: LyriaModelId,
  prompt: string
): Promise<{ audioChunks: Buffer[]; lyrics: string; mimeType: string }> {
  const ai = getGeminiBetaClient();
  const stream = await ai.models.generateContentStream({
    model,
    contents: prompt.slice(0, 6000),
  });

  const audioChunks: Buffer[] = [];
  let lyrics = "";
  let mimeType = "audio/mpeg";

  for await (const chunk of stream) {
    const parts = chunk.candidates?.[0]?.content?.parts;
    if (!parts) continue;
    for (const part of parts) {
      if (part.inlineData?.data) {
        if (audioChunks.length === 0 && part.inlineData.mimeType) {
          mimeType = part.inlineData.mimeType;
        }
        audioChunks.push(Buffer.from(part.inlineData.data, "base64"));
      }
      if (part.text) {
        lyrics += part.text;
      }
    }
  }

  return { audioChunks, lyrics, mimeType };
}

async function executeMusicRenderPipeline(
  prompt: string,
  requestedModel: LyriaModelId,
  onStage?: (stage: string) => void
): Promise<{
  audioBuffer: Buffer;
  mimeType: string;
  lyrics: string;
  model: LyriaModelId;
  compiledPrompt: string;
  byteLength: number;
  notice?: string;
}> {
  let activeModel: LyriaModelId = requestedModel;
  let activePrompt = prompt;
  let notice: string | undefined;

  onStage?.(`Synthesizing via ${activeModel}…`);
  let result = await runLyriaStream(activeModel, activePrompt);

  if (result.audioChunks.length === 0) {
    const softened = softenTragicLyricsForAudioFilter(prompt);
    if (softened !== prompt) {
      onStage?.("Adapting tragic lyric phrasing for Lyria 3 audio filter…");
      activePrompt = softened;
      result = await runLyriaStream(activeModel, activePrompt);
      if (result.audioChunks.length > 0) {
        notice =
          "Classical tragic vocabulary was poetically adapted to satisfy Lyria 3's vocal audio filter.";
      }
    }
  }

  if (result.audioChunks.length === 0) {
    onStage?.(`Retrying full-length instrumental master on ${requestedModel}…`);
    activeModel = requestedModel;
    activePrompt = convertPromptToPureInstrumental(prompt);
    result = await runLyriaStream(activeModel, activePrompt);
    if (result.audioChunks.length > 0) {
      notice =
        "Rendered as a full-length instrumental movement because the vocal text triggered Lyria 3's audio safety filter.";
    }
  }

  if (
    result.audioChunks.length === 0 &&
    requestedModel !== FLAGSHIP_GEMINI_MODELS.musicClip
  ) {
    onStage?.("Recovering via Lyria 3 Clip (30s) instrumental cue…");
    activeModel = FLAGSHIP_GEMINI_MODELS.musicClip;
    activePrompt = convertPromptToPureInstrumental(prompt);
    result = await runLyriaStream(activeModel, activePrompt);
    if (result.audioChunks.length > 0) {
      notice =
        "Recovered via Lyria 3 Clip (30s) instrumental cue after Lyria 3 Pro returned an empty stream.";
    }
  }

  if (result.audioChunks.length === 0) {
    throw new Error(
      "Lyria 3 completed without returning audio data. Please simplify the scene text or try Instrumental mode."
    );
  }

  const combined = Buffer.concat(result.audioChunks);
  return {
    audioBuffer: combined,
    mimeType: result.mimeType,
    lyrics: result.lyrics.trim(),
    model: activeModel,
    compiledPrompt: activePrompt,
    byteLength: combined.length,
    notice,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      prompt?: string;
      model?: string;
      async?: boolean;
    };

    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt || prompt.length < 10) {
      return NextResponse.json(
        { error: "A valid psychometric orchestration prompt is required." },
        { status: 400 }
      );
    }

    const requestedModel: LyriaModelId =
      body.model === FLAGSHIP_GEMINI_MODELS.musicClip
        ? FLAGSHIP_GEMINI_MODELS.musicClip
        : FLAGSHIP_GEMINI_MODELS.musicPro;

    if (body.async) {
      const job = createRenderJob(
        "music",
        `Dispatching ${requestedModel} orchestration…`
      );
      void (async () => {
        try {
          const out = await executeMusicRenderPipeline(
            prompt,
            requestedModel,
            (stage) => updateRenderJobStage(job.id, stage)
          );
          completeRenderJob(job.id, {
            audioBuffer: out.audioBuffer,
            mimeType: out.mimeType,
            meta: {
              mimeType: out.mimeType,
              lyrics: out.lyrics,
              model: out.model,
              compiledPrompt: out.compiledPrompt,
              byteLength: out.byteLength,
              notice: out.notice,
            },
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

    const out = await executeMusicRenderPipeline(prompt, requestedModel);
    const audioBase64 = out.audioBuffer.toString("base64");
    const audioDataUrl = `data:${out.mimeType};base64,${audioBase64}`;

    return NextResponse.json({
      audioDataUrl,
      mimeType: out.mimeType,
      lyrics: out.lyrics,
      model: out.model,
      compiledPrompt: out.compiledPrompt,
      byteLength: out.byteLength,
      notice: out.notice,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
