import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey || !apiKey.trim()) {
  console.error("GEMINI_API_KEY is missing.");
  process.exit(1);
}

const forceShots = process.argv.includes("--force-shots");
const forceVoices = process.argv.includes("--force-voices");
const onlyArg = process.argv.find((a) => a.startsWith("--only="));
const onlyActId = onlyArg ? onlyArg.slice("--only=".length).trim() : null;

const ai = new GoogleGenAI({
  apiKey,
  apiVersion: "v1beta",
  httpOptions: {
    headers: { "User-Agent": "aistudio-build" },
  },
});

const OUT_DIR = path.resolve(process.cwd(), "public/assets/walkthrough");
const SHOTS_DIR = path.resolve(process.cwd(), ".playwright-cli/cinema-shots");
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(SHOTS_DIR, { recursive: true });

/**
 * Multi-shot editorial cinema storyboard for all three Screening Room acts.
 * Each act combines 4 distinct, purpose-directed 8s shots from gemini-omni-1.2-flash
 * stitched with ffmpeg smooth cross-dissolves to match the exact duration of the
 * documentary voiceover — ZERO looping.
 */
const WALKTHROUGH_NARRATOR_VOICE = "Kore";
const WALKTHROUGH_NARRATOR_LANGUAGE = "en-GB";
const WALKTHROUGH_NARRATOR_STYLE =
  "Intimate, unhurried, deeply expressive British arts documentary female narrator speaking softly in a quiet concert hall, natural breath pauses between clauses, refined cinematic poise, warm and completely human, never rushed or mechanical";

