export type GenerationErrorCategory =
  | "network_load_failed"
  | "timeout"
  | "safety_or_recitation"
  | "server_error"
  | "validation"
  | "cancelled"
  | "unknown";

export type GenerationEngine = "lyria-3" | "exact-score-audio" | "voice-only";

export type GenerationActionScope = "both" | "music" | "voices" | "wizard-production";

export type GenerationRunStatus = "succeeded" | "partial" | "failed" | "cancelled";

export interface GenerationStageEvent {
  atMs: number;
  label: string;
  status: "info" | "ok" | "warn" | "error";
  detail?: string;
}

export interface GenerationCastAuditEntry {
  name: string;
  vocalMode: string;
  vocalFach?: string;
  voiceName?: string;
  instrumentName?: string;
  tuningCents?: number;
  isSinging: boolean;
}

export interface GenerationAuditRecord {
  id: string;
  startedAtIso: string;
  completedAtIso: string;
  durationMs: number;
  source: "conductor" | "wizard";
  status: GenerationRunStatus;
  scope: GenerationActionScope;
  engine: GenerationEngine;
  sceneTitle: string;
  playTitle: string;
  styleName: string;
  styleId: string;
  tempoBpm: number;
  totalBars: number;
  singLyrics: boolean;
  lyriaModel?: string;
  singingVoiceCount: number;
  spokenVoiceCount: number;
  cast: GenerationCastAuditEntry[];
  requestPayloadBytes: number;
  compiledPrompt: string;
  promptCharacterCount: number;
  musicJobId?: string;
  composeJobId?: string;
  transcribeJobId?: string;
  voiceJobId?: string;
  musicOutputBytes?: number;
  musicDurationSec?: number;
  musicMimeType?: string;
  voiceOutputBytes?: number;
  voiceDurationSec?: number;
  staveCount?: number;
  notices: string[];
  stages: GenerationStageEvent[];
  errorMessage?: string;
  errorCategory?: GenerationErrorCategory;
  diagnosticHint?: string;
}

export interface GenerationAuditAnalytics {
  totalRuns: number;
  succeededRuns: number;
  partialRuns: number;
  failedRuns: number;
  cancelledRuns: number;
  successRatePct: number;
  avgDurationMs: number;
  multiSingingVoiceRuns: number;
  multiSingingSuccessRatePct: number;
  categoryBreakdown: Record<GenerationErrorCategory, number>;
}

const AUDIT_STORAGE_KEY = "mpn_generation_audit_records_v1";
const MAX_AUDIT_RECORDS = 80;

export function createAuditRecordId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `gen_${Date.now()}_${rand}`;
}

export function estimatePayloadBytes(payload: unknown): number {
  try {
    const serialized = JSON.stringify(payload);
    if (typeof TextEncoder !== "undefined") {
      return new TextEncoder().encode(serialized).length;
    }
    return serialized.length;
  } catch {
    return 0;
  }
}

