import type {
  ActorPsychometricDossier,
  ChordEvent,
  EngravingTier,
  MeasureCalculus,
} from "./psychometric-calculus";

export interface PsychometricTooltipItem {
  symbol: string;
  label: string;
  detail: string;
  accent?: "crimson" | "gold" | "navy" | "neutral";
}

export interface PsychometricTooltipData {
  category: string;
  title: string;
  subtitle?: string;
  items: PsychometricTooltipItem[];
  footer?: string;
}

const DARK_TRIAD_GLOSS: Record<string, { label: string; detail: string }> = {
  Mach: {
    label: "Machiavellianism (Chromatic Enclosure)",
    detail:
      "Strategic manipulation expressed through semitone chromatic enclosures, tightened dynamic control, and covert harmonic grit.",
  },
  Narc: {
    label: "Narcissism (Registral Dominance)",
    detail:
      "Grandiose self-projection mapped to elevated tessitura, octave doubling lifts, and forward soloistic presence.",
  },
  Psyc: {
    label: "Psychopathy (Tritone Fracture)",
    detail:
      "Affective detachment and predatory impulsivity encoded as sharp staccato detachments, flattened vibrato, and tritone leaps.",
  },
};

const NEO_RIEMANNIAN_GLOSS: Record<
  string,
  { label: string; detail: string; accent: "crimson" | "gold" | "navy" | "neutral" }
> = {
  I: {
    label: "Identity / Tonic Anchor (I)",
    detail:
      "Harmonic stasis holding the current triadic center without parsimonious voice-leading displacement.",
    accent: "neutral",
  },
  P: {
    label: "Parallel Exchange (P)",
    detail:
      "Shifts the triadic third by one semitone (Major ↔ Minor), signifying immediate affective shadow within the same root.",
    accent: "navy",
  },
  L: {
    label: "Leading-Tone Exchange (L)",
    detail:
      "Moves the root of a major triad down a semitone (or fifth of minor up a semitone), evoking poignant chromatic longing.",
    accent: "gold",
  },
  R: {
    label: "Relative Exchange (R)",
    detail:
      "Shifts the fifth of a major triad up a whole tone (or root of minor down a whole tone), pivoting smoothly between relative keys.",
    accent: "navy",
  },
  PL: {
    label: "Parallel–Leading-Tone Compound (PL)",
    detail:
      "Chromatic mediant transposition down a major third, heightening dramatic tension across Lacanian registers.",
    accent: "gold",
  },
  PR: {
    label: "Parallel–Relative Compound (PR)",
    detail:
      "Minor-third Tonnetz shift introducing restless harmonic instability and psychological ambivalence.",
    accent: "gold",
  },
  LR: {
    label: "Leading-Tone–Relative Compound (LR)",
    detail:
      "Dominant-axis Tonnetz rotation driving forward rhetorical momentum across the phrase.",
    accent: "navy",
  },
  PLP: {
    label: "Hexatonic Pole Fracture (PLP)",
    detail:
      "Maximum uncanny Tonnetz displacement with zero common tones (e.g., C major ↔ Ab minor), triggered by high-trauma Real eruptions.",
    accent: "crimson",
  },
  SLIDE: {
    label: "Slide Transformation (SLIDE)",
    detail:
      "Preserves the triadic third while shifting root and fifth by semitone, creating an eerie spectral perspective shift.",
    accent: "crimson",
  },
};

