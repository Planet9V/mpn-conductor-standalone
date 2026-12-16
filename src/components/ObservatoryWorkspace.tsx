"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  Clapperboard,
  Download,
  Edit3,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  Maximize2,
  Mic2,
  Minimize2,
  Music,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Video,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useAuth, useStudio } from "@/context/AppProviders";
import {
  SCENARIO_PRESETS,
  recommendVoiceForActor,
  type DramaticVoiceName,
  type GeneratedScore,
} from "@/lib/psychometric-calculus";
import {
  extractPerformanceLibretto,
  formatSceneForDisplay,
} from "@/lib/play-script-parser";
import {
  deleteCinemaPreset,
  listUserCinemaPresets,
  listUserScripts,
  saveCinemaPreset,
  type SavedCinemaPreset,
  type SavedPlayScript,
} from "@/lib/firestore-service";
import {
  deleteConcertFilm,
  deleteVisualAsset,
  listAllCachedAudioIndex,
  listConcertFilms,
  listVisualAssets,
  normalizePlayCacheKey,
  renameConcertFilm,
  renameVisualAsset,
  saveConcertFilm,
  saveVisualAsset,
  type ObservatoryScopeKind,
  type PlayAudioCacheSummary,
  type SavedConcertFilm,
  type SavedVisualAsset,
} from "@/lib/studio-session-cache";
import { uploadLargeProfileFile } from "@/lib/large-file-storage";
import {
  MPNPlaybackEngine,
  renderScoreToWavDataUrl,
} from "@/lib/playback-engine";
import { stitchMasterPerformanceToWavBlob } from "@/lib/suite-audio";
import {
  extractAudioEnergyBands,
  renderObservatoryFrame,
  type CinemaPresentationOptions,
  type ObservatoryLayerToggles,
  type ObservatoryVisualMode,
} from "@/lib/observatory-renderer";
import {
  FastAttackEnvelopeTracker,
  computeActiveCharacterImpulses,
  resolveAudiblePlaybackTimeSec,
} from "@/lib/audio-sync-clock";
import {
  postJsonWithRetry,
  runAsyncAudioJob,
  runAsyncMediaJob,
} from "@/lib/safe-fetch";
import {
  DEFAULT_DIRECTOR_CONFIG,
  HOUSE_DIRECTOR_PRESETS,
  getVenueSpec,
  type CinemaDirectorConfig,
  type ExportResolutionId,
} from "@/lib/cinema-director-types";
import {
  compositeCinemaExportFrame,
  resolveActiveSubtitleCue,
  type CinemaSubtitleCue,
} from "@/lib/cinema-compositor";
import {
  ObservatoryCinemaStage3D,
  type CinemaAudioFrame,
  type CinemaStage3DHandle,
} from "./ObservatoryCinemaStage3D";
import { CinemaDirectorDock } from "./CinemaDirectorDock";
import { PercentageProgressBar } from "./PercentageProgressBar";

interface ActiveAudioSource {
  label: string;
  dataUrl: string;
  mimeType: string;
  durationSec: number;
  origin: "cached_music" | "cached_voice" | "exact_score_wav" | "stitched_master" | "uploaded";
}

interface ProgressState {
  active: boolean;
  percent: number;
  stage: string;
  detail?: string;
}

function isIosOrSafariBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const isIos =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isSafari = /^((?!chrome|android).)*safari/i.test(ua);
  return isIos || isSafari;
}

function pickSupportedRecorderMime(): string {
  if (typeof MediaRecorder === "undefined") return "video/webm";
  const iosPreferred = [
    "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
    "video/mp4",
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  const standardPreferred = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
    "video/mp4",
  ];
  const candidates = isIosOrSafariBrowser() ? iosPreferred : standardPreferred;
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c)) return c;
  }
  return isIosOrSafariBrowser() ? "video/mp4" : "video/webm";
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function extractBase64FromDataUrl(dataUrl: string): {
  mimeType: string;
  base64: string;
} {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  return {
    mimeType: match?.[1] ?? "image/png",
    base64: match?.[2] ?? "",
  };
}

function createInteractiveAudioContext(): AudioContext {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  try {
    return new AudioCtx({ latencyHint: "interactive" });
  } catch {
    return new AudioCtx();
  }
}

