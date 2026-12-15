"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

type ExplainerTab = "borromean" | "discourses" | "catastrophe" | "application";

const EXPLAINER_TABS: Array<{
  id: ExplainerTab;
  numeral: string;
  label: string;
}> = [
  { id: "borromean", numeral: "I", label: "The Borromean Triad" },
  { id: "discourses", numeral: "II", label: "Four Discourses & Cast" },
  { id: "catastrophe", numeral: "III", label: "Thom Cusp Catastrophe" },
  { id: "application", numeral: "IV", label: "Script to Living Score" },
];

const DISCOURSE_MATRIX = [
  {
    name: "Master Discourse",
    formula: "S1 → S2",
    psychology: "Commanding authority, structural decree, resolute agency",
    musicalRole:
      "Lead thematic voice, brass or low-string pedal authority, strong downbeat cadence",
    disc: "Dominance (D)",
  },
  {
    name: "University Discourse",
    formula: "S2 → a",
    psychology: "Systematic order, formal reasoning, architectural control",
    musicalRole:
      "Strict contrapuntal voice-leading, baroque/classical meter, balanced harmonic progression",
    disc: "Compliance (C)",
  },
  {
    name: "Hysteric Discourse",
    formula: "$ → S1",
    psychology: "Questioning, emotional rupture, urgent dramatic protest",
    musicalRole:
      "Syncopated phrasing, chromatic suspension, expressive solo woodwind or high-string tension",
    disc: "Influence (I)",
  },
  {
    name: "Analyst Discourse",
    formula: "a → $",
    psychology: "Reflective stillness, quiet revelation, underlying truth",
    musicalRole:
      "Transparent chamber accompaniment, harmonic breathing space, resolving cadence",
    disc: "Steadiness (S)",
  },
];

const APPLIED_EXCERPT = [
  {
    bar: "mm. 1–4",
    speaker: "HAMLET",
    line: "To be, or not to be—that is the question.",
    rsi: "R 0.34 · S 0.48 · I 0.18",
    regime: "Poised Equilibrium",
    orchestration: "Solo Cello & Muted Piano · D Minor · p espressivo · 64 BPM",
    vocalCue: "Intimate spoken baritone, dry chamber proximity",
  },
  {
    bar: "mm. 5–8",
    speaker: "HAMLET",
    line: "Whether 'tis nobler in the mind to suffer the slings and arrows of outrageous fortune...",
    rsi: "R 0.62 · S 0.24 · I 0.14",
    regime: "Approaching Fold Edge",
    orchestration:
      "Viola Tremolo + Suspended Horn Fifth · Chromatic mediant shift · mf crescendo",
    vocalCue: "Measured rising urgency, bar-locked phrasing",
  },
  {
    bar: "mm. 9–12",
    speaker: "OPHELIA (Entering)",
    line: "Good my lord, how does your honour for this many a day?",
    rsi: "R 0.22 · S 0.40 · I 0.38",
    regime: "Imaginary Counter-Theme",
    orchestration:
      "Clarinet & Harp Arpeggio · Relative F Major lift · mp dolce · 72 BPM",
    vocalCue: "Lyrical soprano voice entering cleanly above strings",
  },
  {
    bar: "mm. 13–16",
    speaker: "HAMLET",
    line: "I humbly thank you; well, well, well.",
    rsi: "R 0.78 · S 0.14 · I 0.08",
    regime: "Cusp Bifurcation",
    orchestration:
      "Sudden Subito Piano · Hollow Tritone Dyad in Basses · Articulated Rest · 58 BPM",
    vocalCue: "Restrained bitter cadence; orchestral silence holds the turn",
  },
];

