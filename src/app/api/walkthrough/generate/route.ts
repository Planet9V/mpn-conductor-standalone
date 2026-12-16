import { NextRequest, NextResponse } from "next/server";
import { runWithGeminiQuota } from "@/lib/server/api-quota-guard";
import {
  FLAGSHIP_GEMINI_MODELS,
  formatGeminiError,
  getGeminiTtsClient,
} from "@/lib/server/gemini-client";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

interface WalkthroughNarrationRequest {
  chapterId?: string;
  language?: string;
  customScript?: string;
  voice?: string;
  generateVideo?: boolean;
  motionPrompt?: string;
}

const LANGUAGE_MAP: Record<string, { code: string; label: string }> = {
  en: { code: "en-GB", label: "English" },
  nl: { code: "nl-NL", label: "Nederlands" },
  de: { code: "de-DE", label: "Deutsch" },
  fr: { code: "fr-FR", label: "Français" },
  it: { code: "it-IT", label: "Italiano" },
  es: { code: "es-ES", label: "Español" },
};

const WALKTHROUGH_NARRATOR_VOICE = "Kore" as const;
const WALKTHROUGH_NARRATOR_STYLE =
  "Intimate, unhurried, deeply expressive British arts documentary female narrator speaking softly in a quiet concert hall, natural breath pauses between clauses, refined cinematic poise, warm and completely human, never rushed or mechanical";

