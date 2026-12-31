import { NextRequest, NextResponse } from "next/server";
import {
  INSTRUMENTS,
  KEY_ROOTS,
  ORCHESTRATION_STYLES,
  TIME_SIGNATURES,
  evaluateMcKenneyLacanCalculus,
  generateOrchestratedScore,
  reconcileActorsWithScenes,
  type ActorConfig,
  type McKenneyLacanCalculusReport,
  type McKenneyLacanStyleModifier,
  type OrchestrationStyle,
  type PsychometricState,
} from "@/lib/psychometric-calculus";
import {
  formatSceneForDisplay,
  parseRawPlayText,
  sanitizeSpokenLine,
  type DialogueTurn,
  type PlayScene,
} from "@/lib/play-script-parser";
import { computeMultiActContinuityChain } from "@/lib/narrative-continuity";
import {
  buildDefaultTimbreConfig,
  getDefaultTimbrePresetForStyle,
  resolveInstrumentSynthMapping,
} from "@/lib/instrument-mapper";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const MAX_RAW_TEXT_CHARS = 2_000_000;
const MAX_SCENES = 200;
const MAX_ACTORS = 32;

interface ProcessPlayStyleInput {
  id?: string;
  rhythm?: { density?: number };
  harmony?: { tension?: number };
  texture?: { density?: number };
}

