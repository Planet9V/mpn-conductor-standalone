import type { PsychometricState } from "./psychometric-calculus";

export type DeliveryPace = "largo" | "adagio" | "andante" | "allegro" | "presto";

export type DialogueTransitionType =
  | "normal"
  | "interruption"
  | "dramatic_beat"
  | "catastrophe_silence";

export type VocalBurstType = "breath" | "gasp" | "laugh" | "sigh" | "none";

export interface LinePsychometrics {
  trauma: number;
  entropy: number;
  stability: number;
  dominantRegister?: "Real" | "Symbolic" | "Imaginary";
}

export interface DialogueCueEntry {
  order: number;
  lineId: string;
  speaker: string;
  voiceName: string;
  text: string;
  startSec: number;
  endSec: number;
  speechDurationSec: number;
  pauseAfterSec: number;
  transitionType: DialogueTransitionType;
  dramaticBeat?: string;
  tone?: string;
  pace?: DeliveryPace;
  linePsychometrics: LinePsychometrics;
  isCuspRupture: boolean;
}

export interface DialogueCueSheet {
  preludeSec: number;
  cues: DialogueCueEntry[];
  lastSpeechEndSec: number;
  cadenceTailSec: number;
  totalTargetSec: number;
  speechOnlySec: number;
  sampleRate: number;
  channels: number;
}

export interface DialogueTurn {
  id: string;
  speaker: string;
  targetSpeaker?: string;
  cueDirection: string;
  tone?: string;
  pace?: DeliveryPace;
  activeBiases?: string[];
  dramaticBeat?: string;
  transitionType?: DialogueTransitionType;
  vocalBurst?: VocalBurstType;
  linePsychometrics?: LinePsychometrics;
  text: string;
}

export interface DialecticalInteraction {
  id: string;
  source: string;
  target: string;
  relationType:
    | "explicit_address"
    | "implicit_reference"
    | "tension_bond"
    | "alliance";
  dissonance: number;
  tone: string;
  pace: string;
  biasesExploited: string[];
  summary: string;
}

export interface PlayScene {
  id: string;
  act: string;
  sceneNumber: string;
  title: string;
  intro: string;
  setting: string;
  stageDirections: string[];
  dialogueLines: DialogueTurn[];
  interactions?: DialecticalInteraction[];
  styleId?: string;
  keyRoot?: string;
  timeSignature?: string;
  psychometrics?: PsychometricState;
}

export type ParsedPlayScene = PlayScene;

export interface PlayStagingContext {
  playIntro?: string;
  playSetting?: string;
  sceneLabel: string;
  sceneIntro: string;
  sceneSetting: string;
  stageDirections: string[];
  dialogueLines: DialogueTurn[];
  interactions?: DialecticalInteraction[];
}

export interface ParsedRawPlayResult {
  playIntro: string;
  playSetting: string;
  detectedSpeakers: string[];
  scenes: PlayScene[];
}

export interface SpokenLibrettoLine {
  id: string;
  speaker: string;
  text: string;
  cueDirection: string;
  tone?: string;
  pace?: DeliveryPace;
  targetSpeaker?: string;
  activeBiases?: string[];
  dramaticBeat?: string;
  transitionType?: DialogueTransitionType;
  vocalBurst?: VocalBurstType;
  linePsychometrics?: LinePsychometrics;
}

export interface PerformanceLibretto {
  spokenLines: SpokenLibrettoLine[];
  pureSpokenText: string;
  stageDirections: string[];
  silentDirectionNotes: string[];
  settingContext: string;
  sceneSummary: string;
  distinctSpeakers: string[];
}

