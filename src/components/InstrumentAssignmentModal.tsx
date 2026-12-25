"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Music,
  Play,
  RotateCcw,
  Search,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import {
  INSTRUMENTS,
  ORCHESTRATION_STYLES,
  type ActorConfig,
  type ActorTimbreConfig,
  type DISCProfile,
  type InstrumentDef,
  type InstrumentFamily,
  type InstrumentTimbrePresetId,
} from "@/lib/psychometric-calculus";
import {
  INSTRUMENT_TIMBRE_PRESET_LIST,
  INSTRUMENT_TIMBRE_PRESETS,
  buildDefaultTimbreConfig,
  normalizeInstrumentId,
  resolveInstrumentSynthMapping,
  sanitizeActorTimbreConfig,
  type ResolvedInstrumentSynthMapping,
} from "@/lib/instrument-mapper";
import {
  DISC_ARCHETYPE_PRESETS,
  DISC_TRAIT_META,
  applyCharacterAssignmentsToActors,
  autoAssignDraftsByDisc,
  buildAssignmentDraftMap,
  clampDiscProfile,
  computeInstrumentDiscAlignment,
  formatMidiPitch,
  getDominantDiscTrait,
  getStyleRecommendedInstrumentIds,
  rankInstrumentsForCharacter,
  type CharacterAssignmentDraft,
  type DiscTraitKey,
} from "@/lib/disc-instrument-assignment";

export interface InstrumentAssignmentModalProps {
  open: boolean;
  onClose: () => void;
  actors: ActorConfig[];
  initialActorId?: string | null;
  styleId: string;
  onApply: (
    nextActors: ActorConfig[],
    mappings: ResolvedInstrumentSynthMapping[]
  ) => void;
  onAuditionMapping: (mapping: ResolvedInstrumentSynthMapping) => void;
  onAuditionSingleNote?: (
    midi: number,
    family: InstrumentFamily,
    instrumentId: string,
    timbre?: ActorTimbreConfig
  ) => void;
}

const FAMILY_FILTERS: Array<{ id: "all" | InstrumentFamily; label: string }> = [
  { id: "all", label: "All (23)" },
  { id: "strings", label: "Strings" },
  { id: "woodwinds", label: "Woodwinds" },
  { id: "brass", label: "Brass" },
  { id: "keyboard", label: "Keyboard" },
  { id: "percussion", label: "Percussion" },
];

const DISC_KEYS: DiscTraitKey[] = ["D", "I", "S", "C"];