interface ProcessPlayRequestBody {
  rawText?: string;
  text?: string;
  title?: string;
  author?: string;
  theme?: string;
  styleId?: string;
  style?: ProcessPlayStyleInput | string;
  keyRoot?: string;
  timeSignature?: string;
  barCount?: number;
  calculusAuthority?: number;
  continuityGamma?: number;
  actors?: Partial<ActorConfig>[];
  scenes?: Partial<PlayScene>[];
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function resolveStyleModifier(
  styleObj: OrchestrationStyle,
  styleInput?: ProcessPlayStyleInput | string
): McKenneyLacanStyleModifier {
  const inputObj =
    styleInput && typeof styleInput === "object" ? styleInput : undefined;

  const baseRhythm = clamp((styleObj.baseTempo - 50) / 90, 0, 1);
  const baseHarmony =
    styleObj.harmonySystem === "dark_kinetic"
      ? 0.78
      : styleObj.harmonySystem === "romantic_neoriemannian"
      ? 0.65
      : styleObj.harmonySystem === "jazz_extended"
      ? 0.6
      : styleObj.harmonySystem === "baroque_functional"
      ? 0.52
      : 0.42;
  const baseTexture = clamp(1 - styleObj.reverbWet * 0.5 + baseRhythm * 0.2, 0, 1);

  const numOr = (val: unknown, fallback: number): number => {
    const n = Number(val);
    return Number.isFinite(n) ? clamp(n, 0, 1) : fallback;
  };

  return {
    rhythmDensity: numOr(inputObj?.rhythm?.density, baseRhythm),
    harmonyTension: numOr(inputObj?.harmony?.tension, baseHarmony),
    textureDensity: numOr(inputObj?.texture?.density, baseTexture),
  };
}

/**
 * Deterministic McKenney-Lacan psychometric analyzer for play scenes and lines.
 * Zero Math.random(): every parameter is computed from closed-form psychometric calculus.
 */
export function analyzePlayTextWithMcKenneyLacan(
  text: string,
  styleMod?: McKenneyLacanStyleModifier
): McKenneyLacanCalculusReport {
  return evaluateMcKenneyLacanCalculus(text, styleMod);
}

/**
 * Selects the optimal orchestral instrument for an actor deterministically from
 * their DISC profile, scene psychometrics (trauma, entropy, RSI), and genre ensemble.
 */
function selectDeterministicInstrumentForActor(
  actor: ActorConfig,
  scenePsych: PsychometricState,
  style: OrchestrationStyle,
  index: number
): string {
  if (
    actor.instrumentId &&
    INSTRUMENTS.some((inst) => inst.id === actor.instrumentId)
  ) {
    return actor.instrumentId;
  }

  const discEntries: Array<["D" | "I" | "S" | "C", number]> = [
    ["D", actor.disc.D],
    ["I", actor.disc.I],
    ["S", actor.disc.S],
    ["C", actor.disc.C],
  ];
  discEntries.sort((a, b) => b[1] - a[1]);
  const dominantDisc = discEntries[0][0];

  let bestId =
    style.recommendedInstruments[index % style.recommendedInstruments.length] ??
    INSTRUMENTS[index % INSTRUMENTS.length].id;
  let bestScore = -Infinity;

  for (const inst of INSTRUMENTS) {
    // 40% DISC affinity + 25% style recommendation + 20% RSI/Trauma register + 15% Entropy fit
    const discScore = inst.discAffinity === dominantDisc ? 1.0 : 0.35;
    const styleScore = style.recommendedInstruments.includes(inst.id) ? 1.0 : 0.3;
    const traumaScore =
      scenePsych.trauma >= 0.65 &&
      (inst.family === "brass" || inst.family === "percussion" || inst.clef === "bass")
        ? 1.0
        : scenePsych.trauma < 0.4 &&
          (inst.family === "strings" || inst.family === "woodwinds")
        ? 0.9
        : 0.55;
    const entropyScore =
      scenePsych.entropy >= 0.6 &&
      (inst.family === "woodwinds" || inst.family === "keyboard" || inst.family === "percussion")
        ? 0.95
        : 0.6;

    const total =
      discScore * 0.4 +
      styleScore * 0.25 +
      traumaScore * 0.2 +
      entropyScore * 0.15;

    if (total > bestScore) {
      bestScore = total;
      bestId = inst.id;
    }
  }

  return bestId;
}

const PROCESS_PLAY_RATE_WINDOW_MS = 60_000;
const PROCESS_PLAY_RATE_LIMIT = 45;

const processPlayRateState = globalThis as unknown as {
  __mpnProcessPlayRate?: Map<string, number[]>;
};

function checkProcessPlayRateLimit(req: NextRequest): {
  allowed: boolean;
  retryAfterSec?: number;
} {
  if (!processPlayRateState.__mpnProcessPlayRate) {
    processPlayRateState.__mpnProcessPlayRate = new Map<string, number[]>();
  }
  const map = processPlayRateState.__mpnProcessPlayRate;
  const forwarded = req.headers.get("x-forwarded-for");
  const ip =
    (forwarded ? forwarded.split(",")[0]?.trim() : null) ||
    req.headers.get("x-real-ip")?.trim() ||
    "local";

  const now = Date.now();
  const cutoff = now - PROCESS_PLAY_RATE_WINDOW_MS;
  const existing = (map.get(ip) ?? []).filter((ts) => ts > cutoff);

  if (existing.length >= PROCESS_PLAY_RATE_LIMIT) {
    const oldest = existing[0] ?? now;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldest + PROCESS_PLAY_RATE_WINDOW_MS - now) / 1000)
    );
    map.set(ip, existing);
    return { allowed: false, retryAfterSec };
  }

  existing.push(now);
  map.set(ip, existing);
  if (map.size > 1500) {
    for (const [k, list] of map.entries()) {
      if (list.length === 0 || list[list.length - 1] < cutoff) {
        map.delete(k);
      }
    }
  }
  return { allowed: true };
}

