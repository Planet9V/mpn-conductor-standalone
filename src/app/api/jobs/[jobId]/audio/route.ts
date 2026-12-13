import { NextRequest, NextResponse } from "next/server";
import { getRenderJob } from "@/lib/server/render-jobs";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ jobId: string }> }
) {
  const { jobId } = await context.params;
  const job = getRenderJob(jobId);

  if (!job || job.status !== "done" || !job.audioBuffer) {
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
