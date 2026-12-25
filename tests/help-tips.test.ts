import { describe, expect, it } from "vitest";
import {
  DEFAULT_HELP_TIP_MODE,
  HELP_TIPS_REGISTRY,
  HELP_TIP_ENTER_DELAY_MS,
  HELP_TIP_MODES,
  HELP_TIP_WARM_HANDOFF_MS,
  computeTipPosition,
  cycleHelpTipMode,
  getHelpTip,
  resolveStoredHelpTipMode,
  type HelpTipId,
} from "../src/lib/help-tips-registry";

describe("Help Tips Registry & Mode Helpers", () => {
  it("defines exactly three explicit modes: Full, Brief, and None", () => {
    expect(HELP_TIP_MODES.map((m) => m.id)).toEqual(["full", "brief", "none"]);
    expect(HELP_TIP_MODES.map((m) => m.label)).toEqual(["Full", "Brief", "None"]);
  });

  it("uses 400ms cold hover delay and faster warm handoff", () => {
    expect(HELP_TIP_ENTER_DELAY_MS).toBe(400);
    expect(HELP_TIP_WARM_HANDOFF_MS).toBeLessThan(HELP_TIP_ENTER_DELAY_MS);
  });

  it("resolves stored modes safely with default fallback", () => {
    expect(resolveStoredHelpTipMode("full")).toBe("full");
    expect(resolveStoredHelpTipMode("brief")).toBe("brief");
    expect(resolveStoredHelpTipMode("none")).toBe("none");
    expect(resolveStoredHelpTipMode(null)).toBe(DEFAULT_HELP_TIP_MODE);
    expect(resolveStoredHelpTipMode(undefined)).toBe(DEFAULT_HELP_TIP_MODE);
    expect(resolveStoredHelpTipMode("invalid-mode")).toBe(DEFAULT_HELP_TIP_MODE);
  });

  it("cycles cleanly through full -> brief -> none -> full", () => {
    expect(cycleHelpTipMode("full")).toBe("brief");
    expect(cycleHelpTipMode("brief")).toBe("none");
    expect(cycleHelpTipMode("none")).toBe("full");
  });

  it("validates every registry tip entry for completeness and concise brief copy", () => {
    const entries = Object.entries(HELP_TIPS_REGISTRY) as Array<
      [HelpTipId, (typeof HELP_TIPS_REGISTRY)[HelpTipId]]
    >;
    expect(entries.length).toBeGreaterThanOrEqual(30);

    for (const [key, tip] of entries) {
      expect(tip.id).toBe(key);
      expect(getHelpTip(key)).toBe(tip);
      expect(tip.title.trim().length).toBeGreaterThan(2);
      expect(tip.brief.trim().length).toBeGreaterThan(10);
      expect(tip.brief.length).toBeLessThanOrEqual(130);
      expect(tip.guidePrompt.trim().length).toBeGreaterThan(15);
    }
  });
});

describe("computeTipPosition viewport clamping", () => {
  it("places tip below anchor by default when space allows", () => {
    const pos = computeTipPosition({
      anchor: { top: 100, bottom: 132, left: 400, right: 500, width: 100, height: 32 },
      cardWidth: 320,
      cardHeight: 160,
      viewportWidth: 1280,
      viewportHeight: 800,
      preferredSide: "bottom",
    });

    expect(pos.placement).toBe("bottom");
    expect(pos.top).toBe(142);
    expect(pos.left).toBe(290);
  });

  it("flips to top when anchor is near the persistent bottom transport bar", () => {
    const pos = computeTipPosition({
      anchor: { top: 690, bottom: 726, left: 300, right: 360, width: 60, height: 36 },
      cardWidth: 300,
      cardHeight: 170,
      viewportWidth: 1280,
      viewportHeight: 800,
      preferredSide: "bottom",
      bottomReservedPx: 76,
    });

    expect(pos.placement).toBe("top");
    expect(pos.top).toBe(510);
  });

  it("flips from preferred top to bottom when anchor is close to the top header", () => {
    const pos = computeTipPosition({
      anchor: { top: 40, bottom: 72, left: 500, right: 580, width: 80, height: 32 },
      cardWidth: 280,
      cardHeight: 160,
      viewportWidth: 1280,
      viewportHeight: 800,
      preferredSide: "top",
    });

    expect(pos.placement).toBe("bottom");
    expect(pos.top).toBe(82);
  });

  it("clamps horizontally within viewport edge padding near left and right edges", () => {
    const leftEdge = computeTipPosition({
      anchor: { top: 140, bottom: 170, left: 8, right: 44, width: 36, height: 30 },
      cardWidth: 320,
      cardHeight: 150,
      viewportWidth: 1024,
      viewportHeight: 768,
    });
    expect(leftEdge.left).toBe(12);
    expect(leftEdge.arrowOffsetPx).toBeGreaterThanOrEqual(18);

    const rightEdge = computeTipPosition({
      anchor: { top: 140, bottom: 170, left: 970, right: 1016, width: 46, height: 30 },
      cardWidth: 320,
      cardHeight: 150,
      viewportWidth: 1024,
      viewportHeight: 768,
    });
    expect(rightEdge.left).toBe(1024 - 320 - 12);
    expect(rightEdge.arrowOffsetPx).toBeLessThanOrEqual(320 - 18);
  });
});
