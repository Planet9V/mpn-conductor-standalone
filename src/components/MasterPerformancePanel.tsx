"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Copy,
  FileAudio,
  FileCode2,
  FileMusic,
  Film,
  Loader2,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { useAuth, useStudio } from "@/context/AppProviders";
import {
  exportMultiMovementMidi,
  stitchMasterPerformanceToWavBlob,
  type StitchedMasterPerformanceResult,
} from "@/lib/suite-audio";
import { exportMultiActBookToPdf } from "@/lib/pdf-exporter";
import { downloadOfflineExhibitHtml } from "@/lib/exhibit-exporter";
import type { SceneTransitionPolicy } from "@/lib/narrative-continuity";
import { saveUserScript } from "@/lib/firestore-service";
import { upsertLocalPlay } from "@/lib/local-conservatory-store";
import {
  extractPerformanceLibretto,
  formatSceneForDisplay,
  type DialogueCueSheet,
} from "@/lib/play-script-parser";
import {
  recommendVoiceForActor,
  type DramaticVoiceName,
} from "@/lib/psychometric-calculus";
import { runAsyncAudioJob } from "@/lib/safe-fetch";
import { PercentageProgressBar } from "./PercentageProgressBar";

export function MasterPerformancePanel() {
  const { user } = useAuth();
  const studio = useStudio();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [isCompiling, setIsCompiling] = useState(false);
  const [autoSynthesizeVoices, setAutoSynthesizeVoices] = useState(true);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [progressPct, setProgressPct] = useState<number>(0);
  const [stitchedMaster, setStitchedMaster] =
    useState<StitchedMasterPerformanceResult | null>(null);
  const [stitchedUrl, setStitchedUrl] = useState<string | null>(null);

  const compileMasterWav = async (autoDownload: boolean) => {
    setIsCompiling(true);
    setProgressPct(6);
    setProgressText("Preparing multi-act movement scores…");
    try {
      const initialCompiled = studio.buildAllSceneScores();
      const voiceUrlByScene: Record<string, string> = {};
      const cueSheetByScene: Record<string, DialogueCueSheet | null> = {};
      for (const [k, v] of Object.entries(studio.renderedVoiceSuite)) {
        if (v?.audioDataUrl) voiceUrlByScene[k] = v.audioDataUrl;
        if (v?.cueSheet) cueSheetByScene[k] = v.cueSheet;
      }

      if (autoSynthesizeVoices) {
        const usedVoices = new Set<DramaticVoiceName>();
        const canonicalActors = studio.actors.map((actor, idx) => {
          const voice = recommendVoiceForActor(actor, idx, usedVoices);
          usedVoices.add(voice);
          return { ...actor, voiceName: voice };
        });

        for (let i = 0; i < initialCompiled.length; i++) {
          const mv = initialCompiled[i];
          if (voiceUrlByScene[mv.sceneId]) continue;
          const sc = studio.scenes.find((s) => s.id === mv.sceneId);
          const isCurrentActive = studio.activeScene?.id === mv.sceneId;
          const sceneText = isCurrentActive
            ? studio.scriptText
            : sc
            ? formatSceneForDisplay(sc)
            : "";
          const sceneStaging = isCurrentActive
            ? studio.stagingContext
            : sc
            ? {
                playIntro: studio.playIntro,
                playSetting: studio.playSetting,
                sceneLabel: `${sc.act}, ${sc.sceneNumber} — ${sc.title}`,
                sceneIntro: sc.intro,
                sceneSetting: sc.setting,
                stageDirections: sc.stageDirections,
                dialogueLines: sc.dialogueLines,
                interactions: sc.interactions,
              }
            : null;
          const perf = extractPerformanceLibretto({
            rawText: sceneText,
            staging: sceneStaging,
          });
          if (perf.spokenLines.length === 0) continue;

          const pct =
            8 + Math.round((i / Math.max(1, initialCompiled.length)) * 45);
          setProgressPct(pct);
          setProgressText(
            `Synthesizing ${perf.distinctSpeakers.length} actor voices for ${mv.act}, ${mv.sceneNumber} (${i + 1}/${initialCompiled.length})…`
          );

          const res = await runAsyncAudioJob<{
            audioDataUrl?: string;
            mode?: string;
            lineCount?: number;
            durationSec?: number;
            speechOnlySec?: number;
            cueSheet?: DialogueCueSheet | null;
            language?: typeof studio.performanceLanguage;
            languageLabel?: string;
            voiceAssignments?: Array<{ speaker: string; voiceName: string }>;
            orderedTurns?: Array<{
              order: number;
              speaker: string;
              voiceName: string;
              lineCount: number;
              text?: string;
              preview: string;
              startSec?: number;
              endSec?: number;
              trauma?: number;
              entropy?: number;
              isCuspRupture?: boolean;
            }>;
            error?: string;
          }>(
            "/api/voice/perform",
            {
              rawText: sceneText,
              stagingContext: sceneStaging,
              actors: canonicalActors,
              psychometrics: sc?.psychometrics ?? studio.psychometrics,
              language: studio.performanceLanguage,
            },
            {
              onStage: (stageMsg) => {
                setProgressText(`${mv.sceneNumber} Voices — ${stageMsg}`);
              },
            }
          );

          if (res.ok && res.data.audioDataUrl) {
            const vTrack = {
              audioDataUrl: res.data.audioDataUrl,
              mode: res.data.mode || "ensemble",
              voiceAssignments: res.data.voiceAssignments || [],
              orderedTurns: res.data.orderedTurns,
              sceneId: mv.sceneId,
              lineCount: res.data.lineCount,
              durationSec: res.data.durationSec,
              speechOnlySec: res.data.speechOnlySec,
              cueSheet: res.data.cueSheet ?? null,
              language: res.data.language ?? studio.performanceLanguage,
              languageLabel: res.data.languageLabel,
            };
            studio.setVoiceTrackForScene(mv.sceneId, vTrack);
            if (isCurrentActive) {
              studio.setVoiceAudition(vTrack);
            }
            voiceUrlByScene[mv.sceneId] = vTrack.audioDataUrl;
            cueSheetByScene[mv.sceneId] = vTrack.cueSheet ?? null;
          }
        }
      }

      // Rebuild movement scores locked to every scene's real spoken cueSheet
      const compiled = studio.buildAllSceneScores(cueSheetByScene);

      const result = await stitchMasterPerformanceToWavBlob({
        movements: compiled.map((mv) => ({
          act: mv.act,
          label: `${mv.act}, ${mv.sceneNumber}: ${mv.title}`,
          score: mv.score,
          musicDataUrl: studio.renderedSuite[mv.sceneId]?.audioDataUrl ?? null,
          voiceDataUrl: voiceUrlByScene[mv.sceneId] ?? null,
          cueSheet: cueSheetByScene[mv.sceneId] ?? mv.score.cueSheet ?? null,
        })),
        transitionMode: studio.transitionMode,
        entractePauseSec: studio.entractePauseSec,
        normalizeLoudness: studio.normalizeLoudness,
        practicum: studio.practicumConfig,
        onProgress: (cur, tot, lbl) => {
          setProgressPct(
            Math.min(95, 55 + Math.round((cur / Math.max(1, tot)) * 38))
          );
          setProgressText(`Stitching movement ${cur}/${tot}: ${lbl}…`);
        },
      });

      if (stitchedUrl) URL.revokeObjectURL(stitchedUrl);
      const nextUrl = URL.createObjectURL(result.blob);
      setStitchedMaster(result);
      setStitchedUrl(nextUrl);

      if (autoDownload) {
        const slug =
          studio.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "mpn";
        const a = document.createElement("a");
        a.href = nextUrl;
        a.download = `${slug}-complete-master-performance.wav`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }

      setProgressPct(100);
      setProgressText(
        `Compiled unified ${compiled.length}-movement WAV master (${result.durationSec.toFixed(1)}s, RMS gain ×${result.normalizationGain.toFixed(2)}).`
      );
      return { compiled, result };
    } catch (err) {
      setProgressText(
        err instanceof Error
          ? err.message
          : "Could not stitch complete performance."
      );
      return null;
    } finally {
      setIsCompiling(false);
    }
  };

  const handleExportUnifiedMidi = () => {
    const compiled = studio.buildAllSceneScores();
    const bytes = exportMultiMovementMidi(
      compiled.map((mv) => ({
        label: `${mv.act}, ${mv.sceneNumber}: ${mv.title}`,
        score: mv.score,
      }))
    );
    const ab = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength
    ) as ArrayBuffer;
    const blob = new Blob([ab], { type: "audio/midi" });
    const url = URL.createObjectURL(blob);
    const slug =
      studio.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "mpn";
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}-unified-multi-act.mid`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setProgressText(
      `Exported unified ${compiled.length}-movement Standard MIDI File.`
    );
  };

  const handleExportMultiActBook = () => {
    const compiled = studio.buildAllSceneScores();
    exportMultiActBookToPdf({
      title: studio.title,
      author: studio.author,
      subtitle: `${studio.theme || "Complete Multi-Act Performance"} · Continuity γ=${studio.continuityGamma.toFixed(2)}`,
      movements: compiled.map((mv) => ({
        act: mv.act,
        sceneNumber: mv.sceneNumber,
        title: mv.title,
        score: mv.score,
      })),
      format: "conductor",
      engravingTier: studio.engravingTier,
    });
    setProgressText(
      `Exported ${compiled.length}-movement Conductor Score Book PDF.`
    );
  };

  const handleExportOfflineExhibit = async () => {
    const compiledResult = await compileMasterWav(false);
    if (!compiledResult) return;
    const { compiled, result } = compiledResult;
    const transitionLabel =
      studio.transitionMode === "pivot_bridge"
        ? "2-Bar Neo-Riemannian Pivot Bridge"
        : studio.transitionMode === "crossfade_attacca"
        ? "Crossfaded Attacca"
        : `Entr'acte Pause (${studio.entractePauseSec.toFixed(1)}s)`;

    downloadOfflineExhibitHtml({
      title: studio.title,
      author: studio.author,
      subtitle: studio.theme || "McKenney-Lacan Multi-Act Conservatory Edition",
      transitionLabel,
      continuityGamma: studio.continuityGamma,
      audioDataUrl: result.dataUrl,
      chapters: result.chapters,
      movements: compiled.map((mv, idx) => ({
        act: mv.act,
        sceneNumber: mv.sceneNumber,
        title: mv.title,
        setting: mv.setting,
        score: mv.score,
        startSec: result.chapters[idx]?.startSec,
        endSec: result.chapters[idx]?.endSec,
      })),
    });
    setProgressText(
      "Downloaded self-contained Offline Interactive Archival Exhibit (.html)."
    );
  };

  const handleSavePlayAndTakes = async () => {
    setIsCompiling(true);
    try {
      const fullSource = studio.scenes
        .map((sc) => `${sc.act}, ${sc.sceneNumber}: ${sc.title}\n${formatSceneForDisplay(sc)}`)
        .join("\n\n");
      const isExistingCloudDoc = Boolean(
        user &&
          studio.activeScriptId &&
          !studio.activeScriptId.startsWith("local_") &&
          !studio.activeScriptId.startsWith("hamlet") &&
          !studio.activeScriptId.startsWith("oedipus") &&
          !studio.activeScriptId.startsWith("macbeth") &&
          !studio.activeScriptId.startsWith("antigone")
      );

      if (user) {
        await saveUserScript(
          user.uid,
          {
            title: studio.title,
            author: studio.author,
            theme: studio.theme,
            playIntro: studio.playIntro,
            playSetting: studio.playSetting,
            sourceText: fullSource || studio.title,
            scenes: studio.scenes,
            styleId: studio.styleId,
            keyRoot: studio.keyRoot,
            timeSignature: studio.timeSignature,
            singText: studio.singText,
            vocalStyle: studio.vocalStyle,
            psychometrics: studio.psychometrics,
            actors: studio.actors,
            takes: studio.takes,
          },
          isExistingCloudDoc ? studio.activeScriptId! : undefined
        );
        setProgressText(
          `Saved "${studio.title}" (${studio.scenes.length} scenes, ${studio.takes.length} takes) to Firebase archive.`
        );
      } else {
        const localId =
          studio.activeScriptId?.startsWith("local_")
            ? studio.activeScriptId
            : `local_play_${Date.now()}`;
        upsertLocalPlay({
          id: localId,
          ownerId: "local",
          title: studio.title,
          author: studio.author,
          theme: studio.theme,
          playIntro: studio.playIntro,
          playSetting: studio.playSetting,
          sourceText: fullSource || studio.title,
          scenes: studio.scenes,
          styleId: studio.styleId,
          keyRoot: studio.keyRoot,
          timeSignature: studio.timeSignature,
          singText: studio.singText,
          vocalStyle: studio.vocalStyle,
          psychometrics: studio.psychometrics,
          actors: studio.actors,
          takes: studio.takes,
        });
        setProgressText(
          `Saved "${studio.title}" (${studio.scenes.length} scenes, ${studio.takes.length} takes) to local conservatory archive.`
        );
      }
    } catch (err) {
      setProgressText(
        err instanceof Error ? err.message : "Could not save play."
      );
    } finally {
      setIsCompiling(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Continuity & Stitching Policy Bar */}
      <div className="grid grid-cols-1 gap-3 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3 md:grid-cols-3">
        <div>
          <label className="mb-1 block font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
            Scene Transition Policy
          </label>
          <select
            value={studio.transitionMode}
            onChange={(e) =>
              studio.setTransitionMode(e.target.value as SceneTransitionPolicy)
            }
            className="w-full rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2 py-1.5 text-xs text-[var(--ui-ink)]"
          >
            <option value="entracte_pause">Entr&apos;acte Concert Pause</option>
            <option value="crossfade_attacca">Crossfaded Attacca</option>
            <option value="pivot_bridge">
              2-Bar Neo-Riemannian Pivot Bridge
            </option>
          </select>
        </div>

        <div>
          <label className="mb-1 block font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
            Inter-Scene Carry-Over γ = {studio.continuityGamma.toFixed(2)}
          </label>
          <input
            type="range"
            min={0.5}
            max={0.85}
            step={0.01}
            value={studio.continuityGamma}
            onChange={(e) => studio.setContinuityGamma(Number(e.target.value))}
            className="w-full accent-[var(--ui-accent)]"
          />
          <div className="font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
            Bounded leaky-catharsis decay across Acts
          </div>
        </div>

        <div className="flex flex-col justify-between">
          {studio.transitionMode === "entracte_pause" ? (
            <div>
              <label className="mb-1 block font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                Entr&apos;acte Pause: {studio.entractePauseSec.toFixed(1)}s
              </label>
              <input
                type="range"
                min={0.6}
                max={4.0}
                step={0.2}
                value={studio.entractePauseSec}
                onChange={(e) =>
                  studio.setEntractePauseSec(Number(e.target.value))
                }
                className="w-full accent-[var(--ui-accent)]"
              />
            </div>
          ) : (
            <div className="text-[11px] text-[var(--ui-ink-secondary)]">
              {studio.transitionMode === "pivot_bridge"
                ? "Inserts 2-bar Neo-Riemannian key modulation bridges between scenes."
                : "Blends scene endings seamlessly via equal-power attacca overlap."}
            </div>
          )}
          <label className="mt-1 inline-flex items-center gap-2 text-[11px] font-medium text-[var(--ui-ink)]">
            <input
              type="checkbox"
              checked={studio.normalizeLoudness}
              onChange={(e) => studio.setNormalizeLoudness(e.target.checked)}
              className="accent-[var(--ui-accent)]"
            />
            <span>Unified Loudness Normalization</span>
          </label>
          <label className="mt-1 inline-flex items-center gap-2 text-[11px] font-medium text-[var(--ui-ink)]">
            <input
              type="checkbox"
              checked={autoSynthesizeVoices}
              onChange={(e) => setAutoSynthesizeVoices(e.target.checked)}
              className="accent-[var(--ui-accent)]"
            />
            <span>Render All Spoken Actor Voices into Master</span>
          </label>
        </div>
      </div>

      {/* Master Act/Scene Timeline with Inline Scene CRUD */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
            Master Act / Scene Continuity Timeline ({studio.scenes.length}{" "}
            {studio.scenes.length === 1 ? "Movement" : "Movements"})
          </span>
          <button
            type="button"
            onClick={() => studio.addScene()}
            className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-accent)] bg-[var(--ui-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ui-accent)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)]"
          >
            <Plus className="h-3 w-3" />
            <span>Add Scene</span>
          </button>
        </div>

        <div className="space-y-1.5">
          {studio.scenes.map((sc, idx) => {
            const cont = studio.continuityChain[idx];
            const isSelected = idx === studio.activeSceneIndex;
            return (
              <div
                key={sc.id}
                className={`flex flex-wrap items-center justify-between gap-2 rounded border px-3 py-2 text-xs ${
                  isSelected
                    ? "border-[var(--ui-accent)] bg-[var(--ui-bg)]"
                    : "border-[var(--ui-border)] bg-[var(--ui-surface)]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => studio.selectScene(idx)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                >
                  <span className="font-mono-tabular text-[11px] font-bold text-[var(--ui-accent-secondary)]">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-[var(--ui-ink)]">
                      <span className="font-mono-tabular text-[var(--ui-accent)]">
                        {sc.act}, {sc.sceneNumber}
                      </span>{" "}
                      — {sc.title}
                    </div>
                    {cont && (
                      <div className="font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                        τ={cont.effectivePsychometrics.trauma.toFixed(2)} (
                        {cont.carriedTraumaDelta >= 0 ? "+" : ""}
                        {cont.carriedTraumaDelta.toFixed(2)} carry) · λ=
                        {cont.lyapunov.toFixed(2)}
                        {cont.actBoundaryCatharsisApplied
                          ? " · Act Catharsis"
                          : ""}
                        {cont.activePerturbationIds.length > 0
                          ? ` · ${cont.activePerturbationIds.length} Perturbed`
                          : ""}
                      </div>
                    )}
                  </div>
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => studio.reorderScene(idx, idx - 1)}
                    title="Move scene earlier"
                    className="rounded border border-[var(--ui-border)] p-1 text-[var(--ui-ink-secondary)] hover:border-[var(--ui-accent)] disabled:opacity-30"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === studio.scenes.length - 1}
                    onClick={() => studio.reorderScene(idx, idx + 1)}
                    title="Move scene later"
                    className="rounded border border-[var(--ui-border)] p-1 text-[var(--ui-ink-secondary)] hover:border-[var(--ui-accent)] disabled:opacity-30"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => studio.duplicateScene(idx)}
                    title="Duplicate scene"
                    className="rounded border border-[var(--ui-border)] p-1 text-[var(--ui-ink-secondary)] hover:border-[var(--ui-accent)]"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={studio.scenes.length <= 1}
                    onClick={() => studio.deleteScene(idx)}
                    title="Delete scene"
                    className="rounded border border-[var(--ui-border)] p-1 text-[var(--ui-ink-muted)] hover:text-[var(--ui-accent)] disabled:opacity-30"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Standalone Performance Exports & Archive Save */}
      <div className="flex flex-wrap items-center gap-2 border-t border-[var(--ui-border)] pt-3">
        <button
          type="button"
          onClick={() => void compileMasterWav(true)}
          disabled={isCompiling}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded bg-[var(--ui-accent)] px-3 py-2 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)] disabled:opacity-50"
        >
          {isCompiling ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <FileAudio className="h-3.5 w-3.5" />
          )}
          <span>Stitch &amp; Download Master WAV</span>
        </button>

        <button
          type="button"
          onClick={handleExportUnifiedMidi}
          disabled={isCompiling}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 py-2 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-50"
        >
          <FileMusic className="h-3.5 w-3.5" />
          <span>Unified MIDI</span>
        </button>

        <button
          type="button"
          onClick={handleExportMultiActBook}
          disabled={isCompiling}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 py-2 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-50"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Multi-Act Score Book PDF</span>
        </button>

        <button
          type="button"
          onClick={() => void handleExportOfflineExhibit()}
          disabled={isCompiling}
          className="glow-outline-hover inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-accent-secondary)] bg-[var(--ui-bg)] px-3 py-2 text-xs font-semibold text-[var(--ui-accent-secondary)] hover:bg-[var(--ui-accent-secondary)] hover:text-[var(--ui-inverse-ink)] disabled:opacity-50"
        >
          <FileCode2 className="h-3.5 w-3.5" />
          <span>Offline Interactive Exhibit HTML</span>
        </button>

        <button
          type="button"
          onClick={() => void handleSavePlayAndTakes()}
          disabled={isCompiling}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded bg-[var(--ui-inverse-bg)] px-3 py-2 text-xs font-semibold text-[var(--ui-inverse-ink)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          <span>Save Play &amp; Takes</span>
        </button>

        <Link
          href="/observatory"
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-ink)] bg-[var(--ui-surface)] px-3 py-2 text-xs font-semibold text-[var(--ui-ink)] hover:bg-[var(--ui-bg)]"
        >
          <Film className="h-3.5 w-3.5" />
          <span>Visualize in Observatory</span>
        </Link>
      </div>

      {/* Embedded Master Player with Chapter Seeking */}
      {stitchedMaster && stitchedUrl && (
        <div className="space-y-2 rounded border border-[var(--ui-accent-secondary)]/40 bg-[var(--ui-bg)] p-3">
          <div className="flex items-center justify-between font-mono-tabular text-[10px] uppercase tracking-wider text-[var(--ui-accent-secondary)]">
            <span>Stitched Standalone Master Performance</span>
            <span>{stitchedMaster.durationSec.toFixed(1)}s Total</span>
          </div>
          <audio
            ref={audioRef}
            controls
            src={stitchedUrl}
            className="h-9 w-full"
          />
          <div className="flex flex-wrap gap-1.5">
            {stitchedMaster.chapters.map((ch) => (
              <button
                key={ch.index}
                type="button"
                onClick={() => {
                  if (audioRef.current) {
                    audioRef.current.currentTime = ch.startSec;
                    void audioRef.current.play();
                  }
                  studio.selectScene(ch.index);
                }}
                className="whitespace-nowrap rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2 py-1 font-mono-tabular text-[10px] text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
              >
                {String(ch.index + 1).padStart(2, "0")}. {ch.label.slice(0, 28)}{" "}
                ({ch.startSec.toFixed(0)}s)
              </button>
            ))}
          </div>
        </div>
      )}

      {isCompiling && progressText && (
        <PercentageProgressBar
          percent={progressPct}
          stage={progressText}
          label="Master Performance Stitching"
          accent="crimson"
        />
      )}

      {!isCompiling && progressText && (
        <div className="font-mono-tabular text-[11px] text-[var(--ui-accent)]">
          {progressText}
        </div>
      )}
    </div>
  );
}
