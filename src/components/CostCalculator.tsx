"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  Award,
  BarChart3,
  Check,
  Copy,
  Info,
  Share2,
  SlidersHorizontal,
} from "lucide-react";
import {
  formatUSD,
  getMaxAnnualDiscountPercent,
  rankToolsForWorkload,
  WORKLOAD_PRESETS,
} from "@/lib/calculator";
import AffiliateLink from "@/components/AffiliateLink";
import type { BillingCycle, CalculatedResult, ToolCategory } from "@/lib/types";

export interface CalculatorState {
  monthlyMinutes: number;
  billing: BillingCycle;
  category: ToolCategory | "all";
  requireCommercial: boolean;
  requireVoiceCloning: boolean;
  require4K: boolean;
  allowMultiPack: boolean;
}

interface CostCalculatorProps {
  lockedSlugs?: string[];
  initialMinutes?: number;
  initialCategory?: ToolCategory | "all";
  sourceTag?: string;
  compact?: boolean;
  hide4KFilter?: boolean;
  syncUrl?: boolean;
  directAffiliateUrls?: Record<string, string>;
  onStateChange?: (state: CalculatorState, results: CalculatedResult[]) => void;
}

const CATEGORY_TABS: Array<{ id: ToolCategory | "all"; label: string }> = [
  { id: "all", label: "All Tools" },
  { id: "voice", label: "AI Voice" },
  { id: "avatar", label: "AI Avatars & Video" },
  { id: "clipping", label: "Shorts Clipping" },
  { id: "editing", label: "Podcast & Editing" },
];

