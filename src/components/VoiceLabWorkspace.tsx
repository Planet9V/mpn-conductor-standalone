"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Loader2,
  Mic,
  MicOff,
  Music,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { useAuth, useStudio } from "@/context/AppProviders";
import { HelpTip, HelpTipInfoButton, WorkspaceTipsBar } from "@/components/HelpTip";
import { postJsonWithRetry } from "@/lib/safe-fetch";
import {
  recommendInstrumentsForDISC,
  type PsychometricState,
  type VocalStyle,
} from "@/lib/psychometric-calculus";
import {
  deleteVoiceAnalysis,
  listVoiceAnalyses,
  saveVoiceAnalysis,
  type AcousticMetrics,
  type SavedVoiceAnalysis,
} from "@/lib/firestore-service";

interface AnalysisResult {
  label: string;
  transcript: string;
  rationale: string;
  durationSeconds: number;
  acousticMetrics: AcousticMetrics;
  psychometrics: PsychometricState;
  recommendedStyleId: string;
  recommendedVocalStyle: VocalStyle;
}

async function computeAcousticDsp(
  blob: Blob
): Promise<{ metrics: AcousticMetrics; durationSeconds: number }> {
  const arrayBuffer = await blob.arrayBuffer();
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const channel = decoded.getChannelData(0);
    const sampleRate = decoded.sampleRate;
    const n = channel.length;
    if (n === 0) {
      return {
        durationSeconds: 0,
        metrics: {
          rmsEnergy: 0,
          spectralCentroidHz: 0,
          zeroCrossingRate: 0,
          speechCadence: 0,
        },
      };
    }

    // RMS Energy & Zero-Crossing Rate
    let sumSq = 0;
    let zcr = 0;
    for (let i = 0; i < n; i++) {
      const s = channel[i];
      sumSq += s * s;
      if (i > 0 && ((s >= 0 && channel[i - 1] < 0) || (s < 0 && channel[i - 1] >= 0))) {
        zcr++;
      }
    }
    const rmsEnergy = Math.sqrt(sumSq / n);
    const zeroCrossingRate = zcr / n;

    // Spectral centroid approximation from ZCR & high-frequency differential energy
    let diffEnergy = 0;
    for (let i = 1; i < n; i++) {
      const d = channel[i] - channel[i - 1];
      diffEnergy += d * d;
    }
    const brightnessRatio = Math.sqrt(diffEnergy / Math.max(1e-9, sumSq));
    const spectralCentroidHz = Math.min(
      5500,
      Math.max(180, (zeroCrossingRate * sampleRate * 0.5 + brightnessRatio * 1400) / 2)
    );

    // Speech cadence (syllabic energy envelope peaks per second in 60ms windows)
    const winSize = Math.max(256, Math.floor(sampleRate * 0.06));
    const envelopes: number[] = [];
    for (let start = 0; start < n; start += winSize) {
      let e = 0;
      const end = Math.min(n, start + winSize);
      for (let i = start; i < end; i++) e += Math.abs(channel[i]);
      envelopes.push(e / Math.max(1, end - start));
    }
    const avgEnv =
      envelopes.reduce((acc, v) => acc + v, 0) / Math.max(1, envelopes.length);
    let peaks = 0;
    for (let i = 1; i < envelopes.length - 1; i++) {
      if (
        envelopes[i] > avgEnv * 1.18 &&
        envelopes[i] >= envelopes[i - 1] &&
        envelopes[i] >= envelopes[i + 1]
      ) {
        peaks++;
      }
    }
    const speechCadence = peaks / Math.max(0.5, decoded.duration);

    return {
      durationSeconds: Number(decoded.duration.toFixed(2)),
      metrics: {
        rmsEnergy: Number(rmsEnergy.toFixed(4)),
        spectralCentroidHz: Number(spectralCentroidHz.toFixed(1)),
        zeroCrossingRate: Number(zeroCrossingRate.toFixed(4)),
        speechCadence: Number(speechCadence.toFixed(2)),
      },
    };
  } finally {
    void ctx.close();
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const str = String(reader.result || "");
      const idx = str.indexOf(",");
      resolve(idx >= 0 ? str.slice(idx + 1) : str);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function PsychometricRadarSvg({
  psychometrics,
}: {
  psychometrics: PsychometricState;
}) {
  const axes = [
    { label: "Real", val: psychometrics.rsi.real },
    { label: "Symbolic", val: psychometrics.rsi.symbolic },
    { label: "Imaginary", val: psychometrics.rsi.imaginary },
    { label: "Dom (D)", val: psychometrics.disc.D },
    { label: "Infl (I)", val: psychometrics.disc.I },
    { label: "Stead (S)", val: psychometrics.disc.S },
    { label: "Comp (C)", val: psychometrics.disc.C },
  ];

  const cx = 130;
  const cy = 120;
  const r = 82;

  const points = axes
    .map((ax, i) => {
      const angle = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
      const px = cx + Math.cos(angle) * r * ax.val;
      const py = cy + Math.sin(angle) * r * ax.val;
      return `${px.toFixed(1)},${py.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      viewBox="0 0 260 240"
      className="mx-auto h-56 w-full max-w-[260px]"
      role="img"
      aria-label="RSI and DISC Psychometric Radar Chart"
    >
      {[0.25, 0.5, 0.75, 1].map((ring) => (
        <circle
          key={ring}
          cx={cx}
          cy={cy}
          r={r * ring}
          fill="none"
          stroke="var(--ui-border)"
          strokeWidth={1}
        />
      ))}

      {axes.map((ax, i) => {
        const angle = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
        const x2 = cx + Math.cos(angle) * r;
        const y2 = cy + Math.sin(angle) * r;
        const lx = cx + Math.cos(angle) * (r + 18);
        const ly = cy + Math.sin(angle) * (r + 14);
        return (
          <g key={ax.label}>
            <line
              x1={cx}
              y1={cy}
              x2={x2}
              y2={y2}
              stroke="var(--ui-border)"
              strokeWidth={1}
            />
            <text
              x={lx}
              y={ly}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={9.5}
              fill="var(--ui-ink-secondary)"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {ax.label}
            </text>
          </g>
        );
      })}

      <polygon
        points={points}
        fill="var(--ui-accent-vivid)"
        fillOpacity={0.18}
        stroke="var(--ui-accent-vivid)"
        strokeWidth={1.8}
      />
    </svg>
  );
}

export function VoiceLabWorkspace() {
  const router = useRouter();
  const { user, authReady, signIn } = useAuth();
  const studio = useStudio();

  const [label, setLabel] = useState("Dramatic Monologue Recording");
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const [savedAnalyses, setSavedAnalyses] = useState<SavedVoiceAnalysis[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!authReady || !user?.uid) return;
    let active = true;
    listVoiceAnalyses(user.uid)
      .then((list) => {
        if (active) setSavedAnalyses(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [authReady, user?.uid]);

  const visibleSavedAnalyses = user ? savedAnalyses : [];

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    };
  }, [audioPreviewUrl]);

  const startRecording = async () => {
    setError(null);
    setResult(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Live waveform visualizer
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const audioCtx = new AudioCtx();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      const buffer = new Uint8Array(analyser.fftSize);

      const draw = () => {
        const canvas = canvasRef.current;
        if (canvas) {
          const c = canvas.getContext("2d");
          if (c) {
            const rootStyle = getComputedStyle(document.documentElement);
            const bgColor =
              rootStyle.getPropertyValue("--ui-surface-subtle").trim() || "#E6E7EC";
            const strokeColor =
              rootStyle.getPropertyValue("--ui-accent-vivid").trim() || "#FF6200";
            analyser.getByteTimeDomainData(buffer);
            c.fillStyle = bgColor;
            c.fillRect(0, 0, canvas.width, canvas.height);
            c.lineWidth = 1.7;
            c.strokeStyle = strokeColor;
            c.beginPath();
            const sliceWidth = canvas.width / buffer.length;
            let x = 0;
            for (let i = 0; i < buffer.length; i++) {
              const v = buffer[i] / 128.0;
              const y = (v * canvas.height) / 2;
              if (i === 0) c.moveTo(x, y);
              else c.lineTo(x, y);
              x += sliceWidth;
            }
            c.stroke();
          }
        }
        rafRef.current = requestAnimationFrame(draw);
      };
      draw();

      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        void audioCtx.close();
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        setAudioBlob(blob);
        setAudioPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Microphone access was denied or unavailable."
      );
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setResult(null);
    setLabel(file.name.replace(/\.[^.]+$/, ""));
    setAudioBlob(file);
    setAudioPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
  };

  const handleAnalyzeAudio = async () => {
    if (!audioBlob) return;
    setError(null);
    setIsAnalyzing(true);
    try {
      const [{ metrics, durationSeconds }, base64] = await Promise.all([
        computeAcousticDsp(audioBlob),
        blobToBase64(audioBlob),
      ]);

      const res = await postJsonWithRetry<{
        transcript?: string;
        rationale?: string;
        recommendedStyleId?: string;
        recommendedVocalStyle?: VocalStyle;
        psychometrics?: PsychometricState;
        error?: string;
      }>("/api/analyze-voice", {
        audioBase64: base64,
        mimeType: audioBlob.type || "audio/webm",
        durationSeconds,
        acousticMetrics: metrics,
        label,
      });

      const data = res.data;
      if (!res.ok || !data.psychometrics) {
        throw new Error(data.error || "Voice psychometric analysis failed.");
      }

      setResult({
        label,
        transcript: data.transcript || "",
        rationale: data.rationale || "",
        durationSeconds,
        acousticMetrics: metrics,
        psychometrics: data.psychometrics,
        recommendedStyleId: data.recommendedStyleId || "chamber_quartet",
        recommendedVocalStyle: data.recommendedVocalStyle || "art_song",
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to analyze spoken audio."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveAnalysis = async () => {
    if (!result) return;
    if (!user) {
      await signIn();
      return;
    }
    setIsSaving(true);
    try {
      await saveVoiceAnalysis(user.uid, {
        label: result.label,
        transcript: result.transcript,
        rationale: result.rationale,
        durationSeconds: result.durationSeconds,
        acousticMetrics: result.acousticMetrics,
        psychometrics: result.psychometrics,
      });
      const updated = await listVoiceAnalyses(user.uid);
      setSavedAnalyses(updated);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save analysis."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const launchIntoStudio = (
    item: {
      label: string;
      transcript: string;
      psychometrics: PsychometricState;
      styleId?: string;
      vocalStyle?: VocalStyle;
    },
    singText: boolean
  ) => {
    const topInstruments = recommendInstrumentsForDISC(item.psychometrics.disc);
    studio.loadPlayIntoStudio({
      id: null,
      title: item.label,
      author: "Voice Psychometric Lab",
      theme: "Acoustic & Prosodic Extraction",
      playIntro: `Derived from spoken vocal prosody and acoustic telemetry.`,
      playSetting: "Intimate recital chamber, natural concert acoustic.",
      scenes: [
        {
          id: "voice-scene-1",
          act: "Voice Study",
          sceneNumber: "Take 1",
          title: item.label,
          intro: "Spoken recording analyzed via Web Audio DSP and Gemini transcription.",
          setting: "Recital room acoustic",
          stageDirections: [],
          dialogueLines: item.transcript
            ? [
                {
                  id: "v-1",
                  speaker: "Speaker",
                  cueDirection: "",
                  text: item.transcript,
                },
              ]
            : [],
          psychometrics: item.psychometrics,
        },
      ],
      initialSceneIndex: 0,
      scriptText: item.transcript,
      styleId: item.styleId || "chamber_quartet",
      keyRoot: "D",
      timeSignature: "4/4",
      singText,
      vocalStyle: item.vocalStyle || "art_song",
      psychometrics: item.psychometrics,
      actors: [
        {
          id: "speaker",
          name: "Lead Voice",
          role: "Recorded Prosodic Subject",
          disc: item.psychometrics.disc,
          instrumentId: topInstruments[0]?.id ?? "cello",
        },
        {
          id: "counterpoint",
          name: "Harmonic Resonance",
          role: "Ensemble Counterpoint",
          disc: item.psychometrics.disc,
          instrumentId: topInstruments[1]?.id ?? "viola",
        },
        {
          id: "foundation",
          name: "Acoustic Ground",
          role: "Harmonic Anchor",
          disc: item.psychometrics.disc,
          instrumentId: topInstruments[2]?.id ?? "piano",
        },
      ],
    });
    router.push("/studio");
  };

  return (
    <div className="space-y-6">
      <WorkspaceTipsBar
        workspaceLabel="Voice & Acoustic DSP Lab"
        hint="Hover controls or tap ? icons for DSP & RSI/DISC theory"
      />

      <div className="border-b border-[var(--ui-border)] pb-4">
        <span className="font-mono-tabular text-[11px] uppercase tracking-wider text-[var(--ui-accent)]">
          Acoustic DSP &amp; Prosodic Psychometrics
        </span>
        <div className="mt-1 flex items-center gap-2">
          <h1 className="font-display text-3xl font-semibold text-[var(--ui-ink)]">
            Voice &amp; Audio Psychometric Lab
          </h1>
          <HelpTipInfoButton id="voicelab.radar" />
        </div>
        <p className="mt-1 max-w-3xl text-sm text-[var(--ui-ink-secondary)]">
          Record spoken dramatic text from your microphone or upload an audio
          file. Real browser DSP telemetry combines with Gemini speech
          transcription to infer McKenney-Lacan coordinates ready for Lyria 3
          composition.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Recorder & Upload */}
        <section className="space-y-4 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-5 lg:col-span-5">
          <div>
            <div className="mb-1 flex items-center gap-1.5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                Recording Title
              </label>
              <HelpTipInfoButton id="voicelab.recorder" />
            </div>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-2 text-xs text-[var(--ui-ink)]"
            />
          </div>

          <canvas
            ref={canvasRef}
            width={420}
            height={90}
            className="h-24 w-full rounded border border-[var(--ui-border)] bg-[var(--ui-bg)]"
          />

          <div className="flex flex-wrap items-center gap-2">
            {!isRecording ? (
              <HelpTip id="voicelab.recorder">
                <button
                  type="button"
                  onClick={() => void startRecording()}
                  className="btn-sheen inline-flex items-center gap-2 rounded-[var(--ui-radius-card)] bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
                >
                  <Mic className="h-4 w-4" />
                  <span>Record Microphone</span>
                </button>
              </HelpTip>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="btn-sheen inline-flex items-center gap-2 rounded-[var(--ui-radius-card)] bg-[var(--ui-inverse-bg)] px-4 py-2 text-xs font-semibold text-[var(--ui-inverse-ink)]"
              >
                <MicOff className="h-4 w-4" />
                <span>Stop Recording</span>
              </button>
            )}

            <HelpTip id="voicelab.recorder">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-2 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]">
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Audio (.wav / .mp3 / .webm)</span>
                <input
                  type="file"
                  accept="audio/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </HelpTip>
          </div>

          {audioPreviewUrl && (
            <div className="space-y-3 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3">
              <audio src={audioPreviewUrl} controls className="h-9 w-full" />
              <button
                type="button"
                onClick={() => void handleAnalyzeAudio()}
                disabled={isAnalyzing}
                className="btn-sheen inline-flex w-full items-center justify-center gap-2 rounded-[var(--ui-radius-card)] bg-[var(--ui-inverse-bg)] px-4 py-2 text-xs font-semibold text-[var(--ui-inverse-ink)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] disabled:opacity-60"
              >
                {isAnalyzing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                <span>
                  {isAnalyzing
                    ? "Extracting DSP & Transcribing Psychometrics…"
                    : "Analyze Voice Psychometrics"}
                </span>
              </button>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded border border-[var(--ui-accent)]/40 bg-[var(--ui-accent-soft)] p-3 text-xs text-[var(--ui-accent)]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </section>

        {/* Right: Results & Radar */}
        <section className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-5 lg:col-span-7">
          {!result ? (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center text-center text-sm text-[var(--ui-ink-muted)]">
              <p className="font-display text-xl text-[var(--ui-ink)]">
                Awaiting Spoken Sample
              </p>
              <p className="mt-1 max-w-sm text-xs">
                Record or upload spoken dialogue to compute real RMS energy,
                spectral centroid, speech cadence, verbatim transcript, and
                McKenney-Lacan RSI/DISC coordinates.
              </p>
            </div>
          ) : (
            <div key={result.label} className="tab-crossfade space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[var(--ui-ink)]">
                    {result.label}
                  </h2>
                  <p className="font-mono-tabular text-xs text-[var(--ui-ink-muted)]">
                    Duration: {result.durationSeconds}s · RMS:{" "}
                    {result.acousticMetrics.rmsEnergy} · Centroid:{" "}
                    {result.acousticMetrics.spectralCentroidHz} Hz · Cadence:{" "}
                    {result.acousticMetrics.speechCadence}/s
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleSaveAnalysis()}
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-1.5 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                >
                  {isSaving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  <span>{user ? "Save to Firebase" : "Sign In to Save"}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-3">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                      Verbatim Transcript
                    </div>
                    <p className="mt-1 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3 font-display text-base italic text-[var(--ui-ink)]">
                      “{result.transcript || "No speech detected."}”
                    </p>
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink-secondary)]">
                      Psychometric Rationale
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
                      {result.rationale}
                    </p>
                  </div>
                </div>

                <div className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3">
                  <PsychometricRadarSvg psychometrics={result.psychometrics} />
                  <div className="mt-2 grid grid-cols-3 gap-2 text-center font-mono-tabular text-[11px]">
                    <div>
                      <span className="text-[var(--ui-ink-muted)]">τ Trauma</span>
                      <div className="font-semibold text-[var(--ui-ink)]">
                        {result.psychometrics.trauma.toFixed(2)}
                      </div>
                    </div>
                    <div>
                      <span className="text-[var(--ui-ink-muted)]">H Entropy</span>
                      <div className="font-semibold text-[var(--ui-ink)]">
                        {result.psychometrics.entropy.toFixed(2)}
                      </div>
                    </div>
                    <div>
                      <span className="text-[var(--ui-ink-muted)]">Stability</span>
                      <div className="font-semibold text-[var(--ui-ink)]">
                        {result.psychometrics.stability.toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-[var(--ui-border)] pt-4">
                <button
                  type="button"
                  onClick={() =>
                    launchIntoStudio(
                      {
                        label: result.label,
                        transcript: result.transcript,
                        psychometrics: result.psychometrics,
                        styleId: result.recommendedStyleId,
                        vocalStyle: result.recommendedVocalStyle,
                      },
                      false
                    )
                  }
                  className="btn-sheen inline-flex items-center gap-1.5 rounded-[var(--ui-radius-card)] bg-[var(--ui-inverse-bg)] px-4 py-2 text-xs font-semibold text-[var(--ui-inverse-ink)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)]"
                >
                  <Music className="h-3.5 w-3.5" />
                  <span>Compose Instrumental Score in Studio</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    launchIntoStudio(
                      {
                        label: result.label,
                        transcript: result.transcript,
                        psychometrics: result.psychometrics,
                        styleId: result.recommendedStyleId,
                        vocalStyle: result.recommendedVocalStyle,
                      },
                      true
                    )
                  }
                  className="btn-sheen inline-flex items-center gap-1.5 rounded-[var(--ui-radius-card)] bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Compose Sung Libretto Setting in Studio</span>
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Saved Voice Analyses History */}
      {visibleSavedAnalyses.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-2xl font-semibold text-[var(--ui-ink)]">
            Saved Voice Analyses (Firebase)
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {visibleSavedAnalyses.map((item, idx) => (
              <div
                key={item.id}
                style={{ "--stagger": Math.min(idx, 6) } as React.CSSProperties}
                className="arch-card arch-cascade-item flex flex-col justify-between rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-[var(--ui-ink)]">
                      {item.label}
                    </h3>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteVoiceAnalysis(item.id);
                        setSavedAnalyses((prev) =>
                          prev.filter((x) => x.id !== item.id)
                        );
                      }}
                      className="text-[var(--ui-ink-muted)] hover:text-[var(--ui-accent)]"
                      aria-label="Delete saved voice analysis"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-1 line-clamp-2 font-display text-sm italic text-[var(--ui-ink-secondary)]">
                    “{item.transcript}”
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[var(--ui-border)] pt-2.5">
                  <span className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                    τ={item.psychometrics.trauma.toFixed(2)} · H=
                    {item.psychometrics.entropy.toFixed(2)}
                  </span>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        launchIntoStudio(
                          {
                            label: item.label,
                            transcript: item.transcript,
                            psychometrics: item.psychometrics,
                          },
                          false
                        )
                      }
                      className="link-archival text-xs font-medium text-[var(--ui-ink)]"
                    >
                      Instrumental
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        launchIntoStudio(
                          {
                            label: item.label,
                            transcript: item.transcript,
                            psychometrics: item.psychometrics,
                          },
                          true
                        )
                      }
                      className="link-archival text-xs font-semibold text-[var(--ui-accent)]"
                    >
                      Sung
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
