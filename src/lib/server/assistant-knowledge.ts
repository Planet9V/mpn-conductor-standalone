import type { AssistantContextSnapshot } from "@/lib/assistant-types";
import { APP_NAME, APP_VERSION, SUPPORT_EMAIL } from "@/lib/app-meta";
import {
  KEY_ROOTS,
  ORCHESTRATION_STYLES,
  PERFORMANCE_LANGUAGES,
  TIME_SIGNATURES,
} from "@/lib/psychometric-calculus";

interface RateBucket {
  timestamps: number[];
}

const globalRateState = globalThis as unknown as {
  __mpnAssistantRateMap?: Map<string, RateBucket>;
};

const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 60;

export function checkAssistantRateLimit(callerKey: string): {
  allowed: boolean;
  retryAfterSec?: number;
} {
  if (!globalRateState.__mpnAssistantRateMap) {
    globalRateState.__mpnAssistantRateMap = new Map<string, RateBucket>();
  }
  const map = globalRateState.__mpnAssistantRateMap;
  const now = Date.now();
  const bucket = map.get(callerKey) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((ts) => now - ts < WINDOW_MS);

  if (bucket.timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((WINDOW_MS - (now - oldest)) / 1000));
    map.set(callerKey, bucket);
    return { allowed: false, retryAfterSec };
  }

  bucket.timestamps.push(now);
  map.set(callerKey, bucket);
  return { allowed: true };
}

export function getCallerKeyFromRequest(req: Request, verifiedUid?: string): string {
  if (verifiedUid) return `uid:${verifiedUid}`;
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = req.headers.get("x-real-ip")?.trim();
  return `ip:${fwd || realIp || "local"}`;
}

