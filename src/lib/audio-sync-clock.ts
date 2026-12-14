import type { GeneratedScore } from "./psychometric-calculus";

export interface AudioEnergyBands {
  bass: number;
  mid: number;
  treble: number;
  rms: number;
  peak: number;
}

export interface CharacterNoteImpulse {
  attack: number;
  sustain: number;
  velocity: number;
  midi: number;
  activeNoteCount: number;
}

export interface AudibleClockResolution {
  audibleTimeSec: number;
  dacLocked: boolean;
  compensatedLatencyMs: number;
  effectiveSkewMs: number;
}

export function resolveAudiblePlaybackTimeSec(params: {
  ctx: AudioContext;
  playbackStartCtxTime: number;
  frameNowMs: number;
  durationSec: number;
  avOffsetMs?: number;
}): AudibleClockResolution {
  const { ctx, playbackStartCtxTime, frameNowMs, durationSec } = params;
  const avOffsetSec = (params.avOffsetMs ?? 0) / 1000;
  const baseLat = typeof ctx.baseLatency === "number" && Number.isFinite(ctx.baseLatency) ? ctx.baseLatency : 0;
  const outLat = typeof ctx.outputLatency === "number" && Number.isFinite(ctx.outputLatency) ? ctx.outputLatency : 0;
  const reportedLatencySec = Math.max(0, baseLat + outLat);

  let rawAudibleSec = 0;
  let dacLocked = false;
  let compensatedLatencyMs = reportedLatencySec * 1000;
  let effectiveSkewMs = 14;

  if (typeof ctx.getOutputTimestamp === "function") {
    try {
      const ts = ctx.getOutputTimestamp();
      if (
        ts &&
        typeof ts.contextTime === "number" &&
        ts.contextTime > 0 &&
        typeof ts.performanceTime === "number" &&
        ts.performanceTime > 0
      ) {
        const frameDeltaSec = Math.max(-0.04, Math.min(0.05, (frameNowMs - ts.performanceTime) / 1000));
        const audibleCtxTime = ts.contextTime + frameDeltaSec;
        rawAudibleSec = audibleCtxTime - playbackStartCtxTime + avOffsetSec;
        dacLocked = true;
        const measuredPipelineSec = Math.max(0, ctx.currentTime - ts.contextTime);
        compensatedLatencyMs = Math.max(reportedLatencySec, measuredPipelineSec) * 1000;
        effectiveSkewMs = Math.min(18, Math.abs(frameDeltaSec) * 500 + 6);
      }
    } catch {
      dacLocked = false;
    }
  }

  if (!dacLocked) {
    const audibleCtxTime = ctx.currentTime - reportedLatencySec;
    rawAudibleSec = audibleCtxTime - playbackStartCtxTime + avOffsetSec;
    compensatedLatencyMs = reportedLatencySec * 1000;
    effectiveSkewMs = Math.min(28, 12 + Math.min(16, reportedLatencySec * 150));
  }

  const safeDur = Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 0;
  const wrapped =
    safeDur > 0
      ? ((rawAudibleSec % safeDur) + safeDur) % safeDur
      : Math.max(0, rawAudibleSec);

  return {
    audibleTimeSec: wrapped,
    dacLocked,
    compensatedLatencyMs,
    effectiveSkewMs,
  };
}

export class FastAttackEnvelopeTracker {
  private prev: AudioEnergyBands = { bass: 0, mid: 0, treble: 0, rms: 0, peak: 0 };
  private lastMs = 0;

  reset(): void {
    this.prev = { bass: 0, mid: 0, treble: 0, rms: 0, peak: 0 };
    this.lastMs = 0;
  }