function toTitleCaseSpeaker(raw: string): string {
  const cleaned = raw
    .replace(/[:.\-]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "";
  if (
    (cleaned === cleaned.toUpperCase() || cleaned === cleaned.toLowerCase()) &&
    cleaned.length > 1
  ) {
    return cleaned
      .toLowerCase()
      .split(" ")
      .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
      .join(" ");
  }
  return cleaned;
}

/**
 * Strips leading speaker headers, parenthetical/bracketed stage directions,
 * and formatting residue so only pure vocalizable words remain.
 */
export function sanitizeSpokenLine(raw: string): {
  speaker: string;
  cueDirection: string;
  text: string;
} {
  let working = String(raw ?? "").replace(/\r\n/g, "\n").trim();
  if (!working) {
    return { speaker: "", cueDirection: "", text: "" };
  }

  let speaker = "";
  const cues: string[] = [];

  // Extract leading "SPEAKER (cue): text" or "SPEAKER [cue]: text"
  const speakerPrefix = working.match(
    /^([A-Z][A-Za-z0-9'’.\- ]{1,36}?)(?:\s*[\(\[]([^\)\]]{1,90})[\)\]])?\s*:\s*([\s\S]+)$/
  );
  if (speakerPrefix) {
    const candidate = speakerPrefix[1].trim();
    const isMeta = /^(ACT|SCENE|PROLOGUE|EPILOGUE|INTRO|SETTING|STAGE|NOTE|LYRICS)$/i.test(
      candidate
    );
    if (!isMeta && candidate.split(/\s+/).length <= 4) {
      speaker = toTitleCaseSpeaker(candidate);
      if (speakerPrefix[2]) cues.push(speakerPrefix[2].trim());
      working = speakerPrefix[3].trim();
    }
  }

  // Extract inline [stage cues] and (delivery cues)
  working = working.replace(/\[([^\]]+)\]/g, (_, inner: string) => {
    const c = inner.trim();
    if (c) cues.push(c);
    return " ";
  });
  working = working.replace(/\(([^)]+)\)/g, (_, inner: string) => {
    const c = inner.trim();
    if (c) cues.push(c);
    return " ";
  });

  // Remove stray speaker colon prefixes if nested
  working = working
    .replace(/^[A-Z]{2,}(?:\s+[A-Z]{2,})?\s*:\s*/, "")
    .replace(/\s+/g, " ")
    .replace(/^["“]|["”]$/g, "")
    .trim();

  return {
    speaker,
    cueDirection: cues.join("; "),
    text: working,
  };
}

const ACT_HEADER_RX = /^ACT\s+([IVXLC0-9]+)(?:\s*[:.,\-—]\s*(.*))?$/i;
const SCENE_HEADER_RX = /^SCENE\s+([IVXLC0-9]+)(?:\s*[:.,\-—]\s*(.*))?$/i;
const ACT_SCENE_COMBINED_RX =
  /^ACT\s+([IVXLC0-9]+)\s*,\s*SCENE\s+([IVXLC0-9]+)(?:\s*[:.,\-—]\s*(.*))?$/i;
const STANDALONE_SPEAKER_RX = /^[A-Z][A-Z0-9'’.\- ]{1,32}$/;

/**
 * Parses raw dramatic play text (screenplay, Shakespearean folio, or colon-delimited script)
 * into structured Act/Scene objects while separating silent cues from spoken dialogue.
 */
export function parseRawPlayText(rawText: string): ParsedRawPlayResult {
  const normalized = String(rawText ?? "").replace(/\r\n/g, "\n");
  const lines = normalized.split("\n");

  let playIntro = "";
  let playSetting = "";
  const scenes: PlayScene[] = [];
  const speakerSet = new Set<string>();

  let currentAct = "Act I";
  let currentScene: PlayScene | null = null;
  let pendingSpeaker = "";
  let pendingCue = "";
  let lineCounter = 0;

  const ensureScene = () => {
    if (!currentScene) {
      const idx = scenes.length + 1;
      currentScene = {
        id: `scene-${idx}`,
        act: currentAct,
        sceneNumber: `Scene ${idx}`,
        title: `Scene ${idx}`,
        intro: "",
        setting: playSetting,
        stageDirections: [],
        dialogueLines: [],
      };
      scenes.push(currentScene);
    }
    return currentScene;
  };

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      pendingSpeaker = "";
      pendingCue = "";
      continue;
    }

    // Play-level metadata
    const prologueMatch = trimmed.match(/^(?:PROLOGUE|SYNOPSIS)\s*:\s*(.+)$/i);
    if (prologueMatch && scenes.length === 0) {
      playIntro = playIntro
        ? `${playIntro} ${prologueMatch[1].trim()}`
        : prologueMatch[1].trim();
      continue;
    }
    const introMatch = trimmed.match(/^INTRO\s*:\s*(.+)$/i);
    if (introMatch) {
      if (currentScene) {
        currentScene.intro = currentScene.intro
          ? `${currentScene.intro} ${introMatch[1].trim()}`
          : introMatch[1].trim();
      } else {
        playIntro = playIntro
          ? `${playIntro} ${introMatch[1].trim()}`
          : introMatch[1].trim();
      }
      continue;
    }
    const settingMatch = trimmed.match(/^SETTING\s*:\s*(.+)$/i);
    if (settingMatch) {
      if (currentScene) {
        currentScene.setting = settingMatch[1].trim();
      } else {
        playSetting = settingMatch[1].trim();
      }
      continue;
    }

    // Combined "ACT I, SCENE 2: Title"
    const combined = trimmed.match(ACT_SCENE_COMBINED_RX);
    if (combined) {
      currentAct = `Act ${combined[1].toUpperCase()}`;
      const scNum = `Scene ${combined[2]}`;
      const scTitle = (combined[3] || scNum).trim();
      currentScene = {
        id: `scene-${scenes.length + 1}`,
        act: currentAct,
        sceneNumber: scNum,
        title: scTitle,
        intro: "",
        setting: playSetting,
        stageDirections: [],
        dialogueLines: [],
      };
      scenes.push(currentScene);
      pendingSpeaker = "";
      pendingCue = "";
      continue;
    }

    // Standalone "ACT I"
    const actMatch = trimmed.match(ACT_HEADER_RX);
    if (actMatch && trimmed.length < 80) {
      currentAct = `Act ${actMatch[1].toUpperCase()}`;
      pendingSpeaker = "";
      pendingCue = "";
      continue;
    }

    // Standalone "SCENE 1. Title"
    const sceneMatch = trimmed.match(SCENE_HEADER_RX);
    if (sceneMatch && trimmed.length < 140) {
      const scNum = `Scene ${sceneMatch[1]}`;
      const scTitle = (sceneMatch[2] || scNum).trim().replace(/\.$/, "");
      currentScene = {
        id: `scene-${scenes.length + 1}`,
        act: currentAct,
        sceneNumber: scNum,
        title: scTitle,
        intro: "",
        setting: scTitle || playSetting,
        stageDirections: [],
        dialogueLines: [],
      };
      scenes.push(currentScene);
      pendingSpeaker = "";
      pendingCue = "";
      continue;
    }

    // Pure bracketed or parenthetical stage direction line
    if (
      (trimmed.startsWith("[") && trimmed.endsWith("]")) ||
      (trimmed.startsWith("(") && trimmed.endsWith(")"))
    ) {
      const inner = trimmed.slice(1, -1).trim();
      if (pendingSpeaker) {
        pendingCue = pendingCue ? `${pendingCue}; ${inner}` : inner;
      } else {
        const sc = ensureScene();
        if (inner) sc.stageDirections.push(inner);
      }
      continue;
    }

    // Inline "SPEAKER (cue): dialogue" or Shakespearean folio "SPEAKER. dialogue"
    const inlineColon = trimmed.match(
      /^([A-Za-z][A-Za-z0-9'’.\- ]{1,34}?)(?:\s*[\(\[]([^\)\]]{1,90})[\)\]])?\s*:\s*(.+)$/
    );
    const inlineFolioPeriod =
      !inlineColon &&
      trimmed.match(
        /^([A-Z][A-Z0-9'’\- ]{1,28})(?:\s*[\(\[]([^\)\]]{1,90})[\)\]])?\.\s+(.+)$/
      );
    const inlineMatch = inlineColon || inlineFolioPeriod;
    if (inlineMatch) {
      const rawName = inlineMatch[1].trim();
      const isCueWord =
        /^(STAGE|SFX|MUSIC|LIGHTING|CURTAIN|ENTER|EXIT|NOTE|DIRECTION|PROLOGUE|EPILOGUE)$/i.test(
          rawName
        );
      if (isCueWord) {
        ensureScene().stageDirections.push(trimmed);
        continue;
      }
      if (rawName.split(/\s+/).length <= 4) {
        const speaker = toTitleCaseSpeaker(rawName);
        const inlineCue = inlineMatch[2]?.trim() ?? "";
        const sanitized = sanitizeSpokenLine(inlineMatch[3]);
        const combinedCue = [inlineCue, sanitized.cueDirection]
          .filter(Boolean)
          .join("; ");
        if (sanitized.text) {
          const sc = ensureScene();
          lineCounter += 1;
          speakerSet.add(speaker);
          sc.dialogueLines.push({
            id: `ln-${lineCounter}`,
            speaker,
            cueDirection: combinedCue,
            text: sanitized.text,
          });
        }
        // Keep pendingSpeaker active so wrapped multi-line speeches stay attributed to this actor
        // until a blank line, a new speaker header, or a scene/act heading.
        pendingSpeaker = speaker;
        pendingCue = "";
        continue;
      }
    }

    // Standalone ALL-CAPS speaker header (e.g., "HAMLET" or "LADY MACBETH")
    if (
      STANDALONE_SPEAKER_RX.test(trimmed) &&
      trimmed.split(/\s+/).length <= 4 &&
      !/^(ENTER|EXIT|EXEUNT|FINIS|END|THE END)$/.test(trimmed)
    ) {
      pendingSpeaker = toTitleCaseSpeaker(trimmed);
      pendingCue = "";
      continue;
    }

    // Dialogue line belonging to pendingSpeaker or default Narrator
    const sanitized = sanitizeSpokenLine(trimmed);
    if (!sanitized.text) {
      if (sanitized.cueDirection) {
        ensureScene().stageDirections.push(sanitized.cueDirection);
      }
      continue;
    }

    const sc = ensureScene();
    const speaker = pendingSpeaker || sanitized.speaker || "Protagonist";
    const combinedCue = [pendingCue, sanitized.cueDirection]
      .filter(Boolean)
      .join("; ");
    speakerSet.add(speaker);

    // If same pendingSpeaker continues across wrapped lines, merge cleanly
    const prevLine = sc.dialogueLines[sc.dialogueLines.length - 1];
    if (
      pendingSpeaker &&
      prevLine &&
      prevLine.speaker === speaker &&
      !combinedCue
    ) {
      prevLine.text = `${prevLine.text} ${sanitized.text}`.trim();
    } else {
      lineCounter += 1;
      sc.dialogueLines.push({
        id: `ln-${lineCounter}`,
        speaker,
        cueDirection: combinedCue,
        text: sanitized.text,
      });
    }
    pendingCue = "";
  }

  // Filter out empty stub scenes if populated scenes exist
  const populated = scenes.filter(
    (s) => s.dialogueLines.length > 0 || s.stageDirections.length > 0
  );
  const finalScenes = populated.length > 0 ? populated : scenes;

  return {
    playIntro,
    playSetting,
    detectedSpeakers: Array.from(speakerSet),
    scenes: finalScenes,
  };
}

/**
 * Formats a PlayScene into clean theatrical display notation for the Studio script editor.
 */
export function formatSceneForDisplay(scene: PlayScene): string {
  const parts: string[] = [];
  if (scene.stageDirections.length > 0) {
    parts.push(`[${scene.stageDirections[0]}]`);
  }
  for (const line of scene.dialogueLines) {
    const cuePart = line.cueDirection ? ` (${line.cueDirection})` : "";
    parts.push(`${line.speaker.toUpperCase()}${cuePart}: ${line.text}`);
  }
  return parts.join("\n\n");
}

function normalizeMatchKey(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function clamp01Local(v: number): number {
  return Math.max(0, Math.min(1, v));
}

const HIGH_TRAUMA_RX =
  /\b(blood|death|die|murder|betray|ghost|horror|scream|curse|grave|poison|knife|dagger|guilt|grief|weep|despair|broken|ruin|hell|devil|kill|slay|doom|agony|wound|ash|ashes|suffer|dread|terror|madness|fury|rage|vengeance|revenge|tragic|fate|abyss|dead)\b/gi;
const HIGH_ENTROPY_RX =
  /\b(wait|stop|hurry|quick|run|never|no!|why|how|what|impossible|chaos|storm|shatter|burn|escape|now!|lies|liar|enough|silence|halt|mad|wild|beware|danger|trap|suddenly)\b/gi;
const HIGH_STABILITY_RX =
  /\b(peace|calm|rest|forgive|love|gentle|grace|quiet|still|home|truth|honor|light|dawn|hope|pray|mercy|soft|breath|remember|sweet|heart|tender|hold|trust|resolve|farewell|sleep)\b/gi;

/**
 * Estimates per-line psychometrics from line text, delivery cues, tone, and pace
 * when explicit Gemini per-line psychometrics are not yet attached (e.g., presets or
 * raw user-typed scripts). Returns a real dynamic curve anchored around `scenePsych`.
 */
export function estimateLinePsychometrics(
  line: Pick<
    SpokenLibrettoLine,
    "text" | "cueDirection" | "tone" | "pace" | "linePsychometrics" | "transitionType"
  >,
  scenePsych?: PsychometricState,
  lineIndex = 0,
  totalLines = 1
): LinePsychometrics {
  if (line.linePsychometrics) {
    const t = clamp01Local(line.linePsychometrics.trauma);
    const e = clamp01Local(line.linePsychometrics.entropy);
    const s = clamp01Local(line.linePsychometrics.stability);
    return {
      trauma: Number(t.toFixed(2)),
      entropy: Number(e.toFixed(2)),
      stability: Number(s.toFixed(2)),
      dominantRegister:
        line.linePsychometrics.dominantRegister ??
        (t >= 0.68 || e >= 0.72
          ? "Real"
          : s >= 0.62 && t <= 0.45
          ? "Imaginary"
          : "Symbolic"),
    };
  }

  const baseT = scenePsych?.trauma ?? 0.52;
  const baseE = scenePsych?.entropy ?? 0.48;
  const baseS = scenePsych?.stability ?? 0.48;
  const combined = `${line.text} ${line.cueDirection ?? ""} ${line.tone ?? ""}`;

  const traumaHits = (combined.match(HIGH_TRAUMA_RX) ?? []).length;
  const entropyHits = (combined.match(HIGH_ENTROPY_RX) ?? []).length;
  const stabilityHits = (combined.match(HIGH_STABILITY_RX) ?? []).length;
  const exclamations = (line.text.match(/!/g) ?? []).length;
  const questions = (line.text.match(/\?/g) ?? []).length;
  const dashes = (line.text.match(/[—–-]{1,2}/g) ?? []).length;

  const paceEntropyBoost =
    line.pace === "presto"
      ? 0.22
      : line.pace === "allegro"
      ? 0.12
      : line.pace === "adagio"
      ? -0.08
      : line.pace === "largo"
      ? -0.14
      : 0;

  // Gentle dramaturgical rise toward climax (~70% through scene) and settle at end
  const progress = totalLines > 1 ? lineIndex / (totalLines - 1) : 0.5;
  const arcOffset =
    progress < 0.75
      ? (progress / 0.75 - 0.35) * 0.14
      : (1 - (progress - 0.75) / 0.25) * 0.08 - 0.06;

  const trauma = clamp01Local(
    baseT +
      arcOffset +
      traumaHits * 0.09 +
      exclamations * 0.07 -
      stabilityHits * 0.07
  );
  const entropy = clamp01Local(
    baseE +
      paceEntropyBoost +
      entropyHits * 0.08 +
      questions * 0.06 +
      dashes * 0.05 +
      (line.transitionType === "interruption" ? 0.14 : 0) -
      stabilityHits * 0.06
  );
  const stability = clamp01Local(
    baseS +
      stabilityHits * 0.09 -
      traumaHits * 0.06 -
      exclamations * 0.05 -
      paceEntropyBoost * 0.5
  );

  return {
    trauma: Number(trauma.toFixed(2)),
    entropy: Number(entropy.toFixed(2)),
    stability: Number(stability.toFixed(2)),
    dominantRegister:
      trauma >= 0.68 || entropy >= 0.72
        ? "Real"
        : stability >= 0.62 && trauma <= 0.45
        ? "Imaginary"
        : "Symbolic",
  };
}

/**
 * Extracts strictly vocalizable libretto lines and silent staging metadata from either
 * raw dramatic script text or structured PlayStagingContext.
 *
 * When rawText is supplied and parses into spoken lines, rawText is ALWAYS authoritative
 * so user edits and pasted plays are never shadowed by stale preset stagingContext, while
 * matching tone/pace/bias/psychometric metadata from staging.dialogueLines is seamlessly preserved.
 */
export function extractPerformanceLibretto(input: {
  rawText?: string;
  staging?: PlayStagingContext | null;
}): PerformanceLibretto {
  const spokenLines: SpokenLibrettoLine[] = [];
  const stageDirections: string[] = [];
  const seenDirections = new Set<string>();
  const speakerSeen = new Set<string>();
  const distinctSpeakers: string[] = [];

  const pushDirection = (rawDir: string) => {
    const cleanSd = rawDir.replace(/^[\[(]+|[\])]+$/g, "").trim();
    if (!cleanSd) return;
    const key = cleanSd.toLowerCase();
    if (seenDirections.has(key)) return;
    seenDirections.add(key);
    stageDirections.push(cleanSd);
  };

  const registerLine = (
    speaker: string,
    rawLineText: string,
    cueDirection?: string,
    tone?: string,
    pace?: string,
    targetSpeaker?: string,
    activeBiases?: string[],
    meta?: {
      dramaticBeat?: string;
      transitionType?: DialogueTransitionType;
      vocalBurst?: VocalBurstType;
      linePsychometrics?: LinePsychometrics;
    }
  ) => {
    const cleaned = sanitizeSpokenLine(rawLineText);
    if (!cleaned.text) return;
    const finalSpeaker = speaker.trim() || cleaned.speaker || "Protagonist";
    const key = finalSpeaker.toLowerCase();
    if (!speakerSeen.has(key)) {
      speakerSeen.add(key);
      distinctSpeakers.push(finalSpeaker);
    }
    spokenLines.push({
      id: `line-${spokenLines.length + 1}`,
      speaker: finalSpeaker,
      text: cleaned.text,
      cueDirection: [cueDirection, cleaned.cueDirection]
        .filter(Boolean)
        .join("; "),
      tone,
      pace: pace as DeliveryPace | undefined,
      targetSpeaker,
      activeBiases,
      dramaticBeat: meta?.dramaticBeat,
      transitionType: meta?.transitionType,
      vocalBurst: meta?.vocalBurst,
      linePsychometrics: meta?.linePsychometrics,
    });
  };

  if (input.staging?.stageDirections) {
    for (const sd of input.staging.stageDirections) {
      pushDirection(sd);
    }
  }

  const parsedRaw =
    input.rawText && input.rawText.trim()
      ? parseRawPlayText(input.rawText)
      : null;
  const parsedRawLines = parsedRaw
    ? parsedRaw.scenes.flatMap((sc) => sc.dialogueLines)
    : [];

  if (parsedRaw && parsedRawLines.length > 0) {
    for (const sc of parsedRaw.scenes) {
      for (const sd of sc.stageDirections) {
        pushDirection(sd);
      }
    }

    const stagingByKey = new Map<string, DialogueTurn>();
    if (input.staging?.dialogueLines) {
      for (const dl of input.staging.dialogueLines) {
        const key = `${dl.speaker.toLowerCase()}::${normalizeMatchKey(dl.text)}`;
        if (!stagingByKey.has(key)) stagingByKey.set(key, dl);
      }
    }

    for (const dl of parsedRawLines) {
      const matchKey = `${dl.speaker.toLowerCase()}::${normalizeMatchKey(dl.text)}`;
      const enriched = stagingByKey.get(matchKey);
      registerLine(
        dl.speaker,
        dl.text,
        dl.cueDirection || enriched?.cueDirection,
        dl.tone ?? enriched?.tone,
        dl.pace ?? enriched?.pace,
        dl.targetSpeaker ?? enriched?.targetSpeaker,
        dl.activeBiases ?? enriched?.activeBiases,
        {
          dramaticBeat: dl.dramaticBeat ?? enriched?.dramaticBeat,
          transitionType: dl.transitionType ?? enriched?.transitionType,
          vocalBurst: dl.vocalBurst ?? enriched?.vocalBurst,
          linePsychometrics: dl.linePsychometrics ?? enriched?.linePsychometrics,
        }
      );
    }
  } else if (input.staging && input.staging.dialogueLines.length > 0) {
    for (const dl of input.staging.dialogueLines) {
      registerLine(
        dl.speaker,
        dl.text,
        dl.cueDirection,
        dl.tone,
        dl.pace,
        dl.targetSpeaker,
        dl.activeBiases,
        {
          dramaticBeat: dl.dramaticBeat,
          transitionType: dl.transitionType,
          vocalBurst: dl.vocalBurst,
          linePsychometrics: dl.linePsychometrics,
        }
      );
    }
  }

  const pureSpokenText = spokenLines.map((l) => l.text).join("\n");
  const sceneSummary = [
    input.staging?.sceneLabel,
    input.staging?.sceneSetting,
    input.staging?.sceneIntro,
  ]
    .filter(Boolean)
    .join(" — ");

  const settingContext = [
    input.staging?.playSetting,
    input.staging?.sceneSetting,
  ]
    .filter(Boolean)
    .join(" · ");

  return {
    spokenLines,
    pureSpokenText,
    stageDirections,
    silentDirectionNotes: stageDirections,
    settingContext,
    sceneSummary,
    distinctSpeakers,
  };
}
