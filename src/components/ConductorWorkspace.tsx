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
  Volume2,
  Wand2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { MeasureRangeJumper } from "@/components/MeasureRangeJumper";
import {
  loadDrawerPrefs,
  saveDrawerPrefs,
  getStudioShortcutAction,
} from "@/lib/workspace-shortcuts";
import { recordLastWork } from "@/lib/workspace-resume";
import { ResumeWorkRibbon } from "@/components/ResumeWorkRibbon";
import { StudioDeckHeader } from "@/components/StudioDeckHeader";
import { StudioShortcutsModal } from "@/components/StudioShortcutsModal";
import { useAuth, useStudio } from "@/context/AppProviders";
import { HelpTip, HelpTipInfoButton } from "@/components/HelpTip";
import { normalizePlayCacheKey } from "@/lib/studio-session-cache";
import {
  INSTRUMENTS,
  KEY_ROOTS,
  ORCHESTRATION_STYLES,
  PERFORMANCE_LANGUAGES,
  SCENARIO_PRESETS,
  TIME_SIGNATURES,
  VOCAL_STYLES,
  analyzeTextPsychometrics,
  applyAiComposedMeasures,
  compileLyriaOrchestrationPrompt,
  computeCounterfactualDelta,
  computeLyapunovExponent,
  exportScoreToMidi,
  generateOrchestratedScore,
  getPerformanceLanguageSpec,
  recommendVoiceForActor,
  resolveActorVocalProfile,
  type ActorConfig,
  type ActorTimbreConfig,
  type AiComposedStavePayload,
  type DramaticVoiceName,
  type EngravingTier,
  type GenreCategory,
  type InstrumentFamily,
  type LyriaModelId,
  type PerformanceLanguageId,
  type PsychometricAudioMod,
  type VocalStyle,
} from "@/lib/psychometric-calculus";
import { resolveInstrumentSynthMapping } from "@/lib/instrument-mapper";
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
import { UnifiedWorkSelector } from "@/components/UnifiedWorkSelector";
import { VoiceMusicPairingStrip } from "@/components/VoiceMusicPairingStrip";
import {
  mergeCloudAndLocalScripts,
  parseConductorLaunchParams,
} from "@/lib/repertoire-catalog";
import {
  buildPlayFromKjvPassage,
  findBibleBookByIdOrSlug,
  getOfflineLandmarkChapter,
  type KjvChapterResult,
} from "@/lib/bible-corpus";
import { findChurchMode, findHistoricalEpoch } from "@/lib/historical-epochs";
import {
  MPNPlaybackEngine,
  renderScoreToWavDataUrl,
  type PlaybackPosition,
} from "@/lib/playback-engine";
import { postJsonWithRetry, runAsyncAudioJob, runAsyncJsonJob } from "@/lib/safe-fetch";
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
import {
  StudioAudioMixer,
  type StudioMixerState,
} from "./StudioAudioMixer";
import { InstrumentAssignmentModal } from "./InstrumentAssignmentModal";
import { StudioCastSection } from "./StudioCastSection";
import { applyPracticumRefinements } from "@/lib/practicum-musicality";
import {
  formatTransportClock,
  useManagedAudioUrl,
} from "@/hooks/useManagedAudioUrl";
import {
  StudioDawModeBar,
  StudioPersistentTransportBar,
  type StudioDawMode,
} from "./StudioDawChrome";

type ConservatoryDeckTab =
  | "practicum"
  | "genre_qa"
  | "timeline"
  | "podium"
  | "gottman"
  | "dialectic"
  | "audit";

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

