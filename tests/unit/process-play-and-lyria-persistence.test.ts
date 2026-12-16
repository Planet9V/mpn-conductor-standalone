import fs from "fs/promises";
import os from "os";
import path from "path";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { evaluateMcKenneyLacanCalculus } from "@/lib/psychometric-calculus";
import { POST as processPlayPost } from "@/app/api/process-play/route";
import {
  isValidSavedTrackId,
  listSavedLyriaTracksForOwner,
  readSavedLyriaAudioBuffer,
  saveLyriaAudioRecord,
} from "@/lib/server/lyria-audio-store";
import {
  clearPlaySessionCache,
  loadPlaySessionCache,
  normalizePlayCacheKey,
  saveMusicRenderToCache,
} from "@/lib/studio-session-cache";

describe("McKenney-Lacan Psychometric Calculus & /api/process-play", () => {
  const tragicExcerpt = `
ACT II, SCENE 1 — THE VISION OF THE DAGGER

MACBETH:
Is this a dagger which I see before me, the handle toward my hand?
Come, let me clutch thee! Blood, murder, grief, betrayal, ruin, and terror strike the dark abyss!
Hear it not, Duncan, for it is a knell that summons thee to death or doom!

LADY MACBETH:
Fear and madness shatter every vow; strike now before dread consumes our blood!
`;

  const calmDecreeExcerpt = `
ACT I, SCENE 2 — THE COURT COUNCIL

CHANCELLOR:
By charter, order, law, and measure, the council affirms the treaty and records each statute in peace.
Let justice, reason, harmony, and steady duty guide the state with calm clarity.
`;

  it("evaluates McKenney-Lacan equations deterministically with valid Borromean RSI simplex & Thom cusp math", () => {
    const first = evaluateMcKenneyLacanCalculus(tragicExcerpt);
    const second = evaluateMcKenneyLacanCalculus(tragicExcerpt);

    // Strictly deterministic (zero Math.random())
    expect(second).toEqual(first);

    // Borromean RSI simplex constraint: R + S + I = 1
    const rsiSum =
      first.psychometrics.rsi.real +
      first.psychometrics.rsi.symbolic +
      first.psychometrics.rsi.imaginary;
    expect(rsiSum).toBeCloseTo(1, 2);

    // Thom cusp catastrophe discriminant identity: Δ = 4α³ + 27β²
    const expectedDiscriminant = Number(
      (
        4 * Math.pow(first.cuspAlpha, 3) +
        27 * Math.pow(first.cuspBeta, 2)
      ).toFixed(4)
    );
    expect(first.cuspDiscriminant).toBeCloseTo(expectedDiscriminant, 3);

    // Tragic blood/murder passage vs. calm legal charter passage
    const calm = evaluateMcKenneyLacanCalculus(calmDecreeExcerpt);
    expect(first.psychometrics.trauma).toBeGreaterThan(calm.psychometrics.trauma);
    expect(first.psychometrics.rsi.real).toBeGreaterThan(calm.psychometrics.rsi.real);
    expect(calm.psychometrics.rsi.symbolic).toBeGreaterThan(first.psychometrics.rsi.symbolic);
    expect(first.seldonCrisisScore).toBeGreaterThan(calm.seldonCrisisScore);
    expect(typeof first.couplingRegime).toBe("string");
    expect(first.couplingRegime.length).toBeGreaterThan(0);
    expect(Number.isFinite(first.isingCouplingJ)).toBe(true);
    expect(Number.isFinite(first.lyapunovExponent)).toBe(true);
  });

  it("processes a full play via POST /api/process-play deterministically with zero Math.random()", async () => {
    const reqInit = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        rawText: `${tragicExcerpt}\n\n${calmDecreeExcerpt}`,
        title: "Macbeth Test",
        author: "Shakespeare",
        styleId: "symphonic_tragedy",
        barCount: 8,
      }),
    };

    const resA = await processPlayPost(
      new NextRequest("http://localhost:3000/api/process-play", reqInit)
    );
    const resB = await processPlayPost(
      new NextRequest("http://localhost:3000/api/process-play", reqInit)
    );

    expect(resA.status).toBe(200);
    expect(resB.status).toBe(200);

    const dataA = await resA.json();
    const dataB = await resB.json();

    expect(dataA.calculus.engine).toBe("mckenney-lacan-p57-deterministic");
    expect(dataA.scenes.length).toBeGreaterThanOrEqual(2);
    expect(dataA.psychometrics).toEqual(dataB.psychometrics);
    expect(dataA.calculus).toEqual(dataB.calculus);
    expect(dataA.sceneCalculus).toEqual(dataB.sceneCalculus);
    expect(dataA.actors.map((a: { instrumentId: string }) => a.instrumentId)).toEqual(
      dataB.actors.map((a: { instrumentId: string }) => a.instrumentId)
    );
    expect(dataA.musicalSummary.tempo).toBeGreaterThan(0);
    expect(dataA.continuityChain.length).toBe(dataA.scenes.length);

    // Every spoken line receives genuine linePsychometrics
    for (const scene of dataA.scenes) {
      for (const line of scene.dialogueLines) {
        expect(line.linePsychometrics).toBeDefined();
        expect(line.linePsychometrics.trauma).toBeGreaterThanOrEqual(0);
        expect(line.linePsychometrics.trauma).toBeLessThanOrEqual(1);
      }
    }
  });

  it("validates request bounds on POST /api/process-play", async () => {
    const shortRes = await processPlayPost(
      new NextRequest("http://localhost:3000/api/process-play", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: "hi" }),
      })
    );
    expect(shortRes.status).toBe(400);

    const hugeRes = await processPlayPost(
      new NextRequest("http://localhost:3000/api/process-play", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: "A".repeat(150_005) }),
      })
    );
    expect(hugeRes.status).toBe(413);
  });

  it("contains zero Math.random() calls in executable code of process-play and music/render routes", async () => {
    const stripComments = (src: string) =>
      src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    const processPlaySrc = stripComments(
      await fs.readFile(
        path.resolve(process.cwd(), "src/app/api/process-play/route.ts"),
        "utf8"
      )
    );
    const musicRenderSrc = stripComments(
      await fs.readFile(
        path.resolve(process.cwd(), "src/app/api/music/render/route.ts"),
        "utf8"
      )
    );
    expect(processPlaySrc).not.toMatch(/Math\.random\s*\(/);
    expect(musicRenderSrc).not.toMatch(/Math\.random\s*\(/);
  });
});

