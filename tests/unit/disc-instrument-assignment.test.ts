import { describe, expect, it } from "vitest";
import {
  INSTRUMENTS,
  type ActorConfig,
} from "../../src/lib/psychometric-calculus";
import {
  applyCharacterAssignmentsToActors,
  autoAssignDraftsByDisc,
  buildAssignmentDraftMap,
  computeInstrumentDiscAlignment,
  formatMidiPitch,
  rankInstrumentsForCharacter,
} from "../../src/lib/disc-instrument-assignment";

describe("DISC-to-instrument assignment and Tone sample mapping", () => {
  it("formats MIDI pitch values cleanly into scientific pitch notation", () => {
    expect(formatMidiPitch(60)).toBe("C4");
    expect(formatMidiPitch(69)).toBe("A4");
    expect(formatMidiPitch(36)).toBe("C2");
  });

  it("ranks all 23 instruments deterministically with higher alignment for matching DISC profiles", () => {
    const highD = { D: 0.92, I: 0.25, S: 0.2, C: 0.45 };
    const rankedD = rankInstrumentsForCharacter(highD, "full_orchestra");
    expect(rankedD).toHaveLength(INSTRUMENTS.length);
    expect(rankedD[0].instrument.discAffinity).toBe("D");
    expect(rankedD[0].alignment.score).toBeGreaterThanOrEqual(80);
    expect(rankedD[0].alignment.matchLabel).toBe("Ideal Match");

    const highI = { D: 0.2, I: 0.94, S: 0.4, C: 0.3 };
    const rankedI = rankInstrumentsForCharacter(highI, "chamber_drama");
    expect(rankedI[0].instrument.discAffinity).toBe("I");
    expect(rankedI[0].alignment.score).toBeGreaterThanOrEqual(80);

    const horn = INSTRUMENTS.find((i) => i.id === "french_horn")!;
    const harp = INSTRUMENTS.find((i) => i.id === "harp")!;
    const hornAlign = computeInstrumentDiscAlignment(highD, horn);
    const harpAlign = computeInstrumentDiscAlignment(highD, harp);
    expect(hornAlign.score).toBeGreaterThan(harpAlign.score);
  });

  it("auto-assigns distinct instruments and DISC-matched timbre presets across a cast", () => {
    const cast: ActorConfig[] = [
      {
        id: "actor-1",
        name: "Claudius",
        role: "Sovereign",
        disc: { D: 0.9, I: 0.4, S: 0.2, C: 0.5 },
        instrumentId: "piano",
        voiceName: "Charon",
      },
      {
        id: "actor-2",
        name: "Ophelia",
        role: "Confidant",
        disc: { D: 0.2, I: 0.5, S: 0.9, C: 0.45 },
        instrumentId: "piano",
        voiceName: "Kore",
      },
      {
        id: "actor-3",
        name: "Horatio",
        role: "Scholar",
        disc: { D: 0.35, I: 0.3, S: 0.5, C: 0.92 },
        instrumentId: "piano",
        voiceName: "Fenrir",
      },
      {
        id: "actor-4",
        name: "Mercutio",
        role: "Orator",
        disc: { D: 0.45, I: 0.91, S: 0.35, C: 0.25 },
        instrumentId: "piano",
        voiceName: "Puck",
      },
    ];

    const initialDrafts = buildAssignmentDraftMap(cast);
    const matchedDrafts = autoAssignDraftsByDisc(
      cast,
      initialDrafts,
      "full_orchestra"
    );

    const assignedIds = Object.values(matchedDrafts).map((d) => d.instrumentId);
    expect(new Set(assignedIds).size).toBe(4);
    expect(matchedDrafts["actor-1"].timbre.preset).toBe("dark_brooding");
    expect(matchedDrafts["actor-2"].timbre.preset).toBe("warm_velvet");
    expect(matchedDrafts["actor-3"].timbre.preset).toBe("natural_concert");
    expect(matchedDrafts["actor-4"].timbre.preset).toBe("bright_crystalline");
  });

  it("applies modal assignments safely while clamping DISC values and preserving voice metadata", () => {
    const original: ActorConfig[] = [
      {
        id: "hamlet",
        name: "Hamlet",
        role: "Prince",
        disc: { D: 0.6, I: 0.4, S: 0.3, C: 0.8 },
        instrumentId: "cello",
        voiceName: "Fenrir",
        voicePersona: "haunted introspective baritone",
      },
    ];

    const drafts = buildAssignmentDraftMap(original);
    drafts.hamlet = {
      ...drafts.hamlet,
      instrumentId: "oboe",
      disc: { D: 1.5, I: -0.2, S: 0.42, C: 0.88 },
      timbre: {
        preset: "baroque_period",
        brightness: 0.72,
        resonance: 0.6,
        attackScale: 0.85,
        detuneCents: 6,
      },
    };

    const updated = applyCharacterAssignmentsToActors(original, drafts);
    expect(updated[0].instrumentId).toBe("oboe");
    expect(updated[0].disc).toEqual({ D: 1, I: 0, S: 0.42, C: 0.88 });
    expect(updated[0].timbre?.preset).toBe("baroque_period");
    expect(updated[0].voiceName).toBe("Fenrir");
    expect(updated[0].voicePersona).toBe("haunted introspective baritone");
  });
});
