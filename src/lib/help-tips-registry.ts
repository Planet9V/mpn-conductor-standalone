export type HelpTipMode = "full" | "brief" | "none";

export type HelpTipDomain =
  | "studio"
  | "wizard"
  | "psychometric"
  | "voicelab"
  | "library"
  | "vault"
  | "chrome";

export interface HelpTipEntry {
  id: string;
  domain: HelpTipDomain;
  title: string;
  brief: string;
  theory?: string;
  theoryTag?: string;
  shortcut?: string;
  guidePrompt: string;
}

export const HELP_TIP_STORAGE_KEY = "mpn_help_tip_mode_v1";
export const HELP_TIP_CHANGE_EVENT = "mpn-help-tip-mode-change";
export const OPEN_GUIDE_EVENT = "mpn:open-guide";
export const DEFAULT_HELP_TIP_MODE: HelpTipMode = "full";

export const HELP_TIP_ENTER_DELAY_MS = 400;
export const HELP_TIP_WARM_HANDOFF_MS = 150;
export const HELP_TIP_WARM_WINDOW_MS = 650;
export const HELP_TIP_FULL_LEAVE_GRACE_MS = 180;
export const HELP_TIP_BRIEF_LEAVE_GRACE_MS = 65;

export interface OpenGuideEventDetail {
  topicTitle: string;
  prompt: string;
  tipId?: string;
  autoSend?: boolean;
}

export const HELP_TIP_MODES: ReadonlyArray<{
  id: HelpTipMode;
  label: string;
  description: string;
}> = [
  {
    id: "full",
    label: "Full",
    description: "Deep cards with musical theory, shortcuts, and Ask Guide",
  },
  {
    id: "brief",
    label: "Brief",
    description: "Short one-line reminders without theory panels",
  },
  {
    id: "none",
    label: "None",
    description: "Hide all hover tips and mobile info icons",
  },
];

export function resolveStoredHelpTipMode(
  raw: string | null | undefined
): HelpTipMode {
  if (raw === "full" || raw === "brief" || raw === "none") {
    return raw;
  }
  return DEFAULT_HELP_TIP_MODE;
}

export function cycleHelpTipMode(current: HelpTipMode): HelpTipMode {
  if (current === "full") return "brief";
  if (current === "brief") return "none";
  return "full";
}

export function dispatchOpenGuide(detail: OpenGuideEventDetail): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<OpenGuideEventDetail>(OPEN_GUIDE_EVENT, { detail }));
}

export interface RectLike {
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
  height: number;
}

export interface TipPositionResult {
  top: number;
  left: number;
  placement: "top" | "bottom";
  arrowOffsetPx: number;
}

/**
 * Pure viewport-clamping placement engine for floating help tip cards.
 * Keeps cards clear of viewport edges and the bottom persistent transport bar.
 */
export function computeTipPosition(params: {
  anchor: RectLike;
  cardWidth: number;
  cardHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  preferredSide?: "top" | "bottom";
  bottomReservedPx?: number;
  gapPx?: number;
  edgePaddingPx?: number;
}): TipPositionResult {
  const {
    anchor,
    cardWidth,
    cardHeight,
    viewportWidth,
    viewportHeight,
    preferredSide = "bottom",
    bottomReservedPx = 76,
    gapPx = 10,
    edgePaddingPx = 12,
  } = params;

  const usableBottom = Math.max(160, viewportHeight - bottomReservedPx);
  const spaceBelow = usableBottom - anchor.bottom - gapPx;
  const spaceAbove = anchor.top - edgePaddingPx - gapPx;

  let placement: "top" | "bottom" = preferredSide;
  if (preferredSide === "bottom" && spaceBelow < cardHeight && spaceAbove > spaceBelow) {
    placement = "top";
  } else if (preferredSide === "top" && spaceAbove < cardHeight && spaceBelow > spaceAbove) {
    placement = "bottom";
  }

  let top =
    placement === "bottom"
      ? anchor.bottom + gapPx
      : anchor.top - cardHeight - gapPx;

  // Final vertical clamp so tall cards never clip off-screen
  const maxTop = Math.max(edgePaddingPx, usableBottom - cardHeight - edgePaddingPx);
  top = Math.min(Math.max(edgePaddingPx, top), maxTop);

  const anchorCenterX = anchor.left + anchor.width / 2;
  const rawLeft = anchorCenterX - cardWidth / 2;
  const maxLeft = Math.max(edgePaddingPx, viewportWidth - cardWidth - edgePaddingPx);
  const left = Math.min(Math.max(edgePaddingPx, rawLeft), maxLeft);

  const arrowOffsetPx = Math.min(
    Math.max(18, anchorCenterX - left),
    Math.max(18, cardWidth - 18)
  );

  return {
    top: Math.round(top),
    left: Math.round(left),
    placement,
    arrowOffsetPx: Math.round(arrowOffsetPx),
  };
}

