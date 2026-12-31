import { NextRequest, NextResponse } from "next/server";
import { ThinkingLevel, Type } from "@google/genai";
import { runWithGeminiQuota } from "@/lib/server/api-quota-guard";
import {
  FLAGSHIP_GEMINI_MODELS,
  formatGeminiError,
  getGeminiClient,
} from "@/lib/server/gemini-client";
import {
  completeRenderJob,
  createRenderJob,
  failRenderJob,
  updateRenderJobStage,
} from "@/lib/server/render-jobs";
import { createNdjsonStreamResponse } from "@/lib/server/ndjson-stream";
import type {
  AiComposedStavePayload,
  ChordEvent,
  MeasureTiming,
  PsychometricState,
} from "@/lib/psychometric-calculus";
import {
  extractPerformanceLibretto,
  type PlayStagingContext,
} from "@/lib/play-script-parser";

export const maxDuration = 300;

interface ComposeRequestBody {
  title: string;
  keyRoot: string;
  mode: string;
  tempo: number;
  timeSignature: string;
  beatsPerMeasure: number;
  barCount: number;
  dynamicMarking: string;
  styleName?: string;
  genreCategory?: string;
  harmonyFlavor?: string;
  harmonySystem?: string;
  rhythmArchetype?: string;
  rhythmicSignature?: string;
  orchestrationPrompt?: string;
  swingRatio?: number;
  calculusAuthority?: number;
  psychometrics: PsychometricState;
  dialecticTelemetry?: {
    borromeanStabilityIndex?: number;
    isingCouplingJ?: number;
    couplingRegime?: string;
    arrhythmia?: number;
    schenkerianDegree?: string;
    schenkerianDecoupled?: boolean;
    seldonAlert?: string;
    interactions?: Array<{
      source: string;
      target: string;
      dissonance: number;
      relationType: string;
    }>;
  };
  progression: ChordEvent[];
  actors: Array<{
    actorId: string;
    actorName: string;
    role: string;
    instrumentId?: string;
    instrumentName: string;
    timbrePreset?: string;
    timbreCue?: string;
    toneSynthEngine?: string;
    minMidi: number;
    maxMidi: number;
    clef: string;
    discourse?: string;
    matheme?: string;
    disc?: { D: number; I: number; S: number; C: number };
    ocean?: { O: number; C: number; E: number; A: number; N: number };
    darkTriad?: {
      machiavellianism: number;
      narcissism: number;
      psychopathy: number;
    };
    dominantBias?: string | null;
    gruResetGate?: number;
    gruUpdateGate?: number;
    scansionMeasures?: number[];
    vocalMode?: string;
    vocalFach?: string;
    vocalTuningCents?: number;
    vocalBrightness?: number;
  }>;
  singText?: boolean;
  lyricText?: string;
  stagingContext?: PlayStagingContext | null;
  measureTimings?: MeasureTiming[];
  async?: boolean;
  stream?: boolean;
}

const COMPOSE_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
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
                    required: [
                      "midi",
                      "startBeat",
                      "durationBeats",
                      "velocity",
                    ],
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
  required: ["staves"],
};

function computeChunkRanges(
  totalBars: number,
  denseVocalEnsemble = false
): Array<{ start: number; end: number }> {
  // When 3+ singing voices or 4+ staves are active, keep chunks <= 12 bars so each
  // structured JSON pass completes rapidly with full lyricPhrase fidelity.
  const maxChunk = denseVocalEnsemble ? 12 : 24;
  if (totalBars <= maxChunk) return [{ start: 0, end: totalBars }];
  const chunks: Array<{ start: number; end: number }> = [];
  let cursor = 0;
  while (cursor < totalBars) {
    const remaining = totalBars - cursor;
    const size =
      remaining <= maxChunk
        ? remaining
        : remaining <= maxChunk * 1.4
        ? Math.ceil(remaining / 2)
        : maxChunk;
    chunks.push({ start: cursor, end: cursor + size });
    cursor += size;
  }
  return chunks;
}

