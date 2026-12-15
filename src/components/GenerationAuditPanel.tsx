"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  FileCode,
  FileText,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  computeAuditAnalytics,
  exportAuditRecordsAsJson,
  exportAuditRecordsAsMarkdown,
  formatBytesReadable,
  formatDurationMsReadable,
  type GenerationAuditRecord,
} from "@/lib/generation-audit-log";

interface GenerationAuditPanelProps {
  records: GenerationAuditRecord[];
  onClear: () => void;
  onClose: () => void;
}

type AuditFilter = "all" | "failed" | "singing";

function triggerTextDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function GenerationAuditPanel({
  records,
  onClear,
  onClose,
}: GenerationAuditPanelProps) {
  const [filter, setFilter] = useState<AuditFilter>("all");
  const [expandedId, setExpandedId] = useState<string | null>(
    records[0]?.id ?? null
  );

  const analytics = useMemo(() => computeAuditAnalytics(records), [records]);

  const filteredRecords = useMemo(() => {
    if (filter === "failed") {
      return records.filter((r) => r.status === "failed" || r.status === "partial");
    }
    if (filter === "singing") {
      return records.filter((r) => r.singingVoiceCount > 0);
    }
    return records;
  }, [records, filter]);

  const handleExportJson = () => {
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    triggerTextDownload(
      `mpn-generation-audit-${stamp}.json`,
      exportAuditRecordsAsJson(records),
      "application/json;charset=utf-8"
    );
  };

  const handleExportMarkdown = () => {
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    triggerTextDownload(
      `mpn-generation-analysis-${stamp}.md`,
      exportAuditRecordsAsMarkdown(records),
      "text/markdown;charset=utf-8"
    );
  };

  return (
    <section className="space-y-4 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--ui-border)] pb-3">
        <div>
          <h3 className="font-display text-base font-semibold text-[var(--ui-ink)]">
            Generation Log &amp; Forensic Analysis
          </h3>
          <p className="text-xs text-[var(--ui-ink-muted)]">
            Every music, score, and cast vocal generation run is archived locally with
            cast allocation, payload metrics, stage timings, compiled prompts, and fault
            diagnostics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={records.length === 0}
            onClick={handleExportMarkdown}
            className="inline-flex items-center gap-1.5 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)] disabled:opacity-45"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Export Report (.md)</span>
          </button>
          <button
            type="button"
            disabled={records.length === 0}
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)] disabled:opacity-45"
          >
            <FileCode className="h-3.5 w-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            disabled={records.length === 0}
            onClick={onClear}
            className="inline-flex items-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--ui-ink-secondary)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)] disabled:opacity-45"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[var(--ui-border)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
          >
            Close
          </button>
        </div>
      </div>

      {/* Analytics Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-2.5">
          <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[var(--ui-ink-muted)]">
            Recorded Runs
          </div>
          <div className="mt-0.5 font-mono-tabular text-lg font-semibold text-[var(--ui-ink)]">
            {analytics.totalRuns}
          </div>
        </div>
        <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-2.5">
          <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[var(--ui-ink-muted)]">
            Completion Rate
          </div>
          <div className="mt-0.5 font-mono-tabular text-lg font-semibold text-[var(--ui-ink)]">
            {analytics.totalRuns > 0 ? `${analytics.successRatePct}%` : "—"}
          </div>
        </div>
        <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-2.5">
          <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[var(--ui-ink-muted)]">
            Mean Duration
          </div>
          <div className="mt-0.5 font-mono-tabular text-lg font-semibold text-[var(--ui-ink)]">
            {analytics.totalRuns > 0
              ? formatDurationMsReadable(analytics.avgDurationMs)
              : "—"}
          </div>
        </div>
        <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-2.5">
          <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[var(--ui-ink-muted)]">
            3+ Singing Cast Runs
          </div>
          <div className="mt-0.5 font-mono-tabular text-lg font-semibold text-[var(--ui-ink)]">
            {analytics.multiSingingVoiceRuns}
            {analytics.multiSingingVoiceRuns > 0 && (
              <span className="ml-1.5 text-xs font-normal text-[var(--ui-ink-muted)]">
                ({analytics.multiSingingSuccessRatePct}% ok)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-0.5 text-[11px]">
          {(
            [
              { id: "all", label: `All Runs (${records.length})` },
              {
                id: "failed",
                label: `Failed / Partial (${analytics.failedRuns + analytics.partialRuns})`,
              },
              {
                id: "singing",
                label: `Singing Cast (${records.filter((r) => r.singingVoiceCount > 0).length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded px-2.5 py-1 font-medium transition-colors ${
                filter === tab.id
                  ? "bg-[var(--ui-inverse-bg)] text-[var(--ui-inverse-ink)]"
                  : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
          Stored locally in browser archive (up to 80 runs)
        </span>
      </div>

      {/* Ledger List */}
      {filteredRecords.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--ui-border)] bg-[var(--ui-bg)] px-4 py-6 text-center text-xs text-[var(--ui-ink-muted)]">
          No matching generation records yet. Run Compose &amp; Render Music, Generate
          Voices, or Generate Music + Voices to capture a full forensic trace.
        </div>
      ) : (
        <div className="space-y-2">
          {filteredRecords.map((r) => {
            const isExpanded = expandedId === r.id;
            const StatusIcon =
              r.status === "succeeded"
                ? CheckCircle2
                : r.status === "failed"
                  ? XCircle
                  : AlertCircle;

            return (
              <div
                key={r.id}
                className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)]"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : r.id)}
                  className="flex w-full flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-[var(--ui-surface-subtle)]"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <StatusIcon
                      className={`h-4 w-4 shrink-0 ${
                        r.status === "succeeded"
                          ? "text-emerald-600"
                          : r.status === "failed"
                            ? "text-[var(--ui-accent)]"
                            : "text-[var(--ui-ink-secondary)]"
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-[var(--ui-ink)]">
                        {r.sceneTitle}
                      </div>
                      <div className="font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                        {new Date(r.startedAtIso).toLocaleTimeString()} · {r.engine} ·{" "}
                        {r.styleName} · {r.singingVoiceCount} singing /{" "}
                        {r.spokenVoiceCount} spoken · {formatBytesReadable(r.requestPayloadBytes)}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    {r.errorCategory && (
                      <span className="rounded border border-[var(--ui-accent)]/40 bg-[var(--ui-accent-soft)] px-1.5 py-0.5 font-mono-tabular text-[10px] font-medium text-[var(--ui-accent)]">
                        {r.errorCategory}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 font-mono-tabular text-[11px] text-[var(--ui-ink-secondary)]">
                      <Clock className="h-3 w-3" />
                      {formatDurationMsReadable(r.durationMs)}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="h-3.5 w-3.5 text-[var(--ui-ink-muted)]" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 text-[var(--ui-ink-muted)]" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="space-y-3 border-t border-[var(--ui-border)] px-3 py-3 text-xs">
                    {/* Metadata Grid */}
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 font-mono-tabular text-[11px]">
                      <div>
                        <span className="block text-[10px] text-[var(--ui-ink-muted)]">
                          Run ID
                        </span>
                        <span className="text-[var(--ui-ink)]">{r.id}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-[var(--ui-ink-muted)]">
                          Tempo / Bars
                        </span>
                        <span className="text-[var(--ui-ink)]">
                          {r.tempoBpm} BPM · {r.totalBars} bars
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-[var(--ui-ink-muted)]">
                          Output Audio
                        </span>
                        <span className="text-[var(--ui-ink)]">
                          {r.musicOutputBytes
                            ? `${formatBytesReadable(r.musicOutputBytes)}${r.musicDurationSec ? ` (${r.musicDurationSec.toFixed(1)}s)` : ""}`
                            : r.voiceOutputBytes
                              ? `${formatBytesReadable(r.voiceOutputBytes)}${r.voiceDurationSec ? ` (${r.voiceDurationSec.toFixed(1)}s)` : ""}`
                              : "—"}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-[var(--ui-ink-muted)]">
                          Server Jobs
                        </span>
                        <span className="truncate block text-[var(--ui-ink)]">
                          {[
                            r.composeJobId && `compose:${r.composeJobId.slice(0, 8)}`,
                            r.musicJobId && `music:${r.musicJobId.slice(0, 8)}`,
                            r.transcribeJobId && `transcribe:${r.transcribeJobId.slice(0, 8)}`,
                            r.voiceJobId && `voice:${r.voiceJobId.slice(0, 8)}`,
                          ]
                            .filter(Boolean)
                            .join(" · ") || "sync/local"}
                        </span>
                      </div>
                    </div>

                    {/* Error Forensics */}
                    {r.errorMessage && (
                      <div className="space-y-1 rounded border border-[var(--ui-accent)]/40 bg-[var(--ui-accent-soft)] p-2.5">
                        <div className="font-semibold text-[var(--ui-accent)]">
                          Fault: {r.errorMessage}
                        </div>
                        {r.diagnosticHint && (
                          <div className="text-[11px] leading-relaxed text-[var(--ui-ink-secondary)]">
                            {r.diagnosticHint}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Notices */}
                    {r.notices.length > 0 && (
                      <div className="space-y-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-2.5 text-[11px] text-[var(--ui-ink-secondary)]">
                        <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-muted)]">
                          System Notices
                        </div>
                        {r.notices.map((n, idx) => (
                          <div key={idx}>{n}</div>
                        ))}
                      </div>
                    )}

                    {/* Cast Vocal Allocation */}
                    {r.cast.length > 0 && (
                      <div className="space-y-1">
                        <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-muted)]">
                          Cast Vocal Allocation ({r.cast.length} roles)
                        </div>
                        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                          {r.cast.map((c, idx) => (
                            <div
                              key={`${c.name}-${idx}`}
                              className="flex items-center justify-between gap-2 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-1 text-[11px]"
                            >
                              <span className="truncate font-medium text-[var(--ui-ink)]">
                                {c.name}
                              </span>
                              <span className="shrink-0 font-mono-tabular text-[10px] text-[var(--ui-ink-secondary)]">
                                {c.vocalMode}
                                {c.vocalFach ? ` · ${c.vocalFach}` : ""}
                                {c.voiceName ? ` · ${c.voiceName}` : ""}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Execution Stage Timeline */}
                    {r.stages.length > 0 && (
                      <div className="space-y-1">
                        <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-muted)]">
                          Execution Stage Timeline
                        </div>
                        <div className="space-y-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-2 font-mono-tabular text-[10px]">
                          {r.stages.map((s, idx) => (
                            <div
                              key={idx}
                              className="flex items-start justify-between gap-2"
                            >
                              <span
                                className={
                                  s.status === "error"
                                    ? "text-[var(--ui-accent)]"
                                    : s.status === "warn"
                                      ? "text-[var(--ui-ink)]"
                                      : "text-[var(--ui-ink-secondary)]"
                                }
                              >
                                [{s.status.toUpperCase()}] {s.label}
                                {s.detail ? ` — ${s.detail}` : ""}
                              </span>
                              <span className="shrink-0 text-[var(--ui-ink-muted)]">
                                +{formatDurationMsReadable(s.atMs)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Single-Run Download + Prompt */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          triggerTextDownload(
                            `mpn-run-${r.id}.md`,
                            exportAuditRecordsAsMarkdown([r]),
                            "text/markdown;charset=utf-8"
                          )
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ui-accent)] hover:underline"
                      >
                        <Download className="h-3 w-3" />
                        <span>Download Single-Run Report (.md)</span>
                      </button>
                      <span className="font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                        Prompt: {r.promptCharacterCount} chars
                      </span>
                    </div>

                    {r.compiledPrompt && (
                      <details className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)]">
                        <summary className="cursor-pointer px-2.5 py-1.5 font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                          Compiled Generation Prompt / Specification
                        </summary>
                        <pre className="max-h-48 overflow-y-auto whitespace-pre-wrap border-t border-[var(--ui-border)] p-2.5 font-mono-tabular text-[10px] text-[var(--ui-ink-secondary)]">
                          {r.compiledPrompt}
                        </pre>
                      </details>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
