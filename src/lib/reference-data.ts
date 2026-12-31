export type GlossaryDomain =
  | "Lacanian Psychoanalysis"
  | "CB5T & DISC Psychometrics"
  | "Dynamical Systems & Chaos"
  | "Neo-Riemannian & Music Theory"
  | "Computational gGNN & Neural Audio";

export interface GlossaryEntry {
  id: string;
  term: string;
  symbol?: string;
  domain: GlossaryDomain;
  definition: string;
  formula?: string;
  musicalMapping: string;
}

export interface TheoryPaper {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  abstract: string;
  keyEquations: Array<{ label: string; equation: string }>;
  coreContributions: string[];
}

export interface IncrementalImprovement {
  id: string;
  increment: string;
  sourcePapers: string;
  title: string;
  status: string;
  priority: string;
  theoreticalGap: string;
  architecturalPolicy: string;
  verificationCriterion: string;
}

export interface SwotItem {
  id: string;
  title: string;
  detail: string;
}

export interface PhdSwotAssessment {
  strengths: SwotItem[];
  weaknesses: SwotItem[];
  opportunities: SwotItem[];
  threats: SwotItem[];
  mathCorrections: Array<{
    id: string;
    original: string;
    corrected: string;
    rationale: string;
  }>;
  revisionPaths: Array<{
    title: string;
    scope: string;
    recommendation: string;
  }>;
}

