"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const QUICK_START_STEPS = [
  {
    num: "01",
    title: "Choose or Import Source Text",
    href: "/scripts",
    linkLabel: "Open Scripts",
    body: "Open the unified Library to pick a canonical play, import your own script (.txt, .md, screenplay — up to 2,000,000 characters), or browse all 66 books of the complete public-domain KJV Bible (1,189 chapters, 31,102 verses). Recent works appear in the Recently Opened strip.",
  },
  {
    num: "02",
    title: "Compare Eras & Modes in the Academy",
    href: "/epochs",
    linkLabel: "Open Academy",
    body: "Explore six historical eras from Ancient Greek tetrachords to Modern Modal harmony, audition Dorian vs Phrygian in the Mode Lab, and compare any full Bible chapter side-by-side with sticky era headers, Expand full chapter, Copy Link, and Copy Text.",
  },
  {
    num: "03",
    title: "Configure a Score with the 4-Step Wizard",
    href: "/mpn-conductor",
    linkLabel: "Open Wizard",
    body: "Step through script intake, cast & DISC instrument allocation, Historical Epoch & Church Mode quick-presets, and score generation. Music Only is selected by default, and scene lengths range from 4 up to 256 measures (with 96, 128, 192, and 256 quick buttons).",
  },
  {
    num: "04",
    title: "Conduct, Focus, and Export in Studio",
    href: "/studio",
    linkLabel: "Open Studio",
    body: "Switch between Compose, Produce, Analyze, Review & Export, or All Panels. Collapse either side drawer or enter Focus Score for distraction-free reading. Use Space to play/pause, ←/[ and →/] to step measures, Esc to exit focus or close modals, and ? to open shortcuts.",
  },
  {
    num: "05",
    title: "Archive Large Assets in the Vault",
    href: "/vault",
    linkLabel: "Open Vault",
    body: "Store scripts, audio stems, and score exports up to 2 GiB per file (with a 126.6 MiB chunked cloud profile fallback). Copy Old Testament, New Testament, or the complete KJV Bible directly into the Vault in one click, sort by Newest, Largest, or Name, and reset empty queries with Clear search & filter.",
  },
] as const;

const WORKED_EXAMPLES = [
  {
    tag: "EXAMPLE 01 · ACADEMY MODE LAB",
    title: "Philippians 2:5–11 — Dorian vs Phrygian",
    href: "/epochs",
    linkLabel: "Audition in Academy",
    steps: [
      "Open Academy → 2. Mode Lab: Dorian vs Phrygian to hear both church modes back-to-back.",
      "Compare the raised 6th of Dorian (steadfast liturgical resolve) against the lowered 2nd half-step drop of Phrygian (penitential humility on “death of the cross”).",
      "Switch to 3. Compare a Book, pick Philippians, Chapter 2, and click Copy Link to share the exact side-by-side view or Conduct This Epoch to launch the Studio pre-seeded.",
    ],
  },
  {
    tag: "EXAMPLE 02 · FULL-LENGTH SCRIPTURE",
    title: "Psalm 119 — Reading & Jumping Across 176 Verses",
    href: "/scripts",
    linkLabel: "Open in Scripts",
    steps: [
      "In Scripts, filter to Bible and select Psalms, then jump to Chapter 119 using the Prev/Next buttons or left/right arrow keys — the active chapter button auto-scrolls into the center of the strip.",
      "Send the chapter to Academy via the handoff button and toggle Expand full chapter to read all 176 verses with sticky era column headers.",
      "Click Copy Text to grab a clean plain-text comparison for study notes or rehearsal packets.",
    ],
  },
  {
    tag: "EXAMPLE 03 · LONG-FORM SYMPHONIC SCORING",
    title: "Hamlet Act III — 128 to 256-Bar Baroque vs Classical",
    href: "/mpn-conductor",
    linkLabel: "Launch in Wizard",
    steps: [
      "Open Wizard, load Hamlet from canonical presets, and verify cast DISC instrument assignments.",
      "In Step 3 (Style), apply a Baroque or Classical Historical Epoch quick-preset, leave Music Only selected, and choose 128 or 256 bars.",
      "Open the resulting score in Studio: the measure range jumper auto-scrolls smoothly as playback advances, and Resume Last Work keeps your exact place next session.",
    ],
  },
] as const;

