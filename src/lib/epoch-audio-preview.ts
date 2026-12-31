import {
  findChurchMode,
  type ChurchModeId,
  type HistoricalEpochId,
} from "./historical-epochs";

export interface PreviewNoteEvent {
  midi: number;
  startSec: number;
  durationSec: number;
  gain: number;
  voice: "lead" | "drone" | "bass" | "harmony";
}

export interface EpochPreviewSequence {
  epochId: HistoricalEpochId;
  modeId: ChurchModeId;
  label: string;
  totalDurationSec: number;
  events: PreviewNoteEvent[];
  waveform: "sine" | "triangle" | "sawtooth";
  filterCutoffHz: number;
  noteDescription: string;
}

export const MODE_SEMITONES: Record<ChurchModeId, number[]> = {
  Dorian: [0, 2, 3, 5, 7, 9, 10, 12],
  Phrygian: [0, 1, 3, 5, 7, 8, 10, 12],
  Lydian: [0, 2, 4, 6, 7, 9, 11, 12],
  Mixolydian: [0, 2, 4, 5, 7, 9, 10, 12],
  Aeolian: [0, 2, 3, 5, 7, 8, 10, 12],
  Ionian: [0, 2, 4, 5, 7, 9, 11, 12],
};

export const MODE_ROOT_MIDI: Record<ChurchModeId, number> = {
  Dorian: 62, // D4
  Phrygian: 64, // E4
  Lydian: 65, // F4
  Mixolydian: 67, // G4
  Aeolian: 57, // A3
  Ionian: 60, // C4
};

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function buildModeScaleSequence(modeId: ChurchModeId): EpochPreviewSequence {
  const mode = findChurchMode(modeId);
  const root = MODE_ROOT_MIDI[modeId];
  const steps = MODE_SEMITONES[modeId];
  const events: PreviewNoteEvent[] = [];

  // Sustained low finalis drone so listener immediately hears the modal color
  events.push({
    midi: root - 12,
    startSec: 0,
    durationSec: 4.8,
    gain: 0.14,
    voice: "drone",
  });

  // Ascending + descending scale highlighting the signature modal degree
  const contour = [0, 1, 2, 3, 4, 5, 6, 7, 5, 3, 1, 0];
  contour.forEach((deg, idx) => {
    const startSec = 0.15 + idx * 0.36;
    const isSignature =
      (modeId === "Phrygian" && deg === 1) ||
      (modeId === "Dorian" && deg === 5) ||
      (modeId === "Lydian" && deg === 3) ||
      (modeId === "Mixolydian" && deg === 6);
    events.push({
      midi: root + steps[deg],
      startSec,
      durationSec: isSignature ? 0.52 : 0.34,
      gain: isSignature ? 0.28 : 0.2,
      voice: "lead",
    });
  });

  return {
    epochId: "early_christian_gregorian",
    modeId,
    label: `${mode.id} (${mode.finalis}) — ${mode.greekName}`,
    totalDurationSec: 5.0,
    events,
    waveform: "triangle",
    filterCutoffHz: 1800,
    noteDescription: `${mode.intervals} · ${mode.character}`,
  };
}

