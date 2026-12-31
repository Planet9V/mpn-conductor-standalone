import type {
  ActorConfig,
  PlayScene,
  PsychometricState,
  VocalStyle,
} from "./psychometric-calculus";

export type HistoricalEpochId =
  | "ancient_greek"
  | "early_christian_gregorian"
  | "renaissance_polyphony"
  | "baroque_tonal"
  | "classical_mozart"
  | "modern_modal";

export type ChurchModeId =
  | "Dorian"
  | "Phrygian"
  | "Lydian"
  | "Mixolydian"
  | "Aeolian"
  | "Ionian";

export interface ChurchModeSpec {
  id: ChurchModeId;
  greekName: string;
  finalis: string;
  keyRoot: string;
  intervals: string;
  character: string;
  liturgicalUse: string;
  philippiansEffect: string;
}

export interface HistoricalEpochSpec {
  id: HistoricalEpochId;
  order: number;
  eraRange: string;
  shortName: string;
  name: string;
  styleId: string;
  defaultKeyRoot: string;
  defaultMode: ChurchModeId;
  defaultTimeSignature: string;
  defaultVocalStyle: VocalStyle;
  defaultSingText: boolean;
  whatWasNormal: string;
  musicalSignature: string;
  typicalVoicesAndInstruments: string;
  theologicalContext: string;
  philippiansReading: string;
  philippiansWhyExpressedThisWay: string;
  philippiansCueDirection: string;
  recommendedVoiceIds: [string, string];
  recommendedInstruments: [string, string];
  psychometrics: PsychometricState;
}

export const CHURCH_MODES: ChurchModeSpec[] = [
  {
    id: "Dorian",
    greekName: "Protus Authenticus (Mode I)",
    finalis: "D",
    keyRoot: "D",
    intervals: "W–H–W–W–W–H–W (raised 6th)",
    character: "Steadfast, contemplative, dignified — neither bleak nor triumphalist",
    liturgicalUse: "Psalms, contemplative hymns, solemn wisdom literature, Lenten matins",
    philippiansEffect:
      "Holds Christ's humility in steady reverence: the raised 6th lifts 'obedient unto death' with serene resolve rather than despair.",
  },
  {
    id: "Phrygian",
    greekName: "Deuterus Authenticus (Mode III)",
    finalis: "E",
    keyRoot: "E",
    intervals: "H–W–W–W–H–W–W (flat 2nd)",
    character: "Haunting half-step drop (E→F), awe-struck, penitential, mystical",
    liturgicalUse: "Passion readings, lamentations, prophetic awe, mystery of the cross",
    philippiansEffect:
      "Underscores the downward plunge of kenosis — 'made himself of no reputation... even the death of the cross' — with unmistakable solemn tension.",
  },
  {
    id: "Lydian",
    greekName: "Tritus Authenticus (Mode V)",
    finalis: "F",
    keyRoot: "F",
    intervals: "W–W–W–H–W–W–H (raised 4th)",
    character: "Luminous, expectant, radiant, open-hearted wonder",
    liturgicalUse: "Ascension hymns, heavenly visions, doxologies of grace",
    philippiansEffect:
      "Illuminates 'Wherefore God also hath highly exalted him' with upward-reaching radiance and suspended awe.",
  },
  {
    id: "Mixolydian",
    greekName: "Tetrardus Authenticus (Mode VII)",
    finalis: "G",
    keyRoot: "G",
    intervals: "W–W–H–W–W–H–W (flat 7th)",
    character: "Joyful, declarative, grounded in communal proclamation",
    liturgicalUse: "Gospel acclamations, Eastertide joy, apostolic exhortations",
    philippiansEffect:
      "Frames Paul's 'Epistle of Joy' as warm, grounded encouragement to the gathered church at Philippi.",
  },
  {
    id: "Aeolian",
    greekName: "Hypodorian / Natural Minor (Mode IX)",
    finalis: "A",
    keyRoot: "A",
    intervals: "W–H–W–W–H–W–W (flat 6th & 7th)",
    character: "Reflective, intimate, sorrowful yet resolute",
    liturgicalUse: "Personal confession, elegies, Renaissance motets, Baroque passions",
    philippiansEffect:
      "Emphasizes human solidarity and inward reflection — 'Let this mind be in you' becomes a deeply personal plea.",
  },
  {
    id: "Ionian",
    greekName: "Major / Tonal Polarity (Mode XI)",
    finalis: "C",
    keyRoot: "C",
    intervals: "W–W–H–W–W–W–H (leading tone 7th)",
    character: "Bright, resolved, symmetrical, theatrical clarity",
    liturgicalUse: "Baroque chorales, Classical galant arias, congregational hymnody",
    philippiansEffect:
      "Turns the hymn into a dramatic tonal arc: minor/chromatic descent at the cross resolving cleanly into bright tonic exaltation.",
  },
];

