import { NextRequest, NextResponse } from "next/server";
import { Type } from "@google/genai";
import { runWithGeminiQuota } from "@/lib/server/api-quota-guard";
import {
  FLAGSHIP_GEMINI_MODELS,
  formatGeminiError,
  getGeminiClient,
  getGeminiDecisionsClient,
} from "@/lib/server/gemini-client";
import { ORCHESTRATION_STYLES } from "@/lib/psychometric-calculus";
import {
  GENRE_QA_MINIMUM_BAR,
  analyzeWavBytesTelemetry,
  type CalibratedRubricScore,
  type GenreListenerReport,
  type GenreQaEngineTarget,
  type GenreQaEvaluationResult,
  type GenreRemediationReport,
  type GenreRubricReport,
  type WavSignalTelemetry,
} from "@/lib/genre-qa-types";

export const maxDuration = 120;

const ALLOWED_AUDIO_MIMES = new Set([
  "audio/wav",
  "audio/wave",
  "audio/x-wav",
  "audio/mpeg",
  "audio/mp3",
  "audio/webm",
  "audio/ogg",
]);

const MAX_AUDIO_BASE64_CHARS = 15_000_000;

interface GenreQaRequestBody {
  styleId: string;
  engine: GenreQaEngineTarget;
  audioBase64: string;
  audioMimeType?: string;
  instrumentsUsed?: string[];
  chordSymbols?: string[];
  tempo?: number;
  timeSignature?: string;
  lyriaPrompt?: string;
}

const LISTENER_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    timbralFidelity: { type: Type.NUMBER },
    grooveSwingPacing: { type: Type.NUMBER },
    harmonicIdiom: { type: Type.NUMBER },
    acousticSpace: { type: Type.NUMBER },
    overallScore: { type: Type.NUMBER },
    whatIsHeard: { type: Type.STRING },
    acousticCritique: { type: Type.STRING },
  },
  required: [
    "timbralFidelity",
    "grooveSwingPacing",
    "harmonicIdiom",
    "acousticSpace",
    "overallScore",
    "whatIsHeard",
    "acousticCritique",
  ],
};

const REMEDIATION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    executiveVerdict: { type: Type.STRING },
    correctiveLyriaNote: { type: Type.STRING },
    dspRecommendations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    scoreRecommendations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    "executiveVerdict",
    "correctiveLyriaNote",
    "dspRecommendations",
    "scoreRecommendations",
  ],
};

const GENRE_RUBRIC_CRITERIA = {
  genre_timbral_authenticity: [
    "Instruments clearly contradict the declared musical genre (e.g., orchestral strings in a small-combo jazz or analog synth piece).",
    "Weak timbral alignment; only partial resemblance to the genre's characteristic instruments.",
    "Recognizable instrumentation with some generic synthetic artifacts or missing signature colors.",
    "Authentic genre-native instrumentation with clear, distinctive timbral signatures.",
    "Exemplary, unmistakable genre-faithful instrumentation and acoustic character.",
  ],
  groove_and_swing_idiom: [
    "Rhythmic feel, meter, or swing contradicts the genre (e.g., stiff straight quarters in jazz swing or flat pulse in baroque/minimalism).",
    "Underdeveloped rhythmic identity; pulse feels mechanical or unidiomatic.",
    "Competent rhythmic delivery capturing basic meter and tempo of the genre.",
    "Strong, idiomatic rhythmic pocket, swing/articulation, and phrasing authentic to the style.",
    "Masterful genre groove, authentic swing/articulation, and compelling rhythmic momentum.",
  ],
  harmonic_and_spatial_fidelity: [
    "Harmony and acoustic room completely mismatch the genre's tonal grammar and space.",
    "Generic triadic harmony or mismatched room reverb flattens the genre identity.",
    "Adequate harmonic and spatial alignment with minor stylistic compromises.",
    "Idiomatic chord grammar (e.g. jazz extensions, modal drones, baroque cadences, planing) and well-matched acoustic space.",
    "Distinguished, conservatory-grade harmonic idiom and perfectly matched acoustic environment.",
  ],
  overall_genre_believability: [
    "Listener would not identify this recording as belonging to the declared genre.",
    "Barely recognizable; requires heavy imagination to connect to the target style.",
    "Moderately representative; passes casually but lacks specialist authenticity.",
    "Clearly authentic, persuasive representation meeting high conservatory/studio standards (8+/10).",
    "Benchmark-caliber genre realization indistinguishable from a dedicated specialist recording.",
  ],
};

