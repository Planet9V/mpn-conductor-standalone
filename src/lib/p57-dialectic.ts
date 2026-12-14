import type {
  CognitiveBiasProfile,
  DISCProfile,
  DarkTriadProfile,
  OCEANProfile,
} from "./psychometric-calculus";

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0.5;
  return Number(Math.max(0, Math.min(1, v)).toFixed(3));
}

export function deriveDefaultOceanFromDisc(disc: DISCProfile): OCEANProfile {
  const D = clamp01(disc.D);
  const I = clamp01(disc.I);
  const S = clamp01(disc.S);
  const C = clamp01(disc.C);
  return {
    O: clamp01(0.32 + I * 0.38 + (1 - S) * 0.22 + C * 0.08),
    C: clamp01(0.2 + C * 0.58 + S * 0.16 + D * 0.06),
    E: clamp01(0.15 + I * 0.56 + D * 0.29),
    A: clamp01(0.18 + S * 0.52 + I * 0.18 - D * 0.18 + 0.12),
    N: clamp01(0.22 + (1 - S) * 0.42 + D * 0.18 + C * 0.14),
  };
}

export function deriveDefaultDarkTriad(disc: DISCProfile): DarkTriadProfile {
  const D = clamp01(disc.D);
  const I = clamp01(disc.I);
  const S = clamp01(disc.S);
  const C = clamp01(disc.C);
  return {
    machiavellianism: clamp01(0.14 + D * 0.44 + C * 0.26 - S * 0.18),
    narcissism: clamp01(0.12 + D * 0.36 + I * 0.34 - S * 0.14),
    psychopathy: clamp01(0.08 + D * 0.42 + (1 - S) * 0.24 - C * 0.12),
  };
}

export function deriveDefaultBiases(disc: DISCProfile): CognitiveBiasProfile {
  const D = clamp01(disc.D);
  const I = clamp01(disc.I);
  const S = clamp01(disc.S);
  const C = clamp01(disc.C);
  return {
    authority: clamp01(0.2 + D * 0.55 + C * 0.15),
    scarcity: clamp01(0.18 + D * 0.35 + (1 - S) * 0.3),
    confirmation: clamp01(0.22 + C * 0.46 + D * 0.2),
    anchoring: clamp01(0.2 + S * 0.44 + C * 0.24),
    optimism: clamp01(0.16 + I * 0.56 + S * 0.12),
    sunkCost: clamp01(0.18 + C * 0.36 + S * 0.34),
    affectHeuristic: clamp01(0.2 + I * 0.42 + (1 - C) * 0.28),
  };
}

export function computeDarkTriadComposite(dt: DarkTriadProfile): number {
  return clamp01(
    dt.machiavellianism * 0.38 + dt.narcissism * 0.31 + dt.psychopathy * 0.31
  );
}

export function computeBiasSusceptibilityScore(
  biases: CognitiveBiasProfile
): number {
  const vals = [
    biases.authority,
    biases.scarcity,
    biases.confirmation,
    biases.anchoring,
    biases.optimism,
    biases.sunkCost,
    biases.affectHeuristic,
  ];
  const avg = vals.reduce((a, b) => a + clamp01(b), 0) / vals.length;
  const maxVal = Math.max(...vals.map(clamp01));
  return clamp01(avg * 0.65 + maxVal * 0.35);
}
