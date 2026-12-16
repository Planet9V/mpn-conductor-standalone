"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  Cloud,
  FolderArchive,
  FolderPlus,
  Loader2,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { useAuth, useStudio } from "@/context/AppProviders";

function formatSavedTime(iso: string | null): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export function CloudSessionsBar() {
  const { user } = useAuth();
  const studio = useStudio();
  const [namingSnapshot, setNamingSnapshot] = useState(false);
  const [snapshotName, setSnapshotName] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  if (!user) return null;

  const savedClock = formatSavedTime(studio.lastCloudSavedIso);
  const activeSession = studio.savedSessions.find(
    (s) => s.id === studio.activeCloudSessionId
  );

  const handleSaveSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = snapshotName.trim() || `${studio.title} — Snapshot`;
    await studio.saveAsNewSession(label);
    setSnapshotName("");
    setNamingSnapshot(false);
  };

  return (
    <div
      data-testid="cloud-sessions-bar"
      className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3.5 py-2.5"
    >
      {/* Left: Live Cloud Sync Status & Session Selector */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="inline-flex items-center gap-1.5 font-mono-tabular text-[11px] font-medium text-[var(--ui-ink-secondary)]">
          {studio.cloudSyncStatus === "saving" ||
          studio.cloudSyncStatus === "loading" ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--ui-accent)]" />
              <span>
                {studio.cloudSyncStatus === "loading"
                  ? "Restoring cloud session…"
                  : "Saving to cloud…"}
              </span>
            </>
          ) : studio.cloudSyncStatus === "error" ? (
            <>
              <AlertCircle className="h-3.5 w-3.5 text-[var(--ui-ink-secondary)]" />
              <span className="text-[var(--ui-ink)]">
                {studio.cloudSyncError || "Cloud sync paused"}
              </span>
            </>
          ) : studio.cloudSyncStatus === "saved" ? (
            <>
              <Cloud className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
              <span>
                Cloud Saved{savedClock ? ` · ${savedClock}` : ""}
              </span>
            </>
          ) : (
            <>
              <Cloud className="h-3.5 w-3.5 text-[var(--ui-ink-muted)]" />
              <span>Auto-save active</span>
            </>
          )}
        </div>

        <span className="hidden h-3.5 w-px bg-[var(--ui-border)] sm:inline-block" />

        <div className="flex items-center gap-2">
          <label
            htmlFor="cloud-session-select"
            className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]"
          >
            Session
          </label>
          <select
            id="cloud-session-select"
            value={studio.activeCloudSessionId ?? ""}
            onChange={(e) => {
              setConfirmDeleteId(null);
              studio.loadCloudSession(e.target.value);
            }}
            className="max-w-[240px] rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1 text-xs font-medium text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
          >
            {studio.savedSessions.length === 0 ? (
              <option value={studio.activeCloudSessionId ?? ""}>
                {studio.activeCloudSessionName || "Active Workspace"}
              </option>
            ) : (
              studio.savedSessions.map((session) => (
                <option key={session.id} value={session.id}>
                  {session.sessionName}
                  {session.isActiveWorkspace ? " (Auto)" : ""}
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {/* Right: Snapshot & Sync Actions */}
      <div className="flex flex-wrap items-center gap-2">
        {namingSnapshot ? (
          <form
            onSubmit={(e) => void handleSaveSnapshot(e)}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              value={snapshotName}
              onChange={(e) => setSnapshotName(e.target.value)}
              placeholder={`${studio.title} — Study`}
              maxLength={120}
              autoFocus
              className="w-44 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-2.5 py-1 text-xs text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
            />
            <button
              type="submit"
              className="btn-sheen inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded bg-[var(--ui-accent)] px-2.5 py-1 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
            >
              <Check className="h-3 w-3" />
              <span>Save</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setNamingSnapshot(false);
                setSnapshotName("");
              }}
              className="inline-flex shrink-0 items-center whitespace-nowrap rounded border border-[var(--ui-border)] px-2 py-1 text-xs text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
            >
              Cancel
            </button>
          </form>
        ) : (
          <>
            <button
              type="button"
              onClick={() => void studio.saveCurrentSessionNow()}
              disabled={studio.cloudSyncStatus === "saving"}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1 text-xs font-medium text-[var(--ui-ink)] transition-colors hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)] disabled:opacity-50"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Sync Now</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSnapshotName(`${studio.title} — ${studio.styleId.replace(/_/g, " ")}`);
                setNamingSnapshot(true);
              }}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1 text-xs font-medium text-[var(--ui-ink)] transition-colors hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
            >
              <FolderPlus className="h-3 w-3" />
              <span>Save Snapshot</span>
            </button>

            <Link
              href="/vault"
              title="Open Large File Storage & Media Vault"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1 text-xs font-medium text-[var(--ui-ink)] transition-colors hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
            >
              <FolderArchive className="h-3 w-3" />
              <span>File Vault</span>
            </Link>

            {activeSession && studio.savedSessions.length > 1 && (
              confirmDeleteId === activeSession.id ? (
                <button
                  type="button"
                  onClick={() => {
                    void studio.deleteCloudSession(activeSession.id);
                    setConfirmDeleteId(null);
                  }}
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                >
                  <span>Confirm Delete</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(activeSession.id)}
                  title="Delete selected cloud session"
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 py-1 text-xs text-[var(--ui-ink-muted)] transition-colors hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-ink)]"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )
            )}
          </>
        )}
      </div>
    </div>
  );
}