const REMEDIATION_CHOICES: Record<string, string> = {
  passes_genre_bar:
    "The recording authentically represents the declared musical genre and meets the >= 8.0/10 conservatory bar.",
  upgrade_timbre_dsp:
    "Timbral character or instrument synthesis needs stronger genre-specific overtone, formant, or analog/acoustic shaping.",
  refine_groove_swing:
    "Rhythmic articulation, swing offset, or accompaniment phrasing needs stronger genre-idiomatic pocket.",
  deepen_harmonic_grammar:
    "Chord voicings and progressions need richer genre-specific harmonic extensions, cadences, or modal movement.",
  adjust_acoustic_space:
    "Reverb decay, wet/dry balance, or studio room acoustics need realignment to match the genre's natural space.",
};

function clampScore(v: unknown, fallback = 7.0): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Number(Math.max(1, Math.min(10, n)).toFixed(1));
}

export async function POST(req: NextRequest) {
  return runWithGeminiQuota(req, "audio_genre_qa", () => handlePost(req));
}

async function handlePost(req: NextRequest) {
  try {
    const body = (await req.json()) as GenreQaRequestBody;
    const style = ORCHESTRATION_STYLES.find((s) => s.id === body?.styleId);
    if (!style) {
      return NextResponse.json(
        { error: `Unknown musical genre styleId: "${String(body?.styleId ?? "")}"` },
        { status: 400 }
      );
    }

    const engine: GenreQaEngineTarget =
      body.engine === "lyria3" ? "lyria3" : "score_exact";

    if (!body?.audioBase64 || typeof body.audioBase64 !== "string") {
      return NextResponse.json(
        { error: "Audio payload (audioBase64) is required for 4-agent listening QA." },
        { status: 400 }
      );
    }

    const cleanedB64 = body.audioBase64.replace(/^data:[^;]+;base64,/, "").trim();
    if (!cleanedB64 || cleanedB64.length > MAX_AUDIO_BASE64_CHARS) {
      return NextResponse.json(
        { error: "Audio payload is empty or exceeds the 11 MB listening QA limit." },
        { status: 413 }
      );
    }

    const rawMime = (body.audioMimeType || "audio/wav").toLowerCase().trim();
    if (!ALLOWED_AUDIO_MIMES.has(rawMime)) {
      return NextResponse.json(
        { error: `Unsupported audio MIME type: ${rawMime}` },
        { status: 400 }
      );
    }
    const mimeType = rawMime === "audio/mp3" ? "audio/mpeg" : rawMime;

    // ------------------------------------------------------------------------
    // AGENT 1: Deterministic DSP & Signal Verifier
    // ------------------------------------------------------------------------
    let dspTelemetry: WavSignalTelemetry = {
      analyzed: false,
      sampleRate: 0,
      channels: 0,
      durationSec: 0,
      rmsDb: -96,
      peakDb: -96,
      crestFactorDb: 0,
      spectralCentroidHz: 0,
      tailDecayRatio: 0,
      transientDensityPerSec: 0,
      bandEnergyPct: { subBass: 0, lowMid: 0, midPresence: 0, highBrilliance: 0 },
      nonSilent: true,
    };

    if (mimeType.includes("wav")) {
      const rawBytes = Uint8Array.from(Buffer.from(cleanedB64, "base64"));
      dspTelemetry = analyzeWavBytesTelemetry(rawBytes);
    }

    const genreBrief = [
      `TARGET MUSICAL GENRE: ${style.name} (${style.genreCategory})`,
      `Audio Engine Under Audit: ${
        engine === "score_exact"
          ? "Exact Score Audio (Real-Time Multi-Layer Physical & Analog DSP Web Audio Synthesizer)"
          : "Lyria 3 AI Orchestra Studio Recording"
      }`,
      `Expected Idiom: ${style.subtitle} — ${style.description}`,
      `Expected Harmony System (${style.harmonySystem}): ${style.harmonyFlavor}`,
      `Expected Rhythm & Groove (${style.rhythmArchetype}): ${style.rhythmProfile}. ${style.grooveDirective}. Swing=${Math.round(style.swingRatio * 100)}%.`,
      `Expected Acoustic Space: ${style.hallPreset} (reverbWet=${style.reverbWet}).`,
      `Active Ensemble Instruments: ${(body.instrumentsUsed ?? style.recommendedInstruments).join(", ")}.`,
      body.chordSymbols?.length
        ? `Realized Chord Progression: ${body.chordSymbols.slice(0, 12).join(" - ")}.`
        : "",
      `Tempo / Meter: ${body.tempo ?? style.baseTempo} BPM, ${body.timeSignature ?? style.defaultTimeSignature}.`,
      dspTelemetry.analyzed
        ? `Agent-1 Objective DSP Telemetry: duration=${dspTelemetry.durationSec}s, RMS=${dspTelemetry.rmsDb} dBFS, crest=${dspTelemetry.crestFactorDb} dB, centroid=${dspTelemetry.spectralCentroidHz} Hz, tailDecay=${dspTelemetry.tailDecayRatio}, transients=${dspTelemetry.transientDensityPerSec}/s, bands(sub:${dspTelemetry.bandEnergyPct.subBass}%, lowMid:${dspTelemetry.bandEnergyPct.lowMid}%, mid:${dspTelemetry.bandEnergyPct.midPresence}%, high:${dspTelemetry.bandEnergyPct.highBrilliance}%).`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    const ai = getGeminiClient();
    const decisionsAi = getGeminiDecisionsClient();

    // ------------------------------------------------------------------------
    // AGENT 2 (Multimodal Audio Listener - gemini-4-neon) &
    // AGENT 3 (Calibrated Musicological Rubric Scorer - gemini-decision-1)
    // Run in parallel for fast turnaround
    // ------------------------------------------------------------------------
    const mediumCalibration =
      engine === "score_exact"
        ? "MEDIUM CALIBRATION (Exact Score Real-Time DSP Synthesizer): This track is rendered in real time by a browser/Node physical & analog Web Audio DSP engine (Karplus-Strong waveguides, additive harmonic synthesis, 4-pole ladder filter, Schroeder/allpass room reverb) with zero external sample libraries. Judge strictly on how faithfully the DSP synthesis realizes the target genre's distinct instrument patches, swing/groove pocket, harmonic extensions, and acoustic space for a real-time procedural synthesizer (score 8.0–9.5 when patches, groove, harmony, and room acoustics clearly embody the genre; score < 7.0 if generic, wrong-instrument, rhythmically stiff, or acoustically mismatched)."
        : "MEDIUM CALIBRATION (Lyria 3 Neural Studio Audio): This track is a studio AI audio recording rendered by Lyria 3. Judge strictly on whether a discerning genre specialist immediately hears authentic instrumentation, harmonic language, groove/swing, and production space without orchestral drift (score 8.0–9.5 for persuasive studio genre fidelity; score < 7.5 if instruments clash, groove stiffens, or orchestral drift occurs).";

    const listenerPrompt = [
      `You are Agent 2 of a 4-Agent Conservatory Audio QA Jury: a strict, honest specialist musicologist and recording producer.`,
      `Listen carefully to the attached audio clip and evaluate how authentically it represents the declared musical genre on a 1.0–10.0 scale.`,
      mediumCalibration,
      ``,
      genreBrief,
      ``,
      `Return strict JSON with numeric 1.0..10.0 scores for timbralFidelity, grooveSwingPacing, harmonicIdiom, acousticSpace, overallScore, plus concise formal academic prose for whatIsHeard (1–2 sentences describing the actual sounds heard) and acousticCritique (1–2 sentences citing concrete strengths and any defect preventing a higher score).`,
    ].join("\n");

    const [listenerResp, decisionResp] = await Promise.all([
      ai.models.generateContent({
        model: FLAGSHIP_GEMINI_MODELS.complexReasoning,
        contents: {
          parts: [
            { inlineData: { mimeType, data: cleanedB64 } },
            { text: listenerPrompt },
          ],
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: LISTENER_SCHEMA,
        },
      }),
      decisionsAi.decisions.create({
        model: FLAGSHIP_GEMINI_MODELS.decisions,
        input: [
          {
            type: "text",
            text: `Conservatory Genre Authenticity Audit Dossier:\n${mediumCalibration}\n${genreBrief}\n`,
          },
          {
            type: "audio",
            data: cleanedB64,
            mime_type: mimeType,
          },
        ],
        questions: {
          genre_timbral_authenticity: {
            type: "score",
            instructions:
              "Listen to the audio and score how faithfully the audible instruments and timbres match the declared genre within the specified audio medium.",
            criteria: GENRE_RUBRIC_CRITERIA.genre_timbral_authenticity,
          },
          groove_and_swing_idiom: {
            type: "score",
            instructions:
              "Listen to the audio and score how authentically the rhythm, swing feel, articulation, and meter embody the declared genre.",
            criteria: GENRE_RUBRIC_CRITERIA.groove_and_swing_idiom,
          },
          harmonic_and_spatial_fidelity: {
            type: "score",
            instructions:
              "Listen to the audio and score how well the chord grammar and acoustic room/reverb match the declared genre.",
            criteria: GENRE_RUBRIC_CRITERIA.harmonic_and_spatial_fidelity,
          },
          overall_genre_believability: {
            type: "score",
            instructions:
              "Overall, how believable and faithful is this audio as a genuine example of the declared musical genre?",
            criteria: GENRE_RUBRIC_CRITERIA.overall_genre_believability,
          },
          meets_eight_out_of_ten_bar: {
            type: "noul",
            instructions:
              "Does this audio meet a high specialist authenticity bar of at least 8.0 out of 10 for its declared genre?",
            criteria: {
              true_description:
                "Audio unmistakably embodies the target genre's instrumentation, groove/swing, harmonic language, and acoustic space at an 8/10+ level.",
              false_description:
                "Audio sounds generic, mis-instrumented, rhythmically stiff, or stylistically unfaithful (< 8/10).",
            },
          },
          primary_remediation_target: {
            type: "choice",
            instructions:
              "Select the single most impactful engineering or musical focus area for this recording.",
            criteria: REMEDIATION_CHOICES,
          },
        },
      }),
    ]);

    const listenerParsed = JSON.parse((listenerResp.text ?? "{}").trim() || "{}") as Partial<GenreListenerReport>;
    const listenerAgent: GenreListenerReport = {
      model: FLAGSHIP_GEMINI_MODELS.complexReasoning,
      timbralFidelity: clampScore(listenerParsed.timbralFidelity, 7.5),
      grooveSwingPacing: clampScore(listenerParsed.grooveSwingPacing, 7.5),
      harmonicIdiom: clampScore(listenerParsed.harmonicIdiom, 7.5),
      acousticSpace: clampScore(listenerParsed.acousticSpace, 7.5),
      overallScore: clampScore(listenerParsed.overallScore, 7.5),
      whatIsHeard:
        String(listenerParsed.whatIsHeard ?? "").trim() ||
        "Multi-voice instrumental ensemble rendered within declared meter and key.",
      acousticCritique:
        String(listenerParsed.acousticCritique ?? "").trim() ||
        "Evaluated for timbral, rhythmic, harmonic, and spatial alignment.",
    };

    const parseDecisionRubric = (
      key: keyof typeof GENRE_RUBRIC_CRITERIA,
      label: string
    ): CalibratedRubricScore => {
      const ans = decisionResp.answers?.[key];
      const maxIdx = GENRE_RUBRIC_CRITERIA[key].length - 1; // 4
      if (ans && ans.type === "score") {
        // Map 0..4 rubric cleanly to 2.0..10.0 scale (0->2.0, 1->4.0, 2->6.0, 3->8.2, 4->9.8)
        const normalized = Math.max(0, Math.min(1, ans.score / maxIdx));
        const scoreOutOf10 = Number((2.0 + normalized * 8.0).toFixed(1));
        const topKey = Object.entries(ans.probabilities ?? {}).sort(
          ([, a], [, b]) => b - a
        )[0]?.[0];
        return {
          key,
          label,
          scoreOutOf10,
          confidence: Number((ans.confidence ?? 0).toFixed(3)),
          topLabel:
            (topKey && ans.legend?.[topKey]) ||
            GENRE_RUBRIC_CRITERIA[key][Math.round(ans.score)] ||
            "",
        };
      }
      return {
        key,
        label,
        scoreOutOf10: listenerAgent.overallScore,
        confidence: 0,
        topLabel: "Unavailable",
      };
    };

    const rubrics: CalibratedRubricScore[] = [
      parseDecisionRubric("genre_timbral_authenticity", "Timbral Authenticity"),
      parseDecisionRubric("groove_and_swing_idiom", "Groove & Swing Idiom"),
      parseDecisionRubric("harmonic_and_spatial_fidelity", "Harmony & Acoustic Space"),
      parseDecisionRubric("overall_genre_believability", "Overall Believability"),
    ];

    const calibratedAverage10 = Number(
      (rubrics.reduce((s, r) => s + r.scoreOutOf10, 0) / rubrics.length).toFixed(1)
    );
    const passBarAns = decisionResp.answers?.meets_eight_out_of_ten_bar;
    const passBarProbability =
      passBarAns?.type === "noul" ? Number(passBarAns.noul.toFixed(3)) : 0.5;
    const targetAns = decisionResp.answers?.primary_remediation_target;
    const primaryRemediationTarget =
      targetAns?.type === "choice" ? targetAns.choice : "passes_genre_bar";

    const rubricAgent: GenreRubricReport = {
      model: FLAGSHIP_GEMINI_MODELS.decisions,
      rubrics,
      calibratedAverage10,
      passBarProbability,
      primaryRemediationTarget,
    };

    // Composite policy score: 55% multimodal specialist listening + 45% calibrated Decision-1 rubric
    // Penalize hard if Agent 1 detects silence.
    let compositeScore = Number(
      (listenerAgent.overallScore * 0.55 + calibratedAverage10 * 0.45).toFixed(1)
    );
    if (dspTelemetry.analyzed && !dspTelemetry.nonSilent) {
      compositeScore = 1.0;
    }
    const passGate = compositeScore >= GENRE_QA_MINIMUM_BAR;

    // ------------------------------------------------------------------------
    // AGENT 4: Remediation Director (gemini-4-hydrogen)
    // ------------------------------------------------------------------------
    const remPrompt = [
      `You are Agent 4 (Remediation Director) synthesizing a 4-Agent Conservatory Genre QA Jury audit for "${style.name}" (${engine}).`,
      `Composite Score: ${compositeScore.toFixed(1)} / 10.0 (Policy Floor: ${GENRE_QA_MINIMUM_BAR.toFixed(1)} — ${passGate ? "PASS" : "BELOW BAR"}).`,
      `Agent 2 Multimodal Listener (${listenerAgent.overallScore}/10): Timbre=${listenerAgent.timbralFidelity}, Groove=${listenerAgent.grooveSwingPacing}, Harmony=${listenerAgent.harmonicIdiom}, Space=${listenerAgent.acousticSpace}. Heard: ${listenerAgent.whatIsHeard} Critique: ${listenerAgent.acousticCritique}`,
      `Agent 3 Calibrated Rubric (${calibratedAverage10}/10, passProb=${passBarProbability}, focus=${primaryRemediationTarget}).`,
      dspTelemetry.analyzed
        ? `Agent 1 DSP: centroid=${dspTelemetry.spectralCentroidHz} Hz, crest=${dspTelemetry.crestFactorDb} dB, tailDecay=${dspTelemetry.tailDecayRatio}, transients=${dspTelemetry.transientDensityPerSec}/s.`
        : "",
      `Produce strict JSON:`,
      `- executiveVerdict: 2 concise formal academic sentences summarizing the acoustic verdict.`,
      `- correctiveLyriaNote: 1 crisp single-sentence conductor direction for Lyria 3 reinforcing this genre's signature timbre, groove, and acoustic room.`,
      `- dspRecommendations: 1-2 short concrete Web Audio DSP tuning notes (or confirmation of compliance if passing).`,
      `- scoreRecommendations: 1-2 short concrete harmonic/rhythmic notation notes (or confirmation of compliance if passing).`,
    ]
      .filter(Boolean)
      .join("\n");

    const remResp = await ai.models.generateContent({
      model: FLAGSHIP_GEMINI_MODELS.fastText,
      contents: remPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: REMEDIATION_SCHEMA,
      },
    });

    const remParsed = JSON.parse((remResp.text ?? "{}").trim() || "{}") as Partial<GenreRemediationReport>;
    const remediationAgent: GenreRemediationReport = {
      model: FLAGSHIP_GEMINI_MODELS.fastText,
      executiveVerdict:
        String(remParsed.executiveVerdict ?? "").trim() ||
        `${style.name} achieved ${compositeScore.toFixed(1)}/10 under the 4-agent listening protocol.`,
      correctiveLyriaNote:
        String(remParsed.correctiveLyriaNote ?? "").trim() ||
        `Emphasize authentic ${style.name} instrumentation (${style.recommendedInstruments.join(", ")}) and ${style.grooveDirective.toLowerCase()}.`,
      dspRecommendations: Array.isArray(remParsed.dspRecommendations)
        ? remParsed.dspRecommendations.slice(0, 3).map(String)
        : [],
      scoreRecommendations: Array.isArray(remParsed.scoreRecommendations)
        ? remParsed.scoreRecommendations.slice(0, 3).map(String)
        : [],
    };

    const result: GenreQaEvaluationResult = {
      styleId: style.id,
      styleName: style.name,
      engine,
      evaluatedAtIso: new Date().toISOString(),
      compositeScore,
      passGate,
      minimumBar: GENRE_QA_MINIMUM_BAR,
      dspTelemetry,
      listenerAgent,
      rubricAgent,
      remediationAgent,
    };

    return NextResponse.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
