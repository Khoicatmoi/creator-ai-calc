"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Check, TrendingUp } from "lucide-react";
import { calculateToolCost, formatUSD } from "@/lib/calculator";
import {
  buildRoiShareUrl,
  calculateCreatorRoi,
  formatRoiCsv,
  formatRoiQuoteMarkdown,
  formatRoiQuoteText,
  type RoiMode,
  type RoiQuoteData,
} from "@/lib/roi";
import type { UseCaseStack } from "@/lib/stacks";
import type { BillingCycle, Tool } from "@/lib/types";
import QuoteExportActions from "@/components/QuoteExportActions";
import AffiliateLink from "@/components/AffiliateLink";

interface RoiCalculatorClientProps {
  stacks: UseCaseStack[];
  tools: Tool[];
  directAffiliateUrls?: Record<string, string>;
}

export default function RoiCalculatorClient({
  stacks,
  tools,
  directAffiliateUrls,
}: RoiCalculatorClientProps) {
  const [selectedStackSlug, setSelectedStackSlug] = useState<string>(
    stacks[0]?.slug ?? "custom"
  );
  const [customSlugs, setCustomSlugs] = useState<string[]>(["elevenlabs", "invideo-ai"]);
  const [minutes, setMinutes] = useState<number>(stacks[0]?.defaultMinutes ?? 60);
  const [billing, setBilling] = useState<BillingCycle>("annual");
  const [mode, setMode] = useState<RoiMode>("rpm");
  const [rpmUsd, setRpmUsd] = useState<number>(5);
  const [monthlyViews, setMonthlyViews] = useState<number>(50000);
  const [pricePerClientUsd, setPricePerClientUsd] = useState<number>(500);
  const [monthlyClients, setMonthlyClients] = useState<number>(2);

  // Restore query params only after mount to guarantee zero hydration mismatch
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qMode = params.get("mode");
    if (qMode === "rpm" || qMode === "agency") setMode(qMode);

    const qStack = params.get("stack");
    if (qStack && (qStack === "custom" || stacks.some((s) => s.slug === qStack))) {
      setSelectedStackSlug(qStack);
    }

    const qTools = params.get("tools");
    if (qTools) {
      const valid = new Set(tools.map((t) => t.slug));
      const parsed = Array.from(
        new Set(
          qTools
            .split(",")
            .map((s) => s.trim())
            .filter((s) => valid.has(s))
        )
      ).slice(0, 4);
      if (parsed.length >= 1) {
        setCustomSlugs(parsed);
      }
    }

    const qM = Number(params.get("m"));
    if (Number.isFinite(qM) && qM >= 10 && qM <= 600) {
      setMinutes(Math.round(qM / 10) * 10);
    }

    const qB = params.get("b");
    if (qB === "annual" || qB === "monthly") setBilling(qB);

    const qRpm = Number(params.get("rpm"));
    if (Number.isFinite(qRpm) && qRpm >= 0 && qRpm <= 500) setRpmUsd(qRpm);

    const qViews = Number(params.get("views"));
    if (Number.isFinite(qViews) && qViews >= 0 && qViews <= 50000000) {
      setMonthlyViews(Math.round(qViews));
    }

    const qPrice = Number(params.get("price"));
    if (Number.isFinite(qPrice) && qPrice >= 0 && qPrice <= 100000) {
      setPricePerClientUsd(qPrice);
    }

    const qClients = Number(params.get("clients"));
    if (Number.isFinite(qClients) && qClients >= 0 && qClients <= 500) {
      setMonthlyClients(Math.round(qClients));
    }
  }, [stacks, tools]);

  const activeStack = useMemo(
    () => stacks.find((s) => s.slug === selectedStackSlug) ?? null,
    [stacks, selectedStackSlug]
  );

  const activeSlugs = activeStack ? activeStack.toolSlugs : customSlugs;

  const toolResults = useMemo(() => {
    return activeSlugs
      .map((slug) => tools.find((t) => t.slug === slug))
      .filter((t): t is Tool => Boolean(t))
      .map((tool) => {
        const requireVoiceCloning = Boolean(
          activeStack?.requireVoiceCloning && tool.category === "voice"
        );
        const current = calculateToolCost(tool, {
          monthlyMinutes: minutes,
          billing,
          requireCommercial: true,
          requireVoiceCloning,
        });
        const monthlyBilled = calculateToolCost(tool, {
          monthlyMinutes: minutes,
          billing: "monthly",
          requireCommercial: true,
          requireVoiceCloning,
        });
        return { tool, current, monthlyBilled };
      });
  }, [activeSlugs, tools, activeStack, minutes, billing]);

  const totalMonthlyCost = useMemo(
    () => Number(toolResults.reduce((s, r) => s + r.current.monthlyCost, 0).toFixed(2)),
    [toolResults]
  );
  const totalMonthlyBillingCost = useMemo(
    () => Number(toolResults.reduce((s, r) => s + r.monthlyBilled.monthlyCost, 0).toFixed(2)),
    [toolResults]
  );

  const roi = useMemo(
    () =>
      calculateCreatorRoi({
        mode,
        monthlyCost: totalMonthlyCost,
        monthlyBillingCost: totalMonthlyBillingCost,
        rpmUsd,
        monthlyViews,
        pricePerClientUsd,
        monthlyClients,
      }),
    [
      mode,
      totalMonthlyCost,
      totalMonthlyBillingCost,
      rpmUsd,
      monthlyViews,
      pricePerClientUsd,
      monthlyClients,
    ]
  );

  const toggleCustomTool = (slug: string) => {
    setCustomSlugs((prev) => {
      if (prev.includes(slug)) {
        if (prev.length <= 1) return prev;
        return prev.filter((s) => s !== slug);
      }
      if (prev.length >= 4) return prev;
      return [...prev, slug];
    });
  };

  const handleSelectStack = (slug: string) => {
    setSelectedStackSlug(slug);
    const found = stacks.find((s) => s.slug === slug);
    if (found) {
      setMinutes(found.defaultMinutes);
      setBilling(found.defaultBilling);
    }
  };

  const breakEvenLabel =
    mode === "rpm"
      ? roi.breakEvenViews === null
        ? "Enter RPM > $0"
        : `${roi.breakEvenViews.toLocaleString("en-US")} views/mo`
      : roi.breakEvenClients === null
        ? "Enter retainer > $0"
        : `${roi.breakEvenClients.toLocaleString("en-US")} client${roi.breakEvenClients === 1 ? "" : "s"}/mo`;

  const stackLabel = activeStack
    ? activeStack.shortTitle
    : `Custom ${customSlugs.length}-tool stack`;

  const buildQuoteData = (): RoiQuoteData => {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://creator-ai-calc-lv1o.vercel.app";
    return {
      label: stackLabel,
      mode,
      minutes,
      billing,
      monthlyCost: roi.monthlyCost,
      annualCost: roi.annualCost,
      annualBillingSavings: roi.annualBillingSavings,
      estimatedMonthlyRevenue: roi.estimatedMonthlyRevenue,
      netMonthlyProfit: roi.netMonthlyProfit,
      breakEvenLabel,
      shareUrl: buildRoiShareUrl(origin, {
        mode,
        stackSlug: selectedStackSlug,
        slugs: customSlugs,
        minutes,
        billing,
        rpmUsd,
        monthlyViews,
        pricePerClientUsd,
        monthlyClients,
      }),
    };
  };

  const annualUpgradeSavings = useMemo(() => {
    if (billing === "annual") return roi.annualBillingSavings;
    const annualAlt = toolResults.reduce((sum, r) => {
      const a = calculateToolCost(r.tool, {
        monthlyMinutes: minutes,
        billing: "annual",
        requireCommercial: true,
        requireVoiceCloning: Boolean(
          activeStack?.requireVoiceCloning && r.tool.category === "voice"
        ),
      });
      return sum + a.monthlyCost;
    }, 0);
    return Number(Math.max(0, (totalMonthlyCost - annualAlt) * 12).toFixed(2));
  }, [billing, roi.annualBillingSavings, toolResults, minutes, activeStack, totalMonthlyCost]);

  return (
    <section
      id="roi-calculator"
      data-roi-calculator="true"
      aria-label="Creator ROI and break-even calculator"
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
    >
      {/* Left Inputs */}
      <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-slate-900/75 p-5 sm:p-6 space-y-6">
        {/* Stack Selector */}
        <div className="space-y-2">
          <label htmlFor="roi-stack-select" className="block text-sm font-semibold text-white">
            1. Choose an AI Stack or Custom Tools
          </label>
          <select
            id="roi-stack-select"
            value={selectedStackSlug}
            onChange={(e) => handleSelectStack(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            {stacks.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.title}
              </option>
            ))}
            <option value="custom">Custom Selection (pick 1–4 tools)</option>
          </select>

          {selectedStackSlug === "custom" && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
              {tools.map((tool) => {
                const checked = customSlugs.includes(tool.slug);
                const disabled =
                  (!checked && customSlugs.length >= 4) ||
                  (checked && customSlugs.length <= 1);
                return (
                  <button
                    key={tool.slug}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    disabled={disabled}
                    onClick={() => toggleCustomTool(tool.slug)}
                    className={`min-h-[40px] px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-1.5 transition cursor-pointer ${
                      checked
                        ? "border-emerald-500/70 bg-emerald-500/15 text-white"
                        : "border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-600"
                    } ${disabled && !checked ? "opacity-50 cursor-not-allowed" : ""}`}
                  >
                    <span className="truncate">{tool.name}</span>
                    {checked && <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Minutes & Billing */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center pt-4 border-t border-slate-800">
          <div className="sm:col-span-8 space-y-2">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <label htmlFor="roi-minutes" className="font-medium text-slate-300">
                2. Monthly Output Volume
              </label>
              <span className="font-bold text-emerald-400 tabular-nums">{minutes} mins/mo</span>
            </div>
            <input
              id="roi-minutes"
              type="range"
              min={10}
              max={600}
              step={10}
              value={minutes}
              aria-label="Monthly output minutes for ROI calculation"
              aria-valuemin={10}
              aria-valuemax={600}
              aria-valuenow={minutes}
              aria-valuetext={`${minutes} minutes per month`}
              onChange={(e) => setMinutes(Number(e.target.value))}
              className="w-full cc-slider cursor-pointer"
            />
          </div>

          <div className="sm:col-span-4 inline-flex rounded-lg border border-slate-700 bg-slate-950 p-1 text-xs self-start sm:self-end">
            <button
              type="button"
              aria-pressed={billing === "annual"}
              onClick={() => setBilling("annual")}
              className={`flex-1 px-2.5 py-1.5 rounded-md font-medium cursor-pointer ${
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
              className={`flex-1 px-2.5 py-1.5 rounded-md font-medium cursor-pointer ${
                billing === "monthly"
                  ? "bg-emerald-500 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Monthly
            </button>
          </div>
        </div>

        {/* Revenue Mode */}
        <div className="space-y-4 pt-4 border-t border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-white">3. Revenue Model</span>
            <div className="inline-flex rounded-lg border border-slate-700 bg-slate-950 p-1 text-xs">
              <button
                type="button"
                aria-pressed={mode === "rpm"}
                onClick={() => setMode("rpm")}
                className={`px-3 py-1.5 rounded-md font-medium cursor-pointer ${
                  mode === "rpm"
                    ? "bg-emerald-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Creator RPM
              </button>
              <button
                type="button"
                aria-pressed={mode === "agency"}
                onClick={() => setMode("agency")}
                className={`px-3 py-1.5 rounded-md font-medium cursor-pointer ${
                  mode === "agency"
                    ? "bg-emerald-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Freelancer / Agency
              </button>
            </div>
          </div>

          {mode === "rpm" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="roi-rpm" className="block text-xs font-medium text-slate-300">
                  Target RPM (USD per 1,000 views)
                </label>
                <input
                  id="roi-rpm"
                  type="number"
                  min={0}
                  max={500}
                  step={0.5}
                  value={rpmUsd}
                  onChange={(e) => setRpmUsd(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white tabular-nums focus:border-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="roi-views" className="block text-xs font-medium text-slate-300">
                  Projected Monthly Views
                </label>
                <input
                  id="roi-views"
                  type="number"
                  min={0}
                  max={50000000}
                  step={1000}
                  value={monthlyViews}
                  onChange={(e) => setMonthlyViews(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white tabular-nums focus:border-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="roi-price" className="block text-xs font-medium text-slate-300">
                  Price / Retainer per Client (USD/mo)
                </label>
                <input
                  id="roi-price"
                  type="number"
                  min={0}
                  max={100000}
                  step={50}
                  value={pricePerClientUsd}
                  onChange={(e) => setPricePerClientUsd(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white tabular-nums focus:border-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="roi-clients" className="block text-xs font-medium text-slate-300">
                  Active Clients / Projects per Month
                </label>
                <input
                  id="roi-clients"
                  type="number"
                  min={0}
                  max={500}
                  step={1}
                  value={monthlyClients}
                  onChange={(e) => setMonthlyClients(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white tabular-nums focus:border-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                />
              </div>
            </div>
          )}
        </div>

        {/* Included Tool Affiliate CTAs */}
        <div className="pt-4 border-t border-slate-800 space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Selected Stack Breakdown ({toolResults.length} tools)
          </div>
          <div className="space-y-2">
            {toolResults.map(({ tool, current }) => (
              <div
                key={tool.slug}
                className="rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-white truncate">{tool.name}</div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {current.recommendedTier.name}
                    {current.packsNeeded > 1 ? ` ×${current.packsNeeded}` : ""} •{" "}
                    {formatUSD(current.monthlyCost)}/mo
                  </div>
                </div>
                <AffiliateLink
                  slug={tool.slug}
                  source="roi_calculator"
                  directHref={directAffiliateUrls?.[tool.slug]}
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 px-3 py-1.5 text-xs font-semibold text-white transition"
                >
                  Open
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </AffiliateLink>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Results Summary */}
      <div className="lg:col-span-5 rounded-2xl border border-emerald-500/40 bg-gradient-to-br from-emerald-950/40 via-slate-900/95 to-slate-950 p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
          <TrendingUp className="h-4 w-4" aria-hidden="true" />
          Break-Even &amp; Profit Snapshot
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5">
            <div className="text-[11px] text-slate-400">AI Cost ({billing})</div>
            <div className="text-xl sm:text-2xl font-bold text-white tabular-nums mt-0.5">
              {formatUSD(roi.monthlyCost)}
              <span className="text-xs font-normal text-slate-400">/mo</span>
            </div>
            <div className="text-[11px] text-slate-400 tabular-nums mt-0.5">
              {formatUSD(roi.annualCost)}/yr
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3.5">
            <div className="text-[11px] text-emerald-200">Break-Even Target</div>
            <div className="text-lg sm:text-xl font-bold text-emerald-300 tabular-nums mt-1">
              {breakEvenLabel}
            </div>
            <div className="text-[11px] text-emerald-200/80 mt-0.5">Covers tool bill</div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 space-y-2.5 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Est. Monthly Revenue</span>
            <span className="font-semibold text-white tabular-nums">
              {formatUSD(roi.estimatedMonthlyRevenue)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Net Monthly Profit</span>
            <span
              className={`font-bold tabular-nums ${
                roi.netMonthlyProfit >= 0 ? "text-emerald-400" : "text-amber-300"
              }`}
            >
              {roi.netMonthlyProfit < 0
                ? `-${formatUSD(Math.abs(roi.netMonthlyProfit))}`
                : formatUSD(roi.netMonthlyProfit)}
            </span>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
            <span className="text-slate-400">Software Margin</span>
            <span className="font-semibold text-slate-200 tabular-nums">
              {roi.profitMarginPercent}%
            </span>
          </div>
        </div>

        {annualUpgradeSavings > 0 && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200 leading-relaxed">
            {billing === "annual" ? (
              <>
                Annual billing already saves you{" "}
                <strong className="text-emerald-300 tabular-nums">
                  {formatUSD(annualUpgradeSavings)}/year
                </strong>{" "}
                compared to month-to-month.
              </>
            ) : (
              <>
                Tip: switching this stack to <strong className="text-white">Annual billing</strong>{" "}
                saves{" "}
                <strong className="text-emerald-300 tabular-nums">
                  {formatUSD(annualUpgradeSavings)}/year
                </strong>{" "}
                with zero change in output.
              </>
            )}
          </div>
        )}

        <div className="pt-2 border-t border-slate-800/80 space-y-2">
          <div className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">
            Save or Share Calculation
          </div>
          <QuoteExportActions
            contextId="roi-calculator"
            csvFilename={`creatorcostai-roi-${mode}-${minutes}m.csv`}
            getMarkdown={() => formatRoiQuoteMarkdown(buildQuoteData())}
            getText={() => formatRoiQuoteText(buildQuoteData())}
            getCsv={() => formatRoiCsv(buildQuoteData())}
          />
        </div>
      </div>
    </section>
  );
}
