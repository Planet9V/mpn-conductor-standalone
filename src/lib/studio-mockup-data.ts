import type { PlayScene, ActorConfig } from "@/lib/psychometric-calculus";

export type KanbanStageId = "script" | "scored" | "lyria" | "mastered";

export type CardDensity = "small" | "large" | "list";

export type ViewportPreset = "fluid" | "desktop" | "tablet" | "phone";

export type SortField = "order" | "trauma" | "tempo" | "title";

export type RegisterFilter = "all" | "Real" | "Symbolic" | "Imaginary";

export interface StudioSceneCard {
  id: string;
  order: number;
  act: string;
  sceneNumber: string;
  title: string;
  stage: KanbanStageId;
  register: "Real" | "Symbolic" | "Imaginary";
  trauma: number;
  entropy: number;
  stability: number;
  tempo: number;
  keySignature: string;
  timeSignature: string;
  styleName: string;
  durationSec: number;
  hasLyriaAudio: boolean;
  hasVoices: boolean;
  cuspBifurcation: boolean;
  excerpt: string;
  cast: Array<{
    name: string;
    instrument: string;
    voice: string;
  }>;
  rsi: { real: number; symbolic: number; imaginary: number };
}

export interface StudioModuleCard {
  id: string;
  order: number;
  category: "composition" | "audio" | "analysis" | "staging";
  title: string;
  subtitle: string;
  statusLabel: string;
  primaryMetricLabel: string;
  primaryMetricValue: string;
  secondaryDetail: string;
  hoverSummary: string;
  hoverMetrics: Array<{ label: string; value: string }>;
  actionLabel: string;
  defaultCollapsed?: boolean;
}

export const KANBAN_LANES: Array<{
  id: KanbanStageId;
  title: string;
  hint: string;
}> = [
  {
    id: "script",
    title: "Script & Cast",
    hint: "Parsed dialogue and instrument assignments",
  },
  {
    id: "scored",
    title: "Scored & Engraved",
    hint: "McKenney-Lacan calculus mapped to staves",
  },
  {
    id: "lyria",
    title: "Lyria 3 & Voices",
    hint: "Orchestral master and dramatic voices rendered",
  },
  {
    id: "mastered",
    title: "Ready to Export",
    hint: "Auditioned, balanced, and archived",
  },
];

