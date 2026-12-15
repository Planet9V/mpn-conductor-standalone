import type { CinemaDirectorConfig } from "./cinema-director-types";

export interface CinemaSubtitleCue {
  speaker: string;
  text: string;
  startSec: number;
  endSec: number;
}

export interface CinemaFilmMeta {
  playTitle: string;
  author: string;
  sceneLabel: string;
  venueLabel: string;
  presetName?: string;
  castNames?: string[];
  currentTimeSec: number;
  durationSec: number;
  activeCue: CinemaSubtitleCue | null;
  isPlaying: boolean;
}

export function resolveActiveSubtitleCue(
  cues: CinemaSubtitleCue[],
  currentTimeSec: number
): CinemaSubtitleCue | null {
  if (!cues.length) return null;
  for (let i = 0; i < cues.length; i++) {
    const cue = cues[i];
    if (currentTimeSec >= cue.startSec && currentTimeSec <= cue.endSec) {
      return cue;
    }
  }
  return null;
}

export function computeOpeningTitleOpacity(
  currentTimeSec: number,
  durationSec: number,
  enabled: boolean
): number {
  if (!enabled || durationSec < 4) return 0;
  if (currentTimeSec < 0 || currentTimeSec > 4.2) return 0;
  if (currentTimeSec < 0.7) return currentTimeSec / 0.7;
  if (currentTimeSec > 3.1) return Math.max(0, (4.2 - currentTimeSec) / 1.1);
  return 1;
}