const ACTS = [
  {
    id: "act1-calculus",
    voice: WALKTHROUGH_NARRATOR_VOICE,
    language: WALKTHROUGH_NARRATOR_LANGUAGE,
    voiceStyle: WALKTHROUGH_NARRATOR_STYLE,
    narration:
      "Every great production begins in stillness... a single page of dialogue, waiting to be heard. Inside this conservatory, your dramatic text is read with the care of a dramaturg—sensing every quiet hesitation, every rising confrontation, and every emotional turning point—until the scene unfolds across a full, living orchestral score.",
    shots: [
      {
        id: "act1_s1_proscenium",
        imagePath: "src/assets/images/venue_stage_spotlight_1797284764550.jpg",
        prompt:
          "Slow majestic 35mm cinema dolly gliding steadily forward down the center aisle of this grand sculpted oak concert hall toward the illuminated concert grand piano and conductor podium beneath the overhead spotlight. Delicate atmospheric dust floats softly in the beam, zero camera shake, zero text.",
      },
      {
        id: "act1_s2_score_macro",
        imagePath: "src/assets/images/folio_orchestral_engraving_1797283463037.jpg",
        prompt:
          "Intimate macro cinema tracking shot gliding smoothly left to right across the freshly engraved multi-stave orchestral score paper, ebony conductor baton, and steel fountain pen on pale limestone. Soft north daylight sweeps delicately across the musical notation, crisp 50mm macro depth of field, zero text overlays.",
      },
      {
        id: "act1_s3_thom_fold",
        imagePath: "src/assets/images/folio_observatory_topology_1797283464463.jpg",
        prompt:
          "Smooth architectural orbital camera sweeping gracefully around this precision-milled brushed bronze and obsidian glass catastrophe fold sculpture on a honed basalt plinth. Delicate luminous harmonic wave filaments glow gently inside the curved glass geometry, museum cinema lighting, zero text.",
      },
      {
        id: "act1_s4_ensemble_swell",
        imagePath: "src/assets/images/venue_rehearsal_ensemble_1797284764219.jpg",
        prompt:
          "Sweeping lateral documentary tracking shot across the sunlit European conservatory stage as the string quartet and grand pianist perform in expressive musical crescendo, violin and cello bows sweeping gracefully across the strings in cool northern daylight, zero text.",
      },
    ],
  },
  {
    id: "act2-ensemble",
    voice: WALKTHROUGH_NARRATOR_VOICE,
    language: WALKTHROUGH_NARRATOR_LANGUAGE,
    voiceStyle: WALKTHROUGH_NARRATOR_STYLE,
    narration:
      "Music alone is only half the theater. Listen as seventeen distinct musical traditions—from Baroque chamber strings to midnight jazz noir—cast their own authentic instruments automatically... while up to sixteen character voices step forward to speak your lines, or sing them aloud in six European languages.",
    shots: [
      {
        id: "act2_s1_quartet",
        imagePath: "src/assets/images/venue_rehearsal_ensemble_1797284764219.jpg",
        prompt:
          "Fluid cinema push-in across this sunlit conservatory rehearsal stage toward the string quartet and concert grand piano playing in intimate focus, violin bows moving in lyrical legato phrasing, soft silver daylight falling across pale oak floorboards, zero text.",
      },
      {
        id: "act2_s2_instruments",
        imagePath: "src/assets/images/folio_ensemble_instruments_1797283464090.jpg",
        prompt:
          "Slow sculptural museum pan gliding across the hand-carved wooden cello scroll, brushed brass French horn bell, ivory grand piano keys, and cast bronze metallophone bars arranged on travertine, raking architectural studio light catching metallic contours, zero text.",
      },
      {
        id: "act2_s3_vocal_stage",
        imagePath: "src/assets/images/venue_dramatic_stage_1797284766068.jpg",
        prompt:
          "Poetic slow cinematic dolly forward across the dark timber black-box theater stage toward the actor's open linen-bound play script and brushed-silver condenser microphone bathed in the angled cool-white spotlight beam, gentle haze drifting across deep velvet curtains, zero text.",
      },
      {
        id: "act2_s4_hall_pullback",
        imagePath: "src/assets/images/venue_stage_spotlight_1797284764550.jpg",
        prompt:
          "Regal slow wide-angle crane pullback from the spotlighted concert grand piano and conductor stand, gradually revealing the full monumental symmetry of the fluted oak acoustic walls and dark tiered balconies of the grand concert hall, serene cinema motion, zero text.",
      },
    ],
  },
  {
    id: "act3-observatory",
    voice: WALKTHROUGH_NARRATOR_VOICE,
    language: WALKTHROUGH_NARRATOR_LANGUAGE,
    voiceStyle: WALKTHROUGH_NARRATOR_STYLE,
    narration:
      "Step behind the curtain to study the hidden emotional architecture of every scene... trace how dramatic pressure gathers and resolves... and preserve every score and rehearsal take in your own private archive. Admission is complimentary with your Google account—the house is open whenever you are ready to begin.",
    shots: [
      {
        id: "act3_s1_backstage",
        imagePath: "src/assets/images/venue_dramatic_stage_1797284766068.jpg",
        prompt:
          "Atmospheric slow lateral dolly across this dark wooden theater stage moving past the silver studio microphone and open play folio as a cool shaft of theater light cuts through fine air toward the velvet curtains, National Theatre documentary cinema, zero text.",
      },
      {
        id: "act3_s2_topology",
        imagePath: "src/assets/images/folio_observatory_topology_1797283464463.jpg",
        prompt:
          "Slow low-angle camera tilt rising across this precision-milled obsidian glass and brushed bronze topological wave sculpture, subtle reflections sliding along the curved cusp ridge under serene gallery spotlighting, zero text.",
      },
      {
        id: "act3_s3_library",
        imagePath: "src/assets/images/venue_conservatory_library_1797284766454.jpg",
        prompt:
          "Serene architectural dolly gliding smoothly forward down the center aisle of this double-height pale limestone conservatory music library toward the open orchestral conductor score resting on the monolithic travertine reading table in northern daylight, zero text.",
      },
      {
        id: "act3_s4_foyer_welcome",
        imagePath: "src/assets/images/grand_foyer_balcony_1797284406647.jpg",
        prompt:
          "Warm architectural pan across this sunlit vaulted limestone chamber rehearsal gallery with handcrafted cello on its wooden plinth and two brass music stands holding archival sheet music in late-afternoon clerestory light, welcoming stillness, zero text.",
      },
    ],
  },
  {
    id: "act4-invitation",
    voice: WALKTHROUGH_NARRATOR_VOICE,
    language: WALKTHROUGH_NARRATOR_LANGUAGE,
    voiceStyle: WALKTHROUGH_NARRATOR_STYLE,
    narration:
      "This is M. P. N. Conservatory... where your written scenes are studied, scored across seventeen musical traditions, and performed aloud in six languages. Sign in free with your Google account... and step inside whenever you are ready.",
    shots: [
      {
        id: "act4_s1_grand_welcome",
        imagePath: "src/assets/images/venue_conservatory_library_1797284766454.jpg",
        prompt:
          "Expansive slow architectural steadicam glide moving forward into this double-height pale limestone conservatory music library, morning daylight streaming across the monolithic travertine table and open conductor score, serene welcoming prestige cinema, zero text.",
      },
      {
        id: "act4_s2_conductor_desk",
        imagePath: "src/assets/images/folio_orchestral_engraving_1797283463037.jpg",
        prompt:
          "Graceful slow diagonal crane rise lifting gently over the freshly engraved multi-stave orchestral score, ebony baton, and fountain pen on pale stone, bright north conservatory daylight gliding softly across the staves, crisp 50mm cinema optics, zero text.",
      },
      {
        id: "act4_s3_living_performance",
        imagePath: "src/assets/images/venue_rehearsal_ensemble_1797284764219.jpg",
        prompt:
          "Uplifting sweeping documentary arc around the sunlit European conservatory stage as the string quartet and grand pianist play together in radiant musical unity, bows sweeping smoothly through bright natural daylight, zero text.",
      },
      {
        id: "act4_s4_stage_awaits",
        imagePath: "src/assets/images/venue_stage_spotlight_1797284764550.jpg",
        prompt:
          "Majestic slow cinema push-in from the grand concert hall toward the open illuminated proscenium stage, the silver-white beam gently widening over the grand piano and conductor podium as the house invites the audience forward, poised 35mm finale, zero text.",
      },
    ],
  },
];