export function McKenneyLacanExplainer() {
  const [activeTab, setActiveTab] = useState<ExplainerTab>("catastrophe");
  // Interactive Thom Cusp Catastrophe controls (Trauma a in [-2, 2], Entropy b in [-2, 2])
  const [traumaPct, setTraumaPct] = useState(72); // 0..100
  const [entropyPct, setEntropyPct] = useState(58); // 0..100

  const cuspState = useMemo(() => {
    // Map sliders to Thom canonical parameters: splitting factor a, normal factor b
    const a = -((traumaPct - 35) / 30); // negative a opens the cusp fold
    const b = (entropyPct - 50) / 25;
    // Discriminant Delta = 4a^3 + 27b^2
    const discriminant = 4 * a * a * a + 27 * b * b;
    const inBifurcation = a < -0.25 && discriminant <= 0.35;
    const nearFold = a < 0 && discriminant > 0.35 && discriminant < 3.5;

    let regime = "Stable Symbolic Equilibrium";
    let mode = "Dorian / Diatonic Consonance";
    let dynamic = "mp · Legato";
    let tempo = "76 BPM";
    let texture = "Balanced four-part chamber counterpoint with steady pulse.";

    if (inBifurcation) {
      regime = "Active Cusp Bifurcation (Dramatic Rupture)";
      mode = "Phrygian / Diminished Chromatic Tension";
      dynamic = "sfz → subito p · Marcato";
      tempo = "112 BPM (Rubato)";
      texture =
        "Sudden harmonic phase transition: contrapuntal fracture, brass sforzando, and destabilized rhythm.";
    } else if (nearFold) {
      regime = "Fold Edge — Gathering Psychological Pressure";
      mode = "Harmonic Minor / Tritone Suspension";
      dynamic = "mf crescendo · Molto Espressivo";
      tempo = "92 BPM";
      texture =
        "Tightening voice-leading intervals, rising string tremolo, and heightened syncopation.";
    } else if (traumaPct < 30 && entropyPct < 45) {
      regime = "Lyrical Imaginary Poise";
      mode = "Lydian / Major Ninth Clarity";
      dynamic = "p · Cantabile";
      tempo = "66 BPM";
      texture =
        "Open harmonic voicings, sustained solo melody, and tranquil acoustic resonance.";
    }

    // Visual marker coordinates on SVG control plane (x: 40..360, y: 30..210)
    const cx = 40 + (entropyPct / 100) * 320;
    const cy = 205 - (traumaPct / 100) * 165;

    return {
      a: a.toFixed(2),
      b: b.toFixed(2),
      discriminant: discriminant.toFixed(2),
      inBifurcation,
      nearFold,
      regime,
      mode,
      dynamic,
      tempo,
      texture,
      cx,
      cy,
    };
  }, [traumaPct, entropyPct]);

  return (
    <section
      id="mckenney-lacan-theory"
      data-testid="mckenney-lacan-explainer"
      aria-labelledby="ml-theory-heading"
      className="w-full border-t border-[#e5e5e8] bg-[#fafaf8] py-24 text-[#141416] sm:py-28 lg:py-32"
    >
      <div className="mx-auto max-w-[1320px] px-6 sm:px-8 lg:px-10">
        {/* Section Header */}
        <div className="grid grid-cols-1 gap-8 border-b border-[#e2e2e6] pb-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium tracking-wide text-[#6b6b73]">
              Theoretical Foundation &amp; Applied Method
            </p>
            <h2
              id="ml-theory-heading"
              className="mt-2 font-display text-3xl font-normal leading-[1.08] tracking-tight text-[#141416] sm:text-5xl"
              style={{ textWrap: "balance" }}
            >
              The McKenney–Lacan Calculus of Dramatic Music
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p className="text-sm leading-relaxed text-[#52525b]">
              Beneath the Conservatory&apos;s rehearsal halls lies a formal
              bridge between psychoanalysis, behavioral dynamics, catastrophe
              mathematics, and orchestral counterpoint. Inspect each pillar
              below—or explore the complete RSCH papers in the Reference Archive.
            </p>
          </div>
        </div>

        {/* Clean Architectural Four-Pillar Selector */}
        <div
          role="tablist"
          aria-label="McKenney-Lacan theory explainers"
          className="mt-8 grid grid-cols-2 gap-4 border-b border-[#e2e2e6] pb-6 md:grid-cols-4"
        >
          {EXPLAINER_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`theory-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`group flex flex-col items-start border-t-2 pt-3 text-left transition-colors ${
                  active
                    ? "border-[#1d3557] text-[#141416]"
                    : "border-transparent text-[#71717a] hover:border-[#b4b4bc] hover:text-[#141416]"
                }`}
              >
                <span className="font-mono-tabular text-[11px] text-[#8a8a93]">
                  {tab.numeral}
                </span>
                <span className="mt-1 font-display text-xl font-normal tracking-tight">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Explainer Body */}
        <div key={activeTab} className="tab-crossfade mt-12">
          {/* I. BORROMEAN TRIAD */}
          {activeTab === "borromean" && (
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <div className="border border-[#e2e2e6] bg-white p-8">
                  <svg
                    viewBox="0 0 360 320"
                    className="mx-auto h-auto w-full max-w-[320px]"
                    role="img"
                    aria-label="Borromean Rings diagram illustrating Real, Symbolic, and Imaginary registers"
                  >
                    {/* Three Interlocking Architectural Rings */}
                    <circle
                      cx="180"
                      cy="118"
                      r="74"
                      fill="none"
                      stroke="#1d3557"
                      strokeWidth="2.2"
                    />
                    <circle
                      cx="134"
                      cy="196"
                      r="74"
                      fill="none"
                      stroke="#141416"
                      strokeWidth="2"
                    />
                    <circle
                      cx="226"
                      cy="196"
                      r="74"
                      fill="none"
                      stroke="#6b6b73"
                      strokeWidth="2"
                      strokeDasharray="4 3"
                    />
                    {/* Central Objet petit a nexus */}
                    <circle cx="180" cy="170" r="4.5" fill="#1d3557" />
                    <text
                      x="180"
                      y="32"
                      textAnchor="middle"
                      fontSize="11"
                      letterSpacing="2"
                      fill="#1d3557"
                      fontFamily="monospace"
                    >
                      THE REAL (R)
                    </text>
                    <text
                      x="64"
                      y="296"
                      textAnchor="middle"
                      fontSize="11"
                      letterSpacing="2"
                      fill="#141416"
                      fontFamily="monospace"
                    >
                      SYMBOLIC (S)
                    </text>
                    <text
                      x="294"
                      y="296"
                      textAnchor="middle"
                      fontSize="11"
                      letterSpacing="2"
                      fill="#52525b"
                      fontFamily="monospace"
                    >
                      IMAGINARY (I)
                    </text>
                    <text
                      x="180"
                      y="156"
                      textAnchor="middle"
                      fontSize="10"
                      fill="#141416"
                      fontFamily="serif"
                      fontStyle="italic"
                    >
                      objet a
                    </text>
                  </svg>
                  <p className="mt-4 border-t border-[#ececef] pt-3 text-center font-mono-tabular text-[11px] text-[#71717a]">
                    Fig. I — Borromean Coupling: Severing any single register
                    unbinds the entire dramatic score
                  </p>
                </div>
              </div>

              <div className="space-y-6 lg:col-span-7">
                <h3 className="font-display text-3xl font-normal text-[#141416]">
                  Three Interlocking Registers Governing Every Measure
                </h3>
                <p className="text-sm leading-relaxed text-[#52525b] sm:text-[15px]">
                  In Jacques Lacan&apos;s topological clinic, human experience
                  is sustained by three knotted orders—the Real, the Symbolic,
                  and the Imaginary. The McKenney–Lacan notation maps each
                  register onto a distinct structural axis of orchestral music
                  so psychological balance is audible in real time.
                </p>

                <div className="grid grid-cols-1 gap-6 border-t border-[#e2e2e6] pt-6 sm:grid-cols-3">
                  <div>
                    <div className="font-mono-tabular text-xs font-semibold text-[#1d3557]">
                      The Real · Rupture
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#52525b]">
                      That which resists speech: trauma, sudden shock, and
                      unspoken dread. Expressed through chromatic dissonance,
                      tritone tension, rhythmic fracture, and sudden dynamic
                      extremes.
                    </p>
                  </div>
                  <div>
                    <div className="font-mono-tabular text-xs font-semibold text-[#141416]">
                      The Symbolic · Law
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#52525b]">
                      Language, social contract, and structural order. Expressed
                      through metric stability, contrapuntal rules, harmonic
                      cadence, and formal voice-leading architecture.
                    </p>
                  </div>
                  <div>
                    <div className="font-mono-tabular text-xs font-semibold text-[#52525b]">
                      The Imaginary · Mirror
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#52525b]">
                      Desire, identity, and melodic reflection. Expressed
                      through lyrical contour, timbral warmth, character
                      leitmotifs, and consonant harmonic resonance.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* II. FOUR DISCOURSES & CHARACTER TEMPERAMENT */}
          {activeTab === "discourses" && (
            <div className="space-y-8">
              <div className="max-w-3xl">
                <h3 className="font-display text-3xl font-normal text-[#141416]">
                  How Character Power &amp; Temperament Orchestrate the Ensemble
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#52525b] sm:text-[15px]">
                  Every line spoken onstage enacts a social bond. By pairing
                  Lacan&apos;s Four Discourses with each character&apos;s DISC
                  behavioral profile, the Conservatory determines which voice
                  leads the counterpoint, which instruments answer, and how
                  tension passes from one character to the next.
                </p>
              </div>

              <div className="overflow-x-auto border border-[#e2e2e6] bg-white">
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#e2e2e6] bg-[#f4f3ef] font-mono-tabular text-[11px] text-[#52525b]">
                      <th className="px-5 py-3.5 font-medium">Discourse</th>
                      <th className="px-5 py-3.5 font-medium">Matheme</th>
                      <th className="px-5 py-3.5 font-medium">Temperament</th>
                      <th className="px-5 py-3.5 font-medium">
                        Dramatic Posture
                      </th>
                      <th className="px-5 py-3.5 font-medium">
                        Orchestral Translation
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ececef]">
                    {DISCOURSE_MATRIX.map((row) => (
                      <tr key={row.name} className="align-top">
                        <td className="px-5 py-4 font-display text-lg text-[#141416]">
                          {row.name}
                        </td>
                        <td className="px-5 py-4 font-mono-tabular text-xs font-semibold text-[#1d3557]">
                          {row.formula}
                        </td>
                        <td className="px-5 py-4 font-mono-tabular text-xs text-[#52525b]">
                          {row.disc}
                        </td>
                        <td className="px-5 py-4 text-xs leading-relaxed text-[#52525b]">
                          {row.psychology}
                        </td>
                        <td className="px-5 py-4 text-xs leading-relaxed text-[#141416]">
                          {row.musicalRole}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* III. INTERACTIVE THOM CUSP CATASTROPHE */}
          {activeTab === "catastrophe" && (
            <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
              {/* Left 6 Cols: Interactive Vector Bifurcation Diagram + Precision Sliders */}
              <div className="border border-[#e2e2e6] bg-white p-6 sm:p-8 lg:col-span-6">
                <div className="flex items-baseline justify-between border-b border-[#ececef] pb-3">
                  <span className="font-mono-tabular text-[11px] text-[#6b6b73]">
                    Interactive Model · René Thom Cusp Manifold
                  </span>
                  <span className="font-mono-tabular text-[11px] text-[#141416]">
                    V(x) = ¼x⁴ + ½ax² + bx
                  </span>
                </div>

                <svg
                  viewBox="0 0 400 240"
                  className="mt-5 h-auto w-full"
                  role="img"
                  aria-label="Interactive Thom Cusp Catastrophe bifurcation plane"
                >
                  {/* Subtle Architectural Grid */}
                  <line
                    x1="40"
                    y1="205"
                    x2="360"
                    y2="205"
                    stroke="#d4d4d8"
                    strokeWidth="1"
                  />
                  <line
                    x1="200"
                    y1="30"
                    x2="200"
                    y2="205"
                    stroke="#e4e4e7"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />

                  {/* Shaded Cusp Bifurcation Zone (4a^3 + 27b^2 <= 0) */}
                  <path
                    d="M 200 148 C 195 112, 162 66, 98 36 L 302 36 C 238 66, 205 112, 200 148 Z"
                    fill="rgba(29, 53, 87, 0.08)"
                  />
                  {/* Crisp Cusp Boundary Curves */}
                  <path
                    d="M 98 36 C 162 66, 195 112, 200 148 C 205 112, 238 66, 302 36"
                    fill="none"
                    stroke="#1d3557"
                    strokeWidth="2"
                  />

                  {/* Cusp Origin Label */}
                  <circle cx="200" cy="148" r="3" fill="#1d3557" />
                  <text
                    x="200"
                    y="76"
                    textAnchor="middle"
                    fontSize="10"
                    letterSpacing="1.5"
                    fill="#1d3557"
                    fontFamily="monospace"
                  >
                    BIFURCATION ZONE
                  </text>
                  <text
                    x="200"
                    y="196"
                    textAnchor="middle"
                    fontSize="9.5"
                    letterSpacing="1.2"
                    fill="#71717a"
                    fontFamily="monospace"
                  >
                    EQUILIBRIUM FIELD
                  </text>
                  <text
                    x="42"
                    y="224"
                    fontSize="9.5"
                    fill="#71717a"
                    fontFamily="monospace"
                  >
                    ← Lower Entropy (b)
                  </text>
                  <text
                    x="358"
                    y="224"
                    textAnchor="end"
                    fontSize="9.5"
                    fill="#71717a"
                    fontFamily="monospace"
                  >
                    Higher Entropy (b) →
                  </text>

                  {/* Live State Coordinate Marker */}
                  <line
                    x1={cuspState.cx}
                    y1="30"
                    x2={cuspState.cx}
                    y2="205"
                    stroke="rgba(20,20,22,0.14)"
                    strokeWidth="1"
                  />
                  <line
                    x1="40"
                    y1={cuspState.cy}
                    x2="360"
                    y2={cuspState.cy}
                    stroke="rgba(20,20,22,0.14)"
                    strokeWidth="1"
                  />
                  <circle
                    cx={cuspState.cx}
                    cy={cuspState.cy}
                    r="11"
                    fill={
                      cuspState.inBifurcation
                        ? "rgba(29,53,87,0.16)"
                        : "rgba(20,20,22,0.08)"
                    }
                  />
                  <circle
                    cx={cuspState.cx}
                    cy={cuspState.cy}
                    r="5"
                    fill={cuspState.inBifurcation ? "#1d3557" : "#141416"}
                  />
                </svg>

                {/* Two Precision Tactile Sliders */}
                <div className="mt-5 grid grid-cols-1 gap-5 border-t border-[#ececef] pt-5 sm:grid-cols-2">
                  <label className="block">
                    <div className="flex justify-between font-mono-tabular text-[11px] text-[#52525b]">
                      <span>Dramatic Trauma (a)</span>
                      <span className="font-semibold text-[#141416]">
                        {traumaPct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={95}
                      value={traumaPct}
                      data-testid="explainer-trauma-slider"
                      onChange={(e) => setTraumaPct(Number(e.target.value))}
                      className="archival-slider mt-2.5"
                    />
                  </label>

                  <label className="block">
                    <div className="flex justify-between font-mono-tabular text-[11px] text-[#52525b]">
                      <span>Structural Entropy (b)</span>
                      <span className="font-semibold text-[#141416]">
                        {entropyPct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={95}
                      value={entropyPct}
                      data-testid="explainer-entropy-slider"
                      onChange={(e) => setEntropyPct(Number(e.target.value))}
                      className="archival-slider mt-2.5"
                    />
                  </label>
                </div>
              </div>

              {/* Right 6 Cols: Plain-Language Exposition + Live Musical Consequence Readout */}
              <div className="lg:col-span-6">
                <h3 className="font-display text-3xl font-normal leading-snug text-[#141416]">
                  Why Dramatic Turning Points Sound Inevitable
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#52525b] sm:text-[15px]">
                  In theater, tension rarely changes in a flat line. Pressure
                  builds quietly across several lines of dialogue—then snaps in
                  a single revelation. René Thom&apos;s cusp catastrophe models
                  this exact geometry: continuous increases in trauma and
                  entropy eventually cross the bifurcation fold boundary (Δ = 4a³ +
                  27b² ≤ 0), triggering an immediate harmonic phase jump in the
                  score.
                </p>
                <p className="mt-3 text-xs text-[#71717a]">
                  Move either slider on the left to test how the Conservatory
                  translates dramatic pressure into orchestration:
                </p>

                {/* Live Calculated Musical Output Plate */}
                <div
                  data-testid="explainer-cusp-readout"
                  className="mt-6 border border-[#e2e2e6] bg-white p-6"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#ececef] pb-3">
                    <span
                      className={`font-display text-2xl font-normal ${
                        cuspState.inBifurcation
                          ? "text-[#1d3557]"
                          : "text-[#141416]"
                      }`}
                    >
                      {cuspState.regime}
                    </span>
                    <span className="font-mono-tabular text-[11px] text-[#71717a]">
                      a = {cuspState.a} · b = {cuspState.b} · Δ ={" "}
                      {cuspState.discriminant}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#71717a]">
                        Harmonic Mode
                      </div>
                      <div className="mt-1 text-xs font-semibold text-[#141416]">
                        {cuspState.mode}
                      </div>
                    </div>
                    <div>
                      <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#71717a]">
                        Dynamic &amp; Articulation
                      </div>
                      <div className="mt-1 text-xs font-semibold text-[#141416]">
                        {cuspState.dynamic}
                      </div>
                    </div>
                    <div>
                      <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#71717a]">
                        Pacing
                      </div>
                      <div className="mt-1 font-mono-tabular text-xs font-semibold text-[#141416]">
                        {cuspState.tempo}
                      </div>
                    </div>
                  </div>

                  <p className="mt-4 border-t border-[#ececef] pt-3.5 text-xs leading-relaxed text-[#52525b]">
                    {cuspState.texture}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* IV. APPLIED STAGE EXAMPLE: SCRIPT TO LIVING SCORE */}
          {activeTab === "application" && (
            <div className="space-y-7">
              <div className="max-w-3xl">
                <h3 className="font-display text-3xl font-normal text-[#141416]">
                  Applied Study: Four Measures of Shakespeare Scored Live
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#52525b] sm:text-[15px]">
                  Below is an exact trace of how four lines from{" "}
                  <em>Hamlet</em> (Act III, Scene I) move from dramatic text
                  through psychometric coordinates to engraved instrumentation
                  and character voice cues inside the Conservatory Studio.
                </p>
              </div>

              <div className="divide-y divide-[#e2e2e6] border border-[#e2e2e6] bg-white">
                {APPLIED_EXCERPT.map((step) => (
                  <div
                    key={step.bar}
                    className="grid grid-cols-1 gap-4 p-5 sm:p-6 lg:grid-cols-12 lg:items-baseline"
                  >
                    <div className="lg:col-span-5">
                      <div className="flex items-baseline gap-3">
                        <span className="font-mono-tabular text-[11px] text-[#71717a]">
                          {step.bar}
                        </span>
                        <span className="font-mono-tabular text-[11px] font-semibold tracking-wider text-[#141416]">
                          {step.speaker}
                        </span>
                      </div>
                      <p className="mt-1.5 font-display text-xl italic leading-snug text-[#141416]">
                        &ldquo;{step.line}&rdquo;
                      </p>
                    </div>

                    <div className="lg:col-span-3">
                      <div className="font-mono-tabular text-[11px] text-[#1d3557]">
                        {step.regime}
                      </div>
                      <div className="mt-1 font-mono-tabular text-[11px] text-[#71717a]">
                        {step.rsi}
                      </div>
                    </div>

                    <div className="lg:col-span-4">
                      <div className="text-xs font-medium text-[#141416]">
                        {step.orchestration}
                      </div>
                      <div className="mt-1 text-xs text-[#6b6b73]">
                        {step.vocalCue}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Quiet Academic Footer Bridge to Unified /wiki Archive */}
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-[#e2e2e6] pt-7">
          <p className="text-xs text-[#6b6b73]">
            Read the complete RSCH-33 through RSCH-43 manuscripts, 56-term
            cross-referenced codex, and PhD committee critique in the Reference
            Archive.
          </p>
          <Link
            href="/wiki"
            className="link-archival inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-[#141416]"
          >
            <span>Enter the Reference Archive</span>
            <ArrowRight className="arrow-glide h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
