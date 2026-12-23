"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Check, Layers3 } from "lucide-react";
import { calculateToolCost, formatUSD, getAllTools } from "@/lib/calculator";
import {
  buildStackShareUrl,
  formatStackCsv,
  formatStackQuoteMarkdown,
  formatStackQuoteText,
  type StackQuoteData,
} from "@/lib/export-utils";
import QuoteExportActions from "@/components/QuoteExportActions";
import AffiliateLink from "@/components/AffiliateLink";

const MAX_TOOLS = 4;
const MIN_TOOLS = 2;

interface HomepageStackCalculatorProps {
  directAffiliateUrls?: Record<string, string>;
}

export default function HomepageStackCalculator({
  directAffiliateUrls,
}: HomepageStackCalculatorProps) {
  const allTools = useMemo(() => getAllTools(), []);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(["elevenlabs", "descript"]);
  const [minutes, setMinutes] = useState<number>(60);

  // Restore saved stack configuration only after mount to avoid hydration mismatches
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const rawStack = params.get("stack");
    if (rawStack) {
      const validSet = new Set(allTools.map((t) => t.slug));
      const parsed = Array.from(
        new Set(
          rawStack
            .split(",")
            .map((s) => s.trim())
            .filter((s) => validSet.has(s))
        )
      ).slice(0, MAX_TOOLS);
      if (parsed.length >= MIN_TOOLS) {
        setSelectedSlugs(parsed);
      }
    }
    const rawMinutes = Number(params.get("m"));
    if (Number.isFinite(rawMinutes) && rawMinutes >= 10 && rawMinutes <= 500) {
      setMinutes(Math.round(rawMinutes / 10) * 10);
    }
  }, [allTools]);

  const toggleTool = (slug: string) => {
    setSelectedSlugs((prev) => {
      if (prev.includes(slug)) {
        if (prev.length <= MIN_TOOLS) return prev;
        return prev.filter((s) => s !== slug);
      }
      if (prev.length >= MAX_TOOLS) return prev;
      return [...prev, slug];
    });
  };

  const breakdown = useMemo(() => {
    return selectedSlugs
      .map((slug) => allTools.find((t) => t.slug === slug))
      .filter((t): t is NonNullable<typeof t> => Boolean(t))
      .map((tool) => {
        const annual = calculateToolCost(tool, {
          monthlyMinutes: minutes,
          billing: "annual",
          requireCommercial: true,
        });
        const monthly = calculateToolCost(tool, {
          monthlyMinutes: minutes,
          billing: "monthly",
          requireCommercial: true,
        });
        return {
          tool,
          annualMonthly: annual.monthlyCost,
          standaloneMonthly: monthly.monthlyCost,
          annualTotal: Number((annual.monthlyCost * 12).toFixed(2)),
          standaloneAnnualTotal: Number((monthly.monthlyCost * 12).toFixed(2)),
          tierName: `${annual.recommendedTier.name}${annual.packsNeeded > 1 ? ` ×${annual.packsNeeded}` : ""}`,
        };
      });
  }, [allTools, selectedSlugs, minutes]);

  const totals = useMemo(() => {
    const annualTotal = breakdown.reduce((sum, item) => sum + item.annualTotal, 0);
    const standaloneAnnualTotal = breakdown.reduce(
      (sum, item) => sum + item.standaloneAnnualTotal,
      0
    );
    const annualMonthly = breakdown.reduce((sum, item) => sum + item.annualMonthly, 0);
    const savings = Math.max(0, standaloneAnnualTotal - annualTotal);
    return {
      annualMonthly: Number(annualMonthly.toFixed(2)),
      annualTotal: Number(annualTotal.toFixed(2)),
      standaloneAnnualTotal: Number(standaloneAnnualTotal.toFixed(2)),
      savings: Number(savings.toFixed(2)),
    };
  }, [breakdown]);

  const buildQuoteData = (): StackQuoteData => {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://creator-ai-calc-lv1o.vercel.app";
    return {
      title: `Custom ${selectedSlugs.length}-Tool Creator Stack`,
      minutes,
      billing: "annual",
      shareUrl: buildStackShareUrl(origin, {
        slugs: selectedSlugs,
        minutes,
        billing: "annual",
        path: "/",
        hash: "homepage-stack",
      }),
      totalMonthly: totals.annualMonthly,
      totalAnnual: totals.annualTotal,
      annualSavings: totals.savings,
      rows: breakdown.map((b) => ({
        toolName: b.tool.name,
        planName: b.tierName,
        minutes,
        billing: "annual",
        monthlyCost: b.annualMonthly,
        annualCost: b.annualTotal,
        monthlyBillingCost: b.standaloneMonthly,
        annualSavings: Number(Math.max(0, b.standaloneAnnualTotal - b.annualTotal).toFixed(2)),
      })),
    };
  };

  return (
    <section
      id="homepage-stack"
      data-homepage-stack-calc="true"
      aria-label="Interactive Custom Creator Stack ROI Calculator"
      className="space-y-5"
    >
      <div>
        <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-1.5">
          <Layers3 className="h-4 w-4" aria-hidden="true" />
          Stack ROI Estimator
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Quick Multi-Tool Annual Savings Check
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Pick 2–4 tools in your workflow and slide your monthly minutes to compare annual vs.
          month-to-month totals.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start rounded-2xl border border-slate-800 bg-slate-900/75 p-5 sm:p-6">
        <div className="md:col-span-7 space-y-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <label htmlFor="homepage-stack-minutes" className="font-medium text-slate-300">
                Monthly Output Minutes
              </label>
              <span className="font-bold text-emerald-400 tabular-nums">{minutes} mins/mo</span>
            </div>
            <input
              id="homepage-stack-minutes"
              type="range"
              min={10}
              max={500}
              step={10}
              value={minutes}
              aria-label="Creator stack output minutes"
              aria-valuemin={10}
              aria-valuemax={500}
              aria-valuenow={minutes}
              aria-valuetext={`${minutes} minutes per month`}
              onChange={(e) => setMinutes(Number(e.target.value))}
              className="w-full cc-slider cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
              <span>10m</span>
              <span>120m</span>
              <span>250m</span>
              <span>500m</span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Select 2 to 4 tools ({selectedSlugs.length} selected)</span>
              {selectedSlugs.length >= MAX_TOOLS && (
                <span className="text-amber-300">Max 4 selected</span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {allTools.map((tool) => {
                const checked = selectedSlugs.includes(tool.slug);
                const disabled =
                  (!checked && selectedSlugs.length >= MAX_TOOLS) ||
                  (checked && selectedSlugs.length <= MIN_TOOLS);
                return (
                  <button
                    key={tool.slug}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    disabled={disabled}
                    onClick={() => toggleTool(tool.slug)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-left transition flex items-center justify-between gap-2 cursor-pointer ${
                      checked
                        ? "border-emerald-500/70 bg-emerald-500/15 text-white"
                        : "border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-600"
                    } ${disabled && !checked ? "opacity-50 cursor-not-allowed" : ""}`}
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold truncate">{tool.name}</span>
                      <span className="block text-[11px] text-slate-400 truncate">
                        {tool.categoryLabel}
                      </span>
                    </span>
                    <span
                      className={`h-5 w-5 rounded-md border flex items-center justify-center shrink-0 ${
                        checked
                          ? "border-emerald-400 bg-emerald-500 text-slate-950"
                          : "border-slate-600"
                      }`}
                    >
                      {checked && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="md:col-span-5 rounded-xl border border-emerald-500/35 bg-slate-950/85 p-5 space-y-4">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">
                Annual Billing Total
              </div>
              <div className="text-2xl sm:text-3xl font-bold text-white tabular-nums mt-0.5">
                {formatUSD(totals.annualTotal)}
                <span className="text-xs font-normal text-slate-400">/yr</span>
              </div>
              <div className="text-xs text-slate-400 tabular-nums mt-0.5">
                ({formatUSD(totals.annualMonthly)}/mo effective)
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[11px] text-slate-400">Monthly Standalone</div>
              <div className="text-sm font-medium text-slate-400 line-through tabular-nums">
                {formatUSD(totals.standaloneAnnualTotal)}/yr
              </div>
              <div className="text-xs font-bold text-emerald-400 tabular-nums mt-1">
                Save {formatUSD(totals.savings)}/yr
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            {breakdown.map(({ tool, annualMonthly, tierName }) => (
              <div
                key={tool.slug}
                className="flex items-center justify-between gap-2 text-xs sm:text-sm"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-white truncate">{tool.name}</div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {tierName} • {formatUSD(annualMonthly)}/mo
                  </div>
                </div>
                <AffiliateLink
                  slug={tool.slug}
                  source="homepage_stack"
                  directHref={directAffiliateUrls?.[tool.slug]}
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 px-3 py-1.5 text-xs font-semibold text-slate-950 transition"
                >
                  Open
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </AffiliateLink>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-800/80">
            <QuoteExportActions
              contextId="homepage-stack"
              csvFilename={`creatorcostai-stack-${minutes}m.csv`}
              getMarkdown={() => formatStackQuoteMarkdown(buildQuoteData())}
              getText={() => formatStackQuoteText(buildQuoteData())}
              getCsv={() => formatStackCsv(buildQuoteData())}
            />
          </div>
        </div>
      </div>

      {/* Mobile sticky summary banner when 2+ tools are selected */}
      {selectedSlugs.length >= MIN_TOOLS && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-30 px-3 pb-3 pointer-events-none">
          <div className="pointer-events-auto rounded-xl border border-emerald-500/40 bg-slate-950/95 backdrop-blur-md px-4 py-2.5 flex items-center justify-between gap-3 shadow-xl shadow-black/50">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">
                {selectedSlugs.length}-tool stack • {formatUSD(totals.annualMonthly)}/mo
              </div>
              <div className="text-[11px] text-emerald-400 tabular-nums">
                Save {formatUSD(totals.savings)}/yr on annual billing
              </div>
            </div>
            <AffiliateLink
              slug={selectedSlugs[0]}
              source="homepage_stack"
              directHref={directAffiliateUrls?.[selectedSlugs[0]]}
              className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950"
            >
              Start
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </AffiliateLink>
          </div>
        </div>
      )}
    </section>
  );
}
