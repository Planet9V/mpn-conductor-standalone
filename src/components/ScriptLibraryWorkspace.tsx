"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  FileCode2,
  FilePlus2,
  Layers,
  Loader2,
  Play,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { useAuth, useStudio } from "@/context/AppProviders";
import { HelpTip, HelpTipInfoButton, WorkspaceTipsBar } from "@/components/HelpTip";
import { postJsonWithRetry } from "@/lib/safe-fetch";
import {
  INSTRUMENTS,
  ORCHESTRATION_STYLES,
  SCENARIO_PRESETS,
  generateOrchestratedScore,
  type ActorConfig,
  type PlayScene,
  type PlayStagingContext,
  type PsychometricState,
  type VocalStyle,
} from "@/lib/psychometric-calculus";
import {
  deleteUserScript,
  listUserPrograms,
  listUserScripts,
  saveUserScript,
  type ModularConcertProgram,
  type SavedPlayScript,
} from "@/lib/firestore-service";
import {
  deleteLocalPlay,
  exportArchiveJsonBundle,
  listLocalPlays,
  listLocalPrograms,
  upsertLocalPlay,
  upsertLocalProgram,
} from "@/lib/local-conservatory-store";
import {
  computeBiasSusceptibilityScore,
  computeDarkTriadComposite,
  deriveDefaultBiases,
  deriveDefaultDarkTriad,
} from "@/lib/p57-dialectic";
import { formatSceneForDisplay } from "@/lib/play-script-parser";
import { exportMultiActBookToPdf } from "@/lib/pdf-exporter";
import { downloadOfflineExhibitHtml } from "@/lib/exhibit-exporter";
import { ModularProgramBuilder } from "./ModularProgramBuilder";
import { BibleKjvReader } from "./BibleKjvReader";
import { UnifiedLibraryBrowser } from "./UnifiedLibraryBrowser";
import { ResumeWorkRibbon } from "./ResumeWorkRibbon";
import { RecentLibraryStrip } from "./RecentLibraryStrip";
import {
  clearRecentItems,
  readRecentItems,
  recordLastWork,
  recordRecentItem,
  type RecentWorkItem,
} from "@/lib/workspace-resume";
import { buildPlayFromKjvPassage, type BibleBookMeta } from "@/lib/bible-corpus";
import {
  copyKjvBundleToVault,
  copyKjvFullBookToVault,
} from "@/lib/kjv-vault-transfer";
import type { LibraryCollectionId } from "@/lib/library-catalog";
import { GitCompareArrows } from "lucide-react";

interface ValidatedPlayDraft {
  title: string;
  author: string;
  theme: string;
  playIntro: string;
  playSetting: string;
  rationale: string;
  styleId: string;
  keyRoot: string;
  timeSignature: string;
  singText: boolean;
  vocalStyle: VocalStyle;
  psychometrics: PsychometricState;
  actors: ActorConfig[];
  scenes: PlayScene[];
}

const SAMPLE_FULL_PLAY = `PROLOGUE: A maritime tragedy of exile, sorcery, and reconciliation set upon an enchanted Mediterranean island where storm and music govern human conscience.
SETTING: A remote rocky island encircled by violent seas; salt spray, subterranean caves, and starlit groves.

ACT I, SCENE 1: The Tempest at Sea
INTRO: A royal vessel returning from Tunis is caught in a supernatural hurricane conjured by Prospero's art.
SETTING: The pitching wooden deck of a tempest-tossed ship at midnight; lightning splits the horizon and thunder shakes the rigging.
[A tempestuous noise of thunder and lightning heard]
[Enter a Shipmaster and a Boatswain, drenched by waves]

BOATSWAIN (shouting above the gale): Heigh, my hearts! Cheerly, cheerly, my hearts! Yare, yare! Take in the topsail.
ALONSO [emerging anxiously from the cabin]: Good boatswain, have care. Where's the master? Play the men.
BOATSWAIN (gruffly, gesturing toward the hatch): I pray now, keep below. What cares these roarers for the name of king? To cabin! Silence! Trouble us not.
[A confused noise within; timbers groan as a colossal wave strikes the bow]

ACT I, SCENE 2: Before Prospero's Cell
INTRO: As the storm subsides to an eerie coastal hush, Miranda pleads with her father Prospero to calm the waters.
SETTING: The weathered threshold of Prospero's cliffside cell overlooking a mist-veiled cove; distant surf softens into stillness.
[Enter Prospero in his magic mantle, followed by Miranda gazing out to sea]

MIRANDA (tearfully, clasping her hands): If by your art, my dearest father, you have put the wild waters in this roar, allay them. O, I have suffered with those that I saw suffer!
PROSPERO [gently laying down his staff, speaking with calm assurance]: Be collected. No more amazement. Tell your piteous heart there's no harm done.
[Enter Ariel, hovering lightly like sea-wind]
ARIEL (luminous, crystalline voice): All hail, great master! Grave sir, hail! I come to answer thy best pleasure; be't to fly, to swim, to dive into the fire, to ride on the curled clouds.`;

type ArchiveTab =
  | "library"
  | "comparator"
  | "program_builder";

