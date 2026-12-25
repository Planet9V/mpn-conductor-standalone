"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { auth, logOut, signInWithGoogle } from "@/lib/firebase";
import {
  ORCHESTRATION_STYLES,
  SCENARIO_PRESETS,
  applyAiComposedMeasures,
  applyGenreEnsembleToActors,
  generateOrchestratedScore,
  getPerformanceLanguageSpec,
  reconcileActorsWithScenes,
  type ActorConfig,
  type AiComposedStavePayload,
  type Articulation,
  type DialecticalInteraction,
  type EngravingTier,
  type GeneratedScore,
  type LyriaModelId,
  type PerformanceLanguageId,
  type PlayScene,
  type PlayStagingContext,
  type PsychometricState,
  type VocalStyle,
} from "@/lib/psychometric-calculus";
import {
  formatSceneForDisplay,
  parseRawPlayText,
  type DialogueCueSheet,
} from "@/lib/play-script-parser";
import {
  clearPlaySessionCache,
  deleteComposedScoreFromCache,
  loadPlaySessionCache,
  normalizePlayCacheKey,
  saveComposedScoreToCache,
  saveMusicRenderToCache,
  saveVoiceRenderToCache,
} from "@/lib/studio-session-cache";
import {
  computeMultiActContinuityChain,
  type CounterfactualImpactSummary,
  type MultiActSceneContinuity,
  type PerturbationEvent,
  type SceneTransitionPolicy,
} from "@/lib/narrative-continuity";
import {
  DEFAULT_PRACTICUM_CONFIG,
  applyPracticumRefinements,
  type ConservatoryAdjudicationReport,
  type MultimodalMasterCritique,
  type PracticumConfig,
} from "@/lib/practicum-musicality";
import {
  deleteStudioSession,
  ensureMembershipForUser,
  getRegistrationStatus,
  listUserStudioSessions,
  makeDefaultWorkspaceSessionId,
  recordAiCreditSpend,
  saveStudioSession,
  upsertUserProfile,
  type MembershipRecord,
  type MultiTakeSnapshot,
  type RegistrationStatusRecord,
  type SavedStudioSession,
} from "@/lib/firestore-service";
import {
  loadPlayAudioFromProfile,
  loadSharedQuickStartForPlay,
  saveRenderedAudioToProfile,
} from "@/lib/firestore-audio-service";
import { isAdminEmail } from "@/lib/saas-plans";
import {
  getAuthRequestHeaders,
  setClientMembershipHeadersMeta,
  type MpnCreditSpendEventDetail,
} from "@/lib/safe-fetch";
import {
  DEFAULT_UI_THEME,
  UI_THEME_STORAGE_KEY,
  getUiThemeDefinition,
  resolveStoredUiTheme,
  type UiThemeDefinition,
  type UiThemeId,
} from "@/lib/ui-theme";

interface UiThemeContextValue {
  uiTheme: UiThemeId;
  themeDef: UiThemeDefinition;
  setUiTheme: (theme: UiThemeId) => void;
}

const UiThemeContext = createContext<UiThemeContextValue | null>(null);

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  authError: string | null;
  membership: MembershipRecord | null;
  membershipLoading: boolean;
  registrationStatus: RegistrationStatusRecord | null;
  isAdmin: boolean;
  refreshMembership: () => Promise<void>;
  signIn: () => Promise<User | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export type CloudSyncStatus = "idle" | "loading" | "saving" | "saved" | "error";

export interface RenderedLyriaTrack {
  audioDataUrl: string;
  mimeType: string;
  model: LyriaModelId | "score-exact-wav";
  lyrics: string;
  compiledPrompt: string;
  singText: boolean;
  vocalStyle: VocalStyle;
  byteLength: number;
  createdAtIso: string;
  sceneId?: string;
  savedTrackId?: string;
  savedAudioUrl?: string;
  savedToServer?: boolean;
}

export interface VoiceAuditionTrack {
  audioDataUrl: string;
  mode: string;
  voiceAssignments: Array<{ speaker: string; voiceName: string }>;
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
  cueSheet?: import("@/lib/play-script-parser").DialogueCueSheet | null;
  sceneId?: string;
  lineCount?: number;
  durationSec?: number;
  speechOnlySec?: number;
  language?: PerformanceLanguageId;
  languageLabel?: string;
}

export interface LoadPlayPayload {
  id?: string | null;
  title: string;
  author: string;
  theme?: string;
  playIntro?: string;
  playSetting?: string;
  scenes?: PlayScene[];
  initialSceneIndex?: number;
  scriptText?: string;
  styleId: string;
  keyRoot: string;
  timeSignature: string;
  singText: boolean;
  vocalStyle: VocalStyle;
  psychometrics: PsychometricState;
  actors: ActorConfig[];
  takes?: MultiTakeSnapshot[];
  transitionMode?: SceneTransitionPolicy;
  entractePauseSec?: number;
  normalizeLoudness?: boolean;
  continuityGamma?: number;
}

export interface CompiledMovementEntry {
  sceneIndex: number;
  sceneId: string;
  act: string;
  sceneNumber: string;
  title: string;
  setting: string;
  score: GeneratedScore;
  continuity: MultiActSceneContinuity;
}

interface StudioContextValue {
  activeScriptId: string | null;
  title: string;
  author: string;
  theme: string;
  playIntro: string;
  playSetting: string;
  scenes: PlayScene[];
  activeSceneIndex: number;
  activeScene: PlayScene | null;
  stagingContext: PlayStagingContext | null;
  scriptText: string;
  styleId: string;
  keyRoot: string;
  timeSignature: string;
  tempoOverride: number | undefined;
  articulationOverride: Articulation | undefined;
  barCount: number;
  singText: boolean;
  vocalStyle: VocalStyle;
  performanceLanguage: PerformanceLanguageId;
  psychometrics: PsychometricState;
  calculusAuthority: number;
  engravingTier: EngravingTier;
  actors: ActorConfig[];
  aiComposedStaves: AiComposedStavePayload[] | null;
  composedStavesByScene: Record<string, AiComposedStavePayload[]>;
  renderedAudio: RenderedLyriaTrack | null;
  renderedSuite: Record<string, RenderedLyriaTrack>;
  voiceAudition: VoiceAuditionTrack | null;
  renderedVoiceSuite: Record<string, VoiceAuditionTrack>;
  cachedSessionCount: number;
  continuityGamma: number;
  transitionMode: SceneTransitionPolicy;
  entractePauseSec: number;
  normalizeLoudness: boolean;
  perturbations: PerturbationEvent[];
  continuityChain: MultiActSceneContinuity[];
  activeContinuity: MultiActSceneContinuity | null;
  counterfactualImpact: CounterfactualImpactSummary;
  takes: MultiTakeSnapshot[];
  activeTakeId: string | null;
  practicumConfig: PracticumConfig;
  lastAdjudication: ConservatoryAdjudicationReport | null;
  lastMasterCritique: MultimodalMasterCritique | null;
  setPracticumConfig: React.Dispatch<React.SetStateAction<PracticumConfig>>;
  resetPracticumConfig: () => void;
  setLastAdjudication: (v: ConservatoryAdjudicationReport | null) => void;
  setLastMasterCritique: (v: MultimodalMasterCritique | null) => void;
  setTitle: (v: string) => void;
  setAuthor: (v: string) => void;
  setTheme: (v: string) => void;
  setPlayIntro: (v: string) => void;
  setPlaySetting: (v: string) => void;
  setScriptText: (v: string) => void;
  setStyleId: (v: string) => void;
  setKeyRoot: (v: string) => void;
  setTimeSignature: (v: string) => void;
  setTempoOverride: (v: number | undefined) => void;
  setArticulationOverride: (v: Articulation | undefined) => void;
  setBarCount: (v: number) => void;
  setSingText: (v: boolean) => void;
  setVocalStyle: (v: VocalStyle) => void;
  setPerformanceLanguage: (v: PerformanceLanguageId) => void;
  setPsychometrics: React.Dispatch<React.SetStateAction<PsychometricState>>;
  setCalculusAuthority: (v: number) => void;
  setEngravingTier: (v: EngravingTier) => void;
  setActors: React.Dispatch<React.SetStateAction<ActorConfig[]>>;
  setAiComposedStaves: (v: AiComposedStavePayload[] | null) => void;
  setComposedStavesForScene: (
    sceneKey: string,
    staves: AiComposedStavePayload[] | null
  ) => void;
  setRenderedAudio: (v: RenderedLyriaTrack | null) => void;
  setSuiteTrackForScene: (sceneKey: string, track: RenderedLyriaTrack) => void;
  clearRenderedSuite: () => void;
  clearLocalSessionCache: () => Promise<void>;
  setVoiceAudition: (v: VoiceAuditionTrack | null) => void;
  setVoiceTrackForScene: (sceneKey: string, track: VoiceAuditionTrack) => void;
  setContinuityGamma: (v: number) => void;
  setTransitionMode: (v: SceneTransitionPolicy) => void;
  setEntractePauseSec: (v: number) => void;
  setNormalizeLoudness: (v: boolean) => void;
  addPerturbation: (
    ev: Omit<PerturbationEvent, "id" | "createdAtIso">
  ) => PerturbationEvent;
  removePerturbation: (id: string) => void;
  clearPerturbations: () => void;
  saveTakeSnapshot: (name: string, note?: string) => MultiTakeSnapshot;
  loadTakeSnapshot: (takeId: string) => void;
  renameTakeSnapshot: (takeId: string, name: string) => void;
  deleteTakeSnapshot: (takeId: string) => void;
  addScene: (partial?: Partial<PlayScene>) => void;
  updateScene: (sceneIndex: number, updater: (prev: PlayScene) => PlayScene) => void;
  updateSceneInteractions: (
    sceneIndex: number,
    interactions: DialecticalInteraction[]
  ) => void;
  deleteScene: (sceneIndex: number) => void;
  duplicateScene: (sceneIndex: number) => void;
  reorderScene: (fromIndex: number, toIndex: number) => void;
  buildAllSceneScores: (
    cueSheetOverrides?: Record<string, DialogueCueSheet | null>
  ) => CompiledMovementEntry[];
  selectScene: (index: number) => void;
  updateActiveSceneStaging: (patch: Partial<PlayScene>) => void;
  applyStyleEnsemble: (targetStyleId?: string) => void;
  previousActorsBeforeGenreSwitch: ActorConfig[] | null;
  lastAutoAppliedGenreName: string | null;
  revertGenreCast: () => void;
  loadPlayIntoStudio: (payload: LoadPlayPayload) => void;
  savedSessions: SavedStudioSession[];
  activeCloudSessionId: string | null;
  activeCloudSessionName: string;
  cloudSyncStatus: CloudSyncStatus;
  lastCloudSavedIso: string | null;
  cloudSyncError: string | null;
  saveCurrentSessionNow: (customName?: string) => Promise<void>;
  saveAsNewSession: (name: string) => Promise<void>;
  loadCloudSession: (sessionId: string) => void;
  deleteCloudSession: (sessionId: string) => Promise<void>;
}