export interface RoadmapTask {
  id: string;
  phase: 1 | 2 | 3 | 4;
  phaseTitle: string;
  title: string;
  deliverable: string;
  hours: number;
  priority: "P0" | "P1" | "P2";
}

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  // Lacanian Psychoanalysis (12)
  {
    id: "g-01",
    term: "Borromean Knot (RSI)",
    symbol: "R ⊗ S ⊗ I",
    domain: "Lacanian Psychoanalysis",
    definition:
      "Topological triad linking the Real, Symbolic, and Imaginary registers such that severing any single ring unbinds the entire subjective structure.",
    formula: "BSI = 1 − max(|R−S|, |S−I|, |I−R|)",
    musicalMapping:
      "Controls harmonic cohesion, stereo spread, and microtonal tuning integrity across ensemble staves.",
  },
  {
    id: "g-02",
    term: "The Real",
    symbol: "R",
    domain: "Lacanian Psychoanalysis",
    definition:
      "The unassimilable traumatic kernel that resists symbolization and erupts as structural rupture in dramatic action.",
    musicalMapping:
      "Triggers Hexatonic Pole (PLP) shifts, Phrygian/Locrian modal darkening, low-proximity 220 Hz boost, and percussive scansion.",
  },
  {
    id: "g-03",
    term: "The Symbolic",
    symbol: "S",
    domain: "Lacanian Psychoanalysis",
    definition:
      "The differential network of language, law, kinship, and formal signifiers structuring social discourse.",
    musicalMapping:
      "Anchors counterpoint to diatonic Ionian/Dorian voice-leading, Schenkerian Urlinie continuity, and 2800 Hz clarity.",
  },
  {
    id: "g-04",
    term: "The Imaginary",
    symbol: "I",
    domain: "Lacanian Psychoanalysis",
    definition:
      "The register of specular identification, narcissistic wholeness, illusion, and affective mirage.",
    musicalMapping:
      "Produces Lydian harmonic shimmer, sustained lush vibrato, warm stereo reverb bloom, and parallel consonant thirds.",
  },
  {
    id: "g-05",
    term: "Master's Discourse",
    symbol: "S₁/S₂ → $/a",
    domain: "Lacanian Psychoanalysis",
    definition:
      "Rhetorical structure wherein the Master Signifier (S₁) commands knowledge (S₂), repressing the split subject ($).",
    musicalMapping:
      "Downbeat-heavy marcato declarations, root-fifth cadential authority, and dominant orchestral projection.",
  },
  {
    id: "g-06",
    term: "University Discourse",
    symbol: "S₂/a → S₁/$",
    domain: "Lacanian Psychoanalysis",
    definition:
      "Institutional exposition led by systematic knowledge (S₂) addressing objet petit a while concealing masterly authority underneath.",
    musicalMapping:
      "Methodical scalar exposition, quantized rhythmic grids, low rest ratios, and contrapuntal fugato precision.",
  },
  {
    id: "g-07",
    term: "Hysteric's Discourse",
    symbol: "$/a → S₁/S₂",
    domain: "Lacanian Psychoanalysis",
    definition:
      "Questioning structure led by the divided subject ($) interrogating the Master (S₁) and exposing the insufficiency of official knowledge.",
    musicalMapping:
      "Syncopated off-beat accents, expressive wide intervallic leaps, chromatic appoggiaturas, and unstable rubato.",
  },
  {
    id: "g-08",
    term: "Analyst's Discourse",
    symbol: "a/S₂ → $/S₁",
    domain: "Lacanian Psychoanalysis",
    definition:
      "Interpretive structure in which objet petit a operates as silent agent, prompting the subject ($) to produce new master signifiers.",
    musicalMapping:
      "Spacious acoustic rests, sparse aphoristic motifs, poised harmonic suspensions, and high dynamic transparency.",
  },
  {
    id: "g-09",
    term: "Point de Capiton",
    symbol: "S₁ ⊥ S₂",
    domain: "Lacanian Psychoanalysis",
    definition:
      "Quilting point where signifier and signified transiently lock together to arrest sliding semantic ambiguity.",
    musicalMapping:
      "Structural authentic cadence or unison ensemble arrival resolving accumulated chromatic drift.",
  },
  {
    id: "g-10",
    term: "Objet Petit a",
    symbol: "a",
    domain: "Lacanian Psychoanalysis",
    definition:
      "The unattainable object-cause of desire that motivates narrative longing without ever permitting complete satisfaction.",
    musicalMapping:
      "Unresolved leading tones, deceptive cadences (V–vi), and recurring leitmotif intervals suspended above the tonic.",
  },
  {
    id: "g-11",
    term: "Scansion (Variable-Length Cut)",
    symbol: "⚡",
    domain: "Lacanian Psychoanalysis",
    definition:
      "Abrupt clinical punctuation terminating a session at a moment of unconscious revelation.",
    musicalMapping:
      "Immediate barline interruption, sudden rest cut, or stark harmonic pivot triggered when the Thom discriminant crosses zero.",
  },
  {
    id: "g-12",
    term: "Sinthome",
    symbol: "Σ",
    domain: "Lacanian Psychoanalysis",
    definition:
      "Fourth topological ring capable of re-knotting a fractured Borromean triad through creative symptomatic construction.",
    musicalMapping:
      "Stabilizing recurring ostinato or counter-melody introduced across acts to bind high-trauma scenes.",
  },

  // CB5T & DISC Psychometrics (11)
  {
    id: "g-13",
    term: "DISC Dominance",
    symbol: "D",
    domain: "CB5T & DISC Psychometrics",
    definition:
      "Assertive behavioral agency oriented toward control, decisiveness, and direct confrontation.",
    musicalMapping:
      "Raises dynamic velocity, broadens pitch register, and favors brass or commanding low-string timbres.",
  },
  {
    id: "g-14",
    term: "DISC Influence",
    symbol: "I",
    domain: "CB5T & DISC Psychometrics",
    definition:
      "Relational persuasiveness, social expressivity, and affective warmth in interpersonal exchanges.",
    musicalMapping:
      "Increases melodic ornamentation, grace-note buoyancy, and woodwind/lyrical soloist articulation.",
  },
  {
    id: "g-15",
    term: "DISC Steadiness",
    symbol: "S",
    domain: "CB5T & DISC Psychometrics",
    definition:
      "Behavioral patience, loyalty, and preference for continuous, predictable environments.",
    musicalMapping:
      "Lengthens note durations, deepens legato phrasing, and stabilizes harmonic pedal tones.",
  },
  {
    id: "g-16",
    term: "DISC Compliance",
    symbol: "C",
    domain: "CB5T & DISC Psychometrics",
    definition:
      "Analytical precision, rule adherence, and structural rigor in cognitive processing.",
    musicalMapping:
      "Tightens rhythmic quantization, reduces rubato drift, and reinforces canonical voice-leading rules.",
  },
  {
    id: "g-17",
    term: "Cybernetic Big Five (OCEAN)",
    symbol: "O·C·E·A·N",
    domain: "CB5T & DISC Psychometrics",
    definition:
      "DeYoung's cybernetic formulation modeling Openness, Conscientiousness, Extraversion, Agreeableness, and Neuroticism as feedback mechanisms.",
    musicalMapping:
      "Maps directly onto GRU memory gates, harmonic extension density, projection gain, consonance, and vibrato tremor.",
  },
  {
    id: "g-18",
    term: "Dark Triad Composite",
    symbol: "DT",
    domain: "CB5T & DISC Psychometrics",
    definition:
      "Composite index of Machiavellianism, Narcissism, and Psychopathy measuring antagonistic interpersonal strategy.",
    formula: "DT = (M + N + P) / 3",
    musicalMapping:
      "Engages chromatic enclosures, octave dominance lifts, tritone fractures, and WaveShaper harmonic grit.",
  },
  {
    id: "g-19",
    term: "Bias Susceptibility Score",
    symbol: "BSS",
    domain: "CB5T & DISC Psychometrics",
    definition:
      "Aggregate Kahneman-Tversky heuristic vulnerability across seven cognitive bias channels.",
    formula: "BSS = (1/7) Σ b_k",
    musicalMapping:
      "Governs ostinato lock-in, rhythmic haste, cadential obedience, and dynamic exaggeration.",
  },
  {
    id: "g-20",
    term: "Confirmation Bias",
    symbol: "⟳",
    domain: "CB5T & DISC Psychometrics",
    definition:
      "Tendency to repeat and selectively reinforce pre-existing narrative beliefs despite contradictory evidence.",
    musicalMapping:
      "Locks a character's stave into insistent pitch-class repetition and cyclical ostinato cells.",
  },
  {
    id: "g-21",
    term: "Anchoring Heuristic",
    symbol: "⚓",
    domain: "CB5T & DISC Psychometrics",
    definition:
      "Cognitive fixation upon an initial reference value that constrains subsequent judgment.",
    musicalMapping:
      "Tethers voice-leading gravity to a recurring pedal pitch across shifting harmonies.",
  },
  {
    id: "g-22",
    term: "Scarcity Bias",
    symbol: "»",
    domain: "CB5T & DISC Psychometrics",
    definition:
      "Perceived urgency under diminishing resources or closing dramatic time horizons.",
    musicalMapping:
      "Compresses note durations into restless eighth and sixteenth subdivisions with accelerated rubato push.",
  },
  {
    id: "g-23",
    term: "Gottman Dyadic Influence",
    symbol: "R(j→i)",
    domain: "CB5T & DISC Psychometrics",
    definition:
      "Asymmetric nonlinear coupling measuring how one partner's emotional state perturbs the other's equilibrium.",
    musicalMapping:
      "Modulates cross-stave harmonic dissonance, call-and-response imitation, and stereo opposition.",
  },

  // Dynamical Systems & Chaos (11)
  {
    id: "g-24",
    term: "Thom Cusp Catastrophe",
    symbol: "V(x)",
    domain: "Dynamical Systems & Chaos",
    definition:
      "Quartic potential landscape exhibiting sudden discontinuous state jumps under smooth variation of control parameters.",
    formula: "V(x; α, β) = ¼x⁴ + ½αx² + βx",
    musicalMapping:
      "Triggers abrupt orchestral scansion, dynamic shock, and modal collapse when crossing the bifurcation fold.",
  },
  {
    id: "g-25",
    term: "Cusp Bifurcation Discriminant",
    symbol: "Δ_cusp",
    domain: "Dynamical Systems & Chaos",
    definition:
      "Algebraic invariant identifying the fold boundary where two stable equilibria merge and annihilate.",
    formula: "Δ = 27α² − 4β³",
    musicalMapping:
      "When Δ ≤ 0 under elevated trauma, forces a measure-level Scansion Cut (⚡) and Hexatonic Pole harmonic jump.",
  },
  {
    id: "g-26",
    term: "Maximal Lyapunov Exponent",
    symbol: "λ_max",
    domain: "Dynamical Systems & Chaos",
    definition:
      "Rate of exponential divergence of initially adjacent trajectories in psychometric phase space.",
    formula: "λ = lim (1/t) ln(|δx(t)| / |δx(0)|)",
    musicalMapping:
      "Positive λ drives arrhythmic syncopation, metric perturbation, and divergent contrapuntal motion.",
  },
  {
    id: "g-27",
    term: "Phase Momentum Derivative",
    symbol: "dλ/dt",
    domain: "Dynamical Systems & Chaos",
    definition:
      "Inter-scene acceleration of chaotic instability signaling impending dramatic crisis.",
    musicalMapping:
      "Switches Tonnetz progression from smooth R/L/P flow into fractured MF-DCCA PLP leaps.",
  },
  {
    id: "g-28",
    term: "Ising–Borromean Coupling",
    symbol: "J",
    domain: "Dynamical Systems & Chaos",
    definition:
      "Signed interaction parameter governing alignment (ferromagnetic J > 0) versus repulsion (antiferromagnetic J < 0) across registers.",
    formula: "H = −J Σ s_i s_j",
    musicalMapping:
      "Shifts microtonal detuning, ensemble blend versus stereo separation, and spectral filter tilt.",
  },
  {
    id: "g-29",
    term: "Entropy Flux",
    symbol: "H",
    domain: "Dynamical Systems & Chaos",
    definition:
      "Normalized Shannon disorder index quantifying unpredictability of dramatic dialogue and affective state.",
    musicalMapping:
      "Above H = 0.72 decouples foreground melody from the Schenkerian Urlinie and expands rhythmic subdivision density.",
  },
  {
    id: "g-30",
    term: "Inter-Scene Continuity Decay",
    symbol: "γ",
    domain: "Dynamical Systems & Chaos",
    definition:
      "Carryover attenuation factor controlling how much prior-scene trauma persists into subsequent movements.",
    formula: "τ_eff(k) = clamp(τ_k + γ · Δτ_{k−1})",
    musicalMapping:
      "Maintains macro-dramatic emotional memory across multi-act suites with bounded act-boundary catharsis.",
  },
  {
    id: "g-31",
    term: "Seldon Crisis Index",
    symbol: "Ψ_crisis",
    domain: "Dynamical Systems & Chaos",
    definition:
      "Composite psychohistorical early-warning indicator combining trauma, entropy, Dark Triad load, and interpersonal dissonance.",
    musicalMapping:
      "Escalates orchestral register saturation and triggers NOMINAL / ALERT / CRISIS telemetry states.",
  },
  {
    id: "g-32",
    term: "Arrhythmia Coefficient",
    symbol: "α_arr",
    domain: "Dynamical Systems & Chaos",
    definition:
      "Temporal micro-jitter metric measuring departure from isochronous barline pulse under psychological stress.",
    musicalMapping:
      "Applies millisecond rubato offsets to note onsets in the Web Audio playback engine.",
  },
  {
    id: "g-33",
    term: "MF-DCCA Cross-Correlation",
    symbol: "h_xy(q)",
    domain: "Dynamical Systems & Chaos",
    definition:
      "Multifractal detrended cross-correlation analysis measuring scale-invariant coupling between character trajectories.",
    musicalMapping:
      "Differentiates coherent polyphonic imitation from fractured multi-scale rhythmic divergence.",
  },
  {
    id: "g-34",
    term: "Counterfactual Perturbation",
    symbol: "δΨ",
    domain: "Dynamical Systems & Chaos",
    definition:
      "Controlled live intervention injecting trauma shock, dyad severance, or discourse inversion into a dramatic trajectory.",
    musicalMapping:
      "Hot-swaps the engraved score and playback engine at the next barline or immediately via scansion cut.",
  },

  // Neo-Riemannian & Music Theory (11)
  {
    id: "g-35",
    term: "Tonnetz Pitch Lattice",
    symbol: "T(P,L,R)",
    domain: "Neo-Riemannian & Music Theory",
    definition:
      "Two-dimensional harmonic torus organizing triads by fifths, major thirds, and minor thirds.",
    musicalMapping:
      "Provides the geometric manifold along which every scene's chord progression navigates.",
  },
  {
    id: "g-36",
    term: "Parallel Operator",
    symbol: "P",
    domain: "Neo-Riemannian & Music Theory",
    definition:
      "Triadic involution swapping major and minor modes on the same pitch root via semitone shift of the third.",
    musicalMapping:
      "Models immediate affective reversal (hope to dread) without abandoning the tonal anchor.",
  },
  {
    id: "g-37",
    term: "Leading-Tone Exchange",
    symbol: "L",
    domain: "Neo-Riemannian & Music Theory",
    definition:
      "Parsimonious transformation moving a single voice by semitone to produce a chromatic mediant triad.",
    musicalMapping:
      "Expresses elegiac longing, uncanny memory, and Imaginary-register poignancy.",
  },
  {
    id: "g-38",
    term: "Relative Operator",
    symbol: "R",
    domain: "Neo-Riemannian & Music Theory",
    definition:
      "Transformation linking relative major and minor triads by moving one voice by a whole step.",
    musicalMapping:
      "Supports stable Symbolic exposition and smooth narrative transitions.",
  },
  {
    id: "g-39",
    term: "Hexatonic Pole",
    symbol: "PLP",
    domain: "Neo-Riemannian & Music Theory",
    definition:
      "Composite P–L–P operation relating two triads with zero common tones and maximally uncanny harmonic distance.",
    musicalMapping:
      "Engaged during Real-register eruptions, spectral appearances, and Thom catastrophe scansions.",
  },
  {
    id: "g-40",
    term: "Schenkerian Urlinie",
    symbol: "5̂–4̂–3̂–2̂–1̂",
    domain: "Neo-Riemannian & Music Theory",
    definition:
      "Deep-structure descending melodic line providing long-range tonal teleology beneath surface figuration.",
    musicalMapping:
      "Anchors measure-level foreground pitches while entropy remains below 0.72, decoupling during chaotic collapse.",
  },
  {
    id: "g-41",
    term: "Leitmotif Pitch-Class Cell",
    symbol: "L_i[4]",
    domain: "Neo-Riemannian & Music Theory",
    definition:
      "Four-note character signature invariant derived from a character's psychometric vector and transformed across acts.",
    musicalMapping:
      "Undergoes transposition, inversion, or retrograde mutation as the character endures trauma across scenes.",
  },
  {
    id: "g-42",
    term: "Low-Interval Limit",
    symbol: "LIL < 48",
    domain: "Neo-Riemannian & Music Theory",
    definition:
      "Acoustic orchestration constraint avoiding narrow thirds or seconds below MIDI 48 (C3) to prevent harmonic mud.",
    musicalMapping:
      "Automatically audited and corrected by the Practicum Musicality engine via octave/fifth widening.",
  },
  {
    id: "g-43",
    term: "Vocal Fach & Tessitura",
    symbol: "SATB",
    domain: "Neo-Riemannian & Music Theory",
    definition:
      "Classical vocal classification defining comfortable pitch range, formant center frequencies, and dramatic weight.",
    musicalMapping:
      "Folds character melodies into Soprano, Mezzo, Alto, Tenor, Baritone, or Bass tessitura with matched formant filters.",
  },
  {
    id: "g-44",
    term: "Calculus Authority",
    symbol: "κ ∈ [0,1]",
    domain: "Neo-Riemannian & Music Theory",
    definition:
      "Continuous interpolation weight balancing idiomatic genre purity (κ=0) against strict McKenney-Lacan formalism (κ=1).",
    musicalMapping:
      "Scales chromatic alterations, syncopation, harmonic grit, microtonal detuning, and discourse divergence.",
  },
  {
    id: "g-45",
    term: "Neo-Riemannian Pivot Bridge",
    symbol: "B_2",
    domain: "Neo-Riemannian & Music Theory",
    definition:
      "Two-bar parsimonious harmonic modulation linking adjacent scenes across disparate tonal centers.",
    musicalMapping:
      "Inserted during seamless suite assembly to modulate smoothly from Scene k's tonic to Scene k+1's key.",
  },

  // Computational gGNN & Neural Audio (11)
  {
    id: "g-46",
    term: "Gated Graph Neural Network",
    symbol: "gGNN",
    domain: "Computational gGNN & Neural Audio",
    definition:
      "Message-passing neural architecture updating character node embeddings over directed interpersonal tension edges.",
    musicalMapping:
      "Models how dialogue alliances and conflicts propagate dynamically through ensemble harmony.",
  },
  {
    id: "g-47",
    term: "GRU Reset Gate",
    symbol: "r_i",
    domain: "Computational gGNN & Neural Audio",
    definition:
      "Sigmoidal gating scalar determining how much prior hidden melodic state is suppressed when new dramatic shock arrives.",
    formula: "r_i = σ(2.2·O + 1.4·N − 1.6)",
    musicalMapping:
      "High r_i promotes fresh chromatic departures; low r_i preserves thematic inertia.",
  },
  {
    id: "g-48",
    term: "GRU Update Gate",
    symbol: "z_i",
    domain: "Computational gGNN & Neural Audio",
    definition:
      "Sigmoidal gating scalar balancing retention of established leitmotif memory against newly computed state.",
    formula: "z_i = σ(2.0·C + 1.1·S − 1.4)",
    musicalMapping:
      "Regulates rhythmic consistency and long-horizon motif recall across bars.",
  },
  {
    id: "g-49",
    term: "Lyria 3 Orchestral Synthesis",
    symbol: "L3",
    domain: "Computational gGNN & Neural Audio",
    definition:
      "Neural music generation engine realizing text-compiled orchestration prompts and multi-voice vocal librettos.",
    musicalMapping:
      "Produces studio-grade acoustic masters aligned to key, tempo, meter, instrumentation, and dramatic atmosphere.",
  },
  {
    id: "g-50",
    term: "Multi-Voice TTS Casting",
    symbol: "TTS-M",
    domain: "Computational gGNN & Neural Audio",
    definition:
      "Chronological multi-speaker dramatic speech synthesis assigning dedicated vocal timbres and psychometric delivery cues.",
    musicalMapping:
      "Stitches individual character turns with per-actor pitch tuning, spectral tilt, and projection gain.",
  },
  {
    id: "g-51",
    term: "Voice-Envelope Sidechain Carve",
    symbol: "SC(t)",
    domain: "Computational gGNN & Neural Audio",
    definition:
      "Dynamic mid-frequency orchestral attenuation controlled by the RMS speech envelope of dramatic actors.",
    musicalMapping:
      "Carves 1–3 kHz presence space automatically during dialogue turns so speech remains intelligible over full orchestra.",
  },
  {
    id: "g-52",
    term: "Hardware DAC Sync Clock",
    symbol: "t_DAC",
    domain: "Computational gGNN & Neural Audio",
    definition:
      "Audio-visual timing lock using AudioContext.getOutputTimestamp() to compensate hardware buffer and output latency.",
    musicalMapping:
      "Maintains sub-50 ms visual synchronization between audio playback and Observatory canvas rendering.",
  },
  {
    id: "g-53",
    term: "Formant Vocal Synthesizer",
    symbol: "F1·F2·F3",
    domain: "Computational gGNN & Neural Audio",
    definition:
      "Parallel triple-bandpass resonant filter bank modeling human vocal tract resonances plus singer's formant brilliance.",
    musicalMapping:
      "Renders real-time singing soloists and 4-part SATB chamber choir inside the browser Web Audio engine.",
  },
  {
    id: "g-54",
    term: "Fast-Attack Envelope Tracker",
    symbol: "ENV(t)",
    domain: "Computational gGNN & Neural Audio",
    definition:
      "Asymmetric attack/release energy follower capturing percussive note transients within a single display frame.",
    musicalMapping:
      "Drives reactive luminance, ribbon turbulence, and Borromean ring resonance in Cinematic Theater mode.",
  },
  {
    id: "g-55",
    term: "Spotlight Vocal Ducking",
    symbol: "SD",
    domain: "Computational gGNN & Neural Audio",
    definition:
      "Score-level polyphonic thinning heuristic that reduces companion stave density whenever a soloist sings or speaks.",
    musicalMapping:
      "Preserves contrapuntal transparency and elevates vocal clarity prior to audio synthesis.",
  },
  {
    id: "g-56",
    term: "Forensic Generation Audit",
    symbol: "AUD",
    domain: "Computational gGNN & Neural Audio",
    definition:
      "Structured telemetry ledger recording prompt compilation, cast vocal counts, latency stages, and fault classifications.",
    musicalMapping:
      "Enables reproducible scientific evaluation and JSON/Markdown archival export of every synthesis pass.",
  },
];