export const HISTORICAL_EPOCHS: HistoricalEpochSpec[] = [
  {
    id: "ancient_greek",
    order: 1,
    eraRange: "5th c. BCE",
    shortName: "Greek Tragedy",
    name: "Ancient Greek Dithyramb & Tragedy",
    styleId: "ancient_greek_dithyramb",
    defaultKeyRoot: "D",
    defaultMode: "Dorian",
    defaultTimeSignature: "4/4",
    defaultVocalStyle: "dramatic_recitative",
    defaultSingText: false,
    whatWasNormal:
      "Music and spoken poetry were one craft. Unison choruses chanted strophe and antistrophe following quantitative poetic meter (long/short syllables) without chord progressions or harmony.",
    musicalSignature:
      "Ancient tetrachordal harmoniai (Dorian = steadfast ethos; Phrygian = ecstatic awe), unmetered declamation, stark unison or octave doubling.",
    typicalVoicesAndInstruments:
      "Unison choral declamation & lead speaker · Double-reed aulos, plucked wooden kithara/lyre, open-air amphitheater acoustics.",
    theologicalContext:
      "Pre-Christian civic ritual where specific modes (*ethos*) were believed to shape moral character directly — a background world the Apostle Paul's Greco-Roman audience in Philippi knew intimately.",
    philippiansReading:
      "Delivered as a solemn civic encomium (praise-hymn) in crisp rhythmic declamation: the chorus echoes each downward step ('form of a servant') before rising in unified public acclamation.",
    philippiansWhyExpressedThisWay:
      "In Philippi — a Roman colony saturated with Greek honor/shame culture — stripping status ('no reputation') shocked listeners who expected heroic elevation. Greek modal ethos let the text hit moral conscience through pitch gravity alone.",
    philippiansCueDirection: "unhurried metrical declamation, unison gravity, crisp consonant clarity",
    recommendedVoiceIds: ["Charon", "Aoede"],
    recommendedInstruments: ["flute", "harp"],
    psychometrics: {
      trauma: 0.48,
      entropy: 0.34,
      stability: 0.72,
      rsi: { real: 0.32, symbolic: 0.52, imaginary: 0.16 },
      disc: { D: 0.62, I: 0.44, S: 0.66, C: 0.74 },
    },
  },
  {
    id: "early_christian_gregorian",
    order: 2,
    eraRange: "1st–12th c.",
    shortName: "Gregorian & Modes",
    name: "Early Christian, Byzantine Octoechos & Gregorian Plainchant",
    styleId: "gregorian_plainchant",
    defaultKeyRoot: "E",
    defaultMode: "Phrygian",
    defaultTimeSignature: "4/4",
    defaultVocalStyle: "chamber_choir",
    defaultSingText: true,
    whatWasNormal:
      "Christians rejected pagan theater instruments in favor of unaccompanied (*a cappella*) human voice. Eastern churches codified the 8-mode Byzantine Octoechos; Western monasteries shaped Ambrosian and Gregorian plainchant sung in unison in vaulted stone.",
    musicalSignature:
      "Pure monophony in authentic & plagal church modes (Dorian D–D, Phrygian E–E), free prose rhythm following scripture breath-marks, floating stone-vault reverberation, zero chordal bass.",
    typicalVoicesAndInstruments:
      "Unaccompanied monastic unison choir & solo lector/cantor (no rhythmic accompaniment; subtle stone-nave resonance only).",
    theologicalContext:
      "Scripture was prayed, not performed. Silence and open-interval purity cleared the ear from spectacle so every syllable of sacred text carried spiritual weight.",
    philippiansReading:
      "The kenosis hymn glides on a single Phrygian chant line: hovering gently on the reciting tone, descending by the piercing half-step on 'death of the cross', then gently arching upward on 'name above every name'.",
    philippiansWhyExpressedThisWay:
      "Early Christian worship distrusted ornate harmonic drama. Unmetered modal chant kept every ear anchored to the exact wording of humility without distracting theatrical flourishes.",
    philippiansCueDirection: "unmetered sacred plainchant, pure breath-phrased legato, cavernous stillness",
    recommendedVoiceIds: ["Orus", "Zephyr"],
    recommendedInstruments: ["pipe_organ", "cello"],
    psychometrics: {
      trauma: 0.36,
      entropy: 0.2,
      stability: 0.92,
      rsi: { real: 0.38, symbolic: 0.48, imaginary: 0.14 },
      disc: { D: 0.34, I: 0.32, S: 0.92, C: 0.78 },
    },
  },
  {
    id: "renaissance_polyphony",
    order: 3,
    eraRange: "14th–16th c.",
    shortName: "Renaissance",
    name: "Renaissance Sacred Polyphony (Josquin & Palestrina)",
    styleId: "renaissance_polyphony",
    defaultKeyRoot: "D",
    defaultMode: "Dorian",
    defaultTimeSignature: "4/4",
    defaultVocalStyle: "chamber_choir",
    defaultSingText: true,
    whatWasNormal:
      "Single chant lines blossomed into 4, 6, and 8 independent singing voices woven together in imitation. Composers kept the church modes but added unwritten chromatic inflections (*musica ficta*) at cadences to smooth dissonances.",
    musicalSignature:
      "Balanced imitative counterpoint, carefully prepared suspensions that melt into pure consonance, flowing tactus pulse without harsh downbeat accents.",
    typicalVoicesAndInstruments:
      "SATB mixed or male/female chamber choir (Soprano, Alto, Tenor, Bass) · A cappella or discreet pipe organ / harpsichord support.",
    theologicalContext:
      "Polyphony mirrored heavenly architecture: many distinct voices retaining individuality yet resolving into one luminous harmonic body — directly embodying Paul's call to 'be likeminded'.",
    philippiansReading:
      "Each phrase enters in staggered imitation across four voices: when 'form of a servant' enters low in the bass and tenor, soprano and alto weave above it in tender suspended harmony before opening onto a full resonant chord at 'Jesus Christ is Lord'.",
    philippiansWhyExpressedThisWay:
      "Rather than solitary austerity, Renaissance musicians heard unity-in-diversity as theology made audible — every voice humbled itself to leave space for its neighbor's line.",
    philippiansCueDirection: "imitative staggered counterpoint, gentle suspensions, luminous choral blend",
    recommendedVoiceIds: ["Charon", "Kore"],
    recommendedInstruments: ["pipe_organ", "violin"],
    psychometrics: {
      trauma: 0.32,
      entropy: 0.28,
      stability: 0.88,
      rsi: { real: 0.3, symbolic: 0.5, imaginary: 0.2 },
      disc: { D: 0.42, I: 0.52, S: 0.88, C: 0.82 },
    },
  },
  {
    id: "baroque_tonal",
    order: 4,
    eraRange: "17th–early 18th c.",
    shortName: "Baroque",
    name: "Baroque Functional Tonality (Rameau & Bach)",
    styleId: "baroque_chamber",
    defaultKeyRoot: "A",
    defaultMode: "Aeolian",
    defaultTimeSignature: "4/4",
    defaultVocalStyle: "art_song",
    defaultSingText: true,
    whatWasNormal:
      "Church modes gave way to major and minor keys driven by root progression (Rameau) and equal temperament (Bach). Music became rhetorical: vivid word-painting matched emotional words to literal musical shapes.",
    musicalSignature:
      "Clear tonic–dominant tension & resolution, walking basso continuo, fugal entries, deliberate chromatic descent (*passus duriusculus*) for sorrow and suffering.",
    typicalVoicesAndInstruments:
      "Soloist + 4-part chorale · Harpsichord/organ continuo, baroque strings, oboe obbligato.",
    theologicalContext:
      "Lutheran and Baroque sacred music treated theology as persuasive sermon in sound — contrasting human ruin (dissonance/minor) directly against divine grace (resolved major cadence).",
    philippiansReading:
      "A descending chromatic bass walks steadily downward through 'humbled himself... death of the cross', culminating in a decisive deceptive cadence before bursting into bright major-key trumpets/chorale on 'every knee should bow'.",
    philippiansWhyExpressedThisWay:
      "Functional tonality unlocked sharp dramatic contrast between descent and exaltation that pure modal chant softened.",
    philippiansCueDirection: "rhetorical word-painting, crisp basso continuo drive, decisive cadence",
    recommendedVoiceIds: ["Fenrir", "Leda"],
    recommendedInstruments: ["harpsichord", "cello"],
    psychometrics: {
      trauma: 0.52,
      entropy: 0.44,
      stability: 0.74,
      rsi: { real: 0.36, symbolic: 0.46, imaginary: 0.18 },
      disc: { D: 0.68, I: 0.58, S: 0.56, C: 0.84 },
    },
  },
  {
    id: "classical_mozart",
    order: 5,
    eraRange: "late 18th c.",
    shortName: "Mozart / Classical",
    name: "Classical Galant & Mozartian Style",
    styleId: "mozart_classical",
    defaultKeyRoot: "C",
    defaultMode: "Ionian",
    defaultTimeSignature: "4/4",
    defaultVocalStyle: "operatic",
    defaultSingText: true,
    whatWasNormal:
      "Enlightenment clarity favored graceful melody over dense counterpoint. Opera and sacred masses alike split text into *recitative* (speech-paced narrative) and *aria* (lyrical emotional reflection) framed by balanced 4- and 8-bar phrases.",
    musicalSignature:
      "Symmetric antecedent–consequent phrasing, sparkling Alberti/string accompaniments, rapid psychological shifts through clean circle-of-fifths modulations.",
    typicalVoicesAndInstruments:
      "Lyrical soloists (Soprano/Tenor/Baritone) & quartet · Gut-string orchestra, oboes, flutes, harpsichord/fortepiano.",
    theologicalContext:
      "Enlightenment humanism emphasized clarity, proportion, and vivid individual interiority — turning scripture into deeply relatable human drama.",
    philippiansReading:
      "'Let this mind be in you' enters as poised spoken-sung recitative; the descent of Christ unfolds in an intimate, hushed aria over trembling strings, then resolves in crisp symmetrical Classical jubilation.",
    philippiansWhyExpressedThisWay:
      "Where earlier eras prized collective monastic anonymity, Mozart's era invited each listener to feel the inner psychological turn from pride to humility in real time.",
    philippiansCueDirection: "clear recitative diction opening into lyrical poised aria phrasing",
    recommendedVoiceIds: ["Puck", "Kore"],
    recommendedInstruments: ["violin", "oboe"],
    psychometrics: {
      trauma: 0.42,
      entropy: 0.46,
      stability: 0.78,
      rsi: { real: 0.28, symbolic: 0.44, imaginary: 0.28 },
      disc: { D: 0.58, I: 0.76, S: 0.54, C: 0.72 },
    },
  },
  {
    id: "modern_modal",
    order: 6,
    eraRange: "20th–21st c.",
    shortName: "Modern Modal",
    name: "Modernist Modal Revival & Sacred Minimalism",
    styleId: "modern_modal_revival",
    defaultKeyRoot: "D",
    defaultMode: "Dorian",
    defaultTimeSignature: "3/4",
    defaultVocalStyle: "chamber_choir",
    defaultSingText: true,
    whatWasNormal:
      "Composers like Vaughan Williams, Holst, and Arvo Pärt reclaimed ancient church modes and folk scales, pairing them with open fifths, shimmering parallel harmonies, and spacious silence.",
    musicalSignature:
      "Dorian/Mixolydian/Phrygian parallelism, sustained drone pedals, gentle shifting meters (3/4, 5/4), transparent orchestral color without heavy Romantic clutter.",
    typicalVoicesAndInstruments:
      "Mixed expressive choir & solo voice · Warm strings, solo English horn/oboe, harp, spacious concert hall.",
    theologicalContext:
      "A modern return to ancient awe: stepping outside hyper-busy modern tonality to recover stillness, mystery, and honest wonder for contemporary ears.",
    philippiansReading:
      "Floating open fifths in low strings cradle a solitary voice singing 'made himself of no reputation' in Dorian stillness; each subsequent phrase adds a luminous harp or string layer until 'glory of God the Father' blooms wide and quiet.",
    philippiansWhyExpressedThisWay:
      "By combining ancient mode purity with modern harmonic color, the hymn sounds timeless rather than locked in any single century.",
    philippiansCueDirection: "spacious modern serenity, open fifths, unhurried radiant bloom",
    recommendedVoiceIds: ["Aoede", "Orus"],
    recommendedInstruments: ["viola", "harp"],
    psychometrics: {
      trauma: 0.34,
      entropy: 0.3,
      stability: 0.86,
      rsi: { real: 0.42, symbolic: 0.36, imaginary: 0.22 },
      disc: { D: 0.38, I: 0.56, S: 0.86, C: 0.68 },
    },
  },
];