  update(
    raw: AudioEnergyBands,
    nowMs: number
  ): { bands: AudioEnergyBands; onsetFlux: number } {
    const dtMs = this.lastMs > 0 ? Math.max(1, Math.min(100, nowMs - this.lastMs)) : 16.67;
    this.lastMs = nowMs;

    // Sub-16ms attack (~4ms time constant -> reaches >96% on a single 16.6ms frame)
    const attackAlpha = 1 - Math.exp(-dtMs / 4.2);
    // Smooth musical release (~110ms time constant)
    const releaseAlpha = 1 - Math.exp(-dtMs / 110);

    const smooth = (prevVal: number, nextVal: number) => {
      const a = nextVal >= prevVal ? attackAlpha : releaseAlpha;
      return Math.max(0, Math.min(1, prevVal + (nextVal - prevVal) * a));
    };

    const next: AudioEnergyBands = {
      bass: smooth(this.prev.bass, raw.bass),
      mid: smooth(this.prev.mid, raw.mid),
      treble: smooth(this.prev.treble, raw.treble),
      rms: smooth(this.prev.rms, raw.rms),
      peak: smooth(this.prev.peak, raw.peak),
    };

    const posFlux =
      Math.max(0, raw.bass - this.prev.bass) * 0.45 +
      Math.max(0, raw.mid - this.prev.mid) * 0.35 +
      Math.max(0, raw.rms - this.prev.rms) * 0.25 +
      Math.max(0, raw.peak - this.prev.peak) * 0.2;

    this.prev = next;
    return {
      bands: next,
      onsetFlux: Math.max(0, Math.min(1, posFlux)),
    };
  }
}

export function computeActiveCharacterImpulses(
  score: GeneratedScore | null | undefined,
  timeSec: number
): Record<string, CharacterNoteImpulse> {
  const out: Record<string, CharacterNoteImpulse> = {};
  if (!score || !Array.isArray(score.staves) || score.tempo <= 0) return out;

  const secPerBeat = 60 / score.tempo;
  const beatsPerMeasure = Math.max(1, score.beatsPerMeasure || 4);
  const currentBeat = Math.max(0, timeSec / secPerBeat);

  for (const stave of score.staves) {
    let bestAttack = 0;
    let bestSustain = 0;
    let bestVelocity = 0;
    let activeMidi = 60;
    let activeCount = 0;

    for (const measure of stave.measures) {
      const measureStartBeat = measure.measureIndex * beatsPerMeasure;
      const measureEndBeat = measureStartBeat + beatsPerMeasure;
      if (currentBeat + 0.5 < measureStartBeat || currentBeat - 1.5 > measureEndBeat) {
        continue;
      }
      for (const note of measure.notes) {
        const noteStartBeat = measureStartBeat + note.startBeat;
        const noteDurBeats = Math.max(0.125, note.durationBeats);
        const noteEndBeat = noteStartBeat + noteDurBeats;
        if (currentBeat >= noteStartBeat - 0.02 && currentBeat <= noteEndBeat + 0.05) {
          const elapsedSec = Math.max(0, (currentBeat - noteStartBeat) * secPerBeat);
          const velNorm = Math.max(0.15, Math.min(1, (note.velocity || 80) / 112));
          const attack = Math.exp(-elapsedSec / 0.085) * velNorm;
          const progress = Math.max(0, Math.min(1, (currentBeat - noteStartBeat) / noteDurBeats));
          const sustain = (1 - progress * 0.45) * velNorm;
          activeCount += 1;
          if (attack > bestAttack) {
            bestAttack = attack;
            activeMidi = note.midi;
          }
          if (sustain > bestSustain) bestSustain = sustain;
          if (velNorm > bestVelocity) bestVelocity = velNorm;
        }
      }
    }

    out[stave.actorId] = {
      attack: Number(Math.max(0, Math.min(1, bestAttack)).toFixed(4)),
      sustain: Number(Math.max(0, Math.min(1, bestSustain)).toFixed(4)),
      velocity: Number(bestVelocity.toFixed(4)),
      midi: activeMidi,
      activeNoteCount: activeCount,
    };
  }

  return out;
}
