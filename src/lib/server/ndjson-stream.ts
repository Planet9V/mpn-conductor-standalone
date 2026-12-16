import { formatGeminiError } from "./gemini-client";

export interface NdjsonStreamEmitter {
  emitStage: (stage: string, progressPct?: number) => void;
  emitResult: (payload: Record<string, unknown>) => void;
}

/**
 * Streams a long-running generation task over a single active HTTP response
 * using newline-delimited JSON (NDJSON) with periodic keepalive heartbeats.
 *
 * Why this is essential on Cloud Run & reverse proxies:
 * 1. Keeps the HTTP request open so Cloud Run maintains 100% CPU allocation
 *    for the entire Gemini synthesis & audio mastering pipeline (never frozen
 *    after an HTTP 202 response).
 * 2. Eliminates multi-instance 404 errors caused by in-memory job polling.
 * 3. Emits a lightweight `{"type":"ping"}` frame every 3.5 seconds so proxies,
 *    CDNs, and browsers never abort an idle connection with 504 / Load failed.
 */
export function createNdjsonStreamResponse(
  executor: (emitter: NdjsonStreamEmitter) => Promise<void>,
  options?: {
    heartbeatMs?: number;
    extraHeaders?: Record<string, string>;
  }
): Response {
  const encoder = new TextEncoder();
  const heartbeatMs = options?.heartbeatMs ?? 3500;

  let closed = false;
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const safeEnqueue = (obj: Record<string, unknown>) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(obj)}\n`));
        } catch {
          closed = true;
        }
      };

      const safeClose = () => {
        if (heartbeatTimer) {
          clearInterval(heartbeatTimer);
          heartbeatTimer = null;
        }
        if (closed) return;
        closed = true;
        try {
          controller.close();
        } catch {
          // Stream already closed by client abort
        }
      };

      // Immediately flush an opening heartbeat so reverse proxies lock in streaming mode
      safeEnqueue({ type: "ping" });

      heartbeatTimer = setInterval(() => {
        safeEnqueue({ type: "ping" });
      }, heartbeatMs);

      const emitter: NdjsonStreamEmitter = {
        emitStage(stage: string, progressPct?: number) {
          safeEnqueue({
            type: "stage",
            stage,
            ...(typeof progressPct === "number" && Number.isFinite(progressPct)
              ? { progressPct: Math.max(0, Math.min(99, Math.round(progressPct))) }
              : {}),
          });
        },
        emitResult(payload: Record<string, unknown>) {
          safeEnqueue({
            type: "result",
            ...payload,
          });
        },
      };

      void (async () => {
        try {
          await executor(emitter);
        } catch (err) {
          const formatted = formatGeminiError(err);
          safeEnqueue({
            type: "error",
            error: formatted.message,
            status: formatted.status,
          });
        } finally {
          safeClose();
        }
      })();
    },
    cancel() {
      closed = true;
      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
    },
  });

  const headers = new Headers({
    "Content-Type": "application/x-ndjson; charset=utf-8",
    "Cache-Control": "no-store, no-cache, must-revalidate",
    "X-Accel-Buffering": "no",
    ...(options?.extraHeaders ?? {}),
  });

  return new Response(stream, {
    status: 200,
    headers,
  });
}