export const THEORY_PAPERS: TheoryPaper[] = [
  {
    id: "paper-1",
    number: "Paper I · RSCH-01",
    title: "The McKenney–Lacan Calculus of Musical Psychometric Notation",
    subtitle: "Topological Coupling of Lacanian RSI Registers and Neo-Riemannian Tonnetz Geometry",
    abstract:
      "Establishes a formal bijection between Lacanian structural psychoanalysis (Real, Symbolic, Imaginary) and parsimonious triadic transformations on the Neo-Riemannian Tonnetz. Demonstrates how trauma intensity and entropy flux govern modal selection, voice-leading distance, and structural cadence stability.",
    keyEquations: [
      {
        label: "Borromean Stability Index",
        equation: "BSI(R,S,I) = 1 − max(|R−S|, |S−I|, |I−R|)",
      },
      {
        label: "Ising–Borromean Coupling",
        equation: "J = (BSI − 0.5)·1.6 − 0.55·τ + 0.25·stability",
      },
      {
        label: "Tonnetz Action Law",
        equation: "T_m ∈ {I, R, L, P, PL, PR, LR, PLP} driven by (R, S, I, τ, H)",
      },
    ],
    coreContributions: [
      "Formalizes Lacanian registers as continuous coordinates in [0, 1]³ mapped onto musical mode and harmonic distance.",
      "Introduces Hexatonic Pole (PLP) displacement as the acoustic signature of Real-register rupture.",
      "Unifies Schenkerian Urlinie anchoring with high-entropy foreground decoupling.",
    ],
  },
  {
    id: "paper-2",
    number: "Paper II · RSCH-33/34",
    title: "Cybernetic Big Five, Dark Triad Tensors, and Cognitive Bias Operators",
    subtitle: "Gated Graph Memory and Rhetorical Agency Across Multi-Actor Dramatic Ensembles",
    abstract:
      "Extends static personality scoring into dynamic multi-agent dramatic graphs by deriving CB5T GRU reset/update gates from DISC/OCEAN profiles, encoding Machiavellianism, Narcissism, and Psychopathy as chromatic operators, and mapping seven Kahneman–Tversky biases onto rhythmic and pitch persistence.",
    keyEquations: [
      {
        label: "GRU Reset & Update Gates",
        equation: "r_i = σ(2.2·O_i + 1.4·N_i − 1.6),  z_i = σ(2.0·C_i + 1.1·S_i − 1.4)",
      },
      {
        label: "Dark Triad Chromatic Tensor",
        equation: "DT_i = (Mach_i + Narc_i + Psyc_i) / 3",
      },
      {
        label: "Bias Susceptibility Score",
        equation: "BSS_i = (1/7) Σ_{k=1}^{7} b_{i,k}",
      },
    ],
    coreContributions: [
      "Translates all four Lacanian Discourses (Master, University, Hysteric, Analyst) into verifiable rhythmic and harmonic laws.",
      "Separates interpersonal Gottman dyadic tension from individual personality traits.",
      "Provides deterministic, inspectable measure-level mathematical custody for every engraved note.",
    ],
  },
  {
    id: "paper-3",
    number: "Paper III · RSCH-39",
    title: "Thom Cusp Catastrophes and Psychohistorical Multi-Act Continuity",
    subtitle: "Bifurcation Scansion, Lyapunov Chaos, and Cross-Scene Leitmotif Mutation",
    abstract:
      "Applies René Thom's cusp catastrophe manifold and Lyapunov stability theory to theatrical time series. Defines bounded inter-scene trauma carryover with act-boundary catharsis and specifies how four-note character leitmotifs mutate across acts under counterfactual perturbations.",
    keyEquations: [
      {
        label: "Thom Cusp Potential",
        equation: "V(x; α, β) = ¼x⁴ + ½αx² + βx",
      },
      {
        label: "Bifurcation Discriminant",
        equation: "Δ = 27α² − 4β³  (Scansion Cut when Δ ≤ 0)",
      },
      {
        label: "Multi-Act Trauma Carryover",
        equation: "τ_eff(k) = clamp₀₁(τ_k + γ·Δτ_{k−1} − c_act)",
      },
    ],
    coreContributions: [
      "Eliminates algebraic ambiguity in catastrophe bifurcation by enforcing the exact cubic discriminant 27α² − 4β³.",
      "Supports real-time counterfactual perturbation podiums with barline-quantized and immediate scansion audio hot-swaps.",
      "Couples multi-act emotional continuity with Neo-Riemannian pivot bridges between disparate keys.",
    ],
  },
  {
    id: "paper-4",
    number: "Paper IV · RSCH-47",
    title: "Conservatory Practicum, Formant Vocal Realization, and Sub-50ms Cinema Sync",
    subtitle: "Acoustic Transparency, Counterpoint Auditing, and Hardware-Locked Audio-Visual Staging",
    abstract:
      "Addresses practical concert performance constraints by pairing deterministic counterpoint verification (low-interval limits, parallel fifth detection, spotlight vocal ducking) with formant-based SATB singing synthesis, voice-envelope orchestral sidechaining, and DAC-compensated visual synchronization.",
    keyEquations: [
      {
        label: "DAC-Locked Audible Clock",
        equation: "t_audible = (t_ctx − t_start) + (t_frame − t_perf)/1000 + Δ_AV",
      },
      {
        label: "Voice Sidechain Carve",
        equation: "G_mid(t) = G_max · clamp₀₁((RMS_voice(t) − θ) / span)",
      },
      {
        label: "Concert RMS Normalization",
        equation: "y(n) = tanh(k · g · x(n)) / tanh(k)",
      },
    ],
    coreContributions: [
      "Enforces conservatory orchestration clarity below MIDI 48 and around active vocal/spoken phrases.",
      "Implements 15 distinct physical/formant acoustic DSP instrument patches plus 4-part vocal formant synthesis.",
      "Achieves sub-50 ms audiovisual alignment in the Cinematic Theater Observatory via hardware output timestamps.",
    ],
  },
];

