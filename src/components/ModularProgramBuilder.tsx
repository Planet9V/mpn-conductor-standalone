"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Download,
  FileAudio,
  FileCode2,
  FileMusic,
  Layers,
  Loader2,
  Play,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { useAuth, useStudio } from "@/context/AppProviders";
import {
  SCENARIO_PRESETS,
  generateOrchestratedScore,
  type ActorConfig,
  type PlayScene,
  type PlayStagingContext,
  type PsychometricState,
  type VocalStyle,
} from "@/lib/psychometric-calculus";
import {
  computeMultiActContinuityChain,
  generateNeoRiemannianPivotBridge,
  type SceneTransitionPolicy,
} from "@/lib/narrative-continuity";
import {
  deleteUserProgram,
  saveUserProgram,
  type ModularConcertProgram,
  type ProgramSceneItem,
  type SavedPlayScript,
} from "@/lib/firestore-service";
import {
  deleteLocalProgram,
  upsertLocalProgram,
} from "@/lib/local-conservatory-store";
import { formatSceneForDisplay } from "@/lib/play-script-parser";
import {
  exportMultiMovementMidi,
  stitchMasterPerformanceToWavBlob,
} from "@/lib/suite-audio";
import { exportMultiActBookToPdf } from "@/lib/pdf-exporter";
import { downloadOfflineExhibitHtml } from "@/lib/exhibit-exporter";

interface SourcePlayCatalogEntry {
  id: string;
  title: string;
  author: string;
  sourceLabel: "Library" | "Canonical";
  styleId: string;
  keyRoot: string;
  timeSignature: string;
  singText: boolean;
  vocalStyle: VocalStyle;
  psychometrics: PsychometricState;
  actors: ActorConfig[];
  scenes: PlayScene[];
}

interface ModularProgramBuilderProps {
  savedPlays: SavedPlayScript[];
  savedPrograms: ModularConcertProgram[];
  onProgramsChange: (programs: ModularConcertProgram[]) => void;
}

