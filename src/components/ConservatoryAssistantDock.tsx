"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  AudioLines,
  Check,
  FileText,
  Image as ImageIcon,
  Loader2,
  Mail,
  MessageSquare,
  Mic,
  MicOff,
  Paperclip,
  Send,
  SlidersHorizontal,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useAuth, useStudio, useUiTheme } from "@/context/AppProviders";
import {
  APP_VERSION,
  SUPPORT_EMAIL,
  buildSupportMailtoHref,
} from "@/lib/app-meta";
import {
  ASSISTANT_VOICES,
  type AssistantAction,
  type AssistantAttachmentInput,
  type AssistantChatResponse,
  type AssistantContextSnapshot,
  type AssistantVoiceName,
} from "@/lib/assistant-types";
import {
  KEY_ROOTS,
  ORCHESTRATION_STYLES,
  PERFORMANCE_LANGUAGES,
  TIME_SIGNATURES,
  type EngravingTier,
  type PerformanceLanguageId,
} from "@/lib/psychometric-calculus";
import { getAuthRequestHeaders, parseJsonSafely } from "@/lib/safe-fetch";
import {
  OPEN_GUIDE_EVENT,
  type OpenGuideEventDetail,
} from "@/lib/help-tips-registry";
import { HelpTip } from "@/components/HelpTip";

type InteractionMode = "text" | "ptt" | "voice_loop";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  spokenSummary?: string;
  attachments?: Array<{ name: string; mimeType: string }>;
  actions?: AssistantAction[];
  appliedActionKeys?: string[];
  viaVoice?: boolean;
}

const MAX_ATTACHMENT_BYTES = 6 * 1024 * 1024;
const MAX_ATTACHMENTS = 4;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function getRouteLabel(pathname: string): string {
  if (pathname === "/") return "Home";
  if (pathname.startsWith("/studio")) return "Studio";
  if (pathname.startsWith("/mpn-conductor")) return "4-Step Wizard";
  if (pathname.startsWith("/scripts")) return "Scripts";
  if (pathname.startsWith("/voice-lab")) return "Voice Lab";
  if (pathname.startsWith("/vault")) return "File Vault";
  if (pathname.startsWith("/pricing")) return "Plans";
  if (pathname.startsWith("/wiki")) return "Theory Wiki";
  if (pathname.startsWith("/mpn-reference")) return "Reference";
  if (pathname.startsWith("/admin")) return "Admin";
  return "Conservatory";
}

function pickSupportedRecorderMime(): string {
  if (typeof MediaRecorder === "undefined") return "audio/webm";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return "audio/webm";
}