function probeDurationSeconds(filePath) {
  const out = execFileSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      filePath,
    ],
    { encoding: "utf-8" }
  ).trim();
  return parseFloat(out) || 8.0;
}

async function generateShot(shot) {
  const outMp4 = path.join(SHOTS_DIR, `${shot.id}.mp4`);
  if (!forceShots && fs.existsSync(outMp4) && fs.statSync(outMp4).size > 100_000) {
    console.log(`[shot] Cached ${shot.id}.mp4`);
    return outMp4;
  }

  const imgAbs = path.resolve(process.cwd(), shot.imagePath);
  const imgB64 = fs.readFileSync(imgAbs).toString("base64");

  console.log(`[shot] Filming ${shot.id} via gemini-omni-1.2-flash (8s 720p 16:9)...`);
  const interaction = await ai.interactions.create(
    {
      model: "gemini-omni-1.2-flash",
      input: [
        { type: "image", mime_type: "image/jpeg", data: imgB64 },
        { type: "text", text: shot.prompt },
      ],
      background: false,
      store: false,
      stream: false,
      response_format: {
        type: "video",
        aspect_ratio: "16:9",
        duration: "8s",
        resolution: "720p",
      },
    },
    { timeout: 300_000 }
  );

  let videoB64 = interaction?.output_video?.data || "";
  if (!videoB64) {
    for (const step of interaction?.steps || []) {
      if (step.type === "model_output") {
        for (const block of step.content || []) {
          if (block.type === "video" && block.data) {
            videoB64 = block.data;
            break;
          }
        }
      }
      if (videoB64) break;
    }
  }

  if (!videoB64) {
    throw new Error(`No video returned for shot ${shot.id}`);
  }

  const buf = Buffer.from(videoB64, "base64");
  fs.writeFileSync(outMp4, buf);
  console.log(
    `[shot] Saved ${shot.id}.mp4 (${(buf.byteLength / 1024 / 1024).toFixed(2)} MB)`
  );
  return outMp4;
}

async function generateVoice(act) {
  const outM4a = path.join(OUT_DIR, `${act.id}.m4a`);
  if (!forceVoices && fs.existsSync(outM4a) && fs.statSync(outM4a).size > 20_000) {
    console.log(`[voice] Cached ${act.id}.m4a (${probeDurationSeconds(outM4a).toFixed(1)}s)`);
    return outM4a;
  }

  console.log(`[voice] Recording ${act.id}.m4a via gemini-3.8-flash-tts (${act.language}, ${act.voice})...`);
  const interaction = await ai.interactions.create({
    model: "gemini-3.8-flash-tts",
    input: [
      {
        type: "text",
        text: act.narration,
        annotations: [
          {
            type: "speech_metadata",
            style: act.voiceStyle,
          },
        ],
      },
    ],
    response_format: { type: "audio" },
    generation_config: {
      speech_config: [
        {
          language: act.language,
          voice: act.voice,
        },
      ],
    },
  });

  let audioB64 = interaction?.output_audio?.data || "";
  if (!audioB64) {
    for (const step of interaction?.steps || []) {
      if (step.type === "model_output") {
        for (const block of step.content || []) {
          if (block.type === "audio" && block.data) {
            audioB64 = block.data;
            break;
          }
        }
      }
      if (audioB64) break;
    }
  }

  if (!audioB64) {
    throw new Error(`No audio returned for ${act.id}`);
  }

  const tmpWav = path.join("/tmp", `${act.id}-walkthrough.wav`);
  fs.writeFileSync(tmpWav, Buffer.from(audioB64, "base64"));
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      tmpWav,
      "-af",
      "loudnorm=I=-16:TP=-1.5:LRA=11",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-ar",
      "44100",
      "-ac",
      "1",
      "-movflags",
      "+faststart",
      outM4a,
    ],
    { stdio: "pipe" }
  );
  fs.unlinkSync(tmpWav);
  const sizeKb = (fs.statSync(outM4a).size / 1024).toFixed(1);
  console.log(
    `[voice] Saved ${act.id}.m4a (${sizeKb} KB, ${probeDurationSeconds(outM4a).toFixed(1)}s)`
  );
  return outM4a;
}

