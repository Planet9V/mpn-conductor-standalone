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
  AlertCircle,
  BookmarkCheck,
  ChevronDown,
  Download,
  FileAudio,
  FileCode,
  FileText,
  Languages,
  Layers,
  ListMusic,
  Loader2,
  Maximize2,
  Mic2,
  Music,
  Pause,
  Play,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Square,
  Theater,
  Volume2,
  Wand2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useAuth, useStudio } from "@/context/AppProviders";
import {
  DRAMATIC_VOICE_CAST,
  INSTRUMENTS,
  KEY_ROOTS,
  ORCHESTRATION_STYLES,
  PERFORMANCE_LANGUAGES,
  SCENARIO_PRESETS,
  TIME_SIGNATURES,
  VOCAL_FACH_LIST,
  VOCAL_PERFORMANCE_MODES,
  VOCAL_STYLES,
  analyzeTextPsychometrics,
  applyAiComposedMeasures,
  buildDefaultVocalProfileForMode,
  compileLyriaOrchestrationPrompt,
  computeCounterfactualDelta,
  computeLyapunovExponent,
  exportScoreToMidi,
  generateOrchestratedScore,
  getPerformanceLanguageSpec,
  recommendVocalFachForActor,
  recommendVoiceForActor,
  resolveActorVocalProfile,
  type ActorConfig,
  type AiComposedStavePayload,
  type DramaticVoiceName,
  type EngravingTier,
  type GenreCategory,
  type InstrumentFamily,
  type LyriaModelId,
  type PerformanceLanguageId,
  type PsychometricAudioMod,
  type VocalFach,
  type VocalPerformanceMode,
  type VocalStyle,
} from "@/lib/psychometric-calculus";
import {
  extractPerformanceLibretto,
  formatSceneForDisplay,
  type DialogueCueSheet,
} from "@/lib/play-script-parser";
import {
  getScoreTotalDurationSec,
  mapCumulativeBeatToTimeSec,
  mapTimeSecToMeasureAndBeat,
  partitionCueSheetIntoDramaticBeats,
} from "@/lib/dialogue-tempo-map";
import { exportScoreToPdf } from "@/lib/pdf-exporter";
import {
  listUserScripts,
  saveUserScript,
  type SavedPlayScript,
} from "@/lib/firestore-service";
import {
  MPNPlaybackEngine,
  renderScoreToWavDataUrl,
  type PlaybackPosition,
} from "@/lib/playback-engine";
import { runAsyncAudioJob, runAsyncJsonJob } from "@/lib/safe-fetch";
import {
  buildSceneMovementSpec,
  concatenateMusicTracksToMasterBlob,
  concatenateSuiteWavTracksToWavBlob,
  mixMusicAndVoiceScenesToWavBlob,
  toRomanNumeral,
} from "@/lib/suite-audio";
import {
  classifyGenerationError,
  clearGenerationAuditRecords,
  createAuditRecordId,
  estimatePayloadBytes,
  loadGenerationAuditRecords,
  saveGenerationAuditRecord,
  type GenerationAuditRecord,
  type GenerationCastAuditEntry,
  type GenerationStageEvent,
} from "@/lib/generation-audit-log";
import { ScoreCanvas } from "./ScoreCanvas";
import { DialecticTopologyPanel } from "./DialecticTopologyPanel";
import { ScorePopoutModal } from "./ScorePopoutModal";
import { MeasureDerivationCard } from "./MeasureDerivationCard";
import { PsychometricDrawer } from "./PsychometricDrawer";
import { GottmanDyadMatrix } from "./GottmanDyadMatrix";
import { LivePerturbationPodium } from "./LivePerturbationPodium";
import { MasterPerformancePanel } from "./MasterPerformancePanel";
import { PracticumQualityDeck } from "./PracticumQualityDeck";
import { GenreQaJuryPanel } from "./GenreQaJuryPanel";
import { GenerationAuditPanel } from "./GenerationAuditPanel";
import { CloudSessionsBar } from "./CloudSessionsBar";
import { VelvetAccordion } from "./VelvetDisclosure";
import { applyPracticumRefinements } from "@/lib/practicum-musicality";

type ConservatoryDeckTab =
  | "practicum"
  | "genre_qa"
  | "timeline"
  | "podium"
  | "gottman";

type StudioGenerationScope = "active_scene" | "single_act" | "entire_play";
type StudioGenerationMode = "music" | "voices" | "both";
type MusicEngineMode = "score_exact" | "lyria";

