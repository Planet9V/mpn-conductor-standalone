import { auth } from "./firebase";

/**
 * Safely parses a fetch Response as JSON, defending against HTML gateway/proxy
 * pages (including HTTP 200 interstitials and 502/503/504 pages) that would
 * otherwise throw `Unexpected token '<', "<!doctype "... is not valid JSON`.
 */
export async function parseJsonSafely<T>(res: Response): Promise<T> {
  const contentType = res.headers.get("content-type") ?? "";
  const rawText = await res.text();

  if (!contentType.includes("application/json")) {
    const trimmed = rawText.trim().toLowerCase();
    if (trimmed.startsWith("<!doctype") || trimmed.startsWith("<html")) {
      const titleMatch = rawText.match(/<title[^>]*>([^<]+)<\/title>/i);
      const titleHint = titleMatch?.[1]?.trim();
      throw new Error(
        res.status === 504
          ? "The server timed out while rendering. Please retry or switch to Lyria 3 Clip (30s) for faster turnaround."
          : titleHint
          ? `Preview proxy returned an HTML page (${titleHint}, HTTP ${res.status}). Refresh the preview tab if this persists, then retry.`
          : `The audio service returned a temporary gateway page (HTTP ${res.status}). Please retry in a moment.`
      );
    }
  }

  try {
    return JSON.parse(rawText) as T;
  } catch {
    throw new Error(
      `Unexpected non-JSON response from server (HTTP ${res.status}). Please retry.`
    );
  }
}

function isHtmlGatewayResponse(res: Response): boolean {
  const contentType = (res.headers.get("content-type") ?? "").toLowerCase();
  if (contentType.includes("text/html")) return true;
  if (
    !contentType.includes("application/json") &&
    (res.status === 200 ||
      res.status === 502 ||
      res.status === 503 ||
      res.status === 504)
  ) {
    return true;
  }
  return false;
}

export interface MpnCreditSpendEventDetail {
  actionKey: string;
  creditCost: number;
  remainingCredits: number;
  endpoint: string;
}

const CLIENT_META_KEY = "mpn_client_membership_meta";

export function setClientMembershipHeadersMeta(meta: {
  tier: string;
  creditsUsed: number;
} | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!meta) {
      window.sessionStorage.removeItem(CLIENT_META_KEY);
    } else {
      window.sessionStorage.setItem(CLIENT_META_KEY, JSON.stringify(meta));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export async function getAuthRequestHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};
  if (typeof window === "undefined") return headers;

  try {
    const currentUser = auth?.currentUser;
    if (currentUser) {
      const idToken = await currentUser.getIdToken();
      if (idToken) {
        headers["Authorization"] = `Bearer ${idToken}`;
      }
    }
  } catch {
    // Proceed without token; server guard will return structured 401 if required
  }

  try {
    const raw = window.sessionStorage.getItem(CLIENT_META_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { tier?: string; creditsUsed?: number };
      if (parsed.tier) headers["X-MPN-Plan-Tier"] = String(parsed.tier);
      if (typeof parsed.creditsUsed === "number" && Number.isFinite(parsed.creditsUsed)) {
        headers["X-MPN-Credits-Used"] = String(Math.max(0, Math.round(parsed.creditsUsed)));
      }
    }
  } catch {
    // Ignore malformed session cache
  }

  return headers;
}

function broadcastQuotaUpdateIfPresent(res: Response, endpoint: string): void {
  if (typeof window === "undefined") return;
  const costHeader = res.headers.get("x-mpn-credit-cost");
  const actionHeader = res.headers.get("x-mpn-action-key");
  const remHeader = res.headers.get("x-mpn-credits-remaining");
  if (!costHeader || !actionHeader || !res.ok) return;

  const creditCost = Number(costHeader);
  const remainingCredits = Number(remHeader ?? "0");
  if (!Number.isFinite(creditCost) || creditCost <= 0) return;

  const detail: MpnCreditSpendEventDetail = {
    actionKey: actionHeader,
    creditCost,
    remainingCredits: Number.isFinite(remainingCredits) ? remainingCredits : 0,
    endpoint,
  };
  window.dispatchEvent(new CustomEvent<MpnCreditSpendEventDetail>("mpn-credits-updated", { detail }));
}

