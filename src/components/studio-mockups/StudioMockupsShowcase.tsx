"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Maximize2,
  Monitor,
  Smartphone,
  Tablet,
} from "lucide-react";
import { useStudio } from "@/context/AppProviders";
import {
  buildStudioMockupScenes,
  type ViewportPreset,
} from "@/lib/studio-mockup-data";
import type { MockupStudioLiveState } from "./RealFidelityStudioPanels";
import { MockupDawModeBar } from "./MockupDawModeBar";
import { MockupRealPanelBento } from "./MockupRealPanelBento";
import { MockupScoreWorkbench } from "./MockupScoreWorkbench";
import { MockupProgressiveStudio } from "./MockupProgressiveStudio";

type ConceptId =
  | "daw_mode_bar"
  | "real_panel_bento"
  | "score_workbench"
  | "progressive_studio";

interface ConceptMeta {
  id: ConceptId;
  index: string;
  name: string;
  shortName: string;
  tagline: string;
  bestFor: string;
  ergonomics: string;
  responsiveNotes: {
    desktop: string;
    tablet: string;
    phone: string;
  };
}

const CONCEPTS: ConceptMeta[] = [
  {
    id: "daw_mode_bar",
    index: "01",
    name: "DAW Mode-Bar + Persistent Transport",
    shortName: "01. DAW Mode-Bar",
    tagline:
      "Separates 100% of real Studio tools into four focused workspaces (Compose, Produce, Analyze, Review & Export) with an optional pinned score split and a persistent bottom transport bar.",
    bestFor:
      "Structured DAW workflow with zero scrolling past tools you aren't currently using.",
    ergonomics:
      "Switch cleanly between Compose, Produce (Lyria 3 + Audio Mixer), Analyze (Perturbations, Gottman, Topology), and Review while playback and scene controls stay pinned.",
    responsiveNotes: {
      desktop:
        "Focused mode canvas with optional side-by-side Pinned Score Split and persistent transport bar.",
      tablet:
        "Full-width mode workspace with horizontal mode tabs and compact bottom transport strip.",
      phone:
        "Single-column focused mode tabs with zero vertical panel sprawl and thumb-ready transport.",
    },
  },
  {
    id: "real_panel_bento",
    index: "02",
    name: "Draggable Real-Panel Bento Grid",
    shortName: "02. Real-Panel Bento",
    tagline:
      "Wraps every actual full-power Studio panel inside draggable, collapsible, Half/Full resizable cards with Show/Hide visibility filters and one-click Workspace Presets.",
    bestFor:
      "Power users who want to arrange, resize, collapse, filter, and save custom Studio layouts.",
    ergonomics:
      "Drag any real panel (Score, Setup/Cast, Lyria & Mixer, Psychometric Lab, QA/Audit) to reorder, toggle Half/Full width, collapse to hover summaries, or switch presets.",
    responsiveNotes: {
      desktop:
        "12-column draggable Bento grid supporting Half and Full width live Studio panels.",
      tablet:
        "Clean full-width stacked real panels with one-click presets and Up/Down reorder buttons.",
      phone:
        "Collapsible real-panel stack with preset switcher so only the tools you need are open.",
    },
  },
  {
    id: "score_workbench",
    index: "03",
    name: "Score-Centered Workbench & Rails",
    shortName: "03. Score Workbench",
    tagline:
      "Pins the Engraved Conductor Score permanently in the main viewport, flanked by a collapsible Scene & Cast navigator (with hover tooltips) and a dockable Bottom/Right full-power tool drawer.",
    bestFor:
      "Watching the musical score react live while editing libretto, cast, perturbations, or audio mix.",
    ergonomics:
      "Keep the score fixed while docking any full tool (Setup, Lyria & Mixer, Psychometric Lab, QA/Audit) at the bottom or right, or hide rails for pure score reading.",
    responsiveNotes: {
      desktop:
        "3-zone workbench: collapsible left Scene/Cast rail, pinned center Score, Bottom or Right tool dock.",
      tablet:
        "Pinned Score above a collapsible bottom tool drawer with toggleable scene navigator.",
      phone:
        "Scene dropdown + compact Score on top with a tabbed bottom drawer for every real Studio tool.",
    },
  },
  {
    id: "progressive_studio",
    index: "04",
    name: "Progressive Current Studio (Focus Mode)",
    shortName: "04. Progressive Focus",
    tagline:
      "Preserves the familiar current Studio vertical layout with zero learning curve, adding a sticky Jump Ribbon, Focus Mode (1 section open at a time), and drag-to-reorder sections.",
    bestFor:
      "Lowest friction upgrade—keep everything where you expect it, just calmer and cleaner.",
    ergonomics:
      "Toggle Focus Mode so expanding any section automatically collapses the others to clean 1-line status summaries, or drag sections into your preferred order.",
    responsiveNotes: {
      desktop:
        "Familiar full-width Studio sections with sticky Jump Ribbon, Focus Mode, and drag reordering.",
      tablet:
        "Single-column progressive accordions with live collapsed summaries and jump tabs.",
      phone:
        "One open Studio section at a time so phone screens never feel cramped or overwhelmed.",
    },
  },
];

