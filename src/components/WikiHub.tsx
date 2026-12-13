"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CheckSquare,
  Compass,
  FileText,
  Scale,
  Search,
  Square,
} from "lucide-react";
import { useAuth } from "@/context/AppProviders";
import {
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

export interface RepoDocumentItem {
  slug: string;
  title: string;
  category: string;
  content: string;
}

type WikiTab = "papers" | "docs" | "audit" | "glossary" | "swot" | "roadmap";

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

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="border-b border-[var(--ui-border)] pb-5">
        <span className="font-mono-tabular text-[11px] uppercase tracking-wider text-[var(--ui-accent)]">
          Archival Theoretical Monograph
        </span>
        <h1 className="font-display mt-1 text-3xl font-semibold text-[var(--ui-ink)] sm:text-4xl">
          McKenney-Lacan Wiki, Codex &amp; PhD Review
        </h1>
        <p className="mt-1.5 max-w-3xl text-sm text-[var(--ui-ink-secondary)]">
          Primary theoretical papers, bundled repository architecture specs, the
          complete 56-term cross-referenced glossary, PhD committee SWOT
          critique, and interactive 19-task development roadmap.
        </p>

        {/* Tabs */}
        <div className="mt-5 flex flex-wrap gap-1 border-b border-[var(--ui-border)] pb-px">
          {[
            { id: "papers" as const, label: "Theory Papers (4)", icon: BookOpen },
            {
              id: "docs" as const,
              label: `RSCH & Repo Docs (${repoDocs.length})`,
              icon: FileText,
            },
            {
              id: "audit" as const,
              label: `Research Audit & Proposals (${INCREMENTAL_IMPROVEMENTS.length})`,
              icon: Compass,
            },
            {
              id: "glossary" as const,
              label: `Glossary (${GLOSSARY_ENTRIES.length})`,
              icon: Search,
            },
            { id: "swot" as const, label: "PhD Critique & SWOT", icon: Scale },
            {
              id: "roadmap" as const,
              label: `19-Task Roadmap (${totalHours}h)`,
              icon: CheckSquare,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "border-b-2 border-[var(--ui-accent)] text-[var(--ui-ink)]"
                    : "text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* TAB 1: Theory Papers */}
      {activeTab === "papers" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {THEORY_PAPERS.map((paper) => (
            <article
              key={paper.id}
              className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-6"
            >
              <div className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-accent)]">
                {paper.number}
              </div>
              <h2 className="font-display mt-1 text-2xl font-semibold text-[var(--ui-ink)]">
                {paper.title}
              </h2>
              <p className="mt-0.5 text-xs italic text-[var(--ui-ink-secondary)]">
                {paper.subtitle}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ui-ink)]">
                {paper.abstract}
              </p>

              <div className="mt-4 space-y-2 rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3.5">
                <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-muted)]">
                  Key Formalisms
                </div>
                {paper.keyEquations.map((eq) => (
                  <div key={eq.label} className="text-xs">
                    <div className="font-medium text-[var(--ui-ink-secondary)]">{eq.label}</div>
                    <div className="font-mono-tabular mt-0.5 text-[var(--ui-ink)]">
                      {eq.equation}
                    </div>
                  </div>
                ))}
              </div>

              <ul className="mt-4 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
                {paper.coreContributions.map((c, idx) => (
                  <li key={`c-${idx}`}>{c}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}

      {/* TAB 2: Bundled Repository Markdown Docs */}
      {activeTab === "docs" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <aside className="space-y-1.5 lg:col-span-3">
            {repoDocs.map((doc) => {
              const selected = doc.slug === activeDoc?.slug;
              return (
                <button
                  key={doc.slug}
                  type="button"
                  onClick={() => setSelectedDocSlug(doc.slug)}
                  className={`block w-full rounded border px-3.5 py-2.5 text-left transition-colors ${
                    selected
                      ? "border-[var(--ui-accent)] bg-[var(--ui-surface)] text-[var(--ui-ink)]"
                      : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-secondary)] hover:bg-[var(--ui-surface)]"
                  }`}
                >
                  <div className="text-xs font-semibold text-[var(--ui-ink)]">
                    {doc.title}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--ui-ink-muted)]">
                    {doc.category}
                  </div>
                </button>
              );
            })}
          </aside>

          <article className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-6 lg:col-span-9">
            {activeDoc && (
              <>
                <div className="border-b border-[var(--ui-border)] pb-3">
                  <div className="font-mono-tabular text-[11px] uppercase tracking-wider text-[var(--ui-accent)]">
                    {activeDoc.category}
                  </div>
                  <h2 className="font-display mt-0.5 text-2xl font-semibold text-[var(--ui-ink)]">
                    {activeDoc.title}
                  </h2>
                </div>
                <pre className="mt-4 max-h-[68vh] overflow-auto whitespace-pre-wrap font-mono-tabular text-xs leading-6 text-[var(--ui-ink)]">
                  {activeDoc.content}
                </pre>
              </>
            )}
          </article>
        </div>
      )}

      {/* TAB 3: Deep Research Gap Analysis & Incremental Policy Proposals */}
      {activeTab === "audit" && (
        <div className="space-y-5">
          <section className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-6">
            <div className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-accent)]">
              Formal Methodological Policy Audit · RSCH-33 through RSCH-43 &amp; Feb 2026 Assessment
            </div>
            <h2 className="font-display mt-1 text-2xl font-semibold text-[var(--ui-ink)]">
              Incremental Evolution Protocol for Musical Psychometric Notation
            </h2>
            <p className="mt-2 max-w-4xl text-sm leading-relaxed text-[var(--ui-ink-secondary)]">
              This policy audit reconciles the seven primary AEON / McKenney-Lacan
              research manuscripts against the live v3.7 studio implementation.
              Increment I has been fully enacted across the calculus engine,
              multi-scene script analyzer, and 17-genre acoustic pipeline;
              Increments II through VI define the staged, verifiable engineering
              program for subsequent scholarly releases.
            </p>
          </section>

          <div className="space-y-4">
            {INCREMENTAL_IMPROVEMENTS.map((item) => (
              <article
                key={item.id}
                className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-6"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--ui-border)] pb-3">
                  <div>
                    <div className="font-mono-tabular text-[11px] uppercase tracking-wider text-[var(--ui-accent-secondary)]">
                      {item.increment} · {item.sourcePapers}
                    </div>
                    <h3 className="font-display mt-0.5 text-xl font-semibold text-[var(--ui-ink)]">
                      {item.title}
                    </h3>
                  </div>
                  <div className="font-mono-tabular text-xs font-semibold text-[var(--ui-accent)]">
                    {item.status} · {item.priority}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3 text-xs leading-relaxed">
                  <div>
                    <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-muted)]">
                      I. Theoretical Gap &amp; Rationale
                    </div>
                    <p className="mt-1 text-[var(--ui-ink-secondary)]">{item.theoreticalGap}</p>
                  </div>
                  <div>
                    <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-muted)]">
                      II. Architectural Policy Directive
                    </div>
                    <p className="mt-1 text-[var(--ui-ink)]">
                      {item.architecturalPolicy}
                    </p>
                  </div>
                  <div>
                    <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-ink-muted)]">
                      III. Empirical Verification Criterion
                    </div>
                    <p className="mt-1 text-[var(--ui-ink-secondary)]">
                      {item.verificationCriterion}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: 56-Term Searchable Glossary */}
      {activeTab === "glossary" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4">
            <input
              type="search"
              value={glossarySearch}
              onChange={(e) => setGlossarySearch(e.target.value)}
              placeholder="Search 56 terms, symbols, equations, or musical mappings…"
              className="w-full max-w-md rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-2 text-xs text-[var(--ui-ink)] focus:border-[var(--ui-accent)] focus:outline-none"
            />
            <div className="flex flex-wrap gap-1.5">
              {DOMAINS.map((dom) => (
                <button
                  key={dom}
                  type="button"
                  onClick={() => setGlossaryDomain(dom)}
                  className={`rounded border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    glossaryDomain === dom
                      ? "border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                      : "border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
                  }`}
                >
                  {dom}
                </button>
              ))}
            </div>
          </div>

          <div className="text-xs text-[var(--ui-ink-muted)]">
            Showing{" "}
            <strong className="font-mono-tabular text-[var(--ui-ink)]">
              {filteredGlossary.length}
            </strong>{" "}
            of {GLOSSARY_ENTRIES.length} archival codex terms.
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {filteredGlossary.map((entry) => (
              <article
                key={entry.id}
                className="flex flex-col justify-between rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-[var(--ui-ink)]">
                      {entry.term}
                    </h3>
                    {entry.symbol && (
                      <span className="font-mono-tabular text-xs font-semibold text-[var(--ui-accent)]">
                        {entry.symbol}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[var(--ui-ink-muted)]">{entry.domain}</div>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
                    {entry.definition}
                  </p>
                </div>

                <div className="mt-3 space-y-1 border-t border-[var(--ui-border)] pt-2.5 text-[11px]">
                  {entry.formula && (
                    <div className="font-mono-tabular text-[var(--ui-ink)]">
                      {entry.formula}
                    </div>
                  )}
                  <div className="text-[var(--ui-accent-secondary)]">
                    <span className="font-semibold">Musical Mapping:</span>{" "}
                    {entry.musicalMapping}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: PhD Review Critique & SWOT */}
      {activeTab === "swot" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[
              { title: "Strengths (5)", items: PHD_SWOT.strengths },
              { title: "Weaknesses & Critiques (10)", items: PHD_SWOT.weaknesses },
              { title: "Research Opportunities (5)", items: PHD_SWOT.opportunities },
              { title: "Methodological Threats (4)", items: PHD_SWOT.threats },
            ].map((quad) => (
              <section
                key={quad.title}
                className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-5"
              >
                <h2 className="font-display text-xl font-semibold text-[var(--ui-ink)]">
                  {quad.title}
                </h2>
                <div className="mt-3 space-y-2.5">
                  {quad.items.map((item) => (
                    <div
                      key={item.id}
                      className="border-t border-[var(--ui-border)] pt-2 first:border-t-0 first:pt-0"
                    >
                      <div className="text-xs font-semibold text-[var(--ui-ink)]">
                        {item.title}
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <section className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-5">
            <h2 className="font-display text-xl font-semibold text-[var(--ui-ink)]">
              Mathematical Review Corrections
            </h2>
            <div className="mt-3 space-y-3">
              {PHD_SWOT.mathCorrections.map((mc) => (
                <div
                  key={mc.id}
                  className="rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] p-3.5 text-xs"
                >
                  <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                    <div>
                      <span className="font-mono-tabular text-[10px] uppercase text-[var(--ui-ink-muted)]">
                        Original Draft
                      </span>
                      <div className="font-mono-tabular mt-0.5 text-[var(--ui-ink-secondary)] line-through">
                        {mc.original}
                      </div>
                    </div>
                    <div>
                      <span className="font-mono-tabular text-[10px] uppercase text-[var(--ui-accent)]">
                        Committee-Corrected Expression
                      </span>
                      <div className="font-mono-tabular mt-0.5 font-semibold text-[var(--ui-ink)]">
                        {mc.corrected}
                      </div>
                    </div>
                  </div>
                  <p className="mt-2 text-[var(--ui-ink-secondary)]">{mc.rationale}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {PHD_SWOT.revisionPaths.map((rp) => (
              <div
                key={rp.title}
                className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4"
              >
                <div className="font-display text-lg font-semibold text-[var(--ui-ink)]">
                  {rp.title}
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-[var(--ui-accent)]">
                  {rp.scope}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
                  {rp.recommendation}
                </p>
              </div>
            ))}
          </section>
        </div>
      )}

      {/* TAB 5: 19-Task Interactive Roadmap (Firestore Persisted) */}
      {activeTab === "roadmap" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-5">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[var(--ui-ink)]">
                4-Phase Research &amp; Engineering Roadmap
              </h2>
              <p className="text-xs text-[var(--ui-ink-secondary)]">
                <span className="font-mono-tabular font-semibold text-[var(--ui-ink)]">
                  {completedTaskIds.length} / {ROADMAP_TASKS.length}
                </span>{" "}
                tasks completed ·{" "}
                <span className="font-mono-tabular font-semibold text-[var(--ui-accent)]">
                  {completedHours} / {totalHours} hours
                </span>{" "}
                ({Math.round((completedHours / totalHours) * 100)}%)
              </p>
            </div>

            <div className="text-xs">
              {user ? (
                <span className="font-mono-tabular text-[var(--ui-ink-secondary)]">
                  {savingRoadmap
                    ? "Syncing progress to Firebase…"
                    : "Synced to Firebase Firestore"}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => void signIn()}
                  className="font-semibold text-[var(--ui-accent)] underline"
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
            const phaseTitle = phaseTasks[0]?.phaseTitle ?? `Phase ${phaseNum}`;
            const phaseHrs = phaseTasks.reduce((a, b) => a + b.hours, 0);

            return (
              <section
                key={phaseNum}
                className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] p-5"
              >
                <div className="flex items-baseline justify-between border-b border-[var(--ui-border)] pb-2.5">
                  <h3 className="font-display text-xl font-semibold text-[var(--ui-ink)]">
                    {phaseTitle}
                  </h3>
                  <span className="font-mono-tabular text-xs text-[var(--ui-ink-muted)]">
                    {phaseHrs} hours
                  </span>
                </div>

                <div className="mt-3 divide-y divide-[#F4EFE6]">
                  {phaseTasks.map((task) => {
                    const checked = completedTaskIds.includes(task.id);
                    return (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => void toggleRoadmapTask(task.id)}
                        className="flex w-full items-start justify-between gap-4 py-2.5 text-left transition-colors hover:bg-[var(--ui-bg)]"
                      >
                        <div className="flex items-start gap-2.5">
                          {checked ? (
                            <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ui-accent)]" />
                          ) : (
                            <Square className="mt-0.5 h-4 w-4 shrink-0 text-[#A8A29E]" />
                          )}
                          <div>
                            <div
                              className={`text-xs font-semibold ${
                                checked
                                  ? "text-[var(--ui-ink-muted)] line-through"
                                  : "text-[var(--ui-ink)]"
                              }`}
                            >
                              {task.title}
                            </div>
                            <div className="mt-0.5 text-[11px] text-[var(--ui-ink-muted)]">
                              Deliverable: {task.deliverable}
                            </div>
                          </div>
                        </div>
                        <div className="shrink-0 text-right font-mono-tabular text-[11px]">
                          <div className="font-semibold text-[var(--ui-ink)]">
                            {task.hours}h
                          </div>
                          <div className="text-[var(--ui-ink-muted)]">{task.priority}</div>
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
  );
}
