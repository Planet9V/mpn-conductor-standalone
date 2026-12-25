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

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const ALLOWED_IMAGE_MIMES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_KEYFRAME_B64_LEN = 12_000_000; // ~9 MB raw image cap
const ALLOWED_DURATIONS = new Set(["5s", "8s", "10s"]);
const ALLOWED_RESOLUTIONS = new Set(["720p", "1080p"]);

interface CinemaRequestBody {
  title?: string;
  visualMode?: "diagnostic" | "cinema";
  scope?: "part" | "scene" | "act" | "play";
  scopeLabel?: string;
  dominantRegister?: string;
  discourse?: string;
  setting?: string;
  styleName?: string;
  castEmotionSummary?: string;
  trauma?: number;
  entropy?: number;
  stability?: number;
  duration?: string;
  resolution?: string;
  motionDirection?: string;
  keyframeBase64?: string;
  keyframeMimeType?: string;
  previousInteractionId?: string;
}

function clamp01(v: unknown, fallback: number): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, n));
}

function buildCinemaMotionPrompt(
  body: CinemaRequestBody,
  isExtension: boolean
): string {
  const title = (body.title || "Dramatic Movement").slice(0, 140);
  const visualMode = body.visualMode === "cinema" ? "cinema" : "diagnostic";
  const scopeLabel = (body.scopeLabel || "Active Scene").slice(0, 120);
  const register = (body.dominantRegister || "Symbolic").slice(0, 32);
  const discourse = (body.discourse || "Master").slice(0, 32);
  const setting = (body.setting || "Dark architectural conservatory hall").slice(
    0,
    220
  );
  const castEmotion = (body.castEmotionSummary || "").trim().slice(0, 260);
  const trauma = clamp01(body.trauma, 0.5);
  const entropy = clamp01(body.entropy, 0.45);
  const custom = (body.motionDirection || "").trim().slice(0, 300);

  if (visualMode === "cinema") {
    const theatricalMotion =
      trauma > 0.72
        ? "slow visceral anamorphic push-in through billowing crimson-amber stage mist and fracturing chiaroscuro shafts of theatrical light"
        : entropy > 0.65
        ? "hypnotic sweeping dolly drift across floating translucent silk veils, swirling golden dust motes, and rippling liquid reflections"
        : "meditative unbroken long-take camera glide through luminous cathedral shadows, warm atmospheric light fields, and quiet breathing bokeh";

    if (isExtension) {
      return [
        `Continue this theatrical abstract art-house cinema sequence seamlessly in one unbroken breath without cuts.`,
        `Deepen the emotional lighting and atmospheric motion for "${title}" — ${scopeLabel}: ${theatricalMotion}.`,
        castEmotion ? `Emotional resonance of characters: ${castEmotion}.` : "",
        `Pure 35mm concert-hall cinema aesthetics, zero text, zero scientific graphics, zero UI overlays, zero watermarks.`,
        custom ? `Director continuation note: ${custom}` : "",
      ]
        .filter(Boolean)
        .join(" ");
    }

    return [
      `Widescreen 35mm anamorphic theatrical abstract cinema film (16:9) designed for concert-hall and theater projection.`,
      `Emotional atmosphere of "${title}" — ${scopeLabel}. Setting essence: ${setting}.`,
      castEmotion ? `Inner emotional currents of the cast: ${castEmotion}.` : "",
      `Camera & light choreography (${register} register): ${theatricalMotion}.`,
      `Rich painterly chiaroscuro light, organic filmic depth, visceral emotional immersion, and strictly zero text, zero numbers, zero diagrams, zero logos, zero literal faces.`,
      custom ? `Director visual cue: ${custom}` : "",
    ]
      .filter(Boolean)
      .join(" ");
  }

  const cameraMotion =
    trauma > 0.72
      ? "slow dramatic architectural dolly-in as sharp chiaroscuro light beams fracture and reform in controlled rhythmic pulses"
      : entropy > 0.65
      ? "fluid orbital camera drift through drifting luminous filaments, acoustic wave dust, and translucent obsidian glass"
      : "serene hypnotic slow-motion glide across interlocking geometric metallic forms and deep shadow planes";

  if (isExtension) {
    return [
      `Continue the previous abstract fine-art cinema sequence seamlessly without cuts.`,
      `Evolve the lighting and topological forms for "${title}" — ${scopeLabel} (${register} register, ${discourse} Discourse): ${cameraMotion}.`,
      `Maintain dark obsidian backdrop (#07090E), museum-grade atmospheric subtlety, and zero text or watermarks.`,
      custom ? `Director continuation cue: ${custom}` : "",
    ]
      .filter(Boolean)
      .join(" ");
  }

  return [
    `Museum-grade abstract fine-art cinema backdrop (16:9) designed to sit quietly beneath live musical diagnostic waveforms.`,
    `Dramatic work: "${title}" — ${scopeLabel}. Setting essence: ${setting}.`,
    `McKenney-Lacan topology (${register} register, ${discourse} Discourse): ${cameraMotion}.`,
    `Keep dark obsidian negative space (#07090E), understated luminous filaments, seamless atmospheric motion, and absolutely zero text, typography, numbers, or human faces.`,
    custom ? `Additional curatorial cue: ${custom}` : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export async function POST(req: NextRequest) {
  return runWithGeminiQuota(req, "visual_cinema", (quota) =>
    handlePost(req, quota.identity?.uid)
  );
}

async function handlePost(req: NextRequest, ownerUid?: string) {
  try {
    const body = (await req.json()) as CinemaRequestBody;
    if (!body || typeof body !== "object" || !body.title?.trim()) {
      return NextResponse.json(
        { error: "Missing required field 'title' for cinema video synthesis." },
        { status: 400 }
      );
    }

    const duration =
      body.duration && ALLOWED_DURATIONS.has(body.duration)
        ? (body.duration as "5s" | "8s" | "10s")
        : "5s";
    const resolution =
      body.resolution && ALLOWED_RESOLUTIONS.has(body.resolution)
        ? (body.resolution as "720p" | "1080p")
        : "720p";

    let cleanKeyframeB64: string | null = null;
    let cleanKeyframeMime = "image/png";
    if (body.keyframeBase64) {
      const mime = (body.keyframeMimeType || "image/png").toLowerCase();
      if (!ALLOWED_IMAGE_MIMES.has(mime)) {
        return NextResponse.json(
          { error: "Unsupported keyframe image MIME type." },
          { status: 400 }
        );
      }
      if (body.keyframeBase64.length > MAX_KEYFRAME_B64_LEN) {
        return NextResponse.json(
          { error: "Keyframe image payload exceeds 9 MB safety limit." },
          { status: 400 }
        );
      }
      cleanKeyframeB64 = body.keyframeBase64;
      cleanKeyframeMime = mime;
    }

    const previousInteractionId =
      typeof body.previousInteractionId === "string" &&
      body.previousInteractionId.trim().length > 0
        ? body.previousInteractionId.trim().slice(0, 200)
        : undefined;

    // Validate API key eagerly before spawning background job
    const ai = getGeminiBetaClient();
    const promptUsed = buildCinemaMotionPrompt(body, Boolean(previousInteractionId));

    const job = createRenderJob(
      "video",
      previousInteractionId
        ? `Extending Omni cinema sequence (${duration}, ${resolution})...`
        : cleanKeyframeB64
        ? `Animating Keyframe Plate via Gemini Omni Flash (${duration}, ${resolution})...`
        : `Synthesizing Abstracted Cinema via Gemini Omni Flash (${duration}, ${resolution})...`,
      12,
      ownerUid
    );

    void (async () => {
      try {
        updateRenderJobStage(
          job.id,
          `Contacting ${FLAGSHIP_GEMINI_MODELS.cinemaVideo} (${duration}, ${resolution})...`,
          22
        );

        const inputPayload =
          cleanKeyframeB64 && !previousInteractionId
            ? [
                {
                  type: "image" as const,
                  mime_type: cleanKeyframeMime,
                  data: cleanKeyframeB64,
                },
                {
                  type: "text" as const,
                  text: promptUsed,
                },
              ]
            : promptUsed;

        const interaction = await ai.interactions.create(
          {
            model: FLAGSHIP_GEMINI_MODELS.cinemaVideo,
            ...(previousInteractionId
              ? { previous_interaction_id: previousInteractionId }
              : {}),
            input: inputPayload,
            background: false,
            store: true,
            stream: false,
            response_format: {
              type: "video",
              aspect_ratio: "16:9",
              duration,
              resolution,
            },
          } as Parameters<typeof ai.interactions.create>[0],
          { timeout: 300_000 }
        );

        updateRenderJobStage(job.id, "Packaging rendered MP4 stream...", 90);

        const interactionRecord = interaction as unknown as {
          id?: string;
          output_video?: { data?: string; mime_type?: string };
          steps?: Array<{
            type?: string;
            content?: Array<{ type?: string; data?: string; mime_type?: string }>;
          }>;
        };

        let videoB64 = interactionRecord.output_video?.data ?? "";
        let videoMime = interactionRecord.output_video?.mime_type || "video/mp4";

        if (!videoB64) {
          for (const step of interactionRecord.steps ?? []) {
            if (step.type === "model_output") {
              for (const block of step.content ?? []) {
                if (block.type === "video" && block.data) {
                  videoB64 = block.data;
                  videoMime = block.mime_type || "video/mp4";
                  break;
                }
              }
            }
            if (videoB64) break;
          }
        }

        if (!videoB64) {
          failRenderJob(
            job.id,
            "Gemini Omni Flash completed without returning a video payload.",
            502
          );
          return;
        }

        const buffer = Buffer.from(videoB64, "base64");
        completeRenderJob(job.id, {
          audioBuffer: buffer,
          mimeType: videoMime,
          meta: {
            model: FLAGSHIP_GEMINI_MODELS.cinemaVideo,
            interactionId: interactionRecord.id ?? null,
            duration,
            resolution,
            promptUsed,
            extendedFromId: previousInteractionId ?? null,
            animatedFromKeyframe: Boolean(cleanKeyframeB64),
            byteLength: buffer.byteLength,
            createdAtIso: new Date().toISOString(),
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
        progressPct: job.progressPct,
      },
      { status: 202 }
    );
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
