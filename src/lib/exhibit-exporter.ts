import type { GeneratedScore } from "./psychometric-calculus";
import { noteToStaffOffset } from "./notation-engraving";
import type { StitchedMasterChapter } from "./suite-audio";

export interface OfflineExhibitMovement {
  act: string;
  sceneNumber: string;
  title: string;
  setting?: string;
  score: GeneratedScore;
  startSec?: number;
  endSec?: number;
}

export interface OfflineExhibitInput {
  title: string;
  author: string;
  subtitle?: string;
  transitionLabel: string;
  continuityGamma: number;
  audioDataUrl?: string;
  chapters?: StitchedMasterChapter[];
  movements: OfflineExhibitMovement[];
}

function escapeHtml(text: string): string {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeJsonForScriptTag(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function renderScorePreviewSvg(score: GeneratedScore): string {
  const staves = score.staves.slice(0, 4);
  const bars = Math.min(8, score.barCount);
  const width = 820;
  const rowH = 54;
  const height = Math.max(90, staves.length * rowH + 28);
  const leftPad = 110;
  const barW = (width - leftPad - 20) / Math.max(1, bars);

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="${escapeHtml(
      score.title
    )}">`
  );
  parts.push(
    `<rect x="0" y="0" width="${width}" height="${height}" fill="#faf8f2" rx="6" />`
  );

  staves.forEach((stave, sIdx) => {
    const sy = 20 + sIdx * rowH;
    const lineGap = 6;
    const staffH = lineGap * 4;

    parts.push(
      `<text x="12" y="${sy + 12}" font-family="Georgia, serif" font-size="11" font-weight="600" fill="#1c1917">${escapeHtml(
        stave.actorName.slice(0, 14)
      )}</text>`
    );
    parts.push(
      `<text x="12" y="${sy + 24}" font-family="system-ui, sans-serif" font-size="9" fill="#78716c">${escapeHtml(
        stave.instrument.name.slice(0, 16)
      )}</text>`
    );

    for (let ln = 0; ln < 5; ln++) {
      const ly = sy + ln * lineGap;
      parts.push(
        `<line x1="${leftPad}" y1="${ly}" x2="${width - 20}" y2="${ly}" stroke="#a8a29e" stroke-width="0.8" />`
      );
    }

    for (let b = 0; b < bars; b++) {
      const bx = leftPad + b * barW;
      parts.push(
        `<line x1="${bx + barW}" y1="${sy}" x2="${bx + barW}" y2="${sy + staffH}" stroke="#57534e" stroke-width="0.9" />`
      );
      const measure = stave.measures[b];
      if (!measure) continue;
      for (const note of measure.notes) {
        const offset = noteToStaffOffset(
          note,
          stave.instrument.clef,
          stave.instrument.id
        );
        const nx =
          bx + 8 + (note.startBeat / Math.max(1, score.beatsPerMeasure)) * (barW - 16);
        const ny = sy + staffH - offset * (lineGap / 2);
        parts.push(
          `<ellipse cx="${nx.toFixed(1)}" cy="${ny.toFixed(
            1
          )}" rx="3.4" ry="2.4" fill="#1c1917" />`
        );
      }
    }
  });

  parts.push(`</svg>`);
  return parts.join("");
}