export const INCREMENTAL_IMPROVEMENTS: IncrementalImprovement[] = [
  {
    id: "inc-1",
    increment: "Increment I",
    sourcePapers: "Papers I & II",
    title: "Explicit Discourse & Calculus Authority Parameterization",
    status: "Implemented & Verified",
    priority: "P0",
    theoreticalGap:
      "Early prototypes conflated genre style with psychometric modulation, making it impossible to verify whether Lacanian Discourse changes caused concrete musical divergence.",
    architecturalPolicy:
      "Introduce explicit κ ∈ [0, 1] Calculus Authority scaling and deterministic Discourse operators across Master, University, Hysteric, and Analyst structures with empirical counterfactual delta auditing.",
    verificationCriterion:
      "Unit tests confirm non-zero pitch/rest/grit divergence across all 4 Discourses and κ = 0 vs κ = 1.",
  },
  {
    id: "inc-2",
    increment: "Increment II",
    sourcePapers: "Paper III",
    title: "Exact Thom Cusp Discriminant & Multi-Act Continuity Engine",
    status: "Implemented & Verified",
    priority: "P0",
    theoreticalGap:
      "Independent per-scene scoring erased dramatic memory across acts and lacked formal bifurcation detection for sudden tragic reversals.",
    architecturalPolicy:
      "Implement bounded γ-attenuated trauma carryover, act-boundary catharsis, 4-note leitmotif mutation, and exact Δ = 27α² − 4β³ scansion cuts.",
    verificationCriterion:
      "Multi-act unit tests verify bounded [0, 1] trajectories, act-boundary catharsis flags, and forced scansion measures.",
  },
  {
    id: "inc-3",
    increment: "Increment III",
    sourcePapers: "Paper IV",
    title: "15-Instrument Acoustic DSP & Formant Vocal Soloist Engine",
    status: "Implemented & Verified",
    priority: "P0",
    theoreticalGap:
      "Generic oscillator playback flattened orchestral timbre distinctions and omitted independent multi-voice singing realizations.",
    architecturalPolicy:
      "Map all 15 instruments 1-to-1 onto distinct formant/membrane/plucked DSP graphs and add triple-bandpass formant vocal synthesis with Fach octave folding.",
    verificationCriterion:
      "DSP suite verifies unique peaking formants across strings, brass, and woodwinds plus 4-part SATB choir voicing.",
  },
  {
    id: "inc-4",
    increment: "Increment IV",
    sourcePapers: "Paper IV",
    title: "Conservatory Counterpoint Audit & Spotlight Vocal Ducking",
    status: "Implemented & Verified",
    priority: "P1",
    theoreticalGap:
      "Dense multi-character polyphony occasionally produced low-register mud below MIDI 48 and masked vocal/spoken text.",
    architecturalPolicy:
      "Run deterministic counterpoint auditing (low-interval limit, parallel fifths, vocal spotlight thinning) and expose concert hall mastering presets with voice-envelope sidechain carving.",
    verificationCriterion:
      "Practicum tests confirm low-interval violations decrease after refinement and companion staves thin under lyric bars.",
  },
  {
    id: "inc-5",
    increment: "Increment V",
    sourcePapers: "Papers I & IV",
    title: "Sub-50ms Hardware DAC Synchronization & Cinematic Theater Mode",
    status: "Implemented & Verified",
    priority: "P1",
    theoreticalGap:
      "Standard requestAnimationFrame polling drifted 60–140 ms ahead of speaker output on Bluetooth/OS audio pipelines.",
    architecturalPolicy:
      "Lock Observatory visuals to AudioContext.getOutputTimestamp(), add a single-frame FastAttackEnvelopeTracker, and provide an abstract emotion-mapped Cinematic Theater canvas.",
    verificationCriterion:
      "Sync tests verify hardware DAC latency compensation (<50 ms skew) and >84% transient capture in a single 16.6 ms frame.",
  },
  {
    id: "inc-6",
    increment: "Increment VI",
    sourcePapers: "Paper IV",
    title: "Async Pipeline Resilience, Lyria Recovery & Forensic Audit Ledger",
    status: "Implemented & Verified",
    priority: "P0",
    theoreticalGap:
      "Long multi-voice composition requests risked Safari/WebKit connection timeouts ('Load failed') and Lyria safety refusals on tragic classical text.",
    architecturalPolicy:
      "Route heavy composition, voice, and audio pipelines through async polling jobs with server-side buffer handoff, automatic prompt recovery, and a downloadable JSON/Markdown forensic audit ledger.",
    verificationCriterion:
      "Audit and recovery tests confirm clean error classification, multi-voice lyric safety scrubbing, and 100% protected-name removal across all 17 genres.",
  },
];

