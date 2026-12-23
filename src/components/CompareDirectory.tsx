"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Search, TrendingDown } from "lucide-react";
import { calculateToolCost, formatUSD, getAllComparisonPairs } from "@/lib/calculator";
import AffiliateLink from "@/components/AffiliateLink";

const CATEGORY_TABS = [
  { id: "all", label: "All (36)" },
  { id: "voice", label: "Voice & Audio" },
  { id: "avatar", label: "Video & Avatars" },
  { id: "clipping", label: "Clipping" },
  { id: "editing", label: "Editing" },
];

interface CompareDirectoryProps {
  directAffiliateUrls?: Record<string, string>;
}

export default function CompareDirectory({ directAffiliateUrls }: CompareDirectoryProps) {
  const allPairs = useMemo(() => getAllComparisonPairs(), []);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [minutes, setMinutes] = useState<number>(60);

  const enrichedPairs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allPairs
      .filter((pair) => {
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
      })
      .map((pair) => {
        const resA = calculateToolCost(pair.toolA, {
          monthlyMinutes: minutes,
          billing: "annual",
          requireCommercial: true,
        });
        const resB = calculateToolCost(pair.toolB, {
          monthlyMinutes: minutes,
          billing: "annual",
          requireCommercial: true,
        });
        const cheaper = resA.monthlyCost <= resB.monthlyCost ? resA : resB;
        const pricier = resA.monthlyCost <= resB.monthlyCost ? resB : resA;
        const monthlyDiff = Number((pricier.monthlyCost - cheaper.monthlyCost).toFixed(2));
        const annualDiff = Number((monthlyDiff * 12).toFixed(2));
        return { pair, resA, resB, cheaper, pricier, monthlyDiff, annualDiff };
      });
  }, [allPairs, query, category, minutes]);

  return (
    <div data-compare-hub="true" className="space-y-6">
      <div className="md:sticky md:top-2 md:z-20 rounded-2xl border border-slate-800 bg-slate-950/90 backdrop-blur-md p-4 space-y-4">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="relative flex-1 lg:max-w-sm">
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

          <div
            className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0 flex-nowrap sm:flex-wrap"
            role="group"
            aria-label="Filter by category"
          >
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-compare-category={tab.id}
                aria-pressed={category === tab.id}
                onClick={() => setCategory(tab.id)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer whitespace-nowrap ${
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

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2 border-t border-slate-800/80">
          <div className="flex items-center justify-between sm:justify-start gap-2 text-xs sm:text-sm shrink-0">
            <label htmlFor="compare-hub-slider" className="text-slate-300 font-medium">
              Preview usage:
            </label>
            <span className="font-bold text-emerald-400 tabular-nums">{minutes} mins/mo</span>
          </div>
          <input
            id="compare-hub-slider"
            data-compare-usage-slider="true"
            type="range"
            min={10}
            max={300}
            step={10}
            value={minutes}
            aria-label="Monthly usage slider for comparison cards"
            aria-valuemin={10}
            aria-valuemax={300}
            aria-valuenow={minutes}
            aria-valuetext={`${minutes} minutes per month`}
            onChange={(e) => setMinutes(Number(e.target.value))}
            className="flex-1 cc-slider cursor-pointer"
          />
          <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
            Showing {enrichedPairs.length} / {allPairs.length} pairs (annual billing)
          </span>
        </div>
      </div>

      {enrichedPairs.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
          No comparisons match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {enrichedPairs.map(({ pair, resA, resB, cheaper, annualDiff }) => (
            <div
              key={pair.slug}
              className="rounded-2xl border border-slate-800 bg-slate-900/65 p-5 flex flex-col justify-between gap-4 hover:border-emerald-500/45 transition"
            >
              <div className="space-y-3">
                <div>
                  <Link
                    href={`/compare/${pair.slug}`}
                    className="font-bold text-white hover:text-emerald-300 transition text-base"
                  >
                    {pair.toolA.name} vs {pair.toolB.name}
                  </Link>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {pair.toolA.categoryLabel}
                    {pair.toolA.category !== pair.toolB.category
                      ? ` vs ${pair.toolB.categoryLabel}`
                      : ""}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-slate-950/75 border border-slate-800 px-3 py-2">
                    <div className="text-slate-400 truncate">{pair.toolA.name}</div>
                    <div className="font-bold text-white tabular-nums mt-0.5">
                      {formatUSD(resA.monthlyCost)}/mo
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-950/75 border border-slate-800 px-3 py-2">
                    <div className="text-slate-400 truncate">{pair.toolB.name}</div>
                    <div className="font-bold text-white tabular-nums mt-0.5">
                      {formatUSD(resB.monthlyCost)}/mo
                    </div>
                  </div>
                </div>

                {annualDiff > 0 ? (
                  <div className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 px-2.5 py-1 text-xs font-semibold text-emerald-300 tabular-nums">
                    <TrendingDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Save up to {formatUSD(annualDiff)}/yr with {cheaper.tool.name}
                  </div>
                ) : (
                  <div className="inline-flex items-center rounded-full bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-300">
                    Same cost at {minutes}m/mo
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-3 border-t border-slate-800/80">
                <AffiliateLink
                  slug={cheaper.tool.slug}
                  source={`compare_hub_${pair.slug}`}
                  directHref={directAffiliateUrls?.[cheaper.tool.slug]}
                  className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 px-3 py-2 text-xs font-semibold text-slate-950 transition whitespace-nowrap"
                >
                  Try {cheaper.tool.name}
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </AffiliateLink>
                <Link
                  href={`/compare/${pair.slug}`}
                  className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-slate-700 hover:border-slate-500 px-3 py-2 text-xs font-medium text-slate-200 hover:text-white transition whitespace-nowrap"
                >
                  Compare
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