const PREF_STORAGE_KEY = "mpn_studio_preferred_arch_v2";
const PREF_EVENT = "mpn-studio-arch-pref-change";

function subscribePreferredConcept(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener(PREF_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(PREF_EVENT, callback);
  };
}

function getClientPreferredConcept(): ConceptId | null {
  try {
    const saved = window.localStorage.getItem(PREF_STORAGE_KEY);
    if (
      saved === "daw_mode_bar" ||
      saved === "real_panel_bento" ||
      saved === "score_workbench" ||
      saved === "progressive_studio"
    ) {
      return saved;
    }
  } catch {
    // Ignore storage restrictions
  }
  return null;
}

function getServerPreferredConcept(): ConceptId | null {
  return null;
}

function subscribeWindowWidth(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("resize", callback);
  return () => window.removeEventListener("resize", callback);
}

function getClientWindowWidth(): number {
  return typeof window === "undefined" ? 1280 : window.innerWidth;
}

function getServerWindowWidth(): number {
  return 1280;
}

export function StudioMockupsShowcase() {
  const studio = useStudio();
  const [activeConcept, setActiveConcept] = useState<ConceptId>("daw_mode_bar");
  const [viewportPreset, setViewportPreset] = useState<ViewportPreset>("fluid");

  const detectedWidth = useSyncExternalStore(
    subscribeWindowWidth,
    getClientWindowWidth,
    getServerWindowWidth
  );

  const preferredConcept = useSyncExternalStore(
    subscribePreferredConcept,
    getClientPreferredConcept,
    getServerPreferredConcept
  );

  const initialScenes = useMemo(() => {
    const musicKeys = new Set(Object.keys(studio.renderedSuite ?? {}));
    const voiceKeys = new Set(Object.keys(studio.renderedVoiceSuite ?? {}));
    return buildStudioMockupScenes(
      studio.scenes,
      studio.actors,
      musicKeys,
      voiceKeys
    );
  }, [
    studio.scenes,
    studio.actors,
    studio.renderedSuite,
    studio.renderedVoiceSuite,
  ]);

  // Shared interactive prototype state across all 4 mockups (isolated from live cloud session)
  const [scenes, setScenes] = useState(initialScenes);
  const [selectedSceneId, setSelectedSceneId] = useState(
    initialScenes[2]?.id ?? initialScenes[0]?.id ?? ""
  );
  const activeScene =
    scenes.find((s) => s.id === selectedSceneId) ?? scenes[0];

  const [isPlaying, setIsPlaying] = useState(false);
  const [calculusAuthority, setCalculusAuthority] = useState(0.5);
  const [traumaDelta, setTraumaDelta] = useState(0);
  const [entropyDelta, setEntropyDelta] = useState(0);
  const [activePerturbations, setActivePerturbations] = useState<string[]>([]);
  const [lyriaEngine, setLyriaEngine] = useState<
    "lyria-3-pro-preview" | "lyria-3-clip-preview" | "score_exact"
  >("lyria-3-pro-preview");
  const [renderStatusMsg, setRenderStatusMsg] = useState<string | null>(null);
  const [genreStyle, setGenreStyle] = useState(
    activeScene?.styleName || "Symphonic Tragedy"
  );
  const [language, setLanguage] = useState("English (Original)");
  const [keyRoot, setKeyRoot] = useState(activeScene?.keySignature || "D Minor");
  const [timeSig, setTimeSig] = useState(activeScene?.timeSignature || "4/4");
  const [scriptDraft, setScriptDraft] = useState(
    activeScene?.excerpt ||
      "Is this a dagger which I see before me, the handle toward my hand?"
  );
  const [continuityGamma, setContinuityGamma] = useState(0.72);

  const handleSelectScene = (id: string) => {
    setSelectedSceneId(id);
    const next = scenes.find((s) => s.id === id);
    if (next) {
      setGenreStyle(next.styleName);
      setKeyRoot(next.keySignature);
      setTimeSig(next.timeSignature);
      setScriptDraft(next.excerpt);
      setRenderStatusMsg(null);
    }
  };

  const handleTriggerRender = (
    mode: "music_and_voices" | "music_only" | "voices_only"
  ) => {
    const label =
      mode === "music_and_voices"
        ? "Lyria 3 + Multi-Voice Suite"
        : mode === "music_only"
        ? `Lyria 3 (${lyriaEngine})`
        : "Dramatic Voices";
    setRenderStatusMsg(
      `${label} queued for "${activeScene.title}" — saved to Studio cache & server archive (preview simulation).`
    );
    setScenes((prev) =>
      prev.map((sc) =>
        sc.id === activeScene.id
          ? {
              ...sc,
              hasLyriaAudio:
                mode === "voices_only" ? sc.hasLyriaAudio : true,
              hasVoices: mode === "music_only" ? sc.hasVoices : true,
            }
          : sc
      )
    );
  };

  const liveMockupState: MockupStudioLiveState = {
    scenes,
    activeScene,
    onSelectScene: handleSelectScene,
    isPlaying,
    onTogglePlay: () => setIsPlaying((p) => !p),
    calculusAuthority,
    onCalculusAuthorityChange: setCalculusAuthority,
    traumaDelta,
    entropyDelta,
    onInjectPerturbation: (dT, dE, label) => {
      setTraumaDelta((v) => Number((v + dT).toFixed(2)));
      setEntropyDelta((v) => Number((v + dE).toFixed(2)));
      setActivePerturbations((prev) => [...prev, label]);
    },
    onResetPerturbations: () => {
      setTraumaDelta(0);
      setEntropyDelta(0);
      setActivePerturbations([]);
    },
    activePerturbations,
    lyriaEngine,
    onLyriaEngineChange: setLyriaEngine,
    renderStatusMsg,
    onTriggerRender: handleTriggerRender,
    genreStyle,
    onGenreStyleChange: setGenreStyle,
    language,
    onLanguageChange: setLanguage,
    keyRoot,
    onKeyRootChange: setKeyRoot,
    timeSig,
    onTimeSigChange: setTimeSig,
    scriptDraft,
    onScriptDraftChange: setScriptDraft,
    continuityGamma,
    onContinuityGammaChange: setContinuityGamma,
  };

  const selectPreferred = (id: ConceptId) => {
    setActiveConcept(id);
    try {
      window.localStorage.setItem(PREF_STORAGE_KEY, id);
      window.dispatchEvent(new Event(PREF_EVENT));
    } catch {
      // Ignore storage restrictions
    }
  };

  const effectiveViewport: ViewportPreset = useMemo(() => {
    if (viewportPreset !== "fluid") return viewportPreset;
    if (detectedWidth < 640) return "phone";
    if (detectedWidth < 1024) return "tablet";
    return "desktop";
  }, [viewportPreset, detectedWidth]);

  const currentMeta =
    CONCEPTS.find((c) => c.id === activeConcept) ?? CONCEPTS[0];

  const playTitle = studio.title || "Macbeth — Conservatory Studio";

  const frameWidthClass =
    viewportPreset === "phone"
      ? "mx-auto w-full max-w-[390px]"
      : viewportPreset === "tablet"
      ? "mx-auto w-full max-w-[780px]"
      : viewportPreset === "desktop"
      ? "mx-auto w-full max-w-[1280px]"
      : "w-full";

  const viewportCaption =
    effectiveViewport === "phone"
      ? currentMeta.responsiveNotes.phone
      : effectiveViewport === "tablet"
      ? currentMeta.responsiveNotes.tablet
      : currentMeta.responsiveNotes.desktop;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <header className="flex flex-col gap-4 border-b border-[var(--ui-border)] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <div className="font-mono-tabular text-xs text-[var(--ui-ink-muted)]">
            Studio Architecture Review · 4 Full-Functionality Concepts
          </div>
          <h1 className="font-display mt-1 text-balance text-3xl font-semibold tracking-tight text-[var(--ui-ink)] sm:text-4xl">
            Zero-Feature-Loss Studio Redesigns
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--ui-ink-secondary)]">
            Every mockup below keeps 100% of the real Studio tools—Setup & Cast,
            Script Editor, Lyria 3 & Voices, Multi-Track Audio Mixer, Engraved
            Score with Calculus Authority κ, Live Perturbation Podium, Gottman
            Dyad, Dialectic Topology, Practicum, QA Jury, Continuity, and Audit
            Log—organized four different ways across Phone, Tablet, and Desktop.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Link
            href="/studio"
            className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3.5 text-xs font-medium text-[var(--ui-ink)] transition-colors hover:border-[var(--ui-accent)]"
          >
            <span>Open Live Studio</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      {/* Concept Switcher + Responsive Viewport Simulator Bar */}
      <section
        aria-label="Mockup and viewport controls"
        className="flex flex-col gap-3 rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4 xl:flex-row xl:items-center xl:justify-between"
      >
        {/* 4 Concept Tabs */}
        <div
          role="tablist"
          aria-label="Studio architecture concepts"
          className="flex flex-wrap items-center gap-1.5"
        >
          {CONCEPTS.map((concept) => {
            const active = activeConcept === concept.id;
            const isPreferred = preferredConcept === concept.id;
            return (
              <button
                key={concept.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveConcept(concept.id)}
                className={`inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-md border px-3.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                    : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-secondary)] hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-ink)]"
                }`}
              >
                <span>{concept.shortName}</span>
                {isPreferred && (
                  <Check
                    className="h-3.5 w-3.5 shrink-0"
                    aria-label="Preferred direction"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Viewport Simulator Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[var(--ui-ink-muted)]">
            Preview Size:
          </span>
          <div
            role="group"
            aria-label="Responsive viewport preview"
            className="inline-flex items-center rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] p-0.5"
          >
            {(
              [
                {
                  id: "fluid",
                  label: "Auto",
                  icon: <Maximize2 className="h-3.5 w-3.5" />,
                },
                {
                  id: "desktop",
                  label: "Desktop",
                  icon: <Monitor className="h-3.5 w-3.5" />,
                },
                {
                  id: "tablet",
                  label: "Tablet",
                  icon: <Tablet className="h-3.5 w-3.5" />,
                },
                {
                  id: "phone",
                  label: "Phone",
                  icon: <Smartphone className="h-3.5 w-3.5" />,
                },
              ] as const
            ).map((vp) => {
              const active = viewportPreset === vp.id;
              return (
                <button
                  key={vp.id}
                  type="button"
                  onClick={() => setViewportPreset(vp.id)}
                  className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded px-2.5 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[var(--ui-surface)] text-[var(--ui-ink)] shadow-xs"
                      : "text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
                  }`}
                >
                  {vp.icon}
                  <span>{vp.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Active Concept Brief + Responsive Behavior Note */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-3xl">
          <h2 className="font-display text-2xl font-semibold text-[var(--ui-ink)]">
            {currentMeta.index}. {currentMeta.name}
          </h2>
          <p className="mt-1 text-sm text-[var(--ui-ink-secondary)]">
            {currentMeta.tagline}
          </p>
          <p className="font-mono-tabular mt-1.5 text-xs text-[var(--ui-ink-muted)]">
            Active breakpoint ({effectiveViewport}
            {viewportPreset === "fluid" ? ` · ${detectedWidth}px` : ""}):{" "}
            {viewportCaption}
          </p>
        </div>

        <button
          type="button"
          onClick={() => selectPreferred(currentMeta.id)}
          className={`inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-4 text-xs font-semibold transition-colors ${
            preferredConcept === currentMeta.id
              ? "border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent)]"
              : "border-[var(--ui-border-strong)] bg-[var(--ui-surface)] text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
          }`}
        >
          {preferredConcept === currentMeta.id ? (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>Marked as Preferred</span>
            </>
          ) : (
            <span>Mark Concept {currentMeta.index} as Preferred</span>
          )}
        </button>
      </div>

      {/* Interactive Responsive Preview Frame */}
      <div className="rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)]/55 p-3 sm:p-5">
        <div className={`${frameWidthClass} transition-all duration-200`}>
          {viewportPreset !== "fluid" && (
            <div className="mb-2 flex items-center justify-between font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
              <span>
                Simulated {viewportPreset} frame (
                {viewportPreset === "phone"
                  ? "390px"
                  : viewportPreset === "tablet"
                  ? "780px"
                  : "1280px"}
                )
              </span>
              <span>Interactive prototype · Actual app untouched</span>
            </div>
          )}

          {activeConcept === "daw_mode_bar" && (
            <MockupDawModeBar
              playTitle={playTitle}
              state={liveMockupState}
              viewport={effectiveViewport}
            />
          )}

          {activeConcept === "real_panel_bento" && (
            <MockupRealPanelBento
              playTitle={playTitle}
              state={liveMockupState}
              viewport={effectiveViewport}
            />
          )}

          {activeConcept === "score_workbench" && (
            <MockupScoreWorkbench
              playTitle={playTitle}
              state={liveMockupState}
              viewport={effectiveViewport}
            />
          )}

          {activeConcept === "progressive_studio" && (
            <MockupProgressiveStudio
              playTitle={playTitle}
              state={liveMockupState}
              viewport={effectiveViewport}
            />
          )}
        </div>
      </div>

      {/* Side-by-Side Comparison Matrix */}
      <section aria-labelledby="compare-heading" className="pt-2">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="compare-heading"
            className="font-display text-2xl font-semibold text-[var(--ui-ink)]"
          >
            Compare All Four Studio Architectures
          </h2>
          {preferredConcept && (
            <span className="font-mono-tabular text-xs text-[var(--ui-accent)]">
              Selected preference:{" "}
              {CONCEPTS.find((c) => c.id === preferredConcept)?.name}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {CONCEPTS.map((c) => {
            const isViewing = activeConcept === c.id;
            const isPreferred = preferredConcept === c.id;

            return (
              <div
                key={c.id}
                className={`flex flex-col justify-between rounded-[var(--ui-radius-card)] border bg-[var(--ui-surface)] p-5 transition-colors ${
                  isPreferred || isViewing
                    ? "border-[var(--ui-accent)]"
                    : "border-[var(--ui-border)]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 font-mono-tabular text-xs text-[var(--ui-ink-muted)]">
                    <span>Concept {c.index}</span>
                    {isPreferred && (
                      <span className="font-semibold text-[var(--ui-accent)]">
                        Preferred
                      </span>
                    )}
                  </div>
                  <h3 className="font-display mt-1 text-xl font-semibold text-[var(--ui-ink)]">
                    {c.name}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
                    {c.bestFor}
                  </p>

                  <dl className="mt-4 space-y-3 border-t border-[var(--ui-border)] pt-3 text-xs">
                    <div>
                      <dt className="font-medium text-[var(--ui-ink)]">
                        How It Keeps Full Power
                      </dt>
                      <dd className="mt-0.5 leading-relaxed text-[var(--ui-ink-secondary)]">
                        {c.ergonomics}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-medium text-[var(--ui-ink)]">
                        Phone & Tablet Behavior
                      </dt>
                      <dd className="mt-0.5 leading-relaxed text-[var(--ui-ink-secondary)]">
                        {c.responsiveNotes.phone}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-5 flex items-center gap-2 border-t border-[var(--ui-border)] pt-4">
                  <button
                    type="button"
                    onClick={() => setActiveConcept(c.id)}
                    className={`h-9 flex-1 whitespace-nowrap rounded-md border px-3 text-xs font-medium transition-colors ${
                      isViewing
                        ? "border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent)]"
                        : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink)] hover:border-[var(--ui-border-strong)]"
                    }`}
                  >
                    {isViewing ? "Previewing" : "Preview"}
                  </button>
                  <button
                    type="button"
                    onClick={() => selectPreferred(c.id)}
                    className={`h-9 whitespace-nowrap rounded-md px-3 text-xs font-semibold transition-colors ${
                      isPreferred
                        ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                        : "border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                    }`}
                  >
                    {isPreferred ? "Preferred" : "Prefer"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
