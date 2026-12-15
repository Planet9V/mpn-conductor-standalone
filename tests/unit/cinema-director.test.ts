import { describe, expect, it } from "vitest";
import {
  CINEMA_VENUES,
  DEFAULT_DIRECTOR_CONFIG,
  HOUSE_DIRECTOR_PRESETS,
  LOOK_PRESETS,
  SCULPTURE_MATERIALS,
  getLookPresetSpec,
  getVenueSpec,
  sanitizeDirectorConfig,
} from "@/lib/cinema-director-types";
import {
  computeClosingCreditsOpacity,
  computeOpeningTitleOpacity,
  resolveActiveSubtitleCue,
} from "@/lib/cinema-compositor";

describe("Cinema Director configuration and presets", () => {
  it("provides six distinct venues, four sculpture materials, five looks, and six house presets", () => {
    expect(CINEMA_VENUES).toHaveLength(6);
    expect(SCULPTURE_MATERIALS).toHaveLength(4);
    expect(LOOK_PRESETS).toHaveLength(5);
    expect(HOUSE_DIRECTOR_PRESETS).toHaveLength(6);
  });

  it("sanitizes invalid or out-of-range inputs safely back to bounded defaults", () => {
    const clean = sanitizeDirectorConfig({
      venueId: "invalid_venue" as never,
      materialPreset: "unknown" as never,
      fov: 999,
      bloomStrength: -4,
      voiceReactivity: 42,
      orchestraReactivity: -1,
      letterbox: false,
      customVenuePrompt: "x".repeat(800),
    });

    expect(clean.venueId).toBe(DEFAULT_DIRECTOR_CONFIG.venueId);
    expect(clean.materialPreset).toBe(DEFAULT_DIRECTOR_CONFIG.materialPreset);
    expect(clean.fov).toBeLessThanOrEqual(65);
    expect(clean.bloomStrength).toBeGreaterThanOrEqual(0);
    expect(clean.voiceReactivity).toBeLessThanOrEqual(2.5);
    expect(clean.orchestraReactivity).toBeGreaterThanOrEqual(0);
    expect(clean.letterbox).toBe(false);
    expect(clean.customVenuePrompt.length).toBeLessThanOrEqual(400);
  });

  it("resolves venue and look specs cleanly with fallbacks", () => {
    expect(getVenueSpec("opera_house").shortLabel).toBe("Opera House");
    expect(getLookPresetSpec("velvet_noir").label).toBe("Velvet Noir Cobalt");
  });
});

describe("Cinema framing & subtitle compositor timing", () => {
  it("resolves active speaker subtitle cue by timestamp", () => {
    const cues = [
      { speaker: "HAMLET", text: "To be, or not to be.", startSec: 2.0, endSec: 5.5 },
      { speaker: "OPHELIA", text: "My lord, I have remembrances.", startSec: 6.0, endSec: 9.5 },
    ];

    expect(resolveActiveSubtitleCue(cues, 1.0)).toBeNull();
    expect(resolveActiveSubtitleCue(cues, 3.2)?.speaker).toBe("HAMLET");
    expect(resolveActiveSubtitleCue(cues, 7.4)?.speaker).toBe("OPHELIA");
    expect(resolveActiveSubtitleCue(cues, 12.0)).toBeNull();
  });

  it("computes smooth fade-in/fade-out envelopes for opening titles and closing credits", () => {
    expect(computeOpeningTitleOpacity(0.0, 30, true)).toBe(0);
    expect(computeOpeningTitleOpacity(1.5, 30, true)).toBe(1);
    expect(computeOpeningTitleOpacity(3.8, 30, true)).toBeLessThan(0.5);
    expect(computeOpeningTitleOpacity(6.0, 30, true)).toBe(0);
    expect(computeOpeningTitleOpacity(1.5, 30, false)).toBe(0);

    expect(computeClosingCreditsOpacity(20.0, 30, true)).toBe(0);
    expect(computeClosingCreditsOpacity(29.0, 30, true)).toBe(1);
    expect(computeClosingCreditsOpacity(29.0, 30, false)).toBe(0);
  });
});