export const HELP_TIPS_REGISTRY = {
  // =========================================================================
  // GLOBAL CHROME & TIP SYSTEM
  // =========================================================================
  "chrome.tipsToggle": {
    id: "chrome.tipsToggle",
    domain: "chrome",
    title: "Guided Hover Tips",
    brief: "Switch between Full theory cards, Brief one-line hints, or None.",
    theory:
      "Full mode reveals musical & McKenney–Lacan theory plus an Ask Guide link. Brief keeps one-line reminders. None clears all tips and mobile info badges.",
    theoryTag: "Workspace Preference",
    shortcut: "Alt+T",
    guidePrompt:
      "Give me a quick orientation to the MPN Conservatory controls and how to get the most out of the Studio.",
  },
  "chrome.themePreference": {
    id: "chrome.themePreference",
    domain: "chrome",
    title: "Studio Aesthetic Theme",
    brief: "Switch between Cupertino daylight, Obsidian studio dark, and Monolith contrast.",
    theory:
      "Engraved sheet music preserves crisp archival paper legibility in all three aesthetics while adapting console chrome to your room lighting.",
    theoryTag: "Visual Ergonomics",
    guidePrompt:
      "Which interface theme is best for long engraving or mixing sessions, and how does it affect the score view?",
  },
  "chrome.accountMenu": {
    id: "chrome.accountMenu",
    domain: "chrome",
    title: "Account, Cloud Sync & Credits",
    brief: "View cloud save status, remaining AI credits, tips preference, and plan details.",
    theory:
      "Your compositions, cast allocations, and rendered audio stems sync automatically to your private profile when signed in.",
    theoryTag: "Cloud Studio",
    guidePrompt:
      "How does cloud syncing work for my scripts, scores, and rendered audio tracks?",
  },
  "chrome.conservatoryGuide": {
    id: "chrome.conservatoryGuide",
    domain: "chrome",
    title: "Conservatory AI Guide",
    brief: "Open the context-aware assistant via text, files, push-to-talk, or live voice.",
    theory:
      "The Guide sees your active page, cast, psychometrics, and score state—and can apply studio parameter adjustments or explain notation directly.",
    theoryTag: "Interactive Guide",
    guidePrompt:
      "What can you help me configure or explain on this page right now?",
  },

  // =========================================================================
  // STUDIO DAW MODE BAR & PERSISTENT TRANSPORT
  // =========================================================================
  "studio.mode.compose": {
    id: "studio.mode.compose",
    domain: "studio",
    title: "Compose Workspace",
    brief: "Edit genre, key, cast instruments, scene script, and the live engraved score.",
    theory:
      "Changes to dialogue, key center, or character psychometrics immediately re-compile the symbolic score and harmonic rhythm.",
    theoryTag: "Studio Workflow",
    guidePrompt:
      "Walk me through the Compose view and what settings I should adjust first for my current scene.",
  },
  "studio.mode.produce": {
    id: "studio.mode.produce",
    domain: "studio",
    title: "Produce Workspace",
    brief: "Render Lyria 3 orchestral audio, dramatic cast voices, mix stems, and export.",
    theory:
      "Combines exact score-faithful synthesis with AI orchestral rendering and multi-character spoken/sung dialogue aligned to your scene timing.",
    theoryTag: "Production Pipeline",
    guidePrompt:
      "Explain the Produce workflow: when should I use exact score synthesis versus Lyria 3 orchestral audio?",
  },
  "studio.mode.analyze": {
    id: "studio.mode.analyze",
    domain: "studio",
    title: "Analyze Workspace",
    brief: "Inspect live perturbations, Gottman dyads, and P57 dialectic topology.",
    theory:
      "Maps dramatic conflict mathematically using Thom cusp catastrophes, interpersonal Ising coupling J, and Lacanian discourse shifts.",
    theoryTag: "McKenney–Lacan",
    guidePrompt:
      "Explain what the Analyze panels measure in my current scene and how they shape the music.",
  },
  "studio.mode.review": {
    id: "studio.mode.review",
    domain: "studio",
    title: "Review & Export Workspace",
    brief: "Audit practicum quality, 17-genre QA scores, master timeline, and downloads.",
    theory:
      "Evaluates voice-leading cleanliness, cadence resolution, and stylistic authenticity across your multi-scene dramatic suite.",
    theoryTag: "Conservatory QA",
    guidePrompt:
      "How do I interpret the Practicum Quality and 17-Genre QA Jury scores for my piece?",
  },
  "studio.mode.all": {
    id: "studio.mode.all",
    domain: "studio",
    title: "All Panels View",
    brief: "Show Compose, Produce, Analyze, and Review sections together in one scroll.",
    theory:
      "Useful on ultra-wide displays when comparing psychometric derivations side-by-side with mixer controls and QA metrics.",
    theoryTag: "Studio Workflow",
    guidePrompt:
      "When should I use All Panels versus Pin Score Split in the Studio?",
  },
  "studio.scoreSplit": {
    id: "studio.scoreSplit",
    domain: "studio",
    title: "Pin Score Split",
    brief: "Keep the live engraved sheet music pinned side-by-side while mixing or analyzing.",
    theory:
      "Lets you watch harmonic voicings, measure derivations, and catastrophe cusps update in real time while adjusting sliders in Produce or Analyze.",
    theoryTag: "Engraving",
    guidePrompt:
      "How can I watch my engraved score update while tweaking psychometrics or the audio mixer?",
  },
  "studio.transport.play": {
    id: "studio.transport.play",
    domain: "studio",
    title: "Play / Pause Active Scene",
    brief: "Start or pause synchronized score playback (Space). Use ←/[ and →/] to step measures, Esc to exit focus, and ? for all shortcuts.",
    theory:
      "Drives the live score playhead across measures so you can hear how psychometrics, articulation, and cast voices align beat-by-beat. The measure range jumper auto-scrolls to follow playback.",
    theoryTag: "Transport",
    shortcut: "Space",
    guidePrompt:
      "What audio source is currently playing in my Studio transport, and what keyboard shortcuts are available?",
  },
  "studio.transport.stop": {
    id: "studio.transport.stop",
    domain: "studio",
    title: "Stop & Rewind",
    brief: "Halt playback immediately and return the playhead to measure 1.",
    theory:
      "Resets all active synth voices, reverb tails, and synchronized dialogue cue positions cleanly to the downbeat.",
    theoryTag: "Transport",
    guidePrompt:
      "How does the transport synchronize voice cues with the engraved musical measures?",
  },
  "studio.transport.scene": {
    id: "studio.transport.scene",
    domain: "studio",
    title: "Active Scene Switcher",
    brief: "Jump between acts and scenes while preserving continuity and cached audio.",
    theory:
      "Each scene inherits emotional inertia (γ) from the previous movement, creating a continuous dramatic arc across the full play.",
    theoryTag: "Multi-Act Continuity",
    guidePrompt:
      "How does emotional continuity carry over between scenes in my current play?",
  },
  "studio.transport.fullScore": {
    id: "studio.transport.fullScore",
    domain: "studio",
    title: "Full-Screen Engraved Score",
    brief: "Open the concert-layout engraved score in an unobstructed full-screen modal.",
    theory:
      "Ideal for conductor study, measure-by-measure inspection, and verifying clef, dynamic, and articulation engraving before printing.",
    theoryTag: "Engraving",
    guidePrompt:
      "What notation details can I inspect in the full-screen engraved score view?",
  },
  "studio.transport.renderSuite": {
    id: "studio.transport.renderSuite",
    domain: "studio",
    title: "Render Orchestral Suite",
    brief: "Generate high-fidelity Lyria 3 orchestral audio for the active play or scene.",
    theory:
      "Compiles your genre style, harmonic progression, cast instrumentation, and psychometric trajectory into a rich studio-mastered orchestral prompt.",
    theoryTag: "AI Orchestration",
    guidePrompt:
      "Before I click Render Suite, check my current Studio settings and suggest any improvements for the best orchestral output.",
  },

  // =========================================================================
  // STUDIO COMPOSE & SETUP PARAMETERS
  // =========================================================================
  "studio.style": {
    id: "studio.style",
    domain: "studio",
    title: "Orchestration Genre & Style",
    brief: "Choose one of 17 musical idioms; automatically adapts ensemble instruments and room.",
    theory:
      "Sets idiomatic harmonic vocabulary, default meter, acoustic hall impulse, and genre-authentic instrument voicings (with one-click cast revert).",
    theoryTag: "Orchestration",
    guidePrompt:
      "Compare my current orchestration genre with two other styles that would fit this play's mood.",
  },
  "studio.keyRoot": {
    id: "studio.keyRoot",
    domain: "studio",
    title: "Key Signature & Tonal Center",
    brief: "Set the tonic pitch center governing harmony, modulations, and voice ranges.",
    theory:
      "Determines the harmonic gravity of every cadence; modal shifts under high Trauma or Real-register tension pivot relative to this tonal root.",
    theoryTag: "Harmonic Theory",
    guidePrompt:
      "Is my current key signature well-suited for my cast's vocal registers and dramatic mood?",
  },
  "studio.timeSignature": {
    id: "studio.timeSignature",
    domain: "studio",
    title: "Meter & Time Signature",
    brief: "Define beats per measure and metric pulse across the engraved score.",
    theory:
      "Compound meters (6/8, 9/8) add lyrical sway; asymmetrical meters (5/4, 7/8) heighten psychological unease and Lacanian Real disruption.",
    theoryTag: "Rhythmic Structure",
    guidePrompt:
      "How would changing the time signature alter the dramatic feel of my current scene?",
  },
  "studio.barCount": {
    id: "studio.barCount",
    domain: "studio",
    title: "Scene Measure Length",
    brief: "Set how many engraved measures span the active scene (4 to 256 bars).",
    theory:
      "Controls pacing and phrase breathing room: choose 96, 128, 192, or 256 bars for extended symphonic arcs, or shorter lengths for tight dramatic compression.",
    theoryTag: "Form & Pacing",
    guidePrompt:
      "What measure count works best for the number of dialogue lines in my active scene?",
  },
  "studio.language": {
    id: "studio.language",
    domain: "studio",
    title: "Performance Language",
    brief: "Choose the spoken and sung language for dramatic cast voices and lyrics.",
    theory:
      "Adapts prosody, phonetic phrasing, and dramatic TTS inflection across all cast soloists while preserving musical rhythm.",
    theoryTag: "Vocal Prosody",
    guidePrompt:
      "How does Performance Language affect dramatic cast voice rendering and sung lyrics?",
  },
  "studio.calculusAuthority": {
    id: "studio.calculusAuthority",
    domain: "studio",
    title: "Calculus Authority (κ)",
    brief: "Blend between pure genre convention (0%) and strict psychometric calculus (100%).",
    theory:
      "At low κ, idiomatic genre patterns lead; at high κ, McKenney–Lacan tensors, Thom cusp ruptures, and Ising coupling override harmony, rhythm, and dissonance directly.",
    theoryTag: "McKenney–Lacan",
    guidePrompt:
      "Explain what Calculus Authority κ is doing at my current setting and when I should raise or lower it.",
  },
  "studio.engravingTier": {
    id: "studio.engravingTier",
    domain: "studio",
    title: "Engraving Detail Tier",
    brief: "Choose Concert (clean notation), Symbolic (MPN glyphs), or Full analytical overlay.",
    theory:
      "Concert matches classical publishing clarity; Symbolic adds Lacanian register markers and cusp icons; Full exposes voice-leading and tension annotations.",
    theoryTag: "Engraving",
    guidePrompt:
      "What do the extra symbols in Symbolic and Full engraving tiers mean on my sheet music?",
  },
  "studio.trauma": {
    id: "studio.trauma",
    domain: "studio",
    title: "Trauma Index (R)",
    brief: "Raise emotional rupture, harmonic dissonance, and dramatic dynamic peaks.",
    theory:
      "Maps directly onto the Lacanian Real and Thom catastrophe splitting factor: high Trauma triggers tritone tension, sharp accents, and sudden registral leaps.",
    theoryTag: "Catastrophe Dynamics",
    guidePrompt:
      "How is my current Trauma value affecting the chords, dynamics, and catastrophe cusps in this scene?",
  },
  "studio.entropy": {
    id: "studio.entropy",
    domain: "studio",
    title: "Entropy Index (H)",
    brief: "Control rhythmic unpredictability, syncopation, and motivic fragmentation.",
    theory:
      "Shannon entropy of pitch-class and rhythmic intervals: low entropy yields steady, hymn-like order; high entropy fractures meter into agitated counterpoint.",
    theoryTag: "Information Theory",
    guidePrompt:
      "Explain how Entropy shapes rhythm and counterpoint in my current scene.",
  },
  "studio.stability": {
    id: "studio.stability",
    domain: "studio",
    title: "Stability & Grounding",
    brief: "Anchor harmonic resolution, consonant voicings, and steady tonal cadence.",
    theory:
      "Counterbalances Trauma and Entropy by pulling dissonant voices back toward tonic pedals, diatonic resolutions, and calm legato phrasing.",
    theoryTag: "Harmonic Theory",
    guidePrompt:
      "How do Stability, Trauma, and Entropy balance each other in the McKenney–Lacan engine?",
  },
  "studio.rsi": {
    id: "studio.rsi",
    domain: "studio",
    title: "Lacanian RSI Registers",
    brief: "Balance Real (rupture), Symbolic (law/form), and Imaginary (lyrical reflection).",
    theory:
      "Borromean triad governing compositional texture: Real drives visceral fracture, Symbolic enforces contrapuntal structure, and Imaginary blooms into lush melodic symmetry.",
    theoryTag: "McKenney–Lacan",
    guidePrompt:
      "Analyze my current Real, Symbolic, and Imaginary balance and explain how it sounds musically.",
  },
  "studio.castDiscModal": {
    id: "studio.castDiscModal",
    domain: "studio",
    title: "DISC Fit & Timbre Audition",
    brief: "Match each character's behavioral archetype to compatible instruments and preview live.",
    theory:
      "High-Dominance roles resonate with brass and bold percussion; Influence favors agile winds; Steadiness anchors warm strings; Compliance shines in articulate keyboard and chamber voices.",
    theoryTag: "DISC Casting",
    guidePrompt:
      "Review my current cast's DISC profiles and recommend the most dramatic instrument pairings.",
  },
  "studio.castPsychometricDrawer": {
    id: "studio.castPsychometricDrawer",
    domain: "studio",
    title: "Character Psychometric Editor",
    brief: "Tune this character's vocal acoustics, Lacanian discourse, DISC, OCEAN, and biases.",
    theory:
      "Supports live State A vs. State B counterfactual comparisons so you can hear the exact harmonic and melodic divergence caused by a psychological shift.",
    theoryTag: "McKenney–Lacan",
    guidePrompt:
      "Show me how to use the Character Psychometric Editor and A/B Counterfactual comparison effectively.",
  },
  "studio.castVocalRole": {
    id: "studio.castVocalRole",
    domain: "studio",
    title: "Character Vocal Mode",
    brief: "Choose spoken drama, operatic singing, art song, recitative, or sprechstimme.",
    theory:
      "Determines whether the character's lines are rendered as theatrical dialogue over underscore or pitched vocal staves integrated into the score.",
    theoryTag: "Vocal Casting",
    guidePrompt:
      "Explain the difference between the vocal performance modes for my cast characters.",
  },
  "studio.scoreCanvas": {
    id: "studio.scoreCanvas",
    domain: "studio",
    title: "Live Engraved Score",
    brief: "Click any measure to inspect its derivation, play from that bar, or audit harmony.",
    theory:
      "Real-time VexFlow engraving synchronized to your dialogue cues, showing dynamics, articulations, catastrophe ruptures, and voice-leading.",
    theoryTag: "Engraving",
    guidePrompt:
      "How do I read the measure annotations and click-to-inspect derivations on the engraved score?",
  },

  // =========================================================================
  // AUDIO MIXER
  // =========================================================================
  "studio.mixer.master": {
    id: "studio.mixer.master",
    domain: "studio",
    title: "Master Mix & Stem Balance",
    brief: "Balance orchestral underscore, dramatic voices, acoustic reverb, and master loudness.",
    theory:
      "Dialogue auto-ducking gently lowers the orchestral bed when actors speak, preserving theatrical intelligibility without losing symphonic weight.",
    theoryTag: "Audio Mixing",
    guidePrompt:
      "What mixer settings give the cleanest balance between dramatic cast voices and the orchestral score?",
  },
  "studio.mixer.ducking": {
    id: "studio.mixer.ducking",
    domain: "studio",
    title: "Voice-Over Auto-Ducking",
    brief: "Automatically attenuate orchestral volume whenever a character speaks.",
    theory:
      "Models film-scoring sidechain compression so spoken dialogue cuts effortlessly through dense brass and string climaxes.",
    theoryTag: "Audio Mixing",
    guidePrompt:
      "How much auto-ducking should I use for dramatic spoken theatre versus sung opera?",
  },
  "studio.mixer.hall": {
    id: "studio.mixer.hall",
    domain: "studio",
    title: "Acoustic Hall Space",
    brief: "Place your ensemble in a dry chamber room, concert hall, or resonant cathedral.",
    theory:
      "Convolution acoustic space shapes early reflections and decay tail—intimate rooms suit chamber drama while wide halls elevate full symphony scores.",
    theoryTag: "Acoustics",
    guidePrompt:
      "Which acoustic hall preset best matches my current orchestration genre?",
  },

  // =========================================================================
  // PSYCHOMETRIC DRAWER, PERTURBATION PODIUM & DIALECTICS
  // =========================================================================
  "psychometric.abCompare": {
    id: "psychometric.abCompare",
    domain: "psychometric",
    title: "A/B Counterfactual Comparison",
    brief: "Toggle between Baseline (A) and Counterfactual (B) to hear psychometric changes.",
    theory:
      "Measures empirical Pitch Δ, Dissonance Δ, Scansion shifts, and Spectral Tilt so you can verify how a character's psyche alters the score before committing.",
    theoryTag: "Counterfactual Calculus",
    guidePrompt:
      "Explain what the Pitch Δ, Dissonance Δ, and Scansion metrics mean in the A/B Counterfactual bar.",
  },
  "psychometric.discourse": {
    id: "psychometric.discourse",
    domain: "psychometric",
    title: "Lacanian Discourse Structure",
    brief: "Select Master, University, Hysteric, or Analyst discourse to govern melodic law.",
    theory:
      "Each quarter-turn matheme restructures musical authority: Master commands bold cadences, University builds systematic sequences, Hysteric questions via chromatic tension, and Analyst listens through open intervals.",
    theoryTag: "McKenney–Lacan",
    guidePrompt:
      "Explain how the four Lacanian Discourses (Master, University, Hysteric, Analyst) change a character's music.",
  },
  "psychometric.disc": {
    id: "psychometric.disc",
    domain: "psychometric",
    title: "DISC Behavioral Vector",
    brief: "Shape Dominance, Influence, Steadiness, and Compliance for character phrasing.",
    theory:
      "Translates behavioral psychology into articulation, velocity, ornamental buoyancy, and rhythmic quantization.",
    theoryTag: "DISC Casting",
    guidePrompt:
      "How do the four DISC sliders change this character's melodic phrasing and dynamics?",
  },
  "psychometric.ocean": {
    id: "psychometric.ocean",
    domain: "psychometric",
    title: "Big Five (OCEAN) & GRU Gates",
    brief: "Tune personality dimensions that control harmonic extensions and memory gates.",
    theory:
      "Openness drives the GRU reset gate (r) for harmonic exploration; Conscientiousness drives the update gate (z) for crisp rhythmic lock; Neuroticism introduces vibrato tremor and rubato.",
    theoryTag: "Cybernetic Psychometrics",
    guidePrompt:
      "How do the Big Five OCEAN traits and GRU reset/update gates affect musical continuity?",
  },
  "psychometric.darkTriad": {
    id: "psychometric.darkTriad",
    domain: "psychometric",
    title: "Dark Triad Chromatic Operators",
    brief: "Inject chromatic enclosure, registral dominance, or tritone fracture into a role.",
    theory:
      "Machiavellianism weaves sly semitone enclosures; Narcissism asserts octave registral dominance; Psychopathy introduces stark tritone cuts and dry staccato.",
    theoryTag: "Chromatic Operators",
    guidePrompt:
      "Explain how Dark Triad sliders introduce specific chromatic intervals and articulations.",
  },
  "psychometric.biases": {
    id: "psychometric.biases",
    domain: "psychometric",
    title: "Cognitive Bias Modulators",
    brief: "Add musical motifs like ostinato pitch lock, pedal gravity, or rhythmic haste.",
    theory:
      "Encodes human decision biases as compositional gestures: Confirmation loops ostinatos, Anchoring holds pedal tones, Scarcity compresses rhythm, and Sunk Cost repeats obsessive motifs.",
    theoryTag: "Cognitive Motifs",
    guidePrompt:
      "Give me examples of how Cognitive Bias modulators like Anchoring and Sunk Cost sound in a score.",
  },
  "psychometric.perturbation": {
    id: "psychometric.perturbation",
    domain: "psychometric",
    title: "Live Perturbation Podium",
    brief: "Inject dramatic shocks at specific measures and observe ripple effects across acts.",
    theory:
      "Simulates Thom cusp bifurcations and multi-act emotional inertia (γ) so a betrayal or revelation in Act I reverberates harmonically in Act III.",
    theoryTag: "Catastrophe Dynamics",
    guidePrompt:
      "How do I trigger a perturbation event and inspect its counterfactual ripple across scenes?",
  },
  "psychometric.gottman": {
    id: "psychometric.gottman",
    domain: "psychometric",
    title: "Gottman Dyad Matrix & Ising J",
    brief: "Inspect emotional coupling, criticism/contempt friction, and repair attempts between pairs.",
    theory:
      "Models interpersonal dialogue as a spin-lattice Ising coupling J: positive J pulls characters into consonant ensemble swells, while negative J drives ironic counterpoint.",
    theoryTag: "Ising & Dialectics",
    guidePrompt:
      "Explain how Ising Coupling (J) and the Gottman Dyad Matrix shape interactions between characters in this scene.",
  },
  "psychometric.dialectic": {
    id: "psychometric.dialectic",
    domain: "psychometric",
    title: "P57 Dialectic Topology",
    brief: "Visualize discourse rotations, tension attractors, and phase trajectories over time.",
    theory:
      "Tracks how speakers orbit stability basins and cross catastrophe folds as dramatic power shifts across the scene.",
    theoryTag: "Dialectic Topology",
    guidePrompt:
      "Help me read the P57 Dialectic Topology graph for my current scene.",
  },

  // =========================================================================
  // 4-STEP ORCHESTRATION WIZARD
  // =========================================================================
  "wizard.stepper": {
    id: "wizard.stepper",
    domain: "wizard",
    title: "4-Step Orchestration Wizard",
    brief: "Move step-by-step from script intake to cast allocation, musical palette, and render.",
    theory:
      "Your active step is preserved automatically as you configure characters, DISC instruments, and orchestral mood before handing off to the full Studio.",
    theoryTag: "Guided Workflow",
    guidePrompt:
      "Walk me through the 4-Step Orchestration Wizard and tell me what to focus on in my current step.",
  },
  "wizard.scriptIntake": {
    id: "wizard.scriptIntake",
    domain: "wizard",
    title: "Dramatic Script Intake",
    brief: "Paste, upload, or load a canonical play to extract scenes and speaking characters.",
    theory:
      "Automatically parses act/scene headings, speaker turns, and dramatic tension cues into a structured multi-movement cue sheet.",
    theoryTag: "Script Parsing",
    guidePrompt:
      "How should I format a play script so the Wizard parses scenes and characters accurately?",
  },
  "wizard.castAllocation": {
    id: "wizard.castAllocation",
    domain: "wizard",
    title: "Cast & DISC Allocation Ledger",
    brief: "Review each character's psychometric archetype, orchestral instrument, and voice.",
    theory:
      "Ensures every speaking role has a distinct timbral lane and register so ensemble counterpoint remains clear when voices overlap.",
    theoryTag: "DISC Casting",
    guidePrompt:
      "Check my Wizard cast allocation and tell me if any two characters clash in instrument register.",
  },
  "wizard.palette": {
    id: "wizard.palette",
    domain: "wizard",
    title: "Musical Palette, Epoch & Mode Presets",
    brief: "Apply Historical Epoch or Church Mode quick-presets, choose genre, key, meter, and length (up to 256 bars).",
    theory:
      "Establishes the global sonic world with Music Only as the default render mode—every scene can later be refined individually inside the Studio.",
    theoryTag: "Orchestration",
    guidePrompt:
      "Recommend a Historical Epoch or musical palette (genre, key, meter) that fits the dramatic tone of my play.",
  },

  // =========================================================================
  // VOICE LAB
  // =========================================================================
  "voicelab.recorder": {
    id: "voicelab.recorder",
    domain: "voicelab",
    title: "Acoustic Voice Capture",
    brief: "Record from your microphone or upload a short speech sample for DSP profiling.",
    theory:
      "Extracts fundamental pitch contour (F0), formant warmth, jitter/shimmer, and prosodic tempo directly in your browser.",
    theoryTag: "Acoustic DSP",
    guidePrompt:
      "How long should my Voice Lab recording be for the most accurate psychometric and acoustic profile?",
  },
  "voicelab.radar": {
    id: "voicelab.radar",
    domain: "voicelab",
    title: "Acoustic-to-RSI & DISC Radar",
    brief: "See how vocal prosody maps onto Lacanian RSI registers and DISC archetypes.",
    theory:
      "Connects measurable vocal features—pitch variance, spectral centroid, and speech cadence—to character psychometrics and orchestral timbre recommendations.",
    theoryTag: "Acoustic Psychometrics",
    guidePrompt:
      "Explain how Voice Lab converts my vocal pitch and energy into RSI and DISC scores.",
  },
  "voicelab.casting": {
    id: "voicelab.casting",
    domain: "voicelab",
    title: "Cast Profile Assignment",
    brief: "Apply an analyzed acoustic profile directly to any character in your active Studio play.",
    theory:
      "Transfers both the vocal timbre alignment and derived psychometric traits into the Studio cast matrix.",
    theoryTag: "Vocal Casting",
    guidePrompt:
      "How do I assign a Voice Lab acoustic profile to a character in my Studio play?",
  },

  // =========================================================================
  // SCRIPT LIBRARY & FILE VAULT
  // =========================================================================
  "library.import": {
    id: "library.import",
    domain: "library",
    title: "Import & Parse Play Script",
    brief: "Upload a .txt, .md, or screenplay file or paste raw dramatic dialogue.",
    theory:
      "Detects acts, scenes, stage directions, and cast lists automatically so you can jump straight into orchestral scoring.",
    theoryTag: "Script Library",
    guidePrompt:
      "What file formats can I import into the Script Library, and how does scene detection work?",
  },
  "library.canonical": {
    id: "library.canonical",
    domain: "library",
    title: "Canonical Plays & Complete KJV Bible",
    brief: "Browse curated plays, Recently Opened works, and all 66 books of the complete KJV Bible (1,189 chapters, 31,102 verses).",
    theory:
      "No text is truncated. Use Prev/Next or arrow keys on the chapter jump strip (auto-centered), or hand any book and chapter directly to the Academy.",
    theoryTag: "Repertoire",
    guidePrompt:
      "How do I open a full KJV Bible chapter and compare it across eras in the Academy?",
  },
  "vault.uploads": {
    id: "vault.uploads",
    domain: "vault",
    title: "Large File & Media Vault",
    brief: "Store manuscripts, stems, or exports up to 2 GiB per file (126.6 MiB chunked cloud profile fallback).",
    theory:
      "Includes one-click Copy OT, Copy NT, and Copy Full KJV Bible buttons, Newest/Largest/Name sorting, and Clear search & filter on empty results.",
    theoryTag: "Media Vault",
    guidePrompt:
      "What file size limits apply in the Vault, and how do I copy the complete KJV Bible into it?",
  },
  "vault.exports": {
    id: "vault.exports",
    domain: "vault",
    title: "Archival Exports & Stems",
    brief: "Download engraved scores, MIDI, MusicXML, and rendered WAV/MP3 audio masters.",
    theory:
      "Preserves full notation fidelity for Dorico/Sibelius/MuseScore and broadcast-ready audio stems for external DAWs.",
    theoryTag: "Export Formats",
    guidePrompt:
      "Explain the differences between exporting MIDI, MusicXML, PDF, and rendered audio stems.",
  },

  // =========================================================================
  // CHURCH MUSIC EVOLUTION & MODAL ACADEMY
  // =========================================================================
  "academy.timeline": {
    id: "academy.timeline",
    domain: "library",
    title: "Chronological Musical Timeline",
    brief: "Trace sacred and liturgical music across six historical eras, from Ancient Greek tetrachords to Modern Modal.",
    theory:
      "Shows how tuning systems, modal finals, and polyphonic rules evolved into functional major/minor tonality and modern harmonic color.",
    theoryTag: "Modal History",
    guidePrompt:
      "Summarize how Gregorian church modes evolved into Renaissance polyphony and Baroque tonality.",
  },
  "academy.modeLab": {
    id: "academy.modeLab",
    domain: "library",
    title: "Mode Lab: Dorian vs Phrygian",
    brief: "Audition Dorian and Phrygian side-by-side with live audio previews and liturgical notes.",
    theory:
      "Illustrates how the raised 6th of Dorian evokes steadfast resolve while the lowered 2nd half-step drop of Phrygian imparts penitential humility (e.g., Philippians 2:5–11).",
    theoryTag: "Church Modes",
    guidePrompt:
      "Explain the interval and emotional difference between Dorian and Phrygian on Philippians 2:5–11.",
  },
  "academy.compare": {
    id: "academy.compare",
    domain: "library",
    title: "Compare a Book Across Eras",
    brief: "Read full Bible chapters side-by-side with sticky era headers, Expand full chapter, Copy Link, and Copy Text.",
    theory:
      "Click Dorian vs Phrygian to jump straight to the classic contrast, or Conduct This Epoch to launch the Studio pre-seeded with the active passage.",
    theoryTag: "Comparative Analysis",
    guidePrompt:
      "How do I share an Academy comparison link or send a passage straight into Studio?",
  },
} as const satisfies Record<string, HelpTipEntry>;

export type HelpTipId = keyof typeof HELP_TIPS_REGISTRY;

export function getHelpTip(id: HelpTipId): HelpTipEntry {
  return HELP_TIPS_REGISTRY[id];
}
