"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  VOCAL_FACH_SPECS,
  VOCAL_STYLES,
  type ActorTimbreConfig,
  type EngravingTier,
  type GeneratedScore,
  type InstrumentFamily,
  type PsychometricAudioMod,
} from "@/lib/psychometric-calculus";
import {
  computeBeamGroups,
  computeMeasureRests,
  getKeySignatureLayout,
  isDottedDuration,
  noteToStaffOffset,
  type MeasureRest,
} from "@/lib/notation-engraving";
import {
  buildDiscGruTooltip,
  buildDiscourseTooltip,
  buildMeasureCalculusTooltip,
  buildNeoRiemannianTooltip,
  type PsychometricTooltipData,
} from "@/lib/psychometric-tooltips";
import { SlidersHorizontal, Volume2, VolumeX } from "lucide-react";

interface ScoreCanvasProps {
  score: GeneratedScore;
  currentMeasure: number;
  currentBeat: number;
  isPlaying: boolean;
  mutedActorIds: Set<string>;
  soloActorId: string | null;
  onToggleMute: (actorId: string) => void;
  onToggleSolo: (actorId: string) => void;
  onSeekMeasure?: (measureIndex: number) => void;
  onAuditionNote?: (
    midi: number,
    family: InstrumentFamily,
    instrumentId: string,
    audioMod?: PsychometricAudioMod,
    timbre?: ActorTimbreConfig
  ) => void;
  engravingTier?: EngravingTier;
  inspectedCell?: { actorId: string; measureIndex: number } | null;
  onInspectMeasure?: (actorId: string, measureIndex: number) => void;
  onOpenPsychometricDrawer?: (actorId: string) => void;
  zoom?: number;
}

function renderRestSvg(
  rest: MeasureRest,
  rx: number,
  staffTopY: number,
  lineGap: number,
  key: string
) {
  const middleLineY = staffTopY + 2 * lineGap;
  const secondLineY = staffTopY + lineGap;

  if (rest.kind === "whole") {
    return (
      <rect
        key={key}
        x={rx - 6}
        y={secondLineY}
        width={12}
        height={4.8}
        fill="#44403C"
        aria-label="Whole rest"
      />
    );
  }
  if (rest.kind === "half") {
    return (
      <rect
        key={key}
        x={rx - 6}
        y={middleLineY - 4.8}
        width={12}
        height={4.8}
        fill="#44403C"
        aria-label="Half rest"
      />
    );
  }
  if (rest.kind === "quarter") {
    return (
      <path
        key={key}
        d={`M ${rx - 2} ${staffTopY + 7} L ${rx + 3} ${staffTopY + 14} L ${rx - 2.5} ${staffTopY + 21} Q ${rx + 4} ${staffTopY + 25} ${rx - 1} ${staffTopY + 31}`}
        fill="none"
        stroke="#44403C"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-label="Quarter rest"
      />
    );
  }
  if (rest.kind === "sixteenth") {
    return (
      <g key={key} aria-label="Sixteenth rest">
        <circle cx={rx - 2.5} cy={staffTopY + 14} r={2} fill="#44403C" />
        <circle cx={rx - 4} cy={staffTopY + 21} r={2} fill="#44403C" />
        <path
          d={`M ${rx - 1} ${staffTopY + 15} Q ${rx + 3} ${staffTopY + 16} ${rx + 4} ${staffTopY + 13} L ${rx - 2} ${staffTopY + 32}`}
          fill="none"
          stroke="#44403C"
          strokeWidth={1.35}
          strokeLinecap="round"
        />
        <path
          d={`M ${rx - 2.5} ${staffTopY + 22} Q ${rx + 1.5} ${staffTopY + 23} ${rx + 2.5} ${staffTopY + 20}`}
          fill="none"
          stroke="#44403C"
          strokeWidth={1.35}
          strokeLinecap="round"
        />
      </g>
    );
  }
  // Eighth rest
  return (
    <g key={key} aria-label="Eighth rest">
      <circle cx={rx - 2.2} cy={staffTopY + 15} r={2.1} fill="#44403C" />
      <path
        d={`M ${rx - 0.5} ${staffTopY + 16} Q ${rx + 3.2} ${staffTopY + 17} ${rx + 4} ${staffTopY + 14} L ${rx - 1.5} ${staffTopY + 30}`}
        fill="none"
        stroke="#44403C"
        strokeWidth={1.4}
        strokeLinecap="round"
      />
    </g>
  );
}