/**
 * Performs a JSON POST request with automatic retry + backoff if an upstream
 * proxy returns a transient HTML page (HTTP 200, 502, 503, or 504) or drops
 * the connection (Safari `TypeError: Load failed` / Chrome `Failed to fetch`).
 */
export async function postJsonWithRetry<T>(
  url: string,
  payload: unknown
): Promise<{ ok: boolean; status: number; data: T }> {
  const maxAttempts = 3;
  const serialized = JSON.stringify(payload);
  let lastNetworkError: string | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let res: Response;
    const authHeaders = await getAuthRequestHeaders();
    try {
      res = await fetch(url, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...authHeaders,
        },
        body: serialized,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      lastNetworkError = msg;
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, attempt * 1400));
        continue;
      }
      const sizeKb = Math.round(serialized.length / 1024);
      throw new Error(
        `Network connection dropped on ${url} after ${maxAttempts} attempts (${msg}; payload ${sizeKb} KB). Please retry — long multi-voice scores now run asynchronously to prevent proxy timeouts.`
      );
    }

    if (isHtmlGatewayResponse(res) && attempt < maxAttempts) {
      await new Promise((r) => setTimeout(r, attempt * 1300));
      continue;
    }

    broadcastQuotaUpdateIfPresent(res, url);
    const data = await parseJsonSafely<T>(res);
    return { ok: res.ok, status: res.status, data };
  }

  throw new Error(
    lastNetworkError
      ? `Request to ${url} failed after retries (${lastNetworkError}).`
      : `Request to ${url} failed after retries.`
  );
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Unable to convert rendered audio to data URL."));
    };
    reader.onerror = () =>
      reject(new Error("Failed reading rendered audio blob."));
    reader.readAsDataURL(blob);
  });
}

/**
 * Executes a long-running JSON computation job (multi-stave composition or
 * multimodal audio-to-score transcription) via the non-blocking background
 * queue so dense 4+ singing voice requests never trigger proxy idle timeouts
 * or Safari `TypeError: Load failed`.
 */
