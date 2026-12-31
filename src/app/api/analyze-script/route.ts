import { NextRequest, NextResponse } from "next/server";
import { Type } from "@google/genai";
import { runWithGeminiQuota } from "@/lib/server/api-quota-guard";
import {
  FLAGSHIP_GEMINI_MODELS,
  formatGeminiError,
  getGeminiClient,
} from "@/lib/server/gemini-client";
import {
  INSTRUMENTS,
  KEY_ROOTS,
  ORCHESTRATION_STYLES,
  TIME_SIGNATURES,
  VOCAL_STYLES,
  analyzeTextPsychometrics,
  reconcileActorsWithScenes,
  type CognitiveBiasProfile,
  type DarkTriadProfile,
  type LacanianDiscourse,
  type OCEANProfile,
  type PsychometricState,
  type VocalStyle,
} from "@/lib/psychometric-calculus";
import {
  parseRawPlayText,
  sanitizeSpokenLine,
  type DialecticalInteraction,
  type DialogueTurn,
  type PlayScene,
} from "@/lib/play-script-parser";
import {
  deriveDefaultBiases,
  deriveDefaultDarkTriad,
  deriveDefaultOceanFromDisc,
} from "@/lib/p57-dialectic";

export const maxDuration = 300;

const VALID_DISCOURSES: LacanianDiscourse[] = [
  "Master",
  "University",
  "Hysteric",
  "Analyst",
];

const VALID_PACES = ["largo", "adagio", "andante", "allegro", "presto"] as const;
const VALID_TRANSITIONS = [
  "normal",
  "interruption",
  "dramatic_beat",
  "catastrophe_silence",
] as const;
const VALID_VOCAL_BURSTS = ["none", "breath", "gasp", "laugh", "sigh"] as const;
const VALID_RELATIONS = [
  "explicit_address",
  "implicit_reference",
  "tension_bond",
] as const;

const clamp01 = (v: unknown, fallback = 0.5): number => {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Number(Math.max(0, Math.min(1, n)).toFixed(2));
};

function normalizePsychometrics(
  raw: Record<string, unknown> | undefined,
  baselineText?: string
): PsychometricState {
  const baseline = analyzeTextPsychometrics(baselineText ?? "");
  const rsi = (raw?.rsi as Record<string, unknown>) ?? {};
  const disc = (raw?.disc as Record<string, unknown>) ?? {};
  const rawReal = clamp01(rsi.real, baseline.rsi.real);
  const rawSymbolic = clamp01(rsi.symbolic, baseline.rsi.symbolic);
  const rawImaginary = clamp01(rsi.imaginary, baseline.rsi.imaginary);
  const rsiSum = rawReal + rawSymbolic + rawImaginary;
  const normalizedRsi =
    rsiSum > 0.001
      ? {
          real: Number((rawReal / rsiSum).toFixed(2)),
          symbolic: Number((rawSymbolic / rsiSum).toFixed(2)),
          imaginary: Number(
            Math.max(
              0,
              1 -
                Number((rawReal / rsiSum).toFixed(2)) -
                Number((rawSymbolic / rsiSum).toFixed(2))
            ).toFixed(2)
          ),
        }
      : baseline.rsi;

  return {
    trauma: clamp01(raw?.trauma, baseline.trauma),
    entropy: clamp01(raw?.entropy, baseline.entropy),
    stability: clamp01(raw?.stability, baseline.stability),
    rsi: normalizedRsi,
    disc: {
      D: clamp01(disc.D, baseline.disc.D),
      I: clamp01(disc.I, baseline.disc.I),
      S: clamp01(disc.S, baseline.disc.S),
      C: clamp01(disc.C, baseline.disc.C),
    },
  };
}

export async function POST(req: NextRequest) {
  return runWithGeminiQuota(req, "analyze_script", () => handlePost(req));
}