function summarizeChunkContinuity(
  staves: AiComposedStavePayload[],
  lastMeasureIndex: number
): string {
  const lines = staves.map((stave) => {
    const tailMeasures = stave.measures
      .filter((m) => m.measureIndex >= Math.max(0, lastMeasureIndex - 1))
      .sort((a, b) => a.measureIndex - b.measureIndex);
    const summary = tailMeasures
      .map((m) => {
        if (m.notes.length === 0) return `m${m.measureIndex}: [whole rest]`;
        const compact = m.notes
          .slice(0, 6)
          .map((n) => `midi=${n.midi}@${n.startBeat}(${n.durationBeats}b)`)
          .join(",");
        return `m${m.measureIndex}: ${compact}`;
      })
      .join(" ; ");
    return `- actorId="${stave.actorId}": ${summary}`;
  });
  return lines.join("\n");
}

function sliceLibrettoForChunk(
  pureText: string,
  chunkIndex: number,
  totalChunks: number
): string {
  if (!pureText.trim()) return "";
  if (totalChunks <= 1) return pureText;
  const words = pureText.trim().split(/\s+/);
  const perChunk = Math.ceil(words.length / totalChunks);
  const slice = words.slice(chunkIndex * perChunk, (chunkIndex + 1) * perChunk);
  return slice.join(" ");
}

