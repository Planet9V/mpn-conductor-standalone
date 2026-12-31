import type { ActorConfig, ScenarioPreset } from "./psychometric-calculus";

export type Testament = "Old Testament" | "New Testament";

export type BibleCategory =
  | "Law (Torah)"
  | "History"
  | "Wisdom & Poetry"
  | "Major Prophets"
  | "Minor Prophets"
  | "Gospels"
  | "Acts & History"
  | "Pauline Epistles"
  | "General Epistles"
  | "Apocalypse";

export interface KjvVerse {
  verse: number;
  text: string;
}

export interface KjvChapterResult {
  bookSlug: string;
  bookName: string;
  chapter: number;
  verses: KjvVerse[];
  fullText: string;
  source: "local_kjv" | "bible-api.com" | "midvash" | "offline_landmark";
  isOfflineFallback: boolean;
  bookChapterCount?: number;
  bookVerseCount?: number;
}

export interface KjvStoredBook {
  bookNumber: number;
  slug: string;
  name: string;
  testament: Testament;
  chapterCount: number;
  verseCount: number;
  chapters: string[][];
}

export interface KjvManifestBook {
  bookNumber: number;
  slug: string;
  name: string;
  testament: Testament;
  chapterCount: number;
  verseCount: number;
  byteLength: number;
  verseCounts: number[];
}

export interface KjvManifest {
  translation: string;
  publicDomain: boolean;
  bookCount: number;
  chapterCount: number;
  verseCount: number;
  oldTestamentBooks: number;
  newTestamentBooks: number;
  oldTestamentVerses: number;
  newTestamentVerses: number;
  totalJsonBytes: number;
  books: KjvManifestBook[];
}

export const TOTAL_KJV_BOOKS = 66;
export const TOTAL_KJV_CHAPTERS = 1189;
export const TOTAL_KJV_VERSES = 31102;
export const TOTAL_KJV_OT_VERSES = 23145;
export const TOTAL_KJV_NT_VERSES = 7957;

export const KJV_VERSE_COUNTS_BY_SLUG: Record<string, number> = {
  genesis: 1533,
  exodus: 1213,
  leviticus: 859,
  numbers: 1288,
  deuteronomy: 959,
  joshua: 658,
  judges: 618,
  ruth: 85,
  "1_samuel": 810,
  "2_samuel": 695,
  "1_kings": 816,
  "2_kings": 719,
  "1_chronicles": 942,
  "2_chronicles": 822,
  ezra: 280,
  nehemiah: 406,
  esther: 167,
  job: 1070,
  psalms: 2461,
  proverbs: 915,
  ecclesiastes: 222,
  song_of_solomon: 117,
  isaiah: 1292,
  jeremiah: 1364,
  lamentations: 154,
  ezekiel: 1273,
  daniel: 357,
  hosea: 197,
  joel: 73,
  amos: 146,
  obadiah: 21,
  jonah: 48,
  micah: 105,
  nahum: 47,
  habakkuk: 56,
  zephaniah: 53,
  haggai: 38,
  zechariah: 211,
  malachi: 55,
  matthew: 1071,
  mark: 678,
  luke: 1151,
  john: 879,
  acts: 1007,
  romans: 433,
  "1_corinthians": 437,
  "2_corinthians": 257,
  galatians: 149,
  ephesians: 155,
  philippians: 104,
  colossians: 95,
  "1_thessalonians": 89,
  "2_thessalonians": 47,
  "1_timothy": 113,
  "2_timothy": 83,
  titus: 46,
  philemon: 25,
  hebrews: 303,
  james: 108,
  "1_peter": 105,
  "2_peter": 61,
  "1_john": 105,
  "2_john": 13,
  "3_john": 14,
  jude: 25,
  revelation: 404,
};

export interface BibleBookMeta {
  bookNumber: number;
  name: string;
  slug: string;
  id: string;
  testament: Testament;
  category: BibleCategory;
  chapterCount: number;
  verseCount: number;
  defaultChapter: number;
  recommendedEpochId: string;
  recommendedMode: "Dorian" | "Phrygian" | "Lydian" | "Mixolydian" | "Aeolian" | "Ionian";
  summary: string;
  setting: string;
  landmarkRef?: string;
  landmarkChapter?: number;
  landmarkVerses?: KjvVerse[];
}

