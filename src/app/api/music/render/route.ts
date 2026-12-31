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
import { createNdjsonStreamResponse } from "@/lib/server/ndjson-stream";
import { saveLyriaAudioRecord } from "@/lib/server/lyria-audio-store";

export const maxDuration = 300;

interface MusicRenderBody {
  prompt?: string;
  model?: string;
  async?: boolean;
  stream?: boolean;
  cueSheet?: DialogueCueSheet | null;
  targetDurationSec?: number;
  dramaticBeats?: DramaticBeatSegment[];
  playKey?: string;
  sceneId?: string;
}

function isTransientLyriaError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    /\b(429|500|502|503|504)\b/.test(msg) ||
    msg.includes("resource_exhausted") ||
    msg.includes("unavailable") ||
    msg.includes("deadline") ||
    msg.includes("timeout") ||
    msg.includes("timed out") ||
    msg.includes("econnreset") ||
    msg.includes("etimedout") ||
    msg.includes("fetch failed") ||
    msg.includes("socket") ||
    msg.includes("terminated")
  );
}

function isFilterOrContentLyriaError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes("safety") ||
    msg.includes("recitation") ||
    msg.includes("prohibited") ||
    msg.includes("blocked") ||
    msg.includes("policy") ||
    msg.includes("invalid_argument") ||
    /\b400\b/.test(msg)
  );
}

async function runLyriaStream(
  model: LyriaModelId,
  prompt: string,
  onStage?: (stage: string) => void
): Promise<{
  audioChunks: Buffer[];
  lyrics: string;
  mimeType: string;
  finishReason?: string;
  blockReason?: string;
}> {
  const ai = getGeminiBetaClient();
  const maxAttempts = 3;
  let lastErr: unknown = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const stream = await ai.models.generateContentStream({
        model,
        contents: prompt.slice(0, 16000),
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
    } catch (err) {
      lastErr = err;
      if (attempt < maxAttempts && isTransientLyriaError(err)) {
        const delayMs = attempt * 1800 + (attempt - 1) * 450;
        onStage?.(
          `Transient Lyria 3 service delay (attempt ${attempt}/${maxAttempts}), retrying…`
        );
        await new Promise((r) => setTimeout(r, delayMs));
        continue;
      }
      throw err;
    }
  }

  throw lastErr instanceof Error
    ? lastErr
    : new Error("Lyria 3 audio stream failed.");
}

async function runLyriaStreamSafely(
  model: LyriaModelId,
  prompt: string,
  onStage?: (stage: string) => void
): Promise<{
  audioChunks: Buffer[];
  lyrics: string;
  mimeType: string;
  finishReason?: string;
  blockReason?: string;
}> {
  try {
    return await runLyriaStream(model, prompt, onStage);
  } catch (err) {
    if (isFilterOrContentLyriaError(err)) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn("[Lyria 3] Pass rejected by content/filter rule, invoking recovery:", msg);
      return {
        audioChunks: [],
        lyrics: "",
        mimeType: "audio/mpeg",
        finishReason: msg.toLowerCase().includes("recitation")
          ? "RECITATION"
          : "SAFETY",
      };
    }
    throw err;
  }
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
  let result = await runLyriaStreamSafely(activeModel, activePrompt, onStage);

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
      result = await runLyriaStreamSafely(activeModel, activePrompt, onStage);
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
    result = await runLyriaStreamSafely(activeModel, activePrompt, onStage);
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
    result = await runLyriaStreamSafely(activeModel, activePrompt, onStage);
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
    result = await runLyriaStreamSafely(activeModel, activePrompt, onStage);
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
    result = await runLyriaStreamSafely(activeModel, activePrompt, onStage);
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
  if (combined.length < 256) {
    throw new Error(
      `Lyria 3 returned a truncated audio stream (${combined.length} bytes). Please retry.`
    );
  }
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
      ? syncOptions.dramaticBeats.slice(0, 12)
      : cueSheet
      ? partitionCueSheetIntoDramaticBeats(cueSheet, 6)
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
  try {
    const aligned = await spliceLyriaBeatsToCueSheet({
      beatTracks: [{ audioBuffer: rawOut.audioBuffer, mimeType: rawOut.mimeType }],
      targetDurationSec: targetSec,
      cueSheet,
    });

    // Encode 48 kHz stereo master to compact 192 kbps MP3 (fallback to 48 kHz WAV if needed)
    let outputBuffer = aligned.wavBuffer;
    let outputMimeType = "audio/wav";
    try {
      outputBuffer = await encodeStereoFloatToMp3Buffer(aligned.masterBuffer, 192);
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
  } catch (err) {
    console.warn("[Lyria 3] Cue-sheet splice fallback to raw Lyria master:", err);
    return {
      audioBuffer: rawOut.audioBuffer,
      mimeType: rawOut.mimeType,
      lyrics: rawOut.lyrics,
      model: rawOut.model,
      compiledPrompt: rawOut.compiledPrompt,
      byteLength: rawOut.byteLength,
      beatCount: Math.max(1, beats.length),
      splicedToCueSheet: false,
      notice: rawOut.notice,
    };
  }
}