const CURATED_FALLBACK_SCENES: StudioSceneCard[] = [
  {
    id: "mac-1-3",
    order: 1,
    act: "Act I",
    sceneNumber: "Scene 3",
    title: "The Blasted Heath Prophecy",
    stage: "mastered",
    register: "Imaginary",
    trauma: 0.48,
    entropy: 0.67,
    stability: 0.56,
    tempo: 94,
    keySignature: "D Minor",
    timeSignature: "6/8",
    styleName: "Symphonic Tragedy",
    durationSec: 46,
    hasLyriaAudio: true,
    hasVoices: true,
    cuspBifurcation: false,
    excerpt:
      "So foul and fair a day I have not seen. Speak, if you can: what are you?",
    cast: [
      { name: "Macbeth", instrument: "Solo Cello", voice: "Algenib" },
      { name: "Banquo", instrument: "French Horn", voice: "Charon" },
      { name: "First Witch", instrument: "Bass Clarinet", voice: "Despina" },
    ],
    rsi: { real: 0.24, symbolic: 0.31, imaginary: 0.45 },
  },
  {
    id: "mac-1-7",
    order: 2,
    act: "Act I",
    sceneNumber: "Scene 7",
    title: "If It Were Done When 'Tis Done",
    stage: "lyria",
    register: "Symbolic",
    trauma: 0.64,
    entropy: 0.58,
    stability: 0.47,
    tempo: 82,
    keySignature: "C Minor",
    timeSignature: "4/4",
    styleName: "Chamber Noir",
    durationSec: 54,
    hasLyriaAudio: true,
    hasVoices: false,
    cuspBifurcation: false,
    excerpt:
      "He's here in double trust: first, as I am his kinsman and his subject, strong both against the deed.",
    cast: [
      { name: "Macbeth", instrument: "Solo Cello", voice: "Algenib" },
      { name: "Lady Macbeth", instrument: "Violin I", voice: "Aoede" },
    ],
    rsi: { real: 0.31, symbolic: 0.46, imaginary: 0.23 },
  },
  {
    id: "mac-2-1",
    order: 3,
    act: "Act II",
    sceneNumber: "Scene 1",
    title: "The Vision of the Dagger",
    stage: "lyria",
    register: "Real",
    trauma: 0.89,
    entropy: 0.84,
    stability: 0.21,
    tempo: 118,
    keySignature: "F# Minor",
    timeSignature: "5/4",
    styleName: "Symphonic Tragedy",
    durationSec: 62,
    hasLyriaAudio: true,
    hasVoices: true,
    cuspBifurcation: true,
    excerpt:
      "Is this a dagger which I see before me, the handle toward my hand? Come, let me clutch thee.",
    cast: [
      { name: "Macbeth", instrument: "Solo Cello", voice: "Algenib" },
      { name: "Banquo", instrument: "French Horn", voice: "Charon" },
    ],
    rsi: { real: 0.54, symbolic: 0.21, imaginary: 0.25 },
  },
  {
    id: "mac-3-4",
    order: 4,
    act: "Act III",
    sceneNumber: "Scene 4",
    title: "The Banquet & Banquo's Ghost",
    stage: "scored",
    register: "Real",
    trauma: 0.93,
    entropy: 0.91,
    stability: 0.16,
    tempo: 132,
    keySignature: "G Minor",
    timeSignature: "7/8",
    styleName: "Expressionist Pit",
    durationSec: 58,
    hasLyriaAudio: false,
    hasVoices: false,
    cuspBifurcation: true,
    excerpt:
      "Thou canst not say I did it: never shake thy gory locks at me!",
    cast: [
      { name: "Macbeth", instrument: "Solo Cello", voice: "Algenib" },
      { name: "Lady Macbeth", instrument: "Violin I", voice: "Aoede" },
      { name: "Lennox", instrument: "Oboe", voice: "Fenrir" },
    ],
    rsi: { real: 0.61, symbolic: 0.22, imaginary: 0.17 },
  },
  {
    id: "mac-5-1",
    order: 5,
    act: "Act V",
    sceneNumber: "Scene 1",
    title: "Out, Damned Spot",
    stage: "scored",
    register: "Imaginary",
    trauma: 0.81,
    entropy: 0.74,
    stability: 0.29,
    tempo: 66,
    keySignature: "B Minor",
    timeSignature: "3/4",
    styleName: "Minimalist Glass",
    durationSec: 49,
    hasLyriaAudio: false,
    hasVoices: true,
    cuspBifurcation: false,
    excerpt:
      "Out, damned spot! Out, I say! Hell is murky. Yet who would have thought the old man to have had so much blood in him.",
    cast: [
      { name: "Lady Macbeth", instrument: "Violin I", voice: "Aoede" },
      { name: "Doctor", instrument: "Viola", voice: "Orus" },
    ],
    rsi: { real: 0.37, symbolic: 0.21, imaginary: 0.42 },
  },
  {
    id: "mac-5-5",
    order: 6,
    act: "Act V",
    sceneNumber: "Scene 5",
    title: "Tomorrow, and Tomorrow, and Tomorrow",
    stage: "script",
    register: "Symbolic",
    trauma: 0.76,
    entropy: 0.49,
    stability: 0.42,
    tempo: 60,
    keySignature: "D Minor",
    timeSignature: "4/4",
    styleName: "Elegiac Strings",
    durationSec: 52,
    hasLyriaAudio: false,
    hasVoices: false,
    cuspBifurcation: false,
    excerpt:
      "Out, out, brief candle! Life's but a walking shadow, a poor player that struts and frets his hour upon the stage.",
    cast: [
      { name: "Macbeth", instrument: "Solo Cello", voice: "Algenib" },
      { name: "Seyton", instrument: "Bassoon", voice: "Fenrir" },
    ],
    rsi: { real: 0.34, symbolic: 0.44, imaginary: 0.22 },
  },
];

