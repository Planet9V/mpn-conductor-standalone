"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useStudio } from "@/context/AppProviders";
import { StudioAuthGate } from "@/components/StudioAuthGate";
import {
  HistoricalEpochComparator,
  type AcademyTabId,
} from "@/components/HistoricalEpochComparator";
import { ResumeWorkRibbon } from "@/components/ResumeWorkRibbon";

interface AcademySeed {
  title?: string;
  text?: string;
}

function EpochsAcademyInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const studio = useStudio();

  const bookParam = searchParams.get("book") || undefined;
  const chapterRaw = Number(searchParams.get("chapter"));
  const chapterParam =
    Number.isFinite(chapterRaw) && chapterRaw > 0 ? Math.floor(chapterRaw) : undefined;
  const tabParam = searchParams.get("tab");
  const initialTab: AcademyTabId | undefined =
    tabParam === "timeline" || tabParam === "mode_lab" || tabParam === "compare"
      ? tabParam
      : bookParam
      ? "compare"
      : undefined;

  const [sessionSeed, setSessionSeed] = useState<AcademySeed>({});

  useEffect(() => {
    if (bookParam) return;
    try {
      const raw = sessionStorage.getItem("mpn_academy_seed");
      if (!raw) return;
      const parsed = JSON.parse(raw) as AcademySeed;
      if (parsed && typeof parsed.text === "string" && parsed.text.trim()) {
        setSessionSeed({
          title: typeof parsed.title === "string" ? parsed.title : undefined,
          text: parsed.text,
        });
      }
      sessionStorage.removeItem("mpn_academy_seed");
    } catch {
      // Ignore invalid handoff state
    }
  }, [bookParam]);

  return (
    <StudioAuthGate workspaceLabel="Church Music Evolution & Modal Academy">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] pb-3">
          <div>
            <p className="font-mono-tabular text-[11px] font-semibold text-[var(--ui-accent)]">
              Church Music &amp; Modal Study
            </p>
            <h1 className="font-display text-3xl font-semibold text-[var(--ui-ink)]">
              Evolution of Church Music &amp; Modal Study
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/scripts"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 text-xs font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Scripts Library</span>
            </Link>
            <Link
              href="/studio"
              className="inline-flex min-h-[38px] items-center rounded bg-[var(--ui-accent)] px-3 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
            >
              Open Studio
            </Link>
          </div>
        </div>

        <ResumeWorkRibbon currentPath="/epochs" />

        <HistoricalEpochComparator
          standaloneAcademy
          initialTab={initialTab}
          initialBookSlug={bookParam}
          initialChapter={chapterParam}
          initialTitle={sessionSeed.title}
          initialText={sessionSeed.text}
          onConductEpoch={(payload) => {
            studio.loadPlayIntoStudio({
              id: null,
              title: payload.title,
              author: payload.author,
              theme: payload.theme,
              playIntro: payload.playIntro,
              playSetting: payload.playSetting,
              scenes: payload.scenes,
              initialSceneIndex: 0,
              styleId: payload.styleId,
              keyRoot: payload.keyRoot,
              timeSignature: payload.timeSignature,
              singText: payload.singText,
              vocalStyle: payload.vocalStyle,
              psychometrics: payload.psychometrics,
              actors: payload.actors,
            });
            router.push("/studio");
          }}
        />
      </div>
    </StudioAuthGate>
  );
}

export default function EpochsAcademyPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-[var(--ui-ink-muted)]">
          Loading Academy workspace…
        </div>
      }
    >
      <EpochsAcademyInner />
    </Suspense>
  );
}
