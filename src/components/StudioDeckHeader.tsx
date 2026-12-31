"use client";

import React from "react";
import { ChevronDown } from "lucide-react";

export type StudioConservatoryTab =
  | "practicum"
  | "genre_qa"
  | "timeline"
  | "podium"
  | "gottman"
  | "dialectic"
  | "audit";

export interface StudioDeckHeaderProps {
  dawMode: string;
  conservatoryTab: StudioConservatoryTab;
  deckCardOpen: boolean;
  showReviewTabs: boolean;
  showAnalyzeTabs: boolean;
  sceneCount: number;
  auditCount: number;
  perturbationCount: number;
  takeCount: number;
  onToggleOpen: () => void;
  onSelectTab: (tab: StudioConservatoryTab) => void;
}

const DECK_TITLES: Record<StudioConservatoryTab, string> = {
  practicum: "Conservatory Practicum Dials & Multi-Pass AI Quality Jury",
  genre_qa: "17-Genre Audio Authenticity QA Jury (4-Agent Listening)",
  timeline: "Master Act/Scene Timeline & Standalone Performance Stitcher",
  podium: "Live Perturbation Podium & Multi-Take Conservatory Versions",
  dialectic: "P57 Dialectic & Interaction Topology",
  audit: "Generation Audit Log & Telemetry History",
  gottman: "Interactive Gottman Relational Dyad Matrix",
};

export function StudioDeckHeader({
  dawMode,
  conservatoryTab,
  deckCardOpen,
  showReviewTabs,
  showAnalyzeTabs,
  sceneCount,
  auditCount,
  perturbationCount,
  takeCount,
  onToggleOpen,
  onSelectTab,
}: StudioDeckHeaderProps) {
  const eyebrow =
    dawMode === "analyze"
      ? "Analyze Mode · Live Psychometric & Dialectical Suite"
      : dawMode === "review"
      ? "Review & Export Mode · Quality Juries, Timeline & Audit"
      : "McKenney–Lacan Dialectical Performance & Archive Deck";

  const tabClass = (tab: StudioConservatoryTab) =>
    `whitespace-nowrap shrink-0 rounded-md border px-3 py-1.5 text-xs font-semibold transition-all ${
      deckCardOpen && conservatoryTab === tab
        ? "border-[var(--ui-accent-vivid)] bg-[var(--ui-accent-vivid)] text-white shadow-[0_0_14px_var(--ui-accent-glow)]"
        : "glow-outline-hover border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink)]"
    }`;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 ${
        deckCardOpen ? "mb-4 border-b border-[var(--ui-border)] pb-3" : ""
      }`}
    >
      <button
        type="button"
        aria-expanded={deckCardOpen}
        onClick={onToggleOpen}
        className="group min-w-0 flex-1 text-left"
      >
        <span className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--ui-accent-vivid)]">
          {eyebrow}
        </span>
        <h3 className="font-display text-lg font-semibold text-[var(--ui-ink)] group-hover:text-[var(--ui-accent-vivid)]">
          {DECK_TITLES[conservatoryTab]}
        </h3>
      </button>

      <div className="flex flex-wrap items-center gap-1.5">
        {showReviewTabs && (
          <>
            <button
              type="button"
              onClick={() => onSelectTab("practicum")}
              className={tabClass("practicum")}
            >
              Practicum &amp; AI Jury
            </button>
            <button
              type="button"
              data-testid="tab-genre-qa"
              onClick={() => onSelectTab("genre_qa")}
              className={tabClass("genre_qa")}
            >
              Genre QA Jury (17)
            </button>
            <button
              type="button"
              onClick={() => onSelectTab("timeline")}
              className={tabClass("timeline")}
            >
              Master Timeline ({sceneCount})
            </button>
            <button
              type="button"
              onClick={() => onSelectTab("audit")}
              className={tabClass("audit")}
            >
              Audit Log ({auditCount})
            </button>
          </>
        )}
        {showAnalyzeTabs && (
          <>
            <button
              type="button"
              onClick={() => onSelectTab("podium")}
              className={tabClass("podium")}
            >
              Live Perturbation &amp; Takes ({perturbationCount}/{takeCount})
            </button>
            <button
              type="button"
              onClick={() => onSelectTab("gottman")}
              className={tabClass("gottman")}
            >
              Gottman Dyad Matrix
            </button>
            <button
              type="button"
              onClick={() => onSelectTab("dialectic")}
              className={tabClass("dialectic")}
            >
              P57 Dialectic Topology
            </button>
          </>
        )}
        <button
          type="button"
          aria-expanded={deckCardOpen}
          onClick={onToggleOpen}
          className="glow-outline-hover inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
        >
          <span>{deckCardOpen ? "Collapse" : "Expand"}</span>
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform duration-300 ${
              deckCardOpen ? "rotate-180 text-[var(--ui-accent-vivid)]" : ""
            }`}
            style={{ transitionTimingFunction: "var(--ease-architectural)" }}
          />
        </button>
      </div>
    </div>
  );
}
