"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Captions,
  Globe,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useAuth } from "@/context/AppProviders";
import venueStageSpotlight from "@/assets/images/venue_stage_spotlight_1797284764550.jpg";
import venueRehearsalEnsemble from "@/assets/images/venue_rehearsal_ensemble_1797284764219.jpg";
import venueDramaticStage from "@/assets/images/venue_dramatic_stage_1797284766068.jpg";
import venueConservatoryLibrary from "@/assets/images/venue_conservatory_library_1797284766454.jpg";

function GoogleMark({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45c-.28 1.49-1.12 2.75-2.38 3.6v2.99h3.85c2.25-2.07 3.57-5.12 3.57-8.62Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.85-2.99c-1.07.72-2.44 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.28v3.08A11.99 11.99 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.25 14.28A7.2 7.2 0 0 1 4.87 12c0-.79.14-1.56.38-2.28V6.64H1.28A12 12 0 0 0 0 12c0 1.94.46 3.78 1.28 5.36l3.97-3.08Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A11.99 11.99 0 0 0 1.28 6.64l3.97 3.08C6.2 6.87 8.86 4.75 12 4.75Z"
      />
    </svg>
  );
}

const WALKTHROUGH_NARRATOR_VOICE = "Kore" as const;

interface WalkthroughAct {
  id:
    | "act1-calculus"
    | "act2-ensemble"
    | "act3-observatory"
    | "act4-invitation";
  index: string;
  title: string;
  subtitle: string;
  durationLabel: string;
  shotLabels: [string, string, string, string];
  videoSrc: string;
  defaultAudioSrc: string;
  posterSrc: string;
  voicePersona: typeof WALKTHROUGH_NARRATOR_VOICE;
  transcripts: Record<string, string>;
  motionPrompt: string;
}