export function ObservatoryWorkspace() {
  const studio = useStudio();
  const { user } = useAuth();

  // Scope & visual configuration (Cinema Stage is default; Diagnostic View is a 1-click toggle)
  const [visualMode, setVisualMode] =
    useState<ObservatoryVisualMode>("cinema");
  const [directorConfig, setDirectorConfig] = useState<CinemaDirectorConfig>({
    ...DEFAULT_DIRECTOR_CONFIG,
  });
  const [activePresetId, setActivePresetId] = useState<string>(
    HOUSE_DIRECTOR_PRESETS[0].id
  );
  const [activePresetName, setActivePresetName] = useState<string>(
    HOUSE_DIRECTOR_PRESETS[0].name
  );
  const [cloudPresets, setCloudPresets] = useState<SavedCinemaPreset[]>([]);
  const [presetBusy, setPresetBusy] = useState<boolean>(false);
  const [exportResolution, setExportResolution] = useState<ExportResolutionId>(
    () => {
      if (typeof window === "undefined") return "1080p";
      const isMobile =
        window.innerWidth < 768 ||
        isIosOrSafariBrowser() ||
        window.matchMedia?.("(pointer: coarse)").matches;
      return isMobile ? "720p" : "1080p";
    }
  );
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [liveVoiceLevel, setLiveVoiceLevel] = useState<number>(0);
  const [liveOrchestraLevel, setLiveOrchestraLevel] = useState<number>(0);
  const [cinemaOptions] = useState<CinemaPresentationOptions>({
    letterbox: true,
    showSubtitles: true,
    showOpeningTitle: true,
    emotionalIntensity: 0.92,
  });
  const [isTheaterFullscreen, setIsTheaterFullscreen] =
    useState<boolean>(false);
  const [isCssTheaterFallback, setIsCssTheaterFallback] =
    useState<boolean>(false);
  const [scope, setScope] = useState<ObservatoryScopeKind>("scene");
  const [selectedActorId, setSelectedActorId] = useState<string>("");
  const [selectedActName, setSelectedActName] = useState<string>("");
  const [layers, setLayers] = useState<ObservatoryLayerToggles>({
    showTopology: true,
    showWaveform: true,
    showMathemeHud: true,
    showCinemaBackdrop: true,
  });
  const [backdropOpacity, setBackdropOpacity] = useState<number>(0.48);
  const [avOffsetMs, setAvOffsetMs] = useState<number>(0);
  const [showCinemaPrelude] = useState<boolean>(false);
  const [monitorAudioDuringExport, setMonitorAudioDuringExport] =
    useState<boolean>(true);

  // Library + Cached Audio Index + Vault state
  const [savedScripts, setSavedScripts] = useState<SavedPlayScript[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState<boolean>(false);
  const [audioIndex, setAudioIndex] = useState<
    Record<string, PlayAudioCacheSummary>
  >({});
  const [visualAssets, setVisualAssets] = useState<SavedVisualAsset[]>([]);
  const [concertFilms, setConcertFilms] = useState<SavedConcertFilm[]>([]);
  const [vaultTab, setVaultTab] = useState<
    "films" | "plates" | "cinema" | "audio"
  >("films");
  const [previewFilmUrl, setPreviewFilmUrl] = useState<{
    key: string;
    name: string;
    url: string;
  } | null>(null);
  const [renamingKey, setRenamingKey] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState<string>("");

  // Active audio source & Web Audio Analyser playback
  const [activeAudio, setActiveAudio] = useState<ActiveAudioSource | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTimeSec, setCurrentTimeSec] = useState<number>(0);
  const [audioProgress, setAudioProgress] = useState<ProgressState>({
    active: false,
    percent: 0,
    stage: "",
  });

  // Phase B strictly opt-in Cloud Visual controls
  const [cloudVisualOptIn, setCloudVisualOptIn] = useState<boolean>(false);
  const [artDirection, setArtDirection] = useState<string>("");
  const [cinemaDuration, setCinemaDuration] = useState<"5s" | "8s" | "10s">("5s");
  const [cinemaResolution, setCinemaResolution] = useState<"720p" | "1080p">(
    "720p"
  );
  const [animateFromKeyframe, setAnimateFromKeyframe] = useState<boolean>(true);
  const [activePlate, setActivePlate] = useState<SavedVisualAsset | null>(null);
  const [activeCinema, setActiveCinema] = useState<SavedVisualAsset | null>(null);
  const [plateProgress, setPlateProgress] = useState<ProgressState>({
    active: false,
    percent: 0,
    stage: "",
  });
  const [cinemaProgress, setCinemaProgress] = useState<ProgressState>({
    active: false,
    percent: 0,
    stage: "",
  });

  // Full Combined Audio + Visual Film Export progress
  const [filmProgress, setFilmProgress] = useState<ProgressState>({
    active: false,
    percent: 0,
    stage: "",
  });
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  // Refs for canvas, 3D cinema stage, theater stage container, live audio engine, backdrop media elements, and abort controllers
  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cinemaStageRef = useRef<CinemaStage3DHandle | null>(null);
  const cinemaAudioFrameRef = useRef<CinemaAudioFrame>({
    voiceEnergy: 0.14,
    orchestraEnergy: 0.12,
    bassEnergy: 0.1,
    midEnergy: 0.12,
    trebleEnergy: 0.1,
    catastrophePulse: 0,
    trauma: 0.45,
    entropy: 0.4,
    rsiReal: 0.34,
    rsiSymbolic: 0.33,
    rsiImaginary: 0.33,
    currentTimeSec: 0,
    durationSec: 30,
    isPlaying: false,
  });
  const hoverNormXRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const decodedBufferRef = useRef<AudioBuffer | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const playbackStartCtxTimeRef = useRef<number>(0);
  const playbackOffsetRef = useRef<number>(0);
  const isPlayingRef = useRef<boolean>(false);
  const currentTimeRef = useRef<number>(0);
  const backdropImageRef = useRef<HTMLImageElement | null>(null);
  const backdropVideoRef = useRef<HTMLVideoElement | null>(null);
  const cinemaAbortRef = useRef<AbortController | null>(null);
  const filmRecorderRef = useRef<MediaRecorder | null>(null);
  const filmAbortFlagRef = useRef<boolean>(false);
  const liveScoreEngineRef = useRef<MPNPlaybackEngine | null>(null);
  const usingLiveScoreEngineRef = useRef<boolean>(false);
  const envelopeTrackerRef = useRef<FastAttackEnvelopeTracker | null>(null);

  const playKey = useMemo(
    () => normalizePlayCacheKey(studio.activeScriptId, studio.title),
    [studio.activeScriptId, studio.title]
  );

  // Compile all movements & active score synchronously from Studio context
  const movements = useMemo(() => studio.buildAllSceneScores(), [studio]);
  const activeMovement =
    movements[studio.activeSceneIndex] ?? movements[0] ?? null;

  const activeScore: GeneratedScore = useMemo(() => {
    if (activeMovement) return activeMovement.score;
    return studio.buildAllSceneScores()[0].score;
  }, [activeMovement, studio]);

  const uniqueActs = useMemo(() => {
    const acts: string[] = [];
    for (const m of movements) {
      if (!acts.includes(m.act)) acts.push(m.act);
    }
    return acts.length > 0 ? acts : ["Act I"];
  }, [movements]);

  const effectiveActName =
    selectedActName && uniqueActs.includes(selectedActName)
      ? selectedActName
      : activeMovement?.act || uniqueActs[0];

  const actMovements = useMemo(
    () => movements.filter((m) => m.act === effectiveActName),
    [movements, effectiveActName]
  );

  const effectiveActorId =
    selectedActorId &&
    activeScore.staves.some((s) => s.actorId === selectedActorId)
      ? selectedActorId
      : activeScore.staves[0]?.actorId ?? "";

  const activeActorStave = useMemo(
    () =>
      activeScore.staves.find((s) => s.actorId === effectiveActorId) ??
      activeScore.staves[0] ??
      null,
    [activeScore.staves, effectiveActorId]
  );

  const scopeLabel = useMemo(() => {
    if (scope === "part") {
      return `Part: ${activeActorStave?.actorName ?? "Soloist"} (${
        activeActorStave?.instrument.name ?? "Voice"
      })`;
    }
    if (scope === "scene") {
      return activeMovement
        ? `${activeMovement.act}, ${activeMovement.sceneNumber} — ${activeMovement.title}`
        : studio.title;
    }
    if (scope === "act") {
      return `${effectiveActName} (${actMovements.length} Scenes)`;
    }
    return `Complete Play (${movements.length} Movements)`;
  }, [
    scope,
    activeActorStave,
    activeMovement,
    studio.title,
    effectiveActName,
    actMovements.length,
    movements.length,
  ]);

  const estimatedScoreDurationSec = useMemo(() => {
    const calcDuration = (s: GeneratedScore) =>
      (s.barCount * s.beatsPerMeasure * 60) / Math.max(40, s.tempo);
    if (scope === "act" && actMovements.length > 0) {
      return actMovements.reduce((sum, m) => sum + calcDuration(m.score), 0);
    }
    if (scope === "play" && movements.length > 0) {
      return movements.reduce((sum, m) => sum + calcDuration(m.score), 0);
    }
    return calcDuration(activeScore);
  }, [scope, actMovements, movements, activeScore]);

  const totalDurationSec = activeAudio?.durationSec || estimatedScoreDurationSec;

  // Build speech-synced subtitle cues from exact score cueSheet or scene dialogue lines
  const subtitleCues = useMemo<CinemaSubtitleCue[]>(() => {
    const dur = Math.max(4, totalDurationSec);
    const sheet = activeScore.cueSheet;
    if (sheet && sheet.cues.length > 0) {
      const sheetDur = Math.max(1, sheet.totalTargetSec || dur);
      const scale = dur / sheetDur;
      return sheet.cues
        .filter((c) => c.text && c.text.trim().length > 0)
        .map((c) => ({
          speaker: c.speaker || "",
          text: c.text.trim(),
          startSec: c.startSec * scale,
          endSec: Math.max(c.startSec * scale + 0.6, c.endSec * scale),
        }));
    }

    const lines = studio.activeScene?.dialogueLines ?? [];
    const usable = lines.filter((l) => l.text && l.text.trim().length > 0);
    if (usable.length === 0) return [];
    const leadIn = Math.min(2.2, dur * 0.08);
    const tailOut = Math.min(2.2, dur * 0.08);
    const span = Math.max(2, dur - leadIn - tailOut);
    const slice = span / usable.length;
    return usable.map((item, idx) => ({
      speaker: item.speaker || "",
      text: item.text.trim(),
      startSec: leadIn + idx * slice,
      endSec: leadIn + (idx + 1) * slice - 0.15,
    }));
  }, [activeScore.cueSheet, studio.activeScene?.dialogueLines, totalDurationSec]);

  const castNames = useMemo(
    () =>
      Array.from(
        new Set(activeScore.staves.map((st) => st.actorName).filter(Boolean))
      ).slice(0, 6),
    [activeScore.staves]
  );

  const userUid = user?.uid ?? null;

  // Keyboard shortcut: 'H' toggles collapsible Director Console in Cinema mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if ((e.key === "h" || e.key === "H") && visualMode === "cinema") {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [visualMode]);

  // Cloud Director Preset CRUD handlers
  const handleSelectHousePreset = useCallback((presetId: string) => {
    const found = HOUSE_DIRECTOR_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setDirectorConfig({ ...found.config });
    setActivePresetId(found.id);
    setActivePresetName(found.name);
    setStatusNote(`Applied Director preset "${found.name}".`);
  }, []);

  const handleSelectCloudPreset = useCallback((preset: SavedCinemaPreset) => {
    setDirectorConfig({ ...preset.config });
    setActivePresetId(preset.id);
    setActivePresetName(preset.name);
    setStatusNote(`Loaded cloud preset "${preset.name}".`);
  }, []);

  const handleSaveCloudPreset = useCallback(
    async (name: string, overwriteId?: string) => {
      if (!userUid) return;
      setPresetBusy(true);
      setErrorBanner(null);
      try {
        const savedId = await saveCinemaPreset(userUid, {
          id: overwriteId,
          name,
          config: directorConfig,
        });
        const updated = await listUserCinemaPresets(userUid);
        setCloudPresets(updated);
        setActivePresetId(savedId);
        setActivePresetName(name.trim());
        setStatusNote(
          overwriteId
            ? `Updated cloud preset "${name.trim()}".`
            : `Saved "${name.trim()}" to your cloud Director presets.`
        );
      } catch (err) {
        setErrorBanner(
          err instanceof Error
            ? `Could not save cloud preset: ${err.message}`
            : "Could not save cloud preset."
        );
      } finally {
        setPresetBusy(false);
      }
    },
    [userUid, directorConfig]
  );

  const handleDeleteCloudPreset = useCallback(
    async (presetId: string) => {
      if (!userUid) return;
      setPresetBusy(true);
      setErrorBanner(null);
      try {
        await deleteCinemaPreset(presetId);
        const updated = await listUserCinemaPresets(userUid);
        setCloudPresets(updated);
        if (activePresetId === presetId) {
          setActivePresetId(HOUSE_DIRECTOR_PRESETS[0].id);
          setActivePresetName(HOUSE_DIRECTOR_PRESETS[0].name);
        }
        setStatusNote("Deleted cloud Director preset.");
      } catch (err) {
        setErrorBanner(
          err instanceof Error
            ? `Could not delete cloud preset: ${err.message}`
            : "Could not delete cloud preset."
        );
      } finally {
        setPresetBusy(false);
      }
    },
    [userUid, activePresetId]
  );

  // Refresh saved scripts + IndexedDB cached audio index + visual/film vault + cloud presets
  const refreshLibraryAndVault = useCallback(async () => {
    setLoadingLibrary(true);
    try {
      const [idx, visuals, films] = await Promise.all([
        listAllCachedAudioIndex(),
        listVisualAssets(),
        listConcertFilms(),
      ]);
      setAudioIndex(idx);
      setVisualAssets(visuals);
      setConcertFilms(films);

      if (userUid) {
        const [scripts, presets] = await Promise.all([
          listUserScripts(userUid),
          listUserCinemaPresets(userUid).catch(() => []),
        ]);
        setSavedScripts(scripts);
        setCloudPresets(presets);
      } else {
        setSavedScripts([]);
        setCloudPresets([]);
      }
    } catch {
      // Keep existing UI state cleanly if offline
    } finally {
      setLoadingLibrary(false);
    }
  }, [userUid]);

  useEffect(() => {
    let cancelled = false;
    async function hydrateVault() {
      try {
        const [idx, visuals, films, scripts, presets] = await Promise.all([
          listAllCachedAudioIndex(),
          listVisualAssets(),
          listConcertFilms(),
          userUid ? listUserScripts(userUid) : Promise.resolve([]),
          userUid
            ? listUserCinemaPresets(userUid).catch(() => [])
            : Promise.resolve([]),
        ]);
        if (cancelled) return;
        setAudioIndex(idx);
        setVisualAssets(visuals);
        setConcertFilms(films);
        setSavedScripts(scripts);
        setCloudPresets(presets);
      } catch {
        // Keep existing UI state cleanly if offline
      }
    }
    void hydrateVault();
    return () => {
      cancelled = true;
    };
  }, [userUid, playKey]);

  // Keep backdrop image/video DOM elements synced when user selects a plate or cinema clip
  useEffect(() => {
    if (activePlate?.dataUrl) {
      const img = new Image();
      img.src = activePlate.dataUrl;
      backdropImageRef.current = img;
    } else {
      backdropImageRef.current = null;
    }
  }, [activePlate]);

  useEffect(() => {
    if (activeCinema?.dataUrl) {
      const vid = document.createElement("video");
      vid.src = activeCinema.dataUrl;
      vid.loop = true;
      vid.muted = true;
      vid.playsInline = true;
      vid.preload = "auto";
      void vid.play().catch(() => {
        // Video starts once user presses Play
      });
      backdropVideoRef.current = vid;
      return () => {
        vid.pause();
        vid.src = "";
        backdropVideoRef.current = null;
      };
    }
    backdropVideoRef.current = null;
    return undefined;
  }, [activeCinema]);

  // Revoke preview film blob URL cleanly on change/unmount
  useEffect(() => {
    return () => {
      if (previewFilmUrl?.url) {
        URL.revokeObjectURL(previewFilmUrl.url);
      }
    };
  }, [previewFilmUrl]);

  // Sync Theater Fullscreen state cleanly with browser Fullscreen API + Escape fallback
  useEffect(() => {
    const handleFsChange = () => {
      const nativeFs = Boolean(
        document.fullscreenElement &&
          document.fullscreenElement === stageWrapperRef.current
      );
      if (nativeFs) {
        setIsCssTheaterFallback(false);
        setIsTheaterFullscreen(true);
      } else if (!isCssTheaterFallback) {
        setIsTheaterFullscreen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isCssTheaterFallback) {
        setIsCssTheaterFallback(false);
        setIsTheaterFullscreen(false);
      }
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("fullscreenchange", handleFsChange);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [isCssTheaterFallback]);

  const toggleTheaterFullscreen = useCallback(async () => {
    if (isCssTheaterFallback) {
      setIsCssTheaterFallback(false);
      setIsTheaterFullscreen(false);
      return;
    }
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsTheaterFullscreen(false);
        return;
      }
      if (stageWrapperRef.current?.requestFullscreen) {
        await stageWrapperRef.current.requestFullscreen();
        return;
      }
    } catch {
      // Fallback below for iPhone Safari / restricted embeds
    }
    // iPhone Safari & iframe-safe CSS Full-Bleed Theater Mode
    setIsCssTheaterFallback(true);
    setIsTheaterFullscreen(true);
  }, [isCssTheaterFallback]);

  // Decode selected audio Data URL into a Web Audio AudioBuffer for zero-latency AnalyserNode playback
  const decodeAndBindAudio = useCallback(
    async (
      dataUrl: string,
      label: string,
      mimeType: string,
      origin: ActiveAudioSource["origin"]
    ) => {
      setErrorBanner(null);
      try {
        const res = await fetch(dataUrl);
        const arrayBuf = await res.arrayBuffer();
        if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
          audioCtxRef.current = createInteractiveAudioContext();
        }
        const ctx = audioCtxRef.current;
        const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
        decodedBufferRef.current = decoded;
        playbackOffsetRef.current = 0;
        currentTimeRef.current = 0;
        setCurrentTimeSec(0);
        setActiveAudio({
          label,
          dataUrl,
          mimeType,
          durationSec: decoded.duration,
          origin,
        });
        setStatusNote(
          `Loaded audio source: ${label} (${formatClock(decoded.duration)})`
        );
      } catch (err) {
        setErrorBanner(
          err instanceof Error
            ? `Unable to decode audio source: ${err.message}`
            : "Unable to decode audio source."
        );
      }
    },
    []
  );

  // Stop live audio playback cleanly (both decoded AudioBuffer & real-time MPNPlaybackEngine)
  const stopPlayback = useCallback((resetOffset = true) => {
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.onended = null;
        sourceNodeRef.current.stop();
        sourceNodeRef.current.disconnect();
      } catch {
        // Already stopped
      }
      sourceNodeRef.current = null;
    }
    if (liveScoreEngineRef.current && usingLiveScoreEngineRef.current) {
      if (resetOffset) {
        liveScoreEngineRef.current.stop();
      } else {
        liveScoreEngineRef.current.pause();
      }
      usingLiveScoreEngineRef.current = false;
    }
    envelopeTrackerRef.current?.reset();
    isPlayingRef.current = false;
    setIsPlaying(false);
    if (resetOffset) {
      playbackOffsetRef.current = 0;
      currentTimeRef.current = 0;
      setCurrentTimeSec(0);
    }
  }, []);

  // Start live playback connected through interactive low-latency Web Audio AnalyserNode
  const startPlayback = useCallback(
    async (fromSec?: number) => {
      setErrorBanner(null);
      const startAt =
        typeof fromSec === "number"
          ? Math.max(0, Math.min(totalDurationSec, fromSec))
          : playbackOffsetRef.current;

      if (backdropVideoRef.current) {
        void backdropVideoRef.current.play().catch(() => {});
      }

      if (decodedBufferRef.current) {
        if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
          audioCtxRef.current = createInteractiveAudioContext();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") await ctx.resume();

        stopPlayback(false);

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        analyser.smoothingTimeConstant = 0.34;
        analyserRef.current = analyser;

        const src = ctx.createBufferSource();
        src.buffer = decodedBufferRef.current;
        src.connect(analyser);
        analyser.connect(ctx.destination);

        const clampedOffset =
          startAt >= decodedBufferRef.current.duration - 0.05 ? 0 : startAt;
        playbackOffsetRef.current = clampedOffset;
        playbackStartCtxTimeRef.current = ctx.currentTime - clampedOffset;

        src.onended = () => {
          if (sourceNodeRef.current === src) {
            sourceNodeRef.current = null;
            isPlayingRef.current = false;
            setIsPlaying(false);
            playbackOffsetRef.current = 0;
            currentTimeRef.current = 0;
            setCurrentTimeSec(0);
          }
        };

        sourceNodeRef.current = src;
        usingLiveScoreEngineRef.current = false;
        src.start(0, clampedOffset);
        isPlayingRef.current = true;
        setIsPlaying(true);
      } else {
        // Real-time interactive Web Audio score playback when no pre-rendered WAV/MP3 is loaded
        stopPlayback(false);
        if (!liveScoreEngineRef.current) {
          liveScoreEngineRef.current = new MPNPlaybackEngine();
          liveScoreEngineRef.current.onEnded(() => {
            if (usingLiveScoreEngineRef.current) {
              usingLiveScoreEngineRef.current = false;
              isPlayingRef.current = false;
              setIsPlaying(false);
              playbackOffsetRef.current = 0;
              currentTimeRef.current = 0;
              setCurrentTimeSec(0);
            }
          });
        }
        const engine = liveScoreEngineRef.current;
        engine.setPracticumMastering(studio.practicumConfig);
        engine.loadScore(activeScore);

        const scoreDur =
          (activeScore.barCount * activeScore.beatsPerMeasure * 60) /
          Math.max(40, activeScore.tempo);
        const clampedStart = startAt >= scoreDur - 0.05 ? 0 : startAt;
        engine.seekToProgress(scoreDur > 0 ? clampedStart / scoreDur : 0);
        engine.play();

        analyserRef.current = engine.getAnalyserNode();
        usingLiveScoreEngineRef.current = true;
        playbackOffsetRef.current = clampedStart;
        currentTimeRef.current = clampedStart;
        isPlayingRef.current = true;
        setIsPlaying(true);
      }
    },
    [activeScore, stopPlayback, studio.practicumConfig, totalDurationSec]
  );

  const pausePlayback = useCallback(() => {
    playbackOffsetRef.current = currentTimeRef.current;
    stopPlayback(false);
  }, [stopPlayback]);

  // Cleanup audio context & live score engine on unmount
  useEffect(() => {
    return () => {
      stopPlayback(true);
      if (liveScoreEngineRef.current) {
        liveScoreEngineRef.current.dispose();
        liveScoreEngineRef.current = null;
      }
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        void audioCtxRef.current.close();
      }
    };
  }, [stopPlayback]);

  const activeLoadingPrelude = useMemo(() => {
    if (cinemaProgress.active) {
      return {
        caption:
          cinemaProgress.stage || "Synthesizing theatrical cinema backdrop...",
        progress: cinemaProgress.percent / 100,
      };
    }
    if (plateProgress.active) {
      return {
        caption: plateProgress.stage || "Composing sculptural keyframe plate...",
        progress: plateProgress.percent / 100,
      };
    }
    if (audioProgress.active) {
      return {
        caption: audioProgress.stage || "Preparing acoustic performance...",
        progress: audioProgress.percent / 100,
      };
    }
    return null;
  }, [
    cinemaProgress.active,
    cinemaProgress.stage,
    cinemaProgress.percent,
    plateProgress.active,
    plateProgress.stage,
    plateProgress.percent,
    audioProgress.active,
    audioProgress.stage,
    audioProgress.percent,
  ]);

  const showBorromeanVideoOverlay =
    Boolean(activeLoadingPrelude) ||
    (visualMode === "cinema" &&
      showCinemaPrelude &&
      !isPlaying &&
      currentTimeSec < 0.05);

  // Mutable snapshot ref read by the persistent 60fps rAF loop so UI updates never tear down or drop frames
  const renderConfigRef = useRef({
    visualMode,
    cinemaOptions,
    scope,
    playTitle: studio.title,
    playAuthor: studio.author,
    scopeLabel,
    activeScore,
    movements,
    actMovements,
    effectiveActorId,
    interactions: studio.activeScene?.interactions ?? [],
    totalDurationSec,
    layers,
    backdropOpacity,
    avOffsetMs,
  });

  useEffect(() => {
    renderConfigRef.current = {
      visualMode,
      cinemaOptions,
      scope,
      playTitle: studio.title,
      playAuthor: studio.author,
      scopeLabel,
      activeScore,
      movements,
      actMovements,
      effectiveActorId,
      interactions: studio.activeScene?.interactions ?? [],
      totalDurationSec,
      layers,
      backdropOpacity,
      avOffsetMs,
    };
  }, [
    visualMode,
    cinemaOptions,
    scope,
    studio.title,
    studio.author,
    studio.activeScene?.interactions,
    scopeLabel,
    activeScore,
    movements,
    actMovements,
    effectiveActorId,
    totalDurationSec,
    layers,
    backdropOpacity,
    avOffsetMs,
  ]);

  // Persistent Zero-Teardown 60fps Canvas Loop with Hardware DAC Sub-50ms Sync
  useEffect(() => {
    let rafId = 0;
    const freqBuf = new Uint8Array(256);
    const timeBuf = new Uint8Array(256);
    if (!envelopeTrackerRef.current) {
      envelopeTrackerRef.current = new FastAttackEnvelopeTracker();
    }
    const tracker = envelopeTrackerRef.current;
    let lastUiSyncMs = 0;

    const tick = (nowMs: number) => {
      const cfg = renderConfigRef.current;
      let effectiveSkewMs = 12;
      let dacLocked = false;

      // Advance audible clock locked to Web Audio hardware DAC output timestamp
      if (isPlayingRef.current) {
        if (decodedBufferRef.current && audioCtxRef.current) {
          const resolved = resolveAudiblePlaybackTimeSec({
            ctx: audioCtxRef.current,
            playbackStartCtxTime: playbackStartCtxTimeRef.current,
            frameNowMs: nowMs,
            durationSec: decodedBufferRef.current.duration,
            avOffsetMs: cfg.avOffsetMs,
          });
          currentTimeRef.current = resolved.audibleTimeSec;
          effectiveSkewMs = resolved.effectiveSkewMs;
          dacLocked = resolved.dacLocked;
        } else if (usingLiveScoreEngineRef.current && liveScoreEngineRef.current) {
          const engine = liveScoreEngineRef.current;
          const liveCtx = engine.getAudioContext();
          currentTimeRef.current = engine.getAudibleTimeSec(
            nowMs,
            cfg.avOffsetMs
          );
          if (liveCtx && typeof liveCtx.getOutputTimestamp === "function") {
            const ts = liveCtx.getOutputTimestamp();
            dacLocked = Boolean(
              ts && typeof ts.contextTime === "number" && ts.contextTime > 0
            );
            effectiveSkewMs = dacLocked ? 9.5 : 16.5;
          }
        } else {
          const elapsed = nowMs / 1000 - playbackStartCtxTimeRef.current;
          if (elapsed >= cfg.totalDurationSec) {
            playbackStartCtxTimeRef.current = nowMs / 1000;
            currentTimeRef.current = 0;
          } else {
            currentTimeRef.current = elapsed;
          }
        }
        if (nowMs - lastUiSyncMs > 90) {
          lastUiSyncMs = nowMs;
          setCurrentTimeSec(currentTimeRef.current);
        }
      }

      // Extract live FFT frequency/time domain buffers regardless of whether 3D Cinema or 2D Diagnostic is mounted
      let activeFreq: Uint8Array | null = null;
      let activeTime: Uint8Array | null = null;
      if (analyserRef.current && isPlayingRef.current) {
        analyserRef.current.getByteFrequencyData(freqBuf);
        analyserRef.current.getByteTimeDomainData(timeBuf);
        activeFreq = freqBuf;
        activeTime = timeBuf;
      }

      // Resolve movement-local score & timestamp for Act or Full Play scopes
      let frameScore = cfg.activeScore;
      let localScoreTimeSec = currentTimeRef.current;
      if (
        cfg.scope === "act" &&
        cfg.actMovements.length > 0 &&
        cfg.totalDurationSec > 0
      ) {
        const sliceDur = cfg.totalDurationSec / cfg.actMovements.length;
        const idx = Math.min(
          cfg.actMovements.length - 1,
          Math.floor(currentTimeRef.current / Math.max(0.01, sliceDur))
        );
        frameScore = cfg.actMovements[idx].score;
        localScoreTimeSec = Math.max(
          0,
          currentTimeRef.current - idx * sliceDur
        );
      } else if (
        cfg.scope === "play" &&
        cfg.movements.length > 0 &&
        cfg.totalDurationSec > 0
      ) {
        const sliceDur = cfg.totalDurationSec / cfg.movements.length;
        const idx = Math.min(
          cfg.movements.length - 1,
          Math.floor(currentTimeRef.current / Math.max(0.01, sliceDur))
        );
        frameScore = cfg.movements[idx].score;
        localScoreTimeSec = Math.max(
          0,
          currentTimeRef.current - idx * sliceDur
        );
      }

      const rawBands = extractAudioEnergyBands(activeFreq, activeTime);
      const tracked = isPlayingRef.current
        ? tracker.update(rawBands, nowMs)
        : { bands: rawBands, onsetFlux: 0 };
      const characterImpulses = isPlayingRef.current
        ? computeActiveCharacterImpulses(frameScore, localScoreTimeSec)
        : {};

      // Separate Voice vs Orchestra channels for 3D Cinema Stage & live Director meters
      const maxCharImpulse = Object.values(characterImpulses).reduce(
        (m, v) => Math.max(m, v.attack * 0.75 + v.sustain * 0.45),
        0
      );
      const voiceEnergy = isPlayingRef.current
        ? Math.min(
            1,
            tracked.bands.mid * 0.65 +
              tracked.bands.treble * 0.25 +
              maxCharImpulse * 0.55
          )
        : 0.14 + 0.05 * Math.sin(nowMs * 0.0014);
      const orchestraEnergy = isPlayingRef.current
        ? Math.min(
            1,
            tracked.bands.bass * 0.55 +
              tracked.bands.rms * 0.48 +
              tracked.onsetFlux * 0.3
          )
        : 0.12 + 0.04 * Math.cos(nowMs * 0.0011);
      const catastrophePulse = isPlayingRef.current
        ? Math.min(
            1,
            tracked.onsetFlux * 0.75 +
              Math.max(0, frameScore.psychometrics.trauma - 0.55) *
                orchestraEnergy *
                0.85
          )
        : 0;

      const cf = cinemaAudioFrameRef.current;
      cf.voiceEnergy = voiceEnergy;
      cf.orchestraEnergy = orchestraEnergy;
      cf.bassEnergy = tracked.bands.bass;
      cf.midEnergy = tracked.bands.mid;
      cf.trebleEnergy = tracked.bands.treble;
      cf.catastrophePulse = catastrophePulse;
      cf.trauma = frameScore.psychometrics.trauma;
      cf.entropy = frameScore.psychometrics.entropy;
      cf.rsiReal = frameScore.psychometrics.rsi.real;
      cf.rsiSymbolic = frameScore.psychometrics.rsi.symbolic;
      cf.rsiImaginary = frameScore.psychometrics.rsi.imaginary;
      cf.currentTimeSec = currentTimeRef.current;
      cf.durationSec = cfg.totalDurationSec;
      cf.isPlaying = isPlayingRef.current;

      if (nowMs - lastUiSyncMs > 120 && isPlayingRef.current) {
        setLiveVoiceLevel(voiceEnergy);
        setLiveOrchestraLevel(orchestraEnergy);
      }

      // Render 2D Diagnostic canvas whenever mounted
      const canvas = canvasRef.current;
      if (canvas && cfg.visualMode === "diagnostic") {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const backdropMedia: HTMLImageElement | HTMLVideoElement | null =
            backdropVideoRef.current ?? backdropImageRef.current ?? null;

          renderObservatoryFrame(ctx, canvas.width, canvas.height, {
            visualMode: cfg.visualMode,
            cinemaOptions: cfg.cinemaOptions,
            scope: cfg.scope,
            playTitle: cfg.playTitle,
            playAuthor: cfg.playAuthor,
            scopeLabel: cfg.scopeLabel,
            score: frameScore,
            movements: cfg.movements,
            actMovements: cfg.actMovements,
            activeActorId: cfg.effectiveActorId,
            interactions: cfg.interactions,
            currentTimeSec: currentTimeRef.current,
            totalDurationSec: cfg.totalDurationSec,
            isPlaying: isPlayingRef.current,
            freqData: activeFreq,
            timeData: activeTime,
            syncFrame: {
              bands: tracked.bands,
              onsetFlux: tracked.onsetFlux,
              characterImpulses,
              effectiveSkewMs,
              dacLocked,
            },
            layers: cfg.layers,
            backdropMedia,
            backdropOpacity: cfg.backdropOpacity,
            hoverNormX: hoverNormXRef.current,
          });
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // --- Audio Pipeline Actions (Decoupled from Video, $0 Local Cost) ---
  const handleRenderExactScoreWav = async () => {
    setErrorBanner(null);
    stopPlayback(true);
    setAudioProgress({
      active: true,
      percent: 14,
      stage: "Preparing engraved staves and Practicum mastering bus...",
    });
    try {
      await new Promise((r) => setTimeout(r, 40));
      setAudioProgress({
        active: true,
        percent: 48,
        stage: `Synthesizing ${activeScore.barCount} measures offline (${studio.practicumConfig.hallPreset.replace(
          "_",
          " "
        )})...`,
      });
      const rendered = await renderScoreToWavDataUrl(activeScore, {
        sampleRate: 24000,
        practicum: studio.practicumConfig,
      });
      setAudioProgress({
        active: true,
        percent: 86,
        stage: "Decoding stereo PCM into Observatory analyser...",
      });
      await decodeAndBindAudio(
        rendered.audioDataUrl,
        `Exact Score WAV — ${scopeLabel}`,
        "audio/wav",
        "exact_score_wav"
      );
      setAudioProgress({
        active: true,
        percent: 100,
        stage: "Exact Score WAV loaded and ready.",
      });
      setTimeout(
        () => setAudioProgress({ active: false, percent: 0, stage: "" }),
        1200
      );
    } catch (err) {
      setAudioProgress({ active: false, percent: 0, stage: "" });
      setErrorBanner(
        err instanceof Error
          ? err.message
          : "Exact Score WAV rendering failed."
      );
    }
  };

  const handleRenderStitchedScopeAudio = async () => {
    setErrorBanner(null);
    stopPlayback(true);
    const targetMovements =
      scope === "act" && actMovements.length > 0 ? actMovements : movements;
    if (targetMovements.length === 0) return;

    setAudioProgress({
      active: true,
      percent: 8,
      stage: `Compiling ${targetMovements.length} movement(s) for audio stitching...`,
    });

    try {
      const result = await stitchMasterPerformanceToWavBlob({
        movements: targetMovements.map((m) => ({
          act: m.act,
          label: `${m.act}, ${m.sceneNumber} — ${m.title}`,
          score: m.score,
          musicDataUrl: studio.renderedSuite[m.sceneId]?.audioDataUrl ?? null,
          voiceDataUrl:
            studio.renderedVoiceSuite[m.sceneId]?.audioDataUrl ?? null,
        })),
        transitionMode: studio.transitionMode,
        entractePauseSec: studio.entractePauseSec,
        normalizeLoudness: studio.normalizeLoudness,
        practicum: studio.practicumConfig,
        onProgress: (cur, tot, lbl) => {
          setAudioProgress({
            active: true,
            percent: Math.min(90, Math.round((cur / Math.max(1, tot)) * 88)),
            stage: `Stitching movement ${cur}/${tot}: ${lbl}`,
          });
        },
      });

      setAudioProgress({
        active: true,
        percent: 94,
        stage: "Loading stitched master into Observatory analyser...",
      });
      await decodeAndBindAudio(
        result.dataUrl,
        `Stitched Master (${targetMovements.length} Movements)`,
        "audio/wav",
        "stitched_master"
      );
      setAudioProgress({
        active: true,
        percent: 100,
        stage: "Stitched Master Audio ready.",
      });
      setTimeout(
        () => setAudioProgress({ active: false, percent: 0, stage: "" }),
        1200
      );
    } catch (err) {
      setAudioProgress({ active: false, percent: 0, stage: "" });
      setErrorBanner(
        err instanceof Error
          ? err.message
          : "Multi-movement master audio stitching failed."
      );
    }
  };

  const handleRenderStagedAudioWithVoices = async () => {
    setErrorBanner(null);
    stopPlayback(true);
    const targetMovements =
      scope === "part" || scope === "scene"
        ? activeMovement
          ? [activeMovement]
          : []
        : scope === "act" && actMovements.length > 0
        ? actMovements
        : movements;

    if (targetMovements.length === 0) return;

    const usedVoices = new Set<DramaticVoiceName>();
    const canonicalActors = studio.actors.map((actor, idx) => {
      const voice = recommendVoiceForActor(actor, idx, usedVoices);
      usedVoices.add(voice);
      return { ...actor, voiceName: voice };
    });

    setAudioProgress({
      active: true,
      percent: 6,
      stage: `Preparing cast voices & orchestra for ${targetMovements.length} movement(s)...`,
    });

    try {
      const voiceUrlByScene: Record<string, string> = {};
      for (const [k, v] of Object.entries(studio.renderedVoiceSuite)) {
        if (v?.audioDataUrl) voiceUrlByScene[k] = v.audioDataUrl;
      }

      let synthesizedCount = 0;
      for (let i = 0; i < targetMovements.length; i++) {
        const mv = targetMovements[i];
        if (voiceUrlByScene[mv.sceneId]) continue;

        const sc = studio.scenes.find((s) => s.id === mv.sceneId);
        const isCurrentActive =
          studio.activeScene && studio.activeScene.id === mv.sceneId;
        const sceneText = isCurrentActive
          ? studio.scriptText
          : sc
          ? formatSceneForDisplay(sc)
          : "";
        const sceneStaging = isCurrentActive
          ? studio.stagingContext
          : sc
          ? {
              playIntro: studio.playIntro,
              playSetting: studio.playSetting,
              sceneLabel: `${sc.act}, ${sc.sceneNumber} — ${sc.title}`,
              sceneIntro: sc.intro,
              sceneSetting: sc.setting,
              stageDirections: sc.stageDirections,
              dialogueLines: sc.dialogueLines,
              interactions: sc.interactions,
            }
          : null;

        const perf = extractPerformanceLibretto({
          rawText: sceneText,
          staging: sceneStaging,
        });
        if (perf.spokenLines.length === 0) continue;

        const basePct = 10 + Math.round((i / Math.max(1, targetMovements.length)) * 55);
        setAudioProgress({
          active: true,
          percent: basePct,
          stage: `Synthesizing ${perf.distinctSpeakers.length} actor voices for ${mv.act}, ${mv.sceneNumber} (${i + 1}/${targetMovements.length})...`,
        });

        const res = await runAsyncAudioJob<{
          audioDataUrl?: string;
          mode?: string;
          lineCount?: number;
          durationSec?: number;
          speechOnlySec?: number;
          cueSheet?: typeof studio.voiceAudition extends { cueSheet?: infer C } | null ? C : never;
          language?: typeof studio.performanceLanguage;
          languageLabel?: string;
          voiceAssignments?: Array<{ speaker: string; voiceName: string }>;
          orderedTurns?: Array<{
            order: number;
            speaker: string;
            voiceName: string;
            lineCount: number;
            text?: string;
            preview: string;
            startSec?: number;
            endSec?: number;
            trauma?: number;
            entropy?: number;
            isCuspRupture?: boolean;
          }>;
          error?: string;
        }>(
          "/api/voice/perform",
          {
            rawText: sceneText,
            stagingContext: sceneStaging,
            actors: canonicalActors,
            psychometrics: sc?.psychometrics ?? studio.psychometrics,
            language: studio.performanceLanguage,
          },
          {
            onStage: (stageMsg) => {
              setAudioProgress({
                active: true,
                percent: Math.min(68, basePct + 6),
                stage: `${mv.sceneNumber} Cast — ${stageMsg}`,
              });
            },
          }
        );

        if (!res.ok || !res.data.audioDataUrl) {
          throw new Error(
            res.data.error ||
              `Voice synthesis failed for ${mv.act}, ${mv.sceneNumber}.`
          );
        }

        const vTrack = {
          audioDataUrl: res.data.audioDataUrl,
          mode: res.data.mode || "ensemble",
          voiceAssignments: res.data.voiceAssignments || [],
          orderedTurns: res.data.orderedTurns,
          sceneId: mv.sceneId,
          lineCount: res.data.lineCount,
          durationSec: res.data.durationSec,
          speechOnlySec: res.data.speechOnlySec,
          cueSheet: res.data.cueSheet ?? null,
          language: res.data.language ?? studio.performanceLanguage,
          languageLabel: res.data.languageLabel,
        };
        studio.setVoiceTrackForScene(mv.sceneId, vTrack);
        if (isCurrentActive) {
          studio.setVoiceAudition(vTrack);
        }
        voiceUrlByScene[mv.sceneId] = vTrack.audioDataUrl;
        synthesizedCount += 1;
      }

      setAudioProgress({
        active: true,
        percent: 72,
        stage: "Mixing spoken cast dialogue over orchestral score...",
      });

      const result = await stitchMasterPerformanceToWavBlob({
        movements: targetMovements.map((m) => ({
          act: m.act,
          label: `${m.act}, ${m.sceneNumber} — ${m.title}`,
          score: m.score,
          musicDataUrl: studio.renderedSuite[m.sceneId]?.audioDataUrl ?? null,
          voiceDataUrl: voiceUrlByScene[m.sceneId] ?? null,
          cueSheet: studio.renderedVoiceSuite[m.sceneId]?.cueSheet ?? m.score.cueSheet ?? null,
        })),
        transitionMode: studio.transitionMode,
        entractePauseSec: studio.entractePauseSec,
        normalizeLoudness: studio.normalizeLoudness,
        practicum: studio.practicumConfig,
        onProgress: (cur, tot, lbl) => {
          setAudioProgress({
            active: true,
            percent: Math.min(94, 72 + Math.round((cur / Math.max(1, tot)) * 20)),
            stage: `Mixing movement ${cur}/${tot}: ${lbl}`,
          });
        },
      });

      await decodeAndBindAudio(
        result.dataUrl,
        `Staged Play (Orchestra + Actor Voices · ${scopeLabel})`,
        "audio/wav",
        "stitched_master"
      );
      setStatusNote(
        `Loaded full staged performance audio with all actor voices${
          synthesizedCount > 0 ? ` (${synthesizedCount} newly voiced)` : " (cached)"
        }.`
      );
      setAudioProgress({
        active: true,
        percent: 100,
        stage: "Full Staged Performance Audio (Orchestra + Voices) ready.",
      });
      setTimeout(
        () => setAudioProgress({ active: false, percent: 0, stage: "" }),
        1200
      );
    } catch (err) {
      setAudioProgress({ active: false, percent: 0, stage: "" });
      setErrorBanner(
        err instanceof Error
          ? err.message
          : "Staged performance audio rendering failed."
      );
    }
  };

  const handleUploadLocalAudio = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorBanner(null);
    setAudioProgress({
      active: true,
      percent: 35,
      stage: `Reading ${file.name}...`,
    });
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () =>
          typeof reader.result === "string"
            ? resolve(reader.result)
            : reject(new Error("Could not read local audio file."));
        reader.onerror = () =>
          reject(new Error("Failed reading uploaded audio file."));
        reader.readAsDataURL(file);
      });
      setAudioProgress({
        active: true,
        percent: 80,
        stage: "Decoding audio waveform...",
      });
      await decodeAndBindAudio(
        dataUrl,
        `Imported: ${file.name}`,
        file.type || "audio/wav",
        "uploaded"
      );
      setAudioProgress({
        active: true,
        percent: 100,
        stage: "Local audio loaded.",
      });
      setTimeout(
        () => setAudioProgress({ active: false, percent: 0, stage: "" }),
        1000
      );
    } catch (err) {
      setAudioProgress({ active: false, percent: 0, stage: "" });
      setErrorBanner(
        err instanceof Error ? err.message : "Failed importing audio file."
      );
    } finally {
      e.target.value = "";
    }
  };

  // --- Phase B Opt-In Cloud Visual Actions (Never auto-run; Venue-aware in 3D Cinema Mode) ---
  const handleSynthesizeKeyframePlate = async (forceOptIn = false) => {
    if (!cloudVisualOptIn && !forceOptIn) return;
    if (forceOptIn && !cloudVisualOptIn) setCloudVisualOptIn(true);
    setErrorBanner(null);
    const venueSpec = getVenueSpec(directorConfig.venueId);
    setPlateProgress({
      active: true,
      percent: 14,
      stage: `Drafting ${venueSpec.shortLabel} cinema keyframe plate...`,
    });

    const ticker = window.setInterval(() => {
      setPlateProgress((prev) =>
        prev.active && prev.percent < 86
          ? { ...prev, percent: prev.percent + 6 }
          : prev
      );
    }, 900);

    try {
      const p = activeScore.psychometrics;
      const castEmotionSummary = activeScore.staves
        .slice(0, 5)
        .map(
          (st) =>
            `${st.actorName} (${
              st.psychometricDossier?.discourse ?? "Presence"
            })`
        )
        .join(", ");

      const combinedArtDirection = [
        venueSpec.aiPromptContext,
        artDirection.trim(),
        directorConfig.customVenuePrompt.trim(),
      ]
        .filter(Boolean)
        .join(". ");

      const res = await postJsonWithRetry<{
        model: string;
        interactionId: string | null;
        mimeType: string;
        imageDataUrl: string;
        promptUsed: string;
        createdAtIso: string;
        error?: string;
      }>("/api/visual/keyframe", {
        title: studio.title,
        visualMode,
        scope,
        scopeLabel,
        dominantRegister: activeScore.dominantRegister,
        discourse:
          activeActorStave?.psychometricDossier?.discourse ?? "Master",
        setting: `${venueSpec.label} — ${activeMovement?.setting || studio.playSetting}`,
        keySignature: `${activeScore.keyRoot} ${activeScore.mode}`,
        styleName: activeScore.style.name,
        castEmotionSummary,
        trauma: p.trauma,
        entropy: p.entropy,
        stability: p.stability,
        customArtDirection: combinedArtDirection,
      });

      window.clearInterval(ticker);
      if (!res.ok) {
        throw new Error(
          res.data?.error ||
            `Keyframe plate synthesis failed (HTTP ${res.status}).`
        );
      }

      setPlateProgress({
        active: true,
        percent: 94,
        stage: "Saving Keyframe Plate to Archival Vault...",
      });

      const asset: SavedVisualAsset = {
        key: `plate_${Date.now().toString(36)}`,
        playKey,
        playTitle: studio.title,
        scope,
        scopeLabel,
        kind: "keyframe_plate",
        name: `${studio.title} — ${venueSpec.shortLabel} Plate`,
        mimeType: res.data.mimeType,
        dataUrl: res.data.imageDataUrl,
        model: res.data.model,
        interactionId: res.data.interactionId,
        promptUsed: res.data.promptUsed,
        byteLength: Math.round((res.data.imageDataUrl.length * 3) / 4),
        updatedAt: Date.now(),
      };

      await saveVisualAsset(asset);
      if (userUid && asset.dataUrl) {
        void (async () => {
          try {
            const plateBlob = await (await fetch(asset.dataUrl)).blob();
            const ext = asset.mimeType.includes("webp")
              ? "webp"
              : asset.mimeType.includes("jpeg") || asset.mimeType.includes("jpg")
              ? "jpg"
              : "png";
            await uploadLargeProfileFile({
              ownerId: userUid,
              file: plateBlob,
              fileName: `${asset.name}.${ext}`,
              mimeType: asset.mimeType || "image/png",
              category: "stage_visual",
              playKey: asset.playKey,
              description: `${asset.playTitle} · ${asset.scopeLabel}`,
              deterministicKey: `vis_${asset.key}`,
            });
          } catch {
            // Best-effort cloud backup alongside local vault
          }
        })();
      }
      setActivePlate(asset);
      setLayers((prev) => ({ ...prev, showCinemaBackdrop: true }));
      if (visualMode === "cinema") {
        setDirectorConfig((prev) => ({
          ...prev,
          backdropMode: "ai_plate_blend",
        }));
      }
      await refreshLibraryAndVault();

      setPlateProgress({
        active: true,
        percent: 100,
        stage: "Keyframe Plate ready and composited behind 3D sculpture.",
      });
      setStatusNote(`Saved ${venueSpec.shortLabel} Keyframe Plate (${res.data.model}).`);
      setTimeout(
        () => setPlateProgress({ active: false, percent: 0, stage: "" }),
        1400
      );
    } catch (err) {
      window.clearInterval(ticker);
      setPlateProgress({ active: false, percent: 0, stage: "" });
      setErrorBanner(
        err instanceof Error
          ? err.message
          : "Keyframe plate synthesis failed."
      );
    }
  };

  const handleSynthesizeCinemaClip = async (
    extendLast = false,
    forceOptIn = false
  ) => {
    if (!cloudVisualOptIn && !forceOptIn) return;
    if (forceOptIn && !cloudVisualOptIn) setCloudVisualOptIn(true);
    setErrorBanner(null);

    const venueSpec = getVenueSpec(directorConfig.venueId);
    const controller = new AbortController();
    cinemaAbortRef.current = controller;

    setCinemaProgress({
      active: true,
      percent: 5,
      stage: extendLast
        ? "Preparing multi-turn Omni cinema continuation..."
        : `Submitting opt-in ${venueSpec.shortLabel} cinema backdrop job...`,
    });

    try {
      const p = activeScore.psychometrics;
      const castEmotionSummary = activeScore.staves
        .slice(0, 5)
        .map(
          (st) =>
            `${st.actorName} (${
              st.psychometricDossier?.discourse ?? "Presence"
            })`
        )
        .join(", ");

      const combinedMotion = [
        venueSpec.aiPromptContext,
        artDirection.trim(),
        directorConfig.customVenuePrompt.trim(),
      ]
        .filter(Boolean)
        .join(". ");

      const payload: Record<string, unknown> = {
        title: studio.title,
        visualMode,
        scope,
        scopeLabel,
        dominantRegister: activeScore.dominantRegister,
        discourse:
          activeActorStave?.psychometricDossier?.discourse ?? "Master",
        setting: `${venueSpec.label} — ${activeMovement?.setting || studio.playSetting}`,
        styleName: activeScore.style.name,
        castEmotionSummary,
        trauma: p.trauma,
        entropy: p.entropy,
        stability: p.stability,
        duration: cinemaDuration,
        resolution: cinemaResolution,
        motionDirection: combinedMotion,
      };

      if (extendLast && activeCinema?.interactionId) {
        payload.previousInteractionId = activeCinema.interactionId;
      } else if (animateFromKeyframe && activePlate?.dataUrl) {
        const parsed = extractBase64FromDataUrl(activePlate.dataUrl);
        payload.keyframeBase64 = parsed.base64;
        payload.keyframeMimeType = parsed.mimeType;
      }

      const res = await runAsyncMediaJob<{
        model?: string;
        interactionId?: string | null;
        promptUsed?: string;
        byteLength?: number;
      }>("/api/visual/cinema", payload, {
        signal: controller.signal,
        onProgress: (pct, stage) => {
          setCinemaProgress({
            active: true,
            percent: pct,
            stage,
            detail: `${cinemaDuration} · ${cinemaResolution}`,
          });
        },
      });

      if (!res.ok || !res.data.mediaDataUrl) {
        throw new Error(
          res.data?.error ||
            `Gemini Omni Flash cinema synthesis failed (HTTP ${res.status}).`
        );
      }

      const asset: SavedVisualAsset = {
        key: `cinema_${Date.now().toString(36)}`,
        playKey,
        playTitle: studio.title,
        scope,
        scopeLabel,
        kind: "cinema_clip",
        name: extendLast
          ? `${studio.title} — Extended Cinema (${cinemaDuration})`
          : `${studio.title} — ${venueSpec.shortLabel} Cinema (${cinemaDuration})`,
        mimeType: res.data.mimeType || "video/mp4",
        dataUrl: res.data.mediaDataUrl,
        model: res.data.model || "gemini-omni-1.2-flash",
        interactionId: res.data.interactionId ?? null,
        promptUsed: res.data.promptUsed ?? "",
        byteLength: res.data.byteLength ?? res.data.mediaBlob?.size ?? 0,
        updatedAt: Date.now(),
      };

      await saveVisualAsset(asset);
      setActiveCinema(asset);
      setLayers((prev) => ({ ...prev, showCinemaBackdrop: true }));
      if (visualMode === "cinema") {
        setDirectorConfig((prev) => ({
          ...prev,
          backdropMode: "ai_cinema_blend",
        }));
      }
      await refreshLibraryAndVault();
      setStatusNote(
        `Saved ${venueSpec.shortLabel} Omni Cinema Clip (${cinemaDuration}, ${cinemaResolution}).`
      );
      setTimeout(
        () => setCinemaProgress({ active: false, percent: 0, stage: "" }),
        1500
      );
    } catch (err) {
      setCinemaProgress({ active: false, percent: 0, stage: "" });
      setErrorBanner(
        err instanceof Error ? err.message : "Cinema synthesis failed."
      );
    } finally {
      cinemaAbortRef.current = null;
    }
  };

  // --- Full Combined Audio + Visual HD Archival Film Export (1080p/720p 3D Cinema or 2D Diagnostic) ---
  const handleRenderCombinedArchivalFilm = async () => {
    setErrorBanner(null);
    const isCinema3D = visualMode === "cinema";
    const glCanvas = isCinema3D ? cinemaStageRef.current?.getWebGLCanvas() : null;
    if (isCinema3D && !glCanvas) {
      setErrorBanner("3D Cinema Stage is not ready.");
      return;
    }
    if (!isCinema3D && !canvasRef.current) {
      setErrorBanner("Observatory canvas is not ready.");
      return;
    }
    if (typeof MediaRecorder === "undefined") {
      setErrorBanner(
        "This browser does not support MediaRecorder concert film capture."
      );
      return;
    }

    let audioBuffer = decodedBufferRef.current;
    const audioLabel = activeAudio?.label ?? `Exact Score WAV — ${scopeLabel}`;
    if (!audioBuffer) {
      setFilmProgress({
        active: true,
        percent: 4,
        stage: "Synthesizing Exact Score WAV before film capture...",
      });
      const rendered = await renderScoreToWavDataUrl(activeScore, {
        sampleRate: 24000,
        practicum: studio.practicumConfig,
      });
      await decodeAndBindAudio(
        rendered.audioDataUrl,
        audioLabel,
        "audio/wav",
        "exact_score_wav"
      );
      audioBuffer = decodedBufferRef.current;
    }

    if (!audioBuffer) {
      setFilmProgress({ active: false, percent: 0, stage: "" });
      setErrorBanner("Unable to prepare audio stream for film rendering.");
      return;
    }

    stopPlayback(true);
    filmAbortFlagRef.current = false;

    if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
      audioCtxRef.current = createInteractiveAudioContext();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === "suspended") await ctx.resume();

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.34;
    analyserRef.current = analyser;

    const mediaDest = ctx.createMediaStreamDestination();
    const src = ctx.createBufferSource();
    src.buffer = audioBuffer;
    src.connect(analyser);
    analyser.connect(mediaDest);
    if (monitorAudioDuringExport) {
      analyser.connect(ctx.destination);
    }

    if (backdropVideoRef.current) {
      backdropVideoRef.current.currentTime = 0;
      void backdropVideoRef.current.play().catch(() => {});
    }

    const venueSpec = getVenueSpec(directorConfig.venueId);
    const targetW = isCinema3D && exportResolution === "1080p" ? 1920 : 1280;
    const targetH = isCinema3D && exportResolution === "1080p" ? 1080 : 720;
    const resolutionTag = isCinema3D
      ? exportResolution === "1080p"
        ? "1080p HD"
        : "720p HD"
      : "720p Diagnostic";

    let exportCanvas: HTMLCanvasElement;
    let exportCtx: CanvasRenderingContext2D | null = null;
    let exportRafId = 0;
    let recordingActive = true;
    const posterDataUrl = isCinema3D
      ? cinemaStageRef.current?.capturePosterDataUrl(640, 360) ?? undefined
      : undefined;

    if (isCinema3D && glCanvas) {
      exportCanvas = document.createElement("canvas");
      exportCanvas.width = targetW;
      exportCanvas.height = targetH;
      exportCtx = exportCanvas.getContext("2d");
    } else {
      exportCanvas = canvasRef.current!;
    }

    const duration = audioBuffer.duration;
    const pumpExportFrame = () => {
      if (!recordingActive) return;
      if (isCinema3D && exportCtx && glCanvas) {
        cinemaStageRef.current?.renderSyncFrame();
        const curT = currentTimeRef.current;
        compositeCinemaExportFrame(
          exportCtx,
          glCanvas,
          targetW,
          targetH,
          directorConfig,
          {
            playTitle: studio.title,
            author: studio.author,
            sceneLabel: scopeLabel,
            venueLabel: venueSpec.label,
            presetName: activePresetName,
            castNames,
            currentTimeSec: curT,
            durationSec: duration,
            activeCue: resolveActiveSubtitleCue(subtitleCues, curT),
            isPlaying: true,
          }
        );
      }
      exportRafId = window.requestAnimationFrame(pumpExportFrame);
    };

    if (isCinema3D) {
      pumpExportFrame();
    }

    const canvasStream = exportCanvas.captureStream(30);
    const combinedStream = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...mediaDest.stream.getAudioTracks(),
    ]);

    const mimeType = pickSupportedRecorderMime();
    const recorder = new MediaRecorder(combinedStream, {
      mimeType,
      videoBitsPerSecond:
        isCinema3D && exportResolution === "1080p" ? 8_000_000 : 4_800_000,
      audioBitsPerSecond: 192_000,
    });
    filmRecorderRef.current = recorder;

    const chunks: Blob[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    let progressTimer = 0;

    const finishPromise = new Promise<Blob | null>((resolve) => {
      recorder.onstop = () => {
        recordingActive = false;
        window.cancelAnimationFrame(exportRafId);
        window.clearInterval(progressTimer);
        if (filmAbortFlagRef.current) {
          resolve(null);
        } else {
          resolve(new Blob(chunks, { type: mimeType }));
        }
      };
    });

    playbackOffsetRef.current = 0;
    currentTimeRef.current = 0;
    playbackStartCtxTimeRef.current = ctx.currentTime;
    sourceNodeRef.current = src;
    isPlayingRef.current = true;
    setIsPlaying(true);

    setFilmProgress({
      active: true,
      percent: 6,
      stage: isCinema3D
        ? `Filming ${targetW}×${targetH} Cinema Master in ${venueSpec.shortLabel} (${formatClock(duration)})...`
        : `Recording beat-locked Diagnostic film (${formatClock(duration)})...`,
      detail: `00:00 / ${formatClock(duration)}`,
    });

    recorder.start(250);
    src.start(0);

    progressTimer = window.setInterval(() => {
      const elapsed = Math.min(
        duration,
        Math.max(0, ctx.currentTime - playbackStartCtxTimeRef.current)
      );
      const pct = Math.min(96, Math.max(6, Math.round((elapsed / duration) * 94)));
      setFilmProgress({
        active: true,
        percent: pct,
        stage: isCinema3D
          ? `Capturing ${targetW}×${targetH} 3D Cinema frames, subtitles & stereo PCM...`
          : "Capturing synchronized 1280×720 calculus frames & stereo PCM...",
        detail: `${formatClock(elapsed)} / ${formatClock(duration)}`,
      });
    }, 180);

    src.onended = () => {
      if (recorder.state !== "inactive") {
        recorder.stop();
      }
      sourceNodeRef.current = null;
      isPlayingRef.current = false;
      setIsPlaying(false);
    };

    const recordedBlob = await finishPromise;
    filmRecorderRef.current = null;
    canvasStream.getTracks().forEach((t) => t.stop());

    if (!recordedBlob) {
      setFilmProgress({ active: false, percent: 0, stage: "" });
      setStatusNote("Combined Archival Film rendering cancelled.");
      return;
    }

    setFilmProgress({
      active: true,
      percent: 98,
      stage: "Archiving finished HD concert film into local Vault...",
    });

    const modeSuffix = isCinema3D
      ? `${venueSpec.shortLabel} Cinema Master`
      : "Diagnostic Film";
    const savedFilm: SavedConcertFilm = {
      key: `film_${Date.now().toString(36)}`,
      playKey,
      playTitle: studio.title,
      scope,
      scopeLabel,
      name: `${studio.title} — ${scopeLabel} (${modeSuffix})`,
      mimeType: recordedBlob.type || mimeType,
      durationSec: duration,
      audioSourceLabel: audioLabel,
      hasCinemaBackdrop: Boolean(
        isCinema3D
          ? directorConfig.backdropMode !== "venue_3d" &&
              (activeCinema || activePlate)
          : layers.showCinemaBackdrop && (activeCinema || activePlate)
      ),
      resolutionLabel: resolutionTag,
      venueLabel: isCinema3D ? venueSpec.label : "Diagnostic Observatory",
      directorPresetName: isCinema3D ? activePresetName : undefined,
      thumbnailDataUrl: posterDataUrl,
      blob: recordedBlob,
      byteLength: recordedBlob.size,
      updatedAt: Date.now(),
    };

    await saveConcertFilm(savedFilm);
    if (userUid && recordedBlob.size > 0) {
      void (async () => {
        try {
          const ext = savedFilm.mimeType.includes("mp4") ? "mp4" : "webm";
          await uploadLargeProfileFile({
            ownerId: userUid,
            file: recordedBlob,
            fileName: `${savedFilm.name}.${ext}`,
            mimeType: savedFilm.mimeType || "video/webm",
            category: "concert_film",
            playKey: savedFilm.playKey,
            description: `${savedFilm.venueLabel || "Observatory"} · ${savedFilm.resolutionLabel}`,
            deterministicKey: `film_${savedFilm.key}`,
          });
        } catch {
          // Best-effort cloud backup alongside local vault
        }
      })();
    }
    await refreshLibraryAndVault();
    setVaultTab("films");
    setPreviewFilmUrl({
      key: savedFilm.key,
      name: savedFilm.name,
      url: URL.createObjectURL(recordedBlob),
    });

    setFilmProgress({
      active: true,
      percent: 100,
      stage: `HD Film archived in local Vault (${resolutionTag}, ${formatBytes(
        recordedBlob.size
      )}).`,
      detail: formatClock(duration),
    });
    setStatusNote(
      `Rendered & archived "${savedFilm.name}" (${resolutionTag}, ${formatBytes(
        recordedBlob.size
      )}).`
    );
    setTimeout(
      () => setFilmProgress({ active: false, percent: 0, stage: "" }),
      1800
    );
  };

  const handleCancelFilmRender = () => {
    filmAbortFlagRef.current = true;
    stopPlayback(true);
    if (filmRecorderRef.current && filmRecorderRef.current.state !== "inactive") {
      filmRecorderRef.current.stop();
    }
  };

  // Load any saved Firestore script or preset play into the Studio/Observatory context
  const handleSelectSavedPlay = (script: SavedPlayScript) => {
    stopPlayback(true);
    setActiveAudio(null);
    decodedBufferRef.current = null;
    studio.loadPlayIntoStudio({
      id: script.id,
      title: script.title,
      author: script.author,
      theme: script.theme,
      playIntro: script.playIntro,
      playSetting: script.playSetting,
      scenes: script.scenes,
      scriptText: script.sourceText,
      styleId: script.styleId,
      keyRoot: script.keyRoot,
      timeSignature: script.timeSignature,
      singText: script.singText,
      vocalStyle: script.vocalStyle,
      psychometrics: script.psychometrics,
      actors: script.actors,
      takes: script.takes,
    });
    setStatusNote(`Loaded "${script.title}" from Library into Observatory.`);
  };

  const handleSelectPresetPlay = (presetId: string) => {
    const preset = SCENARIO_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    stopPlayback(true);
    setActiveAudio(null);
    decodedBufferRef.current = null;
    studio.loadPlayIntoStudio({
      id: null,
      title: preset.title,
      author: preset.author,
      theme: preset.theme,
      playIntro: preset.playIntro,
      playSetting: preset.playSetting,
      scenes: preset.scenes,
      styleId: preset.styleId,
      keyRoot: preset.keyRoot,
      timeSignature: preset.timeSignature,
      singText: preset.singText,
      vocalStyle: preset.vocalStyle,
      psychometrics: preset.psychometrics,
      actors: preset.actors,
    });
    setStatusNote(`Loaded repertory work "${preset.title}" into Observatory.`);
  };

  // Cached scene audio entries for the currently loaded play
  const cachedMusicEntries = useMemo(
    () =>
      Object.entries(studio.renderedSuite).map(([sceneKey, track]) => {
        const sc = studio.scenes.find((s) => s.id === sceneKey);
        return {
          sceneKey,
          label: sc
            ? `${sc.act}, ${sc.sceneNumber} — ${sc.title}`
            : `Scene ${sceneKey}`,
          track,
        };
      }),
    [studio.renderedSuite, studio.scenes]
  );

  const cachedVoiceEntries = useMemo(
    () =>
      Object.entries(studio.renderedVoiceSuite).map(([sceneKey, track]) => {
        const sc = studio.scenes.find((s) => s.id === sceneKey);
        return {
          sceneKey,
          label: sc
            ? `${sc.act}, ${sc.sceneNumber} Voices`
            : `Voices ${sceneKey}`,
          track,
        };
      }),
    [studio.renderedVoiceSuite, studio.scenes]
  );

  const platesList = useMemo(
    () => visualAssets.filter((a) => a.kind === "keyframe_plate"),
    [visualAssets]
  );
  const cinemaList = useMemo(
    () => visualAssets.filter((a) => a.kind === "cinema_clip"),
    [visualAssets]
  );

  const triggerDownloadUrl = (url: string, filename: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="w-full">
      {/* Observatory Header & Scope Bar */}
      <div className="mb-5 flex flex-col gap-4 border-b border-[var(--ui-border)] pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-[var(--ui-accent)]">
            3D Cinema Production Stage &amp; Archival Concert Film Studio
          </p>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--ui-ink)] sm:text-3xl">
            {studio.title}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--ui-ink-secondary)]">
            <span>{studio.author}</span>
            <span aria-hidden="true">·</span>
            <span>{scopeLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {activeScore.keyRoot} {activeScore.mode} ({activeScore.tempo} BPM)
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-[#0F766E]">
              {visualMode === "cinema"
                ? `3D Cinema Stage · ${getVenueSpec(directorConfig.venueId).label}`
                : "2D Diagnostic View · Calculus & Waveforms"}
            </span>
          </div>
        </div>

        {/* Visual Mode Toggle (Cinema Stage Default / Diagnostic View Toggle) + Wide Stage + Scope Control */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Visual presentation mode"
            className="inline-flex items-center rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-0.5"
          >
            <button
              type="button"
              onClick={() => {
                setVisualMode("cinema");
                setBackdropOpacity((prev) => (prev < 0.72 ? 0.78 : prev));
              }}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                visualMode === "cinema"
                  ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                  : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
              }`}
            >
              <Clapperboard className="h-3.5 w-3.5" />
              <span>Cinema Stage</span>
            </button>
            <button
              type="button"
              onClick={() => setVisualMode("diagnostic")}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                visualMode === "diagnostic"
                  ? "bg-[var(--ui-inverse-bg)] text-[var(--ui-inverse-ink)]"
                  : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Diagnostic View</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink-secondary)] hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-ink)]"
            title={sidebarOpen ? "Collapse Library sidebar for wide screening" : "Show Library & Audio sidebar"}
          >
            {sidebarOpen ? (
              <>
                <PanelLeftClose className="h-3.5 w-3.5" />
                <span>Wide Stage</span>
              </>
            ) : (
              <>
                <PanelLeftOpen className="h-3.5 w-3.5" />
                <span>Show Library</span>
              </>
            )}
          </button>

          <div className="inline-flex items-center rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-0.5">
            {(
              [
                { id: "part", label: "Part" },
                { id: "scene", label: "Scene" },
                { id: "act", label: "Act" },
                { id: "play", label: "Entire Play" },
              ] as Array<{ id: ObservatoryScopeKind; label: string }>
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setScope(item.id)}
                className={`whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                  scope === item.id
                    ? "bg-[var(--ui-inverse-bg)] text-[var(--ui-inverse-ink)]"
                    : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {scope === "part" && (
            <select
              aria-label="Select character part"
              value={effectiveActorId}
              onChange={(e) => setSelectedActorId(e.target.value)}
              className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-ink)]"
            >
              {activeScore.staves.map((st) => (
                <option key={st.actorId} value={st.actorId}>
                  {st.actorName} ({st.instrument.name})
                </option>
              ))}
            </select>
          )}

          {scope === "scene" && studio.scenes.length > 1 && (
            <select
              aria-label="Select active scene"
              value={studio.activeSceneIndex}
              onChange={(e) => studio.selectScene(Number(e.target.value))}
              className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-ink)]"
            >
              {studio.scenes.map((sc, idx) => (
                <option key={sc.id} value={idx}>
                  {sc.act}, {sc.sceneNumber} — {sc.title}
                </option>
              ))}
            </select>
          )}

          {scope === "act" && (
            <select
              aria-label="Select active act"
              value={effectiveActName}
              onChange={(e) => setSelectedActName(e.target.value)}
              className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-ink)]"
            >
              {uniqueActs.map((act) => (
                <option key={act} value={act}>
                  {act}
                </option>
              ))}
            </select>
          )}

          <Link
            href="/studio"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
          >
            <span>Return to Studio</span>
          </Link>
        </div>
      </div>

      {/* Global Status & Error Feedback */}
      {errorBanner && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B]">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="shrink-0 font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}
      {statusNote && !errorBanner && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3.5 py-2 text-xs text-[var(--ui-ink-secondary)]">
          <span>{statusNote}</span>
          <button
            type="button"
            onClick={() => setStatusNote(null)}
            className="shrink-0 text-[var(--ui-accent)] underline"
          >
            Clear
          </button>
        </div>
      )}

      {/* Asymmetric Split Cinema & Diagnostic Console */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* LEFT CONTROL COLUMN: Library, Decoupled Audio Pipeline & Opt-In Cloud Visuals */}
        {sidebarOpen && (
        <aside className="space-y-4 lg:col-span-4">
          {/* 1. Saved Library Loader with Cached Audio Indicators */}
          <section className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderOpen className="h-4 w-4 text-[var(--ui-accent)]" />
                <h2 className="text-sm font-semibold text-[var(--ui-ink)]">
                  01. Saved Library &amp; Cached Audio
                </h2>
              </div>
              <button
                type="button"
                onClick={() => void refreshLibraryAndVault()}
                disabled={loadingLibrary}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
              >
                <RefreshCw
                  className={`h-3 w-3 ${loadingLibrary ? "animate-spin" : ""}`}
                />
                <span>Refresh</span>
              </button>
            </div>

            <p className="mb-3 text-xs text-[var(--ui-ink-secondary)]">
              Load any saved play or repertory score. Plays with cached audio
              can be visualized and rendered into archival film immediately with
              zero audio regeneration cost.
            </p>

            <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
              {savedScripts.map((script) => {
                const pk = normalizePlayCacheKey(script.id, script.title);
                const cached = audioIndex[pk];
                const isCurrent = studio.activeScriptId === script.id;
                return (
                  <button
                    key={script.id}
                    type="button"
                    onClick={() => handleSelectSavedPlay(script)}
                    className={`w-full rounded border px-2.5 py-2 text-left transition-colors ${
                      isCurrent
                        ? "border-[var(--ui-accent)] bg-[var(--ui-bg)]"
                        : "border-[var(--ui-border)] bg-[var(--ui-surface)] hover:border-[var(--ui-border-strong)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-[var(--ui-ink)]">
                        {script.title}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] tabular-nums text-[var(--ui-ink-secondary)]">
                        {script.scenes.length} sc
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[var(--ui-ink-secondary)]">
                      <span className="truncate">{script.author}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          cached && cached.totalTracks > 0
                            ? "font-medium text-[#0F766E]"
                            : "text-[var(--ui-ink-muted)]"
                        }
                      >
                        {cached && cached.totalTracks > 0
                          ? `${cached.musicSceneKeys.length} music · ${cached.voiceSceneKeys.length} voice cached`
                          : "Score ready (render WAV locally)"}
                      </span>
                    </div>
                  </button>
                );
              })}

              {SCENARIO_PRESETS.map((preset) => {
                const pk = normalizePlayCacheKey(null, preset.title);
                const cached = audioIndex[pk];
                const isCurrent =
                  !studio.activeScriptId && studio.title === preset.title;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPresetPlay(preset.id)}
                    className={`w-full rounded border px-2.5 py-2 text-left transition-colors ${
                      isCurrent
                        ? "border-[var(--ui-accent)] bg-[var(--ui-bg)]"
                        : "border-[var(--ui-border)] bg-[var(--ui-surface)] hover:border-[var(--ui-border-strong)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-[var(--ui-ink)]">
                        {preset.title}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] tabular-nums text-[var(--ui-ink-secondary)]">
                        {preset.scenes.length} sc
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[var(--ui-ink-secondary)]">
                      <span className="truncate">Repertory · {preset.author}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          cached && cached.totalTracks > 0
                            ? "font-medium text-[#0F766E]"
                            : "text-[var(--ui-ink-muted)]"
                        }
                      >
                        {cached && cached.totalTracks > 0
                          ? `${cached.musicSceneKeys.length} music · ${cached.voiceSceneKeys.length} voice cached`
                          : "Instant local score"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Audio Source Selection (Decoupled from Video Generation) */}
          <section className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Music className="h-4 w-4 text-[var(--ui-accent)]" />
                <h2 className="text-sm font-semibold text-[var(--ui-ink)]">
                  02. Audio Driver (No Video Cost)
                </h2>
              </div>
              <span className="font-mono text-[11px] tabular-nums text-[var(--ui-ink-secondary)]">
                {activeAudio ? formatClock(activeAudio.durationSec) : "No audio"}
              </span>
            </div>

            {activeAudio && (
              <div className="mb-3 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-2.5 py-2 text-xs text-[var(--ui-ink)]">
                <div className="font-semibold">Active Audio Track</div>
                <div className="mt-0.5 truncate text-[11px] text-[var(--ui-ink-secondary)]">
                  {activeAudio.label}
                </div>
              </div>
            )}

            {/* Existing Cached Scene Audio from Studio/Library */}
            {(cachedMusicEntries.length > 0 || cachedVoiceEntries.length > 0) && (
              <div className="mb-3 space-y-1.5">
                <div className="text-[11px] font-medium text-[var(--ui-ink-secondary)]">
                  Already Rendered in Library (Instant Load):
                </div>
                <div className="max-h-32 space-y-1 overflow-y-auto">
                  {cachedMusicEntries.map((item) => (
                    <button
                      key={`m-${item.sceneKey}`}
                      type="button"
                      onClick={() =>
                        void decodeAndBindAudio(
                          item.track.audioDataUrl,
                          `Cached Music: ${item.label}`,
                          item.track.mimeType,
                          "cached_music"
                        )
                      }
                      className="flex w-full items-center justify-between rounded border border-[var(--ui-border)] px-2.5 py-1.5 text-left text-xs hover:border-[#0F766E]"
                    >
                      <span className="truncate font-medium text-[var(--ui-ink)]">
                        {item.label}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-[#0F766E]">
                        Load Music
                      </span>
                    </button>
                  ))}
                  {cachedVoiceEntries.map((item) => (
                    <button
                      key={`v-${item.sceneKey}`}
                      type="button"
                      onClick={() =>
                        void decodeAndBindAudio(
                          item.track.audioDataUrl,
                          `Cached Voices: ${item.label}`,
                          "audio/wav",
                          "cached_voice"
                        )
                      }
                      className="flex w-full items-center justify-between rounded border border-[var(--ui-border)] px-2.5 py-1.5 text-left text-xs hover:border-[#0F766E]"
                    >
                      <span className="truncate font-medium text-[var(--ui-ink)]">
                        {item.label}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-[#0F766E]">
                        Load Voices
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                disabled={audioProgress.active}
                onClick={() => void handleRenderStagedAudioWithVoices()}
                className="btn-sheen inline-flex w-full items-center justify-center gap-1.5 rounded-[var(--ui-radius-card)] bg-[var(--ui-accent)] px-3 py-2 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)] disabled:opacity-50"
              >
                <Mic2 className="h-3.5 w-3.5" />
                <span>
                  Render Full Staged Audio (Orchestra + All Actor Voices)
                </span>
              </button>

              <button
                type="button"
                disabled={audioProgress.active}
                onClick={() => void handleRenderExactScoreWav()}
                className="btn-sheen inline-flex w-full items-center justify-center gap-1.5 rounded-[var(--ui-radius-card)] border border-[var(--ui-ink)] bg-[var(--ui-inverse-bg)] px-3 py-2 text-xs font-medium text-[var(--ui-inverse-ink)] hover:bg-[#292524] disabled:opacity-50"
              >
                <Music className="h-3.5 w-3.5" />
                <span>Synthesize Instrumental Score WAV Only (Local, Free)</span>
              </button>

              <button
                type="button"
                disabled={audioProgress.active}
                onClick={() => void handleRenderStitchedScopeAudio()}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-2 text-xs font-medium text-[var(--ui-ink)] transition-colors hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)] disabled:opacity-50"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>
                  Stitch {scope === "act" ? effectiveActName : "Full Play"} Master
                  WAV (Uses Cached Audio)
                </span>
              </button>

              <label className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-ink-secondary)] transition-colors hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-ink)]">
                <Upload className="h-3.5 w-3.5" />
                <span>Import Local Audio File (.wav / .mp3)</span>
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(e) => void handleUploadLocalAudio(e)}
                  className="hidden"
                />
              </label>
            </div>

            {audioProgress.active && (
              <div className="mt-3">
                <PercentageProgressBar
                  percent={audioProgress.percent}
                  stage={audioProgress.stage}
                  label="Audio Preparation"
                  accent="crimson"
                />
              </div>
            )}
          </section>

          {/* 3. Phase B: Strictly Opt-In Cloud Visual Synthesis */}
          <section className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[var(--ui-accent)]" />
                <h2 className="text-sm font-semibold text-[var(--ui-ink)]">
                  03. Cloud Cinema Backdrop (Opt-In)
                </h2>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--ui-ink)]">
                <input
                  type="checkbox"
                  checked={cloudVisualOptIn}
                  onChange={(e) => setCloudVisualOptIn(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[var(--ui-accent)]"
                />
                <span>{cloudVisualOptIn ? "Enabled" : "Off"}</span>
              </label>
            </div>

            <div className="mb-3 flex items-start gap-2 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-2.5 text-[11px] text-[var(--ui-ink-secondary)]">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
              <span>
                Cost Guard active: Gemini image and video models are never
                invoked automatically. Enable this switch only when you wish to
                synthesize an optional Keyframe Plate or Omni Cinema backdrop.
              </span>
            </div>

            {cloudVisualOptIn && (
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--ui-ink-secondary)]">
                    Optional Curatorial Art Direction
                  </label>
                  <input
                    type="text"
                    value={artDirection}
                    onChange={(e) => setArtDirection(e.target.value)}
                    placeholder="e.g. Dark obsidian cathedral shafts, suspended brass rings"
                    className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-ink)]"
                  />
                </div>

                {/* Keyframe Plate (Nano Banana 3) */}
                <button
                  type="button"
                  disabled={plateProgress.active || cinemaProgress.active}
                  onClick={() => void handleSynthesizeKeyframePlate()}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded border border-[var(--ui-ink)] bg-[var(--ui-surface)] px-3 py-2 text-xs font-medium text-[var(--ui-ink)] hover:bg-[var(--ui-bg)] disabled:opacity-50"
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  <span>Synthesize 16:9 Keyframe Plate (Nano Banana 3)</span>
                </button>

                {plateProgress.active && (
                  <PercentageProgressBar
                    percent={plateProgress.percent}
                    stage={plateProgress.stage}
                    label="Keyframe Plate Synthesis"
                    accent="amber"
                  />
                )}

                {/* Omni Flash Cinema Video */}
                <div className="border-t border-[var(--ui-border)] pt-3">
                  <div className="mb-2 grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-[11px] text-[var(--ui-ink-secondary)]">
                        Clip Duration
                      </label>
                      <select
                        value={cinemaDuration}
                        onChange={(e) =>
                          setCinemaDuration(
                            e.target.value as "5s" | "8s" | "10s"
                          )
                        }
                        className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-1 text-xs text-[var(--ui-ink)]"
                      >
                        <option value="5s">5 seconds (Lowest cost)</option>
                        <option value="8s">8 seconds (Standard)</option>
                        <option value="10s">10 seconds (Extended)</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-[var(--ui-ink-secondary)]">
                        Resolution
                      </label>
                      <select
                        value={cinemaResolution}
                        onChange={(e) =>
                          setCinemaResolution(
                            e.target.value as "720p" | "1080p"
                          )
                        }
                        className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-1 text-xs text-[var(--ui-ink)]"
                      >
                        <option value="720p">720p HD (Fast)</option>
                        <option value="1080p">1080p Full HD</option>
                      </select>
                    </div>
                  </div>

                  {activePlate && (
                    <label className="mb-2 flex cursor-pointer items-center gap-2 text-[11px] text-[var(--ui-ink-secondary)]">
                      <input
                        type="checkbox"
                        checked={animateFromKeyframe}
                        onChange={(e) =>
                          setAnimateFromKeyframe(e.target.checked)
                        }
                        className="h-3.5 w-3.5 accent-[var(--ui-accent)]"
                      />
                      <span>
                        Animate active Keyframe Plate ({activePlate.name.slice(0, 28)})
                      </span>
                    </label>
                  )}

                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      disabled={cinemaProgress.active || plateProgress.active}
                      onClick={() => void handleSynthesizeCinemaClip(false)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded bg-[var(--ui-accent)] px-3 py-2 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)] disabled:opacity-50"
                    >
                      <Video className="h-3.5 w-3.5" />
                      <span>
                        Synthesize Cinema Backdrop (Omni Flash · {cinemaDuration})
                      </span>
                    </button>

                    {activeCinema?.interactionId && (
                      <button
                        type="button"
                        disabled={cinemaProgress.active || plateProgress.active}
                        onClick={() => void handleSynthesizeCinemaClip(true)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-1.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-50"
                      >
                        <Film className="h-3.5 w-3.5" />
                        <span>Extend Active Cinema Clip (+{cinemaDuration})</span>
                      </button>
                    )}
                  </div>

                  {cinemaProgress.active && (
                    <div className="mt-2.5">
                      <PercentageProgressBar
                        percent={cinemaProgress.percent}
                        stage={cinemaProgress.stage}
                        detail={cinemaProgress.detail}
                        label="Gemini Omni Flash Cinema"
                        accent="crimson"
                        onCancel={() => cinemaAbortRef.current?.abort()}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        </aside>
        )}

        {/* CENTER/RIGHT MAIN VIEWPORT STAGE & FULL COMBINED FILM RENDERER */}
        <main className={`space-y-4 ${sidebarOpen ? "lg:col-span-8" : "lg:col-span-12"}`}>
          {/* Obsidian 3D Cinema / Diagnostic Viewport */}
          <section className="overflow-hidden rounded border border-[#1E293B] bg-[#07090E] text-[#F8FAFC]">
            {/* Top Viewport Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E293B] bg-[#0B0E17] px-3.5 py-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    isPlaying ? pausePlayback() : void startPlayback()
                  }
                  disabled={filmProgress.active}
                  className="inline-flex items-center gap-1.5 rounded bg-[#06B6D4] px-3 py-1.5 text-xs font-semibold text-[#07090E] hover:bg-[#22D3EE] disabled:opacity-50"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      <span>Play Preview</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => stopPlayback(true)}
                  disabled={filmProgress.active}
                  className="inline-flex items-center gap-1 rounded border border-[#334155] px-2.5 py-1.5 text-xs text-[#CBD5E1] hover:border-[#94A3B8] hover:text-[#F8FAFC] disabled:opacity-50"
                >
                  <Square className="h-3 w-3" />
                  <span>Reset</span>
                </button>
                <span className="font-mono text-xs tabular-nums text-[#94A3B8]">
                  {formatClock(currentTimeSec)} / {formatClock(totalDurationSec)}
                </span>
              </div>

              {/* Mode-Aware Presentation Controls & Theater Fullscreen */}
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#CBD5E1]">
                {visualMode === "diagnostic" ? (
                  (
                    [
                      { key: "showTopology", label: "Topology" },
                      { key: "showWaveform", label: "Waveforms" },
                      { key: "showMathemeHud", label: "Calculus HUD" },
                      { key: "showCinemaBackdrop", label: "Backdrop" },
                    ] as Array<{
                      key: keyof ObservatoryLayerToggles;
                      label: string;
                    }>
                  ).map((item) => (
                    <label
                      key={item.key}
                      className="inline-flex cursor-pointer items-center gap-1"
                    >
                      <input
                        type="checkbox"
                        checked={layers[item.key]}
                        onChange={(e) =>
                          setLayers((prev) => ({
                            ...prev,
                            [item.key]: e.target.checked,
                          }))
                        }
                        className="h-3 w-3 accent-[#06B6D4]"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))
                ) : (
                  <>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-amber-300/90">
                      {getVenueSpec(directorConfig.venueId).shortLabel} · {activePresetName}
                    </span>
                    <label className="inline-flex cursor-pointer items-center gap-1">
                      <input
                        type="checkbox"
                        checked={directorConfig.letterbox}
                        onChange={(e) =>
                          setDirectorConfig((prev) => ({
                            ...prev,
                            letterbox: e.target.checked,
                          }))
                        }
                        className="h-3 w-3 accent-[#F59E0B]"
                      />
                      <span>2.39:1</span>
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1">
                      <input
                        type="checkbox"
                        checked={directorConfig.showSubtitles}
                        onChange={(e) =>
                          setDirectorConfig((prev) => ({
                            ...prev,
                            showSubtitles: e.target.checked,
                          }))
                        }
                        className="h-3 w-3 accent-[#F59E0B]"
                      />
                      <span>Subtitles</span>
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1">
                      <input
                        type="checkbox"
                        checked={directorConfig.showOpeningTitle}
                        onChange={(e) =>
                          setDirectorConfig((prev) => ({
                            ...prev,
                            showOpeningTitle: e.target.checked,
                          }))
                        }
                        className="h-3 w-3 accent-[#F59E0B]"
                      />
                      <span>Titles</span>
                    </label>
                  </>
                )}

                {visualMode === "diagnostic" && (activePlate || activeCinema) && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[#94A3B8]">Opacity</span>
                    <input
                      type="range"
                      aria-label="Backdrop opacity"
                      min={0.1}
                      max={0.85}
                      step={0.05}
                      value={backdropOpacity}
                      onChange={(e) =>
                        setBackdropOpacity(Number(e.target.value))
                      }
                      className="h-1.5 w-16 accent-[#06B6D4]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setActivePlate(null);
                        setActiveCinema(null);
                      }}
                      className="text-[10px] text-[#F43F5E] hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => void toggleTheaterFullscreen()}
                  title="Project stage in Theater Fullscreen"
                  className="inline-flex items-center gap-1 rounded border border-[#334155] px-2 py-1 text-[11px] text-[#E2E8F0] transition-colors hover:border-[#94A3B8] hover:text-white"
                >
                  {isTheaterFullscreen ? (
                    <Minimize2 className="h-3 w-3" />
                  ) : (
                    <Maximize2 className="h-3 w-3" />
                  )}
                  <span>Theater</span>
                </button>
              </div>
            </div>

            {/* 16:9 Real-Time 3D Cinema Stage OR 2D Diagnostic Canvas (Supports Fullscreen Theater Projection) */}
            <div
              ref={stageWrapperRef}
              className={`group relative bg-black ${
                isCssTheaterFallback
                  ? "fixed inset-0 z-50 flex h-[100dvh] w-screen items-center justify-center"
                  : isTheaterFullscreen
                    ? "flex h-screen w-screen items-center justify-center"
                    : "w-full aspect-video"
              }`}
            >
              {visualMode === "cinema" ? (
                <ObservatoryCinemaStage3D
                  ref={cinemaStageRef}
                  config={directorConfig}
                  audioFrameRef={cinemaAudioFrameRef}
                  playTitle={studio.title}
                  author={studio.author}
                  sceneLabel={scopeLabel}
                  presetName={activePresetName}
                  castNames={castNames}
                  subtitleCues={subtitleCues}
                  aiPlateDataUrl={activePlate?.dataUrl ?? null}
                  aiCinemaVideoRef={backdropVideoRef}
                />
              ) : (
                <canvas
                  ref={canvasRef}
                  width={1280}
                  height={720}
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const norm = (e.clientX - rect.left) / Math.max(1, rect.width);
                    hoverNormXRef.current = Math.max(0, Math.min(1, norm));
                  }}
                  onMouseLeave={() => {
                    hoverNormXRef.current = null;
                  }}
                  onClick={(e) => {
                    if (filmProgress.active) return;
                    if (isTheaterFullscreen) {
                      if (isPlaying) pausePlayback();
                      else void startPlayback();
                      return;
                    }
                    const rect = e.currentTarget.getBoundingClientRect();
                    const norm = (e.clientX - rect.left) / Math.max(1, rect.width);
                    const targetSec =
                      Math.max(0, Math.min(1, norm)) * totalDurationSec;
                    currentTimeRef.current = targetSec;
                    playbackOffsetRef.current = targetSec;
                    setCurrentTimeSec(targetSec);
                    if (isPlaying) {
                      void startPlayback(targetSec);
                    }
                  }}
                  className={`block ${
                    isTheaterFullscreen
                      ? "max-h-full max-w-full aspect-video cursor-pointer"
                      : "h-full w-full cursor-crosshair"
                  }`}
                />
              )}

              {/* Loading Progress Prelude Overlay (shown only during long AI synthesis or when manually enabled) */}
              {showBorromeanVideoOverlay && (
                <div
                  onClick={() => {
                    if (!activeLoadingPrelude && !filmProgress.active) {
                      void startPlayback();
                    }
                  }}
                  className={`absolute inset-0 overflow-hidden bg-[#090B0E] transition-opacity duration-700 ${
                    activeLoadingPrelude
                      ? "pointer-events-none opacity-100"
                      : "cursor-pointer opacity-100"
                  }`}
                >
                  <video
                    src="/assets/borromean-prelude-loop.mp4"
                    poster="/assets/borromean-prelude-poster.jpg"
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="auto"
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-x-0 inset-y-6 flex flex-col items-center justify-between px-6">
                    <div className="text-center">
                      <p className="font-display text-lg font-medium tracking-[0.06em] text-[#F4EBDC]/90 sm:text-2xl">
                        {studio.title}
                      </p>
                    </div>
                    <div className="flex flex-col items-center gap-2.5">
                      <p className="font-mono-tabular text-[11px] tracking-[0.12em] text-[#DFD5C3]/85">
                        {activeLoadingPrelude
                          ? activeLoadingPrelude.caption
                          : `${studio.author ? `${studio.author} · ` : ""}${scopeLabel}`}
                      </p>
                      {activeLoadingPrelude && (
                        <div className="h-[2px] w-64 overflow-hidden rounded-full bg-white/15">
                          <div
                            className="h-full bg-gradient-to-r from-[#C8A670] to-[#FAF3E6] transition-all duration-300"
                            style={{
                              width: `${Math.max(
                                4,
                                Math.min(100, Math.round(activeLoadingPrelude.progress * 100))
                              )}%`,
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Hover-Only Minimal Transport Overlay during Theater Fullscreen (zero backdrop-blur over WebGL) */}
              {isTheaterFullscreen && (
                <div className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-white/15 bg-[#090b10]/90 px-4 py-2 text-xs text-white">
                    <button
                      type="button"
                      onClick={() =>
                        isPlaying ? pausePlayback() : void startPlayback()
                      }
                      className="inline-flex items-center gap-1.5 font-medium text-white hover:text-slate-300"
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="h-3.5 w-3.5" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5" />
                          <span>Play</span>
                        </>
                      )}
                    </button>
                    <span className="font-mono text-[11px] tabular-nums text-white/70">
                      {formatClock(currentTimeSec)} /{" "}
                      {formatClock(totalDurationSec)}
                    </span>
                    <button
                      type="button"
                      onClick={() => void toggleTheaterFullscreen()}
                      className="inline-flex items-center gap-1 border-l border-white/15 pl-3 text-white/80 hover:text-white"
                    >
                      <Minimize2 className="h-3.5 w-3.5" />
                      <span>Exit Theater</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Interactive Timeline Scrubber & Sub-50ms A/V Sync Calibration */}
            <div className="flex flex-wrap items-center gap-3 border-t border-[#1E293B] bg-[#0B0E17] px-3.5 py-2">
              <input
                type="range"
                aria-label="Timeline scrubber"
                min={0}
                max={Math.max(1, totalDurationSec)}
                step={0.1}
                value={Math.min(totalDurationSec, currentTimeSec)}
                disabled={filmProgress.active}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  currentTimeRef.current = val;
                  playbackOffsetRef.current = val;
                  setCurrentTimeSec(val);
                  if (isPlaying) {
                    void startPlayback(val);
                  }
                }}
                className="h-1.5 min-w-[140px] flex-1 accent-[#F59E0B]"
              />
              <span className="font-mono text-[11px] tabular-nums text-[#94A3B8]">
                {totalDurationSec > 0
                  ? `${Math.round((currentTimeSec / totalDurationSec) * 100)}%`
                  : "0%"}
              </span>
              <div
                className="flex items-center gap-1.5 border-l border-[#1E293B] pl-3 text-[11px] text-[#94A3B8]"
                title="Fine-tune audio-visual sync offset for external speakers or theater projection"
              >
                <span>A/V Trim</span>
                <input
                  type="range"
                  aria-label="Audio-visual sync offset in milliseconds"
                  min={-300}
                  max={300}
                  step={10}
                  value={avOffsetMs}
                  onChange={(e) => setAvOffsetMs(Number(e.target.value))}
                  className="h-1.5 w-16 accent-[#F59E0B]"
                />
                <span className="w-12 text-right font-mono tabular-nums text-[#CBD5E1]">
                  {avOffsetMs > 0 ? `+${avOffsetMs}` : avOffsetMs}ms
                </span>
              </div>
            </div>

            {/* Collapsible 6-Pillar Bottom Director Console (Cinema Stage Mode) */}
            {visualMode === "cinema" && (
              <CinemaDirectorDock
                config={directorConfig}
                onChange={setDirectorConfig}
                collapsed={dockCollapsed}
                onToggleCollapse={() => setDockCollapsed((prev) => !prev)}
                activePresetId={activePresetId}
                activePresetName={activePresetName}
                cloudPresets={cloudPresets}
                isSignedIn={Boolean(userUid)}
                presetBusy={presetBusy}
                onSelectHousePreset={handleSelectHousePreset}
                onSelectCloudPreset={handleSelectCloudPreset}
                onSaveCloudPreset={handleSaveCloudPreset}
                onDeleteCloudPreset={handleDeleteCloudPreset}
                hasAiPlate={Boolean(activePlate)}
                hasAiCinema={Boolean(activeCinema)}
                aiPlateLoading={plateProgress.active}
                aiCinemaLoading={cinemaProgress.active}
                onGenerateAiPlate={() => void handleSynthesizeKeyframePlate(true)}
                onGenerateAiCinema={() => void handleSynthesizeCinemaClip(false, true)}
                exportResolution={exportResolution}
                onExportResolutionChange={setExportResolution}
                audioSyncOffsetMs={avOffsetMs}
                onAudioSyncOffsetChange={setAvOffsetMs}
                liveVoiceLevel={liveVoiceLevel}
                liveOrchestraLevel={liveOrchestraLevel}
              />
            )}
          </section>

          {/* FULL COMBINED AUDIO + VISUAL ARCHIVAL CONCERT FILM RENDERER */}
          <section className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-sm font-semibold text-[var(--ui-ink)]">
                  {visualMode === "cinema"
                    ? `Render ${exportResolution === "1080p" ? "1080p Full HD" : "720p HD"} Cinema Film Master`
                    : "Full Combined Audio + Visual Archival Film Export"}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--ui-ink-secondary)]">
                  {visualMode === "cinema"
                    ? `Captures your real-time 3D ${getVenueSpec(directorConfig.venueId).label} stage, kinetic Thom Fold sculpture, luminous 3D audio overlay, 2.39:1 letterbox, title cards, and synced speaker subtitles locked to stereo audio and saved in your local HD Film Vault.`
                    : "Captures the live 1280×720 McKenney–Lacan diagnostic canvas (plus any selected Keyframe or Omni Cinema backdrop) locked frame-for-frame with your active stereo audio into a downloadable concert video saved in your Vault."}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setMonitorAudioDuringExport((prev) => !prev)
                  }
                  title="Toggle speaker monitoring during capture"
                  className="inline-flex items-center gap-1 rounded border border-[var(--ui-border)] px-2.5 py-2 text-xs text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                >
                  {monitorAudioDuringExport ? (
                    <Volume2 className="h-3.5 w-3.5" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" />
                  )}
                  <span>{monitorAudioDuringExport ? "Monitor On" : "Muted"}</span>
                </button>

                <button
                  type="button"
                  disabled={
                    filmProgress.active ||
                    audioProgress.active ||
                    cinemaProgress.active
                  }
                  onClick={() => void handleRenderCombinedArchivalFilm()}
                  className="btn-sheen inline-flex items-center gap-1.5 whitespace-nowrap rounded-[var(--ui-radius-card)] bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)] disabled:opacity-50"
                >
                  <Film className="h-3.5 w-3.5" />
                  <span>
                    {visualMode === "cinema"
                      ? "Render Theatrical Cinema Film"
                      : "Render Combined Archival Film"}
                  </span>
                </button>
              </div>
            </div>

            {filmProgress.active && (
              <div className="mt-3">
                <PercentageProgressBar
                  percent={filmProgress.percent}
                  stage={filmProgress.stage}
                  detail={filmProgress.detail}
                  label="Combined Audio + Visual Film Muxing"
                  accent="emerald"
                  onCancel={handleCancelFilmRender}
                />
              </div>
            )}

            {/* Inline Preview Player for Newly Rendered or Selected Vault Film */}
            {previewFilmUrl && (
              <div className="mt-4 rounded border border-[#1E293B] bg-[#07090E] p-3 text-[#F8FAFC]">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-semibold">
                    Archival Film Preview — {previewFilmUrl.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        triggerDownloadUrl(
                          previewFilmUrl.url,
                          `${previewFilmUrl.name
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, "-")}.webm`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded bg-[#06B6D4] px-2.5 py-1 text-[11px] font-semibold text-[#07090E]"
                    >
                      <Download className="h-3 w-3" />
                      <span>Download Video</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(previewFilmUrl.url);
                        setPreviewFilmUrl(null);
                      }}
                      className="text-xs text-[#94A3B8] hover:text-[#F8FAFC]"
                    >
                      Close
                    </button>
                  </div>
                </div>
                <video
                  src={previewFilmUrl.url}
                  controls
                  className="aspect-video w-full rounded bg-black"
                />
              </div>
            )}
          </section>

          {/* ARCHIVAL MEDIA & FILM VAULT (Full Management: Play, Load, Rename, Download, Delete) */}
          <section className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ui-border)] pb-2.5">
              <div>
                <h2 className="text-sm font-semibold text-[var(--ui-ink)]">
                  Archival Media &amp; Concert Film Vault
                </h2>
                <div className="text-[11px] text-[var(--ui-ink-secondary)]">
                  Manage combined films, opt-in visual plates, Omni cinema
                  clips, and cached play audio independently.
                </div>
              </div>

              <div className="inline-flex items-center rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-0.5">
                {(
                  [
                    {
                      id: "films",
                      label: `Films (${concertFilms.length})`,
                    },
                    {
                      id: "plates",
                      label: `Plates (${platesList.length})`,
                    },
                    {
                      id: "cinema",
                      label: `Cinema (${cinemaList.length})`,
                    },
                    {
                      id: "audio",
                      label: `Audio (${
                        cachedMusicEntries.length + cachedVoiceEntries.length
                      })`,
                    },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setVaultTab(t.id)}
                    className={`whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                      vaultTab === t.id
                        ? "bg-[var(--ui-inverse-bg)] text-[var(--ui-inverse-ink)]"
                        : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Vault Tab 1: Combined Concert Films */}
            {vaultTab === "films" && (
              <div className="space-y-2">
                {concertFilms.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[var(--ui-ink-muted)]">
                    No combined concert films archived yet. Load audio and click
                    &ldquo;Render Combined Archival Film&rdquo; above to capture
                    your first synchronized film.
                  </p>
                ) : (
                  concertFilms.map((film) => (
                    <div
                      key={film.key}
                      className="flex flex-col gap-3 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        {film.thumbnailDataUrl && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={film.thumbnailDataUrl}
                            alt={film.name}
                            className="h-14 w-24 shrink-0 rounded border border-zinc-700/60 object-cover bg-black"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          {renamingKey === film.key ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={renameDraft}
                                onChange={(e) => setRenameDraft(e.target.value)}
                                className="w-full max-w-xs rounded border border-[var(--ui-accent)] bg-[var(--ui-surface)] px-2 py-1 text-xs"
                              />
                              <button
                                type="button"
                                onClick={async () => {
                                  await renameConcertFilm(film.key, renameDraft);
                                  setRenamingKey(null);
                                  await refreshLibraryAndVault();
                                }}
                                className="rounded bg-[var(--ui-inverse-bg)] px-2 py-1 text-[11px] font-medium text-[var(--ui-inverse-ink)]"
                              >
                                Save
                              </button>
                            </div>
                          ) : (
                            <div className="truncate text-xs font-semibold text-[var(--ui-ink)]">
                              {film.name}
                            </div>
                          )}
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--ui-ink-secondary)]">
                            {film.resolutionLabel && (
                              <>
                                <span className="font-mono font-medium text-[var(--ui-accent)]">
                                  {film.resolutionLabel}
                                </span>
                                <span aria-hidden="true">·</span>
                              </>
                            )}
                            {film.venueLabel && (
                              <>
                                <span>{film.venueLabel}</span>
                                <span aria-hidden="true">·</span>
                              </>
                            )}
                            <span className="font-mono tabular-nums">
                              {formatClock(film.durationSec)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {formatBytes(film.byteLength)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{film.audioSourceLabel}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            if (previewFilmUrl?.url) {
                              URL.revokeObjectURL(previewFilmUrl.url);
                            }
                            setPreviewFilmUrl({
                              key: film.key,
                              name: film.name,
                              url: URL.createObjectURL(film.blob),
                            });
                          }}
                          className="inline-flex items-center gap-1 rounded bg-[var(--ui-inverse-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--ui-inverse-ink)]"
                        >
                          <Play className="h-3 w-3" />
                          <span>Play</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const url = URL.createObjectURL(film.blob);
                            triggerDownloadUrl(
                              url,
                              `${film.name
                                .toLowerCase()
                                .replace(/[^a-z0-9]+/g, "-")}.webm`
                            );
                            setTimeout(() => URL.revokeObjectURL(url), 4000);
                          }}
                          className="inline-flex items-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-1 text-[11px] text-[var(--ui-ink)]"
                        >
                          <Download className="h-3 w-3" />
                          <span>Export</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingKey(film.key);
                            setRenameDraft(film.name);
                          }}
                          title="Rename film"
                          className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-1 text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteConcertFilm(film.key);
                            if (previewFilmUrl?.key === film.key) {
                              URL.revokeObjectURL(previewFilmUrl.url);
                              setPreviewFilmUrl(null);
                            }
                            await refreshLibraryAndVault();
                          }}
                          title="Delete film"
                          className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-1 text-[var(--ui-ink-secondary)] hover:text-[#991B1B]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Vault Tab 2 & 3: Keyframe Plates & Omni Cinema Clips */}
            {(vaultTab === "plates" || vaultTab === "cinema") && (
              <div className="space-y-2">
                {(vaultTab === "plates" ? platesList : cinemaList).length ===
                0 ? (
                  <p className="py-6 text-center text-xs text-[var(--ui-ink-muted)]">
                    No{" "}
                    {vaultTab === "plates"
                      ? "keyframe plates"
                      : "Omni cinema clips"}{" "}
                    saved yet. Enable the opt-in Cloud Cinema Backdrop switch on
                    the left when you wish to synthesize one.
                  </p>
                ) : (
                  (vaultTab === "plates" ? platesList : cinemaList).map(
                    (asset) => (
                      <div
                        key={asset.key}
                        className="flex flex-col gap-2 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          {asset.kind === "keyframe_plate" ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={asset.dataUrl}
                              alt={asset.name}
                              className="h-12 w-20 shrink-0 rounded border border-[var(--ui-border-strong)] object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-20 shrink-0 items-center justify-center rounded border border-[#1E293B] bg-[#07090E] text-[#06B6D4]">
                              <Video className="h-5 w-5" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            {renamingKey === asset.key ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={renameDraft}
                                  onChange={(e) =>
                                    setRenameDraft(e.target.value)
                                  }
                                  className="w-full max-w-xs rounded border border-[var(--ui-accent)] bg-[var(--ui-surface)] px-2 py-1 text-xs"
                                />
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await renameVisualAsset(
                                      asset.key,
                                      renameDraft
                                    );
                                    setRenamingKey(null);
                                    await refreshLibraryAndVault();
                                  }}
                                  className="rounded bg-[var(--ui-inverse-bg)] px-2 py-1 text-[11px] font-medium text-[var(--ui-inverse-ink)]"
                                >
                                  Save
                                </button>
                              </div>
                            ) : (
                              <div className="truncate text-xs font-semibold text-[var(--ui-ink)]">
                                {asset.name}
                              </div>
                            )}
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--ui-ink-secondary)]">
                              <span>{asset.model}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {formatBytes(asset.byteLength)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              if (asset.kind === "keyframe_plate") {
                                setActivePlate(asset);
                                setActiveCinema(null);
                              } else {
                                setActiveCinema(asset);
                              }
                              setLayers((prev) => ({
                                ...prev,
                                showCinemaBackdrop: true,
                              }));
                              setStatusNote(
                                `Loaded "${asset.name}" onto Observatory backdrop.`
                              );
                            }}
                            className="rounded bg-[var(--ui-inverse-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--ui-inverse-ink)]"
                          >
                            Load on Stage
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              triggerDownloadUrl(
                                asset.dataUrl,
                                `${asset.name
                                  .toLowerCase()
                                  .replace(/[^a-z0-9]+/g, "-")}.${
                                  asset.kind === "keyframe_plate" ? "png" : "mp4"
                                }`
                              )
                            }
                            className="inline-flex items-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-1 text-[11px] text-[var(--ui-ink)]"
                          >
                            <Download className="h-3 w-3" />
                            <span>Save</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRenamingKey(asset.key);
                              setRenameDraft(asset.name);
                            }}
                            title="Rename asset"
                            className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-1 text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteVisualAsset(asset.key);
                              if (activePlate?.key === asset.key)
                                setActivePlate(null);
                              if (activeCinema?.key === asset.key)
                                setActiveCinema(null);
                              await refreshLibraryAndVault();
                            }}
                            title="Delete asset"
                            className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-1 text-[var(--ui-ink-secondary)] hover:text-[#991B1B]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )
                  )
                )}
              </div>
            )}

            {/* Vault Tab 4: Cached Play Audio */}
            {vaultTab === "audio" && (
              <div className="space-y-2">
                {cachedMusicEntries.length === 0 &&
                cachedVoiceEntries.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[var(--ui-ink-muted)]">
                    No cached Studio music or voice renders found for &ldquo;
                    {studio.title}&rdquo;. Render audio in Studio or click
                    &ldquo;Synthesize Exact Score WAV&rdquo; on the left.
                  </p>
                ) : (
                  <>
                    {cachedMusicEntries.map((item) => (
                      <div
                        key={`vault-m-${item.sceneKey}`}
                        className="flex items-center justify-between gap-2 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-2.5 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-semibold text-[var(--ui-ink)]">
                            {item.label}
                          </div>
                          <div className="text-[11px] text-[var(--ui-ink-secondary)]">
                            Music Render · {item.track.model} ·{" "}
                            {formatBytes(item.track.byteLength)}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              void decodeAndBindAudio(
                                item.track.audioDataUrl,
                                `Cached Music: ${item.label}`,
                                item.track.mimeType,
                                "cached_music"
                              )
                            }
                            className="rounded bg-[var(--ui-inverse-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--ui-inverse-ink)]"
                          >
                            Process in Observatory
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              triggerDownloadUrl(
                                item.track.audioDataUrl,
                                `${item.sceneKey}-music.${
                                  item.track.mimeType.includes("wav")
                                    ? "wav"
                                    : "mp3"
                                }`
                              )
                            }
                            className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-1 text-[11px]"
                          >
                            Download
                          </button>
                        </div>
                      </div>
                    ))}
                    {cachedVoiceEntries.map((item) => (
                      <div
                        key={`vault-v-${item.sceneKey}`}
                        className="flex items-center justify-between gap-2 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-2.5 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-semibold text-[var(--ui-ink)]">
                            {item.label}
                          </div>
                          <div className="text-[11px] text-[var(--ui-ink-secondary)]">
                            Dramatic Voices · {item.track.mode}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              void decodeAndBindAudio(
                                item.track.audioDataUrl,
                                `Cached Voices: ${item.label}`,
                                "audio/wav",
                                "cached_voice"
                              )
                            }
                            className="rounded bg-[var(--ui-inverse-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--ui-inverse-ink)]"
                          >
                            Process in Observatory
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              triggerDownloadUrl(
                                item.track.audioDataUrl,
                                `${item.sceneKey}-voices.wav`
                              )
                            }
                            className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-1 text-[11px]"
                          >
                            Download
                          </button>
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
