import {
  computeLyapunovExponent,
  type ActorConfig,
  type ChordEvent,
  type DialecticalInteraction,
  type LacanianDiscourse,
  type PlayScene,
  type PsychometricState,
} from "./psychometric-calculus";

export type SceneTransitionPolicy =
  | "entracte_pause"
  | "crossfade_attacca"
  | "pivot_bridge";

export type PerturbationKind =
  | "trauma_shock"
  | "sever_gottman"
  | "reconcile_gottman"
  | "invert_discourse"
  | "thom_scansion_cut";

export interface PerturbationEvent {
  id: string;
  sceneIndex: number;
  measureIndex: number;
  kind: PerturbationKind;
  label: string;
  magnitude: number;
  actorId?: string;
  newDiscourse?: LacanianDiscourse;
  sourceActorName?: string;
  targetActorName?: string;
  immediateScansion?: boolean;
  createdAtIso?: string;
}

export interface ActorLeitmotifCell {
  actorId: string;
  actorName: string;
  basePitchClasses: number[];
  transformedPitchClasses: number[];
  transformationTag: string;
}

export interface MultiActSceneContinuity {
  sceneIndex: number;
  sceneId: string;
  actIndex: number;
  actLabel: string;
  sceneLabel: string;
  basePsychometrics: PsychometricState;
  effectivePsychometrics: PsychometricState;
  finalTrauma: number;
  carriedTraumaDelta: number;
  actBoundaryCatharsisApplied: boolean;
  activePerturbationIds: string[];
  forcedScansionMeasures: number[];
  effectiveActors: ActorConfig[];
  effectiveInteractions: DialecticalInteraction[];
  leitmotifs: ActorLeitmotifCell[];
  leitmotifMap: Record<string, number[]>;
  priorLyapunov: number;
  lyapunov: number;
}

export interface CounterfactualImpactSummary {
  divergedScenes: number;
  maxTraumaDelta: number;
  alteredDyads: number;
  discourseInversions: number;
  scansionCuts: number;
}

export interface PivotBridgeSpec {
  fromKey: string;
  toKey: string;
  tempo: number;
  barCount: number;
  chords: ChordEvent[];
  description: string;
}

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const mod12 = (n: number): number => ((n % 12) + 12) % 12;

const KEY_TO_PC: Record<string, number> = {
  C: 0,
  "C#": 1,
  Db: 1,
  D: 2,
  "D#": 3,
  Eb: 3,
  E: 4,
  F: 5,
  "F#": 6,
  Gb: 6,
  G: 7,
  "G#": 8,
  Ab: 8,
  A: 9,
  "A#": 10,
  Bb: 10,
  B: 11,
};

const PC_TO_FLAT = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];

/**
 * Derives a deterministic 4-note pitch-class leitmotif cell for an actor
 * anchored to the play's tonic key and character DISC profile.
 */
export function deriveActorLeitmotifCell(
  actor: ActorConfig,
  actorIndex: number,
  keyRoot = "D"
): ActorLeitmotifCell {
  const rootPc = KEY_TO_PC[keyRoot] ?? 2;
  const intervals = [
    0,
    actor.disc.D >= 0.65 ? 7 : 3,
    actor.disc.C >= 0.65 ? 5 : 4,
    actor.disc.I >= 0.6 ? 9 : 10,
  ];
  const basePitchClasses = intervals.map((iv) =>
    mod12(rootPc + iv + actorIndex * 2)
  );

  return {
    actorId: actor.id,
    actorName: actor.name,
    basePitchClasses,
    transformedPitchClasses: [...basePitchClasses],
    transformationTag: "Prime (P0)",
  };
}

/**
 * Mutates an actor's 4-note leitmotif cell across Acts using Neo-Riemannian
 * transposition, inversion, or retrograde-inversion based on accumulated trauma.
 */