export function ModularProgramBuilder({
  savedPlays,
  savedPrograms,
  onProgramsChange,
}: ModularProgramBuilderProps) {
  const router = useRouter();
  const { user } = useAuth();
  const studio = useStudio();

  const [editingProgramId, setEditingProgramId] = useState<string | null>(null);
  const [programTitle, setProgramTitle] = useState(
    "Conservatory Cross-Play Concert Program"
  );
  const [programSubtitle, setProgramSubtitle] = useState(
    "Curated Multi-Play Sequence with Neo-Riemannian Bridges"
  );
  const [transitionMode, setTransitionMode] =
    useState<SceneTransitionPolicy>("pivot_bridge");
  const [entractePauseSec, setEntractePauseSec] = useState(1.8);
  const [normalizeLoudness, setNormalizeLoudness] = useState(true);
  const [continuityGamma, setContinuityGamma] = useState(0.72);
  const [items, setItems] = useState<ProgramSceneItem[]>([]);
  const [sourceFilter, setSourceFilter] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const sourceCatalog = useMemo<SourcePlayCatalogEntry[]>(() => {
    const fromSaved: SourcePlayCatalogEntry[] = savedPlays.map((p) => ({
      id: p.id,
      title: p.title,
      author: p.author,
      sourceLabel: "Library",
      styleId: p.styleId,
      keyRoot: p.keyRoot,
      timeSignature: p.timeSignature,
      singText: p.singText,
      vocalStyle: p.vocalStyle,
      psychometrics: p.psychometrics,
      actors: p.actors,
      scenes: p.scenes,
    }));
    const fromPresets: SourcePlayCatalogEntry[] = SCENARIO_PRESETS.map((p) => ({
      id: p.id,
      title: p.title,
      author: p.author,
      sourceLabel: "Canonical",
      styleId: p.styleId,
      keyRoot: p.keyRoot,
      timeSignature: p.timeSignature,
      singText: p.singText,
      vocalStyle: p.vocalStyle,
      psychometrics: p.psychometrics,
      actors: p.actors,
      scenes: p.scenes,
    }));
    return [...fromSaved, ...fromPresets];
  }, [savedPlays]);

  const filteredCatalog = useMemo(() => {
    if (!sourceFilter.trim()) return sourceCatalog;
    const q = sourceFilter.toLowerCase();
    return sourceCatalog.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.author.toLowerCase().includes(q) ||
        p.scenes.some((s) => s.title.toLowerCase().includes(q))
    );
  }, [sourceCatalog, sourceFilter]);

  const addSceneToProgram = (
    source: SourcePlayCatalogEntry,
    scene: PlayScene
  ) => {
    setItems((prev) => {
      const seq = prev.length + 1;
      const newItem: ProgramSceneItem = {
        id: `item_${source.id}_${scene.id}_${seq}`,
        sourcePlayId: source.id,
        sourcePlayTitle: source.title,
        sourceAuthor: source.author,
        act: scene.act || "Act I",
        sceneNumber: scene.sceneNumber || "Scene 1",
        title: scene.title,
        scene: JSON.parse(JSON.stringify(scene)),
        styleId: scene.styleId ?? source.styleId,
        keyRoot: scene.keyRoot ?? source.keyRoot,
        timeSignature: scene.timeSignature ?? source.timeSignature,
        singText: source.singText,
        vocalStyle: source.vocalStyle,
        psychometrics: scene.psychometrics ?? source.psychometrics,
        actors: source.actors,
      };
      return [...prev, newItem];
    });
    setStatusMessage(`Added "${scene.title}" from ${source.title}.`);
  };

  const addAllScenesFromPlay = (source: SourcePlayCatalogEntry) => {
    setItems((prev) => {
      const base = prev.length;
      const batch = source.scenes.map((scene, idx) => ({
        id: `item_${source.id}_${scene.id}_${base + idx + 1}`,
        sourcePlayId: source.id,
        sourcePlayTitle: source.title,
        sourceAuthor: source.author,
        act: scene.act || "Act I",
        sceneNumber: scene.sceneNumber || `Scene ${idx + 1}`,
        title: scene.title,
        scene: JSON.parse(JSON.stringify(scene)),
        styleId: scene.styleId ?? source.styleId,
        keyRoot: scene.keyRoot ?? source.keyRoot,
        timeSignature: scene.timeSignature ?? source.timeSignature,
        singText: source.singText,
        vocalStyle: source.vocalStyle,
        psychometrics: scene.psychometrics ?? source.psychometrics,
        actors: source.actors,
      }));
      return [...prev, ...batch];
    });
    setStatusMessage(
      `Appended ${source.scenes.length} movements from "${source.title}".`
    );
  };

  const moveItem = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  const removeItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const compileProgramMovements = () => {
    if (items.length === 0) return [];
    const baseActorsMap = new Map<string, ActorConfig>();
    items.forEach((it) => {
      it.actors.forEach((a) => {
        if (!baseActorsMap.has(a.name.toLowerCase())) {
          baseActorsMap.set(a.name.toLowerCase(), a);
        }
      });
    });
    const combinedActors = Array.from(baseActorsMap.values()).slice(0, 12);
    const orderedScenes = items.map((it) => ({
      ...it.scene,
      act: it.act,
      sceneNumber: it.sceneNumber,
      title: it.title,
      styleId: it.styleId,
      keyRoot: it.keyRoot,
      timeSignature: it.timeSignature,
      psychometrics: it.psychometrics,
    }));
    const { chain } = computeMultiActContinuityChain({
      scenes: orderedScenes,
      basePsychometrics: items[0].psychometrics,
      actors: combinedActors.length > 0 ? combinedActors : items[0].actors,
      continuityGamma,
      keyRoot: items[0].keyRoot,
    });

    return items.map((it, idx) => {
      const cont = chain[idx];
      const staging: PlayStagingContext = {
        playIntro: programSubtitle,
        playSetting: it.scene.setting || it.sourcePlayTitle,
        sceneLabel: `${it.act}, ${it.sceneNumber} — ${it.title}`,
        sceneIntro: it.scene.intro,
        sceneSetting: it.scene.setting,
        stageDirections: it.scene.stageDirections,
        dialogueLines: it.scene.dialogueLines,
        interactions: cont?.effectiveInteractions ?? it.scene.interactions,
      };
      const score = generateOrchestratedScore({
        title: `${it.act}, ${it.sceneNumber}: ${it.title} (${it.sourcePlayTitle})`,
        psychometrics: cont?.effectivePsychometrics ?? it.psychometrics,
        styleId: it.styleId,
        actors: it.actors,
        keyRoot: it.keyRoot,
        timeSignature: it.timeSignature,
        barCount: 16,
        singText: it.singText,
        vocalStyle: it.vocalStyle,
        lyricText: formatSceneForDisplay(it.scene),
        stagingContext: staging,
        sceneIndex: idx,
        totalScenes: items.length,
        priorLyapunov: cont?.priorLyapunov,
        leitmotifPitchClasses: cont?.leitmotifMap,
      });
      return {
        act: it.act,
        sceneNumber: it.sceneNumber,
        title: `${it.title} [${it.sourcePlayTitle}]`,
        label: `${it.act}, ${it.sceneNumber}: ${it.title}`,
        setting: it.scene.setting,
        score,
      };
    });
  };

  const handleSaveProgram = async () => {
    if (items.length === 0) {
      setStatusMessage("Add at least one movement before saving a program.");
      return;
    }
    setIsBusy(true);
    setStatusMessage(null);
    try {
      const programPayload = {
        title: programTitle.trim() || "Untitled Concert Program",
        subtitle: programSubtitle.trim(),
        transitionMode,
        entractePauseSec,
        normalizeLoudness,
        continuityGamma,
        items,
      };

      if (user) {
        const savedId = await saveUserProgram(
          user.uid,
          programPayload,
          editingProgramId ?? undefined
        );
        const savedDoc: ModularConcertProgram = {
          id: savedId,
          ownerId: user.uid,
          ...programPayload,
          updatedAtIso: new Date().toISOString(),
        };
        const updated = savedPrograms.some((p) => p.id === savedId)
          ? savedPrograms.map((p) => (p.id === savedId ? savedDoc : p))
          : [savedDoc, ...savedPrograms];
        onProgramsChange(updated);
        setEditingProgramId(savedId);
        setStatusMessage(`Saved "${savedDoc.title}" to Firebase archive.`);
      } else {
        const localId = editingProgramId || `local_prog_${Date.now()}`;
        const savedDoc: ModularConcertProgram = {
          id: localId,
          ownerId: "local",
          ...programPayload,
          updatedAtIso: new Date().toISOString(),
        };
        const nextLocal = upsertLocalProgram(savedDoc);
        onProgramsChange(nextLocal);
        setEditingProgramId(localId);
        setStatusMessage(
          `Saved "${savedDoc.title}" to local conservatory archive.`
        );
      }
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Could not save program."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteProgram = async (progId: string) => {
    setIsBusy(true);
    try {
      if (user && !progId.startsWith("local_")) {
        await deleteUserProgram(progId);
        onProgramsChange(savedPrograms.filter((p) => p.id !== progId));
      } else {
        const nextLocal = deleteLocalProgram(progId);
        onProgramsChange(nextLocal);
      }
      if (editingProgramId === progId) setEditingProgramId(null);
      setStatusMessage("Program removed from conservatory archive.");
    } finally {
      setIsBusy(false);
    }
  };

  const handleLoadProgramIntoBuilder = (prog: ModularConcertProgram) => {
    setEditingProgramId(prog.id);
    setProgramTitle(prog.title);
    setProgramSubtitle(prog.subtitle);
    setTransitionMode(prog.transitionMode);
    setEntractePauseSec(prog.entractePauseSec);
    setNormalizeLoudness(prog.normalizeLoudness);
    setContinuityGamma(prog.continuityGamma);
    setItems(JSON.parse(JSON.stringify(prog.items)));
    setStatusMessage(`Loaded "${prog.title}" into Program Sequencer.`);
  };

  const handleOpenProgramInStudio = () => {
    if (items.length === 0) return;
    const mergedActors = new Map<string, ActorConfig>();
    items.forEach((it) => {
      it.actors.forEach((a) => {
        if (!mergedActors.has(a.name.toLowerCase())) {
          mergedActors.set(a.name.toLowerCase(), a);
        }
      });
    });
    const combinedScenes: PlayScene[] = items.map((it, idx) => ({
      ...JSON.parse(JSON.stringify(it.scene)),
      id: `prog-sc-${idx}-${it.id}`,
      act: it.act,
      sceneNumber: it.sceneNumber,
      title: `${it.title} (${it.sourcePlayTitle})`,
      styleId: it.styleId,
      keyRoot: it.keyRoot,
      timeSignature: it.timeSignature,
      psychometrics: it.psychometrics,
    }));

    studio.loadPlayIntoStudio({
      id: editingProgramId,
      title: programTitle.trim() || "Cross-Play Concert Program",
      author: Array.from(new Set(items.map((i) => i.sourceAuthor))).join(" / "),
      theme: programSubtitle,
      playIntro: `Curated Cross-Play Modular Program combining ${items.length} movements.`,
      playSetting: items.map((i) => i.sourcePlayTitle).join(" → "),
      scenes: combinedScenes,
      initialSceneIndex: 0,
      styleId: items[0].styleId,
      keyRoot: items[0].keyRoot,
      timeSignature: items[0].timeSignature,
      singText: items.some((i) => i.singText),
      vocalStyle: items[0].vocalStyle,
      psychometrics: items[0].psychometrics,
      actors: Array.from(mergedActors.values()).slice(0, 12),
      transitionMode,
      entractePauseSec,
      normalizeLoudness,
      continuityGamma,
    });
    router.push("/studio");
  };

  const handleExportMasterWav = async () => {
    if (items.length === 0) return;
    setIsBusy(true);
    setStatusMessage("Compiling stitched master performance WAV…");
    try {
      const movements = compileProgramMovements();
      const result = await stitchMasterPerformanceToWavBlob({
        movements: movements.map((m) => ({
          act: m.act,
          label: m.label,
          score: m.score,
        })),
        transitionMode,
        entractePauseSec,
        normalizeLoudness,
        onProgress: (cur, tot, lbl) =>
          setStatusMessage(`Synthesizing movement ${cur}/${tot}: ${lbl}…`),
      });
      const url = URL.createObjectURL(result.blob);
      const slug =
        programTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "program";
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slug}-master-performance.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setStatusMessage(
        `Exported unified WAV master (${result.durationSec.toFixed(1)}s, gain ×${result.normalizationGain.toFixed(2)}).`
      );
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "WAV master compilation failed."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleExportUnifiedMidi = () => {
    if (items.length === 0) return;
    const movements = compileProgramMovements();
    const bytes = exportMultiMovementMidi(
      movements.map((m) => ({ label: m.label, score: m.score }))
    );
    const ab = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength
    ) as ArrayBuffer;
    const blob = new Blob([ab], { type: "audio/midi" });
    const url = URL.createObjectURL(blob);
    const slug =
      programTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "program";
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}-unified-multi-movement.mid`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatusMessage(
      `Exported unified ${movements.length}-movement Standard MIDI File.`
    );
  };

  const handleExportMultiActPdf = () => {
    if (items.length === 0) return;
    const movements = compileProgramMovements();
    exportMultiActBookToPdf({
      title: programTitle.trim() || "Cross-Play Concert Program",
      author: Array.from(new Set(items.map((i) => i.sourceAuthor))).join(" / "),
      subtitle: programSubtitle,
      movements,
      format: "conductor",
      engravingTier: studio.engravingTier,
    });
    setStatusMessage("Exported Multi-Act Conductor Score Book PDF.");
  };

  const handleExportOfflineExhibit = async () => {
    if (items.length === 0) return;
    setIsBusy(true);
    setStatusMessage("Compiling Offline Interactive Archival Exhibit…");
    try {
      const movements = compileProgramMovements();
      const stitched = await stitchMasterPerformanceToWavBlob({
        movements: movements.map((m) => ({
          act: m.act,
          label: m.label,
          score: m.score,
        })),
        transitionMode,
        entractePauseSec,
        normalizeLoudness,
        onProgress: (cur, tot, lbl) =>
          setStatusMessage(`Embedding movement ${cur}/${tot}: ${lbl}…`),
      });
      const transitionLabel =
        transitionMode === "pivot_bridge"
          ? "2-Bar Neo-Riemannian Pivot Bridge"
          : transitionMode === "crossfade_attacca"
          ? "Crossfaded Attacca"
          : `Entr'acte Pause (${entractePauseSec}s)`;

      downloadOfflineExhibitHtml({
        title: programTitle.trim() || "Cross-Play Concert Program",
        author: Array.from(new Set(items.map((i) => i.sourceAuthor))).join(
          " / "
        ),
        subtitle: programSubtitle,
        transitionLabel,
        continuityGamma,
        audioDataUrl: stitched.dataUrl,
        chapters: stitched.chapters,
        movements: movements.map((m, idx) => ({
          act: m.act,
          sceneNumber: m.sceneNumber,
          title: m.title,
          score: m.score,
          setting: m.setting,
          startSec: stitched.chapters[idx]?.startSec,
          endSec: stitched.chapters[idx]?.endSec,
        })),
      });
      setStatusMessage(
        "Downloaded self-contained Offline Interactive Archival Exhibit (.html)."
      );
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Exhibit export failed."
      );
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Saved Cross-Play Programs Shelf */}
      {savedPrograms.length > 0 && (
        <section className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-[var(--ui-ink)]">
              Saved Cross-Play Concert Programs ({savedPrograms.length})
            </h3>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {savedPrograms.map((prog) => (
              <div
                key={prog.id}
                className={`flex flex-col justify-between rounded border p-3 ${
                  editingProgramId === prog.id
                    ? "border-[var(--ui-accent)] bg-[var(--ui-bg)]"
                    : "border-[var(--ui-border)] bg-[var(--ui-surface)]"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate font-display text-base font-semibold text-[var(--ui-ink)]">
                        {prog.title}
                      </div>
                      <div className="font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                        {prog.items.length} movements · {prog.transitionMode.replace("_", " ")} · γ={prog.continuityGamma.toFixed(2)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteProgram(prog.id)}
                      title="Delete program"
                      className="rounded p-1 text-[var(--ui-ink-muted)] hover:text-[var(--ui-accent)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-2 border-t border-[var(--ui-border)] pt-2">
                  <button
                    type="button"
                    onClick={() => handleLoadProgramIntoBuilder(prog)}
                    className="whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                  >
                    Edit Sequence
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Source Repertoire Picker (All Saved & Canonical Plays) */}
        <section className="space-y-3 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4 lg:col-span-5">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--ui-border)] pb-2">
            <div>
              <span className="font-mono-tabular text-[10px] uppercase tracking-wider text-[var(--ui-accent)]">
                Cross-Play Source Corpus
              </span>
              <h3 className="font-display text-lg font-semibold text-[var(--ui-ink)]">
                Select Acts &amp; Scenes
              </h3>
            </div>
          </div>

          <input
            type="search"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            placeholder="Filter source plays or scenes…"
            className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
          />

          <div className="max-h-[540px] space-y-3 overflow-y-auto pr-1">
            {filteredCatalog.map((play) => (
              <div
                key={play.id}
                className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[var(--ui-accent-secondary)]">
                      {play.sourceLabel} · {play.keyRoot} · {play.scenes.length}{" "}
                      {play.scenes.length === 1 ? "scene" : "scenes"}
                    </div>
                    <div className="truncate font-display text-base font-semibold text-[var(--ui-ink)]">
                      {play.title}
                    </div>
                    <div className="truncate text-[11px] text-[var(--ui-ink-muted)]">
                      {play.author}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => addAllScenesFromPlay(play)}
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2 py-1 text-[11px] font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                  >
                    <Layers className="h-3 w-3" />
                    <span>Add All</span>
                  </button>
                </div>

                <div className="mt-2 space-y-1">
                  {play.scenes.map((sc) => (
                    <div
                      key={sc.id}
                      className="flex items-center justify-between gap-2 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-1.5 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-mono-tabular text-[10px] font-semibold text-[var(--ui-accent)]">
                          {sc.act}, {sc.sceneNumber}
                        </span>
                        <span className="ml-1.5 truncate text-[var(--ui-ink)]">
                          {sc.title}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => addSceneToProgram(play, sc)}
                        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded bg-[var(--ui-inverse-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ui-inverse-ink)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)]"
                      >
                        <Plus className="h-3 w-3" />
                        <span>Add</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Right: Modular Concert Program Sequencer & Master Stitcher */}
        <section className="space-y-4 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ui-border)] pb-3">
            <div>
              <span className="font-mono-tabular text-[10px] uppercase tracking-wider text-[var(--ui-accent)]">
                Master Act / Scene Sequencer
              </span>
              <h3 className="font-display text-xl font-semibold text-[var(--ui-ink)]">
                Cross-Play Concert Program
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleSaveProgram()}
                disabled={isBusy || items.length === 0}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-accent)] bg-[var(--ui-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)] disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{editingProgramId ? "Update Program" : "Save Program"}</span>
              </button>
              <button
                type="button"
                onClick={handleOpenProgramInStudio}
                disabled={items.length === 0}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded bg-[var(--ui-inverse-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-inverse-ink)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Open in Conductor</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                Program Title
              </label>
              <input
                type="text"
                value={programTitle}
                onChange={(e) => setProgramTitle(e.target.value)}
                className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs text-[var(--ui-ink)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                Program Subtitle / Program Notes
              </label>
              <input
                type="text"
                value={programSubtitle}
                onChange={(e) => setProgramSubtitle(e.target.value)}
                className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs text-[var(--ui-ink)]"
              />
            </div>
          </div>

          {/* Stitching & Continuity Policy Controls */}
          <div className="grid grid-cols-1 gap-3 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3 md:grid-cols-3">
            <div>
              <label className="mb-1 block font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                Transition Policy
              </label>
              <select
                value={transitionMode}
                onChange={(e) =>
                  setTransitionMode(e.target.value as SceneTransitionPolicy)
                }
                className="w-full rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2 py-1.5 text-xs text-[var(--ui-ink)]"
              >
                <option value="pivot_bridge">
                  2-Bar Neo-Riemannian Pivot Bridge
                </option>
                <option value="entracte_pause">
                  Entr&apos;acte Concert Pause
                </option>
                <option value="crossfade_attacca">Crossfaded Attacca</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                Continuity Decay γ = {continuityGamma.toFixed(2)}
              </label>
              <input
                type="range"
                min={0.5}
                max={0.85}
                step={0.01}
                value={continuityGamma}
                onChange={(e) => setContinuityGamma(Number(e.target.value))}
                className="w-full accent-[var(--ui-accent)]"
              />
            </div>
            <div className="flex flex-col justify-between">
              {transitionMode === "entracte_pause" ? (
                <div>
                  <label className="mb-1 block font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                    Pause Gap: {entractePauseSec.toFixed(1)}s
                  </label>
                  <input
                    type="range"
                    min={0.6}
                    max={4.0}
                    step={0.2}
                    value={entractePauseSec}
                    onChange={(e) =>
                      setEntractePauseSec(Number(e.target.value))
                    }
                    className="w-full accent-[var(--ui-accent)]"
                  />
                </div>
              ) : (
                <div className="text-[11px] text-[var(--ui-ink-secondary)]">
                  {transitionMode === "pivot_bridge"
                    ? "Synthesizes smooth 2-bar harmonic modulations across distant keys."
                    : "Applies equal-power attacca crossfade overlap between scenes."}
                </div>
              )}
              <label className="mt-1 inline-flex items-center gap-2 text-[11px] font-medium text-[var(--ui-ink)]">
                <input
                  type="checkbox"
                  checked={normalizeLoudness}
                  onChange={(e) => setNormalizeLoudness(e.target.checked)}
                  className="accent-[var(--ui-accent)]"
                />
                <span>Unified Concert Loudness Normalization</span>
              </label>
            </div>
          </div>

          {/* Ordered Sequence List */}
          {items.length === 0 ? (
            <div className="rounded border border-dashed border-[var(--ui-border-strong)] bg-[var(--ui-bg)] p-8 text-center text-xs text-[var(--ui-ink-muted)]">
              Select scenes or entire plays from the Source Corpus on the left to
              assemble a standalone multi-act concert program.
            </div>
          ) : (
            <div className="space-y-2">
              {items.map((item, idx) => {
                const nextItem = items[idx + 1];
                const bridgePreview =
                  transitionMode === "pivot_bridge" && nextItem
                    ? generateNeoRiemannianPivotBridge(
                        item.keyRoot,
                        nextItem.keyRoot
                      )
                    : null;
                return (
                  <React.Fragment key={item.id}>
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="font-mono-tabular text-xs font-bold text-[var(--ui-accent-secondary)]">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-[var(--ui-ink)]">
                            {item.act}, {item.sceneNumber}: {item.title}
                          </div>
                          <div className="truncate font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                            From {item.sourcePlayTitle} ({item.sourceAuthor}) ·
                            Key {item.keyRoot} · τ=
                            {item.psychometrics.trauma.toFixed(2)}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveItem(idx, idx - 1)}
                          disabled={idx === 0}
                          title="Move earlier"
                          className="rounded border border-[var(--ui-border)] p-1 text-[var(--ui-ink-secondary)] hover:border-[var(--ui-accent)] disabled:opacity-35"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveItem(idx, idx + 1)}
                          disabled={idx === items.length - 1}
                          title="Move later"
                          className="rounded border border-[var(--ui-border)] p-1 text-[var(--ui-ink-secondary)] hover:border-[var(--ui-accent)] disabled:opacity-35"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(idx)}
                          title="Remove from program"
                          className="rounded border border-[var(--ui-border)] p-1 text-[var(--ui-ink-muted)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-accent)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    {bridgePreview && (
                      <div className="ml-6 border-l-2 border-[var(--ui-accent-secondary)]/50 pl-3 font-mono-tabular text-[10px] text-[var(--ui-accent-secondary)]">
                        ↳ 2-Bar Bridge: {bridgePreview.description}
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          )}

          {/* Unified Standalone Exports */}
          <div className="border-t border-[var(--ui-border)] pt-4">
            <div className="mb-2 font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
              Standalone Complete Performance Exports ({items.length}{" "}
              {items.length === 1 ? "Movement" : "Movements"})
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleExportMasterWav()}
                disabled={isBusy || items.length === 0}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded bg-[var(--ui-accent)] px-3 py-2 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)] disabled:opacity-50"
              >
                {isBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileAudio className="h-3.5 w-3.5" />
                )}
                <span>Master WAV</span>
              </button>
              <button
                type="button"
                onClick={handleExportUnifiedMidi}
                disabled={isBusy || items.length === 0}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 py-2 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-50"
              >
                <FileMusic className="h-3.5 w-3.5" />
                <span>Unified MIDI</span>
              </button>
              <button
                type="button"
                onClick={handleExportMultiActPdf}
                disabled={isBusy || items.length === 0}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 py-2 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-50"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Conductor Score Book PDF</span>
              </button>
              <button
                type="button"
                onClick={() => void handleExportOfflineExhibit()}
                disabled={isBusy || items.length === 0}
                className="glow-outline-hover inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-accent-secondary)] bg-[var(--ui-bg)] px-3 py-2 text-xs font-semibold text-[var(--ui-accent-secondary)] hover:bg-[var(--ui-accent-secondary)] hover:text-[var(--ui-inverse-ink)] disabled:opacity-50"
              >
                <FileCode2 className="h-3.5 w-3.5" />
                <span>Offline Interactive Exhibit HTML</span>
              </button>
            </div>
            {statusMessage && (
              <div className="mt-2 flex items-center gap-1.5 text-xs text-[var(--ui-accent)]">
                <Download className="h-3.5 w-3.5 shrink-0" />
                <span>{statusMessage}</span>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