const WALKTHROUGH_ACTS: WalkthroughAct[] = [
  {
    id: "act1-calculus",
    index: "01",
    title: "The Stage & The Score",
    subtitle: "From written dialogue to living orchestral notation",
    durationLabel: "0:30 · 4 Scenes",
    shotLabels: [
      "I. Proscenium Opening",
      "II. Archival Score Engraving",
      "III. Catastrophe Fold",
      "IV. Ensemble Swell",
    ],
    videoSrc: "/assets/walkthrough/act1-calculus.mp4",
    defaultAudioSrc: "/assets/walkthrough/act1-calculus.m4a?v=3",
    posterSrc: venueStageSpotlight.src,
    voicePersona: WALKTHROUGH_NARRATOR_VOICE,
    transcripts: {
      en: "Every great production begins in stillness—a single page of dialogue, waiting to be heard. Inside this conservatory, your dramatic text is read with the care of a dramaturg, sensing every quiet hesitation, rising confrontation, and emotional turning point until the scene unfolds across a full, living orchestral score.",
      nl: "Elke grote voorstelling begint in stilte—een enkele bladzijde dialoog, wachtend om gehoord te worden. In dit conservatorium wordt uw toneeltekst gelezen met de aandacht van een dramaturg, totdat de scène zich ontvouwt in een levende orkestpartituur.",
      de: "Jede große Inszenierung beginnt in der Stille—eine einzelne Seite Dialog, die darauf wartet, gehört zu werden. In diesem Konservatorium wird Ihr dramatischer Text mit der Sorgfalt eines Dramaturgen gelesen, bis jede Spannung als lebendige Orchesterpartitur erklingt.",
      fr: "Toute grande œuvre scénique naît dans le silence—une simple page de dialogue qui attend d'être entendue. Dans ce conservatoire, votre texte est lu avec l'écoute d'un dramaturge, prenant vie dans une véritable partition orchestrale.",
      it: "Ogni grande messa in scena nasce nel silenzio—una sola pagina di dialogo in attesa di prendere voce. In questo conservatorio il vostro testo viene letto con la sensibilità di un drammaturgo, fino a trasformarsi in una partitura orchestrale viva.",
      es: "Toda gran obra escénica comienza en el silencio—una sola página de diálogo esperando ser escuchada. En este conservatorio, su texto dramático se lee con la sensibilidad de un dramaturgo hasta desplegarse en una partitura orquestal viva.",
    },
    motionPrompt:
      "Slow architectural cinema dolly forward down the center aisle of a grand oak concert hall toward the illuminated grand piano and conductor podium beneath a single silver-white theatrical beam. 35mm medium-format elegance, zero text.",
  },
  {
    id: "act2-ensemble",
    index: "02",
    title: "Living Ensemble & Voices",
    subtitle: "Seventeen musical traditions and casts in six languages",
    durationLabel: "0:26 · 4 Scenes",
    shotLabels: [
      "I. Sunlit Chamber Rehearsal",
      "II. Resident Instruments",
      "III. Dramatic Vocal Stage",
      "IV. Grand Hall Pullback",
    ],
    videoSrc: "/assets/walkthrough/act2-ensemble.mp4?v=2",
    defaultAudioSrc: "/assets/walkthrough/act2-ensemble.m4a?v=3",
    posterSrc: venueRehearsalEnsemble.src,
    voicePersona: WALKTHROUGH_NARRATOR_VOICE,
    transcripts: {
      en: "Music alone is only half the theater. Listen as seventeen distinct musical traditions—from Baroque chamber strings to midnight jazz noir—cast their own authentic instruments automatically, while up to sixteen character voices step forward to speak your lines or sing them aloud in six European languages.",
      nl: "Muziek alleen is slechts de helft van het theater. Luister hoe zeventien muzikale tradities automatisch hun authentieke instrumenten bezetten, terwijl zestien karakterstemmen uw tekst spreken of zingen in zes talen.",
      de: "Musik allein ist nur die halbe Bühne. Hören Sie, wie siebzehn musikalische Traditionen automatisch ihre authentischen Instrumente besetzen, während bis zu sechzehn Rollenstimmen Ihren Text in sechs Sprachen sprechen oder singen.",
      fr: "La musique seule n'est que la moitié du théâtre. Écoutez dix-sept traditions musicales réunir automatiquement leurs véritables instruments, tandis que jusqu'à seize voix interprètent ou chantent vos répliques en six langues.",
      it: "La musica da sola è soltanto metà del teatro. Ascoltate diciassette tradizioni musicali scegliere automaticamente i propri strumenti autentici, mentre fino a sedici voci recitano o cantano il vostro testo in sei lingue.",
      es: "La música por sí sola es apenas la mitad del teatro. Escuche cómo diecisiete tradiciones musicales reúnen automáticamente sus instrumentos auténticos, mientras hasta dieciséis voces interpretan o cantan sus líneas en seis idiomas.",
    },
    motionPrompt:
      "Gentle lateral documentary tracking shot across a sunlit European conservatory stage as a string quartet and concert pianist rehearse in quiet absorption, natural silver daylight on pale oak floors, zero text.",
  },
  {
    id: "act3-observatory",
    index: "03",
    title: "Behind the Curtain",
    subtitle: "Emotional architecture and your private conservatory archive",
    durationLabel: "0:25 · 4 Scenes",
    shotLabels: [
      "I. Backstage Spotlight",
      "II. Thom Fold Manifold",
      "III. Conservatory Archive",
      "IV. The Vaulted Gallery",
    ],
    videoSrc: "/assets/walkthrough/act3-observatory.mp4?v=2",
    defaultAudioSrc: "/assets/walkthrough/act3-observatory.m4a?v=3",
    posterSrc: venueDramaticStage.src,
    voicePersona: WALKTHROUGH_NARRATOR_VOICE,
    transcripts: {
      en: "Step behind the curtain to study the hidden emotional architecture of every scene, trace how dramatic pressure gathers and resolves, and preserve every score and rehearsal take in your own private archive. Admission is complimentary with your Google account—the house is open whenever you are ready to begin.",
      nl: "Stap achter het doek om de verborgen emotionele architectuur van elke scène te bestuderen, zie hoe dramatische spanning zich opbouwt en oplost, en bewaar elke partituur veilig in uw eigen privéarchief.",
      de: "Treten Sie hinter den Vorhang, um die verborgene emotionale Architektur jeder Szene zu studieren, verfolgen Sie, wie dramatische Spannung wächst und sich löst, und bewahren Sie jede Partitur sicher in Ihrem persönlichen Archiv.",
      fr: "Passez côté coulisses pour observer l'architecture émotionnelle de chaque scène, suivre comment la tension dramatique s'élève puis se dénoue, et conserver chaque partition dans vos archives privées.",
      it: "Entrate dietro le quinte per osservare l'architettura emotiva di ogni scena, seguire l'ascesa e la risoluzione della tensione drammatica e custodire ogni partitura nel vostro archivio privato.",
      es: "Adéntrese entre bastidores para estudiar la arquitectura emocional de cada escena, observar cómo crece y se resuelve la tensión dramática, y conservar cada partitura en su archivo privado.",
    },
    motionPrompt:
      "Poetic slow cinematic push-in across a dark timber black-box theater stage toward an actor's open play script and brushed-silver condenser microphone bathed in cool angled stage light, National Theatre London cinema atmosphere, zero text.",
  },
  {
    id: "act4-invitation",
    index: "04",
    title: "Welcome to MPN Conservatory",
    subtitle: "Introducing the house and your complimentary invitation inside",
    durationLabel: "0:22 · Finale",
    shotLabels: [
      "I. The Grand Welcome",
      "II. Conductor's Desk",
      "III. Living Performance",
      "IV. The Stage Awaits",
    ],
    videoSrc: "/assets/walkthrough/act4-invitation.mp4?v=2",
    defaultAudioSrc: "/assets/walkthrough/act4-invitation.m4a?v=3",
    posterSrc: venueConservatoryLibrary.src,
    voicePersona: WALKTHROUGH_NARRATOR_VOICE,
    transcripts: {
      en: "This is MPN Conservatory—where your written scenes are studied, scored across seventeen musical traditions, and performed aloud in six languages. Sign in free with your Google account, and step inside whenever you are ready.",
      nl: "Dit is MPN Conservatory—waar uw geschreven scènes worden bestudeerd, georkestreerd in zeventien muzikale tradities en uitgevoerd in zes talen. Log kosteloos in met uw Google-account en treed binnen wanneer u er klaar voor bent.",
      de: "Dies ist das MPN Conservatory—wo Ihre geschriebenen Szenen studiert, in siebzehn musikalischen Traditionen orchestriert und in sechs Sprachen zum Leben erweckt werden. Melden Sie sich kostenlos mit Ihrem Google-Konto an und treten Sie ein, wann immer Sie bereit sind.",
      fr: "Voici MPN Conservatory—où vos scènes écrites sont étudiées, orchestrées selon dix-sept traditions musicales et interprétées en six langues. Connectez-vous gratuitement avec votre compte Google et entrez dès que vous êtes prêt.",
      it: "Questo è MPN Conservatory—dove le vostre scene scritte vengono studiate, orchestrate in diciassette tradizioni musicali e interpretate in sei lingue. Accedete gratuitamente con il vostro account Google ed entrate quando siete pronti.",
      es: "Esto es MPN Conservatory—donde sus escenas escritas se estudian, se orquestan en diecisiete tradiciones musicales y cobran vida en seis idiomas. Inicie sesión gratis con su cuenta de Google y entre cuando esté listo.",
    },
    motionPrompt:
      "Majestic slow cinema push-in down a grand fluted-oak concert hall toward the illuminated center stage as warm daylight and silver spotlight welcome the viewer inside, poised 35mm finale, zero text.",
  },
];