export async function POST(req: NextRequest) {
  const rate = checkProcessPlayRateLimit(req);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: "Too many play analysis requests. Please wait a moment before retrying.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rate.retryAfterSec ?? 30),
        },
      }
    );
  }

  try {
    const body = (await req.json()) as ProcessPlayRequestBody;

    const rawTextInput =
      typeof body.rawText === "string"
        ? body.rawText
        : typeof body.text === "string"
        ? body.text
        : "";
    const trimmedText = rawTextInput.trim();
    const hasScenesInput = Array.isArray(body.scenes) && body.scenes.length > 0;

    if (!hasScenesInput && trimmedText.length < 10) {
      return NextResponse.json(
        {
          error:
            "Provide dramatic play text (at least 10 characters) or structured scenes to process.",
        },
        { status: 400 }
      );
    }

    if (trimmedText.length > MAX_RAW_TEXT_CHARS) {
      return NextResponse.json(
        {
          error: `Play text exceeds maximum supported size (${MAX_RAW_TEXT_CHARS.toLocaleString()} characters).`,
        },
        { status: 413 }
      );
    }

    const requestedStyleId =
      typeof body.styleId === "string"
        ? body.styleId.trim()
        : typeof body.style === "string"
        ? body.style.trim()
        : typeof body.style?.id === "string"
        ? body.style.id.trim()
        : "";
    const resolvedStyle =
      ORCHESTRATION_STYLES.find((s) => s.id === requestedStyleId) ??
      ORCHESTRATION_STYLES[0];
    const styleMod = resolveStyleModifier(resolvedStyle, body.style);

    const keyRoot =
      typeof body.keyRoot === "string" &&
      (KEY_ROOTS as readonly string[]).includes(body.keyRoot)
        ? body.keyRoot
        : "D";
    const timeSignature =
      typeof body.timeSignature === "string" &&
      (TIME_SIGNATURES as readonly string[]).includes(body.timeSignature)
        ? body.timeSignature
        : resolvedStyle.defaultTimeSignature;
    const barCount = Math.max(
      4,
      Math.min(256, Math.round(Number(body.barCount) || 16))
    );
    const calculusAuthority = Number(
      clamp(
        Number.isFinite(Number(body.calculusAuthority))
          ? Number(body.calculusAuthority)
          : 0.65,
        0,
        1
      ).toFixed(2)
    );
    const continuityGamma = Number(
      clamp(
        Number.isFinite(Number(body.continuityGamma))
          ? Number(body.continuityGamma)
          : 0.72,
        0.5,
        0.85
      ).toFixed(2)
    );

    // Parse raw text into structured acts/scenes when scenes are not explicitly supplied
    const parsedPlay = trimmedText ? parseRawPlayText(trimmedText) : null;
    const baseScenes: PlayScene[] = hasScenesInput
      ? (body.scenes as Partial<PlayScene>[]).slice(0, MAX_SCENES).map((sc, idx) => ({
          id: String(sc.id || `scene-${idx + 1}`).slice(0, 80),
          act: String(sc.act || "Act I").slice(0, 60),
          sceneNumber: String(sc.sceneNumber || `Scene ${idx + 1}`).slice(0, 60),
          title: String(sc.title || `Scene ${idx + 1}`).slice(0, 160),
          intro: String(sc.intro || "").slice(0, 8000),
          setting: String(sc.setting || "").slice(0, 8000),
          stageDirections: Array.isArray(sc.stageDirections)
            ? sc.stageDirections.map((d) => String(d).trim()).filter(Boolean).slice(0, 120)
            : [],
          dialogueLines: Array.isArray(sc.dialogueLines)
            ? sc.dialogueLines
                .slice(0, 2000)
                .map((dl, lIdx): DialogueTurn => {
                  const clean = sanitizeSpokenLine(String(dl.text ?? ""));
                  return {
                    id: String(dl.id || `sc-${idx + 1}-ln-${lIdx + 1}`).slice(0, 80),
                    speaker: String(dl.speaker || "Narrator").trim().slice(0, 60),
                    cueDirection: String(dl.cueDirection || clean.cueDirection || "").slice(0, 160),
                    text: clean.text,
                  };
                })
                .filter((dl) => dl.text.length > 0)
            : [],
          interactions: Array.isArray(sc.interactions) ? sc.interactions : undefined,
          styleId: sc.styleId,
          keyRoot: sc.keyRoot,
          timeSignature: sc.timeSignature,
        }))
      : parsedPlay && parsedPlay.scenes.length > 0
      ? parsedPlay.scenes.slice(0, MAX_SCENES)
      : [
          {
            id: "scene-1",
            act: "Act I",
            sceneNumber: "Scene 1",
            title: String(body.title || "Scene 1").slice(0, 160),
            intro: parsedPlay?.playIntro || "",
            setting: parsedPlay?.playSetting || "",
            stageDirections: [],
            dialogueLines: [
              {
                id: "sc-1-ln-1",
                speaker: "Narrator",
                cueDirection: "",
                text: sanitizeSpokenLine(trimmedText).text || trimmedText.slice(0, 1200),
              },
            ],
          },
        ];

    // Evaluate genuine McKenney-Lacan calculus per scene and per spoken line
    const sceneCalculusReports: Array<{
      sceneId: string;
      calculus: McKenneyLacanCalculusReport;
    }> = [];

    const processedScenes: PlayScene[] = baseScenes.map((scene) => {
      const sceneCorpus = [
        scene.title,
        scene.intro,
        scene.setting,
        ...scene.stageDirections,
        ...scene.dialogueLines.map((l) => l.text),
      ]
        .filter(Boolean)
        .join("\n");

      const sceneReport = analyzePlayTextWithMcKenneyLacan(
        sceneCorpus || trimmedText,
        styleMod
      );
      sceneCalculusReports.push({ sceneId: scene.id, calculus: sceneReport });

      const enrichedLines: DialogueTurn[] = scene.dialogueLines.map((line) => {
        const lineCalc = analyzePlayTextWithMcKenneyLacan(line.text, styleMod);
        return {
          ...line,
          linePsychometrics: {
            trauma: lineCalc.psychometrics.trauma,
            entropy: lineCalc.psychometrics.entropy,
            stability: lineCalc.psychometrics.stability,
          },
        };
      });

      return {
        ...scene,
        dialogueLines: enrichedLines,
        psychometrics: sceneReport.psychometrics,
        styleId: scene.styleId ?? resolvedStyle.id,
        keyRoot: scene.keyRoot ?? keyRoot,
        timeSignature: scene.timeSignature ?? timeSignature,
      };
    });

    const overallCorpus =
      trimmedText || processedScenes.map((s) => formatSceneForDisplay(s)).join("\n\n");
    const overallReport = analyzePlayTextWithMcKenneyLacan(overallCorpus, styleMod);

    // Reconcile actors deterministically from dialogue speakers + optional input cast
    const inputActors: ActorConfig[] = Array.isArray(body.actors)
      ? body.actors.slice(0, MAX_ACTORS).map((a, idx) => ({
          id: String(a.id || `actor_${idx + 1}`).slice(0, 80),
          name: String(a.name || `Speaker ${idx + 1}`).trim().slice(0, 100),
          role: String(a.role || "Dramatic Voice").trim().slice(0, 120),
          disc: a.disc ?? overallReport.psychometrics.disc,
          ocean: a.ocean,
          darkTriad: a.darkTriad,
          biases: a.biases,
          discourse: a.discourse,
          instrumentId: String(a.instrumentId || ""),
          timbre: a.timbre,
          voiceName: a.voiceName,
          voicePersona: a.voicePersona,
          vocalProfile: a.vocalProfile,
        }))
      : [];

    const reconciledBase = reconcileActorsWithScenes(inputActors, processedScenes);
    const defaultTimbrePreset = getDefaultTimbrePresetForStyle(resolvedStyle.id);

    const processedActors: ActorConfig[] = reconciledBase.map((actor, idx) => {
      // Compute actor-specific McKenney-Lacan profile from that actor's own spoken lines
      const actorLines = processedScenes
        .flatMap((s) => s.dialogueLines)
        .filter(
          (l) => l.speaker.trim().toLowerCase() === actor.name.trim().toLowerCase()
        )
        .map((l) => l.text)
        .join(" ");

      const actorCalc = actorLines
        ? analyzePlayTextWithMcKenneyLacan(actorLines, styleMod)
        : overallReport;

      const enrichedActor: ActorConfig = {
        ...actor,
        disc: actorLines ? actorCalc.psychometrics.disc : actor.disc,
        ocean: actor.ocean ?? actorCalc.ocean,
        darkTriad: actor.darkTriad ?? actorCalc.darkTriad,
        biases: actor.biases ?? actorCalc.biases,
        discourse: actor.discourse ?? actorCalc.discourse,
        timbre: actor.timbre ?? buildDefaultTimbreConfig(defaultTimbrePreset),
      };

      const instrumentId = selectDeterministicInstrumentForActor(
        enrichedActor,
        actorCalc.psychometrics,
        resolvedStyle,
        idx
      );
      const resolvedMapping = resolveInstrumentSynthMapping({
        actorId: enrichedActor.id,
        instrumentId,
        timbre: enrichedActor.timbre,
        styleId: resolvedStyle.id,
        dominantRegister: actorCalc.dominantRegister,
      });

      return {
        ...enrichedActor,
        instrumentId: resolvedMapping.patchId,
        timbre: resolvedMapping.timbre,
      };
    });

    // Multi-act dynamical continuity chain (Lyapunov momentum & Borromean carry-over)
    const { chain: continuityChain } = computeMultiActContinuityChain({
      scenes: processedScenes,
      basePsychometrics: overallReport.psychometrics,
      actors: processedActors,
      continuityGamma,
      perturbations: [],
      keyRoot,
    });

    // Generate preview score for Scene 1 verifying McKenney-Lacan calculus integration
    const leadScene = processedScenes[0];
    const leadScore = generateOrchestratedScore({
      title: String(body.title || leadScene?.title || "Processed Dramatic Work").slice(
        0,
        200
      ),
      psychometrics: leadScene?.psychometrics ?? overallReport.psychometrics,
      styleId: resolvedStyle.id,
      actors: processedActors,
      keyRoot,
      timeSignature,
      barCount,
      lyricText: leadScene ? formatSceneForDisplay(leadScene) : overallCorpus,
      calculusAuthority,
    });

    return NextResponse.json({
      title: String(body.title || parsedPlay?.scenes[0]?.title || "Processed Dramatic Work").slice(
        0,
        200
      ),
      author: String(body.author || "Unattributed").slice(0, 150),
      theme: String(
        body.theme ||
          `McKenney-Lacan ${overallReport.dominantRegister} Register Study (${overallReport.discourse} Discourse)`
      ).slice(0, 160),
      playIntro: parsedPlay?.playIntro ?? "",
      playSetting: parsedPlay?.playSetting ?? "",
      styleId: resolvedStyle.id,
      keyRoot,
      timeSignature,
      barCount,
      psychometrics: overallReport.psychometrics,
      calculus: {
        engine: "mckenney-lacan-p57-deterministic",
        shannonEntropy: overallReport.shannonEntropy,
        lexicalDiversity: overallReport.lexicalDiversity,
        punctuationTurbulence: overallReport.punctuationTurbulence,
        borromeanStabilityIndex: overallReport.borromeanStabilityIndex,
        dominantRegister: overallReport.dominantRegister,
        lyapunovExponent: overallReport.lyapunovExponent,
        cuspAlpha: overallReport.cuspAlpha,
        cuspBeta: overallReport.cuspBeta,
        cuspDiscriminant: overallReport.cuspDiscriminant,
        inBifurcationZone: overallReport.inBifurcationZone,
        isingCouplingJ: overallReport.isingCouplingJ,
        couplingRegime: overallReport.couplingRegime,
        discourse: overallReport.discourse,
        seldonCrisisScore: overallReport.seldonCrisisScore,
        seldonAlert: overallReport.seldonAlert,
      },
      sceneCalculus: sceneCalculusReports.map(({ sceneId, calculus }) => ({
        sceneId,
        trauma: calculus.psychometrics.trauma,
        entropy: calculus.psychometrics.entropy,
        stability: calculus.psychometrics.stability,
        rsi: calculus.psychometrics.rsi,
        lyapunovExponent: calculus.lyapunovExponent,
        borromeanStabilityIndex: calculus.borromeanStabilityIndex,
        cuspAlpha: calculus.cuspAlpha,
        cuspBeta: calculus.cuspBeta,
        cuspDiscriminant: calculus.cuspDiscriminant,
        inBifurcationZone: calculus.inBifurcationZone,
        isingCouplingJ: calculus.isingCouplingJ,
        dominantRegister: calculus.dominantRegister,
        discourse: calculus.discourse,
        seldonAlert: calculus.seldonAlert,
      })),
      actors: processedActors,
      scenes: processedScenes,
      continuityChain,
      musicalSummary: {
        mode: leadScore.mode,
        tempo: leadScore.tempo,
        dynamicMarking: leadScore.dynamicMarking,
        dominantRegister: leadScore.dominantRegister,
        lyapunovExponent: leadScore.lyapunovExponent,
        dialecticTelemetry: leadScore.dialecticTelemetry,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to process play psychometrics.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
