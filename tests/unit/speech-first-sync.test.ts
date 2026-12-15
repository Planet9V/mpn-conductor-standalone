import { describe, expect, it } from "vitest";
import {
  estimateLinePsychometrics,
  extractPerformanceLibretto,
  formatSceneForDisplay,
  type DialogueCueSheet,
} from "../../src/lib/play-script-parser";
import {
  compileDialogueTempoMap,
  computeSyncQualityMetrics,
  getScoreTotalDurationSec,
  mapCumulativeBeatToTimeSec,
  mapTimeSecToMeasureAndBeat,
  partitionCueSheetIntoDramaticBeats,
} from "../../src/lib/dialogue-tempo-map";
import {
  SCENARIO_PRESETS,
  exportScoreToMidi,
  generateOrchestratedScore,
} from "../../src/lib/psychometric-calculus";
import {
  encodeStereoFloatToWavBuffer,
  fitSingleTrackWithCadenceSplice,
  spliceLyriaBeatsToCueSheet,
  type StereoPcmBuffer,
} from "../../src/lib/server/lyria-audio-splice";

function makeCueSheet(
  lines: Array<{
    speaker: string;
    text: string;
    durationSec: number;
    pauseAfterSec?: number;
    trauma: number;
    entropy: number;
    stability: number;
    isCuspRupture?: boolean;
  }>,
  preludeSec = 2.0,
  cadenceTailSec = 2.4
): DialogueCueSheet {
  let cursor = preludeSec;
  let speechOnlySec = 0;
  const cues = lines.map((line, index) => {
    const startSec = Number(cursor.toFixed(3));
    const endSec = Number((cursor + line.durationSec).toFixed(3));
    const pauseAfterSec = line.pauseAfterSec ?? 0.45;
    cursor = endSec + pauseAfterSec;
    speechOnlySec += line.durationSec;
    return {
      order: index + 1,
      lineId: `line-${index + 1}`,
      speaker: line.speaker,
      voiceName: index % 2 === 0 ? "Fenrir" : "Kore",
      text: line.text,
      startSec,
      endSec,
      speechDurationSec: line.durationSec,
      pauseAfterSec,
      transitionType: line.isCuspRupture
        ? ("catastrophe_silence" as const)
        : ("normal" as const),
      linePsychometrics: {
        trauma: line.trauma,
        entropy: line.entropy,
        stability: line.stability,
      },
      isCuspRupture: Boolean(line.isCuspRupture),
    };
  });
  const lastSpeechEndSec = cues[cues.length - 1]?.endSec ?? preludeSec;
  const totalTargetSec = Number((lastSpeechEndSec + cadenceTailSec).toFixed(3));
  return {
    sampleRate: 24000,
    channels: 2,
    preludeSec,
    lastSpeechEndSec,
    cadenceTailSec,
    totalTargetSec,
    speechOnlySec: Number(speechOnlySec.toFixed(3)),
    cues,
  };
}

function makeSyntheticStereoAudio(
  durationSec: number,
  sampleRate = 24000,
  cadenceFreqHz = 523.25
): StereoPcmBuffer {
  const frames = Math.round(durationSec * sampleRate);
  const left = new Float32Array(frames);
  const right = new Float32Array(frames);
  const cadenceStart = Math.max(0, frames - Math.round(2.5 * sampleRate));
  for (let i = 0; i < frames; i++) {
    const t = i / sampleRate;
    const isCadence = i >= cadenceStart;
    // Gentle 2 Hz rhythmic valleys so transient-valley finder has clear troughs
    const pulse = 0.55 + 0.45 * Math.abs(Math.sin(Math.PI * 2 * t));
    const freq = isCadence ? cadenceFreqHz : 220;
    const tailFade =
      i > frames - Math.round(0.35 * sampleRate)
        ? (frames - i) / Math.round(0.35 * sampleRate)
        : 1;
    const amp = (isCadence ? 0.34 : 0.24 * pulse) * Math.max(0, tailFade);
    left[i] = Math.sin(2 * Math.PI * freq * t) * amp;
    right[i] = Math.sin(2 * Math.PI * (freq * 1.002) * t) * amp;
  }
  return { left, right, sampleRate };
}

