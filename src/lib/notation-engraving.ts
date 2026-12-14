export type ClefType = "treble" | "bass" | "alto";

export type EngravingTier =
  | "concert"
  | "symbolic"
  | "full"
  | "clean"
  | "ledger"
  | "conductor"
  | "forensic";

export interface StaffNotePitch {
  step: string;
  octave: number;
}

export interface KeySignatureLayout {
  type: "#" | "b" | null;
  count: number;
  offsets: number[];
}

export interface MeasureRest {
  kind: "whole" | "half" | "quarter" | "eighth" | "sixteenth";
  startBeat: number;
  durationBeats: number;
}

export interface BeamGroup {
  noteIndices: number[];
  hasSixteenth: boolean;
}

const STEP_INDEX: Record<string, number> = {
  C: 0,
  D: 1,
  E: 2,
  F: 3,
  G: 4,
  A: 5,
  B: 6,
};

const KEY_SIGNATURE_MAJOR_FIFTHS: Record<string, number> = {
  C: 0,
  G: 1,
  D: 2,
  A: 3,
  E: 4,
  B: 5,
  "F#": 6,
  Gb: -6,
  "C#": 7,
  Db: -5,
  Ab: -4,
  Eb: -3,
  Bb: -2,
  F: -1,
};

const MODE_FIFTHS_SHIFT: Record<string, number> = {
  Ionian: 0,
  Major: 0,
  Dorian: -2,
  Phrygian: -4,
  Lydian: 1,
  Mixolydian: -1,
  Aeolian: -3,
  Minor: -3,
  "Harmonic Minor": -3,
  Locrian: -5,
};

const TREBLE_SHARP_OFFSETS = [8, 5, 9, 6, 3, 7, 4];
const TREBLE_FLAT_OFFSETS = [4, 7, 3, 6, 2, 5, 1];
const BASS_SHARP_OFFSETS = [6, 3, 7, 4, 1, 5, 2];
const BASS_FLAT_OFFSETS = [2, 5, 1, 4, 0, 3, -1];
const ALTO_SHARP_OFFSETS = [7, 4, 8, 5, 2, 6, 3];
const ALTO_FLAT_OFFSETS = [3, 6, 2, 5, 1, 4, 0];

/**
 * Returns diatonic staff steps above the bottom staff line (0 = bottom line).
 * Double Bass transposes +1 octave (+7 diatonic steps) for standard bass clef reading.
 */
export function noteToStaffOffset(
  pitch: StaffNotePitch,
  clef: ClefType,
  instrumentId?: string
): number {
  const stepLetter = (pitch.step || "C").charAt(0).toUpperCase();
  const stepIdx = STEP_INDEX[stepLetter] ?? 0;
  const transposedOctave =
    instrumentId === "double_bass" ? pitch.octave + 1 : pitch.octave;
  const diatonic = transposedOctave * 7 + stepIdx;

  // Bottom line diatonic reference:
  // Treble bottom line = E4 (4*7 + 2 = 30)
  // Bass bottom line = G2 (2*7 + 4 = 18)
  // Alto bottom line = F3 (3*7 + 3 = 24)
  const bottomLine = clef === "bass" ? 18 : clef === "alto" ? 24 : 30;
  return diatonic - bottomLine;
}

export function getKeySignatureLayout(
  keyRoot: string,
  mode: string,
  clef: ClefType
): KeySignatureLayout {
  const cleanRoot = keyRoot.replace(/♯/g, "#").replace(/♭/g, "b").trim();
  const baseFifths = KEY_SIGNATURE_MAJOR_FIFTHS[cleanRoot] ?? 0;
  const modeKey =
    Object.keys(MODE_FIFTHS_SHIFT).find(
      (k) => k.toLowerCase() === (mode || "Ionian").toLowerCase()
    ) ?? "Ionian";
  const shift = MODE_FIFTHS_SHIFT[modeKey] ?? 0;
  let fifths = baseFifths + shift;
  if (fifths > 7) fifths -= 12;
  if (fifths < -7) fifths += 12;

  if (fifths === 0) {
    return { type: null, count: 0, offsets: [] };
  }

  const isSharp = fifths > 0;
  const count = Math.min(7, Math.abs(fifths));
  const table = isSharp
    ? clef === "bass"
      ? BASS_SHARP_OFFSETS
      : clef === "alto"
        ? ALTO_SHARP_OFFSETS
        : TREBLE_SHARP_OFFSETS
    : clef === "bass"
      ? BASS_FLAT_OFFSETS
      : clef === "alto"
        ? ALTO_FLAT_OFFSETS
        : TREBLE_FLAT_OFFSETS;

  return {
    type: isSharp ? "#" : "b",
    count,
    offsets: table.slice(0, count),
  };
}