export const PHD_SWOT: PhdSwotAssessment = {
  strengths: [
    {
      id: "s1",
      title: "Formal Chain of Custody from Equation to Audio",
      detail:
        "Every measure exposes its exact psychometric state vector, catastrophe discriminant, realized note audit, and Web Audio DSP modulation.",
    },
    {
      id: "s2",
      title: "Verified Multi-Voice Theatrical Staging",
      detail:
        "Independent per-character vocal Fach, formant synthesis, TTS casting, and speaker-aligned libretto engraving prevent speaker collapse.",
    },
    {
      id: "s3",
      title: "Conservatory-Grade Notation & Export Parity",
      detail:
        "SVG engraving, multi-act PDF score books, Standard MIDI Files, WAV masters, and offline archival HTML exhibits share a single notation model.",
    },
    {
      id: "s4",
      title: "Empirical Counterfactual Experimentation",
      detail:
        "A/B psychometric comparison and live perturbation podiums allow scholars to test causal hypotheses in real time.",
    },
    {
      id: "s5",
      title: "Deterministic Test Coverage Across Musicology & DSP",
      detail:
        "Automated unit and DSP suites verify mathematical invariants, instrument formant uniqueness, and persistence sanitization.",
    },
  ],
  weaknesses: [
    {
      id: "w1",
      title: "Linearized Proxy for Infinite-Dimensional Lacanian Topology",
      detail:
        "Projecting Borromean knotting onto scalar indices (BSI, J) necessarily simplifies non-Euclidean knot invariants.",
    },
    {
      id: "w2",
      title: "Heuristic Lexical Psychometric Estimation in Offline Mode",
      detail:
        "Without cloud LLM deep analysis, client-side keyword heuristics provide approximate rather than pragmatic semantic inference.",
    },
    {
      id: "w3",
      title: "Browser Web Audio Formant Synthesis vs. Acoustic Recording",
      detail:
        "Real-time oscillator/formant synthesis achieves zero-latency score fidelity but lacks room-microphone acoustic micro-nuance compared to neural renders.",
    },
    {
      id: "w4",
      title: "Lyria Neural Content Filter Sensitivity to Tragic Libretti",
      detail:
        "Classical tragedies containing violent imagery may trigger neural audio filters, necessitating automatic lyrical softening or instrumental underscore fallback.",
    },
    {
      id: "w5",
      title: "Approximate Pitch-Class Reduction of Post-Tonal Harmony",
      detail:
        "Neo-Riemannian triadic operations capture late-Romantic and modal harmony better than atonal pitch-class set complexes.",
    },
    {
      id: "w6",
      title: "Finite Window Estimation of Lyapunov Divergence",
      detail:
        "Short 8-to-16 bar scenes yield local finite-time Lyapunov proxies rather than asymptotic ergodic exponents.",
    },
    {
      id: "w7",
      title: "In-Memory Async Job Registry Scope",
      detail:
        "Serverless/container restarts clear ephemeral in-memory render job buffers unless mirrored to persistent object storage.",
    },
    {
      id: "w8",
      title: "Single-Language Prosodic Bias in Syllable Alignment",
      detail:
        "Current libretto bar segmentation assumes English stress-timed syllabification.",
    },
    {
      id: "w9",
      title: "Empirical Calibration of Dark Triad Acoustic Weights",
      detail:
        "Perceptual mapping of Machiavellianism, Narcissism, and Psychopathy to grit and tritone intervals warrants formal listener-study validation.",
    },
    {
      id: "w10",
      title: "Limited Brass & String Articulation Library in Score-Exact Mode",
      detail:
        "Extended techniques (col legno, sul ponticello, flutter-tongue) are approximated via filter and envelope modulation.",
    },
  ],
  opportunities: [
    {
      id: "o1",
      title: "Empirical Listener Perception & Psychomusicology Studies",
      detail:
        "Exported A/B counterfactual audio pairs and forensic audit logs enable double-blind perceptual experiments.",
    },
    {
      id: "o2",
      title: "Conservatory & Dramatic Arts Pedagogical Integration",
      detail:
        "Direct visual linkage between dramaturgical subtext, Tonnetz harmony, and orchestration clarity aids composition instruction.",
    },
    {
      id: "o3",
      title: "Live Theater & Opera Projection Synchronization",
      detail:
        "Sub-50 ms DAC-locked Cinematic Theater output can drive live stage projections responsive to ensemble audio.",
    },
    {
      id: "o4",
      title: "Multi-Lingual Libretto & Prosodic Scansion Expansion",
      detail:
        "Extending parser prosody to Italian, German, and French operatic verse unlocks canonical repertoire staging.",
    },
    {
      id: "o5",
      title: "MusicXML & DAW Stem Export Interoperability",
      detail:
        "Exporting per-character isolated WAV stems and MusicXML scores bridges directly into Dorico, Sibelius, and Logic Pro.",
    },
  ],
  threats: [
    {
      id: "t1",
      title: "Over-Interpretation of Quantitative Psychoanalytic Metrics",
      detail:
        "Treating heuristic psychometric scalars as clinical diagnoses rather than artistic/dramaturgical modeling tools.",
    },
    {
      id: "t2",
      title: "Upstream Neural Audio API Policy & Quota Volatility",
      detail:
        "Model deprecations, safety-filter drift, or rate limits can disrupt cloud neural rendering if offline fallbacks are neglected.",
    },
    {
      id: "t3",
      title: "Browser Memory & AudioContext Policy Variance",
      detail:
        "Mobile Safari and strict iframe sandboxes impose aggressive fetch timeouts and autoplay restrictions.",
    },
    {
      id: "t4",
      title: "Attribution & Copyright Ambiguity in Uploaded Scripts",
      detail:
        "Users uploading contemporary copyrighted plays require clear public-domain and rights-management guidance.",
    },
  ],
  mathCorrections: [
    {
      id: "mc1",
      original: "Δ_cusp = 4α³ + 27β² (sign-inverted variable assignment)",
      corrected: "Δ_cusp = 27α² − 4β³ for V(x) = ¼x⁴ + ½αx² + βx",
      rationale:
        "Standardizes α as normal splitting factor and β as asymmetric bias so negative discriminant strictly indicates the bistable fold.",
    },
    {
      id: "mc2",
      original: "Unbounded trauma accumulation τ_k = τ_{k−1} + Δτ",
      corrected: "τ_eff(k) = clamp₀₁(τ_k + γ·Δτ_{k−1} − c_act), γ ∈ [0.50, 0.85]",
      rationale:
        "Prevents runaway saturation to 1.0 in long 5-act tragedies while preserving dramatic memory and act-boundary catharsis.",
    },
    {
      id: "mc3",
      original: "Unweighted pitch-class spacing across all octaves",
      corrected: "Low-Interval Limit enforcement below MIDI 48 (min interval ≥ 7 st)",
      rationale:
        "Eliminates critical-band roughness in low brass and strings during dense multi-character scoring.",
    },
  ],
  revisionPaths: [
    {
      title: "Path A · Formal Musicological Monograph",
      scope: "Foundational theory, Tonnetz proofs, and Schenkerian decoupling bounds",
      recommendation:
        "Publish Papers I–III with fully reproducible TypeScript reference algorithms and MIDI corpus appendices.",
    },
    {
      title: "Path B · Empirical Psychomusicology Evaluation",
      scope: "Listener perception of Lacanian Discourse & Dark Triad audio cues",
      recommendation:
        "Conduct forced-choice A/B perceptual trials using exported studio counterfactual stems and forensic audit logs.",
    },
    {
      title: "Path C · Interactive Stage & Conservatory Deployment",
      scope: "Live theater projection, DAW stem export, and conservatory curriculum",
      recommendation:
        "Pair Cinematic Theater DAC-locked visuals with MusicXML/stem export for live chamber productions.",
    },
  ],
};