function dominantRegisterOf(rsi: {
  real: number;
  symbolic: number;
  imaginary: number;
}): "Real" | "Symbolic" | "Imaginary" {
  if (rsi.real >= rsi.symbolic && rsi.real >= rsi.imaginary) return "Real";
  if (rsi.symbolic >= rsi.imaginary) return "Symbolic";
  return "Imaginary";
}

/**
 * Builds Studio scene cards from live Studio context when enough scenes exist,
 * seamlessly enriching with curated Shakespeare scenes so every Kanban lane
 * and filter state can be interactively tested during review.
 */
export function buildStudioMockupScenes(
  liveScenes: PlayScene[],
  liveActors: ActorConfig[],
  renderedMusicKeys: Set<string>,
  renderedVoiceKeys: Set<string>
): StudioSceneCard[] {
  if (!liveScenes || liveScenes.length < 3) {
    return CURATED_FALLBACK_SCENES;
  }

  const mapped: StudioSceneCard[] = liveScenes.slice(0, 8).map((sc, idx) => {
    const psych = sc.psychometrics ?? {
      trauma: 0.55,
      entropy: 0.52,
      stability: 0.48,
      rsi: { real: 0.34, symbolic: 0.33, imaginary: 0.33 },
    };
    const key = sc.id ?? `scene-${idx}`;
    const hasLyria = renderedMusicKeys.has(key);
    const hasVoices = renderedVoiceKeys.has(key);
    const stage: KanbanStageId =
      hasLyria && hasVoices
        ? "mastered"
        : hasLyria || hasVoices
        ? "lyria"
        : idx % 2 === 0
        ? "scored"
        : "script";

    const firstLine = sc.dialogueLines[0]?.text || sc.intro || sc.setting || sc.title;
    const castNames = Array.from(
      new Set(sc.dialogueLines.map((d) => d.speaker).filter(Boolean))
    ).slice(0, 4);

    const cast =
      castNames.length > 0
        ? castNames.map((speaker, sIdx) => {
            const matched = liveActors.find(
              (a) => a.name.toLowerCase() === speaker.toLowerCase()
            );
            return {
              name: speaker,
              instrument: matched?.instrumentId
                ? matched.instrumentId.replace(/_/g, " ")
                : sIdx === 0
                ? "Solo Cello"
                : "Violin I",
              voice: matched?.voiceName || "Algenib",
            };
          })
        : liveActors.slice(0, 3).map((a) => ({
            name: a.name,
            instrument: a.instrumentId.replace(/_/g, " "),
            voice: a.voiceName || "Algenib",
          }));

    return {
      id: key,
      order: idx + 1,
      act: sc.act || `Act ${Math.floor(idx / 2) + 1}`,
      sceneNumber: sc.sceneNumber || `Scene ${idx + 1}`,
      title: sc.title || `Scene ${idx + 1}`,
      stage,
      register: dominantRegisterOf(psych.rsi),
      trauma: Number(psych.trauma.toFixed(2)),
      entropy: Number(psych.entropy.toFixed(2)),
      stability: Number(psych.stability.toFixed(2)),
      tempo: Math.round(64 + psych.trauma * 44 + psych.entropy * 26),
      keySignature: `${sc.keyRoot || "D"} ${psych.trauma > 0.55 ? "Minor" : "Major"}`,
      timeSignature: sc.timeSignature || "4/4",
      styleName: (sc.styleId || "symphonic_tragedy").replace(/_/g, " "),
      durationSec: Math.max(28, sc.dialogueLines.length * 8 + 20),
      hasLyriaAudio: hasLyria,
      hasVoices,
      cuspBifurcation: psych.trauma > 0.72 && psych.entropy > 0.65,
      excerpt: firstLine.slice(0, 140),
      cast,
      rsi: {
        real: Number(psych.rsi.real.toFixed(2)),
        symbolic: Number(psych.rsi.symbolic.toFixed(2)),
        imaginary: Number(psych.rsi.imaginary.toFixed(2)),
      },
    };
  });

  // Ensure every lane has at least one visible example on initial load
  if (mapped.length >= 4 && mapped.every((m) => m.stage === "script" || m.stage === "scored")) {
    mapped[0].stage = "mastered";
    mapped[0].hasLyriaAudio = true;
    mapped[0].hasVoices = true;
    mapped[1].stage = "lyria";
    mapped[1].hasLyriaAudio = true;
    mapped[2].stage = "scored";
    mapped[3].stage = "script";
  }

  return mapped;
}

