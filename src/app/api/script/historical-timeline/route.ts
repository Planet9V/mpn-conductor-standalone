import { NextRequest, NextResponse } from "next/server";
import { getGeminiClient, formatGeminiError } from "@/lib/server/gemini-client";
import { extractBearerToken } from "@/lib/server/api-quota-guard";
import { verifyFirebaseIdToken } from "@/lib/server/firebase-token-verify";
import { HISTORICAL_EPOCHS } from "@/lib/historical-epochs";

export const maxDuration = 300;

export async function POST(req: NextRequest) {
  try {
    const bearer = extractBearerToken(req);
    if (bearer) {
      try {
        await verifyFirebaseIdToken(bearer);
      } catch {
        // Optional auth
      }
    }

    const body = (await req.json()) as {
      rawText?: string;
      fileName?: string;
      epochIds?: string[];
      modeId?: string;
    };

    const rawText = typeof body.rawText === "string" ? body.rawText.trim() : "";
    const fileName = typeof body.fileName === "string" ? body.fileName.trim() : "sacred-passage";
    const modeId = typeof body.modeId === "string" && body.modeId.trim() ? body.modeId.trim() : "Dorian";
    const requestedIds = Array.isArray(body.epochIds) && body.epochIds.length > 0
      ? body.epochIds
      : ["early_christian_gregorian", "renaissance_polyphony", "classical_mozart"];

    const selectedEpochs = HISTORICAL_EPOCHS.filter((e) => requestedIds.includes(e.id));
    const effectiveEpochs = selectedEpochs.length > 0 ? selectedEpochs.slice(0, 6) : HISTORICAL_EPOCHS.slice(0, 3);

    if (!rawText) {
      return NextResponse.json(
        { error: "Please provide source text (scripture, psalm, hymnal, or play passage) to compare across historical epochs." },
        { status: 400 }
      );
    }

    const ai = getGeminiClient();
    const epochPromptList = effectiveEpochs
      .map(
        (e, i) =>
          `${i + 1}. eraId="${e.id}" — ${e.name} (${e.eraRange}): styleId="${e.styleId}", normal practice: ${e.whatWasNormal}`
      )
      .join("\n");

    const systemPrompt = `You are the Master Historical Musicologist and Liturgical Dramaturge for MPN Conservatory.
Take the sacred text, biblical passage, hymnal, poem, or play submitted by the user and adapt it side-by-side into EACH of these exact historical musical epochs (with special sensitivity to the ${modeId} mode and why passages are expressed differently across eras):

${epochPromptList}

Return strictly a JSON object matching this schema:
{
  "sourceTitle": string,
  "historicalVariants": [
    {
      "eraId": string,
      "eraName": string,
      "historicalContext": string,
      "rationale": string,
      "title": string,
      "author": string,
      "theme": string,
      "playIntro": string,
      "playSetting": string,
      "styleId": string,
      "keyRoot": string,
      "timeSignature": string,
      "singText": boolean,
      "vocalStyle": "art_song" | "operatic" | "chamber_choir" | "dramatic_recitative" | "spoken",
      "psychometrics": {
        "trauma": number,
        "entropy": number,
        "stability": number,
        "rsi": { "real": number, "symbolic": number, "imaginary": number },
        "disc": { "D": number, "I": number, "S": number, "C": number }
      },
      "actors": [
        {
          "id": string,
          "name": string,
          "role": string,
          "disc": { "D": number, "I": number, "S": number, "C": number },
          "discourse": "Master" | "University" | "Hysteric" | "Analyst",
          "instrumentId": string
        }
      ],
      "scenes": [
        {
          "id": string,
          "act": string,
          "sceneNumber": string,
          "title": string,
          "intro": string,
          "setting": string,
          "stageDirections": string[],
          "dialogueLines": [
            {
              "id": string,
              "speaker": string,
              "cueDirection": string,
              "text": string
            }
          ]
        }
      ]
    }
  ]
}`;

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      input: [
        {
          type: "text",
          text: `Source Name: ${fileName}\nTarget Church/Musical Mode Focus: ${modeId}\n\nText:\n${rawText.slice(0, 500000)}`,
        },
      ],
      system_instruction: systemPrompt,
      generation_config: {
        thinking_level: "low",
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
      },
      store: false,
    });

    const rawOutput = interaction.output_text?.trim() || "";
    if (!rawOutput) {
      throw new Error("Historical timeline preprocessing returned empty response.");
    }

    const parsed = JSON.parse(rawOutput);

    return NextResponse.json({
      success: true,
      timeline: parsed,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
