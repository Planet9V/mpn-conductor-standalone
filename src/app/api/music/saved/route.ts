import { NextRequest, NextResponse } from "next/server";
import { extractBearerToken } from "@/lib/server/api-quota-guard";
import { verifyFirebaseIdToken } from "@/lib/server/firebase-token-verify";
import { listSavedLyriaTracksForOwner } from "@/lib/server/lyria-audio-store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const token = extractBearerToken(req);
  if (!token) {
    return NextResponse.json(
      { error: "Authentication required to access saved Lyria tracks." },
      { status: 401 }
    );
  }

  let uid: string;
  try {
    const identity = await verifyFirebaseIdToken(token);
    uid = identity.uid;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid authentication token." },
      { status: 401 }
    );
  }

  const playKeyParam = req.nextUrl.searchParams.get("playKey")?.trim() ?? "";
  const fallbackKeyParam =
    req.nextUrl.searchParams.get("fallbackPlayKey")?.trim() ?? "";
  const playKeys = [playKeyParam, fallbackKeyParam].filter(Boolean);

  const tracks = await listSavedLyriaTracksForOwner(
    uid,
    playKeys.length > 0 ? playKeys : undefined
  );

  return NextResponse.json(
    {
      tracks: tracks.map((t) => ({
        trackId: t.trackId,
        playKey: t.playKey,
        sceneId: t.sceneId,
        model: t.model,
        mimeType: t.mimeType,
        byteLength: t.byteLength,
        durationSec: t.durationSec,
        lyrics: t.lyrics,
        compiledPrompt: t.compiledPrompt,
        notice: t.notice,
        createdAtIso: t.createdAtIso,
        audioUrl: `/api/music/saved/${encodeURIComponent(t.trackId)}`,
      })),
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    }
  );
}
