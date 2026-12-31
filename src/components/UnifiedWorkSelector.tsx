"use client";

import React from "react";
import { SCENARIO_PRESETS } from "@/lib/psychometric-calculus";
import type { SavedPlayScript } from "@/lib/firestore-service";
import { buildGroupedRepertoire } from "@/lib/repertoire-catalog";

export interface UnifiedWorkSelectorProps {
  activeId: string;
  activeTitle: string;
  savedScripts: SavedPlayScript[];
  onSelect: (selectedId: string) => void;
  ariaLabel?: string;
  className?: string;
}

/**
 * Shared grouped work selector used identically by both Conductor Studio (/studio)
 * and the 4-Step Orchestration Wizard (/mpn-conductor).
 * Keeps the currently loaded work clear at the top and separates Saved/Imported scripts,
 * Canonical Dramatic Plays, Old Testament (KJV), and New Testament (KJV).
 */
export function UnifiedWorkSelector({
  activeId,
  activeTitle,
  savedScripts,
  onSelect,
  ariaLabel = "Select Work",
  className = "",
}: UnifiedWorkSelectorProps) {
  const grouped = buildGroupedRepertoire(SCENARIO_PRESETS, savedScripts);
  const knownIds = new Set<string>([
    ...grouped.savedScripts.map((s) => s.id),
    ...grouped.classicPlays.map((p) => p.id),
    ...grouped.oldTestament.map((b) => b.id),
    ...grouped.newTestament.map((b) => b.id),
  ]);
  const isCustomActive = Boolean(activeTitle) && (!activeId || !knownIds.has(activeId));
  const selectValue = isCustomActive ? "__active_custom__" : activeId;

  return (
    <select
      aria-label={ariaLabel}
      value={selectValue}
      onChange={(e) => {
        if (e.target.value !== "__active_custom__") {
          onSelect(e.target.value);
        }
      }}
      className={`min-h-[44px] sm:min-h-[36px] max-w-full rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink)] focus:border-[var(--ui-accent-vivid)] focus:outline-none ${className}`}
    >
      {isCustomActive && (
        <optgroup label="Currently Loaded">
          <option value="__active_custom__">{activeTitle}</option>
        </optgroup>
      )}
      {grouped.savedScripts.length > 0 && (
        <optgroup label={`Saved & Imported Scripts (${grouped.savedScripts.length})`}>
          {grouped.savedScripts.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </optgroup>
      )}
      <optgroup label={`Classic Dramatic Plays (${grouped.classicPlays.length})`}>
        {grouped.classicPlays.map((p) => (
          <option key={p.id} value={p.id}>
            {p.title} ({p.scenes.length} {p.scenes.length === 1 ? "scene" : "scenes"})
          </option>
        ))}
      </optgroup>
      <optgroup label={`Old Testament — KJV (${grouped.oldTestament.length} Books)`}>
        {grouped.oldTestament.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name} ({b.chapterCount} ch · {b.recommendedMode})
          </option>
        ))}
      </optgroup>
      <optgroup label={`New Testament — KJV (${grouped.newTestament.length} Books)`}>
        {grouped.newTestament.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name} ({b.chapterCount} ch · {b.recommendedMode})
          </option>
        ))}
      </optgroup>
    </select>
  );
}
