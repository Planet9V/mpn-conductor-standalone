import test from "node:test";
import assert from "node:assert/strict";
import { compileDialogueTempoMap } from "./dialogue-tempo-map";
import type { DialogueCueSheet } from "./play-script-parser";
import {
  SCENARIO_PRESETS,
  generateOrchestratedScore,
} from "./psychometric-calculus";
import {
  buildUnifiedLibraryItems,
  filterAndSortLibraryItems,
  groupLibraryForKanban,
} from "./library-catalog";
import {
  MODE_SEMITONES,
  buildEpochPreviewScore,
  buildModeScaleSequence,
} from "./epoch-audio-preview";
import { HISTORICAL_EPOCHS } from "./historical-epochs";

test("compileDialogueTempoMap scales beyond 64 bars up to 256 bars without silent clamping", () => {
  const cues = Array.from({ length: 48 }, (_, i) => ({
    order: i,
    lineId: `line-${i + 1}`,
    speaker: i % 2 === 0 ? "Cantor" : "Choir",
    voiceName: i % 2 === 0 ? "Orus" : "Aoede",
    text: `Verse line ${i + 1} with steady liturgical pacing.`,
    startSec: 1.0 + i * 5.0,
    endSec: 4.6 + i * 5.0,
    speechDurationSec: 3.6,
    pauseAfterSec: 1.4,
    transitionType: "normal" as const,
    isCuspRupture: i === 24,
    linePsychometrics: { trauma: 0.35, entropy: 0.4, stability: 0.65 },
  }));

  const cueSheet: DialogueCueSheet = {
    cues,
    preludeSec: 1.0,
    lastSpeechEndSec: 1.0 + 47 * 5.0 + 3.6,
    cadenceTailSec: 2.0,
    totalTargetSec: 242.0,
    speechOnlySec: 48 * 3.6,
    sampleRate: 48000,
    channels: 2,
  };

  const map = compileDialogueTempoMap(cueSheet, {
    baseTempo: 120,
    beatsPerMeasure: 4,
    maxBars: 256,
  });

  assert.ok(map.barCount > 64, `Expected barCount > 64, got ${map.barCount}`);
  assert.ok(map.barCount <= 256, `Expected barCount <= 256, got ${map.barCount}`);
  assert.equal(map.measureTimings.length, map.barCount);
});

test("generateOrchestratedScore supports extended 256-bar full-movement scores", () => {
  const score = generateOrchestratedScore({
    title: "Extended Symphony Test",
    styleId: "full_orchestra",
    keyRoot: "D",
    timeSignature: "4/4",
    barCount: 256,
    psychometrics: {
      trauma: 0.4,
      entropy: 0.45,
      stability: 0.6,
      rsi: { real: 0.25, symbolic: 0.5, imaginary: 0.25 },
      disc: { D: 0.3, I: 0.25, S: 0.25, C: 0.2 },
    },
    actors: SCENARIO_PRESETS[0].actors.slice(0, 2),
  });

  assert.equal(score.barCount, 256);
  assert.equal(score.progression.length, 256);
});

test("Unified library builds 70 built-in items, sorts chronologically, and groups by epoch/mode", () => {
  const all = buildUnifiedLibraryItems(SCENARIO_PRESETS, []);
  assert.equal(all.length, 70);

  const chrono = filterAndSortLibraryItems(all, {
    collection: "all",
    searchQuery: "",
    epochFilter: "all",
    modeFilter: "all",
    divisionFilter: "all",
    sortBy: "chronological",
  });
  assert.ok(chrono[0].epochOrder <= chrono[chrono.length - 1].epochOrder);

  const byEpoch = groupLibraryForKanban(all, "epoch");
  assert.ok(byEpoch.length >= 2);
  assert.ok(byEpoch.every((col) => col.items.length > 0));

  const byMode = groupLibraryForKanban(all, "mode");
  assert.ok(byMode.some((c) => c.label.includes("Dorian")));
  assert.ok(byMode.some((c) => c.label.includes("Phrygian")));

  const phil = filterAndSortLibraryItems(all, {
    collection: "new_testament",
    searchQuery: "philippians",
    epochFilter: "all",
    modeFilter: "all",
    divisionFilter: "all",
    sortBy: "canonical",
  });
  assert.equal(phil.length, 1);
  assert.equal(phil[0].title, "Philippians");
});

test("Dorian and Phrygian mode previews carry distinct modal intervals across all 6 epochs", () => {
  assert.equal(MODE_SEMITONES.Dorian[1], 2); // major 2nd
  assert.equal(MODE_SEMITONES.Phrygian[1], 1); // minor 2nd (Phrygian half-step)
  assert.equal(MODE_SEMITONES.Dorian[5], 9); // raised natural 6th
  assert.equal(MODE_SEMITONES.Phrygian[5], 8); // minor 6th

  const dorianSeq = buildModeScaleSequence("Dorian");
  const phrygianSeq = buildModeScaleSequence("Phrygian");
  assert.ok(dorianSeq.events.length > 8);
  assert.ok(phrygianSeq.events.length > 8);
  assert.notEqual(
    dorianSeq.events[2].midi - dorianSeq.events[1].midi,
    phrygianSeq.events[2].midi - phrygianSeq.events[1].midi
  );

  for (const epoch of HISTORICAL_EPOCHS) {
    const seq = buildEpochPreviewScore(epoch.id, "Dorian");
    assert.ok(seq.events.length > 0, `Epoch ${epoch.id} returned empty preview events`);
    assert.ok(seq.totalDurationSec > 2, `Epoch ${epoch.id} preview too short`);
  }
});
