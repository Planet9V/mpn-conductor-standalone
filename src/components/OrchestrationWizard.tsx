"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  FileAudio,
  FileText,
  Layers,
  ListMusic,
  Loader2,
  Maximize2,
  Mic2,
  Music,
  Pause,
  Play,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Square,
  UploadCloud,
} from "lucide-react";
import { auth } from "@/lib/firebase";
import { useAuth, useStudio } from "@/context/AppProviders";
import { HelpTip, HelpTipInfoButton, WorkspaceTipsBar } from "@/components/HelpTip";
import { WizardStyleStep } from "@/components/WizardStyleStep";
import {
  publishAllCachedDefaultsToQuickStart,
  publishHeroAudioToFirestoreProfile,
} from "@/lib/firestore-audio-service";
import {
  isDefaultPresetKeyOrScene,
  normalizePlayCacheKey,
} from "@/lib/studio-session-cache";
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
  applyAiComposedMeasures,
  buildDefaultVocalProfileForMode,
  compileLyriaOrchestrationPrompt,
  exportScoreToMidi,
  findMatchingActor,
  formatDramaticVoiceOptionLabel,
  generateOrchestratedScore,
  recommendVocalFachForActor,
  recommendVoiceForActor,
  resolveActorVocalProfile,
  type AiComposedStavePayload,
  type Articulation,
  type DramaticVoiceName,
  type GenreCategory,
  type LyriaModelId,
  type PerformanceLanguageId,
  type VocalFach,
  type VocalPerformanceMode,
  type VocalStyle,
} from "@/lib/psychometric-calculus";
import { listUserScripts, type SavedPlayScript } from "@/lib/firestore-service";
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
  INSTRUMENT_TIMBRE_PRESETS,
  resolveInstrumentSynthMapping,
} from "@/lib/instrument-mapper";
import { applyPracticumRefinements } from "@/lib/practicum-musicality";
import {
  extractPerformanceLibretto,
  formatSceneForDisplay,
  type DialogueCueSheet,
} from "@/lib/play-script-parser";
import { partitionCueSheetIntoDramaticBeats } from "@/lib/dialogue-tempo-map";
import {
  MPNPlaybackEngine,
  renderScoreToWavDataUrl,
  type PlaybackPosition,
} from "@/lib/playback-engine";
import { exportScoreToPdf } from "@/lib/pdf-exporter";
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
  createAuditRecordId,
  estimatePayloadBytes,
  saveGenerationAuditRecord,
  type GenerationAuditRecord,
  type GenerationCastAuditEntry,
  type GenerationStageEvent,
} from "@/lib/generation-audit-log";
import { ScoreCanvas } from "./ScoreCanvas";
import { CollapsibleCard } from "./CollapsibleCard";
import { ScorePopoutModal } from "./ScorePopoutModal";
import { InstrumentAssignmentModal } from "./InstrumentAssignmentModal";
import {
  TimbreInstrumentPicker,
  applyTimbrePickerSelectionToActors,
} from "./TimbreInstrumentPicker";
import {
  computeInstrumentDiscAlignment,
  getStyleRecommendedInstrumentIds,
} from "@/lib/disc-instrument-assignment";
import { useManagedAudioUrl } from "@/hooks/useManagedAudioUrl";

type RenderScope = "entire_play" | "single_act" | "active_scene";
type RenderOutputMode = "music_and_voices" | "music_only" | "voices_only";
type MusicEngineChoice =
  | "score_exact"
  | "lyria-3-pro-preview"
  | "lyria-3-clip-preview";

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

const GENRE_FILTERS: Array<"All" | GenreCategory> = [
  "All",
  "Classical & Symphonic",
  "Theatrical & Choral",
  "Jazz & Noir",
  "Folk & Acoustic",
  "Electronic & Ambient",
  "Art Rock & Avant-Garde",
];

const STEPS = [
  { num: 1, title: "Style & Idiom", subtitle: "Select orchestral aesthetic" },
  {
    num: 2,
    title: "Cast & Instruments",
    subtitle: "Assign each character an instrument",
  },
  {
    num: 3,
    title: "Parameters & Libretto",
    subtitle: "Tune key, meter, length & text",
  },
  {
    num: 4,
    title: "Render & Export",
    subtitle: "Score length, style & export",
  },
];