const StudioContext = createContext<StudioContextValue | null>(null);

const initialPreset = SCENARIO_PRESETS[0];
const initialScene = initialPreset.scenes[1] ?? initialPreset.scenes[0];

const UI_THEME_EVENT = "mpn-ui-theme-change";

function subscribeUiTheme(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === UI_THEME_STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(UI_THEME_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(UI_THEME_EVENT, callback);
  };
}

function getClientUiThemeSnapshot(): UiThemeId {
  if (typeof window === "undefined") return DEFAULT_UI_THEME;
  try {
    return resolveStoredUiTheme(window.localStorage.getItem(UI_THEME_STORAGE_KEY));
  } catch {
    return DEFAULT_UI_THEME;
  }
}

function getServerUiThemeSnapshot(): UiThemeId {
  return DEFAULT_UI_THEME;
}

const PERFORMANCE_LANG_STORAGE_KEY = "mpn_performance_language_v1";
const PERFORMANCE_LANG_EVENT = "mpn-performance-language-change";

function subscribePerformanceLanguage(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === PERFORMANCE_LANG_STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(PERFORMANCE_LANG_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(PERFORMANCE_LANG_EVENT, callback);
  };
}

function getClientPerformanceLanguageSnapshot(): PerformanceLanguageId {
  if (typeof window === "undefined") return "en";
  try {
    return getPerformanceLanguageSpec(
      window.localStorage.getItem(PERFORMANCE_LANG_STORAGE_KEY)
    ).id;
  } catch {
    return "en";
  }
}

