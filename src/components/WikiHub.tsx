"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  CheckSquare,
  Search,
  Square,
} from "lucide-react";
import { useAuth } from "@/context/AppProviders";
import {
  ECCLESIASTICAL_MODAL_HISTORY,
  GLOSSARY_ENTRIES,
  INCREMENTAL_IMPROVEMENTS,
  PHD_SWOT,
  ROADMAP_TASKS,
  THEORY_PAPERS,
  type GlossaryDomain,
} from "@/lib/reference-data";
import {
  getRoadmapProgress,
  saveRoadmapProgress,
} from "@/lib/firestore-service";
import venueConservatoryLibrary from "@/assets/images/venue_conservatory_library_1797284766454.jpg";
import { UserGuidePanel } from "@/components/UserGuidePanel";

export interface RepoDocumentItem {
  slug: string;
  title: string;
  category: string;
  content: string;
}

type WikiTab =
  | "papers"
  | "docs"
  | "audit"
  | "glossary"
  | "swot"
  | "roadmap"
  | "modal_history"
  | "user_guide";

const DOMAINS: Array<"All" | GlossaryDomain> = [
  "All",
  "Lacanian Psychoanalysis",
  "CB5T & DISC Psychometrics",
  "Dynamical Systems & Chaos",
  "Neo-Riemannian & Music Theory",
  "Computational gGNN & Neural Audio",
];