const HOW_TOS = [
  {
    title: "How to jump between chapters and measures without losing place",
    body: "Both the KJV chapter jump strip and Studio measure range jumper automatically center the active selection as you move with Prev/Next, arrow keys, or live playback.",
  },
  {
    title: "How to copy the complete KJV Bible to your Vault",
    body: "Open Vault and use the KJV archive actions to copy Old Testament (39 books), New Testament (27 books), or the full 66-book Bible with zero truncation, or download a plain-text copy.",
  },
  {
    title: "How to recover from an empty Vault filter",
    body: "If a search query or category filter returns zero matches, click Clear search & filter directly inside the empty-state panel to restore the full file listing in one click.",
  },
  {
    title: "How to pick up where you left off",
    body: "Studio displays a Resume Last Work ribbon for your most recent score, scene, and position. Scripts displays a Recently Opened strip remembering up to six recent plays or books.",
  },
  {
    title: "How to share an Academy comparison",
    body: "Inside Academy → Compare a Book, click Copy Link for a direct URL preserving book, chapter, and eras, or Copy Text for a formatted markdown/plain-text excerpt.",
  },
  {
    title: "Where is Voice Lab?",
    body: "Voice Lab is intentionally paused from primary navigation while core composition, score reading, scripture, and Academy workflows are refined. The underlying route code remains intact for future re-enablement.",
  },
] as const;

const SHORTCUTS = [
  { key: "Space", action: "Play or pause synchronized score playback (ignored inside text inputs)." },
  { key: "← / [", action: "Step backward to the previous measure." },
  { key: "→ / ]", action: "Step forward to the next measure." },
  { key: "Esc", action: "Exit Focus Score view or close the active dialog." },
  { key: "?", action: "Open or close the Keyboard Shortcuts reference modal (also via the Keys (?) button)." },
] as const;

const LIMITS_AND_ROUTES = [
  { label: "Primary Desktop Navigation", value: "Studio · Wizard · Scripts · Academy · Vault" },
  { label: "Primary Mobile Navigation", value: "Studio · Scripts · Academy · Vault" },
  { label: "Score Length Cap", value: "4 – 256 measures (96 / 128 / 192 / 256 presets)" },
  { label: "Play Import Cap", value: "2,000,000 chars · 200 scenes · 32 actors · 2,000 lines" },
  { label: "Lyria Prompt Envelope", value: "16,000 chars · 12 dramatic beats" },
  { label: "API Execution Window", value: "maxDuration = 300 seconds" },
  { label: "Complete Local KJV Bible", value: "66 books · 1,189 chapters · 31,102 verses (untruncated)" },
  { label: "Vault Storage Limits", value: "2 GiB per file (Cloud Storage) · 126.6 MiB chunked fallback" },
  { label: "Legacy Redirects", value: "/observatory & /studio-mockups → /studio · /plans → /pricing · /wizard → /mpn-conductor" },
] as const;