export function buildOfflineExhibitHtml(input: OfflineExhibitInput): string {
  const safeTitle = escapeHtml(input.title);
  const safeAuthor = escapeHtml(input.author);
  const safeSubtitle = escapeHtml(
    input.subtitle ?? "McKenney-Lacan Psychometric Archival Exhibit"
  );
  const safeTransition = escapeHtml(input.transitionLabel);

  const manifest = {
    title: input.title,
    author: input.author,
    subtitle: input.subtitle ?? "",
    transitionLabel: input.transitionLabel,
    continuityGamma: input.continuityGamma,
    chapters: input.chapters ?? [],
    movements: input.movements.map((mv, idx) => ({
      index: idx,
      act: mv.act,
      sceneNumber: mv.sceneNumber,
      title: mv.title,
      key: `${mv.score.keyRoot} ${mv.score.mode}`,
      tempo: mv.score.tempo,
      timeSignature: mv.score.timeSignature,
      startSec: mv.startSec ?? 0,
      endSec: mv.endSec ?? 0,
    })),
  };

  const audioSection = input.audioDataUrl
    ? `<section class="audio-panel">
        <div class="label">Master Performance Audio</div>
        <audio id="master-audio" controls preload="metadata" src="${escapeHtml(
          input.audioDataUrl
        )}"></audio>
      </section>`
    : "";

  const movementsHtml = input.movements
    .map((mv, idx) => {
      const timeRange =
        typeof mv.startSec === "number" && typeof mv.endSec === "number"
          ? `${mv.startSec.toFixed(1)}s – ${mv.endSec.toFixed(1)}s`
          : `${mv.score.barCount} bars`;
      return `<article class="movement" data-index="${idx}" data-start="${
        mv.startSec ?? 0
      }">
        <header class="movement-head">
          <div>
            <span class="badge">${escapeHtml(mv.act)} · ${escapeHtml(
        mv.sceneNumber
      )}</span>
            <h2>${escapeHtml(mv.title)}</h2>
            ${
              mv.setting
                ? `<p class="setting">${escapeHtml(mv.setting)}</p>`
                : ""
            }
          </div>
          <div class="meta">
            <span>${escapeHtml(mv.score.keyRoot)} ${escapeHtml(
        mv.score.mode
      )}</span>
            <span>${escapeHtml(mv.score.timeSignature)} · ♩=${
        mv.score.tempo
      }</span>
            <span>${escapeHtml(timeRange)}</span>
          </div>
        </header>
        <div class="score-wrap">${renderScorePreviewSvg(mv.score)}</div>
      </article>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${safeTitle} — Archival Exhibit</title>
<style>
  body { margin: 0; font-family: Georgia, "Times New Roman", serif; background: #141210; color: #f5f0e6; line-height: 1.5; }
  main { max-width: 980px; margin: 0 auto; padding: 36px 24px 64px; }
  header.hero { border-bottom: 1px solid #3c342b; padding-bottom: 20px; margin-bottom: 24px; }
  .eyebrow { font-family: system-ui, sans-serif; font-size: 11px; text-transform: uppercase; letter-spacing: 0.16em; color: #d4af37; }
  h1 { margin: 8px 0 4px; font-size: 32px; font-weight: 600; }
  .subtitle { color: #c7beb2; margin: 0 0 12px; font-style: italic; }
  .chips { display: flex; flex-wrap: wrap; gap: 10px; font-family: system-ui, sans-serif; font-size: 12px; color: #d6cfc4; }
  .audio-panel { background: #1e1b18; border: 1px solid #3c342b; border-radius: 8px; padding: 16px; margin-bottom: 28px; }
  .audio-panel .label { font-family: system-ui, sans-serif; font-size: 11px; text-transform: uppercase; letter-spacing: 0.12em; color: #d4af37; margin-bottom: 8px; }
  audio { width: 100%; }
  .movement { background: #1c1916; border: 1px solid #342e27; border-radius: 8px; padding: 18px; margin-bottom: 22px; }
  .movement-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 14px; }
  .movement-head h2 { margin: 4px 0; font-size: 20px; }
  .badge { font-family: system-ui, sans-serif; font-size: 11px; text-transform: uppercase; letter-spacing: 0.12em; color: #d4af37; }
  .setting { margin: 4px 0 0; font-size: 13px; color: #a8a29e; font-style: italic; }
  .meta { display: flex; flex-direction: column; align-items: flex-end; font-family: system-ui, sans-serif; font-size: 12px; color: #d6cfc4; gap: 2px; }
  .score-wrap { overflow-x: auto; border-radius: 6px; }
</style>
</head>
<body>
<main>
  <header class="hero">
    <div class="eyebrow">Musical Psychometric Notation · Offline Interactive Exhibit</div>
    <h1>${safeTitle}</h1>
    <p class="subtitle">${safeAuthor} — ${safeSubtitle}</p>
    <div class="chips">
      <span>Transition Policy: ${safeTransition}</span>
      <span>Continuity γ = ${input.continuityGamma.toFixed(2)}</span>
      <span>${input.movements.length} Movement(s)</span>
    </div>
  </header>
  ${audioSection}
  ${movementsHtml}
</main>
<script id="exhibit-manifest" type="application/json">${safeJsonForScriptTag(
    manifest
  )}</script>
<script>
  (function () {
    var audio = document.getElementById("master-audio");
    if (!audio) return;
    var cards = document.querySelectorAll(".movement[data-start]");
    cards.forEach(function (card) {
      card.addEventListener("click", function () {
        var t = parseFloat(card.getAttribute("data-start") || "0");
        if (!isNaN(t) && audio) {
          audio.currentTime = t;
          audio.play();
        }
      });
    });
  })();
</script>
</body>
</html>`;
}

export function downloadOfflineExhibitHtml(input: OfflineExhibitInput): void {
  const html = buildOfflineExhibitHtml(input);
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const slug =
    input.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "mpn-exhibit";
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slug}-archival-exhibit.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
