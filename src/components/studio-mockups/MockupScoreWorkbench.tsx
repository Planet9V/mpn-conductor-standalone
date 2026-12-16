"use client";

import React, { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  PanelBottom,
  PanelLeft,
  PanelRight,
  Search,
} from "lucide-react";
import {
  filterAndSortScenes,
  type RegisterFilter,
  type SortField,
  type ViewportPreset,
} from "@/lib/studio-mockup-data";
import { SceneHoverPopover } from "./MockupSharedControls";
import {
  PanelConductorScore,
  PanelProductionMixer,
  PanelPsychometricLab,
  PanelReviewExport,
  PanelSetupCast,
  type MockupStudioLiveState,
} from "./RealFidelityStudioPanels";

type DockToolId = "setup" | "production" | "psych" | "review";

export function MockupScoreWorkbench(props: {
  playTitle: string;
  state: MockupStudioLiveState;
  viewport: ViewportPreset;
}) {
  const { playTitle, state, viewport } = props;
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);
  const [dockPosition, setDockPosition] = useState<"bottom" | "right">("bottom");
  const [activeTool, setActiveTool] = useState<DockToolId>("production");
  const [navTab, setNavTab] = useState<"scenes" | "cast">("scenes");
  const [query, setQuery] = useState("");
  const [registerFilter, setRegisterFilter] = useState<RegisterFilter>("all");
  const [sortField, setSortField] = useState<SortField>("order");

  const isPhone = viewport === "phone";
  const isTablet = viewport === "tablet";
  const showSidebar = sidebarOpen && !isPhone;
  const effectiveDockPos = isPhone || isTablet ? "bottom" : dockPosition;

  const filteredScenes = useMemo(
    () =>
      filterAndSortScenes(
        state.scenes,
        query,
        registerFilter,
        "all",
        sortField
      ),
    [state.scenes, query, registerFilter, sortField]
  );

  const tools: Array<{ id: DockToolId; label: string }> = [
    { id: "setup", label: "Setup & Script" },
    { id: "production", label: "Lyria 3 & Mixer" },
    { id: "psych", label: "Psychometric Lab" },
    { id: "review", label: "QA, Continuity & Audit" },
  ];

  return (
    <div className="flex flex-col overflow-hidden rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-bg)]">
      {/* Workbench Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--ui-border)] bg-[var(--ui-surface)] px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          {!isPhone && (
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              title="Toggle Scene & Cast Sidebar"
              aria-label="Toggle left navigator sidebar"
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded border transition-colors ${
                sidebarOpen
                  ? "border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent)]"
                  : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-secondary)]"
              }`}
            >
              <PanelLeft className="h-4 w-4" />
            </button>
          )}
          <div className="min-w-0">
            <div className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
              Score-Centered Workbench · {state.activeScene.act},{" "}
              {state.activeScene.sceneNumber}
            </div>
            <h3 className="font-display truncate text-lg font-semibold text-[var(--ui-ink)]">
              {playTitle}
            </h3>
          </div>
        </div>

        {/* Dock Position & Collapse Controls */}
        <div className="flex shrink-0 items-center gap-1.5">
          {!isPhone && !isTablet && (
            <div className="inline-flex rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-0.5">
              <button
                type="button"
                onClick={() => {
                  setDockPosition("bottom");
                  setDockOpen(true);
                }}
                aria-label="Dock tool drawer at bottom"
                className={`inline-flex h-7 items-center gap-1 rounded px-2 text-xs font-medium ${
                  dockPosition === "bottom" && dockOpen
                    ? "bg-[var(--ui-surface)] text-[var(--ui-ink)] shadow-xs"
                    : "text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
                }`}
              >
                <PanelBottom className="h-3.5 w-3.5" />
                <span>Bottom</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDockPosition("right");
                  setDockOpen(true);
                }}
                aria-label="Dock tool drawer on right"
                className={`inline-flex h-7 items-center gap-1 rounded px-2 text-xs font-medium ${
                  dockPosition === "right" && dockOpen
                    ? "bg-[var(--ui-surface)] text-[var(--ui-ink)] shadow-xs"
                    : "text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
                }`}
              >
                <PanelRight className="h-3.5 w-3.5" />
                <span>Right</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 text-xs font-medium text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
          >
            {dockOpen ? (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                <span>Hide Tools</span>
              </>
            ) : (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span>Open Tools</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Workbench Shell: Collapsible Left Rail + Center Pinned Score + Dockable Tool Drawer */}
      <div
        className={`grid ${
          showSidebar ? "grid-cols-1 lg:grid-cols-12" : "grid-cols-1"
        }`}
      >
        {/* Left Collapsible Scene & Cast Navigator */}
        {showSidebar && (
          <aside className="border-b border-[var(--ui-border)] bg-[var(--ui-surface)] p-3 lg:col-span-3 lg:border-b-0 lg:border-r">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <div className="inline-flex rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setNavTab("scenes")}
                  className={`rounded px-2.5 py-1 font-medium ${
                    navTab === "scenes"
                      ? "bg-[var(--ui-surface)] text-[var(--ui-ink)] shadow-xs"
                      : "text-[var(--ui-ink-muted)]"
                  }`}
                >
                  Scenes ({state.scenes.length})
                </button>
                <button
                  type="button"
                  onClick={() => setNavTab("cast")}
                  className={`rounded px-2.5 py-1 font-medium ${
                    navTab === "cast"
                      ? "bg-[var(--ui-surface)] text-[var(--ui-ink)] shadow-xs"
                      : "text-[var(--ui-ink-muted)]"
                  }`}
                >
                  Cast ({state.activeScene.cast.length})
                </button>
              </div>
            </div>

            {navTab === "scenes" ? (
              <div className="space-y-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ui-ink-muted)]" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Find scene..."
                    aria-label="Find scene in navigator"
                    className="h-8 w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] pl-8 pr-2 text-xs text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
                  />
                </div>

                <div className="flex gap-1.5">
                  <select
                    aria-label="Filter register"
                    value={registerFilter}
                    onChange={(e) =>
                      setRegisterFilter(e.target.value as RegisterFilter)
                    }
                    className="h-7 flex-1 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-1.5 text-[11px] text-[var(--ui-ink)]"
                  >
                    <option value="all">All Registers</option>
                    <option value="Real">Real</option>
                    <option value="Symbolic">Symbolic</option>
                    <option value="Imaginary">Imaginary</option>
                  </select>
                  <select
                    aria-label="Sort scenes"
                    value={sortField}
                    onChange={(e) => setSortField(e.target.value as SortField)}
                    className="h-7 flex-1 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-1.5 text-[11px] text-[var(--ui-ink)]"
                  >
                    <option value="order">Order</option>
                    <option value="trauma">Trauma</option>
                    <option value="tempo">Tempo</option>
                  </select>
                </div>

                <div className="space-y-1.5 pt-1">
                  {filteredScenes.map((sc) => {
                    const active = sc.id === state.activeScene.id;
                    return (
                      <div key={sc.id} className="group/card relative">
                        <button
                          type="button"
                          onClick={() => state.onSelectScene(sc.id)}
                          className={`block w-full rounded-md border px-2.5 py-2 text-left transition-colors ${
                            active
                              ? "border-[var(--ui-accent)] bg-[var(--ui-accent-soft)]"
                              : "border-transparent bg-[var(--ui-bg)]/60 hover:border-[var(--ui-border)]"
                          }`}
                        >
                          <div className="truncate text-xs font-semibold text-[var(--ui-ink)]">
                            {sc.title}
                          </div>
                          <div className="font-mono-tabular mt-0.5 text-[10px] text-[var(--ui-ink-muted)]">
                            {sc.act} {sc.sceneNumber} · T {sc.trauma.toFixed(2)}{" "}
                            · {sc.hasLyriaAudio ? "Lyria" : "Draft"}
                          </div>
                        </button>
                        <SceneHoverPopover
                          scene={sc}
                          onSelect={() => state.onSelectScene(sc.id)}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="divide-y divide-[var(--ui-border)] text-xs">
                {state.activeScene.cast.map((actor) => (
                  <div key={actor.name} className="py-2">
                    <div className="font-semibold text-[var(--ui-ink)]">
                      {actor.name}
                    </div>
                    <div className="font-mono-tabular mt-0.5 text-[11px] text-[var(--ui-ink-secondary)]">
                      {actor.instrument} · Voice {actor.voice}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </aside>
        )}

        {/* Center Main Stage + Dockable Full Tool Drawer */}
        <div
          className={`${showSidebar ? "lg:col-span-9" : ""} ${
            effectiveDockPos === "right" && dockOpen
              ? "grid grid-cols-1 lg:grid-cols-12"
              : "flex flex-col"
          }`}
        >
          {/* Pinned Engraved Score Stage */}
          <div
            className={`p-4 ${
              effectiveDockPos === "right" && dockOpen ? "lg:col-span-6" : ""
            }`}
          >
            {isPhone && (
              <div className="mb-3">
                <select
                  aria-label="Select scene"
                  value={state.activeScene.id}
                  onChange={(e) => state.onSelectScene(e.target.value)}
                  className="h-9 w-full rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 text-xs font-medium text-[var(--ui-ink)]"
                >
                  {state.scenes.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {sc.act} {sc.sceneNumber} — {sc.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4">
              <PanelConductorScore
                state={state}
                viewport={viewport}
                compact={effectiveDockPos === "right" && dockOpen}
              />
            </div>
          </div>

          {/* Resizable / Dockable Full-Power Tool Drawer */}
          {dockOpen && (
            <section
              aria-label="Workbench active tool drawer"
              className={`border-[var(--ui-border)] bg-[var(--ui-surface)] ${
                effectiveDockPos === "right"
                  ? "border-t lg:col-span-6 lg:border-l lg:border-t-0"
                  : "border-t"
              }`}
            >
              <div className="touch-scroll-x flex items-center gap-1 overflow-x-auto border-b border-[var(--ui-border)] px-3 py-2">
                {tools.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => setActiveTool(tool.id)}
                    className={`shrink-0 whitespace-nowrap rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                      activeTool === tool.id
                        ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                        : "text-[var(--ui-ink-secondary)] hover:bg-[var(--ui-surface-subtle)] hover:text-[var(--ui-ink)]"
                    }`}
                  >
                    {tool.label}
                  </button>
                ))}
              </div>

              <div className="p-4">
                {activeTool === "setup" && (
                  <PanelSetupCast
                    state={state}
                    viewport={viewport}
                    compact={effectiveDockPos === "right"}
                  />
                )}
                {activeTool === "production" && (
                  <PanelProductionMixer
                    state={state}
                    viewport={viewport}
                    compact={effectiveDockPos === "right"}
                  />
                )}
                {activeTool === "psych" && (
                  <PanelPsychometricLab state={state} viewport={viewport} />
                )}
                {activeTool === "review" && (
                  <PanelReviewExport state={state} viewport={viewport} />
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