export function WikiHub({ repoDocs }: { repoDocs: RepoDocumentItem[] }) {
  const { user, authReady, signIn } = useAuth();
  const [activeTab, setActiveTab] = useState<WikiTab>("papers");
  const [selectedDocSlug, setSelectedDocSlug] = useState(
    repoDocs[0]?.slug ?? "overview"
  );

  // Glossary filter state
  const [glossarySearch, setGlossarySearch] = useState("");
  const [glossaryDomain, setGlossaryDomain] = useState<"All" | GlossaryDomain>(
    "All"
  );

  // Roadmap state (synced to Firebase Firestore when authenticated)
  const [completedTaskIds, setCompletedTaskIds] = useState<string[]>([
    "t01",
    "t02",
    "t05",
    "t06",
    "t07",
    "t08",
    "t09",
    "t13",
    "t14",
    "t15",
    "t16",
  ]);
  const [savingRoadmap, setSavingRoadmap] = useState(false);

  useEffect(() => {
    if (!authReady || !user?.uid) return;
    let active = true;
    getRoadmapProgress(user.uid)
      .then((ids) => {
        if (active && ids.length > 0) {
          setCompletedTaskIds(ids);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [authReady, user?.uid]);

  const toggleRoadmapTask = async (taskId: string) => {
    const next = completedTaskIds.includes(taskId)
      ? completedTaskIds.filter((id) => id !== taskId)
      : [...completedTaskIds, taskId];
    setCompletedTaskIds(next);

    if (user?.uid) {
      setSavingRoadmap(true);
      try {
        await saveRoadmapProgress(user.uid, next);
      } catch {
        /* logged via handleFirestoreError */
      } finally {
        setSavingRoadmap(false);
      }
    }
  };

  const filteredGlossary = useMemo(() => {
    const q = glossarySearch.trim().toLowerCase();
    return GLOSSARY_ENTRIES.filter((entry) => {
      if (glossaryDomain !== "All" && entry.domain !== glossaryDomain) {
        return false;
      }
      if (!q) return true;
      return (
        entry.term.toLowerCase().includes(q) ||
        entry.definition.toLowerCase().includes(q) ||
        entry.musicalMapping.toLowerCase().includes(q) ||
        (entry.symbol?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [glossarySearch, glossaryDomain]);

  const activeDoc =
    repoDocs.find((d) => d.slug === selectedDocSlug) ?? repoDocs[0];

  const totalHours = ROADMAP_TASKS.reduce((acc, t) => acc + t.hours, 0);
  const completedHours = ROADMAP_TASKS.filter((t) =>
    completedTaskIds.includes(t.id)
  ).reduce((acc, t) => acc + t.hours, 0);

  const tabs: Array<{ id: WikiTab; numeral: string; label: string }> = [
    { id: "papers", numeral: "I", label: `Theory Papers (${THEORY_PAPERS.length})` },
    { id: "docs", numeral: "II", label: `RSCH Manuscripts (${repoDocs.length})` },
    {
      id: "audit",
      numeral: "III",
      label: `Policy Audit (${INCREMENTAL_IMPROVEMENTS.length})`,
    },
    {
      id: "glossary",
      numeral: "IV",
      label: `56-Term Codex`,
    },
    { id: "swot", numeral: "V", label: "PhD Review & SWOT" },
    { id: "roadmap", numeral: "VI", label: `Roadmap (${totalHours}h)` },
    { id: "modal_history", numeral: "VII", label: "Modal History" },
    { id: "user_guide", numeral: "VIII", label: "User Guide & Examples" },
  ];

  return (
    <div className="w-full">
      {/* =====================================================================
          BAND 1: FULL-BLEED ARCHITECTURAL LIBRARY HERO (UNIFIED WITH MAIN SITE)
          ===================================================================== */}
      <section className="relative flex min-h-[420px] w-full flex-col justify-end overflow-hidden bg-[#0c0d10] lg:min-h-[470px]">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <Image
            src={venueConservatoryLibrary}
            alt="Double-height pale limestone conservatory music library and score archive"
            priority
            fill
            sizes="100vw"
            className="folio-drift object-cover object-center"
          />
        </div>

        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, rgba(10, 11, 14, 0.95) 0%, rgba(10, 11, 14, 0.72) 45%, rgba(10, 11, 14, 0.48) 100%)",
          }}
        />

        <div className="relative z-10 mx-auto w-full max-w-[1320px] px-6 pt-24 sm:px-8 lg:px-10">
          <div className="pb-10">
            <Link
              href="/"
              className="link-archival inline-flex items-center gap-1.5 text-xs font-medium text-white/70 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Return to Conservatory House</span>
            </Link>

            <h1
              className="mt-5 font-display text-[clamp(2.5rem,4.6vw,4.25rem)] font-normal leading-[1.03] tracking-tight text-[#f8f7f4]"
              style={{ textWrap: "balance" }}
            >
              The Conservatory Reference Archive
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#d4d4d8] sm:text-base">
              Primary McKenney–Lacan theoretical monographs, RSCH research
              manuscripts, formal policy audits, the 56-term cross-referenced
              codex, PhD committee peer review, and the hands-on User Guide &amp;
              Examples—open freely without sign-in.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setActiveTab("user_guide")}
                className="inline-flex items-center gap-2 border border-white/30 bg-white/10 px-4 py-2 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-[#0c0d10]"
              >
                <span>Open User Guide &amp; Examples</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <Link
                href="/epochs"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-white/75 hover:text-white"
              >
                <span>Visit Church Music Academy</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>

          {/* Integrated Architectural Navigation Rail */}
          <nav
            aria-label="Reference archive sections"
            className="flex flex-wrap gap-x-5 gap-y-2 border-t border-white/15 pt-4"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`wiki-tab-${tab.id}`}
                  data-active={active ? "true" : "false"}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-baseline gap-2 border-b-2 pb-4 text-xs font-medium tracking-wide transition-colors ${
                    active
                      ? "border-white text-white"
                      : "border-transparent text-white/55 hover:border-white/35 hover:text-white/90"
                  }`}
                >
                  <span className="font-mono-tabular text-[10px] opacity-60">
                    {tab.numeral}
                  </span>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </section>

      {/* =====================================================================
          BAND 2: PURE GALLERY WHITE EDITORIAL READING ROOM
          ===================================================================== */}
      <section className="w-full bg-white py-16 text-[#141416] sm:py-20 lg:py-24">
        <div className="mx-auto max-w-[1320px] px-6 sm:px-8 lg:px-10">
          {/* TAB 8: User Guide & Examples */}
          {activeTab === "user_guide" && <UserGuidePanel />}

          {/* TAB 7: Ecclesiastical & Modal History */}
          {activeTab === "modal_history" && (
            <div key="tab-modal-history" className="tab-crossfade space-y-12">
              <div className="max-w-3xl">
                <span className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[#1d3557]">
                  Historical Musicology &amp; Liturgical Evolution
                </span>
                <h2 className="mt-1 font-display text-3xl font-normal text-[#141416] sm:text-4xl">
                  From Gregorian Plainchant and Church Modes to Tonal Keys
                </h2>
                <p className="mt-3 text-base leading-relaxed text-[#3f3f46]">
                  An exploration of the Greek tetrachordal origins, the Byzantine Octoechos, medieval church modes (Dorian, Phrygian, Lydian, Mixolydian), Renaissance polyphony (*musica ficta*), and Rameau&apos;s codification of functional tonality. This history explains why modes like Dorian and Phrygian carry their profound, prayerful resonance for sacred scripture, psalms, and hymnals in our Conductor engine.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                {ECCLESIASTICAL_MODAL_HISTORY.map((item, idx) => (
                  <article
                    key={item.title}
                    style={{ "--stagger": idx } as React.CSSProperties}
                    className="arch-cascade-item flex flex-col justify-between border-t border-[#141416] pt-6"
                  >
                    <div>
                      <div className="font-mono-tabular text-[11px] font-medium tracking-wider text-[#1d3557]">
                        {item.era}
                      </div>
                      <h3 className="mt-2 font-display text-2xl font-normal leading-snug text-[#141416]">
                        {item.title}
                      </h3>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {item.modesInvolved.map((m) => (
                          <span
                            key={m}
                            className="rounded bg-[#f7f6f2] px-2.5 py-1 font-mono-tabular text-[11px] font-medium text-[#3f3f46] border border-[#e5e5e8]"
                          >
                            {m}
                          </span>
                        ))}
                      </div>

                      <div className="mt-5 space-y-4 text-sm leading-relaxed text-[#3f3f46]">
                        <div>
                          <strong className="font-semibold text-[#141416]">Historical Context:</strong>{" "}
                          {item.historicalContext}
                        </div>
                        <div>
                          <strong className="font-semibold text-[#141416]">Musical Significance:</strong>{" "}
                          {item.musicalSignificance}
                        </div>
                        <div className="rounded border border-[#1d3557]/20 bg-[#1d3557]/5 p-4">
                          <strong className="font-semibold text-[#1d3557]">Why It Evolved:</strong>{" "}
                          {item.whyItEvolved}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* TAB 1: Theory Papers */}
          {activeTab === "papers" && (
            <div
              key="tab-papers"
              className="tab-crossfade grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-12"
            >
              {THEORY_PAPERS.map((paper, idx) => (
                <article
                  key={paper.id}
                  style={{ "--stagger": idx } as React.CSSProperties}
                  className="arch-cascade-item flex flex-col justify-between border-t border-[#141416] pt-6"
                >
                  <div>
                    <div className="font-mono-tabular text-[11px] font-medium tracking-wider text-[#1d3557]">
                      {paper.number}
                    </div>
                    <h2 className="mt-2 font-display text-3xl font-normal leading-snug text-[#141416]">
                      {paper.title}
                    </h2>
                    <p className="mt-1 text-sm italic text-[#6b6b73]">
                      {paper.subtitle}
                    </p>
                    <p className="mt-4 text-sm leading-relaxed text-[#3f3f46]">
                      {paper.abstract}
                    </p>

                    <div className="mt-6 space-y-3 border border-[#e5e5e8] bg-[#f7f6f2] p-5">
                      <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6b6b73]">
                        Key Formalisms
                      </div>
                      {paper.keyEquations.map((eq) => (
                        <div
                          key={eq.label}
                          className="border-t border-[#e5e4df] pt-2.5 first:border-t-0 first:pt-0"
                        >
                          <div className="text-xs font-medium text-[#52525b]">
                            {eq.label}
                          </div>
                          <div className="mt-0.5 font-mono-tabular text-xs text-[#141416]">
                            {eq.equation}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <ul className="mt-6 space-y-2 border-t border-[#ececef] pt-5 text-xs leading-relaxed text-[#52525b]">
                    {paper.coreContributions.map((c, cIdx) => (
                      <li key={`c-${cIdx}`} className="flex items-start gap-2.5">
                        <span className="font-mono-tabular text-[#8a8a93]">
                          —
                        </span>
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          )}

          {/* TAB 2: Bundled RSCH & Repository Manuscripts */}
          {activeTab === "docs" && (
            <div
              key="tab-docs"
              className="tab-crossfade grid grid-cols-1 gap-10 lg:grid-cols-12"
            >
              <aside className="space-y-1 border-t border-[#e2e2e6] pt-4 lg:col-span-4">
                <div className="pb-3 font-mono-tabular text-[11px] text-[#71717a]">
                  Repository Manuscripts ({repoDocs.length})
                </div>
                {repoDocs.map((doc) => {
                  const selected = doc.slug === activeDoc?.slug;
                  return (
                    <button
                      key={doc.slug}
                      type="button"
                      onClick={() => setSelectedDocSlug(doc.slug)}
                      className={`block w-full border-l-2 py-2.5 pl-4 pr-3 text-left transition-colors ${
                        selected
                          ? "border-[#1d3557] bg-[#f7f6f2] text-[#141416]"
                          : "border-transparent text-[#52525b] hover:border-[#d4d4d8] hover:text-[#141416]"
                      }`}
                    >
                      <div className="text-xs font-semibold">{doc.title}</div>
                      <div className="mt-0.5 font-mono-tabular text-[10.5px] text-[#71717a]">
                        {doc.category}
                      </div>
                    </button>
                  );
                })}
              </aside>

              <article className="border border-[#e2e2e6] bg-[#fafaf8] p-6 sm:p-10 lg:col-span-8">
                {activeDoc && (
                  <>
                    <div className="border-b border-[#e2e2e6] pb-5">
                      <div className="font-mono-tabular text-[11px] text-[#1d3557]">
                        {activeDoc.category}
                      </div>
                      <h2 className="mt-1.5 font-display text-3xl font-normal text-[#141416]">
                        {activeDoc.title}
                      </h2>
                    </div>
                    <pre className="score-scroll mt-6 max-h-[70vh] overflow-auto whitespace-pre-wrap font-mono-tabular text-xs leading-6 text-[#27272a]">
                      {activeDoc.content}
                    </pre>
                  </>
                )}
              </article>
            </div>
          )}

          {/* TAB 3: Formal Methodological Policy Audit */}
          {activeTab === "audit" && (
            <div key="tab-audit" className="tab-crossfade space-y-10">
              <div className="grid grid-cols-1 gap-6 border-b border-[#e2e2e6] pb-8 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <p className="font-mono-tabular text-[11px] text-[#1d3557]">
                    RSCH-33 through RSCH-43 · Policy Audit
                  </p>
                  <h2 className="mt-2 font-display text-3xl font-normal text-[#141416]">
                    Incremental Evolution Protocol for Musical Psychometric
                    Notation
                  </h2>
                </div>
                <p className="text-sm leading-relaxed text-[#52525b] lg:col-span-7">
                  This methodological policy audit reconciles the seven primary
                  AEON / McKenney–Lacan research manuscripts against the live
                  conservatory implementation. Increment I has been fully
                  enacted across the calculus engine, multi-scene script
                  analyzer, and 17-genre acoustic pipeline; Increments II
                  through VI define the staged scholarly engineering roadmap.
                </p>
              </div>

              <div className="divide-y divide-[#e2e2e6] border-b border-[#e2e2e6]">
                {INCREMENTAL_IMPROVEMENTS.map((item) => (
                  <article key={item.id} className="py-8">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <div>
                        <span className="font-mono-tabular text-[11px] text-[#71717a]">
                          {item.increment} · {item.sourcePapers}
                        </span>
                        <h3 className="mt-1 font-display text-2xl font-normal text-[#141416]">
                          {item.title}
                        </h3>
                      </div>
                      <span className="font-mono-tabular text-xs font-medium text-[#1d3557]">
                        {item.status} · {item.priority}
                      </span>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-6 text-xs leading-relaxed md:grid-cols-3">
                      <div>
                        <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#71717a]">
                          I. Theoretical Gap &amp; Rationale
                        </div>
                        <p className="mt-2 text-[#52525b]">
                          {item.theoreticalGap}
                        </p>
                      </div>
                      <div>
                        <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#71717a]">
                          II. Architectural Policy Directive
                        </div>
                        <p className="mt-2 text-[#141416]">
                          {item.architecturalPolicy}
                        </p>
                      </div>
                      <div>
                        <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#71717a]">
                          III. Empirical Verification Criterion
                        </div>
                        <p className="mt-2 text-[#52525b]">
                          {item.verificationCriterion}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: 56-Term Searchable Codex */}
          {activeTab === "glossary" && (
            <div key="tab-glossary" className="tab-crossfade space-y-8">
              <div className="flex flex-col justify-between gap-4 border-b border-[#e2e2e6] pb-6 lg:flex-row lg:items-center">
                <div className="relative w-full max-w-md">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717a]" />
                  <input
                    type="search"
                    value={glossarySearch}
                    onChange={(e) => setGlossarySearch(e.target.value)}
                    placeholder="Search 56 terms, symbols, equations, or musical mappings…"
                    className="w-full border border-[#d4d4d8] bg-[#fafaf8] py-2.5 pl-10 pr-4 text-xs text-[#141416] focus:border-[#141416] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {DOMAINS.map((dom) => {
                    const selected = glossaryDomain === dom;
                    return (
                      <button
                        key={dom}
                        type="button"
                        onClick={() => setGlossaryDomain(dom)}
                        className={`border px-3 py-1.5 text-[11px] font-medium transition-colors ${
                          selected
                            ? "border-[#141416] bg-[#141416] text-white"
                            : "border-[#e2e2e6] bg-white text-[#52525b] hover:border-[#141416] hover:text-[#141416]"
                        }`}
                      >
                        {dom}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="font-mono-tabular text-xs text-[#71717a]">
                Displaying {filteredGlossary.length} of{" "}
                {GLOSSARY_ENTRIES.length} archival codex entries
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredGlossary.map((entry, idx) => (
                  <article
                    key={entry.id}
                    style={
                      { "--stagger": Math.min(idx, 8) } as React.CSSProperties
                    }
                    className="arch-card arch-cascade-item flex flex-col justify-between border border-[#e5e5e8] bg-[#fafaf8] p-5"
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-display text-xl font-normal text-[#141416]">
                          {entry.term}
                        </h3>
                        {entry.symbol && (
                          <span className="font-mono-tabular text-xs font-semibold text-[#1d3557]">
                            {entry.symbol}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#71717a]">
                        {entry.domain}
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-[#3f3f46]">
                        {entry.definition}
                      </p>
                    </div>

                    <div className="mt-4 space-y-1.5 border-t border-[#e5e5e8] pt-3 text-[11px]">
                      {entry.formula && (
                        <div className="font-mono-tabular text-[#141416]">
                          {entry.formula}
                        </div>
                      )}
                      <div className="text-[#52525b]">
                        <span className="font-semibold text-[#141416]">
                          Musical Mapping:
                        </span>{" "}
                        {entry.musicalMapping}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: PhD Committee Critique & SWOT */}
          {activeTab === "swot" && (
            <div key="tab-swot" className="tab-crossfade space-y-12">
              <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                {[
                  { title: "Strengths", items: PHD_SWOT.strengths },
                  {
                    title: "Weaknesses & Critiques",
                    items: PHD_SWOT.weaknesses,
                  },
                  {
                    title: "Research Opportunities",
                    items: PHD_SWOT.opportunities,
                  },
                  { title: "Methodological Threats", items: PHD_SWOT.threats },
                ].map((quad) => (
                  <section
                    key={quad.title}
                    className="border-t border-[#141416] pt-5"
                  >
                    <h2 className="font-display text-2xl font-normal text-[#141416]">
                      {quad.title}{" "}
                      <span className="font-mono-tabular text-xs text-[#71717a]">
                        ({quad.items.length})
                      </span>
                    </h2>
                    <div className="mt-4 divide-y divide-[#ececef]">
                      {quad.items.map((item) => (
                        <div key={item.id} className="py-3">
                          <div className="text-xs font-semibold text-[#141416]">
                            {item.title}
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#52525b]">
                            {item.detail}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
              </div>

              <section className="border-t border-[#e2e2e6] pt-8">
                <h2 className="font-display text-3xl font-normal text-[#141416]">
                  Mathematical Review Corrections
                </h2>
                <div className="mt-5 space-y-4">
                  {PHD_SWOT.mathCorrections.map((mc) => (
                    <div
                      key={mc.id}
                      className="border border-[#e5e5e8] bg-[#fafaf8] p-5 text-xs"
                    >
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div>
                          <span className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#71717a]">
                            Original Draft
                          </span>
                          <div className="mt-1 font-mono-tabular text-[#71717a] line-through">
                            {mc.original}
                          </div>
                        </div>
                        <div>
                          <span className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#1d3557]">
                            Committee-Corrected Expression
                          </span>
                          <div className="mt-1 font-mono-tabular font-semibold text-[#141416]">
                            {mc.corrected}
                          </div>
                        </div>
                      </div>
                      <p className="mt-3 border-t border-[#ececef] pt-2.5 text-[#52525b]">
                        {mc.rationale}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="grid grid-cols-1 gap-6 border-t border-[#e2e2e6] pt-8 md:grid-cols-3">
                {PHD_SWOT.revisionPaths.map((rp) => (
                  <div
                    key={rp.title}
                    className="border border-[#e5e5e8] bg-[#f7f6f2] p-5"
                  >
                    <div className="font-display text-xl font-normal text-[#141416]">
                      {rp.title}
                    </div>
                    <div className="mt-1 font-mono-tabular text-[11px] text-[#1d3557]">
                      {rp.scope}
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-[#52525b]">
                      {rp.recommendation}
                    </p>
                  </div>
                ))}
              </section>
            </div>
          )}

          {/* TAB 6: 19-Task Interactive Roadmap (Firestore Persisted) */}
          {activeTab === "roadmap" && (
            <div key="tab-roadmap" className="tab-crossfade space-y-8">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#141416] pb-6">
                <div>
                  <h2 className="font-display text-3xl font-normal text-[#141416]">
                    Four-Phase Research &amp; Engineering Roadmap
                  </h2>
                  <p className="mt-1.5 text-xs text-[#52525b]">
                    <span className="font-mono-tabular font-semibold text-[#141416]">
                      {completedTaskIds.length} / {ROADMAP_TASKS.length}
                    </span>{" "}
                    tasks completed ·{" "}
                    <span className="font-mono-tabular font-semibold text-[#1d3557]">
                      {completedHours} / {totalHours} hours
                    </span>{" "}
                    ({Math.round((completedHours / totalHours) * 100)}%)
                  </p>
                </div>

                <div className="text-xs">
                  {user ? (
                    <span className="font-mono-tabular text-[#52525b]">
                      {savingRoadmap
                        ? "Saving progress to your private archive…"
                        : "Synced to your Google Conservatory archive"}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void signIn()}
                      className="link-archival font-medium text-[#141416]"
                    >
                      Sign in with Google to save roadmap progress
                    </button>
                  )}
                </div>
              </div>

              {[1, 2, 3, 4].map((phaseNum) => {
                const phaseTasks = ROADMAP_TASKS.filter(
                  (t) => t.phase === phaseNum
                );
                const phaseTitle =
                  phaseTasks[0]?.phaseTitle ?? `Phase ${phaseNum}`;
                const phaseHrs = phaseTasks.reduce((a, b) => a + b.hours, 0);

                return (
                  <section
                    key={phaseNum}
                    className="border border-[#e5e5e8] bg-[#fafaf8] p-6"
                  >
                    <div className="flex items-baseline justify-between border-b border-[#e2e2e6] pb-3">
                      <h3 className="font-display text-2xl font-normal text-[#141416]">
                        {phaseTitle}
                      </h3>
                      <span className="font-mono-tabular text-xs text-[#71717a]">
                        {phaseHrs} hours
                      </span>
                    </div>

                    <div className="mt-2 divide-y divide-[#ececef]">
                      {phaseTasks.map((task) => {
                        const checked = completedTaskIds.includes(task.id);
                        return (
                          <button
                            key={task.id}
                            type="button"
                            onClick={() => void toggleRoadmapTask(task.id)}
                            className="flex w-full items-start justify-between gap-4 py-3 text-left transition-colors hover:bg-white"
                          >
                            <div className="flex items-start gap-3">
                              {checked ? (
                                <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#1d3557]" />
                              ) : (
                                <Square className="mt-0.5 h-4 w-4 shrink-0 text-[#a1a1aa]" />
                              )}
                              <div>
                                <div
                                  className={`text-xs font-semibold ${
                                    checked
                                      ? "text-[#71717a] line-through"
                                      : "text-[#141416]"
                                  }`}
                                >
                                  {task.title}
                                </div>
                                <div className="mt-0.5 text-[11px] text-[#6b6b73]">
                                  Deliverable: {task.deliverable}
                                </div>
                              </div>
                            </div>
                            <div className="shrink-0 text-right font-mono-tabular text-[11px]">
                              <div className="font-semibold text-[#141416]">
                                {task.hours}h
                              </div>
                              <div className="text-[#71717a]">
                                {task.priority}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* =====================================================================
          BAND 3: MATCHING OBSIDIAN ARCHIVE FOOTER INVITATION
          ===================================================================== */}
      <section className="w-full bg-[#0c0d10] py-20 text-[#f8f7f4]">
        <div className="mx-auto flex max-w-[1320px] flex-col items-start justify-between gap-8 px-6 sm:px-8 lg:flex-row lg:items-end lg:px-10">
          <div>
            <h2 className="font-display text-3xl font-normal tracking-tight text-[#f8f7f4] sm:text-4xl">
              Step From Scholarship Onto the Stage.
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#b4b4bc]">
              Apply the McKenney–Lacan calculus directly inside the Conservatory
              Studio—score any dramatic script across seventeen musical
              traditions with complimentary Google admission.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/studio"
              className="btn-sheen group inline-flex shrink-0 items-center gap-2 whitespace-nowrap bg-[#f8f7f4] px-6 py-3.5 text-xs font-semibold text-[#0c0d10] hover:bg-white"
            >
              <span>Enter Conservatory Studio</span>
              <ArrowRight className="arrow-glide h-3.5 w-3.5" />
            </Link>
            <Link
              href="/"
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap border border-white/25 px-5 py-3.5 text-xs font-medium text-white/85 transition-colors hover:border-white hover:text-white"
            >
              <span>Return Home</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
