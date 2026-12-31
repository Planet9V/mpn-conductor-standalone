"use client";

import React, { useState } from "react";
import { Download, Share, PlusSquare, X } from "lucide-react";
import { usePWAInstall } from "@/hooks/usePWAInstall";

export function PWAInstallButton() {
  const { isInstalled, isIOS, canPromptNative, promptInstall } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (canPromptNative) {
      await promptInstall();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        aria-label="Install Conservatory App"
        title="Install Conservatory as an App on Android, iPhone, or Desktop"
        className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-2.5 text-[11px] font-medium text-[var(--ui-ink)] transition-colors hover:border-[var(--ui-accent)]"
      >
        <Download className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
        <span className="hidden sm:inline">Install App</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-6 shadow-[var(--ui-shadow-elevated)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ui-accent)]">
                  Install Conservatory App
                </p>
                <h2
                  id="pwa-install-guide-title"
                  className="mt-1 font-display text-xl font-semibold text-[var(--ui-ink)]"
                >
                  {isIOS
                    ? "Add to iPhone / iPad Home Screen"
                    : "Install on Android or Desktop"}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close install instructions"
                onClick={() => setShowGuide(false)}
                className="rounded p-1.5 text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-3 text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
                <li className="flex items-start gap-2.5">
                  <Share className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ui-accent)]" />
                  <span>
                    Tap the <strong className="text-[var(--ui-ink)]">Share</strong>{" "}
                    icon in Safari&apos;s bottom toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <PlusSquare className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ui-accent)]" />
                  <span>
                    Scroll down and select{" "}
                    <strong className="text-[var(--ui-ink)]">
                      Add to Home Screen
                    </strong>
                    , then tap <strong className="text-[var(--ui-ink)]">Add</strong>.
                  </span>
                </li>
                <li className="text-[11px] text-[var(--ui-ink-muted)]">
                  Launches full-screen with touch ergonomics, live engraved
                  scores, Academy study, and cached studio renders—no App Store
                  required.
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
                <li>
                  1. Open your browser menu (Chrome, Edge, or Brave on Android /
                  Desktop).
                </li>
                <li>
                  2. Select{" "}
                  <strong className="text-[var(--ui-ink)]">
                    Install app
                  </strong>{" "}
                  or{" "}
                  <strong className="text-[var(--ui-ink)]">
                    Add to Home screen
                  </strong>
                  .
                </li>
                <li className="text-[11px] text-[var(--ui-ink-muted)]">
                  Note: If you are viewing inside an embedded preview frame, open
                  the live published URL directly to trigger the one-tap native
                  install prompt.
                </li>
              </ol>
            )}

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="rounded bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-ink)]"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
