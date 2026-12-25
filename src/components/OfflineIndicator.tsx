"use client";

import React, { useSyncExternalStore } from "react";
import { WifiOff } from "lucide-react";

function subscribeOnline(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

function getOnlineSnapshot(): boolean {
  if (typeof navigator === "undefined") return true;
  return navigator.onLine;
}

export function OfflineIndicator() {
  const isOnline = useSyncExternalStore(
    subscribeOnline,
    getOnlineSnapshot,
    () => true
  );

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed left-1/2 top-16 z-50 flex -translate-x-1/2 items-center gap-2 rounded-[var(--ui-radius-card)] border border-amber-500/50 bg-[var(--ui-surface)] px-3.5 py-2 text-xs font-medium text-[var(--ui-ink)] shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 text-amber-500" />
      <span>Offline mode — engraved scores &amp; cached playback remain active</span>
    </div>
  );
}
