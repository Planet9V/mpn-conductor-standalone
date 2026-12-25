import {
  INSTRUMENTS,
  ORCHESTRATION_STYLES,
  type ActorConfig,
  type ActorTimbreConfig,
  type DISCProfile,
  type InstrumentDef,
  type InstrumentFamily,
  type InstrumentTimbrePresetId,
} from "./psychometric-calculus";
import {
  buildDefaultTimbreConfig,
  normalizeInstrumentId,
  sanitizeActorTimbreConfig,
} from "./instrument-mapper";

export type DiscTraitKey = "D" | "I" | "S" | "C";

export interface DiscTraitMeta {
  key: DiscTraitKey;
  label: string;
  shortLabel: string;
  temperament: string;
  orchestralColor: string;
  recommendedTimbre: InstrumentTimbrePresetId;
}

export const DISC_TRAIT_META: Record<DiscTraitKey, DiscTraitMeta> = {
  D: {
    key: "D",
    label: "Dominance",
    shortLabel: "D",
    temperament: "Decisive, commanding, confrontational momentum",
    orchestralColor: "Brass fanfares, low-register gravity, percussive downbeats",
    recommendedTimbre: "dark_brooding",
  },
  I: {
    key: "I",
    label: "Influence",
    shortLabel: "I",
    temperament: "Expressive, charismatic, mercurial brilliance",
    orchestralColor: "Solo violin, concert flute, lyrical reeds, singing upper lines",
    recommendedTimbre: "bright_crystalline",
  },
  S: {
    key: "S",
    label: "Steadiness",
    shortLabel: "S",
    temperament: "Warm, empathetic, sustaining harmonic anchor",
    orchestralColor: "Viola warmth, clarinet lyricism, concert harp, lush organ beds",
    recommendedTimbre: "warm_velvet",
  },
  C: {
    key: "C",
    label: "Conscientiousness",
    shortLabel: "C",
    temperament: "Analytical, precise, contrapuntal discipline",
    orchestralColor: "Cello architecture, concert piano, oboe focus, Baroque continuo",
    recommendedTimbre: "natural_concert",
  },
};

export interface DiscArchetypePreset {
  id: string;
  label: string;
  dominant: DiscTraitKey;
  summary: string;
  disc: DISCProfile;
  suggestedTimbre: InstrumentTimbrePresetId;
}

export const DISC_ARCHETYPE_PRESETS: DiscArchetypePreset[] = [
  {
    id: "commander",
    label: "Commander",
    dominant: "D",
    summary: "High Dominance · Bold brass & bass authority",
    disc: { D: 0.88, I: 0.42, S: 0.24, C: 0.56 },
    suggestedTimbre: "dark_brooding",
  },
  {
    id: "orator",
    label: "Orator",
    dominant: "I",
    summary: "High Influence · Radiant solo strings & winds",
    disc: { D: 0.48, I: 0.88, S: 0.46, C: 0.34 },
    suggestedTimbre: "bright_crystalline",
  },
  {
    id: "confidant",
    label: "Confidant",
    dominant: "S",
    summary: "High Steadiness · Warm inner-voice resonance",
    disc: { D: 0.22, I: 0.52, S: 0.88, C: 0.54 },
    suggestedTimbre: "warm_velvet",
  },
  {
    id: "strategist",
    label: "Strategist",
    dominant: "C",
    summary: "High Conscientiousness · Structured contrapuntal clarity",
    disc: { D: 0.44, I: 0.28, S: 0.48, C: 0.9 },
    suggestedTimbre: "baroque_period",
  },
  {
    id: "tragic_lead",
    label: "Tragic Lead",
    dominant: "D",
    summary: "Dual D/C tension · Shadowed intensity & formal weight",
    disc: { D: 0.78, I: 0.36, S: 0.28, C: 0.76 },
    suggestedTimbre: "dark_brooding",
  },
  {
    id: "lyrical_ensemble",
    label: "Balanced",
    dominant: "S",
    summary: "Even temperament · Natural concert-hall blend",
    disc: { D: 0.5, I: 0.55, S: 0.6, C: 0.55 },
    suggestedTimbre: "natural_concert",
  },
];