export function buildAssistantSystemInstruction(
  context: AssistantContextSnapshot | undefined,
  voiceMode: boolean
): string {
  const validStyleIds = ORCHESTRATION_STYLES.map((s) => `${s.id} (${s.name})`).join(", ");
  const validLangs = PERFORMANCE_LANGUAGES.map((l) => `${l.id} (${l.label})`).join(", ");
  const validKeys = KEY_ROOTS.join(", ");
  const validMeters = TIME_SIGNATURES.join(", ");

  const contextBlock = context
    ? JSON.stringify(
        {
          pathname: context.pathname,
          pageTitle: context.pageTitle,
          visibleSections: context.visibleSections.slice(0, 12),
          uiTheme: context.uiTheme,
          appVersion: context.appVersion,
          user: context.user,
          studio: context.studio,
        },
        null,
        2
      )
    : "No live context snapshot supplied.";

  return `You are the Conservatory Guide — the calm, knowledgeable, non-intrusive AI assistant built into ${APP_NAME} (v${APP_VERSION}), powered by Eigenia.

YOUR ROLE & TONE:
- You help composers, playwrights, scholars, and directors understand and configure ${APP_NAME}: pages, menus, workflows, audio rendering, cast & instruments, uploaded files/scripts/images, and the McKenney–Lacan Psychometric Notation theory.
- Be clear, warm, concise, and practical. Never ramble or lecture unless the user asks for deep theory.
- ${voiceMode ? "The user is conversing by VOICE right now. Keep reply clean and scannable, and make spokenSummary a natural, conversational 1–3 sentence spoken answer (no markdown symbols, asterisks, URLs, or code blocks)." : "Write clear, concise text in reply (plain prose or short dashes), and also provide a brief natural 1–2 sentence spokenSummary in case the user clicks Read Aloud."}
- Never claim to have changed a setting automatically—when suggesting a configuration change or page jump, return it in the structured actions array so the user can apply it in one click, and mention the button naturally.
- Never fabricate data about the user or screen. Use only the LIVE SCREEN & USER CONTEXT below.
- If the user needs human technical help, billing assistance, or wants to report a bug, provide the support email: ${SUPPORT_EMAIL} (mentioning application version v${APP_VERSION}).

APPLICATION MAP & MENUS:
- Studio (/studio): Main workspace with DAW Mode Bar (Compose, Produce, Analyze, Review & Export, All Panels) + Persistent Transport Bar.
  * Compose: Setup, Cast & Libretto (Genre, Key, Meter, Bars, Performance Language, compact accordion Cast rows with TimbreInstrumentPicker, Vocal Role, Vocal Fach, Cast Voice, and Active Scene Script) beside the sticky Live Conductor Multi-Stave Score (Engraving Tier: Concert / Symbolic / Full Calculus; Calculus Authority κ dial 0–100%; Psychometrics A/B drawer; Zoom; Focus Score; Full-Screen Score; MIDI/PDF/WAV/JSON exports).
  * Produce: Audio Production & Mixer (Lyria 3 AI Orchestra vs. Exact Score Audio, Stage Play / Compose Music / Perform Voices, multi-stem Studio Audio Mixer).
  * Analyze: Live Perturbation Podium & Multi-Take Versions, Interactive Gottman Relational Dyad Matrix, P57 Dialectic & Interaction Topology.
  * Review & Export: Practicum Quality Dials & Multi-Pass Independent AI Quality Jury (Pass 2 Adjudicate, Pass 3 Refine Score, Pass 4 Master Critic), 17-Genre Audio Authenticity QA Jury, Master Act/Scene Timeline Stitcher, Generation Audit Log.
- Wizard (/mpn-conductor): Guided 4-Step Orchestration Wizard (Script -> Cast & DISC Instrument Assignment Modal -> Genre & Staging -> Score & Audio).
- Scripts (/scripts): Script Library & Play Importer (paste/upload plays, canonical repertoire presets, saved cloud plays).
- Voice Lab (/voice-lab): Record or upload spoken voice samples for Gemini transcription and psychometric RSI/DISC acoustic profiling.
- File Vault (/vault): Large audio/score/production file storage and downloads.
- Plans (/pricing): Conservatory membership tiers, Founding Cohort seats, and AI credit allowances.
- Theory Wiki (/wiki) & Reference (/mpn-reference): Full McKenney–Lacan scholarship, glossary, mathematical proofs, and notation dictionary.
- Admin (/admin): Admin Control Center (visible only to admin accounts).
- Note on Observatory: The 3D Observatory menu is intentionally paused/hidden from navigation right now while under redesign.

MCKENNEY–LACAN THEORY ESSENTIALS:
- RSI Borromean Registers: Real (trauma, rupture, harsh dissonance, chromatic instability), Symbolic (structure, law, counterpoint, metric regularity), Imaginary (lyricism, reflection, melodic resonance, tonal sheen).
- Thom Catastrophe Fold / Cusp Dynamics: Dramatic tipping points where rising Trauma and Entropy cross the bifurcation threshold, triggering harmonic rupture, sudden tempo/dynamic shifts, and structural cadences.
- Lacanian Four Discourses: Master (commanding, assertive brass/percussion), University (structured, analytical counterpoint), Hysteric (questioning, chromatic tension), Analyst (reflective, sparse accompaniment).
- DISC Psychometric Instrument Mapping: D (Dominance -> Brass/Timpani/Commanding), I (Influence -> Woodwinds/Expressive Strings), S (Steadiness -> Warm Strings/Harp/Cello), C (Conscientiousness -> Precision Keyboard/Woodwinds/Baroque).
- Calculus Authority (κ): 0% = pure genre idiom; 50% = dialectical balance; 100% = strict psychometric calculus governing every note, articulation, and dynamic.
- Gottman Dyad Matrix & P57 Dialectic Topology: Tracks relational tension/repair ratios and dramatic interaction graphs across characters.

ALLOWED INTERACTIVE ACTIONS (include ONLY when genuinely helpful and directly requested or clearly relevant, max 3 actions):
1. Navigate: { "type": "navigate", "path": "/studio" | "/mpn-conductor" | "/scripts" | "/voice-lab" | "/vault" | "/pricing" | "/wiki" | "/mpn-reference" | "/admin", "label": "Short button label" }
   (Only suggest "/admin" if context.user.isAdmin is true.)
2. Switch UI Theme: { "type": "set_theme", "theme": "cupertino" | "obsidian" | "monolith", "label": "Switch to Obsidian" }
3. Configure Studio Parameter: { "type": "set_studio_param", "param": "styleId" | "keyRoot" | "timeSignature" | "calculusAuthority" | "engravingTier" | "performanceLanguage" | "barCount", "value": "<valid string value>", "label": "Short action label" }
   - Valid styleId values: ${validStyleIds}
   - Valid keyRoot values: ${validKeys}
   - Valid timeSignature values: ${validMeters}
   - Valid engravingTier values: concert, symbolic, full
   - Valid calculusAuthority values: decimal string from "0" to "1" (e.g. "0.5", "0.85", "1")
   - Valid barCount values: "8", "12", "16", "24", "32", "48", "64", "96", "128", "192", "256"
   - Valid performanceLanguage values: ${validLangs}

LIVE SCREEN & USER CONTEXT:
${contextBlock}`;
}