export async function runAsyncJsonJob<T extends Record<string, unknown>>(
  endpoint: "/api/score/compose" | "/api/score/transcribe",
  payload: Record<string, unknown>,
  options?: {
    onStage?: (stage: string) => void;
    pollIntervalMs?: number;
    maxWaitMs?: number;
  }
): Promise<{ ok: boolean; status: number; data: T & { error?: string; _jobId?: string } }> {
  const startRes = await postJsonWithRetry<{
    jobId?: string;
    status?: string;
    stage?: string;
    error?: string;
  } & T>(endpoint, { ...payload, async: true });

  if (!startRes.ok) {
    return {
      ok: false,
      status: startRes.status,
      data: startRes.data,
    };
  }

  // Fallback if server returned synchronous result directly
  if (!startRes.data.jobId) {
    return {
      ok: true,
      status: startRes.status,
      data: startRes.data,
    };
  }

  const jobId = startRes.data.jobId;
  if (startRes.data.stage) {
    options?.onStage?.(startRes.data.stage);
  }

  const pollIntervalMs = options?.pollIntervalMs ?? 1500;
  const maxWaitMs = options?.maxWaitMs ?? 300_000;
  const startedAt = Date.now();
  let consecutiveBlips = 0;

  while (Date.now() - startedAt < maxWaitMs) {
    await new Promise((r) => setTimeout(r, pollIntervalMs));

    let pollRes: Response;
    try {
      pollRes = await fetch(`/api/jobs/${encodeURIComponent(jobId)}`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
    } catch {
      consecutiveBlips += 1;
      if (consecutiveBlips >= 6) {
        throw new Error(
          `Lost network connection while polling ${endpoint} background job (${jobId}).`
        );
      }
      continue;
    }

    if (isHtmlGatewayResponse(pollRes)) {
      consecutiveBlips += 1;
      if (consecutiveBlips >= 6) {
        throw new Error(
          `Preview proxy interrupted status polling for ${endpoint} (HTTP ${pollRes.status}).`
        );
      }
      continue;
    }

    consecutiveBlips = 0;
    const pollData = await parseJsonSafely<{
      status?: "running" | "done" | "error";
      stage?: string;
      meta?: Record<string, unknown> | null;
      error?: string | null;
    }>(pollRes);

    if (!pollRes.ok) {
      return {
        ok: false,
        status: pollRes.status,
        data: { error: pollData.error || "Background score job failed.", _jobId: jobId } as T & {
          error?: string;
          _jobId?: string;
        },
      };
    }

    if (pollData.stage) {
      options?.onStage?.(pollData.stage);
    }

    if (pollData.status === "error") {
      return {
        ok: false,
        status: 500,
        data: { error: pollData.error || "Background score job failed.", _jobId: jobId } as T & {
          error?: string;
          _jobId?: string;
        },
      };
    }

    if (pollData.status === "done") {
      return {
        ok: true,
        status: 200,
        data: { ...(pollData.meta ?? {}), _jobId: jobId } as T & {
          error?: string;
          _jobId?: string;
        },
      };
    }
  }

  throw new Error(
    `Score job (${endpoint}) exceeded the maximum wait window. Please retry with fewer bars or a shorter scene.`
  );
}

/**
 * Executes a long-running music or voice render via the non-blocking background
 * job queue so NO single HTTP request ever stays idle long enough to trigger a
 * Cloud Run / AI Studio preview proxy timeout or HTML gateway page.
 */
export async function runAsyncAudioJob<T extends Record<string, unknown>>(
  endpoint: "/api/music/render" | "/api/voice/perform",
  payload: Record<string, unknown>,
  options?: {
    onStage?: (stage: string) => void;
    pollIntervalMs?: number;
    maxWaitMs?: number;
  }
): Promise<{
  ok: boolean;
  status: number;
  data: T & { audioDataUrl?: string; error?: string; _jobId?: string };
}> {
  const startRes = await postJsonWithRetry<{
    jobId?: string;
    status?: string;
    stage?: string;
    audioDataUrl?: string;
    error?: string;
  }>(endpoint, { ...payload, async: true });

  if (!startRes.ok) {
    return {
      ok: false,
      status: startRes.status,
      data: startRes.data as T & { audioDataUrl?: string; error?: string },
    };
  }

  // Fallback if server returned synchronous result directly
  if (startRes.data.audioDataUrl && !startRes.data.jobId) {
    return {
      ok: true,
      status: startRes.status,
      data: startRes.data as T & { audioDataUrl?: string; error?: string },
    };
  }

  const jobId = startRes.data.jobId;
  if (!jobId) {
    throw new Error("Audio job did not return a valid job identifier.");
  }

  if (startRes.data.stage) {
    options?.onStage?.(startRes.data.stage);
  }

  const pollIntervalMs = options?.pollIntervalMs ?? 1700;
  const maxWaitMs = options?.maxWaitMs ?? 210_000;
  const startedAt = Date.now();
  let consecutiveBlips = 0;

  while (Date.now() - startedAt < maxWaitMs) {
    await new Promise((r) => setTimeout(r, pollIntervalMs));

    let pollRes: Response;
    try {
      pollRes = await fetch(`/api/jobs/${encodeURIComponent(jobId)}`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
    } catch {
      consecutiveBlips += 1;
      if (consecutiveBlips >= 6) {
        throw new Error("Lost connection while polling audio render job.");
      }
      continue;
    }

    if (isHtmlGatewayResponse(pollRes)) {
      consecutiveBlips += 1;
      if (consecutiveBlips >= 6) {
        throw new Error(
          `Preview proxy interrupted status polling (HTTP ${pollRes.status}). Please refresh the preview and retry.`
        );
      }
      continue;
    }

    consecutiveBlips = 0;
    const pollData = await parseJsonSafely<{
      status?: "running" | "done" | "error";
      stage?: string;
      audioUrl?: string | null;
      meta?: Record<string, unknown> | null;
      error?: string | null;
    }>(pollRes);

    if (!pollRes.ok) {
      return {
        ok: false,
        status: pollRes.status,
        data: { error: pollData.error || "Audio render job failed." } as T & {
          audioDataUrl?: string;
          error?: string;
        },
      };
    }

    if (pollData.stage) {
      options?.onStage?.(pollData.stage);
    }

    if (pollData.status === "error") {
      return {
        ok: false,
        status: 500,
        data: { error: pollData.error || "Audio render failed." } as T & {
          audioDataUrl?: string;
          error?: string;
        },
      };
    }

    if (pollData.status === "done" && pollData.audioUrl) {
      // Fetch raw binary audio (with network + HTML proxy retry)
      let lastFetchErr: string | null = null;
      for (let a = 1; a <= 4; a++) {
        let audioRes: Response;
        try {
          audioRes = await fetch(pollData.audioUrl, {
            method: "GET",
            credentials: "include",
            cache: "no-store",
          });
        } catch (err) {
          lastFetchErr = err instanceof Error ? err.message : String(err);
          if (a < 4) {
            await new Promise((r) => setTimeout(r, a * 1200));
            continue;
          }
          throw new Error(
            `Network interruption while downloading rendered audio stream (${lastFetchErr}). Please retry.`
          );
        }
        const ct = (audioRes.headers.get("content-type") ?? "").toLowerCase();
        if (ct.includes("text/html") && a < 4) {
          await new Promise((r) => setTimeout(r, a * 1200));
          continue;
        }
        if (!audioRes.ok || ct.includes("text/html")) {
          throw new Error(
            `Failed to download rendered audio stream (HTTP ${audioRes.status}).`
          );
        }
        const blob = await audioRes.blob();
        const audioDataUrl = await blobToDataUrl(blob);
        return {
          ok: true,
          status: 200,
          data: {
            ...(pollData.meta ?? {}),
            audioDataUrl,
            _jobId: jobId,
          } as T & { audioDataUrl?: string; error?: string; _jobId?: string },
        };
      }
      throw new Error(
        lastFetchErr
          ? `Failed to download rendered audio stream (${lastFetchErr}).`
          : "Failed to download rendered audio stream."
      );
    }
  }

  throw new Error(
    "Audio rendering exceeded the maximum wait window. Please retry or use Lyria 3 Clip (30s)."
  );
}

/**
 * Executes a long-running visual/cinema synthesis job via the background job
 * queue with live stage and percentage progress reporting (`0..100`).
 */
export async function runAsyncMediaJob<T extends Record<string, unknown>>(
  endpoint: "/api/visual/cinema",
  payload: Record<string, unknown>,
  options?: {
    onProgress?: (pct: number, stage: string) => void;
    pollIntervalMs?: number;
    maxWaitMs?: number;
    signal?: AbortSignal;
  }
): Promise<{
  ok: boolean;
  status: number;
  data: T & { mediaBlob?: Blob; mediaDataUrl?: string; mimeType?: string; error?: string };
}> {
  options?.onProgress?.(4, "Submitting cinema synthesis request...");
  const startRes = await postJsonWithRetry<{
    jobId?: string;
    status?: string;
    stage?: string;
    progressPct?: number;
    error?: string;
  }>(endpoint, payload);

  if (!startRes.ok) {
    return {
      ok: false,
      status: startRes.status,
      data: startRes.data as T & { error?: string },
    };
  }

  const jobId = startRes.data.jobId;
  if (!jobId) {
    throw new Error("Cinema synthesis did not return a valid job identifier.");
  }

  options?.onProgress?.(
    startRes.data.progressPct ?? 10,
    startRes.data.stage ?? "Queued for Gemini Omni Flash synthesis..."
  );

  const pollIntervalMs = options?.pollIntervalMs ?? 2000;
  const maxWaitMs = options?.maxWaitMs ?? 330_000;
  const startedAt = Date.now();
  let consecutiveBlips = 0;

  while (Date.now() - startedAt < maxWaitMs) {
    if (options?.signal?.aborted) {
      throw new Error("Cinema synthesis cancelled by user.");
    }
    await new Promise((r) => setTimeout(r, pollIntervalMs));
    if (options?.signal?.aborted) {
      throw new Error("Cinema synthesis cancelled by user.");
    }

    let pollRes: Response;
    try {
      pollRes = await fetch(`/api/jobs/${encodeURIComponent(jobId)}`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
    } catch {
      consecutiveBlips += 1;
      if (consecutiveBlips >= 6) {
        throw new Error("Lost connection while polling cinema render job.");
      }
      continue;
    }

    if (isHtmlGatewayResponse(pollRes)) {
      consecutiveBlips += 1;
      if (consecutiveBlips >= 6) {
        throw new Error(
          `Preview proxy interrupted status polling (HTTP ${pollRes.status}).`
        );
      }
      continue;
    }

    consecutiveBlips = 0;
    const pollData = await parseJsonSafely<{
      status?: "running" | "done" | "error";
      stage?: string;
      progressPct?: number;
      mimeType?: string;
      mediaUrl?: string | null;
      meta?: Record<string, unknown> | null;
      error?: string | null;
    }>(pollRes);

    if (!pollRes.ok) {
      return {
        ok: false,
        status: pollRes.status,
        data: { error: pollData.error || "Cinema synthesis job failed." } as T & {
          error?: string;
        },
      };
    }

    const elapsedSec = (Date.now() - startedAt) / 1000;
    const syntheticFloor = Math.min(88, Math.round(12 + elapsedSec * 1.15));
    const reportedPct = Math.max(pollData.progressPct ?? 12, syntheticFloor);
    if (pollData.status === "running") {
      options?.onProgress?.(
        reportedPct,
        pollData.stage || "Synthesizing temporal frames..."
      );
    }

    if (pollData.status === "error") {
      return {
        ok: false,
        status: 500,
        data: { error: pollData.error || "Cinema synthesis failed." } as T & {
          error?: string;
        },
      };
    }

    if (pollData.status === "done" && pollData.mediaUrl) {
      options?.onProgress?.(94, "Downloading rendered cinema stream...");
      for (let a = 1; a <= 3; a++) {
        const mediaRes = await fetch(pollData.mediaUrl, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
        const ct = (mediaRes.headers.get("content-type") ?? "").toLowerCase();
        if (ct.includes("text/html") && a < 3) {
          await new Promise((r) => setTimeout(r, a * 1200));
          continue;
        }
        if (!mediaRes.ok || ct.includes("text/html")) {
          throw new Error(
            `Failed to download rendered video stream (HTTP ${mediaRes.status}).`
          );
        }
        const blob = await mediaRes.blob();
        const dataUrl = await blobToDataUrl(blob);
        options?.onProgress?.(100, "Cinema clip ready.");
        return {
          ok: true,
          status: 200,
          data: {
            ...(pollData.meta ?? {}),
            mimeType: pollData.mimeType || blob.type || "video/mp4",
            mediaBlob: blob,
            mediaDataUrl: dataUrl,
          } as T & { mediaBlob?: Blob; mediaDataUrl?: string; mimeType?: string },
        };
      }
    }
  }

  throw new Error(
    "Cinema synthesis exceeded the maximum wait window. Please retry with a shorter duration (5s)."
  );
}