export function classifyGenerationError(err: unknown): {
  message: string;
  category: GenerationErrorCategory;
  diagnosticHint: string;
} {
  const rawMessage =
    err instanceof Error
      ? err.message
      : typeof err === "string"
        ? err
        : "Unknown generation error.";
  const message = rawMessage.trim() || "Unknown generation error.";
  const lower = message.toLowerCase();

  if (lower.includes("cancel") || lower.includes("abort")) {
    return {
      message,
      category: "cancelled",
      diagnosticHint:
        "Generation was interrupted by user action or a newer render request before server completion.",
    };
  }

  if (
    lower.includes("load failed") ||
    lower.includes("failed to fetch") ||
    lower.includes("networkerror") ||
    lower.includes("network connection") ||
    lower.includes("socket") ||
    lower.includes("econnreset")
  ) {
    return {
      message,
      category: "network_load_failed",
      diagnosticHint:
        "Browser transport connection reset ('Load failed' in WebKit/Safari or 'Failed to fetch' in Chromium). Historically caused by long synchronous HTTP requests exceeding proxy idle timeouts or multi-megabyte base64 re-uploads; async background polling and server-side buffer handoff resolve this class of fault.",
    };
  }

  if (
    lower.includes("timed out") ||
    lower.includes("timeout") ||
    lower.includes("504") ||
    lower.includes("deadline")
  ) {
    return {
      message,
      category: "timeout",
      diagnosticHint:
        "The upstream composition or audio synthesis job exceeded its allotted execution window. Dense multi-voice singing ensembles (3-4+ singing roles) require chunked async synthesis; inspect the stage timeline to identify the slowest stage.",
    };
  }

  if (
    lower.includes("without returning audio") ||
    lower.includes("recitation") ||
    lower.includes("safety") ||
    lower.includes("filter") ||
    lower.includes("copyright") ||
    lower.includes("blocked")
  ) {
    return {
      message,
      category: "safety_or_recitation",
      diagnosticHint:
        "The generative audio filter declined verbatim lyric or proper-noun passages. Inspect the compiled prompt and notices, simplify dramatic text, or switch to Pure Instrumental + Cast Performance Voices.",
    };
  }

  if (
    lower.includes("missing") ||
    lower.includes("invalid") ||
    lower.includes("required") ||
    lower.includes("400")
  ) {
    return {
      message,
      category: "validation",
      diagnosticHint:
        "The request payload failed schema or parameter validation. Verify cast roster assignments, bar counts, and active scene text.",
    };
  }

  if (
    lower.includes("500") ||
    lower.includes("502") ||
    lower.includes("503") ||
    lower.includes("429") ||
    lower.includes("quota") ||
    lower.includes("overloaded") ||
    lower.includes("api")
  ) {
    return {
      message,
      category: "server_error",
      diagnosticHint:
        "Upstream model service or API gateway returned an error status. Retry after a brief interval or review the stage trace for the failing endpoint.",
    };
  }

  return {
    message,
    category: "unknown",
    diagnosticHint:
      "Inspect the recorded stage timeline, cast configuration, and compiled prompt to isolate the fault.",
  };
}

export function loadGenerationAuditRecords(): GenerationAuditRecord[] {
  if (typeof window === "undefined" || !window.localStorage) {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(AUDIT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as GenerationAuditRecord[];
  } catch {
    return [];
  }
}

export function saveGenerationAuditRecord(
  record: GenerationAuditRecord
): GenerationAuditRecord[] {
  const existing = loadGenerationAuditRecords().filter((item) => item.id !== record.id);
  const next = [record, ...existing].slice(0, MAX_AUDIT_RECORDS);
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      window.localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // If localStorage is near quota, trim compiledPrompt lengths on older records and retry once.
      try {
        const compacted = next.map((entry, idx) =>
          idx > 12 && entry.compiledPrompt.length > 600
            ? {
                ...entry,
                compiledPrompt: `${entry.compiledPrompt.slice(0, 600)}… [truncated for storage quota]`,
              }
            : entry
        );
        window.localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(compacted));
        return compacted;
      } catch {
        // Ignore storage write errors gracefully
      }
    }
  }
  return next;
}

export function clearGenerationAuditRecords(): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.removeItem(AUDIT_STORAGE_KEY);
  } catch {
    // Ignore storage clear errors
  }
}

