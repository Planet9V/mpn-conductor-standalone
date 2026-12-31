import { NextRequest, NextResponse } from "next/server";
import { ThinkingLevel, Type } from "@google/genai";
import { runWithGeminiQuota } from "@/lib/server/api-quota-guard";
import {
  FLAGSHIP_GEMINI_MODELS,
  formatGeminiError,
  getGeminiClient,
} from "@/lib/server/gemini-client";
import type {
  AiComposedStavePayload,
  ChordEvent,
  PsychometricState,
} from "@/lib/psychometric-calculus";
import type {
  ConservatoryAdjudicationReport,
  CounterpointAuditReport,
} from "@/lib/practicum-musicality";

export const maxDuration = 300;

interface RefineRequestBody {
  title: string;
  keyRoot: string;
  mode: string;
  tempo: number;
  timeSignature: string;
  beatsPerMeasure: number;
  barCount: number;
  styleName?: string;
  psychometrics: PsychometricState;
  progression: ChordEvent[];
  actors: Array<{
    actorId: string;
    actorName: string;
    role: string;
    instrumentName: string;
    minMidi: number;
    maxMidi: number;
    vocalMode?: string;
    vocalFach?: string;
  }>;
  currentStaves: AiComposedStavePayload[];
  deterministicAudit?: CounterpointAuditReport;
  adjudication?: ConservatoryAdjudicationReport | null;
}

const REFINE_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    editorialNotes: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    staves: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          actorId: { type: Type.STRING },
          measures: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                measureIndex: { type: Type.INTEGER },
                lyricPhrase: { type: Type.STRING },
                notes: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      midi: { type: Type.INTEGER },
                      startBeat: { type: Type.NUMBER },
                      durationBeats: { type: Type.NUMBER },
                      velocity: { type: Type.INTEGER },
                    },
                    required: ["midi", "startBeat", "durationBeats", "velocity"],
                  },
                },
              },
              required: ["measureIndex", "notes"],
            },
          },
        },
        required: ["actorId", "measures"],
      },
    },
  },
  required: ["editorialNotes", "staves"],
};

export async function POST(req: NextRequest) {
  return runWithGeminiQuota(req, "score_refine", () => handlePost(req));
}