const MIDI_NOTE_NAMES = [
  "C",
  "C#",
  "D",
  "Eb",
  "E",
  "F",
  "F#",
  "G",
  "Ab",
  "A",
  "Bb",
  "B",
] as const;

export function formatMidiPitch(midi: number): string {
  const clamped = Math.max(0, Math.min(127, Math.round(midi)));
  const octave = Math.floor(clamped / 12) - 1;
  const note = MIDI_NOTE_NAMES[clamped % 12];
  return `${note}${octave}`;
}

export function clampDiscProfile(disc: Partial<DISCProfile> | undefined): DISCProfile {
  const clamp01 = (v: unknown, fallback: number): number => {
    const n = typeof v === "number" && Number.isFinite(v) ? v : fallback;
    return Math.round(Math.max(0, Math.min(1, n)) * 100) / 100;
  };
  return {
    D: clamp01(disc?.D, 0.5),
    I: clamp01(disc?.I, 0.5),
    S: clamp01(disc?.S, 0.5),
    C: clamp01(disc?.C, 0.5),
  };
}

export function getDominantDiscTrait(disc: DISCProfile): DiscTraitKey {
  const entries: Array<[DiscTraitKey, number]> = [
    ["D", disc.D],
    ["I", disc.I],
    ["S", disc.S],
    ["C", disc.C],
  ];
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0][0];
}

export interface InstrumentDiscAlignment {
  /** 0..100 compatibility score derived strictly from character DISC vs instrument affinity & register */
  score: number;
  dominantCharacterTrait: DiscTraitKey;
  instrumentAffinity: DiscTraitKey;
  styleRecommended: boolean;
  matchLabel: "Ideal Match" | "Strong Fit" | "Balanced" | "Counterpoint";
  rationale: string;
}

/**
 * Secondary DISC affinity weights per instrument family so every one of the 23 instruments
 * gets a nuanced, musically accurate psychometric fit score rather than a binary match.
 */
const FAMILY_SECONDARY_WEIGHTS: Record<
  InstrumentFamily,
  Record<DiscTraitKey, number>
> = {
  brass: { D: 0.85, I: 0.45, S: 0.25, C: 0.4 },
  percussion: { D: 0.9, I: 0.4, S: 0.35, C: 0.3 },
  strings: { D: 0.45, I: 0.72, S: 0.76, C: 0.65 },
  woodwinds: { D: 0.35, I: 0.76, S: 0.68, C: 0.72 },
  keyboard: { D: 0.48, I: 0.52, S: 0.64, C: 0.85 },
};

export function computeInstrumentDiscAlignment(
  rawDisc: DISCProfile,
  instrument: InstrumentDef,
  styleRecommendedIds?: readonly string[]
): InstrumentDiscAlignment {
  const disc = clampDiscProfile(rawDisc);
  const dominantCharacterTrait = getDominantDiscTrait(disc);
  const affinity = instrument.discAffinity;
  const affinityValue = disc[affinity];

  // Weighted dot product between character DISC profile and family secondary affinities
  const familyWeights = FAMILY_SECONDARY_WEIGHTS[instrument.family];
  const secondaryRaw =
    (disc.D * familyWeights.D +
      disc.I * familyWeights.I +
      disc.S * familyWeights.S +
      disc.C * familyWeights.C) /
    Math.max(0.01, disc.D + disc.I + disc.S + disc.C);

  const directMatchBonus = dominantCharacterTrait === affinity ? 0.16 : 0;
  const styleRecommended = Boolean(
    styleRecommendedIds?.includes(instrument.id)
  );
  const styleBonus = styleRecommended ? 0.08 : 0;

  // Register weight: deep bass instruments reinforce high D/C; high soprano instruments reinforce high I/S
  const midMidi = (instrument.minMidi + instrument.maxMidi) / 2;
  const registerTilt =
    midMidi < 56
      ? (disc.D * 0.55 + disc.C * 0.45) * 0.08
      : midMidi > 68
      ? (disc.I * 0.6 + disc.S * 0.4) * 0.08
      : (disc.S * 0.5 + disc.C * 0.5) * 0.06;

  const rawScore =
    affinityValue * 0.58 +
    secondaryRaw * 0.24 +
    directMatchBonus +
    styleBonus +
    registerTilt;

  const score = Math.max(18, Math.min(99, Math.round(rawScore * 100)));

  let matchLabel: InstrumentDiscAlignment["matchLabel"];
  if (score >= 80) {
    matchLabel = "Ideal Match";
  } else if (score >= 64) {
    matchLabel = "Strong Fit";
  } else if (score >= 48) {
    matchLabel = "Balanced";
  } else {
    matchLabel = "Counterpoint";
  }

  const traitName = DISC_TRAIT_META[affinity].label;
  const rationale =
    dominantCharacterTrait === affinity
      ? `Directly mirrors primary ${traitName} (${Math.round(affinityValue * 100)}%) in the ${instrument.family} register.`
      : styleRecommended
      ? `Featured in the active style palette and balances ${DISC_TRAIT_META[dominantCharacterTrait].label} with ${traitName} color.`
      : `Adds ${traitName} (${affinity}) harmonic contrast against primary ${DISC_TRAIT_META[dominantCharacterTrait].label}.`;

  return {
    score,
    dominantCharacterTrait,
    instrumentAffinity: affinity,
    styleRecommended,
    matchLabel,
    rationale,
  };
}

