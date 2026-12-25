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
      { error: "Authentication required to inspect render jobs.", code: "AUTH_REQUIRED" },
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

  if (!job || !canAccessRenderJob(job, identity.uid, identity.isAdmin)) {
    return NextResponse.json(
      { error: "Render job not found or expired. Please start a fresh render." },
      { status: 404 }
    );
  }

  return NextResponse.json(
    {
      jobId: job.id,
      kind: job.kind,
      status: job.status,
      stage: job.stage,
      progressPct: job.progressPct,
      mimeType: job.mimeType,
      byteLength: job.audioBuffer?.length ?? 0,
      meta: job.meta ?? null,
      error: job.error ?? null,
      audioUrl:
        job.status === "done"
          ? `/api/jobs/${encodeURIComponent(job.id)}/audio`
          : null,
      mediaUrl:
        job.status === "done"
          ? `/api/jobs/${encodeURIComponent(job.id)}/audio`
          : null,
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    }
  );
}