export function buildEpochPreviewScore(
  epochId: HistoricalEpochId,
  modeId: ChurchModeId
): EpochPreviewSequence {
  const root = MODE_ROOT_MIDI[modeId];
  const scale = MODE_SEMITONES[modeId];
  const deg = (index: number, octaveShift = 0) =>
    root + scale[((index % 7) + 7) % 7] + Math.floor(index / 7) * 12 + octaveShift * 12;

  const events: PreviewNoteEvent[] = [];

  if (epochId === "ancient_greek") {
    // Stark unison & octave plucked kithara declamation (no chords)
    const melody = [0, 0, 2, 3, 2, 1, 0, 4, 3, 1, 0];
    melody.forEach((d, idx) => {
      const t = idx * 0.44;
      events.push({ midi: deg(d), startSec: t, durationSec: 0.38, gain: 0.24, voice: "lead" });
      if (idx === 0 || idx === 4 || idx === 7 || idx === 10) {
        events.push({ midi: deg(d, -1), startSec: t, durationSec: 0.65, gain: 0.14, voice: "bass" });
      }
    });
    return {
      epochId,
      modeId,
      label: `Ancient Greek Declamation (${modeId})`,
      totalDurationSec: 5.2,
      events,
      waveform: "sawtooth",
      filterCutoffHz: 1350,
      noteDescription: "Unison melodic ethos following poetic meter — zero chordal harmony.",
    };
  }

  if (epochId === "early_christian_gregorian") {
    // Unaccompanied chant floating over quiet acoustic resonance
    events.push({ midi: deg(0, -1), startSec: 0, durationSec: 5.8, gain: 0.12, voice: "drone" });
    const chant = [
      [0, 0.0, 0.6],
      [2, 0.55, 0.5],
      [4, 1.0, 0.85],
      [4, 1.85, 0.55],
      [3, 2.35, 0.48],
      [1, 2.8, 0.72],
      [2, 3.48, 0.45],
      [1, 3.9, 0.65],
      [0, 4.5, 1.25],
    ];
    chant.forEach(([d, t, dur]) => {
      events.push({ midi: deg(d), startSec: t, durationSec: dur, gain: 0.22, voice: "lead" });
    });
    return {
      epochId,
      modeId,
      label: `Early Christian Plainchant (${modeId})`,
      totalDurationSec: 6.0,
      events,
      waveform: "sine",
      filterCutoffHz: 1500,
      noteDescription: "Free-rhythm monophonic chant hovering on the reciting tone and resolving to finalis.",
    };
  }

  if (epochId === "renaissance_polyphony") {
    // Staggered 3-voice imitative counterpoint resolving in pure open consonance
    const cantus = [
      [0, 0.0, 0.85],
      [2, 0.8, 0.65],
      [4, 1.4, 0.75],
      [5, 2.1, 0.75],
      [4, 2.8, 0.75],
      [3, 3.5, 0.7],
      [2, 4.15, 0.55],
      [0, 4.65, 1.3],
    ];
    cantus.forEach(([d, t, dur]) => {
      // Tenor/Lead entry
      events.push({ midi: deg(d, -1), startSec: t, durationSec: dur, gain: 0.16, voice: "bass" });
      // Alto imitative entry delayed by 0.6s
      events.push({ midi: deg(d), startSec: t + 0.6, durationSec: dur, gain: 0.16, voice: "harmony" });
      // Soprano soaring answer delayed by 1.2s
      if (t + 1.2 < 5.6) {
        events.push({ midi: deg(d + 2), startSec: t + 1.2, durationSec: dur, gain: 0.12, voice: "lead" });
      }
    });
    return {
      epochId,
      modeId,
      label: `Renaissance Polyphony (${modeId})`,
      totalDurationSec: 6.3,
      events,
      waveform: "triangle",
      filterCutoffHz: 1700,
      noteDescription: "Staggered imitative entries weaving independent lines into one balanced chord.",
    };
  }

  if (epochId === "baroque_tonal") {
    // Chromatic descending bass (passus duriusculus) with rhetorical harpsichord drive
    const bassSteps = [0, -1, -2, -3, -4, -5, -4, 0];
    bassSteps.forEach((semi, idx) => {
      const t = idx * 0.6;
      const bassMidi = root - 12 + semi;
      events.push({ midi: bassMidi, startSec: t, durationSec: 0.52, gain: 0.18, voice: "bass" });
      // Upper rhetorical echo
      events.push({ midi: bassMidi + 12 + (idx === 7 ? 7 : 3), startSec: t + 0.15, durationSec: 0.36, gain: 0.15, voice: "harmony" });
      events.push({ midi: deg(idx % 2 === 0 ? 4 : 1) - (idx >= 3 && idx <= 5 ? 1 : 0), startSec: t + 0.3, durationSec: 0.28, gain: 0.16, voice: "lead" });
    });
    // Final bright cadence
    events.push({ midi: root + 4, startSec: 4.8, durationSec: 1.0, gain: 0.16, voice: "lead" });
    events.push({ midi: root + 7, startSec: 4.8, durationSec: 1.0, gain: 0.14, voice: "harmony" });
    return {
      epochId,
      modeId,
      label: `Baroque Continuo & Descent (${modeId})`,
      totalDurationSec: 6.0,
      events,
      waveform: "sawtooth",
      filterCutoffHz: 2100,
      noteDescription: "Walking chromatic bass descent resolving to a decisive functional cadence.",
    };
  }

  if (epochId === "classical_mozart") {
    // Balanced 4-bar symmetrical phrase with Alberti-style accompaniment
    const chords = [
      [0, 2, 4],
      [3, 5, 7],
      [4, 6, 8],
      [0, 2, 4],
    ];
    chords.forEach((ch, bar) => {
      const barStart = bar * 1.25;
      const pattern = [ch[0], ch[2], ch[1], ch[2]];
      pattern.forEach((d, beat) => {
        events.push({
          midi: deg(d, -1),
          startSec: barStart + beat * 0.3,
          durationSec: 0.25,
          gain: 0.11,
          voice: "bass",
        });
      });
      events.push({ midi: deg(ch[2]), startSec: barStart, durationSec: 0.55, gain: 0.19, voice: "lead" });
      events.push({ midi: deg(ch[1]), startSec: barStart + 0.6, durationSec: 0.55, gain: 0.17, voice: "lead" });
    });
    return {
      epochId,
      modeId,
      label: `Classical Galant / Mozart (${modeId})`,
      totalDurationSec: 5.4,
      events,
      waveform: "triangle",
      filterCutoffHz: 2400,
      noteDescription: "Balanced phrase symmetry with crisp Alberti accompaniment and lucid melody.",
    };
  }

  // Modern Modal Revival (open 5ths, spacious parallel bloom)
  events.push({ midi: deg(0, -1), startSec: 0, durationSec: 6.0, gain: 0.12, voice: "drone" });
  events.push({ midi: deg(4, -1), startSec: 0.1, durationSec: 5.9, gain: 0.1, voice: "drone" });
  const shimmer = [
    [0, 0.2],
    [1, 0.95],
    [4, 1.7],
    [5, 2.55],
    [4, 3.45],
    [2, 4.25],
    [0, 5.0],
  ];
  shimmer.forEach(([d, t], idx) => {
    events.push({ midi: deg(d), startSec: t, durationSec: 1.15, gain: 0.17, voice: "lead" });
    if (idx >= 2) {
      events.push({ midi: deg(d + 4), startSec: t + 0.08, durationSec: 1.1, gain: 0.1, voice: "harmony" });
    }
  });
  return {
    epochId: "modern_modal",
    modeId,
    label: `Modern Modal Revival (${modeId})`,
    totalDurationSec: 6.3,
    events,
    waveform: "sine",
    filterCutoffHz: 1950,
    noteDescription: "Wide open-fifth string drone supporting luminous parallel modal voicings.",
  };
}

