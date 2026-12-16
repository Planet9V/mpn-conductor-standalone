import { NextRequest, NextResponse } from "next/server";
import { runWithGeminiQuota } from "@/lib/server/api-quota-guard";
import {
  FLAGSHIP_GEMINI_MODELS,
  formatGeminiError,
  getGeminiClient,
} from "@/lib/server/gemini-client";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

interface KeyframeRequestBody {
  title?: string;
  visualMode?: "diagnostic" | "cinema";
  scope?: "part" | "scene" | "act" | "play";
  scopeLabel?: string;
  dominantRegister?: string;
  discourse?: string;
  setting?: string;
  keySignature?: string;
  styleName?: string;
  castEmotionSummary?: string;
  trauma?: number;
  entropy?: number;
  stability?: number;
  customArtDirection?: string;
}

function clamp01(v: unknown, fallback: number): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, n));
}

function buildObservatoryKeyframePrompt(body: KeyframeRequestBody): string {
  const title = (body.title || "Dramatic Movement").slice(0, 140);
  const visualMode = body.visualMode === "cinema" ? "cinema" : "diagnostic";
  const scopeLabel = (body.scopeLabel || "Active Scene").slice(0, 120);
  const register = (body.dominantRegister || "Symbolic").slice(0, 32);
  const discourse = (body.discourse || "Master").slice(0, 32);
  const setting = (body.setting || "Architectural conservatory chamber").slice(
    0,
    240
  );
  const keySignature = (body.keySignature || "D Minor").slice(0, 48);
  const styleName = (body.styleName || "Chamber Drama").slice(0, 64);
  const castEmotion = (body.castEmotionSummary || "").trim().slice(0, 260);
  const trauma = clamp01(body.trauma, 0.5);
  const entropy = clamp01(body.entropy, 0.45);
  const stability = clamp01(body.stability, 0.55);
  const custom = (body.customArtDirection || "").trim().slice(0, 320);

  if (visualMode === "cinema") {
    const cinemaAtmosphere =
      register.toLowerCase() === "real"
        ? "volumetric velvet crimson mist, molten amber chiaroscuro shafts, deep obsidian shadow, raw visceral emotional intimacy"
        : register.toLowerCase() === "imaginary"
        ? "luminous golden twilight haze, warm champagne light refraction through silk veils, dreamlike reflective water mist, poetic nostalgia"
        : "cathedral-scale nocturnal indigo light beams, silver moonlight dust suspended in dark vaulted space, poised solemn grandeur";

    const emotionalIntensity =
      trauma > 0.72
        ? "heightened dramatic tension with fracturing beams of warm incandescent light cutting across deep theatrical shadow"
        : stability > 0.65
        ? "serene contemplative stillness with softly breathing pools of chiaroscuro stage light"
        : "sweeping painterly currents of atmospheric mist and luminous floating ribbons evoking unspoken human longing";

    return [
      `Widescreen 35mm anamorphic theatrical art-house cinema still (16:9), crafted for large-scale concert hall and theater projection in the visual tradition of Olafur Eliasson, James Turrell, and Terrence Malick.`,
      `Emotional evocation of "${title}" — ${scopeLabel} (${styleName}, ${keySignature}).`,
      `Atmospheric setting essence: ${setting}.`,
      castEmotion ? `Inner character emotional currents: ${castEmotion}.` : "",
      `Chromatic & lighting direction: ${cinemaAtmosphere}; ${emotionalIntensity}.`,
      `Full-frame immersive painterly abstraction with rich theatrical depth, organic optical bokeh, soft chiaroscuro shadows, and zero scientific diagrams, zero UI, zero graphs, zero text, zero letters, zero numbers, zero watermarks, zero literal human faces.`,
      custom ? `Director visual note: ${custom}` : "",
    ]
      .filter(Boolean)
      .join(" ");
  }

  const registerPalette =
    register.toLowerCase() === "real"
      ? "deep obsidian stone, dark crimson chiaroscuro ribbons, fractured volcanic glass, high dramatic tension"
      : register.toLowerCase() === "imaginary"
      ? "luminous amber parchment reflections, mirrored gold geometry, translucent atmospheric mist, warm spectral light"
      : "deep midnight slate, precision cyan and ivory geometric filaments, architectural engraving elegance, crystalline symmetry";

  const topologyMood =
    trauma > 0.72
      ? "sharp bifurcated light folds and dramatic architectural shadow planes symbolizing a Thom catastrophe cut"
      : stability > 0.65
      ? "interlocking poised Borromean metallic rings suspended in balanced equilibrium"
      : "fluid harmonic ribbons and drifting acoustic standing waves across vaulted dark space";

  const entropyTexture =
    entropy > 0.68
      ? "turbulent fine particulate currents and kinetic interference ripples"
      : "clean meditative negative space and refined museum-plate minimalism";

  return [
    `Museum-grade abstract fine-art exhibition plate (16:9 widescreen) designed as a calm dark cinema backdrop behind scientific musical telemetry.`,
    `Subject inspiration: "${title}" — ${scopeLabel} (${styleName}, ${keySignature}).`,
    `Dramatic setting abstraction: ${setting}.`,
    `Psychometric topology: Lacanian ${register} register (${discourse} Discourse); ${registerPalette}; ${topologyMood}; ${entropyTexture}.`,
    `Composition constraints: dark obsidian periphery (#07090E) with restrained luminous focal sculpture near center-left, generous dark negative space so overlaid diagnostic waveforms and mathematical curves remain 100% legible. Absolutely zero text, zero letters, zero numbers, zero logos, zero watermarks, zero human faces.`,
    custom ? `Additional curatorial direction: ${custom}` : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export async function POST(req: NextRequest) {
  return runWithGeminiQuota(req, "visual_keyframe", () => handlePost(req));
}

async function handlePost(req: NextRequest) {
  try {
    const body = (await req.json()) as KeyframeRequestBody;
    if (!body || typeof body !== "object" || !body.title?.trim()) {
      return NextResponse.json(
        { error: "Missing required field 'title' for keyframe plate synthesis." },
        { status: 400 }
      );
    }

    const ai = getGeminiClient();
    const promptUsed = buildObservatoryKeyframePrompt(body);

    const interaction = await ai.interactions.create({
      model: FLAGSHIP_GEMINI_MODELS.keyframeImage,
      input: promptUsed,
      store: true,
      response_format: {
        type: "image",
        aspect_ratio: "16:9",
        image_size: "1K",
      },
    });

    let base64Data = "";
    let mimeType = "image/png";

    const interactionRecord = interaction as unknown as {
      id?: string;
      output_image?: { data?: string; mime_type?: string };
      steps?: Array<{
        type?: string;
        content?: Array<{ type?: string; data?: string; mime_type?: string }>;
      }>;
    };

    if (interactionRecord.output_image?.data) {
      base64Data = interactionRecord.output_image.data;
      mimeType = interactionRecord.output_image.mime_type || "image/png";
    } else {
      for (const step of interactionRecord.steps ?? []) {
        if (step.type === "model_output") {
          for (const block of step.content ?? []) {
            if (block.type === "image" && block.data) {
              base64Data = block.data;
              mimeType = block.mime_type || "image/png";
              break;
            }
          }
        }
        if (base64Data) break;
      }
    }

    if (!base64Data) {
      return NextResponse.json(
        {
          error:
            "Gemini Nano Banana 3 did not return an image payload for this plate. Please retry.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      model: FLAGSHIP_GEMINI_MODELS.keyframeImage,
      interactionId: interactionRecord.id ?? null,
      mimeType,
      imageDataUrl: `data:${mimeType};base64,${base64Data}`,
      promptUsed,
      createdAtIso: new Date().toISOString(),
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
