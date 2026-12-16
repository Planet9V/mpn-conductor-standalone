"use client";

import React, { useState } from "react";
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Film,
  Landmark,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
  Trash2,
  Video,
  Volume2,
  Image as ImageIcon,
} from "lucide-react";
import {
  CAMERA_CHOREOGRAPHIES,
  CINEMA_VENUES,
  DEFAULT_DIRECTOR_CONFIG,
  HOUSE_DIRECTOR_PRESETS,
  LOOK_PRESETS,
  SCULPTURE_MATERIALS,
  SHOT_TRANSITIONS,
  type CinemaDirectorConfig,
  type ExportResolutionId,
} from "@/lib/cinema-director-types";
import type { SavedCinemaPreset } from "@/lib/firestore-service";

type DirectorTabId =
  | "venue"
  | "sculpture"
  | "camera"
  | "look"
  | "framing"
  | "audio";

interface CinemaDirectorDockProps {
  config: CinemaDirectorConfig;
  onChange: (next: CinemaDirectorConfig) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  activePresetId: string;
  activePresetName: string;
  cloudPresets: SavedCinemaPreset[];
  isSignedIn: boolean;
  presetBusy: boolean;
  onSelectHousePreset: (presetId: string) => void;
  onSelectCloudPreset: (preset: SavedCinemaPreset) => void;
  onSaveCloudPreset: (name: string, overwriteId?: string) => Promise<void>;
  onDeleteCloudPreset: (presetId: string) => Promise<void>;
  hasAiPlate: boolean;
  hasAiCinema: boolean;
  aiPlateLoading: boolean;
  aiCinemaLoading: boolean;
  onGenerateAiPlate: () => void;
  onGenerateAiCinema: () => void;
  exportResolution: ExportResolutionId;
  onExportResolutionChange: (res: ExportResolutionId) => void;
  audioSyncOffsetMs: number;
  onAudioSyncOffsetChange: (ms: number) => void;
  liveVoiceLevel: number;
  liveOrchestraLevel: number;
}

const TABS: Array<{
  id: DirectorTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "venue", label: "Venue", icon: Landmark },
  { id: "sculpture", label: "Sculpture", icon: Sparkles },
  { id: "camera", label: "Camera", icon: Camera },
  { id: "look", label: "Look & Grade", icon: Palette },
  { id: "framing", label: "Framing", icon: Film },
  { id: "audio", label: "Audio Sync", icon: Volume2 },
];

function DirectorSlider({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block space-y-1.5">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-zinc-300 font-medium">{label}</span>
        <span className="font-mono text-[10px] text-amber-300/90">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-2.5 sm:h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-400 touch-pan-x"
      />
    </label>
  );
}