let activeAudioCtx: AudioContext | null = null;
let stopTimer: ReturnType<typeof setTimeout> | null = null;

export function stopEpochAudioPreview(): void {
  if (stopTimer) {
    clearTimeout(stopTimer);
    stopTimer = null;
  }
  if (activeAudioCtx) {
    void activeAudioCtx.close().catch(() => {});
    activeAudioCtx = null;
  }
}

export function playPreviewSequence(
  seq: EpochPreviewSequence,
  onEnded?: () => void
): void {
  stopEpochAudioPreview();
  if (typeof window === "undefined") return;
  const AudioCtx =
    window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    onEnded?.();
    return;
  }

  const ctx = new AudioCtx();
  activeAudioCtx = ctx;
  const master = ctx.createGain();
  master.gain.value = 0.65;

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = seq.filterCutoffHz;
  filter.Q.value = 0.7;
  filter.connect(master);
  master.connect(ctx.destination);

  const now = ctx.currentTime + 0.04;

  for (const ev of seq.events) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type =
      ev.voice === "drone"
        ? "sine"
        : ev.voice === "bass"
        ? "triangle"
        : seq.waveform;
    osc.frequency.value = midiToFrequency(ev.midi);

    const start = now + ev.startSec;
    const attack = ev.voice === "drone" ? 0.25 : 0.035;
    const release = ev.voice === "drone" ? 0.45 : Math.min(0.22, ev.durationSec * 0.45);
    const end = start + Math.max(0.12, ev.durationSec);

    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(Math.max(0.01, ev.gain), start + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, end + release);

    osc.connect(env);
    env.connect(filter);
    osc.start(start);
    osc.stop(end + release + 0.02);
  }

  stopTimer = setTimeout(() => {
    stopEpochAudioPreview();
    onEnded?.();
  }, Math.ceil((seq.totalDurationSec + 0.3) * 1000));
}