function DiscDiamondChart({
  disc,
  affinity,
}: {
  disc: DISCProfile;
  affinity: DiscTraitKey;
}) {
  const cx = 84;
  const cy = 84;
  const maxR = 54;

  const pointsForScale = (scale: number) => {
    const r = maxR * scale;
    return `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
  };

  const dPt = { x: cx, y: cy - Math.max(0.12, disc.D) * maxR };
  const iPt = { x: cx + Math.max(0.12, disc.I) * maxR, y: cy };
  const sPt = { x: cx, y: cy + Math.max(0.12, disc.S) * maxR };
  const cPt = { x: cx - Math.max(0.12, disc.C) * maxR, y: cy };

  const polygonPoints = `${dPt.x.toFixed(1)},${dPt.y.toFixed(1)} ${iPt.x.toFixed(
    1
  )},${iPt.y.toFixed(1)} ${sPt.x.toFixed(1)},${sPt.y.toFixed(1)} ${cPt.x.toFixed(
    1
  )},${cPt.y.toFixed(1)}`;

  const vertices: Array<{
    key: DiscTraitKey;
    x: number;
    y: number;
    labelX: number;
    labelY: number;
  }> = [
    { key: "D", x: dPt.x, y: dPt.y, labelX: cx, labelY: 16 },
    { key: "I", x: iPt.x, y: iPt.y, labelX: 154, labelY: cy + 4 },
    { key: "S", x: sPt.x, y: sPt.y, labelX: cx, labelY: 158 },
    { key: "C", x: cPt.x, y: cPt.y, labelX: 14, labelY: cy + 4 },
  ];

  return (
    <svg
      viewBox="0 0 168 168"
      role="img"
      aria-label={`DISC profile diamond: Dominance ${Math.round(
        disc.D * 100
      )}%, Influence ${Math.round(disc.I * 100)}%, Steadiness ${Math.round(
        disc.S * 100
      )}%, Conscientiousness ${Math.round(disc.C * 100)}%`}
      className="h-36 w-36 shrink-0 select-none sm:h-40 sm:w-40"
    >
      {[0.33, 0.66, 1].map((scale) => (
        <polygon
          key={scale}
          points={pointsForScale(scale)}
          fill="none"
          stroke="currentColor"
          strokeOpacity={scale === 1 ? 0.24 : 0.12}
          strokeWidth={1}
        />
      ))}
      <line
        x1={cx}
        y1={cy - maxR}
        x2={cx}
        y2={cy + maxR}
        stroke="currentColor"
        strokeOpacity={0.14}
        strokeWidth={1}
      />
      <line
        x1={cx - maxR}
        y1={cy}
        x2={cx + maxR}
        y2={cy}
        stroke="currentColor"
        strokeOpacity={0.14}
        strokeWidth={1}
      />

      <polygon
        points={polygonPoints}
        fill="var(--ui-accent-vivid)"
        fillOpacity={0.22}
        stroke="var(--ui-accent-vivid)"
        strokeWidth={1.75}
      />

      {vertices.map((v) => {
        const isAffinity = v.key === affinity;
        return (
          <g key={v.key}>
            <circle
              cx={v.x}
              cy={v.y}
              r={isAffinity ? 4.2 : 3}
              fill={
                isAffinity ? "var(--ui-accent-vivid)" : "var(--ui-surface)"
              }
              stroke="var(--ui-accent-vivid)"
              strokeWidth={1.6}
            />
            <text
              x={v.labelX}
              y={v.labelY}
              textAnchor="middle"
              fontSize="11"
              fontWeight={isAffinity ? "700" : "600"}
              fill={isAffinity ? "var(--ui-accent-vivid)" : "currentColor"}
              fillOpacity={isAffinity ? 1 : 0.72}
              className="font-mono-tabular"
            >
              {v.key}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function InstrumentAssignmentModal(
  props: InstrumentAssignmentModalProps
) {
  if (!props.open) return null;
  const sessionKey = `${props.initialActorId ?? "first"}:${props.actors
    .map((a) => a.id)
    .join(",")}`;
  return <InstrumentAssignmentModalContent key={sessionKey} {...props} />;
}

function InstrumentAssignmentModalContent({
  onClose,
  actors,
  initialActorId,
  styleId,
  onApply,
  onAuditionMapping,
  onAuditionSingleNote,
}: InstrumentAssignmentModalProps) {
  const [drafts, setDrafts] = useState<Record<string, CharacterAssignmentDraft>>(
    () => buildAssignmentDraftMap(actors)
  );
  const [selectedActorId, setSelectedActorId] = useState<string>(() =>
    initialActorId && actors.some((a) => a.id === initialActorId)
      ? initialActorId
      : actors[0]?.id ?? ""
  );
  const [familyFilter, setFamilyFilter] = useState<"all" | InstrumentFamily>(
    "all"
  );
  const [discFilter, setDiscFilter] = useState<"all" | DiscTraitKey>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [auditioningId, setAuditioningId] = useState<string | null>(null);
  const [isAuditioningEnsemble, setIsAuditioningEnsemble] = useState(false);
  const ensembleTimersRef = useRef<number[]>([]);

  const clearEnsembleTimers = () => {
    for (const id of ensembleTimersRef.current) {
      window.clearTimeout(id);
    }
    ensembleTimersRef.current = [];
    setIsAuditioningEnsemble(false);
  };

  // Cleanup audition timers on unmount
  useEffect(() => {
    return () => {
      for (const id of ensembleTimersRef.current) {
        window.clearTimeout(id);
      }
      ensembleTimersRef.current = [];
    };
  }, []);

  // Body scroll lock & Escape dismissal
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const activeStyle = useMemo(
    () =>
      ORCHESTRATION_STYLES.find((s) => s.id === styleId) ??
      ORCHESTRATION_STYLES[0],
    [styleId]
  );

  const styleRecommendedIds = useMemo(
    () => getStyleRecommendedInstrumentIds(styleId),
    [styleId]
  );

  const selectedActor = useMemo(
    () => actors.find((a) => a.id === selectedActorId) ?? actors[0] ?? null,
    [actors, selectedActorId]
  );

  const activeDraft: CharacterAssignmentDraft | null = useMemo(() => {
    if (!selectedActor) return null;
    return (
      drafts[selectedActor.id] ?? {
        actorId: selectedActor.id,
        instrumentId: normalizeInstrumentId(selectedActor.instrumentId),
        timbre: sanitizeActorTimbreConfig(selectedActor.timbre),
        disc: clampDiscProfile(selectedActor.disc),
      }
    );
  }, [drafts, selectedActor]);

  const activeInstrument: InstrumentDef = useMemo(() => {
    const id = activeDraft?.instrumentId ?? "violin";
    return INSTRUMENTS.find((i) => i.id === id) ?? INSTRUMENTS[0];
  }, [activeDraft?.instrumentId]);

  const activeResolvedMapping: ResolvedInstrumentSynthMapping | null =
    useMemo(() => {
      if (!selectedActor || !activeDraft) return null;
      return resolveInstrumentSynthMapping({
        actorId: selectedActor.id,
        instrumentId: activeDraft.instrumentId,
        timbre: activeDraft.timbre,
        styleId,
      });
    }, [selectedActor, activeDraft, styleId]);

  const activeAlignment = useMemo(() => {
    if (!activeDraft) return null;
    return computeInstrumentDiscAlignment(
      activeDraft.disc,
      activeInstrument,
      styleRecommendedIds
    );
  }, [activeDraft, activeInstrument, styleRecommendedIds]);

  const rankedInstruments = useMemo(() => {
    if (!activeDraft) return [];
    return rankInstrumentsForCharacter(activeDraft.disc, styleId);
  }, [activeDraft, styleId]);

  const filteredRankedInstruments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rankedInstruments.filter(({ instrument }) => {
      if (familyFilter !== "all" && instrument.family !== familyFilter) {
        return false;
      }
      if (discFilter !== "all" && instrument.discAffinity !== discFilter) {
        return false;
      }
      if (q.length > 0) {
        const hay =
          `${instrument.name} ${instrument.shortName} ${instrument.family} disc ${instrument.discAffinity}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rankedInstruments, familyFilter, discFilter, searchQuery]);

  const modifiedActorCount = useMemo(() => {
    let count = 0;
    for (const actor of actors) {
      const draft = drafts[actor.id];
      if (!draft) continue;
      const origInst = normalizeInstrumentId(actor.instrumentId);
      const origTimbre = sanitizeActorTimbreConfig(actor.timbre);
      const origDisc = clampDiscProfile(actor.disc);
      const changed =
        draft.instrumentId !== origInst ||
        draft.timbre.preset !== origTimbre.preset ||
        Math.abs(draft.timbre.brightness - origTimbre.brightness) > 0.001 ||
        Math.abs(draft.timbre.resonance - origTimbre.resonance) > 0.001 ||
        Math.abs(draft.timbre.attackScale - origTimbre.attackScale) > 0.001 ||
        Math.abs(draft.timbre.detuneCents - origTimbre.detuneCents) > 0.001 ||
        Math.abs(draft.disc.D - origDisc.D) > 0.001 ||
        Math.abs(draft.disc.I - origDisc.I) > 0.001 ||
        Math.abs(draft.disc.S - origDisc.S) > 0.001 ||
        Math.abs(draft.disc.C - origDisc.C) > 0.001;
      if (changed) count++;
    }
    return count;
  }, [actors, drafts]);

  if (!selectedActor || !activeDraft || !activeResolvedMapping) {
    return null;
  }

  const updateActiveDraft = (
    updater: (prev: CharacterAssignmentDraft) => CharacterAssignmentDraft
  ) => {
    setDrafts((prev) => {
      const cur = prev[selectedActor.id] ?? activeDraft;
      return {
        ...prev,
        [selectedActor.id]: updater(cur),
      };
    });
  };

  const triggerSampleAudition = (
    instrumentId: string,
    timbre: ActorTimbreConfig,
    pulseKey: string
  ) => {
    const mapping = resolveInstrumentSynthMapping({
      actorId: selectedActor.id,
      instrumentId,
      timbre,
      styleId,
    });
    onAuditionMapping(mapping);
    setAuditioningId(pulseKey);
    window.setTimeout(() => {
      setAuditioningId((cur) => (cur === pulseKey ? null : cur));
    }, 850);
  };

  const handleAuditionHeldPitch = () => {
    const centerMidi = Math.round(
      (activeInstrument.minMidi + activeInstrument.maxMidi) / 2
    );
    if (onAuditionSingleNote) {
      onAuditionSingleNote(
        centerMidi,
        activeInstrument.family,
        activeDraft.instrumentId,
        activeDraft.timbre
      );
      setAuditioningId("held-tone");
      window.setTimeout(() => {
        setAuditioningId((cur) => (cur === "held-tone" ? null : cur));
      }, 750);
    } else {
      triggerSampleAudition(
        activeDraft.instrumentId,
        activeDraft.timbre,
        "held-tone"
      );
    }
  };

  const handleAuditionFullEnsemble = () => {
    clearEnsembleTimers();
    if (actors.length === 0) return;
    setIsAuditioningEnsemble(true);
    actors.forEach((actor, idx) => {
      const d = drafts[actor.id] ?? {
        actorId: actor.id,
        instrumentId: normalizeInstrumentId(actor.instrumentId),
        timbre: sanitizeActorTimbreConfig(actor.timbre),
        disc: clampDiscProfile(actor.disc),
      };
      const timerId = window.setTimeout(() => {
        const mapping = resolveInstrumentSynthMapping({
          actorId: actor.id,
          instrumentId: d.instrumentId,
          timbre: d.timbre,
          styleId,
        });
        onAuditionMapping(mapping);
        setAuditioningId(`cast-${actor.id}`);
        if (idx === actors.length - 1) {
          const doneTimer = window.setTimeout(() => {
            setAuditioningId(null);
            setIsAuditioningEnsemble(false);
          }, 900);
          ensembleTimersRef.current.push(doneTimer);
        }
      }, idx * 720);
      ensembleTimersRef.current.push(timerId);
    });
  };

  const handleAutoMatchAllByDisc = () => {
    setDrafts((prev) => autoAssignDraftsByDisc(actors, prev, styleId));
  };

  const handleResetDrafts = () => {
    clearEnsembleTimers();
    setDrafts(buildAssignmentDraftMap(actors));
  };

  const handleCommit = () => {
    clearEnsembleTimers();
    const nextActors = applyCharacterAssignmentsToActors(actors, drafts);
    const mappings = nextActors.map((actor) =>
      resolveInstrumentSynthMapping({
        actorId: actor.id,
        instrumentId: actor.instrumentId,
        timbre: actor.timbre,
        styleId,
      })
    );
    onApply(nextActors, mappings);
    onClose();
  };

  const topRecommendations = rankedInstruments.slice(0, 4);
  const dominantTrait = getDominantDiscTrait(activeDraft.disc);

  return (
    <div
      data-testid="instrument-assignment-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="instrument-assignment-modal-title"
      className="velvet-modal fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4 lg:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[94dvh] w-full max-w-6xl flex-col overflow-hidden border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] shadow-2xl sm:h-[88dvh] sm:rounded-xl">
        {/* Top Modal Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] bg-[var(--ui-surface)] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="font-mono-tabular text-[11px] font-semibold tracking-wide text-[var(--ui-accent-vivid)]">
              Orchestration Casting Studio · {activeStyle.name}
            </p>
            <h2
              id="instrument-assignment-modal-title"
              className="mt-0.5 font-display text-2xl font-semibold tracking-tight text-[var(--ui-ink)]"
            >
              Character Instrument, Tone Sample &amp; DISC Assignment
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleAutoMatchAllByDisc}
              className="glow-outline-hover inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 py-2 text-xs font-medium text-[var(--ui-ink)]"
              title="Automatically map every character to a distinct instrument and timbre preset matching their DISC profile"
            >
              <Shuffle className="h-3.5 w-3.5 text-[var(--ui-accent-vivid)]" />
              <span>Auto-Match All by DISC</span>
            </button>
            <button
              type="button"
              onClick={
                isAuditioningEnsemble
                  ? clearEnsembleTimers
                  : handleAuditionFullEnsemble
              }
              className="glow-outline-hover inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 py-2 text-xs font-medium text-[var(--ui-ink)]"
            >
              <Volume2 className="h-3.5 w-3.5 text-[var(--ui-accent-vivid)]" />
              <span>
                {isAuditioningEnsemble
                  ? "Stop Ensemble Preview"
                  : "Audition Ensemble"}
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close instrument assignment studio"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-secondary)] hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-ink)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Mobile / Tablet Character Strip (visible below lg) */}
        <div className="touch-scroll-x flex shrink-0 items-center gap-2 overflow-x-auto border-b border-[var(--ui-border)] bg-[var(--ui-bg)] px-4 py-2.5 lg:hidden">
          {actors.map((actor, idx) => {
            const draft = drafts[actor.id];
            const isSelected = actor.id === selectedActor.id;
            const inst =
              INSTRUMENTS.find((i) => i.id === draft?.instrumentId) ??
              INSTRUMENTS[0];
            const dom = getDominantDiscTrait(draft?.disc ?? actor.disc);
            return (
              <button
                key={actor.id}
                type="button"
                onClick={() => setSelectedActorId(actor.id)}
                className={`flex shrink-0 flex-col items-start rounded-md border px-3 py-2 text-left transition-colors ${
                  isSelected
                    ? "border-[var(--ui-accent-vivid)] bg-[var(--ui-surface)] text-[var(--ui-ink)]"
                    : "border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] text-[var(--ui-ink-secondary)]"
                }`}
              >
                <span className="whitespace-nowrap text-xs font-semibold">
                  {idx + 1}. {actor.name}
                </span>
                <span className="font-mono-tabular whitespace-nowrap text-[10px] text-[var(--ui-ink-muted)]">
                  {inst.shortName} · DISC {dom}
                </span>
              </button>
            );
          })}
        </div>

        {/* Main 2-Column Workbench Body */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* LEFT RAIL: Character Cast Roster (Desktop lg+) */}
          <aside
            aria-label="Play Characters"
            className="hidden w-[272px] shrink-0 flex-col overflow-y-auto border-r border-[var(--ui-border)] bg-[var(--ui-bg)] lg:flex xl:w-[296px]"
          >
            <div className="border-b border-[var(--ui-border)] px-4 py-3">
              <div className="text-xs font-semibold text-[var(--ui-ink)]">
                Cast Ensemble ({actors.length} parts)
              </div>
              <p className="mt-0.5 text-[11px] text-[var(--ui-ink-muted)]">
                Select a character to tune their DISC profile and orchestral
                tone sample.
              </p>
            </div>

            <div className="divide-y divide-[var(--ui-border)]">
              {actors.map((actor, idx) => {
                const draft = drafts[actor.id] ?? {
                  actorId: actor.id,
                  instrumentId: normalizeInstrumentId(actor.instrumentId),
                  timbre: sanitizeActorTimbreConfig(actor.timbre),
                  disc: clampDiscProfile(actor.disc),
                };
                const isSelected = actor.id === selectedActor.id;
                const inst =
                  INSTRUMENTS.find((i) => i.id === draft.instrumentId) ??
                  INSTRUMENTS[0];
                const align = computeInstrumentDiscAlignment(
                  draft.disc,
                  inst,
                  styleRecommendedIds
                );
                const timbreSpec = INSTRUMENT_TIMBRE_PRESETS[draft.timbre.preset];
                const isPlayingRow = auditioningId === `cast-${actor.id}`;

                return (
                  <button
                    key={actor.id}
                    type="button"
                    data-testid={`modal-actor-row-${actor.id}`}
                    onClick={() => setSelectedActorId(actor.id)}
                    className={`w-full px-4 py-3.5 text-left transition-colors ${
                      isSelected
                        ? "bg-[var(--ui-surface)]"
                        : "hover:bg-[var(--ui-surface-subtle)]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                            0{idx + 1}
                          </span>
                          <span
                            className={`truncate font-display text-base font-semibold ${
                              isSelected
                                ? "text-[var(--ui-accent-vivid)]"
                                : "text-[var(--ui-ink)]"
                            }`}
                          >
                            {actor.name}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-[var(--ui-ink-muted)]">
                          {actor.role}
                        </p>
                      </div>
                      <span className="font-mono-tabular shrink-0 text-[11px] font-semibold text-[var(--ui-ink-secondary)]">
                        {isPlayingRow ? "Playing" : `${align.score}%`}
                      </span>
                    </div>

                    <div className="mt-2 text-[11px] text-[var(--ui-ink-secondary)]">
                      <span className="font-medium text-[var(--ui-ink)]">
                        {inst.name}
                      </span>
                      <span className="text-[var(--ui-ink-muted)]">
                        {" "}
                        · {timbreSpec?.shortLabel ?? "Natural"}
                      </span>
                    </div>

                    {/* Compact 4-Axis DISC Mini Bars */}
                    <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                      {DISC_KEYS.map((k) => (
                        <div key={k} className="space-y-0.5">
                          <div className="flex items-center justify-between font-mono-tabular text-[9px] text-[var(--ui-ink-muted)]">
                            <span>{k}</span>
                            <span>{Math.round(draft.disc[k] * 100)}</span>
                          </div>
                          <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--ui-border)]">
                            <div
                              className="h-full rounded-full transition-all duration-150"
                              style={{
                                width: `${Math.round(draft.disc[k] * 100)}%`,
                                backgroundColor:
                                  k === align.dominantCharacterTrait
                                    ? "var(--ui-accent-vivid)"
                                    : "var(--ui-ink-secondary)",
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* RIGHT WORKBENCH: DISC Profile Editor + Professional Tone Sample Library */}
          <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
            {/* Active Character Summary Header */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--ui-border)] pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-2xl font-semibold text-[var(--ui-ink)]">
                    {selectedActor.name}
                  </h3>
                  <span className="text-xs text-[var(--ui-ink-muted)]">
                    · {selectedActor.role}
                  </span>
                </div>
                <p className="mt-1 font-mono-tabular text-xs text-[var(--ui-ink-secondary)]">
                  Assigned: {activeInstrument.name} (
                  {formatMidiPitch(activeInstrument.minMidi)}–
                  {formatMidiPitch(activeInstrument.maxMidi)}) ·{" "}
                  {activeResolvedMapping.timbrePresetSpec.label} · Tone.
                  {activeResolvedMapping.toneSpec.synthType}
                </p>
              </div>

              {activeAlignment && (
                <div className="text-left sm:text-right">
                  <div className="font-mono-tabular text-xs font-semibold text-[var(--ui-accent-vivid)]">
                    {activeAlignment.score}% DISC Alignment ·{" "}
                    {activeAlignment.matchLabel}
                  </div>
                  <p className="mt-0.5 max-w-xs text-[11px] text-[var(--ui-ink-muted)]">
                    {activeAlignment.rationale}
                  </p>
                </div>
              )}
            </div>

            {/* SECTION 1: DISC Psychometric Profile Editor + Live Diamond Chart */}
            <section className="mt-5 border-b border-[var(--ui-border)] pb-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-semibold text-[var(--ui-ink)]">
                    1. Character DISC Psychometric Profile
                  </h4>
                  <p className="text-xs text-[var(--ui-ink-secondary)]">
                    Primary trait:{" "}
                    <strong className="font-semibold text-[var(--ui-ink)]">
                      {DISC_TRAIT_META[dominantTrait].label} ({dominantTrait})
                    </strong>{" "}
                    — {DISC_TRAIT_META[dominantTrait].temperament}
                  </p>
                </div>

                {/* Quick DISC Archetype Preset Buttons */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {DISC_ARCHETYPE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        updateActiveDraft((cur) => ({
                          ...cur,
                          disc: clampDiscProfile(preset.disc),
                        }))
                      }
                      title={preset.summary}
                      className="rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--ui-ink-secondary)] transition-colors hover:border-[var(--ui-accent-vivid)] hover:text-[var(--ui-ink)]"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 items-center gap-5 md:grid-cols-12">
                {/* Live SVG DISC Diamond */}
                <div className="flex flex-col items-center justify-center md:col-span-4">
                  <DiscDiamondChart
                    disc={activeDraft.disc}
                    affinity={activeInstrument.discAffinity}
                  />
                  <span className="mt-1 font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                    Instrument Affinity: {activeInstrument.discAffinity} (
                    {DISC_TRAIT_META[activeInstrument.discAffinity].label})
                  </span>
                </div>

                {/* 4 Interactive DISC Sliders */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:col-span-8">
                  {DISC_KEYS.map((key) => {
                    const meta = DISC_TRAIT_META[key];
                    const pct = Math.round(activeDraft.disc[key] * 100);
                    const isDominant = key === dominantTrait;
                    return (
                      <div key={key} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <label
                            htmlFor={`disc-slider-${key}`}
                            className={`font-medium ${
                              isDominant
                                ? "text-[var(--ui-accent-vivid)]"
                                : "text-[var(--ui-ink)]"
                            }`}
                          >
                            {key} · {meta.label}
                          </label>
                          <span className="font-mono-tabular font-semibold text-[var(--ui-ink)]">
                            {pct}%
                          </span>
                        </div>
                        <input
                          id={`disc-slider-${key}`}
                          data-testid={`disc-slider-${key}`}
                          type="range"
                          min={0}
                          max={100}
                          step={1}
                          value={pct}
                          onChange={(e) => {
                            const nextVal = Number(e.target.value) / 100;
                            updateActiveDraft((cur) => ({
                              ...cur,
                              disc: clampDiscProfile({
                                ...cur.disc,
                                [key]: nextVal,
                              }),
                            }));
                          }}
                          className="h-1.5 w-full cursor-pointer accent-[var(--ui-accent-vivid)]"
                        />
                        <p className="text-[11px] leading-snug text-[var(--ui-ink-muted)]">
                          {meta.orchestralColor}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Dynamic Top 4 DISC-Recommended Tone Samples */}
              <div className="mt-4 border-t border-[var(--ui-border)] pt-3.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ui-ink)]">
                    <Sparkles className="h-3.5 w-3.5 text-[var(--ui-accent-vivid)]" />
                    <span>
                      Top DISC Matches for {selectedActor.name}
                    </span>
                  </span>
                  <span className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                    Click to assign &amp; audition sample
                  </span>
                </div>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {topRecommendations.map(({ instrument, alignment }) => {
                    const isAssigned = activeDraft.instrumentId === instrument.id;
                    return (
                      <button
                        key={instrument.id}
                        type="button"
                        onClick={() => {
                          updateActiveDraft((cur) => ({
                            ...cur,
                            instrumentId: instrument.id,
                          }));
                          triggerSampleAudition(
                            instrument.id,
                            activeDraft.timbre,
                            `rec-${instrument.id}`
                          );
                        }}
                        className={`glow-outline-hover flex flex-col items-start rounded-md border px-3 py-2 text-left transition-colors ${
                          isAssigned
                            ? "border-[var(--ui-accent-vivid)] bg-[var(--ui-accent-soft)]"
                            : "border-[var(--ui-border)] bg-[var(--ui-bg)]"
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-1">
                          <span className="truncate text-xs font-semibold text-[var(--ui-ink)]">
                            {instrument.name}
                          </span>
                          <span className="font-mono-tabular shrink-0 text-[11px] font-semibold text-[var(--ui-accent-vivid)]">
                            {alignment.score}%
                          </span>
                        </div>
                        <span className="mt-0.5 font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                          DISC {instrument.discAffinity} · {instrument.family}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* SECTION 2: Professional Tone Sample Catalog (23 Instruments) */}
            <section className="mt-5 border-b border-[var(--ui-border)] pb-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-semibold text-[var(--ui-ink)]">
                    2. Professional Tone Sample Library (23 Instruments)
                  </h4>
                  <p className="text-xs text-[var(--ui-ink-secondary)]">
                    Sorted live by DISC alignment for {selectedActor.name}.
                    Audition any patch directly via the Tone.js synthesizer.
                  </p>
                </div>

                {/* Search + DISC Filter */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ui-ink-muted)]" />
                    <input
                      type="search"
                      aria-label="Search tone samples"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter instrument…"
                      className="w-44 rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] py-1.5 pl-8 pr-2.5 text-xs text-[var(--ui-ink)] focus:border-[var(--ui-accent-vivid)] focus:outline-none"
                    />
                  </div>
                  <div
                    role="group"
                    aria-label="Filter by DISC affinity"
                    className="inline-flex items-center rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] p-0.5"
                  >
                    {(["all", "D", "I", "S", "C"] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDiscFilter(d)}
                        className={`rounded px-2 py-1 font-mono-tabular text-[11px] font-semibold transition-colors ${
                          discFilter === d
                            ? "bg-[var(--ui-accent-vivid)] text-white"
                            : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                        }`}
                      >
                        {d === "all" ? "All" : d}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Family Filter Bar */}
              <div className="touch-scroll-x mt-3 flex items-center gap-1 overflow-x-auto pb-1">
                {FAMILY_FILTERS.map((fam) => (
                  <button
                    key={fam.id}
                    type="button"
                    onClick={() => setFamilyFilter(fam.id)}
                    className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      familyFilter === fam.id
                        ? "bg-[var(--ui-inverse-bg)] text-[var(--ui-inverse-ink)]"
                        : "border border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                    }`}
                  >
                    {fam.label}
                  </button>
                ))}
              </div>

              {/* Instrument Grid */}
              {filteredRankedInstruments.length === 0 ? (
                <div className="mt-3 rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-4 py-6 text-center text-xs text-[var(--ui-ink-muted)]">
                  No instruments match your current filter.{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setFamilyFilter("all");
                      setDiscFilter("all");
                      setSearchQuery("");
                    }}
                    className="font-semibold text-[var(--ui-accent-vivid)] underline"
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                <div className="mt-3 grid max-h-[260px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                  {filteredRankedInstruments.map(({ instrument, alignment }) => {
                    const isAssigned =
                      activeDraft.instrumentId === instrument.id;
                    const mappingPreview = resolveInstrumentSynthMapping({
                      actorId: selectedActor.id,
                      instrumentId: instrument.id,
                      timbre: activeDraft.timbre,
                      styleId,
                    });
                    const isPlayingThis =
                      auditioningId === `tile-${instrument.id}`;

                    return (
                      <div
                        key={instrument.id}
                        data-testid={`instrument-option-${instrument.id}`}
                        className={`flex items-center justify-between gap-2.5 rounded-md border px-3 py-2.5 transition-colors ${
                          isAssigned
                            ? "border-[var(--ui-accent-vivid)] bg-[var(--ui-accent-soft)]"
                            : "border-[var(--ui-border)] bg-[var(--ui-bg)] hover:border-[var(--ui-border-strong)]"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            updateActiveDraft((cur) => ({
                              ...cur,
                              instrumentId: instrument.id,
                            }));
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex items-center gap-1.5">
                            {isAssigned && (
                              <Check className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent-vivid)]" />
                            )}
                            <span className="truncate text-xs font-semibold text-[var(--ui-ink)]">
                              {instrument.name}
                            </span>
                          </div>
                          <div className="mt-0.5 font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                            {instrument.family} · DISC {instrument.discAffinity}{" "}
                            · {formatMidiPitch(instrument.minMidi)}–
                            {formatMidiPitch(instrument.maxMidi)} · Tone.
                            {mappingPreview.toneSpec.synthType}
                          </div>
                        </button>

                        <div className="flex shrink-0 items-center gap-2">
                          <span
                            className={`font-mono-tabular text-[11px] font-semibold ${
                              alignment.score >= 78
                                ? "text-[var(--ui-accent-vivid)]"
                                : "text-[var(--ui-ink-secondary)]"
                            }`}
                          >
                            {alignment.score}%
                          </span>
                          <button
                            type="button"
                            aria-label={`Audition ${instrument.name}`}
                            onClick={() =>
                              triggerSampleAudition(
                                instrument.id,
                                activeDraft.timbre,
                                `tile-${instrument.id}`
                              )
                            }
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors ${
                              isPlayingThis
                                ? "border-[var(--ui-accent-vivid)] bg-[var(--ui-accent-vivid)] text-white"
                                : "border-[var(--ui-border-strong)] bg-[var(--ui-surface)] text-[var(--ui-ink)] hover:border-[var(--ui-accent-vivid)] hover:text-[var(--ui-accent-vivid)]"
                            }`}
                            title={`Play ${instrument.name} sample`}
                          >
                            {isPlayingThis ? (
                              <Volume2 className="h-3.5 w-3.5" />
                            ) : (
                              <Play className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* SECTION 3: Tone Sample Voicing & Acoustic Shaping */}
            <section className="mt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ui-ink)]">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--ui-accent-vivid)]" />
                    <span>3. Tone Sample Voicing &amp; Timbre Shaping</span>
                  </h4>
                  <p className="mt-0.5 text-xs text-[var(--ui-ink-secondary)]">
                    {activeResolvedMapping.timbrePresetSpec.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      triggerSampleAudition(
                        activeDraft.instrumentId,
                        activeDraft.timbre,
                        "motif-arpeggio"
                      )
                    }
                    className="btn-sheen inline-flex items-center gap-1.5 rounded-md bg-[var(--ui-accent-vivid)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--ui-accent-hover)]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>
                      {auditioningId === "motif-arpeggio"
                        ? "Playing Motif…"
                        : "Audition Motif"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAuditionHeldPitch}
                    className="glow-outline-hover inline-flex items-center gap-1.5 rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 py-2 text-xs font-medium text-[var(--ui-ink)]"
                  >
                    <Music className="h-3.5 w-3.5" />
                    <span>
                      {auditioningId === "held-tone"
                        ? "Playing Tone…"
                        : "Held Concert Pitch"}
                    </span>
                  </button>
                </div>
              </div>

              {/* 8 Tone Timbre Presets Grid */}
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {INSTRUMENT_TIMBRE_PRESET_LIST.map((preset) => {
                  const active = activeDraft.timbre.preset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        const nextTimbre = buildDefaultTimbreConfig(
                          preset.id as InstrumentTimbrePresetId
                        );
                        updateActiveDraft((cur) => ({
                          ...cur,
                          timbre: nextTimbre,
                        }));
                        triggerSampleAudition(
                          activeDraft.instrumentId,
                          nextTimbre,
                          `preset-${preset.id}`
                        );
                      }}
                      className={`rounded-md border px-2.5 py-2 text-left transition-colors ${
                        active
                          ? "border-[var(--ui-accent-vivid)] bg-[var(--ui-accent-soft)] text-[var(--ui-ink)]"
                          : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-secondary)] hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-ink)]"
                      }`}
                    >
                      <div className="truncate text-xs font-semibold">
                        {preset.label}
                      </div>
                      <div className="mt-0.5 font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                        Cutoff {Math.round(preset.cutoffMultiplier * 100)}% ·
                        Atk {preset.attackMultiplier.toFixed(2)}×
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Fine Acoustic Parameters (Brightness, Resonance, Attack, Detune) */}
              <div className="mt-4 grid grid-cols-1 gap-4 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-bg)] p-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[var(--ui-ink-secondary)]">
                      Brightness
                    </span>
                    <span className="font-mono-tabular font-semibold text-[var(--ui-ink)]">
                      {Math.round(activeDraft.timbre.brightness * 100)}% ·{" "}
                      {Math.round(
                        activeResolvedMapping.toneSpec.filter.frequency
                      )}{" "}
                      Hz
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="Tone sample brightness"
                    min={0}
                    max={1}
                    step={0.05}
                    value={activeDraft.timbre.brightness}
                    onChange={(e) =>
                      updateActiveDraft((cur) => ({
                        ...cur,
                        timbre: sanitizeActorTimbreConfig({
                          ...cur.timbre,
                          brightness: Number(e.target.value),
                        }),
                      }))
                    }
                    className="h-1.5 w-full cursor-pointer accent-[var(--ui-accent-vivid)]"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[var(--ui-ink-secondary)]">
                      Resonance
                    </span>
                    <span className="font-mono-tabular font-semibold text-[var(--ui-ink)]">
                      {Math.round(activeDraft.timbre.resonance * 100)}% · Q{" "}
                      {activeResolvedMapping.toneSpec.filter.Q.toFixed(1)}
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="Tone sample resonance"
                    min={0}
                    max={1}
                    step={0.05}
                    value={activeDraft.timbre.resonance}
                    onChange={(e) =>
                      updateActiveDraft((cur) => ({
                        ...cur,
                        timbre: sanitizeActorTimbreConfig({
                          ...cur.timbre,
                          resonance: Number(e.target.value),
                        }),
                      }))
                    }
                    className="h-1.5 w-full cursor-pointer accent-[var(--ui-accent-vivid)]"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[var(--ui-ink-secondary)]">
                      Attack Envelope
                    </span>
                    <span className="font-mono-tabular font-semibold text-[var(--ui-ink)]">
                      {activeDraft.timbre.attackScale.toFixed(2)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="Tone sample attack"
                    min={0.4}
                    max={2.2}
                    step={0.05}
                    value={activeDraft.timbre.attackScale}
                    onChange={(e) =>
                      updateActiveDraft((cur) => ({
                        ...cur,
                        timbre: sanitizeActorTimbreConfig({
                          ...cur.timbre,
                          attackScale: Number(e.target.value),
                        }),
                      }))
                    }
                    className="h-1.5 w-full cursor-pointer accent-[var(--ui-accent-vivid)]"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[var(--ui-ink-secondary)]">
                      Micro-Detune
                    </span>
                    <span className="font-mono-tabular font-semibold text-[var(--ui-ink)]">
                      {activeDraft.timbre.detuneCents >= 0 ? "+" : ""}
                      {Math.round(activeDraft.timbre.detuneCents)}¢
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="Tone sample micro-detune"
                    min={-25}
                    max={25}
                    step={1}
                    value={activeDraft.timbre.detuneCents}
                    onChange={(e) =>
                      updateActiveDraft((cur) => ({
                        ...cur,
                        timbre: sanitizeActorTimbreConfig({
                          ...cur.timbre,
                          detuneCents: Number(e.target.value),
                        }),
                      }))
                    }
                    className="h-1.5 w-full cursor-pointer accent-[var(--ui-accent-vivid)]"
                  />
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Sticky Modal Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ui-border)] bg-[var(--ui-surface)] px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-6">
          <div className="font-mono-tabular text-xs text-[var(--ui-ink-secondary)]">
            {modifiedActorCount > 0 ? (
              <span>
                <strong className="font-semibold text-[var(--ui-accent-vivid)]">
                  {modifiedActorCount}
                </strong>{" "}
                {modifiedActorCount === 1 ? "character" : "characters"} updated
                in draft · Ready to sync to Wizard &amp; Score
              </span>
            ) : (
              <span>
                All {actors.length} cast assignments synced with Wizard
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleResetDrafts}
              disabled={modifiedActorCount === 0}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-2 text-xs font-medium text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)] disabled:opacity-45"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-4 py-2 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-ink-muted)]"
            >
              Cancel
            </button>
            <button
              type="button"
              data-testid="apply-instrument-assignments-btn"
              onClick={handleCommit}
              className="btn-sheen inline-flex items-center gap-1.5 rounded-md bg-[var(--ui-accent-vivid)] px-5 py-2 text-xs font-semibold text-white hover:bg-[var(--ui-accent-hover)]"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Apply Assignments</span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
