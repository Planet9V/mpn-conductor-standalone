import { NextRequest, NextResponse } from "next/server";
import { runWithGeminiQuota } from "@/lib/server/api-quota-guard";
import {
  FLAGSHIP_GEMINI_MODELS,
  formatGeminiError,
  getGeminiDecisionsClient,
} from "@/lib/server/gemini-client";
import type {
  AdjudicationRubricResult,
  ConservatoryAdjudicationReport,
  CounterpointAuditReport,
} from "@/lib/practicum-musicality";

export const maxDuration = 300;

const ALLOWED_AUDIO_MIMES = new Set([
  "audio/wav",
  "audio/wave",
  "audio/x-wav",
  "audio/mpeg",
  "audio/mp3",
  "audio/webm",
  "audio/ogg",
]);

const MAX_AUDIO_BASE64_CHARS = 14_000_000; // ~10.5 MB binary cap

interface AdjudicateRequestBody {
  scoreDigest?: Record<string, unknown>;
  deterministicAudit?: CounterpointAuditReport;
  audioBase64?: string;
  audioMimeType?: string;
}

const RUBRIC_CRITERIA = {
  voice_leading_clarity: [
    "Severe contrapuntal mud, awkward unmusical leaps, or frequent voice-leading collisions.",
    "Noticeable stiffness or occasional clumsy voice crossings that disrupt phrasing.",
    "Serviceable conservatory voice leading with minor rough transitions.",
    "Clean, idiomatic chamber/orchestral voice leading with clear contrapuntal separation.",
    "Distinguished masterwork-grade voice leading with effortless Neo-Riemannian smoothness.",
  ],
  vocal_intelligibility: [
    "Lead vocal or dramatic line is buried under accompaniment or lacks breathing space.",
    "Vocal line is intermittently obscured during dense ensemble passages.",
    "Acceptable vocal prominence with occasional masking in mid-frequency registers.",
    "Clear, poised vocal projection with well-carved orchestral accompaniment.",
    "Exemplary concert-hall diction and theatrical vocal balance throughout.",
  ],
  psychometric_fidelity: [
    "Musical surface contradicts the declared McKenney-Lacan trauma, entropy, and RSI state.",
    "Weak alignment between dramatic tension metrics and harmonic/rhythmic expression.",
    "Moderate fidelity: broad mood matches, but specific discourse or Gottman nuances are muted.",
    "Strong, perceptive translation of psychometric vectors and relational tension into sound.",
    "Exact, unmistakable realization of McKenney-Lacan calculus, RSI depth, and dramatic dialectic.",
  ],
  dramatic_arc_cadence: [
    "Static, mechanical bar-to-bar loop with no phrase shaping or cadential breath.",
    "Minimal phrase contour; endings feel abrupt or unmotivated.",
    "Competent phrasing with basic harmonic progression across the movement.",
    "Well-sculpted four-bar arcs, effective tension build, and satisfying cadential resolution.",
    "Compelling theatrical trajectory with organic phrasing, agogic poise, and structural inevitability.",
  ],
};

const INTERVENTION_CRITERIA: Record<string, string> = {
  full_orchestration_pass:
    "Multiple score-level defects (counterpoint, vocal tessitura, and texture density) warrant a deep-reasoning orchestration refinement pass.",
  rebalance_master_eq:
    "The written notes are strong, but spectral balance, reverb depth, or vocal-pocket EQ needs acoustic mastering adjustment.",
  ready_for_concert:
    "Both notation and acoustic balance meet conservatory performance standards with no urgent intervention needed.",
  smooth_voice_leading:
    "Focus refinement primarily on bass low-interval separation, outer-voice parallels, and smoother melodic voice leading.",
  thin_accompaniment:
    "Reduce accompaniment note density during active vocal lines to open breathing room for the soloist.",
};

export async function POST(req: NextRequest) {
  return runWithGeminiQuota(req, "score_adjudicate", () => handlePost(req));
}

