import type { CompiledMovementEntry } from "@/context/AppProviders";
import type {
  AudioEnergyBands,
  CharacterNoteImpulse,
} from "./audio-sync-clock";
import type {
  DialecticalInteraction,
  GeneratedScore,
  LacanianRegister,
} from "./psychometric-calculus";
import type { ObservatoryScopeKind } from "./studio-session-cache";

export type ObservatoryVisualMode = "diagnostic" | "cinema";

export interface ObservatoryLayerToggles {
  showTopology: boolean;
  showWaveform: boolean;
  showMathemeHud: boolean;
  showCinemaBackdrop: boolean;
}

export interface CinemaPresentationOptions {
  letterbox: boolean;
  showSubtitles: boolean;
  showOpeningTitle: boolean;
  emotionalIntensity: number;
}

export interface EmotionalCinemaPalette {
  register: "real" | "symbolic" | "imaginary";
  moodLabel: string;
  deepBg: string;
  midAtmosphere: string;
  primaryGlowRgb: [number, number, number];
  secondaryGlowRgb: [number, number, number];
  accentRibbonRgb: [number, number, number];
}

export interface PsychohistoricalAtlasPoint {
  sceneIndex: number;
  label: string;
  act: string;
  trauma: number;
  entropy: number;
  stability: number;
  lyapunov: number;
  dominantRegister: LacanianRegister;
}

export interface ObservatoryRenderInput {
  visualMode: ObservatoryVisualMode;
  cinemaOptions: CinemaPresentationOptions;
  scope: ObservatoryScopeKind;
  playTitle: string;
  playAuthor: string;
  scopeLabel: string;
  score: GeneratedScore;
  movements: CompiledMovementEntry[];
  actMovements: CompiledMovementEntry[];
  activeActorId: string;
  interactions: DialecticalInteraction[];
  currentTimeSec: number;
  totalDurationSec: number;
  isPlaying: boolean;
  freqData: Uint8Array | null;
  timeData: Uint8Array | null;
  syncFrame?: {
    bands: AudioEnergyBands;
    onsetFlux: number;
    characterImpulses: Record<string, CharacterNoteImpulse>;
    effectiveSkewMs: number;
    dacLocked: boolean;
  };
  layers: ObservatoryLayerToggles;
  backdropMedia: HTMLImageElement | HTMLVideoElement | null;
  backdropOpacity: number;
  hoverNormX: number | null;
}

const clamp = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, v));
const clamp01 = (v: number): number => clamp(v, 0, 1);

/**
 * Exact Thom Cusp Catastrophe potential V(x; alpha, beta) = 0.25*x^4 + 0.5*alpha*x^2 + beta*x.
 */
export function evaluateThomCuspPotential(
  x: number,
  alpha: number,
  beta: number
): number {
  return 0.25 * x * x * x * x + 0.5 * alpha * x * x + beta * x;
}

/**
 * Exact Thom Cusp bifurcation discriminant: 27*alpha^2 - 4*beta^3.
 */
export function computeThomDiscriminant(alpha: number, beta: number): number {
  return 27 * alpha * alpha - 4 * beta * beta * beta;
}

/**
 * Computes a parametric point on one of the 3 interlocking Borromean RSI rings
 * (ringIndex 0=Real, 1=Symbolic, 2=Imaginary). As stability drops toward 0,
 * rings decouple radially outward from the central knot.
 */
export function computeBorromeanRingPoint(
  ringIndex: number,
  theta: number,
  stability: number,
  trauma: number,
  phaseOffset = 0
): { x: number; y: number; z: number } {
  const s = clamp01(stability);
  const t = clamp01(trauma);
  const angle = (ringIndex * 2 * Math.PI) / 3;
  // Decoupling displacement grows smoothly as stability drops
  const separation = 0.26 + (1 - s) * 0.62;
  const cx = Math.cos(angle) * separation;
  const cy = Math.sin(angle) * separation;
  const rx = 0.68 + t * 0.08 * Math.sin(theta * 3 + phaseOffset);
  const ry = 0.52 + (1 - s) * 0.06;

  const lx = Math.cos(theta + phaseOffset) * rx;
  const ly = Math.sin(theta + phaseOffset) * ry;
  const lz = Math.sin(theta * 2 + angle) * 0.35;

  return {
    x: cx + lx,
    y: cy + ly,
    z: lz,
  };
}

