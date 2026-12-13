"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { useUiTheme } from "@/context/AppProviders";
import { UI_THEMES } from "@/lib/ui-theme";
import borromeanLightImg from "@/assets/images/landing_borromean_light_1797175530417.jpg";
import borromeanObsidianImg from "@/assets/images/landing_borromean_obsidian_1797175529447.jpg";

const CORE_PILLARS = [
  {
    index: "01",
    title: "Psychometric Calculus",
    summary:
      "Formalizes Lacanian Four Discourses, Cybernetic GRU memory gates, Borromean coupling, and Thom cusp catastrophes directly into engraved contrapuntal notation.",
  },
  {
    index: "02",
    title: "Multi-Voice Orchestral Synthesis",
    summary:
      "Combines 15-instrument score-exact DSP, character-assigned dramatic vocals, Lyria cloud orchestration, and multi-pass AI Conservatory adjudication.",
  },
  {
    index: "03",
    title: "Diagnostic Observatory & Concert Film",
    summary:
      "Renders real-time psychometric wave topology, Thom fold surfaces, and Borromean ring tension alongside optional archival audio-visual film export.",
  },
];

export function LandingPortal() {
  const { uiTheme, setUiTheme } = useUiTheme();
  const [imageError, setImageError] = useState(false);

  const isObsidian = uiTheme === "obsidian";
  const heroAsset = isObsidian ? borromeanObsidianImg : borromeanLightImg;

  return (
    <div className="mx-auto max-w-[1380px] py-6 sm:py-10 lg:py-14">
      {/* Asymmetric Exhibition Hero */}
      <section className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-14">
        {/* Left: Monumental Typography, Descriptors & Enter Action */}
        <div className="flex flex-col justify-between lg:col-span-6">
          <div>
            <p className="font-mono-tabular text-xs font-medium tracking-[0.14em] text-[var(--ui-ink-muted)]">
              MPN Conservatory · The McKenney–Lacan Engine
            </p>

            <h1
              className="mt-4 font-display text-[clamp(2.75rem,4.8vw,4.5rem)] font-semibold leading-[1.03] tracking-tight text-[var(--ui-ink)]"
              style={{ textWrap: "balance" }}
            >
              Catastrophe &amp; Cadence
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--ui-ink-secondary)] sm:text-[17px]">
              Musical Psychometric Notation, Thom Fold Dynamics, Lacanian
              Discourse Calculus, and Multi-Voice Orchestral Synthesis—unified in
              an archival conservatory workstation.
            </p>

            {/* Primary CTA Row */}
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <Link
                href="/studio"
                className="group inline-flex items-center gap-2.5 whitespace-nowrap rounded-[var(--ui-radius-card)] bg-[var(--ui-accent)] px-7 py-3.5 text-sm font-semibold tracking-wide text-[var(--ui-accent-ink)] shadow-sm transition-all duration-150 hover:bg-[var(--ui-accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
              >
                <span>Enter Conservatory</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>

              <Link
                href="/observatory"
                className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-[var(--ui-ink-secondary)] underline decoration-[var(--ui-border-strong)] underline-offset-4 transition-colors hover:text-[var(--ui-ink)] hover:decoration-[var(--ui-accent)]"
              >
                <span>Diagnostic Observatory</span>
              </Link>

              <Link
                href="/scripts"
                className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-[var(--ui-ink-secondary)] underline decoration-[var(--ui-border-strong)] underline-offset-4 transition-colors hover:text-[var(--ui-ink)] hover:decoration-[var(--ui-accent)]"
              >
                <span>Play Archive</span>
              </Link>
            </div>
          </div>

          {/* Three Quiet Editorial Descriptors */}
          <div className="mt-12 grid grid-cols-1 gap-6 border-t border-[var(--ui-border)] pt-7 sm:grid-cols-3">
            {CORE_PILLARS.map((pillar) => (
              <div key={pillar.index} className="space-y-1.5">
                <div className="font-mono-tabular text-[11px] font-medium text-[var(--ui-accent-secondary)]">
                  {pillar.index}
                </div>
                <h2 className="font-display text-lg font-semibold leading-snug text-[var(--ui-ink)]">
                  {pillar.title}
                </h2>
                <p className="text-[13px] leading-relaxed text-[var(--ui-ink-secondary)]">
                  {pillar.summary}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Museum-Framed Sculptural Borromean Artwork */}
        <div className="flex flex-col lg:col-span-6">
          <div className="relative flex-1 overflow-hidden rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] shadow-[var(--ui-shadow-card)]">
            {!imageError ? (
              <Image
                src={heroAsset}
                alt="Sculptural interlocking Borromean rings dissolving into engraved five-line musical staves and harmonic standing waves"
                priority
                onError={() => setImageError(true)}
                className="h-full min-h-[340px] w-full object-cover transition-opacity duration-200 lg:min-h-[520px]"
              />
            ) : (
              <div className="flex h-full min-h-[380px] flex-col items-center justify-center bg-[var(--ui-surface-subtle)] p-10 text-center">
                <svg
                  viewBox="0 0 240 160"
                  className="h-36 w-52 text-[var(--ui-ink-muted)]"
                  aria-hidden="true"
                >
                  <circle
                    cx="98"
                    cy="72"
                    r="42"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx="142"
                    cy="72"
                    r="42"
                    fill="none"
                    stroke="var(--ui-accent)"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx="120"
                    cy="104"
                    r="42"
                    fill="none"
                    stroke="var(--ui-accent-secondary)"
                    strokeWidth="2.5"
                  />
                </svg>
                <p className="mt-4 font-display text-lg text-[var(--ui-ink)]">
                  Borromean Coupling &amp; Harmonic Manifold
                </p>
              </div>
            )}
          </div>
          <p className="mt-2.5 flex items-center justify-between gap-4 font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
            <span>
              Fig. 1 — Interlocking Real · Symbolic · Imaginary Manifold &amp;
              Five-Line Staff Wavefield
            </span>
            <span className="hidden shrink-0 sm:inline">
              Archival Paper Score Preserved
            </span>
          </p>
        </div>
      </section>

      {/* Live Aesthetic Preference Switcher Band */}
      <section
        aria-labelledby="studio-aesthetic-heading"
        className="mt-14 border-t border-[var(--ui-border)] pt-9"
      >
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono-tabular text-[11px] font-medium tracking-[0.12em] text-[var(--ui-ink-muted)]">
              Workspace Appearance Preference
            </p>
            <h2
              id="studio-aesthetic-heading"
              className="mt-1 font-display text-2xl font-semibold text-[var(--ui-ink)]"
            >
              Select Your Conservatory Environment
            </h2>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
            Switch instantaneously at any time from the header Appearance menu.
            Engraved multi-stave notation retains crisp paper legibility across
            all three studio environments.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {UI_THEMES.map((theme) => {
            const active = uiTheme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => setUiTheme(theme.id)}
                aria-pressed={active}
                className={`group flex flex-col justify-between rounded-[var(--ui-radius-card)] border p-5 text-left transition-all duration-150 ${
                  active
                    ? "border-[var(--ui-accent)] bg-[var(--ui-surface)] ring-1 ring-[var(--ui-accent)]"
                    : "border-[var(--ui-border)] bg-[var(--ui-surface)] hover:border-[var(--ui-border-strong)]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-display text-xl font-semibold text-[var(--ui-ink)]">
                      {theme.name}
                    </span>
                    <span
                      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        active
                          ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                          : "border-[var(--ui-border-strong)] text-transparent"
                      }`}
                    >
                      <Check className="h-3 w-3" />
                    </span>
                  </div>

                  <p className="mt-1 font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                    {theme.lineage}
                  </p>
                  <p className="mt-3 text-[13px] leading-relaxed text-[var(--ui-ink-secondary)]">
                    {theme.description}
                  </p>
                </div>

                {/* Tactile Studio Swatch Preview Bar */}
                <div className="mt-5 flex items-center justify-between border-t border-[var(--ui-border)] pt-3.5">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span
                      className="h-4 w-6 rounded-sm border border-black/15"
                      style={{ backgroundColor: theme.swatches.canvas }}
                      title="Studio Chrome"
                    />
                    <span
                      className="h-4 w-6 rounded-sm border border-black/15"
                      style={{ backgroundColor: theme.swatches.scorePaper }}
                      title="Engraved Score Paper"
                    />
                    <span
                      className="h-4 w-6 rounded-sm border border-black/15"
                      style={{ backgroundColor: theme.swatches.accent }}
                      title="Primary Accent"
                    />
                    <span
                      className="h-4 w-4 rounded-sm border border-black/15"
                      style={{ backgroundColor: theme.swatches.secondary }}
                      title="Secondary Accent"
                    />
                  </div>
                  <span className="font-mono-tabular text-[11px] font-medium text-[var(--ui-ink-secondary)]">
                    {active ? "Active Preference" : "Apply"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