export const ROADMAP_TASKS: RoadmapTask[] = [
  {
    id: "t01",
    phase: 1,
    phaseTitle: "Phase 1 · Mathematical & Notation Foundation",
    title: "Formalize McKenney–Lacan RSI & Tonnetz Core Engine",
    deliverable: "Deterministic Neo-Riemannian progression and mode calculus",
    hours: 12,
    priority: "P0",
  },
  {
    id: "t02",
    phase: 1,
    phaseTitle: "Phase 1 · Mathematical & Notation Foundation",
    title: "Implement CB5T GRU Gates, Dark Triad & Bias Operators",
    deliverable: "Per-actor psychometric dossier and measure-level custody",
    hours: 10,
    priority: "P0",
  },
  {
    id: "t03",
    phase: 1,
    phaseTitle: "Phase 1 · Mathematical & Notation Foundation",
    title: "Build Exact Thom Cusp Catastrophe & Scansion Detector",
    deliverable: "27α² − 4β³ discriminant evaluation and scansion cut markings",
    hours: 8,
    priority: "P0",
  },
  {
    id: "t04",
    phase: 1,
    phaseTitle: "Phase 1 · Mathematical & Notation Foundation",
    title: "Engrave High-Density SVG Staff, Rest, Beam & Key Signatures",
    deliverable: "Double-Bass octave parity and multi-tier calculus ledger strips",
    hours: 14,
    priority: "P0",
  },
  {
    id: "t05",
    phase: 1,
    phaseTitle: "Phase 1 · Mathematical & Notation Foundation",
    title: "Create Interactive Psychometric Score Hover Glossary",
    deliverable: "Viewport-clamped Discourse, GRU, measure, and Tonnetz tooltips",
    hours: 6,
    priority: "P1",
  },
  {
    id: "t06",
    phase: 2,
    phaseTitle: "Phase 2 · Acoustic Synthesis & Multi-Voice Staging",
    title: "Synthesize 15 Distinct Orchestral Web Audio DSP Patches",
    deliverable: "Unique formant/membrane/plucked patches mapped 1-to-1",
    hours: 16,
    priority: "P0",
  },
  {
    id: "t07",
    phase: 2,
    phaseTitle: "Phase 2 · Acoustic Synthesis & Multi-Voice Staging",
    title: "Implement Formant Singing Soloist & SATB Choir Engine",
    deliverable: "Vocal Fach tessitura folding, vibrato, and singer's formant",
    hours: 12,
    priority: "P0",
  },
  {
    id: "t08",
    phase: 2,
    phaseTitle: "Phase 2 · Acoustic Synthesis & Multi-Voice Staging",
    title: "Build Chronological Multi-Voice Dramatic TTS Pipeline",
    deliverable: "Dedicated per-character voices with PCM vocal profile shaping",
    hours: 10,
    priority: "P0",
  },
  {
    id: "t09",
    phase: 2,
    phaseTitle: "Phase 2 · Acoustic Synthesis & Multi-Voice Staging",
    title: "Harden Lyria 3 Prompt Compilation & Multi-Tier Recovery",
    deliverable: "Zero protected-name leaks across 17 styles and lyric softening",
    hours: 8,
    priority: "P0",
  },
  {
    id: "t10",
    phase: 2,
    phaseTitle: "Phase 2 · Acoustic Synthesis & Multi-Voice Staging",
    title: "Add Voice-Envelope Orchestral Sidechain Carving & Mastering",
    deliverable: "Concert RMS normalization and 4 acoustic hall presets",
    hours: 9,
    priority: "P1",
  },
  {
    id: "t11",
    phase: 3,
    phaseTitle: "Phase 3 · Multi-Act Continuity & Practicum Adjudication",
    title: "Engineer Bounded Multi-Act Continuity & Leitmotif Mutation",
    deliverable: "γ-decay trauma carryover, act catharsis, and 4-note cells",
    hours: 11,
    priority: "P0",
  },
  {
    id: "t12",
    phase: 3,
    phaseTitle: "Phase 3 · Multi-Act Continuity & Practicum Adjudication",
    title: "Implement Live Perturbation Podium & Barline Audio Hot-Swap",
    deliverable: "Trauma shock, dyad severance, discourse inversion, scansion cut",
    hours: 10,
    priority: "P1",
  },
  {
    id: "t13",
    phase: 3,
    phaseTitle: "Phase 3 · Multi-Act Continuity & Practicum Adjudication",
    title: "Build Conservatory Counterpoint Audit & Refinement Pass",
    deliverable: "Low-interval guard, spotlight ducking, and phrase arc sculpting",
    hours: 10,
    priority: "P1",
  },
  {
    id: "t14",
    phase: 3,
    phaseTitle: "Phase 3 · Multi-Act Continuity & Practicum Adjudication",
    title: "Integrate Gemini Decisions Conservatory Jury & Master Critique",
    deliverable: "Calibrated multi-rubric adjudication and multimodal audio critique",
    hours: 9,
    priority: "P1",
  },
  {
    id: "t15",
    phase: 3,
    phaseTitle: "Phase 3 · Multi-Act Continuity & Practicum Adjudication",
    title: "Deliver Modular Concert Program Builder & Offline Archival Exports",
    deliverable: "Multi-act PDF books, Type-1 MIDI suites, and XSS-safe HTML exhibits",
    hours: 12,
    priority: "P1",
  },
  {
    id: "t16",
    phase: 4,
    phaseTitle: "Phase 4 · Cinematic Observatory & Forensic Verification",
    title: "Achieve Sub-50ms DAC-Locked Audio-Visual Sync Clock",
    deliverable: "Hardware output timestamp compensation and transient tracker",
    hours: 8,
    priority: "P0",
  },
  {
    id: "t17",
    phase: 4,
    phaseTitle: "Phase 4 · Cinematic Observatory & Forensic Verification",
    title: "Build Abstract Emotional Cinematic Theater Mode & Prelude",
    deliverable: "RSI-mapped cinema palettes, character aura impulses, and 1080p prelude",
    hours: 11,
    priority: "P1",
  },
  {
    id: "t18",
    phase: 4,
    phaseTitle: "Phase 4 · Cinematic Observatory & Forensic Verification",
    title: "Deploy Forensic Generation Audit Log & Async Job Resilience",
    deliverable: "Safari Load-failed diagnosis, RAM handoff, and JSON/MD reports",
    hours: 8,
    priority: "P0",
  },
  {
    id: "t19",
    phase: 4,
    phaseTitle: "Phase 4 · Cinematic Observatory & Forensic Verification",
    title: "Complete Full Automated Unit, DSP & Production Smoke Verification",
    deliverable: "39 passing Vitest invariants and 8-route HTTP 200 smoke checks",
    hours: 6,
    priority: "P0",
  },
];