async function handlePost(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      rawText?: string;
      fileName?: string;
    };

    const rawText = typeof body.rawText === "string" ? body.rawText.trim() : "";
    if (!rawText || rawText.length < 15) {
      return NextResponse.json(
        {
          error:
            "Please provide a dramatic script, play text, or scene excerpt (at least 15 characters).",
        },
        { status: 400 }
      );
    }

    const structural = parseRawPlayText(rawText);

    const validStyleIds = ORCHESTRATION_STYLES.map((s) => s.id);
    const validInstrumentIds = INSTRUMENTS.map((i) => i.id);
    const validKeyRoots = [...KEY_ROOTS];
    const validTimeSigs = [...TIME_SIGNATURES];
    const validVocalStyles = VOCAL_STYLES.map((v) => v.id);

    const ai = getGeminiClient();
    const scriptExcerptForModel = rawText.slice(0, 250000);

    const prompt = [
      `You are a senior dramaturge and McKenney-Lacan P57 psychometric musicologist analyzing an entire dramatic play for professional theatrical & musical realization.`,
      body.fileName ? `Uploaded source file: ${body.fileName}` : "",
      `CRITICAL THEATRICAL PARSING & PSYCHOMETRIC RULES:`,
      `1. Extract the overarching play introduction (playIntro) and physical setting (playSetting). These inform orchestral mood ONLY and are NEVER spoken or sung aloud.`,
      `2. Segment the entire script into ALL distinct scenes in order (up to 25 scenes). For EACH scene extract:`,
      `   - act, sceneNumber, title, intro (silent), setting (silent), stageDirections (array of silent blocking/lighting/entrance/exit cues — NEVER voiced)`,
      `   - dialogueLines: array of { speaker, targetSpeaker, cueDirection, tone, pace, activeBiases, dramaticBeat, transitionType, vocalBurst, linePsychometrics, text } where:`,
      `       * speaker = assigned role/character name ONLY (never inside text)`,
      `       * targetSpeaker = who the line is addressed to or directed against (optional)`,
      `       * cueDirection = any parenthetical delivery cue (never inside text)`,
      `       * tone = concise dramatic emotional/rhetorical tone (e.g. "suspicious interrogation", "pleading lament", "commanding edict")`,
      `       * pace = one of ["largo", "adagio", "andante", "allegro", "presto"]`,
      `       * activeBiases = up to 3 Kahneman-Tversky cognitive biases active in that utterance (e.g. "Authority Bias", "Confirmation Bias", "Anchoring", "Scarcity Bias", "Sunk Cost", "Optimism Bias", "Affect Heuristic")`,
      `       * dramaticBeat = 2-4 word label for this line's emotional beat (e.g. "hushed dread", "sudden accusation", "tragic rupture", "quiet resolve")`,
      `       * transitionType = one of ["normal", "interruption", "dramatic_beat", "catastrophe_silence"] indicating how this line transitions into the next`,
      `       * vocalBurst = one of ["none", "breath", "gasp", "laugh", "sigh"] when an organic actor breath/gasp/sigh/laugh genuinely fits the moment (use "none" on most lines)`,
      `       * linePsychometrics = { trauma, entropy, stability } in 0..1 tracing this specific line's real emotional arc across the scene (MUST vary dynamically across lines — rising at conflict/revelations and settling at resolutions!)`,
      `       * text = ONLY the pure words actually spoken or sung aloud in a professional performance. ZERO character names, ZERO colons, ZERO [brackets], ZERO (parentheses), ZERO stage directions!`,
      `   - interactions: array of 1 to 6 directed dialectical interactions in that scene ({ source, target, relationType, dissonance, tone, pace, biasesExploited, summary }) where relationType is one of ["explicit_address", "implicit_reference", "tension_bond"] and dissonance is 0..1.`,
      `   - psychometrics: scene-specific McKenney-Lacan vector (trauma, entropy, stability, rsi, disc in 0..1).`,
      `3. Extract the cast roster (actors, 1 to 12 characters) with:`,
      `   - role description and best-fit instrumentId from: ${validInstrumentIds.join(", ")}`,
      `   - disc (D, I, S, C in 0..1)`,
      `   - ocean (Big Five O, C, E, A, N in 0..1)`,
      `   - darkTriad (machiavellianism, narcissism, psychopathy in 0..1 per RSCH-33)`,
      `   - biases (authority, scarcity, confirmation, anchoring, optimism, sunkCost, affectHeuristic in 0..1 per RSCH-34)`,
      `   - discourse: Lacanian Discourse structure from ["Master", "University", "Hysteric", "Analyst"] per RSCH-37.`,
      `4. Recommend overall styleId from [${validStyleIds.join(", ")}] (choose the musical genre that truly fits the play's aesthetic — classical, opera, jazz noir, folk ballad, electronic ambient, art rock, etc.), keyRoot from [${validKeyRoots.join(", ")}], timeSignature from [${validTimeSigs.join(", ")}], singText (boolean), and vocalStyle from [${validVocalStyles.join(", ")}].`,
      `DRAMATIC SCRIPT TEXT:\n"""\n${scriptExcerptForModel}\n"""`,
    ]
      .filter(Boolean)
      .join("\n\n");

    const psychometricSchema = {
      type: Type.OBJECT,
      properties: {
        trauma: { type: Type.NUMBER },
        entropy: { type: Type.NUMBER },
        stability: { type: Type.NUMBER },
        rsi: {
          type: Type.OBJECT,
          properties: {
            real: { type: Type.NUMBER },
            symbolic: { type: Type.NUMBER },
            imaginary: { type: Type.NUMBER },
          },
          required: ["real", "symbolic", "imaginary"],
        },
        disc: {
          type: Type.OBJECT,
          properties: {
            D: { type: Type.NUMBER },
            I: { type: Type.NUMBER },
            S: { type: Type.NUMBER },
            C: { type: Type.NUMBER },
          },
          required: ["D", "I", "S", "C"],
        },
      },
      required: ["trauma", "entropy", "stability", "rsi", "disc"],
    };

    const response = await ai.models.generateContent({
      model: FLAGSHIP_GEMINI_MODELS.deepAnalysis,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            author: { type: Type.STRING },
            theme: { type: Type.STRING },
            playIntro: { type: Type.STRING },
            playSetting: { type: Type.STRING },
            rationale: { type: Type.STRING },
            styleId: { type: Type.STRING },
            keyRoot: { type: Type.STRING },
            timeSignature: { type: Type.STRING },
            singText: { type: Type.BOOLEAN },
            vocalStyle: { type: Type.STRING },
            psychometrics: psychometricSchema,
            actors: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  name: { type: Type.STRING },
                  role: { type: Type.STRING },
                  instrumentId: { type: Type.STRING },
                  discourse: { type: Type.STRING },
                  disc: {
                    type: Type.OBJECT,
                    properties: {
                      D: { type: Type.NUMBER },
                      I: { type: Type.NUMBER },
                      S: { type: Type.NUMBER },
                      C: { type: Type.NUMBER },
                    },
                    required: ["D", "I", "S", "C"],
                  },
                  ocean: {
                    type: Type.OBJECT,
                    properties: {
                      O: { type: Type.NUMBER },
                      C: { type: Type.NUMBER },
                      E: { type: Type.NUMBER },
                      A: { type: Type.NUMBER },
                      N: { type: Type.NUMBER },
                    },
                    required: ["O", "C", "E", "A", "N"],
                  },
                  darkTriad: {
                    type: Type.OBJECT,
                    properties: {
                      machiavellianism: { type: Type.NUMBER },
                      narcissism: { type: Type.NUMBER },
                      psychopathy: { type: Type.NUMBER },
                    },
                    required: ["machiavellianism", "narcissism", "psychopathy"],
                  },
                  biases: {
                    type: Type.OBJECT,
                    properties: {
                      authority: { type: Type.NUMBER },
                      scarcity: { type: Type.NUMBER },
                      confirmation: { type: Type.NUMBER },
                      anchoring: { type: Type.NUMBER },
                      optimism: { type: Type.NUMBER },
                      sunkCost: { type: Type.NUMBER },
                      affectHeuristic: { type: Type.NUMBER },
                    },
                    required: [
                      "authority",
                      "scarcity",
                      "confirmation",
                      "anchoring",
                      "optimism",
                      "sunkCost",
                      "affectHeuristic",
                    ],
                  },
                },
                required: [
                  "name",
                  "role",
                  "instrumentId",
                  "disc",
                  "ocean",
                  "darkTriad",
                  "biases",
                  "discourse",
                ],
              },
            },
            scenes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  act: { type: Type.STRING },
                  sceneNumber: { type: Type.STRING },
                  title: { type: Type.STRING },
                  intro: { type: Type.STRING },
                  setting: { type: Type.STRING },
                  stageDirections: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  dialogueLines: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        speaker: { type: Type.STRING },
                        targetSpeaker: { type: Type.STRING },
                        cueDirection: { type: Type.STRING },
                        tone: { type: Type.STRING },
                        pace: { type: Type.STRING },
                        activeBiases: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                        },
                        dramaticBeat: { type: Type.STRING },
                        transitionType: { type: Type.STRING },
                        vocalBurst: { type: Type.STRING },
                        linePsychometrics: {
                          type: Type.OBJECT,
                          properties: {
                            trauma: { type: Type.NUMBER },
                            entropy: { type: Type.NUMBER },
                            stability: { type: Type.NUMBER },
                          },
                          required: ["trauma", "entropy", "stability"],
                        },
                        text: { type: Type.STRING },
                      },
                      required: ["speaker", "text"],
                    },
                  },
                  interactions: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        source: { type: Type.STRING },
                        target: { type: Type.STRING },
                        relationType: { type: Type.STRING },
                        dissonance: { type: Type.NUMBER },
                        tone: { type: Type.STRING },
                        pace: { type: Type.STRING },
                        biasesExploited: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                        },
                        summary: { type: Type.STRING },
                      },
                      required: [
                        "source",
                        "target",
                        "relationType",
                        "dissonance",
                        "tone",
                        "pace",
                        "summary",
                      ],
                    },
                  },
                  psychometrics: psychometricSchema,
                  styleId: { type: Type.STRING },
                  keyRoot: { type: Type.STRING },
                  timeSignature: { type: Type.STRING },
                },
                required: [
                  "act",
                  "sceneNumber",
                  "title",
                  "stageDirections",
                  "dialogueLines",
                  "psychometrics",
                ],
              },
            },
          },
          required: [
            "title",
            "author",
            "theme",
            "playIntro",
            "playSetting",
            "rationale",
            "styleId",
            "keyRoot",
            "timeSignature",
            "singText",
            "vocalStyle",
            "psychometrics",
            "actors",
            "scenes",
          ],
        },
      },
    });

    const text = response.text;
    if (!text) {
      return NextResponse.json(
        { error: "Script validation returned an empty response." },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(text) as Record<string, unknown>;
    const overallPsych = normalizePsychometrics(
      parsed.psychometrics as Record<string, unknown>,
      rawText
    );

    const styleId = validStyleIds.includes(String(parsed.styleId))
      ? String(parsed.styleId)
      : "full_orchestra";
    const keyRoot = validKeyRoots.includes(
      String(parsed.keyRoot) as (typeof KEY_ROOTS)[number]
    )
      ? String(parsed.keyRoot)
      : "D";
    const timeSignature = validTimeSigs.includes(
      String(parsed.timeSignature) as (typeof TIME_SIGNATURES)[number]
    )
      ? String(parsed.timeSignature)
      : "4/4";
    const vocalStyle: VocalStyle = validVocalStyles.includes(
      String(parsed.vocalStyle) as VocalStyle
    )
      ? (String(parsed.vocalStyle) as VocalStyle)
      : "art_song";

    const rawActors = Array.isArray(parsed.actors) ? parsed.actors : [];
    const actors = rawActors.slice(0, 12).map((a: Record<string, unknown>, idx) => {
      const name = String(a.name || `Character ${idx + 1}`).slice(0, 60);
      const discRaw = (a.disc as Record<string, unknown>) ?? {};
      const disc = {
        D: clamp01(discRaw.D, 0.5),
        I: clamp01(discRaw.I, 0.5),
        S: clamp01(discRaw.S, 0.5),
        C: clamp01(discRaw.C, 0.5),
      };
      const defaultOcean = deriveDefaultOceanFromDisc(disc);
      const oceanRaw = (a.ocean as Record<string, unknown>) ?? {};
      const ocean: OCEANProfile = {
        O: clamp01(oceanRaw.O, defaultOcean.O),
        C: clamp01(oceanRaw.C, defaultOcean.C),
        E: clamp01(oceanRaw.E, defaultOcean.E),
        A: clamp01(oceanRaw.A, defaultOcean.A),
        N: clamp01(oceanRaw.N, defaultOcean.N),
      };
      const defaultDt = deriveDefaultDarkTriad(disc);
      const dtRaw = (a.darkTriad as Record<string, unknown>) ?? {};
      const darkTriad: DarkTriadProfile = {
        machiavellianism: clamp01(dtRaw.machiavellianism, defaultDt.machiavellianism),
        narcissism: clamp01(dtRaw.narcissism, defaultDt.narcissism),
        psychopathy: clamp01(dtRaw.psychopathy, defaultDt.psychopathy),
      };
      const defaultBias = deriveDefaultBiases(disc);
      const biasRaw = (a.biases as Record<string, unknown>) ?? {};
      const biases: CognitiveBiasProfile = {
        authority: clamp01(biasRaw.authority, defaultBias.authority),
        scarcity: clamp01(biasRaw.scarcity, defaultBias.scarcity),
        confirmation: clamp01(biasRaw.confirmation, defaultBias.confirmation),
        anchoring: clamp01(biasRaw.anchoring, defaultBias.anchoring),
        optimism: clamp01(biasRaw.optimism, defaultBias.optimism),
        sunkCost: clamp01(biasRaw.sunkCost, defaultBias.sunkCost),
        affectHeuristic: clamp01(
          biasRaw.affectHeuristic,
          defaultBias.affectHeuristic
        ),
      };
      const discourseRaw = String(a.discourse || "");
      const discourse: LacanianDiscourse = VALID_DISCOURSES.includes(
        discourseRaw as LacanianDiscourse
      )
        ? (discourseRaw as LacanianDiscourse)
        : disc.D >= 0.7
        ? "Master"
        : disc.C >= 0.7
        ? "University"
        : "Hysteric";

      const inst = validInstrumentIds.includes(String(a.instrumentId))
        ? String(a.instrumentId)
        : validInstrumentIds[idx % validInstrumentIds.length];

      return {
        id:
          String(a.id || name)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "_")
            .slice(0, 40) || `actor_${idx + 1}`,
        name,
        role: String(a.role || "Dramatic Voice").slice(0, 80),
        instrumentId: inst,
        disc,
        ocean,
        darkTriad,
        biases,
        discourse,
      };
    });

    if (actors.length === 0) {
      actors.push({
        id: "protagonist",
        name: structural.detectedSpeakers[0] || "Protagonist",
        role: "Lead Dramatic Voice",
        instrumentId: "cello",
        disc: overallPsych.disc,
        ocean: deriveDefaultOceanFromDisc(overallPsych.disc),
        darkTriad: deriveDefaultDarkTriad(overallPsych.disc),
        biases: deriveDefaultBiases(overallPsych.disc),
        discourse: "Hysteric",
      });
    }

    const rawScenes = Array.isArray(parsed.scenes) ? parsed.scenes : [];
    const scenes: PlayScene[] = rawScenes
      .slice(0, 35)
      .map((s: Record<string, unknown>, sIdx) => {
        const sceneDirs = Array.isArray(s.stageDirections)
          ? s.stageDirections
              .map((d) => String(d).replace(/^[\[(]+|[\])]+$/g, "").trim())
              .filter(Boolean)
              .slice(0, 20)
          : [];

        const rawLines = Array.isArray(s.dialogueLines) ? s.dialogueLines : [];
        const cleanTurns: DialogueTurn[] = [];

        rawLines.forEach((dl: Record<string, unknown>, lIdx) => {
          const sanitized = sanitizeSpokenLine(String(dl.text ?? ""));
          const speaker =
            String(dl.speaker ?? "").trim() ||
            sanitized.speaker ||
            actors[0].name;
          const cueDirection = [
            String(dl.cueDirection ?? "").replace(/^[\[(]+|[\])]+$/g, "").trim(),
            sanitized.cueDirection,
          ]
            .filter(Boolean)
            .join("; ");

          if (cueDirection && !sceneDirs.includes(`${speaker}: ${cueDirection}`)) {
            sceneDirs.push(`${speaker}: ${cueDirection}`);
          }

          const paceRaw = String(dl.pace || "").toLowerCase();
          const pace = VALID_PACES.includes(
            paceRaw as (typeof VALID_PACES)[number]
          )
            ? (paceRaw as DialogueTurn["pace"])
            : undefined;

          const activeBiases = Array.isArray(dl.activeBiases)
            ? dl.activeBiases
                .map((b) => String(b).trim())
                .filter(Boolean)
                .slice(0, 3)
            : undefined;

          const transitionRaw = String(dl.transitionType || "").toLowerCase();
          const transitionType = VALID_TRANSITIONS.includes(
            transitionRaw as (typeof VALID_TRANSITIONS)[number]
          )
            ? (transitionRaw as DialogueTurn["transitionType"])
            : undefined;

          const burstRaw = String(dl.vocalBurst || "").toLowerCase();
          const vocalBurst = VALID_VOCAL_BURSTS.includes(
            burstRaw as (typeof VALID_VOCAL_BURSTS)[number]
          )
            ? (burstRaw as DialogueTurn["vocalBurst"])
            : undefined;

          const rawLinePsych = dl.linePsychometrics as
            | Record<string, unknown>
            | undefined;
          const lineCalc = analyzeTextPsychometrics(sanitized.text);
          const linePsychometrics = rawLinePsych
            ? {
                trauma: clamp01(rawLinePsych.trauma, lineCalc.trauma),
                entropy: clamp01(rawLinePsych.entropy, lineCalc.entropy),
                stability: clamp01(rawLinePsych.stability, lineCalc.stability),
              }
            : {
                trauma: lineCalc.trauma,
                entropy: lineCalc.entropy,
                stability: lineCalc.stability,
              };

          if (sanitized.text) {
            cleanTurns.push({
              id: `sc-${sIdx + 1}-ln-${lIdx + 1}`,
              speaker,
              targetSpeaker: dl.targetSpeaker
                ? String(dl.targetSpeaker).trim().slice(0, 60)
                : undefined,
              cueDirection,
              tone: dl.tone ? String(dl.tone).trim().slice(0, 60) : undefined,
              pace,
              activeBiases:
                activeBiases && activeBiases.length > 0 ? activeBiases : undefined,
              dramaticBeat: dl.dramaticBeat
                ? String(dl.dramaticBeat).trim().slice(0, 60)
                : undefined,
              transitionType,
              vocalBurst,
              linePsychometrics,
              text: sanitized.text,
            });
          }
        });

        const rawInteractions = Array.isArray(s.interactions)
          ? s.interactions
          : [];
        const interactions: DialecticalInteraction[] = rawInteractions
          .slice(0, 8)
          .map((inter: Record<string, unknown>, iIdx) => {
            const relRaw = String(inter.relationType || "explicit_address");
            const relationType = VALID_RELATIONS.includes(
              relRaw as (typeof VALID_RELATIONS)[number]
            )
              ? (relRaw as DialecticalInteraction["relationType"])
              : "explicit_address";
            return {
              id: `sc-${sIdx + 1}-int-${iIdx + 1}`,
              source: String(inter.source || actors[0].name).slice(0, 60),
              target: String(
                inter.target || actors[1]?.name || actors[0].name
              ).slice(0, 60),
              relationType,
              dissonance: clamp01(inter.dissonance, 0.5),
              tone: String(inter.tone || "dramatic exchange").slice(0, 80),
              pace: String(inter.pace || "andante").slice(0, 30),
              biasesExploited: Array.isArray(inter.biasesExploited)
                ? inter.biasesExploited
                    .map((b) => String(b).trim())
                    .filter(Boolean)
                    .slice(0, 4)
                : [],
              summary: String(inter.summary || "").slice(0, 260),
            };
          });

        const sceneTextCorpus = [
          String(s.title ?? ""),
          String(s.intro ?? ""),
          String(s.setting ?? ""),
          ...sceneDirs,
          ...cleanTurns.map((t) => t.text),
        ]
          .filter(Boolean)
          .join("\n");
        const scenePsych = normalizePsychometrics(
          (s.psychometrics as Record<string, unknown>) ??
            (parsed.psychometrics as Record<string, unknown>),
          sceneTextCorpus || rawText
        );

        return {
          id: `scene-${sIdx + 1}`,
          act: String(s.act || "Act I").slice(0, 40),
          sceneNumber: String(s.sceneNumber || `Scene ${sIdx + 1}`).slice(0, 40),
          title: String(s.title || `Scene ${sIdx + 1}`).slice(0, 120),
          intro: String(s.intro ?? "").slice(0, 1200),
          setting: String(s.setting ?? "").slice(0, 1200),
          stageDirections: sceneDirs.slice(0, 24),
          dialogueLines: cleanTurns,
          interactions: interactions.length > 0 ? interactions : undefined,
          psychometrics: scenePsych,
          styleId: validStyleIds.includes(String(s.styleId))
            ? String(s.styleId)
            : styleId,
          keyRoot: validKeyRoots.includes(
            String(s.keyRoot) as (typeof KEY_ROOTS)[number]
          )
            ? String(s.keyRoot)
            : keyRoot,
          timeSignature: validTimeSigs.includes(
            String(s.timeSignature) as (typeof TIME_SIGNATURES)[number]
          )
            ? String(s.timeSignature)
            : timeSignature,
        };
      });

    const finalScenes: PlayScene[] =
      scenes.length > 0
        ? scenes
        : structural.scenes.length > 0
        ? structural.scenes.map((sc) => ({ ...sc, psychometrics: overallPsych }))
        : [
            {
              id: "scene-1",
              act: "Act I",
              sceneNumber: "Scene 1",
              title: String(parsed.title || "Scene 1"),
              intro: String(parsed.playIntro || ""),
              setting: String(parsed.playSetting || ""),
              stageDirections: [],
              dialogueLines: [
                {
                  id: "sc-1-ln-1",
                  speaker: actors[0].name,
                  cueDirection: "",
                  text: sanitizeSpokenLine(rawText).text || rawText.slice(0, 600),
                },
              ],
              psychometrics: overallPsych,
            },
          ];

    const reconciledActors = reconcileActorsWithScenes(actors, finalScenes);

    return NextResponse.json({
      title: String(parsed.title || body.fileName || "Untitled Dramatic Work").slice(
        0,
        200
      ),
      author: String(parsed.author || "Unattributed").slice(0, 150),
      theme: String(parsed.theme || "Dramatic Psychometric Study").slice(0, 160),
      playIntro: String(parsed.playIntro || structural.playIntro || "").slice(
        0,
        4000
      ),
      playSetting: String(
        parsed.playSetting || structural.playSetting || ""
      ).slice(0, 2000),
      rationale: String(parsed.rationale || "").slice(0, 2000),
      styleId,
      keyRoot,
      timeSignature,
      singText: Boolean(parsed.singText),
      vocalStyle,
      psychometrics: overallPsych,
      actors: reconciledActors,
      scenes: finalScenes,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