export function ScoreCanvas({
  score,
  currentMeasure,
  currentBeat,
  isPlaying,
  mutedActorIds,
  soloActorId,
  onToggleMute,
  onToggleSolo,
  onSeekMeasure,
  onAuditionNote,
  engravingTier = "symbolic",
  inspectedCell = null,
  onInspectMeasure,
  onOpenPsychometricDrawer,
  zoom = 1,
}: ScoreCanvasProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const showCalculus = engravingTier !== "concert";
  const leftMargin = showCalculus ? 226 : 196;
  const measureWidth = engravingTier === "full" ? 216 : 196;
  const rightPadding = 32;
  const topHeaderHeight = 46;
  const lineGap = 10;
  const halfGap = lineGap / 2;
  const anyStaveHasLyrics = useMemo(
    () =>
      score.staves.some((st) =>
        st.measures.some((m) => Boolean(m.lyricPhrase?.trim()))
      ),
    [score.staves]
  );
  const baseStaveHeight = score.singText || anyStaveHasLyrics ? 148 : 124;
  const calculusExtraHeight =
    engravingTier === "full" ? 56 : engravingTier === "symbolic" ? 32 : 0;
  const staveHeight = baseStaveHeight + calculusExtraHeight;

  const totalWidth = leftMargin + score.barCount * measureWidth + rightPadding;
  const totalHeight = topHeaderHeight + score.staves.length * staveHeight + 24;

  const playheadX = useMemo(() => {
    if (!isPlaying && currentMeasure === 0 && currentBeat === 0) return null;
    const clampedMeasure = Math.max(
      0,
      Math.min(score.barCount - 1, currentMeasure)
    );
    const beatProgress = Math.max(
      0,
      Math.min(1, currentBeat / Math.max(1, score.beatsPerMeasure))
    );
    return leftMargin + (clampedMeasure + beatProgress) * measureWidth;
  }, [
    currentMeasure,
    currentBeat,
    isPlaying,
    leftMargin,
    measureWidth,
    score.barCount,
    score.beatsPerMeasure,
  ]);

  // Smoothly keep the live playhead visible inside the score viewport during playback
  useEffect(() => {
    if (!isPlaying || playheadX === null || !scrollContainerRef.current) return;
    const el = scrollContainerRef.current;
    const scaledX = playheadX * zoom;
    const viewLeft = el.scrollLeft;
    const viewWidth = el.clientWidth;
    if (scaledX < viewLeft + 80 || scaledX > viewLeft + viewWidth - 140) {
      el.scrollTo({
        left: Math.max(0, scaledX - viewWidth * 0.3),
        behavior: "smooth",
      });
    }
  }, [isPlaying, playheadX, zoom]);

  const [hoveredTooltip, setHoveredTooltip] = useState<{
    data: PsychometricTooltipData;
    x: number;
    y: number;
  } | null>(null);
  const [hoveredStripKey, setHoveredStripKey] = useState<string | null>(null);

  const showTooltipFromPointer = useCallback(
    (e: React.MouseEvent, data: PsychometricTooltipData) => {
      setHoveredTooltip({ data, x: e.clientX, y: e.clientY });
    },
    []
  );

  const moveTooltipFromPointer = useCallback((e: React.MouseEvent) => {
    setHoveredTooltip((prev) =>
      prev ? { ...prev, x: e.clientX, y: e.clientY } : null
    );
  }, []);

  const showTooltipFromFocus = useCallback(
    (e: React.FocusEvent<HTMLElement>, data: PsychometricTooltipData) => {
      const rect = e.currentTarget.getBoundingClientRect();
      setHoveredTooltip({ data, x: rect.right, y: rect.bottom });
    },
    []
  );

  const hideTooltip = useCallback(() => {
    setHoveredTooltip(null);
    setHoveredStripKey(null);
  }, []);

  const isStaveAudible = (actorId: string) => {
    if (soloActorId) return soloActorId === actorId;
    return !mutedActorIds.has(actorId);
  };

  return (
    <div
      ref={scrollContainerRef}
      onScroll={hideTooltip}
      onMouseLeave={hideTooltip}
      className="score-scroll score-paper-stage overflow-x-auto border"
    >
      <div
        style={{
          width: `${Math.round(totalWidth * zoom)}px`,
          minWidth: "100%",
        }}
      >
        <svg
          viewBox={`0 0 ${totalWidth} ${totalHeight}`}
          className="block h-auto w-full select-none"
          role="img"
          aria-label={`Multi-stave engraved conductor score for ${score.title}`}
        >
          {/* Archival score sheet paper (preserved bright & crisp in every theme) */}
          <rect
            x={0}
            y={0}
            width={totalWidth}
            height={totalHeight}
            style={{ fill: "var(--ui-score-paper)" }}
          />

          {/* Top harmonic ruler band */}
          <rect
            x={0}
            y={0}
            width={totalWidth}
            height={topHeaderHeight}
            fill="#FBF9F5"
          />
          <line
            x1={0}
            y1={topHeaderHeight}
            x2={totalWidth}
            y2={topHeaderHeight}
            stroke="#E5DFD3"
            strokeWidth={1}
          />

          {/* Left label gutter */}
          <text
            x={16}
            y={20}
            fontSize={10}
            fontWeight={600}
            fill="#78716C"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {score.keyRoot} {score.mode.toUpperCase()}
          </text>
          <text
            x={16}
            y={35}
            fontSize={10}
            fill="#57534E"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            ♩={score.tempo} · {score.timeSignature} · {score.dynamicMarking}
          </text>

          {/* Measure numbers, chord symbols & Neo-Riemannian transformations */}
          {score.progression.map((chord, mIdx) => {
            const x = leftMargin + mIdx * measureWidth;
            const isActiveMeasure = isPlaying && mIdx === currentMeasure;
            return (
              <g
                key={`header-${mIdx}`}
                onClick={onSeekMeasure ? () => onSeekMeasure(mIdx) : undefined}
                className={onSeekMeasure ? "cursor-pointer" : undefined}
              >
                <rect
                  x={x}
                  y={0}
                  width={measureWidth}
                  height={topHeaderHeight}
                  fill="transparent"
                  aria-label={`Jump playback to Measure ${mIdx + 1}`}
                />
                {isActiveMeasure && (
                  <rect
                    x={x}
                    y={0}
                    width={measureWidth}
                    height={totalHeight}
                    fill="#7C2D36"
                    fillOpacity={0.055}
                  />
                )}
                <line
                  x1={x}
                  y1={0}
                  x2={x}
                  y2={topHeaderHeight}
                  stroke="#E5DFD3"
                  strokeWidth={1}
                />
                <text
                  x={x + 8}
                  y={18}
                  fontSize={10}
                  fill="#78716C"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  m.{mIdx + 1}
                </text>
                <text
                  x={x + 38}
                  y={19}
                  fontSize={12.5}
                  fontWeight={700}
                  fill="#1C1917"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {chord.symbol}
                </text>
                {chord.operation !== "I" && (
                  <g
                    className="cursor-help"
                    onMouseEnter={(e) =>
                      showTooltipFromPointer(
                        e,
                        buildNeoRiemannianTooltip(chord, mIdx + 1)
                      )
                    }
                    onMouseMove={moveTooltipFromPointer}
                    onMouseLeave={hideTooltip}
                  >
                    <rect
                      x={x + measureWidth - 46}
                      y={5}
                      width={40}
                      height={18}
                      rx={2}
                      fill="transparent"
                    />
                    <text
                      x={x + measureWidth - 10}
                      y={18}
                      textAnchor="end"
                      fontSize={10}
                      fontWeight={600}
                      fill="#8A692C"
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      [{chord.operation}]
                    </text>
                  </g>
                )}
                <text
                  x={x + 8}
                  y={36}
                  fontSize={9.5}
                  fill="#78716C"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {chord.quality}
                </text>
              </g>
            );
          })}

          {/* Continuous orchestral system bracket */}
          {score.staves.length > 0 && (
            <line
              x1={leftMargin}
              y1={topHeaderHeight + 24}
              x2={leftMargin}
              y2={
                topHeaderHeight +
                (score.staves.length - 1) * staveHeight +
                24 +
                4 * lineGap
              }
              stroke="#1C1917"
              strokeWidth={2.2}
            />
          )}

          {/* Actor Staves */}
          {score.staves.map((stave, sIdx) => {
            const staveBaseY = topHeaderHeight + sIdx * staveHeight;
            const staffTopY = staveBaseY + 24;
            const bottomLineY = staffTopY + 4 * lineGap;
            const audible = isStaveAudible(stave.actorId);
            const isMuted = mutedActorIds.has(stave.actorId);
            const isSolo = soloActorId === stave.actorId;
            const opacity = audible ? 1 : 0.34;
            const keySig = getKeySignatureLayout(
              score.keyRoot,
              score.mode,
              stave.instrument.clef
            );
            const keySigWidth = keySig.count > 0 ? keySig.count * 7 + 4 : 0;
            const timeSigX = leftMargin + 29 + keySigWidth;
            const firstMeasureOriginOffset = 46 + keySigWidth;

            return (
              <g key={stave.actorId}>
                {/* Subtle row separator */}
                {sIdx > 0 && (
                  <line
                    x1={0}
                    y1={staveBaseY}
                    x2={totalWidth}
                    y2={staveBaseY}
                    stroke="#F4EFE6"
                    strokeWidth={1}
                  />
                )}

                {/* Actor & instrument metadata + Vocal Soloist Badge + Psychometric Plaque + Mute/Solo/Inspect controls */}
                <foreignObject
                  x={10}
                  y={staffTopY - 12}
                  width={leftMargin - 18}
                  height={showCalculus ? 128 : 88}
                >
                  <div className="flex flex-col justify-center pr-2">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="truncate font-display text-[15px] font-semibold leading-tight text-[#1C1917]">
                        {stave.actorName}
                      </span>
                      <div className="flex shrink-0 items-center gap-1">
                        {onOpenPsychometricDrawer && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenPsychometricDrawer(stave.actorId)
                            }
                            title={`Edit ${stave.actorName} vocal soloist & McKenney-Lacan psychometrics`}
                            className="rounded border border-[#E5DFD3] bg-[#FBF9F5] p-0.5 text-[#8A692C] transition-colors hover:border-[#7C2D36] hover:text-[#7C2D36]"
                          >
                            <SlidersHorizontal className="h-3 w-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleSolo(stave.actorId)}
                          title={`Solo ${stave.actorName}`}
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
                            isSolo
                              ? "border-[#7C2D36] bg-[#7C2D36] text-[#FBF9F5]"
                              : "border-[#E5DFD3] bg-[#FBF9F5] text-[#57534E] hover:border-[#7C2D36]"
                          }`}
                        >
                          S
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleMute(stave.actorId)}
                          title={
                            isMuted
                              ? `Unmute ${stave.actorName}`
                              : `Mute ${stave.actorName}`
                          }
                          className={`rounded border p-0.5 transition-colors ${
                            isMuted
                              ? "border-[#7C2D36] bg-[#7C2D36]/10 text-[#7C2D36]"
                              : "border-[#E5DFD3] bg-[#FBF9F5] text-[#57534E] hover:text-[#1C1917]"
                          }`}
                        >
                          {isMuted ? (
                            <VolumeX className="h-3 w-3" />
                          ) : (
                            <Volume2 className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                    </div>
                    <span className="truncate text-[11px] font-semibold text-[#7C2D36]">
                      {stave.instrument.name} ·{" "}
                      {stave.instrument.clef === "treble" ? "Treble" : "Bass"}
                    </span>
                    {(() => {
                      const vp = stave.vocalProfile;
                      const isVocal = Boolean(vp && vp.mode !== "spoken");
                      const fachShort = vp
                        ? VOCAL_FACH_SPECS[vp.fach]?.shortLabel ?? "Mez."
                        : "";
                      const styleShort = vp
                        ? VOCAL_STYLES.find((v) => v.id === vp.mode)?.shortLabel ??
                          "Vocal"
                        : "";
                      const tuningTag =
                        vp && Math.abs(vp.tuningCents) >= 1
                          ? ` ${vp.tuningCents > 0 ? "+" : ""}${Math.round(vp.tuningCents)}¢`
                          : "";
                      return (
                        <span
                          className={`truncate text-[10px] ${
                            isVocal
                              ? "font-semibold text-[#8A692C]"
                              : "text-[#78716C]"
                          }`}
                        >
                          {isVocal
                            ? vp!.mode === "chamber_choir"
                              ? `SATB Choir${tuningTag}`
                              : `${fachShort} · ${styleShort}${tuningTag}`
                            : stave.voiceName
                            ? `Spoken (${stave.voiceName})`
                            : stave.role}
                        </span>
                      );
                    })()}
                    {showCalculus && stave.psychometricDossier && (() => {
                      const dossier = stave.psychometricDossier;
                      return (
                        <div className="mt-1 border-t border-[#E5DFD3] pt-1 font-mono-tabular text-[9.5px] leading-snug text-[#44403C]">
                          <div
                            tabIndex={0}
                            onMouseEnter={(e) =>
                              showTooltipFromPointer(
                                e,
                                buildDiscourseTooltip(dossier, stave.actorName)
                              )
                            }
                            onMouseMove={moveTooltipFromPointer}
                            onMouseLeave={hideTooltip}
                            onFocus={(e) =>
                              showTooltipFromFocus(
                                e,
                                buildDiscourseTooltip(dossier, stave.actorName)
                              )
                            }
                            onBlur={hideTooltip}
                            className="-mx-0.5 cursor-help truncate rounded px-0.5 font-semibold text-[#7C2D36] underline decoration-dotted decoration-[#C98D94]/80 underline-offset-2 transition-colors hover:bg-[#7C2D36]/10 focus:bg-[#7C2D36]/10 focus:outline-none"
                          >
                            {dossier.discourseSpec.code} ·{" "}
                            {dossier.discourseSpec.matheme}
                          </div>
                          <div
                            tabIndex={0}
                            onMouseEnter={(e) =>
                              showTooltipFromPointer(
                                e,
                                buildDiscGruTooltip(dossier, stave.actorName)
                              )
                            }
                            onMouseMove={moveTooltipFromPointer}
                            onMouseLeave={hideTooltip}
                            onFocus={(e) =>
                              showTooltipFromFocus(
                                e,
                                buildDiscGruTooltip(dossier, stave.actorName)
                              )
                            }
                            onBlur={hideTooltip}
                            className="-mx-0.5 cursor-help truncate rounded px-0.5 text-[#57534E] underline decoration-dotted decoration-[#C8BFB0] underline-offset-2 transition-colors hover:bg-[#8A692C]/10 hover:text-[#1C1917] focus:bg-[#8A692C]/10 focus:outline-none"
                          >
                            D{dossier.disc.D.toFixed(1)} I
                            {dossier.disc.I.toFixed(1)} S
                            {dossier.disc.S.toFixed(1)} C
                            {dossier.disc.C.toFixed(1)} · r
                            {dossier.gruResetGate.toFixed(2)} z
                            {dossier.gruUpdateGate.toFixed(2)}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </foreignObject>

                {/* 5 Engraving Staff Lines */}
                <g opacity={opacity}>
                  {[0, 1, 2, 3, 4].map((lineIdx) => (
                    <line
                      key={`line-${lineIdx}`}
                      x1={leftMargin}
                      y1={staffTopY + lineIdx * lineGap}
                      x2={leftMargin + score.barCount * measureWidth}
                      y2={staffTopY + lineIdx * lineGap}
                      stroke="#A8A29E"
                      strokeWidth={0.95}
                    />
                  ))}

                  {/* Clef marker */}
                  <text
                    x={leftMargin + 6}
                    y={
                      stave.instrument.clef === "treble"
                        ? staffTopY + 31
                        : staffTopY + 28
                    }
                    fontSize={stave.instrument.clef === "treble" ? 30 : 24}
                    fill="#1C1917"
                    style={{ fontFamily: "Georgia, serif" }}
                  >
                    {stave.instrument.clef === "treble" ? "𝄞" : "𝄢"}
                  </text>

                  {/* Engraved Key Signature */}
                  {keySig.type &&
                    keySig.offsets.map((off, accIdx) => (
                      <text
                        key={`ks-${stave.actorId}-${accIdx}`}
                        x={leftMargin + 27 + accIdx * 7}
                        y={bottomLineY - off * halfGap + 4}
                        fontSize={12}
                        fill="#1C1917"
                        style={{ fontFamily: "Georgia, serif" }}
                      >
                        {keySig.type === "#" ? "♯" : "♭"}
                      </text>
                    ))}

                  {/* Time signature on first measure */}
                  <text
                    x={timeSigX}
                    y={staffTopY + 17}
                    fontSize={12}
                    fontWeight={700}
                    fill="#1C1917"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {score.timeSignature.split("/")[0]}
                  </text>
                  <text
                    x={timeSigX}
                    y={staffTopY + 34}
                    fontSize={12}
                    fontWeight={700}
                    fill="#1C1917"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {score.timeSignature.split("/")[1]}
                  </text>

                  {/* Measures, barlines, rests, beamed notes, dynamics, and lyric underlay */}
                  {stave.measures.map((measure, mIdx) => {
                    const mx = leftMargin + mIdx * measureWidth;
                    const noteOriginX =
                      mIdx === 0 ? mx + firstMeasureOriginOffset : mx + 14;
                    const usableWidth =
                      mIdx === 0
                        ? Math.max(76, measureWidth - firstMeasureOriginOffset - 12)
                        : measureWidth - 26;
                    const isFinal = mIdx === score.barCount - 1;
                    const isCurrentBar = isPlaying && mIdx === currentMeasure;

                    const rests = computeMeasureRests(
                      measure.notes,
                      score.beatsPerMeasure
                    );
                    const { groups: beamGroups, beamedIndices } =
                      computeBeamGroups(measure.notes, score.beatsPerMeasure);

                    // Precompute note geometry so beams and stems share exact coordinates
                    const noteLayouts = measure.notes.map((note) => {
                      const offset = Math.max(
                        -4,
                        Math.min(
                          12,
                          noteToStaffOffset(
                            note,
                            stave.instrument.clef,
                            stave.instrument.id
                          )
                        )
                      );
                      const ny = bottomLineY - offset * halfGap;
                      const beatRatio =
                        (note.startBeat + 0.25) /
                        Math.max(1, score.beatsPerMeasure);
                      const nx = noteOriginX + beatRatio * usableWidth;
                      return { note, offset, nx, ny };
                    });

                    // Determine unified stem direction and beam endpoint Y per beam group
                    const stemDirOverride = new Map<number, boolean>();
                    const stemTipOverride = new Map<number, number>();
                    const renderedBeams: Array<{
                      key: string;
                      x1: number;
                      y1: number;
                      x2: number;
                      y2: number;
                      stemUp: boolean;
                      secondarySegments: Array<{
                        x1: number;
                        y1: number;
                        x2: number;
                        y2: number;
                      }>;
                    }> = [];

                    beamGroups.forEach((group, gIdx) => {
                      const items = group.noteIndices.map((idx) => noteLayouts[idx]);
                      const avgOffset =
                        items.reduce((acc, it) => acc + it.offset, 0) /
                        items.length;
                      const stemUp = avgOffset < 4;
                      const first = items[0];
                      const last = items[items.length - 1];
                      const x1 = stemUp ? first.nx + 4.7 : first.nx - 4.7;
                      const x2 = stemUp ? last.nx + 4.7 : last.nx - 4.7;

                      // Clamp beam slope gently for clean music engraving
                      const rawSlope = (last.ny - first.ny) * 0.45;
                      const maxSlope = 10;
                      const slope = Math.max(-maxSlope, Math.min(maxSlope, rawSlope));

                      const baseTipY = stemUp
                        ? Math.min(...items.map((it) => it.ny)) - 25
                        : Math.max(...items.map((it) => it.ny)) + 25;
                      // Ensure beam clears all noteheads by at least 19px
                      const y1 = baseTipY - slope / 2;
                      const y2 = baseTipY + slope / 2;
                      const spanX = Math.max(1, x2 - x1);

                      const secondarySegments: Array<{
                        x1: number;
                        y1: number;
                        x2: number;
                        y2: number;
                      }> = [];
                      const subShift = stemUp ? 4.5 : -4.5;

                      group.noteIndices.forEach((noteIdx, posInGroup) => {
                        const it = noteLayouts[noteIdx];
                        const sx = stemUp ? it.nx + 4.7 : it.nx - 4.7;
                        const t = (sx - x1) / spanX;
                        const tipY = y1 + t * (y2 - y1);
                        stemDirOverride.set(noteIdx, stemUp);
                        stemTipOverride.set(noteIdx, tipY);

                        if (it.note.durationBeats <= 0.3) {
                          const nextNoteIdx = group.noteIndices[posInGroup + 1];
                          const nextIt =
                            nextNoteIdx !== undefined
                              ? noteLayouts[nextNoteIdx]
                              : null;
                          if (nextIt && nextIt.note.durationBeats <= 0.3) {
                            const nsx = stemUp ? nextIt.nx + 4.7 : nextIt.nx - 4.7;
                            const nt = (nsx - x1) / spanX;
                            const nTipY = y1 + nt * (y2 - y1);
                            secondarySegments.push({
                              x1: sx,
                              y1: tipY + subShift,
                              x2: nsx,
                              y2: nTipY + subShift,
                            });
                          } else {
                            // Partial sixteenth beamlet
                            const dir = posInGroup === group.noteIndices.length - 1 ? -1 : 1;
                            const bx2 = sx + dir * 7;
                            const bt = (bx2 - x1) / spanX;
                            const bTipY = y1 + bt * (y2 - y1);
                            secondarySegments.push({
                              x1: sx,
                              y1: tipY + subShift,
                              x2: bx2,
                              y2: bTipY + subShift,
                            });
                          }
                        }
                      });

                      renderedBeams.push({
                        key: `beam-${mIdx}-${gIdx}`,
                        x1,
                        y1,
                        x2,
                        y2,
                        stemUp,
                        secondarySegments,
                      });
                    });

                    return (
                      <g key={`m-${stave.actorId}-${mIdx}`}>
                        {/* Barline */}
                        <line
                          x1={mx + measureWidth}
                          y1={staffTopY}
                          x2={mx + measureWidth}
                          y2={bottomLineY}
                          stroke="#44403C"
                          strokeWidth={isFinal ? 2.4 : 1}
                        />
                        {isFinal && (
                          <line
                            x1={mx + measureWidth - 4.5}
                            y1={staffTopY}
                            x2={mx + measureWidth - 4.5}
                            y2={bottomLineY}
                            stroke="#44403C"
                            strokeWidth={0.9}
                          />
                        )}

                        {/* Dynamic marking */}
                        {(mIdx === 0 ||
                          measure.dynamic !==
                            stave.measures[mIdx - 1]?.dynamic) && (
                          <text
                            x={noteOriginX - 2}
                            y={bottomLineY + 21}
                            fontSize={12}
                            fontWeight={700}
                            fontStyle="italic"
                            fill="#7C2D36"
                            style={{ fontFamily: "var(--font-display)" }}
                          >
                            {measure.dynamic}
                          </text>
                        )}

                        {/* Engraved Rest Glyphs for Silent Gaps & Whole-Measure Rests */}
                        {rests.map((rest, rIdx) => {
                          const rx =
                            rest.kind === "whole"
                              ? noteOriginX + usableWidth * 0.48
                              : noteOriginX +
                                ((rest.startBeat + 0.25) /
                                  Math.max(1, score.beatsPerMeasure)) *
                                  usableWidth;
                          return renderRestSvg(
                            rest,
                            rx,
                            staffTopY,
                            lineGap,
                            `rest-${mIdx}-${rIdx}`
                          );
                        })}

                        {/* Beaming bars for contiguous eighths & sixteenths */}
                        {renderedBeams.map((beam) => (
                          <g key={beam.key}>
                            <line
                              x1={beam.x1}
                              y1={beam.y1}
                              x2={beam.x2}
                              y2={beam.y2}
                              stroke="#1C1917"
                              strokeWidth={3.1}
                              strokeLinecap="butt"
                            />
                            {beam.secondarySegments.map((seg, segIdx) => (
                              <line
                                key={`${beam.key}-sub-${segIdx}`}
                                x1={seg.x1}
                                y1={seg.y1}
                                x2={seg.x2}
                                y2={seg.y2}
                                stroke="#1C1917"
                                strokeWidth={2.3}
                                strokeLinecap="butt"
                              />
                            ))}
                          </g>
                        ))}

                        {/* Notes */}
                        {noteLayouts.map(({ note, offset, nx, ny }, nIdx) => {
                          const isHollow = note.durationBeats >= 2;
                          const isWhole = note.durationBeats >= 3.9;
                          const isSixteenth = note.durationBeats <= 0.3;
                          const isEighthOrShorter = note.durationBeats <= 0.55;
                          const isDotted = isDottedDuration(note.durationBeats);
                          const isBeamed = beamedIndices.has(nIdx);
                          const stemUp = stemDirOverride.has(nIdx)
                            ? stemDirOverride.get(nIdx)!
                            : offset < 4;
                          const stemTipY = stemTipOverride.has(nIdx)
                            ? stemTipOverride.get(nIdx)!
                            : stemUp
                            ? ny - 26
                            : ny + 26;

                          const ledgers: number[] = [];
                          if (offset <= -2) {
                            for (let l = -2; l >= offset; l -= 2) ledgers.push(l);
                          } else if (offset >= 10) {
                            for (let l = 10; l <= offset; l += 2) ledgers.push(l);
                          }

                          const isSounding =
                            isPlaying &&
                            audible &&
                            mIdx === currentMeasure &&
                            currentBeat >= note.startBeat - 0.05 &&
                            currentBeat <
                              note.startBeat +
                                Math.max(0.25, note.durationBeats);
                          const noteStroke = isSounding ? "#7C2D36" : "#1C1917";
                          const noteFill = isHollow
                            ? isSounding
                              ? "#FDF2F3"
                              : "#FFFFFF"
                            : noteStroke;

                          // Place augmentation dot slightly above line if note sits on a staff line
                          const dotY = offset % 2 === 0 ? ny - 2.5 : ny;

                          return (
                            <g
                              key={`n-${mIdx}-${nIdx}`}
                              onClick={
                                onAuditionNote
                                  ? (e) => {
                                      e.stopPropagation();
                                      onAuditionNote(
                                        note.midi,
                                        stave.instrument.family,
                                        stave.instrument.id,
                                        measure.calculus?.audioMod,
                                        stave.timbre
                                      );
                                    }
                                  : undefined
                              }
                              className={
                                onAuditionNote ? "cursor-pointer" : undefined
                              }
                            >
                              {isSounding && (
                                <circle
                                  cx={nx}
                                  cy={ny}
                                  r={9.5}
                                  fill="#7C2D36"
                                  fillOpacity={0.18}
                                />
                              )}
                              {ledgers.map((l) => (
                                <line
                                  key={`ledger-${l}`}
                                  x1={nx - 9}
                                  y1={bottomLineY - l * halfGap}
                                  x2={nx + 9}
                                  y2={bottomLineY - l * halfGap}
                                  stroke="#78716C"
                                  strokeWidth={0.9}
                                />
                              ))}

                              {note.accidental && (
                                <text
                                  x={nx - 12}
                                  y={ny + 4}
                                  fontSize={12}
                                  fill={noteStroke}
                                  style={{ fontFamily: "Georgia, serif" }}
                                >
                                  {note.accidental === "#" ? "♯" : "♭"}
                                </text>
                              )}

                              <ellipse
                                cx={nx}
                                cy={ny}
                                rx={isSounding ? 5.8 : 5.2}
                                ry={isSounding ? 4.3 : 3.8}
                                transform={`rotate(-18 ${nx} ${ny})`}
                                fill={noteFill}
                                stroke={noteStroke}
                                strokeWidth={isSounding ? 1.8 : 1.35}
                                aria-label={`${note.step}${note.accidental ?? ""}${note.octave} (${stave.instrument.name})`}
                              />

                              {isDotted && (
                                <circle
                                  cx={nx + 9.2}
                                  cy={dotY}
                                  r={1.7}
                                  fill={noteStroke}
                                  aria-label="Augmentation dot"
                                />
                              )}

                              {!isWhole && (
                                <line
                                  x1={stemUp ? nx + 4.7 : nx - 4.7}
                                  y1={ny}
                                  x2={stemUp ? nx + 4.7 : nx - 4.7}
                                  y2={stemTipY}
                                  stroke={noteStroke}
                                  strokeWidth={isSounding ? 1.5 : 1.25}
                                />
                              )}

                              {/* Isolated (unbeamed) eighth or sixteenth flag(s) */}
                              {isEighthOrShorter && !isWhole && !isBeamed && (
                                <>
                                  <path
                                    d={
                                      stemUp
                                        ? `M ${nx + 4.7} ${stemTipY} Q ${nx + 12} ${stemTipY + 6} ${nx + 10} ${stemTipY + 14}`
                                        : `M ${nx - 4.7} ${stemTipY} Q ${nx + 3} ${stemTipY - 6} ${nx + 1} ${stemTipY - 14}`
                                    }
                                    fill="none"
                                    stroke={noteStroke}
                                    strokeWidth={1.4}
                                  />
                                  {isSixteenth && (
                                    <path
                                      d={
                                        stemUp
                                          ? `M ${nx + 4.7} ${stemTipY + 5} Q ${nx + 12} ${stemTipY + 11} ${nx + 10} ${stemTipY + 19}`
                                          : `M ${nx - 4.7} ${stemTipY - 5} Q ${nx + 3} ${stemTipY - 11} ${nx + 1} ${stemTipY - 19}`
                                      }
                                      fill="none"
                                      stroke={noteStroke}
                                      strokeWidth={1.4}
                                    />
                                  )}
                                </>
                              )}

                              {note.articulation === "staccato" && (
                                <circle
                                  cx={nx}
                                  cy={stemUp ? ny + 8 : ny - 8}
                                  r={1.6}
                                  fill="#1C1917"
                                />
                              )}
                              {note.articulation === "marcato" && (
                                <text
                                  x={nx}
                                  y={stemUp ? ny + 13 : ny - 9}
                                  textAnchor="middle"
                                  fontSize={11}
                                  fontWeight={700}
                                  fill="#7C2D36"
                                >
                                  ^
                                </text>
                              )}
                            </g>
                          );
                        })}

                        {/* Pure Sung Libretto Underlay beneath EVERY Singing Character Stave */}
                        {measure.lyricPhrase && (
                          <text
                            x={mx + 8}
                            y={bottomLineY + 42}
                            fontSize={12}
                            fontStyle="italic"
                            fontWeight={isCurrentBar ? 700 : 500}
                            fill={isCurrentBar ? "#7C2D36" : "#1C1917"}
                            style={{ fontFamily: "var(--font-display)" }}
                          >
                            {measure.lyricPhrase.length > 28
                              ? `${measure.lyricPhrase.slice(0, 27)}…`
                              : measure.lyricPhrase}
                          </text>
                        )}

                        {/* McKenney-Lacan Per-Stave Psychometric Calculus Strip (Tier 2 & Tier 3) */}
                        {showCalculus && measure.calculus && (() => {
                          const calc = measure.calculus;
                          const staveHasLyrics = stave.measures.some((ms) =>
                            Boolean(ms.lyricPhrase?.trim())
                          );
                          const stripTopY = staveHasLyrics
                            ? bottomLineY + 52
                            : bottomLineY + 32;
                          const stripH = engravingTier === "full" ? 42 : 24;
                          const stripKey = `${stave.actorId}:${mIdx}`;
                          const isStripHovered = hoveredStripKey === stripKey;
                          const isInspected =
                            inspectedCell?.actorId === stave.actorId &&
                            inspectedCell?.measureIndex === mIdx;
                          const stripFill = isInspected
                            ? "#F5E7E9"
                            : isStripHovered
                            ? "#F7F1E6"
                            : calc.isScansion
                            ? "#FDF3F4"
                            : "#FBF9F5";
                          const stripStroke = isInspected
                            ? "#7C2D36"
                            : isStripHovered
                            ? "#8A692C"
                            : calc.isScansion
                            ? "#C98D94"
                            : "#E5DFD3";
                          const primaryColor = calc.isScansion
                            ? "#7C2D36"
                            : calc.pointDeCapiton
                            ? "#8A692C"
                            : calc.borromeanJ > 0.35
                            ? "#1E3A8A"
                            : "#292524";

                          const maxCharsRow1 = engravingTier === "full" ? 36 : 26;
                          const row1Text =
                            engravingTier === "full"
                              ? calc.ledgerRow1.length > maxCharsRow1
                                ? `${calc.ledgerRow1.slice(0, maxCharsRow1 - 1)}…`
                                : calc.ledgerRow1
                              : calc.symbolicBadge;
                          const row2Text =
                            calc.ledgerRow2.length > 38
                              ? `${calc.ledgerRow2.slice(0, 37)}…`
                              : calc.ledgerRow2;

                          return (
                            <g
                              onClick={
                                onInspectMeasure
                                  ? (e) => {
                                      e.stopPropagation();
                                      onInspectMeasure(stave.actorId, mIdx);
                                    }
                                  : undefined
                              }
                              onMouseEnter={(e) => {
                                setHoveredStripKey(stripKey);
                                showTooltipFromPointer(
                                  e,
                                  buildMeasureCalculusTooltip({
                                    calc,
                                    actorName: stave.actorName,
                                    measureNumber: mIdx + 1,
                                    chordSymbol: measure.chordSymbol,
                                    engravingTier,
                                    canInspect: Boolean(onInspectMeasure),
                                  })
                                );
                              }}
                              onMouseMove={moveTooltipFromPointer}
                              onMouseLeave={hideTooltip}
                              className={
                                onInspectMeasure ? "cursor-pointer" : "cursor-help"
                              }
                              aria-label={`Inspect McKenney-Lacan calculus for ${stave.actorName} measure ${mIdx + 1}: ${calc.symbolicBadge}`}
                            >
                              <rect
                                x={mx + 3}
                                y={stripTopY}
                                width={measureWidth - 6}
                                height={stripH}
                                rx={2}
                                fill={stripFill}
                                stroke={stripStroke}
                                strokeWidth={
                                  isInspected ? 1.35 : isStripHovered ? 1.15 : 0.75
                                }
                              />
                              <text
                                x={mx + 8}
                                y={stripTopY + (engravingTier === "full" ? 14 : 15)}
                                fontSize={engravingTier === "full" ? 8.6 : 9.4}
                                fontWeight={600}
                                fill={primaryColor}
                                style={{ fontFamily: "var(--font-mono)" }}
                              >
                                {row1Text}
                              </text>
                              {engravingTier === "symbolic" &&
                                (calc.dominantDarkTriad ||
                                  Math.abs(calc.audioMod.detuneCents) >= 3) && (
                                  <text
                                    x={mx + measureWidth - 8}
                                    y={stripTopY + 15}
                                    textAnchor="end"
                                    fontSize={8.5}
                                    fill="#78716C"
                                    style={{ fontFamily: "var(--font-mono)" }}
                                  >
                                    {calc.dominantDarkTriad
                                      ? `DT:${calc.dominantDarkTriad}`
                                      : `${calc.audioMod.detuneCents > 0 ? "+" : ""}${Math.round(calc.audioMod.detuneCents)}¢`}
                                  </text>
                                )}
                              {engravingTier === "full" && (
                                <text
                                  x={mx + 8}
                                  y={stripTopY + 31}
                                  fontSize={8.2}
                                  fill="#57534E"
                                  style={{ fontFamily: "var(--font-mono)" }}
                                >
                                  {row2Text}
                                </text>
                              )}
                            </g>
                          );
                        })()}
                      </g>
                    );
                  })}
                </g>
              </g>
            );
          })}

          {/* Live Playhead */}
          {playheadX !== null && (
            <g>
              <line
                x1={playheadX}
                y1={0}
                x2={playheadX}
                y2={totalHeight}
                style={{ stroke: "var(--ui-playhead)" }}
                strokeWidth={1.85}
              />
              <polygon
                points={`${playheadX - 5},0 ${playheadX + 5},0 ${playheadX},7`}
                style={{ fill: "var(--ui-playhead)" }}
              />
            </g>
          )}
        </svg>
      </div>

      {/* Viewport-clamped Psychometric Notation Glossary Tooltip (rendered outside SVG) */}
      {hoveredTooltip && (() => {
        const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
        const vh = typeof window !== "undefined" ? window.innerHeight : 800;
        const tooltipW = 348;
        const estimatedH = Math.min(
          420,
          98 + hoveredTooltip.data.items.length * 54
        );
        const rawLeft = hoveredTooltip.x + 16;
        const left =
          rawLeft + tooltipW > vw - 12
            ? Math.max(12, hoveredTooltip.x - tooltipW - 16)
            : Math.max(12, rawLeft);
        const rawTop = hoveredTooltip.y + 16;
        const top =
          rawTop + estimatedH > vh - 12
            ? Math.max(12, hoveredTooltip.y - estimatedH - 12)
            : Math.max(12, rawTop);

        return (
          <div
            role="tooltip"
            style={{ left: `${left}px`, top: `${top}px`, width: `${tooltipW}px` }}
            className="pointer-events-none fixed z-[120] rounded-md border border-[#44403C] bg-[#1C1917]/[0.97] p-3 text-[#FBF9F5] shadow-2xl backdrop-blur-sm"
          >
            <div className="flex items-baseline justify-between gap-2 border-b border-[#44403C]/80 pb-1.5">
              <div className="min-w-0">
                <div className="font-mono-tabular text-[9px] font-semibold uppercase tracking-[0.14em] text-[#D4B475]">
                  {hoveredTooltip.data.category}
                </div>
                <div className="truncate font-display text-[13.5px] font-semibold leading-snug text-[#FBF9F5]">
                  {hoveredTooltip.data.title}
                </div>
              </div>
              {hoveredTooltip.data.subtitle && (
                <div className="shrink-0 rounded border border-[#44403C] bg-[#292524] px-1.5 py-0.5 font-mono-tabular text-[10px] font-semibold text-[#E8A5AD]">
                  {hoveredTooltip.data.subtitle}
                </div>
              )}
            </div>

            <div className="mt-2 space-y-1.5">
              {hoveredTooltip.data.items.map((item, idx) => {
                const badgeTone =
                  item.accent === "crimson"
                    ? "border-[#7C2D36] bg-[#7C2D36]/25 text-[#F4B4BC]"
                    : item.accent === "gold"
                    ? "border-[#8A692C] bg-[#8A692C]/25 text-[#E8CF96]"
                    : item.accent === "navy"
                    ? "border-[#3B5998] bg-[#1E3A8A]/35 text-[#BFDBFE]"
                    : "border-[#57534E] bg-[#292524] text-[#E7E5E4]";

                return (
                  <div
                    key={`${item.symbol}-${idx}`}
                    className="grid grid-cols-[auto_1fr] items-start gap-2 text-[11px] leading-snug"
                  >
                    <span
                      className={`mt-0.5 inline-block min-w-[46px] rounded border px-1.5 py-0.5 text-center font-mono-tabular text-[10px] font-semibold ${badgeTone}`}
                    >
                      {item.symbol}
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold text-[#FBF9F5]">
                        {item.label}
                      </div>
                      <div className="text-[10.5px] leading-relaxed text-[#D6D3D1]">
                        {item.detail}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {hoveredTooltip.data.footer && (
              <div className="mt-2 border-t border-[#44403C]/80 pt-1.5 font-mono-tabular text-[9.5px] text-[#A8A29E]">
                {hoveredTooltip.data.footer}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}
