/**
 * Lyria 3 prompt sanitation and multi-tier safety/recitation recovery helpers.
 * Preserves newlines so structured prompts remain readable while scrubbing
 * protected composer/artist/brand/character proper nouns and softening severe
 * tragic vocabulary that can trigger audio-generation recitation or safety refusals.
 */

const PROTECTED_NAME_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bWagnerian\b/gi, "late-Romantic symphonic"],
  [/\bWagner\b/gi, "late-Romantic opera orchestra"],
  [/\bBayreuth\b/gi, "grand festival concert hall"],
  [/\bJ\.?\s*S\.?\s*Bach\b/gi, "Baroque polyphonic master"],
  [/\bBach\b/gi, "Baroque contrapuntal"],
  [/\bHaydn\b/gi, "Classical chamber"],
  [/\bMozart\b/gi, "Classical Viennese"],
  [/\bBeethoven\b/gi, "heroic Romantic"],
  [/\bMahler\b/gi, "expansive late-Romantic"],
  [/\bDebussy\b/gi, "French impressionist"],
  [/\bRavel\b/gi, "coloristic French orchestral"],
  [/\bStravinsky\b/gi, "modernist rhythmic orchestral"],
  [/\bShostakovich\b/gi, "dramatic twentieth-century symphonic"],
  [/\bPhilip\s+Glass\b/gi, "pulsing minimalist"],
  [/\bSteve\s+Reich\b/gi, "phase-shifting minimalist"],
  [/\bRadiohead\b/gi, "atmospheric art-rock"],
  [/\bSigur\s+R[oó]s\b/gi, "ethereal bowed post-rock"],
  [/\bChopin\b/gi, "lyric Romantic solo piano"],
  [/\bSteinway\b/gi, "concert grand piano"],
  [/\bGabrieli\b/gi, "antiphonal Renaissance brass"],
  [/\bCopland\b/gi, "open-interval pastoral orchestral"],
  [/\bArvo\s+P[aä]rt\b/gi, "tintinnabuli sacred choral"],
  [/\bMorton\s+Feldman\b/gi, "hushed sustained chamber"],
  [/\bLigeti\b/gi, "micropolyphonic spectral"],
  [/\bHans\s+Zimmer\b/gi, "modern hybrid symphonic"],
  [/\bAbbey\s+Road\b/gi, "historic London scoring stage"],
  [/\bMusikverein\b/gi, "golden-acoustic concert hall"],
  [/\bMoog\b/gi, "warm analog"],
  [/\bRainbow\s+Studio\b/gi, "crystalline Nordic acoustic room"],
  [/\bDolby\b/gi, "spatial surround"],
];

const TRAGIC_LYRIC_SOFTENERS: Array<[RegExp, string]> = [
  [/\btormenting\s+flames\b/gi, "flickering embers of the night"],
  [/\bmurder(?:ed|ous|ing|s)?\b/gi, "betrayal"],
  [/\brevenge\b/gi, "reckoning"],
  [/\bblood(?:y|ied|shed)?\b/gi, "crimson shadow"],
  [/\bdagger(?:s)?\b/gi, "cold blade of fate"],
  [/\bpoison(?:ed|ing|ous)?\b/gi, "bitter draught"],
  [/\bkill(?:ed|ing|s)?\b/gi, "silence"],
  [/\bslaughter(?:ed|ing)?\b/gi, "ruin"],
  [/\bcorpse(?:s)?\b/gi, "fallen form"],
  [/\bhell(?:ish|fire)?\b/gi, "deep abyss"],
  [/\bdamn(?:ed|ation)?\b/gi, "forsaken"],
  [/\bsuicide\b/gi, "final departure"],
  [/\bfoul\s+and\s+most\s+unnatural\b/gi, "dark and deeply solemn"],
];

export function stripProtectedNamesForLyria(input: string): string {
  let out = input;
  for (const [rx, replacement] of PROTECTED_NAME_REPLACEMENTS) {
    out = out.replace(rx, replacement);
  }
  return out.replace(/[ \t]{2,}/g, " ").trim();
}

export function softenTragicLyricsForAudioFilter(input: string): string {
  let out = stripProtectedNamesForLyria(input);
  for (const [rx, replacement] of TRAGIC_LYRIC_SOFTENERS) {
    out = out.replace(rx, replacement);
  }
  return out.replace(/[ \t]{2,}/g, " ").trim();
}

export function convertPromptToPureInstrumental(prompt: string): string {
  const cleaned = stripProtectedNamesForLyria(prompt);
  const lines = cleaned.split(/\r?\n/);
  const filtered: string[] = [];
  let skippingLyrics = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^Lyrics:/i.test(trimmed)) {
      skippingLyrics = true;
      continue;
    }
    if (skippingLyrics) {
      if (
        /^(Evoke|Tempo|Key|Instrumentation|Production|Mixing|Dynamics|Form|Harmonic|Meter|Time)/i.test(
          trimmed
        )
      ) {
        skippingLyrics = false;
      } else {
        continue;
      }
    }
    if (
      /Multi-voice vocal ensemble performance|Vocal delivery:|Sing the following|Sung lyrics|Vocal performance:/i.test(
        trimmed
      )
    ) {
      continue;
    }
    filtered.push(line);
  }

  const body = filtered
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return `${body}\n\nPurely instrumental acoustic recording with zero vocals, no singing, and no spoken words.`;
}

function extractMusicalMetadata(prompt: string): {
  keyPhrase: string;
  tempoPhrase: string;
  meterPhrase: string;
  stylePhrase: string;
} {
  const keyMatch = prompt.match(/\bKey of\s+([A-G][#b]?\s+(?:major|minor|dorian|phrygian|lydian|mixolydian|aeolian|locrian|chromatic))/i);
  const tempoMatch = prompt.match(/\b(\d{2,3})\s*BPM\b/i);
  const meterMatch = prompt.match(/\b(\d+\/\d+)\s*time\b/i);
  const styleMatch = prompt.match(/(?:Genre|Style|Idiom|Orchestration)\s*:\s*([^\n.]{4,80})/i);

  return {
    keyPhrase: keyMatch ? `Key of ${keyMatch[1]}` : "Key of D minor",
    tempoPhrase: tempoMatch ? `${tempoMatch[1]} BPM` : "76 BPM",
    meterPhrase: meterMatch ? `in ${meterMatch[1]} time` : "in 4/4 time",
    stylePhrase: styleMatch
      ? stripProtectedNamesForLyria(styleMatch[1].trim())
      : "expressive chamber orchestra with strings, woodwinds, brass, and concert piano",
  };
}

export function buildDistilledInstrumentalFallback(prompt: string): string {
  const meta = extractMusicalMetadata(prompt);
  const distilled = [
    `Studio master recording: ${meta.stylePhrase}.`,
    `${meta.keyPhrase}, ${meta.tempoPhrase} ${meta.meterPhrase}.`,
    `Purely instrumental acoustic chamber and symphonic underscore with rich harmonic movement, warm concert hall reverberation, expressive phrasing, and zero vocals.`,
  ].join(" ");
  return stripProtectedNamesForLyria(distilled).slice(0, 650);
}

export function buildUltraSafeConcertFallback(prompt: string): string {
  const meta = extractMusicalMetadata(prompt);
  return `${meta.keyPhrase}, ${meta.tempoPhrase} ${meta.meterPhrase}. Purely instrumental concert chamber recording with warm strings, cello, woodwinds, and grand piano in natural acoustic hall ambience, no vocals.`;
}
