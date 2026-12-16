import fs from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { extractBearerToken } from "@/lib/server/api-quota-guard";
import { verifyFirebaseIdToken } from "@/lib/server/firebase-token-verify";

export const dynamic = "force-dynamic";

const HERO_AUDIO_DIR = path.resolve(process.cwd(), "public", "assets", "hero");
const MAX_TRACK_BYTES = 20 * 1024 * 1024; // 20 MB per audio track

interface HeroAudioMeta {
  label: string;
  subtitle: string;
  orchestraFilename: "hero-chapel-orchestra.mp3" | "hero-chapel-orchestra.wav";
  voicesFilename: "hero-chapel-voices.wav" | "hero-chapel-voices.mp3" | null;
  voiceOffsetSec: number;
  updatedAtIso: string;
}

const ALLOWED_FILENAMES = new Set<string>([
  "hero-chapel-orchestra.mp3",
  "hero-chapel-orchestra.wav",
  "hero-chapel-voices.wav",
  "hero-chapel-voices.mp3",
  "meta.json",
]);

function resolveHeroPath(filename: string): string {
  if (!ALLOWED_FILENAMES.has(filename)) {
    throw new Error("Invalid hero audio filename.");
  }
  const resolved = path.resolve(HERO_AUDIO_DIR, filename);
  if (!resolved.startsWith(HERO_AUDIO_DIR + path.sep)) {
    throw new Error("Path outside hero audio directory.");
  }
  return resolved;
}