export function buildDiscourseTooltip(
  dossier: ActorPsychometricDossier,
  actorName: string
): PsychometricTooltipData {
  const items: PsychometricTooltipItem[] = [
    {
      symbol: dossier.discourseSpec.matheme,
      label: `${dossier.discourse} Discourse — ${dossier.discourseSpec.agent}`,
      detail: dossier.discourseSpec.musicalLaw,
      accent: "crimson",
    },
    {
      symbol: `κ=${dossier.discourseSpec.code}`,
      label: "Rhetorical Position",
      detail: `Truth/Product polarity governing phrase contour, cadential authority, and rhythmic agency for ${actorName}.`,
      accent: "gold",
    },
  ];

  if (dossier.dominantDarkTriad) {
    const dtInfo = DARK_TRIAD_GLOSS[dossier.dominantDarkTriad] ?? {
      label: `Dark Triad (${dossier.dominantDarkTriad})`,
      detail: "Elevated Dark Triad composite injecting chromatic tension and harmonic grit.",
    };
    items.push({
      symbol: `DT:${dossier.dominantDarkTriad}`,
      label: dtInfo.label,
      detail: `${dtInfo.detail} (Composite DT = ${dossier.darkTriadComposite.toFixed(2)})`,
      accent: "crimson",
    });
  }

  if (dossier.dominantBias) {
    items.push({
      symbol: dossier.dominantBias.glyph,
      label: `Dominant Cognitive Bias: ${dossier.dominantBias.name}`,
      detail: `Active heuristic weight ${dossier.dominantBias.score.toFixed(2)} shaping motif persistence and cadential phrasing.`,
      accent: "navy",
    });
  }

  return {
    category: "Lacanian Discourse Matheme",
    title: `${actorName} — ${dossier.discourse} Discourse`,
    subtitle: dossier.discourseSpec.code,
    items,
    footer: "Click the psychometric slider icon to adjust Discourse, OCEAN, or Dark Triad weights.",
  };
}

export function buildDiscGruTooltip(
  dossier: ActorPsychometricDossier,
  actorName: string
): PsychometricTooltipData {
  const discSummary = `D${dossier.disc.D.toFixed(1)} I${dossier.disc.I.toFixed(1)} S${dossier.disc.S.toFixed(1)} C${dossier.disc.C.toFixed(1)}`;
  const items: PsychometricTooltipItem[] = [
    {
      symbol: discSummary,
      label: "DISC Behavioral Vector",
      detail:
        "Dominance (velocity/register), Influence (ornamentation), Steadiness (legato sustain), and Compliance (metric quantization).",
      accent: "navy",
    },
    {
      symbol: `r${dossier.gruResetGate.toFixed(2)}`,
      label: "CB5T GRU Reset Gate (rᵢ)",
      detail: `Derived from Openness (${dossier.ocean.O.toFixed(2)}) and Neuroticism (${dossier.ocean.N.toFixed(2)}); governs how readily prior melodic memory is discarded under shock.`,
      accent: "gold",
    },
    {
      symbol: `z${dossier.gruUpdateGate.toFixed(2)}`,
      label: "CB5T GRU Update Gate (zᵢ)",
      detail: `Derived from Conscientiousness (${dossier.ocean.C.toFixed(2)}) and Stability; regulates motif persistence versus structural mutation.`,
      accent: "gold",
    },
  ];

  return {
    category: "CB5T Psychometric & GRU Telemetry",
    title: `${actorName} — Behavioral & Memory Gates`,
    subtitle: `DT ${dossier.darkTriadComposite.toFixed(2)}`,
    items,
    footer: "GRU gates modulate bar-to-bar melodic memory and articulation stability.",
  };
}