export const PHILIPPIANS_CASE_STUDY_PASSAGE = {
  reference: "Philippians 2:5–11 (KJV)",
  bookSlug: "philippians",
  chapter: 2,
  verseStart: 5,
  verseEnd: 11,
  text: [
    "5 Let this mind be in you, which was also in Christ Jesus:",
    "6 Who, being in the form of God, thought it not robbery to be equal with God:",
    "7 But made himself of no reputation, and took upon him the form of a servant, and was made in the likeness of men:",
    "8 And being found in fashion as a man, he humbled himself, and became obedient unto death, even the death of the cross.",
    "9 Wherefore God also hath highly exalted him, and given him a name which is above every name:",
    "10 That at the name of Jesus every knee should bow, of things in heaven, and things in earth, and things under the earth;",
    "11 And that every tongue should confess that Jesus Christ is Lord, to the glory of God the Father.",
  ].join("\n"),
};

export function findHistoricalEpoch(id?: string | null): HistoricalEpochSpec {
  if (!id) return HISTORICAL_EPOCHS[1];
  return (
    HISTORICAL_EPOCHS.find((e) => e.id === id || e.styleId === id) ??
    HISTORICAL_EPOCHS[1]
  );
}

export function findChurchMode(id?: string | null): ChurchModeSpec {
  if (!id) return CHURCH_MODES[0];
  return (
    CHURCH_MODES.find((m) => m.id.toLowerCase() === id.toLowerCase()) ??
    CHURCH_MODES[0]
  );
}