describe("Speech-First, Line-Synced Psychometric Scoring", () => {
  it("extracts distinct per-line psychometrics across calm, traumatic, and resolved dialogue", () => {
    const base = {
      trauma: 0.45,
      entropy: 0.4,
      stability: 0.6,
      rsi: { real: 0.3, symbolic: 0.4, imaginary: 0.3 },
      disc: { D: 0.5, I: 0.5, S: 0.5, C: 0.5 },
    };
    const calm = estimateLinePsychometrics(
      { text: "Peace, good friend; the dawn is gentle and still.", cueDirection: "" },
      base,
      0,
      3
    );
    const rupture = estimateLinePsychometrics(
      { text: "No! Betrayal, blood, and murder shatter this house!", cueDirection: "" },
      base,
      1,
      3
    );
    const quiet = estimateLinePsychometrics(
      { text: "Rest now. Silence forgives what grief cannot mend.", cueDirection: "" },
      base,
      2,
      3
    );

    expect(rupture.trauma).toBeGreaterThan(calm.trauma + 0.15);
    expect(rupture.trauma).toBeGreaterThan(quiet.trauma + 0.12);
    expect(calm.stability).toBeGreaterThan(rupture.stability);

    const perf = extractPerformanceLibretto({
      rawText: [
        "HORATIO: Peace, good friend; the night is calm.",
        "HAMLET: Betrayal and murder cry out from the grave!",
        "HORATIO: Rest now in silence.",
      ].join("\n"),
    });
    expect(perf.spokenLines.length).toBe(3);
    const l0 = estimateLinePsychometrics(perf.spokenLines[0], base, 0, 3);
    const l1 = estimateLinePsychometrics(perf.spokenLines[1], base, 1, 3);
    expect(l1.trauma).toBeGreaterThan(l0.trauma);
  });

  it("compiles an exact variable-tempo hit-point map with zero music overhang and tight hit-point sync", () => {
    const shortCueSheet = makeCueSheet([
      {
        speaker: "HORATIO",
        text: "The watch is still upon the battlements.",
        durationSec: 2.8,
        trauma: 0.22,
        entropy: 0.25,
        stability: 0.78,
      },
      {
        speaker: "HAMLET",
        text: "Murder most foul! Blood demands an answer tonight!",
        durationSec: 3.4,
        pauseAfterSec: 0.75,
        trauma: 0.91,
        entropy: 0.84,
        stability: 0.16,
        isCuspRupture: true,
      },
      {
        speaker: "HORATIO",
        text: "Peace, my lord. Hold your breath.",
        durationSec: 2.6,
        trauma: 0.34,
        entropy: 0.28,
        stability: 0.72,
      },
    ]);

    const compiled = compileDialogueTempoMap(shortCueSheet, {
      baseTempo: 76,
      beatsPerMeasure: 4,
    });
    const { measureTimings, syncMetrics } = compiled;
    const recomputed = computeSyncQualityMetrics(shortCueSheet, measureTimings);

    expect(measureTimings.length).toBeGreaterThanOrEqual(4);
    expect(measureTimings.length).toBeLessThan(12); // Adapts down from fixed 16 bars!
    expect(syncMetrics.tailSyncErrorSec).toBeLessThanOrEqual(0.1);
    expect(recomputed.tailSyncErrorSec).toBeLessThanOrEqual(0.1);
    expect(syncMetrics.maxHitPointOffsetMs).toBeLessThanOrEqual(25);
    expect(syncMetrics.psychometricCorrelation).toBeGreaterThanOrEqual(0.75);
    expect(measureTimings[measureTimings.length - 1].isCadenceTail).toBe(true);
    expect(measureTimings[0].isPrelude).toBe(true);

    // Verify variable-tempo time <-> beat mapping round-trips cleanly
    const totalDur = getScoreTotalDurationSec(
      measureTimings.length,
      4,
      76,
      measureTimings
    );
    expect(Math.abs(totalDur - shortCueSheet.totalTargetSec)).toBeLessThanOrEqual(0.1);
    const probeTime = shortCueSheet.cues[1].startSec + 0.5;
    const mapped = mapTimeSecToMeasureAndBeat(
      probeTime,
      measureTimings.length,
      4,
      76,
      measureTimings
    );
    const backSec = mapCumulativeBeatToTimeSec(
      mapped.cumulativeBeat,
      4,
      76,
      measureTimings
    );
    expect(Math.abs(backSec - probeTime)).toBeLessThan(0.02);
  });

  it("drives generateOrchestratedScore barCount, per-bar psychometrics, cadence, and variable-tempo MIDI from cueSheet", () => {
    const preset = SCENARIO_PRESETS[0];
    const longCueSheet = makeCueSheet(
      Array.from({ length: 10 }, (_, idx) => ({
        speaker: idx % 2 === 0 ? "HAMLET" : "GHOST",
        text: `Dramatic spoken cue number ${idx + 1} with real timing.`,
        durationSec: 3.6 + (idx % 3) * 0.5,
        pauseAfterSec: idx === 5 ? 0.9 : 0.4,
        trauma: idx < 3 ? 0.25 : idx < 7 ? 0.86 : 0.35,
        entropy: idx < 3 ? 0.3 : idx < 7 ? 0.82 : 0.32,
        stability: idx < 3 ? 0.72 : idx < 7 ? 0.2 : 0.7,
        isCuspRupture: idx === 3 || idx === 6,
      }))
    );

    const score = generateOrchestratedScore({
      title: preset.title,
      psychometrics: preset.psychometrics,
      styleId: preset.styleId,
      actors: preset.actors,
      keyRoot: preset.keyRoot,
      timeSignature: preset.timeSignature,
      barCount: 16, // Legacy knob should be overridden by cueSheet length
      singText: false,
      vocalStyle: "operatic",
      lyricText: formatSceneForDisplay(preset.scenes[0]),
      cueSheet: longCueSheet,
    });

    expect(score.measureTimings).toBeDefined();
    expect(score.barCount).toBe(score.measureTimings!.length);
    expect(score.barCount).toBeGreaterThan(16); // Long scene expands cleanly past 16 bars!
    expect(score.syncMetrics?.tailSyncErrorSec).toBeLessThanOrEqual(0.1);
    expect(score.syncMetrics?.psychometricCorrelation).toBeGreaterThanOrEqual(0.75);

    const lastMeasure = score.staves[0].measures[score.barCount - 1];
    expect(lastMeasure.calculus?.pointDeCapiton).toBe(true);

    // Exported MIDI must contain per-bar tempo meta events (0xFF 0x51 0x03)
    const midi = exportScoreToMidi(score);
    let tempoMetaCount = 0;
    for (let i = 0; i < midi.length - 3; i++) {
      if (midi[i] === 0xff && midi[i + 1] === 0x51 && midi[i + 2] === 0x03) {
        tempoMetaCount++;
      }
    }
    expect(tempoMetaCount).toBe(score.barCount);
  });

  it("partitions dramatic beats and splices Lyria audio cleanly to cueSheet.totalTargetSec preserving ending cadence", async () => {
    const cueSheet = makeCueSheet([
      {
        speaker: "A",
        text: "Calm exposition under dim candlelight.",
        durationSec: 4.5,
        trauma: 0.2,
        entropy: 0.22,
        stability: 0.8,
      },
      {
        speaker: "B",
        text: "Still quiet, listening to the distant storm.",
        durationSec: 4.0,
        trauma: 0.24,
        entropy: 0.26,
        stability: 0.76,
      },
      {
        speaker: "A",
        text: "Sudden accusation and fury!",
        durationSec: 4.5,
        trauma: 0.88,
        entropy: 0.85,
        stability: 0.18,
        isCuspRupture: true,
      },
      {
        speaker: "B",
        text: "The oath is broken forever!",
        durationSec: 4.2,
        trauma: 0.92,
        entropy: 0.88,
        stability: 0.15,
      },
    ]);

    const beats = partitionCueSheetIntoDramaticBeats(cueSheet, 3);
    expect(beats.length).toBeGreaterThanOrEqual(2);
    expect(beats.length).toBeLessThanOrEqual(3);
    expect(beats[0].startSec).toBe(0);
    expect(beats[beats.length - 1].endSec).toBeCloseTo(cueSheet.totalTargetSec, 2);

    // Splice a 55-second raw track down to 18.5s preserving the real ending cadence
    const raw55s = makeSyntheticStereoAudio(55, 24000, 523.25);
    const fitted = fitSingleTrackWithCadenceSplice(raw55s, 18.5);
    const fittedDurSec = fitted.left.length / fitted.sampleRate;
    expect(Math.abs(fittedDurSec - 18.5)).toBeLessThanOrEqual(0.15);

    // Multi-beat splice to full cueSheet
    const beatTracks = beats.map((_, idx) => {
      const pcm = makeSyntheticStereoAudio(
        30,
        24000,
        idx === beats.length - 1 ? 523.25 : 293.66
      );
      return {
        audioBuffer: encodeStereoFloatToWavBuffer(pcm),
        mimeType: "audio/wav",
      };
    });
    const spliced = await spliceLyriaBeatsToCueSheet({
      beatTracks,
      beats,
      cueSheet,
      targetDurationSec: cueSheet.totalTargetSec,
    });
    expect(spliced.tailSyncErrorSec).toBeLessThanOrEqual(0.15);
    expect(spliced.durationSec).toBeGreaterThan(10);
    expect(spliced.wavBuffer.subarray(0, 4).toString("ascii")).toBe("RIFF");
    expect(spliced.wavBuffer.subarray(8, 12).toString("ascii")).toBe("WAVE");
  });
});
