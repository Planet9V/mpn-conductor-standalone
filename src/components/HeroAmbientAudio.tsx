"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  Mic2,
  Pause,
  Play,
  SlidersHorizontal,
  Sparkles,
  Square,
  UploadCloud,
  Volume2,
  VolumeX,
} from "lucide-react";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/context/AppProviders";
import {
  SCENARIO_PRESETS,
  PERFORMANCE_LANGUAGES,
} from "@/lib/psychometric-calculus";
import {
  isDefaultPresetKeyOrScene,
  listAllCachedAudioCandidates,
  normalizePlayCacheKey,
  type CachedAudioCandidate,
} from "@/lib/studio-session-cache";
import {
  listUserRenderedAudioMeta,
  loadPublicHeroAudioFromFirestore,
  loadRenderedAudioDataUrlById,
  publishAllCachedDefaultsToQuickStart,
  publishHeroAudioToFirestoreProfile,
  type CloudRenderedAudioMeta,
} from "@/lib/firestore-audio-service";

interface ResolvedHeroAudio {
  source: "firestore" | "published";
  orchestraSrc: string;
  voicesSrc: string | null;
  voiceOffsetSec: number;
  label: string;
  subtitle: string;
  playKey?: string;
  sceneId?: string;
}

interface PickerTrackItem {
  id: string;
  origin: "cache" | "cloud";
  playKey: string;
  sceneKey: string;
  playTitle: string;
  sceneTitle: string;
  model: string;
  language: string;
  byteLength: number;
  updatedAtMs: number;
  isDefaultPresetPlay: boolean;
  isChapelScene: boolean;
  isCurrentHero: boolean;
  hasPairedVoice: boolean;
  cacheCandidate?: CachedAudioCandidate;
  cloudMusicMeta?: CloudRenderedAudioMeta;
  cloudVoiceMeta?: CloudRenderedAudioMeta;
}

