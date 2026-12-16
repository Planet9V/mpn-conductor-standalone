import { NextRequest, NextResponse } from "next/server";
import { runWithGeminiQuota } from "@/lib/server/api-quota-guard";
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

import {
  buildDistilledInstrumentalFallback,
  buildUltraSafeConcertFallback,
  convertPromptToPureInstrumental,
  softenTragicLyricsForAudioFilter,
  stripProtectedNamesForLyria,
} from "@/lib/lyria-prompt-recovery";

import type { DialogueCueSheet } from "@/lib/play-script-parser";
import {
  partitionCueSheetIntoDramaticBeats,
  type DramaticBeatSegment,
} from "@/lib/dialogue-tempo-map";
import {
  encodeStereoFloatToMp3Buffer,
  spliceLyriaBeatsToCueSheet,
} from "@/lib/server/lyria-audio-splice";

export const maxDuration = 180;

interface MusicRenderBody {
  prompt?: string;
  model?: string;
  async?: boolean;
  cueSheet?: DialogueCueSheet | null;
  targetDurationSec?: number;
  dramaticBeats?: DramaticBeatSegment[];
}

async function runLyriaStream(
  model: LyriaModelId,
  prompt: string
): Promise<{
  audioChunks: Buffer[];
  lyrics: string;
  mimeType: string;
  finishReason?: string;
  blockReason?: string;
}> {
  const ai = getGeminiBetaClient();
  const stream = await ai.models.generateContentStream({
    model,
    contents: prompt.slice(0, 6000),
  });

  const audioChunks: Buffer[] = [];
  let lyrics = "";
  let mimeType = "audio/mpeg";
  let finishReason: string | undefined;
  let blockReason: string | undefined;

  for await (const chunk of stream) {
    if (chunk.promptFeedback?.blockReason) {
      blockReason = String(chunk.promptFeedback.blockReason);
    }
    const candidates = chunk.candidates ?? [];
    for (const candidate of candidates) {
      if (candidate.finishReason) {
        finishReason = String(candidate.finishReason);
      }
      const parts = candidate.content?.parts;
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
  }

  return { audioChunks, lyrics, mimeType, finishReason, blockReason };
}

async function executeSingleLyriaCue(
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
  // Always strip composer/artist/brand proper nouns upfront so Pass 1 succeeds immediately
  // without tripping Lyria 3's artist-impersonation filter (PROHIBITED_CONTENT).
  const sanitizedPrompt = stripProtectedNamesForLyria(prompt);
  let activeModel: LyriaModelId = requestedModel;
  let activePrompt = sanitizedPrompt;
  let notice: string | undefined;

  onStage?.(`Synthesizing via ${activeModel}…`);
  let result = await runLyriaStream(activeModel, activePrompt);

  // If Pass 1 returned empty due to tragic vocabulary (and NOT verbatim literary recitation),
  // attempt poetic vocal adaptation before dropping to pure instrumental.
  if (
    result.audioChunks.length === 0 &&
    result.finishReason !== "RECITATION"
  ) {
    console.warn("[Lyria 3] Pass 1 returned 0 audio chunks", {
      model: activeModel,
      finishReason: result.finishReason,
      blockReason: result.blockReason,
      promptLen: activePrompt.length,
    });
    const softened = softenTragicLyricsForAudioFilter(sanitizedPrompt);
    if (softened !== sanitizedPrompt) {
      onStage?.("Adapting classical tragic phrasing for Lyria 3 audio filter…");
      activePrompt = softened;
      result = await runLyriaStream(activeModel, activePrompt);
      if (result.audioChunks.length > 0) {
        notice =
          "Classical tragic vocabulary was poetically adapted to satisfy Lyria 3's vocal audio filter.";
      }
    }
  }

  if (result.audioChunks.length === 0) {
    const wasRecitation = result.finishReason === "RECITATION";
    onStage?.(
      wasRecitation
        ? `Switching to full-length instrumental underscore on ${requestedModel}…`
        : `Retrying full-length instrumental master on ${requestedModel}…`
    );
    activeModel = requestedModel;
    activePrompt = convertPromptToPureInstrumental(sanitizedPrompt);
    result = await runLyriaStream(activeModel, activePrompt);
    if (result.audioChunks.length > 0) {
      notice = wasRecitation
        ? "Rendered as a full-length instrumental orchestral underscore because verbatim classic literary lyrics triggered Lyria 3's recitation filter. Use Voices or Music + Voices to hear the spoken cast."
        : "Rendered as a full-length instrumental movement because the vocal text triggered Lyria 3's audio safety filter.";
    }
  }

  if (result.audioChunks.length === 0) {
    onStage?.(
      `Retrying distilled concert master on ${requestedModel}…`
    );
    activeModel = requestedModel;
    activePrompt = buildDistilledInstrumentalFallback(sanitizedPrompt);
    result = await runLyriaStream(activeModel, activePrompt);
    if (result.audioChunks.length > 0) {
      notice =
        "Rendered via a distilled instrumental orchestration brief after the full theatrical prompt returned an empty stream.";
    }
  }

  if (result.audioChunks.length === 0) {
    onStage?.(
      `Retrying clean acoustic concert underscore on ${requestedModel}…`
    );
    activeModel = requestedModel;
    activePrompt = buildUltraSafeConcertFallback(sanitizedPrompt);
    result = await runLyriaStream(activeModel, activePrompt);
    if (result.audioChunks.length > 0) {
      notice =
        "Rendered via a pure acoustic orchestral brief preserving the scene's key, tempo, and meter.";
    }
  }

  if (
    result.audioChunks.length === 0 &&
    requestedModel !== FLAGSHIP_GEMINI_MODELS.musicClip
  ) {
    onStage?.("Recovering via Lyria 3 Clip (30s) instrumental cue…");
    activeModel = FLAGSHIP_GEMINI_MODELS.musicClip;
    activePrompt = buildUltraSafeConcertFallback(sanitizedPrompt);
    result = await runLyriaStream(activeModel, activePrompt);
    if (result.audioChunks.length > 0) {
      notice =
        "Recovered via Lyria 3 Clip (30s) instrumental cue after Lyria 3 Pro returned an empty stream.";
    }
  }

  if (result.audioChunks.length === 0) {
    console.error("[Lyria 3] All fallback passes returned 0 audio chunks", {
      requestedModel,
      lastFinishReason: result.finishReason,
      lastBlockReason: result.blockReason,
    });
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

async function executeMusicRenderPipeline(
  prompt: string,
  requestedModel: LyriaModelId,
  syncOptions?: {
    cueSheet?: DialogueCueSheet | null;
    targetDurationSec?: number;
    dramaticBeats?: DramaticBeatSegment[];
  },
  onStage?: (stage: string) => void
): Promise<{
  audioBuffer: Buffer;
  mimeType: string;
  lyrics: string;
  model: LyriaModelId;
  compiledPrompt: string;
  byteLength: number;
  durationSec?: number;
  tailSyncErrorSec?: number;
  beatCount?: number;
  splicedToCueSheet?: boolean;
  notice?: string;
}> {
  const cueSheet = syncOptions?.cueSheet ?? null;
  const targetSec =
    cueSheet?.totalTargetSec ??
    (typeof syncOptions?.targetDurationSec === "number" &&
    Number.isFinite(syncOptions.targetDurationSec) &&
    syncOptions.targetDurationSec >= 4
      ? syncOptions.targetDurationSec
      : undefined);

  // Unsynced render (no dialogue cue sheet or target duration)
  if (!targetSec) {
    return executeSingleLyriaCue(prompt, requestedModel, onStage);
  }

  const beats =
    syncOptions?.dramaticBeats && syncOptions.dramaticBeats.length > 0
      ? syncOptions.dramaticBeats.slice(0, 3)
      : cueSheet
      ? partitionCueSheetIntoDramaticBeats(cueSheet, 3)
      : [];

  // Always synthesize ONE cohesive, uninterrupted studio performance using the user's
  // requested flagship model (never silently downgrading Lyria 3 Pro or stitching
  // unrelated songs together). Embed the scene's dramatic arc directly in the prompt.
  const arcLines =
    beats.length > 0
      ? beats.map(
          (b, idx) =>
            `Phase ${idx + 1} (${b.startSec.toFixed(1)}s–${b.endSec.toFixed(1)}s, ${b.label}): ${b.promptSummary}`
        )
      : [
          `Conclude gently into a warm, settled tonic resolution and natural hall decay around ${targetSec.toFixed(1)}s.`,
        ];

  const cohesivePrompt = [
    prompt,
    `COHESIVE DRAMATIC ARC (Single unified orchestral performance, total length ~${targetSec.toFixed(1)}s, maintaining one consistent key, tempo feel, and concert-hall acoustic throughout):`,
    ...arcLines,
    `Resolve organically with a settled tonic cadence and gentle concert-hall diminuendo by ${targetSec.toFixed(1)}s.`,
  ].join("\n");

  const rawOut = await executeSingleLyriaCue(
    cohesivePrompt,
    requestedModel,
    onStage
  );

  onStage?.(
    `Mastering 48 kHz studio stereo alignment to spoken cue sheet (${targetSec.toFixed(1)}s)…`
  );
  const aligned = await spliceLyriaBeatsToCueSheet({
    beatTracks: [{ audioBuffer: rawOut.audioBuffer, mimeType: rawOut.mimeType }],
    targetDurationSec: targetSec,
    cueSheet,
  });

  // Encode 48 kHz stereo master to compact 256 kbps MP3 (fallback to 48 kHz WAV if needed)
  let outputBuffer = aligned.wavBuffer;
  let outputMimeType = "audio/wav";
  try {
    outputBuffer = await encodeStereoFloatToMp3Buffer(aligned.masterBuffer, 256);
    outputMimeType = "audio/mpeg";
  } catch (err) {
    console.warn("[Lyria 3] MP3 encode fallback to 48kHz WAV:", err);
  }

  return {
    audioBuffer: outputBuffer,
    mimeType: outputMimeType,
    lyrics: rawOut.lyrics,
    model: rawOut.model,
    compiledPrompt: rawOut.compiledPrompt,
    byteLength: outputBuffer.length,
    durationSec: aligned.durationSec,
    tailSyncErrorSec: aligned.tailSyncErrorSec,
    beatCount: Math.max(1, beats.length),
    splicedToCueSheet: true,
    notice: rawOut.notice,
  };
}

export async function POST(req: NextRequest) {
  return runWithGeminiQuota(req, "music_render", () => handlePost(req));
}

async function handlePost(req: NextRequest) {
  try {
    const body = (await req.json()) as MusicRenderBody;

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

    const syncOptions =
      body.cueSheet || body.targetDurationSec
        ? {
            cueSheet: body.cueSheet ?? null,
            targetDurationSec: body.targetDurationSec,
            dramaticBeats: body.dramaticBeats,
          }
        : undefined;

    if (body.async) {
      const job = createRenderJob(
        "music",
        syncOptions
          ? `Dispatching speech-synced ${requestedModel} orchestration…`
          : `Dispatching ${requestedModel} orchestration…`
      );
      void (async () => {
        try {
          const out = await executeMusicRenderPipeline(
            prompt,
            requestedModel,
            syncOptions,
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
              durationSec: out.durationSec,
              tailSyncErrorSec: out.tailSyncErrorSec,
              beatCount: out.beatCount,
              splicedToCueSheet: out.splicedToCueSheet,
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

    const out = await executeMusicRenderPipeline(
      prompt,
      requestedModel,
      syncOptions
    );
    const audioBase64 = out.audioBuffer.toString("base64");
    const audioDataUrl = `data:${out.mimeType};base64,${audioBase64}`;

    return NextResponse.json({
      audioDataUrl,
      mimeType: out.mimeType,
      lyrics: out.lyrics,
      model: out.model,
      compiledPrompt: out.compiledPrompt,
      byteLength: out.byteLength,
      durationSec: out.durationSec,
      tailSyncErrorSec: out.tailSyncErrorSec,
      beatCount: out.beatCount,
      splicedToCueSheet: out.splicedToCueSheet,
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