export function buildInitialStudioModules(
  scene: StudioSceneCard
): StudioModuleCard[] {
  return [
    {
      id: "mod-lyria",
      order: 1,
      category: "audio",
      title: "Lyria 3 Orchestral Master",
      subtitle: "lyria-3-pro-preview · Cadence-synced MP3",
      statusLabel: scene.hasLyriaAudio ? "Saved to Archive" : "Ready to Render",
      primaryMetricLabel: "Duration",
      primaryMetricValue: `${scene.durationSec}s`,
      secondaryDetail: `${scene.styleName} in ${scene.keySignature}, ${scene.tempo} BPM`,
      hoverSummary:
        "Generates full orchestral stereo audio via Lyria 3 Pro, aligns to dramatic beat timing, and saves to browser cache and server archive.",
      hoverMetrics: [
        { label: "Engine", value: "Lyria 3 Pro" },
        { label: "Target Length", value: `${scene.durationSec}s` },
        { label: "Archive", value: scene.hasLyriaAudio ? "Synced" : "Pending" },
      ],
      actionLabel: scene.hasLyriaAudio ? "Audition Master" : "Render Lyria 3",
    },
    {
      id: "mod-voices",
      order: 2,
      category: "audio",
      title: "Multi-Voice Dramatic Cast",
      subtitle: `${scene.cast.length} speakers mapped to voice profiles`,
      statusLabel: scene.hasVoices ? "Rendered" : "Cue Sheet Ready",
      primaryMetricLabel: "Cast",
      primaryMetricValue: `${scene.cast.length} voices`,
      secondaryDetail: scene.cast
        .map((c) => `${c.name} (${c.voice})`)
        .join(" · "),
      hoverSummary:
        "Synthesizes line-by-line dramatic dialogue with per-line trauma pacing and exports a unified speech-first cue sheet for Lyria scoring.",
      hoverMetrics: [
        { label: "Lead Voice", value: scene.cast[0]?.voice ?? "Algenib" },
        { label: "Sync Mode", value: "Speech-First" },
        { label: "Status", value: scene.hasVoices ? "Saved" : "Queued" },
      ],
      actionLabel: scene.hasVoices ? "Play Dialogue" : "Render Voices",
    },
    {
      id: "mod-psych",
      order: 3,
      category: "analysis",
      title: "McKenney-Lacan Calculus",
      subtitle: `${scene.register} Register · Deterministic Engine`,
      statusLabel: scene.cuspBifurcation ? "Cusp Bifurcation" : "Stable Manifold",
      primaryMetricLabel: "Trauma / Entropy",
      primaryMetricValue: `${scene.trauma.toFixed(2)} / ${scene.entropy.toFixed(2)}`,
      secondaryDetail: `RSI ${Math.round(scene.rsi.real * 100)} / ${Math.round(
        scene.rsi.symbolic * 100
      )} / ${Math.round(scene.rsi.imaginary * 100)} · Stability ${scene.stability.toFixed(
        2
      )}`,
      hoverSummary:
        "Closed-form Shannon entropy, Borromean RSI simplex, Lyapunov exponent, and Thom cusp discriminant driving harmony and rhythm.",
      hoverMetrics: [
        { label: "Real (R)", value: scene.rsi.real.toFixed(2) },
        { label: "Symbolic (S)", value: scene.rsi.symbolic.toFixed(2) },
        { label: "Imaginary (I)", value: scene.rsi.imaginary.toFixed(2) },
      ],
      actionLabel: "Inspect Equations",
    },
    {
      id: "mod-cast",
      order: 4,
      category: "composition",
      title: "Ensemble & Timbre Patch",
      subtitle: "Tone.js synth mapping & acoustic profile",
      statusLabel: "Mapped",
      primaryMetricLabel: "Instruments",
      primaryMetricValue: `${scene.cast.length} staves`,
      secondaryDetail: scene.cast
        .map((c) => `${c.name} → ${c.instrument}`)
        .join(" · "),
      hoverSummary:
        "Assigns each character to an orchestral instrument and synth patch so preview playback matches the selected timbre preset.",
      hoverMetrics: [
        { label: "Meter", value: scene.timeSignature },
        { label: "Key", value: scene.keySignature },
        { label: "Tempo", value: `${scene.tempo} BPM` },
      ],
      actionLabel: "Edit Cast",
    },
    {
      id: "mod-script",
      order: 5,
      category: "staging",
      title: "Scene Libretto & Staging",
      subtitle: `${scene.act}, ${scene.sceneNumber} — ${scene.title}`,
      statusLabel: "Active Scene",
      primaryMetricLabel: "Excerpt",
      primaryMetricValue: `${scene.excerpt.split(/\s+/).length} words`,
      secondaryDetail: scene.excerpt,
      hoverSummary:
        "Edit spoken lines, stage directions, and cue markers directly. Changes immediately recompute McKenney-Lacan psychometric curves.",
      hoverMetrics: [
        { label: "Act", value: scene.act },
        { label: "Scene", value: scene.sceneNumber },
        { label: "Register", value: scene.register },
      ],
      actionLabel: "Edit Libretto",
      defaultCollapsed: true,
    },
    {
      id: "mod-continuity",
      order: 6,
      category: "analysis",
      title: "Multi-Act Continuity Chain",
      subtitle: "Cross-scene Lyapunov momentum & transitions",
      statusLabel: "Gamma 0.72",
      primaryMetricLabel: "Transition",
      primaryMetricValue: "Entr'acte 1.8s",
      secondaryDetail:
        "Carries harmonic tension and Borromean drift across consecutive scenes with loudness normalization.",
      hoverSummary:
        "Models dramatic momentum across scenes so Act II trauma carries smoothly into Act III cadences without abrupt tonal jumps.",
      hoverMetrics: [
        { label: "Carry-Over γ", value: "0.72" },
        { label: "Pause", value: "1.8s" },
        { label: "Loudness", value: "Normalized" },
      ],
      actionLabel: "Tune Transitions",
      defaultCollapsed: true,
    },
  ];
}