function isSafeAudioSrc(src: string | null | undefined): src is string {
  if (!src || typeof src !== "string") return false;
  return (
    src.startsWith("/assets/hero/") ||
    /^data:audio\/(?:mpeg|mp3|wav|x-wav|wave);base64,/i.test(src)
  );
}

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function formatBytesShort(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.round(bytes / 1024)} KB`;
}

function formatShortDate(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "";
  try {
    return new Date(ms).toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function resolveHumanTrackTitles(
  playKey: string,
  sceneKey: string,
  fallbackPlayTitle?: string,
  fallbackSceneTitle?: string
): { playTitle: string; sceneTitle: string; isChapelScene: boolean } {
  const skLower = (sceneKey || "").toLowerCase();
  const pkLower = (playKey || "").toLowerCase();

  for (const preset of SCENARIO_PRESETS) {
    const presetSlug = normalizePlayCacheKey(null, preset.title);
    const matchedScene = preset.scenes.find(
      (s) => s.id.toLowerCase() === skLower
    );
    if (
      matchedScene ||
      pkLower === presetSlug ||
      pkLower.includes(preset.id.toLowerCase())
    ) {
      const sceneTitle = matchedScene
        ? `${matchedScene.act}, ${matchedScene.sceneNumber}: ${matchedScene.title}`
        : fallbackSceneTitle || sceneKey;
      const isChapelScene =
        skLower === "hamlet-3-3" ||
        sceneTitle.toLowerCase().includes("chapel") ||
        sceneTitle.toLowerCase().includes("suspended blade");
      return {
        playTitle: preset.title,
        sceneTitle,
        isChapelScene,
      };
    }
  }

  const title = fallbackPlayTitle?.trim() || playKey || "Conservatory Recording";
  const scene = fallbackSceneTitle?.trim() || sceneKey || "Scene";
  return {
    playTitle: title,
    sceneTitle: scene,
    isChapelScene:
      skLower.includes("hamlet-3-3") ||
      scene.toLowerCase().includes("chapel") ||
      scene.toLowerCase().includes("suspended blade"),
  };
}

function formatLanguageLabel(langCode: string): string {
  const normalized = (langCode || "").trim().toLowerCase();
  if (!normalized) return "";
  const spec = PERFORMANCE_LANGUAGES.find((l) => l.id === normalized);
  return spec?.label || normalized.toUpperCase();
}

export function HeroAmbientAudio() {
  const { user, isAdmin } = useAuth();
  const userUid = user?.uid ?? null;

  const [audioData, setAudioData] = useState<ResolvedHeroAudio | null>(null);
  const [resolvedInitial, setResolvedInitial] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [awaitingGesture, setAwaitingGesture] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [masterVolume, setMasterVolume] = useState(0.36); // Soft concert-hall ambience
  const [muted, setMuted] = useState(false);
  const [includeVoices, setIncludeVoices] = useState(true);

  // Admin Track Picker & Quick-Start state
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [pickerTracks, setPickerTracks] = useState<PickerTrackItem[]>([]);
  const [pinWithVoices, setPinWithVoices] = useState(true);
  const [auditioningId, setAuditioningId] = useState<string | null>(null);
  const [auditionLoadingId, setAuditionLoadingId] = useState<string | null>(null);
  const [pinningId, setPinningId] = useState<string | null>(null);
  const [publishingQuickStart, setPublishingQuickStart] = useState(false);
  const [quickStartProgress, setQuickStartProgress] = useState<string | null>(
    null
  );
  const [publishNotice, setPublishNotice] = useState<string | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);

  const orchRef = useRef<HTMLAudioElement | null>(null);
  const voiceRef = useRef<HTMLAudioElement | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const voiceTimerRef = useRef<number | null>(null);
  const fadeRafRef = useRef<number | null>(null);
  const fadeFactorRef = useRef(1);
  const userPausedRef = useRef(false);
  const autoplayStartedRef = useRef(false);

  const applyVolumes = useCallback(
    (vol: number, isMuted: boolean, withVoices: boolean, fade: number) => {
      const effectiveMaster = isMuted ? 0 : Math.max(0, Math.min(1, vol)) * fade;
      if (orchRef.current) {
        const orchRatio = withVoices && audioData?.voicesSrc ? 0.62 : 0.88;
        orchRef.current.volume = Math.max(
          0,
          Math.min(1, effectiveMaster * orchRatio)
        );
      }
      if (voiceRef.current) {
        const voiceRatio = withVoices ? 0.84 : 0;
        voiceRef.current.volume = Math.max(
          0,
          Math.min(1, effectiveMaster * voiceRatio)
        );
      }
    },
    [audioData?.voicesSrc]
  );

  useEffect(() => {
    applyVolumes(masterVolume, muted, includeVoices, fadeFactorRef.current);
  }, [masterVolume, muted, includeVoices, applyVolumes]);

  // Discover explicitly published Hero Audio from Firestore first, then /api/hero-audio.
  // Never auto-publish or guess from browser cache!
  useEffect(() => {
    let cancelled = false;

    async function resolveAudio() {
      try {
        const cloudHero = await loadPublicHeroAudioFromFirestore();
        if (
          !cancelled &&
          cloudHero &&
          isSafeAudioSrc(cloudHero.orchestraSrc)
        ) {
          setAudioData({
            source: "firestore",
            orchestraSrc: cloudHero.orchestraSrc,
            voicesSrc: isSafeAudioSrc(cloudHero.voicesSrc)
              ? cloudHero.voicesSrc
              : null,
            voiceOffsetSec:
              typeof cloudHero.voiceOffsetSec === "number"
                ? cloudHero.voiceOffsetSec
                : 0.5,
            label: cloudHero.label,
            subtitle: cloudHero.subtitle,
            playKey: cloudHero.playKey,
            sceneId: cloudHero.sceneId,
          });
          setResolvedInitial(true);
          return;
        }
      } catch {
        // Proceed to static hero asset fallback
      }

      try {
        const res = await fetch("/api/hero-audio", { cache: "no-store" });
        if (res.ok) {
          const json = (await res.json()) as {
            published?: boolean;
            orchestraUrl?: string | null;
            voicesUrl?: string | null;
            label?: string | null;
            subtitle?: string | null;
            voiceOffsetSec?: number;
          };
          if (
            !cancelled &&
            json.published &&
            isSafeAudioSrc(json.orchestraUrl)
          ) {
            setAudioData({
              source: "published",
              orchestraSrc: json.orchestraUrl,
              voicesSrc: isSafeAudioSrc(json.voicesUrl) ? json.voicesUrl : null,
              voiceOffsetSec:
                typeof json.voiceOffsetSec === "number"
                  ? json.voiceOffsetSec
                  : 0.5,
              label:
                json.label ||
                "Hamlet · Act III, Scene 3: The Chapel & The Suspended Blade",
              subtitle:
                json.subtitle || "Dutch · Lyria 3 Pro Orchestra & Cast Voices",
            });
            setResolvedInitial(true);
            return;
          }
        }
      } catch {
        // No published static hero file yet
      }

      if (!cancelled) {
        setResolvedInitial(true);
      }
    }

    void resolveAudio();
    return () => {
      cancelled = true;
    };
  }, []);

  const clearTimers = useCallback(() => {
    if (voiceTimerRef.current !== null) {
      window.clearTimeout(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
    if (fadeRafRef.current !== null) {
      window.cancelAnimationFrame(fadeRafRef.current);
      fadeRafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current = null;
      }
    };
  }, [clearTimers]);

  const startGentleFadeIn = useCallback(() => {
    if (fadeRafRef.current !== null) {
      window.cancelAnimationFrame(fadeRafRef.current);
    }
    const startMs = performance.now();
    const fadeDurationMs = 1200;
    fadeFactorRef.current = 0;
    applyVolumes(masterVolume, muted, includeVoices, 0);

    const step = (now: number) => {
      const progress = Math.min(1, (now - startMs) / fadeDurationMs);
      const eased = 1 - Math.pow(1 - progress, 2);
      fadeFactorRef.current = eased;
      applyVolumes(masterVolume, muted, includeVoices, eased);
      if (progress < 1) {
        fadeRafRef.current = window.requestAnimationFrame(step);
      } else {
        fadeRafRef.current = null;
      }
    };
    fadeRafRef.current = window.requestAnimationFrame(step);
  }, [applyVolumes, includeVoices, masterVolume, muted]);

  const syncVoiceToOrchTime = useCallback(
    (orchSec: number, shouldPlay: boolean) => {
      if (voiceTimerRef.current !== null) {
        window.clearTimeout(voiceTimerRef.current);
        voiceTimerRef.current = null;
      }
      const vEl = voiceRef.current;
      if (!vEl || !audioData?.voicesSrc) return;

      const offset = audioData.voiceOffsetSec;
      if (!shouldPlay || !includeVoices) {
        vEl.pause();
        return;
      }

      const desiredVoiceTime = orchSec - offset;
      if (desiredVoiceTime >= 0) {
        if (
          !Number.isFinite(vEl.duration) ||
          desiredVoiceTime < vEl.duration - 0.05
        ) {
          vEl.currentTime = desiredVoiceTime;
          void vEl.play().catch(() => {});
        } else {
          vEl.pause();
        }
      } else {
        vEl.pause();
        vEl.currentTime = 0;
        const delayMs = Math.max(0, Math.round(-desiredVoiceTime * 1000));
        voiceTimerRef.current = window.setTimeout(() => {
          voiceTimerRef.current = null;
          if (orchRef.current && !orchRef.current.paused && voiceRef.current) {
            voiceRef.current.currentTime = 0;
            void voiceRef.current.play().catch(() => {});
          }
        }, delayMs);
      }
    },
    [audioData, includeVoices]
  );

  const startPlayback = useCallback(async (): Promise<boolean> => {
    const oEl = orchRef.current;
    if (!oEl || !audioData) return false;

    try {
      if (
        oEl.ended ||
        (oEl.duration > 0 && oEl.currentTime >= oEl.duration - 0.15)
      ) {
        oEl.currentTime = 0;
      }
      startGentleFadeIn();
      await oEl.play();
      setIsPlaying(true);
      setAwaitingGesture(false);
      syncVoiceToOrchTime(oEl.currentTime, true);
      return true;
    } catch {
      clearTimers();
      setIsPlaying(false);
      return false;
    }
  }, [audioData, clearTimers, startGentleFadeIn, syncVoiceToOrchTime]);

  // Auto-play gently on every load (and seamlessly unlock on first click/key if browser autoplay policy defers it)
  useEffect(() => {
    if (!audioData || userPausedRef.current || autoplayStartedRef.current) {
      return;
    }

    let cancelled = false;
    let gestureAttached = false;

    const detachGestureListeners = () => {
      if (!gestureAttached) return;
      gestureAttached = false;
      window.removeEventListener("pointerdown", handleFirstGesture);
      window.removeEventListener("keydown", handleFirstGesture);
      window.removeEventListener("touchstart", handleFirstGesture);
    };

    const handleFirstGesture = () => {
      detachGestureListeners();
      if (cancelled || userPausedRef.current) return;
      void startPlayback();
    };

    const attemptAutoplay = async () => {
      autoplayStartedRef.current = true;
      const started = await startPlayback();
      if (!started && !cancelled && !userPausedRef.current) {
        setAwaitingGesture(true);
        gestureAttached = true;
        window.addEventListener("pointerdown", handleFirstGesture, {
          passive: true,
        });
        window.addEventListener("keydown", handleFirstGesture, {
          passive: true,
        });
        window.addEventListener("touchstart", handleFirstGesture, {
          passive: true,
        });
      }
    };

    const timer = window.setTimeout(() => {
      if (!cancelled) {
        void attemptAutoplay();
      }
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      detachGestureListeners();
    };
  }, [audioData, startPlayback]);

  const stopPreviewAudio = useCallback(() => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current.src = "";
      previewAudioRef.current = null;
    }
    setAuditioningId(null);
  }, []);

  const loadAdminTrackList = useCallback(async () => {
    if (!isAdmin || !userUid) return;
    setPickerLoading(true);
    setPublishError(null);
    try {
      const [cachedCandidates, cloudMetas] = await Promise.all([
        listAllCachedAudioCandidates().catch(() => []),
        listUserRenderedAudioMeta(userUid).catch(() => []),
      ]);

      const items: PickerTrackItem[] = [];
      const seenKeys = new Set<string>();

      for (const c of cachedCandidates) {
        const titles = resolveHumanTrackTitles(c.playKey, c.sceneKey);
        const dedupeKey = `cache::${c.id}`;
        seenKeys.add(`${c.playKey.toLowerCase()}::${c.sceneKey.toLowerCase()}`);
        items.push({
          id: dedupeKey,
          origin: "cache",
          playKey: c.playKey,
          sceneKey: c.sceneKey,
          playTitle: titles.playTitle,
          sceneTitle: titles.sceneTitle,
          model: c.model,
          language: c.language,
          byteLength: c.byteLength,
          updatedAtMs: c.updatedAt,
          isDefaultPresetPlay: c.isDefaultPresetPlay,
          isChapelScene: titles.isChapelScene,
          isCurrentHero:
            Boolean(audioData?.sceneId) &&
            audioData?.sceneId === c.sceneKey &&
            audioData?.playKey === c.playKey,
          hasPairedVoice: Boolean(c.voice?.audioDataUrl),
          cacheCandidate: c,
        });
      }

      const cloudMusic = cloudMetas.filter((m) => m.kind === "music");
      const cloudVoices = cloudMetas.filter((m) => m.kind === "voice");

      for (const m of cloudMusic) {
        const pairKey = `${m.playKey.toLowerCase()}::${m.sceneId.toLowerCase()}`;
        const titles = resolveHumanTrackTitles(
          m.playKey,
          m.sceneId,
          m.title,
          m.sceneTitle
        );
        const pairedVoice =
          cloudVoices.find(
            (v) => v.playKey === m.playKey && v.sceneId === m.sceneId
          ) ?? cloudVoices.find((v) => v.sceneId === m.sceneId);
        const updatedMs = m.updatedAtIso
          ? Date.parse(m.updatedAtIso) || 0
          : 0;

        // Include cloud tracks even if a cached track exists for same key when sizes differ,
        // so the admin can audition EVERY distinct recording!
        const duplicateExact =
          seenKeys.has(pairKey) &&
          items.some(
            (i) =>
              i.playKey.toLowerCase() === m.playKey.toLowerCase() &&
              i.sceneKey.toLowerCase() === m.sceneId.toLowerCase() &&
              Math.abs(i.byteLength - m.byteLength) < 2048
          );
        if (duplicateExact) continue;

        items.push({
          id: `cloud::${m.id}`,
          origin: "cloud",
          playKey: m.playKey,
          sceneKey: m.sceneId,
          playTitle: titles.playTitle,
          sceneTitle: titles.sceneTitle,
          model: m.model || "lyria-3-pro-preview",
          language: m.language || "",
          byteLength: m.byteLength,
          updatedAtMs: updatedMs,
          isDefaultPresetPlay: isDefaultPresetKeyOrScene(m.playKey, m.sceneId),
          isChapelScene: titles.isChapelScene,
          isCurrentHero: m.isPublicHero,
          hasPairedVoice: Boolean(pairedVoice),
          cloudMusicMeta: m,
          cloudVoiceMeta: pairedVoice,
        });
      }

      // Sort Chapel scenes first, then newest-first so Act III, Scene 3 is right at the top
      items.sort((a, b) => {
        if (a.isChapelScene !== b.isChapelScene) {
          return a.isChapelScene ? -1 : 1;
        }
        return b.updatedAtMs - a.updatedAtMs;
      });

      setPickerTracks(items);
    } catch (err) {
      setPublishError(
        err instanceof Error
          ? err.message
          : "Could not list cached or cloud recordings."
      );
    } finally {
      setPickerLoading(false);
    }
  }, [audioData, isAdmin, userUid]);

  const handleTogglePicker = () => {
    const nextOpen = !pickerOpen;
    setPickerOpen(nextOpen);
    if (nextOpen) {
      void loadAdminTrackList();
    } else {
      stopPreviewAudio();
    }
  };

  const handleAuditionCandidate = async (item: PickerTrackItem) => {
    if (auditioningId === item.id) {
      stopPreviewAudio();
      return;
    }

    stopPreviewAudio();
    // Pause main hero while auditioning so tracks never play on top of each other
    if (isPlaying && orchRef.current) {
      userPausedRef.current = true;
      clearTimers();
      orchRef.current.pause();
      voiceRef.current?.pause();
      setIsPlaying(false);
    }

    setAuditionLoadingId(item.id);
    setPublishError(null);
    try {
      let src: string | null = null;
      if (item.origin === "cache" && item.cacheCandidate?.music?.audioDataUrl) {
        src = item.cacheCandidate.music.audioDataUrl;
      } else if (item.origin === "cloud" && item.cloudMusicMeta && userUid) {
        src = await loadRenderedAudioDataUrlById(
          item.cloudMusicMeta.id,
          item.cloudMusicMeta.chunkCount,
          item.cloudMusicMeta.mimeType,
          userUid
        );
      }

      if (!src || !isSafeAudioSrc(src)) {
        throw new Error("Could not load audio data for audition.");
      }

      const audio = new Audio(src);
      audio.volume = Math.max(0.25, masterVolume);
      audio.onended = () => {
        setAuditioningId(null);
        previewAudioRef.current = null;
      };
      previewAudioRef.current = audio;
      await audio.play();
      setAuditioningId(item.id);
    } catch (err) {
      setPublishError(
        err instanceof Error ? err.message : "Could not audition track."
      );
    } finally {
      setAuditionLoadingId(null);
    }
  };

  const handlePinCandidateAsHero = async (item: PickerTrackItem) => {
    if (!isAdmin || !userUid) return;
    stopPreviewAudio();
    setPinningId(item.id);
    setPublishError(null);
    setPublishNotice(null);

    try {
      let musicDataUrl: string | null = null;
      let musicMimeType = "audio/mpeg";
      let voiceDataUrl: string | null = null;

      if (item.origin === "cache" && item.cacheCandidate) {
        musicDataUrl = item.cacheCandidate.music.audioDataUrl;
        musicMimeType = item.cacheCandidate.music.mimeType || "audio/mpeg";
        if (pinWithVoices && item.cacheCandidate.voice?.audioDataUrl) {
          voiceDataUrl = item.cacheCandidate.voice.audioDataUrl;
        }
      } else if (item.origin === "cloud" && item.cloudMusicMeta) {
        musicDataUrl = await loadRenderedAudioDataUrlById(
          item.cloudMusicMeta.id,
          item.cloudMusicMeta.chunkCount,
          item.cloudMusicMeta.mimeType,
          userUid
        );
        musicMimeType = item.cloudMusicMeta.mimeType || "audio/mpeg";
        if (pinWithVoices && item.cloudVoiceMeta) {
          voiceDataUrl = await loadRenderedAudioDataUrlById(
            item.cloudVoiceMeta.id,
            item.cloudVoiceMeta.chunkCount,
            item.cloudVoiceMeta.mimeType,
            userUid
          );
        }
      }

      if (!musicDataUrl || !isSafeAudioSrc(musicDataUrl)) {
        throw new Error("Selected track has no playable audio payload.");
      }

      const langCode = item.language || "nl";
      const langLabel = formatLanguageLabel(langCode);
      const label = `${item.playTitle} · ${item.sceneTitle}`;
      const subtitle = `${langLabel ? `${langLabel} · ` : ""}Lyria 3 Pro Orchestra${
        voiceDataUrl ? " & Cast Voices" : ""
      }`;

      // 1. Save permanently to Firestore profile as the single active public Front Page Hero
      await publishHeroAudioToFirestoreProfile({
        ownerId: userUid,
        playKey: item.playKey,
        sceneId: item.sceneKey,
        title: item.playTitle,
        sceneTitle: item.sceneTitle,
        musicDataUrl,
        musicMimeType,
        model: item.model,
        language: langCode,
        voiceDataUrl,
        voiceOffsetSec: 0.5,
        isSharedQuickStart: item.isDefaultPresetPlay,
      });

      // 2. Mirror to /api/hero-audio (deletes stale files & returns cache-busted URLs)
      try {
        const idToken = await auth.currentUser?.getIdToken();
        if (idToken) {
          const orchBlob = await (await fetch(musicDataUrl)).blob();
          const formData = new FormData();
          formData.append(
            "orchestra",
            orchBlob,
            orchBlob.type.includes("wav") ? "orchestra.wav" : "orchestra.mp3"
          );
          if (voiceDataUrl) {
            const voiceBlob = await (await fetch(voiceDataUrl)).blob();
            formData.append(
              "voices",
              voiceBlob,
              voiceBlob.type.includes("mpeg") || voiceBlob.type.includes("mp3")
                ? "voices.mp3"
                : "voices.wav"
            );
          }
          formData.append("voiceOffsetSec", "0.5");
          formData.append("label", label);
          formData.append("subtitle", subtitle);

          await fetch("/api/hero-audio", {
            method: "POST",
            headers: { Authorization: `Bearer ${idToken}` },
            body: formData,
          });
        }
      } catch {
        // Firestore persistence already succeeded
      }

      // Immediately switch the live hero player to THIS exact track and start playing
      userPausedRef.current = false;
      autoplayStartedRef.current = false;
      setCurrentTime(0);
      setDuration(0);
      setAudioData({
        source: "firestore",
        orchestraSrc: musicDataUrl,
        voicesSrc: voiceDataUrl,
        voiceOffsetSec: 0.5,
        label,
        subtitle,
        playKey: item.playKey,
        sceneId: item.sceneKey,
      });
      setPickerTracks((prev) =>
        prev.map((t) => ({ ...t, isCurrentHero: t.id === item.id }))
      );
      setPublishNotice(
        `Front Page Hero locked to "${item.sceneTitle}" — now plays on every load.`
      );
    } catch (err) {
      setPublishError(
        err instanceof Error ? err.message : "Could not set Front Page Hero."
      );
    } finally {
      setPinningId(null);
    }
  };

  const handlePublishQuickStartDefaults = async () => {
    if (!isAdmin || !userUid) return;
    setPublishingQuickStart(true);
    setPublishError(null);
    setPublishNotice(null);
    setQuickStartProgress("Scanning cached default plays…");
    try {
      const res = await publishAllCachedDefaultsToQuickStart(userUid, (msg) =>
        setQuickStartProgress(msg)
      );
      setQuickStartProgress(null);
      const total =
        res.musicPublished + res.voicePublished + res.scoresPublished;
      setPublishNotice(
        total > 0
          ? `Shared Quick-Start updated for all user profiles: ${res.musicPublished} MP3(s), ${res.voicePublished} cast voice track(s), and ${res.scoresPublished} composed score(s). User-generated tracks stay private.`
          : "No cached default-play MP3s or scores were found in this browser yet."
      );
      void loadAdminTrackList();
    } catch (err) {
      setQuickStartProgress(null);
      setPublishError(
        err instanceof Error
          ? err.message
          : "Could not publish Quick-Start default recordings."
      );
    } finally {
      setPublishingQuickStart(false);
    }
  };

  const handleTogglePlay = async () => {
    const oEl = orchRef.current;
    if (!oEl || !audioData) return;

    if (isPlaying) {
      userPausedRef.current = true;
      clearTimers();
      oEl.pause();
      voiceRef.current?.pause();
      setIsPlaying(false);
      setAwaitingGesture(false);
      return;
    }

    stopPreviewAudio();
    userPausedRef.current = false;
    await startPlayback();
  };

  const handleToggleVoices = () => {
    const next = !includeVoices;
    setIncludeVoices(next);
    if (isPlaying && orchRef.current) {
      if (!next) {
        if (voiceTimerRef.current !== null) {
          window.clearTimeout(voiceTimerRef.current);
          voiceTimerRef.current = null;
        }
        voiceRef.current?.pause();
      } else {
        const offset = audioData?.voiceOffsetSec ?? 0.5;
        const desired = orchRef.current.currentTime - offset;
        const vEl = voiceRef.current;
        if (
          vEl &&
          desired >= 0 &&
          (!Number.isFinite(vEl.duration) || desired < vEl.duration - 0.05)
        ) {
          vEl.currentTime = desired;
          void vEl.play().catch(() => {});
        }
      }
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const oEl = orchRef.current;
    if (!oEl || duration <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const targetSec = ratio * duration;
    oEl.currentTime = targetSec;
    setCurrentTime(targetSec);
    if (isPlaying) {
      syncVoiceToOrchTime(targetSec, true);
    }
  };

  // Hide completely for non-admin visitors if no hero track has been explicitly published yet
  if (!audioData && (!resolvedInitial || !isAdmin || !userUid)) {
    return null;
  }

  const progressPct =
    duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      data-testid="hero-ambient-audio"
      className="relative mt-6 max-w-2xl overflow-hidden border border-white/15 bg-black/50 backdrop-blur-md"
    >
      {/* Hidden synchronized audio elements */}
      {audioData && (
        <audio
          ref={orchRef}
          src={audioData.orchestraSrc}
          preload="auto"
          onLoadedMetadata={(e) => {
            setDuration(e.currentTarget.duration || 0);
            applyVolumes(
              masterVolume,
              muted,
              includeVoices,
              fadeFactorRef.current
            );
          }}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onEnded={() => {
            clearTimers();
            voiceRef.current?.pause();
            setIsPlaying(false);
          }}
          onPause={() => {
            if (orchRef.current?.paused) {
              setIsPlaying(false);
            }
          }}
        />
      )}
      {audioData?.voicesSrc && (
        <audio
          ref={voiceRef}
          src={audioData.voicesSrc}
          preload="auto"
          onLoadedMetadata={() => {
            applyVolumes(
              masterVolume,
              muted,
              includeVoices,
              fadeFactorRef.current
            );
          }}
        />
      )}

      {/* Primary Hero Audio Bar */}
      {audioData ? (
        <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              data-testid="hero-audio-toggle"
              onClick={() => void handleTogglePlay()}
              aria-label={
                isPlaying
                  ? "Pause hero chamber ambience"
                  : "Listen to hero chamber ambience"
              }
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-white/25 bg-[#f8f7f4]/10 text-[#f8f7f4] transition-colors hover:border-white hover:bg-[#f8f7f4] hover:text-[#0a0b0d]"
            >
              {isPlaying ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="ml-0.5 h-3.5 w-3.5" />
              )}
            </button>

            <div className="min-w-0">
              <div className="truncate text-xs font-medium tracking-wide text-[#f8f7f4]">
                {audioData.label}
              </div>
              <div className="font-mono-tabular mt-0.5 flex items-center gap-2 text-[11px] text-white/60">
                <span className="truncate">
                  {awaitingGesture && !isPlaying
                    ? "Click anywhere to begin sound · " + audioData.subtitle
                    : audioData.subtitle}
                </span>
                {duration > 0 && (
                  <span className="shrink-0 text-white/45">
                    · {formatClock(currentTime)} / {formatClock(duration)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {audioData.voicesSrc && (
              <button
                type="button"
                onClick={handleToggleVoices}
                title={
                  includeVoices
                    ? "Switch to Orchestra only"
                    : "Include dramatic cast voices"
                }
                className={`inline-flex h-7 items-center gap-1 whitespace-nowrap border px-2 text-[11px] font-medium transition-colors ${
                  includeVoices
                    ? "border-white/35 bg-white/12 text-[#f8f7f4]"
                    : "border-white/15 bg-transparent text-white/50 hover:border-white/30 hover:text-white/80"
                }`}
              >
                <Mic2 className="h-3 w-3" />
                <span>{includeVoices ? "Voices On" : "Orch Only"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? "Unmute hero audio" : "Mute hero audio"}
              className="inline-flex h-7 w-7 items-center justify-center text-white/70 transition-colors hover:text-white"
            >
              {muted || masterVolume === 0 ? (
                <VolumeX className="h-3.5 w-3.5" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
            </button>

            <input
              type="range"
              aria-label="Hero ambience volume"
              min={0}
              max={1}
              step={0.02}
              value={muted ? 0 : masterVolume}
              onChange={(e) => {
                const next = Number(e.target.value);
                setMasterVolume(next);
                if (next > 0 && muted) setMuted(false);
              }}
              className="hidden h-1 w-16 cursor-pointer accent-[#f8f7f4] sm:block"
            />

            {isAdmin && userUid && (
              <button
                type="button"
                data-testid="hero-admin-picker-toggle"
                onClick={handleTogglePicker}
                className="inline-flex h-7 items-center gap-1 whitespace-nowrap border border-white/25 bg-white/10 px-2 text-[11px] font-medium text-[#f8f7f4] transition-colors hover:border-white hover:bg-white hover:text-[#0a0b0d]"
              >
                <SlidersHorizontal className="h-3 w-3" />
                <span>Change Track</span>
                {pickerOpen ? (
                  <ChevronUp className="h-3 w-3" />
                ) : (
                  <ChevronDown className="h-3 w-3" />
                )}
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Admin-only clean prompt when no Front Page Hero track has been pinned yet */
        <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5">
          <div className="min-w-0">
            <div className="text-xs font-medium tracking-wide text-[#f8f7f4]">
              Front Page Hero Audio — Select Exact Recording
            </div>
            <div className="mt-0.5 text-[11px] text-white/60">
              Audition your cached &amp; cloud tracks and pick the exact Act III,
              Scene 3 recording.
            </div>
          </div>
          <button
            type="button"
            data-testid="hero-admin-picker-toggle"
            onClick={handleTogglePicker}
            className="inline-flex h-7 items-center gap-1.5 whitespace-nowrap border border-white/35 bg-white/12 px-2.5 text-[11px] font-medium text-[#f8f7f4] transition-colors hover:border-white hover:bg-white hover:text-[#0a0b0d]"
          >
            <SlidersHorizontal className="h-3 w-3" />
            <span>{pickerOpen ? "Close Picker" : "Choose Hero Track"}</span>
          </button>
        </div>
      )}

      {/* Admin Track Picker & Quick-Start Defaults Drawer */}
      {isAdmin && userUid && pickerOpen && (
        <div
          data-testid="hero-admin-picker-panel"
          className="border-t border-white/15 bg-black/75 px-3.5 py-3 text-xs text-white/85"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.14em] text-white/60">
                Audition &amp; Pin Exact Front Page Track
              </span>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-white/75">
                <input
                  type="checkbox"
                  checked={pinWithVoices}
                  onChange={(e) => setPinWithVoices(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#f8f7f4]"
                />
                <span>Include Paired Cast Voices</span>
              </label>
            </div>

            <button
              type="button"
              data-testid="hero-publish-quickstart-btn"
              disabled={publishingQuickStart}
              onClick={() => void handlePublishQuickStartDefaults()}
              className="inline-flex items-center gap-1.5 whitespace-nowrap border border-white/30 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-[#f8f7f4] transition-colors hover:border-white hover:bg-white hover:text-[#0a0b0d] disabled:opacity-50"
            >
              {publishingQuickStart ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Sparkles className="h-3 w-3" />
              )}
              <span>
                {publishingQuickStart
                  ? quickStartProgress || "Sharing Defaults…"
                  : "Share Cached Defaults to All Profiles"}
              </span>
            </button>
          </div>

          {pickerLoading ? (
            <div className="flex items-center gap-2 py-4 text-[11px] text-white/60">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Loading browser cache &amp; cloud profile recordings…</span>
            </div>
          ) : pickerTracks.length === 0 ? (
            <div className="border border-white/10 bg-white/5 px-3 py-3 text-[11px] text-white/65">
              No cached or cloud-saved orchestral MP3 tracks found yet. Open{" "}
              <span className="text-white">Wizard Step 4</span> on your rendered
              scene and click{" "}
              <span className="text-white">Set as Front Page Hero</span>.
            </div>
          ) : (
            <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
              {pickerTracks.map((item) => {
                const isAuditioning = auditioningId === item.id;
                const isLoadingAudition = auditionLoadingId === item.id;
                const isPinning = pinningId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`flex flex-wrap items-center justify-between gap-2 border px-2.5 py-2 ${
                      item.isCurrentHero
                        ? "border-white/45 bg-white/12"
                        : item.isChapelScene
                        ? "border-white/25 bg-white/7"
                        : "border-white/10 bg-white/[0.03]"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-[11px] font-semibold text-[#f8f7f4]">
                          {item.playTitle} · {item.sceneTitle}
                        </span>
                        {item.isCurrentHero && (
                          <span className="shrink-0 border border-white/40 px-1 py-0.5 font-mono-tabular text-[9px] uppercase tracking-wider text-white">
                            Active Hero
                          </span>
                        )}
                      </div>
                      <div className="font-mono-tabular mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-white/55">
                        <span>{item.sceneKey}</span>
                        <span>· {item.model}</span>
                        {item.byteLength > 0 && (
                          <span>· {formatBytesShort(item.byteLength)}</span>
                        )}
                        {item.hasPairedVoice && <span>· + Cast Voices</span>}
                        <span>
                          · {item.origin === "cache" ? "Browser Cache" : "Cloud Profile"}
                        </span>
                        {item.updatedAtMs > 0 && (
                          <span>· {formatShortDate(item.updatedAtMs)}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isLoadingAudition}
                        onClick={() => void handleAuditionCandidate(item)}
                        className="inline-flex h-7 items-center gap-1 whitespace-nowrap border border-white/25 bg-black/40 px-2 text-[11px] font-medium text-white/85 transition-colors hover:border-white hover:text-white disabled:opacity-50"
                      >
                        {isLoadingAudition ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : isAuditioning ? (
                          <Square className="h-3 w-3" />
                        ) : (
                          <Play className="h-3 w-3" />
                        )}
                        <span>{isAuditioning ? "Stop" : "Audition"}</span>
                      </button>

                      <button
                        type="button"
                        disabled={Boolean(pinningId)}
                        onClick={() => void handlePinCandidateAsHero(item)}
                        className="inline-flex h-7 items-center gap-1 whitespace-nowrap border border-white/40 bg-[#f8f7f4] px-2.5 text-[11px] font-semibold text-[#0a0b0d] transition-opacity hover:opacity-90 disabled:opacity-50"
                      >
                        {isPinning ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <UploadCloud className="h-3 w-3" />
                        )}
                        <span>
                          {isPinning ? "Pinning…" : "Set as Hero"}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {publishNotice && (
        <div className="flex items-center gap-1.5 border-t border-white/10 bg-black/45 px-3.5 py-1.5 text-[11px] text-[#d4e8dc]">
          <Check className="h-3 w-3 shrink-0" />
          <span>{publishNotice}</span>
        </div>
      )}

      {publishError && (
        <div
          role="alert"
          className="border-t border-red-400/25 bg-red-950/50 px-3.5 py-1.5 text-[11px] text-red-200"
        >
          {publishError}
        </div>
      )}

      {/* Interactive 1px Hairline Progress Bar */}
      {audioData && (
        <div
          role="slider"
          aria-label="Hero excerpt playback progress"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(currentTime)}
          tabIndex={0}
          onClick={handleSeek}
          onKeyDown={(e) => {
            const oEl = orchRef.current;
            if (!oEl || duration <= 0) return;
            if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
              e.preventDefault();
              const delta = e.key === "ArrowRight" ? 3 : -3;
              const targetSec = Math.max(
                0,
                Math.min(duration, oEl.currentTime + delta)
              );
              oEl.currentTime = targetSec;
              setCurrentTime(targetSec);
              if (isPlaying) syncVoiceToOrchTime(targetSec, true);
            }
          }}
          className="h-1 w-full cursor-pointer bg-white/10"
        >
          <div
            className="h-full bg-[#f8f7f4]/80 transition-[width] duration-150"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}
    </div>
  );
}
