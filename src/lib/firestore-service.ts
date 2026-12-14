import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from "firebase/firestore";
import { db } from "./firebase";
import type {
  ActorConfig,
  PlayScene,
  PsychometricState,
  VocalStyle,
} from "./psychometric-calculus";
import type {
  PerturbationEvent,
  SceneTransitionPolicy,
} from "./narrative-continuity";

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
  return (actors || []).slice(0, 16).map((a, idx) => {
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

    return stripUndefinedDeep(base);
  });
}

function serializeScenesForFirestore(scenes: PlayScene[]): PlayScene[] {
  return (scenes || []).slice(0, 40).map((s, idx) =>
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

export function serializeTakesForFirestore(
  takes: MultiTakeSnapshot[] | undefined
): MultiTakeSnapshot[] {
  if (!Array.isArray(takes)) return [];
  return takes.slice(0, 20).map((t, idx) =>
    stripUndefinedDeep({
      id: (t.id || `take-${idx + 1}`).slice(0, 80),
      name: (t.name || `Take ${idx + 1}`).trim().slice(0, 140),
      note: t.note ? t.note.trim().slice(0, 400) : "",
      createdAtIso: t.createdAtIso || new Date().toISOString(),
      calculusAuthority: clamp(t.calculusAuthority, 0, 1, 0.72),
      continuityGamma: clamp(t.continuityGamma, 0.5, 0.85, 0.68),
      psychometrics: sanitizePsychometricsForFirestore(t.psychometrics),
      actors: serializeActorsForFirestore(t.actors),
      scenes: serializeScenesForFirestore(t.scenes),
      perturbations: (t.perturbations || []).slice(0, 40).map((p, pIdx) => ({
        id: (p.id || `pert-${pIdx + 1}`).slice(0, 80),
        sceneIndex: Math.round(clamp(p.sceneIndex, 0, 39, 0)),
        measureIndex: Math.round(clamp(p.measureIndex, 0, 63, 0)),
        kind: p.kind,
        label: (p.label || "Perturbation").trim().slice(0, 140),
        magnitude: clamp(p.magnitude, 0, 1, 0.5),
        ...(p.actorId ? { actorId: p.actorId.slice(0, 80) } : {}),
      })),
    })
  );
}

export function serializeProgramItemsForFirestore(
  items: ProgramSceneItem[]
): ProgramSceneItem[] {
  return (items || []).slice(0, 40).map((item, idx) =>
    stripUndefinedDeep({
      id: (item.id || `item-${idx + 1}`).slice(0, 80),
      sourcePlayId: (item.sourcePlayId || "play").slice(0, 100),
      sourcePlayTitle: (item.sourcePlayTitle || "Untitled Play").trim().slice(0, 160),
      sourceAuthor: (item.sourceAuthor || "Unknown").trim().slice(0, 120),
      act: (item.act || "Act I").trim().slice(0, 60),
      sceneNumber: (item.sceneNumber || `Scene ${idx + 1}`).trim().slice(0, 60),
      title: (item.title || `Movement ${idx + 1}`).trim().slice(0, 160),
      scene: serializeScenesForFirestore([item.scene])[0],
      styleId: (item.styleId || "orchestral_romantic").slice(0, 80),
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

export async function listUserScripts(uid: string): Promise<SavedPlayScript[]> {
  const q = query(
    collection(db, "scripts"),
    where("ownerId", "==", uid),
    orderBy("updatedAt", "desc")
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
      styleId: String(data.styleId ?? "orchestral_romantic"),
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
}

export async function saveUserScript(
  uid: string,
  input: Omit<SavedPlayScript, "id" | "ownerId" | "createdAtIso" | "updatedAtIso">,
  existingId?: string
): Promise<string> {
  const docId = existingId && /^[a-zA-Z0-9_-]{1,128}$/.test(existingId) ? existingId : makeDocId("play");
  const ref = doc(db, "scripts", docId);

  const sanitizedBase = {
    ownerId: uid,
    title: (input.title || "Untitled Play").trim().slice(0, 200),
    author: (input.author || "Conservatory Composer").trim().slice(0, 150),
    theme: (input.theme || "").trim().slice(0, 160),
    playIntro: (input.playIntro || "").trim().slice(0, 4000),
    playSetting: (input.playSetting || "").trim().slice(0, 2000),
    sourceText: (input.sourceText || input.title || "Script").slice(0, 150000),
    scenes: serializeScenesForFirestore(input.scenes),
    styleId: (input.styleId || "orchestral_romantic").slice(0, 80),
    keyRoot: (input.keyRoot || "D").slice(0, 8),
    timeSignature: (input.timeSignature || "4/4").slice(0, 8),
    singText: Boolean(input.singText),
    vocalStyle: (input.vocalStyle || "art_song").slice(0, 40),
    psychometrics: sanitizePsychometricsForFirestore(input.psychometrics),
    actors: serializeActorsForFirestore(input.actors),
    ...(input.takes ? { takes: serializeTakesForFirestore(input.takes) } : {}),
  };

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
}

export async function deleteUserScript(
  uidOrScriptId: string,
  maybeScriptId?: string
): Promise<void> {
  const scriptId = maybeScriptId ?? uidOrScriptId;
  await deleteDoc(doc(db, "scripts", scriptId));
}

export async function listUserPrograms(uid: string): Promise<ModularConcertProgram[]> {
  const q = query(
    collection(db, "programs"),
    where("ownerId", "==", uid),
    orderBy("updatedAt", "desc")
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
}

export async function saveUserProgram(
  uid: string,
  input: Omit<ModularConcertProgram, "id" | "ownerId" | "createdAtIso" | "updatedAtIso">,
  existingId?: string
): Promise<string> {
  const docId = existingId && /^[a-zA-Z0-9_-]{1,128}$/.test(existingId) ? existingId : makeDocId("prog");
  const ref = doc(db, "programs", docId);

  const sanitizedBase = {
    ownerId: uid,
    title: (input.title || "Untitled Concert Program").trim().slice(0, 200),
    subtitle: (input.subtitle || "").trim().slice(0, 400),
    transitionMode: input.transitionMode || "entracte_pause",
    entractePauseSec: clamp(input.entractePauseSec, 0.4, 5.0, 1.6),
    normalizeLoudness: Boolean(input.normalizeLoudness),
    continuityGamma: clamp(input.continuityGamma, 0.5, 0.85, 0.68),
    items: serializeProgramItemsForFirestore(input.items),
  };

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
}

export async function deleteUserProgram(programId: string): Promise<void> {
  await deleteDoc(doc(db, "programs", programId));
}

export async function listVoiceAnalyses(uid: string): Promise<SavedVoiceAnalysis[]> {
  const q = query(
    collection(db, "voiceAnalyses"),
    where("ownerId", "==", uid),
    orderBy("createdAt", "desc")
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
}

export async function saveVoiceAnalysis(
  uid: string,
  input: Omit<SavedVoiceAnalysis, "id" | "ownerId" | "createdAtIso">
): Promise<string> {
  const docId = makeDocId("voice");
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
}

export async function deleteVoiceAnalysis(analysisId: string): Promise<void> {
  await deleteDoc(doc(db, "voiceAnalyses", analysisId));
}

export async function getRoadmapProgress(uid: string): Promise<string[]> {
  const snap = await getDoc(doc(db, "roadmapProgress", uid));
  if (!snap.exists()) return [];
  const ids = snap.data()?.completedTaskIds;
  return Array.isArray(ids) ? ids.filter((x): x is string => typeof x === "string") : [];
}

export async function saveRoadmapProgress(
  uid: string,
  completedTaskIds: string[]
): Promise<void> {
  const ref = doc(db, "roadmapProgress", uid);
  const clean = Array.from(new Set(completedTaskIds)).slice(0, 30);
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
}