export function transformLeitmotifAcrossScenes(
  cell: ActorLeitmotifCell,
  actIndex: number,
  trauma: number,
  isInvertedDiscourse = false
): ActorLeitmotifCell {
  const base = cell.basePitchClasses;
  if (actIndex === 0 && trauma < 0.65 && !isInvertedDiscourse) {
    return {
      ...cell,
      transformedPitchClasses: [...base],
      transformationTag: "Prime (P0)",
    };
  }

  const anchor = base[0] ?? 0;
  if (trauma >= 0.72 || isInvertedDiscourse) {
    // Retrograde-inversion with tritone/chromatic mediant shift
    const shift = actIndex >= 1 ? 6 : 3;
    const transformed = [...base]
      .reverse()
      .map((pc) => mod12(anchor * 2 - pc + shift));
    return {
      ...cell,
      transformedPitchClasses: transformed,
      transformationTag: `RI-${shift} (Act ${actIndex + 1} Fracture)`,
    };
  }

  // Transposition along Tonnetz minor third per Act
  const shift = mod12(actIndex * 3 + (trauma >= 0.5 ? 1 : 0));
  const transformed = base.map((pc) => mod12(pc + shift));
  return {
    ...cell,
    transformedPitchClasses: transformed,
    transformationTag: `T+${shift} (Act ${actIndex + 1} Mutation)`,
  };
}

/**
 * Constructs a 2-bar (4-chord) Neo-Riemannian parsimonious pivot bridge
 * modulating smoothly from fromKey into toKey.
 */
export function generateNeoRiemannianPivotBridge(
  fromKey: string,
  toKey: string,
  tempo = 84
): PivotBridgeSpec {
  const startPc = KEY_TO_PC[fromKey] ?? 2;
  const targetPc = KEY_TO_PC[toKey] ?? 8;

  const mid1 = mod12(startPc + 4); // L mediant step
  const mid2 = mod12(targetPc + 7); // Dominant preparation into target

  const mkChord = (
    measure: number,
    pc: number,
    quality: "major" | "minor",
    op: string,
    overrideName?: string
  ): ChordEvent => {
    const name = overrideName ?? PC_TO_FLAT[pc];
    return {
      measure,
      rootMidi: 48 + pc,
      symbol: `${name}${quality === "minor" ? "m" : ""}`,
      quality,
      operation: op,
      tones: [pc, mod12(pc + (quality === "major" ? 4 : 3)), mod12(pc + 7)],
    };
  };

  const chords: ChordEvent[] = [
    mkChord(0, startPc, "minor", "I", fromKey),
    mkChord(0, mid1, "major", "L"),
    mkChord(1, mid2, "major", "PL"),
    mkChord(1, targetPc, "minor", "PLP", toKey),
  ];

  return {
    fromKey,
    toKey,
    tempo,
    barCount: 2,
    chords,
    description: `2-bar Neo-Riemannian pivot modulating ${fromKey} → ${toKey} via L · PL · PLP`,
  };
}

/**
 * Computes bounded multi-act psychometric continuity across all scenes, applying
 * gamma trauma carryover, act-boundary catharsis, leitmotif mutations, and
 * downstream counterfactual perturbations.
 */
