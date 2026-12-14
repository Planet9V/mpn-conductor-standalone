/**
 * Automated 17-Genre Audio Listening & QA Benchmark Runner
 *
 * Synthesizes real Exact Score Audio (24 kHz stereo PCM WAV) and real Lyria 3
 * studio renders for all 17 musical genres, submits each audio clip to the
 * 4-Agent Genre QA Jury (/api/audio/genre-qa), prints a complete authenticity
 * scorecard, and writes verified measurements to src/lib/genre-qa-benchmark-data.ts.
 *
 * Usage:
 *   npx tsx scripts/run-genre-qa-benchmark.ts
 *   npx tsx scripts/run-genre-qa-benchmark.ts --only=jazz_noir,dark_synth_pulse
 *   npx tsx scripts/run-genre-qa-benchmark.ts --engine=exact --concurrency=3
 */

import fs from "node:fs";
import path from "node:path";
import {
  ORCHESTRATION_STYLES,
  SCENARIO_PRESETS,
  applyGenreEnsembleToActors,
  compileLyriaOrchestrationPrompt,
  generateOrchestratedScore,
  type OrchestrationStyle,
} from "../src/lib/psychometric-calculus";
import { renderScoreToNodeWav } from "../src/lib/node-wav-renderer";
import {
  GENRE_QA_MINIMUM_BAR,
  type GenreBenchmarkEntry,
  type GenreBenchmarkSnapshot,
  type GenreQaEvaluationResult,
} from "../src/lib/genre-qa-types";
import { VERIFIED_GENRE_BENCHMARK_SNAPSHOT } from "../src/lib/genre-qa-benchmark-data";

interface CliOptions {
  baseUrl: string;
  only: Set<string> | null;
  engine: "both" | "exact" | "lyria";
  concurrency: number;
  bars: number;
}

function parseCliArgs(argv: string[]): CliOptions {
  let baseUrl = "http://localhost:3000";
  let only: Set<string> | null = null;
  let engine: "both" | "exact" | "lyria" = "both";
  let concurrency = 3;
  let bars = 6;

  for (const arg of argv) {
    if (arg.startsWith("--base-url=")) {
      baseUrl = arg.slice("--base-url=".length).replace(/\/+$/, "");
    } else if (arg.startsWith("--only=")) {
      const items = arg
        .slice("--only=".length)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (items.length > 0) only = new Set(items);
    } else if (arg.startsWith("--engine=")) {
      const val = arg.slice("--engine=".length);
      if (val === "exact" || val === "lyria" || val === "both") {
        engine = val;
      }
    } else if (arg.startsWith("--concurrency=")) {
      const n = Number(arg.slice("--concurrency=".length));
      if (Number.isFinite(n) && n >= 1 && n <= 8) concurrency = Math.round(n);
    } else if (arg.startsWith("--bars=")) {
      const n = Number(arg.slice("--bars=".length));
      if (Number.isFinite(n) && n >= 4 && n <= 12) bars = Math.round(n);
    }
  }

  return { baseUrl, only, engine, concurrency, bars };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJsonWithRetry<T>(
  url: string,
  payload: unknown,
  attempts = 2,
  timeoutMs = 120_000
): Promise<T> {
  let lastErr: Error | null = null;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const text = await res.text();
      let json: Record<string, unknown> = {};
      try {
        json = JSON.parse(text) as Record<string, unknown>;
      } catch {
        // non-JSON body
      }
      if (!res.ok) {
        const msg =
          typeof json.error === "string"
            ? json.error
            : `HTTP ${res.status}: ${text.slice(0, 220)}`;
        throw new Error(msg);
      }
      return json as T;
    } catch (err) {
      lastErr = err instanceof Error ? err : new Error(String(err));
      if (attempt < attempts) {
        await sleep(2500 * attempt);
      }
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr ?? new Error(`Request failed: ${url}`);
}

function parseDataUrl(dataUrl: string): { mimeType: string; base64: string } {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) {
    throw new Error("Invalid audio data URL returned from /api/music/render");
  }
  return { mimeType: match[1], base64: match[2] };
}

