import { NextRequest, NextResponse } from "next/server";
import { canAccessRenderJob, getRenderJob } from "@/lib/server/render-jobs";
import { extractBearerToken } from "@/lib/server/api-quota-guard";
import { verifyFirebaseIdToken } from "@/lib/server/firebase-token-verify";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ jobId: string }> }
) {
  const token = extractBearerToken(req);
  if (!token) {
    return NextResponse.json(
      { error: "Authentication required to download rendered audio.", code: "AUTH_REQUIRED" },
      { status: 401 }
    );
  }

  let identity;
  try {
    identity = await verifyFirebaseIdToken(token);
  } catch {
    return NextResponse.json(
      { error: "Invalid or expired authentication token.", code: "AUTH_INVALID" },
      { status: 401 }
    );
  }

  const { jobId } = await context.params;
  const job = getRenderJob(jobId);

  if (
    !job ||
    !canAccessRenderJob(job, identity.uid, identity.isAdmin) ||
    job.status !== "done" ||
    !job.audioBuffer
  ) {
    return NextResponse.json(
      { error: "Rendered audio buffer is not available for this job." },
      { status: 404 }
    );
  }

  const bytes = new Uint8Array(job.audioBuffer);

  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": job.mimeType || "application/octet-stream",
      "Content-Length": String(bytes.byteLength),
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}