export function computeMultiActContinuityChain(args: {
  scenes: PlayScene[];
  basePsychometrics: PsychometricState;
  actors: ActorConfig[];
  continuityGamma?: number;
  perturbations?: PerturbationEvent[];
  keyRoot?: string;
}): {
  chain: MultiActSceneContinuity[];
  impact: CounterfactualImpactSummary;
} {
  const scenes = args.scenes ?? [];
  const gamma = Math.max(0.5, Math.min(0.85, args.continuityGamma ?? 0.72));
  const perturbations = args.perturbations ?? [];
  const keyRoot = args.keyRoot ?? "D";

  const baseCells = args.actors.map((a, idx) =>
    deriveActorLeitmotifCell(a, idx, keyRoot)
  );

  let prevActLabel = "";
  let actIndex = -1;
  let carriedTrauma = 0;
  let priorLyapunov = computeLyapunovExponent(args.basePsychometrics);

  // Persistent counterfactual overrides propagated downstream
  const discourseOverrides = new Map<string, LacanianDiscourse>();
  const dyadOverrides = new Map<string, { kind: "sever_gottman" | "reconcile_gottman"; source: string; target: string; magnitude: number }>();

  let divergedScenes = 0;
  let maxTraumaDelta = 0;
  let alteredDyads = 0;
  let discourseInversions = 0;
  let scansionCuts = 0;

  const countedDyadPerturbIds = new Set<string>();
  const countedDiscoursePerturbIds = new Set<string>();
  const countedScansionPerturbIds = new Set<string>();

  const chain: MultiActSceneContinuity[] = scenes.map((sc, idx) => {
    const actLabel = (sc.act || "Act I").trim();
    const isActBoundary = idx > 0 && actLabel.toLowerCase() !== prevActLabel.toLowerCase();
    if (idx === 0 || isActBoundary) {
      actIndex += 1;
      prevActLabel = actLabel;
    }

    const basePsych: PsychometricState = sc.psychometrics
      ? JSON.parse(JSON.stringify(sc.psychometrics))
      : JSON.parse(JSON.stringify(args.basePsychometrics));

    // Apply act-boundary catharsis attenuation (22% relief across intermission)
    const catharsisRelief = isActBoundary ? carriedTrauma * 0.28 + 0.08 : 0;
    const carriedDelta = Number(
      Math.max(0, carriedTrauma * gamma - catharsisRelief).toFixed(3)
    );

    // Gather perturbations effective at this scene (current or carried forward)
    const scenePerturbs = perturbations.filter((p) => p.sceneIndex === idx);
    const activePerturbationIds: string[] = [];
    const forcedScansionMeasures: number[] = [];
    let shockBoost = 0;

    for (const p of scenePerturbs) {
      activePerturbationIds.push(p.id);
      if (p.kind === "trauma_shock") {
        shockBoost += clamp01(p.magnitude) * 0.28;
      } else if (p.kind === "thom_scansion_cut") {
        forcedScansionMeasures.push(Math.max(0, Math.floor(p.measureIndex)));
        shockBoost += clamp01(p.magnitude) * 0.14;
        if (!countedScansionPerturbIds.has(p.id)) {
          countedScansionPerturbIds.add(p.id);
          scansionCuts += 1;
        }
      } else if (p.kind === "invert_discourse" && p.actorId && p.newDiscourse) {
        discourseOverrides.set(p.actorId, p.newDiscourse);
        if (!countedDiscoursePerturbIds.has(p.id)) {
          countedDiscoursePerturbIds.add(p.id);
          discourseInversions += 1;
        }
      } else if (
        (p.kind === "sever_gottman" || p.kind === "reconcile_gottman") &&
        p.sourceActorName &&
        p.targetActorName
      ) {
        const key = [p.sourceActorName.toLowerCase(), p.targetActorName.toLowerCase()]
          .sort()
          .join("::");
        dyadOverrides.set(key, {
          kind: p.kind,
          source: p.sourceActorName,
          target: p.targetActorName,
          magnitude: clamp01(p.magnitude),
        });
        if (!countedDyadPerturbIds.has(p.id)) {
          countedDyadPerturbIds.add(p.id);
          alteredDyads += 1;
        }
      }
    }

    // Bounded effective psychometrics
    const rawTrauma = clamp01(basePsych.trauma + carriedDelta * 0.32 + shockBoost);
    const rawEntropy = clamp01(
      basePsych.entropy + carriedDelta * 0.18 + shockBoost * 0.55
    );
    const rawStability = clamp01(
      basePsych.stability - shockBoost * 0.45 + (isActBoundary ? 0.06 : 0)
    );

    const effectivePsychometrics: PsychometricState = {
      trauma: Number(rawTrauma.toFixed(2)),
      entropy: Number(rawEntropy.toFixed(2)),
      stability: Number(rawStability.toFixed(2)),
      rsi: {
        real: Number(clamp01(basePsych.rsi.real + shockBoost * 0.25).toFixed(2)),
        symbolic: Number(clamp01(basePsych.rsi.symbolic - shockBoost * 0.12).toFixed(2)),
        imaginary: Number(clamp01(basePsych.rsi.imaginary - shockBoost * 0.1).toFixed(2)),
      },
      disc: { ...basePsych.disc },
    };

    const traumaDeltaFromBase = Math.max(
      0,
      effectivePsychometrics.trauma - basePsych.trauma
    );
    if (
      activePerturbationIds.length > 0 ||
      discourseOverrides.size > 0 ||
      dyadOverrides.size > 0 ||
      traumaDeltaFromBase > 0.01
    ) {
      if (perturbations.length > 0 && idx >= Math.min(...perturbations.map((p) => p.sceneIndex))) {
        divergedScenes += 1;
      }
    }
    if (traumaDeltaFromBase > maxTraumaDelta) {
      maxTraumaDelta = Number(traumaDeltaFromBase.toFixed(2));
    }

    // Apply persistent discourse inversions to actors
    const effectiveActors: ActorConfig[] = args.actors.map((a) => {
      const override = discourseOverrides.get(a.id);
      return override ? { ...a, discourse: override } : { ...a };
    });

    // Apply persistent Gottman dyad overrides to scene interactions
    const effectiveInteractions: DialecticalInteraction[] = [
      ...(sc.interactions ?? []).map((e) => ({ ...e })),
    ];
    for (const [, ov] of dyadOverrides) {
      const existingIdx = effectiveInteractions.findIndex(
        (e) =>
          (e.source.toLowerCase() === ov.source.toLowerCase() &&
            e.target.toLowerCase() === ov.target.toLowerCase()) ||
          (e.source.toLowerCase() === ov.target.toLowerCase() &&
            e.target.toLowerCase() === ov.source.toLowerCase())
      );
      const nextEdge: DialecticalInteraction = {
        id: `cf_${ov.source}_${ov.target}`,
        source: ov.source,
        target: ov.target,
        relationType: ov.kind === "sever_gottman" ? "tension_bond" : "alliance",
        dissonance:
          ov.kind === "sever_gottman"
            ? Number(clamp01(0.75 + ov.magnitude * 0.25).toFixed(2))
            : Number(clamp01(0.25 - ov.magnitude * 0.18).toFixed(2)),
        tone:
          ov.kind === "sever_gottman"
            ? "counterfactual severed hostility"
            : "counterfactual harmonic reconciliation",
        pace: ov.kind === "sever_gottman" ? "allegro" : "adagio",
        biasesExploited: [],
        summary: `${ov.source} ↔ ${ov.target} (${ov.kind})`,
      };
      if (existingIdx >= 0) {
        effectiveInteractions[existingIdx] = nextEdge;
      } else {
        effectiveInteractions.push(nextEdge);
      }
    }

    // Transform 4-note leitmotifs across acts
    const leitmotifs = baseCells.map((cell) =>
      transformLeitmotifAcrossScenes(
        cell,
        actIndex,
        effectivePsychometrics.trauma,
        discourseOverrides.has(cell.actorId)
      )
    );
    const leitmotifMap: Record<string, number[]> = {};
    for (const lm of leitmotifs) {
      leitmotifMap[lm.actorId] = lm.transformedPitchClasses;
    }

    const lyapunov = computeLyapunovExponent(effectivePsychometrics);
    const prevLyap = priorLyapunov;
    priorLyapunov = lyapunov;
    carriedTrauma = effectivePsychometrics.trauma * 0.45 + shockBoost;

    return {
      sceneIndex: idx,
      sceneId: sc.id ?? `scene-${idx}`,
      actIndex,
      actLabel,
      sceneLabel: `${sc.sceneNumber || `Scene ${idx + 1}`} — ${sc.title}`,
      basePsychometrics: basePsych,
      effectivePsychometrics,
      finalTrauma: effectivePsychometrics.trauma,
      carriedTraumaDelta: carriedDelta,
      actBoundaryCatharsisApplied: isActBoundary,
      activePerturbationIds,
      forcedScansionMeasures,
      effectiveActors,
      effectiveInteractions,
      leitmotifs,
      leitmotifMap,
      priorLyapunov: prevLyap,
      lyapunov,
    };
  });

  return {
    chain,
    impact: {
      divergedScenes,
      maxTraumaDelta,
      alteredDyads,
      discourseInversions,
      scansionCuts,
    },
  };
}