async function executeComposePipeline(
  body: ComposeRequestBody,
  onStage?: (stage: string, pct: number) => void
): Promise<{
  staves: AiComposedStavePayload[];
  composedBarCount: number;
  sectionCount: number;
  singingVoiceCount: number;
}> {
  const ai = getGeminiClient();
  const perf = extractPerformanceLibretto({
    rawText: body.lyricText ?? "",
    staging: body.stagingContext,
  });

  const composedBarCount = Math.min(
    Math.max(4, Math.min(body.barCount, body.progression.length)),
    256
  );
  const singingActors = body.actors.filter(
    (a) => a.vocalMode && a.vocalMode !== "spoken"
  );
  const denseVocalEnsemble =
    singingActors.length >= 3 || (singingActors.length >= 2 && body.actors.length >= 4);
  const chunks = computeChunkRanges(composedBarCount, denseVocalEnsemble);
  const kappa = Math.max(0, Math.min(1, body.calculusAuthority ?? 0.5));
  const kappaPct = Math.round(kappa * 100);
  const authorityDirective =
    kappa <= 0.15
      ? `CALCULUS AUTHORITY κ=${kappaPct}% (GENRE PURE): Prioritize the selected musical genre's authentic idioms strictly; treat per-character psychometrics only as subtle phrasing nuance.`
      : kappa >= 0.75
      ? `CALCULUS AUTHORITY κ=${kappaPct}% (PURE MCKENNEY-LACAN CALCULUS): Psychometric equations take primary compositional authority over genre conventions. Every interval, syncopation, silence, tritone leap, and Thom scansion cut MUST literally obey each character's Lacanian Discourse, Borromean Ising J, Dark Triad, and Cognitive Bias vectors.`
      : `CALCULUS AUTHORITY κ=${kappaPct}% (GENRE-FIRST DIALECTICAL FUSION): The selected musical genre's unmistakable harmonic grammar, rhythmic groove, instrumental idiom, and acoustic phrasing MUST lead the foreground musical surface. Use McKenney-Lacan psychometrics (Lacanian Discourse, Dark Triad, OCEAN GRU gates, Borromean J) to sculpt expressive nuance, dynamics, counterpoint density, and motivic color WITHOUT breaking genre authenticity.`;

  const mergedByActor = new Map<string, AiComposedStavePayload>();
  for (const actor of body.actors) {
    mergedByActor.set(actor.actorId, {
      actorId: actor.actorId,
      measures: [],
    });
  }

  let previousHandoff = "";

  for (let cIdx = 0; cIdx < chunks.length; cIdx++) {
    const { start, end } = chunks[cIdx];
    const chunkProgression = body.progression.slice(start, end);
    const chunkLength = end - start;
    const chunkLibretto = sliceLibrettoForChunk(
      perf.pureSpokenText,
      cIdx,
      chunks.length
    );

    const pct = Math.min(92, Math.round(12 + (cIdx / chunks.length) * 76));
    onStage?.(
      singingActors.length > 0
        ? `Composing section ${cIdx + 1}/${chunks.length} (bars ${start + 1}–${end}) for ${body.actors.length} staves (${singingActors.length} singing)…`
        : `Composing section ${cIdx + 1}/${chunks.length} (bars ${start + 1}–${end}) for ${body.actors.length} staves…`,
      pct
    );

    const sectionRole =
      chunks.length === 1
        ? `Complete through-composed arc across all ${composedBarCount} measures: opening motif (bars 0..3), development & rhythmic intensification (bars 4..${Math.max(4, Math.floor(composedBarCount * 0.6) - 1)}), dramatic climax (bars ${Math.floor(composedBarCount * 0.6)}..${Math.max(5, composedBarCount - 3)}), and expressive cadential resolution (final 2 bars).`
        : cIdx === 0
        ? `SECTION ${cIdx + 1} OF ${chunks.length} (Exposition & Initial Development, measures ${start}..${end - 1} of ${composedBarCount}): Establish a memorable principal motif in the lead voice, idiomatic accompaniment, and build momentum smoothly toward measure ${end - 1}.`
        : cIdx === chunks.length - 1
        ? `SECTION ${cIdx + 1} OF ${chunks.length} (Climax & Cadential Resolution, measures ${start}..${end - 1} of ${composedBarCount}): Continue seamlessly from the previous section's voice-leading, escalate to the dramatic peak, and conclude with a satisfying genre-authentic cadence in the final 2 measures.`
        : `SECTION ${cIdx + 1} OF ${chunks.length} (Middle Development & Modulation, measures ${start}..${end - 1} of ${composedBarCount}): Develop and transform the established motif with fresh rhythmic contrast, counterpoint, and dynamic swells linking seamlessly into measure ${end}.`;

    const dialecticBlock = body.dialecticTelemetry
      ? `ENSEMBLE MCKENNEY-LACAN DIALECTIC TELEMETRY: Borromean Stability BSI=${body.dialecticTelemetry.borromeanStabilityIndex ?? "n/a"}, Ising Coupling J=${body.dialecticTelemetry.isingCouplingJ ?? 0} (${body.dialecticTelemetry.couplingRegime ?? "transitional"}: ${
          (body.dialecticTelemetry.isingCouplingJ ?? 0) < -0.2
            ? "BORROMEAN REPULSION — repel registers across conflicting characters and introduce hocket/chromatic friction"
            : (body.dialecticTelemetry.isingCouplingJ ?? 0) > 0.3
            ? "FERROMAGNETIC ALIGNMENT — share motifs in consonant thirds/sixths and unified rhythmic breath"
            : "TRANSITIONAL — balance lyrical blend with dialectical counterpoint"
        }), Cardiac Arrhythmia α=${body.dialecticTelemetry.arrhythmia ?? 0.3}, Schenkerian Urlinie=${body.dialecticTelemetry.schenkerianDegree ?? "3̂"}${body.dialecticTelemetry.schenkerianDecoupled ? " [DECOUPLED: allow foreground chromatic drift]" : " [ANCHORED: resolve phrase endpoints to Urlinie degree]"}.${
          body.dialecticTelemetry.interactions?.length
            ? ` Key Gottman Dyads: ${body.dialecticTelemetry.interactions
                .slice(0, 4)
                .map(
                  (it) =>
                    `${it.source}↔${it.target} (D=${it.dissonance}, ${it.relationType})`
                )
                .join("; ")}.`
            : ""
        }`
      : "";

    const prompt = [
      `You are a conservatory-trained film, theater, and concert composer writing a genuine, through-composed, melodically memorable multi-stave musical score for the McKenney-Lacan Musical Psychometric Notation (MPN) system.`,
      `Piece: "${body.title}" in ${body.keyRoot} ${body.mode}, ${body.tempo} BPM, ${body.timeSignature} (${body.beatsPerMeasure} beats per measure), total ${composedBarCount} measures (writing measures ${start}..${end - 1} in this section), primary dynamic ${body.dynamicMarking}.`,
      authorityDirective,
      body.styleName
        ? `SELECTED MUSICAL GENRE & IDIOM: ${body.styleName}${body.genreCategory ? ` (${body.genreCategory})` : ""}.${body.harmonySystem ? ` Harmony System: ${body.harmonySystem}.` : ""}${body.rhythmArchetype ? ` Rhythm Archetype: ${body.rhythmArchetype}.` : ""}${body.harmonyFlavor ? ` Harmonic Idiom: ${body.harmonyFlavor}.` : ""}${body.rhythmicSignature ? ` Rhythmic Signature: ${body.rhythmicSignature}.` : ""}${body.swingRatio && body.swingRatio > 0 ? ` Swing feel active (${Math.round(body.swingRatio * 100)}% offbeat swing).` : ""}`
        : "",
      body.orchestrationPrompt
        ? `Genre Orchestration Direction: ${body.orchestrationPrompt}`
        : "",
      `Global Scene Psychometrics: Trauma τ=${body.psychometrics.trauma.toFixed(2)}, Entropy H=${body.psychometrics.entropy.toFixed(2)}, Stability=${body.psychometrics.stability.toFixed(2)}, RSI=(Real:${body.psychometrics.rsi.real.toFixed(2)}, Symbolic:${body.psychometrics.rsi.symbolic.toFixed(2)}, Imaginary:${body.psychometrics.rsi.imaginary.toFixed(2)}).`,
      dialecticBlock,
      `Harmonic Progression for THIS section (measureIndex ${start}..${end - 1}):`,
      chunkProgression
        .map(
          (c, idx) =>
            `m${start + idx}: ${c.symbol} (op=${c.operation}, chord tones=${c.tones.join(",")})`
        )
        .join(" | "),
      body.measureTimings && body.measureTimings.length > 0
        ? `SPEECH-SYNCED BAR-BY-BAR PSYCHOMETRIC SPOTTING SHEET (REAL ACTOR TIMESTAMPS — OBEY STRICTLY! Thin texture & lower velocity slightly under high speechDensity >= 60% so actors stay crystal-clear; bloom melodically during pauses/prelude; hit Thom Cusp Ruptures sharply on beat 1; resolve cleanly to tonic Point de Capiton on FINAL CADENCE bars so music ends right after the final spoken cue):\n${body.measureTimings
            .slice(start, end)
            .map((t) => {
              const roleTag = t.isPrelude
                ? "PRELUDE"
                : t.isCadenceTail
                ? "FINAL CADENCE (Point de Capiton — resolve to tonic & let ring)"
                : t.isCuspRupture
                ? "CUSP RUPTURE HIT-POINT (beat 1 accent)"
                : t.speechDensity >= 0.6
                ? "UNDER SPOKEN DIALOGUE (leave midrange breathing space)"
                : t.speechDensity <= 0.15
                ? "DRAMATIC PAUSE (orchestral swell/response)"
                : "TRANSITION";
              return `m${t.measureIndex} [${t.startSec.toFixed(1)}s–${t.endSec.toFixed(1)}s, ${t.tempo} BPM, speech=${Math.round(t.speechDensity * 100)}%, τ=${t.linePsychometrics.trauma.toFixed(2)}, H=${t.linePsychometrics.entropy.toFixed(2)}${t.activeSpeaker ? `, Speaker=${t.activeSpeaker}` : ""}]: ${roleTag}`;
            })
            .join("\n")}`
        : "",
      previousHandoff
        ? `THEMATIC CONTINUITY HANDOFF FROM IMMEDIATELY PRECEDING MEASURES (continue voice-leading smoothly without abrupt jumps):\n${previousHandoff}`
        : "",
      `CHARACTER ENSEMBLE STAVES WITH INDIVIDUAL MCKENNEY-LACAN PSYCHOMETRIC DOSSIERS (obey each character's Lacanian Discourse, Dark Triad, Cognitive Bias, GRU gates, and Thom Scansion bars scaled by κ=${kappaPct}%):`,
      body.actors
        .map((a, idx) => {
          const chunkScansions = (a.scansionMeasures ?? []).filter(
            (m) => m >= start && m < end
          );
          const discStr = a.disc
            ? `DISC(${a.disc.D.toFixed(2)},${a.disc.I.toFixed(2)},${a.disc.S.toFixed(2)},${a.disc.C.toFixed(2)})`
            : "";
          const oceanStr = a.ocean
            ? `OCEAN(O:${a.ocean.O.toFixed(2)},C:${a.ocean.C.toFixed(2)},E:${a.ocean.E.toFixed(2)},A:${a.ocean.A.toFixed(2)},N:${a.ocean.N.toFixed(2)}) GRU(r=${(a.gruResetGate ?? 0.5).toFixed(2)},z=${(a.gruUpdateGate ?? 0.5).toFixed(2)})`
            : "";
          const dtStr = a.darkTriad
            ? `DarkTriad(Mach:${a.darkTriad.machiavellianism.toFixed(2)},Narc:${a.darkTriad.narcissism.toFixed(2)},Psyc:${a.darkTriad.psychopathy.toFixed(2)})`
            : "";
          const discourseDirective =
            a.discourse === "Master"
              ? "Master Law: commanding downbeat tonic/5th cantus firmus & marcato arrivals"
              : a.discourse === "University"
              ? "University Law: dense quantized 8th/16th scalar & arpeggiated S₂ knowledge chains"
              : a.discourse === "Hysteric"
              ? "Hysteric Law: off-beat syncopations, rising questioning 6th/7th/tritone leaps, unresolved appoggiaturas"
              : a.discourse === "Analyst"
              ? "Analyst Law: deliberate breathing rests (including occasional whole-bar silences), resonant suspensions, quiet shadow echoes"
              : "Balanced lyrical counterpoint";
          const vocalTag =
            a.vocalMode && a.vocalMode !== "spoken"
              ? ` | VOCAL SOLOIST: ${a.vocalMode.replace(/_/g, " ")} (${a.vocalFach ?? "mezzo"} tessitura${
                  typeof a.vocalTuningCents === "number" && a.vocalTuningCents !== 0
                    ? `, tuning ${a.vocalTuningCents > 0 ? "+" : ""}${Math.round(a.vocalTuningCents)}¢`
                    : ""
                })`
              : " | VOCAL: Spoken Drama (instrumental stave only)";
          const timbreTag =
            a.timbreCue && a.timbreCue !== a.instrumentName
              ? ` | Timbre Voicing: ${a.timbreCue}`
              : "";
          return `- [Role ${
            idx === 0
              ? "PRIMARY LEAD MELODY & MOTIF"
              : a.clef === "bass"
              ? "BASS FOUNDATION"
              : a.instrumentName.toLowerCase().includes("piano") ||
                a.instrumentName.toLowerCase().includes("harp")
              ? "HARMONIC COMPING / ARPEGGIO BED"
              : "CALL-AND-RESPONSE COUNTERMELODY"
          }] actorId="${a.actorId}" (${a.actorName}, ${a.role}, ${a.instrumentName}, ${a.clef} clef, MIDI ${a.minMidi}..${a.maxMidi})${timbreTag} | Discourse: ${a.discourse ?? "Master"} [${a.matheme ?? "S₁/$ → S₂/a"}] -> ${discourseDirective} | ${discStr} | ${oceanStr} | ${dtStr}${
            a.dominantBias ? ` | Dominant Bias: ${a.dominantBias}` : ""
          }${vocalTag}${
            chunkScansions.length > 0
              ? ` | THOM CUSP SCANSION CUT BARS: m${chunkScansions.join(", m")} (deliver sforzando chromatic/tritone peak then abrupt silence/cut)`
              : ""
          }`;
        })
        .join("\n"),
      `STRICT COMPOSITIONAL & MCKENNEY-LACAN FORMAL RULES:`,
      `1. Structural Arc: ${sectionRole}`,
      `2. Lacanian Discourse & Dark Triad Contrast: Ensure each character's stave is unmistakably distinguishable in rhythm and contour according to their Discourse (Master downbeats vs. University 8th/16th chains vs. Hysteric syncopated leaps vs. Analyst sparse silences). High Machiavellianism inserts chromatic half-step detours; high Narcissism claims upper register with bold velocities; high Psychopathy injects stark tritone/minor-9th angular leaps with dry clipped notes.`,
      `3. Cognitive Biases & Thom Scansion Cuts: When Confirmation Bias is dominant, stubbornly repeat a recognizable pitch cell across consecutive bars even as harmony shifts. On any character's Thom Cusp Scansion measure, execute a sudden climactic strike followed by dramatic silence in the second half of the bar.`,
      `4. Authentic Rhythmic Variety & Instrument Fidelity: Mix dotted rhythms (0.75, 1.5, 3.0 beats), syncopated eighths (0.5), expressive sixteenth flourishes (0.25), sustained half/whole notes, and genuine breathing rests (including whole-measure rests notes: [] for Analyst voices or dramatic space). Stay strictly within each instrument's MIDI range.`,
      `5. Expressive Velocity Shaping: Vary velocities dynamically (42–116) across phrases, crescendos, accents, and Point de Capiton cadences.`,
      perf.settingContext
        ? `Silent Theatrical Setting (for mood only): ${perf.settingContext}`
        : "",
      perf.silentDirectionNotes.length > 0
        ? `Silent Stage Directions (shape swells, pauses, and dynamics — NEVER put in lyricPhrase): ${perf.silentDirectionNotes
            .slice(0, 6)
            .join("; ")}`
        : "",
      (() => {
        if (singingActors.length > 0 && chunkLibretto) {
          const roster = singingActors
            .map(
              (a) =>
                `actorId="${a.actorId}" (${a.actorName}: ${a.vocalMode?.replace(/_/g, " ")}, ${a.vocalFach ?? "mezzo"})`
            )
            .join("; ");
          return `Multi-Character Vocal Soloist Mode ACTIVE for ${singingActors.length} singing character(s): ${roster}. Write singable, mode-idiomatic vocal melodies on EACH singing character's stave (cantabile phrases for Art Song, soaring dramatic arcs for Operatic, lush homophonic/polyphonic sustained lines for Chamber Choir SATB, speech-rhythmic syllabic declamation for Dramatic Recitative), and distribute EACH singing character's own lines into THAT character's own stave lyricPhrase across measures ${start}..${end - 1} (never collapse all lyrics onto stave 0, and never include character names, role labels, or stage directions). Leave lyricPhrase empty for Spoken Drama staves.\nPure libretto excerpt for this section:\n"${chunkLibretto}"`;
        }
        if (body.singText && chunkLibretto) {
          return `Sung Libretto Mode ACTIVE: Distribute ONLY these pure sung words cleanly across the lead stave's lyricPhrase across measures ${start}..${end - 1} (never include character names, role labels, or stage directions):\n"${chunkLibretto}"`;
        }
        return "Instrumental Mode: Leave lyricPhrase empty.";
      })(),
      `Ensure EVERY measureIndex from ${start} to ${end - 1} (${chunkLength} measures) is included for EVERY actorId, with startBeat in [0, ${body.beatsPerMeasure - 0.25}] and startBeat + durationBeats <= ${body.beatsPerMeasure}.`,
    ]
      .filter(Boolean)
      .join("\n\n");

    let parsed: { staves?: AiComposedStavePayload[] } | null = null;
    let lastChunkErr: unknown = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: FLAGSHIP_GEMINI_MODELS.complexReasoning,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: COMPOSE_RESPONSE_SCHEMA,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.LOW,
            },
          },
        });

        const rawText = response.text;
        if (!rawText) {
          throw new Error(
            `Symbolic composition returned an empty payload for section ${cIdx + 1}/${chunks.length}.`
          );
        }

        const candidate = JSON.parse(rawText) as {
          staves?: AiComposedStavePayload[];
        };
        if (!Array.isArray(candidate.staves) || candidate.staves.length === 0) {
          throw new Error(
            `Symbolic composition did not return valid staves for section ${cIdx + 1}/${chunks.length}.`
          );
        }
        parsed = candidate;
        break;
      } catch (err) {
        lastChunkErr = err;
        if (attempt < 3) {
          await new Promise((r) => setTimeout(r, attempt * 1500));
        }
      }
    }
    if (!parsed?.staves) {
      throw lastChunkErr instanceof Error
        ? lastChunkErr
        : new Error(`Symbolic composition failed for section ${cIdx + 1}/${chunks.length}.`);
    }

    parsed.staves.forEach((chunkStave, idx) => {
      const target =
        mergedByActor.get(chunkStave.actorId) ??
        (body.actors[idx] ? mergedByActor.get(body.actors[idx].actorId) : undefined);
      if (!target || !Array.isArray(chunkStave.measures)) return;

      for (const m of chunkStave.measures) {
        const rawIdx = Number(m.measureIndex);
        const normalizedIndex =
          rawIdx >= start && rawIdx < end
            ? rawIdx
            : rawIdx >= 0 && rawIdx < chunkLength
            ? start + rawIdx
            : -1;
        if (normalizedIndex < start || normalizedIndex >= end) continue;
        target.measures.push({
          measureIndex: normalizedIndex,
          lyricPhrase: m.lyricPhrase,
          notes: Array.isArray(m.notes) ? m.notes : [],
        });
      }
    });

    previousHandoff = summarizeChunkContinuity(
      Array.from(mergedByActor.values()),
      end - 1
    );
  }

  const staves = Array.from(mergedByActor.values()).map((stave) => ({
    ...stave,
    measures: stave.measures.sort((a, b) => a.measureIndex - b.measureIndex),
  }));

  return {
    staves,
    composedBarCount,
    sectionCount: chunks.length,
    singingVoiceCount: singingActors.length,
  };
}

