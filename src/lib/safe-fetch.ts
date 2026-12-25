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

export async function getAuthRequestHeaders(
  forceRefresh = false
): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};
  if (typeof window === "undefined") return headers;

  try {
    const currentUser = auth?.currentUser;
    if (currentUser) {
      const idToken = await currentUser.getIdToken(forceRefresh);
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
 * proxy returns a transient HTML page (HTTP 200, 502, 503, or 504), drops
 * the connection, or rejects an expired Firebase token (auto-refreshes once).
 */
export async function postJsonWithRetry<T>(
  url: string,
  payload: unknown
): Promise<{ ok: boolean; status: number; data: T }> {
  const maxAttempts = 3;
  const serialized = JSON.stringify(payload);
  let lastNetworkError: string | null = null;
  let forceRefreshNext = false;
  let retriedAuth = false;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let res: Response;
    const authHeaders = await getAuthRequestHeaders(forceRefreshNext);
    forceRefreshNext = false;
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
        `Network connection dropped on ${url} after ${maxAttempts} attempts (${msg}; payload ${sizeKb} KB). Please retry.`
      );
    }

    if (res.status === 401 && !retriedAuth && auth?.currentUser) {
      retriedAuth = true;
      forceRefreshNext = true;
      continue;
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

interface NdjsonStreamResult {
  ok: boolean;
  status: number;
  jobId?: string;
  mimeType?: string;
  audioBase64?: string;
  meta?: Record<string, unknown>;
  error?: string;
  /** Present if server responded with standard JSON instead of NDJSON stream */
  jsonFallback?: Record<string, unknown>;
}

/**
 * Posts a request with `{ stream: true }` and consumes an NDJSON keepalive
 * response stream in real time so Cloud Run keeps 100% CPU allocated across
 * the entire generation lifecycle without multi-instance 404s or idle 504s.
 */
async function postNdjsonStream(
  url: string,
  payload: Record<string, unknown>,
  options?: {
    onStage?: (stage: string) => void;
  }
): Promise<NdjsonStreamResult> {
  const serialized = JSON.stringify({ ...payload, stream: true });
  const maxAttempts = 2;
  let forceRefreshNext = false;
  let retriedAuth = false;
  let lastErr: string | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let res: Response;
    const authHeaders = await getAuthRequestHeaders(forceRefreshNext);
    forceRefreshNext = false;

    try {
      res = await fetch(url, {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/x-ndjson, application/json",
          ...authHeaders,
        },
        body: serialized,
      });
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 1400));
        continue;
      }
      throw new Error(
        `Network connection dropped on ${url} (${lastErr}). Please retry.`
      );
    }

    if (res.status === 401 && !retriedAuth && auth?.currentUser) {
      retriedAuth = true;
      forceRefreshNext = true;
      continue;
    }

    const contentType = (res.headers.get("content-type") ?? "").toLowerCase();
    if (contentType.includes("text/html") && attempt < maxAttempts) {
      await new Promise((r) => setTimeout(r, 1400));
      continue;
    }

    broadcastQuotaUpdateIfPresent(res, url);

    if (!contentType.includes("ndjson")) {
      const json = await parseJsonSafely<Record<string, unknown>>(res);
      if (!res.ok) {
        return {
          ok: false,
          status: res.status,
          error:
            typeof json.error === "string"
              ? json.error
              : `Request failed (HTTP ${res.status}).`,
          jsonFallback: json,
        };
      }
      return {
        ok: true,
        status: res.status,
        jsonFallback: json,
      };
    }

    if (!res.body) {
      throw new Error(`Streaming response from ${url} had an empty body.`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let finalResult: NdjsonStreamResult | null = null;

    const processLine = (rawLine: string) => {
      const line = rawLine.trim();
      if (!line) return;
      let frame: Record<string, unknown>;
      try {
        frame = JSON.parse(line) as Record<string, unknown>;
      } catch {
        return;
      }
      const type = frame.type;
      if (type === "ping") return;
      if (type === "stage" && typeof frame.stage === "string") {
        options?.onStage?.(frame.stage);
        return;
      }
      if (type === "error") {
        finalResult = {
          ok: false,
          status: typeof frame.status === "number" ? frame.status : 500,
          error:
            typeof frame.error === "string"
              ? frame.error
              : "Generation failed.",
        };
        return;
      }
      if (type === "result") {
        finalResult = {
          ok: true,
          status: 200,
          jobId: typeof frame.jobId === "string" ? frame.jobId : undefined,
          mimeType:
            typeof frame.mimeType === "string" ? frame.mimeType : undefined,
          audioBase64:
            typeof frame.audioBase64 === "string"
              ? frame.audioBase64
              : undefined,
          meta:
            frame.meta && typeof frame.meta === "object"
              ? (frame.meta as Record<string, unknown>)
              : undefined,
        };
      }
    };

    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let nlIdx = buffer.indexOf("\n");
        while (nlIdx !== -1) {
          const line = buffer.slice(0, nlIdx);
          buffer = buffer.slice(nlIdx + 1);
          processLine(line);
          nlIdx = buffer.indexOf("\n");
        }
      }
      buffer += decoder.decode();
      if (buffer.trim()) {
        processLine(buffer);
      }
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
      if (finalResult) return finalResult;
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }
      throw new Error(
        `Connection interrupted while streaming ${url} (${lastErr}). Please retry.`
      );
    } finally {
      try {
        reader.releaseLock();
      } catch {
        // Ignore release errors
      }
    }

    if (finalResult) {
      return finalResult;
    }

    if (attempt < maxAttempts) {
      await new Promise((r) => setTimeout(r, 1400));
      continue;
    }
    throw new Error(
      `Streaming render on ${url} ended before delivering a final result. Please retry.`
    );
  }

  throw new Error(
    lastErr
      ? `Streaming request to ${url} failed (${lastErr}).`
      : `Streaming request to ${url} failed.`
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
 * multimodal audio-to-score transcription) over an active NDJSON keepalive
 * stream so Cloud Run maintains 100% CPU allocation without 404s or idle 504s.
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
  const streamRes = await postNdjsonStream(endpoint, payload, {
    onStage: options?.onStage,
  });

  if (!streamRes.ok) {
    return {
      ok: false,
      status: streamRes.status,
      data: {
        ...(streamRes.jsonFallback ?? {}),
        error: streamRes.error || "Score generation failed.",
      } as T & { error?: string; _jobId?: string },
    };
  }

  if (!streamRes.jsonFallback) {
    return {
      ok: true,
      status: 200,
      data: {
        ...(streamRes.meta ?? {}),
        ...(streamRes.jobId ? { _jobId: streamRes.jobId } : {}),
      } as T & { error?: string; _jobId?: string },
    };
  }

  // Fallback path if a server returned direct JSON or legacy 202 jobId
  const startData = streamRes.jsonFallback as {
    jobId?: string;
    stage?: string;
    error?: string;
  } & T;
  if (!startData.jobId) {
    return {
      ok: true,
      status: streamRes.status,
      data: startData,
    };
  }

  const jobId = startData.jobId;
  if (startData.stage) {
    options?.onStage?.(startData.stage);
  }

  const pollIntervalMs = options?.pollIntervalMs ?? 1500;
  const maxWaitMs = options?.maxWaitMs ?? 300_000;
  const startedAt = Date.now();
  let consecutiveBlips = 0;

  while (Date.now() - startedAt < maxWaitMs) {
    await new Promise((r) => setTimeout(r, pollIntervalMs));

    let pollRes: Response;
    try {
      const pollAuthHeaders = await getAuthRequestHeaders();
      pollRes = await fetch(`/api/jobs/${encodeURIComponent(jobId)}`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json", ...pollAuthHeaders },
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
 * Executes a long-running music or voice render over an active NDJSON
 * keepalive stream so Cloud Run maintains 100% CPU allocation, never suffers
 * multi-instance 404s, and never triggers proxy idle timeouts.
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
  const streamRes = await postNdjsonStream(endpoint, payload, {
    onStage: options?.onStage,
  });

  if (!streamRes.ok) {
    return {
      ok: false,
      status: streamRes.status,
      data: {
        ...(streamRes.jsonFallback ?? {}),
        error: streamRes.error || "Audio render failed.",
      } as unknown as T & { audioDataUrl?: string; error?: string; _jobId?: string },
    };
  }

  if (!streamRes.jsonFallback) {
    if (!streamRes.audioBase64) {
      return {
        ok: false,
        status: 500,
        data: {
          ...(streamRes.meta ?? {}),
          error: "Audio render completed without returning audio data.",
          _jobId: streamRes.jobId,
        } as unknown as T & { audioDataUrl?: string; error?: string; _jobId?: string },
      };
    }
    const mimeType =
      streamRes.mimeType ||
      (typeof streamRes.meta?.mimeType === "string"
        ? streamRes.meta.mimeType
        : endpoint === "/api/voice/perform"
        ? "audio/wav"
        : "audio/mpeg");
    const audioDataUrl = `data:${mimeType};base64,${streamRes.audioBase64}`;
    return {
      ok: true,
      status: 200,
      data: {
        ...(streamRes.meta ?? {}),
        mimeType,
        audioDataUrl,
        ...(streamRes.jobId ? { _jobId: streamRes.jobId } : {}),
      } as unknown as T & { audioDataUrl?: string; error?: string; _jobId?: string },
    };
  }

  // Fallback path if server returned direct JSON or legacy 202 jobId
  const startData = streamRes.jsonFallback as {
    jobId?: string;
    stage?: string;
    audioDataUrl?: string;
    error?: string;
  };
  if (startData.audioDataUrl && !startData.jobId) {
    return {
      ok: true,
      status: streamRes.status,
      data: startData as T & { audioDataUrl?: string; error?: string },
    };
  }

  const jobId = startData.jobId;
  if (!jobId) {
    throw new Error("Audio job did not return a valid job identifier.");
  }

  if (startData.stage) {
    options?.onStage?.(startData.stage);
  }

  const pollIntervalMs = options?.pollIntervalMs ?? 1700;
  const maxWaitMs = options?.maxWaitMs ?? 210_000;
  const startedAt = Date.now();
  let consecutiveBlips = 0;

  while (Date.now() - startedAt < maxWaitMs) {
    await new Promise((r) => setTimeout(r, pollIntervalMs));

    let pollRes: Response;
    try {
      const pollAuthHeaders = await getAuthRequestHeaders();
      pollRes = await fetch(`/api/jobs/${encodeURIComponent(jobId)}`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json", ...pollAuthHeaders },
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
      let lastFetchErr: string | null = null;
      for (let a = 1; a <= 4; a++) {
        let audioRes: Response;
        try {
          const mediaAuthHeaders = await getAuthRequestHeaders();
          audioRes = await fetch(pollData.audioUrl, {
            method: "GET",
            credentials: "include",
            cache: "no-store",
            headers: mediaAuthHeaders,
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
      const pollAuthHeaders = await getAuthRequestHeaders();
      pollRes = await fetch(`/api/jobs/${encodeURIComponent(jobId)}`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json", ...pollAuthHeaders },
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
        const mediaAuthHeaders = await getAuthRequestHeaders();
        const mediaRes = await fetch(pollData.mediaUrl, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: mediaAuthHeaders,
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