export function computeAuditAnalytics(
  records: GenerationAuditRecord[]
): GenerationAuditAnalytics {
  const categoryBreakdown: Record<GenerationErrorCategory, number> = {
    network_load_failed: 0,
    timeout: 0,
    safety_or_recitation: 0,
    server_error: 0,
    validation: 0,
    cancelled: 0,
    unknown: 0,
  };

  let succeededRuns = 0;
  let partialRuns = 0;
  let failedRuns = 0;
  let cancelledRuns = 0;
  let totalDuration = 0;
  let multiSingingVoiceRuns = 0;
  let multiSingingSucceeded = 0;

  for (const r of records) {
    totalDuration += Math.max(0, r.durationMs || 0);
    if (r.status === "succeeded") succeededRuns++;
    else if (r.status === "partial") partialRuns++;
    else if (r.status === "cancelled") cancelledRuns++;
    else failedRuns++;

    if (r.errorCategory && r.errorCategory in categoryBreakdown) {
      categoryBreakdown[r.errorCategory] += 1;
    }

    if (r.singingVoiceCount >= 3) {
      multiSingingVoiceRuns += 1;
      if (r.status === "succeeded" || r.status === "partial") {
        multiSingingSucceeded += 1;
      }
    }
  }

  const completedCount = succeededRuns + partialRuns + failedRuns;
  const successRatePct =
    completedCount > 0 ? Math.round(((succeededRuns + partialRuns) / completedCount) * 100) : 0;
  const avgDurationMs = records.length > 0 ? Math.round(totalDuration / records.length) : 0;
  const multiSingingSuccessRatePct =
    multiSingingVoiceRuns > 0
      ? Math.round((multiSingingSucceeded / multiSingingVoiceRuns) * 100)
      : 0;

  return {
    totalRuns: records.length,
    succeededRuns,
    partialRuns,
    failedRuns,
    cancelledRuns,
    successRatePct,
    avgDurationMs,
    multiSingingVoiceRuns,
    multiSingingSuccessRatePct,
    categoryBreakdown,
  };
}

export function exportAuditRecordsAsJson(records: GenerationAuditRecord[]): string {
  const analytics = computeAuditAnalytics(records);
  return JSON.stringify(
    {
      schemaVersion: "1.0.0",
      exportedAtIso: new Date().toISOString(),
      analytics,
      records,
    },
    null,
    2
  );
}