export async function POST(req: NextRequest) {
  return runWithGeminiQuota(req, "score_compose", (quota) =>
    handlePost(req, quota.identity?.uid)
  );
}

async function handlePost(req: NextRequest, ownerUid?: string): Promise<Response> {
  try {
    const body = (await req.json()) as ComposeRequestBody;
    if (!body?.actors || body.actors.length === 0 || !body.progression?.length) {
      return NextResponse.json(
        {
          error:
            "Actors and harmonic progression are required to compose a score.",
        },
        { status: 400 }
      );
    }

    if (body.stream) {
      const singingCount = body.actors.filter(
        (a) => a.vocalMode && a.vocalMode !== "spoken"
      ).length;
      const initialStage =
        singingCount > 0
          ? `Dispatching multi-stave composer (${body.actors.length} staves · ${singingCount} singing voices)…`
          : `Dispatching multi-stave composer (${body.actors.length} staves)…`;

      return createNdjsonStreamResponse(async ({ emitStage, emitResult }) => {
        emitStage(initialStage, 8);
        const out = await executeComposePipeline(body, (stage, pct) =>
          emitStage(stage, pct)
        );
        emitResult({ meta: out });
      });
    }

    if (body.async) {
      const singingCount = body.actors.filter(
        (a) => a.vocalMode && a.vocalMode !== "spoken"
      ).length;
      const job = createRenderJob(
        "compose",
        singingCount > 0
          ? `Dispatching multi-stave composer (${body.actors.length} staves · ${singingCount} singing voices)…`
          : `Dispatching multi-stave composer (${body.actors.length} staves)…`,
        8,
        ownerUid
      );

      void (async () => {
        try {
          const out = await executeComposePipeline(body, (stage, pct) =>
            updateRenderJobStage(job.id, stage, pct)
          );
          completeRenderJob(job.id, {
            meta: out,
          });
        } catch (err) {
          const formatted = formatGeminiError(err);
          failRenderJob(job.id, formatted.message, formatted.status);
        }
      })();

      return NextResponse.json(
        {
          jobId: job.id,
          status: job.status,
          stage: job.stage,
        },
        { status: 202 }
      );
    }

    const out = await executeComposePipeline(body);
    return NextResponse.json(out);
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
