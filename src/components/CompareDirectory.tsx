"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { getAllComparisonPairs } from "@/lib/calculator";

export default function CompareDirectory() {
  const allPairs = useMemo(() => getAllComparisonPairs(), []);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allPairs.filter((pair) => {
      if (category !== "all") {
        if (pair.toolA.category !== category && pair.toolB.category !== category) return false;
      }
      if (!q) return true;
      return (
        pair.toolA.name.toLowerCase().includes(q) ||
        pair.toolB.name.toLowerCase().includes(q) ||
        pair.toolA.categoryLabel.toLowerCase().includes(q) ||
        pair.toolB.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [allPairs, query, category]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tool name (e.g. HeyGen, ElevenLabs)..."
            aria-label="Filter comparisons"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 pl-9 pr-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by category">
          {[
            { id: "all", label: "All (36)" },
            { id: "voice", label: "Voice" },
            { id: "avatar", label: "Avatar & Video" },
            { id: "clipping", label: "Clipping" },
            { id: "editing", label: "Editing" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={category === tab.id}
              onClick={() => setCategory(tab.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                category === tab.id
                  ? "bg-emerald-500 text-slate-950"
                  : "bg-slate-800 text-slate-200 hover:bg-slate-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
          No comparisons match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((pair) => (
            <Link
              key={pair.slug}
              href={`/compare/${pair.slug}`}
              className="group rounded-xl border border-slate-800 bg-slate-900/65 p-5 hover:border-emerald-500/50 hover:bg-slate-900 transition flex items-center justify-between gap-3"
            >
              <div>
                <div className="font-semibold text-white group-hover:text-emerald-300 transition">
                  {pair.toolA.name} vs {pair.toolB.name}
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  {pair.toolA.categoryLabel}
                  {pair.toolA.category !== pair.toolB.category
                    ? ` vs ${pair.toolB.categoryLabel}`
                    : ""}
                </div>
              </div>
              <ArrowRight
                className="h-4 w-4 text-slate-400 group-hover:text-emerald-400 shrink-0 transition"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