export function ConservatoryAssistantDock() {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const { user, membership, isAdmin } = useAuth();
  const studio = useStudio();
  const { uiTheme, setUiTheme } = useUiTheme();

  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<InteractionMode>("text");
  const [voice, setVoice] = useState<AssistantVoiceName>("Kore");
  const [autoSpeak, setAutoSpeak] = useState(true);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [attachments, setAttachments] = useState<AssistantAttachmentInput[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Push-to-talk & Full Voice Loop state
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [voiceLoopActive, setVoiceLoopActive] = useState(false);
  const [voicePhase, setVoicePhase] = useState<
    "idle" | "listening" | "heard_speech" | "thinking" | "speaking"
  >("idle");
  const [micLevel, setMicLevel] = useState(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  // MediaRecorder / VAD refs
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const vadRafRef = useRef<number | null>(null);
  const voiceLoopActiveRef = useRef(false);
  const isBusyRef = useRef(false);

  useEffect(() => {
    voiceLoopActiveRef.current = voiceLoopActive;
  }, [voiceLoopActive]);

  useEffect(() => {
    isBusyRef.current = isSending || isTranscribing;
  }, [isSending, isTranscribing]);

  // Auto-scroll conversation
  useEffect(() => {
    if (!isOpen) return;
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isSending, isTranscribing, isOpen]);

  const stopAudioPlayback = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
      audioElRef.current = null;
    }
    setIsSpeaking(false);
    setSpeakingMsgId(null);
  }, []);

  const cleanupRecorderResources = useCallback(() => {
    if (vadRafRef.current !== null) {
      cancelAnimationFrame(vadRafRef.current);
      vadRafRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore stop race
      }
    }
    mediaRecorderRef.current = null;
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setIsRecording(false);
    setMicLevel(0);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      voiceLoopActiveRef.current = false;
      stopAudioPlayback();
      cleanupRecorderResources();
    };
  }, [stopAudioPlayback, cleanupRecorderResources]);

  // Close drawer cleanly on Escape when not in active voice loop
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !voiceLoopActiveRef.current) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen]);

  const buildContextSnapshot = useCallback((): AssistantContextSnapshot => {
    const visibleSections: string[] = [];
    if (typeof document !== "undefined") {
      const headings = document.querySelectorAll("main h1, main h2, main h3");
      headings.forEach((h) => {
        const txt = h.textContent?.trim();
        if (txt && visibleSections.length < 12 && !visibleSections.includes(txt)) {
          visibleSections.push(txt.slice(0, 80));
        }
      });
    }

    const styleDef = ORCHESTRATION_STYLES.find((s) => s.id === studio.styleId);
    const remainingCredits = membership
      ? Math.max(
          0,
          membership.monthlyCreditLimit +
            membership.bonusCredits -
            membership.creditsUsedThisMonth
        )
      : null;

    return {
      pathname,
      pageTitle:
        typeof document !== "undefined" ? document.title : getRouteLabel(pathname),
      visibleSections,
      uiTheme,
      appVersion: APP_VERSION,
      user: {
        signedIn: Boolean(user),
        displayName: user?.displayName ?? null,
        email: user?.email ?? null,
        planTier: membership?.tier ?? (isAdmin ? "admin" : null),
        isAdmin,
        remainingCredits,
      },
      studio: {
        title: studio.title,
        author: studio.author,
        activeSceneTitle: studio.activeScene?.title ?? null,
        activeSceneIndex: studio.activeSceneIndex,
        sceneCount: studio.scenes.length,
        styleId: studio.styleId,
        styleName: styleDef?.name ?? studio.styleId,
        keyRoot: studio.keyRoot,
        timeSignature: studio.timeSignature,
        barCount: studio.barCount,
        performanceLanguage: studio.performanceLanguage,
        calculusAuthority: studio.calculusAuthority,
        engravingTier: studio.engravingTier,
        actors: studio.actors.slice(0, 8).map((a) => ({
          name: a.name,
          instrumentId: a.instrumentId,
          voiceName: a.voiceName ?? "Default",
        })),
        psychometrics: {
          trauma: studio.psychometrics.trauma,
          entropy: studio.psychometrics.entropy,
          stability: studio.psychometrics.stability,
          rsi: studio.psychometrics.rsi,
        },
        hasMusicAudio:
          Boolean(studio.renderedAudio) ||
          Object.keys(studio.renderedSuite ?? {}).length > 0,
        hasVoiceAudio:
          Boolean(studio.voiceAudition) ||
          Object.keys(studio.renderedVoiceSuite ?? {}).length > 0,
        cloudSyncStatus: studio.cloudSyncStatus,
      },
    };
  }, [pathname, uiTheme, user, membership, isAdmin, studio]);

  const playBase64Audio = useCallback(
    (
      base64: string,
      mimeType: string,
      msgId: string | null,
      onEnded?: () => void
    ) => {
      stopAudioPlayback();
      const audio = new Audio(`data:${mimeType};base64,${base64}`);
      audioElRef.current = audio;
      setIsSpeaking(true);
      setSpeakingMsgId(msgId);

      audio.onended = () => {
        audioElRef.current = null;
        setIsSpeaking(false);
        setSpeakingMsgId(null);
        onEnded?.();
      };
      audio.onerror = () => {
        audioElRef.current = null;
        setIsSpeaking(false);
        setSpeakingMsgId(null);
        onEnded?.();
      };
      void audio.play().catch(() => {
        audioElRef.current = null;
        setIsSpeaking(false);
        setSpeakingMsgId(null);
        onEnded?.();
      });
    },
    [stopAudioPlayback]
  );

  // Ref for restarting voice loop listening after assistant finishes speaking
  const startVoiceLoopListenRef = useRef<(() => void) | null>(null);

  const sendMessage = useCallback(
    async (
      text: string,
      options?: {
        viaVoice?: boolean;
        speakReply?: boolean;
        explicitAttachments?: AssistantAttachmentInput[];
      }
    ) => {
      const trimmed = text.trim();
      const activeAttachments = options?.explicitAttachments ?? attachments;
      if (!trimmed && activeAttachments.length === 0) return;

      setErrorMsg(null);
      setIsSending(true);
      if (options?.viaVoice && voiceLoopActiveRef.current) {
        setVoicePhase("thinking");
      }

      const userMsgId = `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const userMsg: ChatMessage = {
        id: userMsgId,
        role: "user",
        text: trimmed || `Attached ${activeAttachments.length} file(s)`,
        attachments: activeAttachments.map((a) => ({
          name: a.name,
          mimeType: a.mimeType,
        })),
        viaVoice: options?.viaVoice,
      };

      const priorHistory = messages.slice(-12).map((m) => ({
        role: m.role,
        text: m.text,
      }));

      setMessages((prev) => [...prev, userMsg]);
      if (!options?.explicitAttachments) {
        setDraft("");
        setAttachments([]);
      }

      try {
        const headers = await getAuthRequestHeaders();
        const shouldSpeak = Boolean(options?.speakReply);
        const res = await fetch("/api/assistant/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...headers,
          },
          body: JSON.stringify({
            message: trimmed,
            history: priorHistory,
            attachments: activeAttachments,
            context: buildContextSnapshot(),
            speakReply: shouldSpeak,
            voice,
          }),
        });

        const data = await parseJsonSafely<AssistantChatResponse>(res);
        if (!res.ok || data.error) {
          throw new Error(data.error || `Request failed (${res.status})`);
        }

        const assistantMsgId = `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const assistantMsg: ChatMessage = {
          id: assistantMsgId,
          role: "assistant",
          text: data.reply,
          spokenSummary: data.spokenSummary,
          actions: data.actions ?? [],
          appliedActionKeys: [],
        };
        setMessages((prev) => [...prev, assistantMsg]);

        if (shouldSpeak && data.audioBase64) {
          if (voiceLoopActiveRef.current) {
            setVoicePhase("speaking");
          }
          playBase64Audio(
            data.audioBase64,
            data.audioMimeType || "audio/wav",
            assistantMsgId,
            () => {
              if (voiceLoopActiveRef.current) {
                startVoiceLoopListenRef.current?.();
              } else {
                setVoicePhase("idle");
              }
            }
          );
        } else if (voiceLoopActiveRef.current) {
          startVoiceLoopListenRef.current?.();
        }
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Could not reach the assistant.";
        setErrorMsg(msg);
        if (voiceLoopActiveRef.current) {
          setVoiceLoopActive(false);
          setVoicePhase("idle");
        }
      } finally {
        setIsSending(false);
      }
    },
    [attachments, messages, buildContextSnapshot, voice, playBase64Audio]
  );

  // Listen for "Ask Conservatory Guide" deep-links dispatched from Full hover-tip cards
  const sendMessageRef = useRef(sendMessage);
  useEffect(() => {
    sendMessageRef.current = sendMessage;
  }, [sendMessage]);

  useEffect(() => {
    const onOpenGuide = (event: Event) => {
      const detail = (event as CustomEvent<OpenGuideEventDetail>).detail;
      if (!detail || !detail.prompt) return;
      if (voiceLoopActiveRef.current) {
        voiceLoopActiveRef.current = false;
        setVoiceLoopActive(false);
        setVoicePhase("idle");
        cleanupRecorderResources();
      }
      setMode("text");
      setIsOpen(true);
      if (detail.autoSend !== false) {
        void sendMessageRef.current(detail.prompt, { speakReply: false });
      } else {
        setDraft(detail.prompt);
      }
    };
    window.addEventListener(OPEN_GUIDE_EVENT, onOpenGuide);
    return () => window.removeEventListener(OPEN_GUIDE_EVENT, onOpenGuide);
  }, [cleanupRecorderResources]);

  const transcribeAudioBlob = useCallback(async (blob: Blob): Promise<string> => {
    setIsTranscribing(true);
    try {
      const buf = await blob.arrayBuffer();
      const base64 = arrayBufferToBase64(buf);
      const headers = await getAuthRequestHeaders();
      const res = await fetch("/api/assistant/transcribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify({
          audioBase64: base64,
          mimeType: blob.type || "audio/webm",
        }),
      });
      const data = await parseJsonSafely<{ transcript?: string; error?: string }>(res);
      if (!res.ok || data.error) {
        throw new Error(data.error || `Transcription failed (${res.status})`);
      }
      return (data.transcript ?? "").trim();
    } finally {
      setIsTranscribing(false);
    }
  }, []);

  // Push-to-Talk start/stop
  const handleStartPtt = useCallback(async () => {
    if (isRecording || isSending || isTranscribing) return;
    setErrorMsg(null);
    stopAudioPlayback();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mimeType = pickSupportedRecorderMime();
      const recorder = new MediaRecorder(stream, { mimeType });
      recordedChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      // Subtle visual mic meter
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const dataArr = new Uint8Array(analyser.frequencyBinCount);
      const tickMeter = () => {
        if (!audioCtxRef.current) return;
        analyser.getByteTimeDomainData(dataArr);
        let sum = 0;
        for (let i = 0; i < dataArr.length; i++) {
          const v = (dataArr[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / dataArr.length);
        setMicLevel(Math.min(1, rms * 5));
        vadRafRef.current = requestAnimationFrame(tickMeter);
      };
      vadRafRef.current = requestAnimationFrame(tickMeter);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        const blob = new Blob(recordedChunksRef.current, { type: mimeType });
        recordedChunksRef.current = [];
        cleanupRecorderResources();
        if (blob.size < 1200) return;

        try {
          const transcript = await transcribeAudioBlob(blob);
          if (transcript) {
            await sendMessage(transcript, {
              viaVoice: true,
              speakReply: autoSpeak,
            });
          } else {
            setErrorMsg("No speech detected—please try speaking a little closer to the mic.");
          }
        } catch (err) {
          setErrorMsg(
            err instanceof Error ? err.message : "Voice transcription failed."
          );
        }
      };

      recorder.start();
      setIsRecording(true);
    } catch {
      cleanupRecorderResources();
      setErrorMsg(
        "Microphone access is required for voice chat. Please allow microphone permission in your browser."
      );
    }
  }, [
    isRecording,
    isSending,
    isTranscribing,
    stopAudioPlayback,
    cleanupRecorderResources,
    transcribeAudioBlob,
    sendMessage,
    autoSpeak,
  ]);

  const handleStopPtt = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
    } else {
      cleanupRecorderResources();
    }
  }, [cleanupRecorderResources]);

  // Hands-free Full Voice Conversation loop with VAD silence detection
  const startVoiceLoopListen = useCallback(async () => {
    if (!voiceLoopActiveRef.current) return;
    if (isBusyRef.current) return;
    setErrorMsg(null);
    stopAudioPlayback();
    cleanupRecorderResources();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!voiceLoopActiveRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      mediaStreamRef.current = stream;

      const mimeType = pickSupportedRecorderMime();
      const recorder = new MediaRecorder(stream, { mimeType });
      recordedChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      src.connect(analyser);
      const dataArr = new Uint8Array(analyser.frequencyBinCount);

      let heardSpeech = false;
      let silenceStartMs: number | null = null;
      const startMs = Date.now();
      const SPEECH_THRESHOLD = 0.028;
      const SILENCE_HANG_MS = 1400;
      const MAX_UTTERANCE_MS = 22000;

      setVoicePhase("listening");
      setIsRecording(true);

      const monitorVad = () => {
        if (!voiceLoopActiveRef.current || !audioCtxRef.current) return;
        analyser.getByteTimeDomainData(dataArr);
        let sum = 0;
        for (let i = 0; i < dataArr.length; i++) {
          const v = (dataArr[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / dataArr.length);
        setMicLevel(Math.min(1, rms * 5.5));

        const now = Date.now();
        if (rms > SPEECH_THRESHOLD) {
          if (!heardSpeech) {
            heardSpeech = true;
            setVoicePhase("heard_speech");
          }
          silenceStartMs = null;
        } else if (heardSpeech) {
          if (silenceStartMs === null) {
            silenceStartMs = now;
          } else if (now - silenceStartMs >= SILENCE_HANG_MS) {
            if (recorder.state === "recording") {
              recorder.stop();
            }
            return;
          }
        }

        if (heardSpeech && now - startMs >= MAX_UTTERANCE_MS) {
          if (recorder.state === "recording") {
            recorder.stop();
          }
          return;
        }

        vadRafRef.current = requestAnimationFrame(monitorVad);
      };

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        const blob = new Blob(recordedChunksRef.current, { type: mimeType });
        recordedChunksRef.current = [];
        cleanupRecorderResources();

        if (!voiceLoopActiveRef.current) {
          setVoicePhase("idle");
          return;
        }

        if (!heardSpeech || blob.size < 1400) {
          // Keep listening smoothly
          startVoiceLoopListenRef.current?.();
          return;
        }

        try {
          setVoicePhase("thinking");
          const transcript = await transcribeAudioBlob(blob);
          if (!voiceLoopActiveRef.current) {
            setVoicePhase("idle");
            return;
          }
          if (transcript) {
            await sendMessage(transcript, {
              viaVoice: true,
              speakReply: true,
            });
          } else {
            startVoiceLoopListenRef.current?.();
          }
        } catch (err) {
          setErrorMsg(
            err instanceof Error ? err.message : "Voice turn failed."
          );
          setVoiceLoopActive(false);
          setVoicePhase("idle");
        }
      };

      recorder.start();
      vadRafRef.current = requestAnimationFrame(monitorVad);
    } catch {
      cleanupRecorderResources();
      setVoiceLoopActive(false);
      setVoicePhase("idle");
      setErrorMsg(
        "Could not access microphone for hands-free voice chat. Please check browser permissions."
      );
    }
  }, [
    stopAudioPlayback,
    cleanupRecorderResources,
    transcribeAudioBlob,
    sendMessage,
  ]);

  useEffect(() => {
    startVoiceLoopListenRef.current = () => {
      void startVoiceLoopListen();
    };
  }, [startVoiceLoopListen]);

  const toggleVoiceLoop = useCallback(() => {
    if (voiceLoopActive) {
      voiceLoopActiveRef.current = false;
      setVoiceLoopActive(false);
      setVoicePhase("idle");
      stopAudioPlayback();
      cleanupRecorderResources();
    } else {
      voiceLoopActiveRef.current = true;
      setVoiceLoopActive(true);
      void startVoiceLoopListen();
    }
  }, [
    voiceLoopActive,
    stopAudioPlayback,
    cleanupRecorderResources,
    startVoiceLoopListen,
  ]);

  const handleInterruptAndListen = useCallback(() => {
    stopAudioPlayback();
    if (voiceLoopActiveRef.current) {
      void startVoiceLoopListen();
    }
  }, [stopAudioPlayback, startVoiceLoopListen]);

  // Switch modes cleanly
  const handleSelectMode = (nextMode: InteractionMode) => {
    if (nextMode !== "voice_loop" && voiceLoopActive) {
      voiceLoopActiveRef.current = false;
      setVoiceLoopActive(false);
      setVoicePhase("idle");
      cleanupRecorderResources();
    }
    setMode(nextMode);
  };

  // On-demand Read Aloud for any assistant message
  const handleSpeakMessage = async (msg: ChatMessage) => {
    if (speakingMsgId === msg.id && isSpeaking) {
      stopAudioPlayback();
      return;
    }
    stopAudioPlayback();
    setSpeakingMsgId(msg.id);
    setErrorMsg(null);

    try {
      const headers = await getAuthRequestHeaders();
      const res = await fetch("/api/assistant/speak", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify({
          text: msg.spokenSummary || msg.text,
          voice,
        }),
      });
      const data = await parseJsonSafely<{
        audioBase64?: string;
        mimeType?: string;
        error?: string;
      }>(res);
      if (!res.ok || !data.audioBase64) {
        throw new Error(data.error || "Unable to synthesize speech.");
      }
      playBase64Audio(
        data.audioBase64,
        data.mimeType || "audio/wav",
        msg.id
      );
    } catch (err) {
      setSpeakingMsgId(null);
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to play spoken audio."
      );
    }
  };

  // File attachment handler
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!files.length) return;
    setErrorMsg(null);

    const remainingSlots = MAX_ATTACHMENTS - attachments.length;
    if (remainingSlots <= 0) {
      setErrorMsg(`You can attach up to ${MAX_ATTACHMENTS} files per message.`);
      return;
    }

    const nextItems: AssistantAttachmentInput[] = [];
    for (const file of files.slice(0, remainingSlots)) {
      if (file.size > MAX_ATTACHMENT_BYTES) {
        setErrorMsg(`"${file.name}" exceeds the 6 MB attachment limit.`);
        continue;
      }
      const mimeType =
        file.type ||
        (file.name.endsWith(".md")
          ? "text/markdown"
          : file.name.endsWith(".txt")
          ? "text/plain"
          : file.name.endsWith(".json")
          ? "application/json"
          : "application/octet-stream");
      const buf = await file.arrayBuffer();
      nextItems.push({
        name: file.name,
        mimeType,
        dataBase64: arrayBufferToBase64(buf),
        sizeBytes: file.size,
      });
    }

    if (nextItems.length > 0) {
      setAttachments((prev) => [...prev, ...nextItems]);
    }
  };

  // Execute an allowlisted configuration/navigation action
  const handleApplyAction = (msgId: string, action: AssistantAction, idx: number) => {
    const actionKey = `${idx}:${action.type}:${action.label}`;
    let applied = false;

    if (action.type === "navigate") {
      router.push(action.path);
      applied = true;
    } else if (action.type === "set_theme") {
      setUiTheme(action.theme);
      applied = true;
    } else if (action.type === "set_studio_param") {
      if (
        action.param === "styleId" &&
        ORCHESTRATION_STYLES.some((s) => s.id === action.value)
      ) {
        studio.setStyleId(action.value);
        applied = true;
      } else if (
        action.param === "keyRoot" &&
        (KEY_ROOTS as readonly string[]).includes(action.value)
      ) {
        studio.setKeyRoot(action.value);
        applied = true;
      } else if (
        action.param === "timeSignature" &&
        (TIME_SIGNATURES as readonly string[]).includes(action.value)
      ) {
        studio.setTimeSignature(action.value);
        applied = true;
      } else if (action.param === "calculusAuthority") {
        const parsed = Number(action.value);
        if (Number.isFinite(parsed)) {
          studio.setCalculusAuthority(Math.max(0, Math.min(1, parsed)));
          applied = true;
        }
      } else if (
        action.param === "engravingTier" &&
        (action.value === "concert" ||
          action.value === "symbolic" ||
          action.value === "full")
      ) {
        studio.setEngravingTier(action.value as EngravingTier);
        applied = true;
      } else if (
        action.param === "performanceLanguage" &&
        PERFORMANCE_LANGUAGES.some((l) => l.id === action.value)
      ) {
        studio.setPerformanceLanguage(action.value as PerformanceLanguageId);
        applied = true;
      } else if (action.param === "barCount") {
        const parsed = Number(action.value);
        if (Number.isFinite(parsed) && parsed >= 8 && parsed <= 128) {
          studio.setBarCount(Math.round(parsed));
          applied = true;
        }
      }
    }

    if (applied) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId
            ? {
                ...m,
                appliedActionKeys: Array.from(
                  new Set([...(m.appliedActionKeys ?? []), actionKey])
                ),
              }
            : m
        )
      );
    }
  };

  const quickPrompts = useMemo(() => {
    if (pathname.startsWith("/studio")) {
      return [
        "Explain my current scene's psychometrics & score",
        "What does Calculus Authority κ do?",
        "How do I assign character instruments & voices?",
      ];
    }
    if (pathname.startsWith("/mpn-conductor")) {
      return [
        "Walk me through the 4-Step Wizard",
        "How do DISC profiles map to instruments?",
        "Explain Thom Catastrophe & RSI registers",
      ];
    }
    return [
      "Give me a quick tour of the Conservatory menus",
      "Explain McKenney–Lacan Psychometric Notation",
      "How do I import a play and render orchestral audio?",
    ];
  }, [pathname]);

  const isStudioRoute = pathname.startsWith("/studio");
  const launcherBottomClass = isStudioRoute
    ? "bottom-[calc(7.15rem+env(safe-area-inset-bottom))] md:bottom-[4.5rem]"
    : "bottom-[calc(4.35rem+env(safe-area-inset-bottom))] md:bottom-5";

  return (
    <>
      {/* Tasteful, non-intrusive floating launcher */}
      {!isOpen && (
        <div className={`fixed right-4 z-50 ${launcherBottomClass}`}>
          <HelpTip id="chrome.conservatoryGuide" side="top">
            <button
              type="button"
              data-testid="conservatory-assistant-trigger"
              onClick={() => setIsOpen(true)}
              aria-label="Open Conservatory Guide (Text & Voice Assistant)"
              className="glow-outline-hover amorphic-surface inline-flex items-center gap-2 rounded-full border border-[var(--ui-border-strong)]/90 px-3.5 py-2 text-xs font-medium text-[var(--ui-ink)] shadow-[var(--ui-shadow-elevated)] backdrop-blur-xl transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98]"
            >
              <span
                aria-hidden="true"
                className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--ui-accent-vivid)] text-white shadow-[0_0_12px_var(--ui-accent-glow)]"
              >
                <AudioLines className="h-3 w-3" />
              </span>
              <span className="font-medium tracking-tight">Guide</span>
            </button>
          </HelpTip>
        </div>
      )}

      {/* Architectural Slide-Over / Corner Drawer */}
      {isOpen && (
        <aside
          data-testid="conservatory-assistant-drawer"
          aria-label="Conservatory AI Guide"
          className={`velvet-modal amorphic-surface fixed right-3 z-50 flex h-[min(600px,calc(100dvh-9.5rem))] w-[min(420px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)] bg-[var(--ui-surface-glass-scrolled)] shadow-[var(--ui-shadow-elevated)] backdrop-blur-2xl sm:right-5 md:h-[min(640px,calc(100dvh-6.25rem))] ${launcherBottomClass}`}
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-[var(--ui-border)] px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--ui-accent-vivid)] text-white shadow-[0_0_12px_var(--ui-accent-glow)]">
                <AudioLines className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="font-display truncate text-[15px] font-semibold leading-none text-[var(--ui-ink)]">
                    Conservatory Guide
                  </h2>
                </div>
                <p className="mt-0.5 truncate font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                  Aware of {getRouteLabel(pathname)}
                  {isStudioRoute && studio.title ? ` · ${studio.title}` : ""}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    stopAudioPlayback();
                    setMessages([]);
                    setErrorMsg(null);
                  }}
                  title="Clear conversation"
                  aria-label="Clear conversation"
                  className="rounded-md p-1.5 text-[var(--ui-ink-muted)] transition-colors hover:bg-[var(--ui-surface-subtle)] hover:text-[var(--ui-ink)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (voiceLoopActive) toggleVoiceLoop();
                  stopAudioPlayback();
                  setIsOpen(false);
                }}
                aria-label="Close Conservatory Guide"
                className="rounded-md p-1.5 text-[var(--ui-ink-muted)] transition-colors hover:bg-[var(--ui-surface-subtle)] hover:text-[var(--ui-ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* 3-Mode Segmented Bar: Text | Push-to-Talk | Live Voice + Voice Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ui-border)] bg-[var(--ui-bg)]/60 px-3 py-2">
            <div
              role="tablist"
              aria-label="Assistant interaction mode"
              className="inline-flex rounded-md border border-[var(--ui-border-strong)]/70 bg-[var(--ui-surface)] p-0.5 text-[11px]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === "text"}
                onClick={() => handleSelectMode("text")}
                className={`inline-flex items-center gap-1 rounded px-2 py-1 font-medium transition-all ${
                  mode === "text"
                    ? "bg-[var(--ui-accent-vivid)] text-white shadow-[0_0_10px_var(--ui-accent-glow)]"
                    : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                }`}
              >
                <MessageSquare className="h-3 w-3" />
                <span>Text</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "ptt"}
                onClick={() => handleSelectMode("ptt")}
                className={`inline-flex items-center gap-1 rounded px-2 py-1 font-medium transition-all ${
                  mode === "ptt"
                    ? "bg-[var(--ui-accent-vivid)] text-white shadow-[0_0_10px_var(--ui-accent-glow)]"
                    : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                }`}
              >
                <Mic className="h-3 w-3" />
                <span>Push-to-Talk</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "voice_loop"}
                onClick={() => handleSelectMode("voice_loop")}
                className={`inline-flex items-center gap-1 rounded px-2 py-1 font-medium transition-all ${
                  mode === "voice_loop"
                    ? "bg-[var(--ui-accent-vivid)] text-white shadow-[0_0_10px_var(--ui-accent-glow)]"
                    : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                }`}
              >
                <AudioLines className="h-3 w-3" />
                <span>Live Voice</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <select
                aria-label="Assistant voice"
                value={voice}
                onChange={(e) => setVoice(e.target.value as AssistantVoiceName)}
                className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-1.5 py-1 text-[10px] font-medium text-[var(--ui-ink-secondary)] focus:border-[var(--ui-accent-vivid)] focus:outline-none"
              >
                {ASSISTANT_VOICES.map((v) => (
                  <option key={v.id} value={v.id}>
                    Voice: {v.label}
                  </option>
                ))}
              </select>
              {mode === "ptt" && (
                <button
                  type="button"
                  onClick={() => setAutoSpeak((v) => !v)}
                  title={autoSpeak ? "Spoken replies on" : "Spoken replies muted"}
                  aria-label={autoSpeak ? "Mute spoken replies" : "Unmute spoken replies"}
                  className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-1 text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                >
                  {autoSpeak ? (
                    <Volume2 className="h-3.5 w-3.5 text-[var(--ui-accent-vivid)]" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" />
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Conversation Transcript */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-3 overflow-y-auto px-3.5 py-3 text-xs"
          >
            {messages.length === 0 && (
              <div className="space-y-3 py-2">
                <div className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-bg)]/65 p-3 leading-relaxed text-[var(--ui-ink-secondary)]">
                  <p className="font-medium text-[var(--ui-ink)]">
                    Ask anything about your screen, setup, or theory.
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--ui-ink-muted)]">
                    Type with file attachments, use Push-to-Talk, or switch to
                    Live Voice for hands-free back-and-forth conversation.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[var(--ui-ink-muted)]">
                    Suggested for {getRouteLabel(pathname)}
                  </div>
                  {quickPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() =>
                        void sendMessage(prompt, {
                          speakReply: mode === "ptt" && autoSpeak,
                        })
                      }
                      className="glow-outline-hover block w-full rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)]/90 px-2.5 py-2 text-left text-[11px] text-[var(--ui-ink-body)] transition-colors hover:text-[var(--ui-ink)]"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col gap-1.5 ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[90%] rounded-lg px-3 py-2 leading-relaxed ${
                    msg.role === "user"
                      ? "bg-[var(--ui-accent-vivid)] text-white shadow-[0_0_12px_var(--ui-accent-glow)]/50"
                      : "border border-[var(--ui-border)] bg-[var(--ui-bg)]/85 text-[var(--ui-ink-body)]"
                  }`}
                >
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="mb-1.5 flex flex-wrap gap-1">
                      {msg.attachments.map((att, idx) => (
                        <span
                          key={`${att.name}-${idx}`}
                          className="inline-flex items-center gap-1 rounded bg-black/20 px-1.5 py-0.5 font-mono-tabular text-[10px]"
                        >
                          {att.mimeType.startsWith("image/") ? (
                            <ImageIcon className="h-2.5 w-2.5" />
                          ) : (
                            <FileText className="h-2.5 w-2.5" />
                          )}
                          <span className="max-w-[140px] truncate">{att.name}</span>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="whitespace-pre-wrap">{msg.text}</div>

                  {msg.role === "assistant" && (
                    <div className="mt-1.5 flex items-center justify-end gap-1.5 border-t border-[var(--ui-border)]/60 pt-1">
                      <button
                        type="button"
                        onClick={() => void handleSpeakMessage(msg)}
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-[var(--ui-ink-muted)] transition-colors hover:bg-[var(--ui-surface-subtle)] hover:text-[var(--ui-accent-vivid)]"
                      >
                        {speakingMsgId === msg.id && isSpeaking ? (
                          <>
                            <Square className="h-2.5 w-2.5" />
                            <span>Stop</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-2.5 w-2.5" />
                            <span>Read aloud</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>

                {/* One-click allowlisted configuration/navigation actions */}
                {msg.role === "assistant" &&
                  msg.actions &&
                  msg.actions.length > 0 && (
                    <div className="flex max-w-[92%] flex-wrap gap-1.5">
                      {msg.actions.map((action, idx) => {
                        const actionKey = `${idx}:${action.type}:${action.label}`;
                        const isApplied = msg.appliedActionKeys?.includes(actionKey);
                        return (
                          <button
                            key={actionKey}
                            type="button"
                            onClick={() => handleApplyAction(msg.id, action, idx)}
                            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-all ${
                              isApplied
                                ? "border-emerald-500/45 bg-emerald-500/15 text-emerald-500"
                                : "glow-outline-hover border-[var(--ui-border-strong)] bg-[var(--ui-surface)] text-[var(--ui-ink)]"
                            }`}
                          >
                            {isApplied ? (
                              <Check className="h-3 w-3" />
                            ) : (
                              <SlidersHorizontal className="h-3 w-3 text-[var(--ui-accent-vivid)]" />
                            )}
                            <span>{isApplied ? `${action.label} ✓` : action.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
              </div>
            ))}

            {(isTranscribing || isSending) && (
              <div className="flex items-center gap-2 rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)]/70 px-3 py-2 text-[11px] text-[var(--ui-ink-secondary)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--ui-accent-vivid)]" />
                <span>
                  {isTranscribing
                    ? "Transcribing your voice…"
                    : "Thinking with your current screen context…"}
                </span>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-[11px] text-red-400">
                {errorMsg}
              </div>
            )}
          </div>

          {/* Pending Attachments Bar */}
          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-1.5 border-t border-[var(--ui-border)] bg-[var(--ui-bg)]/70 px-3 py-1.5">
              {attachments.map((att, idx) => (
                <span
                  key={`${att.name}-${idx}`}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2 py-0.5 text-[10px] text-[var(--ui-ink)]"
                >
                  {att.mimeType.startsWith("image/") ? (
                    <ImageIcon className="h-3 w-3 text-[var(--ui-accent-vivid)]" />
                  ) : (
                    <FileText className="h-3 w-3 text-[var(--ui-accent-vivid)]" />
                  )}
                  <span className="max-w-[130px] truncate">{att.name}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setAttachments((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label={`Remove ${att.name}`}
                    className="ml-0.5 text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Input / Voice Controls Area */}
          <div className="border-t border-[var(--ui-border)] bg-[var(--ui-surface)]/90 px-3 py-2.5">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp,image/gif,application/pdf,text/plain,text/markdown,application/json,text/csv,audio/*"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />

            {mode === "text" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendMessage(draft, { speakReply: false });
                }}
                className="flex items-end gap-1.5"
              >
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Attach image, PDF, script, or audio (up to 6 MB)"
                  aria-label="Attach file"
                  className="glow-outline-hover flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                >
                  <Paperclip className="h-4 w-4" />
                </button>
                <textarea
                  rows={1}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void sendMessage(draft, { speakReply: false });
                    }
                  }}
                  placeholder="Ask about pages, theory, settings, or drop a file…"
                  className="max-h-24 min-h-[36px] flex-1 resize-none rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-2.5 py-2 text-xs text-[var(--ui-ink)] placeholder:text-[var(--ui-ink-muted)] focus:border-[var(--ui-accent-vivid)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={
                    isSending || (!draft.trim() && attachments.length === 0)
                  }
                  aria-label="Send message"
                  className="btn-sheen flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--ui-accent-vivid)] text-white shadow-[0_0_12px_var(--ui-accent-glow)] disabled:opacity-45"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            )}

            {mode === "ptt" && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Attach file to discuss by voice"
                    aria-label="Attach file"
                    className="glow-outline-hover flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                  >
                    <Paperclip className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    disabled={isSending || isTranscribing}
                    onMouseDown={() => void handleStartPtt()}
                    onMouseUp={handleStopPtt}
                    onTouchStart={(e) => {
                      e.preventDefault();
                      void handleStartPtt();
                    }}
                    onTouchEnd={(e) => {
                      e.preventDefault();
                      handleStopPtt();
                    }}
                    onClick={() => {
                      // Keyboard / click fallback toggle
                      if (isRecording) handleStopPtt();
                    }}
                    className={`flex h-10 flex-1 items-center justify-center gap-2 rounded-md border text-xs font-semibold transition-all disabled:opacity-50 ${
                      isRecording
                        ? "border-[var(--ui-accent-vivid)] bg-[var(--ui-accent-vivid)] text-white shadow-[0_0_18px_var(--ui-accent-glow)]"
                        : "glow-outline-hover border-[var(--ui-border-strong)] bg-[var(--ui-bg)] text-[var(--ui-ink)]"
                    }`}
                  >
                    {isRecording ? (
                      <>
                        <Mic className="h-4 w-4 animate-pulse" />
                        <span>Listening… release to send</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-4 w-4 text-[var(--ui-accent-vivid)]" />
                        <span>Hold to Speak (Push-to-Talk)</span>
                      </>
                    )}
                  </button>

                  {isSpeaking && (
                    <button
                      type="button"
                      onClick={stopAudioPlayback}
                      title="Stop speaking"
                      className="flex h-10 shrink-0 items-center gap-1 rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-2.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent-vivid)]"
                    >
                      <Square className="h-3 w-3 text-[var(--ui-accent-vivid)]" />
                    </button>
                  )}
                </div>

                {/* Live mic level bar */}
                {isRecording && (
                  <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--ui-surface-subtle)]">
                    <div
                      className="h-full bg-[var(--ui-accent-vivid)] transition-all duration-75"
                      style={{ width: `${Math.max(8, Math.round(micLevel * 100))}%` }}
                    />
                  </div>
                )}
              </div>
            )}

            {mode === "voice_loop" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={toggleVoiceLoop}
                    className={`flex h-10 flex-1 items-center justify-center gap-2 rounded-md text-xs font-semibold transition-all ${
                      voiceLoopActive
                        ? "border border-red-500/50 bg-red-500/15 text-red-400 hover:bg-red-500/20"
                        : "btn-sheen bg-[var(--ui-accent-vivid)] text-white shadow-[0_0_16px_var(--ui-accent-glow)]"
                    }`}
                  >
                    {voiceLoopActive ? (
                      <>
                        <MicOff className="h-4 w-4" />
                        <span>End Voice Conversation</span>
                      </>
                    ) : (
                      <>
                        <AudioLines className="h-4 w-4" />
                        <span>Start Back-and-Forth Voice</span>
                      </>
                    )}
                  </button>

                  {voiceLoopActive && isSpeaking && (
                    <button
                      type="button"
                      onClick={handleInterruptAndListen}
                      className="glow-outline-hover flex h-10 shrink-0 items-center gap-1.5 rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 text-xs font-medium text-[var(--ui-ink)]"
                    >
                      <Mic className="h-3.5 w-3.5 text-[var(--ui-accent-vivid)]" />
                      <span>Interrupt</span>
                    </button>
                  )}
                </div>

                {voiceLoopActive && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between font-mono-tabular text-[10px] text-[var(--ui-ink-secondary)]">
                      <span>
                        {voicePhase === "listening" &&
                          "Listening — speak naturally…"}
                        {voicePhase === "heard_speech" &&
                          "Capturing speech — pause briefly to send…"}
                        {voicePhase === "thinking" &&
                          "Composing response…"}
                        {voicePhase === "speaking" &&
                          `Speaking (${voice}) — tap Interrupt anytime`}
                        {voicePhase === "idle" && "Ready"}
                      </span>
                    </div>
                    <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--ui-surface-subtle)]">
                      <div
                        className="h-full bg-[var(--ui-accent-vivid)] transition-all duration-75"
                        style={{
                          width:
                            voicePhase === "speaking" || voicePhase === "thinking"
                              ? "100%"
                              : `${Math.max(6, Math.round(micLevel * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Quiet Support & Version Strip */}
          <div className="flex items-center justify-between gap-2 border-t border-[var(--ui-border)] bg-[var(--ui-bg)]/85 px-3.5 py-1.5 font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
            <span>MPN Conservatory v{APP_VERSION}</span>
            <a
              href={buildSupportMailtoHref(
                `Page: ${pathname}${isStudioRoute ? ` (${studio.title})` : ""}`
              )}
              data-testid="assistant-support-email"
              className="inline-flex items-center gap-1 text-[var(--ui-ink-secondary)] transition-colors hover:text-[var(--ui-accent-vivid)]"
            >
              <Mail className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{SUPPORT_EMAIL}</span>
            </a>
          </div>
        </aside>
      )}
    </>
  );
}