const GENRE_CATEGORY_ORDER: GenreCategory[] = [
  "Classical & Symphonic",
  "Theatrical & Choral",
  "Jazz & Noir",
  "Folk & Acoustic",
  "Electronic & Ambient",
  "Art Rock & Avant-Garde",
];

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function ConductorWorkspace() {
  const { user, authReady, signIn } = useAuth();
  const studio = useStudio();

  const [savedScripts, setSavedScripts] = useState<SavedPlayScript[]>([]);

  // Core Music & Voice Production Controls (simple, unambiguous defaults)
  const [generationScope, setGenerationScope] =
    useState<StudioGenerationScope>("active_scene");
  const [selectedActOverride, setSelectedActOverride] = useState<string | null>(
    null
  );
  const [musicEngine, setMusicEngine] =
    useState<MusicEngineMode>("score_exact");
  const [lyriaModel, setLyriaModel] = useState<LyriaModelId>(
    "lyria-3-pro-preview"
  );
  const [directorNote, setDirectorNote] = useState("");

  // Generation progress & feedback
  const [activeGenerationMode, setActiveGenerationMode] =
    useState<StudioGenerationMode | null>(null);
  const [suiteProgress, setSuiteProgress] = useState<{
    current: number;
    total: number;
    label: string;
  } | null>(null);
  const [renderStage, setRenderStage] = useState("");
  const [renderError, setRenderError] = useState<string | null>(null);
  const [renderNotice, setRenderNotice] = useState<string | null>(null);
  const [isMixingMaster, setIsMixingMaster] = useState(false);
  const cancelRef = useRef(false);

  // UI disclosures (advanced tools stay cleanly tucked away until opened)
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showDialectic, setShowDialectic] = useState(false);
  const [showPromptPreview, setShowPromptPreview] = useState(false);
  const [showAuditLog, setShowAuditLog] = useState(false);
  const [auditRecords, setAuditRecords] = useState<GenerationAuditRecord[]>([]);
  const [scorePopoutOpen, setScorePopoutOpen] = useState(false);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setAuditRecords(loadGenerationAuditRecords());
    });
    const onStorage = () => setAuditRecords(loadGenerationAuditRecords());
    window.addEventListener("storage", onStorage);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  // McKenney-Lacan Bar Inspector & Per-Character Psychometric Drawer (live A/B)
  const [inspectedCell, setInspectedCell] = useState<{
    actorId: string;
    measureIndex: number;
  } | null>(null);
  const [psychometricDrawer, setPsychometricDrawer] = useState<{
    open: boolean;
    actorId: string | null;
    baselineActors: ActorConfig[];
    draftActors: ActorConfig[];
    compareMode: "A" | "B";
  }>({
    open: false,
    actorId: null,
    baselineActors: [],
    draftActors: [],
    compareMode: "B",
  });

  // Cloud Save & Script Translation state
  const [isSaving, setIsSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [isTranslatingScript, setIsTranslatingScript] = useState(false);

  // Live Score Web Audio Playback (Exact Score Audio)
  const engineRef = useRef<MPNPlaybackEngine | null>(null);
  const [notationPos, setNotationPos] = useState<PlaybackPosition>({
    isPlaying: false,
    currentMeasure: 0,
    currentBeat: 0,
    totalBeats: 64,
    progress: 0,
  });
  const [mutedActors, setMutedActors] = useState<Set<string>>(new Set());
  const [soloActorId, setSoloActorId] = useState<string | null>(null);
  const [volume, setVolume] = useState(0.85);
  const [zoom, setZoom] = useState(1.08);

  // Optional Lyria MP3 <audio> element (used only when playing a Lyria 3 recording)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [continuousSuitePlay, setContinuousSuitePlay] = useState(true);
  const pendingAutoplayRef = useRef(false);

  // Character Voices <audio> element & mixing controls
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const voiceAudition = studio.voiceAudition;
  const [syncVoiceWithMusic, setSyncVoiceWithMusic] = useState(true);
  const [voiceOffsetSec, setVoiceOffsetSec] = useState(0.5);
  const [musicBedLevel, setMusicBedLevel] = useState(0.42);
  const [voiceIsSpeaking, setVoiceIsSpeaking] = useState(false);
  const [voiceCurrentTime, setVoiceCurrentTime] = useState(0);
  const [voiceDuration, setVoiceDuration] = useState(0);

  // Load user's saved plays from Firestore when signed in
  useEffect(() => {
    if (!authReady || !user?.uid) return;
    let active = true;
    listUserScripts(user.uid)
      .then((list) => {
        if (active) setSavedScripts(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [authReady, user?.uid]);

  const visibleSavedScripts = user ? savedScripts : [];

  // Lock individual character voices consistently across all scenes in an Act/Play
  const canonicalActors = useMemo(() => {
    const usedVoices = new Set<DramaticVoiceName>();
    return studio.actors.map((a, idx) => {
      const assigned = a.voiceName || recommendVoiceForActor(a, idx, usedVoices);
      usedVoices.add(assigned);
      return { ...a, voiceName: assigned };
    });
  }, [studio.actors]);

  // Cue-stripped spoken dialogue for active scene
  const performanceLibretto = useMemo(
    () =>
      extractPerformanceLibretto({
        rawText: studio.scriptText,
        staging: studio.stagingContext,
      }),
    [studio.scriptText, studio.stagingContext]
  );

  // Live Multi-Stave Conductor Score (base calculus + AI-composed or audio-transcribed staves)
  const score = useMemo(() => {
    const sceneTitleSuffix = studio.activeScene
      ? ` — ${studio.activeScene.act}, ${studio.activeScene.sceneNumber}: ${studio.activeScene.title}`
      : "";
    const prevScene =
      studio.activeSceneIndex > 0
        ? studio.scenes[studio.activeSceneIndex - 1]
        : null;
    const cont = studio.activeContinuity;
    const priorLyapunov =
      cont?.priorLyapunov ??
      (prevScene?.psychometrics
        ? computeLyapunovExponent(prevScene.psychometrics)
        : undefined);

    const effectiveStaging =
      studio.stagingContext && cont
        ? {
            ...studio.stagingContext,
            interactions: cont.effectiveInteractions,
          }
        : studio.stagingContext;

    const base = generateOrchestratedScore({
      title: `${studio.title}${sceneTitleSuffix}`,
      psychometrics:
        studio.perturbations.length > 0 && cont
          ? cont.effectivePsychometrics
          : studio.psychometrics,
      styleId: studio.styleId,
      actors:
        studio.perturbations.length > 0 && cont
          ? cont.effectiveActors
          : canonicalActors,
      keyRoot: studio.keyRoot,
      timeSignature: studio.timeSignature,
      tempoOverride: studio.tempoOverride,
      articulationOverride: studio.articulationOverride,
      barCount: studio.barCount,
      singText: studio.singText,
      vocalStyle: studio.vocalStyle,
      lyricText: studio.scriptText,
      stagingContext: effectiveStaging,
      sceneIndex: studio.activeSceneIndex,
      totalScenes: Math.max(1, studio.scenes.length),
      priorLyapunov,
      calculusAuthority: studio.calculusAuthority,
      leitmotifPitchClasses: cont?.leitmotifMap,
      forcedScansionMeasures: cont?.forcedScansionMeasures,
      cueSheet: !studio.singText ? (voiceAudition?.cueSheet ?? null) : null,
    });
    const composed =
      studio.aiComposedStaves && studio.aiComposedStaves.length > 0
        ? applyAiComposedMeasures(base, studio.aiComposedStaves)
        : base;
    return applyPracticumRefinements(composed, studio.practicumConfig);
  }, [
    studio.title,
    studio.activeScene,
    studio.activeSceneIndex,
    studio.scenes,
    studio.psychometrics,
    studio.styleId,
    canonicalActors,
    studio.keyRoot,
    studio.timeSignature,
    studio.tempoOverride,
    studio.articulationOverride,
    studio.barCount,
    studio.singText,
    studio.vocalStyle,
    studio.scriptText,
    studio.stagingContext,
    studio.aiComposedStaves,
    studio.calculusAuthority,
    studio.activeContinuity,
    studio.perturbations.length,
    studio.practicumConfig,
    voiceAudition?.cueSheet,
  ]);

  // Live A/B Counterfactual Scores when the Psychometric Drawer is open
  const counterfactualScores = useMemo(() => {
    if (!psychometricDrawer.open || psychometricDrawer.baselineActors.length === 0) {
      return null;
    }
    const sceneTitleSuffix = studio.activeScene
      ? ` — ${studio.activeScene.act}, ${studio.activeScene.sceneNumber}: ${studio.activeScene.title}`
      : "";
    const prevScene =
      studio.activeSceneIndex > 0
        ? studio.scenes[studio.activeSceneIndex - 1]
        : null;
    const priorLyapunov = prevScene?.psychometrics
      ? computeLyapunovExponent(prevScene.psychometrics)
      : undefined;

    const sharedParams = {
      title: `${studio.title}${sceneTitleSuffix}`,
      psychometrics: studio.psychometrics,
      styleId: studio.styleId,
      keyRoot: studio.keyRoot,
      timeSignature: studio.timeSignature,
      tempoOverride: studio.tempoOverride,
      articulationOverride: studio.articulationOverride,
      barCount: studio.barCount,
      singText: studio.singText,
      vocalStyle: studio.vocalStyle,
      lyricText: studio.scriptText,
      stagingContext: studio.stagingContext,
      sceneIndex: studio.activeSceneIndex,
      totalScenes: Math.max(1, studio.scenes.length),
      priorLyapunov,
      calculusAuthority: studio.calculusAuthority,
    };

    const scoreA = generateOrchestratedScore({
      ...sharedParams,
      actors: psychometricDrawer.baselineActors,
    });
    const scoreB = generateOrchestratedScore({
      ...sharedParams,
      actors: psychometricDrawer.draftActors,
    });
    return { scoreA, scoreB };
  }, [
    psychometricDrawer.open,
    psychometricDrawer.baselineActors,
    psychometricDrawer.draftActors,
    studio.title,
    studio.activeScene,
    studio.activeSceneIndex,
    studio.scenes,
    studio.psychometrics,
    studio.styleId,
    studio.keyRoot,
    studio.timeSignature,
    studio.tempoOverride,
    studio.articulationOverride,
    studio.barCount,
    studio.singText,
    studio.vocalStyle,
    studio.scriptText,
    studio.stagingContext,
    studio.calculusAuthority,
  ]);

  const displayedScore = useMemo(() => {
    if (!counterfactualScores) return score;
    return psychometricDrawer.compareMode === "A"
      ? counterfactualScores.scoreA
      : counterfactualScores.scoreB;
  }, [counterfactualScores, psychometricDrawer.compareMode, score]);

  const drawerDeltaSummary = useMemo(() => {
    if (!counterfactualScores || !psychometricDrawer.actorId) return null;
    return computeCounterfactualDelta(
      counterfactualScores.scoreA,
      counterfactualScores.scoreB,
      psychometricDrawer.actorId
    );
  }, [counterfactualScores, psychometricDrawer.actorId]);

  const inspectedData = useMemo(() => {
    if (!inspectedCell) return null;
    const stave = displayedScore.staves.find(
      (s) => s.actorId === inspectedCell.actorId
    );
    if (!stave) return null;
    const measure = stave.measures[inspectedCell.measureIndex];
    if (!measure) return null;
    return { stave, measure };
  }, [inspectedCell, displayedScore]);

  const compiledLyriaPrompt = useMemo(
    () =>
      compileLyriaOrchestrationPrompt(score, {
        directorNote,
        model: lyriaModel,
        language: studio.performanceLanguage,
      }),
    [score, directorNote, lyriaModel, studio.performanceLanguage]
  );

  const handleTranslateScript = useCallback(async () => {
    const trimmed = studio.scriptText.trim();
    if (!trimmed) return;
    const langSpec = getPerformanceLanguageSpec(studio.performanceLanguage);
    setRenderError(null);
    setRenderNotice(null);
    setIsTranslatingScript(true);
    try {
      const response = await fetch("/api/script/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scriptText: trimmed,
          targetLanguage: langSpec.id,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        translatedText?: string;
        languageLabel?: string;
        error?: string;
      };
      if (!response.ok || !payload.translatedText) {
        throw new Error(
          payload.error || `Could not translate script into ${langSpec.label}.`
        );
      }
      studio.setScriptText(payload.translatedText);
      setRenderNotice(
        `Translated active scene script into ${payload.languageLabel || langSpec.label}.`
      );
    } catch (err) {
      setRenderError(
        err instanceof Error ? err.message : "Script translation failed."
      );
    } finally {
      setIsTranslatingScript(false);
    }
  }, [studio]);

  // Ordered scenes & Act groups
  const suiteMovements = useMemo(
    () =>
      studio.scenes.map((scene, idx) => {
        const key = scene.id ?? `scene-${idx}`;
        return {
          idx,
          scene,
          key,
          roman: toRomanNumeral(idx + 1),
          track: studio.renderedSuite[key] ?? null,
          voiceTrack: studio.renderedVoiceSuite[key] ?? null,
          hasComposedScore: Boolean(studio.composedStavesByScene[key]?.length),
        };
      }),
    [
      studio.scenes,
      studio.renderedSuite,
      studio.renderedVoiceSuite,
      studio.composedStavesByScene,
    ]
  );

  const actGroups = useMemo(() => {
    const groups: Array<{ actName: string; sceneIndices: number[] }> = [];
    const byName = new Map<string, number[]>();
    studio.scenes.forEach((sc, idx) => {
      const actName = sc.act?.trim() || "Act I";
      const existing = byName.get(actName);
      if (existing) existing.push(idx);
      else {
        const list = [idx];
        byName.set(actName, list);
        groups.push({ actName, sceneIndices: list });
      }
    });
    return groups;
  }, [studio.scenes]);

  const effectiveActName = useMemo(() => {
    if (
      selectedActOverride &&
      actGroups.some((g) => g.actName === selectedActOverride)
    ) {
      return selectedActOverride;
    }
    const activeAct = studio.activeScene?.act?.trim();
    if (activeAct && actGroups.some((g) => g.actName === activeAct)) {
      return activeAct;
    }
    return actGroups[0]?.actName ?? "Act I";
  }, [selectedActOverride, actGroups, studio.activeScene]);

  const effectiveScope: StudioGenerationScope =
    studio.scenes.length <= 1 ? "active_scene" : generationScope;

  const targetSceneIndices = useMemo(() => {
    if (effectiveScope === "entire_play" && studio.scenes.length > 1) {
      return studio.scenes.map((_, idx) => idx);
    }
    if (effectiveScope === "single_act" && actGroups.length > 0) {
      return (
        actGroups.find((g) => g.actName === effectiveActName)?.sceneIndices ?? [
          studio.activeSceneIndex,
        ]
      );
    }
    return [studio.activeSceneIndex];
  }, [
    effectiveScope,
    studio.scenes,
    actGroups,
    effectiveActName,
    studio.activeSceneIndex,
  ]);

  const scopeShortLabel = useMemo(() => {
    if (effectiveScope === "entire_play" && studio.scenes.length > 1) {
      return `Entire Play (${studio.scenes.length} Scenes)`;
    }
    if (effectiveScope === "single_act") {
      return `${effectiveActName} (${targetSceneIndices.length} ${
        targetSceneIndices.length === 1 ? "Scene" : "Scenes"
      })`;
    }
    return studio.activeScene
      ? `${studio.activeScene.act}, ${studio.activeScene.sceneNumber}`
      : "Active Scene";
  }, [
    effectiveScope,
    studio.scenes.length,
    effectiveActName,
    targetSceneIndices.length,
    studio.activeScene,
  ]);

  const renderedSuiteCount = useMemo(
    () => suiteMovements.filter((m) => m.track !== null).length,
    [suiteMovements]
  );

  const renderedVoiceSuiteCount = useMemo(
    () => suiteMovements.filter((m) => m.voiceTrack !== null).length,
    [suiteMovements]
  );

  const hasAnyCombinedPair = useMemo(
    () =>
      suiteMovements.some((m) => m.track !== null && m.voiceTrack !== null) ||
      Boolean(studio.renderedAudio && voiceAudition),
    [suiteMovements, studio.renderedAudio, voiceAudition]
  );

  // True when we should play an external Lyria MP3 track rather than the live exact-score Web Audio engine
  const isPlayingLyriaTrack =
    musicEngine === "lyria" &&
    Boolean(studio.renderedAudio) &&
    studio.renderedAudio?.model !== "score-exact-wav";

  const pendingScoreAutoplayRef = useRef(false);
  const exactScoreEndedHandlerRef = useRef<() => void>(() => {});

  useEffect(() => {
    exactScoreEndedHandlerRef.current = () => {
      if (!continuousSuitePlay || studio.scenes.length <= 1) return;
      const nextIdx = studio.activeSceneIndex + 1;
      if (nextIdx < studio.scenes.length) {
        pendingScoreAutoplayRef.current = true;
        studio.selectScene(nextIdx);
      }
    };
  }, [continuousSuitePlay, studio]);

  // Initialize live Web Audio score playback engine
  useEffect(() => {
    const engine = new MPNPlaybackEngine();
    engineRef.current = engine;
    const unsub = engine.subscribe((pos) => setNotationPos(pos));
    const unsubEnded = engine.onEnded(() => {
      exactScoreEndedHandlerRef.current();
    });
    return () => {
      unsub();
      unsubEnded();
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const [conservatoryTab, setConservatoryTab] =
    useState<ConservatoryDeckTab>("timeline");
  const pendingImmediateScansionRef = useRef(false);

  useEffect(() => {
    const eng = engineRef.current;
    if (eng) {
      if (eng.getPosition().isPlaying) {
        eng.updateScoreAtNextBar(displayedScore, {
          immediateScansion: pendingImmediateScansionRef.current,
        });
      } else {
        eng.loadScore(displayedScore);
      }
    }
    pendingImmediateScansionRef.current = false;
    if (pendingScoreAutoplayRef.current) {
      pendingScoreAutoplayRef.current = false;
      engineRef.current?.play();
    }
  }, [displayedScore]);

  useEffect(() => {
    engineRef.current?.setPracticumMastering(studio.practicumConfig);
  }, [studio.practicumConfig]);

  useEffect(() => {
    const effectiveMuted = new Set<string>(mutedActors);
    if (soloActorId) {
      for (const a of studio.actors) {
        if (a.id !== soloActorId) effectiveMuted.add(a.id);
      }
    }
    engineRef.current?.setMutedActors(effectiveMuted);
  }, [mutedActors, soloActorId, studio.actors]);

  // Master volume + automatic spectral vocal carving & ducking underneath character speech
  useEffect(() => {
    const shouldDuck = syncVoiceWithMusic && voiceIsSpeaking;
    const duckedMusicVol = shouldDuck
      ? Math.max(0.12, volume * musicBedLevel)
      : volume;
    engineRef.current?.setVolume(duckedMusicVol);
    engineRef.current?.setSpeechPresence(shouldDuck);
    if (audioRef.current) audioRef.current.volume = duckedMusicVol;
    if (voiceAudioRef.current) voiceAudioRef.current.volume = Math.min(1, volume);
  }, [volume, syncVoiceWithMusic, voiceIsSpeaking, musicBedLevel]);

  // Cue-synced voice tracks bake preludeSec directly into the stereo WAV so t=0 aligns with music t=0.
  const effectiveVoiceOffsetSec = voiceAudition?.cueSheet ? 0 : voiceOffsetSec;

  // Unified transport progress & variable-tempo score playhead mapping
  const scoreDurationSec = useMemo(
    () =>
      getScoreTotalDurationSec(
        score.barCount,
        score.beatsPerMeasure,
        score.tempo,
        score.measureTimings
      ),
    [score.measureTimings, score.barCount, score.beatsPerMeasure, score.tempo]
  );

  const activeProgress = useMemo(() => {
    if (isPlayingLyriaTrack && audioDuration > 0) {
      return Math.min(1, audioCurrentTime / audioDuration);
    }
    return notationPos.progress;
  }, [isPlayingLyriaTrack, audioCurrentTime, audioDuration, notationPos.progress]);

  const lyriaVisualPosition = useMemo(() => {
    if (!isPlayingLyriaTrack) return null;
    return mapTimeSecToMeasureAndBeat(
      audioCurrentTime,
      score.barCount,
      score.beatsPerMeasure,
      score.tempo,
      score.measureTimings
    );
  }, [
    isPlayingLyriaTrack,
    score.measureTimings,
    audioCurrentTime,
    score.barCount,
    score.beatsPerMeasure,
    score.tempo,
  ]);

  const activeVisualMeasure = useMemo(() => {
    if (isPlayingLyriaTrack && lyriaVisualPosition) {
      return lyriaVisualPosition.measureIndex;
    }
    return notationPos.currentMeasure;
  }, [isPlayingLyriaTrack, lyriaVisualPosition, notationPos.currentMeasure]);

  const activeVisualBeat = useMemo(() => {
    if (isPlayingLyriaTrack && lyriaVisualPosition) {
      return lyriaVisualPosition.beatInMeasure;
    }
    if (score.measureTimings && score.measureTimings.length > 0) {
      const mIdx = Math.max(
        0,
        Math.min(score.measureTimings.length - 1, notationPos.currentMeasure)
      );
      const beatsBefore = mIdx * score.beatsPerMeasure;
      return Math.max(0, notationPos.currentBeat - beatsBefore);
    }
    return notationPos.currentBeat % score.beatsPerMeasure;
  }, [
    isPlayingLyriaTrack,
    lyriaVisualPosition,
    score.measureTimings,
    score.beatsPerMeasure,
    notationPos.currentMeasure,
    notationPos.currentBeat,
  ]);

  const isAnyPlaying = isPlayingLyriaTrack ? audioPlaying : notationPos.isPlaying;

  const activeElapsedSec = useMemo(() => {
    if (isPlayingLyriaTrack) return audioCurrentTime;
    return mapCumulativeBeatToTimeSec(
      notationPos.currentBeat,
      score.beatsPerMeasure,
      score.tempo,
      score.measureTimings
    );
  }, [
    isPlayingLyriaTrack,
    audioCurrentTime,
    score.measureTimings,
    notationPos.currentBeat,
    score.beatsPerMeasure,
    score.tempo,
  ]);

  // Track whether the user intentionally paused/stopped playback vs. music naturally ending
  const userStoppedRef = useRef(true);

  const unlockAndSyncVoiceOnGesture = useCallback(
    (startMusicSec: number) => {
      const vEl = voiceAudioRef.current;
      if (!syncVoiceWithMusic || !vEl) return;
      const desired = startMusicSec - effectiveVoiceOffsetSec;
      if (desired >= 0) {
        if (!Number.isFinite(vEl.duration) || desired < vEl.duration - 0.05) {
          vEl.currentTime = desired;
          vEl.muted = false;
          void vEl.play().catch(() => {});
        }
      } else {
        // Synchronously prime the <audio> element inside the user gesture so browser
        // autoplay policies never block voice entry once the lead-in delay elapses.
        vEl.muted = true;
        vEl.currentTime = 0;
        void vEl
          .play()
          .then(() => {
            vEl.pause();
            vEl.currentTime = 0;
            vEl.muted = false;
          })
          .catch(() => {
            vEl.muted = false;
          });
      }
    },
    [syncVoiceWithMusic, effectiveVoiceOffsetSec]
  );

  // Keep Character Voice track locked in sync with Music transport
  useEffect(() => {
    const vEl = voiceAudioRef.current;
    if (!syncVoiceWithMusic || !voiceAudition || !vEl) return;

    if (!isAnyPlaying) {
      // Only pause voices if the user explicitly paused/stopped; never cut off an
      // actor mid-sentence if the musical score finished a moment earlier.
      if (userStoppedRef.current && !vEl.paused) {
        vEl.pause();
      }
      return;
    }

    const desiredVoiceTime = activeElapsedSec - effectiveVoiceOffsetSec;
    if (desiredVoiceTime < 0) {
      if (!vEl.paused && !vEl.muted) vEl.pause();
      if (vEl.currentTime > 0.05) vEl.currentTime = 0;
      return;
    }

    if (
      Number.isFinite(vEl.duration) &&
      vEl.duration > 0 &&
      desiredVoiceTime >= vEl.duration - 0.05
    ) {
      if (!vEl.paused) vEl.pause();
      return;
    }

    if (Math.abs(vEl.currentTime - desiredVoiceTime) > 0.25) {
      vEl.currentTime = Math.max(0, desiredVoiceTime);
    }
    if (vEl.paused) {
      vEl.muted = false;
      void vEl.play().catch(() => {});
    }
  }, [
    syncVoiceWithMusic,
    voiceAudition,
    isAnyPlaying,
    activeElapsedSec,
    effectiveVoiceOffsetSec,
  ]);

  const toggleTransport = useCallback(() => {
    if (isPlayingLyriaTrack && audioRef.current) {
      engineRef.current?.pause();
      if (audioRef.current.paused) {
        userStoppedRef.current = false;
        void audioRef.current.play();
        unlockAndSyncVoiceOnGesture(audioRef.current.currentTime);
      } else {
        userStoppedRef.current = true;
        audioRef.current.pause();
        if (syncVoiceWithMusic && voiceAudioRef.current) {
          voiceAudioRef.current.pause();
        }
      }
      return;
    }
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
    }
    if (notationPos.isPlaying) {
      userStoppedRef.current = true;
      if (syncVoiceWithMusic && voiceAudioRef.current) {
        voiceAudioRef.current.pause();
      }
      engineRef.current?.pause();
    } else {
      userStoppedRef.current = false;
      const startSec = mapCumulativeBeatToTimeSec(
        notationPos.currentBeat,
        score.beatsPerMeasure,
        score.tempo,
        score.measureTimings
      );
      unlockAndSyncVoiceOnGesture(startSec);
      engineRef.current?.play();
    }
  }, [
    isPlayingLyriaTrack,
    syncVoiceWithMusic,
    unlockAndSyncVoiceOnGesture,
    notationPos.isPlaying,
    notationPos.currentBeat,
    score.measureTimings,
    score.beatsPerMeasure,
    score.tempo,
  ]);

  const stopTransport = useCallback(() => {
    userStoppedRef.current = true;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (voiceAudioRef.current) {
      voiceAudioRef.current.pause();
      voiceAudioRef.current.currentTime = 0;
    }
    setAudioPlaying(false);
    setVoiceIsSpeaking(false);
    setAudioCurrentTime(0);
    engineRef.current?.stop();
  }, []);

  const seekToRatio = useCallback(
    (ratio: number) => {
      const clamped = Math.max(0, Math.min(0.995, ratio));
      let targetSec = 0;
      if (isPlayingLyriaTrack && audioRef.current && audioDuration > 0) {
        targetSec = clamped * audioDuration;
        audioRef.current.currentTime = targetSec;
        setAudioCurrentTime(targetSec);
      } else {
        targetSec = clamped * scoreDurationSec;
        engineRef.current?.seekToProgress(clamped);
      }
      if (syncVoiceWithMusic && voiceAudioRef.current) {
        const vTime = Math.max(0, targetSec - effectiveVoiceOffsetSec);
        voiceAudioRef.current.currentTime = Number.isFinite(
          voiceAudioRef.current.duration
        )
          ? Math.min(voiceAudioRef.current.duration, vTime)
          : vTime;
      }
    },
    [
      isPlayingLyriaTrack,
      audioDuration,
      scoreDurationSec,
      syncVoiceWithMusic,
      effectiveVoiceOffsetSec,
    ]
  );

  const handleSeekMeasure = useCallback(
    (measureIndex: number) => {
      let ratio = measureIndex / Math.max(1, score.barCount);
      if (
        score.measureTimings &&
        score.measureTimings.length > measureIndex &&
        scoreDurationSec > 0
      ) {
        ratio = score.measureTimings[measureIndex].startSec / scoreDurationSec;
      }
      seekToRatio(ratio);
      if (!isAnyPlaying) {
        toggleTransport();
      }
    },
    [
      score.barCount,
      score.measureTimings,
      scoreDurationSec,
      seekToRatio,
      isAnyPlaying,
      toggleTransport,
    ]
  );

  const handleAuditionNote = useCallback(
    (
      midi: number,
      family: InstrumentFamily,
      instrumentId: string,
      audioMod?: PsychometricAudioMod
    ) => {
      engineRef.current?.auditionNote(midi, family, instrumentId, audioMod);
    },
    []
  );

  const handleInspectMeasure = useCallback(
    (actorId: string, measureIndex: number) => {
      setInspectedCell((prev) =>
        prev &&
        prev.actorId === actorId &&
        prev.measureIndex === measureIndex
          ? null
          : { actorId, measureIndex }
      );
    },
    []
  );

  const handleOpenPsychometricDrawer = useCallback(
    (actorId: string) => {
      const cloneActors = (list: ActorConfig[]) =>
        list.map((a) => ({
          ...a,
          disc: { ...a.disc },
          ...(a.ocean ? { ocean: { ...a.ocean } } : {}),
          ...(a.darkTriad ? { darkTriad: { ...a.darkTriad } } : {}),
          ...(a.biases ? { biases: { ...a.biases } } : {}),
        }));
      const targetId =
        canonicalActors.find((a) => a.id === actorId)?.id ??
        canonicalActors[0]?.id ??
        null;
      setPsychometricDrawer({
        open: true,
        actorId: targetId,
        baselineActors: cloneActors(canonicalActors),
        draftActors: cloneActors(canonicalActors),
        compareMode: "B",
      });
    },
    [canonicalActors]
  );

  const handleUpdateDraftActor = useCallback(
    (actorId: string, updater: (actor: ActorConfig) => ActorConfig) => {
      setPsychometricDrawer((prev) => ({
        ...prev,
        compareMode: "B",
        draftActors: prev.draftActors.map((a) =>
          a.id === actorId ? updater(a) : a
        ),
      }));
    },
    []
  );

  const handleRevertDrawerToBaseline = useCallback(() => {
    setPsychometricDrawer((prev) => ({
      ...prev,
      compareMode: "A",
      draftActors: prev.baselineActors.map((a) => ({
        ...a,
        disc: { ...a.disc },
        ...(a.ocean ? { ocean: { ...a.ocean } } : {}),
        ...(a.darkTriad ? { darkTriad: { ...a.darkTriad } } : {}),
        ...(a.biases ? { biases: { ...a.biases } } : {}),
      })),
    }));
  }, []);

  const handleApplyDrawerPsychometrics = useCallback(() => {
    studio.setActors(psychometricDrawer.draftActors);
    studio.setAiComposedStaves(null);
    setPsychometricDrawer((prev) => ({ ...prev, open: false }));
  }, [psychometricDrawer.draftActors, studio]);

  const synthesizeVoiceForScene = async (params: {
    sceneKey: string;
    rawText: string;
    stagingContext: typeof studio.stagingContext;
    psychometrics: typeof studio.psychometrics;
    onStage?: (stage: string) => void;
  }) => {
    const result = await runAsyncAudioJob<{
      audioDataUrl?: string;
      mode?: string;
      lineCount?: number;
      durationSec?: number;
      speechOnlySec?: number;
      cueSheet?: DialogueCueSheet | null;
      language?: PerformanceLanguageId;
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
        rawText: params.rawText,
        stagingContext: params.stagingContext,
        actors: canonicalActors,
        psychometrics: params.psychometrics,
        language: studio.performanceLanguage,
      },
      { onStage: params.onStage }
    );
    if (!result.ok || !result.data.audioDataUrl) {
      throw new Error(
        result.data.error || "Voice generation did not return audio."
      );
    }
    return {
      audioDataUrl: result.data.audioDataUrl,
      mode: result.data.mode || "single-speaker",
      voiceAssignments: result.data.voiceAssignments || [],
      orderedTurns: result.data.orderedTurns,
      sceneId: params.sceneKey,
      lineCount: result.data.lineCount,
      durationSec: result.data.durationSec,
      speechOnlySec: result.data.speechOnlySec,
      cueSheet: result.data.cueSheet ?? null,
      language: result.data.language ?? studio.performanceLanguage,
      languageLabel: result.data.languageLabel,
      _jobId: result.data._jobId,
      byteLength: Math.round((result.data.audioDataUrl.length * 3) / 4),
    };
  };

  /**
   * Unified Studio Production Generator:
   * - Music Only, Voices Only, or Both across Active Scene / Single Act / Entire Play.
   * - In Exact Score Audio mode (default): composes a real, genre-authentic multi-stave score
   *   via Gemini -> updates the Conductor Score LIVE -> renders those EXACT notes to WAV audio.
   * - In Lyria 3 AI Orchestra mode: generates Lyria 3 MP3 -> transcribes the actual audio
   *   back into the Conductor Score via Gemini multimodal audio transcription.
   */
  const handleGenerate = async (mode: StudioGenerationMode) => {
    setRenderError(null);
    setRenderNotice(null);
    stopTransport();

    const wantsMusic = mode === "music" || mode === "both";
    const wantsVoices = mode === "voices" || mode === "both";
    const indices = targetSceneIndices;
    const total = indices.length;

    setActiveGenerationMode(mode);
    cancelRef.current = false;

    const runStartedAtMs = Date.now();
    const startedAtIso = new Date(runStartedAtMs).toISOString();
    const auditStages: GenerationStageEvent[] = [];
    const pushStage = (
      label: string,
      status: GenerationStageEvent["status"] = "info",
      detail?: string
    ) => {
      const last = auditStages[auditStages.length - 1];
      if (last && last.label === label && last.status === status) return;
      auditStages.push({
        atMs: Date.now() - runStartedAtMs,
        label,
        status,
        detail,
      });
    };

    const castAudit: GenerationCastAuditEntry[] = canonicalActors.map(
      (actor, actorIdx) => {
        const vp = resolveActorVocalProfile(
          actor,
          actorIdx,
          studio.singText,
          studio.vocalStyle
        );
        const isSinging = vp.mode !== "spoken";
        return {
          name: actor.name,
          vocalMode: vp.mode,
          vocalFach: vp.fach,
          voiceName: actor.voiceName,
          instrumentName: INSTRUMENTS.find((ins) => ins.id === actor.instrumentId)?.name,
          tuningCents: vp.tuningCents,
          isSinging,
        };
      }
    );
    const singingVoiceCount = castAudit.filter((c) => c.isSinging).length;
    const spokenVoiceCount = castAudit.length - singingVoiceCount;

    let totalPayloadBytes = 0;
    let compiledPromptForAudit = "";
    let musicJobId: string | undefined;
    let composeJobId: string | undefined;
    let transcribeJobId: string | undefined;
    let voiceJobId: string | undefined;
    let musicOutputBytes = 0;
    let musicDurationSecTotal = 0;
    let musicMimeType: string | undefined;
    let voiceOutputBytes = 0;
    let voiceDurationSecTotal = 0;
    let staveCount: number | undefined;
    let lastSceneLabel = studio.activeScene
      ? `${studio.activeScene.act}, ${studio.activeScene.sceneNumber} — ${studio.activeScene.title}`
      : studio.title;

    pushStage(
      `Started ${mode} generation (${musicEngine === "score_exact" ? "Exact Score Audio" : `Lyria 3 ${lyriaModel}`}, ${singingVoiceCount} singing / ${spokenVoiceCount} spoken roles)`
    );

    let musicCompleted = 0;
    let voicesCompleted = 0;
    const notes: string[] = [];
    let caughtError: unknown = null;

    try {
      for (let stepIdx = 0; stepIdx < indices.length; stepIdx++) {
        if (cancelRef.current) break;

        const i = indices[stepIdx];
        const sc = studio.scenes[i];
        const sceneKey = sc?.id ?? `scene-${i}`;
        const isCurrentActive = i === studio.activeSceneIndex;
        const sceneLabel = sc
          ? `${sc.act}, ${sc.sceneNumber} — ${sc.title}`
          : studio.title;
        lastSceneLabel = sceneLabel;

        // 1. SPEECH-FIRST: SYNTHESIZE CHARACTER VOICES & EXACT TIMESTAMPS FIRST
        let activeCueSheet: DialogueCueSheet | null = null;
        if (wantsVoices && !cancelRef.current) {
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
                sceneLabel,
                sceneIntro: sc.intro,
                sceneSetting: sc.setting,
                stageDirections: sc.stageDirections,
                dialogueLines: sc.dialogueLines,
                interactions: sc.interactions,
              }
            : null;
          const scenePerf = extractPerformanceLibretto({
            rawText: sceneText,
            staging: sceneStaging,
          });

          if (scenePerf.spokenLines.length === 0) {
            if (total === 1 && mode === "voices") {
              throw new Error(
                "This scene has no spoken dialogue lines to voice."
              );
            }
          } else {
            setSuiteProgress({
              current: stepIdx + 1,
              total,
              label: `Voices · ${sceneLabel}`,
            });
            setRenderStage(
              `Recording natural cast performances & cue timestamps for ${sceneLabel}…`
            );

            totalPayloadBytes += estimatePayloadBytes({
              rawText: sceneText,
              actors: canonicalActors,
            });
            pushStage(
              `Queued /api/voice/perform (${scenePerf.spokenLines.length} lines · Speech-First)`
            );

            const vTrack = await synthesizeVoiceForScene({
              sceneKey,
              rawText: sceneText,
              stagingContext: sceneStaging,
              psychometrics: sc?.psychometrics ?? studio.psychometrics,
              onStage: (stageMsg) => {
                setRenderStage(`Voices · ${sceneLabel} — ${stageMsg}`);
                pushStage(`Voices: ${stageMsg}`);
              },
            });

            if (vTrack._jobId) voiceJobId = vTrack._jobId;
            voiceOutputBytes += vTrack.byteLength ?? 0;
            voiceDurationSecTotal += vTrack.durationSec ?? 0;
            activeCueSheet = vTrack.cueSheet ?? null;

            pushStage(
              activeCueSheet
                ? `Cue sheet locked (${activeCueSheet.cues.length} lines, ${activeCueSheet.totalTargetSec.toFixed(1)}s target incl. ${activeCueSheet.preludeSec.toFixed(1)}s prelude & ${activeCueSheet.cadenceTailSec.toFixed(1)}s cadence)`
                : `Completed voice performance (${vTrack.durationSec ? `${vTrack.durationSec.toFixed(1)}s` : "ready"})`,
              "ok"
            );

            studio.setVoiceTrackForScene(sceneKey, vTrack);
            if (isCurrentActive) {
              studio.setVoiceAudition(vTrack);
            }
            voicesCompleted += 1;
          }
        } else if (!studio.singText) {
          // Reuse existing scene voice cueSheet when composing music after voices
          activeCueSheet =
            studio.renderedVoiceSuite[sceneKey]?.cueSheet ??
            (isCurrentActive ? voiceAudition?.cueSheet ?? null : null);
        }

        // 2. SPEECH-SYNCED MUSIC COMPOSITION & RENDERING SECOND
        if (wantsMusic && !cancelRef.current) {
          const spec = buildSceneMovementSpec({
            playTitle: studio.title,
            playIntro: studio.playIntro,
            playSetting: studio.playSetting,
            scenes: studio.scenes,
            sceneIndex: i,
            fallbackStyleId: studio.styleId,
            fallbackKeyRoot: studio.keyRoot,
            fallbackTimeSignature: studio.timeSignature,
            fallbackPsychometrics: studio.psychometrics,
            actors: canonicalActors,
            barCount: studio.barCount,
            singText: wantsVoices ? false : studio.singText,
            vocalStyle: studio.vocalStyle,
            tempoOverride: studio.tempoOverride,
            articulationOverride: studio.articulationOverride,
            calculusAuthority: studio.calculusAuthority,
            model: lyriaModel,
            directorNote,
            forceInstrumental: wantsVoices || Boolean(activeCueSheet),
            language: studio.performanceLanguage,
            cueSheet: activeCueSheet,
          });

          const baseSceneScore = isCurrentActive
            ? generateOrchestratedScore({
                title: score.title,
                psychometrics: studio.psychometrics,
                styleId: studio.styleId,
                actors: canonicalActors,
                keyRoot: studio.keyRoot,
                timeSignature: studio.timeSignature,
                tempoOverride: studio.tempoOverride,
                articulationOverride: studio.articulationOverride,
                barCount: studio.barCount,
                singText: wantsVoices ? false : studio.singText,
                vocalStyle: studio.vocalStyle,
                lyricText: studio.scriptText,
                stagingContext: studio.stagingContext,
                sceneIndex: studio.activeSceneIndex,
                totalScenes: Math.max(1, studio.scenes.length),
                calculusAuthority: studio.calculusAuthority,
                cueSheet: activeCueSheet,
              })
            : spec.score;

          if (musicEngine === "score_exact") {
            // Compose real genre-authentic multi-stave music locked to the dialogue tempo map
            setSuiteProgress({
              current: stepIdx + 1,
              total,
              label: `Composing Score · ${sceneLabel}`,
            });
            setRenderStage(
              activeCueSheet
                ? `Composing ${baseSceneScore.barCount}-bar speech-synced ${baseSceneScore.style.name} score (${activeCueSheet.totalTargetSec.toFixed(1)}s) for ${sceneLabel}…`
                : `Composing real ${baseSceneScore.style.name} multi-stave score for ${sceneLabel}…`
            );

            const composePayload = {
              title: baseSceneScore.title,
              keyRoot: baseSceneScore.keyRoot,
              mode: baseSceneScore.mode,
              tempo: baseSceneScore.tempo,
              timeSignature: baseSceneScore.timeSignature,
              beatsPerMeasure: baseSceneScore.beatsPerMeasure,
              barCount: baseSceneScore.barCount,
              dynamicMarking: baseSceneScore.dynamicMarking,
              styleName: baseSceneScore.style.name,
              genreCategory: baseSceneScore.style.genreCategory,
              harmonyFlavor: baseSceneScore.style.harmonyFlavor,
              harmonySystem: baseSceneScore.style.harmonySystem,
              rhythmArchetype: baseSceneScore.style.rhythmArchetype,
              rhythmicSignature: baseSceneScore.style.rhythmProfile,
              orchestrationPrompt: baseSceneScore.style.lyriaIdiom,
              swingRatio: baseSceneScore.style.swingRatio,
              psychometrics: baseSceneScore.psychometrics,
              calculusAuthority: baseSceneScore.calculusAuthority,
              dialecticTelemetry: baseSceneScore.dialecticTelemetry,
              progression: baseSceneScore.progression,
              measureTimings: baseSceneScore.measureTimings,
              actors: baseSceneScore.staves.map((s) => ({
                actorId: s.actorId,
                actorName: s.actorName,
                role: s.role,
                instrumentName: s.instrument.name,
                minMidi: s.instrument.minMidi,
                maxMidi: s.instrument.maxMidi,
                clef: s.instrument.clef,
                discourse: s.psychometricDossier?.discourse,
                matheme: s.psychometricDossier?.discourseSpec.matheme,
                disc: s.psychometricDossier?.disc,
                ocean: s.psychometricDossier?.ocean,
                darkTriad: s.psychometricDossier?.darkTriad,
                dominantBias: s.psychometricDossier?.dominantBias?.name,
                gruResetGate: s.psychometricDossier?.gruResetGate,
                gruUpdateGate: s.psychometricDossier?.gruUpdateGate,
                scansionMeasures: s.measures
                  .filter((m) => m.calculus?.isScansion)
                  .map((m) => m.measureIndex),
                vocalMode: s.vocalProfile?.mode,
                vocalFach: s.vocalProfile?.fach,
                vocalTuningCents: s.vocalProfile?.tuningCents,
                vocalBrightness: s.vocalProfile?.timbreBrightness,
              })),
              singText: baseSceneScore.singText,
              lyricText: baseSceneScore.lyricText,
              stagingContext: baseSceneScore.stagingContext,
            };

            const payloadBytes = estimatePayloadBytes(composePayload);
            totalPayloadBytes += payloadBytes;
            compiledPromptForAudit = `Exact Score Multi-Stave Composition · ${baseSceneScore.style.name} (${baseSceneScore.keyRoot} ${baseSceneScore.mode}, ${baseSceneScore.tempo} BPM, ${baseSceneScore.barCount} bars${activeCueSheet ? `, Cue-Locked ${activeCueSheet.totalTargetSec.toFixed(1)}s` : ""}, ${singingVoiceCount} singing roles)\nIdiom: ${baseSceneScore.style.lyriaIdiom}`;
            pushStage(
              `Queued /api/score/compose (${Math.round(payloadBytes / 1024)} KB payload${activeCueSheet ? `, ${baseSceneScore.barCount} speech-synced bars` : ""})`
            );

            const composeRes = await runAsyncJsonJob<{
              staves?: AiComposedStavePayload[];
              error?: string;
            }>("/api/score/compose", composePayload, {
              onStage: (stageMsg) => {
                setRenderStage(`Score · ${sceneLabel} — ${stageMsg}`);
                pushStage(`Compose: ${stageMsg}`);
              },
            });

            if (composeRes.data._jobId) {
              composeJobId = composeRes.data._jobId;
            }

            if (
              !composeRes.ok ||
              !Array.isArray(composeRes.data.staves) ||
              composeRes.data.staves.length === 0
            ) {
              throw new Error(
                `AI score composition failed for ${sceneLabel}: ${
                  composeRes.data.error ||
                  "The symbolic composer did not return valid staves. Please retry."
                }`
              );
            }

            staveCount = composeRes.data.staves.length;
            pushStage(
              `Received ${composeRes.data.staves.length} composed staves`,
              "ok"
            );

            studio.setComposedStavesForScene(sceneKey, composeRes.data.staves);
            const finalScore = applyPracticumRefinements(
              applyAiComposedMeasures(baseSceneScore, composeRes.data.staves),
              studio.practicumConfig
            );

            // Render THAT EXACT WRITTEN SCORE note-for-note to stereo WAV audio
            setRenderStage(
              `Rendering variable-tempo concert-hall audio for ${sceneLabel}…`
            );
            pushStage("Synthesizing stereo WAV from speech-synced staves");
            const wavRender = await renderScoreToWavDataUrl(finalScore, {
              mutedActors,
              soloActorId,
              practicum: studio.practicumConfig,
              cueSheet: activeCueSheet,
            });
            musicDurationSecTotal += wavRender.durationSec;
            musicOutputBytes += wavRender.byteLength;
            musicMimeType = wavRender.mimeType;

            const syncInfo = finalScore.syncMetrics
              ? ` · tail Δ${finalScore.syncMetrics.tailSyncErrorSec.toFixed(2)}s · hit Δ${finalScore.syncMetrics.maxHitPointOffsetMs}ms · r=${finalScore.syncMetrics.psychometricCorrelation.toFixed(2)}`
              : "";
            pushStage(
              `Rendered exact-score WAV (${wavRender.durationSec.toFixed(1)}s${syncInfo})`,
              "ok"
            );

            const track = {
              audioDataUrl: wavRender.audioDataUrl,
              mimeType: wavRender.mimeType,
              model: "score-exact-wav" as const,
              lyrics: "",
              compiledPrompt: `Exact Note-for-Note Score Render (${finalScore.style.name}, ${finalScore.keyRoot} ${finalScore.mode}, ${finalScore.barCount} bars${syncInfo})`,
              singText: finalScore.singText,
              vocalStyle: finalScore.vocalStyle,
              byteLength: wavRender.byteLength,
              createdAtIso: new Date().toISOString(),
              sceneId: sceneKey,
            };

            studio.setSuiteTrackForScene(sceneKey, track);
            if (isCurrentActive) {
              studio.setRenderedAudio(track);
            }
            musicCompleted += 1;
          } else {
            // Lyria 3 AI Orchestra (dramatic-beat cadence splice to cueSheet) + Audio-to-Score Transcription
            setSuiteProgress({
              current: stepIdx + 1,
              total,
              label: `Lyria 3 Audio · ${sceneLabel}`,
            });
            setRenderStage(
              activeCueSheet
                ? `Scoring Lyria 3 dramatic beats & cadence tail to ${activeCueSheet.totalTargetSec.toFixed(1)}s for ${sceneLabel}…`
                : `Generating Lyria 3 AI orchestral recording for ${sceneLabel}…`
            );

            const musicPrompt = compileLyriaOrchestrationPrompt(baseSceneScore, {
              directorNote,
              model: lyriaModel,
              forceInstrumental: wantsVoices || Boolean(activeCueSheet),
              language: studio.performanceLanguage,
            });

            const dramaticBeats = activeCueSheet
              ? partitionCueSheetIntoDramaticBeats(activeCueSheet, 3)
              : undefined;

            const musicPayload = {
              prompt: musicPrompt,
              model: lyriaModel,
              cueSheet: activeCueSheet ?? undefined,
              dramaticBeats,
              targetDurationSec: activeCueSheet?.totalTargetSec,
            };
            totalPayloadBytes += estimatePayloadBytes(musicPayload);
            compiledPromptForAudit = musicPrompt;
            pushStage(
              `Queued /api/music/render (${lyriaModel}${dramaticBeats ? ` · ${dramaticBeats.length} dramatic beats → ${activeCueSheet?.totalTargetSec.toFixed(1)}s` : ""})`
            );

            const musicRes = await runAsyncAudioJob<{
              audioDataUrl?: string;
              mimeType?: string;
              lyrics?: string;
              model?: LyriaModelId;
              compiledPrompt?: string;
              byteLength?: number;
              durationSec?: number;
              tailSyncErrorSec?: number;
              beatCount?: number;
              splicedToCueSheet?: boolean;
              notice?: string;
              error?: string;
            }>("/api/music/render", musicPayload, {
              onStage: (stageMsg) => {
                setRenderStage(`Lyria 3 · ${sceneLabel} — ${stageMsg}`);
                pushStage(`Lyria 3: ${stageMsg}`);
              },
            });

            if (musicRes.data._jobId) {
              musicJobId = musicRes.data._jobId;
            }

            if (!musicRes.ok || !musicRes.data.audioDataUrl) {
              throw new Error(
                `Lyria 3 failed for ${sceneLabel}: ${
                  musicRes.data.error || "No audio returned."
                }`
              );
            }

            if (musicRes.data.notice) {
              notes.push(`${sceneLabel}: ${musicRes.data.notice}`);
              pushStage(musicRes.data.notice, "warn");
            }

            const track = {
              audioDataUrl: musicRes.data.audioDataUrl,
              mimeType: musicRes.data.mimeType || "audio/mpeg",
              model: musicRes.data.model || lyriaModel,
              lyrics: musicRes.data.lyrics || "",
              compiledPrompt: musicRes.data.compiledPrompt || musicPrompt,
              singText: baseSceneScore.singText,
              vocalStyle: baseSceneScore.vocalStyle,
              byteLength:
                musicRes.data.byteLength ||
                Math.round((musicRes.data.audioDataUrl.length * 3) / 4),
              createdAtIso: new Date().toISOString(),
              sceneId: sceneKey,
            };

            musicOutputBytes += track.byteLength;
            if (typeof musicRes.data.durationSec === "number") {
              musicDurationSecTotal += musicRes.data.durationSec;
            }
            musicMimeType = track.mimeType;
            compiledPromptForAudit = track.compiledPrompt;
            pushStage(
              musicRes.data.splicedToCueSheet
                ? `Lyria 3 cadence-spliced (${musicRes.data.durationSec?.toFixed(1) ?? "?"}s, ${musicRes.data.beatCount ?? 1} beat(s), tail Δ${musicRes.data.tailSyncErrorSec?.toFixed(2) ?? "0.00"}s)`
                : `Downloaded Lyria 3 audio (${Math.round(track.byteLength / 1024)} KB)`,
              "ok"
            );

            studio.setSuiteTrackForScene(sceneKey, track);
            if (isCurrentActive) {
              studio.setRenderedAudio(track);
            }

            // Transcribe the actual Lyria 3 audio onto the Conductor Multi-Stave Score
            if (!cancelRef.current) {
              setRenderStage(
                `Transcribing Lyria 3 audio onto the Conductor Multi-Stave Score for ${sceneLabel}…`
              );
              const transcribePayload = {
                ...(musicRes.data._jobId
                  ? { sourceJobId: musicRes.data._jobId }
                  : { audioDataUrl: track.audioDataUrl }),
                title: baseSceneScore.title,
                keyRoot: baseSceneScore.keyRoot,
                mode: baseSceneScore.mode,
                tempo: baseSceneScore.tempo,
                timeSignature: baseSceneScore.timeSignature,
                beatsPerMeasure: baseSceneScore.beatsPerMeasure,
                barCount: baseSceneScore.barCount,
                styleName: baseSceneScore.style.name,
                actors: baseSceneScore.staves.map((s) => ({
                  actorId: s.actorId,
                  actorName: s.actorName,
                  role: s.role,
                  instrumentName: s.instrument.name,
                  minMidi: s.instrument.minMidi,
                  maxMidi: s.instrument.maxMidi,
                  clef: s.instrument.clef,
                })),
              };
              const tBytes = estimatePayloadBytes(transcribePayload);
              totalPayloadBytes += tBytes;
              pushStage(
                `Queued /api/score/transcribe (${Math.max(1, Math.round(tBytes / 1024))} KB; ${musicRes.data._jobId ? "server RAM buffer handoff" : "inline upload"})`
              );

              const transcribeRes = await runAsyncJsonJob<{
                staves?: AiComposedStavePayload[];
                error?: string;
              }>("/api/score/transcribe", transcribePayload, {
                onStage: (stageMsg) => {
                  setRenderStage(`Transcribe · ${sceneLabel} — ${stageMsg}`);
                  pushStage(`Transcribe: ${stageMsg}`);
                },
              }).catch((err: unknown) => ({
                ok: false,
                status: 0,
                data: {
                  staves: undefined as AiComposedStavePayload[] | undefined,
                  _jobId: undefined as string | undefined,
                  error:
                    err instanceof Error
                      ? err.message
                      : "Audio transcription request failed.",
                },
              }));

              if (transcribeRes.data._jobId) {
                transcribeJobId = transcribeRes.data._jobId;
              }

              if (
                transcribeRes.ok &&
                Array.isArray(transcribeRes.data.staves) &&
                transcribeRes.data.staves.length > 0
              ) {
                staveCount = transcribeRes.data.staves.length;
                studio.setComposedStavesForScene(
                  sceneKey,
                  transcribeRes.data.staves
                );
                pushStage(
                  `Transcribed ${transcribeRes.data.staves.length} staves from Lyria 3 audio`,
                  "ok"
                );
              } else {
                const msg = `${sceneLabel}: Lyria 3 audio rendered, but approximate score transcription did not complete (${
                  transcribeRes.data.error || "retry transcription if needed"
                }).`;
                notes.push(msg);
                pushStage(msg, "warn");
              }
            }

            musicCompleted += 1;
          }
        }
      }

      if (
        indices.length > 1 &&
        !cancelRef.current &&
        (musicCompleted > 0 || voicesCompleted > 0) &&
        !indices.includes(studio.activeSceneIndex)
      ) {
        studio.selectScene(indices[0]);
      }

      const parts: string[] = [];
      if (musicCompleted > 0) {
        parts.push(
          `${musicCompleted} ${
            musicEngine === "score_exact"
              ? "composed exact-score music"
              : "Lyria 3 orchestral"
          } ${musicCompleted === 1 ? "track" : "tracks"}`
        );
      }
      if (voicesCompleted > 0) {
        parts.push(
          `${voicesCompleted} character voice ${
            voicesCompleted === 1 ? "track" : "tracks"
          }`
        );
      }
      if (parts.length > 0) {
        const prefix = cancelRef.current ? "Paused after completing" : "Ready:";
        const extra = notes.length > 0 ? ` ${notes.join(" ")}` : "";
        setRenderNotice(
          `${prefix} ${parts.join(" and ")} for ${scopeShortLabel}.${extra}`
        );
      }
    } catch (err) {
      caughtError = err;
      const classified = classifyGenerationError(err);
      pushStage(`Failed: ${classified.message}`, "error");
      setRenderError(classified.message);
    } finally {
      const completedAtMs = Date.now();
      const classified = caughtError ? classifyGenerationError(caughtError) : null;
      const status: GenerationAuditRecord["status"] = caughtError
        ? "failed"
        : cancelRef.current
          ? "cancelled"
          : notes.length > 0
            ? "partial"
            : "succeeded";

      const record: GenerationAuditRecord = {
        id: createAuditRecordId(),
        startedAtIso,
        completedAtIso: new Date(completedAtMs).toISOString(),
        durationMs: completedAtMs - runStartedAtMs,
        source: "conductor",
        status,
        scope: mode,
        engine:
          mode === "voices"
            ? "voice-only"
            : musicEngine === "score_exact"
              ? "exact-score-audio"
              : "lyria-3",
        sceneTitle:
          indices.length > 1
            ? `${scopeShortLabel} (${indices.length} scenes · last: ${lastSceneLabel})`
            : lastSceneLabel,
        playTitle: studio.title,
        styleName: score.style.name,
        styleId: score.style.id,
        tempoBpm: score.tempo,
        totalBars: score.barCount,
        singLyrics: studio.singText,
        lyriaModel: musicEngine === "lyria" ? lyriaModel : undefined,
        singingVoiceCount,
        spokenVoiceCount,
        cast: castAudit,
        requestPayloadBytes: totalPayloadBytes,
        compiledPrompt: compiledPromptForAudit || compiledLyriaPrompt,
        promptCharacterCount: (compiledPromptForAudit || compiledLyriaPrompt).length,
        musicJobId,
        composeJobId,
        transcribeJobId,
        voiceJobId,
        musicOutputBytes: musicOutputBytes || undefined,
        musicDurationSec: musicDurationSecTotal || undefined,
        musicMimeType,
        voiceOutputBytes: voiceOutputBytes || undefined,
        voiceDurationSec: voiceDurationSecTotal || undefined,
        staveCount,
        notices: notes,
        stages: auditStages,
        errorMessage: classified?.message,
        errorCategory: classified?.category,
        diagnosticHint: classified?.diagnosticHint,
      };
      setAuditRecords(saveGenerationAuditRecord(record));
      setActiveGenerationMode(null);
      setSuiteProgress(null);
      setRenderStage("");
    }
  };

  // Exports
  const handleDownloadMusicMaster = async () => {
    setRenderError(null);
    const readyTracks = suiteMovements
      .map((m) => m.track)
      .filter((t): t is NonNullable<typeof t> => Boolean(t));
    const slug = studio.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    try {
      if (readyTracks.length >= 2) {
        const { blob, ext } = await concatenateMusicTracksToMasterBlob(
          readyTracks
        );
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${slug}-music-${readyTracks.length}-scenes.${ext}`;
        a.click();
        URL.revokeObjectURL(url);
        return;
      }

      const single = readyTracks[0] ?? studio.renderedAudio;
      const hasCustomMix = mutedActors.size > 0 || soloActorId !== null;
      if (single && !(single.model === "score-exact-wav" && hasCustomMix)) {
        const ext = single.mimeType.includes("wav") ? "wav" : "mp3";
        const a = document.createElement("a");
        a.href = single.audioDataUrl;
        a.download = `${slug}-music.${ext}`;
        a.click();
        return;
      }

      // Render live written score honoring active Mute/Solo & speech-synced cue sheet
      const wav = await renderScoreToWavDataUrl(score, {
        mutedActors,
        soloActorId,
        practicum: studio.practicumConfig,
        cueSheet: !studio.singText ? (voiceAudition?.cueSheet ?? null) : null,
      });
      const a = document.createElement("a");
      a.href = wav.audioDataUrl;
      a.download = `${slug}-score.wav`;
      a.click();
    } catch (err) {
      setRenderError(
        err instanceof Error ? err.message : "Could not export music audio."
      );
    }
  };

  const handleDownloadVoicesMaster = () => {
    const urls = suiteMovements
      .map((m) => m.voiceTrack?.audioDataUrl)
      .filter((u): u is string => Boolean(u));
    const slug = studio.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    if (urls.length >= 2) {
      const blob = concatenateSuiteWavTracksToWavBlob(urls);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slug}-voices-${urls.length}-scenes.wav`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    const singleUrl = urls[0] ?? voiceAudition?.audioDataUrl;
    if (!singleUrl) return;
    const a = document.createElement("a");
    a.href = singleUrl;
    a.download = `${slug}-voices.wav`;
    a.click();
  };

  const handleDownloadCompleteMixWav = async () => {
    setRenderError(null);
    setIsMixingMaster(true);
    try {
      let orderedScenes: Array<{
        musicDataUrl?: string | null;
        voiceDataUrl?: string | null;
        cueSheet?: DialogueCueSheet | null;
      }>;

      if (suiteMovements.length > 1) {
        orderedScenes = suiteMovements
          .filter((m) => m.track !== null || m.voiceTrack !== null)
          .map((m) => ({
            musicDataUrl: m.track?.audioDataUrl ?? null,
            voiceDataUrl: m.voiceTrack?.audioDataUrl ?? null,
            cueSheet: m.voiceTrack?.cueSheet ?? null,
          }));
      } else {
        const hasCustomMix = mutedActors.size > 0 || soloActorId !== null;
        let musicUrl =
          studio.renderedAudio &&
          !(studio.renderedAudio.model === "score-exact-wav" && hasCustomMix)
            ? studio.renderedAudio.audioDataUrl
            : null;
        if (!musicUrl) {
          const wav = await renderScoreToWavDataUrl(score, {
            mutedActors,
            soloActorId,
            practicum: studio.practicumConfig,
            cueSheet: voiceAudition?.cueSheet ?? null,
          });
          musicUrl = wav.audioDataUrl;
        }
        orderedScenes = [
          {
            musicDataUrl: musicUrl,
            voiceDataUrl: voiceAudition?.audioDataUrl ?? null,
            cueSheet: voiceAudition?.cueSheet ?? null,
          },
        ];
      }

      const blob = await mixMusicAndVoiceScenesToWavBlob({
        scenes: orderedScenes,
        voiceOffsetSec: effectiveVoiceOffsetSec,
        musicDuckGain: musicBedLevel,
        sidechainCarveDb: studio.practicumConfig.sidechainVocalCarveDb,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const slug = studio.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      a.download = `${slug}-music-and-voices.wav`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setRenderError(
        err instanceof Error
          ? err.message
          : "Unable to mix Music + Voices WAV."
      );
    } finally {
      setIsMixingMaster(false);
    }
  };

  const handleDownloadMidi = () => {
    const bytes = exportScoreToMidi(score);
    const buffer = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength
    ) as ArrayBuffer;
    const blob = new Blob([buffer], { type: "audio/midi" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const slug = score.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    a.download = `${slug}.mid`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadJson = () => {
    const payload = {
      title: studio.title,
      author: studio.author,
      activeScene: studio.activeScene,
      score,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const slug = score.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    a.download = `${slug}-score.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveToFirebase = async () => {
    setSaveNotice(null);
    if (!user) {
      await signIn();
      return;
    }
    setIsSaving(true);
    try {
      const scenesToSave =
        studio.scenes.length > 0
          ? studio.scenes
          : [
              {
                id: "scene-1",
                act: "Act I",
                sceneNumber: "Scene 1",
                title: studio.title,
                intro: studio.playIntro,
                setting: studio.playSetting,
                stageDirections: performanceLibretto.silentDirectionNotes,
                dialogueLines: performanceLibretto.spokenLines,
                psychometrics: studio.psychometrics,
                styleId: studio.styleId,
                keyRoot: studio.keyRoot,
                timeSignature: studio.timeSignature,
              },
            ];

      await saveUserScript(user.uid, {
        title: studio.title,
        author: studio.author,
        theme: studio.theme,
        playIntro: studio.playIntro,
        playSetting: studio.playSetting,
        sourceText: studio.scriptText || studio.title,
        scenes: scenesToSave,
        styleId: studio.styleId,
        keyRoot: studio.keyRoot,
        timeSignature: studio.timeSignature,
        singText: studio.singText,
        vocalStyle: studio.vocalStyle,
        psychometrics: studio.psychometrics,
        actors: canonicalActors,
      });
      const updated = await listUserScripts(user.uid);
      setSavedScripts(updated);
      setSaveNotice("Saved to your library.");
    } catch (err) {
      setSaveNotice(
        err instanceof Error ? err.message : "Could not save play."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSelectPlayById = (selectedId: string) => {
    const preset = SCENARIO_PRESETS.find((p) => p.id === selectedId);
    if (preset) {
      stopTransport();
      studio.loadPlayIntoStudio({
        id: preset.id,
        title: preset.title,
        author: preset.author,
        theme: preset.theme,
        playIntro: preset.playIntro,
        playSetting: preset.playSetting,
        scenes: preset.scenes,
        initialSceneIndex: 0,
        styleId: preset.styleId,
        keyRoot: preset.keyRoot,
        timeSignature: preset.timeSignature,
        singText: preset.singText,
        vocalStyle: preset.vocalStyle,
        psychometrics: preset.psychometrics,
        actors: preset.actors,
      });
      return;
    }
    const saved = visibleSavedScripts.find((s) => s.id === selectedId);
    if (saved) {
      stopTransport();
      studio.loadPlayIntoStudio({
        id: saved.id,
        title: saved.title,
        author: saved.author,
        theme: saved.theme,
        playIntro: saved.playIntro,
        playSetting: saved.playSetting,
        scenes: saved.scenes,
        initialSceneIndex: 0,
        styleId: saved.styleId,
        keyRoot: saved.keyRoot,
        timeSignature: saved.timeSignature,
        singText: saved.singText,
        vocalStyle: saved.vocalStyle,
        psychometrics: saved.psychometrics,
        actors: saved.actors,
      });
    }
  };

  const handleToggleMute = (actorId: string) => {
    setMutedActors((prev) => {
      const next = new Set(prev);
      if (next.has(actorId)) next.delete(actorId);
      else next.add(actorId);
      return next;
    });
  };

  const handleToggleSolo = (actorId: string) => {
    setSoloActorId((prev) => (prev === actorId ? null : actorId));
  };

  const isGenerating = activeGenerationMode !== null;

  return (
    <div className="space-y-5">
      {/* Hidden Lyria 3 Audio element (used when Lyria 3 engine is active) */}
      {studio.renderedAudio &&
        studio.renderedAudio.model !== "score-exact-wav" && (
          <audio
            ref={audioRef}
            src={studio.renderedAudio.audioDataUrl}
            onLoadStart={() => {
              setAudioPlaying(false);
              setAudioCurrentTime(0);
              setAudioDuration(0);
            }}
            onPlay={() => setAudioPlaying(true)}
            onPause={() => setAudioPlaying(false)}
            onEnded={() => {
              setAudioPlaying(false);
              if (continuousSuitePlay && studio.scenes.length > 1) {
                const nextMvt = suiteMovements.find(
                  (m) =>
                    m.idx > studio.activeSceneIndex &&
                    m.track !== null &&
                    m.track.model !== "score-exact-wav"
                );
                if (nextMvt) {
                  pendingAutoplayRef.current = true;
                  studio.selectScene(nextMvt.idx);
                }
              }
            }}
            onTimeUpdate={(e) =>
              setAudioCurrentTime(e.currentTarget.currentTime)
            }
            onLoadedMetadata={(e) => {
              setAudioDuration(e.currentTarget.duration || 0);
              e.currentTarget.volume = volume;
              if (pendingAutoplayRef.current) {
                pendingAutoplayRef.current = false;
                void e.currentTarget.play().catch(() => {});
              }
            }}
          />
        )}

      {/* Hidden Character Voices Audio element */}
      {voiceAudition && (
        <audio
          ref={voiceAudioRef}
          src={voiceAudition.audioDataUrl}
          onLoadStart={() => {
            setVoiceIsSpeaking(false);
            setVoiceCurrentTime(0);
            setVoiceDuration(0);
          }}
          onPlay={() => setVoiceIsSpeaking(true)}
          onPause={() => setVoiceIsSpeaking(false)}
          onEnded={() => setVoiceIsSpeaking(false)}
          onTimeUpdate={(e) =>
            setVoiceCurrentTime(e.currentTarget.currentTime)
          }
          onLoadedMetadata={(e) => {
            setVoiceDuration(e.currentTarget.duration || 0);
            if (syncVoiceWithMusic && isAnyPlaying) {
              const desired = activeElapsedSec - voiceOffsetSec;
              if (
                desired >= 0 &&
                desired < (e.currentTarget.duration || Infinity)
              ) {
                e.currentTarget.currentTime = desired;
                void e.currentTarget.play().catch(() => {});
              }
            }
          }}
        />
      )}

      {/* COMPACT TOP BAR: Play & Scene Selector + Essential Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <p className="text-[11px] font-semibold tracking-wide text-[var(--ui-accent)]">
              Catastrophe &amp; Cadence
            </p>
            <h1 className="font-display text-2xl font-semibold leading-tight text-[var(--ui-ink)]">
              MPN Conservatory: The McKenney–Lacan Engine
            </h1>
            <p className="mt-0.5 text-xs text-[var(--ui-ink-secondary)]">
              Musical Psychometric Notation, Thom Fold Dynamics, Lacanian
              Discourse Calculus &amp; Multi-Voice Orchestral Synthesis
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-[var(--ui-ink-muted)]">
              Active Work: {studio.title} · {studio.author}
              {saveNotice ? ` · ${saveNotice}` : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select Play"
              value={studio.activeScriptId ?? ""}
              onChange={(e) => handleSelectPlayById(e.target.value)}
              className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
            >
              <optgroup label="Canonical Plays">
                {SCENARIO_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.scenes.length}{" "}
                    {p.scenes.length === 1 ? "scene" : "scenes"})
                  </option>
                ))}
              </optgroup>
              {visibleSavedScripts.length > 0 && (
                <optgroup label="Your Saved Plays">
                  {visibleSavedScripts.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>

            {studio.scenes.length > 1 && (
              <select
                aria-label="Select Active Scene"
                value={studio.activeSceneIndex}
                onChange={(e) => {
                  stopTransport();
                  studio.selectScene(Number(e.target.value));
                }}
                className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
              >
                {actGroups.map((group) => (
                  <optgroup key={group.actName} label={group.actName}>
                    {group.sceneIndices.map((idx) => {
                      const sc = studio.scenes[idx];
                      return (
                        <option key={sc.id} value={idx}>
                          {sc.act}, {sc.sceneNumber}: {sc.title}
                        </option>
                      );
                    })}
                  </optgroup>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/scripts?import=1"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
          >
            <Theater className="h-3.5 w-3.5" />
            <span>Import Play</span>
          </Link>
          <button
            type="button"
            onClick={() => void handleSaveToFirebase()}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)] disabled:opacity-50"
          >
            {isSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : saveNotice ? (
              <BookmarkCheck className="h-3.5 w-3.5 text-[#1F6F50]" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            <span>{user ? "Save" : "Sign In"}</span>
          </button>
          {studio.cachedSessionCount > 0 && (
            <button
              type="button"
              onClick={() => {
                stopTransport();
                void studio.clearLocalSessionCache();
              }}
              title="Clear locally cached scores and rendered audio for this play"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink-secondary)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
            >
              <span>Clear Local Cache ({studio.cachedSessionCount})</span>
            </button>
          )}
          <Link
            href="/mpn-conductor"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded bg-[var(--ui-inverse-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-inverse-ink)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)]"
          >
            <Wand2 className="h-3.5 w-3.5" />
            <span>4-Step Wizard</span>
          </Link>
        </div>
      </div>

      {/* AUTOMATIC CLOUD SESSION CONTINUITY & SNAPSHOTS */}
      <CloudSessionsBar />

      {/* CLEAN 3-STEP WORKSPACE */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* STEP 1 (LEFT COLUMN): PLAY, GENRE & CAST */}
        <section className="space-y-4 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4 lg:col-span-4">
          <div className="border-b border-[var(--ui-border)] pb-2.5">
            <h2 className="font-display text-lg font-semibold text-[var(--ui-ink)]">
              1. Genre, Cast &amp; Script
            </h2>
            <p className="text-xs text-[var(--ui-ink-muted)]">
              Changes here update the Conductor Score immediately.
            </p>
          </div>

          {/* Musical Genre */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="studio-genre"
                className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]"
              >
                Musical Genre &amp; Style
              </label>
              <button
                type="button"
                onClick={() => studio.applyStyleEnsemble(score.style.id)}
                className="text-[11px] font-medium text-[var(--ui-accent)] hover:underline"
              >
                Apply genre instruments
              </button>
            </div>
            <select
              id="studio-genre"
              value={studio.styleId}
              onChange={(e) => studio.setStyleId(e.target.value)}
              className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-2 text-xs font-medium text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
            >
              {GENRE_CATEGORY_ORDER.map((category) => (
                <optgroup key={category} label={category}>
                  {ORCHESTRATION_STYLES.filter(
                    (st) => st.genreCategory === category
                  ).map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} ({st.defaultTimeSignature} · {st.baseTempo} BPM)
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <p className="text-[11px] text-[var(--ui-ink-muted)]">
              {score.style.harmonyFlavor}
            </p>
            {studio.previousActorsBeforeGenreSwitch && (
              <div
                data-testid="genre-revert-bar"
                className="flex items-center justify-between gap-2 rounded border border-[var(--ui-accent)]/40 bg-[var(--ui-accent-soft)] px-2.5 py-1.5 text-[11px]"
              >
                <span className="truncate text-[var(--ui-ink)]">
                  Applied{" "}
                  <strong className="font-semibold">
                    {studio.lastAutoAppliedGenreName ?? score.style.name}
                  </strong>{" "}
                  ensemble
                </span>
                <button
                  type="button"
                  onClick={() => studio.revertGenreCast()}
                  className="shrink-0 whitespace-nowrap font-semibold text-[var(--ui-accent)] hover:underline"
                >
                  Revert Cast
                </button>
              </div>
            )}
          </div>

          {/* Key, Meter & Bars */}
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                Key
              </label>
              <select
                aria-label="Key"
                value={studio.keyRoot}
                onChange={(e) => studio.setKeyRoot(e.target.value)}
                className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 py-1.5 text-xs text-[var(--ui-ink)]"
              >
                {KEY_ROOTS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                Meter
              </label>
              <select
                aria-label="Meter"
                value={studio.timeSignature}
                onChange={(e) => studio.setTimeSignature(e.target.value)}
                className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 py-1.5 text-xs text-[var(--ui-ink)]"
              >
                {TIME_SIGNATURES.map((ts) => (
                  <option key={ts} value={ts}>
                    {ts}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                Bars
              </label>
              <select
                aria-label="Bars"
                value={studio.barCount}
                onChange={(e) => studio.setBarCount(Number(e.target.value))}
                className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 py-1.5 text-xs text-[var(--ui-ink)]"
              >
                <option value={8}>8 Bars</option>
                <option value={12}>12 Bars</option>
                <option value={16}>16 Bars</option>
                <option value={24}>24 Bars</option>
                <option value={32}>32 Bars</option>
              </select>
            </div>
          </div>

          {/* Performance Language & Script Translation */}
          <div className="space-y-1.5 border-t border-[var(--ui-border)] pt-3">
            <label
              htmlFor="studio-language"
              className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]"
            >
              <Languages className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
              <span>Performance Language</span>
            </label>
            <div className="flex items-center gap-2">
              <select
                id="studio-language"
                aria-label="Performance Language"
                value={studio.performanceLanguage}
                onChange={(e) =>
                  studio.setPerformanceLanguage(
                    e.target.value as PerformanceLanguageId
                  )
                }
                className="min-w-0 flex-1 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
              >
                {PERFORMANCE_LANGUAGES.map((lang) => (
                  <option key={lang.id} value={lang.id}>
                    {lang.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => void handleTranslateScript()}
                disabled={isTranslatingScript || !studio.scriptText.trim()}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)] disabled:opacity-50"
              >
                {isTranslatingScript ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Languages className="h-3.5 w-3.5" />
                )}
                <span>
                  {isTranslatingScript ? "Translating…" : "Translate Script"}
                </span>
              </button>
            </div>
            <p className="text-[11px] leading-snug text-[var(--ui-ink-muted)]">
              Spoken actor voices and Lyria 3 singing perform in{" "}
              {getPerformanceLanguageSpec(studio.performanceLanguage).label}
              {studio.performanceLanguage !== "en"
                ? " (script dialogue is localized automatically during voice synthesis, or click Translate Script to edit it directly)."
                : "."}
            </p>
          </div>

          {/* Cast Instruments & Vocal Soloists */}
          <div className="space-y-2 border-t border-[var(--ui-border)] pt-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                Cast Instruments &amp; Vocal Soloists
              </div>
              <span className="font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                Per-character
              </span>
            </div>
            <div className="space-y-2.5">
              {canonicalActors.map((actor, idx) => {
                const resolvedVp = resolveActorVocalProfile(
                  actor,
                  idx,
                  studio.singText,
                  studio.vocalStyle
                );
                return (
                  <div
                    key={actor.id}
                    className="space-y-1.5 border-b border-[var(--ui-border)] pb-2.5 last:border-b-0 last:pb-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate text-xs font-semibold text-[var(--ui-ink)]">
                          {actor.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleOpenPsychometricDrawer(actor.id)}
                          title={`Tune ${actor.name} vocal acoustics & psychometrics`}
                          className="shrink-0 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-0.5 text-[var(--ui-accent-secondary)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
                        >
                          <SlidersHorizontal className="h-3 w-3" />
                        </button>
                      </div>
                      <select
                        aria-label={`Instrument for ${actor.name}`}
                        value={actor.instrumentId}
                        onChange={(e) => {
                          const nextInst = e.target.value;
                          studio.setActors((prev) =>
                            prev.map((a, i) =>
                              i === idx ? { ...a, instrumentId: nextInst } : a
                            )
                          );
                        }}
                        className="w-40 shrink-0 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 py-1 text-xs text-[var(--ui-ink)]"
                      >
                        {INSTRUMENTS.map((inst) => (
                          <option key={inst.id} value={inst.id}>
                            {inst.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-[var(--ui-accent)]">
                        Vocal Role
                      </span>
                      <select
                        aria-label={`Vocal style for ${actor.name}`}
                        value={resolvedVp.mode}
                        onChange={(e) => {
                          const nextMode = e.target
                            .value as VocalPerformanceMode;
                          studio.setActors((prev) =>
                            prev.map((a, i) => {
                              if (i !== idx) return a;
                              const fach =
                                a.vocalProfile?.fach ??
                                recommendVocalFachForActor(a, i);
                              const defaults = buildDefaultVocalProfileForMode(
                                nextMode,
                                fach
                              );
                              return {
                                ...a,
                                vocalProfile: {
                                  ...defaults,
                                  tuningCents:
                                    a.vocalProfile?.tuningCents ??
                                    defaults.tuningCents,
                                },
                              };
                            })
                          );
                        }}
                        className="w-40 shrink-0 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2 py-1 text-[11px] font-medium text-[var(--ui-ink)]"
                      >
                        {VOCAL_PERFORMANCE_MODES.map((mode) => (
                          <option key={mode.id} value={mode.id}>
                            {mode.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {resolvedVp.mode !== "spoken" && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[var(--ui-accent-secondary)]">
                          Vocal Fach
                        </span>
                        <select
                          aria-label={`Vocal fach for ${actor.name}`}
                          value={resolvedVp.fach}
                          onChange={(e) => {
                            const nextFach = e.target.value as VocalFach;
                            studio.setActors((prev) =>
                              prev.map((a, i) => {
                                if (i !== idx) return a;
                                const base = resolveActorVocalProfile(
                                  a,
                                  idx,
                                  studio.singText,
                                  studio.vocalStyle
                                );
                                return {
                                  ...a,
                                  vocalProfile: { ...base, fach: nextFach },
                                };
                              })
                            );
                          }}
                          className="w-40 shrink-0 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 py-1 text-[11px] text-[var(--ui-ink)]"
                        >
                          {VOCAL_FACH_LIST.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.label} ({f.rangeLabel})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[var(--ui-ink-muted)]">
                        Cast Voice
                      </span>
                      <select
                        aria-label={`Spoken voice for ${actor.name}`}
                        value={actor.voiceName}
                        onChange={(e) => {
                          const nextVoice = e.target.value as DramaticVoiceName;
                          studio.setActors((prev) =>
                            prev.map((a, i) =>
                              i === idx ? { ...a, voiceName: nextVoice } : a
                            )
                          );
                        }}
                        className="w-40 shrink-0 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 py-1 text-[11px] text-[var(--ui-ink)]"
                      >
                        {DRAMATIC_VOICE_CAST.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Scene Dialogue */}
          <div className="space-y-1.5 border-t border-[var(--ui-border)] pt-3">
            <div className="flex items-center justify-between">
              <label
                htmlFor="studio-script-editor"
                className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]"
              >
                Active Scene Script
              </label>
              <button
                type="button"
                onClick={() => {
                  const inferred = analyzeTextPsychometrics(
                    performanceLibretto.pureSpokenText || studio.scriptText
                  );
                  studio.setPsychometrics(inferred);
                  studio.setAiComposedStaves(null);
                }}
                className="text-[11px] font-medium text-[var(--ui-accent)] hover:underline"
              >
                Analyze Emotion
              </button>
            </div>
            <textarea
              id="studio-script-editor"
              rows={5}
              value={studio.scriptText}
              onChange={(e) => studio.setScriptText(e.target.value)}
              placeholder="Paste scene dialogue (e.g. HAMLET: To be, or not to be...)"
              className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-2.5 text-xs leading-relaxed text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
            />
          </div>

          {/* Single Collapsed Drawer for Advanced Calculus, Libretto & Staging */}
          <div className="border-t border-[var(--ui-border)] pt-3">
            <button
              type="button"
              aria-expanded={showAdvanced}
              onClick={() => setShowAdvanced((v) => !v)}
              className="group flex w-full items-center justify-between text-left text-xs font-medium text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
            >
              <span className="inline-flex items-center gap-1.5">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
                <span>Advanced Settings (Calculus, Libretto &amp; Staging)</span>
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-300 ${
                  showAdvanced ? "rotate-180 text-[var(--ui-accent)]" : ""
                }`}
                style={{ transitionTimingFunction: "var(--ease-architectural)" }}
              />
            </button>

            <VelvetAccordion open={showAdvanced}>
              <div className="mt-3 space-y-4 border-t border-[var(--ui-border)] pt-3 text-xs">
                {/* Psychometric Sliders */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold uppercase tracking-wider text-[11px] text-[var(--ui-ink-secondary)]">
                      Psychometric Vectors
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        studio.setPsychometrics(SCENARIO_PRESETS[0].psychometrics);
                        studio.setTempoOverride(undefined);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Reset</span>
                    </button>
                  </div>
                  {[
                    {
                      key: "trauma",
                      label: "Trauma (Dynamics & Tension)",
                      val: studio.psychometrics.trauma,
                      set: (v: number) =>
                        studio.setPsychometrics((p) => ({ ...p, trauma: v })),
                    },
                    {
                      key: "entropy",
                      label: "Entropy (Tempo & Density)",
                      val: studio.psychometrics.entropy,
                      set: (v: number) =>
                        studio.setPsychometrics((p) => ({ ...p, entropy: v })),
                    },
                    {
                      key: "stability",
                      label: "Stability (Harmonic Gravity)",
                      val: studio.psychometrics.stability,
                      set: (v: number) =>
                        studio.setPsychometrics((p) => ({ ...p, stability: v })),
                    },
                  ].map((s) => (
                    <div key={s.key}>
                      <div className="mb-0.5 flex justify-between text-[11px]">
                        <span className="text-[var(--ui-ink-secondary)]">{s.label}</span>
                        <span className="font-mono-tabular font-semibold text-[var(--ui-ink)]">
                          {s.val.toFixed(2)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={s.val}
                        onChange={(e) => {
                          s.set(Number(e.target.value));
                          studio.setAiComposedStaves(null);
                        }}
                        className="archival-slider"
                      />
                    </div>
                  ))}
                </div>

                {/* Optional Default Lead Singing Toggle (for Lyria 3) */}
                <div className="space-y-2 border-t border-[var(--ui-border)] pt-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ui-ink)]">
                    <input
                      type="checkbox"
                      checked={studio.singText}
                      onChange={(e) => studio.setSingText(e.target.checked)}
                      className="accent-[var(--ui-accent)]"
                    />
                    <span>
                      Default lead actor to singing (Lyria 3 Vocal Libretto)
                    </span>
                  </label>
                  <p className="text-[11px] leading-snug text-[var(--ui-ink-muted)]">
                    Optional shortcut: you can set any character directly to a
                    singing Vocal Role in Cast Instruments &amp; Vocal Soloists
                    above without checking this box. Lyria 3 Vocal Libretto
                    applies when rendering with Lyria 3 AI Orchestra.
                  </p>
                  {studio.singText && (
                    <select
                      aria-label="Vocal Style"
                      value={studio.vocalStyle}
                      onChange={(e) =>
                        studio.setVocalStyle(e.target.value as VocalStyle)
                      }
                      className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs text-[var(--ui-ink)]"
                    >
                      {VOCAL_STYLES.map((vs) => (
                        <option key={vs.id} value={vs.id}>
                          {vs.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Conductor Direction & Prompt Preview */}
                <div className="space-y-2 border-t border-[var(--ui-border)] pt-3">
                  <input
                    type="text"
                    value={directorNote}
                    onChange={(e) => setDirectorNote(e.target.value)}
                    placeholder="Optional conductor note for Lyria 3"
                    className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs text-[var(--ui-ink)]"
                  />
                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setShowPromptPreview((v) => !v)}
                      className="link-archival text-[11px] font-medium text-[var(--ui-accent)]"
                    >
                      {showPromptPreview
                        ? "Hide Lyria Prompt"
                        : "Inspect Lyria Prompt"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDialectic((v) => !v)}
                      className="link-archival text-[11px] font-medium text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                    >
                      {showDialectic
                        ? "Hide P57 Dialectic Panel"
                        : "Show P57 Dialectic Panel"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAuditLog((v) => !v)}
                      className="link-archival text-[11px] font-medium text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                    >
                      {showAuditLog
                        ? "Hide Generation Log"
                        : `Generation Log & Analysis (${auditRecords.length})`}
                    </button>
                  </div>
                  <VelvetAccordion open={showPromptPreview}>
                    <pre className="mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-2.5 font-mono-tabular text-[10px] text-[var(--ui-ink-secondary)]">
                      {compiledLyriaPrompt}
                    </pre>
                  </VelvetAccordion>
                </div>
              </div>
            </VelvetAccordion>
          </div>
        </section>

        {/* RIGHT COLUMN: STEP 2 (GENERATE & PLAY) + STEP 3 (LIVE CONDUCTOR SCORE) */}
        <div className="space-y-5 lg:col-span-8">
          {/* STEP 2: GENERATE & PLAY AUDIO */}
          <section className="space-y-4 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] pb-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[var(--ui-ink)]">
                  2. Generate &amp; Play Audio
                </h2>
                <p className="text-xs text-[var(--ui-ink-muted)]">
                  Choose a Scene, Act, or Entire Play — then generate Music,
                  Voices, or Both.
                </p>
              </div>

              {/* Music Engine Selector */}
              <div className="inline-flex rounded border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    stopTransport();
                    setMusicEngine("score_exact");
                  }}
                  title="Composes real multi-stave music and plays/renders the exact written score notes"
                  className={`whitespace-nowrap rounded px-2.5 py-1 font-medium transition-colors ${
                    musicEngine === "score_exact"
                      ? "bg-[var(--ui-surface)] text-[var(--ui-ink)] shadow-xs"
                      : "text-[var(--ui-ink-secondary)]"
                  }`}
                >
                  Exact Score Audio
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopTransport();
                    setMusicEngine("lyria");
                  }}
                  title="Generates a Lyria 3 AI orchestral MP3 and transcribes it onto the Conductor Score"
                  className={`whitespace-nowrap rounded px-2.5 py-1 font-medium transition-colors ${
                    musicEngine === "lyria"
                      ? "bg-[var(--ui-surface)] text-[var(--ui-ink)] shadow-xs"
                      : "text-[var(--ui-ink-secondary)]"
                  }`}
                >
                  Lyria 3 AI Orchestra
                </button>
              </div>
            </div>

            {/* Scope Selector Row */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                  Target
                </span>
                <div className="inline-flex rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setGenerationScope("active_scene")}
                    className={`whitespace-nowrap rounded px-2.5 py-1 font-medium transition-colors ${
                      effectiveScope === "active_scene"
                        ? "bg-[var(--ui-inverse-bg)] text-[var(--ui-inverse-ink)]"
                        : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                    }`}
                  >
                    Active Scene
                  </button>
                  {studio.scenes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setGenerationScope("single_act")}
                      className={`whitespace-nowrap rounded px-2.5 py-1 font-medium transition-colors ${
                        effectiveScope === "single_act"
                          ? "bg-[var(--ui-inverse-bg)] text-[var(--ui-inverse-ink)]"
                          : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                      }`}
                    >
                      Single Act
                    </button>
                  )}
                  {studio.scenes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setGenerationScope("entire_play")}
                      className={`whitespace-nowrap rounded px-2.5 py-1 font-medium transition-colors ${
                        effectiveScope === "entire_play"
                          ? "bg-[var(--ui-inverse-bg)] text-[var(--ui-inverse-ink)]"
                          : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                      }`}
                    >
                      Entire Play ({studio.scenes.length} Scenes)
                    </button>
                  )}
                </div>

                {effectiveScope === "single_act" && actGroups.length > 0 && (
                  <select
                    aria-label="Choose Act"
                    value={effectiveActName}
                    onChange={(e) => setSelectedActOverride(e.target.value)}
                    className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1 text-xs font-medium text-[var(--ui-ink)]"
                  >
                    {actGroups.map((g) => (
                      <option key={g.actName} value={g.actName}>
                        {g.actName} ({g.sceneIndices.length}{" "}
                        {g.sceneIndices.length === 1 ? "Scene" : "Scenes"})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {musicEngine === "lyria" && (
                <div className="inline-flex rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setLyriaModel("lyria-3-pro-preview")}
                    className={`whitespace-nowrap rounded px-2 py-0.5 font-medium ${
                      lyriaModel === "lyria-3-pro-preview"
                        ? "bg-[var(--ui-surface)] text-[var(--ui-ink)]"
                        : "text-[var(--ui-ink-secondary)]"
                    }`}
                  >
                    Full Track (Pro)
                  </button>
                  <button
                    type="button"
                    onClick={() => setLyriaModel("lyria-3-clip-preview")}
                    className={`whitespace-nowrap rounded px-2 py-0.5 font-medium ${
                      lyriaModel === "lyria-3-clip-preview"
                        ? "bg-[var(--ui-surface)] text-[var(--ui-ink)]"
                        : "text-[var(--ui-ink-secondary)]"
                    }`}
                  >
                    30s Clip
                  </button>
                </div>
              )}
            </div>

            {/* 3 Clear Generate Buttons — Full Staged Play (Music + Voices) is Primary */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <button
                type="button"
                disabled={isGenerating}
                onClick={() => void handleGenerate("both")}
                className="btn-sheen flex flex-col items-start gap-0.5 rounded-[var(--ui-radius-card)] bg-[var(--ui-accent)] px-3.5 py-2.5 text-left text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)] disabled:opacity-55"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  {activeGenerationMode === "both" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Layers className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {activeGenerationMode === "both"
                      ? "Staging Full Play…"
                      : "Stage Play (Music + Voices)"}
                  </span>
                </span>
                <span className="text-[11px] text-[var(--ui-accent-ink)]/85">
                  {(() => {
                    const count = new Set(
                      performanceLibretto.spokenLines.map((l) => l.speaker)
                    ).size;
                    return count > 1
                      ? `Orchestra + all ${count} cast voices (${performanceLibretto.spokenLines.length} lines)`
                      : `Orchestra + spoken cast for ${scopeShortLabel}`;
                  })()}
                </span>
              </button>

              <button
                type="button"
                disabled={
                  isGenerating ||
                  (effectiveScope === "active_scene" &&
                    performanceLibretto.spokenLines.length === 0)
                }
                onClick={() => void handleGenerate("voices")}
                className="btn-sheen flex flex-col items-start gap-0.5 rounded-[var(--ui-radius-card)] border border-[var(--ui-ink)] bg-[var(--ui-surface)] px-3.5 py-2.5 text-left text-[var(--ui-ink)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)] disabled:opacity-50"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  {activeGenerationMode === "voices" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Mic2 className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {activeGenerationMode === "voices"
                      ? "Generating Voices…"
                      : "Generate Voices Only"}
                  </span>
                </span>
                <span className="text-[11px] text-[var(--ui-ink-secondary)]">
                  {(() => {
                    const speakers = Array.from(
                      new Set(
                        performanceLibretto.spokenLines.map((l) => l.speaker)
                      )
                    );
                    return speakers.length > 1
                      ? `${speakers.length} distinct cast voices (${speakers.slice(0, 3).join(", ")}${speakers.length > 3 ? "…" : ""})`
                      : `Spoken cast performance for ${scopeShortLabel}`;
                  })()}
                </span>
              </button>

              <button
                type="button"
                disabled={isGenerating}
                onClick={() => void handleGenerate("music")}
                className="btn-sheen flex flex-col items-start gap-0.5 rounded-[var(--ui-radius-card)] bg-[var(--ui-inverse-bg)] px-3.5 py-2.5 text-left text-[var(--ui-inverse-ink)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] disabled:opacity-55"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  {activeGenerationMode === "music" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {activeGenerationMode === "music"
                      ? "Composing Music…"
                      : "Compose Music Only"}
                  </span>
                </span>
                <span className="text-[11px] text-[var(--ui-inverse-ink)]/80">
                  Instrumental score only for {scopeShortLabel}
                </span>
              </button>
            </div>

            {/* Live Progress, Stop Button, & Notices */}
            {isGenerating && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ui-border)] pt-3">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="truncate font-medium text-[var(--ui-ink)]">
                      {renderStage || suiteProgress?.label}
                    </span>
                    {suiteProgress && suiteProgress.total > 1 && (
                      <span className="font-mono-tabular shrink-0 text-[var(--ui-accent)]">
                        Scene {suiteProgress.current} / {suiteProgress.total}
                      </span>
                    )}
                  </div>
                  {suiteProgress && suiteProgress.total > 1 && (
                    <div className="h-1.5 w-full overflow-hidden rounded bg-[var(--ui-surface-subtle)]">
                      <div
                        className="h-full bg-[var(--ui-accent)] transition-all duration-300"
                        style={{
                          width: `${Math.round(
                            ((suiteProgress.current - 0.5) /
                              suiteProgress.total) *
                              100
                          )}%`,
                        }}
                      />
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    cancelRef.current = true;
                  }}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-accent)]"
                >
                  <Square className="h-3 w-3" />
                  <span>Stop</span>
                </button>
              </div>
            )}

            {renderNotice && (
              <div className="rounded border border-[var(--ui-accent-secondary)]/40 bg-[var(--ui-accent-soft)] px-3 py-2 text-xs text-[var(--ui-ink)]">
                {renderNotice}
              </div>
            )}

            {renderError && (
              <div className="flex flex-wrap items-start justify-between gap-2 rounded border border-[var(--ui-accent)]/40 bg-[var(--ui-accent-soft)] px-3 py-2 text-xs text-[var(--ui-accent)]">
                <div className="flex min-w-0 flex-1 items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{renderError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAuditLog(true)}
                  className="shrink-0 font-semibold underline underline-offset-2 hover:opacity-80"
                >
                  Inspect Saved Log
                </button>
              </div>
            )}

            {/* SINGLE CLEAN PLAYBACK TRANSPORT BAR */}
            <div className="space-y-2.5 border-t border-[var(--ui-border)] pt-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={toggleTransport}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--ui-inverse-bg)] text-[var(--ui-inverse-ink)] transition-colors hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)]"
                    aria-label={isAnyPlaying ? "Pause music" : "Play music"}
                  >
                    {isAnyPlaying ? (
                      <Pause className="h-4 w-4" />
                    ) : (
                      <Play className="ml-0.5 h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={stopTransport}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                    aria-label="Stop music"
                  >
                    <Square className="h-3.5 w-3.5" />
                  </button>

                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--ui-ink)]">
                      {isPlayingLyriaTrack
                        ? "Lyria 3 AI Orchestra (Synced to Transcribed Score)"
                        : "Exact Score Audio (Plays Written Score Note-for-Note)"}
                    </div>
                    <div className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                      {score.style.name} · {score.keyRoot} {score.mode} ·{" "}
                      {score.tempo} BPM · Measure {activeVisualMeasure + 1} of{" "}
                      {score.barCount}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-mono-tabular text-xs text-[var(--ui-ink-secondary)]">
                    {formatClock(activeElapsedSec)} /{" "}
                    {formatClock(
                      isPlayingLyriaTrack && audioDuration > 0
                        ? audioDuration
                        : scoreDurationSec
                    )}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Volume2 className="h-3.5 w-3.5 text-[var(--ui-ink-muted)]" />
                    <input
                      type="range"
                      aria-label="Volume"
                      min={0}
                      max={1}
                      step={0.02}
                      value={volume}
                      onChange={(e) => setVolume(Number(e.target.value))}
                      className="archival-slider w-20"
                    />
                  </div>
                </div>
              </div>

              <input
                type="range"
                aria-label="Playback position"
                min={0}
                max={1}
                step={0.002}
                value={activeProgress}
                onChange={(e) => seekToRatio(Number(e.target.value))}
                className="archival-slider"
              />
            </div>

            {/* CHARACTER VOICE TRACK (clean inline row when voices exist) */}
            {voiceAudition && (
              <div className="space-y-2.5 border-t border-[var(--ui-border)] pt-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-[var(--ui-accent)]">
                    Character Voices ·{" "}
                    <span className="font-normal text-[var(--ui-ink-secondary)]">
                      {voiceAudition.voiceAssignments
                        .map((v) => `${v.speaker} (${v.voiceName})`)
                        .join(" · ")}
                    </span>
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {score.syncMetrics && voiceAudition.cueSheet && (
                      <span className="font-mono-tabular text-[10px] text-[var(--ui-ink-secondary)]">
                        Cue-Locked · {voiceAudition.cueSheet.cues.length} lines ·{" "}
                        {score.barCount} bars · Δ
                        {score.syncMetrics.tailSyncErrorSec.toFixed(2)}s
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setSyncVoiceWithMusic((v) => !v)}
                      className={`whitespace-nowrap rounded border px-2 py-0.5 font-mono-tabular text-[10px] font-semibold ${
                        syncVoiceWithMusic
                          ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                          : "border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-ink-secondary)]"
                      }`}
                    >
                      {syncVoiceWithMusic
                        ? "Locked to Music"
                        : "Play Independently"}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const vEl = voiceAudioRef.current;
                      if (!vEl) return;
                      if (vEl.paused) void vEl.play().catch(() => {});
                      else vEl.pause();
                    }}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                    aria-label={
                      voiceIsSpeaking ? "Pause voices" : "Play voices"
                    }
                  >
                    {voiceIsSpeaking ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="ml-0.5 h-3.5 w-3.5" />
                    )}
                  </button>
                  <input
                    type="range"
                    aria-label="Voice timeline"
                    min={0}
                    max={Math.max(
                      0.1,
                      voiceDuration || voiceAudition.durationSec || 1
                    )}
                    step={0.1}
                    value={Math.min(
                      voiceCurrentTime,
                      voiceDuration || voiceAudition.durationSec || 1
                    )}
                    onChange={(e) => {
                      const nextSec = Number(e.target.value);
                      setVoiceCurrentTime(nextSec);
                      if (voiceAudioRef.current) {
                        voiceAudioRef.current.currentTime = nextSec;
                      }
                    }}
                    className="archival-slider flex-1"
                  />
                  <span className="font-mono-tabular shrink-0 text-[11px] text-[var(--ui-ink-secondary)]">
                    {formatClock(voiceCurrentTime)} /{" "}
                    {formatClock(
                      voiceDuration || voiceAudition.durationSec || 0
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      // Start both tracks synchronously inside the click gesture (no setTimeout)
                      // so browser autoplay policies never block actor dialogue.
                      setSyncVoiceWithMusic(true);
                      userStoppedRef.current = false;
                      if (voiceAudioRef.current) {
                        voiceAudioRef.current.pause();
                        voiceAudioRef.current.currentTime = 0;
                      }
                      if (isPlayingLyriaTrack && audioRef.current) {
                        engineRef.current?.stop();
                        audioRef.current.currentTime = 0;
                        void audioRef.current.play();
                      } else {
                        if (audioRef.current) {
                          audioRef.current.pause();
                          audioRef.current.currentTime = 0;
                        }
                        engineRef.current?.stop();
                        engineRef.current?.play();
                      }
                      unlockAndSyncVoiceOnGesture(0);
                    }}
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded bg-[var(--ui-inverse-bg)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--ui-inverse-ink)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)]"
                  >
                    <Play className="h-3 w-3" />
                    <span>Play Music + Voices</span>
                  </button>
                  <button
                    type="button"
                    disabled={isMixingMaster}
                    onClick={() => void handleDownloadCompleteMixWav()}
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-accent)]/50 bg-[var(--ui-surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--ui-accent)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] disabled:opacity-50"
                  >
                    {isMixingMaster ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Download className="h-3 w-3" />
                    )}
                    <span>Mix (.wav)</span>
                  </button>
                </div>

                {syncVoiceWithMusic && (
                  <div className="grid grid-cols-1 gap-3 text-[11px] sm:grid-cols-2">
                    {voiceAudition.cueSheet ? (
                      <div className="flex items-center gap-2 font-mono-tabular text-[11px] text-[var(--ui-ink-secondary)]">
                        <span>
                          Speech-First Lock · {voiceAudition.cueSheet.preludeSec.toFixed(1)}s
                          prelude · {voiceAudition.cueSheet.cadenceTailSec.toFixed(1)}s cadence
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="shrink-0 text-[var(--ui-ink-secondary)]">
                          Voice Delay +{voiceOffsetSec.toFixed(1)}s
                        </span>
                        <input
                          type="range"
                          aria-label="Voice entry delay"
                          min={0}
                          max={8}
                          step={0.5}
                          value={voiceOffsetSec}
                          onChange={(e) =>
                            setVoiceOffsetSec(Number(e.target.value))
                          }
                          className="archival-slider"
                        />
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <span className="shrink-0 text-[var(--ui-ink-secondary)]">
                        Music Under Speech {Math.round(musicBedLevel * 100)}%
                      </span>
                      <input
                        type="range"
                        aria-label="Music volume under speech"
                        min={0.15}
                        max={1}
                        step={0.05}
                        value={musicBedLevel}
                        onChange={(e) =>
                          setMusicBedLevel(Number(e.target.value))
                        }
                        className="archival-slider"
                      />
                    </div>
                  </div>
                )}

                {voiceAudition.orderedTurns &&
                  voiceAudition.orderedTurns.length > 0 && (
                    <div className="space-y-1.5 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-2.5 text-[11px]">
                      <div className="flex items-center justify-between gap-2 font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                        <span>
                          Performed Dialogue Script ·{" "}
                          {voiceAudition.orderedTurns.length}{" "}
                          {voiceAudition.orderedTurns.length === 1
                            ? "Turn"
                            : "Turns"}{" "}
                          · {voiceAudition.voiceAssignments.length}{" "}
                          {voiceAudition.voiceAssignments.length === 1
                            ? "Voice"
                            : "Voices"}
                          {voiceAudition.languageLabel
                            ? ` · ${voiceAudition.languageLabel}`
                            : ""}
                        </span>
                        <span className="text-[var(--ui-accent)]">
                          Chronological Cast Order
                        </span>
                      </div>
                      <ol className="max-h-36 space-y-1 overflow-y-auto pr-1">
                        {voiceAudition.orderedTurns.map((turn) => (
                          <li
                            key={`${turn.order}-${turn.speaker}`}
                            className="leading-snug text-[var(--ui-ink-secondary)]"
                          >
                            <span className="font-mono-tabular mr-1.5 text-[10px] text-[var(--ui-ink-muted)]">
                              {turn.order}.
                            </span>
                            <span className="font-semibold text-[var(--ui-ink)]">
                              {turn.speaker}
                            </span>{" "}
                            <span className="font-mono-tabular text-[10px] text-[var(--ui-accent)]">
                              ({turn.voiceName})
                            </span>
                            :{" "}
                            <span>{turn.text || turn.preview}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
              </div>
            )}

            {/* PLAY ACTS & SCENES STATUS (shown cleanly when multi-scene) */}
            {studio.scenes.length > 1 && (
              <div className="space-y-2.5 border-t border-[var(--ui-border)] pt-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 font-mono-tabular font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                    <ListMusic className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
                    <span>
                      Acts &amp; Scenes · {renderedSuiteCount}/
                      {studio.scenes.length} Music · {renderedVoiceSuiteCount}/
                      {studio.scenes.length} Voices
                    </span>
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--ui-ink-secondary)]">
                    <input
                      type="checkbox"
                      checked={continuousSuitePlay}
                      onChange={(e) => setContinuousSuitePlay(e.target.checked)}
                      className="accent-[var(--ui-accent)]"
                    />
                    <span>Auto-advance scenes</span>
                  </label>
                </div>

                <div className="space-y-2">
                  {actGroups.map((group) => (
                    <div key={group.actName} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-mono-tabular font-semibold text-[var(--ui-ink-secondary)]">
                          {group.actName}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setGenerationScope("single_act");
                            setSelectedActOverride(group.actName);
                          }}
                          className="text-[11px] font-medium text-[var(--ui-accent)] hover:underline"
                        >
                          Target {group.actName}
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                        {group.sceneIndices.map((sceneIdx) => {
                          const mvt = suiteMovements[sceneIdx];
                          if (!mvt) return null;
                          const isActive = mvt.idx === studio.activeSceneIndex;
                          const status =
                            mvt.track && mvt.voiceTrack
                              ? "Music + Voices"
                              : mvt.track
                              ? "Music Ready"
                              : mvt.voiceTrack
                              ? "Voices Ready"
                              : "Ready";
                          return (
                            <button
                              key={mvt.key}
                              type="button"
                              onClick={() => {
                                stopTransport();
                                studio.selectScene(mvt.idx);
                              }}
                              className={`flex items-center justify-between gap-2 rounded border px-2.5 py-1.5 text-left text-xs transition-colors ${
                                isActive
                                  ? "border-[var(--ui-accent)] bg-[var(--ui-bg)] text-[var(--ui-ink)]"
                                  : "border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-ink-secondary)] hover:border-[var(--ui-accent)]/50"
                              }`}
                            >
                              <span className="truncate font-medium">
                                <span className="font-mono-tabular mr-1.5 text-[10px] font-semibold text-[var(--ui-accent)]">
                                  {mvt.roman}.
                                </span>
                                {mvt.scene.title}
                              </span>
                              <span
                                className={`shrink-0 font-mono-tabular text-[10px] ${
                                  mvt.track || mvt.voiceTrack
                                    ? "text-[#1F6F50]"
                                    : "text-[var(--ui-ink-muted)]"
                                }`}
                              >
                                {status}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* STEP 3: LIVE CONDUCTOR MULTI-STAVE SCORE (REAL, INTERACTIVE, NOTE-FOR-NOTE) */}
          <section className="space-y-3 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <Music className="h-4 w-4 text-[var(--ui-accent)]" />
                  <h2 className="font-display text-lg font-semibold text-[var(--ui-ink)]">
                    3. Live Conductor Multi-Stave Score
                  </h2>
                </div>
                <p className="text-xs text-[var(--ui-ink-muted)]">
                  {score.compositionSource === "ai-symbolic"
                    ? isPlayingLyriaTrack
                      ? "Approximate Reference Score (Transcribed from Lyria 3 AI Orchestra) · Click any measure to seek or any note to audition."
                      : "AI-Composed Score · Exact 1:1 Score-to-Audio Realization across 23 dedicated instrument patches · Click any measure or note."
                    : "Algorithmic Preview Score · Exact 1:1 playback via 23 dedicated instrument patches · Click Compose & Render Music for an AI through-composed score."}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* 3-Tier McKenney-Lacan Calculus Engraving Switch */}
                <div
                  className="inline-flex items-center rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-0.5"
                  role="group"
                  aria-label="McKenney-Lacan engraving density"
                >
                  {(
                    [
                      { id: "concert", label: "Concert" },
                      { id: "symbolic", label: "Symbolic" },
                      { id: "full", label: "Full Calculus" },
                    ] as const
                  ).map((tier) => (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() =>
                        studio.setEngravingTier(tier.id as EngravingTier)
                      }
                      className={`whitespace-nowrap rounded-sm px-2 py-1 text-[11px] font-medium transition-colors ${
                        studio.engravingTier === tier.id
                          ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                          : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                      }`}
                    >
                      {tier.label}
                    </button>
                  ))}
                </div>

                {/* Calculus Authority (kappa) Dial */}
                <div
                  className="inline-flex items-center gap-2 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1"
                  title="Calculus Authority (κ): 0% preserves pure genre idiom; 50% balances genre and McKenney-Lacan calculus; 100% enforces pure psychometric calculus across notes and sound."
                >
                  <span className="font-mono-tabular whitespace-nowrap text-[11px] font-semibold text-[var(--ui-accent)]">
                    κ={Math.round(studio.calculusAuthority * 100)}%
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    aria-label="Calculus Authority dial"
                    value={studio.calculusAuthority}
                    onChange={(e) =>
                      studio.setCalculusAuthority(Number(e.target.value))
                    }
                    className="h-1.5 w-20 cursor-pointer accent-[var(--ui-accent)]"
                  />
                  <span className="hidden font-mono-tabular text-[10px] text-[var(--ui-ink-secondary)] xl:inline">
                    {studio.calculusAuthority <= 0.15
                      ? "Genre Pure"
                      : studio.calculusAuthority >= 0.85
                      ? "Pure Calculus"
                      : "Dialectical"}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    handleOpenPsychometricDrawer(
                      inspectedCell?.actorId ??
                        canonicalActors[0]?.id ??
                        ""
                    )
                  }
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
                  <span>Psychometrics A/B</span>
                </button>

                <div className="inline-flex items-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-1.5 py-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      setZoom((z) =>
                        Math.max(0.75, Number((z - 0.1).toFixed(2)))
                      )
                    }
                    className="p-1 text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                    aria-label="Zoom out score"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-mono-tabular w-9 text-center text-xs text-[var(--ui-ink-secondary)]">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setZoom((z) =>
                        Math.min(1.8, Number((z + 0.1).toFixed(2)))
                      )
                    }
                    className="p-1 text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                    aria-label="Zoom in score"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setScorePopoutOpen(true)}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded bg-[var(--ui-inverse-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-inverse-ink)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)]"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>Full-Screen Score</span>
                </button>
              </div>
            </div>

            <ScoreCanvas
              score={displayedScore}
              currentMeasure={activeVisualMeasure}
              currentBeat={activeVisualBeat}
              isPlaying={isAnyPlaying}
              mutedActorIds={mutedActors}
              soloActorId={soloActorId}
              onToggleMute={handleToggleMute}
              onToggleSolo={handleToggleSolo}
              onSeekMeasure={handleSeekMeasure}
              onAuditionNote={handleAuditionNote}
              engravingTier={studio.engravingTier}
              inspectedCell={inspectedCell}
              onInspectMeasure={handleInspectMeasure}
              onOpenPsychometricDrawer={handleOpenPsychometricDrawer}
              zoom={zoom}
            />

            {/* Clickable Per-Measure McKenney-Lacan Derivation Inspector */}
            {inspectedData && (
              <MeasureDerivationCard
                stave={inspectedData.stave}
                measure={inspectedData.measure}
                score={displayedScore}
                onClose={() => setInspectedCell(null)}
                onAuditionCharacterBar={(measureIndex, actorId) =>
                  engineRef.current?.auditionMeasure(measureIndex, actorId)
                }
                onAuditionFullBar={(measureIndex) =>
                  engineRef.current?.auditionMeasure(measureIndex)
                }
                onOpenPsychometricDrawer={(actorId) =>
                  handleOpenPsychometricDrawer(actorId)
                }
              />
            )}

            {/* Clean Export Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ui-border)] pt-3">
              <span className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-muted)]">
                Export
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {hasAnyCombinedPair && (
                  <button
                    type="button"
                    disabled={isMixingMaster}
                    onClick={() => void handleDownloadCompleteMixWav()}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded bg-[var(--ui-inverse-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-inverse-ink)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] disabled:opacity-50"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>Music + Voices (.wav)</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleDownloadMusicMaster()}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
                >
                  <FileAudio className="h-3.5 w-3.5" />
                  <span>
                    {renderedSuiteCount >= 2
                      ? `Music (${renderedSuiteCount} Scenes)`
                      : "Music Audio"}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={!voiceAudition && renderedVoiceSuiteCount === 0}
                  onClick={handleDownloadVoicesMaster}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)] disabled:opacity-40"
                >
                  <Mic2 className="h-3.5 w-3.5" />
                  <span>Voices (.wav)</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadMidi}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>MIDI (.mid)</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportScoreToPdf(
                      displayedScore,
                      "performer",
                      studio.engravingTier
                    )
                  }
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Performer PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportScoreToPdf(
                      displayedScore,
                      "conductor",
                      studio.engravingTier
                    )
                  }
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded bg-[var(--ui-accent)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Conductor PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                >
                  <FileCode className="h-3.5 w-3.5" />
                  <span>JSON</span>
                </button>
              </div>
            </div>
          </section>

          {/* Conservatory Multi-Act Performance, Live Perturbation Podium & Gottman Matrix Deck */}
          <section className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ui-border)] pb-3">
              <div>
                <span className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-accent)]">
                  McKenney–Lacan Dialectical Performance &amp; Archive Deck
                </span>
                <h3 className="font-display text-lg font-semibold text-[var(--ui-ink)]">
                  {conservatoryTab === "practicum"
                    ? "Conservatory Practicum Dials & Multi-Pass AI Quality Jury"
                    : conservatoryTab === "genre_qa"
                    ? "17-Genre Audio Authenticity QA Jury (4-Agent Listening)"
                    : conservatoryTab === "timeline"
                    ? "Master Act/Scene Timeline & Standalone Performance Stitcher"
                    : conservatoryTab === "podium"
                    ? "Live Perturbation Podium & Multi-Take Conservatory Versions"
                    : "Interactive Gottman Relational Dyad Matrix"}
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConservatoryTab("practicum")}
                  className={`whitespace-nowrap shrink-0 rounded border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    conservatoryTab === "practicum"
                      ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                      : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                  }`}
                >
                  Practicum &amp; AI Jury
                </button>
                <button
                  type="button"
                  data-testid="tab-genre-qa"
                  onClick={() => setConservatoryTab("genre_qa")}
                  className={`whitespace-nowrap shrink-0 rounded border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    conservatoryTab === "genre_qa"
                      ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                      : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                  }`}
                >
                  Genre QA Jury (17)
                </button>
                <button
                  type="button"
                  onClick={() => setConservatoryTab("timeline")}
                  className={`whitespace-nowrap shrink-0 rounded border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    conservatoryTab === "timeline"
                      ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                      : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                  }`}
                >
                  Master Timeline ({studio.scenes.length})
                </button>
                <button
                  type="button"
                  onClick={() => setConservatoryTab("podium")}
                  className={`whitespace-nowrap shrink-0 rounded border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    conservatoryTab === "podium"
                      ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                      : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                  }`}
                >
                  Live Perturbation &amp; Takes ({studio.perturbations.length}/
                  {studio.takes.length})
                </button>
                <button
                  type="button"
                  onClick={() => setConservatoryTab("gottman")}
                  className={`whitespace-nowrap shrink-0 rounded border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    conservatoryTab === "gottman"
                      ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                      : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                  }`}
                >
                  Gottman Dyad Matrix
                </button>
              </div>
            </div>

            <div key={conservatoryTab} className="tab-crossfade">
              {conservatoryTab === "practicum" && (
                <PracticumQualityDeck
                  score={displayedScore}
                  compiledLyriaPrompt={compiledLyriaPrompt}
                  onApplyCorrectiveLyriaNote={(note) => setDirectorNote(note)}
                />
              )}
              {conservatoryTab === "genre_qa" && (
                <GenreQaJuryPanel
                  score={displayedScore}
                  compiledLyriaPrompt={compiledLyriaPrompt}
                  onApplyCorrectiveLyriaNote={(note) => setDirectorNote(note)}
                />
              )}
              {conservatoryTab === "timeline" && <MasterPerformancePanel />}
              {conservatoryTab === "podium" && (
                <LivePerturbationPodium
                  currentMeasure={activeVisualMeasure}
                  isPlaying={isAnyPlaying}
                  onImmediateScansionTrigger={() => {
                    pendingImmediateScansionRef.current = true;
                  }}
                />
              )}
              {conservatoryTab === "gottman" && <GottmanDyadMatrix />}
            </div>
          </section>

          {/* Optional P57 Dialectic Topology (only shown when explicitly enabled in Advanced Settings) */}
          {showDialectic && (
            <section className="velvet-modal rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4">
              <div className="mb-3 flex items-center justify-between border-b border-[var(--ui-border)] pb-2">
                <h3 className="font-display text-base font-semibold text-[var(--ui-ink)]">
                  P57 Dialectic &amp; Interaction Topology
                </h3>
                <button
                  type="button"
                  onClick={() => setShowDialectic(false)}
                  className="link-archival text-xs text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
                >
                  Close
                </button>
              </div>
              <DialecticTopologyPanel
                score={displayedScore}
                actors={canonicalActors}
              />
            </section>
          )}

          {showAuditLog && (
            <div className="velvet-modal">
              <GenerationAuditPanel
                records={auditRecords}
                onClear={() => {
                  clearGenerationAuditRecords();
                  setAuditRecords([]);
                }}
                onClose={() => setShowAuditLog(false)}
              />
            </div>
          )}
        </div>
      </div>

      {/* Full-Screen Score Popout Modal */}
      <ScorePopoutModal
        open={scorePopoutOpen}
        onClose={() => setScorePopoutOpen(false)}
        score={displayedScore}
        currentMeasure={activeVisualMeasure}
        currentBeat={activeVisualBeat}
        isPlaying={isAnyPlaying}
        mutedActorIds={mutedActors}
        soloActorId={soloActorId}
        onToggleMute={handleToggleMute}
        onToggleSolo={handleToggleSolo}
        onTogglePlay={toggleTransport}
        onStop={stopTransport}
        onSeekMeasure={handleSeekMeasure}
        onAuditionNote={handleAuditionNote}
        engravingTier={studio.engravingTier}
        onChangeEngravingTier={(tier) => studio.setEngravingTier(tier)}
        inspectedCell={inspectedCell}
        onInspectMeasure={handleInspectMeasure}
        onOpenPsychometricDrawer={handleOpenPsychometricDrawer}
        barCount={studio.barCount}
        onChangeBarCount={(bars) => studio.setBarCount(bars)}
      />

      {/* Per-Character McKenney-Lacan Psychometric Drawer (Live A/B Comparison) */}
      <PsychometricDrawer
        open={psychometricDrawer.open}
        actors={psychometricDrawer.draftActors}
        selectedActorId={psychometricDrawer.actorId}
        onSelectActor={(actorId) =>
          setPsychometricDrawer((prev) => ({ ...prev, actorId }))
        }
        compareMode={psychometricDrawer.compareMode}
        onChangeCompareMode={(mode) =>
          setPsychometricDrawer((prev) => ({ ...prev, compareMode: mode }))
        }
        deltaSummary={drawerDeltaSummary}
        isPlaying={isAnyPlaying}
        onTogglePlay={toggleTransport}
        onAuditionCharacterBar={() => {
          if (!psychometricDrawer.actorId) return;
          engineRef.current?.auditionMeasure(
            activeVisualMeasure,
            psychometricDrawer.actorId
          );
        }}
        onAuditionVocalSoloist={(vp) => {
          engineRef.current?.auditionVocalSoloist(vp);
        }}
        calculusAuthority={studio.calculusAuthority}
        onUpdateDraftActor={handleUpdateDraftActor}
        onRevertToBaseline={handleRevertDrawerToBaseline}
        onApply={handleApplyDrawerPsychometrics}
        onClose={() =>
          setPsychometricDrawer((prev) => ({ ...prev, open: false }))
        }
      />
    </div>
  );
}