const CHAPTER_SCRIPTS: Record<string, Record<string, string>> = {
  "act1-calculus": {
    en: "Every great production begins in stillness... a single page of dialogue, waiting to be heard. Inside this conservatory, your dramatic text is read with the care of a dramaturg—sensing every quiet hesitation, every rising confrontation, and every emotional turning point—until the scene unfolds across a full, living orchestral score.",
    nl: "Elke grote voorstelling begint in stilte... een enkele bladzijde dialoog, wachtend om gehoord te worden. In dit conservatorium wordt uw toneeltekst gelezen met de aandacht van een dramaturg—elke aarzeling, elk keerpunt en elke onderstroom vertaald naar een levende orkestpartituur.",
    de: "Jede große Inszenierung beginnt in der Stille... eine einzelne Seite Dialog, die darauf wartet, gehört zu werden. In diesem Konservatorium wird Ihr dramatischer Text mit der Sorgfalt eines Dramaturgen gelesen—bis jede Spannung und jeder Wendepunkt als lebendige Orchesterpartitur erklingt.",
    fr: "Toute grande œuvre scénique naît dans le silence... une simple page de dialogue qui attend d'être entendue. Dans ce conservatoire, votre texte est lu avec l'écoute d'un dramaturge—chaque hésitation, chaque tension, chaque bascule prenant vie dans une véritable partition orchestrale.",
    it: "Ogni grande messa in scena nasce nel silenzio... una sola pagina di dialogo in attesa di prendere voce. In questo conservatorio il vostro testo drammatico viene letto con la sensibilità di un drammaturgo, fino a trasformarsi in una partitura orchestrale viva e respirante.",
    es: "Toda gran obra escénica comienza en el silencio... una sola página de diálogo esperando ser escuchada. En este conservatorio, su texto dramático se lee con la sensibilidad de un dramaturgo, hasta desplegarse en una partitura orquestal viva.",
  },
  "act2-ensemble": {
    en: "Music alone is only half the theater. Listen as seventeen distinct musical traditions—from Baroque chamber strings to midnight jazz noir—cast their own authentic instruments automatically... while up to sixteen character voices step forward to speak your lines, or sing them aloud in six European languages.",
    nl: "Muziek alleen is slechts de helft van het theater. Luister hoe zeventien muzikale tradities—van barokke kamermuziek tot nachtelijke jazz noir—automatisch hun eigen authentieke instrumenten bezetten, terwijl zestien karakterstemmen uw tekst spreken of zingen in zes talen.",
    de: "Musik allein ist nur die halbe Bühne. Hören Sie, wie siebzehn musikalische Traditionen—von barocker Kammermusik bis zu nächtlichem Jazz Noir—automatisch ihre authentischen Instrumente besetzen, während bis zu sechzehn Rollenstimmen Ihren Text in sechs Sprachen sprechen oder singen.",
    fr: "La musique seule n'est que la moitié du théâtre. Écoutez dix-sept traditions musicales—du contrepoint baroque au jazz noir nocturne—réunir automatiquement leurs véritables instruments, tandis que jusqu'à seize voix interprètent ou chantent vos répliques en six langues.",
    it: "La musica da sola è soltanto metà del teatro. Ascoltate diciassette tradizioni musicali—dal contrappunto barocco al jazz noir notturno—scegliere automaticamente i propri strumenti autentici, mentre fino a sedici voci recitano o cantano il vostro testo in sei lingue.",
    es: "La música por sí sola es apenas la mitad del teatro. Escuche cómo diecisiete tradiciones musicales—del contrapunto barroco al jazz noir nocturno—reúnen automáticamente sus instrumentos auténticos, mientras hasta dieciséis voces interpretan o cantan sus líneas en seis idiomas.",
  },
  "act3-observatory": {
    en: "Step behind the curtain to study the hidden emotional architecture of every scene... trace how dramatic pressure gathers and resolves... and preserve every score and rehearsal take in your own private archive. Admission is complimentary with your Google account—the house is open whenever you are ready to begin.",
    nl: "Stap achter het doek om de verborgen emotionele architectuur van elke scène te bestuderen, zie hoe dramatische spanning zich opbouwt en oplost, en bewaar elke partituur en repetitie veilig in uw eigen privéarchief. Toegang is kosteloos met uw Google-account.",
    de: "Treten Sie hinter den Vorhang, um die verborgene emotionale Architektur jeder Szene zu studieren, verfolgen Sie, wie dramatische Spannung wächst und sich löst, und bewahren Sie jede Partitur sicher in Ihrem persönlichen Archiv. Der Eintritt ist mit Ihrem Google-Konto kostenfrei.",
    fr: "Passez côté coulisses pour observer l'architecture émotionnelle de chaque scène, suivre comment la tension dramatique s'élève puis se dénoue, et conserver chaque partition dans vos archives privées. L'admission est gratuite avec votre compte Google—la maison vous est ouverte.",
    it: "Entrate dietro le quinte per osservare l'architettura emotiva di ogni scena, seguire l'ascesa e la risoluzione della tensione drammatica e custodire ogni partitura nel vostro archivio privato. L'ingresso è gratuito con il vostro account Google.",
    es: "Adéntrese entre bastidores para estudiar la arquitectura emocional de cada escena, observar cómo crece y se resuelve la tensión dramática, y conservar cada partitura en su archivo privado. La admisión es gratuita con su cuenta de Google—la casa está abierta.",
  },
  "act4-invitation": {
    en: "This is M. P. N. Conservatory... where your written scenes are studied, scored across seventeen musical traditions, and performed aloud in six languages. Sign in free with your Google account... and step inside whenever you are ready.",
    nl: "Dit is MPN Conservatory... waar uw geschreven scènes worden bestudeerd, georkestreerd in zeventien muzikale tradities en uitgevoerd in zes talen. Log kosteloos in met uw Google-account... en treed binnen wanneer u er klaar voor bent.",
    de: "Dies ist das MPN Conservatory... wo Ihre geschriebenen Szenen studiert, in siebzehn musikalischen Traditionen orchestriert und in sechs Sprachen zum Leben erweckt werden. Melden Sie sich kostenlos mit Ihrem Google-Konto an... und treten Sie ein, wann immer Sie bereit sind.",
    fr: "Voici MPN Conservatory... où vos scènes écrites sont étudiées, orchestrées selon dix-sept traditions musicales et interprétées en six langues. Connectez-vous gratuitement avec votre compte Google... et entrez dès que vous êtes prêt.",
    it: "Questo è MPN Conservatory... dove le vostre scene scritte vengono studiate, orchestrate in diciassette tradizioni musicali e interpretate in sei lingue. Accedete gratuitamente con il vostro account Google... ed entrate quando siete pronti.",
    es: "Esto es MPN Conservatory... donde sus escenas escritas se estudian, se orquestan en diecisiete tradiciones musicales y cobran vida en seis idiomas. Inicie sesión gratis con su cuenta de Google... y entre cuando esté listo.",
  },
};

