"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, TrendingDown } from "lucide-react";
import {
  calculateToolCost,
  formatUSD,
  getAlternativesForTool,
  getCanonicalPairSlug,
  getToolBySlug,
} from "@/lib/calculator";
import AffiliateLink from "@/components/AffiliateLink";
import type { BillingCycle, Tool } from "@/lib/types";

interface AlternativesClientProps {
  targetSlug: string;
  directAffiliateUrls?: Record<string, string>;
}

export default function AlternativesClient({
  targetSlug,
  directAffiliateUrls,
}: AlternativesClientProps) {
  const target = useMemo(() => getToolBySlug(targetSlug)!, [targetSlug]);
  const [minutes, setMinutes] = useState<number>(60);
  const [billing, setBilling] = useState<BillingCycle>("annual");

  const targetCost = useMemo(
    () =>
      calculateToolCost(target, {
        monthlyMinutes: minutes,
        billing,
        requireCommercial: true,
      }),
    [target, minutes, billing]
  );

  const { sameCategory, otherCategories } = useMemo(() => {
    const groups = getAlternativesForTool(targetSlug);
    const decorate = (list: Tool[]) =>
      list
        .map((alt) => {
          const cost = calculateToolCost(alt, {
            monthlyMinutes: minutes,
            billing,
            requireCommercial: true,
          });
          const diff = Number((targetCost.monthlyCost - cost.monthlyCost).toFixed(2));
          const pairSlug = getCanonicalPairSlug(target.slug, alt.slug);
          return { alt, cost, diff, pairSlug };
        })
        .sort((a, b) => a.cost.monthlyCost - b.cost.monthlyCost);

    return {
      sameCategory: decorate(groups.sameCategory),
      otherCategories: decorate(groups.otherCategories),
    };
  }, [targetSlug, target.slug, minutes, billing, targetCost.monthlyCost]);

  const bestAlt = sameCategory[0] ?? otherCategories[0] ?? null;
  const bestAltAnnualSavings = bestAlt
    ? Number((bestAlt.diff * 12).toFixed(2))
    : 0;

  const renderGroup = (
    title: string,
    subtitle: string,
    items: typeof sameCategory
  ) => {
    if (items.length === 0) return null;
    return (
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-white">{title}</h2>
          <p className="text-sm text-slate-400 mt-0.5">{subtitle}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {items.map(({ alt, cost, diff, pairSlug }) => {
            const isBestValue = bestAlt?.alt.slug === alt.slug && diff > 0;
            return (
            <div
              key={alt.slug}
              className={`rounded-2xl border p-6 flex flex-col justify-between ${
                isBestValue
                  ? "border-emerald-500/70 bg-emerald-950/20"
                  : "border-slate-800 bg-slate-900/70"
              }`}
            >
              <div>
                {isBestValue && (
                  <div className="mb-3 inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                    Best Value Alternative
                  </div>
                )}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <h3 className="text-xl font-bold text-white">{alt.name}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">{alt.categoryLabel}</p>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-2xl font-bold text-white tabular-nums">
                      {formatUSD(cost.monthlyCost)}
                      <span className="text-xs font-normal text-slate-400">/mo</span>
                    </div>
                    {diff > 0 ? (
                      <div className="inline-flex flex-col items-end text-xs font-semibold text-emerald-400 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                          Save {formatUSD(diff)}/mo
                        </span>
                        <span className="text-[11px] font-medium text-emerald-300/90">
                          {formatUSD(diff * 12)}/yr vs {target.name}
                        </span>
                      </div>
                    ) : diff < 0 ? (
                      <div className="text-xs text-slate-400 tabular-nums">
                        +{formatUSD(Math.abs(diff))}/mo vs {target.name}
                      </div>
                    ) : (
                      <div className="text-xs text-slate-400">Same price</div>
                    )}
                  </div>
                </div>

                <p className="text-sm text-slate-300 mb-3">{alt.tagline}</p>
                <p className="text-xs text-slate-400">
                  <strong className="text-slate-200">Recommended plan:</strong>{" "}
                  {cost.recommendedTier.name}
                  {cost.packsNeeded > 1 ? ` ×${cost.packsNeeded}` : ""} (
                  {formatUSD(cost.effectiveCostPerMinute, 3)}/min)
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-800 flex flex-wrap items-center gap-2.5">
                <AffiliateLink
                  slug={alt.slug}
                  source={`alt_${target.slug}`}
                  directHref={directAffiliateUrls?.[alt.slug]}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition ${
                    diff > 0
                      ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                      : "bg-slate-800 text-white hover:bg-emerald-500 hover:text-slate-950"
                  }`}
                >
                  Try {alt.name} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="sr-only"> (opens in new tab)</span>
                </AffiliateLink>
                {pairSlug && (
                  <Link
                    href={`/compare/${pairSlug}`}
                    className="inline-flex items-center rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:border-emerald-500/50 hover:text-emerald-300 transition"
                  >
                    Compare vs {target.name}
                  </Link>
                )}
              </div>
            </div>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div data-alternatives-calculator={target.slug} className="space-y-8">
      {/* Interactive Workload Controls */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <label htmlFor="alt-minutes" className="font-medium text-slate-300">
              Benchmark Workload
            </label>
            <span className="font-bold text-white tabular-nums">
              {minutes} mins/mo • {target.name}:{" "}
              <span className="text-emerald-400">{formatUSD(targetCost.monthlyCost)}/mo</span>
            </span>
          </div>
          <input
            id="alt-minutes"
            type="range"
            min={10}
            max={360}
            step={10}
            value={minutes}
            aria-label={`Monthly workload in minutes for ${target.name} alternatives`}
            aria-valuemin={10}
            aria-valuemax={360}
            aria-valuenow={minutes}
            aria-valuetext={`${minutes} minutes per month`}
            onChange={(e) => setMinutes(Number(e.target.value))}
            className="w-full cc-slider cursor-pointer"
          />
        </div>

        <div className="inline-flex rounded-lg border border-slate-700 bg-slate-950 p-1 text-xs sm:text-sm self-start md:self-auto">
          <button
            type="button"
            aria-pressed={billing === "annual"}
            onClick={() => setBilling("annual")}
            className={`px-3 py-1.5 rounded-md font-medium cursor-pointer ${
              billing === "annual"
                ? "bg-emerald-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            Annual
          </button>
          <button
            type="button"
            aria-pressed={billing === "monthly"}
            onClick={() => setBilling("monthly")}
            className={`px-3 py-1.5 rounded-md font-medium cursor-pointer ${
              billing === "monthly"
                ? "bg-emerald-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            Monthly
          </button>
        </div>
      </div>

      {/* Best Value Alternative Spotlight */}
      {bestAlt && (
        <div
          data-best-value-spotlight={bestAlt.alt.slug}
          className="rounded-2xl border border-emerald-500/40 bg-gradient-to-r from-emerald-950/50 via-slate-900/90 to-slate-900/90 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
              {bestAlt.diff > 0 ? "Best Value Alternative" : "Lowest-Cost Alternative"}
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white">
              {bestAlt.diff > 0 ? (
                <>
                  Switch to {bestAlt.alt.name} &amp; save{" "}
                  <span className="text-emerald-400 tabular-nums">
                    {formatUSD(bestAltAnnualSavings)}/year
                  </span>
                </>
              ) : (
                <>
                  {target.name} stays competitive at {minutes} mins/mo — closest rival is{" "}
                  {bestAlt.alt.name} ({formatUSD(bestAlt.cost.monthlyCost)}/mo)
                </>
              )}
            </h2>
            <p className="text-sm text-slate-300">
              {bestAlt.alt.name} ({bestAlt.cost.recommendedTier.name}):{" "}
              <strong className="text-white tabular-nums">
                {formatUSD(bestAlt.cost.monthlyCost)}/mo
              </strong>{" "}
              vs {target.name} ({targetCost.recommendedTier.name}):{" "}
              <strong className="text-white tabular-nums">
                {formatUSD(targetCost.monthlyCost)}/mo
              </strong>{" "}
              on {billing} billing.
            </p>
          </div>
          <AffiliateLink
            slug={bestAlt.alt.slug}
            source={`alt_best_${target.slug}`}
            directHref={directAffiliateUrls?.[bestAlt.alt.slug]}
            className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition"
          >
            Try {bestAlt.alt.name}
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only"> (opens in new tab)</span>
          </AffiliateLink>
        </div>
      )}

      {sameCategory.length > 0
        ? renderGroup(
            `Direct ${target.categoryLabel} Alternatives`,
            `Same-category competitors sorted strictly from lowest to highest cost at ${minutes} mins/mo.`,
            sameCategory
          )
        : (
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 text-sm text-slate-300">
            No other tools in our dataset are dedicated purely to <strong className="text-white">{target.categoryLabel}</strong>. Below are adjacent AI creator tools (including editors with built-in clipping/workflows) sorted lowest to highest cost.
          </div>
        )}

      {renderGroup(
        "Adjacent & Cross-Category AI Creator Tools",
        `Broader workflow tools sorted lowest to highest cost at ${minutes} mins/mo (${billing}).`,
        otherCategories
      )}
    </div>
  );
}