const NARRATION_LANGUAGES = [
  { id: "en", label: "EN", full: "English" },
  { id: "nl", label: "NL", full: "Nederlands" },
  { id: "de", label: "DE", full: "Deutsch" },
  { id: "fr", label: "FR", full: "Français" },
  { id: "it", label: "IT", full: "Italiano" },
  { id: "es", label: "ES", full: "Español" },
] as const;

export function WalkthroughCinemaTheater() {
  const router = useRouter();
  const { user, signIn } = useAuth();

  const [activeIdx, setActiveIdx] = useState(0);
  const [language, setLanguage] = useState<string>("en");
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [showCaptions, setShowCaptions] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [activeShotIdx, setActiveShotIdx] = useState(0);
  const [showClosingCta, setShowClosingCta] = useState(false);
  const [signingInFromFilm, setSigningInFromFilm] = useState(false);
  const [synthesizingAudio, setSynthesizingAudio] = useState(false);
  const [synthesizingVideo, setSynthesizingVideo] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  const [audioCache, setAudioCache] = useState<Record<string, string>>({});
  const [customVideoCache, setCustomVideoCache] = useState<
    Record<string, string>
  >({});

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const autoAdvancePendingRef = useRef(false);
  const fallbackAttemptedRef = useRef<Record<string, boolean>>({});

  const act = WALKTHROUGH_ACTS[activeIdx] ?? WALKTHROUGH_ACTS[0];
  const isFinaleAct = activeIdx === WALKTHROUGH_ACTS.length - 1;
  const audioKey = `${act.id}:${language}`;
  const currentAudioSrc =
    audioCache[audioKey] ?? (language === "en" ? act.defaultAudioSrc : "");
  const currentVideoSrc = customVideoCache[act.id] ?? act.videoSrc;
  const currentTranscript = act.transcripts[language] ?? act.transcripts.en;

  const selectAct = (nextIdx: number, autoStart = false) => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
    autoAdvancePendingRef.current = autoStart;
    setActiveIdx(nextIdx);
    setAudioProgress(0);
    setActiveShotIdx(0);
    setShowClosingCta(false);
    setIsPlaying(autoStart);
    setStatusError(null);
  };

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const fetchLocalizedNarration = async (
    targetAct: WalkthroughAct,
    targetLang: string,
    includeVideo = false
  ): Promise<{ audioUrl: string; videoUrl: string | null } | null> => {
    setStatusError(null);
    if (includeVideo) {
      setSynthesizingVideo(true);
    } else {
      setSynthesizingAudio(true);
    }
    try {
      const res = await fetch("/api/walkthrough/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chapterId: targetAct.id,
          language: targetLang,
          voice: targetAct.voicePersona,
          generateVideo: includeVideo,
          motionPrompt: targetAct.motionPrompt,
        }),
      });
      const data = (await res.json()) as {
        audioDataUrl?: string;
        videoDataUrl?: string | null;
        error?: string;
      };
      if (!res.ok || !data.audioDataUrl) {
        setStatusError(
          data.error || "Unable to prepare the live audio guide at this moment."
        );
        return null;
      }

      const key = `${targetAct.id}:${targetLang}`;
      const preserveMasteredEnglish = includeVideo && targetLang === "en";
      if (!preserveMasteredEnglish) {
        setAudioCache((prev) => ({ ...prev, [key]: data.audioDataUrl! }));
      }
      if (data.videoDataUrl) {
        setCustomVideoCache((prev) => ({
          ...prev,
          [targetAct.id]: data.videoDataUrl!,
        }));
      }
      return {
        audioUrl: preserveMasteredEnglish
          ? targetAct.defaultAudioSrc
          : data.audioDataUrl,
        videoUrl: data.videoDataUrl ?? null,
      };
    } catch {
      setStatusError("Unable to reach the screening room audio guide.");
      return null;
    } finally {
      setSynthesizingAudio(false);
      setSynthesizingVideo(false);
    }
  };

  const startSynchronizedPlayback = async (
    overrideAudioSrc?: string,
    targetActOverride?: WalkthroughAct
  ) => {
    const targetAct = targetActOverride ?? act;
    const vid = videoRef.current;
    const aud = audioRef.current;
    const targetKey = `${targetAct.id}:${language}`;
    const srcToPlay =
      overrideAudioSrc ||
      audioCache[targetKey] ||
      (language === "en" ? targetAct.defaultAudioSrc : "");

    setShowClosingCta(false);
    setStatusError(null);

    if (!srcToPlay && language !== "en") {
      const generated = await fetchLocalizedNarration(targetAct, language, false);
      if (!generated) return;
      await startSynchronizedPlayback(generated.audioUrl, targetAct);
      return;
    }

    // Start audio and video synchronously within the same user-gesture tick
    // so mobile Safari/Chrome never block the voiceover track.
    let audioPlayPromise: Promise<void> | null = null;
    if (aud && srcToPlay) {
      const currentAttrSrc = aud.getAttribute("src") || "";
      if (currentAttrSrc !== srcToPlay) {
        aud.src = srcToPlay;
        aud.load();
      }
      if (aud.ended || (aud.duration && aud.currentTime >= aud.duration - 0.25)) {
        aud.currentTime = 0;
      }
      aud.muted = isMuted;
      audioPlayPromise = aud.play();
    }

    let videoPlayPromise: Promise<void> | null = null;
    if (vid) {
      if (vid.ended || (vid.duration && vid.currentTime >= vid.duration - 0.25)) {
        vid.currentTime = 0;
      }
      videoPlayPromise = vid.play();
    }

    const [audioResult] = await Promise.allSettled([
      audioPlayPromise ?? Promise.resolve(),
      videoPlayPromise ?? Promise.resolve(),
    ]);

    if (
      audioResult.status === "rejected" &&
      !overrideAudioSrc &&
      !fallbackAttemptedRef.current[targetKey]
    ) {
      const errName =
        audioResult.reason instanceof Error ? audioResult.reason.name : "";
      if (errName !== "NotAllowedError" && errName !== "AbortError") {
        fallbackAttemptedRef.current[targetKey] = true;
        const generated = await fetchLocalizedNarration(
          targetAct,
          language,
          false
        );
        if (generated) {
          await startSynchronizedPlayback(generated.audioUrl, targetAct);
          return;
        }
      }
    }

    setIsPlaying(true);
  };

  useEffect(() => {
    const vid = videoRef.current;
    const aud = audioRef.current;
    if (!vid) return;
    vid.load();
    if (autoAdvancePendingRef.current) {
      autoAdvancePendingRef.current = false;
      const nextAct = WALKTHROUGH_ACTS[activeIdx];
      if (aud && nextAct) {
        const nextKey = `${nextAct.id}:${language}`;
        const nextSrc =
          audioCache[nextKey] ||
          (language === "en" ? nextAct.defaultAudioSrc : "");
        if (nextSrc) {
          aud.src = nextSrc;
          aud.load();
        }
      }
      void startSynchronizedPlayback(undefined, nextAct);
    } else {
      aud?.load();
      if (isPlaying) {
        void vid.play().catch(() => {});
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentVideoSrc, activeIdx]);

  const pauseSynchronizedPlayback = () => {
    videoRef.current?.pause();
    audioRef.current?.pause();
    setIsPlaying(false);
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      pauseSynchronizedPlayback();
    } else {
      void startSynchronizedPlayback();
    }
  };

  const handleRestartAct = () => {
    setShowClosingCta(false);
    if (videoRef.current) videoRef.current.currentTime = 0;
    if (audioRef.current) audioRef.current.currentTime = 0;
    setAudioProgress(0);
    setActiveShotIdx(0);
    void startSynchronizedPlayback();
  };

  const handleReplayFullFilm = () => {
    selectAct(0, true);
  };

  const handleFilmGoogleSignIn = async () => {
    setSigningInFromFilm(true);
    try {
      const ok = await signIn();
      if (ok) {
        router.push("/studio");
      }
    } finally {
      setSigningInFromFilm(false);
    }
  };

  const handleSeekShot = (shotIndex: number) => {
    const fraction = shotIndex / 4;
    const vid = videoRef.current;
    const aud = audioRef.current;
    setShowClosingCta(false);
    if (vid && vid.duration && Number.isFinite(vid.duration)) {
      vid.currentTime = fraction * vid.duration;
    }
    if (aud && aud.duration && Number.isFinite(aud.duration)) {
      aud.currentTime = fraction * aud.duration;
    }
    setActiveShotIdx(shotIndex);
    setAudioProgress(fraction * 100);
    if (!isPlaying) {
      void startSynchronizedPlayback();
    }
  };

  const handleLanguageSelect = async (nextLang: string) => {
    if (nextLang === language) return;
    const wasPlaying = isPlaying;
    pauseSynchronizedPlayback();
    setLanguage(nextLang);
    setAudioProgress(0);
    setActiveShotIdx(0);
    setShowClosingCta(false);
    setStatusError(null);

    const nextKey = `${act.id}:${nextLang}`;
    const existingSrc =
      nextLang === "en" ? act.defaultAudioSrc : audioCache[nextKey];

    if (existingSrc) {
      if (wasPlaying) {
        await startSynchronizedPlayback(existingSrc);
      }
      return;
    }

    const generated = await fetchLocalizedNarration(act, nextLang, false);
    if (generated) {
      await startSynchronizedPlayback(generated.audioUrl);
    }
  };

  const handleRegenerateFilm = async () => {
    pauseSynchronizedPlayback();
    const generated = await fetchLocalizedNarration(act, language, true);
    if (generated) {
      await startSynchronizedPlayback(generated.audioUrl);
    }
  };

  return (
    <section
      id="walkthrough-cinema"
      data-testid="walkthrough-cinema"
      aria-labelledby="walkthrough-cinema-heading"
      className="w-full scroll-mt-14 bg-[#0c0d10] py-16 text-[#f5f4f0] sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-[1120px] px-6 sm:px-8 lg:px-10">
        {/* Quiet Monochrome Screening Room Header */}
        <div className="flex flex-col justify-between gap-6 border-b border-white/12 pb-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium tracking-wide text-white/50">
              The Screening Room · Four-Chapter Documentary Film
            </p>
            <h2
              id="walkthrough-cinema-heading"
              className="mt-2 font-display text-3xl font-normal tracking-tight text-[#f8f7f4] sm:text-[2.6rem] sm:leading-[1.08]"
              style={{ textWrap: "balance" }}
            >
              A Guided Film Through the House
            </h2>
          </div>

          {/* Minimalist 6-Language Audio Guide Strip */}
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs text-white/50">
              <Globe className="h-3.5 w-3.5" />
              <span>Audio Guide</span>
            </span>
            <div
              role="group"
              aria-label="Audio guide language"
              className="inline-flex items-center gap-1 border-l border-white/15 pl-3"
            >
              {NARRATION_LANGUAGES.map((lang) => {
                const active = language === lang.id;
                return (
                  <button
                    key={lang.id}
                    type="button"
                    title={lang.full}
                    disabled={synthesizingAudio || synthesizingVideo}
                    onClick={() => void handleLanguageSelect(lang.id)}
                    className={`px-2 py-1 font-mono-tabular text-[11px] transition-colors ${
                      active
                        ? "bg-white font-semibold text-[#0c0d10]"
                        : "text-white/55 hover:text-white"
                    } disabled:opacity-45`}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Full-Width 16:9 Multi-Shot Widescreen Cinema Stage (Zero Looping!) */}
        <div className="mt-7 overflow-hidden border border-white/12 bg-black">
          <div className="relative aspect-video w-full overflow-hidden">
            <video
              ref={videoRef}
              src={currentVideoSrc}
              poster={act.posterSrc}
              muted
              playsInline
              preload="metadata"
              data-testid="walkthrough-video"
              onClick={handleTogglePlay}
              onTimeUpdate={(e) => {
                const el = e.currentTarget;
                if (el.duration && Number.isFinite(el.duration)) {
                  const pct = el.currentTime / el.duration;
                  setActiveShotIdx(Math.min(3, Math.floor(pct * 4)));
                }
              }}
              className="h-full w-full cursor-pointer object-cover"
            />

            <audio
              ref={audioRef}
              src={currentAudioSrc || undefined}
              preload="auto"
              data-testid="walkthrough-audio"
              onTimeUpdate={(e) => {
                const el = e.currentTarget;
                if (el.duration && Number.isFinite(el.duration)) {
                  setAudioProgress((el.currentTime / el.duration) * 100);
                }
              }}
              onEnded={() => {
                setAudioProgress(100);
                videoRef.current?.pause();
                if (activeIdx < WALKTHROUGH_ACTS.length - 1) {
                  // Seamless automatic progression through all 4 chapters into the Finale
                  selectAct(activeIdx + 1, true);
                } else {
                  setIsPlaying(false);
                  setShowClosingCta(true);
                }
              }}
            />

            {/* Centered Play Invitation Overlay (Absolute, No Position Override) */}
            {!isPlaying &&
              !showClosingCta &&
              !synthesizingAudio &&
              !synthesizingVideo && (
                <button
                  type="button"
                  data-testid="walkthrough-play-overlay"
                  onClick={handleTogglePlay}
                  aria-label={`Play Act ${act.index}: ${act.title}`}
                  className="absolute left-1/2 top-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 items-center gap-3 rounded-full border border-white/45 bg-black/65 px-7 py-3.5 text-sm font-medium tracking-wide text-white backdrop-blur-md transition-all hover:scale-[1.02] hover:border-white hover:bg-black/80"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Play Film · {act.title}</span>
                </button>
              )}

            {/* Finale Closing Invitation Curtain (Appears at the conclusion of Act 04) */}
            {showClosingCta && !synthesizingAudio && !synthesizingVideo && (
              <div
                data-testid="walkthrough-closing-cta"
                className="velvet-modal absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/82 px-6 text-center backdrop-blur-md sm:px-12"
              >
                <p className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-white/60">
                  The House Is Open
                </p>
                <h3 className="mt-3 max-w-2xl font-display text-3xl font-normal tracking-tight text-[#f8f7f4] sm:text-4xl lg:text-5xl">
                  Welcome to MPN Conservatory
                </h3>
                <p className="mt-4 max-w-xl text-xs leading-relaxed text-white/75 sm:text-sm">
                  Analyze written plays and screenplays, orchestrate across
                  seventeen musical traditions, and hear sixteen dramatic voices
                  in six languages—preserved privately under your Google account
                  at no cost.
                </p>
                <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
                  {user ? (
                    <Link
                      href="/studio"
                      className="btn-sheen group inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap bg-[#f8f7f4] px-7 py-3.5 text-sm font-semibold text-[#111214] hover:bg-white"
                    >
                      <span>Enter Conservatory Studio</span>
                      <ArrowRight className="arrow-glide h-4 w-4" />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      data-testid="walkthrough-cta-signin-btn"
                      disabled={signingInFromFilm}
                      onClick={() => void handleFilmGoogleSignIn()}
                      className="btn-sheen group inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap bg-[#f8f7f4] px-7 py-3.5 text-sm font-semibold text-[#111214] hover:bg-white disabled:opacity-60"
                    >
                      <GoogleMark className="h-4 w-4 shrink-0" />
                      <span>
                        {signingInFromFilm
                          ? "Opening Google Sign-In…"
                          : "Sign in Free with Google"}
                      </span>
                      <ArrowRight className="arrow-glide h-4 w-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleReplayFullFilm}
                    className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap border border-white/30 bg-white/5 px-5 py-3.5 text-xs font-medium text-white transition-colors hover:border-white hover:bg-white/10"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Replay Full Film</span>
                  </button>
                </div>
              </div>
            )}

            {/* Live Synthesis Status Overlay */}
            {(synthesizingAudio || synthesizingVideo) && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/65 backdrop-blur-sm">
                <Loader2 className="h-7 w-7 animate-spin text-white" />
                <p className="mt-3 text-xs tracking-wide text-white/85">
                  {synthesizingVideo
                    ? "Filming a fresh architectural study…"
                    : `Preparing ${NARRATION_LANGUAGES.find((l) => l.id === language)?.full} audio guide…`}
                </p>
              </div>
            )}

            {/* Quiet Documentary Caption Line (Off by default; toggled via transport icon) */}
            {!showClosingCta && showCaptions && (
              <div
                data-testid="walkthrough-captions"
                className="pointer-events-none absolute inset-x-0 bottom-0 px-6 pb-5 pt-16 sm:px-9 sm:pb-6"
                style={{
                  background:
                    "linear-gradient(to top, rgba(8, 9, 12, 0.9) 0%, rgba(8, 9, 12, 0.48) 60%, transparent 100%)",
                }}
              >
                <p
                  key={`${act.id}-${language}`}
                  className="tab-crossfade max-w-3xl text-xs leading-relaxed text-white/92 sm:text-sm"
                >
                  {currentTranscript}
                </p>
              </div>
            )}
          </div>

          {/* 4-Shot Continuous Editorial Progress Timeline */}
          <div className="grid grid-cols-4 gap-px bg-white/10">
            {act.shotLabels.map((shotLabel, idx) => {
              const segmentStart = idx * 25;
              const segmentFill = Math.max(
                0,
                Math.min(100, ((audioProgress - segmentStart) / 25) * 100)
              );
              const isCurrent = activeShotIdx === idx;
              return (
                <button
                  key={shotLabel}
                  type="button"
                  onClick={() => handleSeekShot(idx)}
                  className="group relative bg-[#121318] px-3 py-2 text-left transition-colors hover:bg-[#191b22]"
                >
                  <div className="absolute inset-x-0 top-0 h-[2px] bg-white/10">
                    <div
                      className="h-full bg-white transition-[width] duration-150"
                      style={{ width: `${segmentFill}%` }}
                    />
                  </div>
                  <span
                    className={`block truncate font-mono-tabular text-[10px] transition-colors ${
                      isCurrent
                        ? "text-white"
                        : "text-white/45 group-hover:text-white/80"
                    }`}
                  >
                    {shotLabel}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Minimal Monochrome Cinema Transport Strip */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 bg-[#121318] px-5 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                data-testid="walkthrough-play-btn"
                disabled={synthesizingAudio || synthesizingVideo}
                onClick={handleTogglePlay}
                className="btn-sheen inline-flex shrink-0 items-center gap-2 whitespace-nowrap bg-white px-4 py-2 text-xs font-semibold text-[#0c0d10] hover:bg-white/90 disabled:opacity-50"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Play Film &amp; Voice</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleRestartAct}
                disabled={synthesizingAudio || synthesizingVideo}
                title="Restart chapter"
                className="inline-flex h-8 w-8 items-center justify-center border border-white/15 text-white/70 transition-colors hover:border-white/40 hover:text-white disabled:opacity-45"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setIsMuted((prev) => !prev)}
                aria-label={isMuted ? "Unmute narration" : "Mute narration"}
                title={isMuted ? "Unmute narration" : "Mute narration"}
                className="inline-flex h-8 w-8 items-center justify-center border border-white/15 text-white/70 transition-colors hover:border-white/40 hover:text-white"
              >
                {isMuted ? (
                  <VolumeX className="h-3.5 w-3.5" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" />
                )}
              </button>

              <button
                type="button"
                data-testid="walkthrough-captions-toggle"
                onClick={() => setShowCaptions((prev) => !prev)}
                aria-pressed={showCaptions}
                aria-label={showCaptions ? "Hide captions" : "Show captions"}
                title={showCaptions ? "Hide captions" : "Show captions"}
                className={`inline-flex h-8 w-8 items-center justify-center border transition-colors ${
                  showCaptions
                    ? "border-white bg-white text-[#0c0d10]"
                    : "border-white/15 text-white/70 hover:border-white/40 hover:text-white"
                }`}
              >
                <Captions className="h-3.5 w-3.5" />
              </button>

              <span className="hidden font-mono-tabular text-[11px] text-white/45 sm:inline">
                {act.durationLabel}
              </span>
            </div>

            <div className="flex items-center gap-4">
              {isFinaleAct && !showClosingCta && (
                <button
                  type="button"
                  onClick={() => void handleFilmGoogleSignIn()}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-white transition-colors hover:text-white/80"
                >
                  <span>Enter Conservatory Free</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}

              <button
                type="button"
                disabled={synthesizingAudio || synthesizingVideo}
                onClick={() => void handleRegenerateFilm()}
                className="inline-flex items-center gap-1.5 text-xs text-white/60 transition-colors hover:text-white disabled:opacity-45"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Compose Fresh Film Study</span>
              </button>
            </div>
          </div>
        </div>

        {statusError && (
          <p
            role="alert"
            className="mt-3 border border-white/25 bg-white/10 px-4 py-2.5 text-xs text-[#f4f4f5]"
          >
            {statusError}
          </p>
        )}

        {/* Horizontal Four-Chapter Programme Strip Underneath Screen */}
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {WALKTHROUGH_ACTS.map((item, idx) => {
            const selected = idx === activeIdx;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`walkthrough-act-${item.index}`}
                onClick={() => selectAct(idx, false)}
                aria-pressed={selected}
                className={`group border-t pt-4 text-left transition-colors ${
                  selected
                    ? "border-white text-white"
                    : "border-white/15 text-white/55 hover:border-white/45 hover:text-white/90"
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono-tabular text-[11px] text-white/45">
                      {item.index}
                    </span>
                    <span className="font-display text-lg font-normal leading-snug tracking-tight">
                      {item.title}
                    </span>
                  </div>
                </div>
                <div className="mt-1 pl-6 font-mono-tabular text-[10px] text-white/40">
                  {item.durationLabel}
                </div>
                <p className="mt-1.5 pl-6 text-xs leading-relaxed text-white/55">
                  {item.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