export function CinemaDirectorDock({
  config,
  onChange,
  collapsed,
  onToggleCollapse,
  activePresetId,
  activePresetName,
  cloudPresets,
  isSignedIn,
  presetBusy,
  onSelectHousePreset,
  onSelectCloudPreset,
  onSaveCloudPreset,
  onDeleteCloudPreset,
  hasAiPlate,
  hasAiCinema,
  aiPlateLoading,
  aiCinemaLoading,
  onGenerateAiPlate,
  onGenerateAiCinema,
  exportResolution,
  onExportResolutionChange,
  audioSyncOffsetMs,
  onAudioSyncOffsetChange,
  liveVoiceLevel,
  liveOrchestraLevel,
}: CinemaDirectorDockProps) {
  const [activeTab, setActiveTab] = useState<DirectorTabId>("venue");
  const [savingNew, setSavingNew] = useState(false);
  const [newPresetName, setNewPresetName] = useState("");

  const patch = (partial: Partial<CinemaDirectorConfig>) => {
    onChange({ ...config, ...partial });
  };

  const activeCloudPreset = cloudPresets.find((p) => p.id === activePresetId) || null;

  const handleConfirmSaveNew = async () => {
    const clean = newPresetName.trim();
    if (!clean) return;
    await onSaveCloudPreset(clean);
    setNewPresetName("");
    setSavingNew(false);
  };

  return (
    <div className="border-t border-zinc-800/90 bg-[#0a0b0f] text-zinc-100">
      {/* Top Bar: Collapse Toggle + 6 Tabs + Preset Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-zinc-800/70">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-amber-300 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 transition-colors shrink-0"
            title="Toggle Director Console (Shortcut: H)"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Director</span>
            {collapsed ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          {!collapsed && (
            <div className="touch-scroll-x flex items-center gap-1 ml-1 overflow-x-auto pb-0.5 max-w-full">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex min-h-[38px] sm:min-h-0 items-center gap-1.5 px-3 sm:px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? "bg-amber-500/20 text-amber-200 border border-amber-400/40"
                        : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 border border-transparent"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Preset Switcher & Cloud Save */}
        <div className="flex items-center gap-2 flex-wrap">
          <select
            aria-label="Director Preset"
            value={activePresetId}
            onChange={(e) => {
              const val = e.target.value;
              const cloudMatch = cloudPresets.find((p) => p.id === val);
              if (cloudMatch) {
                onSelectCloudPreset(cloudMatch);
              } else {
                onSelectHousePreset(val);
              }
            }}
            className="h-8 px-2.5 rounded-md bg-zinc-900 border border-zinc-700/80 text-xs text-zinc-200 focus:outline-none focus:border-amber-400/60"
          >
            <optgroup label="House Director Presets">
              {HOUSE_DIRECTOR_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </optgroup>
            {cloudPresets.length > 0 && (
              <optgroup label="Your Cloud Presets">
                {cloudPresets.map((p) => (
                  <option key={p.id} value={p.id}>
                    ★ {p.name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>

          {isSignedIn ? (
            savingNew ? (
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={newPresetName}
                  onChange={(e) => setNewPresetName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void handleConfirmSaveNew();
                    if (e.key === "Escape") setSavingNew(false);
                  }}
                  placeholder="Preset name..."
                  maxLength={64}
                  autoFocus
                  className="h-8 w-36 px-2 rounded-md bg-zinc-950 border border-amber-400/50 text-xs text-zinc-100 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={presetBusy || !newPresetName.trim()}
                  onClick={() => void handleConfirmSaveNew()}
                  className="h-8 px-2.5 rounded-md bg-amber-500 text-zinc-950 text-xs font-semibold hover:bg-amber-400 disabled:opacity-50"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setSavingNew(false)}
                  className="h-8 px-2 rounded-md bg-zinc-800 text-zinc-300 text-xs hover:bg-zinc-700"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1">
                {activeCloudPreset && (
                  <button
                    type="button"
                    disabled={presetBusy}
                    onClick={() =>
                      void onSaveCloudPreset(
                        activeCloudPreset.name,
                        activeCloudPreset.id
                      )
                    }
                    className="h-8 px-2.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs text-amber-300 flex items-center gap-1 disabled:opacity-50"
                    title={`Update "${activeCloudPreset.name}" in cloud`}
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Update</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={presetBusy}
                  onClick={() => {
                    setNewPresetName(`${activePresetName} Cut`);
                    setSavingNew(true);
                  }}
                  className="h-8 px-2.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs text-zinc-200 flex items-center gap-1 disabled:opacity-50"
                  title="Save current Director settings as a cloud preset"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Save Preset</span>
                </button>
                {activeCloudPreset && (
                  <button
                    type="button"
                    disabled={presetBusy}
                    onClick={() => void onDeleteCloudPreset(activeCloudPreset.id)}
                    className="h-8 w-8 rounded-md bg-zinc-900 hover:bg-red-950/60 border border-zinc-700 hover:border-red-500/50 text-zinc-400 hover:text-red-300 flex items-center justify-center disabled:opacity-50"
                    title={`Delete "${activeCloudPreset.name}"`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )
          ) : (
            <span className="text-[11px] text-zinc-500 px-2">
              Sign in to sync presets
            </span>
          )}

          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_DIRECTOR_CONFIG })}
            className="h-8 px-2 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-200 text-xs flex items-center gap-1"
            title="Reset all Director dials to gallery default"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Collapsible Body */}
      {!collapsed && (
        <div className="px-4 py-3.5 max-h-[260px] overflow-y-auto">
          {/* TAB 1: VENUE & BACKDROP */}
          {activeTab === "venue" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7">
                <div className="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold mb-2">
                  Architectural Performance Venue
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {CINEMA_VENUES.map((v) => {
                    const selected = config.venueId === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() =>
                          patch({
                            venueId: v.id,
                            lookPreset: v.defaultLook,
                          })
                        }
                        className={`text-left p-2.5 rounded-lg border transition-all ${
                          selected
                            ? "border-amber-400/70 bg-amber-500/10"
                            : "border-zinc-800 bg-zinc-900/70 hover:border-zinc-700"
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className="w-3 h-3 rounded-sm border border-white/20 shrink-0"
                            style={{
                              background: `linear-gradient(135deg, ${v.swatchBg} 50%, ${v.swatchAccent} 50%)`,
                            }}
                          />
                          <span className="text-xs font-semibold text-zinc-100 truncate">
                            {v.shortLabel}
                          </span>
                        </div>
                        <p className="text-[10px] leading-snug text-zinc-400 line-clamp-2">
                          {v.atmosphere}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-3 border-t lg:border-t-0 lg:border-l border-zinc-800/80 pt-3 lg:pt-0 lg:pl-4">
                <div className="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold">
                  Backdrop Layer (3D Audio Overlay Always Active)
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: "venue_3d", label: "Pure 3D Venue" },
                      { id: "ai_plate_blend", label: "3D + AI Plate" },
                      { id: "ai_cinema_blend", label: "3D + AI Cinema" },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => patch({ backdropMode: mode.id })}
                      className={`px-2 py-1.5 rounded-md text-[11px] font-medium border transition-colors ${
                        config.backdropMode === mode.id
                          ? "bg-amber-500/20 border-amber-400/60 text-amber-200"
                          : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>

                {config.backdropMode !== "venue_3d" && (
                  <DirectorSlider
                    label="AI Cyclorama Blend"
                    value={config.aiBackdropOpacity}
                    min={0.15}
                    max={0.95}
                    step={0.05}
                    display={`${Math.round(config.aiBackdropOpacity * 100)}%`}
                    onChange={(v) => patch({ aiBackdropOpacity: v })}
                  />
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={aiPlateLoading}
                    onClick={onGenerateAiPlate}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 disabled:opacity-50"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-amber-300" />
                    <span>
                      {aiPlateLoading
                        ? "Rendering Plate..."
                        : hasAiPlate
                          ? "Regenerate Venue Plate"
                          : "Generate AI Venue Plate"}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={aiCinemaLoading}
                    onClick={onGenerateAiCinema}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 disabled:opacity-50"
                  >
                    <Video className="w-3.5 h-3.5 text-amber-300" />
                    <span>
                      {aiCinemaLoading
                        ? "Rendering Cinema..."
                        : hasAiCinema
                          ? "Regenerate AI Cinema"
                          : "Generate AI Cinema Clip"}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SCULPTURE */}
          {activeTab === "sculpture" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7">
                <div className="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold mb-2">
                  Kinetic Sculpture Finish
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SCULPTURE_MATERIALS.map((m) => {
                    const selected = config.materialPreset === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => patch({ materialPreset: m.id })}
                        className={`text-left p-2.5 rounded-lg border transition-all ${
                          selected
                            ? "border-amber-400/70 bg-amber-500/10"
                            : "border-zinc-800 bg-zinc-900/70 hover:border-zinc-700"
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-white/25 shrink-0"
                            style={{
                              background: `linear-gradient(135deg, ${m.swatchPrimary} 45%, ${m.swatchSecondary} 55%)`,
                            }}
                          />
                          <span className="text-xs font-semibold text-zinc-100">
                            {m.label}
                          </span>
                        </div>
                        <p className="text-[10px] text-zinc-400 leading-snug">
                          {m.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-3 border-t lg:border-t-0 lg:border-l border-zinc-800/80 pt-3 lg:pt-0 lg:pl-4">
                <DirectorSlider
                  label="Sculpture Scale"
                  value={config.sculptureScale}
                  min={0.65}
                  max={1.45}
                  step={0.05}
                  display={`${Math.round(config.sculptureScale * 100)}%`}
                  onChange={(v) => patch({ sculptureScale: v })}
                />
                <DirectorSlider
                  label="Thom Fold Complexity"
                  value={config.foldComplexity}
                  min={0.5}
                  max={2.0}
                  step={0.05}
                  display={`${config.foldComplexity.toFixed(2)}×`}
                  onChange={(v) => patch({ foldComplexity: v })}
                />
                <DirectorSlider
                  label="3D Luminous Wave Overlay"
                  value={config.overlayFilamentIntensity}
                  min={0.4}
                  max={2.2}
                  step={0.05}
                  display={`${Math.round(config.overlayFilamentIntensity * 100)}%`}
                  onChange={(v) => patch({ overlayFilamentIntensity: v })}
                />
              </div>
            </div>
          )}

          {/* TAB 3: CAMERA */}
          {activeTab === "camera" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7">
                <div className="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold mb-2">
                  Camera Choreography (Drag Stage Anytime to Orbit)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CAMERA_CHOREOGRAPHIES.map((c) => {
                    const selected = config.cameraMode === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => patch({ cameraMode: c.id })}
                        className={`text-left p-2.5 rounded-lg border transition-all ${
                          selected
                            ? "border-amber-400/70 bg-amber-500/10"
                            : "border-zinc-800 bg-zinc-900/70 hover:border-zinc-700"
                        }`}
                      >
                        <div className="text-xs font-semibold text-zinc-100 mb-0.5">
                          {c.label}
                        </div>
                        <p className="text-[10px] text-zinc-400 leading-snug">
                          {c.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-3 border-t lg:border-t-0 lg:border-l border-zinc-800/80 pt-3 lg:pt-0 lg:pl-4">
                <DirectorSlider
                  label="Camera Speed"
                  value={config.cameraSpeed}
                  min={0.2}
                  max={2.4}
                  step={0.1}
                  display={`${config.cameraSpeed.toFixed(1)}×`}
                  onChange={(v) => patch({ cameraSpeed: v })}
                />
                <DirectorSlider
                  label="Anamorphic Lens FOV"
                  value={config.fov}
                  min={30}
                  max={62}
                  step={1}
                  display={`${Math.round(config.fov)}°`}
                  onChange={(v) => patch({ fov: v })}
                />
                <div>
                  <div className="text-[11px] text-zinc-300 font-medium mb-1.5">
                    Shot Transition Style
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {SHOT_TRANSITIONS.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => patch({ shotTransitionStyle: st.id })}
                        className={`px-2 py-1.5 rounded-md text-[11px] border transition-colors ${
                          config.shotTransitionStyle === st.id
                            ? "bg-amber-500/20 border-amber-400/60 text-amber-200"
                            : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: LOOK & GRADE */}
          {activeTab === "look" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-6">
                <div className="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold mb-2">
                  Curated Film Look & Lighting LUT
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {LOOK_PRESETS.map((look) => {
                    const selected = config.lookPreset === look.id;
                    return (
                      <button
                        key={look.id}
                        type="button"
                        onClick={() =>
                          patch({
                            lookPreset: look.id,
                            bloomStrength: look.bloomDefault,
                            filmGrain: look.grainDefault,
                            vignette: look.vignetteDefault,
                            exposure: look.exposureDefault,
                          })
                        }
                        className={`text-left p-2 rounded-lg border transition-all ${
                          selected
                            ? "border-amber-400/70 bg-amber-500/10"
                            : "border-zinc-800 bg-zinc-900/70 hover:border-zinc-700"
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-0.5">
                          <span
                            className="w-3 h-3 rounded-full border border-white/25"
                            style={{ backgroundColor: look.swatch }}
                          />
                          <span className="text-xs font-semibold text-zinc-100">
                            {look.label}
                          </span>
                        </div>
                        <p className="text-[10px] text-zinc-400 line-clamp-1">
                          {look.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 border-t lg:border-t-0 lg:border-l border-zinc-800/80 pt-3 lg:pt-0 lg:pl-4">
                <DirectorSlider
                  label="Optical Bloom"
                  value={config.bloomStrength}
                  min={0}
                  max={1.4}
                  step={0.04}
                  display={config.bloomStrength.toFixed(2)}
                  onChange={(v) => patch({ bloomStrength: v })}
                />
                <DirectorSlider
                  label="35mm Film Grain"
                  value={config.filmGrain}
                  min={0}
                  max={0.6}
                  step={0.02}
                  display={`${Math.round(config.filmGrain * 100)}%`}
                  onChange={(v) => patch({ filmGrain: v })}
                />
                <DirectorSlider
                  label="Lens Vignette"
                  value={config.vignette}
                  min={0}
                  max={0.85}
                  step={0.03}
                  display={`${Math.round(config.vignette * 100)}%`}
                  onChange={(v) => patch({ vignette: v })}
                />
                <DirectorSlider
                  label="Exposure"
                  value={config.exposure}
                  min={0.65}
                  max={1.65}
                  step={0.05}
                  display={`${config.exposure.toFixed(2)} EV`}
                  onChange={(v) => patch({ exposure: v })}
                />
                <div className="sm:col-span-2">
                  <DirectorSlider
                    label="Atmospheric Stage Haze"
                    value={config.fogDensity}
                    min={0.1}
                    max={2.4}
                    step={0.1}
                    display={`${config.fogDensity.toFixed(1)}×`}
                    onChange={(v) => patch({ fogDensity: v })}
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: FRAMING & MASTER EXPORT */}
          {activeTab === "framing" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    {
                      key: "letterbox",
                      label: "2.39:1 Letterbox",
                      desc: "Widescreen cinema bars",
                    },
                    {
                      key: "showOpeningTitle",
                      label: "Opening Title Card",
                      desc: "Play title & venue slate",
                    },
                    {
                      key: "showSubtitles",
                      label: "Synced Subtitles",
                      desc: "Live speaker & lines",
                    },
                    {
                      key: "showClosingCredits",
                      label: "Closing Credits",
                      desc: "Cast & curtain roll",
                    },
                  ] as const
                ).map((item) => {
                  const enabled = config[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => patch({ [item.key]: !enabled })}
                      className={`text-left p-2.5 rounded-lg border transition-colors ${
                        enabled
                          ? "border-amber-400/70 bg-amber-500/15"
                          : "border-zinc-800 bg-zinc-900/70 hover:border-zinc-700"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-semibold text-zinc-100">
                          {item.label}
                        </span>
                        <span
                          className={`text-[10px] font-mono ${
                            enabled ? "text-amber-300" : "text-zinc-500"
                          }`}
                        >
                          {enabled ? "ON" : "OFF"}
                        </span>
                      </div>
                      <p className="text-[10px] text-zinc-400">{item.desc}</p>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-5 space-y-3 border-t lg:border-t-0 lg:border-l border-zinc-800/80 pt-3 lg:pt-0 lg:pl-4">
                <div>
                  <div className="text-[11px] text-zinc-300 font-medium mb-1.5">
                    Subtitle Typography
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => patch({ subtitleStyle: "classic_serif" })}
                      className={`px-3 py-1.5 rounded-md text-xs border ${
                        config.subtitleStyle === "classic_serif"
                          ? "bg-amber-500/20 border-amber-400/60 text-amber-200 font-serif"
                          : "bg-zinc-900 border-zinc-800 text-zinc-400 font-serif"
                      }`}
                    >
                      Classic Serif
                    </button>
                    <button
                      type="button"
                      onClick={() => patch({ subtitleStyle: "clean_cinema" })}
                      className={`px-3 py-1.5 rounded-md text-xs border ${
                        config.subtitleStyle === "clean_cinema"
                          ? "bg-amber-500/20 border-amber-400/60 text-amber-200"
                          : "bg-zinc-900 border-zinc-800 text-zinc-400"
                      }`}
                    >
                      Clean Cinema Sans
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 text-[11px] text-zinc-300 font-medium mb-1.5">
                    <Clapperboard className="w-3.5 h-3.5 text-amber-300" />
                    <span>Master Recording Resolution</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: "1080p", label: "1080p Full HD (1920×1080)" },
                        { id: "720p", label: "720p Fast Master (1280×720)" },
                      ] as const
                    ).map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => onExportResolutionChange(r.id)}
                        className={`px-2.5 py-1.5 rounded-md text-[11px] font-medium border ${
                          exportResolution === r.id
                            ? "bg-amber-500/20 border-amber-400/60 text-amber-200"
                            : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: AUDIO SYNC & SEPARATE VOICE / ORCHESTRA REACTIVITY */}
          {activeTab === "audio" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <DirectorSlider
                  label="Voice Reactivity (Inner Luminous Waves)"
                  value={config.voiceReactivity}
                  min={0.2}
                  max={2.4}
                  step={0.05}
                  display={`${Math.round(config.voiceReactivity * 100)}%`}
                  onChange={(v) => patch({ voiceReactivity: v })}
                />
                <DirectorSlider
                  label="Orchestra Reactivity (Sculpture & Stage)"
                  value={config.orchestraReactivity}
                  min={0.2}
                  max={2.4}
                  step={0.05}
                  display={`${Math.round(config.orchestraReactivity * 100)}%`}
                  onChange={(v) => patch({ orchestraReactivity: v })}
                />
                <DirectorSlider
                  label="Catastrophe Peak Intensity"
                  value={config.catastropheResponse}
                  min={0.1}
                  max={2.2}
                  step={0.05}
                  display={`${Math.round(config.catastropheResponse * 100)}%`}
                  onChange={(v) => patch({ catastropheResponse: v })}
                />
                <DirectorSlider
                  label="A/V Sync Trim"
                  value={audioSyncOffsetMs}
                  min={-300}
                  max={300}
                  step={10}
                  display={`${audioSyncOffsetMs >= 0 ? "+" : ""}${audioSyncOffsetMs} ms`}
                  onChange={(v) => onAudioSyncOffsetChange(Math.round(v))}
                />
              </div>

              <div className="lg:col-span-5 space-y-3 border-t lg:border-t-0 lg:border-l border-zinc-800/80 pt-3 lg:pt-0 lg:pl-4">
                <div className="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold">
                  Live Separated Signal Drive
                </div>
                <div className="space-y-2.5">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-sky-300 font-medium">
                        Actor Voices (Inner Filaments)
                      </span>
                      <span className="font-mono text-zinc-400">
                        {Math.round(liveVoiceLevel * 100)}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-zinc-900 overflow-hidden border border-zinc-800">
                      <div
                        className="h-full bg-gradient-to-r from-sky-500 to-sky-200 transition-all duration-75"
                        style={{
                          width: `${Math.min(100, Math.round(liveVoiceLevel * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-amber-300 font-medium">
                        Orchestra Score (Sculpture & Beams)
                      </span>
                      <span className="font-mono text-zinc-400">
                        {Math.round(liveOrchestraLevel * 100)}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-zinc-900 overflow-hidden border border-zinc-800">
                      <div
                        className="h-full bg-gradient-to-r from-amber-600 to-amber-300 transition-all duration-75"
                        style={{
                          width: `${Math.min(100, Math.round(liveOrchestraLevel * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