export function OrchestrationWizard() {
  const studio = useStudio();
  const { user, isAdmin, authReady } = useAuth();
  const [savedScripts, setSavedScripts] = useState<SavedPlayScript[]>([]);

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

  const wizardUrlAppliedRef = useRef(false);
  useEffect(() => {
    if (wizardUrlAppliedRef.current || typeof window === "undefined") return;
    const params = parseConductorLaunchParams(new URLSearchParams(window.location.search));
    if (!params.preset && !params.script && !params.book && !params.epoch && !params.mode) {
      return;
    }
    wizardUrlAppliedRef.current = true;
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
      const p = SCENARIO_PRESETS.find((x) => x.id === params.preset);
      if (p) {
        studio.loadPlayIntoStudio({
          id: p.id,
          title: p.title,
          author: p.author,
          theme: p.theme,
          playIntro: p.playIntro,
          playSetting: p.playSetting,
          scenes: p.scenes,
          initialSceneIndex: 0,
          styleId: requestedEpoch?.styleId ?? p.styleId,
          keyRoot: requestedMode?.keyRoot ?? p.keyRoot,
          timeSignature: p.timeSignature,
          singText: p.singText,
          vocalStyle: p.vocalStyle,
          psychometrics: p.psychometrics,
          actors: p.actors,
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
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const wizardStepStorageKey = `mpn_wizard_step_v1:${studio.activeCloudSessionId || "default"}`;
  const [step, setStepState] = useState<number>(() => {
    if (typeof window === "undefined") return 1;
    try {
      const saved = Number(window.sessionStorage.getItem(wizardStepStorageKey));
      if (saved >= 1 && saved <= 4) return saved;
    } catch {
      // Ignore storage access errors
    }
    return 1;
  });
  const setStep = useCallback(
    (next: number | ((prev: number) => number)) => {
      setStepState((prev) => {
        const resolved = typeof next === "function" ? next(prev) : next;
        const clamped = Math.max(1, Math.min(4, resolved));
        try {
          window.sessionStorage.setItem(wizardStepStorageKey, String(clamped));
        } catch {
          // Ignore storage quota errors
        }
        return clamped;
      });
    },
    [wizardStepStorageKey]
  );
  const [pinningHero, setPinningHero] = useState(false);
  const [pinnedHeroKey, setPinnedHeroKey] = useState<string | null>(null);
  const [publishingQuickStart, setPublishingQuickStart] = useState(false);
  const [genreFilter, setGenreFilter] = useState<"All" | GenreCategory>("All");
  const [musicEngineChoice, setMusicEngineChoice] =
    useState<MusicEngineChoice>("lyria-3-pro-preview");
  const isScoreExactEngine = musicEngineChoice === "score_exact";
  const lyriaModel: LyriaModelId =
    musicEngineChoice === "lyria-3-clip-preview"
      ? "lyria-3-clip-preview"
      : "lyria-3-pro-preview";

  // Explicit Render Scope & Output Mode controls for Step 4
  const [renderScope, setRenderScope] = useState<RenderScope>(
    studio.scenes.length > 1 ? "entire_play" : "active_scene"
  );
  const [selectedActOverride, setSelectedActOverride] = useState<string>("");
  const [renderMode, setRenderMode] =
    useState<RenderOutputMode>("music_only");

  const [isRendering, setIsRendering] = useState(false);
  const [isMixingMaster, setIsMixingMaster] = useState(false);
  const [paceVoiceToFullTrack, setPaceVoiceToFullTrack] = useState(true);
  const [syncVoiceWithMusic, setSyncVoiceWithMusic] = useState(true);
  const [voiceOffsetSec, setVoiceOffsetSec] = useState(0.5);
  const [voiceIsSpeaking, setVoiceIsSpeaking] = useState(false);
  const [voiceCurrentTime, setVoiceCurrentTime] = useState(0);
  const [voiceDuration, setVoiceDuration] = useState(0);
  const [showPromptInspector, setShowPromptInspector] = useState(false);
  const [suiteProgress, setSuiteProgress] = useState<{
    current: number;
    total: number;
    label: string;
  } | null>(null);
  const cancelRenderRef = useRef(false);
  const pendingAutoPlayRef = useRef(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [renderNotice, setRenderNotice] = useState<string | null>(null);
  const [scorePopoutOpen, setScorePopoutOpen] = useState(false);
  const [instrumentModalOpen, setInstrumentModalOpen] = useState(false);
  const [instrumentModalActorId, setInstrumentModalActorId] = useState<
    string | null
  >(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const managedMusicUrl = useManagedAudioUrl(
    studio.renderedAudio?.audioDataUrl ?? null
  );
  const managedVoiceUrl = useManagedAudioUrl(
    studio.voiceAudition?.audioDataUrl ?? null
  );

  // Live Web Audio Notation Audition engine wired directly to Wizard Step 4 Score
  const engineRef = useRef<MPNPlaybackEngine | null>(null);
  const [notationPos, setNotationPos] = useState<PlaybackPosition>({
    isPlaying: false,
    currentMeasure: 0,
    currentBeat: 0,
    totalBeats: 32,
    progress: 0,
  });
  const [mutedActors, setMutedActors] = useState<Set<string>>(new Set());
  const [soloActorId, setSoloActorId] = useState<string | null>(null);

  const actGroups = useMemo(() => {
    const groups: Array<{ actName: string; sceneIndices: number[] }> = [];
    studio.scenes.forEach((sc, idx) => {
      const actName = sc.act?.trim() || "Act I";
      const existing = groups.find((g) => g.actName === actName);
      if (existing) existing.sceneIndices.push(idx);
      else groups.push({ actName, sceneIndices: [idx] });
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
    return studio.activeScene?.act?.trim() || actGroups[0]?.actName || "Act I";
  }, [selectedActOverride, actGroups, studio.activeScene]);

  const effectiveScope: RenderScope =
    studio.scenes.length > 1 ? renderScope : "active_scene";

  const targetSceneIndices = useMemo(() => {
    if (effectiveScope === "entire_play" && studio.scenes.length > 1) {
      return studio.scenes.map((_, idx) => idx);
    }
    if (effectiveScope === "single_act" && studio.scenes.length > 1) {
      const grp = actGroups.find((g) => g.actName === effectiveActName);
      return grp && grp.sceneIndices.length > 0
        ? grp.sceneIndices
        : [studio.activeSceneIndex];
    }
    return [studio.activeSceneIndex];
  }, [
    effectiveScope,
    studio.scenes,
    actGroups,
    effectiveActName,
    studio.activeSceneIndex,
  ]);

  // Canonical cast list with every actor carrying an explicit locked DramaticVoiceName
  // so characters NEVER change voices between Scene 1, Scene 2, Scene 3...
  const canonicalActors = useMemo(() => {
    const used = new Set<DramaticVoiceName>();
    return studio.actors.map((actor, idx) => {
      const voice = recommendVoiceForActor(actor, idx, used);
      used.add(voice);
      return {
        ...actor,
        voiceName: voice,
      };
    });
  }, [studio.actors]);

  // Calculate how many scenes & spoken lines each character has across the ENTIRE play
  const characterSpeakStats = useMemo(() => {
    const stats = new Map<string, { scenes: number; lines: number }>();
    for (const actor of canonicalActors) {
      stats.set(actor.id, { scenes: 0, lines: 0 });
    }
    for (const sc of studio.scenes) {
      const seenInScene = new Set<string>();
      for (const ln of sc.dialogueLines ?? []) {
        const matched = findMatchingActor(canonicalActors, ln.speaker);
        if (!matched) continue;
        const entry = stats.get(matched.id) ?? { scenes: 0, lines: 0 };
        entry.lines += 1;
        if (!seenInScene.has(matched.id)) {
          entry.scenes += 1;
          seenInScene.add(matched.id);
        }
        stats.set(matched.id, entry);
      }
    }
    return stats;
  }, [canonicalActors, studio.scenes]);

  // Live engraved score — applies AI-composed or transcribed staves for the active scene
  const score = useMemo(() => {
    const sceneLabel = studio.activeScene
      ? ` — ${studio.activeScene.act}, ${studio.activeScene.sceneNumber}: ${studio.activeScene.title}`
      : "";
    const base = generateOrchestratedScore({
      title: `${studio.title}${sceneLabel}`,
      psychometrics: studio.psychometrics,
      styleId: studio.styleId,
      actors: canonicalActors,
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
      calculusAuthority: studio.calculusAuthority,
    });
    return studio.aiComposedStaves
      ? applyAiComposedMeasures(base, studio.aiComposedStaves)
      : base;
  }, [
    studio.title,
    studio.activeScene,
    studio.activeSceneIndex,
    studio.scenes.length,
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
  ]);

  const compiledPromptPreview = useMemo(
    () =>
      compileLyriaOrchestrationPrompt(score, {
        model: lyriaModel,
        language: studio.performanceLanguage,
      }),
    [score, lyriaModel, studio.performanceLanguage]
  );

  // Initialize Web Audio Notation Audition engine
  useEffect(() => {
    const engine = new MPNPlaybackEngine();
    engineRef.current = engine;
    const unsub = engine.subscribe((pos) => setNotationPos(pos));
    return () => {
      unsub();
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.loadScore(score);
  }, [score]);

  useEffect(() => {
    engineRef.current?.setPracticumMastering(studio.practicumConfig);
  }, [studio.practicumConfig]);

  useEffect(() => {
    const effectiveMuted = new Set<string>(mutedActors);
    if (soloActorId) {
      for (const a of canonicalActors) {
        if (a.id !== soloActorId) effectiveMuted.add(a.id);
      }
    }
    engineRef.current?.setMutedActors(effectiveMuted);
  }, [mutedActors, soloActorId, canonicalActors]);

  const toggleMuteActor = (actorId: string) => {
    setMutedActors((prev) => {
      const next = new Set(prev);
      if (next.has(actorId)) next.delete(actorId);
      else next.add(actorId);
      return next;
    });
  };

  const toggleSoloActor = (actorId: string) => {
    setSoloActorId((prev) => (prev === actorId ? null : actorId));
  };

  const suiteMovements = useMemo(() => {
    return studio.scenes.map((scene, idx) => {
      const key = scene.id ?? `scene-${idx}`;
      return {
        idx,
        scene,
        key,
        roman: toRomanNumeral(idx + 1),
        track: studio.renderedSuite[key] ?? null,
        voiceTrack: studio.renderedVoiceSuite[key] ?? null,
      };
    });
  }, [studio.scenes, studio.renderedSuite, studio.renderedVoiceSuite]);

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
      Boolean(studio.renderedAudio && studio.voiceAudition),
    [suiteMovements, studio.renderedAudio, studio.voiceAudition]
  );

  const handleAutoAssignCast = () => {
    const usedInst = new Set<string>();
    const usedVoices = new Set<DramaticVoiceName>();
    studio.setActors((prev) =>
      prev.map((actor, idx) => {
        // Choose best unused instrument matching DISC affinity first, else next unused
        const preferred =
          INSTRUMENTS.find(
            (inst) =>
              !usedInst.has(inst.id) &&
              ((actor.disc.D >= 0.7 && inst.discAffinity === "D") ||
                (actor.disc.I >= 0.65 && inst.discAffinity === "I") ||
                (actor.disc.S >= 0.65 && inst.discAffinity === "S") ||
                (actor.disc.C >= 0.65 && inst.discAffinity === "C"))
          ) ??
          INSTRUMENTS.find((inst) => !usedInst.has(inst.id)) ??
          INSTRUMENTS[idx % INSTRUMENTS.length];
        usedInst.add(preferred.id);

        const voice = recommendVoiceForActor(
          { ...actor, voiceName: undefined },
          idx,
          usedVoices
        );
        usedVoices.add(voice);
        return {
          ...actor,
          instrumentId: preferred.id,
          voiceName: voice,
        };
      })
    );
  };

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
      voiceAssignments?: Array<{ speaker: string; voiceName: string }>;
      language?: PerformanceLanguageId;
      languageLabel?: string;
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
        result.data.error || "Multi-character voice synthesis failed."
      );
    }
    return {
      audioDataUrl: result.data.audioDataUrl,
      mode: result.data.mode || "ensemble",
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
   * Unified, crystal-clear Step 4 Production Renderer:
   * Executes strictly in chronological scene order (0 -> N-1 for Entire Play, or active scene only)
   * for any of the 3 chosen modes:
   *  - music_and_voices
   *  - music_only
   *  - voices_only
   */
  const handleRunProductionRender = async () => {
    setRenderError(null);
    setRenderNotice(null);
    setIsRendering(true);
    cancelRenderRef.current = false;

    const wantsMusic =
      renderMode === "music_and_voices" || renderMode === "music_only";
    const wantsVoices =
      renderMode === "music_and_voices" || renderMode === "voices_only";

    const sceneIndices = targetSceneIndices;
    const total = sceneIndices.length;

    const runStartedAtMs = Date.now();
    const startedAtIso = new Date(runStartedAtMs).toISOString();
    const auditStages: GenerationStageEvent[] = [];
    const pushStage = (
      label: string,
      status: GenerationStageEvent["status"] = "info"
    ) => {
      const last = auditStages[auditStages.length - 1];
      if (last && last.label === label && last.status === status) return;
      auditStages.push({
        atMs: Date.now() - runStartedAtMs,
        label,
        status,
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
        return {
          name: actor.name,
          vocalMode: vp.mode,
          vocalFach: vp.fach,
          voiceName: actor.voiceName,
          instrumentName: INSTRUMENTS.find((ins) => ins.id === actor.instrumentId)?.name,
          tuningCents: vp.tuningCents,
          isSinging: vp.mode !== "spoken",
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
    let voiceOutputBytes = 0;
    let voiceDurationSecTotal = 0;
    let staveCount: number | undefined;
    const notices: string[] = [];
    let caughtError: unknown = null;

    pushStage(
      `Started wizard production render (${renderMode}, ${isScoreExactEngine ? "Exact Score Audio" : lyriaModel}, ${singingVoiceCount} singing / ${spokenVoiceCount} spoken)`
    );

    let musicRendered = 0;
    let voicesRendered = 0;

    try {
      for (let stepIdx = 0; stepIdx < sceneIndices.length; stepIdx++) {
        if (cancelRenderRef.current) break;
        const i = sceneIndices[stepIdx];
        const sc = studio.scenes[i];
        const sceneKey = sc?.id ?? `scene-${i}`;
        const isCurrentActive = i === studio.activeSceneIndex;
        const movementLabel = sc
          ? `${sc.act}, ${sc.sceneNumber} — ${sc.title}`
          : `${studio.title} · Movement ${toRomanNumeral(i + 1)}`;

        // 1. SPEECH-FIRST: Render Character Voices & lock DialogueCueSheet FIRST
        let activeCueSheet: DialogueCueSheet | null = null;
        if (wantsVoices && !cancelRenderRef.current) {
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
                sceneLabel: movementLabel,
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

          if (perf.spokenLines.length === 0) {
            if (total === 1 && renderMode === "voices_only") {
              throw new Error(
                "This scene has no spoken dialogue lines to voice."
              );
            }
          } else {
            setSuiteProgress({
              current: stepIdx + 1,
              total,
              label: `All Voices · Mvt. ${toRomanNumeral(i + 1)} (${movementLabel})`,
            });

            pushStage(`Queued /api/voice/perform for Mvt. ${toRomanNumeral(i + 1)}`);
            const vTrack = await synthesizeVoiceForScene({
              sceneKey,
              rawText: sceneText,
              stagingContext: sceneStaging,
              psychometrics: sc?.psychometrics ?? studio.psychometrics,
              onStage: (stageMsg) => {
                setSuiteProgress({
                  current: stepIdx + 1,
                  total,
                  label: `All Voices · Mvt. ${toRomanNumeral(i + 1)} — ${stageMsg}`,
                });
                pushStage(`Voices: ${stageMsg}`);
              },
            });
            if (vTrack._jobId) voiceJobId = vTrack._jobId;
            voiceOutputBytes += vTrack.byteLength ?? 0;
            voiceDurationSecTotal += vTrack.durationSec ?? 0;
            if (paceVoiceToFullTrack) {
              activeCueSheet = vTrack.cueSheet ?? null;
            }
            studio.setVoiceTrackForScene(sceneKey, vTrack);
            if (isCurrentActive) {
              studio.setVoiceAudition(vTrack);
            }
            voicesRendered += 1;
            pushStage(`Completed voices for Mvt. ${toRomanNumeral(i + 1)}`, "ok");
          }
        } else if (paceVoiceToFullTrack && !studio.singText) {
          activeCueSheet =
            studio.renderedVoiceSuite[sceneKey]?.cueSheet ??
            (isCurrentActive ? studio.voiceAudition?.cueSheet ?? null : null);
        }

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
          forceInstrumental: wantsVoices || Boolean(activeCueSheet),
          language: studio.performanceLanguage,
          cueSheet: activeCueSheet,
        });

        const sceneBaseScore = isCurrentActive
          ? generateOrchestratedScore({
              title: `${studio.title}${
                studio.activeScene
                  ? ` — ${studio.activeScene.act}, ${studio.activeScene.sceneNumber}: ${studio.activeScene.title}`
                  : ""
              }`,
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

        // 2. Render Music (Exact Score Audio OR Lyria 3 AI Orchestra + Score Transcription)
        if (wantsMusic && !cancelRenderRef.current) {
          if (isScoreExactEngine) {
            setSuiteProgress({
              current: stepIdx + 1,
              total,
              label: `Composing Real Multi-Stave Score · Mvt. ${toRomanNumeral(
                i + 1
              )} (${spec.movementLabel})`,
            });

            const sceneScriptExcerpt = isCurrentActive
              ? studio.scriptText
              : sc
              ? formatSceneForDisplay(sc)
              : "";

            const composePayload = {
              title: sceneBaseScore.title,
              styleName: sceneBaseScore.style.name,
              genreCategory: sceneBaseScore.style.genreCategory,
              harmonyFlavor: sceneBaseScore.style.harmonyFlavor,
              rhythmicSignature: sceneBaseScore.style.rhythmProfile,
              orchestrationPrompt: sceneBaseScore.style.lyriaIdiom,
              swingRatio: sceneBaseScore.style.swingRatio,
              keyRoot: sceneBaseScore.keyRoot,
              mode: sceneBaseScore.mode,
              tempo: sceneBaseScore.tempo,
              timeSignature: sceneBaseScore.timeSignature,
              beatsPerMeasure: sceneBaseScore.beatsPerMeasure,
              barCount: sceneBaseScore.barCount,
              dynamicMarking: sceneBaseScore.dynamicMarking,
              psychometrics: sceneBaseScore.psychometrics,
              calculusAuthority: sceneBaseScore.calculusAuthority,
              dialecticTelemetry: sceneBaseScore.dialecticTelemetry,
              progression: sceneBaseScore.progression,
              measureTimings: sceneBaseScore.measureTimings,
              singText: sceneBaseScore.singText,
              lyricText: sceneScriptExcerpt.slice(0, 1400),
              stagingContext: sceneBaseScore.stagingContext,
              actors: sceneBaseScore.staves.map((st) => {
                const mapped = resolveInstrumentSynthMapping({
                  actorId: st.actorId,
                  instrumentId: st.instrument.id,
                  instrumentName: st.instrument.name,
                  family: st.instrument.family,
                  gmProgram: st.instrument.gmProgram,
                  timbre: st.timbre,
                  styleId: sceneBaseScore.styleId,
                });
                return {
                  actorId: st.actorId,
                  actorName: st.actorName,
                  role: st.role,
                  instrumentId: mapped.patchId,
                  instrumentName: st.instrument.name,
                  timbrePreset: mapped.timbre.preset,
                  timbreCue: mapped.promptTimbreCue,
                  toneSynthEngine: mapped.toneSpec.synthType,
                  clef: st.instrument.clef,
                  minMidi: st.instrument.minMidi,
                  maxMidi: st.instrument.maxMidi,
                  discourse: st.psychometricDossier?.discourse,
                  matheme: st.psychometricDossier?.discourseSpec.matheme,
                  disc: st.psychometricDossier?.disc,
                  ocean: st.psychometricDossier?.ocean,
                  darkTriad: st.psychometricDossier?.darkTriad,
                  dominantBias: st.psychometricDossier?.dominantBias?.name,
                  gruResetGate: st.psychometricDossier?.gruResetGate,
                  gruUpdateGate: st.psychometricDossier?.gruUpdateGate,
                  scansionMeasures: st.measures
                    .filter((m) => m.calculus?.isScansion)
                    .map((m) => m.measureIndex),
                  vocalMode: st.vocalProfile?.mode,
                  vocalFach: st.vocalProfile?.fach,
                  vocalTuningCents: st.vocalProfile?.tuningCents,
                  vocalBrightness: st.vocalProfile?.timbreBrightness,
                };
              }),
            };
            totalPayloadBytes += estimatePayloadBytes(composePayload);
            compiledPromptForAudit = `Wizard Exact Score · ${sceneBaseScore.style.name} (${sceneBaseScore.keyRoot} ${sceneBaseScore.mode}, ${sceneBaseScore.tempo} BPM, ${sceneBaseScore.barCount} bars)`;
            pushStage(`Queued /api/score/compose for Mvt. ${toRomanNumeral(i + 1)}`);

            const composeRes = await runAsyncJsonJob<{
              staves?: AiComposedStavePayload[];
              error?: string;
            }>("/api/score/compose", composePayload, {
              onStage: (stageMsg) => {
                setSuiteProgress({
                  current: stepIdx + 1,
                  total,
                  label: `Score · Mvt. ${toRomanNumeral(i + 1)} — ${stageMsg}`,
                });
                pushStage(`Compose: ${stageMsg}`);
              },
            });

            if (composeRes.data._jobId) composeJobId = composeRes.data._jobId;

            if (
              !composeRes.ok ||
              !Array.isArray(composeRes.data.staves) ||
              composeRes.data.staves.length === 0
            ) {
              throw new Error(
                `Score composition failed on Movement ${i + 1} (${spec.movementLabel}): ${
                  composeRes.data.error ||
                  "The symbolic composer did not return valid staves. Please retry."
                }`
              );
            }

            staveCount = composeRes.data.staves.length;
            studio.setComposedStavesForScene(
              sceneKey,
              composeRes.data.staves
            );
            const finalScore = applyPracticumRefinements(
              applyAiComposedMeasures(
                sceneBaseScore,
                composeRes.data.staves
              ),
              studio.practicumConfig
            );

            setSuiteProgress({
              current: stepIdx + 1,
              total,
              label: `Rendering Exact Written Score Audio · Mvt. ${toRomanNumeral(
                i + 1
              )}`,
            });

            const wavRender = await renderScoreToWavDataUrl(finalScore, {
              mutedActors,
              soloActorId,
              practicum: studio.practicumConfig,
              cueSheet: activeCueSheet,
            });
            musicOutputBytes += wavRender.byteLength;
            musicDurationSecTotal += wavRender.durationSec;

            const track = {
              audioDataUrl: wavRender.audioDataUrl,
              mimeType: wavRender.mimeType,
              model: "score-exact-wav" as const,
              lyrics: "",
              compiledPrompt: `Exact Score Audio · ${finalScore.style.name} (${finalScore.keyRoot} ${finalScore.mode}, ${finalScore.tempo} BPM, ${finalScore.barCount} bars)`,
              singText: finalScore.singText,
              vocalStyle: finalScore.vocalStyle,
              byteLength: wavRender.byteLength,
              createdAtIso: new Date().toISOString(),
              sceneId: sceneKey,
            };
            studio.setSuiteTrackForScene(sceneKey, track);
            musicRendered += 1;
            pushStage(`Completed exact-score Mvt. ${toRomanNumeral(i + 1)}`, "ok");
          } else {
            setSuiteProgress({
              current: stepIdx + 1,
              total,
              label: `Lyria 3 Orchestra · Mvt. ${toRomanNumeral(i + 1)} (${
                spec.movementLabel
              })`,
            });

            const musicPrompt = isCurrentActive
              ? compileLyriaOrchestrationPrompt(sceneBaseScore, {
                  model: lyriaModel,
                  forceInstrumental: wantsVoices || Boolean(activeCueSheet),
                  language: studio.performanceLanguage,
                })
              : spec.prompt;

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
            pushStage(`Queued /api/music/render (${lyriaModel})`);

            const res = await runAsyncAudioJob<{
              audioDataUrl?: string;
              mimeType?: string;
              lyrics?: string;
              model?: LyriaModelId;
              compiledPrompt?: string;
              byteLength?: number;
              savedTrackId?: string;
              savedAudioUrl?: string;
              savedToServer?: boolean;
              notice?: string;
              error?: string;
            }>("/api/music/render", musicPayload, {
              onStage: (stageMsg) => {
                setSuiteProgress({
                  current: stepIdx + 1,
                  total,
                  label: `Lyria 3 · Mvt. ${toRomanNumeral(i + 1)} — ${stageMsg}`,
                });
                pushStage(`Lyria 3: ${stageMsg}`);
              },
            });

            if (res.data._jobId) musicJobId = res.data._jobId;

            if (!res.ok || !res.data.audioDataUrl) {
              throw new Error(
                `Music failed on Movement ${i + 1} (${spec.movementLabel}): ${
                  res.data.error || "Lyria 3 rendering failed."
                }`
              );
            }

            if (res.data.notice) {
              notices.push(`Movement ${i + 1}: ${res.data.notice}`);
              pushStage(res.data.notice, "warn");
            }

            const track = {
              audioDataUrl: res.data.audioDataUrl,
              mimeType: res.data.mimeType || "audio/mpeg",
              model: res.data.model || lyriaModel,
              lyrics: res.data.lyrics || "",
              compiledPrompt: res.data.compiledPrompt || musicPrompt,
              singText: spec.score.singText,
              vocalStyle: spec.score.vocalStyle,
              byteLength:
                res.data.byteLength ||
                Math.round((res.data.audioDataUrl.length * 3) / 4),
              createdAtIso: new Date().toISOString(),
              sceneId: sceneKey,
              savedTrackId: res.data.savedTrackId,
              savedAudioUrl: res.data.savedAudioUrl,
              savedToServer: Boolean(res.data.savedToServer),
            };
            musicOutputBytes += track.byteLength;
            studio.setSuiteTrackForScene(sceneKey, track);
            pushStage(
              `Saved Lyria 3 Mvt. ${toRomanNumeral(i + 1)} (${Math.round(track.byteLength / 1024)} KB · ${
                track.savedToServer
                  ? "studio & server archive"
                  : "studio cache"
              })`,
              "ok"
            );
            musicRendered += 1;

            // Transcribe Lyria 3 audio onto the Conductor Multi-Stave Score via server RAM buffer handoff (with inline fallback)
            setSuiteProgress({
              current: stepIdx + 1,
              total,
              label: `Transcribing Lyria 3 Audio to Score · Mvt. ${toRomanNumeral(
                i + 1
              )}`,
            });
            const transcribePayload = {
              ...(res.data._jobId
                ? { sourceJobId: res.data._jobId }
                : { audioDataUrl: track.audioDataUrl }),
              title: sceneBaseScore.title,
              styleName: sceneBaseScore.style.name,
              keyRoot: sceneBaseScore.keyRoot,
              mode: sceneBaseScore.mode,
              tempo: sceneBaseScore.tempo,
              timeSignature: sceneBaseScore.timeSignature,
              beatsPerMeasure: sceneBaseScore.beatsPerMeasure,
              barCount: sceneBaseScore.barCount,
              actors: sceneBaseScore.staves.map((st) => ({
                actorId: st.actorId,
                actorName: st.actorName,
                role: st.role,
                instrumentName: st.instrument.name,
                clef: st.instrument.clef,
                minMidi: st.instrument.minMidi,
                maxMidi: st.instrument.maxMidi,
              })),
            };
            totalPayloadBytes += estimatePayloadBytes(transcribePayload);
            pushStage(
              `Queued /api/score/transcribe (${res.data._jobId ? "server RAM buffer handoff" : "inline upload"})`
            );

            let transcribeRes = await runAsyncJsonJob<{
              staves?: AiComposedStavePayload[];
              error?: string;
            }>("/api/score/transcribe", transcribePayload, {
              onStage: (stageMsg) => {
                setSuiteProgress({
                  current: stepIdx + 1,
                  total,
                  label: `Transcribe · Mvt. ${toRomanNumeral(i + 1)} — ${stageMsg}`,
                });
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
                    : "Audio transcription failed.",
              },
            }));

            if (
              !transcribeRes.ok &&
              transcribeRes.status === 400 &&
              res.data._jobId &&
              track.audioDataUrl
            ) {
              const { sourceJobId: _omitId, ...baseTranscribe } = transcribePayload as Record<string, unknown>;
              void _omitId;
              transcribeRes = await runAsyncJsonJob<{
                staves?: AiComposedStavePayload[];
                error?: string;
              }>(
                "/api/score/transcribe",
                { ...baseTranscribe, audioDataUrl: track.audioDataUrl },
                {
                  onStage: (stageMsg) => {
                    setSuiteProgress({
                      current: stepIdx + 1,
                      total,
                      label: `Transcribe · Mvt. ${toRomanNumeral(i + 1)} — ${stageMsg}`,
                    });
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
                      : "Audio transcription failed.",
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
              pushStage(`Transcribed ${transcribeRes.data.staves.length} staves`, "ok");
            } else {
              const noticeMsg = `Movement ${i + 1}: Lyria 3 audio rendered, but approximate score transcription could not be completed (${
                transcribeRes.data.error || "retry transcription"
              }).`;
              notices.push(noticeMsg);
              setRenderNotice(noticeMsg);
              pushStage(noticeMsg, "warn");
            }
          }
        }
      }

      // Jump cleanly to the first rendered scene in scope so the user can audition from the start
      if (
        sceneIndices.length > 1 &&
        !cancelRenderRef.current &&
        (musicRendered > 0 || voicesRendered > 0)
      ) {
        studio.selectScene(sceneIndices[0]);
      }

      const partsSummary: string[] = [];
      if (musicRendered > 0) {
        partsSummary.push(
          `${musicRendered} ${
            isScoreExactEngine ? "exact-score" : "Lyria 3"
          } ${musicRendered === 1 ? "movement" : "movements"}`
        );
      }
      if (voicesRendered > 0) {
        partsSummary.push(
          `${voicesRendered} chronological multi-voice ${
            voicesRendered === 1 ? "scene" : "scenes"
          }`
        );
      }

      if (partsSummary.length > 0) {
        setRenderNotice(
          cancelRenderRef.current
            ? `Rendering paused after completing ${partsSummary.join(" and ")}.`
            : `Completed ${partsSummary.join(" and ")} in exact play order for "${studio.title}". The Conductor Multi-Stave Score and audio exports are updated below.`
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
      const record: GenerationAuditRecord = {
        id: createAuditRecordId(),
        startedAtIso,
        completedAtIso: new Date(completedAtMs).toISOString(),
        durationMs: completedAtMs - runStartedAtMs,
        source: "wizard",
        status: caughtError
          ? "failed"
          : cancelRenderRef.current
            ? "cancelled"
            : notices.length > 0
              ? "partial"
              : "succeeded",
        scope: "wizard-production",
        engine:
          renderMode === "voices_only"
            ? "voice-only"
            : isScoreExactEngine
              ? "exact-score-audio"
              : "lyria-3",
        sceneTitle:
          sceneIndices.length > 1
            ? `${studio.title} (${sceneIndices.length} movements)`
            : studio.activeScene
              ? `${studio.activeScene.act}, ${studio.activeScene.sceneNumber} — ${studio.activeScene.title}`
              : studio.title,
        playTitle: studio.title,
        styleName: score.style.name,
        styleId: score.style.id,
        tempoBpm: score.tempo,
        totalBars: score.barCount,
        singLyrics: studio.singText,
        lyriaModel: !isScoreExactEngine ? lyriaModel : undefined,
        singingVoiceCount,
        spokenVoiceCount,
        cast: castAudit,
        requestPayloadBytes: totalPayloadBytes,
        compiledPrompt: compiledPromptForAudit,
        promptCharacterCount: compiledPromptForAudit.length,
        musicJobId,
        composeJobId,
        transcribeJobId,
        voiceJobId,
        musicOutputBytes: musicOutputBytes || undefined,
        musicDurationSec: musicDurationSecTotal || undefined,
        voiceOutputBytes: voiceOutputBytes || undefined,
        voiceDurationSec: voiceDurationSecTotal || undefined,
        staveCount,
        notices,
        stages: auditStages,
        errorMessage: classified?.message,
        errorCategory: classified?.category,
        diagnosticHint: classified?.diagnosticHint,
      };
      saveGenerationAuditRecord(record);
      setIsRendering(false);
      setSuiteProgress(null);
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
    a.download = `${score.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.mid`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadMusicMaster = async () => {
    const suiteTracks = suiteMovements
      .map((m) =>
        m.track
          ? { audioDataUrl: m.track.audioDataUrl, mimeType: m.track.mimeType }
          : null
      )
      .filter((t): t is { audioDataUrl: string; mimeType: string } =>
        Boolean(t)
      );
    const slug = studio.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    if (suiteTracks.length >= 2) {
      const { blob, ext } = await concatenateMusicTracksToMasterBlob(
        suiteTracks
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slug}-music-${suiteTracks.length}-scenes.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    if (!studio.renderedAudio?.audioDataUrl) return;
    const ext = studio.renderedAudio.mimeType.includes("wav") ? "wav" : "mp3";
    const a = document.createElement("a");
    a.href = studio.renderedAudio.audioDataUrl;
    a.download = `${score.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}-music.${ext}`;
    a.click();
  };

  const handleDownloadVoicesMaster = () => {
    const voiceUrls = suiteMovements
      .map((m) => m.voiceTrack?.audioDataUrl)
      .filter((u): u is string => Boolean(u));
    const slug = studio.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    if (voiceUrls.length >= 2) {
      const blob = concatenateSuiteWavTracksToWavBlob(voiceUrls);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slug}-full-play-all-voices-${voiceUrls.length}-scenes.wav`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    if (!studio.voiceAudition?.audioDataUrl) return;
    const a = document.createElement("a");
    a.href = studio.voiceAudition.audioDataUrl;
    a.download = `${score.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-voices.wav`;
    a.click();
  };

  const handleDownloadCompleteMixWav = async () => {
    setRenderError(null);
    setIsMixingMaster(true);
    try {
      const orderedScenes =
        suiteMovements.length > 1
          ? suiteMovements
              .filter((m) => m.track !== null || m.voiceTrack !== null)
              .map((m) => ({
                musicDataUrl: m.track?.audioDataUrl ?? null,
                voiceDataUrl: m.voiceTrack?.audioDataUrl ?? null,
              }))
          : [
              {
                musicDataUrl: studio.renderedAudio?.audioDataUrl ?? null,
                voiceDataUrl: studio.voiceAudition?.audioDataUrl ?? null,
              },
            ];

      const blob = await mixMusicAndVoiceScenesToWavBlob({
        scenes: orderedScenes,
        voiceOffsetSec,
        musicDuckGain: 0.4,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const slug = studio.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      a.download = `${slug}-complete-play-music-and-voices.wav`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setRenderError(
        err instanceof Error
          ? err.message
          : "Unable to mix Music + Voices master WAV."
      );
    } finally {
      setIsMixingMaster(false);
    }
  };

  const primaryRenderLabel = useMemo(() => {
    const scopeText =
      effectiveScope === "entire_play" && studio.scenes.length > 1
        ? `Entire Play (${studio.scenes.length} Scenes)`
        : effectiveScope === "single_act" && studio.scenes.length > 1
        ? `${effectiveActName} (${targetSceneIndices.length} ${
            targetSceneIndices.length === 1 ? "Scene" : "Scenes"
          })`
        : `Active Scene (${studio.activeScene?.sceneNumber ?? "Current"})`;
    if (renderMode === "music_and_voices") {
      return `Generate ${scopeText}: Music + All Voices`;
    }
    if (renderMode === "music_only") {
      return `Generate ${scopeText}: Music Only`;
    }
    return `Generate ${scopeText}: All Voices Only`;
  }, [
    effectiveScope,
    effectiveActName,
    targetSceneIndices.length,
    renderMode,
    studio.scenes.length,
    studio.activeScene,
  ]);

  return (
    <div className="space-y-6">
      <WorkspaceTipsBar
        workspaceLabel="4-Step Orchestration Wizard"
        hint="Pause on any step or control for theory & Ask Guide"
      />

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--ui-border)] pb-4">
        <div>
          <span className="font-mono-tabular text-[11px] uppercase tracking-wider text-[var(--ui-accent)]">
            4-Step Orchestration Workflow
          </span>
          <div className="mt-1 flex items-center gap-2">
            <h1 className="font-display text-3xl font-semibold text-[var(--ui-ink)]">
              Conductor Orchestration Wizard
            </h1>
            <HelpTipInfoButton id="wizard.stepper" />
          </div>
          <p className="mt-1 text-sm text-[var(--ui-ink-secondary)]">
            Active Play: <strong className="text-[var(--ui-ink)]">{studio.title}</strong>
            {studio.activeScene
              ? ` · ${studio.activeScene.act}, ${studio.activeScene.sceneNumber}: ${studio.activeScene.title}`
              : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <HelpTip id="library.canonical">
            <UnifiedWorkSelector
              ariaLabel="Quick load play or scripture"
              activeId={studio.activeScriptId ?? ""}
              activeTitle={studio.title}
              savedScripts={savedScripts}
              onSelect={(selectedId) => {
                const p = SCENARIO_PRESETS.find((x) => x.id === selectedId);
                if (p) {
                  studio.loadPlayIntoStudio({
                    id: p.id,
                    title: p.title,
                    author: p.author,
                    theme: p.theme,
                    playIntro: p.playIntro,
                    playSetting: p.playSetting,
                    scenes: p.scenes,
                    initialSceneIndex: 0,
                    styleId: p.styleId,
                    keyRoot: p.keyRoot,
                    timeSignature: p.timeSignature,
                    singText: p.singText,
                    vocalStyle: p.vocalStyle,
                    psychometrics: p.psychometrics,
                    actors: p.actors,
                  });
                  return;
                }
                const saved = savedScripts.find((s) => s.id === selectedId);
                if (saved) {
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
              }}
            />
          </HelpTip>
          <HelpTip id="studio.castDiscModal">
            <button
              type="button"
              data-testid="wizard-open-instrument-modal-btn"
              onClick={() => {
                setInstrumentModalActorId(canonicalActors[0]?.id ?? null);
                setInstrumentModalOpen(true);
              }}
              className="glow-outline-hover inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-ink)]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--ui-accent-vivid)]" />
              <span>Assign Instruments &amp; DISC</span>
            </button>
          </HelpTip>
          <Link
            href="/studio"
            className="link-archival whitespace-nowrap px-2 py-1.5 text-xs font-medium text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
          >
            Return to Studio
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

      {/* Step Indicator */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STEPS.map((s, idx) => {
          const active = step === s.num;
          const completed = step > s.num;
          const stepTipId =
            s.num === 1
              ? "studio.style"
              : s.num === 2
              ? "wizard.castAllocation"
              : s.num === 3
              ? "wizard.palette"
              : "studio.transport.renderSuite";
          return (
            <HelpTip key={s.num} id={stepTipId} block className="h-full">
              <button
                type="button"
                style={{ "--stagger": idx } as React.CSSProperties}
                onClick={() => setStep(s.num)}
                className={`arch-card arch-cascade-item h-full w-full rounded-[var(--ui-radius-card)] border p-3 text-left ${
                  active
                    ? "border-[var(--ui-accent)] bg-[var(--ui-surface)] ring-1 ring-[var(--ui-accent)]"
                    : "border-[var(--ui-border)] bg-[var(--ui-surface-subtle)]/60 hover:bg-[var(--ui-surface)]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-[11px] font-semibold uppercase text-[var(--ui-accent)]">
                    Step {s.num}
                  </span>
                  {completed && <Check className="h-3.5 w-3.5 text-[var(--ui-accent)]" />}
                </div>
                <div className="font-display mt-1 text-lg font-semibold text-[var(--ui-ink)]">
                  {s.title}
                </div>
                <div className="text-xs text-[var(--ui-ink-muted)]">{s.subtitle}</div>
              </button>
            </HelpTip>
          );
        })}
      </div>

      {/* Step Body */}
      <div
        key={`wizard-step-${step}`}
        className="tab-crossfade rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] p-6"
      >
        {step === 1 && (
          <WizardStyleStep
            genreFilters={GENRE_FILTERS}
            genreFilter={genreFilter}
            onSelectGenreFilter={setGenreFilter}
            activeStyle={score.style}
            selectedStyleId={studio.styleId}
            onSelectStyle={(styleId) => studio.setStyleId(styleId)}
            onApplyEpochPreset={(preset) => {
              studio.setStyleId(preset.styleId);
              studio.setKeyRoot(preset.keyRoot);
              studio.setTimeSignature(preset.timeSignature);
              studio.setSingText(preset.singText);
              studio.setVocalStyle(preset.vocalStyle);
              studio.applyStyleEnsemble(preset.styleId);
            }}
            hasPreviousActors={Boolean(studio.previousActorsBeforeGenreSwitch)}
            onRevertCast={() => studio.revertGenreCast()}
            onApplyStyleEnsemble={(styleId) => studio.applyStyleEnsemble(styleId)}
          />
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[var(--ui-ink)]">
                  Allocate Each Character&apos;s Instrument &amp; Individual Voice
                </h2>
                <p className="mt-1 text-sm text-[var(--ui-ink-secondary)]">
                  Every character receives a dedicated orchestral stave in the
                  Conductor Score, an explicit ensemble role in Lyria 3, and one
                  consistent spoken voice carried across every scene of the play.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="step2-open-instrument-modal-btn"
                  onClick={() => {
                    setInstrumentModalActorId(canonicalActors[0]?.id ?? null);
                    setInstrumentModalOpen(true);
                  }}
                  className="btn-sheen inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded bg-[var(--ui-accent-vivid)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--ui-accent-hover)]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Open Instrument &amp; DISC Studio</span>
                </button>
                <button
                  type="button"
                  onClick={handleAutoAssignCast}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-2 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>Auto-Assign Distinct Instruments &amp; Voices</span>
                </button>
              </div>
            </div>

            {/* Live Allocation Ledger (Scannable Grid) */}
            <div className="border-y border-[var(--ui-border)] py-3">
              <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                <span>Active Cast Allocation ({canonicalActors.length} parts)</span>
                <span className="font-mono-tabular font-normal text-[var(--ui-ink-muted)]">
                  Character → Instrument / Voice
                </span>
              </div>
              <div className="grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {canonicalActors.map((actor) => {
                  const inst =
                    INSTRUMENTS.find((x) => x.id === actor.instrumentId)?.name ??
                    actor.instrumentId;
                  const timbreBadge =
                    actor.timbre && actor.timbre.preset !== "natural_concert"
                      ? ` · ${INSTRUMENT_TIMBRE_PRESETS[actor.timbre.preset]?.shortLabel ?? actor.timbre.preset}`
                      : "";
                  return (
                    <div
                      key={actor.id}
                      className="flex items-baseline justify-between gap-2 text-xs"
                    >
                      <span className="truncate font-medium text-[var(--ui-ink)]">
                        {actor.name}
                      </span>
                      <span className="truncate font-mono-tabular text-[11px] text-[var(--ui-ink-secondary)]">
                        {inst}
                        {timbreBadge} / {actor.voiceName}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {canonicalActors.map((actor, idx) => {
                const stat = characterSpeakStats.get(actor.id) ?? {
                  scenes: 0,
                  lines: 0,
                };
                const instObj = INSTRUMENTS.find(
                  (x) => x.id === actor.instrumentId
                );
                return (
                  <div
                    key={actor.id}
                    className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-display text-lg font-semibold text-[var(--ui-ink)]">
                          {actor.name}
                        </div>
                        <div className="text-xs text-[var(--ui-ink-muted)]">
                          {actor.role}
                          {stat.lines > 0
                            ? ` · Speaks in ${stat.scenes} ${
                                stat.scenes === 1 ? "scene" : "scenes"
                              } (${stat.lines} ${
                                stat.lines === 1 ? "line" : "lines"
                              })`
                            : " · Orchestral ensemble voice"}
                        </div>
                        {instObj && (
                          <div className="mt-1 font-mono-tabular text-[11px] text-[var(--ui-ink-secondary)]">
                            DISC D{Math.round(actor.disc.D * 100)} · I
                            {Math.round(actor.disc.I * 100)} · S
                            {Math.round(actor.disc.S * 100)} · C
                            {Math.round(actor.disc.C * 100)} ·{" "}
                            <span className="font-semibold text-[var(--ui-accent-vivid)]">
                              {
                                computeInstrumentDiscAlignment(
                                  actor.disc,
                                  instObj,
                                  getStyleRecommendedInstrumentIds(studio.styleId)
                                ).score
                              }
                              % fit
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <span className="font-mono-tabular text-[11px] text-[var(--ui-ink-secondary)]">
                          Stave {idx + 1} · {instObj?.clef === "bass" ? "Bass" : "Treble"}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setInstrumentModalActorId(actor.id);
                            setInstrumentModalOpen(true);
                          }}
                          className="glow-outline-hover inline-flex items-center gap-1 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--ui-ink)]"
                        >
                          <SlidersHorizontal className="h-3 w-3 text-[var(--ui-accent-vivid)]" />
                          <span>DISC &amp; Sample</span>
                        </button>
                      </div>
                    </div>

                    {/* Connected TimbreInstrumentPicker (Instrument + Timbre Preset + Shaping + Tone.js Audition) */}
                    <div className="mt-3 space-y-3">
                      <TimbreInstrumentPicker
                        actorId={actor.id}
                        actorName={actor.name}
                        instrumentId={actor.instrumentId}
                        timbre={actor.timbre}
                        styleId={studio.styleId}
                        onChangeInstrument={(nextInstrumentId) => {
                          studio.setActors((prev) =>
                            applyTimbrePickerSelectionToActors(prev, actor.id, {
                              instrumentId: nextInstrumentId,
                            })
                          );
                        }}
                        onChangeTimbre={(nextTimbre) => {
                          studio.setActors((prev) =>
                            applyTimbrePickerSelectionToActors(prev, actor.id, {
                              timbre: nextTimbre,
                            })
                          );
                        }}
                        onMappingChange={(mapping) => {
                          engineRef.current?.syncActorTimbreMapping(mapping);
                        }}
                        onAudition={(mapping) => {
                          engineRef.current?.auditionMappedInstrument(mapping);
                        }}
                      />

                      <div>
                        <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-accent)]">
                          Individual Cast Voice (All Scenes)
                        </label>
                        <select
                          aria-label={`Spoken voice for ${actor.name}`}
                          value={actor.voiceName}
                          onChange={(e) => {
                            const val = e.target.value as DramaticVoiceName;
                            studio.setActors((prev) =>
                              prev.map((a) =>
                                a.id === actor.id ? { ...a, voiceName: val } : a
                              )
                            );
                          }}
                          className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2 text-xs text-[var(--ui-ink)]"
                        >
                          {DRAMATIC_VOICE_CAST.map((v) => (
                            <option key={v.id} value={v.id}>
                              {formatDramaticVoiceOptionLabel(v)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Per-Character Vocal Soloist Mode & Fach Register */}
                    {(() => {
                      const resolvedVp = resolveActorVocalProfile(
                        actor,
                        idx,
                        studio.singText,
                        studio.vocalStyle
                      );
                      return (
                        <div className="mt-2.5 grid grid-cols-1 gap-3 border-t border-[var(--ui-border)] pt-2.5 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-accent-secondary)]">
                              Vocal Performance Mode
                            </label>
                            <select
                              aria-label={`Vocal performance mode for ${actor.name}`}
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
                                    const defaults =
                                      buildDefaultVocalProfileForMode(
                                        nextMode,
                                        fach
                                      );
                                    return {
                                      ...a,
                                      vocalProfile: defaults,
                                    };
                                  })
                                );
                              }}
                              className="w-full rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-2 text-xs text-[var(--ui-ink)]"
                            >
                              {VOCAL_PERFORMANCE_MODES.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                              Vocal Fach / Register
                            </label>
                            <select
                              aria-label={`Vocal fach for ${actor.name}`}
                              disabled={resolvedVp.mode === "spoken"}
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
                              className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2 text-xs text-[var(--ui-ink)] disabled:bg-[var(--ui-surface-subtle)] disabled:text-[#A8A29E]"
                            >
                              {VOCAL_FACH_LIST.map((f) => (
                                <option key={f.id} value={f.id}>
                                  {f.label} ({f.rangeLabel})
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      );
                    })()}
                    <div className="mt-2.5">
                      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-muted)]">
                        Optional Character Vocal Direction (applies to every line spoken by {actor.name})
                      </label>
                      <input
                        type="text"
                        value={actor.voicePersona ?? ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          studio.setActors((prev) =>
                            prev.map((a, i) =>
                              i === idx ? { ...a, voicePersona: val } : a
                            )
                          );
                        }}
                        placeholder={`e.g., "measured aristocratic baritone, restrained grief" or "urgent whispered warning"`}
                        className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <h2 className="font-display text-2xl font-semibold text-[var(--ui-ink)]">
              Musical Parameters &amp; Sung Libretto Setting
            </h2>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                    Tonal Center
                  </label>
                  <select
                    value={studio.keyRoot}
                    onChange={(e) => studio.setKeyRoot(e.target.value)}
                    className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-2 text-sm text-[var(--ui-ink)]"
                  >
                    {KEY_ROOTS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                    Time Signature
                  </label>
                  <select
                    value={studio.timeSignature}
                    onChange={(e) => studio.setTimeSignature(e.target.value)}
                    className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-2 text-sm text-[var(--ui-ink)]"
                  >
                    {TIME_SIGNATURES.map((ts) => (
                      <option key={ts} value={ts}>
                        {ts}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                    Articulation
                  </label>
                  <select
                    value={studio.articulationOverride ?? score.articulation}
                    onChange={(e) =>
                      studio.setArticulationOverride(
                        e.target.value as Articulation
                      )
                    }
                    className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-2 text-sm text-[var(--ui-ink)]"
                  >
                    <option value="legato">Legato (Sustained)</option>
                    <option value="tenuto">Tenuto (Weighted)</option>
                    <option value="staccato">Staccato (Detached)</option>
                    <option value="marcato">Marcato (Accented)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                    Score Length (Measures)
                  </label>
                  <select
                    value={studio.barCount}
                    onChange={(e) => studio.setBarCount(Number(e.target.value))}
                    className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-2 text-sm text-[var(--ui-ink)]"
                  >
                    <option value={4}>4 Bars (Motif)</option>
                    <option value={8}>8 Bars (Period)</option>
                    <option value={12}>12 Bars (Extended)</option>
                    <option value={16}>16 Bars (Section)</option>
                    <option value={24}>24 Bars (A–B–A&apos;)</option>
                    <option value={32}>32 Bars (Full Scene)</option>
                    <option value={48}>48 Bars (Symphonic)</option>
                    <option value={64}>64 Bars (Full Movement)</option>
                    <option value={96}>96 Bars (Extended Movement)</option>
                    <option value={128}>128 Bars (Concert Suite)</option>
                    <option value={192}>192 Bars (Multi-Section)</option>
                    <option value={256}>256 Bars (Full Symphony)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-4 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-4">
                <div>
                  <label
                    htmlFor="wizard-performance-language"
                    className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]"
                  >
                    Performance Language
                  </label>
                  <select
                    id="wizard-performance-language"
                    value={studio.performanceLanguage}
                    onChange={(e) =>
                      studio.setPerformanceLanguage(
                        e.target.value as PerformanceLanguageId
                      )
                    }
                    className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2 text-xs text-[var(--ui-ink)]"
                  >
                    {PERFORMANCE_LANGUAGES.map((lang) => (
                      <option key={lang.id} value={lang.id}>
                        {lang.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="border-t border-[var(--ui-border)] pt-3">
                  <div className="font-display text-lg font-semibold text-[var(--ui-ink)]">
                    Default Lead Singing (Lyria 3 Vocal Libretto)
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
                    Optional shortcut that defaults the lead actor to singing
                    when rendering with Lyria 3. Individual characters set to a
                    singing Vocal Role on Step 2 already enable singing without
                    toggling this switch.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-1.5 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-1">
                  <button
                    type="button"
                    onClick={() => studio.setSingText(false)}
                    className={`rounded py-2 text-xs font-semibold ${
                      !studio.singText
                        ? "bg-[var(--ui-inverse-bg)] text-[var(--ui-inverse-ink)]"
                        : "text-[var(--ui-ink-secondary)]"
                    }`}
                  >
                    Instrumental Default
                  </button>
                  <button
                    type="button"
                    onClick={() => studio.setSingText(true)}
                    className={`rounded py-2 text-xs font-semibold ${
                      studio.singText
                        ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                        : "text-[var(--ui-ink-secondary)]"
                    }`}
                  >
                    Default Lead Sung
                  </button>
                </div>

                {studio.singText && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                      Default Lead Vocal Style
                    </label>
                    <select
                      value={studio.vocalStyle}
                      onChange={(e) =>
                        studio.setVocalStyle(e.target.value as VocalStyle)
                      }
                      className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2 text-xs text-[var(--ui-ink)]"
                    >
                      {VOCAL_STYLES.map((vs) => (
                        <option key={vs.id} value={vs.id}>
                          {vs.name} — {vs.registerHint}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            {/* Step 4 Header & Inline Scene Selector */}
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--ui-border)] pb-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[var(--ui-ink)]">
                  Production Render &amp; Master Score Exports
                </h2>
                <p className="mt-1 text-xs text-[var(--ui-ink-secondary)]">
                  {score.style.name} · {score.keyRoot} {score.mode} ·{" "}
                  {score.tempo} BPM · {score.timeSignature} · {score.barCount}{" "}
                  bars · {score.staves.length} character staves
                </p>
              </div>

              {studio.scenes.length > 1 && (
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="wizard-scene-select"
                    className="text-xs font-medium text-[var(--ui-ink-secondary)]"
                  >
                    Viewing Scene:
                  </label>
                  <select
                    id="wizard-scene-select"
                    value={studio.activeSceneIndex}
                    onChange={(e) => studio.selectScene(Number(e.target.value))}
                    className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs text-[var(--ui-ink)]"
                  >
                    {suiteMovements.map((mvt) => (
                      <option key={mvt.key} value={mvt.idx}>
                        {mvt.roman}. {mvt.scene.act}, {mvt.scene.sceneNumber} —{" "}
                        {mvt.scene.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Crystal-Clear 3-Step Production Render Control Deck */}
            <div className="space-y-4 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-5">
              {/* Row 1: Scope + Audio Engine */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--ui-border)] pb-4">
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                    1. Select Scope (Scene, Act, or Play)
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-0.5">
                      <button
                        type="button"
                        onClick={() => setRenderScope("active_scene")}
                        className={`whitespace-nowrap rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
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
                          onClick={() => setRenderScope("single_act")}
                          className={`whitespace-nowrap rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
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
                          onClick={() => setRenderScope("entire_play")}
                          className={`whitespace-nowrap rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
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
                        aria-label="Select Act to render"
                        value={effectiveActName}
                        onChange={(e) => setSelectedActOverride(e.target.value)}
                        className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-ink)]"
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
                </div>

                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                      Music Engine
                    </label>
                    <select
                      aria-label="Music engine"
                      value={musicEngineChoice}
                      onChange={(e) =>
                        setMusicEngineChoice(
                          e.target.value as MusicEngineChoice
                        )
                      }
                      disabled={renderMode === "voices_only"}
                      className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-ink)] disabled:opacity-45"
                    >
                      <option value="score_exact">
                        Exact Score Audio (Default · Plays Written Notes)
                      </option>
                      <option value="lyria-3-pro-preview">
                        Lyria 3 Pro (AI Orchestra · Transcribed to Score)
                      </option>
                      <option value="lyria-3-clip-preview">
                        Lyria 3 Clip (AI Orchestra 30s · Transcribed to Score)
                      </option>
                    </select>
                  </div>

                  {renderMode === "music_and_voices" && (
                    <label className="inline-flex cursor-pointer items-center gap-1.5 pb-1.5 text-xs text-[var(--ui-ink-secondary)]">
                      <input
                        type="checkbox"
                        checked={paceVoiceToFullTrack}
                        onChange={(e) =>
                          setPaceVoiceToFullTrack(e.target.checked)
                        }
                        className="accent-[var(--ui-accent)]"
                      />
                      <span>Pace Voices Across Full Music</span>
                    </label>
                  )}
                </div>
              </div>

              {/* Row 2: 3 Unmistakable Output Mode Cards */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                  2. Choose What to Render
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => setRenderMode("music_only")}
                    className={`rounded border p-3.5 text-left transition-colors ${
                      renderMode === "music_only"
                        ? "border-[var(--ui-accent)] bg-[var(--ui-surface)]"
                        : "border-[var(--ui-border)] bg-[var(--ui-surface)]/60 hover:bg-[var(--ui-surface)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-semibold text-[var(--ui-ink)]">
                        Music Only
                      </span>
                      {renderMode === "music_only" && (
                        <Check className="h-4 w-4 shrink-0 text-[var(--ui-accent)]" />
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
                      Recommended: composes and renders the multi-stave orchestral score
                      using your Step 2 character instrument assignments.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRenderMode("music_and_voices")}
                    className={`rounded border p-3.5 text-left transition-colors ${
                      renderMode === "music_and_voices"
                        ? "border-[var(--ui-accent)] bg-[var(--ui-surface)]"
                        : "border-[var(--ui-border)] bg-[var(--ui-surface)]/60 opacity-85 hover:bg-[var(--ui-surface)] hover:opacity-100"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-semibold text-[var(--ui-ink)]">
                        Music + Spoken Voices
                      </span>
                      {renderMode === "music_and_voices" && (
                        <Check className="h-4 w-4 shrink-0 text-[var(--ui-accent)]" />
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
                      Optional: renders the orchestral score alongside character
                      narration in play order.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRenderMode("voices_only")}
                    className={`rounded border p-3.5 text-left transition-colors ${
                      renderMode === "voices_only"
                        ? "border-[var(--ui-accent)] bg-[var(--ui-surface)]"
                        : "border-[var(--ui-border)] bg-[var(--ui-surface)]/60 opacity-75 hover:bg-[var(--ui-surface)] hover:opacity-100"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-semibold text-[var(--ui-ink)]">
                        Voices Only (Optional)
                      </span>
                      {renderMode === "voices_only" && (
                        <Check className="h-4 w-4 shrink-0 text-[var(--ui-accent)]" />
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
                      Secondary narration-only pass in chronological play order
                      without orchestral music.
                    </p>
                  </button>
                </div>
              </div>

              {/* Row 3: Cast Allocation Verification & Single Primary Action */}
              <div className="flex flex-wrap items-start justify-between gap-4 pt-1">
                <div className="min-w-0 flex-1 space-y-2 text-xs text-[var(--ui-ink-secondary)]">
                  <div className="font-semibold text-[var(--ui-ink)]">
                    Allocated Instruments &amp; Voices ({canonicalActors.length})
                  </div>
                  <div className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
                    {canonicalActors.map((a) => {
                      const mapped = resolveInstrumentSynthMapping({
                        actorId: a.id,
                        instrumentId: a.instrumentId,
                        timbre: a.timbre,
                        styleId: studio.styleId,
                      });
                      const timbreBadge =
                        mapped.timbre.preset !== "natural_concert"
                          ? ` [${mapped.timbrePresetSpec.shortLabel}]`
                          : "";
                      return (
                        <div
                          key={a.id}
                          className="flex items-baseline justify-between gap-2 border-b border-[var(--ui-border)]/50 pb-1 text-[11px]"
                        >
                          <span className="truncate font-medium text-[var(--ui-ink)]">
                            {a.name}
                          </span>
                          <span className="truncate font-mono-tabular text-[var(--ui-ink-secondary)]">
                            {mapped.instrumentDef.name}
                            {timbreBadge} · {a.voiceName}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPromptInspector((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ui-accent)] hover:underline"
                  >
                    <span>
                      {showPromptInspector
                        ? "Hide Lyria 3 Orchestration Prompt"
                        : "Verify Allocated Instruments in Lyria 3 Prompt"}
                    </span>
                    {showPromptInspector ? (
                      <ChevronUp className="h-3 w-3" />
                    ) : (
                      <ChevronDown className="h-3 w-3" />
                    )}
                  </button>
                </div>

                {!isRendering ? (
                  <button
                    type="button"
                    onClick={() => void handleRunProductionRender()}
                    className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded bg-[var(--ui-accent)] px-5 py-2.5 text-xs font-semibold text-[var(--ui-accent-ink)] transition-colors hover:bg-[var(--ui-accent-hover)]"
                  >
                    {renderMode === "voices_only" ? (
                      <Mic2 className="h-4 w-4" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    <span>{primaryRenderLabel}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      cancelRenderRef.current = true;
                    }}
                    className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded border border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] px-4 py-2.5 text-xs font-semibold text-[var(--ui-accent)]"
                  >
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Stop Rendering</span>
                  </button>
                )}
              </div>

              {showPromptInspector && (
                <pre className="max-h-44 overflow-y-auto whitespace-pre-wrap rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-3 font-mono text-[11px] leading-relaxed text-[var(--ui-ink-body)]">
                  {compiledPromptPreview}
                </pre>
              )}
            </div>

            {isRendering && suiteProgress && (
              <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-4 py-3">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--ui-ink)]">
                    Rendering in Play Order · {suiteProgress.label}
                  </span>
                  <span className="font-mono-tabular text-[var(--ui-accent)]">
                    Scene {suiteProgress.current} of {suiteProgress.total}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded bg-[var(--ui-surface-subtle)]">
                  <div
                    className="h-full bg-[var(--ui-accent)] transition-all duration-300"
                    style={{
                      width: `${Math.round(
                        ((suiteProgress.current - 0.4) / suiteProgress.total) *
                          100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {renderNotice && (
              <div className="rounded border border-[var(--ui-accent-secondary)]/40 bg-[var(--ui-accent-soft)] px-3.5 py-2.5 text-xs text-[#6B501E]">
                {renderNotice}
              </div>
            )}

            {renderError && (
              <div className="flex items-start gap-2 rounded border border-[var(--ui-accent)]/40 bg-[var(--ui-accent-soft)] px-3.5 py-2.5 text-xs text-[var(--ui-accent)]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{renderError}</span>
              </div>
            )}

            {/* Rendered Orchestral Music Player */}
            {studio.renderedAudio && (
              <div className="space-y-2 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[var(--ui-ink)]">
                    Orchestral Music ·{" "}
                    {studio.activeScene
                      ? `${studio.activeScene.act}, ${studio.activeScene.sceneNumber}: ${studio.activeScene.title}`
                      : studio.title}
                  </span>
                  <span className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                    {studio.renderedAudio.model === "score-exact-wav"
                      ? "Exact Score Audio (1:1 Match)"
                      : `${studio.renderedAudio.model} (Approximate Transcribed Score)`}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <audio
                    ref={audioRef}
                    src={managedMusicUrl}
                    onLoadStart={() => {
                      setAudioPlaying(false);
                      setAudioCurrentTime(0);
                      setAudioDuration(0);
                    }}
                    onPlay={() => {
                      engineRef.current?.pause();
                      setAudioPlaying(true);
                      if (
                        syncVoiceWithMusic &&
                        voiceAudioRef.current &&
                        audioRef.current
                      ) {
                        const desired =
                          audioRef.current.currentTime - voiceOffsetSec;
                        if (desired >= 0) {
                          voiceAudioRef.current.currentTime = desired;
                          void voiceAudioRef.current.play().catch(() => {});
                        }
                      }
                    }}
                    onPause={() => {
                      setAudioPlaying(false);
                      if (syncVoiceWithMusic && voiceAudioRef.current) {
                        voiceAudioRef.current.pause();
                      }
                    }}
                    onTimeUpdate={(e) => {
                      const t = e.currentTarget.currentTime;
                      setAudioCurrentTime(t);
                      const vEl = voiceAudioRef.current;
                      if (
                        !syncVoiceWithMusic ||
                        !vEl ||
                        !studio.voiceAudition
                      )
                        return;
                      const desired = t - voiceOffsetSec;
                      if (desired < 0) {
                        if (!vEl.paused) vEl.pause();
                        return;
                      }
                      if (
                        Number.isFinite(vEl.duration) &&
                        vEl.duration > 0 &&
                        desired >= vEl.duration - 0.05
                      ) {
                        if (!vEl.paused) vEl.pause();
                        e.currentTarget.volume = 0.85;
                        return;
                      }
                      if (Math.abs(vEl.currentTime - desired) > 0.4) {
                        vEl.currentTime = desired;
                      }
                      if (!e.currentTarget.paused && vEl.paused) {
                        void vEl.play().catch(() => {});
                      }
                      e.currentTarget.volume = voiceIsSpeaking ? 0.4 : 0.85;
                    }}
                    onLoadedMetadata={(e) => {
                      setAudioDuration(e.currentTarget.duration || 0);
                      if (pendingAutoPlayRef.current) {
                        pendingAutoPlayRef.current = false;
                        void e.currentTarget.play().catch(() => {});
                      }
                    }}
                    onEnded={() => {
                      setAudioPlaying(false);
                      setAudioCurrentTime(0);
                      if (voiceAudioRef.current) voiceAudioRef.current.pause();
                      const nextMvt = suiteMovements.find(
                        (m) => m.idx > studio.activeSceneIndex && m.track !== null
                      );
                      if (nextMvt) {
                        pendingAutoPlayRef.current = true;
                        studio.selectScene(nextMvt.idx);
                      }
                    }}
                    controls
                    className="h-9 flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!audioRef.current) return;
                      if (audioRef.current.paused) void audioRef.current.play();
                      else audioRef.current.pause();
                    }}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-ink)]"
                  >
                    {audioPlaying ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="h-3.5 w-3.5" />
                    )}
                    <span>{audioPlaying ? "Pause" : "Audition Music"}</span>
                  </button>
                  {isAdmin && user && studio.renderedAudio && (() => {
                    const currentHeroKey = `${studio.activeScene?.id ?? studio.activeSceneIndex}:${studio.renderedAudio.createdAtIso}`;
                    const isPinned = pinnedHeroKey === currentHeroKey;
                    return (
                    <button
                      type="button"
                      data-testid="wizard-set-hero-audio-btn"
                      disabled={pinningHero}
                      onClick={() => {
                        const musicTrack = studio.renderedAudio;
                        if (!musicTrack?.audioDataUrl || !user?.uid) return;
                        setPinningHero(true);
                        setRenderError(null);
                        setRenderNotice(null);
                        const playKey = normalizePlayCacheKey(
                          studio.activeScriptId,
                          studio.title
                        );
                        const sceneId =
                          musicTrack.sceneId ||
                          studio.activeScene?.id ||
                          `scene-${studio.activeSceneIndex}`;
                        const sceneTitle = studio.activeScene
                          ? formatSceneForDisplay(studio.activeScene)
                          : "Act III, Scene 3: The Chapel & The Suspended Blade";
                        const voiceTrack = studio.voiceAudition;
                        const lang =
                          voiceTrack?.language || studio.performanceLanguage;
                        const langName =
                          PERFORMANCE_LANGUAGES.find((l) => l.id === lang)
                            ?.label || lang.toUpperCase();
                        const label = `${studio.title} · ${sceneTitle}`;
                        const subtitle = `${langName} · Lyria 3 Pro Orchestra${
                          voiceTrack?.audioDataUrl ? " & Cast Voices" : ""
                        }`;

                        void (async () => {
                          try {
                            await publishHeroAudioToFirestoreProfile({
                              ownerId: user.uid,
                              playKey,
                              sceneId,
                              title: studio.title,
                              sceneTitle,
                              musicDataUrl: musicTrack.audioDataUrl,
                              musicMimeType: musicTrack.mimeType,
                              model: musicTrack.model,
                              language: lang,
                              voiceDataUrl: voiceTrack?.audioDataUrl ?? null,
                              voiceOffsetSec,
                              isSharedQuickStart: isDefaultPresetKeyOrScene(
                                playKey,
                                sceneId
                              ),
                            });

                            try {
                              const idToken =
                                await auth.currentUser?.getIdToken();
                              if (idToken) {
                                const orchBlob = await (
                                  await fetch(musicTrack.audioDataUrl)
                                ).blob();
                                const formData = new FormData();
                                formData.append(
                                  "orchestra",
                                  orchBlob,
                                  orchBlob.type.includes("wav")
                                    ? "orchestra.wav"
                                    : "orchestra.mp3"
                                );
                                if (voiceTrack?.audioDataUrl) {
                                  const voiceBlob = await (
                                    await fetch(voiceTrack.audioDataUrl)
                                  ).blob();
                                  formData.append(
                                    "voices",
                                    voiceBlob,
                                    voiceBlob.type.includes("mpeg") ||
                                      voiceBlob.type.includes("mp3")
                                      ? "voices.mp3"
                                      : "voices.wav"
                                  );
                                }
                                formData.append(
                                  "voiceOffsetSec",
                                  String(voiceOffsetSec)
                                );
                                formData.append("label", label);
                                formData.append("subtitle", subtitle);

                                await fetch("/api/hero-audio", {
                                  method: "POST",
                                  headers: {
                                    Authorization: `Bearer ${idToken}`,
                                  },
                                  body: formData,
                                });
                              }
                            } catch {
                              // Firestore cloud profile hero is already saved
                            }

                            setPinnedHeroKey(currentHeroKey);
                            setRenderNotice(
                              `Pinned "${sceneTitle}" to the Front Page Hero (plays on every load).`
                            );
                          } catch (err) {
                            setRenderError(
                              err instanceof Error
                                ? err.message
                                : "Could not pin this recording to the Front Page Hero."
                            );
                          } finally {
                            setPinningHero(false);
                          }
                        })();
                      }}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-accent)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-accent)] transition-colors hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] disabled:opacity-50"
                    >
                      {pinningHero ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : isPinned ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <UploadCloud className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {pinningHero
                          ? "Setting Hero…"
                          : isPinned
                          ? "Front Page Hero Set"
                          : "Set as Front Page Hero"}
                      </span>
                    </button>
                    );
                  })()}
                  {isAdmin && user && (
                    <button
                      type="button"
                      data-testid="wizard-publish-quickstart-btn"
                      disabled={publishingQuickStart}
                      onClick={() => {
                        if (!user?.uid) return;
                        setPublishingQuickStart(true);
                        setRenderError(null);
                        setRenderNotice(
                          "Publishing cached default-script MP3s, voices, and scores to all user profiles…"
                        );
                        void (async () => {
                          try {
                            const res =
                              await publishAllCachedDefaultsToQuickStart(
                                user.uid,
                                (status) => setRenderNotice(status)
                              );
                            const total =
                              res.musicPublished +
                              res.voicePublished +
                              res.scoresPublished;
                            setRenderNotice(
                              total > 0
                                ? `Quick-Start updated for all profiles: ${res.musicPublished} music MP3(s), ${res.voicePublished} cast voice track(s), and ${res.scoresPublished} composed score(s) shared. Users' own renders remain private.`
                                : "No cached default-play recordings were found in this browser yet."
                            );
                          } catch (err) {
                            setRenderError(
                              err instanceof Error
                                ? err.message
                                : "Failed to publish default quick-start recordings."
                            );
                          } finally {
                            setPublishingQuickStart(false);
                          }
                        })();
                      }}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-ink-secondary)] transition-colors hover:border-[var(--ui-accent)] hover:text-[var(--ui-ink)] disabled:opacity-50"
                    >
                      {publishingQuickStart ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {publishingQuickStart
                          ? "Sharing Defaults…"
                          : "Share Cached Defaults to All Profiles"}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Multi-Character Voice-Over Player & Chronological Turn Verification */}
            {studio.voiceAudition && (
              <div className="space-y-2.5 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[var(--ui-accent)]">
                    Individual Cast Voices ({studio.voiceAudition.mode}) ·{" "}
                    {studio.voiceAudition.voiceAssignments
                      .map((v) => `${v.speaker}: ${v.voiceName}`)
                      .join(" · ")}
                  </span>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1 text-[11px] text-[var(--ui-ink-secondary)]">
                      <span>Voice Cue +{voiceOffsetSec.toFixed(1)}s</span>
                      <input
                        type="range"
                        min={0}
                        max={8}
                        step={0.5}
                        value={voiceOffsetSec}
                        onChange={(e) =>
                          setVoiceOffsetSec(Number(e.target.value))
                        }
                        className="archival-slider w-16"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setSyncVoiceWithMusic((v) => !v)}
                      className={`whitespace-nowrap rounded border px-2 py-0.5 font-mono-tabular text-[10px] font-semibold ${
                        syncVoiceWithMusic
                          ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                          : "border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-ink-secondary)]"
                      }`}
                    >
                      {syncVoiceWithMusic ? "Sync-Locked" : "Independent"}
                    </button>
                  </div>
                </div>
                <audio
                  ref={voiceAudioRef}
                  src={managedVoiceUrl}
                  onPlay={() => setVoiceIsSpeaking(true)}
                  onPause={() => setVoiceIsSpeaking(false)}
                  onEnded={() => {
                    setVoiceIsSpeaking(false);
                    // In Voices-Only mode, auto-advance to next voiced scene in exact play order!
                    if (!studio.renderedAudio) {
                      const nextVoiceMvt = suiteMovements.find(
                        (m) =>
                          m.idx > studio.activeSceneIndex &&
                          m.voiceTrack !== null
                      );
                      if (nextVoiceMvt) {
                        studio.selectScene(nextVoiceMvt.idx);
                      }
                    }
                  }}
                  onTimeUpdate={(e) =>
                    setVoiceCurrentTime(e.currentTarget.currentTime)
                  }
                  onLoadedMetadata={(e) => {
                    setVoiceDuration(e.currentTarget.duration || 0);
                    if (
                      syncVoiceWithMusic &&
                      audioRef.current &&
                      !audioRef.current.paused
                    ) {
                      const desired =
                        audioRef.current.currentTime - voiceOffsetSec;
                      if (
                        desired >= 0 &&
                        desired < (e.currentTarget.duration || Infinity)
                      ) {
                        e.currentTarget.currentTime = desired;
                        void e.currentTarget.play().catch(() => {});
                      }
                    }
                  }}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const vEl = voiceAudioRef.current;
                      if (!vEl) return;
                      if (vEl.paused) void vEl.play().catch(() => {});
                      else vEl.pause();
                    }}
                    className="inline-flex h-8 w-8 items-center justify-center rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-ink)]"
                    aria-label={
                      voiceIsSpeaking ? "Pause voice-over" : "Play voice-over"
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
                    aria-label="Wizard voice-over timeline"
                    min={0}
                    max={Math.max(
                      0.1,
                      voiceDuration || studio.voiceAudition.durationSec || 1
                    )}
                    step={0.1}
                    value={Math.min(
                      voiceCurrentTime,
                      voiceDuration || studio.voiceAudition.durationSec || 1
                    )}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setVoiceCurrentTime(next);
                      if (voiceAudioRef.current)
                        voiceAudioRef.current.currentTime = next;
                    }}
                    className="archival-slider flex-1"
                  />
                  <span className="font-mono-tabular text-[11px] text-[var(--ui-ink-secondary)]">
                    {formatClock(voiceCurrentTime)} /{" "}
                    {formatClock(
                      voiceDuration || studio.voiceAudition.durationSec || 0
                    )}
                  </span>
                  {studio.renderedAudio && (
                    <button
                      type="button"
                      onClick={() => {
                        setSyncVoiceWithMusic(true);
                        if (audioRef.current) {
                          audioRef.current.currentTime = 0;
                          void audioRef.current.play().catch(() => {});
                        }
                        if (voiceAudioRef.current) {
                          const vEl = voiceAudioRef.current;
                          if (voiceOffsetSec <= 0.05) {
                            vEl.muted = false;
                            vEl.currentTime = 0;
                            void vEl.play().catch(() => {});
                          } else {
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
                        }
                      }}
                      className="inline-flex items-center gap-1 whitespace-nowrap rounded bg-[var(--ui-inverse-bg)] px-3 py-1.5 text-[11px] font-semibold text-[var(--ui-inverse-ink)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)]"
                    >
                      <Play className="h-3 w-3" />
                      <span>Play Synced (Music + Voices)</span>
                    </button>
                  )}
                </div>

                {studio.voiceAudition.orderedTurns &&
                  studio.voiceAudition.orderedTurns.length > 0 && (
                    <div className="space-y-1 border-t border-[var(--ui-border)] pt-2 text-[11px] text-[var(--ui-ink-secondary)]">
                      <div className="font-semibold text-[var(--ui-ink)]">
                        Performed Script Order ({studio.voiceAudition.orderedTurns.length} turns):
                      </div>
                      <ol className="max-h-32 space-y-1 overflow-y-auto pr-1">
                        {studio.voiceAudition.orderedTurns.map((t) => (
                          <li key={`${t.order}-${t.speaker}`}>
                            <span className="font-mono-tabular mr-1 text-[10px] text-[var(--ui-ink-muted)]">
                              {t.order}.
                            </span>
                            <span className="font-semibold text-[var(--ui-ink)]">
                              {t.speaker}
                            </span>{" "}
                            <span className="font-mono-tabular text-[10px] text-[var(--ui-accent)]">
                              ({t.voiceName})
                            </span>
                            : {t.text || t.preview}
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
              </div>
            )}

            {/* Chronological Play Movements Strip */}
            {studio.scenes.length > 1 && (
              <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3.5">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink)]">
                    <ListMusic className="h-3.5 w-3.5 text-[var(--ui-accent)]" />
                    Play Sequence in Order · {renderedSuiteCount}/
                    {studio.scenes.length} Music · {renderedVoiceSuiteCount}/
                    {studio.scenes.length} Voices
                  </span>
                  <span className="text-[11px] text-[var(--ui-ink-muted)]">
                    Select any movement to inspect its live score and audition
                    tracks
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {suiteMovements.map((mvt) => {
                    const isActive = mvt.idx === studio.activeSceneIndex;
                    const isRendered = mvt.track !== null;
                    const hasVoice = mvt.voiceTrack !== null;
                    const statusLabel =
                      isRendered && hasVoice
                        ? "Music + Voices"
                        : isRendered
                        ? "Music Only"
                        : hasVoice
                        ? "Voices Only"
                        : "Pending";
                    return (
                      <button
                        key={mvt.key}
                        type="button"
                        onClick={() => {
                          pendingAutoPlayRef.current = isRendered;
                          studio.selectScene(mvt.idx);
                        }}
                        className={`flex items-center justify-between gap-2 rounded border px-3 py-2 text-left text-xs transition-colors ${
                          isActive
                            ? "border-[var(--ui-accent)] bg-[var(--ui-surface)] text-[var(--ui-ink)]"
                            : "border-[var(--ui-border)] bg-[var(--ui-surface)]/70 text-[var(--ui-ink-secondary)] hover:bg-[var(--ui-surface)]"
                        }`}
                      >
                        <span className="truncate font-medium">
                          <span className="font-mono-tabular mr-1.5 text-[10px] font-semibold text-[var(--ui-accent)]">
                            {mvt.roman}.
                          </span>
                          {mvt.scene.act}, {mvt.scene.sceneNumber} —{" "}
                          {mvt.scene.title}
                        </span>
                        <span
                          className={`shrink-0 font-mono-tabular text-[10px] font-medium ${
                            isRendered || hasVoice
                              ? "text-[#1F6F50]"
                              : "text-[var(--ui-ink-muted)]"
                          }`}
                        >
                          {statusLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Live Updating & Auditionable Multi-Stave Conductor Score */}
            <CollapsibleCard
              title="Conductor Multi-Stave Score (Live Updated)"
              summary={`${score.keyRoot} ${score.mode} · ${score.barCount} bars · ${
                studio.renderedAudio &&
                studio.renderedAudio.model !== "score-exact-wav"
                  ? "Approximate Lyria 3 Transcription"
                  : "Exact 1:1 Score Audio"
              } · ${score.staves
                .map((s) => `${s.actorName}: ${s.instrument.name}`)
                .join(", ")}`}
              icon={<Music className="h-4 w-4" />}
              defaultOpen={true}
              headerActions={
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (audioRef.current && !audioRef.current.paused) {
                        audioRef.current.pause();
                      }
                      if (notationPos.isPlaying) engineRef.current?.pause();
                      else engineRef.current?.play();
                    }}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
                  >
                    {notationPos.isPlaying ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {notationPos.isPlaying ? "Pause Score" : "Play Score"}
                    </span>
                  </button>
                  {(notationPos.isPlaying || audioPlaying) && (
                    <button
                      type="button"
                      onClick={() => {
                        engineRef.current?.stop();
                        if (audioRef.current) {
                          audioRef.current.pause();
                          audioRef.current.currentTime = 0;
                        }
                        setAudioPlaying(false);
                        setAudioCurrentTime(0);
                      }}
                      className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 py-1.5 text-xs text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                    >
                      <Square className="h-3 w-3" />
                      <span>Stop</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setScorePopoutOpen(true)}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded bg-[var(--ui-inverse-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-inverse-ink)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)]"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    <span>Popout Score</span>
                  </button>
                </div>
              }
            >
              {(() => {
                const usingRenderedAudio =
                  audioPlaying && audioDuration > 0 && !notationPos.isPlaying;
                const audioRatio = usingRenderedAudio
                  ? Math.min(0.999, audioCurrentTime / audioDuration)
                  : 0;
                const totalBeats = score.barCount * score.beatsPerMeasure;
                const syncedMeasure = usingRenderedAudio
                  ? Math.min(
                      score.barCount - 1,
                      Math.floor(audioRatio * score.barCount)
                    )
                  : notationPos.currentMeasure;
                const syncedBeat = usingRenderedAudio
                  ? (audioRatio * totalBeats) % score.beatsPerMeasure
                  : notationPos.currentBeat % score.beatsPerMeasure;
                return (
                  <ScoreCanvas
                    score={score}
                    currentMeasure={syncedMeasure}
                    currentBeat={syncedBeat}
                    isPlaying={notationPos.isPlaying || audioPlaying}
                    mutedActorIds={mutedActors}
                    soloActorId={soloActorId}
                    onToggleMute={toggleMuteActor}
                    onToggleSolo={toggleSoloActor}
                    onSeekMeasure={(mIdx) => {
                      if (audioPlaying && audioRef.current && audioDuration > 0) {
                        const targetSec =
                          (mIdx / Math.max(1, score.barCount)) * audioDuration;
                        audioRef.current.currentTime = targetSec;
                        setAudioCurrentTime(targetSec);
                      } else {
                        engineRef.current?.seekToMeasure(mIdx);
                      }
                    }}
                    onAuditionNote={(midi, family, instrumentId, audioMod, timbre) =>
                      engineRef.current?.auditionNote(
                        midi,
                        family,
                        instrumentId,
                        audioMod,
                        timbre,
                        studio.styleId
                      )
                    }
                    engravingTier={studio.engravingTier}
                    zoom={1.1}
                  />
                );
              })()}
            </CollapsibleCard>

            {/* Clear Master Exports Row */}
            <div className="space-y-2 border-t border-[var(--ui-border)] pt-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                Master Audio &amp; Engraving Exports
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {hasAnyCombinedPair && (
                  <button
                    type="button"
                    disabled={isMixingMaster}
                    onClick={() => void handleDownloadCompleteMixWav()}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded bg-[var(--ui-inverse-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--ui-inverse-ink)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] disabled:opacity-60"
                  >
                    {isMixingMaster ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Layers className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {isMixingMaster
                        ? "Mixing Master WAV…"
                        : "Download Combined Music + All Voices (.wav)"}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={
                    renderedSuiteCount === 0 && !studio.renderedAudio
                  }
                  onClick={() => void handleDownloadMusicMaster()}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-2 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-40"
                >
                  <FileAudio className="h-3.5 w-3.5" />
                  <span>
                    {renderedSuiteCount >= 2
                      ? `Download Music Master (${renderedSuiteCount} Scenes)`
                      : "Download Music"}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={
                    renderedVoiceSuiteCount === 0 && !studio.voiceAudition
                  }
                  onClick={handleDownloadVoicesMaster}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-2 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-40"
                >
                  <Mic2 className="h-3.5 w-3.5" />
                  <span>
                    {renderedVoiceSuiteCount >= 2
                      ? `Download All Voices (${renderedVoiceSuiteCount} Scenes .wav)`
                      : "Download Voices (.wav)"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadMidi}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-2 text-xs font-medium text-[var(--ui-ink)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export MIDI (.mid)</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportScoreToPdf(score, "performer", studio.engravingTier)
                  }
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-2 text-xs font-medium text-[var(--ui-ink)]"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Performer PDF (8.5×11)</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportScoreToPdf(score, "conductor", studio.engravingTier)
                  }
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded bg-[var(--ui-accent)] px-3 py-2 text-xs font-semibold text-[var(--ui-accent-ink)]"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Conductor Podium PDF (11×17)</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step Footer Navigation */}
        <div className="mt-6 flex items-center justify-between border-t border-[var(--ui-border)] pt-4">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-1.5 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-2 text-xs font-medium text-[var(--ui-ink)] disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Previous</span>
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(4, s + 1))}
              className="btn-sheen group inline-flex items-center gap-1.5 rounded-[var(--ui-radius-card)] bg-[var(--ui-inverse-bg)] px-4 py-2 text-xs font-semibold text-[var(--ui-inverse-ink)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)]"
            >
              <span>Continue to {STEPS[step].title}</span>
              <ArrowRight className="arrow-glide h-3.5 w-3.5" />
            </button>
          ) : (
            <Link
              href="/studio"
              className="btn-sheen group inline-flex items-center gap-1.5 rounded-[var(--ui-radius-card)] bg-[var(--ui-inverse-bg)] px-4 py-2 text-xs font-semibold text-[var(--ui-inverse-ink)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)]"
            >
              <span>Open Full Conductor Studio</span>
              <ArrowRight className="arrow-glide h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      <ScorePopoutModal
        open={scorePopoutOpen}
        onClose={() => setScorePopoutOpen(false)}
        score={score}
        currentMeasure={notationPos.currentMeasure}
        currentBeat={notationPos.currentBeat % score.beatsPerMeasure}
        isPlaying={notationPos.isPlaying}
        mutedActorIds={mutedActors}
        soloActorId={soloActorId}
        onToggleMute={toggleMuteActor}
        onToggleSolo={toggleSoloActor}
        onTogglePlay={() => {
          if (notationPos.isPlaying) engineRef.current?.pause();
          else engineRef.current?.play();
        }}
        onStop={() => engineRef.current?.stop()}
        onSeekMeasure={(mIdx) => engineRef.current?.seekToMeasure(mIdx)}
        onAuditionNote={(midi, family, instrumentId, audioMod, timbre) =>
          engineRef.current?.auditionNote(
            midi,
            family,
            instrumentId,
            audioMod,
            timbre,
            studio.styleId
          )
        }
        engravingTier={studio.engravingTier}
        onChangeEngravingTier={(tier) => studio.setEngravingTier(tier)}
        barCount={studio.barCount}
        onChangeBarCount={(bars) => studio.setBarCount(bars)}
      />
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
        onAuditionMapping={(mapping) => {
          engineRef.current?.auditionMappedInstrument(mapping);
        }}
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
    </div>
  );
}