export function formatBytesReadable(bytes?: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDurationMsReadable(ms?: number): string {
  if (!ms || ms <= 0) return "0.0s";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export function exportAuditRecordsAsMarkdown(records: GenerationAuditRecord[]): string {
  const analytics = computeAuditAnalytics(records);
  const lines: string[] = [];

  lines.push("# Generation Forensic Audit & Diagnostic Report");
  lines.push("");
  lines.push(`- **Exported:** ${new Date().toISOString()}`);
  lines.push(`- **Total Recorded Runs:** ${analytics.totalRuns}`);
  lines.push(
    `- **Outcome Distribution:** ${analytics.succeededRuns} succeeded, ${analytics.partialRuns} partial, ${analytics.failedRuns} failed, ${analytics.cancelledRuns} cancelled (${analytics.successRatePct}% completion rate)`
  );
  lines.push(`- **Mean Run Duration:** ${formatDurationMsReadable(analytics.avgDurationMs)}`);
  lines.push(
    `- **Multi-Voice Singing Runs (3+ Singing Roles):** ${analytics.multiSingingVoiceRuns} (${analytics.multiSingingSuccessRatePct}% completion)`
  );
  lines.push("");

  const nonZeroErrors = Object.entries(analytics.categoryBreakdown).filter(
    ([, count]) => count > 0
  );
  if (nonZeroErrors.length > 0) {
    lines.push("## Fault Classification Summary");
    lines.push("");
    lines.push("| Category | Count |");
    lines.push("| --- | ---: |");
    for (const [category, count] of nonZeroErrors) {
      lines.push(`| \`${category}\` | ${count} |`);
    }
    lines.push("");
  }

  lines.push("## Chronological Generation Ledger");
  lines.push("");
  if (records.length === 0) {
    lines.push("_No generation runs have been recorded._");
    return lines.join("\n");
  }

  lines.push(
    "| Timestamp | Status | Engine | Scope | Scene | Singing / Spoken | Payload | Duration | Error Category |"
  );
  lines.push("| --- | --- | --- | --- | --- | --- | ---: | ---: | --- |");
  for (const r of records) {
    const safeScene = r.sceneTitle.replace(/\|/g, "/");
    lines.push(
      `| ${r.startedAtIso} | ${r.status.toUpperCase()} | ${r.engine} | ${r.scope} | ${safeScene} | ${r.singingVoiceCount} sing / ${r.spokenVoiceCount} spoken | ${formatBytesReadable(r.requestPayloadBytes)} | ${formatDurationMsReadable(r.durationMs)} | ${r.errorCategory ?? "—"} |`
    );
  }
  lines.push("");

  lines.push("## Detailed Run Dossiers");
  lines.push("");
  for (const r of records) {
    lines.push(`### ${r.sceneTitle} (${r.id})`);
    lines.push("");
    lines.push(`- **Status:** ${r.status.toUpperCase()} | **Source:** ${r.source} | **Scope:** ${r.scope}`);
    lines.push(
      `- **Engine:** ${r.engine}${r.lyriaModel ? ` (${r.lyriaModel})` : ""} | **Style:** ${r.styleName} (${r.styleId}) | **Tempo / Bars:** ${r.tempoBpm} BPM / ${r.totalBars} bars`
    );
    lines.push(
      `- **Timing:** ${r.startedAtIso} → ${r.completedAtIso} (${formatDurationMsReadable(r.durationMs)})`
    );
    lines.push(
      `- **Payload / Output:** Request ${formatBytesReadable(r.requestPayloadBytes)} | Music ${formatBytesReadable(r.musicOutputBytes)} (${r.musicDurationSec ? `${r.musicDurationSec.toFixed(1)}s` : "n/a"}) | Voices ${formatBytesReadable(r.voiceOutputBytes)} (${r.voiceDurationSec ? `${r.voiceDurationSec.toFixed(1)}s` : "n/a"}) | Staves: ${r.staveCount ?? "n/a"}`
    );
    if (r.musicJobId || r.composeJobId || r.transcribeJobId || r.voiceJobId) {
      lines.push(
        `- **Server Job IDs:** music=\`${r.musicJobId ?? "—"}\`, compose=\`${r.composeJobId ?? "—"}\`, transcribe=\`${r.transcribeJobId ?? "—"}\`, voice=\`${r.voiceJobId ?? "—"}\``
      );
    }

    if (r.cast.length > 0) {
      lines.push("- **Cast Vocal Allocation:**");
      for (const c of r.cast) {
        lines.push(
          `  - ${c.name}: mode=\`${c.vocalMode}\`${c.vocalFach ? `, fach=\`${c.vocalFach}\`` : ""}${c.voiceName ? `, voice=\`${c.voiceName}\`` : ""}${c.instrumentName ? `, instrument=\`${c.instrumentName}\`` : ""}${typeof c.tuningCents === "number" && c.tuningCents !== 0 ? `, tuning=${c.tuningCents}c` : ""}`
        );
      }
    }

    if (r.notices.length > 0) {
      lines.push("- **System Notices:**");
      for (const n of r.notices) {
        lines.push(`  - ${n}`);
      }
    }

    if (r.errorMessage) {
      lines.push(`- **Error Message:** ${r.errorMessage}`);
      lines.push(`- **Error Category:** \`${r.errorCategory ?? "unknown"}\``);
      if (r.diagnosticHint) {
        lines.push(`- **Diagnostic Assessment:** ${r.diagnosticHint}`);
      }
    }

    if (r.stages.length > 0) {
      lines.push("- **Execution Timeline:**");
      for (const s of r.stages) {
        lines.push(
          `  - +${formatDurationMsReadable(s.atMs)} [${s.status.toUpperCase()}] ${s.label}${s.detail ? ` — ${s.detail}` : ""}`
        );
      }
    }

    if (r.compiledPrompt) {
      lines.push("");
      lines.push("```text");
      lines.push(r.compiledPrompt);
      lines.push("```");
    }
    lines.push("");
  }

  return lines.join("\n");
}
