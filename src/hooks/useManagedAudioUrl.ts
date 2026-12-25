"use client";

import { useEffect, useState } from "react";
import {
  acquireManagedAudioUrl,
  releaseManagedAudioUrl,
} from "@/lib/audio-url-pool";

/**
 * Resolves a rendered audio track source (`data:audio/...` or URL) into a
 * lightweight, automatically revoked browser ObjectURL for <audio src={...}>.
 */
export function useManagedAudioUrl(
  source: string | null | undefined
): string | undefined {
  const [entry, setEntry] = useState<{ source: string; url: string } | null>(
    null
  );

  useEffect(() => {
    if (!source || !source.startsWith("data:")) return;

    let active = true;
    const managed = acquireManagedAudioUrl(source);
    if (managed) {
      queueMicrotask(() => {
        if (active) {
          setEntry({ source, url: managed });
        }
      });
    }

    return () => {
      active = false;
      releaseManagedAudioUrl(source);
    };
  }, [source]);

  if (!source) return undefined;
  if (!source.startsWith("data:")) return source;
  return entry?.source === source ? entry.url : undefined;
}

/**
 * Shared transport timecode formatter (`m:ss`) used across Studio & Wizard.
 */
export function formatTransportClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}