/**
 * Pure builder converting any source passage + selected Historical Epoch + optional Church Mode
 * into a ready-to-conduct play payload (no AI call required).
 */
export function buildEpochAdaptedPlayPayload(input: {
  sourceTitle: string;
  sourceAuthor?: string;
  sourceText: string;
  epochId: HistoricalEpochId;
  modeId?: ChurchModeId;
  voiceIdOverride?: string;
}): {
  title: string;
  author: string;
  theme: string;
  playIntro: string;
  playSetting: string;
  styleId: string;
  keyRoot: string;
  timeSignature: string;
  singText: boolean;
  vocalStyle: VocalStyle;
  psychometrics: PsychometricState;
  actors: ActorConfig[];
  scenes: PlayScene[];
} {
  const epoch = findHistoricalEpoch(input.epochId);
  const mode = findChurchMode(input.modeId ?? epoch.defaultMode);
  const rawLines = input.sourceText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const effectiveLines =
    rawLines.length > 0 ? rawLines : [PHILIPPIANS_CASE_STUDY_PASSAGE.text];

  const primaryVoice = input.voiceIdOverride || epoch.recommendedVoiceIds[0];
  const secondaryVoice = epoch.recommendedVoiceIds[1];

  const actors: ActorConfig[] = [
    {
      id: `epoch_lead_${epoch.id}`,
      name: epoch.id === "ancient_greek" ? "Lead Speaker / Coryphaeus" : "Cantor / Proclaimer",
      role: `${epoch.shortName} Primary Voice (${mode.id} Mode)`,
      instrumentId: epoch.recommendedInstruments[0],
      voiceName: primaryVoice as ActorConfig["voiceName"],
      voicePersona: `${epoch.shortName} lead voice shaped for ${mode.id} gravity`,
      disc: { ...epoch.psychometrics.disc },
      ocean: { O: 0.84, C: 0.72, E: 0.48, A: 0.78, N: 0.28 },
      darkTriad: { machiavellianism: 0.05, narcissism: 0.05, psychopathy: 0.02 },
      discourse: "Master",
    },
    {
      id: `epoch_resp_${epoch.id}`,
      name:
        epoch.id === "ancient_greek"
          ? "Tragic Chorus"
          : epoch.id === "early_christian_gregorian"
          ? "Monastic Choir (Response)"
          : epoch.id === "renaissance_polyphony"
          ? "Polyphonic Ensemble (SATB)"
          : "Ensemble / Response",
      role: `${epoch.shortName} ${epoch.defaultSingText ? "Choral" : "Spoken"} Response`,
      instrumentId: epoch.recommendedInstruments[1],
      voiceName: secondaryVoice as ActorConfig["voiceName"],
      voicePersona: `${epoch.shortName} responsive voice`,
      disc: { D: 0.42, I: 0.56, S: 0.88, C: 0.68 },
      ocean: { O: 0.82, C: 0.68, E: 0.54, A: 0.86, N: 0.2 },
      darkTriad: { machiavellianism: 0.04, narcissism: 0.04, psychopathy: 0.02 },
      discourse: "University",
    },
  ];

  // Pair lines cleanly between Cantor/Lead and Response for antiphonal musical texture (zero truncation)
  const dialogueLines = effectiveLines.map((line, idx) => {
    const isLead = idx % 2 === 0;
    return {
      id: `ep_${epoch.id}_l${idx + 1}`,
      speaker: isLead ? actors[0].name : actors[1].name,
      targetSpeaker: isLead ? actors[1].name : actors[0].name,
      cueDirection: epoch.philippiansCueDirection,
      tone: `${mode.id} · ${epoch.shortName}`,
      pace: (epoch.id === "early_christian_gregorian" ? "adagio" : "andante") as "adagio" | "andante",
      text: line,
    };
  });

  const scene: PlayScene = {
    id: `ep_${epoch.id}_s1`,
    act: epoch.shortName,
    sceneNumber: `${mode.id} Mode`,
    title: `${input.sourceTitle} — ${epoch.shortName} (${mode.id})`,
    intro: `${epoch.eraRange}: ${epoch.whatWasNormal}`,
    setting: `${epoch.typicalVoicesAndInstruments}. ${mode.character}.`,
    stageDirections: [
      `Historical Epoch: ${epoch.name} (${epoch.eraRange})`,
      `Modal Gravity: ${mode.id} (${mode.intervals}) — ${mode.liturgicalUse}`,
    ],
    dialogueLines,
  };

  return {
    title: `${input.sourceTitle} (${epoch.shortName} · ${mode.id})`,
    author: input.sourceAuthor || `MPN Epoch Study — ${epoch.eraRange}`,
    theme: `${epoch.name} · ${mode.id} Mode`,
    playIntro: `${epoch.whatWasNormal} ${epoch.theologicalContext}`,
    playSetting: epoch.typicalVoicesAndInstruments,
    styleId: epoch.styleId,
    keyRoot: mode.keyRoot,
    timeSignature: epoch.defaultTimeSignature,
    singText: epoch.defaultSingText,
    vocalStyle: epoch.defaultVocalStyle,
    psychometrics: { ...epoch.psychometrics },
    actors,
    scenes: [scene],
  };
}