export function isDottedDuration(durationBeats: number): boolean {
  const dottedValues = [0.375, 0.75, 1.5, 3.0];
  return dottedValues.some((v) => Math.abs(durationBeats - v) < 0.03);
}

export function computeMeasureRests(
  notes: Array<{ startBeat: number; durationBeats: number }>,
  beatsPerMeasure: number
): MeasureRest[] {
  const bpm = Math.max(1, beatsPerMeasure || 4);
  if (!notes || notes.length === 0) {
    return [{ kind: "whole", startBeat: 0, durationBeats: bpm }];
  }

  // Quantize to sixteenth-note grid (0.25 beat)
  const slots = Math.round(bpm * 4);
  const occupied = new Array<boolean>(slots).fill(false);

  for (const n of notes) {
    const startSlot = Math.max(0, Math.min(slots - 1, Math.round(n.startBeat * 4)));
    const lenSlots = Math.max(1, Math.round(n.durationBeats * 4));
    const endSlot = Math.min(slots, startSlot + lenSlots);
    for (let s = startSlot; s < endSlot; s++) {
      occupied[s] = true;
    }
  }

  const rests: MeasureRest[] = [];
  let cursor = 0;
  while (cursor < slots) {
    if (occupied[cursor]) {
      cursor += 1;
      continue;
    }
    let runEnd = cursor;
    while (runEnd < slots && !occupied[runEnd]) {
      runEnd += 1;
    }

    let pos = cursor;
    while (pos < runEnd) {
      const rem = runEnd - pos;
      // Align larger rests to metric boundaries
      if (rem >= 16 && pos === 0 && slots === 16) {
        rests.push({ kind: "whole", startBeat: pos / 4, durationBeats: 4 });
        pos += 16;
      } else if (rem >= 8 && pos % 8 === 0) {
        rests.push({ kind: "half", startBeat: pos / 4, durationBeats: 2 });
        pos += 8;
      } else if (rem >= 4 && pos % 4 === 0) {
        rests.push({ kind: "quarter", startBeat: pos / 4, durationBeats: 1 });
        pos += 4;
      } else if (rem >= 2 && pos % 2 === 0) {
        rests.push({ kind: "eighth", startBeat: pos / 4, durationBeats: 0.5 });
        pos += 2;
      } else {
        rests.push({ kind: "sixteenth", startBeat: pos / 4, durationBeats: 0.25 });
        pos += 1;
      }
    }
    cursor = runEnd;
  }

  return rests;
}

export function computeBeamGroups(
  notes: Array<{ startBeat: number; durationBeats: number }>,
  beatsPerMeasure: number
): { groups: BeamGroup[]; beamedIndices: Set<number> } {
  const groups: BeamGroup[] = [];
  const beamedIndices = new Set<number>();
  if (!notes || notes.length < 2) return { groups, beamedIndices };

  const groupSpan = beatsPerMeasure === 6 || beatsPerMeasure === 9 ? 1.5 : 1.0;
  const indexed = notes
    .map((n, index) => ({ ...n, index }))
    .sort((a, b) => a.startBeat - b.startBeat);

  let currentGroup: Array<{ index: number; startBeat: number; durationBeats: number }> = [];

  const flush = () => {
    if (currentGroup.length >= 2) {
      const noteIndices = currentGroup.map((n) => n.index);
      const hasSixteenth = currentGroup.some((n) => n.durationBeats <= 0.26);
      groups.push({ noteIndices, hasSixteenth });
      for (const idx of noteIndices) beamedIndices.add(idx);
    }
    currentGroup = [];
  };

  for (const n of indexed) {
    const isBeamable = n.durationBeats <= 0.52 && n.durationBeats >= 0.2;
    if (!isBeamable) {
      flush();
      continue;
    }

    if (currentGroup.length === 0) {
      currentGroup.push(n);
      continue;
    }

    const prev = currentGroup[currentGroup.length - 1];
    const prevEnd = prev.startBeat + prev.durationBeats;
    const prevMetricBucket = Math.floor((prev.startBeat + 1e-4) / groupSpan);
    const currMetricBucket = Math.floor((n.startBeat + 1e-4) / groupSpan);
    const contiguous = Math.abs(n.startBeat - prevEnd) < 0.05;

    if (contiguous && prevMetricBucket === currMetricBucket) {
      currentGroup.push(n);
    } else {
      flush();
      currentGroup.push(n);
    }
  }
  flush();

  return { groups, beamedIndices };
}