async function evaluateGenre(
  style: OrchestrationStyle,
  opts: CliOptions,
  existing: GenreBenchmarkEntry | undefined
): Promise<GenreBenchmarkEntry> {
  const preset = SCENARIO_PRESETS[0];
  const adapted = applyGenreEnsembleToActors(preset.actors, style.id);
  const score = generateOrchestratedScore({
    title: `${style.name} Fidelity Study`,
    psychometrics: preset.psychometrics,
    styleId: style.id,
    actors: adapted.actors,
    keyRoot:
      style.id === "cool_quartet" || style.id === "chamber_classical"
        ? "F"
        : "D",
    timeSignature: style.defaultTimeSignature,
    barCount: opts.bars,
    calculusAuthority: 0.5,
    singText: Boolean(style.defaultChoralEnsemble),
    lyricText: style.defaultChoralEnsemble
      ? "Kyrie eleison, lux aeterna luceat eis in pace."
      : undefined,
  });

  const compiledLyriaPrompt = compileLyriaOrchestrationPrompt(score, {
    language: "en",
  });
  const instrumentsUsed = score.staves.map((s) => s.instrument.name);
  const chordSymbols = score.progression.slice(0, 8).map((c) => c.symbol);

  let exactEval: GenreQaEvaluationResult | null = null;
  let lyriaEval: GenreQaEvaluationResult | null = null;

  // 1. Exact Score Audio (Node 24 kHz Stereo WAV -> 4-Agent Listening Jury)
  if (opts.engine === "both" || opts.engine === "exact") {
    try {
      const rendered = renderScoreToNodeWav(score, { maxBars: opts.bars });
      const wavBase64 = Buffer.from(rendered.wavBytes).toString("base64");
      exactEval = await fetchJsonWithRetry<GenreQaEvaluationResult>(
        `${opts.baseUrl}/api/audio/genre-qa`,
        {
          styleId: style.id,
          engine: "score_exact",
          audioBase64: wavBase64,
          audioMimeType: "audio/wav",
          instrumentsUsed,
          chordSymbols,
          tempo: score.tempo,
          timeSignature: score.timeSignature,
          lyriaPrompt: compiledLyriaPrompt,
        },
        2,
        120_000
      );
    } catch (err) {
      console.error(
        `  [ERROR] ${style.id} Exact Score QA failed:`,
        err instanceof Error ? err.message : err
      );
    }
  }

  // 2. Lyria 3 Studio Render (30s studio clip -> 4-Agent Listening Jury)
  if (opts.engine === "both" || opts.engine === "lyria") {
    try {
      const lyriaRender = await fetchJsonWithRetry<{
        audioDataUrl?: string;
        mimeType?: string;
      }>(
        `${opts.baseUrl}/api/music/render`,
        {
          prompt: compiledLyriaPrompt,
          model: "lyria-3-clip-preview",
        },
        2,
        120_000
      );
      if (!lyriaRender.audioDataUrl) {
        throw new Error("Missing audioDataUrl in Lyria render response");
      }
      const parsed = parseDataUrl(lyriaRender.audioDataUrl);
      lyriaEval = await fetchJsonWithRetry<GenreQaEvaluationResult>(
        `${opts.baseUrl}/api/audio/genre-qa`,
        {
          styleId: style.id,
          engine: "lyria3",
          audioBase64: parsed.base64,
          audioMimeType: parsed.mimeType,
          instrumentsUsed,
          chordSymbols,
          tempo: score.tempo,
          timeSignature: score.timeSignature,
          lyriaPrompt: compiledLyriaPrompt,
        },
        2,
        120_000
      );
    } catch (err) {
      console.error(
        `  [ERROR] ${style.id} Lyria 3 QA failed:`,
        err instanceof Error ? err.message : err
      );
    }
  }

  const exactScoreRating =
    exactEval !== null
      ? exactEval.compositeScore
      : existing?.exactScoreRating ?? null;
  const lyria3Rating =
    lyriaEval !== null
      ? lyriaEval.compositeScore
      : existing?.lyria3Rating ?? null;

  const overallRating =
    exactScoreRating !== null && lyria3Rating !== null
      ? Number(((exactScoreRating + lyria3Rating) / 2).toFixed(1))
      : exactScoreRating ?? lyria3Rating;

  const passGate =
    exactScoreRating !== null &&
    lyria3Rating !== null &&
    exactScoreRating >= GENRE_QA_MINIMUM_BAR &&
    lyria3Rating >= GENRE_QA_MINIMUM_BAR;

  const exactVerdict =
    exactEval?.remediationAgent.executiveVerdict ??
    existing?.exactVerdict ??
    "Awaiting 4-agent listening audition.";
  const lyriaVerdict =
    lyriaEval?.remediationAgent.executiveVerdict ??
    existing?.lyriaVerdict ??
    "Awaiting 4-agent listening audition.";

  const dspCentroidHz =
    exactEval?.dspTelemetry.analyzed
      ? exactEval.dspTelemetry.spectralCentroidHz
      : existing?.dspCentroidHz ?? null;
  const dspTailDecay =
    exactEval?.dspTelemetry.analyzed
      ? exactEval.dspTelemetry.tailDecayRatio
      : existing?.dspTailDecay ?? null;

  const exactStr =
    exactScoreRating !== null ? `${exactScoreRating.toFixed(1)}/10` : "n/a";
  const lyriaStr =
    lyria3Rating !== null ? `${lyria3Rating.toFixed(1)}/10` : "n/a";
  const statusTag = passGate
    ? "PASS"
    : exactScoreRating !== null && exactScoreRating < GENRE_QA_MINIMUM_BAR
    ? "TUNE_EXACT"
    : lyria3Rating !== null && lyria3Rating < GENRE_QA_MINIMUM_BAR
    ? "TUNE_LYRIA"
    : "PARTIAL";

  console.log(
    `[${style.id.padEnd(24)}] Exact: ${exactStr.padEnd(7)} | Lyria: ${lyriaStr.padEnd(
      7
    )} | ${statusTag}`
  );

  if (exactEval && exactEval.compositeScore < GENRE_QA_MINIMUM_BAR) {
    console.log(
      `   ↳ Exact (Listener=${exactEval.listenerAgent.overallScore}, Rubric=${exactEval.rubricAgent.calibratedAverage10}): ${exactEval.listenerAgent.acousticCritique}`
    );
    if (exactEval.remediationAgent.dspRecommendations.length > 0) {
      console.log(
        `   ↳ DSP fix: ${exactEval.remediationAgent.dspRecommendations.join(" ; ")}`
      );
    }
    if (exactEval.remediationAgent.scoreRecommendations.length > 0) {
      console.log(
        `   ↳ Score fix: ${exactEval.remediationAgent.scoreRecommendations.join(" ; ")}`
      );
    }
  }
  if (lyriaEval && lyriaEval.compositeScore < GENRE_QA_MINIMUM_BAR) {
    console.log(
      `   ↳ Lyria (Listener=${lyriaEval.listenerAgent.overallScore}, Rubric=${lyriaEval.rubricAgent.calibratedAverage10}): ${lyriaEval.listenerAgent.acousticCritique}`
    );
    if (lyriaEval.remediationAgent.correctiveLyriaNote) {
      console.log(
        `   ↳ Lyria fix: ${lyriaEval.remediationAgent.correctiveLyriaNote}`
      );
    }
  }

  return {
    styleId: style.id,
    styleName: style.name,
    category: style.genreCategory,
    exactScoreRating,
    lyria3Rating,
    overallRating,
    passGate,
    exactVerdict,
    lyriaVerdict,
    dspCentroidHz,
    dspTailDecay,
    lastAuditedIso: new Date().toISOString(),
  };
}

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;

  async function next(): Promise<void> {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx]);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () =>
    next()
  );
  await Promise.all(workers);
  return results;
}