export function buildMeasureCalculusTooltip(args: {
  calc: MeasureCalculus;
  actorName: string;
  measureNumber: number;
  chordSymbol: string;
  engravingTier: EngravingTier;
  canInspect: boolean;
}): PsychometricTooltipData {
  const { calc, actorName, measureNumber, chordSymbol, engravingTier, canInspect } =
    args;

  const discourseCode = calc.discourse[0] ?? "H";
  const registerCode = calc.dominantRegister[0] ?? "R";
  const pairSymbol = `${discourseCode}·${registerCode}`;

  const items: PsychometricTooltipItem[] = [
    {
      symbol: pairSymbol,
      label: `${calc.discourse} Discourse · ${calc.dominantRegister} Register`,
      detail: `Matheme ${calc.matheme} operating under the Lacanian ${calc.dominantRegister} register over chord ${chordSymbol}.`,
      accent: calc.dominantRegister === "Real" ? "crimson" : "navy",
    },
    {
      symbol: `τ${calc.localTrauma.toFixed(2)}`,
      label: `Local Trauma & Entropy (H=${calc.localEntropy.toFixed(2)})`,
      detail: `Instantaneous dramatic trauma index driving dissonance ratio (${Math.round(calc.realizedAudit.dissonanceRatio * 100)}%) and Lyapunov exponent λ=${calc.localLyapunov.toFixed(2)}.`,
      accent: calc.localTrauma >= 0.7 ? "crimson" : "neutral",
    },
    {
      symbol: `J${calc.borromeanJ >= 0 ? "+" : ""}${calc.borromeanJ.toFixed(2)}`,
      label:
        calc.borromeanJ < -0.25
          ? "Borromean Ising Repulsion (J < 0)"
          : calc.borromeanJ > 0.35
          ? "Ferromagnetic Harmonic Blend (J > 0)"
          : "Transitional Borromean Coupling",
      detail: `Inter-register coupling controlling microtonal intonation (${calc.audioMod.detuneCents >= 0 ? "+" : ""}${calc.audioMod.detuneCents.toFixed(1)}¢) and stereo separation.`,
      accent: calc.borromeanJ < -0.25 ? "crimson" : "navy",
    },
    {
      symbol: "◈",
      label: calc.isScansion
        ? `Thom Cusp Scansion Cut (Δ=${calc.cuspDiscriminant.toFixed(2)})`
        : `Schenkerian Urlinie ${calc.schenkerianDegree}`,
      detail: calc.isScansion
        ? `Catastrophe bifurcation crossed (α=${calc.cuspAlpha.toFixed(2)}, β=${calc.cuspBeta.toFixed(2)}); abrupt rhythmic punctuation and spectral rupture engaged.`
        : calc.schenkerianDecoupled
        ? `High entropy decoupled foreground voice-leading from structural Urlinie ${calc.schenkerianDegree}.`
        : `Foreground pitches remain anchored to structural Urlinie ${calc.schenkerianDegree}.`,
      accent: calc.isScansion ? "crimson" : "gold",
    },
  ];

  if (calc.dominantDarkTriad) {
    const dt = DARK_TRIAD_GLOSS[calc.dominantDarkTriad];
    items.push({
      symbol: `DT:${calc.dominantDarkTriad}`,
      label: dt?.label ?? `Dark Triad: ${calc.dominantDarkTriad}`,
      detail:
        dt?.detail ??
        "Elevated Dark Triad operator modulating harmonic grit and intervallic contour.",
      accent: "crimson",
    });
  }

  return {
    category:
      engravingTier === "ledger"
        ? "McKenney-Lacan Measure Ledger"
        : "McKenney-Lacan Measure Calculus",
    title: `${actorName} — Measure ${measureNumber}`,
    subtitle: `${chordSymbol} · κ=${Math.round(calc.calculusAuthority * 100)}%`,
    items,
    footer: canInspect
      ? "Click this measure strip to open the full 4-stage mathematical derivation inspector."
      : "Switch to Symbolic or Ledger tier to inspect measure-level calculus telemetry.",
  };
}

export function buildNeoRiemannianTooltip(
  chord: ChordEvent,
  measureNumber: number
): PsychometricTooltipData {
  const op = chord.operation || "I";
  const gloss = NEO_RIEMANNIAN_GLOSS[op] ?? {
    label: `Neo-Riemannian Operator (${op})`,
    detail: `Parsimonious triadic voice-leading transformation moving into ${chord.symbol} (${chord.quality}).`,
    accent: "gold" as const,
  };

  return {
    category: "Neo-Riemannian Tonnetz Operator",
    title: `Measure ${measureNumber} — ${chord.symbol} (${chord.quality})`,
    subtitle: `MIDI ${chord.rootMidi}`,
    items: [
      {
        symbol: `[${op}]`,
        label: gloss.label,
        detail: gloss.detail,
        accent: gloss.accent,
      },
      {
        symbol: chord.symbol,
        label: "Pitch-Class Set (mod 12)",
        detail: `Triadic tones [${chord.tones.join(", ")}] anchored at root MIDI ${chord.rootMidi}.`,
        accent: "neutral",
      },
    ],
    footer: "Tonnetz operators preserve maximal common tones except under Real Hexatonic Pole fractures.",
  };
}