export function ScriptLibraryWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, authReady, signIn } = useAuth();
  const studio = useStudio();

  const initialCollectionFromUrl = (): LibraryCollectionId => {
    const sec = searchParams.get("section");
    if (sec === "old_testament") return "old_testament";
    if (sec === "new_testament") return "new_testament";
    if (sec === "plays") return "classic_plays";
    if (sec === "my_scripts") return "my_scripts";
    return "all";
  };

  const initialTabFromUrl = (): ArchiveTab => {
    const sec = searchParams.get("section");
    if (sec === "comparator" || sec === "epochs") {
      return "comparator";
    }
    if (searchParams.get("tab") === "programs") return "program_builder";
    return "library";
  };

  const [activeTab, setActiveTab] = useState<ArchiveTab>(initialTabFromUrl);
  const [libraryInitialCollection] = useState<LibraryCollectionId>(initialCollectionFromUrl);
  const [showImporter, setShowImporter] = useState(
    searchParams.get("import") === "1"
  );
  const [rawScript, setRawScript] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileBase64State, setFileBase64State] = useState<string | null>(null);
  const [fileMimeState, setFileMimeState] = useState<string | null>(null);
  const [preferredStyleId, setPreferredStyleId] = useState<string>("orchestral_romantic");
  const [isValidating, setIsValidating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [draft, setDraft] = useState<ValidatedPlayDraft | null>(null);
  const [historicalTimeline, setHistoricalTimeline] = useState<{
    sourceTitle: string;
    historicalVariants: Array<ValidatedPlayDraft & { eraId: string; eraName: string; historicalContext: string }>;
  } | null>(null);
  const [isPreprocessingTimeline, setIsPreprocessingTimeline] = useState(false);
  const [selectedDraftScene, setSelectedDraftScene] = useState(0);

  const [savedScripts, setSavedScripts] = useState<SavedPlayScript[]>([]);
  const [savedPrograms, setSavedPrograms] = useState<ModularConcertProgram[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [archiveNotice, setArchiveNotice] = useState<string | null>(null);

  const [editingPlay, setEditingPlay] = useState<SavedPlayScript | null>(null);
  const [editingSceneIdx, setEditingSceneIdx] = useState(0);
  const [loadedUid, setLoadedUid] = useState<string | null>(null);
  const [recentItems, setRecentItems] = useState<RecentWorkItem[]>([]);

  useEffect(() => {
    setRecentItems(readRecentItems());
  }, []);

  useEffect(() => {
    if (!authReady) return;
    let active = true;
    if (user?.uid) {
      const uid = user.uid;
      Promise.all([listUserScripts(uid), listUserPrograms(uid)])
        .then(([scripts, programs]) => {
          if (active) {
            setSavedScripts(scripts);
            setSavedPrograms(programs);
            setLoadedUid(uid);
          }
        })
        .catch(() => {
          if (active) {
            setSavedScripts(listLocalPlays());
            setSavedPrograms(listLocalPrograms());
            setLoadedUid(uid);
          }
        });
    } else {
      Promise.resolve().then(() => {
        if (!active) return;
        setSavedScripts(listLocalPlays());
        setSavedPrograms(listLocalPrograms());
        setLoadedUid("local");
      });
    }
    return () => {
      active = false;
    };
  }, [authReady, user?.uid]);

  const loadingLibrary = Boolean(
    authReady && user?.uid && loadedUid !== user.uid
  );

  const persistPlayRecord = async (
    play: SavedPlayScript,
    isExisting: boolean
  ): Promise<SavedPlayScript> => {
    if (user && !play.id.startsWith("local_")) {
      const id = await saveUserScript(
        user.uid,
        {
          title: play.title,
          author: play.author,
          theme: play.theme,
          playIntro: play.playIntro,
          playSetting: play.playSetting,
          sourceText: play.sourceText || play.title,
          scenes: play.scenes,
          styleId: play.styleId,
          keyRoot: play.keyRoot,
          timeSignature: play.timeSignature,
          singText: play.singText,
          vocalStyle: play.vocalStyle,
          psychometrics: play.psychometrics,
          actors: play.actors,
          takes: play.takes,
        },
        isExisting ? play.id : undefined
      );
      const refreshed = await listUserScripts(user.uid);
      setSavedScripts(refreshed);
      return refreshed.find((s) => s.id === id) ?? { ...play, id };
    }

    const localId = isExisting ? play.id : `local_play_${Date.now()}`;
    const localRecord: SavedPlayScript = {
      ...play,
      id: localId,
      ownerId: user?.uid ?? "local",
    };
    const nextList = upsertLocalPlay(localRecord);
    setSavedScripts(nextList);
    return localRecord;
  };

  const handleCreateBlankPlay = async () => {
    const leadActor: ActorConfig = {
      id: `actor_${Date.now()}_1`,
      name: "Protagonist",
      role: "Lead Dramatic Voice",
      disc: { D: 0.72, I: 0.55, S: 0.4, C: 0.62 },
      discourse: "Master",
      instrumentId: "violin",
    };
    const secondActor: ActorConfig = {
      id: `actor_${Date.now()}_2`,
      name: "Interlocutor",
      role: "Dialectical Counterpart",
      disc: { D: 0.42, I: 0.68, S: 0.58, C: 0.54 },
      discourse: "Hysteric",
      instrumentId: "cello",
    };
    const blankPlay: SavedPlayScript = {
      id: user ? "" : `local_play_${Date.now()}`,
      ownerId: user?.uid ?? "local",
      title: `Untitled Chamber Drama (${savedScripts.length + 1})`,
      author: user?.displayName || "Conservatory Composer",
      theme: "Dialectical Psychometric Study",
      playIntro: "Original dramatic work composed in MPN Conservatory Archive.",
      playSetting: "An intimate resonance chamber at dusk.",
      sourceText: "ACT I, SCENE 1: Opening Confrontation",
      styleId: "orchestral_romantic",
      keyRoot: "D",
      timeSignature: "4/4",
      singText: true,
      vocalStyle: "art_song",
      psychometrics: {
        trauma: 0.46,
        entropy: 0.42,
        stability: 0.56,
        rsi: { real: 0.34, symbolic: 0.38, imaginary: 0.28 },
        disc: { D: 0.6, I: 0.5, S: 0.45, C: 0.55 },
      },
      actors: [leadActor, secondActor],
      scenes: [
        {
          id: `scene_${Date.now()}_1`,
          act: "Act I",
          sceneNumber: "Scene 1",
          title: "Opening Confrontation",
          intro: "Two voices enter across an unresolved harmonic interval.",
          setting: "A quiet wooden hall lit by late afternoon sun.",
          stageDirections: ["[Enter Protagonist and Interlocutor]"],
          dialogueLines: [
            {
              id: `ln_${Date.now()}_1`,
              speaker: "Protagonist",
              cueDirection: "firmly",
              text: "We begin where our previous silence ended.",
            },
            {
              id: `ln_${Date.now()}_2`,
              speaker: "Interlocutor",
              cueDirection: "hesitantly",
              text: "Yet every answer shifts the ground beneath us.",
            },
          ],
          interactions: [
            {
              id: `edge_${Date.now()}_1`,
              source: "Protagonist",
              target: "Interlocutor",
              relationType: "tension_bond",
              tone: "dialectical tension",
              pace: "deliberate",
              dissonance: 0.58,
              biasesExploited: [],
              summary: "Opening dialectical confrontation",
            },
          ],
        },
      ],
      takes: [],
    };
    setIsSaving(true);
    try {
      const saved = await persistPlayRecord(blankPlay, false);
      setEditingPlay(JSON.parse(JSON.stringify(saved)));
      setEditingSceneIdx(0);
      setArchiveNotice(`Created "${saved.title}" and opened the Act/Scene editor.`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleClonePresetToLibrary = async (
    preset: (typeof SCENARIO_PRESETS)[number]
  ) => {
    setIsSaving(true);
    try {
      const record: SavedPlayScript = {
        id: user ? "" : `local_play_${Date.now()}`,
        ownerId: user?.uid ?? "local",
        title: `${preset.title} (Archive Copy)`,
        author: preset.author,
        theme: preset.theme,
        playIntro: preset.playIntro,
        playSetting: preset.playSetting,
        sourceText: preset.excerpt,
        scenes: JSON.parse(JSON.stringify(preset.scenes)),
        styleId: preset.styleId,
        keyRoot: preset.keyRoot,
        timeSignature: preset.timeSignature,
        singText: preset.singText,
        vocalStyle: preset.vocalStyle,
        psychometrics: JSON.parse(JSON.stringify(preset.psychometrics)),
        actors: JSON.parse(JSON.stringify(preset.actors)),
        takes: [],
      };
      const saved = await persistPlayRecord(record, false);
      setEditingPlay(JSON.parse(JSON.stringify(saved)));
      setEditingSceneIdx(0);
      setArchiveNotice(`Cloned "${preset.title}" into your editable Repertoire Library.`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDuplicateSavedPlay = async (play: SavedPlayScript) => {
    setIsSaving(true);
    try {
      const clone: SavedPlayScript = {
        ...JSON.parse(JSON.stringify(play)),
        id: user ? "" : `local_play_${Date.now()}`,
        title: `${play.title} (Copy)`,
      };
      const saved = await persistPlayRecord(clone, false);
      setArchiveNotice(`Duplicated "${play.title}" as "${saved.title}".`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveEditedPlay = async () => {
    if (!editingPlay) return;
    setIsSaving(true);
    try {
      const updated = await persistPlayRecord(editingPlay, true);
      setEditingPlay(JSON.parse(JSON.stringify(updated)));
      setArchiveNotice(`Saved changes to "${updated.title}".`);
    } catch (err) {
      setArchiveNotice(
        err instanceof Error ? err.message : "Could not save edits."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportSinglePlayJson = (play: SavedPlayScript) => {
    const json = JSON.stringify(play, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const slug = play.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "play";
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}-mpn-script.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportFullArchiveBundle = () => {
    const json = exportArchiveJsonBundle(savedScripts, savedPrograms);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mpn-conservatory-archive-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setArchiveNotice("Exported complete Repertoire & Programs JSON archive.");
  };

  const handleImportJsonArchive = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as {
        plays?: SavedPlayScript[];
        programs?: ModularConcertProgram[];
        title?: string;
        scenes?: PlayScene[];
      };
      let importedCount = 0;
      if (Array.isArray(parsed.plays)) {
        for (const p of parsed.plays) {
          await persistPlayRecord({ ...p, id: user ? "" : `local_play_${Date.now()}_${importedCount}` }, false);
          importedCount++;
        }
      } else if (parsed.title && Array.isArray(parsed.scenes)) {
        await persistPlayRecord(
          {
            ...(parsed as unknown as SavedPlayScript),
            id: user ? "" : `local_play_${Date.now()}`,
          },
          false
        );
        importedCount = 1;
      }
      if (Array.isArray(parsed.programs)) {
        for (const pr of parsed.programs) {
          const nextLocal = upsertLocalProgram({
            ...pr,
            id: `local_prog_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          });
          setSavedPrograms(nextLocal);
        }
      }
      setArchiveNotice(`Imported ${importedCount} play record(s) from JSON.`);
    } catch {
      setArchiveNotice("Could not parse uploaded JSON archive file.");
    }
    e.target.value = "";
  };

  const handleQuickPdfForPlay = (play: SavedPlayScript) => {
    const movements = play.scenes.map((sc, idx) => {
      const staging: PlayStagingContext = {
        playIntro: play.playIntro,
        playSetting: play.playSetting,
        sceneLabel: `${sc.act}, ${sc.sceneNumber} — ${sc.title}`,
        sceneIntro: sc.intro,
        sceneSetting: sc.setting,
        stageDirections: sc.stageDirections,
        dialogueLines: sc.dialogueLines,
        interactions: sc.interactions,
      };
      const score = generateOrchestratedScore({
        title: `${sc.act}, ${sc.sceneNumber}: ${sc.title}`,
        psychometrics: sc.psychometrics ?? play.psychometrics,
        styleId: sc.styleId ?? play.styleId,
        actors: play.actors,
        keyRoot: sc.keyRoot ?? play.keyRoot,
        timeSignature: sc.timeSignature ?? play.timeSignature,
        barCount: 16,
        singText: play.singText,
        vocalStyle: play.vocalStyle,
        lyricText: formatSceneForDisplay(sc),
        stagingContext: staging,
        sceneIndex: idx,
        totalScenes: play.scenes.length,
      });
      return {
        act: sc.act || "Act I",
        sceneNumber: sc.sceneNumber || `Scene ${idx + 1}`,
        title: sc.title,
        score,
      };
    });
    exportMultiActBookToPdf({
      title: play.title,
      author: play.author,
      subtitle: play.theme,
      movements,
      format: "conductor",
      engravingTier: studio.engravingTier,
    });
  };

  const handleQuickExhibitForPlay = (play: SavedPlayScript) => {
    const movements = play.scenes.map((sc, idx) => {
      const staging: PlayStagingContext = {
        playIntro: play.playIntro,
        playSetting: play.playSetting,
        sceneLabel: `${sc.act}, ${sc.sceneNumber} — ${sc.title}`,
        sceneIntro: sc.intro,
        sceneSetting: sc.setting,
        stageDirections: sc.stageDirections,
        dialogueLines: sc.dialogueLines,
        interactions: sc.interactions,
      };
      const score = generateOrchestratedScore({
        title: `${sc.act}, ${sc.sceneNumber}: ${sc.title}`,
        psychometrics: sc.psychometrics ?? play.psychometrics,
        styleId: sc.styleId ?? play.styleId,
        actors: play.actors,
        keyRoot: sc.keyRoot ?? play.keyRoot,
        timeSignature: sc.timeSignature ?? play.timeSignature,
        barCount: 16,
        singText: play.singText,
        vocalStyle: play.vocalStyle,
        lyricText: formatSceneForDisplay(sc),
        stagingContext: staging,
        sceneIndex: idx,
        totalScenes: play.scenes.length,
      });
      return {
        act: sc.act || "Act I",
        sceneNumber: sc.sceneNumber || `Scene ${idx + 1}`,
        title: sc.title,
        setting: sc.setting,
        score,
      };
    });
    downloadOfflineExhibitHtml({
      title: play.title,
      author: play.author,
      subtitle: play.theme,
      transitionLabel: "Entr'acte Pause (1.8s)",
      continuityGamma: studio.continuityGamma,
      movements,
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setFileMimeState(file.type || "application/octet-stream");
    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = "";
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      setFileBase64State(btoa(binary));
      if (
        file.type.includes("text/") ||
        file.name.endsWith(".txt") ||
        file.name.endsWith(".md") ||
        file.name.endsWith(".fountain") ||
        file.name.endsWith(".csv") ||
        file.name.endsWith(".json")
      ) {
        setRawScript(await file.text());
      } else {
        setRawScript(
          `[Uploaded Document: ${file.name} (${Math.round(
            file.size / 1024
          )} KB) - Ready for Intelligent AI Conversion to MPN Conductor Standard]`
        );
      }
    } catch {
      try {
        setRawScript(await file.text());
        setFileBase64State(null);
      } catch {
        setRawScript("");
      }
    }
    setDraft(null);
    setValidationError(null);
  };

  const handleValidatePlay = async () => {
    if (!rawScript.trim() && !fileBase64State) {
      setValidationError(
        "Please paste text or upload a document (.docx, .pdf, poem, scripture, or music sheet) first."
      );
      return;
    }
    setValidationError(null);
    setIsValidating(true);
    try {
      const res = await postJsonWithRetry<{
        success?: boolean;
        draft?: ValidatedPlayDraft;
        error?: string;
      }>("/api/script/smart-convert", {
        rawText:
          rawScript.startsWith("[Uploaded Document:") || rawScript.startsWith("[Uploaded Binary Document:")
            ? ""
            : rawScript,
        fileBase64: fileBase64State ?? undefined,
        mimeType: fileMimeState ?? undefined,
        fileName: fileName ?? undefined,
        preferredStyleId,
      });
      const data = res.data;
      if (!res.ok || data.error || !data.draft) {
        throw new Error(
          data.error || "Intelligent AI script and score conversion failed."
        );
      }
      setDraft(data.draft);
      setSelectedDraftScene(0);
    } catch (err) {
      setValidationError(
        err instanceof Error
          ? err.message
          : "Failed to intelligently convert document."
      );
    } finally {
      setIsValidating(false);
    }
  };

  const handlePreprocessTimeline = async () => {
    if (!rawScript.trim() && !fileBase64State) {
      setValidationError("Please paste or upload a hymnal, scripture, or poem first.");
      return;
    }
    setValidationError(null);
    setIsPreprocessingTimeline(true);
    try {
      const res = await postJsonWithRetry<{
        success?: boolean;
        timeline?: {
          sourceTitle: string;
          historicalVariants: Array<ValidatedPlayDraft & { eraId: string; eraName: string; historicalContext: string }>;
        };
        error?: string;
      }>("/api/script/historical-timeline", {
        rawText: rawScript.startsWith("[Uploaded Document:") ? "" : rawScript,
        fileName: fileName ?? undefined,
      });
      const data = res.data;
      if (!res.ok || data.error || !data.timeline) {
        throw new Error(data.error || "Historical timeline preprocessing failed.");
      }
      setHistoricalTimeline(data.timeline);
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : "Failed to preprocess historical timeline."
      );
    } finally {
      setIsPreprocessingTimeline(false);
    }
  };

  const handleOpenDraftInStudio = (savedId?: string | null) => {
    if (!draft) return;
    studio.loadPlayIntoStudio({
      id: savedId ?? null,
      title: draft.title,
      author: draft.author,
      theme: draft.theme,
      playIntro: draft.playIntro,
      playSetting: draft.playSetting,
      scenes: draft.scenes,
      initialSceneIndex: selectedDraftScene,
      styleId: draft.styleId,
      keyRoot: draft.keyRoot,
      timeSignature: draft.timeSignature,
      singText: draft.singText,
      vocalStyle: draft.vocalStyle,
      psychometrics: draft.psychometrics,
      actors: draft.actors,
    });
    router.push("/studio");
  };

  const handleSaveDraftAndOpen = async () => {
    if (!draft) return;
    setIsSaving(true);
    try {
      const saved = await persistPlayRecord(
        {
          id: user ? "" : `local_play_${Date.now()}`,
          ownerId: user?.uid ?? "local",
          title: draft.title,
          author: draft.author,
          theme: draft.theme,
          playIntro: draft.playIntro,
          playSetting: draft.playSetting,
          sourceText: rawScript,
          scenes: draft.scenes,
          styleId: draft.styleId,
          keyRoot: draft.keyRoot,
          timeSignature: draft.timeSignature,
          singText: draft.singText,
          vocalStyle: draft.vocalStyle,
          psychometrics: draft.psychometrics,
          actors: draft.actors,
          takes: [],
        },
        false
      );
      handleOpenDraftInStudio(saved.id);
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : "Could not save play."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSaved = async (scriptId: string) => {
    if (user && !scriptId.startsWith("local_")) {
      await deleteUserScript(user.uid, scriptId);
      setSavedScripts((prev) => prev.filter((s) => s.id !== scriptId));
    } else {
      setSavedScripts(deleteLocalPlay(scriptId));
    }
    if (editingPlay?.id === scriptId) {
      setEditingPlay(null);
    }
    setArchiveNotice("Removed play from Repertoire Library.");
  };

  const classicPlayPresets = SCENARIO_PRESETS.filter(
    (p) => !p.id.startsWith("ot_") && !p.id.startsWith("nt_")
  );

  const handleCopyBookToVault = async (book: BibleBookMeta) => {
    if (!user?.uid) {
      setArchiveNotice("Sign in with Google to copy Bible books into your Vault.");
      return;
    }
    setArchiveNotice(`Copying full Book of ${book.name} (${book.chapterCount} ch · ${book.verseCount.toLocaleString()} verses) to your Vault…`);
    try {
      const saved = await copyKjvFullBookToVault({
        ownerId: user.uid,
        book,
        onProgress: (p) => setArchiveNotice(p.stage),
      });
      setArchiveNotice(`Copied complete ${book.name} as "${saved.fileName}" to your Vault.`);
    } catch (err) {
      setArchiveNotice(err instanceof Error ? err.message : `Failed to copy ${book.name} to Vault.`);
    }
  };

  const handleCopyBundleToVault = async (scope: "ot" | "nt" | "all") => {
    if (!user?.uid) {
      setArchiveNotice("Sign in with Google to copy the KJV Bible into your Vault.");
      return;
    }
    setArchiveNotice("Preparing complete KJV Bible text bundle for your Vault…");
    try {
      const saved = await copyKjvBundleToVault({
        ownerId: user.uid,
        scope,
        onProgress: (p) => setArchiveNotice(p.stage),
      });
      setArchiveNotice(`Copied "${saved.fileName}" to your personal Vault.`);
    } catch (err) {
      setArchiveNotice(err instanceof Error ? err.message : "Failed to copy KJV bundle to Vault.");
    }
  };

  const activeDraftScene = draft?.scenes[selectedDraftScene] ?? null;
  const activeEditingScene = editingPlay?.scenes[editingSceneIdx] ?? null;

  return (
    <div className="space-y-6">
      <WorkspaceTipsBar
        workspaceLabel="Script Library & Repertoire"
        hint="Import scripts, edit acts, or load canonical plays"
      />

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--ui-border)] pb-4">
        <div>
          <span className="font-mono-tabular text-[11px] uppercase tracking-wider text-[var(--ui-accent)]">
            Conservatory Repertoire Archive &amp; Program Builder
          </span>
          <div className="mt-1 flex items-center gap-2">
            <h1 className="font-display text-3xl font-semibold text-[var(--ui-ink)]">
              Plays, Acts, Scenes &amp; Cross-Play Concert Programs
            </h1>
            <HelpTipInfoButton id="library.canonical" />
          </div>
          <p className="mt-1 max-w-3xl text-sm text-[var(--ui-ink-secondary)]">
            Create, import, rename, edit, duplicate, reorder, and export
            complete multi-act plays or assemble Cross-Play Modular Concert
            Programs with stitched master audio, score books, and offline
            archival exhibits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCreateBlankPlay()}
            disabled={isSaving}
            className="btn-sheen inline-flex items-center gap-1.5 whitespace-nowrap rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-2 text-xs font-semibold text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            <span>New Play</span>
          </button>
          <HelpTip id="library.import">
            <button
              type="button"
              onClick={() => {
                setActiveTab("library");
                setShowImporter((v) => !v);
              }}
              className="btn-sheen inline-flex items-center gap-1.5 whitespace-nowrap rounded-[var(--ui-radius-card)] bg-[var(--ui-accent)] px-3.5 py-2 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{showImporter ? "Hide Importer" : "Import Script"}</span>
            </button>
          </HelpTip>
          <HelpTip id="library.import">
            <label className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 py-2 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]">
              <Upload className="h-3.5 w-3.5" />
              <span>Import JSON</span>
              <input
                type="file"
                accept=".json"
                onChange={(e) => void handleImportJsonArchive(e)}
                className="hidden"
              />
            </label>
          </HelpTip>
          <HelpTip id="vault.exports">
            <button
              type="button"
              onClick={handleExportFullArchiveBundle}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 py-2 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Archive JSON</span>
            </button>
          </HelpTip>
        </div>
      </div>

      <ResumeWorkRibbon currentPath="/scripts" />
      <RecentLibraryStrip
        items={recentItems}
        onClear={() => {
          clearRecentItems();
          setRecentItems([]);
        }}
      />

      {/* Mode Switcher Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              {
                id: "library",
                label: `Library (${savedScripts.length + classicPlayPresets.length + 66})`,
                icon: BookOpen,
              },
              {
                id: "comparator",
                label: "Evolution & Compare",
                icon: GitCompareArrows,
              },
              {
                id: "program_builder",
                label: `Programs (${savedPrograms.length})`,
                icon: Layers,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex min-h-[42px] sm:min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                    : "border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
          {!user && (
            <button
              type="button"
              onClick={() => void signIn()}
              className="font-semibold text-[var(--ui-accent)] underline"
            >
              Sign in to sync library
            </button>
          )}
        </div>
      </div>

      {archiveNotice && (
        <div className="flex items-center justify-between rounded border border-[var(--ui-accent-secondary)]/40 bg-[var(--ui-surface)] px-4 py-2 text-xs text-[var(--ui-ink)]">
          <span>{archiveNotice}</span>
          <button
            type="button"
            onClick={() => setArchiveNotice(null)}
            className="text-[11px] font-semibold text-[var(--ui-accent)]"
          >
            Dismiss
          </button>
        </div>
      )}

      {activeTab === "comparator" ? (
        <div
          key="tab-comparator"
          className="tab-crossfade rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] p-6 sm:p-8"
        >
          <div className="max-w-2xl space-y-3">
            <p className="font-mono-tabular text-[11px] font-semibold text-[var(--ui-accent)]">
              Moved to Dedicated Academy Workspace
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--ui-ink)]">
              Church Music Evolution &amp; Modal Study
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ui-ink-secondary)]">
              The chronological timeline, interactive Dorian vs. Phrygian Mode Lab, and
              side-by-side full Bible book comparator now live in their own focused
              Academy view so your Scripts Library stays fast and uncluttered.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => router.push("/epochs?tab=compare")}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded bg-[var(--ui-accent)] px-4 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
              >
                <GitCompareArrows className="h-3.5 w-3.5" />
                <span>Open Academy Comparator</span>
              </button>
              <button
                type="button"
                onClick={() => router.push("/epochs?tab=mode_lab")}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-4 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
              >
                <span>Compare Dorian vs. Phrygian</span>
              </button>
              <button
                type="button"
                onClick={() => router.push("/epochs?tab=timeline")}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-4 text-xs font-medium text-[var(--ui-ink-secondary)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-ink)]"
              >
                <span>Chronological Timeline</span>
              </button>
            </div>
          </div>
        </div>
      ) : activeTab === "program_builder" ? (
        <div key="tab-program-builder" className="tab-crossfade">
          <ModularProgramBuilder
            savedPlays={savedScripts}
            savedPrograms={savedPrograms}
            onProgramsChange={setSavedPrograms}
          />
        </div>
      ) : (
        <div key="tab-library" className="tab-crossfade space-y-6">
          {/* Inline Full Play / Act / Scene CRUD Editor */}
          {editingPlay && (
            <section className="velvet-modal space-y-4 rounded-[var(--ui-radius-card)] border border-[var(--ui-accent)] bg-[var(--ui-surface)] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ui-border)] pb-3">
                <div>
                  <span className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-accent)]">
                    Repertoire Act &amp; Scene Editor
                  </span>
                  <h2 className="font-display text-2xl font-semibold text-[var(--ui-ink)]">
                    {editingPlay.title}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleSaveEditedPlay()}
                    disabled={isSaving}
                    className="btn-sheen inline-flex items-center gap-1.5 whitespace-nowrap rounded-[var(--ui-radius-card)] bg-[var(--ui-accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)] disabled:opacity-50"
                  >
                    {isSaving ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    <span>Save Changes</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      studio.loadPlayIntoStudio({
                        id: editingPlay.id,
                        title: editingPlay.title,
                        author: editingPlay.author,
                        theme: editingPlay.theme,
                        playIntro: editingPlay.playIntro,
                        playSetting: editingPlay.playSetting,
                        scenes: editingPlay.scenes,
                        initialSceneIndex: editingSceneIdx,
                        styleId: editingPlay.styleId,
                        keyRoot: editingPlay.keyRoot,
                        timeSignature: editingPlay.timeSignature,
                        singText: editingPlay.singText,
                        vocalStyle: editingPlay.vocalStyle,
                        psychometrics: editingPlay.psychometrics,
                        actors: editingPlay.actors,
                        takes: editingPlay.takes,
                      });
                      router.push("/studio");
                    }}
                    className="btn-sheen inline-flex items-center gap-1.5 whitespace-nowrap rounded-[var(--ui-radius-card)] bg-[var(--ui-inverse-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-inverse-ink)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)]"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Open in Conductor</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingPlay(null)}
                    className="whitespace-nowrap rounded border border-[var(--ui-border)] px-3 py-1.5 text-xs text-[var(--ui-ink-secondary)] hover:border-[var(--ui-accent)]"
                  >
                    Close Editor
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                    Play Title
                  </label>
                  <input
                    type="text"
                    value={editingPlay.title}
                    onChange={(e) =>
                      setEditingPlay({ ...editingPlay, title: e.target.value })
                    }
                    className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs text-[var(--ui-ink)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                    Playwright / Author
                  </label>
                  <input
                    type="text"
                    value={editingPlay.author}
                    onChange={(e) =>
                      setEditingPlay({ ...editingPlay, author: e.target.value })
                    }
                    className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs text-[var(--ui-ink)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                    Style
                  </label>
                  <select
                    value={editingPlay.styleId}
                    onChange={(e) =>
                      setEditingPlay({
                        ...editingPlay,
                        styleId: e.target.value,
                      })
                    }
                    className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs text-[var(--ui-ink)]"
                  >
                    {ORCHESTRATION_STYLES.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                    Key Root
                  </label>
                  <input
                    type="text"
                    value={editingPlay.keyRoot}
                    onChange={(e) =>
                      setEditingPlay({
                        ...editingPlay,
                        keyRoot: e.target.value.slice(0, 4),
                      })
                    }
                    className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs text-[var(--ui-ink)]"
                  />
                </div>
              </div>

              {/* Acts & Scenes Sequencer */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="space-y-2 lg:col-span-5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                      Acts &amp; Scenes ({editingPlay.scenes.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const nextIdx = editingPlay.scenes.length + 1;
                        const lastAct =
                          editingPlay.scenes[editingPlay.scenes.length - 1]
                            ?.act || "Act I";
                        const newSc: PlayScene = {
                          id: `scene_${Date.now()}_${nextIdx}`,
                          act: lastAct,
                          sceneNumber: `Scene ${nextIdx}`,
                          title: `Movement ${nextIdx}`,
                          intro: "",
                          setting: editingPlay.playSetting,
                          stageDirections: [],
                          dialogueLines: [
                            {
                              id: `ln_${Date.now()}`,
                              speaker:
                                editingPlay.actors[0]?.name || "Protagonist",
                              cueDirection: "",
                              text: "New dramatic dialogue line.",
                            },
                          ],
                          interactions: [],
                        };
                        const scenes = [...editingPlay.scenes, newSc];
                        setEditingPlay({ ...editingPlay, scenes });
                        setEditingSceneIdx(scenes.length - 1);
                      }}
                      className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-[var(--ui-accent)] bg-[var(--ui-bg)] px-2 py-1 text-[11px] font-semibold text-[var(--ui-accent)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)]"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Add Scene</span>
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    {editingPlay.scenes.map((sc, sIdx) => (
                      <div
                        key={sc.id}
                        className={`flex items-center justify-between gap-2 rounded border px-2.5 py-2 text-xs ${
                          sIdx === editingSceneIdx
                            ? "border-[var(--ui-accent)] bg-[var(--ui-bg)]"
                            : "border-[var(--ui-border)] bg-[var(--ui-surface)]"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setEditingSceneIdx(sIdx)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="truncate font-semibold text-[var(--ui-ink)]">
                            <span className="font-mono-tabular text-[var(--ui-accent)]">
                              {sc.act}, {sc.sceneNumber}
                            </span>{" "}
                            — {sc.title}
                          </div>
                          <div className="font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                            {sc.dialogueLines.length} lines
                          </div>
                        </button>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={sIdx === 0}
                            onClick={() => {
                              const arr = [...editingPlay.scenes];
                              const [m] = arr.splice(sIdx, 1);
                              arr.splice(sIdx - 1, 0, m);
                              setEditingPlay({ ...editingPlay, scenes: arr });
                              setEditingSceneIdx(sIdx - 1);
                            }}
                            title="Move up"
                            className="rounded border border-[var(--ui-border)] p-1 text-[var(--ui-ink-secondary)] disabled:opacity-30"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={sIdx === editingPlay.scenes.length - 1}
                            onClick={() => {
                              const arr = [...editingPlay.scenes];
                              const [m] = arr.splice(sIdx, 1);
                              arr.splice(sIdx + 1, 0, m);
                              setEditingPlay({ ...editingPlay, scenes: arr });
                              setEditingSceneIdx(sIdx + 1);
                            }}
                            title="Move down"
                            className="rounded border border-[var(--ui-border)] p-1 text-[var(--ui-ink-secondary)] disabled:opacity-30"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={editingPlay.scenes.length <= 1}
                            onClick={() => {
                              const arr = editingPlay.scenes.filter(
                                (_, i) => i !== sIdx
                              );
                              setEditingPlay({ ...editingPlay, scenes: arr });
                              setEditingSceneIdx(
                                Math.max(0, Math.min(arr.length - 1, sIdx - 1))
                              );
                            }}
                            title="Delete scene"
                            className="rounded border border-[var(--ui-border)] p-1 text-[var(--ui-ink-muted)] hover:text-[var(--ui-accent)] disabled:opacity-30"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {activeEditingScene && (
                  <div className="space-y-3 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3 lg:col-span-7">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                          Act Label
                        </label>
                        <input
                          type="text"
                          value={activeEditingScene.act}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditingPlay({
                              ...editingPlay,
                              scenes: editingPlay.scenes.map((sc, i) =>
                                i === editingSceneIdx ? { ...sc, act: val } : sc
                              ),
                            });
                          }}
                          className="w-full rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2 py-1 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                          Scene Label
                        </label>
                        <input
                          type="text"
                          value={activeEditingScene.sceneNumber}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditingPlay({
                              ...editingPlay,
                              scenes: editingPlay.scenes.map((sc, i) =>
                                i === editingSceneIdx
                                  ? { ...sc, sceneNumber: val }
                                  : sc
                              ),
                            });
                          }}
                          className="w-full rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2 py-1 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                          Scene Title
                        </label>
                        <input
                          type="text"
                          value={activeEditingScene.title}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditingPlay({
                              ...editingPlay,
                              scenes: editingPlay.scenes.map((sc, i) =>
                                i === editingSceneIdx
                                  ? { ...sc, title: val }
                                  : sc
                              ),
                            });
                          }}
                          className="w-full rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2 py-1 text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                        Scene Setting (Silent Staging Context)
                      </label>
                      <input
                        type="text"
                        value={activeEditingScene.setting}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditingPlay({
                            ...editingPlay,
                            scenes: editingPlay.scenes.map((sc, i) =>
                              i === editingSceneIdx
                                ? { ...sc, setting: val }
                                : sc
                            ),
                          });
                        }}
                        className="w-full rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2 py-1 text-xs"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                          Dialogue Lines ({activeEditingScene.dialogueLines.length})
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            const newLine = {
                              id: `ln_${Date.now()}`,
                              speaker: editingPlay.actors[0]?.name || "Speaker",
                              cueDirection: "expressively",
                              text: "New dialogue or lyric line.",
                            };
                            setEditingPlay({
                              ...editingPlay,
                              scenes: editingPlay.scenes.map((sc, i) =>
                                i === editingSceneIdx
                                  ? {
                                      ...sc,
                                      dialogueLines: [
                                        ...sc.dialogueLines,
                                        newLine,
                                      ],
                                    }
                                  : sc
                              ),
                            });
                          }}
                          className="text-[11px] font-semibold text-[var(--ui-accent)] hover:underline"
                        >
                          + Add Line
                        </button>
                      </div>

                      <div className="mt-2 max-h-60 space-y-2 overflow-y-auto pr-1">
                        {activeEditingScene.dialogueLines.map((ln, lIdx) => (
                          <div
                            key={ln.id}
                            className="grid grid-cols-1 gap-1.5 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-2 sm:grid-cols-12"
                          >
                            <input
                              type="text"
                              value={ln.speaker}
                              onChange={(e) => {
                                const val = e.target.value;
                                setEditingPlay({
                                  ...editingPlay,
                                  scenes: editingPlay.scenes.map((sc, i) =>
                                    i === editingSceneIdx
                                      ? {
                                          ...sc,
                                          dialogueLines: sc.dialogueLines.map(
                                            (dl, di) =>
                                              di === lIdx
                                                ? { ...dl, speaker: val }
                                                : dl
                                          ),
                                        }
                                      : sc
                                  ),
                                });
                              }}
                              className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 py-1 font-mono-tabular text-[11px] font-semibold sm:col-span-3"
                            />
                            <input
                              type="text"
                              value={ln.text}
                              onChange={(e) => {
                                const val = e.target.value;
                                setEditingPlay({
                                  ...editingPlay,
                                  scenes: editingPlay.scenes.map((sc, i) =>
                                    i === editingSceneIdx
                                      ? {
                                          ...sc,
                                          dialogueLines: sc.dialogueLines.map(
                                            (dl, di) =>
                                              di === lIdx
                                                ? { ...dl, text: val }
                                                : dl
                                          ),
                                        }
                                      : sc
                                  ),
                                });
                              }}
                              className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2 py-1 text-xs sm:col-span-8"
                            />
                            <button
                              type="button"
                              disabled={
                                activeEditingScene.dialogueLines.length <= 1
                              }
                              onClick={() => {
                                setEditingPlay({
                                  ...editingPlay,
                                  scenes: editingPlay.scenes.map((sc, i) =>
                                    i === editingSceneIdx
                                      ? {
                                          ...sc,
                                          dialogueLines:
                                            sc.dialogueLines.filter(
                                              (_, di) => di !== lIdx
                                            ),
                                        }
                                      : sc
                                  ),
                                });
                              }}
                              className="flex items-center justify-center rounded border border-[var(--ui-border)] text-[var(--ui-ink-muted)] hover:text-[var(--ui-accent)] disabled:opacity-30 sm:col-span-1"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Intelligent AI Document & Script Converter */}
          {showImporter && (
            <section className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[var(--ui-ink)]">
                    Intelligent AI Document &amp; Script Converter
                  </h2>
                  <p className="text-xs text-[var(--ui-ink-secondary)]">
                    Upload Word (.docx), PDF, text, poems, scripture passages, song/chord sheets, or music scores — our AI automatically structures them into MPN Conductor notation.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRawScript(SAMPLE_FULL_PLAY);
                      setFileName("the-tempest-act1.txt");
                      setDraft(null);
                      setValidationError(null);
                    }}
                    className="whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-1.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                  >
                    Load Sample (The Tempest)
                  </button>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-1.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload Word / PDF / Poem / Script</span>
                    <input
                      type="file"
                      accept=".docx,.doc,.pdf,.txt,.md,.rtf,.fountain,.csv,.json"
                      onChange={(e) => void handleFileUpload(e)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="mt-4">
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                  Preferred Theme / Musical Style / Genre Guidance for AI Assistant
                </label>
                <select
                  value={preferredStyleId}
                  onChange={(e) => setPreferredStyleId(e.target.value)}
                  className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-2 text-xs text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
                >
                  {ORCHESTRATION_STYLES.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} — {st.description}
                    </option>
                  ))}
                </select>
              </div>

              <textarea
                rows={8}
                value={rawScript}
                onChange={(e) => setRawScript(e.target.value)}
                placeholder={`Paste your poem, Bible passage, play script, or lyrics here...\nOur AI Master Dramaturge will parse speaker roles, acts, scenes, and psychometric meters automatically.`}
                className="mt-3 w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3 font-mono-tabular text-xs leading-relaxed text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
              />

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                  {fileName ? `Source: ${fileName} · ` : ""}
                  {rawScript.length.toLocaleString("en-US")} characters
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handlePreprocessTimeline()}
                    disabled={isPreprocessingTimeline || (!rawScript.trim() && !fileBase64State)}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-accent)] bg-[var(--ui-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--ui-accent)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] disabled:opacity-50"
                  >
                    {isPreprocessingTimeline ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    <span>Compare Church Epochs (Side-by-Side Matrix)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleValidatePlay()}
                    disabled={isValidating || (!rawScript.trim() && !fileBase64State)}
                    className="inline-flex items-center gap-2 whitespace-nowrap rounded bg-[var(--ui-inverse-bg)] px-4 py-2 text-xs font-semibold text-[var(--ui-inverse-ink)] transition-colors hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] disabled:opacity-50"
                  >
                    {isValidating ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    <span>
                      {isValidating
                        ? "Intelligent AI Conversion in Progress…"
                        : "Intelligently Convert to MPN Play Draft"}
                    </span>
                  </button>
                </div>
              </div>

              {validationError && (
                <div className="mt-4 flex items-start gap-2 rounded border border-[var(--ui-accent)]/40 bg-[var(--ui-accent-soft)] p-3 text-xs text-[var(--ui-accent)]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{validationError}</span>
                </div>
              )}

              {historicalTimeline && (
                <div className="mt-8 space-y-6 border-t-2 border-[var(--ui-accent)] pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-accent)]">
                        Historical Epoch Preprocessor &amp; Comparative Matrix
                      </span>
                      <h3 className="font-display text-xl font-semibold text-[var(--ui-ink)]">
                        Comparative Evolution of &ldquo;{historicalTimeline.sourceTitle}&rdquo; across Church &amp; Musical Eras
                      </h3>
                      <p className="text-xs text-[var(--ui-ink-secondary)]">
                        Examine how biblical text, Phrygian/Dorian modal gravity, and theological expression shift across historical epochs before sending your choice to the Conductor.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setHistoricalTimeline(null)}
                      className="text-xs text-[var(--ui-ink-muted)] hover:text-[var(--ui-accent)]"
                    >
                      Close Matrix
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {historicalTimeline.historicalVariants.map((variant) => (
                      <div
                        key={variant.eraId}
                        className="flex flex-col justify-between rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-5 space-y-4 shadow-sm"
                      >
                        <div>
                          <div className="inline-block rounded bg-[var(--ui-accent-soft)] px-2.5 py-0.5 font-mono-tabular text-[10px] font-semibold text-[var(--ui-accent)]">
                            {variant.eraName}
                          </div>
                          <h4 className="font-display mt-2 text-lg font-semibold text-[var(--ui-ink)]">
                            {variant.title}
                          </h4>
                          <p className="mt-1 text-xs italic text-[var(--ui-ink-secondary)] leading-relaxed">
                            {variant.historicalContext}
                          </p>

                          <div className="mt-4 space-y-2 text-xs border-t border-[var(--ui-border)] pt-3">
                            <div>
                              <span className="font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">Aesthetic Style:</span>{" "}
                              <span className="font-semibold text-[var(--ui-ink)]">{variant.styleId}</span>
                            </div>
                            <div>
                              <span className="font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">Key / Meter:</span>{" "}
                              <span className="font-semibold text-[var(--ui-ink)]">{variant.keyRoot} · {variant.timeSignature}</span>
                            </div>
                            <div>
                              <span className="font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">Theological Rationale:</span>{" "}
                              <p className="mt-0.5 text-[var(--ui-ink-secondary)] leading-relaxed">{variant.rationale}</p>
                            </div>
                          </div>
                        </div>

                        <div className="border-t border-[var(--ui-border)] pt-3 flex items-center justify-between">
                          <span className="font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                            {variant.scenes.length} movements · {variant.actors.length} voices
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setDraft(variant);
                              setSelectedDraftScene(0);
                              setArchiveNotice(`Loaded "${variant.eraName}" version into active draft preview.`);
                            }}
                            className="btn-sheen inline-flex items-center gap-1 rounded bg-[var(--ui-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
                          >
                            <Play className="h-3 w-3" />
                            <span>Select This Era</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {draft && (
                <div className="mt-6 space-y-5 border-t border-[var(--ui-border)] pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ui-accent)]">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>
                        Successfully Converted {draft.scenes.length}{" "}
                        {draft.scenes.length === 1 ? "Scene" : "Scenes"} &amp;{" "}
                        {draft.actors.length} Cast Roles
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenDraftInStudio(null)}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-2 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>Open in Studio</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSaveDraftAndOpen()}
                        disabled={isSaving}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)] disabled:opacity-60"
                      >
                        {isSaving ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Save className="h-3.5 w-3.5" />
                        )}
                        <span>Save to Archive &amp; Open</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <input
                      type="text"
                      value={draft.title}
                      onChange={(e) =>
                        setDraft({ ...draft, title: e.target.value })
                      }
                      className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs text-[var(--ui-ink)]"
                    />
                    <input
                      type="text"
                      value={draft.author}
                      onChange={(e) =>
                        setDraft({ ...draft, author: e.target.value })
                      }
                      className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs text-[var(--ui-ink)]"
                    />
                    <select
                      value={draft.styleId}
                      onChange={(e) =>
                        setDraft({ ...draft, styleId: e.target.value })
                      }
                      className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-xs text-[var(--ui-ink)]"
                    >
                      {ORCHESTRATION_STYLES.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {draft.actors.map((actor, idx) => {
                      const dtComp = computeDarkTriadComposite(
                        actor.darkTriad ?? deriveDefaultDarkTriad(actor.disc)
                      );
                      const bss = computeBiasSusceptibilityScore(
                        actor.biases ?? deriveDefaultBiases(actor.disc)
                      );
                      return (
                        <div
                          key={actor.id}
                          className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-2.5 text-xs"
                        >
                          <div className="flex items-baseline justify-between gap-1">
                            <span className="truncate font-semibold text-[var(--ui-ink)]">
                              {actor.name}
                            </span>
                            <span className="font-mono-tabular text-[10px] text-[var(--ui-accent)]">
                              {actor.discourse ?? "Hysteric"}
                            </span>
                          </div>
                          <div className="mt-0.5 font-mono-tabular text-[10px] text-[var(--ui-ink-secondary)]">
                            DT:{dtComp.toFixed(2)} · BSS:{bss.toFixed(2)}
                          </div>
                          <select
                            aria-label={`Instrument for ${actor.name}`}
                            value={actor.instrumentId}
                            onChange={(e) => {
                              const inst = e.target.value;
                              setDraft({
                                ...draft,
                                actors: draft.actors.map((a, i) =>
                                  i === idx ? { ...a, instrumentId: inst } : a
                                ),
                              });
                            }}
                            className="mt-2 w-full rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-1 text-[11px] text-[var(--ui-ink)]"
                          >
                            {INSTRUMENTS.map((inst) => (
                              <option key={inst.id} value={inst.id}>
                                {inst.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>

                  {activeDraftScene && (
                    <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3">
                      <div className="mb-2 flex flex-wrap gap-1.5">
                        {draft.scenes.map((sc, idx) => (
                          <button
                            key={sc.id}
                            type="button"
                            onClick={() => setSelectedDraftScene(idx)}
                            className={`whitespace-nowrap rounded border px-2.5 py-1 text-xs font-medium ${
                              idx === selectedDraftScene
                                ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                                : "border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-ink)]"
                            }`}
                          >
                            {sc.act}, {sc.sceneNumber}: {sc.title}
                          </button>
                        ))}
                      </div>
                      <p className="text-xs text-[var(--ui-ink-secondary)]">
                        {activeDraftScene.dialogueLines.length} performable
                        lines · {activeDraftScene.stageDirections.length} silent
                        stage directions.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          <UnifiedLibraryBrowser
            classicPresets={classicPlayPresets}
            savedScripts={savedScripts}
            loadingLibrary={loadingLibrary}
            initialCollection={libraryInitialCollection}
            onOpenSavedInStudio={(sc) => {
              studio.loadPlayIntoStudio({
                id: sc.id,
                title: sc.title,
                author: sc.author,
                theme: sc.theme,
                playIntro: sc.playIntro,
                playSetting: sc.playSetting,
                scenes: sc.scenes,
                initialSceneIndex: 0,
                styleId: sc.styleId,
                keyRoot: sc.keyRoot,
                timeSignature: sc.timeSignature,
                singText: sc.singText,
                vocalStyle: sc.vocalStyle,
                psychometrics: sc.psychometrics,
                actors: sc.actors,
                takes: sc.takes,
              });
              recordLastWork({
                kind: "score",
                title: sc.title,
                subtitle: sc.author,
                href: "/studio",
              });
              setRecentItems(
                recordRecentItem({
                  id: `script:${sc.id}`,
                  kind: "script",
                  title: sc.title,
                  subtitle: sc.author,
                  href: "/studio",
                })
              );
              router.push("/studio");
            }}
            onEditSaved={(sc) => {
              setEditingPlay(JSON.parse(JSON.stringify(sc)));
              setEditingSceneIdx(0);
            }}
            onDuplicateSaved={(sc) => void handleDuplicateSavedPlay(sc)}
            onDeleteSaved={(id) => void handleDeleteSaved(id)}
            onExportSavedPdf={(sc) => handleQuickPdfForPlay(sc)}
            onExportSavedExhibit={(sc) => handleQuickExhibitForPlay(sc)}
            onExportSavedJson={(sc) => handleExportSinglePlayJson(sc)}
            onOpenPresetInStudio={(preset) => {
              studio.loadPlayIntoStudio({
                id: null,
                title: preset.title,
                author: preset.author,
                theme: preset.theme,
                playIntro: preset.playIntro,
                playSetting: preset.playSetting,
                scenes: preset.scenes,
                initialSceneIndex: 0,
                styleId: preset.styleId,
                keyRoot: preset.keyRoot,
                timeSignature: preset.timeSignature,
                singText: preset.singText,
                vocalStyle: preset.vocalStyle,
                psychometrics: preset.psychometrics,
                actors: preset.actors,
              });
              recordLastWork({
                kind: "score",
                title: preset.title,
                subtitle: preset.author,
                href: "/studio",
              });
              setRecentItems(
                recordRecentItem({
                  id: `preset:${preset.id}`,
                  kind: "preset",
                  title: preset.title,
                  subtitle: preset.author,
                  href: "/studio",
                })
              );
              router.push("/studio");
            }}
            onClonePreset={(preset) => void handleClonePresetToLibrary(preset)}
            onCompareBibleBook={(book, chapter, sourceTitle, sourceText) => {
              if (sourceText) {
                try {
                  sessionStorage.setItem(
                    "mpn_academy_seed",
                    JSON.stringify({ title: sourceTitle || book.name, text: sourceText })
                  );
                } catch {
                  // Ignore storage quota errors
                }
                setRecentItems(
                  recordRecentItem({
                    id: `bible:${book.slug}:${chapter || book.defaultChapter}`,
                    kind: "bible",
                    title: sourceTitle || book.name,
                    subtitle: "Academy comparison",
                    href: `/epochs?tab=compare&book=${encodeURIComponent(
                      book.slug
                    )}&chapter=${chapter || book.defaultChapter}`,
                  })
                );
                router.push("/epochs?tab=compare");
                return;
              }
              const targetChapter = chapter || book.defaultChapter;
              const href = `/epochs?tab=compare&book=${encodeURIComponent(
                book.slug
              )}&chapter=${targetChapter}`;
              setRecentItems(
                recordRecentItem({
                  id: `bible:${book.slug}:${targetChapter}`,
                  kind: "bible",
                  title: `${book.name} ${targetChapter}`,
                  subtitle: "Academy comparison",
                  href,
                })
              );
              router.push(href);
            }}
            onCompareTextItem={(title, text) => {
              try {
                sessionStorage.setItem(
                  "mpn_academy_seed",
                  JSON.stringify({ title, text })
                );
              } catch {
                // Ignore storage quota errors
              }
              setRecentItems(
                recordRecentItem({
                  id: `academy-text:${title.slice(0, 40)}`,
                  kind: "academy",
                  title,
                  subtitle: "Academy comparison",
                  href: "/epochs?tab=compare",
                })
              );
              router.push("/epochs?tab=compare");
            }}
            onSaveBiblePassage={async ({ book, chapter, verses, verseStart, verseEnd }) => {
              const entry = buildPlayFromKjvPassage({
                book,
                chapter,
                verses,
                verseStart,
                verseEnd,
              });
              const record: SavedPlayScript = {
                id: user ? "" : `local_kjv_${book.slug}_${chapter}_${Date.now()}`,
                ownerId: user?.uid ?? "local",
                title: entry.title,
                author: entry.author,
                theme: entry.theme,
                playIntro: entry.playIntro,
                playSetting: entry.playSetting,
                sourceText: entry.kjvFullText,
                scenes: entry.scenes,
                styleId: entry.styleId,
                keyRoot: entry.keyRoot,
                timeSignature: entry.timeSignature,
                singText: entry.singText,
                vocalStyle: entry.vocalStyle,
                psychometrics: entry.psychometrics,
                actors: entry.actors,
                takes: [],
              };
              const saved = await persistPlayRecord(record, false);
              setArchiveNotice(`Saved "${saved.title}" to your Library.`);
            }}
            onOpenBibleInStudio={({ book, chapter, verses, verseStart, verseEnd }) => {
              const entry = buildPlayFromKjvPassage({
                book,
                chapter,
                verses,
                verseStart,
                verseEnd,
              });
              studio.loadPlayIntoStudio({
                id: entry.id,
                title: entry.title,
                author: entry.author,
                theme: entry.theme,
                playIntro: entry.playIntro,
                playSetting: entry.playSetting,
                scenes: entry.scenes,
                initialSceneIndex: 0,
                styleId: entry.styleId,
                keyRoot: entry.keyRoot,
                timeSignature: entry.timeSignature,
                singText: entry.singText,
                vocalStyle: entry.vocalStyle,
                psychometrics: entry.psychometrics,
                actors: entry.actors,
              });
              router.push("/studio");
            }}
            onCopyBibleBookToVault={handleCopyBookToVault}
            onCopyBibleBundleToVault={handleCopyBundleToVault}
          />
        </div>
      )}
    </div>
  );
}