function writeSnapshotModule(snapshot: GenreBenchmarkSnapshot): void {
  const outPath = path.resolve(
    process.cwd(),
    "src/lib/genre-qa-benchmark-data.ts"
  );
  const content = `/**
 * Verified 17-Genre Authenticity Benchmark Registry
 *
 * Generated by scripts/run-genre-qa-benchmark.ts from real rendered audio
 * evaluated by the 4-Agent Listening & QA Jury (/api/audio/genre-qa).
 */

import type { GenreBenchmarkSnapshot } from "./genre-qa-types";

export const VERIFIED_GENRE_BENCHMARK_SNAPSHOT: GenreBenchmarkSnapshot = ${JSON.stringify(
    snapshot,
    null,
    2
  )};
`;
  fs.writeFileSync(outPath, content, "utf8");
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  const existingById = new Map<string, GenreBenchmarkEntry>(
    VERIFIED_GENRE_BENCHMARK_SNAPSHOT.entries.map((e) => [e.styleId, e])
  );

  const targets = opts.only
    ? ORCHESTRATION_STYLES.filter((s) => opts.only!.has(s.id))
    : ORCHESTRATION_STYLES;

  console.log(
    `\n=== 17-Genre Audio Listening & QA Jury Benchmark (${targets.length} genres, engine=${opts.engine}, concurrency=${opts.concurrency}) ===\n`
  );

  const updatedEntries = await runWithConcurrency(
    targets,
    opts.concurrency,
    (style) => evaluateGenre(style, opts, existingById.get(style.id))
  );

  for (const entry of updatedEntries) {
    existingById.set(entry.styleId, entry);
  }

  const mergedEntries: GenreBenchmarkEntry[] = ORCHESTRATION_STYLES.map((s) => {
    const entry = existingById.get(s.id);
    if (entry) return entry;
    return {
      styleId: s.id,
      styleName: s.name,
      category: s.genreCategory,
      exactScoreRating: null,
      lyria3Rating: null,
      overallRating: null,
      passGate: false,
      exactVerdict: "Awaiting 4-agent listening audition.",
      lyriaVerdict: "Awaiting 4-agent listening audition.",
      dspCentroidHz: null,
      dspTailDecay: null,
      lastAuditedIso: null,
    };
  });

  const exactScores = mergedEntries
    .map((e) => e.exactScoreRating)
    .filter((v): v is number => typeof v === "number");
  const lyriaScores = mergedEntries
    .map((e) => e.lyria3Rating)
    .filter((v): v is number => typeof v === "number");

  const passedCount = mergedEntries.filter((e) => e.passGate).length;
  const avgExact =
    exactScores.length > 0
      ? exactScores.reduce((a, b) => a + b, 0) / exactScores.length
      : 0;
  const avgLyria =
    lyriaScores.length > 0
      ? lyriaScores.reduce((a, b) => a + b, 0) / lyriaScores.length
      : 0;

  const snapshot: GenreBenchmarkSnapshot = {
    generatedAtIso: new Date().toISOString(),
    minimumBar: GENRE_QA_MINIMUM_BAR,
    passedCount,
    totalGenres: mergedEntries.length,
    entries: mergedEntries,
  };

  writeSnapshotModule(snapshot);

  console.log("\n=== Benchmark Summary ===");
  console.log(
    `Passing (>= ${GENRE_QA_MINIMUM_BAR.toFixed(1)}/10 both engines): ${passedCount}/${mergedEntries.length}`
  );
  console.log(`Average Exact Score Audio: ${avgExact.toFixed(2)}/10`);
  console.log(`Average Lyria 3 Orchestra: ${avgLyria.toFixed(2)}/10`);

  const failing = mergedEntries.filter((e) => !e.passGate);
  if (failing.length > 0) {
    console.log(
      `Needs tuning (${failing.length}): ${failing.map((f) => f.styleId).join(",")}`
    );
  }
}

main().catch((err) => {
  console.error("Benchmark failed:", err);
  process.exit(1);
});
