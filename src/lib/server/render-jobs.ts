import crypto from "crypto";

export type RenderJobKind = "music" | "voice" | "video" | "compose" | "transcribe";
export type RenderJobStatus = "running" | "done" | "error";

export interface RenderJobRecord {
  id: string;
  ownerUid?: string;
  kind: RenderJobKind;
  status: RenderJobStatus;
  stage: string;
  progressPct: number;
  createdAt: number;
  updatedAt: number;
  audioBuffer?: Buffer;
  mimeType?: string;
  meta?: Record<string, unknown>;
  error?: string;
  errorStatus?: number;
}

const JOB_TTL_MS = 20 * 60 * 1000;

declare global {
  var __mpnRenderJobs: Map<string, RenderJobRecord> | undefined;
}

function getJobStore(): Map<string, RenderJobRecord> {
  if (!globalThis.__mpnRenderJobs) {
    globalThis.__mpnRenderJobs = new Map<string, RenderJobRecord>();
  }
  return globalThis.__mpnRenderJobs;
}

function pruneExpiredJobs(): void {
  const store = getJobStore();
  const now = Date.now();
  for (const [id, job] of store.entries()) {
    if (now - job.updatedAt > JOB_TTL_MS) {
      store.delete(id);
    }
  }
}

export function createRenderJob(
  kind: RenderJobKind,
  initialStage: string,
  initialProgressPct = 5,
  ownerUid?: string
): RenderJobRecord {
  pruneExpiredJobs();
  const id = `${kind}_${Date.now().toString(36)}_${crypto.randomBytes(8).toString("hex")}`;
  const now = Date.now();
  const job: RenderJobRecord = {
    id,
    ownerUid,
    kind,
    status: "running",
    stage: initialStage,
    progressPct: Math.max(0, Math.min(99, Math.round(initialProgressPct))),
    createdAt: now,
    updatedAt: now,
  };
  getJobStore().set(id, job);
  return job;
}

export function canAccessRenderJob(
  job: RenderJobRecord | undefined,
  callerUid: string | undefined,
  isAdmin = false
): boolean {
  if (!job) return false;
  if (isAdmin) return true;
  if (!job.ownerUid) return true;
  return Boolean(callerUid && job.ownerUid === callerUid);
}

export function updateRenderJobStage(
  id: string,
  stage: string,
  progressPct?: number
): void {
  const job = getJobStore().get(id);
  if (!job || job.status !== "running") return;
  job.stage = stage;
  if (typeof progressPct === "number" && Number.isFinite(progressPct)) {
    job.progressPct = Math.max(0, Math.min(99, Math.round(progressPct)));
  }
  job.updatedAt = Date.now();
}

export function completeRenderJob(
  id: string,
  payload: {
    audioBuffer?: Buffer;
    mimeType?: string;
    meta: Record<string, unknown>;
  }
): void {
  const job = getJobStore().get(id);
  if (!job) return;
  job.status = "done";
  job.stage = "Completed";
  job.progressPct = 100;
  if (payload.audioBuffer) {
    job.audioBuffer = payload.audioBuffer;
  }
  if (payload.mimeType) {
    job.mimeType = payload.mimeType;
  }
  job.meta = payload.meta;
  job.updatedAt = Date.now();
}

export function failRenderJob(
  id: string,
  error: string,
  errorStatus = 500
): void {
  const job = getJobStore().get(id);
  if (!job) return;
  job.status = "error";
  job.stage = "Failed";
  job.error = error;
  job.errorStatus = errorStatus;
  job.updatedAt = Date.now();
}

export function getRenderJob(id: string): RenderJobRecord | undefined {
  pruneExpiredJobs();
  return getJobStore().get(id);
}