export function UserGuidePanel() {
  return (
    <div key="tab-user-guide" className="tab-crossfade space-y-16">
      {/* Intro */}
      <div className="max-w-3xl">
        <span className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[#1d3557]">
          Operational Manual · Quick Start &amp; Examples
        </span>
        <h2 className="mt-1 font-display text-3xl font-normal text-[#141416] sm:text-4xl">
          How to Use MPN Conservatory
        </h2>
        <p className="mt-3 text-base leading-relaxed text-[#3f3f46]">
          A plain-language field guide to the five core workspaces—Studio, Wizard, Scripts,
          Academy, and Vault—along with step-by-step how-tos, worked examples, keyboard
          shortcuts, current platform limits, and route redirects.
        </p>
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-[#e2e2e6] pt-4 text-xs font-medium">
          {[
            { href: "/studio", label: "Studio" },
            { href: "/mpn-conductor", label: "Wizard" },
            { href: "/scripts", label: "Scripts & KJV" },
            { href: "/epochs", label: "Academy" },
            { href: "/vault", label: "Vault" },
            { href: "/mpn-reference", label: "56-Term Dictionary" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex items-center gap-1 text-[#1d3557] hover:underline"
            >
              <span>{item.label}</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          ))}
        </div>
      </div>

      {/* 1. Quick Start */}
      <section aria-labelledby="guide-quickstart-heading" className="space-y-6">
        <div className="border-b border-[#141416] pb-3">
          <span className="font-mono-tabular text-[10px] uppercase tracking-widest text-[#71717a]">
            Section 01
          </span>
          <h3 id="guide-quickstart-heading" className="font-display text-2xl font-normal text-[#141416]">
            5-Minute Quick Start
          </h3>
        </div>
        <div className="divide-y divide-[#e2e2e6]">
          {QUICK_START_STEPS.map((step) => (
            <div
              key={step.num}
              className="grid grid-cols-1 gap-3 py-5 md:grid-cols-[56px_1fr_auto] md:items-start md:gap-6"
            >
              <span className="font-mono-tabular text-sm font-semibold text-[#1d3557]">
                {step.num}
              </span>
              <div>
                <h4 className="font-display text-xl font-normal text-[#141416]">
                  {step.title}
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-[#3f3f46]">
                  {step.body}
                </p>
              </div>
              <Link
                href={step.href}
                className="inline-flex shrink-0 items-center gap-1.5 border border-[#141416] px-3.5 py-2 text-xs font-medium text-[#141416] transition-colors hover:bg-[#141416] hover:text-white"
              >
                <span>{step.linkLabel}</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Worked Examples */}
      <section aria-labelledby="guide-examples-heading" className="space-y-6">
        <div className="border-b border-[#141416] pb-3">
          <span className="font-mono-tabular text-[10px] uppercase tracking-widest text-[#71717a]">
            Section 02
          </span>
          <h3 id="guide-examples-heading" className="font-display text-2xl font-normal text-[#141416]">
            Worked Examples
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {WORKED_EXAMPLES.map((ex) => (
            <article
              key={ex.title}
              className="flex flex-col justify-between border-t border-[#141416] pt-5"
            >
              <div>
                <div className="font-mono-tabular text-[10px] font-semibold tracking-wider text-[#1d3557]">
                  {ex.tag}
                </div>
                <h4 className="mt-2 font-display text-xl font-normal leading-snug text-[#141416]">
                  {ex.title}
                </h4>
                <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#3f3f46]">
                  {ex.steps.map((s, idx) => (
                    <li key={s} className="flex gap-2.5">
                      <span className="font-mono-tabular shrink-0 text-xs font-semibold text-[#71717a]">
                        {idx + 1}.
                      </span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <Link
                href={ex.href}
                className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1d3557] hover:underline"
              >
                <span>{ex.linkLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </article>
          ))}
        </div>
      </section>

      {/* 3. How-Tos */}
      <section aria-labelledby="guide-howto-heading" className="space-y-6">
        <div className="border-b border-[#141416] pb-3">
          <span className="font-mono-tabular text-[10px] uppercase tracking-widest text-[#71717a]">
            Section 03
          </span>
          <h3 id="guide-howto-heading" className="font-display text-2xl font-normal text-[#141416]">
            Practical How-Tos &amp; Notes
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-x-12 gap-y-6 md:grid-cols-2">
          {HOW_TOS.map((item) => (
            <div key={item.title} className="border-b border-[#e2e2e6] pb-5">
              <h4 className="text-sm font-semibold text-[#141416]">
                {item.title}
              </h4>
              <p className="mt-1.5 text-sm leading-relaxed text-[#3f3f46]">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Keyboard Shortcuts & Limits */}
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
        <section aria-labelledby="guide-shortcuts-heading" className="space-y-4">
          <div className="border-b border-[#141416] pb-3">
            <span className="font-mono-tabular text-[10px] uppercase tracking-widest text-[#71717a]">
              Section 04
            </span>
            <h3 id="guide-shortcuts-heading" className="font-display text-2xl font-normal text-[#141416]">
              Studio Keyboard Shortcuts
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#e2e2e6] text-[11px] uppercase tracking-wider text-[#71717a]">
                  <th className="py-2.5 pr-4 font-semibold">Key</th>
                  <th className="py-2.5 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ececef]">
                {SHORTCUTS.map((row) => (
                  <tr key={row.key}>
                    <td className="whitespace-nowrap py-3 pr-4 font-mono-tabular text-xs font-semibold text-[#1d3557]">
                      {row.key}
                    </td>
                    <td className="py-3 text-[#3f3f46]">{row.action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="guide-limits-heading" className="space-y-4">
          <div className="border-b border-[#141416] pb-3">
            <span className="font-mono-tabular text-[10px] uppercase tracking-widest text-[#71717a]">
              Section 05
            </span>
            <h3 id="guide-limits-heading" className="font-display text-2xl font-normal text-[#141416]">
              Current Limits &amp; Route Map
            </h3>
          </div>
          <dl className="divide-y divide-[#ececef]">
            {LIMITS_AND_ROUTES.map((item) => (
              <div
                key={item.label}
                className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
              >
                <dt className="text-xs font-semibold text-[#141416]">
                  {item.label}
                </dt>
                <dd className="font-mono-tabular text-xs text-[#3f3f46] sm:text-right">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  );
}