function sanitizeText(raw: unknown, fallback: string, maxLen = 140): string {
  const cleaned = String(raw ?? "")
    .replace(/[\u0000-\u001F\u007F<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
  return cleaned || fallback;
}

function detectValidAudioExt(
  buf: Buffer,
  declaredMime: string
): "mp3" | "wav" | null {
  if (!buf || buf.length < 256 || buf.length > MAX_TRACK_BYTES) {
    return null;
  }

  // Check WAV RIFF....WAVE magic header
  const isWavHeader =
    buf.length >= 12 &&
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WAVE";

  // Check MP3 ID3 tag or MPEG frame sync (0xFF 0xE0..0xFF)
  const isId3 = buf.length >= 3 && buf.toString("ascii", 0, 3) === "ID3";
  const isMpegSync = buf.length >= 2 && buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0;

  const mime = declaredMime.toLowerCase();
  if (isWavHeader && (mime.includes("wav") || !mime)) return "wav";
  if ((isId3 || isMpegSync) && (mime.includes("mpeg") || mime.includes("mp3") || !mime)) {
    return "mp3";
  }
  if (isWavHeader) return "wav";
  if (isId3 || isMpegSync) return "mp3";
  return null;
}

function decodeAudioDataUrl(
  dataUrl: unknown
): { buffer: Buffer; mimeType: string } | null {
  if (typeof dataUrl !== "string") return null;
  const match = dataUrl.match(
    /^data:(audio\/(?:mpeg|mp3|wav|x-wav|wave));base64,([A-Za-z0-9+/=\s]+)$/i
  );
  if (!match) return null;
  const mimeType = match[1].toLowerCase();
  const base64 = match[2].replace(/\s+/g, "");
  // Quick pre-decode byte cap guard
  if (base64.length > Math.ceil((MAX_TRACK_BYTES * 4) / 3) + 64) {
    return null;
  }
  const buffer = Buffer.from(base64, "base64");
  if (buffer.length < 256 || buffer.length > MAX_TRACK_BYTES) return null;
  return { buffer, mimeType };
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

export async function GET() {
  try {
    const metaPath = resolveHeroPath("meta.json");
    if (await fileExists(metaPath)) {
      const raw = await fs.readFile(metaPath, "utf8");
      const meta = JSON.parse(raw) as Partial<HeroAudioMeta>;
      const orchFile =
        meta.orchestraFilename === "hero-chapel-orchestra.wav"
          ? "hero-chapel-orchestra.wav"
          : "hero-chapel-orchestra.mp3";

      if (await fileExists(resolveHeroPath(orchFile))) {
        const voicesFile =
          meta.voicesFilename === "hero-chapel-voices.wav" ||
          meta.voicesFilename === "hero-chapel-voices.mp3"
            ? (await fileExists(resolveHeroPath(meta.voicesFilename)))
              ? meta.voicesFilename
              : null
            : null;

        const ver = meta.updatedAtIso
          ? `?v=${encodeURIComponent(meta.updatedAtIso)}`
          : "";
        return NextResponse.json(
          {
            published: true,
            orchestraUrl: `/assets/hero/${orchFile}${ver}`,
            voicesUrl: voicesFile ? `/assets/hero/${voicesFile}${ver}` : null,
            label: sanitizeText(
              meta.label,
              "Hamlet · Act III, Scene 3: The Chapel & The Suspended Blade"
            ),
            subtitle: sanitizeText(
              meta.subtitle,
              "Dutch · Lyria 3 Pro Orchestra & Cast Voices"
            ),
            voiceOffsetSec:
              typeof meta.voiceOffsetSec === "number" &&
              Number.isFinite(meta.voiceOffsetSec)
                ? Math.max(0, Math.min(10, meta.voiceOffsetSec))
                : 0.5,
            updatedAtIso: meta.updatedAtIso ?? null,
          },
          {
            headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
          }
        );
      }
    }

    // Fallback check if an MP3 was placed directly into public/assets/hero/
    for (const candidate of [
      "hero-chapel-orchestra.mp3",
      "hero-chapel-orchestra.wav",
    ] as const) {
      if (await fileExists(resolveHeroPath(candidate))) {
        const voicesWavExists = await fileExists(
          resolveHeroPath("hero-chapel-voices.wav")
        );
        return NextResponse.json(
          {
            published: true,
            orchestraUrl: `/assets/hero/${candidate}`,
            voicesUrl: voicesWavExists ? "/assets/hero/hero-chapel-voices.wav" : null,
            label: "Hamlet · Act III, Scene 3: The Chapel & The Suspended Blade",
            subtitle: "Dutch · Lyria 3 Pro Orchestra & Cast Voices",
            voiceOffsetSec: 0.5,
            updatedAtIso: null,
          },
          {
            headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
          }
        );
      }
    }
  } catch {
    // Directory not created yet
  }

  return NextResponse.json(
    {
      published: false,
      orchestraUrl: null,
      voicesUrl: null,
      label: null,
      subtitle: null,
      voiceOffsetSec: 0.5,
      updatedAtIso: null,
    },
    {
      headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
    }
  );
}

export async function POST(req: NextRequest) {
  const token = extractBearerToken(req);
  if (!token) {
    return NextResponse.json(
      { error: "Administrator sign-in required to publish front-page hero audio." },
      { status: 401 }
    );
  }

  let isAdmin = false;
  try {
    const identity = await verifyFirebaseIdToken(token);
    isAdmin = identity.isAdmin;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid authentication token." },
      { status: 401 }
    );
  }

  if (!isAdmin) {
    return NextResponse.json(
      { error: "Only the Conservatory administrator can publish front-page hero audio." },
      { status: 403 }
    );
  }

  const contentType = req.headers.get("content-type") ?? "";
  let orchBuffer: Buffer | null = null;
  let orchMime = "";
  let voiceBuffer: Buffer | null = null;
  let voiceMime = "";
  let rawLabel: unknown = undefined;
  let rawSubtitle: unknown = undefined;
  let rawOffsetInput: unknown = undefined;

  if (contentType.includes("multipart/form-data")) {
    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      return NextResponse.json(
        { error: "Invalid multipart form payload." },
        { status: 400 }
      );
    }
    const orchFile = form.get("orchestra");
    if (!(orchFile instanceof File) || orchFile.size < 256 || orchFile.size > MAX_TRACK_BYTES) {
      return NextResponse.json(
        { error: "A valid MP3 or WAV orchestral audio track (up to 20 MB) is required." },
        { status: 400 }
      );
    }
    orchBuffer = Buffer.from(await orchFile.arrayBuffer());
    orchMime = orchFile.type || "";

    const voicesFile = form.get("voices");
    if (voicesFile instanceof File && voicesFile.size > 0) {
      if (voicesFile.size < 256 || voicesFile.size > MAX_TRACK_BYTES) {
        return NextResponse.json(
          { error: "Voice audio track exceeds 20 MB size limit or is truncated." },
          { status: 400 }
        );
      }
      voiceBuffer = Buffer.from(await voicesFile.arrayBuffer());
      voiceMime = voicesFile.type || "";
    }
    rawLabel = form.get("label");
    rawSubtitle = form.get("subtitle");
    rawOffsetInput = form.get("voiceOffsetSec");
  } else {
    let body: {
      orchestraDataUrl?: unknown;
      voicesDataUrl?: unknown;
      label?: unknown;
      subtitle?: unknown;
      voiceOffsetSec?: unknown;
    };
    try {
      body = (await req.json()) as typeof body;
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const decodedOrch = decodeAudioDataUrl(body.orchestraDataUrl);
    if (!decodedOrch) {
      return NextResponse.json(
        { error: "A valid MP3 or WAV orchestral audio track (up to 20 MB) is required." },
        { status: 400 }
      );
    }
    orchBuffer = decodedOrch.buffer;
    orchMime = decodedOrch.mimeType;

    if (body.voicesDataUrl) {
      const parsed = decodeAudioDataUrl(body.voicesDataUrl);
      if (!parsed) {
        return NextResponse.json(
          { error: "Invalid voice audio track format or size limit exceeded." },
          { status: 400 }
        );
      }
      voiceBuffer = parsed.buffer;
      voiceMime = parsed.mimeType;
    }
    rawLabel = body.label;
    rawSubtitle = body.subtitle;
    rawOffsetInput = body.voiceOffsetSec;
  }

  const orchExt = detectValidAudioExt(orchBuffer, orchMime);
  if (!orchExt) {
    return NextResponse.json(
      { error: "Orchestral audio failed MP3/WAV file signature validation." },
      { status: 400 }
    );
  }

  let decodedVoices: { buffer: Buffer; ext: "mp3" | "wav" } | null = null;
  if (voiceBuffer) {
    const vExt = detectValidAudioExt(voiceBuffer, voiceMime);
    if (!vExt) {
      return NextResponse.json(
        { error: "Voice audio failed WAV/MP3 file signature validation." },
        { status: 400 }
      );
    }
    decodedVoices = { buffer: voiceBuffer, ext: vExt };
  }

  const orchestraFilename: HeroAudioMeta["orchestraFilename"] =
    orchExt === "wav"
      ? "hero-chapel-orchestra.wav"
      : "hero-chapel-orchestra.mp3";
  const voicesFilename: HeroAudioMeta["voicesFilename"] = decodedVoices
    ? decodedVoices.ext === "mp3"
      ? "hero-chapel-voices.mp3"
      : "hero-chapel-voices.wav"
    : null;

  const rawOffset = Number(rawOffsetInput);
  const voiceOffsetSec = Number.isFinite(rawOffset)
    ? Math.max(0, Math.min(10, rawOffset))
    : 0.5;

  const meta: HeroAudioMeta = {
    label: sanitizeText(
      rawLabel,
      "Hamlet · Act III, Scene 3: The Chapel & The Suspended Blade"
    ),
    subtitle: sanitizeText(
      rawSubtitle,
      voicesFilename
        ? "Dutch · Lyria 3 Pro Orchestra & Cast Voices"
        : "Dutch · Lyria 3 Pro Orchestra"
    ),
    orchestraFilename,
    voicesFilename,
    voiceOffsetSec,
    updatedAtIso: new Date().toISOString(),
  };

  try {
    await fs.mkdir(HERO_AUDIO_DIR, { recursive: true });
    // Remove stale alternate orchestra/voice files so an older recording can never linger
    const filesToRemove = [
      orchestraFilename === "hero-chapel-orchestra.mp3"
        ? "hero-chapel-orchestra.wav"
        : "hero-chapel-orchestra.mp3",
      ...(voicesFilename === "hero-chapel-voices.wav"
        ? ["hero-chapel-voices.mp3"]
        : voicesFilename === "hero-chapel-voices.mp3"
        ? ["hero-chapel-voices.wav"]
        : ["hero-chapel-voices.wav", "hero-chapel-voices.mp3"]),
    ];
    await Promise.all(
      filesToRemove.map((f) => fs.unlink(resolveHeroPath(f)).catch(() => {}))
    );

    await fs.writeFile(resolveHeroPath(orchestraFilename), orchBuffer);
    if (decodedVoices && voicesFilename) {
      await fs.writeFile(resolveHeroPath(voicesFilename), decodedVoices.buffer);
    }
    await fs.writeFile(
      resolveHeroPath("meta.json"),
      JSON.stringify(meta, null, 2),
      "utf8"
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `Failed to save hero audio asset: ${err.message}`
            : "Failed to save hero audio asset.",
      },
      { status: 500 }
    );
  }

  const ver = `?v=${encodeURIComponent(meta.updatedAtIso)}`;
  return NextResponse.json({
    published: true,
    orchestraUrl: `/assets/hero/${orchestraFilename}${ver}`,
    voicesUrl: voicesFilename ? `/assets/hero/${voicesFilename}${ver}` : null,
    label: meta.label,
    subtitle: meta.subtitle,
    voiceOffsetSec: meta.voiceOffsetSec,
    updatedAtIso: meta.updatedAtIso,
  });
}
