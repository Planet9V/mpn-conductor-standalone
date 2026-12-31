import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from "firebase/firestore";
import { auth, db } from "./firebase";
import {
  DEFAULT_FOUNDER_CAP,
  getCurrentBillingPeriodKey,
  getPlanDefinition,
  isAdminEmail,
  type BillingCycle,
  type PlanTier,
} from "./saas-plans";
import type {
  ActorConfig,
  EngravingTier,
  PerformanceLanguageId,
  PlayScene,
  PsychometricState,
  VocalStyle,
} from "./psychometric-calculus";
import type {
  PerturbationEvent,
  SceneTransitionPolicy,
} from "./narrative-continuity";
import type { UiThemeId } from "./ui-theme";
import {
  sanitizeDirectorConfig,
  type CinemaDirectorConfig,
} from "./cinema-director-types";
import { sanitizeActorTimbreConfig } from "./instrument-mapper";

// ============================================================================
// Mandatory Structured Firestore Error Handler (Firebase Integration Spec)
// ============================================================================

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// ============================================================================
// Domain Interfaces
// ============================================================================

export interface AcousticMetrics {
  rmsEnergy: number;
  spectralCentroidHz: number;
  zeroCrossingRate: number;
  speechCadence: number;
}

export interface MultiTakeSnapshot {
  id: string;
  name: string;
  note?: string;
  createdAtIso: string;
  calculusAuthority: number;
  continuityGamma: number;
  psychometrics: PsychometricState;
  actors: ActorConfig[];
  scenes: PlayScene[];
  perturbations: PerturbationEvent[];
}