export function computeClosingCreditsOpacity(
  currentTimeSec: number,
  durationSec: number,
  enabled: boolean
): number {
  if (!enabled || durationSec < 8) return 0;
  const remaining = durationSec - currentTimeSec;
  if (remaining > 3.8 || remaining < -0.5) return 0;
  if (remaining > 2.8) return Math.max(0, (3.8 - remaining) / 1.0);
  return 1;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const test = `${current} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length >= maxLines - 1) {
        const rest = words.slice(i + 1).join(" ");
        if (rest) {
          let tail = `${current} ${rest}`;
          while (tail.length > 4 && ctx.measureText(`${tail}…`).width > maxWidth) {
            tail = tail.slice(0, -1);
          }
          current = ctx.measureText(`${current} ${rest}`).width <= maxWidth ? `${current} ${rest}` : `${tail}…`;
        }
        break;
      }
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

export function drawCinemaFramingOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: CinemaDirectorConfig,
  meta: CinemaFilmMeta
): void {
  const scale = height / 1080;
  const letterboxBarH = config.letterbox ? Math.round(height * 0.118) : 0;

  if (letterboxBarH > 0) {
    ctx.fillStyle = "#040507";
    ctx.fillRect(0, 0, width, letterboxBarH);
    ctx.fillRect(0, height - letterboxBarH, width, letterboxBarH);

    ctx.fillStyle = "rgba(212, 180, 131, 0.14)";
    ctx.fillRect(0, letterboxBarH - 1, width, 1);
    ctx.fillRect(0, height - letterboxBarH, width, 1);
  }

  const openAlpha = meta.isPlaying
    ? computeOpeningTitleOpacity(
        meta.currentTimeSec,
        meta.durationSec,
        config.showOpeningTitle
      )
    : 0;

  if (openAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = openAlpha;

    const scrim = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      height * 0.04,
      width * 0.5,
      height * 0.5,
      width * 0.44
    );
    scrim.addColorStop(0, "rgba(6, 7, 11, 0.72)");
    scrim.addColorStop(1, "rgba(6, 7, 11, 0)");
    ctx.fillStyle = scrim;
    ctx.fillRect(0, letterboxBarH, width, height - letterboxBarH * 2);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.font = `600 ${Math.round(16 * scale)}px "Inter", system-ui, sans-serif`;
    ctx.fillStyle = "rgba(226, 198, 148, 0.88)";
    const overline = `${meta.venueLabel.toUpperCase()}  ·  CONCERT FILM`;
    ctx.fillText(overline, width * 0.5, height * 0.42);

    ctx.font = `600 ${Math.round(54 * scale)}px Georgia, "Times New Roman", serif`;
    ctx.fillStyle = "#f8f5ef";
    ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
    ctx.shadowBlur = Math.round(24 * scale);
    ctx.fillText(meta.playTitle.slice(0, 64), width * 0.5, height * 0.5);

    ctx.shadowBlur = Math.round(10 * scale);
    ctx.font = `italic 400 ${Math.round(24 * scale)}px Georgia, "Times New Roman", serif`;
    ctx.fillStyle = "rgba(235, 226, 210, 0.9)";
    const sub = meta.author ? `${meta.author} — ${meta.sceneLabel}` : meta.sceneLabel;
    ctx.fillText(sub.slice(0, 88), width * 0.5, height * 0.575);

    ctx.restore();
  }

  const closeAlpha = meta.isPlaying
    ? computeClosingCreditsOpacity(
        meta.currentTimeSec,
        meta.durationSec,
        config.showClosingCredits
      )
    : 0;

  if (closeAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = closeAlpha;
    ctx.fillStyle = `rgba(5, 6, 9, ${0.82 * closeAlpha})`;
    ctx.fillRect(0, letterboxBarH, width, height - letterboxBarH * 2);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.font = `600 ${Math.round(15 * scale)}px "Inter", system-ui, sans-serif`;
    ctx.fillStyle = "rgba(218, 186, 134, 0.85)";
    ctx.fillText("FIN  ·  ARCHIVAL PERFORMANCE RECORDING", width * 0.5, height * 0.36);

    ctx.font = `600 ${Math.round(40 * scale)}px Georgia, "Times New Roman", serif`;
    ctx.fillStyle = "#f8f5ef";
    ctx.fillText(meta.playTitle.slice(0, 64), width * 0.5, height * 0.44);

    if (meta.author) {
      ctx.font = `400 ${Math.round(21 * scale)}px Georgia, "Times New Roman", serif`;
      ctx.fillStyle = "rgba(230, 224, 214, 0.88)";
      ctx.fillText(`Written by ${meta.author}`, width * 0.5, height * 0.505);
    }

    if (meta.castNames && meta.castNames.length > 0) {
      ctx.font = `500 ${Math.round(17 * scale)}px "Inter", system-ui, sans-serif`;
      ctx.fillStyle = "rgba(205, 212, 224, 0.82)";
      ctx.fillText(
        `Ensemble: ${meta.castNames.slice(0, 6).join("  ·  ")}`,
        width * 0.5,
        height * 0.575
      );
    }

    ctx.font = `400 ${Math.round(15 * scale)}px "Inter", system-ui, sans-serif`;
    ctx.fillStyle = "rgba(180, 190, 204, 0.72)";
    ctx.fillText(
      `Staged in ${meta.venueLabel}${meta.presetName ? `  ·  ${meta.presetName}` : ""}`,
      width * 0.5,
      height * 0.635
    );

    ctx.restore();
  }

  if (
    config.showSubtitles &&
    meta.activeCue &&
    meta.activeCue.text.trim() &&
    openAlpha < 0.35 &&
    closeAlpha < 0.35
  ) {
    ctx.save();
    const isSerif = config.subtitleStyle === "classic_serif";
    const fontSize = Math.round((isSerif ? 31 : 28) * scale);
    const speakerFontSize = Math.round(16 * scale);
    const lineH = Math.round(fontSize * 1.34);

    ctx.font = isSerif
      ? `500 ${fontSize}px Georgia, "Times New Roman", serif`
      : `500 ${fontSize}px "Inter", system-ui, sans-serif`;

    const maxTextW = Math.round(width * 0.72);
    const lines = wrapTextLines(ctx, meta.activeCue.text, maxTextW, 2);

    const safeBottomY = height - letterboxBarH - Math.round(44 * scale);
    const blockH = lines.length * lineH + Math.round(34 * scale);
    const blockTop = safeBottomY - blockH;

    const subGrad = ctx.createLinearGradient(0, blockTop - Math.round(28 * scale), 0, height - letterboxBarH);
    subGrad.addColorStop(0, "rgba(4, 5, 8, 0)");
    subGrad.addColorStop(0.45, "rgba(4, 5, 8, 0.58)");
    subGrad.addColorStop(1, "rgba(4, 5, 8, 0.78)");
    ctx.fillStyle = subGrad;
    ctx.fillRect(0, blockTop - Math.round(28 * scale), width, height - letterboxBarH - (blockTop - Math.round(28 * scale)));

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.shadowColor = "rgba(0, 0, 0, 0.92)";
    ctx.shadowBlur = Math.round(12 * scale);

    if (meta.activeCue.speaker) {
      ctx.font = `600 ${speakerFontSize}px "Inter", system-ui, sans-serif`;
      ctx.fillStyle = "#e3c189";
      ctx.fillText(meta.activeCue.speaker.toUpperCase(), width * 0.5, blockTop);
    }

    ctx.font = isSerif
      ? `500 ${fontSize}px Georgia, "Times New Roman", serif`
      : `500 ${fontSize}px "Inter", system-ui, sans-serif`;
    ctx.fillStyle = "#f9f7f2";

    lines.forEach((line, idx) => {
      ctx.fillText(
        line,
        width * 0.5,
        blockTop + Math.round(26 * scale) + idx * lineH
      );
    });

    ctx.restore();
  }
}

export function compositeCinemaExportFrame(
  exportCtx: CanvasRenderingContext2D,
  webglCanvas: HTMLCanvasElement,
  width: number,
  height: number,
  config: CinemaDirectorConfig,
  meta: CinemaFilmMeta
): void {
  exportCtx.fillStyle = "#040507";
  exportCtx.fillRect(0, 0, width, height);

  const srcW = webglCanvas.width || width;
  const srcH = webglCanvas.height || height;
  const srcAspect = srcW / srcH;
  const dstAspect = width / height;

  let drawW = width;
  let drawH = height;
  let dx = 0;
  let dy = 0;
  if (srcAspect > dstAspect) {
    drawH = height;
    drawW = height * srcAspect;
    dx = (width - drawW) * 0.5;
  } else {
    drawW = width;
    drawH = width / srcAspect;
    dy = (height - drawH) * 0.5;
  }

  exportCtx.drawImage(webglCanvas, dx, dy, drawW, drawH);
  drawCinemaFramingOverlay(exportCtx, width, height, config, meta);
}
