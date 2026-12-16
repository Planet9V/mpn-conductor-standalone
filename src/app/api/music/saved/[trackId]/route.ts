import { NextRequest, NextResponse } from "next/server";
import { extractBearerToken } from "@/lib/server/api-quota-guard";
import { verifyFirebaseIdToken } from "@/lib/server/firebase-token-verify";
import {
  isValidSavedTrackId,
  readSavedLyriaAudioBuffer,
} from "@/lib/server/lyria-audio-store";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ trackId: string }> }
) {
  const token = extractBearerToken(req);
  if (!token) {
    return NextResponse.json(
      { error: "Authentication required to download saved Lyria audio." },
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

  const { trackId } = await context.params;
  if (!isValidSavedTrackId(trackId)) {
    return NextResponse.json(
      { error: "Invalid saved track identifier." },
      { status: 400 }
    );
  }

  const found = await readSavedLyriaAudioBuffer(trackId, uid);
  if (!found) {
    return NextResponse.json(
      { error: "Saved Lyria audio track not found." },
      { status: 404 }
    );
  }

  const bytes = new Uint8Array(found.audioBuffer);
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": found.meta.mimeType || "audio/mpeg",
      "Content-Length": String(bytes.byteLength),
      "Cache-Control": "private, no-store",
    },
  });
}