/**
 * Extracts normalized frequency-band and RMS energy metrics from Web Audio Analyser buffers.
 */
export function extractAudioEnergyBands(
  freqData: Uint8Array | null,
  timeData: Uint8Array | null
): AudioEnergyBands {
  let bass = 0;
  let mid = 0;
  let treble = 0;

  if (freqData && freqData.length > 0) {
    const n = freqData.length;
    const bassEnd = Math.max(1, Math.floor(n * 0.16));
    const midEnd = Math.max(bassEnd + 1, Math.floor(n * 0.58));

    let bSum = 0;
    for (let i = 0; i < bassEnd; i++) bSum += freqData[i];
    bass = clamp01(bSum / (bassEnd * 255));

    let mSum = 0;
    for (let i = bassEnd; i < midEnd; i++) mSum += freqData[i];
    mid = clamp01(mSum / (Math.max(1, midEnd - bassEnd) * 255));

    let tSum = 0;
    for (let i = midEnd; i < n; i++) tSum += freqData[i];
    treble = clamp01(tSum / (Math.max(1, n - midEnd) * 255));
  }

  let rms = 0;
  let peak = 0;
  if (timeData && timeData.length > 0) {
    let sumSq = 0;
    for (let i = 0; i < timeData.length; i++) {
      const sample = (timeData[i] - 128) / 128;
      const abs = Math.abs(sample);
      if (abs > peak) peak = abs;
      sumSq += sample * sample;
    }
    rms = clamp01(Math.sqrt(sumSq / timeData.length) * 1.4);
    peak = clamp01(peak);
  } else {
    rms = clamp01((bass * 0.45 + mid * 0.4 + treble * 0.15) * 0.9);
    peak = Math.max(bass, mid, treble);
  }

  return { bass, mid, treble, rms, peak };
}

/**
 * Builds one bounded psychohistorical trajectory point per compiled movement.
 */
export function buildPsychohistoricalAtlasSeries(
  movements: CompiledMovementEntry[]
): PsychohistoricalAtlasPoint[] {
  return movements.map((mv, idx) => {
    const p = mv.continuity?.effectivePsychometrics ?? mv.score.psychometrics;
    return {
      sceneIndex: mv.sceneIndex ?? idx,
      label: `${mv.act}, ${mv.sceneNumber}`,
      act: mv.act,
      trauma: clamp01(p.trauma),
      entropy: clamp01(p.entropy),
      stability: clamp01(p.stability),
      lyapunov: Number((mv.continuity?.lyapunov ?? mv.score.lyapunovExponent ?? 0).toFixed(2)),
      dominantRegister: mv.score.dominantRegister,
    };
  });
}

/**
 * Maps Lacanian RSI register + clamped trauma/entropy/stability into a cohesive
 * theatrical cinema color palette for abstract emotional stage projection.
 */
export function deriveEmotionalCinemaPalette(
  register: LacanianRegister | string,
  trauma: number,
  entropy: number,
  stability: number
): EmotionalCinemaPalette {
  const t = clamp01(trauma);
  const e = clamp01(entropy);
  const s = clamp01(stability);
  const normReg = String(register || "Symbolic").toLowerCase();

  if (normReg === "real") {
    const r = Math.round(clamp(165 + t * 85, 0, 255));
    const g = Math.round(clamp(38 + (1 - t) * 44 + e * 18, 0, 255));
    const b = Math.round(clamp(46 + s * 36, 0, 255));
    return {
      register: "real",
      moodLabel: t >= 0.7 ? "Incandescent Rupture" : "Shadowed Dread",
      deepBg: "#0B0608",
      midAtmosphere: "#1B0C10",
      primaryGlowRgb: [r, g, b],
      secondaryGlowRgb: [Math.round(clamp(210 + t * 35, 0, 255)), 118, 72],
      accentRibbonRgb: [238, 178, 122],
    };
  }

  if (normReg === "imaginary") {
    const r = Math.round(clamp(198 + (1 - t) * 38, 0, 255));
    const g = Math.round(clamp(152 + s * 54, 0, 255));
    const b = Math.round(clamp(92 + e * 48, 0, 255));
    return {
      register: "imaginary",
      moodLabel: t >= 0.72 ? "Fractured Mirage" : "Luminous Reverie",
      deepBg: "#0C0A08",
      midAtmosphere: "#1C1610",
      primaryGlowRgb: [r, g, b],
      secondaryGlowRgb: [224, 192, 134],
      accentRibbonRgb: [248, 226, 178],
    };
  }

  // Symbolic
  const r = Math.round(clamp(48 + t * 44, 0, 255));
  const g = Math.round(clamp(96 + s * 58, 0, 255));
  const b = Math.round(clamp(168 + s * 68, 0, 255));
  return {
    register: "symbolic",
    moodLabel: t >= 0.72 ? "Sovereign Reckoning" : "Architectural Stillness",
    deepBg: "#070B12",
    midAtmosphere: "#0F1726",
    primaryGlowRgb: [r, g, b],
    secondaryGlowRgb: [148, 184, 232],
    accentRibbonRgb: [212, 186, 128],
  };
}

