import { NextRequest, NextResponse } from "next/server";
import { getGeminiClient, formatGeminiError } from "@/lib/server/gemini-client";
import { extractBearerToken } from "@/lib/server/api-quota-guard";
import { verifyFirebaseIdToken } from "@/lib/server/firebase-token-verify";

export const maxDuration = 300;

const MAX_FILE_BASE64_LEN = 10_000_000; // ~7.5 MB decoded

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
      fileBase64?: string;
      mimeType?: string;
      fileName?: string;
      preferredStyleId?: string;
    };

    const rawText = typeof body.rawText === "string" ? body.rawText.trim() : "";
    const fileBase64 = typeof body.fileBase64 === "string" ? body.fileBase64.trim() : "";
    const mimeType = typeof body.mimeType === "string" ? body.mimeType.toLowerCase().trim() : "";
    const fileName = typeof body.fileName === "string" ? body.fileName.trim() : "document";
    const preferredStyleId = typeof body.preferredStyleId === "string" ? body.preferredStyleId.trim() : "";

    if (!rawText && !fileBase64) {
      return NextResponse.json(
        { error: "Please provide text or upload a document (.docx, .pdf, .txt, .md, poetry, scripture, or music sheet)." },
        { status: 400 }
      );
    }

    let extractedText = rawText;

    if (fileBase64) {
      if (fileBase64.length > MAX_FILE_BASE64_LEN) {
        return NextResponse.json(
          { error: `File "${fileName}" is too large (max 7.5 MB).` },
          { status: 400 }
        );
      }

      try {
        const buffer = Buffer.from(fileBase64, "base64");
        // If text-like or markdown/rtf/csv/json
        if (
          mimeType.includes("text/") ||
          mimeType.includes("json") ||
          mimeType.includes("csv") ||
          fileName.endsWith(".txt") ||
          fileName.endsWith(".md") ||
          fileName.endsWith(".rtf") ||
          fileName.endsWith(".csv")
        ) {
          extractedText = buffer.toString("utf8");
        } else if (fileName.endsWith(".docx") || fileName.endsWith(".doc") || mimeType.includes("word")) {
          // For Word docs (.docx / .doc), extract readable text fragments using regex/XML strip from buffer
          const str = buffer.toString("utf8");
          const cleaned = str
            .replace(/<w:p[^>]*>/g, "\n")
            .replace(/<[^>]+>/g, " ")
            .replace(/&amp;/g, "&")
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/\s+/g, " ")
            .trim();
          extractedText = cleaned.length > 40 ? cleaned : buffer.toString("latin1").replace(/[^\x20-\x7E\n\r\t]/g, " ").replace(/\s+/g, " ").trim();
        } else if (fileName.endsWith(".pdf") || mimeType.includes("pdf")) {
          const str = buffer.toString("latin1");
          const matches = str.match(/\(([^)]+)\)/g);
          if (matches && matches.length > 3) {
            extractedText = matches.map((m) => m.slice(1, -1)).join(" ");
          } else {
            extractedText = buffer.toString("utf8").replace(/[^\x20-\x7E\n\r\t]/g, " ").replace(/\s+/g, " ").trim();
          }
        } else {
          extractedText = buffer.toString("utf8").replace(/[^\x20-\x7E\n\r\t]/g, " ").replace(/\s+/g, " ").trim();
        }
      } catch (parseErr) {
        console.warn("[smart-convert] File buffer decode fallback:", parseErr);
      }
    }

    if (!extractedText || extractedText.length < 3) {
      return NextResponse.json(
        { error: `Could not extract readable text from "${fileName}". Please paste the text or try another file.` },
        { status: 400 }
      );
    }

    // Use Gemini AI to intelligently analyze and convert any unstructured text (poem, Bible passage, play, music lyrics, story) into MPN Conservatory play structure
    const ai = getGeminiClient();
    const systemPrompt = `You are the Master Dramaturge and Musicological AI for MPN Conservatory.
Your job is to take ANY unstructured text submitted by the user—whether it is a Word document (.docx), a PDF, a poem, a biblical psalm or passage, song lyrics with chords, a stage play, or a literary story—and intelligently transform it into a fully structured MPN Conservatory play JSON object.

Rules for conversion:
1. Detect the form of the text (e.g., Lyric Poem, Biblical Verse/Psalm, Stage Drama, Narrative Story, or Song/Chords).
2. Create a fitting Title, Author (or "Traditional / Adapted"), Theme, and Play Intro summarizing its poetic or dramatic arc.
3. Partition the text into logical Acts and Scenes (e.g. Act I, Scene 1 or Movement I: Invocations).
4. Extract or assign Speaking Characters / Voices (e.g., "Narrator", "Psalmist", "Voice I", "Voice II", "Chorus", or characters in the text) and map each to a DISC behavioral archetype (D, I, S, C), a Lacanian Discourse ("Master", "University", "Hysteric", "Analyst"), and a matching orchestral instrument (violin, cello, flute, harp, organ, brass, piano, lute, etc.).
5. Structure dialogueLines with speaker, cueDirection (mood/delivery), and text.
6. Set appropriate styleId (e.g. "orchestral_romantic", "sacred_polyphony", "baroque_chamber", "folk_ballad", "cinematic_epic"), keyRoot (e.g. "D", "E minor", "A"), timeSignature ("4/4", "3/4", "6/8"), and psychometrics (trauma, entropy, stability, rsi, disc).

Return strictly a JSON object matching this TypeScript schema:
{
  "title": string,
  "author": string,
  "theme": string,
  "playIntro": string,
  "playSetting": string,
  "rationale": string,
  "styleId": string,
  "keyRoot": string,
  "timeSignature": string,
  "singText": boolean,
  "vocalStyle": "art_song" | "operatic" | "dramatic_recitative" | "spoken",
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
}`;

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      input: [
        {
          type: "text",
          text: `Source Document Name: ${fileName}\nPreferred Musical/Aesthetic Style: ${preferredStyleId || "auto-detect"}\n\nContent:\n${extractedText.slice(0, 250000)}`,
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
      throw new Error("AI conversion returned empty response.");
    }

    const parsedDraft = JSON.parse(rawOutput);

    return NextResponse.json({
      success: true,
      draft: parsedDraft,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