async function handlePost(req: NextRequest) {
  try {
    const body = (await req.json()) as AdjudicateRequestBody;
    if (!body?.scoreDigest || typeof body.scoreDigest !== "object") {
      return NextResponse.json(
        { error: "A structured scoreDigest object is required for adjudication." },
        { status: 400 }
      );
    }

    const digestText = JSON.stringify(body.scoreDigest).slice(0, 120_000);
    const inputBlocks: Array<
      | { type: "text"; text: string }
      | { type: "audio"; data: string; mime_type: string }
    > = [
      {
        type: "text",
        text:
          "Conservatory Adjudication Dossier (McKenney-Lacan MPN Score & Deterministic Counterpoint Audit):\n" +
          digestText +
          "\n",
      },
    ];

    let evaluatedAudioIncluded = false;
    if (typeof body.audioBase64 === "string" && body.audioBase64.trim().length > 0) {
      const cleaned = body.audioBase64.replace(/^data:[^;]+;base64,/, "").trim();
      if (cleaned.length > MAX_AUDIO_BASE64_CHARS) {
        return NextResponse.json(
          { error: "Attached audio exceeds the 10 MB adjudication limit." },
          { status: 413 }
        );
      }
      const mime = (body.audioMimeType || "audio/wav").toLowerCase().trim();
      if (!ALLOWED_AUDIO_MIMES.has(mime)) {
        return NextResponse.json(
          { error: `Unsupported audio MIME type for adjudication: ${mime}` },
          { status: 400 }
        );
      }
      inputBlocks.push({
        type: "audio",
        data: cleaned,
        mime_type: mime === "audio/mp3" ? "audio/mpeg" : mime,
      });
      evaluatedAudioIncluded = true;
    }

    const decisionsAi = getGeminiDecisionsClient();
    const result = await decisionsAi.decisions.create({
      model: FLAGSHIP_GEMINI_MODELS.decisions,
      input: inputBlocks,
      questions: {
        voice_leading_clarity: {
          type: "score",
          instructions:
            "Evaluate the contrapuntal clarity, register separation, and smoothness of voice leading across staves in this conservatory score (and audio if provided).",
          criteria: RUBRIC_CRITERIA.voice_leading_clarity,
        },
        vocal_intelligibility: {
          type: "score",
          instructions:
            "Evaluate vocal projection, breathing space, and syllabic clarity relative to the orchestral accompaniment.",
          criteria: RUBRIC_CRITERIA.vocal_intelligibility,
        },
        psychometric_fidelity: {
          type: "score",
          instructions:
            "Evaluate how faithfully the harmonic progression, dynamics, and acoustic texture embody the target McKenney-Lacan trauma, entropy, and RSI register.",
          criteria: RUBRIC_CRITERIA.psychometric_fidelity,
        },
        dramatic_arc_cadence: {
          type: "score",
          instructions:
            "Evaluate the four-bar phrase contour, dramatic pacing, and cadential poise of this movement.",
          criteria: RUBRIC_CRITERIA.dramatic_arc_cadence,
        },
        low_register_mud: {
          type: "noul",
          instructions:
            "Does this movement exhibit noticeable low-register harmonic congestion or muddy bass voicing below C3?",
          criteria: {
            true_description:
              "Bass or low inner voices cluster tightly or sound boomy/congested.",
            false_description:
              "Low register is cleanly spaced, open, and acoustically clear.",
          },
        },
        contrapuntal_crowding: {
          type: "noul",
          instructions:
            "Do companion orchestral staves overcrowd or mask the lead speaking/singing character?",
          criteria: {
            true_description:
              "Multiple accompaniment parts compete with the lead voice simultaneously.",
            false_description:
              "Accompaniment supports the soloist with clear spotlight balance.",
          },
        },
        recommended_intervention: {
          type: "choice",
          instructions:
            "Select the single highest-value conservatory quality intervention for this movement.",
          criteria: INTERVENTION_CRITERIA,
        },
      },
    });

    if (!result.answers) {
      return NextResponse.json(
        {
          error:
            "Gemini Decisions API returned no rubric answers (request may have been filtered).",
        },
        { status: 502 }
      );
    }

    const parseRubric = (
      key: keyof typeof RUBRIC_CRITERIA,
      label: string
    ): AdjudicationRubricResult => {
      const ans = result.answers?.[key];
      const maxScore = RUBRIC_CRITERIA[key].length - 1;
      if (ans && ans.type === "score") {
        const topKey = Object.entries(ans.probabilities ?? {}).sort(
          ([, a], [, b]) => b - a
        )[0]?.[0];
        return {
          key,
          label,
          rawScore: Number(ans.score.toFixed(2)),
          maxScore,
          scoreNormalized: Number(
            Math.max(0, Math.min(1, ans.score / maxScore)).toFixed(3)
          ),
          topLabel:
            (topKey && ans.legend?.[topKey]) ||
            RUBRIC_CRITERIA[key][Math.round(ans.score)] ||
            "",
          confidence: Number((ans.confidence ?? 0).toFixed(3)),
        };
      }
      return {
        key,
        label,
        rawScore: 0,
        maxScore,
        scoreNormalized: 0,
        topLabel: "Unavailable",
        confidence: 0,
      };
    };

    const rubrics: AdjudicationRubricResult[] = [
      parseRubric("voice_leading_clarity", "Voice-Leading & Counterpoint"),
      parseRubric("vocal_intelligibility", "Vocal Clarity & Balance"),
      parseRubric("psychometric_fidelity", "McKenney–Lacan Fidelity"),
      parseRubric("dramatic_arc_cadence", "Phrase Arc & Cadential Poise"),
    ];

    const avgNorm =
      rubrics.reduce((sum, r) => sum + r.scoreNormalized, 0) / rubrics.length;
    const lowMudAns = result.answers.low_register_mud;
    const crowdAns = result.answers.contrapuntal_crowding;
    const intervAns = result.answers.recommended_intervention;

    const lowRegisterMudProb =
      lowMudAns?.type === "noul" ? Number(lowMudAns.noul.toFixed(3)) : 0;
    const contrapuntalCrowdingProb =
      crowdAns?.type === "noul" ? Number(crowdAns.noul.toFixed(3)) : 0;
    const recommendedIntervention =
      intervAns?.type === "choice" ? intervAns.choice : "ready_for_concert";
    const interventionConfidence =
      intervAns?.type === "choice"
        ? Number((intervAns.confidence ?? 0).toFixed(3))
        : 0;

    const overallScore = Math.round(
      Math.max(
        0,
        Math.min(
          100,
          avgNorm * 100 -
            lowRegisterMudProb * 8 -
            contrapuntalCrowdingProb * 8
        )
      )
    );
    const passGate =
      overallScore >= 72 &&
      lowRegisterMudProb < 0.65 &&
      contrapuntalCrowdingProb < 0.65;

    const report: ConservatoryAdjudicationReport = {
      model: FLAGSHIP_GEMINI_MODELS.decisions,
      evaluatedAudioIncluded,
      evaluatedAtIso: new Date().toISOString(),
      overallScore,
      passGate,
      rubrics,
      lowRegisterMudProb,
      contrapuntalCrowdingProb,
      recommendedIntervention,
      interventionConfidence,
      deterministicAudit: body.deterministicAudit ?? {
        clarityScore: overallScore,
        lowIntervalViolations: 0,
        parallelPerfectViolations: 0,
        tessituraStrainCount: 0,
        crowdedMeasuresCount: 0,
        prosodyMismatchCount: 0,
        issues: [],
      },
    };

    return NextResponse.json(report);
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