export interface BibleBookCorpusEntry extends ScenarioPreset {
  testament: Testament;
  bookNumber: number;
  bookSlug: string;
  chapterCount: number;
  verseCount: number;
  category: BibleCategory;
  defaultChapter: number;
  kjvFullText: string;
  hasFullOfflineExcerpt: boolean;
}

export function toBibleSlug(bookName: string): string {
  return bookName.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

// Verified public-domain King James Version (KJV) landmark excerpts ONLY for instant offline fallback.
// Every other book & chapter fetches genuine full KJV text on demand via /api/scripture/kjv — zero fake placeholders.
const LANDMARK_EXCERPTS: Record<
  string,
  { ref: string; chapter: number; verses: KjvVerse[] }
> = {
  genesis: {
    ref: "Genesis 1:1–5",
    chapter: 1,
    verses: [
      { verse: 1, text: "In the beginning God created the heaven and the earth." },
      { verse: 2, text: "And the earth was without form, and void; and darkness was upon the face of the deep. And the Spirit of God moved upon the face of the waters." },
      { verse: 3, text: "And God said, Let there be light: and there was light." },
      { verse: 4, text: "And God saw the light, that it was good: and God divided the light from the darkness." },
      { verse: 5, text: "And God called the light Day, and the darkness he called Night. And the evening and the morning were the first day." },
    ],
  },
  psalms: {
    ref: "Psalm 23:1–6",
    chapter: 23,
    verses: [
      { verse: 1, text: "The LORD is my shepherd; I shall not want." },
      { verse: 2, text: "He maketh me to lie down in green pastures: he leadeth me beside the still waters." },
      { verse: 3, text: "He restoreth my soul: he leadeth me in the paths of righteousness for his name's sake." },
      { verse: 4, text: "Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me." },
      { verse: 5, text: "Thou preparest a table before me in the presence of mine enemies: thou anointest my head with oil; my cup runneth over." },
      { verse: 6, text: "Surely goodness and mercy shall follow me all the days of my life: and I will dwell in the house of the LORD for ever." },
    ],
  },
  isaiah: {
    ref: "Isaiah 40:1–5",
    chapter: 40,
    verses: [
      { verse: 1, text: "Comfort ye, comfort ye my people, saith your God." },
      { verse: 2, text: "Speak ye comfortably to Jerusalem, and cry unto her, that her warfare is accomplished, that her iniquity is pardoned: for she hath received of the LORD'S hand double for all her sins." },
      { verse: 3, text: "The voice of him that crieth in the wilderness, Prepare ye the way of the LORD, make straight in the desert a highway for our God." },
      { verse: 4, text: "Every valley shall be exalted, and every mountain and hill shall be made low: and the crooked shall be made straight, and the rough places plain:" },
      { verse: 5, text: "And the glory of the LORD shall be revealed, and all flesh shall see it together: for the mouth of the LORD hath spoken it." },
    ],
  },
  matthew: {
    ref: "Matthew 5:1–6",
    chapter: 5,
    verses: [
      { verse: 1, text: "And seeing the multitudes, he went up into a mountain: and when he was set, his disciples came unto him:" },
      { verse: 2, text: "And he opened his mouth, and taught them, saying," },
      { verse: 3, text: "Blessed are the poor in spirit: for theirs is the kingdom of heaven." },
      { verse: 4, text: "Blessed are they that mourn: for they shall be comforted." },
      { verse: 5, text: "Blessed are the meek: for they shall inherit the earth." },
      { verse: 6, text: "Blessed are they which do hunger and thirst after righteousness: for they shall be filled." },
    ],
  },
  john: {
    ref: "John 1:1–5",
    chapter: 1,
    verses: [
      { verse: 1, text: "In the beginning was the Word, and the Word was with God, and the Word was God." },
      { verse: 2, text: "The same was in the beginning with God." },
      { verse: 3, text: "All things were made by him; and without him was not any thing made that was made." },
      { verse: 4, text: "In him was life; and the life was the light of men." },
      { verse: 5, text: "And the light shineth in darkness; and the darkness comprehended it not." },
    ],
  },
  philippians: {
    ref: "Philippians 2:5–11",
    chapter: 2,
    verses: [
      { verse: 5, text: "Let this mind be in you, which was also in Christ Jesus:" },
      { verse: 6, text: "Who, being in the form of God, thought it not robbery to be equal with God:" },
      { verse: 7, text: "But made himself of no reputation, and took upon him the form of a servant, and was made in the likeness of men:" },
      { verse: 8, text: "And being found in fashion as a man, he humbled himself, and became obedient unto death, even the death of the cross." },
      { verse: 9, text: "Wherefore God also hath highly exalted him, and given him a name which is above every name:" },
      { verse: 10, text: "That at the name of Jesus every knee should bow, of things in heaven, and things in earth, and things under the earth;" },
      { verse: 11, text: "And that every tongue should confess that Jesus Christ is Lord, to the glory of God the Father." },
    ],
  },
  revelation: {
    ref: "Revelation 1:4–8",
    chapter: 1,
    verses: [
      { verse: 4, text: "John to the seven churches which are in Asia: Grace be unto you, and peace, from him which is, and which was, and which is to come; and from the seven Spirits which are before his throne;" },
      { verse: 5, text: "And from Jesus Christ, who is the faithful witness, and the first begotten of the dead, and the prince of the kings of the earth. Unto him that loved us, and washed us from our sins in his own blood," },
      { verse: 6, text: "And hath made us kings and priests unto God and his Father; to him be glory and dominion for ever and ever. Amen." },
      { verse: 7, text: "Behold, he cometh with clouds; and every eye shall see him, and they also which pierced him: and all kindreds of the earth shall wail because of him. Even so, Amen." },
      { verse: 8, text: "I am Alpha and Omega, the beginning and the ending, saith the Lord, which is, and which was, and which is to come, the Almighty." },
    ],
  },
};

type RawBookTuple = [
  name: string,
  chapterCount: number,
  category: BibleCategory,
  testament: Testament,
  recommendedMode: BibleBookMeta["recommendedMode"],
  summary: string
];

const CANONICAL_BOOKS_RAW: RawBookTuple[] = [
  // Old Testament (39)
  ["Genesis", 50, "Law (Torah)", "Old Testament", "Dorian", "Creation, primeval history, and the patriarchal covenants."],
  ["Exodus", 40, "Law (Torah)", "Old Testament", "Phrygian", "Deliverance from Egypt, Sinai, and the tabernacle."],
  ["Leviticus", 27, "Law (Torah)", "Old Testament", "Dorian", "Sacred liturgy, holiness codes, and atonement."],
  ["Numbers", 36, "Law (Torah)", "Old Testament", "Dorian", "Wilderness journeyings and covenant faithfulness."],
  ["Deuteronomy", 34, "Law (Torah)", "Old Testament", "Dorian", "Moses' farewell addresses and renewal of the law."],
  ["Joshua", 24, "History", "Old Testament", "Mixolydian", "Entry into the promised land and covenant tribes."],
  ["Judges", 21, "History", "Old Testament", "Phrygian", "Cycles of fracture, crying out, and deliverance."],
  ["Ruth", 4, "History", "Old Testament", "Lydian", "Steadfast kindness, exile, and redemption."],
  ["1 Samuel", 31, "History", "Old Testament", "Dorian", "Samuel, Saul, and the anointing of David."],
  ["2 Samuel", 24, "History", "Old Testament", "Aeolian", "King David's reign, lament, and covenant promise."],
  ["1 Kings", 22, "History", "Old Testament", "Dorian", "Solomon's temple, divided kingdom, and Elijah."],
  ["2 Kings", 25, "History", "Old Testament", "Phrygian", "Elisha, prophetic warnings, and exile."],
  ["1 Chronicles", 29, "History", "Old Testament", "Mixolydian", "Lineages, temple musicians, and Levitical praise."],
  ["2 Chronicles", 36, "History", "Old Testament", "Dorian", "Temple worship, kings of Judah, and restoration."],
  ["Ezra", 10, "History", "Old Testament", "Mixolydian", "Return from exile and rebuilding the temple."],
  ["Nehemiah", 13, "History", "Old Testament", "Dorian", "Rebuilding Jerusalem's walls and covenant renewal."],
  ["Esther", 10, "History", "Old Testament", "Aeolian", "Hidden providence and courage in royal Persia."],
  ["Job", 42, "Wisdom & Poetry", "Old Testament", "Phrygian", "Innocent suffering, lament, and the voice from the whirlwind."],
  ["Psalms", 150, "Wisdom & Poetry", "Old Testament", "Dorian", "The Hebrew hymnal of praise, lament, and awe."],
  ["Proverbs", 31, "Wisdom & Poetry", "Old Testament", "Mixolydian", "Maxims of discernment, justice, and reverence."],
  ["Ecclesiastes", 12, "Wisdom & Poetry", "Old Testament", "Aeolian", "Meditation on time, vanity, and enduring purpose."],
  ["Song of Solomon", 8, "Wisdom & Poetry", "Old Testament", "Lydian", "Lyric poetry of longing, beauty, and devotion."],
  ["Isaiah", 66, "Major Prophets", "Old Testament", "Phrygian", "Oracles of holiness, comfort, and the servant."],
  ["Jeremiah", 52, "Major Prophets", "Old Testament", "Phrygian", "The weeping prophet, exile, and the new covenant."],
  ["Lamentations", 5, "Major Prophets", "Old Testament", "Phrygian", "Acrostic elegies over ruined Jerusalem."],
  ["Ezekiel", 48, "Major Prophets", "Old Testament", "Phrygian", "Throne visions, dry bones, and the restored temple."],
  ["Daniel", 12, "Major Prophets", "Old Testament", "Dorian", "Steadfast exile, dreams, and apocalyptic hope."],
  ["Hosea", 14, "Minor Prophets", "Old Testament", "Aeolian", "Covenant love enduring unfaithfulness."],
  ["Joel", 3, "Minor Prophets", "Old Testament", "Phrygian", "Repentance and the promise of the poured-out Spirit."],
  ["Amos", 9, "Minor Prophets", "Old Testament", "Dorian", "Justice rolling down like waters."],
  ["Obadiah", 1, "Minor Prophets", "Old Testament", "Phrygian", "Oracle concerning pride and restoration."],
  ["Jonah", 4, "Minor Prophets", "Old Testament", "Dorian", "Reluctant prophet, storm, and unexpected mercy."],
  ["Micah", 7, "Minor Prophets", "Old Testament", "Dorian", "Do justly, love mercy, walk humbly."],
  ["Nahum", 3, "Minor Prophets", "Old Testament", "Phrygian", "Judgment against Nineveh and shelter for the faithful."],
  ["Habakkuk", 3, "Minor Prophets", "Old Testament", "Phrygian", "Honest lament turning to song and faith."],
  ["Zephaniah", 3, "Minor Prophets", "Old Testament", "Dorian", "A solemn day turning into rejoicing song."],
  ["Haggai", 2, "Minor Prophets", "Old Testament", "Mixolydian", "Call to renew the neglected house of prayer."],
  ["Zechariah", 14, "Minor Prophets", "Old Testament", "Lydian", "Night visions, peace, and the humble king."],
  ["Malachi", 4, "Minor Prophets", "Old Testament", "Dorian", "Faithful worship and the rising sun of righteousness."],
  // New Testament (27)
  ["Matthew", 28, "Gospels", "New Testament", "Dorian", "The Kingdom of Heaven and the Sermon on the Mount."],
  ["Mark", 16, "Gospels", "New Testament", "Aeolian", "Urgent, brisk witness to the suffering Messiah."],
  ["Luke", 24, "Gospels", "New Testament", "Lydian", "Mercy, canticles (Magnificat, Benedictus), and restoration."],
  ["John", 21, "Gospels", "New Testament", "Lydian", "The eternal Logos, light, and signs of life."],
  ["Acts", 28, "Acts & History", "New Testament", "Mixolydian", "Pentecost and the early church across the Mediterranean."],
  ["Romans", 16, "Pauline Epistles", "New Testament", "Dorian", "Grace, justification, and cosmic renewal."],
  ["1 Corinthians", 16, "Pauline Epistles", "New Testament", "Mixolydian", "Unity, worship order, and the hymn of love."],
  ["2 Corinthians", 13, "Pauline Epistles", "New Testament", "Aeolian", "Strength made perfect in weakness and reconciliation."],
  ["Galatians", 6, "Pauline Epistles", "New Testament", "Mixolydian", "Freedom in faith and the fruit of the Spirit."],
  ["Ephesians", 6, "Pauline Epistles", "New Testament", "Lydian", "Spiritual blessings, peace, and unity in one body."],
  ["Philippians", 4, "Pauline Epistles", "New Testament", "Phrygian", "The Epistle of Joy and the Christ hymn of kenosis (2:5–11)."],
  ["Colossians", 4, "Pauline Epistles", "New Testament", "Lydian", "Supremacy of Christ and hymnody of gratitude."],
  ["1 Thessalonians", 5, "Pauline Epistles", "New Testament", "Mixolydian", "Steadfast hope and encouragement in affliction."],
  ["2 Thessalonians", 3, "Pauline Epistles", "New Testament", "Dorian", "Perseverance and calm awaiting."],
  ["1 Timothy", 6, "Pauline Epistles", "New Testament", "Dorian", "Pastoral wisdom, prayer, and sound stewardship."],
  ["2 Timothy", 4, "Pauline Epistles", "New Testament", "Aeolian", "Final charge of courage, endurance, and scripture."],
  ["Titus", 3, "Pauline Epistles", "New Testament", "Mixolydian", "Grace teaching sobriety, kindness, and good works."],
  ["Philemon", 1, "Pauline Epistles", "New Testament", "Lydian", "Personal appeal for mercy and brotherhood."],
  ["Hebrews", 13, "General Epistles", "New Testament", "Dorian", "The great High Priest and the cloud of witnesses."],
  ["James", 5, "General Epistles", "New Testament", "Dorian", "Practical wisdom, living faith, and patient endurance."],
  ["1 Peter", 5, "General Epistles", "New Testament", "Aeolian", "Living hope amid exile and trials."],
  ["2 Peter", 3, "General Epistles", "New Testament", "Dorian", "Growth in grace and steadfast promise."],
  ["1 John", 5, "General Epistles", "New Testament", "Lydian", "Light, fellowship, and abiding love."],
  ["2 John", 1, "General Epistles", "New Testament", "Dorian", "Walking in truth and mutual love."],
  ["3 John", 1, "General Epistles", "New Testament", "Mixolydian", "Hospitality and faithfulness to truth."],
  ["Jude", 1, "General Epistles", "New Testament", "Phrygian", "Warning and soaring closing doxology."],
  ["Revelation", 22, "Apocalypse", "New Testament", "Phrygian", "Heavenly worship, cosmic conflict, and New Jerusalem."],
];

export const BIBLE_BOOKS_META: BibleBookMeta[] = CANONICAL_BOOKS_RAW.map(
  ([name, chapterCount, category, testament, recommendedMode, summary], idx) => {
    const slug = toBibleSlug(name);
    const prefix = testament === "Old Testament" ? "ot" : "nt";
    const landmark = LANDMARK_EXCERPTS[slug];
    return {
      bookNumber: idx + 1,
      name,
      slug,
      id: `${prefix}_${slug}`,
      testament,
      category,
      chapterCount,
      verseCount: KJV_VERSE_COUNTS_BY_SLUG[slug] ?? 0,
      defaultChapter: landmark?.chapter ?? 1,
      recommendedEpochId:
        testament === "Old Testament" ? "early_christian_gregorian" : "renaissance_polyphony",
      recommendedMode,
      summary,
      setting:
        testament === "Old Testament"
          ? "Ancient temple courts, wilderness sanctuaries, and prophetic assemblies."
          : "First-century synagogues, house churches, and apostolic gatherings across the Mediterranean.",
      landmarkRef: landmark?.ref,
      landmarkChapter: landmark?.chapter,
      landmarkVerses: landmark?.verses,
    };
  }
);

export function formatFullBookAsText(book: KjvStoredBook): string {
  const header = `${book.name} — King James Version (Complete Book)\n${book.testament} · ${book.chapterCount} Chapters · ${book.verseCount.toLocaleString()} Verses\nPublic Domain (1611 / 1769 Standard Text)\n${"=".repeat(64)}\n`;
  const body = book.chapters
    .map((verses, chIdx) => {
      const chHeading = `\n${book.name.toUpperCase()} — CHAPTER ${chIdx + 1}\n${"-".repeat(32)}`;
      const lines = verses.map((t, vIdx) => `${vIdx + 1} ${t}`);
      return `${chHeading}\n${lines.join("\n")}`;
    })
    .join("\n");
  return `${header}${body}\n`;
}

export function formatKjvVerseRange(
  bookName: string,
  chapter: number,
  verses: KjvVerse[],
  verseStart?: number,
  verseEnd?: number
): { label: string; text: string; selectedVerses: KjvVerse[] } {
  const min = typeof verseStart === "number" ? Math.max(1, verseStart) : 1;
  const max =
    typeof verseEnd === "number" && verseEnd >= min
      ? verseEnd
      : verses.length > 0
      ? Math.max(...verses.map((v) => v.verse))
      : min;

  const selectedVerses = verses.filter((v) => v.verse >= min && v.verse <= max);
  const effective = selectedVerses.length > 0 ? selectedVerses : verses;
  const firstV = effective[0]?.verse ?? 1;
  const lastV = effective[effective.length - 1]?.verse ?? firstV;
  const label =
    firstV === lastV
      ? `${bookName} ${chapter}:${firstV} (KJV)`
      : `${bookName} ${chapter}:${firstV}–${lastV} (KJV)`;
  const text = effective.map((v) => `${v.verse} ${v.text}`).join("\n");
  return { label, text, selectedVerses: effective };
}

export function getOfflineLandmarkChapter(
  bookNameOrSlug: string,
  chapter?: number
): KjvChapterResult | null {
  const book = findBibleBookByIdOrSlug(bookNameOrSlug);
  if (!book || !book.landmarkVerses || !book.landmarkChapter) return null;
  if (typeof chapter === "number" && chapter !== book.landmarkChapter) return null;
  return {
    bookSlug: book.slug,
    bookName: book.name,
    chapter: book.landmarkChapter,
    verses: book.landmarkVerses,
    fullText: book.landmarkVerses.map((v) => `${v.verse} ${v.text}`).join("\n"),
    source: "offline_landmark",
    isOfflineFallback: true,
  };
}

export function findBibleBookByIdOrSlug(query?: string | null): BibleBookMeta | null {
  if (!query) return null;
  const norm = query.trim().toLowerCase();
  const stripped = norm.replace(/^(ot_|nt_|bible_)/, "");
  return (
    BIBLE_BOOKS_META.find(
      (b) =>
        b.id === norm ||
        b.slug === norm ||
        b.slug === stripped ||
        b.name.toLowerCase() === norm ||
        toBibleSlug(b.name) === stripped
    ) ?? null
  );
}

export function buildPlayFromKjvPassage(input: {
  book: BibleBookMeta;
  chapter: number;
  verses: KjvVerse[];
  verseStart?: number;
  verseEnd?: number;
  styleId?: string;
  keyRoot?: string;
  singText?: boolean;
  vocalStyle?: ScenarioPreset["vocalStyle"];
  voiceId?: string;
}): BibleBookCorpusEntry {
  const { book, chapter, verses } = input;
  const formatted = formatKjvVerseRange(
    book.name,
    chapter,
    verses,
    input.verseStart,
    input.verseEnd
  );

  const keyByMode: Record<BibleBookMeta["recommendedMode"], string> = {
    Dorian: "D",
    Phrygian: "E",
    Lydian: "F",
    Mixolydian: "G",
    Aeolian: "A",
    Ionian: "C",
  };

  const leadVoice = (input.voiceId || (book.testament === "Old Testament" ? "Orus" : "Charon")) as ActorConfig["voiceName"];
  const respVoice = (book.testament === "Old Testament" ? "Zephyr" : "Kore") as ActorConfig["voiceName"];

  const actors: ActorConfig[] = [
    {
      id: `lector_${book.slug}`,
      name: book.testament === "Old Testament" ? "Lector / Psalmist" : "Reader / Evangelist",
      role: "Primary KJV Scripture Reader",
      instrumentId: "cello",
      voiceName: leadVoice,
      voicePersona: "Measured sacred voice for clear scripture declamation",
      disc: { D: 0.48, I: 0.44, S: 0.86, C: 0.78 },
      ocean: { O: 0.82, C: 0.76, E: 0.46, A: 0.8, N: 0.24 },
      darkTriad: { machiavellianism: 0.05, narcissism: 0.05, psychopathy: 0.02 },
      discourse: "Master",
    },
    {
      id: `choir_${book.slug}`,
      name: "Sanctuary Response",
      role: "Antiphonal Choral Echo",
      instrumentId: "harp",
      voiceName: respVoice,
      voicePersona: "Warm contemplative choral response",
      disc: { D: 0.36, I: 0.52, S: 0.9, C: 0.72 },
      ocean: { O: 0.86, C: 0.7, E: 0.52, A: 0.88, N: 0.18 },
      darkTriad: { machiavellianism: 0.04, narcissism: 0.04, psychopathy: 0.02 },
      discourse: "University",
    },
  ];

  const sourceVerses =
    formatted.selectedVerses.length > 0
      ? formatted.selectedVerses
      : [{ verse: 1, text: `Select a chapter in ${book.name} to load full King James Version verses.` }];

  const scenes: ScenarioPreset["scenes"] = [
    {
      id: `${book.id}_ch${chapter}`,
      act: book.name,
      sceneNumber: `Chapter ${chapter}`,
      title: formatted.label,
      intro: book.summary,
      setting: book.setting,
      stageDirections: [
        `King James Version — ${formatted.label}`,
        `Recommended Mode: ${book.recommendedMode}`,
      ],
      dialogueLines: sourceVerses.map((v, idx) => ({
        id: `${book.id}_ch${chapter}_v${v.verse}`,
        speaker: idx % 2 === 0 ? actors[0].name : actors[1].name,
        targetSpeaker: idx % 2 === 0 ? actors[1].name : actors[0].name,
        cueDirection: "reverent, unhurried cadence",
        tone: `${book.recommendedMode} sacred reading`,
        pace: "adagio",
        text: `${v.verse} ${v.text}`,
      })),
    },
  ];

  return {
    id: book.id,
    title: `${book.name} — Ch. ${chapter} (KJV)`,
    author: "King James Version (1611 / Public Domain)",
    theme: `${book.testament} · ${book.category} · ${book.recommendedMode}`,
    playIntro: book.summary,
    playSetting: book.setting,
    excerpt: sourceVerses.slice(0, 2).map((v) => `${v.verse} ${v.text}`).join(" "),
    styleId:
      input.styleId ??
      (book.testament === "Old Testament" ? "gregorian_plainchant" : "renaissance_polyphony"),
    keyRoot: input.keyRoot ?? keyByMode[book.recommendedMode],
    timeSignature: "4/4",
    singText: input.singText ?? true,
    vocalStyle: input.vocalStyle ?? "chamber_choir",
    testament: book.testament,
    bookNumber: book.bookNumber,
    bookSlug: book.slug,
    chapterCount: book.chapterCount,
    verseCount: book.verseCount,
    category: book.category,
    defaultChapter: book.defaultChapter,
    kjvFullText: formatted.text,
    hasFullOfflineExcerpt: true,
    psychometrics: {
      trauma: book.recommendedMode === "Phrygian" ? 0.56 : 0.36,
      entropy: 0.28,
      stability: 0.88,
      rsi: { real: 0.42, symbolic: 0.44, imaginary: 0.14 },
      disc: { D: 0.48, I: 0.48, S: 0.86, C: 0.78 },
    },
    actors,
    scenes,
  };
}

// Keep BIBLE_SCENARIO_PRESETS exported for compatibility — containing ONLY genuine landmark verses
// when offline and clean metadata pointers to live KJV loading (NO fake fabricated verses).
export const BIBLE_SCENARIO_PRESETS: BibleBookCorpusEntry[] = BIBLE_BOOKS_META.map((book) => {
  const verses: KjvVerse[] =
    book.landmarkVerses ?? [];
  const entry = buildPlayFromKjvPassage({
    book,
    chapter: book.defaultChapter,
    verses,
  });
  return {
    ...entry,
    title: `${book.testament === "Old Testament" ? "OT" : "NT"}: ${book.name}`,
    kjvFullText:
      verses.length > 0
        ? verses.map((v) => `${v.verse} ${v.text}`).join("\n")
        : "",
  };
});