export default function CostCalculator({
  lockedSlugs,
  initialMinutes = 60,
  initialCategory = "all",
  sourceTag = "calculator",
  compact = false,
  hide4KFilter = false,
  syncUrl = false,
  directAffiliateUrls,
  onStateChange,
}: CostCalculatorProps) {
  const [monthlyMinutes, setMonthlyMinutes] = useState<number>(initialMinutes);
  const [billing, setBilling] = useState<BillingCycle>("annual");
  const [category, setCategory] = useState<ToolCategory | "all">(initialCategory);
  const [requireCommercial, setRequireCommercial] = useState<boolean>(true);
  const [requireVoiceCloning, setRequireVoiceCloning] = useState<boolean>(false);
  const [require4K, setRequire4K] = useState<boolean>(false);
  const [allowMultiPack, setAllowMultiPack] = useState<boolean>(true);
  const [chartMetric, setChartMetric] = useState<"monthly" | "perMin">("monthly");
  const [copiedState, setCopiedState] = useState<"idle" | "link" | "quote">("idle");
  const [hydrated, setHydrated] = useState<boolean>(false);

  const lockedKey = lockedSlugs && lockedSlugs.length > 0 ? lockedSlugs.join(",") : "";
  const stableLockedSlugs = useMemo(
    () => (lockedKey ? lockedKey.split(",") : undefined),
    [lockedKey]
  );
  const isLocked = Boolean(stableLockedSlugs && stableLockedSlugs.length > 0);
  const maxDiscountPct = useMemo(() => getMaxAnnualDiscountPercent(), []);

  // SSG-safe URL hydration without useSearchParams()
  useEffect(() => {
    if (syncUrl && typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const mins = Number(params.get("mins"));
      if (Number.isFinite(mins) && mins >= 10 && mins <= 600) {
        setMonthlyMinutes(Math.round(mins / 10) * 10);
      }
      const b = params.get("billing");
      if (b === "monthly" || b === "annual") setBilling(b);
      const cat = params.get("cat");
      if (cat && ["all", "voice", "avatar", "clipping", "editing"].includes(cat)) {
        setCategory(cat as ToolCategory | "all");
      }
      if (params.has("comm")) setRequireCommercial(params.get("comm") !== "0");
      if (params.has("clone")) setRequireVoiceCloning(params.get("clone") === "1");
      if (params.has("4k")) setRequire4K(params.get("4k") === "1");
      if (params.has("multi")) setAllowMultiPack(params.get("multi") !== "0");
    }
    setHydrated(true);
  }, [syncUrl]);

  useEffect(() => {
    if (!syncUrl || !hydrated || typeof window === "undefined") return;
    const params = new URLSearchParams();
    params.set("mins", String(monthlyMinutes));
    params.set("billing", billing);
    if (!isLocked && category !== "all") params.set("cat", category);
    if (!requireCommercial) params.set("comm", "0");
    if (requireVoiceCloning) params.set("clone", "1");
    if (require4K) params.set("4k", "1");
    if (!allowMultiPack) params.set("multi", "0");
    const nextUrl = `${window.location.pathname}?${params.toString()}${window.location.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, "", nextUrl);
    }
  }, [
    syncUrl,
    hydrated,
    monthlyMinutes,
    billing,
    category,
    isLocked,
    requireCommercial,
    requireVoiceCloning,
    require4K,
    allowMultiPack,
  ]);

  const show4KToggle = !hide4KFilter && (isLocked || category !== "voice");
  const effectiveRequire4K = show4KToggle ? require4K : false;

  const results = useMemo(
    () =>
      rankToolsForWorkload(
        {
          monthlyMinutes,
          billing,
          category: isLocked ? "all" : category,
          requireCommercial,
          requireVoiceCloning,
          require4K: effectiveRequire4K,
          allowMultiPack,
        },
        stableLockedSlugs
      ),
    [
      monthlyMinutes,
      billing,
      category,
      isLocked,
      requireCommercial,
      requireVoiceCloning,
      effectiveRequire4K,
      allowMultiPack,
      stableLockedSlugs,
    ]
  );

  useEffect(() => {
    if (!onStateChange) return;
    onStateChange(
      {
        monthlyMinutes,
        billing,
        category,
        requireCommercial,
        requireVoiceCloning,
        require4K: effectiveRequire4K,
        allowMultiPack,
      },
      results
    );
    // Notify parent only on primitive filter/workload changes to prevent render loops
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    onStateChange,
    monthlyMinutes,
    billing,
    category,
    requireCommercial,
    requireVoiceCloning,
    effectiveRequire4K,
    allowMultiPack,
  ]);

  const matchingResults = results.filter((r) => r.meetsAllRequirements);
  const lowestCost = matchingResults[0]?.monthlyCost ?? results[0]?.monthlyCost ?? 0;

  const maxBarValue = useMemo(() => {
    const vals = results.map((r) =>
      chartMetric === "monthly" ? r.monthlyCost : r.effectiveCostPerMinute
    );
    return Math.max(0.01, ...vals);
  }, [results, chartMetric]);

  async function copyShareLink() {
    if (typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedState("link");
      setTimeout(() => setCopiedState("idle"), 2000);
    } catch {
      setCopiedState("idle");
    }
  }

  async function copyMarkdownQuote() {
    if (typeof window === "undefined") return;
    const lines = [
      `CreatorCostAI Quote — ${monthlyMinutes} mins/mo (${billing} billing, ${requireCommercial ? "commercial" : "personal"})`,
      ...results.map(
        (r) =>
          `- ${r.tool.name}: ${formatUSD(r.monthlyCost)}/mo (${r.recommendedTier.name}${r.packsNeeded > 1 ? ` x${r.packsNeeded}` : ""}, ${r.monthlyCost === 0 ? "Free" : `${formatUSD(r.effectiveCostPerMinute, 3)}/min`})${r.meetsAllRequirements ? "" : " [Missing: " + r.missingFilters.join(", ") + "]"}`
      ),
      `Link: ${window.location.href}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedState("quote");
      setTimeout(() => setCopiedState("idle"), 2000);
    } catch {
      setCopiedState("idle");
    }
  }

  return (
    <div className="space-y-7 min-w-0 max-w-full">
      {/* Controls Panel */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 sm:p-7 shadow-xl shadow-black/25">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="h-5 w-5 text-emerald-400 shrink-0" aria-hidden="true" />
            <h2 className="text-base sm:text-lg font-semibold text-white">
              {isLocked
                ? "Adjust Your Monthly Workload"
                : "Configure Your Monthly Production Workload"}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Billing Toggle */}
            <div
              className="inline-flex items-center rounded-lg border border-slate-700/80 bg-slate-950 p-1"
              role="group"
              aria-label="Billing cycle"
            >
              <button
                type="button"
                aria-pressed={billing === "annual"}
                onClick={() => setBilling("annual")}
                className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition cursor-pointer ${
                  billing === "annual"
                    ? "bg-emerald-500 text-slate-950 shadow-sm"
                    : "text-slate-100 hover:text-white"
                }`}
              >
                Annual{" "}
                <span
                  className={
                    billing === "annual"
                      ? "text-slate-900 font-semibold"
                      : "text-emerald-400"
                  }
                >
                  Save up to {maxDiscountPct}%
                </span>
              </button>
              <button
                type="button"
                aria-pressed={billing === "monthly"}
                onClick={() => setBilling("monthly")}
                className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition cursor-pointer ${
                  billing === "monthly"
                    ? "bg-emerald-500 text-slate-950 shadow-sm"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Monthly
              </button>
            </div>

            {syncUrl && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={copyShareLink}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-200 hover:border-emerald-500/60 hover:text-emerald-300 transition cursor-pointer"
                >
                  {copiedState === "link" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied URL!
                    </>
                  ) : (
                    <>
                      <Share2 className="h-3.5 w-3.5" /> Share
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={copyMarkdownQuote}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-200 hover:border-emerald-500/60 hover:text-emerald-300 transition cursor-pointer"
                >
                  {copiedState === "quote" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied Quote!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Quote
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Slider + Creator-Friendly Presets */}
        <div className="mt-6 space-y-5">
          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor="workload-minutes" className="text-sm font-medium text-slate-300">
                Monthly Output Volume
              </label>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-bold text-white tabular-nums">
                  {monthlyMinutes}
                </span>
                <span className="text-sm text-slate-400">mins / mo</span>
              </div>
            </div>
            <input
              id="workload-minutes"
              type="range"
              min={10}
              max={600}
              step={10}
              value={monthlyMinutes}
              aria-valuetext={`${monthlyMinutes} minutes per month`}
              onChange={(e) => setMonthlyMinutes(Number(e.target.value))}
              className="w-full cc-slider cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
              <span>10m</span>
              <span>150m</span>
              <span>300m</span>
              <span>450m</span>
              <span>600m</span>
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-400 mb-2">
              Not sure how many minutes you need? Pick a creator preset:
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {WORKLOAD_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={monthlyMinutes === preset.minutes}
                  onClick={() => setMonthlyMinutes(preset.minutes)}
                  className={`px-3 py-2 rounded-lg border text-left transition cursor-pointer ${
                    monthlyMinutes === preset.minutes
                      ? "border-emerald-500/70 bg-emerald-500/15 text-emerald-200"
                      : "border-slate-700/80 bg-slate-950/60 text-slate-200 hover:border-slate-600"
                  }`}
                >
                  <div className="text-xs font-semibold whitespace-nowrap">{preset.label}</div>
                  <div className="text-[11px] text-slate-400 tabular-nums">
                    {preset.helper} ({preset.minutes}m)
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Category Tabs + Feature Toggles */}
        <div className="mt-6 pt-5 border-t border-slate-800 flex flex-col gap-4">
          {!isLocked && (
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="Filter by tool category"
            >
              {CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={category === tab.id}
                  onClick={() => setCategory(tab.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition cursor-pointer ${
                    category === tab.id
                      ? "bg-slate-100 text-slate-950"
                      : "bg-slate-800/80 text-slate-200 hover:bg-slate-700 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-700/80 bg-slate-950/60 cursor-pointer hover:border-slate-600">
              <input
                type="checkbox"
                checked={requireCommercial}
                onChange={(e) => setRequireCommercial(e.target.checked)}
                className="accent-emerald-500 h-4 w-4 rounded"
              />
              <span className="text-slate-200">Commercial License</span>
            </label>
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-700/80 bg-slate-950/60 cursor-pointer hover:border-slate-600">
              <input
                type="checkbox"
                checked={requireVoiceCloning}
                onChange={(e) => setRequireVoiceCloning(e.target.checked)}
                className="accent-emerald-500 h-4 w-4 rounded"
              />
              <span className="text-slate-200">Voice Cloning</span>
            </label>
            {show4KToggle && (
              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-700/80 bg-slate-950/60 cursor-pointer hover:border-slate-600">
                <input
                  type="checkbox"
                  checked={require4K}
                  onChange={(e) => setRequire4K(e.target.checked)}
                  className="accent-emerald-500 h-4 w-4 rounded"
                />
                <span className="text-slate-200">4K Export</span>
              </label>
            )}
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-700/80 bg-slate-950/60 cursor-pointer hover:border-slate-600">
              <input
                type="checkbox"
                checked={allowMultiPack}
                onChange={(e) => setAllowMultiPack(e.target.checked)}
                className="accent-emerald-500 h-4 w-4 rounded"
              />
              <span className="text-slate-200">Allow Multi-Seat Stacking</span>
            </label>
          </div>
        </div>
      </div>

      {/* Visual Cost Comparison Bar Chart */}
      {results.length >= 2 && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/65 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              <h3 className="text-sm sm:text-base font-semibold text-white">
                Visual Cost Comparison at {monthlyMinutes} mins/mo ({billing})
              </h3>
            </div>
            <div
              className="inline-flex rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-xs self-start"
              role="group"
              aria-label="Chart metric"
            >
              <button
                type="button"
                aria-pressed={chartMetric === "monthly"}
                onClick={() => setChartMetric("monthly")}
                className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                  chartMetric === "monthly"
                    ? "bg-slate-200 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                $/month
              </button>
              <button
                type="button"
                aria-pressed={chartMetric === "perMin"}
                onClick={() => setChartMetric("perMin")}
                className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                  chartMetric === "perMin"
                    ? "bg-slate-200 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                $/minute
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {results.map((item, idx) => {
              const value =
                chartMetric === "monthly" ? item.monthlyCost : item.effectiveCostPerMinute;
              const widthPct = value === 0 ? 4 : Math.max(6, Math.round((value / maxBarValue) * 100));
              const isWinner =
                idx === 0 && item.meetsAllRequirements && item.monthlyCost === lowestCost;

              return (
                <div key={item.tool.slug} className="grid grid-cols-12 items-center gap-3 text-xs sm:text-sm">
                  <div className="col-span-4 sm:col-span-3 truncate font-medium text-slate-200">
                    {item.tool.name}
                    {!item.meetsAllRequirements && (
                      <span className="ml-1 text-amber-400" title={`Missing: ${item.missingFilters.join(", ")}`}>
                        *
                      </span>
                    )}
                  </div>
                  <div className="col-span-5 sm:col-span-7 h-6 rounded-md bg-slate-950 border border-slate-800/80 overflow-hidden">
                    <div
                      className={`h-full rounded-md transition-all duration-300 ${
                        !item.meetsAllRequirements
                          ? "bg-amber-500/50"
                          : isWinner
                            ? "bg-gradient-to-r from-emerald-500 to-emerald-400"
                            : "bg-sky-500/70"
                      }`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                  <div className="col-span-3 sm:col-span-2 text-right font-semibold tabular-nums whitespace-nowrap">
                    <span className={isWinner ? "text-emerald-400" : "text-white"}>
                      {value === 0
                        ? "Free"
                        : chartMetric === "monthly"
                          ? `${formatUSD(value)}/mo`
                          : `${formatUSD(value, 3)}/m`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          {results.some((r) => !r.meetsAllRequirements) && (
            <p className="mt-3 text-[11px] text-amber-300">
              * Amber bars indicate tools missing one or more selected feature filters.
            </p>
          )}
        </div>
      )}

      {/* Ranked Cards */}
      <div
        className={`grid gap-4 ${
          results.length === 1
            ? "grid-cols-1"
            : results.length === 2
              ? "grid-cols-1 md:grid-cols-2"
              : "grid-cols-1 md:grid-cols-2 xl:grid-cols-3"
        }`}
      >
        {results.map((item, idx) => {
          const isWinner =
            results.length > 1 &&
            idx === 0 &&
            item.meetsAllRequirements &&
            item.monthlyCost === lowestCost;
          const isPrimaryCta = results.length === 1 || isWinner;

          return (
            <div
              key={item.tool.slug}
              className={`relative flex flex-col justify-between rounded-2xl border p-5 sm:p-6 transition ${
                isWinner
                  ? "border-emerald-500/70 bg-gradient-to-b from-emerald-950/40 via-slate-900/90 to-slate-900/90 shadow-lg shadow-emerald-950/40"
                  : !item.meetsAllRequirements
                    ? "border-amber-500/40 bg-slate-900/70"
                    : "border-slate-800 bg-slate-900/70 hover:border-slate-700"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link
                        href={`/tools/${item.tool.slug}`}
                        className="text-lg font-bold text-white hover:text-emerald-400 transition"
                      >
                        {item.tool.name}
                      </Link>
                      {isWinner && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                          <Award className="h-3 w-3" aria-hidden="true" />
                          Lowest Cost
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{item.tool.categoryLabel}</p>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-2xl font-bold text-white tabular-nums">
                      {item.monthlyCost === 0 ? "Free" : formatUSD(item.monthlyCost)}
                      {item.monthlyCost > 0 && (
                        <span className="text-xs font-normal text-slate-400">/mo</span>
                      )}
                    </div>
                    <div className="text-xs text-emerald-400 font-medium tabular-nums">
                      {item.monthlyCost === 0
                        ? "$0 upfront"
                        : `${formatUSD(item.effectiveCostPerMinute, 3)} / min`}
                    </div>
                    {billing === "annual" && item.monthlyCost > 0 && (
                      <div className="text-[11px] text-slate-400 tabular-nums">
                        Billed {formatUSD(item.annualBilledUpfront)}/yr
                      </div>
                    )}
                  </div>
                </div>

                {!compact && (
                  <p className="text-sm text-slate-300 mb-3 leading-snug">{item.tool.tagline}</p>
                )}

                {!item.meetsAllRequirements && (
                  <div className="mb-3 flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      Missing filter{item.missingFilters.length > 1 ? "s" : ""}:{" "}
                      <strong>{item.missingFilters.join(", ")}</strong>. Showing closest{" "}
                      {requireCommercial ? "commercial" : "paid"} tier.
                    </span>
                  </div>
                )}

                {item.enterpriseRecommended && (
                  <div className="mb-3 flex items-start gap-2 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-xs text-sky-200">
                    <Info className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      Requires <strong>{item.packsNeeded} separate seats/packs</strong>. Contact
                      vendor for custom/enterprise pricing.
                    </span>
                  </div>
                )}

                {item.isOneOffFreeTrial && (
                  <div className="mb-3 flex items-start gap-2 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs text-sky-200">
                    <Info className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>One-off 2-hour trial allowance (does not reset monthly).</span>
                  </div>
                )}

                {/* Plan details */}
                <div className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Recommended Plan</span>
                    <span className="font-semibold text-white">
                      {item.recommendedTier.name}
                      {item.packsNeeded > 1 ? ` × ${item.packsNeeded} packs` : ""}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Included Allowance</span>
                    <span className="text-slate-200 tabular-nums">
                      {item.totalIncludedMinutes.toLocaleString()} mins/mo
                    </span>
                  </div>
                  {item.monthlyCost > 0 && item.utilizationPercent < 60 && (
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                      <span>Full-capacity rate</span>
                      <span className="tabular-nums">
                        {formatUSD(item.fullCapacityCostPerMinute, 3)} / min
                      </span>
                    </div>
                  )}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Quota Utilization</span>
                      <span className="tabular-nums">{item.utilizationPercent}%</span>
                    </div>
                    <div
                      className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden"
                      role="progressbar"
                      aria-valuenow={item.utilizationPercent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${item.tool.name} quota utilization`}
                    >
                      <div
                        className={`h-full rounded-full transition-all ${
                          item.utilizationPercent > 90 ? "bg-amber-400" : "bg-emerald-500"
                        }`}
                        style={{ width: `${item.utilizationPercent}%` }}
                      />
                    </div>
                  </div>
                  {item.annualSavings > 0 && (
                    <div className="flex items-center justify-between pt-1.5 border-t border-slate-800/80">
                      <span className="text-slate-400">
                        {billing === "annual"
                          ? "Annual savings vs monthly"
                          : "Switch to annual & save"}
                      </span>
                      <span className="text-emerald-400 font-semibold tabular-nums">
                        {formatUSD(item.annualSavings)}/yr
                      </span>
                    </div>
                  )}
                </div>

                {/* Normalization note for trust */}
                <p className="mt-2.5 text-[11px] text-slate-400 leading-relaxed">
                  {item.tool.normalizationNote}
                </p>

                {/* Feature check pills */}
                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                  {item.recommendedTier.commercial && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800/90 text-slate-200">
                      <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" /> Commercial
                    </span>
                  )}
                  {item.recommendedTier.voiceCloning && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800/90 text-slate-200">
                      <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" /> Voice Clone
                    </span>
                  )}
                  {item.recommendedTier.supports4K && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800/90 text-slate-200">
                      <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" /> 4K Export
                    </span>
                  )}
                  {item.recommendedTier.avatars && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800/90 text-slate-200">
                      <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" /> AI Avatars
                    </span>
                  )}
                  {item.recommendedTier.clipping && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800/90 text-slate-200">
                      <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" /> Auto-Clips
                    </span>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="mt-5 flex items-center gap-2.5">
                <AffiliateLink
                  slug={item.tool.slug}
                  source={sourceTag}
                  directHref={directAffiliateUrls?.[item.tool.slug]}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                    isPrimaryCta
                      ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                      : "bg-slate-800 text-white hover:bg-emerald-500 hover:text-slate-950"
                  }`}
                >
                  Check {item.tool.name} Pricing
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  <span className="sr-only"> (opens in new tab)</span>
                </AffiliateLink>
                {!isLocked && (
                  <Link
                    href={`/tools/${item.tool.slug}`}
                    className="px-3 py-2.5 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 hover:text-white hover:border-slate-500 transition"
                  >
                    Details
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Full Summary Table (shown whenever 2+ tools are displayed) */}
      {results.length >= 2 && (
        <div className="min-w-0 max-w-full rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">
              Full Pricing Breakdown at {monthlyMinutes} mins/month ({billing})
            </h3>
            <span className="text-xs text-slate-400">
              Matching tools first, sorted lowest to highest cost
            </span>
          </div>
          <div className="md:hidden divide-y divide-slate-800/80">
            {results.map((item, idx) => (
              <div
                key={item.tool.slug}
                className={`px-4 py-3.5 space-y-2 ${
                  !item.meetsAllRequirements
                    ? "bg-amber-500/5"
                    : idx === 0
                      ? "bg-emerald-500/5"
                      : ""
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Link
                        href={`/tools/${item.tool.slug}`}
                        className="font-semibold text-sm text-white hover:text-emerald-400 transition"
                      >
                        {item.tool.name}
                      </Link>
                      {!item.meetsAllRequirements && (
                        <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          Missing {item.missingFilters[0]}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 break-words">
                      {item.tool.categoryLabel} • {item.recommendedTier.name}
                      {item.packsNeeded > 1 ? ` (×${item.packsNeeded})` : ""}
                    </p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div className="text-sm font-semibold text-white">
                      {item.monthlyCost === 0 ? "Free" : formatUSD(item.monthlyCost)}
                      {item.monthlyCost > 0 && (
                        <span className="text-[11px] font-normal text-slate-400">/mo</span>
                      )}
                    </div>
                    <div className="text-xs text-emerald-400">
                      {item.monthlyCost === 0
                        ? "Free"
                        : `${formatUSD(item.effectiveCostPerMinute, 3)}/min`}
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-400 tabular-nums">
                    {item.annualSavings > 0
                      ? `Save ${formatUSD(item.annualSavings)}/yr`
                      : "Monthly rate"}
                  </span>
                  <AffiliateLink
                    slug={item.tool.slug}
                    source={`${sourceTag}_table_mobile`}
                    directHref={directAffiliateUrls?.[item.tool.slug]}
                    className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-medium shrink-0"
                  >
                    Visit <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="sr-only"> {item.tool.name} (opens in new tab)</span>
                  </AffiliateLink>
                </div>
              </div>
            ))}
          </div>
          <div className="hidden md:block w-full max-w-full overflow-x-auto overscroll-x-contain">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">
                Pricing breakdown for selected AI creator tools at {monthlyMinutes} minutes per month on {billing} billing
              </caption>
              <thead className="bg-slate-950/70 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">Tool</th>
                  <th scope="col" className="px-4 py-3 font-medium">Category</th>
                  <th scope="col" className="px-4 py-3 font-medium">Best Tier</th>
                  <th scope="col" className="px-4 py-3 font-medium text-right">Monthly Cost</th>
                  <th scope="col" className="px-4 py-3 font-medium text-right">Effective $/min</th>
                  <th scope="col" className="px-4 py-3 font-medium text-right">Annual Savings</th>
                  <th scope="col" className="px-5 py-3 font-medium text-right">Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {results.map((item, idx) => (
                  <tr
                    key={item.tool.slug}
                    className={
                      !item.meetsAllRequirements
                        ? "bg-amber-500/5 hover:bg-amber-500/10"
                        : idx === 0
                          ? "bg-emerald-500/5"
                          : "hover:bg-slate-800/30"
                    }
                  >
                    <td className="px-5 py-3 font-semibold text-white whitespace-nowrap">
                      <Link href={`/tools/${item.tool.slug}`} className="hover:text-emerald-400 transition">
                        {item.tool.name}
                      </Link>
                      {!item.meetsAllRequirements && (
                        <span className="ml-2 text-[11px] font-medium px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          Missing {item.missingFilters[0]}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-300 whitespace-nowrap">
                      {item.tool.categoryLabel}
                    </td>
                    <td className="px-4 py-3 text-slate-200 whitespace-nowrap">
                      {item.recommendedTier.name}
                      {item.packsNeeded > 1 ? ` (×${item.packsNeeded})` : ""}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-white tabular-nums whitespace-nowrap">
                      {item.monthlyCost === 0 ? "Free" : formatUSD(item.monthlyCost)}
                    </td>
                    <td className="px-4 py-3 text-right text-emerald-400 tabular-nums whitespace-nowrap">
                      {item.monthlyCost === 0
                        ? "Free"
                        : formatUSD(item.effectiveCostPerMinute, 3)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-300 tabular-nums whitespace-nowrap">
                      {item.annualSavings > 0 ? `${formatUSD(item.annualSavings)}/yr` : "—"}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <AffiliateLink
                        slug={item.tool.slug}
                        source={`${sourceTag}_table`}
                        directHref={directAffiliateUrls?.[item.tool.slug]}
                        className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-medium"
                      >
                        Visit <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="sr-only"> {item.tool.name} (opens in new tab)</span>
                      </AffiliateLink>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