describe("Lyria 3 Durable Server Store & Session Cache Persistence", () => {
  let tempStoreDir = "";
  const prevStoreEnv = process.env.MPN_LYRIA_STORE_DIR;

  beforeAll(async () => {
    tempStoreDir = await fs.mkdtemp(path.join(os.tmpdir(), "mpn-lyria-test-"));
    process.env.MPN_LYRIA_STORE_DIR = tempStoreDir;
  });

  afterAll(async () => {
    if (prevStoreEnv === undefined) {
      delete process.env.MPN_LYRIA_STORE_DIR;
    } else {
      process.env.MPN_LYRIA_STORE_DIR = prevStoreEnv;
    }
    if (tempStoreDir) {
      await fs.rm(tempStoreDir, { recursive: true, force: true });
    }
  });

  it("saves Lyria 3 audio to disk, lists by owner, enforces owner isolation, and supersedes older takes", async () => {
    const mp3Take1 = Buffer.concat([
      Buffer.from("ID3\x03\x00\x00\x00\x00\x00\x00"),
      Buffer.alloc(1024, 0xab),
    ]);
    const mp3Take2 = Buffer.concat([
      Buffer.from("ID3\x03\x00\x00\x00\x00\x00\x00"),
      Buffer.alloc(1280, 0xcd),
    ]);

    const saved1 = await saveLyriaAudioRecord({
      ownerId: "user_alice",
      playKey: "macbeth-play-id",
      sceneId: "act-2-scene-1",
      model: "lyria-3-pro-preview",
      mimeType: "audio/mpeg",
      audioBuffer: mp3Take1,
      durationSec: 32.5,
      compiledPrompt: "Dark tragic orchestral score in D minor",
    });

    expect(isValidSavedTrackId(saved1.trackId)).toBe(true);
    expect(saved1.byteLength).toBe(mp3Take1.length);

    // Owner can list and read back exact bytes
    const aliceList = await listSavedLyriaTracksForOwner("user_alice", [
      "macbeth-play-id",
    ]);
    expect(aliceList).toHaveLength(1);
    expect(aliceList[0].trackId).toBe(saved1.trackId);

    const readOk = await readSavedLyriaAudioBuffer(saved1.trackId, "user_alice");
    expect(readOk).not.toBeNull();
    expect(readOk?.audioBuffer.equals(mp3Take1)).toBe(true);

    // Owner isolation: Bob cannot list or read Alice's track
    const bobList = await listSavedLyriaTracksForOwner("user_bob", [
      "macbeth-play-id",
    ]);
    expect(bobList).toHaveLength(0);
    const readWrongOwner = await readSavedLyriaAudioBuffer(
      saved1.trackId,
      "user_bob"
    );
    expect(readWrongOwner).toBeNull();

    // Path traversal & malformed IDs are strictly rejected
    expect(isValidSavedTrackId("../etc/passwd")).toBe(false);
    expect(isValidSavedTrackId("bad/track/id")).toBe(false);
    expect(await readSavedLyriaAudioBuffer("../etc/passwd", "user_alice")).toBeNull();

    // Empty / truncated buffers are rejected
    await expect(
      saveLyriaAudioRecord({
        ownerId: "user_alice",
        playKey: "macbeth-play-id",
        sceneId: "act-2-scene-1",
        model: "lyria-3-pro-preview",
        mimeType: "audio/mpeg",
        audioBuffer: Buffer.alloc(64, 0x00),
      })
    ).rejects.toThrow(/empty or truncated/i);

    // Saving a new take for the same (owner, playKey, sceneId) supersedes the old take cleanly
    const saved2 = await saveLyriaAudioRecord({
      ownerId: "user_alice",
      playKey: "macbeth-play-id",
      sceneId: "act-2-scene-1",
      model: "lyria-3-pro-preview",
      mimeType: "audio/mpeg",
      audioBuffer: mp3Take2,
      durationSec: 36.0,
    });

    const afterSupersede = await listSavedLyriaTracksForOwner("user_alice", [
      "macbeth-play-id",
    ]);
    expect(afterSupersede).toHaveLength(1);
    expect(afterSupersede[0].trackId).toBe(saved2.trackId);
    const readNew = await readSavedLyriaAudioBuffer(saved2.trackId, "user_alice");
    expect(readNew?.audioBuffer.equals(mp3Take2)).toBe(true);
    expect(await readSavedLyriaAudioBuffer(saved1.trackId, "user_alice")).toBeNull();
  });

  it("recovers saved Lyria tracks across title-slug to Firestore scriptId transitions", async () => {
    const titleSlug = normalizePlayCacheKey(null, "Macbeth");
    const firestoreId = normalizePlayCacheKey("fs_doc_macbeth_99", "Macbeth");

    const sampleTrack = {
      audioDataUrl: "data:audio/mpeg;base64,SUQzAwAAAAAA",
      mimeType: "audio/mpeg",
      model: "lyria-3-pro-preview" as const,
      lyrics: "",
      compiledPrompt: "D minor tragedy",
      singText: false,
      vocalStyle: "art_song" as const,
      byteLength: 4096,
      createdAtIso: new Date().toISOString(),
      sceneId: "act-2-scene-1",
      savedTrackId: "lyria_test_001",
      savedAudioUrl: "/api/music/saved/lyria_test_001",
      savedToServer: true,
    };

    const writeStatus = await saveMusicRenderToCache(
      titleSlug,
      "act-2-scene-1",
      sampleTrack
    );
    expect(writeStatus.saved).toBe(true);

    const recovered = await loadPlaySessionCache(firestoreId, [titleSlug]);
    expect(recovered.renderedSuite["act-2-scene-1"]).toBeDefined();
    expect(recovered.renderedSuite["act-2-scene-1"].savedTrackId).toBe(
      "lyria_test_001"
    );

    await clearPlaySessionCache(firestoreId, [titleSlug]);
    const afterClear = await loadPlaySessionCache(firestoreId, [titleSlug]);
    expect(afterClear.totalEntries).toBe(0);
  });
});