export interface UserProfileRecord {
  ownerId: string;
  displayName: string;
  email: string;
  photoUrl: string;
  uiTheme: UiThemeId;
  performanceLanguage: PerformanceLanguageId;
  lastActiveSessionId: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface SavedStudioSession {
  id: string;
  ownerId: string;
  sessionName: string;
  isActiveWorkspace: boolean;
  activeScriptId: string;
  title: string;
  author: string;
  theme: string;
  playIntro: string;
  playSetting: string;
  activeSceneIndex: number;
  scriptText: string;
  styleId: string;
  keyRoot: string;
  timeSignature: string;
  barCount: number;
  singText: boolean;
  vocalStyle: VocalStyle;
  performanceLanguage: PerformanceLanguageId;
  calculusAuthority: number;
  engravingTier: EngravingTier;
  continuityGamma: number;
  transitionMode: SceneTransitionPolicy;
  entractePauseSec: number;
  normalizeLoudness: boolean;
  psychometrics: PsychometricState;
  actors: ActorConfig[];
  scenes: PlayScene[];
  perturbations: PerturbationEvent[];
  takes: MultiTakeSnapshot[];
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface SavedPlayScript {
  id: string;
  ownerId: string;
  title: string;
  author: string;
  theme: string;
  playIntro: string;
  playSetting: string;
  sourceText: string;
  scenes: PlayScene[];
  styleId: string;
  keyRoot: string;
  timeSignature: string;
  singText: boolean;
  vocalStyle: VocalStyle;
  psychometrics: PsychometricState;
  actors: ActorConfig[];
  takes?: MultiTakeSnapshot[];
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface ProgramSceneItem {
  id: string;
  sourcePlayId: string;
  sourcePlayTitle: string;
  sourceAuthor: string;
  act: string;
  sceneNumber: string;
  title: string;
  scene: PlayScene;
  styleId: string;
  keyRoot: string;
  timeSignature: string;
  singText: boolean;
  vocalStyle: VocalStyle;
  psychometrics: PsychometricState;
  actors: ActorConfig[];
}

export interface ModularConcertProgram {
  id: string;
  ownerId: string;
  title: string;
  subtitle: string;
  transitionMode: SceneTransitionPolicy;
  entractePauseSec: number;
  normalizeLoudness: boolean;
  continuityGamma: number;
  items: ProgramSceneItem[];
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface SavedVoiceAnalysis {
  id: string;
  ownerId: string;
  label: string;
  transcript: string;
  rationale: string;
  durationSeconds: number;
  acousticMetrics: AcousticMetrics;
  psychometrics: PsychometricState;
  createdAtIso?: string;
}

// ============================================================================
// Validation & Sanitization Helpers (Synchronized with firebase-blueprint.json)
// ============================================================================

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const VALID_UI_THEMES: UiThemeId[] = ["cupertino", "obsidian", "monolith"];
const VALID_PERF_LANGS: PerformanceLanguageId[] = ["en", "nl", "de", "fr", "it", "es"];
const VALID_ENGRAVING_TIERS: EngravingTier[] = ["concert", "symbolic", "full"];
const VALID_TRANSITION_MODES: SceneTransitionPolicy[] = [
  "entracte_pause",
  "crossfade_attacca",
  "pivot_bridge",
];

function clamp(value: unknown, min: number, max: number, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

export function sanitizePsychometricsForFirestore(
  p: PsychometricState
): PsychometricState {
  return {
    trauma: clamp(p?.trauma, 0, 1, 0.45),
    entropy: clamp(p?.entropy, 0, 1, 0.45),
    stability: clamp(p?.stability, 0, 1, 0.55),
    rsi: {
      real: clamp(p?.rsi?.real, 0, 1, 0.34),
      symbolic: clamp(p?.rsi?.symbolic, 0, 1, 0.33),
      imaginary: clamp(p?.rsi?.imaginary, 0, 1, 0.33),
    },
    disc: {
      D: clamp(p?.disc?.D, 0, 1, 0.5),
      I: clamp(p?.disc?.I, 0, 1, 0.5),
      S: clamp(p?.disc?.S, 0, 1, 0.5),
      C: clamp(p?.disc?.C, 0, 1, 0.5),
    },
  };
}

export function serializeActorsForFirestore(actors: ActorConfig[]): ActorConfig[] {
  return (actors || []).slice(0, 32).map((a, idx) => {
    const base: ActorConfig = {
      id: (a.id || `actor-${idx + 1}`).slice(0, 80),
      name: (a.name || `Voice ${idx + 1}`).trim().slice(0, 100),
      role: (a.role || "Dramatic Voice").trim().slice(0, 120),
      disc: {
        D: clamp(a.disc?.D, 0, 1, 0.5),
        I: clamp(a.disc?.I, 0, 1, 0.5),
        S: clamp(a.disc?.S, 0, 1, 0.5),
        C: clamp(a.disc?.C, 0, 1, 0.5),
      },
      instrumentId: a.instrumentId || "violin",
    };

    if (a.voiceName) base.voiceName = a.voiceName;
    if (a.voicePersona) base.voicePersona = a.voicePersona.trim().slice(0, 240);
    if (a.discourse) base.discourse = a.discourse;

    if (a.ocean) {
      base.ocean = {
        O: clamp(a.ocean.O, 0, 1, 0.5),
        C: clamp(a.ocean.C, 0, 1, 0.5),
        E: clamp(a.ocean.E, 0, 1, 0.5),
        A: clamp(a.ocean.A, 0, 1, 0.5),
        N: clamp(a.ocean.N, 0, 1, 0.5),
      };
    }

    if (a.darkTriad) {
      base.darkTriad = {
        machiavellianism: clamp(a.darkTriad.machiavellianism, 0, 1, 0.2),
        narcissism: clamp(a.darkTriad.narcissism, 0, 1, 0.2),
        psychopathy: clamp(a.darkTriad.psychopathy, 0, 1, 0.2),
      };
    }

    if (a.biases) {
      base.biases = {
        confirmation: clamp(a.biases.confirmation, 0, 1, 0.3),
        anchoring: clamp(a.biases.anchoring, 0, 1, 0.3),
        scarcity: clamp(a.biases.scarcity, 0, 1, 0.3),
        sunkCost: clamp(a.biases.sunkCost, 0, 1, 0.3),
        authority: clamp(a.biases.authority, 0, 1, 0.3),
        affectHeuristic: clamp(a.biases.affectHeuristic, 0, 1, 0.3),
        optimism: clamp(a.biases.optimism, 0, 1, 0.3),
      };
    }

    if (a.vocalProfile) {
      base.vocalProfile = {
        mode: a.vocalProfile.mode,
        fach: a.vocalProfile.fach,
        tuningCents: clamp(a.vocalProfile.tuningCents, -50, 50, 0),
        vibratoDepth: clamp(a.vocalProfile.vibratoDepth, 0, 1, 0.35),
        vibratoRateHz: clamp(a.vocalProfile.vibratoRateHz, 3.0, 8.2, 5.4),
        timbreBrightness: clamp(a.vocalProfile.timbreBrightness, 0, 1, 0.5),
        breathiness: clamp(a.vocalProfile.breathiness, 0, 1, 0.2),
        projectionGain: clamp(a.vocalProfile.projectionGain, 0.4, 1.5, 1.0),
        psychometricCoupling: clamp(a.vocalProfile.psychometricCoupling, 0, 1, 0.65),
      };
    }

    if (a.timbre) {
      base.timbre = sanitizeActorTimbreConfig(a.timbre);
    }

    return stripUndefinedDeep(base);
  });
}

function serializeScenesForFirestore(scenes: PlayScene[]): PlayScene[] {
  return (scenes || []).slice(0, 150).map((s, idx) =>
    stripUndefinedDeep({
      ...s,
      id: (s.id || `scene-${idx + 1}`).slice(0, 80),
      act: (s.act || "Act I").slice(0, 60),
      sceneNumber: (s.sceneNumber || `Scene ${idx + 1}`).slice(0, 60),
      title: (s.title || `Scene ${idx + 1}`).slice(0, 160),
      psychometrics: s.psychometrics
        ? sanitizePsychometricsForFirestore(s.psychometrics)
        : undefined,
    })
  );
}

function serializePerturbationsForFirestore(
  perturbations: PerturbationEvent[] | undefined
): PerturbationEvent[] {
  return (perturbations || []).slice(0, 120).map((p, pIdx) => ({
    id: (p.id || `pert-${pIdx + 1}`).slice(0, 80),
    sceneIndex: Math.round(clamp(p.sceneIndex, 0, 199, 0)),
    measureIndex: Math.round(clamp(p.measureIndex, 0, 255, 0)),
    kind: p.kind,
    label: (p.label || "Perturbation").trim().slice(0, 140),
    magnitude: clamp(p.magnitude, 0, 1, 0.5),
    createdAtIso: p.createdAtIso || new Date().toISOString(),
    ...(p.actorId ? { actorId: p.actorId.slice(0, 80) } : {}),
  }));
}

export function serializeTakesForFirestore(
  takes: MultiTakeSnapshot[] | undefined
): MultiTakeSnapshot[] {
  if (!Array.isArray(takes)) return [];
  return takes.slice(0, 40).map((t, idx) =>
    stripUndefinedDeep({
      id: (t.id || `take-${idx + 1}`).slice(0, 80),
      name: (t.name || `Take ${idx + 1}`).trim().slice(0, 140),
      note: t.note ? t.note.trim().slice(0, 400) : "",
      createdAtIso: t.createdAtIso || new Date().toISOString(),
      calculusAuthority: clamp(t.calculusAuthority, 0, 1, 0.5),
      continuityGamma: clamp(t.continuityGamma, 0.5, 0.85, 0.72),
      psychometrics: sanitizePsychometricsForFirestore(t.psychometrics),
      actors: serializeActorsForFirestore(t.actors),
      scenes: serializeScenesForFirestore(t.scenes),
      perturbations: serializePerturbationsForFirestore(t.perturbations),
    })
  );
}

export function serializeProgramItemsForFirestore(
  items: ProgramSceneItem[]
): ProgramSceneItem[] {
  return (items || []).slice(0, 150).map((item, idx) =>
    stripUndefinedDeep({
      id: (item.id || `item-${idx + 1}`).slice(0, 80),
      sourcePlayId: (item.sourcePlayId || "play").slice(0, 100),
      sourcePlayTitle: (item.sourcePlayTitle || "Untitled Play").trim().slice(0, 160),
      sourceAuthor: (item.sourceAuthor || "Unknown").trim().slice(0, 120),
      act: (item.act || "Act I").trim().slice(0, 60),
      sceneNumber: (item.sceneNumber || `Scene ${idx + 1}`).trim().slice(0, 60),
      title: (item.title || `Movement ${idx + 1}`).trim().slice(0, 160),
      scene: serializeScenesForFirestore([item.scene])[0],
      styleId: (item.styleId || "full_orchestra").slice(0, 80),
      keyRoot: (item.keyRoot || "D").slice(0, 8),
      timeSignature: (item.timeSignature || "4/4").slice(0, 8),
      singText: Boolean(item.singText),
      vocalStyle: item.vocalStyle || "art_song",
      psychometrics: sanitizePsychometricsForFirestore(item.psychometrics),
      actors: serializeActorsForFirestore(item.actors),
    })
  );
}

function tsToIso(val: unknown): string | undefined {
  if (!val) return undefined;
  if (typeof val === "string") return val;
  const maybeTs = val as Timestamp;
  if (typeof maybeTs.toDate === "function") {
    return maybeTs.toDate().toISOString();
  }
  return undefined;
}

function makeDocId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function makeDefaultWorkspaceSessionId(uid: string): string {
  const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 96) || "member";
  return `workspace_${safeUid}`;
}

// ============================================================================
// Private User Profiles (/users/{userId})
// ============================================================================

export async function getUserProfile(
  uid: string
): Promise<UserProfileRecord | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      ownerId: String(data.ownerId ?? uid),
      displayName: String(data.displayName ?? "Conservatory Composer"),
      email: String(data.email ?? ""),
      photoUrl: String(data.photoUrl ?? ""),
      uiTheme: VALID_UI_THEMES.includes(data.uiTheme as UiThemeId)
        ? (data.uiTheme as UiThemeId)
        : "cupertino",
      performanceLanguage: VALID_PERF_LANGS.includes(
        data.performanceLanguage as PerformanceLanguageId
      )
        ? (data.performanceLanguage as PerformanceLanguageId)
        : "en",
      lastActiveSessionId: String(data.lastActiveSessionId ?? ""),
      createdAtIso: tsToIso(data.createdAt),
      updatedAtIso: tsToIso(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertUserProfile(
  uid: string,
  input: {
    displayName?: string | null;
    email?: string | null;
    photoUrl?: string | null;
    uiTheme?: UiThemeId;
    performanceLanguage?: PerformanceLanguageId;
    lastActiveSessionId?: string;
  }
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, "users", uid);
  const uiTheme: UiThemeId =
    input.uiTheme && VALID_UI_THEMES.includes(input.uiTheme)
      ? input.uiTheme
      : "cupertino";
  const performanceLanguage: PerformanceLanguageId =
    input.performanceLanguage &&
    VALID_PERF_LANGS.includes(input.performanceLanguage)
      ? input.performanceLanguage
      : "en";

  const sanitized = {
    ownerId: uid,
    displayName: (input.displayName || "Conservatory Composer")
      .trim()
      .slice(0, 140),
    email: (input.email || "").trim().slice(0, 254),
    photoUrl: (input.photoUrl || "").trim().slice(0, 1000),
    uiTheme,
    performanceLanguage,
    lastActiveSessionId: (input.lastActiveSessionId || "").slice(0, 128),
  };

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ============================================================================
// Saved Conservatory Studio Sessions (/studioSessions/{sessionId})
// ============================================================================

export async function listUserStudioSessions(
  uid: string
): Promise<SavedStudioSession[]> {
  const path = "studioSessions";
  try {
    const q = query(
      collection(db, path),
      where("ownerId", "==", uid),
      limit(25)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? uid),
        sessionName: String(data.sessionName ?? "Untitled Session"),
        isActiveWorkspace: Boolean(data.isActiveWorkspace),
        activeScriptId: String(data.activeScriptId ?? ""),
        title: String(data.title ?? "Untitled Play"),
        author: String(data.author ?? "Unknown"),
        theme: String(data.theme ?? ""),
        playIntro: String(data.playIntro ?? ""),
        playSetting: String(data.playSetting ?? ""),
        activeSceneIndex: Math.round(clamp(data.activeSceneIndex, 0, 199, 0)),
        scriptText: String(data.scriptText ?? ""),
        styleId: String(data.styleId ?? "chamber_drama"),
        keyRoot: String(data.keyRoot ?? "D"),
        timeSignature: String(data.timeSignature ?? "4/4"),
        barCount: Math.round(clamp(data.barCount, 4, 256, 16)),
        singText: Boolean(data.singText),
        vocalStyle: (data.vocalStyle as VocalStyle) ?? "art_song",
        performanceLanguage: VALID_PERF_LANGS.includes(
          data.performanceLanguage as PerformanceLanguageId
        )
          ? (data.performanceLanguage as PerformanceLanguageId)
          : "en",
        calculusAuthority: clamp(data.calculusAuthority, 0, 1, 0.5),
        engravingTier: VALID_ENGRAVING_TIERS.includes(
          data.engravingTier as EngravingTier
        )
          ? (data.engravingTier as EngravingTier)
          : "symbolic",
        continuityGamma: clamp(data.continuityGamma, 0.5, 0.85, 0.72),
        transitionMode: VALID_TRANSITION_MODES.includes(
          data.transitionMode as SceneTransitionPolicy
        )
          ? (data.transitionMode as SceneTransitionPolicy)
          : "entracte_pause",
        entractePauseSec: clamp(data.entractePauseSec, 0.4, 5.0, 1.8),
        normalizeLoudness: Boolean(data.normalizeLoudness),
        psychometrics: sanitizePsychometricsForFirestore(
          data.psychometrics as PsychometricState
        ),
        actors: Array.isArray(data.actors) ? (data.actors as ActorConfig[]) : [],
        scenes: Array.isArray(data.scenes) ? (data.scenes as PlayScene[]) : [],
        perturbations: Array.isArray(data.perturbations)
          ? (data.perturbations as PerturbationEvent[])
          : [],
        takes: Array.isArray(data.takes)
          ? (data.takes as MultiTakeSnapshot[])
          : [],
        createdAtIso: tsToIso(data.createdAt),
        updatedAtIso: tsToIso(data.updatedAt),
      };
    });
    return items.sort((a, b) =>
      (b.updatedAtIso || "").localeCompare(a.updatedAtIso || "")
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveStudioSession(
  uid: string,
  input: Omit<SavedStudioSession, "id" | "ownerId" | "createdAtIso" | "updatedAtIso">,
  existingId?: string,
  knownExists?: boolean
): Promise<string> {
  const docId =
    existingId && VALID_ID_REGEX.test(existingId)
      ? existingId
      : makeDocId("session");
  const path = `studioSessions/${docId}`;
  const ref = doc(db, "studioSessions", docId);

  const scenes = serializeScenesForFirestore(input.scenes);
  const actors = serializeActorsForFirestore(input.actors);
  if (scenes.length === 0 || actors.length === 0) {
    throw new Error("Studio session requires at least one scene and one cast voice.");
  }

  const sanitizedBase = {
    ownerId: uid,
    sessionName: (
      input.sessionName?.trim() ||
      input.title?.trim() ||
      "Conservatory Session"
    ).slice(0, 160),
    isActiveWorkspace: Boolean(input.isActiveWorkspace),
    activeScriptId: (input.activeScriptId || "").slice(0, 128),
    title: (input.title?.trim() || "Untitled Play").slice(0, 200),
    author: (input.author?.trim() || "Conservatory Composer").slice(0, 150),
    theme: (input.theme || "").trim().slice(0, 160),
    playIntro: (input.playIntro || "").trim().slice(0, 4000),
    playSetting: (input.playSetting || "").trim().slice(0, 2000),
    activeSceneIndex: Math.round(
      clamp(input.activeSceneIndex, 0, Math.max(0, scenes.length - 1), 0)
    ),
    scriptText: (input.scriptText || "").slice(0, 200000),
    styleId: (input.styleId?.trim() || "chamber_drama").slice(0, 80),
    keyRoot: (input.keyRoot?.trim() || "D").slice(0, 8),
    timeSignature: (input.timeSignature?.trim() || "4/4").slice(0, 8),
    barCount: Math.round(clamp(input.barCount, 4, 256, 16)),
    singText: Boolean(input.singText),
    vocalStyle: (input.vocalStyle?.trim() || "art_song").slice(0, 40),
    performanceLanguage: VALID_PERF_LANGS.includes(input.performanceLanguage)
      ? input.performanceLanguage
      : "en",
    calculusAuthority: clamp(input.calculusAuthority, 0, 1, 0.5),
    engravingTier: VALID_ENGRAVING_TIERS.includes(input.engravingTier)
      ? input.engravingTier
      : "symbolic",
    continuityGamma: clamp(input.continuityGamma, 0.5, 0.85, 0.72),
    transitionMode: VALID_TRANSITION_MODES.includes(input.transitionMode)
      ? input.transitionMode
      : "entracte_pause",
    entractePauseSec: clamp(input.entractePauseSec, 0.4, 5.0, 1.8),
    normalizeLoudness: Boolean(input.normalizeLoudness),
    psychometrics: sanitizePsychometricsForFirestore(input.psychometrics),
    actors,
    scenes,
    perturbations: serializePerturbationsForFirestore(input.perturbations),
    takes: serializeTakesForFirestore(input.takes),
  };

  let opType: OperationType =
    existingId && knownExists !== false
      ? OperationType.UPDATE
      : OperationType.CREATE;

  try {
    if (existingId) {
      let existsInCloud = knownExists;
      if (existsInCloud === undefined) {
        opType = OperationType.GET;
        const snap = await getDoc(ref);
        existsInCloud = snap.exists();
      }
      if (existsInCloud) {
        opType = OperationType.UPDATE;
        await updateDoc(ref, {
          ...sanitizedBase,
          updatedAt: serverTimestamp(),
        });
        return docId;
      }
    }

    opType = OperationType.CREATE;
    await setDoc(ref, {
      ...sanitizedBase,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, opType, path);
  }
}

export async function deleteStudioSession(sessionId: string): Promise<void> {
  const path = `studioSessions/${sessionId}`;
  try {
    await deleteDoc(doc(db, "studioSessions", sessionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// Play Script Library (/scripts/{scriptId})
// ============================================================================

export async function listUserScripts(uid: string): Promise<SavedPlayScript[]> {
  const path = "scripts";
  try {
    const q = query(
      collection(db, path),
      where("ownerId", "==", uid),
      orderBy("updatedAt", "desc"),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? uid),
        title: String(data.title ?? "Untitled Play"),
        author: String(data.author ?? "Unknown"),
        theme: String(data.theme ?? ""),
        playIntro: String(data.playIntro ?? ""),
        playSetting: String(data.playSetting ?? ""),
        sourceText: String(data.sourceText ?? ""),
        scenes: Array.isArray(data.scenes) ? (data.scenes as PlayScene[]) : [],
        styleId: String(data.styleId ?? "full_orchestra"),
        keyRoot: String(data.keyRoot ?? "D"),
        timeSignature: String(data.timeSignature ?? "4/4"),
        singText: Boolean(data.singText),
        vocalStyle: (data.vocalStyle as VocalStyle) ?? "art_song",
        psychometrics: sanitizePsychometricsForFirestore(
          data.psychometrics as PsychometricState
        ),
        actors: Array.isArray(data.actors) ? (data.actors as ActorConfig[]) : [],
        takes: Array.isArray(data.takes) ? (data.takes as MultiTakeSnapshot[]) : [],
        createdAtIso: tsToIso(data.createdAt),
        updatedAtIso: tsToIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserScript(
  uid: string,
  input: Omit<SavedPlayScript, "id" | "ownerId" | "createdAtIso" | "updatedAtIso">,
  existingId?: string
): Promise<string> {
  const docId =
    existingId && VALID_ID_REGEX.test(existingId) ? existingId : makeDocId("play");
  const path = `scripts/${docId}`;
  const ref = doc(db, "scripts", docId);

  const sanitizedBase = {
    ownerId: uid,
    title: (input.title || "Untitled Play").trim().slice(0, 200),
    author: (input.author || "Conservatory Composer").trim().slice(0, 150),
    theme: (input.theme || "").trim().slice(0, 160),
    playIntro: (input.playIntro || "").trim().slice(0, 4000),
    playSetting: (input.playSetting || "").trim().slice(0, 2000),
    sourceText: (input.sourceText || input.title || "Script").slice(0, 400000),
    scenes: serializeScenesForFirestore(input.scenes),
    styleId: (input.styleId || "full_orchestra").slice(0, 80),
    keyRoot: (input.keyRoot || "D").slice(0, 8),
    timeSignature: (input.timeSignature || "4/4").slice(0, 8),
    singText: Boolean(input.singText),
    vocalStyle: (input.vocalStyle || "art_song").slice(0, 40),
    psychometrics: sanitizePsychometricsForFirestore(input.psychometrics),
    actors: serializeActorsForFirestore(input.actors),
    ...(input.takes ? { takes: serializeTakesForFirestore(input.takes) } : {}),
  };

  try {
    if (existingId) {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          ...sanitizedBase,
          updatedAt: serverTimestamp(),
        });
        return docId;
      }
    }

    await setDoc(ref, {
      ...sanitizedBase,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deleteUserScript(
  uidOrScriptId: string,
  maybeScriptId?: string
): Promise<void> {
  const scriptId = maybeScriptId ?? uidOrScriptId;
  const path = `scripts/${scriptId}`;
  try {
    await deleteDoc(doc(db, "scripts", scriptId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// Cross-Play Modular Concert Programs (/programs/{programId})
// ============================================================================

export async function listUserPrograms(uid: string): Promise<ModularConcertProgram[]> {
  const path = "programs";
  try {
    const q = query(
      collection(db, path),
      where("ownerId", "==", uid),
      orderBy("updatedAt", "desc"),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? uid),
        title: String(data.title ?? "Untitled Program"),
        subtitle: String(data.subtitle ?? ""),
        transitionMode: (data.transitionMode as SceneTransitionPolicy) ?? "entracte_pause",
        entractePauseSec: clamp(data.entractePauseSec, 0.4, 5.0, 1.6),
        normalizeLoudness: Boolean(data.normalizeLoudness),
        continuityGamma: clamp(data.continuityGamma, 0.5, 0.85, 0.68),
        items: Array.isArray(data.items) ? (data.items as ProgramSceneItem[]) : [],
        createdAtIso: tsToIso(data.createdAt),
        updatedAtIso: tsToIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserProgram(
  uid: string,
  input: Omit<ModularConcertProgram, "id" | "ownerId" | "createdAtIso" | "updatedAtIso">,
  existingId?: string
): Promise<string> {
  const docId =
    existingId && VALID_ID_REGEX.test(existingId) ? existingId : makeDocId("prog");
  const path = `programs/${docId}`;
  const ref = doc(db, "programs", docId);

  const sanitizedBase = {
    ownerId: uid,
    title: (input.title || "Untitled Concert Program").trim().slice(0, 200),
    subtitle: (input.subtitle || "").trim().slice(0, 400),
    transitionMode: VALID_TRANSITION_MODES.includes(input.transitionMode)
      ? input.transitionMode
      : "entracte_pause",
    entractePauseSec: clamp(input.entractePauseSec, 0.4, 5.0, 1.6),
    normalizeLoudness: Boolean(input.normalizeLoudness),
    continuityGamma: clamp(input.continuityGamma, 0.5, 0.85, 0.68),
    items: serializeProgramItemsForFirestore(input.items),
  };

  try {
    if (existingId) {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          ...sanitizedBase,
          updatedAt: serverTimestamp(),
        });
        return docId;
      }
    }

    await setDoc(ref, {
      ...sanitizedBase,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deleteUserProgram(programId: string): Promise<void> {
  const path = `programs/${programId}`;
  try {
    await deleteDoc(doc(db, "programs", programId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// Voice & Audio Psychometric Analyses (/voiceAnalyses/{analysisId})
// ============================================================================

export async function listVoiceAnalyses(uid: string): Promise<SavedVoiceAnalysis[]> {
  const path = "voiceAnalyses";
  try {
    const q = query(
      collection(db, path),
      where("ownerId", "==", uid),
      orderBy("createdAt", "desc"),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? uid),
        label: String(data.label ?? "Voice Sample"),
        transcript: String(data.transcript ?? ""),
        rationale: String(data.rationale ?? ""),
        durationSeconds: clamp(data.durationSeconds, 0, 1800, 0),
        acousticMetrics: {
          rmsEnergy: clamp(data.acousticMetrics?.rmsEnergy, 0, 10, 0),
          spectralCentroidHz: clamp(data.acousticMetrics?.spectralCentroidHz, 0, 24000, 0),
          zeroCrossingRate: clamp(data.acousticMetrics?.zeroCrossingRate, 0, 1, 0),
          speechCadence: clamp(data.acousticMetrics?.speechCadence, 0, 20, 0),
        },
        psychometrics: sanitizePsychometricsForFirestore(
          data.psychometrics as PsychometricState
        ),
        createdAtIso: tsToIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveVoiceAnalysis(
  uid: string,
  input: Omit<SavedVoiceAnalysis, "id" | "ownerId" | "createdAtIso">
): Promise<string> {
  const docId = makeDocId("voice");
  const path = `voiceAnalyses/${docId}`;
  try {
    await setDoc(doc(db, "voiceAnalyses", docId), {
      ownerId: uid,
      label: (input.label || "Voice Sample").trim().slice(0, 200),
      transcript: (input.transcript || "").slice(0, 10000),
      rationale: (input.rationale || "").slice(0, 4000),
      durationSeconds: clamp(input.durationSeconds, 0, 1800, 0),
      acousticMetrics: {
        rmsEnergy: clamp(input.acousticMetrics?.rmsEnergy, 0, 10, 0),
        spectralCentroidHz: clamp(input.acousticMetrics?.spectralCentroidHz, 0, 24000, 0),
        zeroCrossingRate: clamp(input.acousticMetrics?.zeroCrossingRate, 0, 1, 0),
        speechCadence: clamp(input.acousticMetrics?.speechCadence, 0, 20, 0),
      },
      psychometrics: sanitizePsychometricsForFirestore(input.psychometrics),
      createdAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteVoiceAnalysis(analysisId: string): Promise<void> {
  const path = `voiceAnalyses/${analysisId}`;
  try {
    await deleteDoc(doc(db, "voiceAnalyses", analysisId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// McKenney-Lacan Roadmap Progress (/roadmapProgress/{userId})
// ============================================================================

export async function getRoadmapProgress(uid: string): Promise<string[]> {
  const path = `roadmapProgress/${uid}`;
  try {
    const snap = await getDoc(doc(db, "roadmapProgress", uid));
    if (!snap.exists()) return [];
    const ids = snap.data()?.completedTaskIds;
    return Array.isArray(ids) ? ids.filter((x): x is string => typeof x === "string") : [];
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveRoadmapProgress(
  uid: string,
  completedTaskIds: string[]
): Promise<void> {
  const path = `roadmapProgress/${uid}`;
  const ref = doc(db, "roadmapProgress", uid);
  const clean = Array.from(new Set(completedTaskIds)).slice(0, 30);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        completedTaskIds: clean,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        completedTaskIds: clean,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ============================================================================
// Observatory Cinema Director Presets (/cinemaPresets/{presetId})
// ============================================================================

export interface SavedCinemaPreset {
  id: string;
  ownerId: string;
  name: string;
  config: CinemaDirectorConfig;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export async function listUserCinemaPresets(
  uid: string
): Promise<SavedCinemaPreset[]> {
  const path = "cinemaPresets";
  try {
    const q = query(
      collection(db, "cinemaPresets"),
      where("ownerId", "==", uid),
      orderBy("updatedAt", "desc"),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId || uid),
        name: String(data.name || "Untitled Cinema Preset"),
        config: sanitizeDirectorConfig(data.config),
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCinemaPreset(
  uid: string,
  input: {
    id?: string;
    name: string;
    config: CinemaDirectorConfig;
  }
): Promise<string> {
  const cleanName = (input.name || "Untitled Cinema Preset").trim().slice(0, 80);
  const cleanConfig = sanitizeDirectorConfig(input.config);

  if (input.id) {
    const path = `cinemaPresets/${input.id}`;
    try {
      await updateDoc(doc(db, "cinemaPresets", input.id), {
        name: cleanName,
        config: cleanConfig,
        updatedAt: serverTimestamp(),
      });
      return input.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  const ref = doc(collection(db, "cinemaPresets"));
  const path = `cinemaPresets/${ref.id}`;
  try {
    await setDoc(ref, {
      ownerId: uid,
      name: cleanName,
      config: cleanConfig,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCinemaPreset(presetId: string): Promise<void> {
  const path = `cinemaPresets/${presetId}`;
  try {
    await deleteDoc(doc(db, "cinemaPresets", presetId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// 50-Founder Registration Cap, SaaS Memberships, Usage Ledger & Waitlist
// ============================================================================

export interface RegistrationStatusRecord {
  founderCap: number;
  founderCount: number;
  waitlistOpen: boolean;
  seatsRemaining: number;
  updatedAtIso?: string;
}

export type MemberAccountStatus = "active" | "locked" | "invited";

export interface MembershipRecord {
  ownerId: string;
  email: string;
  displayName: string;
  tier: PlanTier;
  billingCycle: BillingCycle;
  founderSeatNumber: number;
  monthlyCreditLimit: number;
  creditsUsedThisMonth: number;
  bonusCredits: number;
  billingPeriodKey: string;
  accountStatus?: MemberAccountStatus;
  lockedReason?: string;
  lastPasswordResetAt?: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface WaitlistEntryRecord {
  id: string;
  ownerId: string;
  email: string;
  displayName: string;
  note: string;
  status: "pending" | "invited" | "admitted";
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface UsageEventRecord {
  id: string;
  ownerId: string;
  actionKey: string;
  credits: number;
  endpoint: string;
  createdAtIso?: string;
}

const VALID_TIERS: PlanTier[] = [
  "admin",
  "founder",
  "creator",
  "pro",
  "ensemble",
  "waitlist",
];
const VALID_CYCLES: BillingCycle[] = ["none", "monthly", "annual"];
const VALID_ACCOUNT_STATUSES: MemberAccountStatus[] = [
  "active",
  "locked",
  "invited",
];

function mapMembershipDoc(uid: string, data: Record<string, unknown>): MembershipRecord {
  const tier: PlanTier = VALID_TIERS.includes(data.tier as PlanTier)
    ? (data.tier as PlanTier)
    : "founder";
  const billingCycle: BillingCycle = VALID_CYCLES.includes(
    data.billingCycle as BillingCycle
  )
    ? (data.billingCycle as BillingCycle)
    : "none";
  const accountStatus: MemberAccountStatus = VALID_ACCOUNT_STATUSES.includes(
    data.accountStatus as MemberAccountStatus
  )
    ? (data.accountStatus as MemberAccountStatus)
    : "active";
  return {
    ownerId: String(data.ownerId ?? uid),
    email: String(data.email ?? ""),
    displayName: String(data.displayName ?? "Conservatory Composer"),
    tier,
    billingCycle,
    founderSeatNumber: Math.max(0, Math.round(Number(data.founderSeatNumber ?? 0))),
    monthlyCreditLimit: Math.max(0, Math.round(Number(data.monthlyCreditLimit ?? 0))),
    creditsUsedThisMonth: Math.max(0, Math.round(Number(data.creditsUsedThisMonth ?? 0))),
    bonusCredits: Math.max(0, Math.round(Number(data.bonusCredits ?? 0))),
    billingPeriodKey: String(data.billingPeriodKey ?? getCurrentBillingPeriodKey()),
    accountStatus,
    lockedReason: typeof data.lockedReason === "string" ? data.lockedReason : "",
    lastPasswordResetAt:
      typeof data.lastPasswordResetAt === "string"
        ? data.lastPasswordResetAt
        : "",
    createdAtIso: tsToIso(data.createdAt),
    updatedAtIso: tsToIso(data.updatedAt),
  };
}

export async function getRegistrationStatus(): Promise<RegistrationStatusRecord> {
  try {
    const snap = await getDoc(doc(db, "systemConfig", "registration"));
    if (!snap.exists()) {
      return {
        founderCap: DEFAULT_FOUNDER_CAP,
        founderCount: 0,
        waitlistOpen: true,
        seatsRemaining: DEFAULT_FOUNDER_CAP,
      };
    }
    const data = snap.data();
    const founderCap = Math.max(
      0,
      Math.round(Number(data.founderCap ?? DEFAULT_FOUNDER_CAP))
    );
    const founderCount = Math.max(0, Math.round(Number(data.founderCount ?? 0)));
    return {
      founderCap,
      founderCount,
      waitlistOpen: data.waitlistOpen !== false,
      seatsRemaining: Math.max(0, founderCap - founderCount),
      updatedAtIso: tsToIso(data.updatedAt),
    };
  } catch (error) {
    console.warn("[Conservatory] Could not read registration status:", error);
    return {
      founderCap: DEFAULT_FOUNDER_CAP,
      founderCount: 0,
      waitlistOpen: true,
      seatsRemaining: DEFAULT_FOUNDER_CAP,
    };
  }
}

/**
 * Atomically retrieves or creates a user's SaaS membership record.
 * - `mckenneyengineers@gmail.com` automatically receives `admin` tier without
 *   consuming one of the 50 Founding Cohort seats.
 * - First 50 verified users atomically claim a numbered Founder seat (1..50).
 * - Seat #51+ receives `waitlist` tier cleanly until admitted or upgraded.
 */
export async function ensureMembershipForUser(user: {
  uid: string;
  email: string | null;
  displayName: string | null;
}): Promise<{ membership: MembershipRecord; registration: RegistrationStatusRecord }> {
  const uid = user.uid;
  const email = (user.email || "").trim().toLowerCase();
  const displayName = (user.displayName || "Conservatory Composer")
    .trim()
    .slice(0, 140);
  const currentPeriod = getCurrentBillingPeriodKey();
  const adminAccount = isAdminEmail(email);

  const membershipRef = doc(db, "memberships", uid);
  const configRef = doc(db, "systemConfig", "registration");

  try {
    const result = await runTransaction(db, async (tx) => {
      const [memberSnap, configSnap] = await Promise.all([
        tx.get(membershipRef),
        tx.get(configRef),
      ]);

      const existingCap = configSnap.exists()
        ? Math.max(0, Math.round(Number(configSnap.data().founderCap ?? DEFAULT_FOUNDER_CAP)))
        : DEFAULT_FOUNDER_CAP;
      const existingCount = configSnap.exists()
        ? Math.max(0, Math.round(Number(configSnap.data().founderCount ?? 0)))
        : 0;
      const waitlistOpen = configSnap.exists()
        ? configSnap.data().waitlistOpen !== false
        : true;

      if (memberSnap.exists()) {
        const existing = mapMembershipDoc(uid, memberSnap.data());
        // Auto-promote admin if doc somehow existed under another tier
        if (adminAccount && existing.tier !== "admin") {
          const adminPlan = getPlanDefinition("admin");
          tx.update(membershipRef, {
            tier: "admin",
            monthlyCreditLimit: adminPlan.monthlyCredits,
            billingPeriodKey: currentPeriod,
            displayName,
            updatedAt: serverTimestamp(),
          });
          existing.tier = "admin";
          existing.monthlyCreditLimit = adminPlan.monthlyCredits;
        } else if (existing.billingPeriodKey !== currentPeriod) {
          tx.update(membershipRef, {
            creditsUsedThisMonth: 0,
            billingPeriodKey: currentPeriod,
            displayName,
            updatedAt: serverTimestamp(),
          });
          existing.creditsUsedThisMonth = 0;
          existing.billingPeriodKey = currentPeriod;
        }
        return {
          membership: existing,
          registration: {
            founderCap: existingCap,
            founderCount: existingCount,
            waitlistOpen,
            seatsRemaining: Math.max(0, existingCap - existingCount),
          },
        };
      }

      if (adminAccount) {
        const adminPlan = getPlanDefinition("admin");
        if (!configSnap.exists()) {
          tx.set(configRef, {
            founderCap: DEFAULT_FOUNDER_CAP,
            founderCount: 0,
            waitlistOpen: true,
            updatedAt: serverTimestamp(),
          });
        }
        tx.set(membershipRef, {
          ownerId: uid,
          email,
          displayName,
          tier: "admin",
          billingCycle: "none",
          founderSeatNumber: 0,
          monthlyCreditLimit: adminPlan.monthlyCredits,
          creditsUsedThisMonth: 0,
          bonusCredits: 0,
          billingPeriodKey: currentPeriod,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return {
          membership: {
            ownerId: uid,
            email,
            displayName,
            tier: "admin" as PlanTier,
            billingCycle: "none" as BillingCycle,
            founderSeatNumber: 0,
            monthlyCreditLimit: adminPlan.monthlyCredits,
            creditsUsedThisMonth: 0,
            bonusCredits: 0,
            billingPeriodKey: currentPeriod,
          },
          registration: {
            founderCap: existingCap,
            founderCount: existingCount,
            waitlistOpen,
            seatsRemaining: Math.max(0, existingCap - existingCount),
          },
        };
      }

      // Non-admin new user: atomically claim a Founder seat if available
      if (existingCount < existingCap) {
        const nextSeat = existingCount + 1;
        const founderPlan = getPlanDefinition("founder");

        if (!configSnap.exists()) {
          tx.set(configRef, {
            founderCap: DEFAULT_FOUNDER_CAP,
            founderCount: nextSeat,
            waitlistOpen: true,
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.update(configRef, {
            founderCap: existingCap,
            founderCount: nextSeat,
            waitlistOpen,
            updatedAt: serverTimestamp(),
          });
        }

        tx.set(membershipRef, {
          ownerId: uid,
          email,
          displayName,
          tier: "founder",
          billingCycle: "none",
          founderSeatNumber: nextSeat,
          monthlyCreditLimit: founderPlan.monthlyCredits,
          creditsUsedThisMonth: 0,
          bonusCredits: 0,
          billingPeriodKey: currentPeriod,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        return {
          membership: {
            ownerId: uid,
            email,
            displayName,
            tier: "founder" as PlanTier,
            billingCycle: "none" as BillingCycle,
            founderSeatNumber: nextSeat,
            monthlyCreditLimit: founderPlan.monthlyCredits,
            creditsUsedThisMonth: 0,
            bonusCredits: 0,
            billingPeriodKey: currentPeriod,
          },
          registration: {
            founderCap: existingCap,
            founderCount: nextSeat,
            waitlistOpen,
            seatsRemaining: Math.max(0, existingCap - nextSeat),
          },
        };
      }

      // Founding cohort is full -> assign waitlist tier cleanly
      tx.set(membershipRef, {
        ownerId: uid,
        email,
        displayName,
        tier: "waitlist",
        billingCycle: "none",
        founderSeatNumber: 0,
        monthlyCreditLimit: 0,
        creditsUsedThisMonth: 0,
        bonusCredits: 0,
        billingPeriodKey: currentPeriod,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return {
        membership: {
          ownerId: uid,
          email,
          displayName,
          tier: "waitlist" as PlanTier,
          billingCycle: "none" as BillingCycle,
          founderSeatNumber: 0,
          monthlyCreditLimit: 0,
          creditsUsedThisMonth: 0,
          bonusCredits: 0,
          billingPeriodKey: currentPeriod,
        },
        registration: {
          founderCap: existingCap,
          founderCount: existingCount,
          waitlistOpen,
          seatsRemaining: 0,
        },
      };
    });

    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `memberships/${uid}`);
  }
}

export async function recordAiCreditSpend(
  uid: string,
  actionKey: string,
  credits: number,
  endpoint: string
): Promise<MembershipRecord | null> {
  const cleanCredits = Math.max(0, Math.round(credits));
  if (cleanCredits <= 0) return null;
  const currentPeriod = getCurrentBillingPeriodKey();
  const membershipRef = doc(db, "memberships", uid);
  const eventRef = doc(db, "usageEvents", makeDocId("use"));

  try {
    const updated = await runTransaction(db, async (tx) => {
      const snap = await tx.get(membershipRef);
      if (!snap.exists()) return null;
      const existing = mapMembershipDoc(uid, snap.data());
      const nextUsed =
        existing.billingPeriodKey === currentPeriod
          ? existing.creditsUsedThisMonth + cleanCredits
          : cleanCredits;

      tx.update(membershipRef, {
        creditsUsedThisMonth: nextUsed,
        billingPeriodKey: currentPeriod,
        updatedAt: serverTimestamp(),
      });

      tx.set(eventRef, {
        ownerId: uid,
        actionKey: actionKey.slice(0, 64),
        credits: cleanCredits,
        endpoint: endpoint.slice(0, 120),
        createdAt: serverTimestamp(),
      });

      return {
        ...existing,
        creditsUsedThisMonth: nextUsed,
        billingPeriodKey: currentPeriod,
      };
    });
    return updated;
  } catch (error) {
    console.warn("[Conservatory] Could not persist AI usage ledger:", error);
    return null;
  }
}

export async function listUserUsageEvents(uid: string): Promise<UsageEventRecord[]> {
  const path = "usageEvents";
  try {
    const q = query(
      collection(db, path),
      where("ownerId", "==", uid),
      orderBy("createdAt", "desc"),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? uid),
        actionKey: String(data.actionKey ?? "ai_action"),
        credits: Math.max(0, Math.round(Number(data.credits ?? 0))),
        endpoint: String(data.endpoint ?? ""),
        createdAtIso: tsToIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function joinFounderWaitlist(
  user: { uid: string; email: string | null; displayName: string | null },
  note: string
): Promise<string> {
  const docId = `wl_${user.uid.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 96)}`;
  const path = `waitlist/${docId}`;
  const ref = doc(db, "waitlist", docId);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      return docId;
    }
    await setDoc(ref, {
      ownerId: user.uid,
      email: (user.email || "").trim().toLowerCase().slice(0, 254),
      displayName: (user.displayName || "Composer Applicant").trim().slice(0, 140),
      note: (note || "").trim().slice(0, 500),
      status: "pending",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function getMyWaitlistEntry(uid: string): Promise<WaitlistEntryRecord | null> {
  const docId = `wl_${uid.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 96)}`;
  try {
    const snap = await getDoc(doc(db, "waitlist", docId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      id: snap.id,
      ownerId: String(data.ownerId ?? uid),
      email: String(data.email ?? ""),
      displayName: String(data.displayName ?? ""),
      note: String(data.note ?? ""),
      status: (data.status as WaitlistEntryRecord["status"]) ?? "pending",
      createdAtIso: tsToIso(data.createdAt),
      updatedAtIso: tsToIso(data.updatedAt),
    };
  } catch {
    return null;
  }
}

// ============================================================================
// Admin Governance Functions (Enforced by `isAdmin()` in firestore.rules)
// ============================================================================

export async function adminListAllMemberships(): Promise<MembershipRecord[]> {
  const path = "memberships";
  try {
    const q = query(collection(db, path), orderBy("createdAt", "desc"), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapMembershipDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminListWaitlist(): Promise<WaitlistEntryRecord[]> {
  const path = "waitlist";
  try {
    const q = query(collection(db, path), orderBy("createdAt", "desc"), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? ""),
        email: String(data.email ?? ""),
        displayName: String(data.displayName ?? "Applicant"),
        note: String(data.note ?? ""),
        status: (data.status as WaitlistEntryRecord["status"]) ?? "pending",
        createdAtIso: tsToIso(data.createdAt),
        updatedAtIso: tsToIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateRegistrationConfig(input: {
  founderCap: number;
  waitlistOpen: boolean;
}): Promise<RegistrationStatusRecord> {
  const path = "systemConfig/registration";
  const ref = doc(db, "systemConfig", "registration");
  const cleanCap = Math.max(0, Math.min(10_000, Math.round(input.founderCap)));
  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const currentCount = snap.exists()
        ? Math.max(0, Math.round(Number(snap.data().founderCount ?? 0)))
        : 0;
      const nextDoc = {
        founderCap: cleanCap,
        founderCount: currentCount,
        waitlistOpen: Boolean(input.waitlistOpen),
        updatedAt: serverTimestamp(),
      };
      if (snap.exists()) {
        tx.update(ref, nextDoc);
      } else {
        tx.set(ref, nextDoc);
      }
      return {
        founderCap: cleanCap,
        founderCount: currentCount,
        waitlistOpen: Boolean(input.waitlistOpen),
        seatsRemaining: Math.max(0, cleanCap - currentCount),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminUpdateMemberPlan(
  targetUid: string,
  updates: {
    tier: PlanTier;
    billingCycle?: BillingCycle;
    bonusCreditsDelta?: number;
  }
): Promise<void> {
  const path = `memberships/${targetUid}`;
  const ref = doc(db, "memberships", targetUid);
  const planDef = getPlanDefinition(updates.tier);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        throw new Error("Membership record not found.");
      }
      const existing = mapMembershipDoc(targetUid, snap.data());
      const nextBonus = Math.max(
        0,
        Math.min(
          1_000_000,
          existing.bonusCredits + Math.round(updates.bonusCreditsDelta ?? 0)
        )
      );
      tx.update(ref, {
        tier: updates.tier,
        billingCycle: updates.billingCycle ?? existing.billingCycle,
        monthlyCreditLimit: planDef.monthlyCredits,
        bonusCredits: nextBonus,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminAdmitWaitlistEntry(
  entry: WaitlistEntryRecord,
  grantTier: PlanTier = "founder"
): Promise<void> {
  const waitlistRef = doc(db, "waitlist", entry.id);
  const memberRef = doc(db, "memberships", entry.ownerId);
  const configRef = doc(db, "systemConfig", "registration");
  const planDef = getPlanDefinition(grantTier);

  try {
    await runTransaction(db, async (tx) => {
      const [memberSnap, configSnap] = await Promise.all([
        tx.get(memberRef),
        tx.get(configRef),
      ]);

      let assignedSeat = 0;
      if (grantTier === "founder") {
        const currentCap = configSnap.exists()
          ? Math.max(0, Math.round(Number(configSnap.data().founderCap ?? DEFAULT_FOUNDER_CAP)))
          : DEFAULT_FOUNDER_CAP;
        const currentCount = configSnap.exists()
          ? Math.max(0, Math.round(Number(configSnap.data().founderCount ?? 0)))
          : 0;
        assignedSeat = currentCount + 1;
        const nextCap = Math.max(currentCap, assignedSeat);
        if (configSnap.exists()) {
          tx.update(configRef, {
            founderCap: nextCap,
            founderCount: assignedSeat,
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(configRef, {
            founderCap: nextCap,
            founderCount: assignedSeat,
            waitlistOpen: true,
            updatedAt: serverTimestamp(),
          });
        }
      }

      if (memberSnap.exists()) {
        tx.update(memberRef, {
          tier: grantTier,
          founderSeatNumber:
            grantTier === "founder"
              ? assignedSeat
              : Math.round(Number(memberSnap.data().founderSeatNumber ?? 0)),
          monthlyCreditLimit: planDef.monthlyCredits,
          updatedAt: serverTimestamp(),
        });
      }

      tx.update(waitlistRef, {
        status: "admitted",
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `waitlist/${entry.id}`);
  }
}


