/**
 * Tier 3 Live SSR & API Smoke Verification Harness
 * Runs against the live Next.js server (default http://127.0.0.1:3000).
 * Usage: node scripts/smoke-verify.mjs [baseUrl]
 */

const BASE_URL = process.argv[2] || "http://127.0.0.1:3000";

function assert(condition, message) {
  if (!condition) {
    throw new Error(`SMOKE FAIL: ${message}`);
  }
}

async function checkPage(route) {
  const res = await fetch(`${BASE_URL}${route}`);
  assert(res.status === 200, `${route} returned HTTP ${res.status}, expected 200`);
  const html = await res.text();
  const titleMatches = html.match(/<title[\s>]/gi) || [];
  assert(
    titleMatches.length === 1,
    `${route} emitted ${titleMatches.length} <title> tags (expected exactly 1 for React 19 hydration safety)`
  );
  console.log(`  [PASS] GET ${route} -> 200 OK (1 <title> tag)`);
}

async function main() {
  console.log(`Running Tier 3 Live Smoke Verification against ${BASE_URL}...`);

  // 1. All 8 App Router pages + hydration invariant
  const routes = [
    "/",
    "/studio",
    "/observatory",
    "/mpn-conductor",
    "/scripts",
    "/voice-lab",
    "/wiki",
    "/mpn-reference",
  ];
  for (const r of routes) {
    await checkPage(r);
  }

  // 2. Health endpoint
  const healthRes = await fetch(`${BASE_URL}/api/health`);
  assert(healthRes.status === 200, `/api/health returned ${healthRes.status}`);
  console.log("  [PASS] GET /api/health -> 200 OK");

  // 3. Removed legacy /api/generate route must return 404
  const legacyRes = await fetch(`${BASE_URL}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  assert(
    legacyRes.status === 404,
    `Removed /api/generate returned HTTP ${legacyRes.status}, expected 404`
  );
  console.log("  [PASS] POST /api/generate -> 404 (legacy route cleanly removed)");

  // 4. Live score composition API contract check
  const composeRes = await fetch(`${BASE_URL}/api/score/compose`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: "Smoke Test Etude",
      keyRoot: "D",
      mode: "Aeolian",
      tempo: 96,
      timeSignature: "4/4",
      beatsPerMeasure: 4,
      barCount: 4,
      dynamicMarking: "mf",
      styleName: "Chamber Noir",
      psychometrics: {
        trauma: 0.45,
        entropy: 0.35,
        stability: 0.65,
        rsi: { real: 0.3, symbolic: 0.4, imaginary: 0.3 },
        disc: { D: 0.5, I: 0.5, S: 0.5, C: 0.5 },
      },
      progression: [
        { measure: 0, symbol: "Dm", operation: "I", tones: [62, 65, 69] },
        { measure: 1, symbol: "Bb", operation: "L", tones: [58, 62, 65] },
        { measure: 2, symbol: "F", operation: "R", tones: [65, 69, 72] },
        { measure: 3, symbol: "A7", operation: "P", tones: [57, 61, 64] },
      ],
      actors: [
        {
          actorId: "actor-1",
          actorName: "Hamlet",
          role: "Lead",
          instrumentName: "Concert Harp",
          minMidi: 48,
          maxMidi: 84,
          clef: "treble",
        },
        {
          actorId: "actor-2",
          actorName: "Ghost",
          role: "Bass",
          instrumentName: "Timpani",
          minMidi: 36,
          maxMidi: 55,
          clef: "bass",
        },
      ],
    }),
  });
  assert(
    composeRes.status === 200,
    `POST /api/score/compose returned HTTP ${composeRes.status}`
  );
  const composeJson = await composeRes.json();
  assert(
    Array.isArray(composeJson.staves) && composeJson.staves.length === 2,
    "POST /api/score/compose did not return 2 staves"
  );
  console.log(
    `  [PASS] POST /api/score/compose -> 200 OK (${composeJson.staves.length} staves, ${composeJson.composedBarCount ?? 4} bars)`
  );

  // 5. Live multi-cast voice performance API check
  const voiceRes = await fetch(`${BASE_URL}/api/voice/perform`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      rawText:
        "HAMLET: Who goes there?\nHORATIO: Friends to this ground.",
      actors: [
        {
          id: "a1",
          name: "Hamlet",
          role: "Prince",
          disc: { D: 0.7, I: 0.4, S: 0.3, C: 0.8 },
          instrumentId: "cello",
          voiceName: "Charon",
        },
        {
          id: "a2",
          name: "Horatio",
          role: "Scholar",
          disc: { D: 0.3, I: 0.5, S: 0.7, C: 0.8 },
          instrumentId: "clarinet",
          voiceName: "Aoede",
        },
      ],
      psychometrics: {
        trauma: 0.4,
        entropy: 0.3,
        stability: 0.7,
        rsi: { real: 0.3, symbolic: 0.4, imaginary: 0.3 },
        disc: { D: 0.5, I: 0.5, S: 0.5, C: 0.5 },
      },
    }),
  });
  assert(
    voiceRes.status === 200,
    `POST /api/voice/perform returned HTTP ${voiceRes.status}`
  );
  const voiceJson = await voiceRes.json();
  assert(
    typeof voiceJson.audioDataUrl === "string" &&
      voiceJson.audioDataUrl.startsWith("data:audio/wav;base64,"),
    "POST /api/voice/perform did not return a WAV audio data URL"
  );
  console.log(
    `  [PASS] POST /api/voice/perform -> 200 OK (${voiceJson.durationSec ?? "?"}s WAV, ${voiceJson.orderedTurns?.length ?? 0} turns)`
  );

  console.log("ALL TIER 3 LIVE SMOKE CHECKS PASSED.");
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