function getServerPerformanceLanguageSnapshot(): PerformanceLanguageId {
  return "en";
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const uiTheme = useSyncExternalStore(
    subscribeUiTheme,
    getClientUiThemeSnapshot,
    getServerUiThemeSnapshot
  );

  useEffect(() => {
    document.documentElement.dataset.uiTheme = uiTheme;
    document.documentElement.classList.toggle("dark", uiTheme === "obsidian");
  }, [uiTheme]);

  const setUiTheme = useCallback((nextTheme: UiThemeId) => {
    const resolved = resolveStoredUiTheme(nextTheme);
    try {
      window.localStorage.setItem(UI_THEME_STORAGE_KEY, resolved);
    } catch {
      // Ignore storage quota / privacy mode restrictions
    }
    if (typeof document !== "undefined") {
      document.documentElement.dataset.uiTheme = resolved;
      document.documentElement.classList.toggle("dark", resolved === "obsidian");
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(UI_THEME_EVENT));
    }
  }, []);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [membership, setMembership] = useState<MembershipRecord | null>(null);
  const [membershipLoading, setMembershipLoading] = useState(false);
  const [registrationStatus, setRegistrationStatus] =
    useState<RegistrationStatusRecord | null>(null);

  const isAdmin = useMemo(
    () => Boolean(user?.emailVerified && isAdminEmail(user?.email)),
    [user]
  );

  useEffect(() => {
    let cancelled = false;
    void getRegistrationStatus().then((status) => {
      if (!cancelled) setRegistrationStatus(status);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const syncUserMembership = useCallback(async (u: User) => {
    setMembershipLoading(true);
    try {
      const { membership: record, registration } = await ensureMembershipForUser({
        uid: u.uid,
        email: u.email,
        displayName: u.displayName,
      });
      setMembership(record);
      setRegistrationStatus(registration);
      setClientMembershipHeadersMeta({
        tier: record.tier,
        creditsUsed: record.creditsUsedThisMonth,
      });
    } catch (err) {
      console.warn("[Conservatory] Failed syncing membership record:", err);
      setClientMembershipHeadersMeta(null);
    } finally {
      setMembershipLoading(false);
    }
  }, []);

  const refreshMembership = useCallback(async () => {
    const status = await getRegistrationStatus();
    setRegistrationStatus(status);
    if (user) {
      await syncUserMembership(user);
    }
  }, [user, syncUserMembership]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
      if (u) {
        void syncUserMembership(u);
      } else {
        setMembership(null);
        setMembershipLoading(false);
        setClientMembershipHeadersMeta(null);
      }
    });
    return () => unsub();
  }, [syncUserMembership]);

  useEffect(() => {
    if (!user) return;
    const handler = (event: Event) => {
      const custom = event as CustomEvent<MpnCreditSpendEventDetail>;
      const detail = custom.detail;
      if (!detail || !detail.creditCost) return;
      void recordAiCreditSpend(
        user.uid,
        detail.actionKey,
        detail.creditCost,
        detail.endpoint
      ).then((updated) => {
        if (updated) {
          setMembership(updated);
          setClientMembershipHeadersMeta({
            tier: updated.tier,
            creditsUsed: updated.creditsUsedThisMonth,
          });
        }
      });
    };
    window.addEventListener("mpn-credits-updated", handler);
    return () => window.removeEventListener("mpn-credits-updated", handler);
  }, [user]);

  const signIn = useCallback(async (): Promise<User | null> => {
    setAuthError(null);
    try {
      const result = await signInWithGoogle();
      return result.user ?? auth.currentUser ?? null;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Unable to complete Google sign-in.";
      setAuthError(msg);
      return null;
    }
  }, []);

  const signOut = useCallback(async () => {
    setAuthError(null);
    try {
      await logOut();
      setMembership(null);
      setClientMembershipHeadersMeta(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Sign-out failed.";
      setAuthError(msg);
    }
  }, []);

  // Shared Studio State (initialized to Hamlet Act III Scene 1)
  const [activeScriptId, setActiveScriptId] = useState<string | null>(
    initialPreset.id
  );
  const [title, setTitle] = useState(initialPreset.title);
  const [author, setAuthor] = useState(initialPreset.author);
  const [theme, setTheme] = useState(initialPreset.theme);
  const [playIntro, setPlayIntro] = useState(initialPreset.playIntro);
  const [playSetting, setPlaySetting] = useState(initialPreset.playSetting);
  const [scenes, setScenes] = useState<PlayScene[]>(initialPreset.scenes);
  const [activeSceneIndex, setActiveSceneIndex] = useState<number>(
    initialPreset.scenes.length > 1 ? 1 : 0
  );
  const [scriptTextState, setScriptTextState] = useState<string>(
    initialScene ? formatSceneForDisplay(initialScene) : initialPreset.excerpt
  );
  const [styleIdState, setStyleIdState] = useState(
    initialScene?.styleId ?? initialPreset.styleId
  );
  const [keyRootState, setKeyRootState] = useState(
    initialScene?.keyRoot ?? initialPreset.keyRoot
  );
  const [timeSignatureState, setTimeSignatureState] = useState(
    initialScene?.timeSignature ?? initialPreset.timeSignature
  );
  const [tempoOverride, setTempoOverride] = useState<number | undefined>(
    undefined
  );
  const [articulationOverrideState, setArticulationOverrideState] = useState<
    Articulation | undefined
  >(undefined);
  const [barCountState, setBarCountState] = useState(16);
  const [singTextState, setSingTextState] = useState(initialPreset.singText);
  const [vocalStyleState, setVocalStyleState] = useState<VocalStyle>(
    initialPreset.vocalStyle
  );
  const performanceLanguage = useSyncExternalStore(
    subscribePerformanceLanguage,
    getClientPerformanceLanguageSnapshot,
    getServerPerformanceLanguageSnapshot
  );
  const setPerformanceLanguage = useCallback((nextLang: PerformanceLanguageId) => {
    const resolved = getPerformanceLanguageSpec(nextLang).id;
    try {
      window.localStorage.setItem(PERFORMANCE_LANG_STORAGE_KEY, resolved);
    } catch {
      // Ignore storage quota / privacy mode restrictions
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(PERFORMANCE_LANG_EVENT));
    }
  }, []);
  const [psychometrics, setPsychometrics] = useState<PsychometricState>(
    initialScene?.psychometrics ?? initialPreset.psychometrics
  );
  const [calculusAuthorityState, setCalculusAuthorityState] = useState<number>(0.5);
  const [engravingTier, setEngravingTier] = useState<EngravingTier>("symbolic");
  const setCalculusAuthority = useCallback((v: number) => {
    setCalculusAuthorityState(Math.max(0, Math.min(1, Number(v.toFixed(2)))));
  }, []);
  const [actorsState, setActorsState] = useState<ActorConfig[]>(() =>
    reconcileActorsWithScenes(initialPreset.actors, initialPreset.scenes)
  );
  const [composedStavesByScene, setComposedStavesByScene] = useState<
    Record<string, AiComposedStavePayload[]>
  >({});
  const [aiComposedStavesState, setAiComposedStavesState] = useState<
    AiComposedStavePayload[] | null
  >(null);
  const [renderedAudioState, setRenderedAudioState] =
    useState<RenderedLyriaTrack | null>(null);
  const [renderedSuite, setRenderedSuite] = useState<
    Record<string, RenderedLyriaTrack>
  >({});
  const [voiceAuditionState, setVoiceAuditionState] =
    useState<VoiceAuditionTrack | null>(null);
  const [renderedVoiceSuite, setRenderedVoiceSuite] = useState<
    Record<string, VoiceAuditionTrack>
  >({});
  const [continuityGammaState, setContinuityGammaState] = useState<number>(0.72);
  const [transitionMode, setTransitionMode] =
    useState<SceneTransitionPolicy>("entracte_pause");
  const [entractePauseSecState, setEntractePauseSecState] = useState<number>(1.8);
  const [normalizeLoudness, setNormalizeLoudness] = useState<boolean>(true);
  const [perturbations, setPerturbations] = useState<PerturbationEvent[]>([]);
  const [takes, setTakes] = useState<MultiTakeSnapshot[]>([]);
  const [activeTakeId, setActiveTakeId] = useState<string | null>(null);
  const [practicumConfig, setPracticumConfig] = useState<PracticumConfig>(
    DEFAULT_PRACTICUM_CONFIG
  );
  const [lastAdjudication, setLastAdjudication] =
    useState<ConservatoryAdjudicationReport | null>(null);
  const [lastMasterCritique, setLastMasterCritique] =
    useState<MultimodalMasterCritique | null>(null);
  const [previousActorsBeforeGenreSwitch, setPreviousActorsBeforeGenreSwitch] =
    useState<ActorConfig[] | null>(null);
  const [lastAutoAppliedGenreName, setLastAutoAppliedGenreName] =
    useState<string | null>(null);

  const actorsRef = useRef<ActorConfig[]>(actorsState);
  useEffect(() => {
    actorsRef.current = actorsState;
  }, [actorsState]);

  const resetPracticumConfig = useCallback(() => {
    setPracticumConfig(DEFAULT_PRACTICUM_CONFIG);
  }, []);

  const setContinuityGamma = useCallback((v: number) => {
    setContinuityGammaState(
      Number(Math.max(0.5, Math.min(0.85, Number(v) || 0.72)).toFixed(2))
    );
  }, []);

  const setEntractePauseSec = useCallback((v: number) => {
    setEntractePauseSecState(
      Number(Math.max(0.4, Math.min(5.0, Number(v) || 1.8)).toFixed(1))
    );
  }, []);

  const scriptText = scriptTextState;
  const styleId = styleIdState;
  const keyRoot = keyRootState;
  const timeSignature = timeSignatureState;
  const articulationOverride = articulationOverrideState;
  const barCount = barCountState;
  const singText = singTextState;
  const vocalStyle = vocalStyleState;
  const actors = actorsState;

  const activeScene = scenes[activeSceneIndex] ?? null;
  const activeSceneKey = activeScene?.id ?? `scene-${activeSceneIndex}`;
  const playCacheKey = useMemo(
    () => normalizePlayCacheKey(activeScriptId, title),
    [activeScriptId, title]
  );
  const titleSlug = useMemo(
    () => normalizePlayCacheKey(null, title),
    [title]
  );
  const [cacheHydrationNonce, setCacheHydrationNonce] = useState(0);

  // Keep latest activeSceneKey & play keys accessible to async hydration and cloud session sync
  const activeSceneKeyRef = useRef(activeSceneKey);
  const playCacheKeyRef = useRef(playCacheKey);
  const titleSlugRef = useRef(titleSlug);
  useEffect(() => {
    activeSceneKeyRef.current = activeSceneKey;
  }, [activeSceneKey]);
  useEffect(() => {
    playCacheKeyRef.current = playCacheKey;
    titleSlugRef.current = titleSlug;
  }, [playCacheKey, titleSlug]);

  const scenesRef = useRef(scenes);
  const titleRef = useRef(title);
  const performanceLanguageRef = useRef(performanceLanguage);
  useEffect(() => {
    scenesRef.current = scenes;
  }, [scenes]);
  useEffect(() => {
    titleRef.current = title;
  }, [title]);
  useEffect(() => {
    performanceLanguageRef.current = performanceLanguage;
  }, [performanceLanguage]);

  const userUid = user?.uid ?? null;

  // Hydrate composed scores, rendered music, and voice tracks from IndexedDB + server-saved Lyria archive
  useEffect(() => {
    let cancelled = false;
    const fallbackKeys = titleSlug && titleSlug !== playCacheKey ? [titleSlug] : [];

    const blobToDataUrl = (blob: Blob): Promise<string> =>
      new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () =>
          typeof reader.result === "string"
            ? resolve(reader.result)
            : reject(new Error("Failed to read audio blob."));
        reader.onerror = () =>
          reject(reader.error ?? new Error("FileReader error."));
        reader.readAsDataURL(blob);
      });

    void (async () => {
      const snapshot = await loadPlaySessionCache(playCacheKey, fallbackKeys);
      if (cancelled) return;

      if (snapshot.totalEntries > 0) {
        setComposedStavesByScene((prev) => ({
          ...snapshot.composedStavesByScene,
          ...prev,
        }));
        setRenderedSuite((prev) => ({
          ...snapshot.renderedSuite,
          ...prev,
        }));
        setRenderedVoiceSuite((prev) => ({
          ...snapshot.renderedVoiceSuite,
          ...prev,
        }));
        const key = activeSceneKeyRef.current;
        if (snapshot.composedStavesByScene[key]) {
          setAiComposedStavesState(
            (prev) => prev ?? snapshot.composedStavesByScene[key]
          );
        }
        if (snapshot.renderedSuite[key]) {
          setRenderedAudioState((prev) => prev ?? snapshot.renderedSuite[key]);
        }
        if (snapshot.renderedVoiceSuite[key]) {
          setVoiceAuditionState(
            (prev) => prev ?? snapshot.renderedVoiceSuite[key]
          );
        }
      }

      // Persist & restore generated music and cast voices directly inside the signed-in user's Firestore profile
      if (!userUid || cancelled) return;

      const currentScenes = scenesRef.current;
      const currentTitle = titleRef.current;
      const currentLanguage = performanceLanguageRef.current;

      const resolvedMusicScenes = new Set<string>(
        Object.keys(snapshot.renderedSuite)
      );
      const resolvedVoiceScenes = new Set<string>(
        Object.keys(snapshot.renderedVoiceSuite)
      );
      const resolvedScoreScenes = new Set<string>(
        Object.keys(snapshot.composedStavesByScene)
      );

      try {
        const { musicByScene, voiceByScene, cloudScenePairs } =
          await loadPlayAudioFromProfile({
            ownerId: userUid,
            playKeys: [playCacheKey, ...fallbackKeys],
            existingMusicSceneIds: resolvedMusicScenes,
            existingVoiceSceneIds: resolvedVoiceScenes,
          });
        if (cancelled) return;

        const restoredMusicEntries = Object.entries(musicByScene);
        if (restoredMusicEntries.length > 0) {
          setRenderedSuite((prev) => ({ ...musicByScene, ...prev }));
          const activeKey = activeSceneKeyRef.current;
          if (musicByScene[activeKey]) {
            setRenderedAudioState((prev) => prev ?? musicByScene[activeKey]);
          }
          for (const [sceneKey, track] of restoredMusicEntries) {
            resolvedMusicScenes.add(sceneKey);
            void saveMusicRenderToCache(playCacheKey, sceneKey, track);
          }
        }

        const restoredVoiceEntries = Object.entries(voiceByScene);
        if (restoredVoiceEntries.length > 0) {
          setRenderedVoiceSuite((prev) => ({ ...voiceByScene, ...prev }));
          const activeKey = activeSceneKeyRef.current;
          if (voiceByScene[activeKey]) {
            setVoiceAuditionState((prev) => prev ?? voiceByScene[activeKey]);
          }
          for (const [sceneKey, track] of restoredVoiceEntries) {
            resolvedVoiceScenes.add(sceneKey);
            void saveVoiceRenderToCache(playCacheKey, sceneKey, track);
          }
        }

        // Automatically migrate any locally cached recordings into the user's private cloud Firestore profile
        const sceneTitleLookup = new Map<string, string>();
        currentScenes.forEach((sc, idx) => {
          const scKey = sc.id || `scene-${idx}`;
          const formatted = [sc.act, sc.title].filter(Boolean).join(" — ");
          sceneTitleLookup.set(scKey, formatted || sc.title || scKey);
        });

        for (const [sceneKey, track] of Object.entries(snapshot.renderedSuite)) {
          if (cancelled) break;
          if (!track?.audioDataUrl || cloudScenePairs.has(`music::${sceneKey}`)) {
            continue;
          }
          void saveRenderedAudioToProfile({
            ownerId: userUid,
            playKey: playCacheKey,
            sceneId: sceneKey,
            kind: "music",
            audioDataUrl: track.audioDataUrl,
            mimeType: track.mimeType,
            title: currentTitle,
            sceneTitle: sceneTitleLookup.get(sceneKey) || sceneKey,
            model: track.model,
            language: currentLanguage,
            voiceOffsetSec: 0.5,
            isSharedQuickStart: false,
          }).catch(() => {
            // Non-blocking background profile backfill
          });
        }

        for (const [sceneKey, track] of Object.entries(
          snapshot.renderedVoiceSuite
        )) {
          if (cancelled) break;
          if (!track?.audioDataUrl || cloudScenePairs.has(`voice::${sceneKey}`)) {
            continue;
          }
          void saveRenderedAudioToProfile({
            ownerId: userUid,
            playKey: playCacheKey,
            sceneId: sceneKey,
            kind: "voice",
            audioDataUrl: track.audioDataUrl,
            mimeType: "audio/wav",
            title: currentTitle,
            sceneTitle: sceneTitleLookup.get(sceneKey) || sceneKey,
            model: track.mode || "gemini-dramatic-voices",
            language: track.language || currentLanguage,
            voiceOffsetSec: 0.5,
            isSharedQuickStart: false,
          }).catch(() => {
            // Non-blocking background profile backfill
          });
        }
      } catch {
        // Firestore profile audio sync failed; fall through to shared Quick-Start & server archive fallback
      }

      // Hydrate admin-published shared Quick-Start default music, cast voices, and composed scores
      // for the active default play (never overriding any scene the user generated privately)
      if (!cancelled) {
        try {
          const sceneIds = currentScenes.map((sc, idx) => sc.id || `scene-${idx}`);
          const qs = await loadSharedQuickStartForPlay({
            playKeys: [playCacheKey, ...fallbackKeys],
            sceneIds,
            existingMusicSceneIds: resolvedMusicScenes,
            existingVoiceSceneIds: resolvedVoiceScenes,
            existingScoreSceneIds: resolvedScoreScenes,
          });
          if (!cancelled) {
            const qsMusicEntries = Object.entries(qs.musicByScene);
            if (qsMusicEntries.length > 0) {
              setRenderedSuite((prev) => ({ ...qs.musicByScene, ...prev }));
              const activeKey = activeSceneKeyRef.current;
              if (qs.musicByScene[activeKey]) {
                setRenderedAudioState((prev) => prev ?? qs.musicByScene[activeKey]);
              }
              for (const [sceneKey] of qsMusicEntries) {
                resolvedMusicScenes.add(sceneKey);
              }
            }

            const qsVoiceEntries = Object.entries(qs.voiceByScene);
            if (qsVoiceEntries.length > 0) {
              setRenderedVoiceSuite((prev) => ({ ...qs.voiceByScene, ...prev }));
              const activeKey = activeSceneKeyRef.current;
              if (qs.voiceByScene[activeKey]) {
                setVoiceAuditionState((prev) => prev ?? qs.voiceByScene[activeKey]);
              }
              for (const [sceneKey] of qsVoiceEntries) {
                resolvedVoiceScenes.add(sceneKey);
              }
            }

            const qsScoreEntries = Object.entries(qs.scoresByScene);
            if (qsScoreEntries.length > 0) {
              setComposedStavesByScene((prev) => ({ ...qs.scoresByScene, ...prev }));
              const activeKey = activeSceneKeyRef.current;
              if (qs.scoresByScene[activeKey]) {
                setAiComposedStavesState(
                  (prev) => prev ?? qs.scoresByScene[activeKey]
                );
              }
              for (const [sceneKey] of qsScoreEntries) {
                resolvedScoreScenes.add(sceneKey);
              }
            }
          }
        } catch {
          // Shared quick-start hydration is best-effort
        }
      }

      // Also recover server-persisted Lyria 3 masters for the signed-in user if any scene is still missing
      if (cancelled) return;
      try {
        const authHeaders = await getAuthRequestHeaders();
        if (cancelled || !authHeaders.Authorization) return;

        const params = new URLSearchParams({ playKey: playCacheKey });
        if (titleSlug && titleSlug !== playCacheKey) {
          params.set("fallbackPlayKey", titleSlug);
        }
        const listRes = await fetch(`/api/music/saved?${params.toString()}`, {
          headers: authHeaders,
        });
        if (!listRes.ok || cancelled) return;

        const payload = (await listRes.json()) as {
          tracks?: Array<{
            trackId: string;
            sceneId: string;
            mimeType: string;
            model: LyriaModelId;
            lyrics: string;
            compiledPrompt: string;
            byteLength: number;
            createdAtIso: string;
            savedAudioUrl: string;
          }>;
        };
        const serverTracks = Array.isArray(payload.tracks) ? payload.tracks : [];

        for (const rec of serverTracks) {
          if (cancelled) break;
          if (!rec.sceneId || resolvedMusicScenes.has(rec.sceneId)) continue;

          try {
            const audioRes = await fetch(
              `/api/music/saved/${encodeURIComponent(rec.trackId)}`,
              { headers: authHeaders }
            );
            if (!audioRes.ok || cancelled) continue;
            const blob = await audioRes.blob();
            if (blob.size < 256 || cancelled) continue;
            const audioDataUrl = await blobToDataUrl(blob);
            if (cancelled) break;

            const hydratedTrack: RenderedLyriaTrack = {
              audioDataUrl,
              mimeType: rec.mimeType || blob.type || "audio/mpeg",
              model: rec.model || "lyria-3-pro-preview",
              lyrics: rec.lyrics || "",
              compiledPrompt: rec.compiledPrompt || "",
              singText: false,
              vocalStyle: "art_song",
              byteLength: rec.byteLength || blob.size,
              createdAtIso: rec.createdAtIso || new Date().toISOString(),
              sceneId: rec.sceneId,
              savedTrackId: rec.trackId,
              savedAudioUrl: rec.savedAudioUrl,
              savedToServer: true,
            };

            setRenderedSuite((prev) =>
              prev[rec.sceneId] ? prev : { ...prev, [rec.sceneId]: hydratedTrack }
            );
            if (rec.sceneId === activeSceneKeyRef.current) {
              setRenderedAudioState((prev) => prev ?? hydratedTrack);
            }
            void saveMusicRenderToCache(playCacheKey, rec.sceneId, hydratedTrack);
            void saveRenderedAudioToProfile({
              ownerId: userUid,
              playKey: playCacheKey,
              sceneId: rec.sceneId,
              kind: "music",
              audioDataUrl,
              mimeType: hydratedTrack.mimeType,
              title: currentTitle,
              sceneTitle: rec.sceneId,
              model: hydratedTrack.model,
              language: currentLanguage,
              voiceOffsetSec: 0.5,
              isSharedQuickStart: false,
            }).catch(() => {});
          } catch {
            // Skip individual track fetch errors without blocking remaining scenes
          }
        }
      } catch {
        // Server archive recovery is best-effort alongside Firestore profile + local IndexedDB cache
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [playCacheKey, titleSlug, cacheHydrationNonce, userUid]);

  const cachedSessionCount = useMemo(
    () =>
      Object.keys(composedStavesByScene).length +
      Object.keys(renderedSuite).length +
      Object.keys(renderedVoiceSuite).length,
    [composedStavesByScene, renderedSuite, renderedVoiceSuite]
  );

  const setAiComposedStaves = useCallback(
    (staves: AiComposedStavePayload[] | null) => {
      setAiComposedStavesState(staves);
      setComposedStavesByScene((prev) => {
        if (!staves || staves.length === 0) {
          const next = { ...prev };
          delete next[activeSceneKey];
          return next;
        }
        return { ...prev, [activeSceneKey]: staves };
      });
      if (!staves || staves.length === 0) {
        void deleteComposedScoreFromCache(playCacheKey, activeSceneKey);
      } else {
        void saveComposedScoreToCache(playCacheKey, activeSceneKey, staves);
      }
    },
    [activeSceneKey, playCacheKey]
  );

  const setComposedStavesForScene = useCallback(
    (sceneKey: string, staves: AiComposedStavePayload[] | null) => {
      setComposedStavesByScene((prev) => {
        if (!staves || staves.length === 0) {
          const next = { ...prev };
          delete next[sceneKey];
          return next;
        }
        return { ...prev, [sceneKey]: staves };
      });
      if (sceneKey === activeSceneKey) {
        setAiComposedStavesState(staves);
      }
      if (!staves || staves.length === 0) {
        void deleteComposedScoreFromCache(playCacheKey, sceneKey);
      } else {
        void saveComposedScoreToCache(playCacheKey, sceneKey, staves);
      }
    },
    [activeSceneKey, playCacheKey]
  );

  const aiComposedStaves = aiComposedStavesState;

  const setScriptText = useCallback(
    (nextText: string) => {
      setScriptTextState(nextText);
      setAiComposedStaves(null);
      const parsed = parseRawPlayText(nextText);
      const parsedLines = parsed.scenes.flatMap((s) => s.dialogueLines);
      if (parsedLines.length > 0) {
        setScenes((prev) =>
          prev.map((sc, idx) =>
            idx === activeSceneIndex
              ? { ...sc, dialogueLines: parsedLines }
              : sc
          )
        );
      }
    },
    [activeSceneIndex, setAiComposedStaves]
  );

  const setStyleId = useCallback(
    (nextStyle: string) => {
      const styleObj = ORCHESTRATION_STYLES.find((s) => s.id === nextStyle);
      setStyleIdState(nextStyle);
      if (styleObj) {
        setTimeSignatureState(styleObj.defaultTimeSignature);
        setTempoOverride(undefined);
        setArticulationOverrideState(undefined);
        // Auto-apply the genre's native ensemble instruments while snapshotting prior cast for one-click revert
        const currentCast = actorsRef.current;
        if (currentCast.length > 0 && styleObj.recommendedInstruments.length > 0) {
          const { actors: adapted } = applyGenreEnsembleToActors(currentCast, nextStyle);
          const changed = adapted.some(
            (a, i) =>
              a.instrumentId !== currentCast[i]?.instrumentId ||
              a.vocalProfile?.mode !== currentCast[i]?.vocalProfile?.mode
          );
          if (changed) {
            setPreviousActorsBeforeGenreSwitch(currentCast);
            setLastAutoAppliedGenreName(styleObj.name);
            setActorsState(adapted);
          }
        }
        // Align default acoustic hall preset to the selected genre's acoustic room
        setPracticumConfig((prev) => ({
          ...prev,
          hallPreset: styleObj.hallPreset,
        }));
      }
      setAiComposedStaves(null);
      setScenes((prev) =>
        prev.map((sc) => ({
          ...sc,
          styleId: nextStyle,
          timeSignature: styleObj?.defaultTimeSignature ?? sc.timeSignature,
        }))
      );
    },
    [setAiComposedStaves]
  );

  const applyStyleEnsemble = useCallback(
    (targetStyleId?: string) => {
      const resolvedId = targetStyleId ?? styleIdState;
      const currentCast = actorsRef.current;
      const { actors: adapted, appliedStyle } = applyGenreEnsembleToActors(
        currentCast,
        resolvedId
      );
      if (!appliedStyle) return;
      setPreviousActorsBeforeGenreSwitch(currentCast);
      setLastAutoAppliedGenreName(appliedStyle.name);
      setActorsState(adapted);
      setAiComposedStaves(null);
    },
    [styleIdState, setAiComposedStaves]
  );

  const revertGenreCast = useCallback(() => {
    if (!previousActorsBeforeGenreSwitch) return;
    setActorsState(previousActorsBeforeGenreSwitch);
    setPreviousActorsBeforeGenreSwitch(null);
    setLastAutoAppliedGenreName(null);
    setAiComposedStaves(null);
  }, [previousActorsBeforeGenreSwitch, setAiComposedStaves]);

  const setKeyRoot = useCallback(
    (nextKey: string) => {
      setKeyRootState(nextKey);
      setAiComposedStaves(null);
      setScenes((prev) => prev.map((sc) => ({ ...sc, keyRoot: nextKey })));
    },
    [setAiComposedStaves]
  );

  const setTimeSignature = useCallback(
    (nextSig: string) => {
      setTimeSignatureState(nextSig);
      setAiComposedStaves(null);
      setScenes((prev) =>
        prev.map((sc) => ({ ...sc, timeSignature: nextSig }))
      );
    },
    [setAiComposedStaves]
  );

  const setArticulationOverride = useCallback(
    (nextArt: Articulation | undefined) => {
      setArticulationOverrideState(nextArt);
      setAiComposedStaves(null);
    },
    [setAiComposedStaves]
  );

  const setBarCount = useCallback(
    (nextBars: number) => {
      setBarCountState(nextBars);
      setAiComposedStaves(null);
    },
    [setAiComposedStaves]
  );

  const setSingText = useCallback(
    (nextSing: boolean) => {
      setSingTextState(nextSing);
      setAiComposedStaves(null);
    },
    [setAiComposedStaves]
  );

  const setVocalStyle = useCallback(
    (nextVocal: VocalStyle) => {
      setVocalStyleState(nextVocal);
      setAiComposedStaves(null);
    },
    [setAiComposedStaves]
  );

  const setActors: React.Dispatch<React.SetStateAction<ActorConfig[]>> =
    useCallback((updater) => {
      setActorsState(updater);
      setAiComposedStavesState(null);
      setComposedStavesByScene({});
    }, []);

  const resolveSceneTitle = useCallback(
    (sceneKey: string) => {
      const matched = scenes.find(
        (sc, idx) => (sc.id || `scene-${idx}`) === sceneKey
      );
      if (!matched) return activeScene?.title || sceneKey;
      return [matched.act, matched.title].filter(Boolean).join(" — ") || sceneKey;
    },
    [scenes, activeScene]
  );

  const setRenderedAudio = useCallback(
    (track: RenderedLyriaTrack | null) => {
      setRenderedAudioState(track);
      if (track) {
        const key =
          track.sceneId ?? activeScene?.id ?? `scene-${activeSceneIndex}`;
        setRenderedSuite((prev) => ({ ...prev, [key]: track }));
        void saveMusicRenderToCache(playCacheKey, key, track);
        if (user?.uid && track.audioDataUrl) {
          void saveRenderedAudioToProfile({
            ownerId: user.uid,
            playKey: playCacheKey,
            sceneId: key,
            kind: "music",
            audioDataUrl: track.audioDataUrl,
            mimeType: track.mimeType,
            title,
            sceneTitle: resolveSceneTitle(key),
            model: track.model,
            language: performanceLanguage,
            voiceOffsetSec: 0.5,
            isSharedQuickStart: false,
          }).catch(() => {});
        }
      }
    },
    [
      activeScene,
      activeSceneIndex,
      playCacheKey,
      user,
      title,
      resolveSceneTitle,
      performanceLanguage,
    ]
  );

  const setSuiteTrackForScene = useCallback(
    (sceneKey: string, track: RenderedLyriaTrack) => {
      setRenderedSuite((prev) => ({ ...prev, [sceneKey]: track }));
      const currentKey = activeScene?.id ?? `scene-${activeSceneIndex}`;
      if (sceneKey === currentKey) {
        setRenderedAudioState(track);
      }
      void saveMusicRenderToCache(playCacheKey, sceneKey, track);
      if (user?.uid && track.audioDataUrl) {
        void saveRenderedAudioToProfile({
          ownerId: user.uid,
          playKey: playCacheKey,
          sceneId: sceneKey,
          kind: "music",
          audioDataUrl: track.audioDataUrl,
          mimeType: track.mimeType,
          title,
          sceneTitle: resolveSceneTitle(sceneKey),
          model: track.model,
          language: performanceLanguage,
          voiceOffsetSec: 0.5,
          isSharedQuickStart: false,
        }).catch(() => {});
      }
    },
    [
      activeScene,
      activeSceneIndex,
      playCacheKey,
      user,
      title,
      resolveSceneTitle,
      performanceLanguage,
    ]
  );

  const setVoiceAudition = useCallback(
    (track: VoiceAuditionTrack | null) => {
      setVoiceAuditionState(track);
      if (track) {
        const key =
          track.sceneId ?? activeScene?.id ?? `scene-${activeSceneIndex}`;
        setRenderedVoiceSuite((prev) => ({ ...prev, [key]: track }));
        void saveVoiceRenderToCache(playCacheKey, key, track);
        if (user?.uid && track.audioDataUrl) {
          void saveRenderedAudioToProfile({
            ownerId: user.uid,
            playKey: playCacheKey,
            sceneId: key,
            kind: "voice",
            audioDataUrl: track.audioDataUrl,
            mimeType: "audio/wav",
            title,
            sceneTitle: resolveSceneTitle(key),
            model: track.mode || "gemini-dramatic-voices",
            language: track.language || performanceLanguage,
            voiceOffsetSec: 0.5,
            isSharedQuickStart: false,
          }).catch(() => {});
        }
      }
    },
    [
      activeScene,
      activeSceneIndex,
      playCacheKey,
      user,
      title,
      resolveSceneTitle,
      performanceLanguage,
    ]
  );

  const setVoiceTrackForScene = useCallback(
    (sceneKey: string, track: VoiceAuditionTrack) => {
      setRenderedVoiceSuite((prev) => ({ ...prev, [sceneKey]: track }));
      const currentKey = activeScene?.id ?? `scene-${activeSceneIndex}`;
      if (sceneKey === currentKey) {
        setVoiceAuditionState(track);
      }
      void saveVoiceRenderToCache(playCacheKey, sceneKey, track);
      if (user?.uid && track.audioDataUrl) {
        void saveRenderedAudioToProfile({
          ownerId: user.uid,
          playKey: playCacheKey,
          sceneId: sceneKey,
          kind: "voice",
          audioDataUrl: track.audioDataUrl,
          mimeType: "audio/wav",
          title,
          sceneTitle: resolveSceneTitle(sceneKey),
          model: track.mode || "gemini-dramatic-voices",
          language: track.language || performanceLanguage,
          voiceOffsetSec: 0.5,
          isSharedQuickStart: false,
        }).catch(() => {});
      }
    },
    [
      activeScene,
      activeSceneIndex,
      playCacheKey,
      user,
      title,
      resolveSceneTitle,
      performanceLanguage,
    ]
  );

  const clearRenderedSuite = useCallback(() => {
    setRenderedSuite({});
    setRenderedAudioState(null);
    setRenderedVoiceSuite({});
    setVoiceAuditionState(null);
  }, []);

  const clearLocalSessionCache = useCallback(async () => {
    await clearPlaySessionCache(
      playCacheKey,
      titleSlug && titleSlug !== playCacheKey ? [titleSlug] : undefined
    );
    setComposedStavesByScene({});
    setAiComposedStavesState(null);
    setRenderedSuite({});
    setRenderedAudioState(null);
    setRenderedVoiceSuite({});
    setVoiceAuditionState(null);
  }, [playCacheKey, titleSlug]);

  const renderedAudio = renderedAudioState;
  const voiceAudition = voiceAuditionState;

  const stagingContext: PlayStagingContext | null = useMemo(() => {
    if (!activeScene) {
      if (!playIntro && !playSetting) return null;
      return {
        playIntro,
        playSetting,
        sceneLabel: title,
        sceneIntro: "",
        sceneSetting: "",
        stageDirections: [],
        dialogueLines: [],
      };
    }
    return {
      playIntro,
      playSetting,
      sceneLabel: `${activeScene.act}, ${activeScene.sceneNumber} — ${activeScene.title}`,
      sceneIntro: activeScene.intro,
      sceneSetting: activeScene.setting,
      stageDirections: activeScene.stageDirections,
      dialogueLines: activeScene.dialogueLines,
      interactions: activeScene.interactions,
    };
  }, [activeScene, playIntro, playSetting, title]);

  const selectScene = useCallback(
    (index: number) => {
      const target = scenes[index];
      if (!target) return;
      setActiveSceneIndex(index);
      setScriptTextState(formatSceneForDisplay(target));
      if (target.psychometrics) {
        setPsychometrics(target.psychometrics);
      }
      if (target.styleId) setStyleIdState(target.styleId);
      if (target.keyRoot) setKeyRootState(target.keyRoot);
      if (target.timeSignature) setTimeSignatureState(target.timeSignature);
      setTempoOverride(undefined);
      const cachedKey = target.id ?? `scene-${index}`;
      setAiComposedStavesState(composedStavesByScene[cachedKey] ?? null);
      setRenderedAudioState(renderedSuite[cachedKey] ?? null);
      setVoiceAuditionState(renderedVoiceSuite[cachedKey] ?? null);
    },
    [scenes, composedStavesByScene, renderedSuite, renderedVoiceSuite]
  );

  const updateActiveSceneStaging = useCallback(
    (patch: Partial<PlayScene>) => {
      setScenes((prev) =>
        prev.map((sc, idx) =>
          idx === activeSceneIndex ? { ...sc, ...patch } : sc
        )
      );
    },
    [activeSceneIndex]
  );

  const { chain: continuityChain, impact: counterfactualImpact } = useMemo(
    () =>
      computeMultiActContinuityChain({
        scenes,
        basePsychometrics: psychometrics,
        actors: actorsState,
        continuityGamma: continuityGammaState,
        perturbations,
        keyRoot: keyRootState,
      }),
    [
      scenes,
      psychometrics,
      actorsState,
      continuityGammaState,
      perturbations,
      keyRootState,
    ]
  );

  const activeContinuity = continuityChain[activeSceneIndex] ?? null;

  const addPerturbation = useCallback(
    (ev: Omit<PerturbationEvent, "id" | "createdAtIso">): PerturbationEvent => {
      const created: PerturbationEvent = {
        ...ev,
        id: `pert_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        createdAtIso: new Date().toISOString(),
      };
      setPerturbations((prev) => [...prev, created]);
      return created;
    },
    []
  );

  const removePerturbation = useCallback((id: string) => {
    setPerturbations((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const clearPerturbations = useCallback(() => {
    setPerturbations([]);
  }, []);

  const saveTakeSnapshot = useCallback(
    (name: string, note = ""): MultiTakeSnapshot => {
      const snapshot: MultiTakeSnapshot = {
        id: `take_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim() || `Take ${takes.length + 1}`,
        note: note.trim(),
        createdAtIso: new Date().toISOString(),
        calculusAuthority: calculusAuthorityState,
        continuityGamma: continuityGammaState,
        psychometrics: JSON.parse(JSON.stringify(psychometrics)),
        actors: JSON.parse(JSON.stringify(actorsState)),
        scenes: JSON.parse(JSON.stringify(scenes)),
        perturbations: JSON.parse(JSON.stringify(perturbations)),
      };
      setTakes((prev) => [snapshot, ...prev].slice(0, 20));
      setActiveTakeId(snapshot.id);
      return snapshot;
    },
    [
      takes.length,
      calculusAuthorityState,
      continuityGammaState,
      psychometrics,
      actorsState,
      scenes,
      perturbations,
    ]
  );

  const loadTakeSnapshot = useCallback(
    (takeId: string) => {
      const found = takes.find((t) => t.id === takeId);
      if (!found) return;
      setCalculusAuthorityState(found.calculusAuthority);
      setContinuityGammaState(found.continuityGamma);
      setPsychometrics(JSON.parse(JSON.stringify(found.psychometrics)));
      setActorsState(JSON.parse(JSON.stringify(found.actors)));
      if (Array.isArray(found.scenes) && found.scenes.length > 0) {
        setScenes(JSON.parse(JSON.stringify(found.scenes)));
        const safeIdx = Math.min(activeSceneIndex, found.scenes.length - 1);
        setActiveSceneIndex(safeIdx);
        setScriptTextState(formatSceneForDisplay(found.scenes[safeIdx]));
      }
      setPerturbations(JSON.parse(JSON.stringify(found.perturbations ?? [])));
      setActiveTakeId(found.id);
    },
    [takes, activeSceneIndex]
  );

  const renameTakeSnapshot = useCallback((takeId: string, name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setTakes((prev) =>
      prev.map((t) => (t.id === takeId ? { ...t, name: clean.slice(0, 120) } : t))
    );
  }, []);

  const deleteTakeSnapshot = useCallback((takeId: string) => {
    setTakes((prev) => prev.filter((t) => t.id !== takeId));
    setActiveTakeId((prev) => (prev === takeId ? null : prev));
  }, []);

  const addScene = useCallback(
    (partial?: Partial<PlayScene>) => {
      setScenes((prev) => {
        const nextNum = prev.length + 1;
        const lastAct = prev[prev.length - 1]?.act ?? "Act I";
        const leadActor = actorsState[0]?.name ?? "Protagonist";
        const newScene: PlayScene = {
          id: `scene-${Date.now()}-${nextNum}`,
          act: partial?.act ?? lastAct,
          sceneNumber: partial?.sceneNumber ?? `Scene ${nextNum}`,
          title: partial?.title ?? `New Movement ${nextNum}`,
          intro: partial?.intro ?? "",
          setting: partial?.setting ?? playSetting,
          stageDirections: partial?.stageDirections ?? [],
          dialogueLines:
            partial?.dialogueLines && partial.dialogueLines.length > 0
              ? partial.dialogueLines
              : [
                  {
                    id: `ln-${Date.now()}-1`,
                    speaker: leadActor,
                    cueDirection: "measured",
                    text: "The silence gathers before the next turn of speech.",
                  },
                ],
          interactions: partial?.interactions ?? [],
          styleId: partial?.styleId,
          keyRoot: partial?.keyRoot,
          timeSignature: partial?.timeSignature,
          psychometrics: partial?.psychometrics,
        };
        const updated = [...prev, newScene];
        setActiveSceneIndex(updated.length - 1);
        setScriptTextState(formatSceneForDisplay(newScene));
        return updated;
      });
    },
    [actorsState, playSetting]
  );

  const updateScene = useCallback(
    (sceneIndex: number, updater: (prev: PlayScene) => PlayScene) => {
      setScenes((prev) =>
        prev.map((sc, idx) => {
          if (idx !== sceneIndex) return sc;
          const next = updater(sc);
          if (idx === activeSceneIndex) {
            setScriptTextState(formatSceneForDisplay(next));
          }
          return next;
        })
      );
    },
    [activeSceneIndex]
  );

  const updateSceneInteractions = useCallback(
    (sceneIndex: number, interactions: DialecticalInteraction[]) => {
      setScenes((prev) =>
        prev.map((sc, idx) =>
          idx === sceneIndex ? { ...sc, interactions } : sc
        )
      );
    },
    []
  );

  const deleteScene = useCallback(
    (sceneIndex: number) => {
      setScenes((prev) => {
        if (prev.length <= 1) return prev;
        const next = prev.filter((_, idx) => idx !== sceneIndex);
        const targetIdx = Math.max(
          0,
          Math.min(next.length - 1, activeSceneIndex >= sceneIndex ? activeSceneIndex - 1 : activeSceneIndex)
        );
        setActiveSceneIndex(targetIdx);
        if (next[targetIdx]) {
          setScriptTextState(formatSceneForDisplay(next[targetIdx]));
        }
        return next;
      });
    },
    [activeSceneIndex]
  );

  const duplicateScene = useCallback((sceneIndex: number) => {
    setScenes((prev) => {
      const target = prev[sceneIndex];
      if (!target) return prev;
      const cloned: PlayScene = {
        ...JSON.parse(JSON.stringify(target)),
        id: `scene-${Date.now()}-copy`,
        title: `${target.title} (Copy)`,
      };
      const next = [
        ...prev.slice(0, sceneIndex + 1),
        cloned,
        ...prev.slice(sceneIndex + 1),
      ];
      setActiveSceneIndex(sceneIndex + 1);
      setScriptTextState(formatSceneForDisplay(cloned));
      return next;
    });
  }, []);

  const reorderScene = useCallback((fromIndex: number, toIndex: number) => {
    setScenes((prev) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= prev.length ||
        toIndex >= prev.length ||
        fromIndex === toIndex
      ) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      setActiveSceneIndex(toIndex);
      setScriptTextState(formatSceneForDisplay(moved));
      return next;
    });
  }, []);

  const buildAllSceneScores = useCallback(
    (
      cueSheetOverrides?: Record<string, DialogueCueSheet | null>
    ): CompiledMovementEntry[] => {
      return scenes.map((sc, idx) => {
        const cont = continuityChain[idx];
        const scKey = sc.id ?? `scene-${idx}`;
        const sceneCueSheet =
          cueSheetOverrides?.[scKey] ??
          (!singTextState ? renderedVoiceSuite[scKey]?.cueSheet ?? null : null);
        const staging: PlayStagingContext = {
          playIntro,
          playSetting,
          sceneLabel: `${sc.act}, ${sc.sceneNumber} — ${sc.title}`,
          sceneIntro: sc.intro,
          sceneSetting: sc.setting,
          stageDirections: sc.stageDirections,
          dialogueLines: sc.dialogueLines,
          interactions: cont?.effectiveInteractions ?? sc.interactions,
        };
        const base = generateOrchestratedScore({
          title: `${sc.act}, ${sc.sceneNumber}: ${sc.title}`,
          psychometrics:
            cont?.effectivePsychometrics ?? sc.psychometrics ?? psychometrics,
          styleId: sc.styleId ?? styleIdState,
          actors: cont?.effectiveActors ?? actorsState,
          keyRoot: sc.keyRoot ?? keyRootState,
          timeSignature: sc.timeSignature ?? timeSignatureState,
          barCount: barCountState,
          singText: singTextState,
          vocalStyle: vocalStyleState,
          lyricText: formatSceneForDisplay(sc),
          stagingContext: staging,
          sceneIndex: idx,
          totalScenes: scenes.length,
          priorLyapunov: cont?.priorLyapunov,
          calculusAuthority: calculusAuthorityState,
          leitmotifPitchClasses: cont?.leitmotifMap,
          forcedScansionMeasures: cont?.forcedScansionMeasures,
          cueSheet: sceneCueSheet,
        });
        const aiStaves = composedStavesByScene[scKey];
        const composed =
          aiStaves && aiStaves.length > 0
            ? applyAiComposedMeasures(base, aiStaves)
            : base;
        const finalScore = applyPracticumRefinements(composed, practicumConfig);

        return {
          sceneIndex: idx,
          sceneId: scKey,
          act: sc.act || "Act I",
          sceneNumber: sc.sceneNumber || `Scene ${idx + 1}`,
          title: sc.title || `Movement ${idx + 1}`,
          setting: sc.setting || playSetting,
          score: finalScore,
          continuity: cont,
        };
      });
    },
    [
      scenes,
      continuityChain,
      playIntro,
      playSetting,
      psychometrics,
      styleIdState,
      actorsState,
      keyRootState,
      timeSignatureState,
      barCountState,
      singTextState,
      vocalStyleState,
      calculusAuthorityState,
      composedStavesByScene,
      renderedVoiceSuite,
      practicumConfig,
    ]
  );

  const loadPlayIntoStudio = useCallback((payload: LoadPlayPayload) => {
    setActiveScriptId(payload.id ?? null);
    setTitle(payload.title);
    setAuthor(payload.author);
    setTheme(payload.theme ?? "");
    setPlayIntro(payload.playIntro ?? "");
    setPlaySetting(payload.playSetting ?? "");

    const nextScenes = payload.scenes ?? [];
    setScenes(nextScenes);
    const idx = Math.max(
      0,
      Math.min(
        Math.max(0, nextScenes.length - 1),
        payload.initialSceneIndex ?? 0
      )
    );
    setActiveSceneIndex(idx);

    const chosenScene = nextScenes[idx];
    setScriptTextState(
      payload.scriptText ??
        (chosenScene ? formatSceneForDisplay(chosenScene) : "")
    );
    setStyleIdState(chosenScene?.styleId ?? payload.styleId);
    setKeyRootState(chosenScene?.keyRoot ?? payload.keyRoot);
    setTimeSignatureState(chosenScene?.timeSignature ?? payload.timeSignature);
    setTempoOverride(undefined);
    setArticulationOverrideState(undefined);
    setSingTextState(payload.singText);
    setVocalStyleState(payload.vocalStyle);
    setPsychometrics(chosenScene?.psychometrics ?? payload.psychometrics);
    setActorsState(reconcileActorsWithScenes(payload.actors, nextScenes));
    setTakes(payload.takes ?? []);
    setActiveTakeId(null);
    setPerturbations([]);
    if (payload.transitionMode) setTransitionMode(payload.transitionMode);
    if (typeof payload.entractePauseSec === "number") {
      setEntractePauseSecState(payload.entractePauseSec);
    }
    if (typeof payload.normalizeLoudness === "boolean") {
      setNormalizeLoudness(payload.normalizeLoudness);
    }
    if (typeof payload.continuityGamma === "number") {
      setContinuityGammaState(payload.continuityGamma);
    }
    const nextPlayKey = normalizePlayCacheKey(payload.id ?? null, payload.title);
    const nextTitleSlug = normalizePlayCacheKey(null, payload.title);
    const isSamePlay =
      nextPlayKey === playCacheKeyRef.current ||
      nextTitleSlug === titleSlugRef.current;

    if (!isSamePlay) {
      setComposedStavesByScene({});
      setAiComposedStavesState(null);
      setRenderedSuite({});
      setRenderedAudioState(null);
      setRenderedVoiceSuite({});
      setVoiceAuditionState(null);
    }
    setCacheHydrationNonce((n) => n + 1);
  }, []);

  // ============================================================================
  // Automatic Cloud Session Persistence & Multi-Session Recovery (Firestore)
  // ============================================================================
  const [savedSessions, setSavedSessions] = useState<SavedStudioSession[]>([]);
  const [activeCloudSessionId, setActiveCloudSessionId] = useState<string | null>(
    null
  );
  const [activeCloudSessionName, setActiveCloudSessionName] = useState<string>(
    `${initialPreset.title} — Workspace`
  );
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>("idle");
  const [lastCloudSavedIso, setLastCloudSavedIso] = useState<string | null>(null);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);

  const hydratedCloudUidRef = useRef<string | null>(null);
  const isHydratingCloudRef = useRef<boolean>(false);
  const lastSyncedFingerprintRef = useRef<string>("");

  const buildCloudSessionPayload = useCallback(
    (sessionNameOverride?: string, isActiveWorkspace = true) => {
      const resolvedScenes = scenes.length > 0 ? scenes : initialPreset.scenes;
      const resolvedActors =
        actorsState.length > 0 ? actorsState : initialPreset.actors;
      return {
        sessionName: (
          sessionNameOverride ||
          activeCloudSessionName ||
          `${title} — Workspace`
        )
          .trim()
          .slice(0, 160),
        isActiveWorkspace,
        activeScriptId: activeScriptId ?? "",
        title: title || "Untitled Play",
        author: author || "Conservatory Composer",
        theme,
        playIntro,
        playSetting,
        activeSceneIndex: Math.max(
          0,
          Math.min(resolvedScenes.length - 1, activeSceneIndex)
        ),
        scriptText: scriptTextState,
        styleId: styleIdState,
        keyRoot: keyRootState,
        timeSignature: timeSignatureState,
        barCount: barCountState,
        singText: singTextState,
        vocalStyle: vocalStyleState,
        performanceLanguage,
        calculusAuthority: calculusAuthorityState,
        engravingTier,
        continuityGamma: continuityGammaState,
        transitionMode,
        entractePauseSec: entractePauseSecState,
        normalizeLoudness,
        psychometrics,
        actors: resolvedActors,
        scenes: resolvedScenes,
        perturbations,
        takes,
      };
    },
    [
      scenes,
      actorsState,
      activeCloudSessionName,
      title,
      activeScriptId,
      author,
      theme,
      playIntro,
      playSetting,
      activeSceneIndex,
      scriptTextState,
      styleIdState,
      keyRootState,
      timeSignatureState,
      barCountState,
      singTextState,
      vocalStyleState,
      performanceLanguage,
      calculusAuthorityState,
      engravingTier,
      continuityGammaState,
      transitionMode,
      entractePauseSecState,
      normalizeLoudness,
      psychometrics,
      perturbations,
      takes,
    ]
  );

  const sessionFingerprint = useMemo(() => {
    try {
      return JSON.stringify(buildCloudSessionPayload());
    } catch {
      return "";
    }
  }, [buildCloudSessionPayload]);

  const applyCloudSessionToState = useCallback(
    (session: SavedStudioSession) => {
      isHydratingCloudRef.current = true;
      setActiveCloudSessionId(session.id);
      setActiveCloudSessionName(session.sessionName || `${session.title} — Workspace`);
      setLastCloudSavedIso(session.updatedAtIso ?? new Date().toISOString());

      setActiveScriptId(session.activeScriptId || null);
      setTitle(session.title || initialPreset.title);
      setAuthor(session.author || initialPreset.author);
      setTheme(session.theme || "");
      setPlayIntro(session.playIntro || "");
      setPlaySetting(session.playSetting || "");

      const nextScenes =
        session.scenes && session.scenes.length > 0
          ? session.scenes
          : initialPreset.scenes;
      setScenes(nextScenes);
      const nextIdx = Math.max(
        0,
        Math.min(nextScenes.length - 1, session.activeSceneIndex ?? 0)
      );
      setActiveSceneIndex(nextIdx);
      setScriptTextState(
        session.scriptText ||
          (nextScenes[nextIdx] ? formatSceneForDisplay(nextScenes[nextIdx]) : "")
      );
      setStyleIdState(session.styleId || initialPreset.styleId);
      setKeyRootState(session.keyRoot || initialPreset.keyRoot);
      setTimeSignatureState(session.timeSignature || initialPreset.timeSignature);
      setBarCountState(session.barCount || 16);
      setTempoOverride(undefined);
      setArticulationOverrideState(undefined);
      setSingTextState(Boolean(session.singText));
      setVocalStyleState(session.vocalStyle || "art_song");
      setPerformanceLanguage(session.performanceLanguage || "en");
      setCalculusAuthorityState(session.calculusAuthority ?? 0.5);
      setEngravingTier(session.engravingTier || "symbolic");
      setContinuityGammaState(session.continuityGamma ?? 0.72);
      setTransitionMode(session.transitionMode || "entracte_pause");
      setEntractePauseSecState(session.entractePauseSec ?? 1.8);
      setNormalizeLoudness(Boolean(session.normalizeLoudness));
      setPsychometrics(session.psychometrics || initialPreset.psychometrics);
      const nextActors =
        session.actors && session.actors.length > 0
          ? reconcileActorsWithScenes(session.actors, nextScenes)
          : initialPreset.actors;
      setActorsState(nextActors);
      setPerturbations(Array.isArray(session.perturbations) ? session.perturbations : []);
      setTakes(Array.isArray(session.takes) ? session.takes : []);
      setActiveTakeId(null);
      const nextPlayKey = normalizePlayCacheKey(
        session.activeScriptId || null,
        session.title || initialPreset.title
      );
      const nextTitleSlug = normalizePlayCacheKey(
        null,
        session.title || initialPreset.title
      );
      const isSamePlay =
        nextPlayKey === playCacheKeyRef.current ||
        nextTitleSlug === titleSlugRef.current;

      if (!isSamePlay) {
        setComposedStavesByScene({});
        setAiComposedStavesState(null);
        setRenderedSuite({});
        setRenderedAudioState(null);
        setRenderedVoiceSuite({});
        setVoiceAuditionState(null);
      }
      setCacheHydrationNonce((n) => n + 1);

      // Compute matching fingerprint so hydration does not immediately trigger a redundant write
      try {
        lastSyncedFingerprintRef.current = JSON.stringify({
          sessionName: (session.sessionName || `${session.title} — Workspace`)
            .trim()
            .slice(0, 160),
          isActiveWorkspace: true,
          activeScriptId: session.activeScriptId ?? "",
          title: session.title || "Untitled Play",
          author: session.author || "Conservatory Composer",
          theme: session.theme || "",
          playIntro: session.playIntro || "",
          playSetting: session.playSetting || "",
          activeSceneIndex: nextIdx,
          scriptText:
            session.scriptText ||
            (nextScenes[nextIdx] ? formatSceneForDisplay(nextScenes[nextIdx]) : ""),
          styleId: session.styleId || initialPreset.styleId,
          keyRoot: session.keyRoot || initialPreset.keyRoot,
          timeSignature: session.timeSignature || initialPreset.timeSignature,
          barCount: session.barCount || 16,
          singText: Boolean(session.singText),
          vocalStyle: session.vocalStyle || "art_song",
          performanceLanguage: session.performanceLanguage || "en",
          calculusAuthority: session.calculusAuthority ?? 0.5,
          engravingTier: session.engravingTier || "symbolic",
          continuityGamma: session.continuityGamma ?? 0.72,
          transitionMode: session.transitionMode || "entracte_pause",
          entractePauseSec: session.entractePauseSec ?? 1.8,
          normalizeLoudness: Boolean(session.normalizeLoudness),
          psychometrics: session.psychometrics || initialPreset.psychometrics,
          actors: nextActors,
          scenes: nextScenes,
          perturbations: Array.isArray(session.perturbations)
            ? session.perturbations
            : [],
          takes: Array.isArray(session.takes) ? session.takes : [],
        });
      } catch {
        // Ignore serialization failure
      }

      window.setTimeout(() => {
        isHydratingCloudRef.current = false;
      }, 150);
    },
    [setPerformanceLanguage]
  );

  // Hydrate user profile & saved cloud sessions once per signed-in UID
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;

    if (!user) {
      hydratedCloudUidRef.current = null;
      lastSyncedFingerprintRef.current = "";
      void Promise.resolve().then(() => {
        if (cancelled) return;
        setSavedSessions([]);
        setActiveCloudSessionId(null);
        setLastCloudSavedIso(null);
        setCloudSyncStatus("idle");
        setCloudSyncError(null);
      });
      return () => {
        cancelled = true;
      };
    }

    if (hydratedCloudUidRef.current === user.uid) return;

    const hydrate = async () => {
      setCloudSyncStatus("loading");
      setCloudSyncError(null);
      const defaultId = makeDefaultWorkspaceSessionId(user.uid);

      try {
        void upsertUserProfile(user.uid, {
          displayName: user.displayName,
          email: user.email,
          photoUrl: user.photoURL,
          uiTheme,
          performanceLanguage,
          lastActiveSessionId: defaultId,
        }).catch(() => {});

        const sessions = await listUserStudioSessions(user.uid);
        if (cancelled) return;
        setSavedSessions(sessions);

        const primary =
          sessions.find((s) => s.id === defaultId) ??
          sessions.find((s) => s.isActiveWorkspace) ??
          sessions[0];

        if (primary) {
          applyCloudSessionToState(primary);
          setCloudSyncStatus("saved");
        } else {
          setActiveCloudSessionId(defaultId);
          setActiveCloudSessionName(`${title} — Workspace`);
          setCloudSyncStatus("idle");
        }
        hydratedCloudUidRef.current = user.uid;
      } catch (err) {
        if (cancelled) return;
        hydratedCloudUidRef.current = user.uid;
        setActiveCloudSessionId(defaultId);
        setCloudSyncStatus("error");
        setCloudSyncError(
          err instanceof Error && err.message.includes("Quota exceeded")
            ? "Cloud storage daily quota reached; changes stay local until quota resets."
            : "Could not load cloud sessions. You can still compose and retry sync."
        );
      }
    };

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [
    authReady,
    user,
    uiTheme,
    performanceLanguage,
    title,
    applyCloudSessionToState,
  ]);

  const persistSessionToCloud = useCallback(
    async (
      targetId: string | undefined,
      customName?: string,
      isActiveWorkspace = true
    ): Promise<void> => {
      if (!user) return;
      setCloudSyncStatus("saving");
      setCloudSyncError(null);
      const payload = buildCloudSessionPayload(customName, isActiveWorkspace);

      try {
        const knownExists = Boolean(
          targetId && savedSessions.some((s) => s.id === targetId)
        );
        const savedId = await saveStudioSession(
          user.uid,
          payload,
          targetId,
          targetId ? knownExists : false
        );
        const nowIso = new Date().toISOString();
        setActiveCloudSessionId(savedId);
        setActiveCloudSessionName(payload.sessionName);
        setLastCloudSavedIso(nowIso);
        lastSyncedFingerprintRef.current = JSON.stringify({
          ...payload,
          isActiveWorkspace: true,
        });
        setCloudSyncStatus("saved");

        const nextRecord: SavedStudioSession = {
          id: savedId,
          ownerId: user.uid,
          ...payload,
          updatedAtIso: nowIso,
        };
        setSavedSessions((prev) => [
          nextRecord,
          ...prev.filter((item) => item.id !== savedId),
        ]);
      } catch (err) {
        setCloudSyncStatus("error");
        setCloudSyncError(
          err instanceof Error && err.message.includes("Quota exceeded")
            ? "Firestore daily write quota exceeded; resets midnight Pacific."
            : "Cloud sync paused — click Sync Now to retry."
        );
      }
    },
    [user, buildCloudSessionPayload, savedSessions]
  );

  // Debounced automatic cloud save (2.5s) skipping no-op writes for Quota Efficiency
  useEffect(() => {
    if (!authReady || !user) return;
    if (hydratedCloudUidRef.current !== user.uid) return;
    if (isHydratingCloudRef.current) return;
    if (!sessionFingerprint || sessionFingerprint === lastSyncedFingerprintRef.current) {
      return;
    }

    const targetId =
      activeCloudSessionId || makeDefaultWorkspaceSessionId(user.uid);

    const timer = window.setTimeout(() => {
      void persistSessionToCloud(targetId, undefined, true);
    }, 2500);

    return () => window.clearTimeout(timer);
  }, [
    authReady,
    user,
    sessionFingerprint,
    activeCloudSessionId,
    persistSessionToCloud,
  ]);

  const saveCurrentSessionNow = useCallback(
    async (customName?: string) => {
      if (!user) return;
      const targetId =
        activeCloudSessionId || makeDefaultWorkspaceSessionId(user.uid);
      await persistSessionToCloud(targetId, customName, true);
    },
    [user, activeCloudSessionId, persistSessionToCloud]
  );

  const saveAsNewSession = useCallback(
    async (name: string) => {
      if (!user) return;
      const trimmed = name.trim() || `${title} — Snapshot`;
      await persistSessionToCloud(undefined, trimmed, false);
    },
    [user, title, persistSessionToCloud]
  );

  const loadCloudSession = useCallback(
    (sessionId: string) => {
      const found = savedSessions.find((s) => s.id === sessionId);
      if (!found) return;
      applyCloudSessionToState(found);
      setCloudSyncStatus("saved");
    },
    [savedSessions, applyCloudSessionToState]
  );

  const deleteCloudSessionAction = useCallback(
    async (sessionId: string) => {
      if (!user) return;
      try {
        await deleteStudioSession(sessionId);
        setSavedSessions((prev) => {
          const remaining = prev.filter((s) => s.id !== sessionId);
          if (activeCloudSessionId === sessionId) {
            const fallbackId =
              remaining[0]?.id ?? makeDefaultWorkspaceSessionId(user.uid);
            setActiveCloudSessionId(fallbackId);
            if (remaining[0]) {
              setActiveCloudSessionName(remaining[0].sessionName);
            }
          }
          return remaining;
        });
      } catch {
        setCloudSyncError("Could not delete cloud session.");
      }
    },
    [user, activeCloudSessionId]
  );

  const authValue = useMemo<AuthContextValue>(
    () => ({
      user,
      authReady,
      authError,
      membership,
      membershipLoading,
      registrationStatus,
      isAdmin,
      refreshMembership,
      signIn,
      signOut,
    }),
    [
      user,
      authReady,
      authError,
      membership,
      membershipLoading,
      registrationStatus,
      isAdmin,
      refreshMembership,
      signIn,
      signOut,
    ]
  );

  const studioValue = useMemo(
    () => ({
      activeScriptId,
      title,
      author,
      theme,
      playIntro,
      playSetting,
      scenes,
      activeSceneIndex,
      activeScene,
      stagingContext,
      scriptText,
      styleId,
      keyRoot,
      timeSignature,
      tempoOverride,
      articulationOverride,
      barCount,
      singText,
      vocalStyle,
      performanceLanguage,
      psychometrics,
      calculusAuthority: calculusAuthorityState,
      engravingTier,
      actors,
      aiComposedStaves,
      composedStavesByScene,
      renderedAudio,
      renderedSuite,
      voiceAudition,
      renderedVoiceSuite,
      cachedSessionCount,
      continuityGamma: continuityGammaState,
      transitionMode,
      entractePauseSec: entractePauseSecState,
      normalizeLoudness,
      perturbations,
      continuityChain,
      activeContinuity,
      counterfactualImpact,
      takes,
      activeTakeId,
      practicumConfig,
      lastAdjudication,
      lastMasterCritique,
      setPracticumConfig,
      resetPracticumConfig,
      setLastAdjudication,
      setLastMasterCritique,
      setTitle,
      setAuthor,
      setTheme,
      setPlayIntro,
      setPlaySetting,
      setScriptText,
      setStyleId,
      setKeyRoot,
      setTimeSignature,
      setTempoOverride,
      setArticulationOverride,
      setBarCount,
      setSingText,
      setVocalStyle,
      setPerformanceLanguage,
      setPsychometrics,
      setCalculusAuthority,
      setEngravingTier,
      setActors,
      setAiComposedStaves,
      setComposedStavesForScene,
      setRenderedAudio,
      setSuiteTrackForScene,
      clearRenderedSuite,
      clearLocalSessionCache,
      setVoiceAudition,
      setVoiceTrackForScene,
      setContinuityGamma,
      setTransitionMode,
      setEntractePauseSec,
      setNormalizeLoudness,
      addPerturbation,
      removePerturbation,
      clearPerturbations,
      saveTakeSnapshot,
      loadTakeSnapshot,
      renameTakeSnapshot,
      deleteTakeSnapshot,
      addScene,
      updateScene,
      updateSceneInteractions,
      deleteScene,
      duplicateScene,
      reorderScene,
      buildAllSceneScores,
      selectScene,
      updateActiveSceneStaging,
      applyStyleEnsemble,
      previousActorsBeforeGenreSwitch,
      lastAutoAppliedGenreName,
      revertGenreCast,
      loadPlayIntoStudio,
      savedSessions,
      activeCloudSessionId,
      activeCloudSessionName,
      cloudSyncStatus,
      lastCloudSavedIso,
      cloudSyncError,
      saveCurrentSessionNow,
      saveAsNewSession,
      loadCloudSession,
      deleteCloudSession: deleteCloudSessionAction,
    }),
    [
      activeScriptId,
      title,
      author,
      theme,
      playIntro,
      playSetting,
      scenes,
      activeSceneIndex,
      activeScene,
      stagingContext,
      scriptText,
      styleId,
      keyRoot,
      timeSignature,
      tempoOverride,
      articulationOverride,
      barCount,
      singText,
      vocalStyle,
      performanceLanguage,
      psychometrics,
      calculusAuthorityState,
      engravingTier,
      actors,
      aiComposedStaves,
      composedStavesByScene,
      renderedAudio,
      renderedSuite,
      voiceAudition,
      renderedVoiceSuite,
      cachedSessionCount,
      continuityGammaState,
      transitionMode,
      entractePauseSecState,
      normalizeLoudness,
      perturbations,
      continuityChain,
      activeContinuity,
      counterfactualImpact,
      takes,
      activeTakeId,
      practicumConfig,
      lastAdjudication,
      lastMasterCritique,
      resetPracticumConfig,
      setScriptText,
      setStyleId,
      setKeyRoot,
      setTimeSignature,
      setArticulationOverride,
      setBarCount,
      setSingText,
      setVocalStyle,
      setPerformanceLanguage,
      setCalculusAuthority,
      setActors,
      setAiComposedStaves,
      setComposedStavesForScene,
      setRenderedAudio,
      setSuiteTrackForScene,
      clearRenderedSuite,
      clearLocalSessionCache,
      setVoiceAudition,
      setVoiceTrackForScene,
      setContinuityGamma,
      setEntractePauseSec,
      addPerturbation,
      removePerturbation,
      clearPerturbations,
      saveTakeSnapshot,
      loadTakeSnapshot,
      renameTakeSnapshot,
      deleteTakeSnapshot,
      addScene,
      updateScene,
      updateSceneInteractions,
      deleteScene,
      duplicateScene,
      reorderScene,
      buildAllSceneScores,
      selectScene,
      updateActiveSceneStaging,
      applyStyleEnsemble,
      previousActorsBeforeGenreSwitch,
      lastAutoAppliedGenreName,
      revertGenreCast,
      loadPlayIntoStudio,
      savedSessions,
      activeCloudSessionId,
      activeCloudSessionName,
      cloudSyncStatus,
      lastCloudSavedIso,
      cloudSyncError,
      saveCurrentSessionNow,
      saveAsNewSession,
      loadCloudSession,
      deleteCloudSessionAction,
    ]
  );

  const themeValue = useMemo<UiThemeContextValue>(
    () => ({
      uiTheme,
      themeDef: getUiThemeDefinition(uiTheme),
      setUiTheme,
    }),
    [uiTheme, setUiTheme]
  );

  return (
    <UiThemeContext.Provider value={themeValue}>
      <AuthContext.Provider value={authValue}>
        <StudioContext.Provider value={studioValue}>
          {children}
        </StudioContext.Provider>
      </AuthContext.Provider>
    </UiThemeContext.Provider>
  );
}

export function useUiTheme() {
  const ctx = useContext(UiThemeContext);
  if (!ctx) throw new Error("useUiTheme must be used inside AppProviders");
  return ctx;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AppProviders");
  return ctx;
}

export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error("useStudio must be used inside AppProviders");
  return ctx;
}