export async function POST(req: NextRequest) {
  return runWithGeminiQuota(req, "music_render", (quota) =>
    handlePost(req, quota.identity?.uid)
  );
}

async function persistRenderedLyriaOutput(
  ownerId: string | undefined,
  playKey: string | undefined,
  sceneId: string | undefined,
  out: {
    audioBuffer: Buffer;
    mimeType: string;
    lyrics: string;
    model: LyriaModelId;
    compiledPrompt: string;
    durationSec?: number;
    notice?: string;
  }
): Promise<{
  savedTrackId?: string;
  savedAudioUrl?: string;
  savedToServer: boolean;
}> {
  if (!ownerId) {
    return { savedToServer: false };
  }
  try {
    const saved = await saveLyriaAudioRecord({
      ownerId,
      playKey,
      sceneId,
      model: out.model,
      mimeType: out.mimeType,
      audioBuffer: out.audioBuffer,
      durationSec: out.durationSec,
      lyrics: out.lyrics,
      compiledPrompt: out.compiledPrompt,
      notice: out.notice,
    });
    return {
      savedTrackId: saved.trackId,
      savedAudioUrl: `/api/music/saved/${encodeURIComponent(saved.trackId)}`,
      savedToServer: true,
    };
  } catch (err) {
    console.warn("[Lyria 3] Failed to persist rendered track to server store:", err);
    return { savedToServer: false };
  }
}

async function handlePost(
  req: NextRequest,
  ownerId?: string
): Promise<Response> {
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

    const playKey =
      typeof body.playKey === "string" ? body.playKey.trim().slice(0, 128) : undefined;
    const sceneId =
      typeof body.sceneId === "string" ? body.sceneId.trim().slice(0, 128) : undefined;

    const syncOptions =
      body.cueSheet || body.targetDurationSec
        ? {
            cueSheet: body.cueSheet ?? null,
            targetDurationSec: body.targetDurationSec,
            dramaticBeats: body.dramaticBeats,
          }
        : undefined;

    if (body.stream) {
      const initialStage = syncOptions
        ? `Dispatching speech-synced ${requestedModel} orchestration…`
        : `Dispatching ${requestedModel} orchestration…`;
      return createNdjsonStreamResponse(async ({ emitStage, emitResult }) => {
        emitStage(initialStage, 10);
        const out = await executeMusicRenderPipeline(
          prompt,
          requestedModel,
          syncOptions,
          (stage) => emitStage(stage)
        );
        emitStage("Saving rendered Lyria 3 master audio…", 95);
        const persisted = await persistRenderedLyriaOutput(
          ownerId,
          playKey,
          sceneId,
          out
        );
        const meta = {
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
          savedTrackId: persisted.savedTrackId,
          savedAudioUrl: persisted.savedAudioUrl,
          savedToServer: persisted.savedToServer,
        };
        // Also cache in render-jobs so same-instance /api/score/transcribe sourceJobId handoff works
        const cachedJob = createRenderJob("music", "Completed", 100, ownerId);
        completeRenderJob(cachedJob.id, {
          audioBuffer: out.audioBuffer,
          mimeType: out.mimeType,
          meta,
        });
        emitResult({
          jobId: cachedJob.id,
          mimeType: out.mimeType,
          audioBase64: out.audioBuffer.toString("base64"),
          meta,
        });
      });
    }

    if (body.async) {
      const job = createRenderJob(
        "music",
        syncOptions
          ? `Dispatching speech-synced ${requestedModel} orchestration…`
          : `Dispatching ${requestedModel} orchestration…`,
        5,
        ownerId
      );
      void (async () => {
        try {
          const out = await executeMusicRenderPipeline(
            prompt,
            requestedModel,
            syncOptions,
            (stage) => updateRenderJobStage(job.id, stage)
          );
          updateRenderJobStage(job.id, "Saving rendered Lyria 3 master audio…", 95);
          const persisted = await persistRenderedLyriaOutput(
            ownerId,
            playKey,
            sceneId,
            out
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
              savedTrackId: persisted.savedTrackId,
              savedAudioUrl: persisted.savedAudioUrl,
              savedToServer: persisted.savedToServer,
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
    const persisted = await persistRenderedLyriaOutput(
      ownerId,
      playKey,
      sceneId,
      out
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
      savedTrackId: persisted.savedTrackId,
      savedAudioUrl: persisted.savedAudioUrl,
      savedToServer: persisted.savedToServer,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
