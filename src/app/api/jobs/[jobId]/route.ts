import { NextRequest, NextResponse } from "next/server";
import { getRenderJob } from "@/lib/server/render-jobs";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ jobId: string }> }
) {
  const { jobId } = await context.params;
  const job = getRenderJob(jobId);

  if (!job) {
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