export interface ModalHistoryEntry {
  era: string;
  title: string;
  modesInvolved: string[];
  historicalContext: string;
  musicalSignificance: string;
  whyItEvolved: string;
}

export const ECCLESIASTICAL_MODAL_HISTORY: ModalHistoryEntry[] = [
  {
    era: "Ancient Greek Tragedy & Dithyrambs (5th Century BCE)",
    title: "Aulos, Kithara, and the Ethical Power of Modal Ethos",
    modesInvolved: ["Ancient Dorian", "Phrygian", "Lydian", "Mixolydian (Harmoniai)"],
    historicalContext:
      "In Greek tragedy (Sophocles, Euripides) and dithyrambic contests, poetry and music were inextricably bound. Choirs chanted strophe and antistrophe accompanied by the double-reed aulos (associated with ecstatic Dionysian trance) or the plucked kithara (associated with Apollonian clarity).",
    musicalSignificance:
      "The Greeks believed in *ethos*—that specific modes directly shaped human character and civic virtue. Dorian was viewed as steadfast and martial; Phrygian as passionate and orgiastic; Lydian as mournful or sensuous.",
    whyItEvolved:
      "Vocal delivery mirrored the spoken rhythm of ancient Greek metrical poetry (dactylic hexameter, iambic trimeter), prioritizing dramatic declamation and text intelligibility over chordal harmony.",
  },
  {
    era: "Gregorian Chant & Medieval Church Modes (4th–12th Century)",
    title: "The Octoechos and Modal Plainchant",
    modesInvolved: ["Dorian", "Hypodorian", "Phrygian", "Hypophrygian", "Lydian", "Hypolydian", "Mixolydian", "Hypomixolydian"],
    historicalContext:
      "Following the consolidation of Christian liturgy, plainchant (Gregorian and Ambrosian) adapted the Byzantine Octoechos. Monks chanted psalms, biblical verses, and hymns in unison (*canto fermo*) without instrumental accompaniment or harmony.",
    musicalSignificance:
      "The **Phrygian mode** (E to E) with its signature half-step drop on the second degree (E-F) became the quintessential mode for lamentation, awe, and scriptural mystery. The **Dorian mode** (D to D) provided steady, contemplative dignity.",
    whyItEvolved:
      "Monophonic worship required scalar frameworks that mirrored the emotional and spiritual contours of sacred scripture without needing vertical chord progressions.",
  },
  {
    era: "Renaissance Sacred Polyphony (14th–16th Century)",
    title: "Modal Counterpoint and Musica Ficta",
    modesInvolved: ["Ionian", "Aeolian", "Modal Polyphony"],
    historicalContext:
      "As vocal music expanded into 4, 6, and 8 independent intertwining voices (Josquin des Prez, Giovanni Pierluigi da Palestrina), composers maintained church modes while introducing *musica ficta* (unwritten chromatic sharps/flats at cadences) to smooth voice leading.",
    musicalSignificance:
      "The interplay of independent melodic lines created suspended dissonances that resolved gracefully, elevating sacred polyphony into a soaring architectural art form.",
    whyItEvolved:
      "The desire for richer acoustic blend and independent vocal agency pushed polyphony to the edge of modal boundaries, paving the way for root-based harmony.",
  },
  {
    era: "Baroque & Classical Galant Style / Mozart Era (17th–18th Century)",
    title: "Functional Tonality, Sonata Form, and Operatic Arias",
    modesInvolved: ["Major (Ionian)", "Minor (Aeolian/Harmonic Minor)", "Circle of Fifths"],
    historicalContext:
      "During the Classical era (Mozart, Haydn), music underwent a revolution toward **galant style**—characterized by elegant periodic phrasing (antecedent/consequent phrases), clear melody-with-accompaniment textures, and rapid modulation through the circle of fifths.",
    musicalSignificance:
      "Opera buffa and seria (Mozart's *Don Giovanni*, *The Magic Flute*) established the dramatic dichotomy of recitative (speech-driven declamation) and aria (lyrical emotional expansion), anchored by major/minor tonic-dominant polarity.",
    whyItEvolved:
      "Enlightenment aesthetics valued clarity, symmetry, and theatrical psychological realism over dense counterpoint, demanding a harmonic language that could instantly express shifting human emotions.",
  },
  {
    era: "Baroque Functional Tonality & Classical Galant Style (17th–18th Century)",
    title: "Rameau's Basse Fondamentale and Equal Temperament",
    modesInvolved: ["Major (Ionian)", "Minor (Aeolian)", "Circle of Fifths"],
    historicalContext:
      "The definitive collapse of the church mode system in favor of major/minor tonal polarization. Jean-Philippe Rameau's *Traité de l'harmonie* (1722) established chord root progression, while J.S. Bach's *Well-Tempered Clavier* proved the viability of all 24 major and minor keys.",
    musicalSignificance:
      "Freed composers to modulate freely across distant keys, establishing dramatic tension and release as the primary engine of Western musical architecture.",
    whyItEvolved:
      "Instrumental tuning innovations and dramatic theatrical opera required a dynamic harmonic engine capable of affective storytelling and definitive cadential closure.",
  },
];