const formatClock = formatTransportClock;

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
    useState<MusicEngineMode>("lyria");
  const [lyriaModel, setLyriaModel] = useState<LyriaModelId>(
    "lyria-3-pro-preview"
  );
  const [directorNote, setDirectorNote] = useState("");

  // Generation progress & feedback (real stage-weighted progress for all 3 generate actions)
  const [activeGenerationMode, setActiveGenerationMode] =
    useState<StudioGenerationMode | null>(null);
  const [suiteProgress, setSuiteProgress] = useState<{
    current: number;
    total: number;
    label: string;
  } | null>(null);
  const [generationProgressPct, setGenerationProgressPct] = useState(0);
  const [generationElapsedSec, setGenerationElapsedSec] = useState(0);
  const generationStartMsRef = useRef<number | null>(null);
  const generationTargetPctRef = useRef(0);
  const [renderStage, setRenderStage] = useState("");
  const [renderError, setRenderError] = useState<string | null>(null);
  const [renderNotice, setRenderNotice] = useState<string | null>(null);
  const [isMixingMaster, setIsMixingMaster] = useState(false);
  const cancelRef = useRef(false);

  // DAW Mode-Bar workspace state (focused task modes + optional desktop score split)
  const [dawMode, setDawMode] = useState<StudioDawMode>("compose");
  const [pinScoreSplit, setPinScoreSplit] = useState(true);

  // Collapsible desktop inspector drawers (persisted) + dedicated mobile stacked pane tabs
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(true);
  const [rightDrawerOpen, setRightDrawerOpen] = useState(true);
  const [mobilePane, setMobilePane] = useState<
    "score" | "setup" | "produce" | "review"
  >("score");

  useEffect(() => {
    const isWide = window.innerWidth >= 1280;
    const saved = loadDrawerPrefs({
      leftDrawerOpen: isWide,
      rightDrawerOpen: isWide,
    });
    const raf = window.requestAnimationFrame(() => {
      setLeftDrawerOpen(saved.leftDrawerOpen);
      setRightDrawerOpen(saved.rightDrawerOpen);
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const toggleLeftDrawer = useCallback(() => {
    setLeftDrawerOpen((prev) => {
      const next = !prev;
      saveDrawerPrefs({ leftDrawerOpen: next, rightDrawerOpen });
      if (next) setSetupCardOpen(true);
      return next;
    });
  }, [rightDrawerOpen]);

  const toggleRightDrawer = useCallback(() => {
    setRightDrawerOpen((prev) => {
      const next = !prev;
      saveDrawerPrefs({ leftDrawerOpen, rightDrawerOpen: next });
      setPinScoreSplit(next);
      if (next) setScoreCardOpen(true);
      return next;
    });
  }, [leftDrawerOpen]);

  // Collapsible studio cards & disclosures (calm canvas discipline)
  const [setupCardOpen, setSetupCardOpen] = useState(true);
  const [productionCardOpen, setProductionCardOpen] = useState(true);
  const [scoreCardOpen, setScoreCardOpen] = useState(true);
  const [deckCardOpen, setDeckCardOpen] = useState(false);
  const [castSectionOpen, setCastSectionOpen] = useState(true);
  const [expandedActorId, setExpandedActorId] = useState<string | null>(null);
  const [scriptSectionOpen, setScriptSectionOpen] = useState(true);
  const [scenesListOpen, setScenesListOpen] = useState(true);
  const [showMixer, setShowMixer] = useState(false);

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showDialectic, setShowDialectic] = useState(false);
  const [showPromptPreview, setShowPromptPreview] = useState(false);
  const [showAuditLog, setShowAuditLog] = useState(false);
  const [auditRecords, setAuditRecords] = useState<GenerationAuditRecord[]>([]);
  const [scorePopoutOpen, setScorePopoutOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [instrumentModalOpen, setInstrumentModalOpen] = useState(false);
  const [instrumentModalActorId, setInstrumentModalActorId] = useState<
    string | null
  >(null);

  const handleToggleCastSection = useCallback(() => {
    setCastSectionOpen((v) => !v);
  }, []);
  const handleToggleExpandActor = useCallback((actorId: string) => {
    setExpandedActorId((prev) => (prev === actorId ? null : actorId));
  }, []);
  const handleOpenDiscModal = useCallback((actorId?: string | null) => {
    setInstrumentModalActorId(actorId ?? null);
    setInstrumentModalOpen(true);
  }, []);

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

  useEffect(() => {
    if (!studio.title?.trim()) return;
    recordLastWork({
      kind: "score",
      title: studio.title,
      subtitle: `${studio.keyRoot} · ${studio.barCount} bars`,
      href: "/studio",
    });
  }, [studio.title, studio.keyRoot, studio.barCount]);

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
  const handleSyncTimbreMapping = useCallback(
    (mapping: Parameters<MPNPlaybackEngine["syncActorTimbreMapping"]>[0]) => {
      engineRef.current?.syncActorTimbreMapping(mapping);
    },
    []
  );
  const handleAuditionTimbreMapping = useCallback(
    (mapping: Parameters<MPNPlaybackEngine["auditionMappedInstrument"]>[0]) => {
      engineRef.current?.auditionMappedInstrument(mapping);
    },
    []
  );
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

  // Character Voices <audio> element & 3-channel Studio Audio Mixer
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const voiceAudition = studio.voiceAudition;
  const managedMusicUrl = useManagedAudioUrl(
    studio.renderedAudio && studio.renderedAudio.model !== "score-exact-wav"
      ? studio.renderedAudio.audioDataUrl
      : null
  );
  const managedVoiceUrl = useManagedAudioUrl(
    voiceAudition?.audioDataUrl ?? null
  );
  const [syncVoiceWithMusic, setSyncVoiceWithMusic] = useState(true);
  const [voiceOffsetSec, setVoiceOffsetSec] = useState(0.5);
  const [mixer, setMixer] = useState<StudioMixerState>({
    voiceLevel: 1.0,
    voiceMuted: false,
    lyriaLevel: 0.62,
    lyriaMuted: false,
    scoreLevel: 0.0,
    scoreMuted: false,
    autoDuckUnderSpeech: true,
    musicBedLevel: 0.42,
  });
  const [voiceIsSpeaking, setVoiceIsSpeaking] = useState(false);
  const [voiceCurrentTime, setVoiceCurrentTime] = useState(0);
  const [voiceDuration, setVoiceDuration] = useState(0);

  const handleMixerChange = useCallback((patch: Partial<StudioMixerState>) => {
    setMixer((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleApplyMixerPreset = useCallback(
    (preset: "dialogue" | "balanced" | "blend" | "orchestra") => {
      if (preset === "dialogue") {
        setMixer({
          voiceLevel: 1.0,
          voiceMuted: false,
          lyriaLevel: 0.46,
          lyriaMuted: false,
          scoreLevel: 0.0,
          scoreMuted: false,
          autoDuckUnderSpeech: true,
          musicBedLevel: 0.36,
        });
      } else if (preset === "balanced") {
        setMixer({
          voiceLevel: 1.0,
          voiceMuted: false,
          lyriaLevel: 0.64,
          lyriaMuted: false,
          scoreLevel: 0.0,
          scoreMuted: false,
          autoDuckUnderSpeech: true,
          musicBedLevel: 0.5,
        });
      } else if (preset === "blend") {
        setMixer({
          voiceLevel: 1.0,
          voiceMuted: false,
          lyriaLevel: 0.54,
          lyriaMuted: false,
          scoreLevel: 0.38,
          scoreMuted: false,
          autoDuckUnderSpeech: true,
          musicBedLevel: 0.44,
        });
      } else {
        setMixer((prev) => ({
          ...prev,
          voiceMuted: true,
          lyriaLevel: 0.9,
          lyriaMuted: false,
          scoreLevel: 0.0,
          scoreMuted: false,
          autoDuckUnderSpeech: false,
        }));
      }
    },
    []
  );

  // Load user's saved plays from Firestore when signed in, always merged with browser-local saved scripts
  useEffect(() => {
    if (!authReady) return;
    let active = true;
    if (user?.uid) {
      listUserScripts(user.uid)
        .then((list) => {
          if (active) setSavedScripts(mergeCloudAndLocalScripts(list));
        })
        .catch(() => {
          if (active) setSavedScripts(mergeCloudAndLocalScripts([]));
        });
    } else {
      setSavedScripts(mergeCloudAndLocalScripts([]));
    }
    return () => {
      active = false;
    };
  }, [authReady, user?.uid]);

  const visibleSavedScripts = savedScripts;

  // Read URL launch parameters (?preset=, ?script=, ?book=&chapter=&from=&to=, ?epoch=, ?mode=)
  const urlHandoffAppliedRef = useRef(false);
  useEffect(() => {
    if (urlHandoffAppliedRef.current || typeof window === "undefined") return;
    const params = parseConductorLaunchParams(new URLSearchParams(window.location.search));
    if (!params.preset && !params.script && !params.book && !params.epoch && !params.mode) {
      return;
    }
    urlHandoffAppliedRef.current = true;

    const requestedEpoch = params.epoch ? findHistoricalEpoch(params.epoch) : null;
    const requestedMode = params.mode ? findChurchMode(params.mode) : null;

    if (params.book || (params.preset && /^(ot_|nt_)/.test(params.preset))) {
      const book = findBibleBookByIdOrSlug(params.book || params.preset);
      if (book) {
        const ch = params.chapter || book.defaultChapter;
        const offline = getOfflineLandmarkChapter(book.slug, ch);
        const applyBook = (verses: KjvChapterResult["verses"]) => {
          const entry = buildPlayFromKjvPassage({
            book,
            chapter: ch,
            verses,
            verseStart: params.from ?? undefined,
            verseEnd: params.to ?? undefined,
            styleId: requestedEpoch?.styleId,
            keyRoot: requestedMode?.keyRoot,
          });
          studio.loadPlayIntoStudio({
            id: entry.id,
            title: entry.title,
            author: entry.author,
            theme: entry.theme,
            playIntro: entry.playIntro,
            playSetting: entry.playSetting,
            scenes: entry.scenes,
            initialSceneIndex: 0,
            styleId: entry.styleId,
            keyRoot: entry.keyRoot,
            timeSignature: entry.timeSignature,
            singText: entry.singText,
            vocalStyle: entry.vocalStyle,
            psychometrics: entry.psychometrics,
            actors: entry.actors,
          });
        };
        if (offline) applyBook(offline.verses);
        void fetch(`/api/scripture/kjv?book=${encodeURIComponent(book.slug)}&chapter=${ch}`)
          .then((r) => r.json())
          .then((data: KjvChapterResult) => {
            if (Array.isArray(data?.verses) && data.verses.length > 0) {
              applyBook(data.verses);
            }
          })
          .catch(() => {});
        return;
      }
    }

    if (params.preset) {
      const preset = SCENARIO_PRESETS.find((p) => p.id === params.preset);
      if (preset) {
        studio.loadPlayIntoStudio({
          id: preset.id,
          title: preset.title,
          author: preset.author,
          theme: preset.theme,
          playIntro: preset.playIntro,
          playSetting: preset.playSetting,
          scenes: preset.scenes,
          initialSceneIndex: 0,
          styleId: requestedEpoch?.styleId ?? preset.styleId,
          keyRoot: requestedMode?.keyRoot ?? preset.keyRoot,
          timeSignature: preset.timeSignature,
          singText: preset.singText,
          vocalStyle: preset.vocalStyle,
          psychometrics: preset.psychometrics,
          actors: preset.actors,
        });
        return;
      }
    }

    if (params.script) {
      const found = mergeCloudAndLocalScripts([]).find((s) => s.id === params.script);
      if (found) {
        studio.loadPlayIntoStudio({
          id: found.id,
          title: found.title,
          author: found.author,
          theme: found.theme,
          playIntro: found.playIntro,
          playSetting: found.playSetting,
          scenes: found.scenes,
          initialSceneIndex: 0,
          styleId: requestedEpoch?.styleId ?? found.styleId,
          keyRoot: requestedMode?.keyRoot ?? found.keyRoot,
          timeSignature: found.timeSignature,
          singText: found.singText,
          vocalStyle: found.vocalStyle,
          psychometrics: found.psychometrics,
          actors: found.actors,
        });
        return;
      }
    }

    if (requestedEpoch) studio.setStyleId(requestedEpoch.styleId);
    if (requestedMode) studio.setKeyRoot(requestedMode.keyRoot);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
      const response = await postJsonWithRetry<{
        translatedText?: string;
        languageLabel?: string;
        error?: string;
      }>("/api/script/translate", {
        scriptText: trimmed,
        targetLanguage: langSpec.id,
      });
      const payload = response.data;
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

  const hasLyriaTrack = Boolean(
    studio.renderedAudio && studio.renderedAudio.model !== "score-exact-wav"
  );
  // True when Lyria 3 AI Orchestra is the primary transport clock
  const isPlayingLyriaTrack = musicEngine === "lyria" && hasLyriaTrack;

  // True when Exact Score Audio is intentionally blended simultaneously on top of Lyria 3
  const isBlendingScoreWithLyria =
    isPlayingLyriaTrack && !mixer.scoreMuted && mixer.scoreLevel > 0.005;

  // Smooth stage-weighted progress bar driver for all 3 generate actions
  useEffect(() => {
    if (!activeGenerationMode) {
      generationStartMsRef.current = null;
      return;
    }
    if (generationStartMsRef.current === null) {
      generationStartMsRef.current = Date.now();
    }
    const timer = window.setInterval(() => {
      if (generationStartMsRef.current !== null) {
        setGenerationElapsedSec(
          Math.floor((Date.now() - generationStartMsRef.current) / 1000)
        );
      }
      setGenerationProgressPct((prev) => {
        const cap = Math.max(prev, Math.min(97, generationTargetPctRef.current));
        if (prev >= cap) return prev;
        const delta = Math.max(0.45, (cap - prev) * 0.075);
        return Math.min(cap, Number((prev + delta).toFixed(1)));
      });
    }, 300);
    return () => window.clearInterval(timer);
  }, [activeGenerationMode]);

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
    const unsub = engine.subscribe((pos) => {
      setNotationPos((prev) => {
        if (
          prev.isPlaying === pos.isPlaying &&
          prev.currentMeasure === pos.currentMeasure &&
          prev.currentBeat === pos.currentBeat &&
          Math.round(prev.progress * 100) === Math.round(pos.progress * 100)
        ) {
          return prev;
        }
        return pos;
      });
    });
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

  // 3-Channel Studio Mixer: real-time volume + automatic speech ducking so full orchestra never overcomes voices
  useEffect(() => {
    const shouldDuck =
      syncVoiceWithMusic && mixer.autoDuckUnderSpeech && voiceIsSpeaking;
    const duckMultiplier = shouldDuck ? mixer.musicBedLevel : 1.0;

    // Channel 1: Lyria 3 AI Orchestra (independent fader + auto-ducking)
    const rawLyriaGain = mixer.lyriaMuted ? 0 : mixer.lyriaLevel;
    const effectiveLyriaVol = Math.max(
      0,
      Math.min(1, volume * rawLyriaGain * duckMultiplier)
    );
    if (audioRef.current) {
      audioRef.current.volume = effectiveLyriaVol;
    }

    // Channel 2: Exact Score Audio (standalone default 0.78 when no Lyria track, or live blend fader when Lyria is active)
    const rawScoreGain = mixer.scoreMuted
      ? 0
      : isPlayingLyriaTrack
      ? mixer.scoreLevel
      : mixer.scoreLevel > 0.005
      ? mixer.scoreLevel
      : 0.78;
    const effectiveScoreVol = Math.max(
      0,
      Math.min(1, volume * rawScoreGain * duckMultiplier)
    );
    engineRef.current?.setVolume(effectiveScoreVol);
    engineRef.current?.setSpeechPresence(shouldDuck);

    // Channel 3: Cast Voices (priority foreground lead — never ducked)
    const rawVoiceGain = mixer.voiceMuted ? 0 : mixer.voiceLevel;
    if (voiceAudioRef.current) {
      voiceAudioRef.current.volume = Math.max(
        0,
        Math.min(1, volume * rawVoiceGain)
      );
    }
  }, [
    volume,
    syncVoiceWithMusic,
    voiceIsSpeaking,
    mixer,
    isPlayingLyriaTrack,
  ]);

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

  // Seamlessly engage/disengage live Exact Score Audio blend when user moves its fader during Lyria playback
  useEffect(() => {
    if (!isPlayingLyriaTrack) return;
    if (audioPlaying && isBlendingScoreWithLyria) {
      if (!notationPos.isPlaying && engineRef.current) {
        const curSec = audioRef.current?.currentTime ?? 0;
        const ratio = scoreDurationSec > 0 ? Math.min(0.995, curSec / scoreDurationSec) : 0;
        engineRef.current.seekToProgress(ratio);
        engineRef.current.play();
      }
    } else if (notationPos.isPlaying) {
      engineRef.current?.pause();
    }
  }, [
    isPlayingLyriaTrack,
    audioPlaying,
    isBlendingScoreWithLyria,
    notationPos.isPlaying,
    scoreDurationSec,
  ]);

  const toggleTransport = useCallback(() => {
    if (isPlayingLyriaTrack && audioRef.current) {
      if (audioRef.current.paused) {
        userStoppedRef.current = false;
        const curSec = audioRef.current.currentTime;
        void audioRef.current.play();
        if (isBlendingScoreWithLyria && engineRef.current) {
          const ratio =
            scoreDurationSec > 0 ? Math.min(0.995, curSec / scoreDurationSec) : 0;
          engineRef.current.seekToProgress(ratio);
          engineRef.current.play();
        } else {
          engineRef.current?.pause();
        }
        unlockAndSyncVoiceOnGesture(curSec);
      } else {
        userStoppedRef.current = true;
        audioRef.current.pause();
        engineRef.current?.pause();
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
    isBlendingScoreWithLyria,
    scoreDurationSec,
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
        if (isBlendingScoreWithLyria && engineRef.current && scoreDurationSec > 0) {
          engineRef.current.seekToProgress(
            Math.max(0, Math.min(0.995, targetSec / scoreDurationSec))
          );
        }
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
      isBlendingScoreWithLyria,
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
      audioMod?: PsychometricAudioMod,
      timbre?: ActorTimbreConfig
    ) => {
      engineRef.current?.auditionNote(
        midi,
        family,
        instrumentId,
        audioMod,
        timbre,
        studio.styleId
      );
    },
    [studio.styleId]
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
    setGenerationProgressPct(4);
    setGenerationElapsedSec(0);
    generationStartMsRef.current = Date.now();
    generationTargetPctRef.current = 12;
    cancelRef.current = false;

    const setScenePhaseProgress = (
      stepIdx: number,
      phaseStart: number,
      phaseEnd: number
    ) => {
      const floorPct = Math.max(
        4,
        Math.min(98, Math.round(((stepIdx + phaseStart) / Math.max(1, total)) * 100))
      );
      const targetPct = Math.max(
        floorPct + 2,
        Math.min(98, Math.round(((stepIdx + phaseEnd) / Math.max(1, total)) * 100))
      );
      setGenerationProgressPct((prev) => Math.max(prev, floorPct));
      generationTargetPctRef.current = Math.max(
        generationTargetPctRef.current,
        targetPct
      );
    };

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
            setScenePhaseProgress(
              stepIdx,
              0.04,
              wantsMusic ? 0.42 : 0.94
            );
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
            setScenePhaseProgress(
              stepIdx,
              wantsVoices ? 0.44 : 0.06,
              wantsVoices ? 0.78 : 0.66
            );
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
              actors: baseSceneScore.staves.map((s) => {
                const mapped = resolveInstrumentSynthMapping({
                  actorId: s.actorId,
                  instrumentId: s.instrument.id,
                  instrumentName: s.instrument.name,
                  family: s.instrument.family,
                  gmProgram: s.instrument.gmProgram,
                  timbre: s.timbre,
                  styleId: baseSceneScore.styleId,
                });
                return {
                  actorId: s.actorId,
                  actorName: s.actorName,
                  role: s.role,
                  instrumentId: mapped.patchId,
                  instrumentName: s.instrument.name,
                  timbrePreset: mapped.timbre.preset,
                  timbreCue: mapped.promptTimbreCue,
                  toneSynthEngine: mapped.toneSpec.synthType,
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
                };
              }),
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
            setScenePhaseProgress(
              stepIdx,
              wantsVoices ? 0.8 : 0.68,
              0.98
            );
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
            // Lyria 3 AI Orchestra (cohesive 48 kHz studio stereo synced to cueSheet) + Audio-to-Score Transcription
            setScenePhaseProgress(
              stepIdx,
              wantsVoices ? 0.44 : 0.06,
              wantsVoices ? 0.82 : 0.72
            );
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
              playKey: normalizePlayCacheKey(studio.activeScriptId, studio.title),
              sceneId: sceneKey,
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
              savedTrackId?: string;
              savedAudioUrl?: string;
              savedToServer?: boolean;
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
              savedTrackId: musicRes.data.savedTrackId,
              savedAudioUrl: musicRes.data.savedAudioUrl,
              savedToServer: Boolean(musicRes.data.savedToServer),
            };

            musicOutputBytes += track.byteLength;
            if (typeof musicRes.data.durationSec === "number") {
              musicDurationSecTotal += musicRes.data.durationSec;
            }
            musicMimeType = track.mimeType;
            compiledPromptForAudit = track.compiledPrompt;
            const saveLabel = track.savedToServer
              ? "saved to studio & server archive"
              : "saved to studio cache";
            pushStage(
              musicRes.data.splicedToCueSheet
                ? `Lyria 3 cadence-spliced (${musicRes.data.durationSec?.toFixed(1) ?? "?"}s, ${musicRes.data.beatCount ?? 1} beat(s), tail Δ${musicRes.data.tailSyncErrorSec?.toFixed(2) ?? "0.00"}s · ${saveLabel})`
                : `Generated Lyria 3 audio (${Math.round(track.byteLength / 1024)} KB · ${saveLabel})`,
              "ok"
            );

            studio.setSuiteTrackForScene(sceneKey, track);

            // Transcribe the actual Lyria 3 audio onto the Conductor Multi-Stave Score
            if (!cancelRef.current) {
              setScenePhaseProgress(
                stepIdx,
                wantsVoices ? 0.84 : 0.74,
                0.98
              );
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

              let transcribeRes = await runAsyncJsonJob<{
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

              // If Cloud Run routed /api/score/transcribe to a different instance that does not hold sourceJobId in RAM, retry once with inline audioDataUrl
              if (
                !transcribeRes.ok &&
                transcribeRes.status === 400 &&
                musicRes.data._jobId &&
                track.audioDataUrl
              ) {
                const { sourceJobId: _omitJobId, ...baseTranscribe } = transcribePayload as Record<string, unknown>;
                void _omitJobId;
                transcribeRes = await runAsyncJsonJob<{
                  staves?: AiComposedStavePayload[];
                  error?: string;
                }>(
                  "/api/score/transcribe",
                  { ...baseTranscribe, audioDataUrl: track.audioDataUrl },
                  {
                    onStage: (stageMsg) => {
                      setRenderStage(`Transcribe · ${sceneLabel} — ${stageMsg}`);
                      pushStage(`Transcribe: ${stageMsg}`);
                    },
                  }
                ).catch((err: unknown) => ({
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
              }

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
      setGenerationProgressPct(caughtError ? 0 : 100);
      generationTargetPctRef.current = 0;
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
      const wantsScoreBlend =
        hasLyriaTrack && !mixer.scoreMuted && mixer.scoreLevel > 0.005;
      const effectiveMusicGain = mixer.lyriaMuted ? 0 : mixer.lyriaLevel;
      const effectiveScoreGain = mixer.scoreMuted
        ? 0
        : hasLyriaTrack
        ? mixer.scoreLevel
        : mixer.scoreLevel > 0.005
        ? mixer.scoreLevel
        : 0.78;
      const effectiveVoiceGain = mixer.voiceMuted ? 0 : mixer.voiceLevel;

      let orderedScenes: Array<{
        musicDataUrl?: string | null;
        scoreDataUrl?: string | null;
        voiceDataUrl?: string | null;
        cueSheet?: DialogueCueSheet | null;
      }>;

      if (suiteMovements.length > 1) {
        const mappedScenes: Array<{
          musicDataUrl?: string | null;
          scoreDataUrl?: string | null;
          voiceDataUrl?: string | null;
          cueSheet?: DialogueCueSheet | null;
        }> = [];
        for (const m of suiteMovements) {
          if (m.track === null && m.voiceTrack === null) continue;
          let blendedScoreUrl: string | null = null;
          if (wantsScoreBlend && m.idx === studio.activeSceneIndex) {
            const wav = await renderScoreToWavDataUrl(score, {
              mutedActors,
              soloActorId,
              practicum: studio.practicumConfig,
              cueSheet: m.voiceTrack?.cueSheet ?? null,
            });
            blendedScoreUrl = wav.audioDataUrl;
          }
          mappedScenes.push({
            musicDataUrl: m.track?.audioDataUrl ?? null,
            scoreDataUrl: blendedScoreUrl,
            voiceDataUrl: m.voiceTrack?.audioDataUrl ?? null,
            cueSheet: m.voiceTrack?.cueSheet ?? null,
          });
        }
        orderedScenes = mappedScenes;
      } else {
        const hasCustomMix = mutedActors.size > 0 || soloActorId !== null;
        let musicUrl =
          studio.renderedAudio &&
          !(studio.renderedAudio.model === "score-exact-wav" && hasCustomMix)
            ? studio.renderedAudio.audioDataUrl
            : null;
        let scoreStemUrl: string | null = null;
        if (!musicUrl || wantsScoreBlend) {
          const wav = await renderScoreToWavDataUrl(score, {
            mutedActors,
            soloActorId,
            practicum: studio.practicumConfig,
            cueSheet: voiceAudition?.cueSheet ?? null,
          });
          if (!musicUrl) musicUrl = wav.audioDataUrl;
          else scoreStemUrl = wav.audioDataUrl;
        }
        orderedScenes = [
          {
            musicDataUrl: musicUrl,
            scoreDataUrl: scoreStemUrl,
            voiceDataUrl: voiceAudition?.audioDataUrl ?? null,
            cueSheet: voiceAudition?.cueSheet ?? null,
          },
        ];
      }

      const blob = await mixMusicAndVoiceScenesToWavBlob({
        scenes: orderedScenes,
        voiceOffsetSec: effectiveVoiceOffsetSec,
        musicDuckGain: mixer.autoDuckUnderSpeech ? mixer.musicBedLevel : 0.94,
        sidechainCarveDb: studio.practicumConfig.sidechainVocalCarveDb,
        musicGain: hasLyriaTrack ? effectiveMusicGain : effectiveScoreGain,
        scoreGain: wantsScoreBlend ? effectiveScoreGain : 0,
        voiceGain: effectiveVoiceGain,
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

  const handleSelectDawMode = useCallback(
    (nextMode: StudioDawMode) => {
      setDawMode(nextMode);
      if (nextMode === "compose") {
        setSetupCardOpen(true);
        setScoreCardOpen(true);
      } else if (nextMode === "produce") {
        setProductionCardOpen(true);
      } else if (nextMode === "analyze") {
        setDeckCardOpen(true);
        if (
          conservatoryTab !== "podium" &&
          conservatoryTab !== "gottman" &&
          conservatoryTab !== "dialectic"
        ) {
          setConservatoryTab("podium");
        }
      } else if (nextMode === "review") {
        setDeckCardOpen(true);
        if (
          conservatoryTab !== "practicum" &&
          conservatoryTab !== "genre_qa" &&
          conservatoryTab !== "timeline" &&
          conservatoryTab !== "audit"
        ) {
          setConservatoryTab("practicum");
        }
      } else if (nextMode === "all") {
        setSetupCardOpen(true);
        setProductionCardOpen(true);
        setScoreCardOpen(true);
      }
    },
    [conservatoryTab]
  );

  const isScoreFocused =
    !leftDrawerOpen && !rightDrawerOpen && scoreCardOpen;
  const toggleFocusScore = () => {
    if (isScoreFocused) {
      setLeftDrawerOpen(true);
      setRightDrawerOpen(true);
      setSetupCardOpen(true);
      setProductionCardOpen(true);
      setPinScoreSplit(true);
      saveDrawerPrefs({ leftDrawerOpen: true, rightDrawerOpen: true });
    } else {
      setLeftDrawerOpen(false);
      setRightDrawerOpen(false);
      setSetupCardOpen(false);
      setProductionCardOpen(false);
      setScoreCardOpen(true);
      saveDrawerPrefs({ leftDrawerOpen: false, rightDrawerOpen: false });
      if (dawMode !== "compose" && dawMode !== "all") {
        setDawMode("compose");
      }
    }
  };

  // Safe global Studio shortcuts (Space, Arrows/[, ], Esc, ?)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const action = getStudioShortcutAction({
        key: event.key,
        code: event.code,
        repeat: event.repeat,
        metaKey: event.metaKey,
        ctrlKey: event.ctrlKey,
        altKey: event.altKey,
        defaultPrevented: event.defaultPrevented,
        target: event.target as HTMLElement | null,
      });
      if (!action) return;
      if (action === "exit_focus") {
        if (shortcutsOpen) {
          setShortcutsOpen(false);
        } else if (isScoreFocused && !scorePopoutOpen && !psychometricDrawer.open && !instrumentModalOpen) {
          setLeftDrawerOpen(true);
          setRightDrawerOpen(true);
          setSetupCardOpen(true);
          setProductionCardOpen(true);
          setPinScoreSplit(true);
          saveDrawerPrefs({ leftDrawerOpen: true, rightDrawerOpen: true });
        }
        return;
      }
      if (action === "toggle_play") {
        event.preventDefault();
        toggleTransport();
      } else if (action === "prev_measure") {
        event.preventDefault();
        handleSeekMeasure(Math.max(0, activeVisualMeasure - 1));
      } else if (action === "next_measure") {
        event.preventDefault();
        handleSeekMeasure(Math.min(Math.max(0, score.barCount - 1), activeVisualMeasure + 1));
      } else if (action === "toggle_shortcuts") {
        event.preventDefault();
        setShortcutsOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    toggleTransport,
    handleSeekMeasure,
    activeVisualMeasure,
    score.barCount,
    isScoreFocused,
    shortcutsOpen,
    scorePopoutOpen,
    psychometricDrawer.open,
    instrumentModalOpen,
  ]);
  const activeGenerationTitle =
    activeGenerationMode === "both"
      ? "Staging Full Play (Music + Voices)"
      : activeGenerationMode === "voices"
      ? "Generating Voices Only"
      : activeGenerationMode === "music"
      ? "Composing Music Only"
      : "";
  const activeMixerSummary = [
    voiceAudition
      ? `Voices ${mixer.voiceMuted ? "Muted" : `${Math.round(mixer.voiceLevel * 100)}%`}`
      : null,
    hasLyriaTrack
      ? `Orch ${mixer.lyriaMuted ? "Muted" : `${Math.round(mixer.lyriaLevel * 100)}%`}`
      : null,
    !mixer.scoreMuted && (mixer.scoreLevel > 0.005 || !hasLyriaTrack)
      ? `Score ${Math.round((mixer.scoreLevel > 0.005 ? mixer.scoreLevel : 0.78) * 100)}%`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  // DAW Mode visibility & responsive 12-column spans (with collapsible desktop drawers & mobile stacked tabs)
  const showSetupCard = dawMode === "compose" || dawMode === "all";
  const showProductionCard = dawMode === "produce" || dawMode === "all";
  const showScoreCard =
    dawMode === "compose" ||
    dawMode === "all" ||
    ((dawMode === "produce" || dawMode === "analyze" || dawMode === "review") &&
      pinScoreSplit &&
      rightDrawerOpen);
  const showDeckCard =
    dawMode === "analyze" || dawMode === "review" || dawMode === "all";

  const setupColSpanClass = `${mobilePane === "setup" ? "block" : "hidden"} ${
    leftDrawerOpen
      ? dawMode === "compose"
        ? setupCardOpen && scoreCardOpen
          ? "lg:block lg:col-span-4 xl:col-span-3"
          : "lg:block lg:col-span-12"
        : setupCardOpen && productionCardOpen
        ? "lg:block lg:col-span-4 xl:col-span-3"
        : "lg:block lg:col-span-12"
      : "lg:hidden"
  }`;

  const productionColSpanClass = `${mobilePane === "produce" ? "block" : "hidden"} ${
    dawMode === "produce"
      ? pinScoreSplit && rightDrawerOpen
        ? "lg:block lg:col-span-7"
        : "lg:block lg:col-span-12"
      : leftDrawerOpen && setupCardOpen && productionCardOpen
      ? "lg:block lg:col-span-8 xl:col-span-9"
      : "lg:block lg:col-span-12"
  }`;

  const scoreColSpanClass = `${mobilePane === "score" ? "block" : "hidden"} ${
    dawMode === "compose"
      ? leftDrawerOpen && setupCardOpen && scoreCardOpen
        ? "lg:block lg:col-span-8 xl:col-span-9"
        : "lg:block lg:col-span-12"
      : dawMode === "all"
      ? "lg:block lg:col-span-12"
      : dawMode === "produce"
      ? rightDrawerOpen
        ? "lg:block lg:col-span-5"
        : "lg:hidden"
      : rightDrawerOpen
      ? "lg:block lg:col-span-5 lg:order-2"
      : "lg:hidden"
  }`;

  const deckColSpanClass = `${mobilePane === "review" ? "block" : "hidden"} ${
    dawMode === "all"
      ? "lg:block lg:col-span-12"
      : pinScoreSplit && rightDrawerOpen
      ? "lg:block lg:col-span-7 lg:order-1"
      : "lg:block lg:col-span-12"
  }`;

  const transportDurationSec = isPlayingLyriaTrack
    ? audioDuration > 0
      ? audioDuration
      : scoreDurationSec
    : scoreDurationSec;
  const transportDurationClock =
    transportDurationSec > 0 ? formatClock(transportDurationSec) : null;
  const transportAudioSourceLabel = isPlayingLyriaTrack
    ? "Lyria 3"
    : hasLyriaTrack
    ? "Score + Lyria"
    : "Exact Score";

  const showAnalyzeTabs = dawMode === "analyze" || dawMode === "all";
  const showReviewTabs = dawMode === "review" || dawMode === "all";

  return (
    <div className="space-y-5 pb-6 md:pb-4">
      {/* Hidden Lyria 3 Audio element (uses revocable ObjectURL handle) */}
      {studio.renderedAudio &&
        studio.renderedAudio.model !== "score-exact-wav" &&
        managedMusicUrl && (
          <audio
            ref={audioRef}
            src={managedMusicUrl}
            onLoadStart={() => {
              setAudioPlaying(false);
              setAudioCurrentTime(0);
              setAudioDuration(0);
            }}
            onPlay={() => setAudioPlaying(true)}
            onPause={() => setAudioPlaying(false)}
            onEnded={() => {
              setAudioPlaying(false);
              engineRef.current?.pause();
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
            onTimeUpdate={(e) => {
              const t = Math.round(e.currentTarget.currentTime * 4) / 4;
              setAudioCurrentTime((prev) => (prev === t ? prev : t));
            }}
            onLoadedMetadata={(e) => {
              setAudioDuration(e.currentTarget.duration || 0);
              const lyriaGain = mixer.lyriaMuted ? 0 : mixer.lyriaLevel;
              e.currentTarget.volume = Math.max(0, Math.min(1, volume * lyriaGain));
              if (pendingAutoplayRef.current) {
                pendingAutoplayRef.current = false;
                void e.currentTarget.play().catch(() => {});
              }
            }}
          />
        )}

      {/* Hidden Character Voices Audio element (uses revocable ObjectURL handle) */}
      {voiceAudition && managedVoiceUrl && (
        <audio
          ref={voiceAudioRef}
          src={managedVoiceUrl}
          onLoadStart={() => {
            setVoiceIsSpeaking(false);
            setVoiceCurrentTime(0);
            setVoiceDuration(0);
          }}
          onPlay={() => setVoiceIsSpeaking(true)}
          onPause={() => setVoiceIsSpeaking(false)}
          onEnded={() => setVoiceIsSpeaking(false)}
          onTimeUpdate={(e) => {
            const t = Math.round(e.currentTarget.currentTime * 4) / 4;
            setVoiceCurrentTime((prev) => (prev === t ? prev : t));
          }}
          onLoadedMetadata={(e) => {
            setVoiceDuration(e.currentTarget.duration || 0);
            if (syncVoiceWithMusic && isAnyPlaying) {
              const desired = activeElapsedSec - effectiveVoiceOffsetSec;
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

      {/* ARCHITECTURAL TOP BAR: Play & Scene Selector + Essential Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--ui-border)] pb-4">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <p className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--ui-accent-vivid)]">
              Catastrophe &amp; Cadence · Powered by Eigenia
            </p>
            <h1 className="mt-0.5 font-display text-2xl font-semibold leading-tight tracking-tight text-[var(--ui-ink)]">
              MPN Conservatory Studio
            </h1>
            <p className="mt-0.5 text-xs text-[var(--ui-ink-secondary)]">
              Active Work:{" "}
              <span className="font-medium text-[var(--ui-ink)]">
                {studio.title}
              </span>{" "}
              · {studio.author}
              {saveNotice ? (
                <span className="text-emerald-500"> · {saveNotice}</span>
              ) : null}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <UnifiedWorkSelector
              ariaLabel="Select Play or Scripture"
              activeId={studio.activeScriptId ?? ""}
              activeTitle={studio.title}
              savedScripts={visibleSavedScripts}
              onSelect={handleSelectPlayById}
              className="glow-outline-hover"
            />

            {studio.scenes.length > 1 && (
              <select
                aria-label="Select Active Scene"
                value={studio.activeSceneIndex}
                onChange={(e) => {
                  stopTransport();
                  studio.selectScene(Number(e.target.value));
                }}
                className="glow-outline-hover rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink)] focus:border-[var(--ui-accent-vivid)] focus:outline-none"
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
          <button
            type="button"
            onClick={() => void handleSaveToFirebase()}
            disabled={isSaving}
            className="glow-outline-hover inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-ink)] disabled:opacity-50"
          >
            {isSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : saveNotice ? (
              <BookmarkCheck className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <Save className="h-3.5 w-3.5 text-[var(--ui-accent-vivid)]" />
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
              className="glow-outline-hover inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
            >
              <span>Clear Cache ({studio.cachedSessionCount})</span>
            </button>
          )}
          <Link
            href="/mpn-conductor"
            className="btn-sheen inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-[var(--ui-accent-vivid)] px-3.5 py-1.5 text-xs font-semibold text-white shadow-[0_0_16px_var(--ui-accent-glow)] transition-transform duration-150 active:scale-[0.98]"
          >
            <Wand2 className="h-3.5 w-3.5" />
            <span>4-Step Wizard</span>
          </Link>
        </div>
      </div>

      {/* ALWAYS-VISIBLE VOICE GENDER, REGISTER & MUSICAL EPOCH PAIRING STRIP */}
      <VoiceMusicPairingStrip
        title={studio.title}
        actors={canonicalActors}
        styleId={studio.styleId}
        keyRoot={studio.keyRoot}
        singText={studio.singText}
        vocalStyle={studio.vocalStyle}
        onChangeStyleId={(next) => studio.setStyleId(next)}
        onChangeKeyRoot={(next) => studio.setKeyRoot(next)}
        onChangeSingText={(next) => studio.setSingText(next)}
        onChangeVocalStyle={(next) => studio.setVocalStyle(next)}
        onUpdateActors={studio.setActors}
      />

      {/* AUTOMATIC CLOUD SESSION CONTINUITY & SNAPSHOTS */}
      <CloudSessionsBar />

      <ResumeWorkRibbon currentPath="/studio" />

      {/* DAW MODE-BAR: FOCUSED TASK WORKSPACES + DESKTOP SCORE SPLIT TOGGLE */}
      <StudioDawModeBar
        mode={dawMode}
        onSelectMode={handleSelectDawMode}
        pinScoreSplit={pinScoreSplit}
        onTogglePinScoreSplit={() => {
          setPinScoreSplit((prev) => {
            const next = !prev;
            if (next) setScoreCardOpen(true);
            return next;
          });
        }}
        isGenerating={isGenerating}
        generationProgressPct={generationProgressPct}
        generationLabel={renderStage || activeGenerationTitle}
        onJumpToProduction={() => handleSelectDawMode("produce")}
        perturbationCount={studio.perturbations.length}
        auditCount={auditRecords.length}
        sceneCount={studio.scenes.length}
        hasLyriaAudio={hasLyriaTrack}
        leftDrawerOpen={leftDrawerOpen}
        rightDrawerOpen={rightDrawerOpen}
        isScoreFocused={isScoreFocused}
        onToggleLeftDrawer={toggleLeftDrawer}
        onToggleRightDrawer={toggleRightDrawer}
        onToggleFocusScore={toggleFocusScore}
        barCount={score.barCount}
        keyModeLabel={`${score.keyRoot} ${score.mode}`}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      {/* DEDICATED MOBILE STACKED WORKSPACE TABS (< 1024px) */}
      <div
        role="tablist"
        aria-label="Mobile workspace view"
        className="grid grid-cols-4 gap-1 rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] p-1 lg:hidden"
      >
        {(
          [
            { id: "score", label: "Score", mode: "compose" as StudioDawMode },
            { id: "setup", label: "Setup", mode: "compose" as StudioDawMode },
            { id: "produce", label: "Produce", mode: "produce" as StudioDawMode },
            { id: "review", label: "Review", mode: "review" as StudioDawMode },
          ] as const
        ).map((tab) => {
          const active = mobilePane === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setMobilePane(tab.id);
                if (tab.id === "setup") setSetupCardOpen(true);
                if (tab.id === "score") setScoreCardOpen(true);
                if (tab.id === "produce") setProductionCardOpen(true);
                if (tab.id === "review") setDeckCardOpen(true);
                if (dawMode !== "all" && dawMode !== tab.mode) {
                  setDawMode(tab.mode);
                }
              }}
              className={`min-h-[44px] rounded px-2 text-xs font-semibold transition-colors ${
                active
                  ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                  : "text-[var(--ui-ink-secondary)] hover:bg-[var(--ui-bg)] hover:text-[var(--ui-ink)]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* UNIFIED RESPONSIVE 12-COLUMN DAW WORKSPACE GRID */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* STEP 1: PLAY, GENRE, CAST & SCRIPT — COLLAPSIBLE */}
        {showSetupCard && (
        <section
          data-testid="card-setup"
          className={`amorphic-surface rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)]/80 p-4 sm:p-5 shadow-[var(--ui-shadow-card)] ${setupColSpanClass}`}
        >
          <div
            className={`flex items-center justify-between gap-3 ${
              setupCardOpen ? "border-b border-[var(--ui-border)] pb-3" : ""
            }`}
          >
            <button
              type="button"
              aria-expanded={setupCardOpen}
              onClick={() => setSetupCardOpen((v) => !v)}
              className="group flex min-w-0 flex-1 items-center justify-between gap-3 text-left"
            >
              <div className="min-w-0">
                <h2 className="font-display text-lg font-semibold text-[var(--ui-ink)] group-hover:text-[var(--ui-accent-vivid)]">
                  Setup, Cast &amp; Libretto
                </h2>
                <p className="truncate text-xs text-[var(--ui-ink-muted)]">
                  {setupCardOpen
                    ? "Live changes immediately re-engrave the Conductor Score."
                    : `${score.style.name} · ${studio.keyRoot} ${score.mode} · ${studio.timeSignature} · ${canonicalActors.length} Cast · ${performanceLibretto.spokenLines.length} lines`}
                </p>
              </div>
              <span className="glow-outline-hover inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--ui-ink-secondary)] group-hover:text-[var(--ui-ink)]">
                <span>{setupCardOpen ? "Collapse" : "Expand"}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-300 ${
                    setupCardOpen ? "rotate-180 text-[var(--ui-accent-vivid)]" : ""
                  }`}
                  style={{ transitionTimingFunction: "var(--ease-architectural)" }}
                />
              </span>
            </button>
          </div>

          <VelvetAccordion open={setupCardOpen}>
            <div className="mt-4 space-y-4">

          {/* Musical Genre */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5">
                <HelpTip id="studio.style">
                  <label
                    htmlFor="studio-genre"
                    className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]"
                  >
                    Musical Genre &amp; Style
                  </label>
                </HelpTip>
                <HelpTipInfoButton id="studio.style" />
              </div>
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
              <div className="mb-1 flex items-center gap-1">
                <HelpTip id="studio.keyRoot">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                    Key
                  </label>
                </HelpTip>
                <HelpTipInfoButton id="studio.keyRoot" mobileOnly />
              </div>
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
              <div className="mb-1 flex items-center gap-1">
                <HelpTip id="studio.timeSignature">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                    Meter
                  </label>
                </HelpTip>
                <HelpTipInfoButton id="studio.timeSignature" mobileOnly />
              </div>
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
              <div className="mb-1 flex items-center gap-1">
                <HelpTip id="studio.barCount">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                    Bars
                  </label>
                </HelpTip>
                <HelpTipInfoButton id="studio.barCount" mobileOnly />
              </div>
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
                <option value={48}>48 Bars</option>
                <option value={64}>64 Bars</option>
                <option value={96}>96 Bars</option>
                <option value={128}>128 Bars</option>
                <option value={192}>192 Bars</option>
                <option value={256}>256 Bars</option>
              </select>
            </div>
          </div>

          {/* Performance Language & Script Translation */}
          <div className="space-y-1.5 border-t border-[var(--ui-border)] pt-3">
            <div className="flex items-center gap-1.5">
              <HelpTip id="studio.language">
                <label
                  htmlFor="studio-language"
                  className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]"
                >
                  <Languages className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
                  <span>Performance Language</span>
                </label>
              </HelpTip>
              <HelpTipInfoButton id="studio.language" />
            </div>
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

          {/* Cast Instruments & Vocal Soloists (Memoized, Flattened Rows + DISC Audition Studio) */}
          <StudioCastSection
            actors={canonicalActors}
            styleId={studio.styleId}
            singText={studio.singText}
            vocalStyle={studio.vocalStyle}
            castSectionOpen={castSectionOpen}
            onToggleCastSection={handleToggleCastSection}
            expandedActorId={expandedActorId}
            onToggleExpandActor={handleToggleExpandActor}
            onUpdateActors={studio.setActors}
            onOpenDiscModal={handleOpenDiscModal}
            onOpenPsychometricDrawer={handleOpenPsychometricDrawer}
            onSyncTimbreMapping={handleSyncTimbreMapping}
            onAuditionTimbreMapping={handleAuditionTimbreMapping}
          />

          {/* Active Scene Dialogue (Collapsible Sub-section) */}
          <div className="border-t border-[var(--ui-border)] pt-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                aria-expanded={scriptSectionOpen}
                onClick={() => setScriptSectionOpen((v) => !v)}
                className="group inline-flex items-center gap-1.5 text-left"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)] group-hover:text-[var(--ui-ink)]">
                  Active Scene Script ({performanceLibretto.spokenLines.length} lines)
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[var(--ui-ink-muted)] transition-transform duration-300 ${
                    scriptSectionOpen ? "rotate-180 text-[var(--ui-accent)]" : ""
                  }`}
                  style={{ transitionTimingFunction: "var(--ease-architectural)" }}
                />
              </button>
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
            <VelvetAccordion open={scriptSectionOpen}>
              <div className="mt-2">
                <textarea
                  id="studio-script-editor"
                  rows={5}
                  value={studio.scriptText}
                  onChange={(e) => studio.setScriptText(e.target.value)}
                  placeholder="Paste scene dialogue (e.g. HAMLET: To be, or not to be...)"
                  className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-2.5 text-xs leading-relaxed text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
                />
              </div>
            </VelvetAccordion>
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
                  {(
                    [
                      {
                        key: "trauma",
                        tipId: "studio.trauma" as const,
                        label: "Trauma (Dynamics & Tension)",
                        val: studio.psychometrics.trauma,
                        set: (v: number) =>
                          studio.setPsychometrics((p) => ({ ...p, trauma: v })),
                      },
                      {
                        key: "entropy",
                        tipId: "studio.entropy" as const,
                        label: "Entropy (Tempo & Density)",
                        val: studio.psychometrics.entropy,
                        set: (v: number) =>
                          studio.setPsychometrics((p) => ({ ...p, entropy: v })),
                      },
                      {
                        key: "stability",
                        tipId: "studio.stability" as const,
                        label: "Stability (Harmonic Gravity)",
                        val: studio.psychometrics.stability,
                        set: (v: number) =>
                          studio.setPsychometrics((p) => ({ ...p, stability: v })),
                      },
                    ]
                  ).map((s) => (
                    <div key={s.key}>
                      <div className="mb-0.5 flex items-center justify-between text-[11px]">
                        <span className="inline-flex items-center gap-1 text-[var(--ui-ink-secondary)]">
                          <HelpTip id={s.tipId}>
                            <span>{s.label}</span>
                          </HelpTip>
                          <HelpTipInfoButton id={s.tipId} />
                        </span>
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
                      onClick={() => {
                        if (dawMode === "all") {
                          setShowDialectic((v) => !v);
                        } else {
                          setDawMode("analyze");
                          setConservatoryTab("dialectic");
                          setDeckCardOpen(true);
                        }
                      }}
                      className="link-archival text-[11px] font-medium text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                    >
                      {dawMode === "all" && showDialectic
                        ? "Hide P57 Dialectic Panel"
                        : "Open P57 Dialectic Panel"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (dawMode === "all") {
                          setShowAuditLog((v) => !v);
                        } else {
                          setDawMode("review");
                          setConservatoryTab("audit");
                          setDeckCardOpen(true);
                        }
                      }}
                      className="link-archival text-[11px] font-medium text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                    >
                      {dawMode === "all" && showAuditLog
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
            </div>
          </VelvetAccordion>
        </section>
        )}

        {/* STEP 2: GENERATE, MIX & PLAY AUDIO */}
        {showProductionCard && (
        <section
          data-testid="card-production"
          className={`amorphic-surface rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)]/80 p-4 sm:p-5 shadow-[var(--ui-shadow-card)] ${productionColSpanClass}`}
        >
          <div
            className={`flex flex-wrap items-center justify-between gap-3 ${
              productionCardOpen ? "border-b border-[var(--ui-border)] pb-3" : ""
            }`}
          >
            <div className="flex min-w-0 flex-1 items-center gap-3">
              {!productionCardOpen && (
                <button
                  type="button"
                  onClick={toggleTransport}
                  aria-label={isAnyPlaying ? "Pause playback" : "Play playback"}
                  className="btn-sheen inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--ui-accent-vivid)] text-white shadow-[0_0_14px_var(--ui-accent-glow)] transition-transform duration-150 active:scale-[0.96]"
                >
                  {isAnyPlaying ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="ml-0.5 h-3.5 w-3.5" />
                  )}
                </button>
              )}
              <button
                type="button"
                aria-expanded={productionCardOpen}
                onClick={() => setProductionCardOpen((v) => !v)}
                className="group min-w-0 flex-1 text-left"
              >
                <h2 className="font-display text-lg font-semibold text-[var(--ui-ink)] group-hover:text-[var(--ui-accent-vivid)]">
                  Audio Production &amp; Mixer
                </h2>
                <p className="truncate text-xs text-[var(--ui-ink-muted)]">
                  {productionCardOpen
                    ? "Lyria 3 AI Orchestra is default — stage full play, voices, or music and balance live."
                    : isGenerating
                    ? `${activeGenerationTitle} · ${Math.round(generationProgressPct)}%`
                    : `${
                        musicEngine === "lyria"
                          ? "Lyria 3 AI Orchestra"
                          : "Exact Score Audio"
                      } · ${formatClock(activeElapsedSec)} / ${formatClock(
                        isPlayingLyriaTrack && audioDuration > 0
                          ? audioDuration
                          : scoreDurationSec
                      )}${activeMixerSummary ? ` · ${activeMixerSummary}` : ""}`}
                </p>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Music Engine Selector — Lyria 3 AI Orchestra is Default (Left) */}
              {productionCardOpen && (
                <div className="inline-flex rounded-lg border border-[var(--ui-border-strong)]/80 bg-[var(--ui-bg)]/85 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      stopTransport();
                      setMusicEngine("lyria");
                    }}
                    title="Generates a cohesive 48 kHz Lyria 3 AI orchestral performance and transcribes it onto the Conductor Score"
                    className={`whitespace-nowrap rounded-md px-2.5 py-1 font-medium transition-all ${
                      musicEngine === "lyria"
                        ? "bg-[var(--ui-accent-vivid)] text-white shadow-[0_0_12px_var(--ui-accent-glow)]"
                        : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                    }`}
                  >
                    Lyria 3 AI Orchestra
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stopTransport();
                      setMusicEngine("score_exact");
                    }}
                    title="Composes real multi-stave music and plays/renders the exact written score notes"
                    className={`whitespace-nowrap rounded-md px-2.5 py-1 font-medium transition-all ${
                      musicEngine === "score_exact"
                        ? "bg-[var(--ui-accent-vivid)] text-white shadow-[0_0_12px_var(--ui-accent-glow)]"
                        : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                    }`}
                  >
                    Exact Score Audio
                  </button>
                </div>
              )}

              <button
                type="button"
                aria-expanded={productionCardOpen}
                onClick={() => setProductionCardOpen((v) => !v)}
                className="glow-outline-hover inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
              >
                <span>{productionCardOpen ? "Collapse" : "Expand"}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-300 ${
                    productionCardOpen ? "rotate-180 text-[var(--ui-accent-vivid)]" : ""
                  }`}
                  style={{ transitionTimingFunction: "var(--ease-architectural)" }}
                />
              </button>
            </div>
          </div>

          <VelvetAccordion open={productionCardOpen}>
            <div className="mt-4 space-y-4">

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

            {/* 3 Clear Generate Buttons with Embedded Live Progress Bars */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <button
                type="button"
                disabled={isGenerating}
                onClick={() => void handleGenerate("both")}
                className="btn-sheen relative flex flex-col items-start gap-0.5 overflow-hidden rounded-[var(--ui-radius-card)] bg-[var(--ui-accent)] px-3.5 py-2.5 text-left text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)] disabled:opacity-75"
              >
                <span className="flex w-full items-center justify-between gap-1.5 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5">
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
                  {activeGenerationMode === "both" && (
                    <span className="font-mono-tabular text-[11px]">
                      {Math.round(generationProgressPct)}%
                    </span>
                  )}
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
                {activeGenerationMode === "both" && (
                  <div
                    role="progressbar"
                    aria-label="Staging Full Play progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(generationProgressPct)}
                    className="absolute inset-x-0 bottom-0 h-1 bg-black/20"
                  >
                    <div
                      className="h-full bg-white/95 transition-all duration-300"
                      style={{ width: `${Math.min(100, Math.max(4, generationProgressPct))}%` }}
                    />
                  </div>
                )}
              </button>

              <button
                type="button"
                disabled={
                  isGenerating ||
                  (effectiveScope === "active_scene" &&
                    performanceLibretto.spokenLines.length === 0)
                }
                onClick={() => void handleGenerate("voices")}
                className="btn-sheen relative flex flex-col items-start gap-0.5 overflow-hidden rounded-[var(--ui-radius-card)] border border-[var(--ui-ink)] bg-[var(--ui-surface)] px-3.5 py-2.5 text-left text-[var(--ui-ink)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)] disabled:opacity-65"
              >
                <span className="flex w-full items-center justify-between gap-1.5 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    {activeGenerationMode === "voices" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--ui-accent)]" />
                    ) : (
                      <Mic2 className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {activeGenerationMode === "voices"
                        ? "Generating Voices…"
                        : "Generate Voices Only"}
                    </span>
                  </span>
                  {activeGenerationMode === "voices" && (
                    <span className="font-mono-tabular text-[11px] text-[var(--ui-accent)]">
                      {Math.round(generationProgressPct)}%
                    </span>
                  )}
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
                {activeGenerationMode === "voices" && (
                  <div
                    role="progressbar"
                    aria-label="Generate Voices Only progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(generationProgressPct)}
                    className="absolute inset-x-0 bottom-0 h-1 bg-[var(--ui-surface-subtle)]"
                  >
                    <div
                      className="h-full bg-[var(--ui-accent)] transition-all duration-300"
                      style={{ width: `${Math.min(100, Math.max(4, generationProgressPct))}%` }}
                    />
                  </div>
                )}
              </button>

              <button
                type="button"
                disabled={isGenerating}
                onClick={() => void handleGenerate("music")}
                className="btn-sheen relative flex flex-col items-start gap-0.5 overflow-hidden rounded-[var(--ui-radius-card)] bg-[var(--ui-inverse-bg)] px-3.5 py-2.5 text-left text-[var(--ui-inverse-ink)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] disabled:opacity-70"
              >
                <span className="flex w-full items-center justify-between gap-1.5 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5">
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
                  {activeGenerationMode === "music" && (
                    <span className="font-mono-tabular text-[11px]">
                      {Math.round(generationProgressPct)}%
                    </span>
                  )}
                </span>
                <span className="text-[11px] text-[var(--ui-inverse-ink)]/80">
                  {musicEngine === "lyria"
                    ? `Lyria 3 AI Orchestra for ${scopeShortLabel}`
                    : `Exact Score Audio for ${scopeShortLabel}`}
                </span>
                {activeGenerationMode === "music" && (
                  <div
                    role="progressbar"
                    aria-label="Compose Music Only progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(generationProgressPct)}
                    className="absolute inset-x-0 bottom-0 h-1 bg-white/15"
                  >
                    <div
                      className="h-full bg-[var(--ui-accent)] transition-all duration-300"
                      style={{ width: `${Math.min(100, Math.max(4, generationProgressPct))}%` }}
                    />
                  </div>
                )}
              </button>
            </div>

            {/* Live Production Progress Bar (Always visible for Stage Play, Voices Only, & Compose Music Only) */}
            {isGenerating && (
              <div
                data-testid="generation-progress-panel"
                className="flex flex-wrap items-center justify-between gap-3 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3.5 py-3"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[var(--ui-accent)]" />
                      <span className="font-semibold text-[var(--ui-ink)]">
                        {activeGenerationTitle}
                      </span>
                      <span className="hidden truncate text-[var(--ui-ink-secondary)] sm:inline">
                        · {renderStage || suiteProgress?.label || "Working…"}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5 font-mono-tabular text-[11px]">
                      {suiteProgress && suiteProgress.total > 1 && (
                        <span className="text-[var(--ui-ink-secondary)]">
                          Scene {suiteProgress.current}/{suiteProgress.total}
                        </span>
                      )}
                      <span className="text-[var(--ui-ink-muted)]">
                        {formatClock(generationElapsedSec)}
                      </span>
                      <span className="font-semibold text-[var(--ui-accent)]">
                        {Math.round(generationProgressPct)}%
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--ui-surface-subtle)]">
                    <div
                      className="h-full rounded-full bg-[var(--ui-accent)] transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(4, generationProgressPct))}%`,
                      }}
                    />
                  </div>
                  <p className="truncate text-[11px] text-[var(--ui-ink-muted)] sm:hidden">
                    {renderStage || suiteProgress?.label || "Working…"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    cancelRef.current = true;
                  }}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-accent)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)]"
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

            {/* SINGLE CLEAN PLAYBACK TRANSPORT BAR + STUDIO MIXER TOGGLE */}
            <div className="space-y-2.5 border-t border-[var(--ui-border)] pt-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={toggleTransport}
                    title={isAnyPlaying ? "Pause music (Space)" : "Play music (Space)"}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--ui-inverse-bg)] text-[var(--ui-inverse-ink)] transition-colors hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)]"
                    aria-label={isAnyPlaying ? "Pause music (Space)" : "Play music (Space)"}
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
                        ? isBlendingScoreWithLyria
                          ? "Lyria 3 AI Orchestra + Exact Score Blend"
                          : "Lyria 3 AI Orchestra (48 kHz Studio Stereo)"
                        : "Exact Score Audio (Plays Written Score Note-for-Note)"}
                    </div>
                    <div className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                      {score.style.name} · {score.keyRoot} {score.mode} ·{" "}
                      {score.tempo} BPM · Measure {activeVisualMeasure + 1} of{" "}
                      {score.barCount}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono-tabular text-xs text-[var(--ui-ink-secondary)]">
                    {formatClock(activeElapsedSec)} /{" "}
                    {formatClock(
                      isPlayingLyriaTrack && audioDuration > 0
                        ? audioDuration
                        : scoreDurationSec
                    )}
                  </span>

                  <button
                    type="button"
                    data-testid="toggle-studio-mixer"
                    aria-expanded={showMixer}
                    onClick={() => setShowMixer((v) => !v)}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded border px-2.5 py-1 text-xs font-medium transition-colors ${
                      showMixer
                        ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                        : "border-[var(--ui-border-strong)] bg-[var(--ui-bg)] text-[var(--ui-ink)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
                    }`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>Studio Mixer</span>
                    <ChevronDown
                      className={`h-3 w-3 transition-transform duration-300 ${
                        showMixer ? "rotate-180" : ""
                      }`}
                      style={{ transitionTimingFunction: "var(--ease-architectural)" }}
                    />
                  </button>

                  <div className="flex items-center gap-1.5">
                    <Volume2 className="h-3.5 w-3.5 text-[var(--ui-ink-muted)]" />
                    <input
                      type="range"
                      aria-label="Master Volume"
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

              {/* Collapsible 3-Channel Studio Audio Mixer (Voices + Lyria 3 Orchestra + Exact Score Audio) */}
              <VelvetAccordion open={showMixer}>
                <div className="pt-1.5">
                  <StudioAudioMixer
                    state={mixer}
                    hasLyriaTrack={hasLyriaTrack}
                    hasVoiceTrack={Boolean(voiceAudition)}
                    voiceIsSpeaking={voiceIsSpeaking}
                    onChange={handleMixerChange}
                    onApplyPreset={handleApplyMixerPreset}
                  />
                </div>
              </VelvetAccordion>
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
                        if (isBlendingScoreWithLyria) {
                          engineRef.current?.play();
                        }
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
                        Orchestra Under Speech{" "}
                        {Math.round(mixer.musicBedLevel * 100)}%
                      </span>
                      <input
                        type="range"
                        aria-label="Orchestra volume under speech"
                        min={0.15}
                        max={0.95}
                        step={0.05}
                        value={mixer.musicBedLevel}
                        onChange={(e) =>
                          handleMixerChange({
                            musicBedLevel: Number(e.target.value),
                            autoDuckUnderSpeech: true,
                          })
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

            {/* PLAY ACTS & SCENES STATUS (collapsible when multi-scene) */}
            {studio.scenes.length > 1 && (
              <div className="border-t border-[var(--ui-border)] pt-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <button
                    type="button"
                    aria-expanded={scenesListOpen}
                    onClick={() => setScenesListOpen((v) => !v)}
                    className="group inline-flex items-center gap-1.5 font-mono-tabular font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                  >
                    <ListMusic className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
                    <span>
                      Acts &amp; Scenes · {renderedSuiteCount}/
                      {studio.scenes.length} Music · {renderedVoiceSuiteCount}/
                      {studio.scenes.length} Voices
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-[var(--ui-ink-muted)] transition-transform duration-300 ${
                        scenesListOpen ? "rotate-180 text-[var(--ui-accent)]" : ""
                      }`}
                      style={{ transitionTimingFunction: "var(--ease-architectural)" }}
                    />
                  </button>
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

                <VelvetAccordion open={scenesListOpen}>
                  <div className="mt-2.5 space-y-2">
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
                                    ? "text-emerald-500"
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
                </VelvetAccordion>
              </div>
            )}
            </div>
          </VelvetAccordion>
        </section>
        )}

        {/* STEP 3: LIVE CONDUCTOR MULTI-STAVE SCORE (SIDE-BY-SIDE IN COMPOSE OR PINNED SPLIT ON DESKTOP) */}
        {showScoreCard && (
        <section
          data-testid="card-conductor-score"
          className={`amorphic-surface w-full rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)]/80 p-4 sm:p-5 shadow-[var(--ui-shadow-card)] ${
            dawMode === "compose" ? "lg:sticky lg:top-20" : ""
          } ${scoreColSpanClass}`}
        >
        <div
          className={`flex flex-wrap items-center justify-between gap-3 ${
            scoreCardOpen ? "border-b border-[var(--ui-border)] pb-3" : ""
          }`}
        >
          <button
            type="button"
            aria-expanded={scoreCardOpen}
            onClick={() => setScoreCardOpen((v) => !v)}
            className="group min-w-0 flex-1 text-left"
          >
            <div className="flex items-center gap-2">
              <Music className="h-4 w-4 shrink-0 text-[var(--ui-accent-vivid)]" />
              <h2 className="font-display text-lg font-semibold text-[var(--ui-ink)] group-hover:text-[var(--ui-accent-vivid)]">
                Live Conductor Multi-Stave Score
              </h2>
            </div>
            <p className="truncate text-xs text-[var(--ui-ink-muted)]">
              {scoreCardOpen
                ? score.compositionSource === "ai-symbolic"
                  ? isPlayingLyriaTrack
                    ? "Approximate Reference Score (Transcribed from Lyria 3 AI Orchestra) · Click any measure to seek or any note to audition."
                    : "AI-Composed Score · Exact 1:1 Score-to-Audio Realization across 23 dedicated instrument patches · Click any measure or note."
                  : "Algorithmic Preview Score · Exact 1:1 playback via 23 dedicated instrument patches · Click Stage Play or Compose Music to score."
                : `${score.style.name} · ${score.keyRoot} ${score.mode} · ${score.barCount} bars · ${score.tempo} BPM · ${score.staves.length} staves`}
            </p>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {scoreCardOpen && (
              <button
                type="button"
                onClick={() => setScorePopoutOpen(true)}
                className="btn-sheen inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-[var(--ui-accent-vivid)] px-3 py-1.5 text-xs font-semibold text-white shadow-[0_0_14px_var(--ui-accent-glow)] transition-transform duration-150 active:scale-[0.98]"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span>Full-Screen Score</span>
              </button>
            )}
            <button
              type="button"
              aria-expanded={scoreCardOpen}
              onClick={() => setScoreCardOpen((v) => !v)}
              className="glow-outline-hover inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
            >
              <span>{scoreCardOpen ? "Collapse" : "Expand"}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-300 ${
                  scoreCardOpen ? "rotate-180 text-[var(--ui-accent-vivid)]" : ""
                }`}
                style={{ transitionTimingFunction: "var(--ease-architectural)" }}
              />
            </button>
          </div>
        </div>

        <VelvetAccordion open={scoreCardOpen}>
          <div className="mt-3 space-y-3">
            {/* Dedicated Engraving, Calculus Authority & Zoom Control Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-bg)]/80 px-2.5 py-2">
              <div className="flex flex-wrap items-center gap-2">
                {/* 3-Tier McKenney-Lacan Calculus Engraving Switch */}
                <HelpTip id="studio.engravingTier" showMobileIcon>
                  <div
                    className="inline-flex items-center rounded-md border border-[var(--ui-border-strong)]/70 bg-[var(--ui-surface)] p-0.5"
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
                        className={`whitespace-nowrap rounded px-2.5 py-1 text-[11px] font-medium transition-all ${
                          studio.engravingTier === tier.id
                            ? "bg-[var(--ui-accent-vivid)] text-white shadow-[0_0_12px_var(--ui-accent-glow)]"
                            : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                        }`}
                      >
                        {tier.label}
                      </button>
                    ))}
                  </div>
                </HelpTip>

                {/* Calculus Authority (kappa) Dial */}
                <HelpTip id="studio.calculusAuthority" showMobileIcon>
                  <div className="inline-flex items-center gap-2 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1">
                    <span className="font-mono-tabular whitespace-nowrap text-[11px] font-semibold text-[var(--ui-accent-vivid)]">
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
                      className="h-1.5 w-20 cursor-pointer accent-[var(--ui-accent-vivid)]"
                    />
                    <span className="hidden font-mono-tabular text-[10px] text-[var(--ui-ink-secondary)] xl:inline">
                      {studio.calculusAuthority <= 0.15
                        ? "Genre Pure"
                        : studio.calculusAuthority >= 0.85
                        ? "Pure Calculus"
                        : "Dialectical"}
                    </span>
                  </div>
                </HelpTip>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleOpenPsychometricDrawer(
                      inspectedCell?.actorId ??
                        canonicalActors[0]?.id ??
                        ""
                    )
                  }
                  className="glow-outline-hover inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2.5 py-1 text-xs font-medium text-[var(--ui-ink)]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--ui-accent-vivid)]" />
                  <span>Psychometrics A/B</span>
                </button>

                <div className="inline-flex items-center gap-1 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] px-1.5 py-0.5">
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
              </div>
            </div>
            <MeasureRangeJumper
              barCount={score.barCount}
              currentMeasure0Based={activeVisualMeasure}
              onJumpToRatio={seekToRatio}
            />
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
                    className="btn-sheen inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-[var(--ui-inverse-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-inverse-ink)] hover:bg-[var(--ui-accent-vivid)] hover:text-white disabled:opacity-50"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>Music + Voices (.wav)</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleDownloadMusicMaster()}
                  className="glow-outline-hover inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink)]"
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
                  className="glow-outline-hover inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink)] disabled:opacity-40"
                >
                  <Mic2 className="h-3.5 w-3.5" />
                  <span>Voices (.wav)</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadMidi}
                  className="glow-outline-hover inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink)]"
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
                  className="glow-outline-hover inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink)]"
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
                  className="btn-sheen inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-[var(--ui-accent-vivid)] px-3 py-1.5 text-xs font-semibold text-white shadow-[0_0_14px_var(--ui-accent-glow)] transition-transform duration-150 active:scale-[0.98]"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Conductor PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="glow-outline-hover inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                >
                  <FileCode className="h-3.5 w-3.5" />
                  <span>JSON</span>
                </button>
              </div>
            </div>
          </div>
        </VelvetAccordion>
        </section>
        )}

        {/* STEP 4: CONSERVATORY ANALYZE & REVIEW DECK */}
        {showDeckCard && (
        <section
          data-testid="card-conservatory-deck"
          className={`amorphic-surface w-full rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)]/80 p-4 sm:p-5 shadow-[var(--ui-shadow-card)] ${deckColSpanClass}`}
        >
        <StudioDeckHeader
          dawMode={dawMode}
          conservatoryTab={conservatoryTab}
          deckCardOpen={deckCardOpen}
          showReviewTabs={showReviewTabs}
          showAnalyzeTabs={showAnalyzeTabs}
          sceneCount={studio.scenes.length}
          auditCount={auditRecords.length}
          perturbationCount={studio.perturbations.length}
          takeCount={studio.takes.length}
          onToggleOpen={() => setDeckCardOpen((v) => !v)}
          onSelectTab={(tab) => {
            setConservatoryTab(tab);
            setDeckCardOpen(true);
          }}
        />

        <VelvetAccordion open={deckCardOpen}>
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
            {conservatoryTab === "dialectic" && (
              <DialecticTopologyPanel
                score={displayedScore}
                actors={canonicalActors}
              />
            )}
            {conservatoryTab === "audit" && (
              <GenerationAuditPanel
                records={auditRecords}
                onClear={() => {
                  clearGenerationAuditRecords();
                  setAuditRecords([]);
                }}
                onClose={() => handleSelectDawMode("compose")}
              />
            )}
          </div>
        </VelvetAccordion>
        </section>
        )}
      </div>

      {/* Optional standalone P57 Dialectic Topology (All Panels mode) */}
      {showDialectic &&
        !(showDeckCard && deckCardOpen && conservatoryTab === "dialectic") && (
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

      {showAuditLog &&
        !(showDeckCard && deckCardOpen && conservatoryTab === "audit") && (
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
        onAuditionInstrumentTimbre={(mapping) => {
          engineRef.current?.auditionMappedInstrument(mapping);
        }}
        onSyncInstrumentTimbre={(mapping) => {
          engineRef.current?.syncActorTimbreMapping(mapping);
        }}
        styleId={studio.styleId}
        calculusAuthority={studio.calculusAuthority}
        onUpdateDraftActor={handleUpdateDraftActor}
        onRevertToBaseline={handleRevertDrawerToBaseline}
        onApply={handleApplyDrawerPsychometrics}
        onClose={() =>
          setPsychometricDrawer((prev) => ({ ...prev, open: false }))
        }
      />

      <StudioShortcutsModal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />

      {/* DISC Compatibility & Live Timbre Audition Studio (Feature Parity with Wizard) */}
      <InstrumentAssignmentModal
        open={instrumentModalOpen}
        onClose={() => setInstrumentModalOpen(false)}
        actors={canonicalActors}
        initialActorId={instrumentModalActorId}
        styleId={studio.styleId}
        onApply={(nextActors, mappings) => {
          studio.setActors(nextActors);
          for (const mapping of mappings) {
            engineRef.current?.syncActorTimbreMapping(mapping);
          }
        }}
        onAuditionMapping={handleAuditionTimbreMapping}
        onAuditionSingleNote={(midi, family, instrumentId, timbre) => {
          engineRef.current?.auditionNote(
            midi,
            family,
            instrumentId,
            undefined,
            timbre,
            studio.styleId
          );
        }}
      />

      {/* Sticky Persistent Studio Transport Bar (stays live across all DAW modes) */}
      <StudioPersistentTransportBar
        isPlaying={isAnyPlaying}
        onTogglePlay={toggleTransport}
        onStop={stopTransport}
        elapsedClock={formatClock(activeElapsedSec)}
        durationClock={transportDurationClock}
        scenes={studio.scenes}
        activeSceneIndex={studio.activeSceneIndex}
        onSelectScene={(idx) => {
          stopTransport();
          studio.selectScene(idx);
        }}
        keyLabel={`${score.keyRoot} ${score.mode}`}
        timeSignature={score.timeSignature}
        tempo={score.tempo}
        calculusAuthorityPct={Math.round(studio.calculusAuthority * 100)}
        audioSourceLabel={transportAudioSourceLabel}
        isGenerating={isGenerating}
        generationProgressPct={generationProgressPct}
        onQuickRenderSuite={() => {
          handleSelectDawMode("produce");
          void handleGenerate("both");
        }}
        onCancelRender={() => {
          cancelRef.current = true;
        }}
        onOpenScorePopout={() => setScorePopoutOpen(true)}
      />
    </div>
  );
}