function stitchActFilm(act, shotPaths, voiceWavPath) {
  const outMp4 = path.join(OUT_DIR, `${act.id}.mp4`);
  const voiceDur = probeDurationSeconds(voiceWavPath);
  const targetTotalDur = Math.max(14, Math.min(29.0, voiceDur + 1.4));
  const fade = 0.75;

  // Probe individual shot durations and normalize to 1280x720 24fps progressive
  const durs = shotPaths.map((p) => probeDurationSeconds(p));
  // Distribute clip length proportionally so all 4 shots span targetTotalDur cleanly with 3 xfades
  const totalRawSlots = targetTotalDur + fade * (shotPaths.length - 1);
  const perShot = totalRawSlots / shotPaths.length;
  const clipLens = durs.map((d) => Math.max(3.5, Math.min(d - 0.1, perShot)));

  const inputs = [];
  for (const p of shotPaths) {
    inputs.push("-i", p);
  }

  const filterParts = [];
  for (let i = 0; i < shotPaths.length; i++) {
    filterParts.push(
      `[${i}:v]trim=start=0:duration=${clipLens[i].toFixed(3)},setpts=PTS-STARTPTS,scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=24,format=yuv420p,setsar=1[v${i}]`
    );
  }

  let runningDur = clipLens[0];
  let prevLabel = "v0";
  for (let i = 1; i < shotPaths.length; i++) {
    const offset = Math.max(0.5, runningDur - fade);
    const outLabel = i === shotPaths.length - 1 ? "vx" : `xf${i}`;
    filterParts.push(
      `[${prevLabel}][v${i}]xfade=transition=fade:duration=${fade.toFixed(2)}:offset=${offset.toFixed(3)}[${outLabel}]`
    );
    runningDur = offset + clipLens[i];
    prevLabel = outLabel;
  }

  const fadeOutStart = Math.max(1, runningDur - 0.9);
  filterParts.push(
    `[${prevLabel}]fade=t=in:st=0:d=0.6,fade=t=out:st=${fadeOutStart.toFixed(3)}:d=0.9[vout]`
  );

  const filterComplex = filterParts.join(";");

  console.log(
    `[stitch] Assembling ${act.id}.mp4 (${shotPaths.length} distinct shots, ~${runningDur.toFixed(1)}s matched to ${voiceDur.toFixed(1)}s narration)...`
  );

  execFileSync(
    "ffmpeg",
    [
      "-y",
      ...inputs,
      "-filter_complex",
      filterComplex,
      "-map",
      "[vout]",
      "-an",
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "21",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      outMp4,
    ],
    { stdio: "pipe" }
  );

  const finalDur = probeDurationSeconds(outMp4);
  const sizeMb = (fs.statSync(outMp4).size / 1024 / 1024).toFixed(2);
  console.log(
    `[stitch] Completed ${act.id}.mp4 (${sizeMb} MB, ${finalDur.toFixed(2)}s continuous multi-shot cinema)`
  );
}

async function main() {
  const targetActs = onlyActId ? ACTS.filter((a) => a.id === onlyActId) : ACTS;
  if (targetActs.length === 0) {
    throw new Error(`Unknown act id for --only=${onlyActId}`);
  }

  console.log(
    `Directing ${targetActs.length * 4} distinct multi-shot cinema reels via gemini-omni-1.2-flash + ffmpeg editorial crossfade assembly...`
  );

  // Batch in parallel groups of 4 shots at a time to stay respectful of API concurrency
  const shotPathMap = new Map();
  for (const act of targetActs) {
    console.log(`\n=== Filming ${act.id} (4 distinct scenes) ===`);
    const [voiceWav, ...shotPaths] = await Promise.all([
      generateVoice(act),
      ...act.shots.map((s) => generateShot(s)),
    ]);
    shotPathMap.set(act.id, { voiceWav, shotPaths });
  }

  console.log("\n=== Stitching Multi-Shot Cinema Films via ffmpeg ===");
  for (const act of targetActs) {
    const { voiceWav, shotPaths } = shotPathMap.get(act.id);
    stitchActFilm(act, shotPaths, voiceWav);
  }

  console.log(`\nCompleted ${targetActs.length} multi-shot documentary cinema film(s) cleanly.`);
}

main().catch((err) => {
  console.error("Cinema production failed:", err?.message || err);
  process.exit(1);
});
