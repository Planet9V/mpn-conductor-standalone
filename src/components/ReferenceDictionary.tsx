"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { GLOSSARY_ENTRIES, type GlossaryDomain } from "@/lib/reference-data";

const DOMAINS: Array<"All" | GlossaryDomain> = [
  "All",
  "Lacanian Psychoanalysis",
  "CB5T & DISC Psychometrics",
  "Dynamical Systems & Chaos",
  "Neo-Riemannian & Music Theory",
  "Computational gGNN & Neural Audio",
];

export function ReferenceDictionary() {
  const [search, setSearch] = useState("");
  const [domain, setDomain] = useState<"All" | GlossaryDomain>("All");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return GLOSSARY_ENTRIES.filter((entry) => {
      if (domain !== "All" && entry.domain !== domain) return false;
      if (!q) return true;
      return (
        entry.term.toLowerCase().includes(q) ||
        entry.definition.toLowerCase().includes(q) ||
        entry.musicalMapping.toLowerCase().includes(q)
      );
    });
  }, [search, domain]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DFD3] pb-4">
        <div>
          <span className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#7C2D36]">
            MPN Codex Reference
          </span>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#1C1917]">
            56-Term Musical Psychometric Dictionary
          </h1>
        </div>
        <Link
          href="/wiki"
          className="rounded border border-[#E5DFD3] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:border-[#7C2D36]"
        >
          Open Full McKenney-Lacan Wiki
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-[#E5DFD3] bg-[#FFFFFF] p-4">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search terms, symbols, or musical mappings…"
          className="w-full max-w-md rounded border border-[#E5DFD3] bg-[#FBF9F5] px-3 py-2 text-xs text-[#1C1917]"
        />
        <div className="flex flex-wrap gap-1.5">
          {DOMAINS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDomain(d)}
              className={`rounded border px-2.5 py-1 text-[11px] font-medium ${
                domain === d
                  ? "border-[#7C2D36] bg-[#7C2D36] text-[#FBF9F5]"
                  : "border-[#E5DFD3] bg-[#FBF9F5] text-[#57534E]"
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((entry) => (
          <article
            key={entry.id}
            className="flex flex-col justify-between rounded border border-[#E5DFD3] bg-[#FFFFFF] p-4"
          >
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-[#1C1917]">
                  {entry.term}
                </h2>
                {entry.symbol && (
                  <span className="font-mono-tabular text-xs font-semibold text-[#7C2D36]">
                    {entry.symbol}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[#78716C]">{entry.domain}</div>
              <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
                {entry.definition}
              </p>
            </div>
            <div className="mt-3 border-t border-[#E5DFD3] pt-2 text-[11px] text-[#8A692C]">
              <span className="font-semibold">Mapping:</span>{" "}
              {entry.musicalMapping}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