export async function POST(req: NextRequest) {
  return runWithGeminiQuota(req, "walkthrough_generate", () => handlePost(req));
}

async function handlePost(req: NextRequest) {
  try {
    const body = (await req.json()) as WalkthroughNarrationRequest;
    const chapterId =
      body.chapterId && body.chapterId in CHAPTER_SCRIPTS
        ? body.chapterId
        : "act1-calculus";
    const langKey =
      body.language && body.language in LANGUAGE_MAP ? body.language : "en";
    const langSpec = LANGUAGE_MAP[langKey];
    const voice = WALKTHROUGH_NARRATOR_VOICE;

    const script =
      (body.customScript || "").trim().slice(0, 600) ||
      CHAPTER_SCRIPTS[chapterId][langKey] ||
      CHAPTER_SCRIPTS[chapterId].en;

    const audioAi = getGeminiTtsClient();
    const ttsInteraction = await audioAi.interactions.create({
      model: FLAGSHIP_GEMINI_MODELS.dramaticTts,
      input: [
        {
          type: "text",
          text: script,
          annotations: [
            {
              type: "speech_metadata",
              style: WALKTHROUGH_NARRATOR_STYLE,
            },
          ],
        },
      ],
      response_format: { type: "audio" },
      generation_config: {
        speech_config: [
          {
            language: langSpec.code,
            voice,
          },
        ],
      },
    } as Parameters<typeof audioAi.interactions.create>[0]);

    const ttsRecord = ttsInteraction as unknown as {
      output_audio?: { data?: string; mime_type?: string };
      steps?: Array<{
        type?: string;
        content?: Array<{ type?: string; data?: string; mime_type?: string }>;
      }>;
    };

    let audioB64 = ttsRecord.output_audio?.data ?? "";
    let audioMime = ttsRecord.output_audio?.mime_type || "audio/wav";
    if (!audioB64) {
      for (const step of ttsRecord.steps ?? []) {
        if (step.type === "model_output") {
          for (const block of step.content ?? []) {
            if (block.type === "audio" && block.data) {
              audioB64 = block.data;
              audioMime = block.mime_type || "audio/wav";
              break;
            }
          }
        }
        if (audioB64) break;
      }
    }

    if (!audioB64) {
      return NextResponse.json(
        { error: "Unable to synthesize live audio guide track." },
        { status: 502 }
      );
    }

    let videoDataUrl: string | null = null;
    if (body.generateVideo) {
      const videoInteraction = await audioAi.interactions.create(
        {
          model: FLAGSHIP_GEMINI_MODELS.cinemaVideo,
          input:
            (body.motionPrompt || "").trim().slice(0, 500) ||
            "Serene architectural cinema glide across a grand oak concert hall stage illuminated by a single silver-white theatrical beam onto a concert grand piano. 35mm medium-format elegance, zero text.",
          background: false,
          store: false,
          stream: false,
          response_format: {
            type: "video",
            aspect_ratio: "16:9",
            duration: "5s",
            resolution: "720p",
          },
        } as Parameters<typeof audioAi.interactions.create>[0],
        { timeout: 300_000 }
      );

      const vidRecord = videoInteraction as unknown as {
        output_video?: { data?: string; mime_type?: string };
      };
      if (vidRecord.output_video?.data) {
        videoDataUrl = `data:${vidRecord.output_video.mime_type || "video/mp4"};base64,${vidRecord.output_video.data}`;
      }
    }

    return NextResponse.json({
      chapterId,
      language: langKey,
      languageLabel: langSpec.label,
      voice,
      script,
      modelAudio: FLAGSHIP_GEMINI_MODELS.dramaticTts,
      modelVideo: body.generateVideo ? FLAGSHIP_GEMINI_MODELS.cinemaVideo : null,
      audioDataUrl: `data:${audioMime};base64,${audioB64}`,
      videoDataUrl,
      createdAtIso: new Date().toISOString(),
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
