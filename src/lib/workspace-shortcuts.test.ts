import test from "node:test";
import assert from "node:assert/strict";
import {
  buildMeasureWindows,
  findActiveMeasureWindowIndex,
  getStudioShortcutAction,
  shouldIgnoreTransportSpaceKey,
} from "./workspace-shortcuts";

test("shouldIgnoreTransportSpaceKey triggers playback on neutral canvas and ignores interactive controls", () => {
  assert.equal(
    shouldIgnoreTransportSpaceKey({
      key: " ",
      code: "Space",
      target: { tagName: "DIV" },
    }),
    false
  );

  assert.equal(
    shouldIgnoreTransportSpaceKey({
      key: " ",
      code: "Space",
      target: { tagName: "BODY" },
    }),
    false
  );

  for (const tagName of ["INPUT", "TEXTAREA", "SELECT", "BUTTON", "OPTION"]) {
    assert.equal(
      shouldIgnoreTransportSpaceKey({
        key: " ",
        code: "Space",
        target: { tagName },
      }),
      true,
      `Expected Space inside ${tagName} to be ignored`
    );
  }

  assert.equal(
    shouldIgnoreTransportSpaceKey({
      key: " ",
      code: "Space",
      target: { tagName: "DIV", isContentEditable: true },
    }),
    true
  );

  assert.equal(
    shouldIgnoreTransportSpaceKey({
      key: " ",
      code: "Space",
      target: { tagName: "DIV", getAttribute: (n) => (n === "role" ? "textbox" : null) },
    }),
    true
  );

  assert.equal(
    shouldIgnoreTransportSpaceKey({
      key: " ",
      code: "Space",
      repeat: true,
      target: { tagName: "DIV" },
    }),
    true
  );

  assert.equal(
    shouldIgnoreTransportSpaceKey({
      key: " ",
      code: "Space",
      metaKey: true,
      target: { tagName: "DIV" },
    }),
    true
  );

  assert.equal(
    shouldIgnoreTransportSpaceKey({
      key: "k",
      code: "KeyK",
      target: { tagName: "DIV" },
    }),
    true
  );
});

test("buildMeasureWindows partitions extended 256-bar scores cleanly and tracks active playhead window", () => {
  const w16 = buildMeasureWindows(64, 16);
  assert.equal(w16.length, 4);
  assert.equal(w16[0].label, "1–16");
  assert.equal(w16[3].label, "49–64");

  const w32 = buildMeasureWindows(256, 32);
  assert.equal(w32.length, 8);
  assert.equal(w32[0].startBar, 1);
  assert.equal(w32[7].endBar, 256);
  assert.equal(w32[7].label, "225–256");

  assert.equal(findActiveMeasureWindowIndex(w32, 1), 0);
  assert.equal(findActiveMeasureWindowIndex(w32, 33), 1);
  assert.equal(findActiveMeasureWindowIndex(w32, 240), 7);
  assert.equal(findActiveMeasureWindowIndex(w32, 300), 7);
});

test("getStudioShortcutAction maps Studio shortcuts safely and ignores typing inside controls", () => {
  assert.equal(
    getStudioShortcutAction({ key: " ", code: "Space", target: { tagName: "DIV" } }),
    "toggle_play"
  );
  assert.equal(
    getStudioShortcutAction({ key: "[", target: { tagName: "DIV" } }),
    "prev_measure"
  );
  assert.equal(
    getStudioShortcutAction({ key: "ArrowRight", target: { tagName: "BODY" } }),
    "next_measure"
  );
  assert.equal(
    getStudioShortcutAction({ key: "?", target: { tagName: "DIV" } }),
    "toggle_shortcuts"
  );
  assert.equal(
    getStudioShortcutAction({ key: "Escape", target: { tagName: "INPUT" } }),
    "exit_focus"
  );
  assert.equal(
    getStudioShortcutAction({ key: "ArrowLeft", target: { tagName: "INPUT" } }),
    null
  );
  assert.equal(
    getStudioShortcutAction({ key: "?", target: { tagName: "TEXTAREA" } }),
    null
  );
  assert.equal(
    getStudioShortcutAction({ key: "]", metaKey: true, target: { tagName: "DIV" } }),
    null
  );
});