async function handlePost(req: NextRequest) {
  try {
    const body = (await req.json()) as RefineRequestBody;
    if (
      !body ||
      !Array.isArray(body.currentStaves) ||
      body.currentStaves.length === 0 ||
      !Array.isArray(body.actors) ||
      body.actors.length === 0
    ) {
      return NextResponse.json(
        { error: "Current staves and actors are required for orchestration refinement." },
        { status: 400 }
      );
    }

    const barCount = Math.max(4, Math.min(256, Number(body.barCount) || 16));
    const beatsPerMeasure = Math.max(
      2,
      Math.min(12, Number(body.beatsPerMeasure) || 4)
    );

    const prompt = [
      `You are an independent Conservatory Orchestrator & Counterpoint Editor performing Pass 3 Surgical Score Refinement.`,
      `Do NOT erase the piece's thematic identity or lyrics. Instead, refine the supplied draft score to resolve voice-leading, low-register spacing, vocal tessitura, and ensemble crowding defects while maximizing musical phrasing and McKenney-Lacan dramatic expression.`,
      ``,
      `WORK METADATA:`,
      `- Title: ${String(body.title || "Untitled Movement").slice(0, 160)}`,
      `- Key / Mode: ${body.keyRoot} ${body.mode}, ${body.tempo} BPM, ${body.timeSignature} (${barCount} bars, ${beatsPerMeasure} beats/bar)`,
      `- Style Idiom: ${body.styleName || "Chamber Orchestral"}`,
      `- Psychometrics: Trauma=${body.psychometrics?.trauma ?? 0.5}, Entropy=${body.psychometrics?.entropy ?? 0.5}, RSI=(R:${body.psychometrics?.rsi?.real ?? 0.33}, S:${body.psychometrics?.rsi?.symbolic ?? 0.34}, I:${body.psychometrics?.rsi?.imaginary ?? 0.33})`,
      `- Chord Progression: ${(body.progression ?? []).slice(0, barCount).map((c, i) => `m.${i + 1}:${c.symbol}(${c.operation})`).join(" | ")}`,
      ``,
      `ENSEMBLE & VOCAL LIMITS (strictly stay inside minMidi..maxMidi):`,
      JSON.stringify(body.actors.slice(0, 10)),
      ``,
      `DETERMINISTIC COUNTERPOINT DIAGNOSTICS:`,
      JSON.stringify(body.deterministicAudit ?? { clarityScore: 80, issues: [] }),
      ``,
      `PASS 2 GEMINI DECISIONS ADJUDICATION DIAGNOSTICS:`,
      JSON.stringify(
        body.adjudication
          ? {
              overallScore: body.adjudication.overallScore,
              recommendedIntervention: body.adjudication.recommendedIntervention,
              lowRegisterMudProb: body.adjudication.lowRegisterMudProb,
              contrapuntalCrowdingProb: body.adjudication.contrapuntalCrowdingProb,
              rubrics: body.adjudication.rubrics.map((r) => ({
                label: r.label,
                score: `${r.rawScore}/${r.maxScore}`,
              })),
            }
          : { note: "Direct conservatory orchestration refinement requested." }
      ),
      ``,
      `CURRENT SCORE STAVES TO REFINE:`,
      JSON.stringify(body.currentStaves).slice(0, 80_000),
      ``,
      `EDITORIAL MANDATES:`,
      `1. Eliminate parallel 5ths/8ves between outer voices and enforce the Low-Interval Limit below MIDI 48 (widen low intervals to fifths/octaves).`,
      `2. Whenever a stave carries a non-empty lyricPhrase in a measure, thin companion staves to supportive sustained harmonies (1-3 notes) so the vocalist/speaker projects effortlessly.`,
      `3. Keep singing characters inside their vocal Fach tessitura with singable intervals (avoid awkward leaps > 9 semitones unless at dramatic peaks).`,
      `4. Sculpt 4-bar phrase arcs via expressive velocity progression (pp-mf-f-mp) and subtle breath space before new vocal entries.`,
      `5. Return ALL ${body.currentStaves.length} staves with exact matching actorId values and 0-indexed measureIndex 0..${barCount - 1}, preserving existing lyricPhrase strings. Include 3-5 concise formal academic editorialNotes explaining the exact musical improvements made.`,
    ].join("\n");

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: FLAGSHIP_GEMINI_MODELS.deepAnalysis,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
        responseMimeType: "application/json",
        responseSchema: REFINE_RESPONSE_SCHEMA,
      },
    });

    const raw = (response.text ?? "").trim();
    if (!raw) {
      return NextResponse.json(
        { error: "Independent orchestrator returned an empty refinement payload." },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(raw) as {
      editorialNotes?: string[];
      staves?: AiComposedStavePayload[];
    };

    if (!Array.isArray(parsed.staves) || parsed.staves.length === 0) {
      return NextResponse.json(
        { error: "Orchestrator refinement returned no valid staves." },
        { status: 502 }
      );
    }

    const actorMap = new Map(body.actors.map((a) => [a.actorId, a]));
    const sanitizedStaves: AiComposedStavePayload[] = parsed.staves.map((stave) => {
      const actorSpec = actorMap.get(stave.actorId);
      const minMidi = actorSpec?.minMidi ?? 36;
      const maxMidi = actorSpec?.maxMidi ?? 88;
      return {
        actorId: stave.actorId,
        measures: (stave.measures ?? [])
          .filter(
            (m) =>
              Number.isInteger(m.measureIndex) &&
              m.measureIndex >= 0 &&
              m.measureIndex < barCount
          )
          .map((m) => ({
            measureIndex: m.measureIndex,
            ...(typeof m.lyricPhrase === "string"
              ? { lyricPhrase: m.lyricPhrase }
              : {}),
            notes: (m.notes ?? [])
              .slice(0, 16)
              .map((n) => {
                const startBeat = Math.max(
                  0,
                  Math.min(beatsPerMeasure - 0.25, Number(n.startBeat) || 0)
                );
                const maxDur = Math.max(0.25, beatsPerMeasure - startBeat);
                return {
                  midi: Math.round(
                    Math.max(minMidi, Math.min(maxMidi, Number(n.midi) || 60))
                  ),
                  startBeat: Number(startBeat.toFixed(2)),
                  durationBeats: Number(
                    Math.max(
                      0.25,
                      Math.min(maxDur, Number(n.durationBeats) || 1)
                    ).toFixed(2)
                  ),
                  velocity: Math.round(
                    Math.max(28, Math.min(122, Number(n.velocity) || 74))
                  ),
                };
              }),
          })),
      };
    });

    const refinedMeasuresCount = sanitizedStaves.reduce(
      (sum, s) => sum + s.measures.length,
      0
    );

    return NextResponse.json({
      model: FLAGSHIP_GEMINI_MODELS.deepAnalysis,
      editorialNotes: (parsed.editorialNotes ?? [])
        .map((s) => String(s).trim())
        .filter(Boolean)
        .slice(0, 6),
      refinedMeasuresCount,
      staves: sanitizedStaves,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