function rgba(rgb: [number, number, number], a: number): string {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${clamp01(a).toFixed(3)})`;
}

/**
 * Renders either the Technical Diagnostic Observatory or the Abstract Emotional
 * Cinematic Theater canvas synchronized to live Web Audio telemetry.
 */
export function renderObservatoryFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  input: ObservatoryRenderInput
): void {
  const {
    visualMode,
    cinemaOptions,
    score,
    currentTimeSec,
    totalDurationSec,
    layers,
    backdropMedia,
    backdropOpacity,
  } = input;

  const bands =
    input.syncFrame?.bands ??
    extractAudioEnergyBands(input.freqData, input.timeData);
  const onsetFlux = input.syncFrame?.onsetFlux ?? 0;
  const impulses = input.syncFrame?.characterImpulses ?? {};

  const psych = score.psychometrics;
  const palette = deriveEmotionalCinemaPalette(
    score.dominantRegister,
    psych.trauma,
    psych.entropy,
    psych.stability
  );

  const cx = width * 0.5;
  const cy = height * 0.5;
  const minDim = Math.min(width, height);
  const intensity = clamp(cinemaOptions.emotionalIntensity ?? 0.9, 0.25, 1.35);

  // 1. Base Background
  ctx.save();
  ctx.fillStyle = visualMode === "cinema" ? palette.deepBg : "#111010";
  ctx.fillRect(0, 0, width, height);

  // Atmospheric radial bloom
  const bgGrad = ctx.createRadialGradient(
    cx,
    cy,
    minDim * 0.04,
    cx,
    cy,
    Math.max(width, height) * 0.7
  );
  bgGrad.addColorStop(
    0,
    rgba(palette.primaryGlowRgb, (0.22 + bands.bass * 0.32 + onsetFlux * 0.18) * intensity)
  );
  bgGrad.addColorStop(0.55, rgba(palette.secondaryGlowRgb, 0.08 + bands.mid * 0.12));
  bgGrad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Optional Cloud Keyframe / Cinema Video Backdrop
  if (layers.showCinemaBackdrop && backdropMedia) {
    const mediaW =
      backdropMedia instanceof HTMLVideoElement
        ? backdropMedia.videoWidth
        : backdropMedia.naturalWidth;
    const mediaH =
      backdropMedia instanceof HTMLVideoElement
        ? backdropMedia.videoHeight
        : backdropMedia.naturalHeight;
    if (mediaW > 0 && mediaH > 0) {
      const scale = Math.max(width / mediaW, height / mediaH);
      const dw = mediaW * scale;
      const dh = mediaH * scale;
      ctx.save();
      ctx.globalAlpha = clamp01(backdropOpacity);
      ctx.drawImage(backdropMedia, (width - dw) / 2, (height - dh) / 2, dw, dh);
      ctx.restore();
    }
  }

  const phase = currentTimeSec * (0.45 + psych.entropy * 0.65);

  if (visualMode === "cinema") {
    // --- ABSTRACT EMOTIONAL THEATER RENDERER (Zero Technical HUD) ---

    // Character emotional aura orbs reacting directly to note impulses
    const staves = score.staves.slice(0, 6);
    staves.forEach((stave, idx) => {
      const imp = impulses[stave.actorId] ?? { attack: 0, sustain: 0, midi: 60 };
      const angle = (idx / Math.max(1, staves.length)) * Math.PI * 2 + phase * 0.25;
      const orbit = minDim * (0.22 + (1 - psych.stability) * 0.1);
      const ox = cx + Math.cos(angle) * orbit;
      const oy = cy + Math.sin(angle) * orbit * 0.62;
      const r = minDim * (0.1 + imp.sustain * 0.12 + imp.attack * 0.08) * intensity;

      const orbColor =
        idx % 3 === 0
          ? palette.primaryGlowRgb
          : idx % 3 === 1
          ? palette.secondaryGlowRgb
          : palette.accentRibbonRgb;

      const orbGrad = ctx.createRadialGradient(ox, oy, 2, ox, oy, r);
      orbGrad.addColorStop(0, rgba(orbColor, 0.48 + imp.attack * 0.35));
      orbGrad.addColorStop(0.5, rgba(orbColor, 0.16 + imp.sustain * 0.18));
      orbGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Flowing organic Borromean light ribbons
    const ribbonCount = 3;
    for (let rIdx = 0; rIdx < ribbonCount; rIdx++) {
      ctx.beginPath();
      const steps = 120;
      for (let i = 0; i <= steps; i++) {
        const theta = (i / steps) * Math.PI * 2;
        const pt = computeBorromeanRingPoint(
          rIdx,
          theta,
          psych.stability,
          psych.trauma + bands.rms * 0.25,
          phase * (rIdx === 1 ? -0.6 : 0.7)
        );
        const px = cx + pt.x * minDim * 0.34;
        const py = cy + pt.y * minDim * 0.3;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      const rgb =
        rIdx === 0
          ? palette.primaryGlowRgb
          : rIdx === 1
          ? palette.secondaryGlowRgb
          : palette.accentRibbonRgb;
      ctx.strokeStyle = rgba(rgb, 0.42 + bands.mid * 0.4 + onsetFlux * 0.2);
      ctx.lineWidth = 2.2 + bands.bass * 4.5;
      ctx.stroke();
    }

    // Soft acoustic silk wave across horizon
    ctx.beginPath();
    const wavePts = 96;
    for (let i = 0; i <= wavePts; i++) {
      const u = i / wavePts;
      const x = u * width;
      const sample =
        input.timeData && input.timeData.length > 0
          ? (input.timeData[Math.floor(u * (input.timeData.length - 1))] - 128) / 128
          : Math.sin(u * Math.PI * 6 + phase * 2) * (0.15 + bands.rms * 0.5);
      const env = Math.sin(u * Math.PI);
      const y = cy + sample * height * 0.22 * env * intensity;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = rgba(palette.accentRibbonRgb, 0.35 + bands.treble * 0.45);
    ctx.lineWidth = 1.6 + bands.rms * 2.5;
    ctx.stroke();

    // Optional Cinema Letterbox Bars (2.39:1 feel)
    if (cinemaOptions.letterbox) {
      const barH = Math.round(height * 0.085);
      ctx.fillStyle = "#040404";
      ctx.fillRect(0, 0, width, barH);
      ctx.fillRect(0, height - barH, width, barH);
    }

    // Optional Opening Title Card (first 4.5s)
    if (cinemaOptions.showOpeningTitle && currentTimeSec < 4.5) {
      const fade =
        currentTimeSec < 1
          ? currentTimeSec
          : currentTimeSec > 3.2
          ? clamp01((4.5 - currentTimeSec) / 1.3)
          : 1;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.textAlign = "center";
      ctx.fillStyle = "#FBF9F5";
      ctx.font = `600 ${Math.round(minDim * 0.052)}px Georgia, serif`;
      ctx.fillText(input.playTitle, cx, cy - minDim * 0.02);
      ctx.fillStyle = "rgba(212, 180, 117, 0.9)";
      ctx.font = `400 ${Math.round(minDim * 0.024)}px Georgia, serif`;
      ctx.fillText(input.scopeLabel || palette.moodLabel, cx, cy + minDim * 0.032);
      ctx.restore();
    }

    // Optional Poetic Subtitles
    if (cinemaOptions.showSubtitles && totalDurationSec > 0) {
      const barRatio = clamp01(currentTimeSec / Math.max(0.1, totalDurationSec));
      const barIdx = Math.min(
        score.barCount - 1,
        Math.floor(barRatio * score.barCount)
      );
      const activeLine = score.staves
        .map((st) => st.measures[barIdx]?.lyricPhrase)
        .find((txt) => Boolean(txt && txt.trim()));
      if (activeLine) {
        ctx.save();
        ctx.textAlign = "center";
        ctx.font = `italic 500 ${Math.round(minDim * 0.032)}px Georgia, serif`;
        ctx.fillStyle = "rgba(251, 249, 245, 0.92)";
        ctx.fillText(activeLine.slice(0, 92), cx, height - Math.round(height * 0.13));
        ctx.restore();
      }
    }
  } else {
    // --- TECHNICAL DIAGNOSTIC OBSERVATORY RENDERER ---

    // Subtle coordinate grid
    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.lineWidth = 1;
    const step = Math.max(40, Math.round(minDim / 10));
    for (let x = step; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = step; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Borromean RSI Topology Rings
    if (layers.showTopology) {
      const ringColors = ["#C85A66", "#60A5FA", "#D4B475"];
      const ringLabels = ["REAL", "SYMBOLIC", "IMAGINARY"];
      for (let rIdx = 0; rIdx < 3; rIdx++) {
        ctx.beginPath();
        for (let i = 0; i <= 96; i++) {
          const theta = (i / 96) * Math.PI * 2;
          const pt = computeBorromeanRingPoint(
            rIdx,
            theta,
            psych.stability,
            psych.trauma,
            phase * (rIdx === 1 ? -0.5 : 0.6)
          );
          const px = cx + pt.x * minDim * 0.28;
          const py = cy + pt.y * minDim * 0.26;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.strokeStyle = ringColors[rIdx];
        ctx.lineWidth = 2 + bands.mid * 2.5;
        ctx.stroke();

        const labelPt = computeBorromeanRingPoint(rIdx, 0, psych.stability, psych.trauma, 0);
        ctx.fillStyle = ringColors[rIdx];
        ctx.font = "600 10px monospace";
        ctx.fillText(
          ringLabels[rIdx],
          cx + labelPt.x * minDim * 0.31,
          cy + labelPt.y * minDim * 0.31
        );
      }

      // Thom Cusp Potential Profile along bottom-left inset
      const insetX = 24;
      const insetY = height - 92;
      const insetW = 190;
      const insetH = 68;
      ctx.fillStyle = "rgba(18, 17, 16, 0.72)";
      ctx.fillRect(insetX, insetY, insetW, insetH);
      ctx.strokeStyle = "rgba(212, 180, 117, 0.35)";
      ctx.strokeRect(insetX, insetY, insetW, insetH);
      ctx.beginPath();
      const alpha = (1 - psych.trauma) * 1.2 - 0.5;
      const beta = psych.trauma * 1.4 - 0.3;
      for (let i = 0; i <= 40; i++) {
        const xVal = -1.6 + (i / 40) * 3.2;
        const vVal = clamp(evaluateThomCuspPotential(xVal, alpha, beta), -2, 3);
        const px = insetX + 8 + (i / 40) * (insetW - 16);
        const py = insetY + insetH - 12 - ((vVal + 2) / 5) * (insetH - 22);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = "#D4B475";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Live Audio Waveform & Spectrum
    if (layers.showWaveform) {
      const waveY = height * 0.82;
      ctx.beginPath();
      const count = 80;
      for (let i = 0; i <= count; i++) {
        const u = i / count;
        const x = 230 + u * (width - 260);
        const sample =
          input.timeData && input.timeData.length > 0
            ? (input.timeData[Math.floor(u * (input.timeData.length - 1))] - 128) / 128
            : Math.sin(u * Math.PI * 8 + phase * 3) * bands.rms * 0.6;
        const y = waveY + sample * 42;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(232, 165, 173, 0.85)";
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    // Technical Matheme & Telemetry HUD
    if (layers.showMathemeHud) {
      ctx.fillStyle = "rgba(251, 249, 245, 0.92)";
      ctx.font = "600 13px Georgia, serif";
      ctx.fillText(`${input.playTitle} — ${input.scopeLabel}`, 24, 30);

      ctx.fillStyle = "rgba(212, 180, 117, 0.88)";
      ctx.font = "500 11px monospace";
      ctx.fillText(
        `RSI(${psych.rsi.real.toFixed(2)}, ${psych.rsi.symbolic.toFixed(2)}, ${psych.rsi.imaginary.toFixed(2)}) · τ=${psych.trauma.toFixed(2)} · H=${psych.entropy.toFixed(2)} · λ=${score.lyapunovExponent.toFixed(2)} · ${score.keyRoot} ${score.mode} @ ${score.tempo} BPM`,
        24,
        50
      );
    }
  }

  ctx.restore();
}