export function filterAndSortScenes(
  scenes: StudioSceneCard[],
  query: string,
  registerFilter: RegisterFilter,
  stageFilter: "all" | KanbanStageId,
  sortField: SortField
): StudioSceneCard[] {
  const q = query.trim().toLowerCase();
  const filtered = scenes.filter((sc) => {
    if (registerFilter !== "all" && sc.register !== registerFilter) return false;
    if (stageFilter !== "all" && sc.stage !== stageFilter) return false;
    if (!q) return true;
    return (
      sc.title.toLowerCase().includes(q) ||
      sc.act.toLowerCase().includes(q) ||
      sc.excerpt.toLowerCase().includes(q) ||
      sc.styleName.toLowerCase().includes(q) ||
      sc.cast.some(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.instrument.toLowerCase().includes(q)
      )
    );
  });

  return [...filtered].sort((a, b) => {
    if (sortField === "trauma") return b.trauma - a.trauma;
    if (sortField === "tempo") return b.tempo - a.tempo;
    if (sortField === "title") return a.title.localeCompare(b.title);
    return a.order - b.order;
  });
}

export function reorderItems<T extends { id: string }>(
  items: T[],
  draggedId: string,
  targetId: string
): T[] {
  if (draggedId === targetId) return items;
  const fromIdx = items.findIndex((i) => i.id === draggedId);
  const toIdx = items.findIndex((i) => i.id === targetId);
  if (fromIdx === -1 || toIdx === -1) return items;
  const copy = [...items];
  const [moved] = copy.splice(fromIdx, 1);
  copy.splice(toIdx, 0, moved);
  return copy;
}