export interface RankedInstrumentRecommendation {
  instrument: InstrumentDef;
  alignment: InstrumentDiscAlignment;
}

export function getStyleRecommendedInstrumentIds(styleId?: string): string[] {
  if (!styleId) return [];
  return (
    ORCHESTRATION_STYLES.find((s) => s.id === styleId)?.recommendedInstruments ??
    []
  );
}

export function rankInstrumentsForCharacter(
  disc: DISCProfile,
  styleId?: string
): RankedInstrumentRecommendation[] {
  const styleRecs = getStyleRecommendedInstrumentIds(styleId);
  return INSTRUMENTS.map((instrument) => ({
    instrument,
    alignment: computeInstrumentDiscAlignment(disc, instrument, styleRecs),
  })).sort((a, b) => {
    if (b.alignment.score !== a.alignment.score) {
      return b.alignment.score - a.alignment.score;
    }
    return a.instrument.name.localeCompare(b.instrument.name);
  });
}

export interface CharacterAssignmentDraft {
  actorId: string;
  instrumentId: string;
  timbre: ActorTimbreConfig;
  disc: DISCProfile;
}

export function buildAssignmentDraftMap(
  actors: readonly ActorConfig[]
): Record<string, CharacterAssignmentDraft> {
  const out: Record<string, CharacterAssignmentDraft> = {};
  for (const actor of actors) {
    out[actor.id] = {
      actorId: actor.id,
      instrumentId: normalizeInstrumentId(actor.instrumentId),
      timbre: sanitizeActorTimbreConfig(actor.timbre),
      disc: clampDiscProfile(actor.disc),
    };
  }
  return out;
}

export function autoAssignDraftsByDisc(
  actors: readonly ActorConfig[],
  currentDrafts: Record<string, CharacterAssignmentDraft>,
  styleId?: string
): Record<string, CharacterAssignmentDraft> {
  const used = new Set<string>();
  const next: Record<string, CharacterAssignmentDraft> = {};

  for (const actor of actors) {
    const existing = currentDrafts[actor.id];
    const disc = clampDiscProfile(existing?.disc ?? actor.disc);
    const ranked = rankInstrumentsForCharacter(disc, styleId);
    const chosen =
      ranked.find((r) => !used.has(r.instrument.id)) ?? ranked[0];
    used.add(chosen.instrument.id);

    const dominant = getDominantDiscTrait(disc);
    const suggestedPreset = DISC_TRAIT_META[dominant].recommendedTimbre;

    next[actor.id] = {
      actorId: actor.id,
      instrumentId: chosen.instrument.id,
      timbre: buildDefaultTimbreConfig(suggestedPreset),
      disc,
    };
  }

  return next;
}

export function applyCharacterAssignmentsToActors(
  actors: readonly ActorConfig[],
  drafts: Record<string, CharacterAssignmentDraft>
): ActorConfig[] {
  return actors.map((actor) => {
    const draft = drafts[actor.id];
    if (!draft) return actor;
    return {
      ...actor,
      instrumentId: normalizeInstrumentId(draft.instrumentId),
      timbre: sanitizeActorTimbreConfig(draft.timbre),
      disc: clampDiscProfile(draft.disc),
    };
  });
}
