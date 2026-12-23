"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, AlertTriangle } from "lucide-react";
import { formatUSD } from "@/lib/calculator";
import { calculateStackPricing, type UseCaseStack } from "@/lib/stacks";
import {
  buildStackShareUrl,
  formatStackCsv,
  formatStackQuoteMarkdown,
  formatStackQuoteText,
  type StackQuoteData,
} from "@/lib/export-utils";
import QuoteExportActions from "@/components/QuoteExportActions";
import AffiliateLink from "@/components/AffiliateLink";
import type { BillingCycle } from "@/lib/types";

interface StackDetailClientProps {
  stack: UseCaseStack;
  directAffiliateUrls?: Record<string, string>;
}

export default function StackDetailClient({
  stack,
  directAffiliateUrls,
}: StackDetailClientProps) {
  const [minutes, setMinutes] = useState<number>(stack.defaultMinutes);
  const [billing, setBilling] = useState<BillingCycle>(stack.defaultBilling);

  // Restore saved stack parameters only after mount to avoid hydration mismatches
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const rawM = Number(params.get("m"));
    if (Number.isFinite(rawM) && rawM >= 10 && rawM <= 360) {
      setMinutes(Math.round(rawM / 10) * 10);
    }
    const rawB = params.get("b");
    if (rawB === "annual" || rawB === "monthly") {
      setBilling(rawB);
    }
  }, []);

  const calc = useMemo(
    () => calculateStackPricing(stack, { minutes, billing }),
    [stack, minutes, billing]
  );

  const buildQuoteData = (): StackQuoteData => {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://creator-ai-calc-lv1o.vercel.app";
    return {
      title: stack.title,
      minutes,
      billing,
      shareUrl: buildStackShareUrl(origin, {
        minutes,
        billing,
        path: `/stacks/${stack.slug}`,
        hash: "stack-calculator",
      }),
      totalMonthly: calc.totalMonthly,
      totalAnnual: calc.totalAnnual,
      annualSavings: calc.annualSavingsVsMonthly,
      rows: calc.items.map(({ tool, result, monthlyBillingCost }) => ({
        toolName: tool.name,
        planName: `${result.recommendedTier.name}${result.packsNeeded > 1 ? ` ×${result.packsNeeded}` : ""}`,
        minutes,
        billing,
        monthlyCost: result.monthlyCost,
        annualCost: Number((result.monthlyCost * 12).toFixed(2)),
        monthlyBillingCost,
        annualSavings: Number(
          Math.max(0, (monthlyBillingCost - result.monthlyCost) * 12).toFixed(2)
        ),
      })),
    };
  };

  return (
    <section
      id="stack-calculator"
      data-stack-detail-calc={stack.slug}
      aria-label={`${stack.title} live calculator`}
      className="space-y-6"
    >
      {/* Controls */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between text-xs sm:text-sm">
            <label htmlFor={`stack-slider-${stack.slug}`} className="font-medium text-slate-300">
              Monthly Output Volume
            </label>
            <span className="font-bold text-emerald-400 tabular-nums">{minutes} mins / mo</span>
          </div>
          <input
            id={`stack-slider-${stack.slug}`}
            type="range"
            min={10}
            max={360}
            step={10}
            value={minutes}
            aria-label={`Monthly minutes for ${stack.shortTitle}`}
            aria-valuemin={10}
            aria-valuemax={360}
            aria-valuenow={minutes}
            aria-valuetext={`${minutes} minutes per month`}
            onChange={(e) => setMinutes(Number(e.target.value))}
            className="w-full cc-slider cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
            <span>10m</span>
            <span>60m</span>
            <span>120m</span>
            <span>240m</span>
            <span>360m</span>
          </div>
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

      {/* Totals Banner */}
      <div className="rounded-2xl border border-emerald-500/40 bg-gradient-to-r from-emerald-950/45 via-slate-900/90 to-slate-900/90 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {stack.budgetCapMonthly !== null && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
                  calc.withinBudgetCap
                    ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                    : "bg-amber-500/15 border-amber-500/40 text-amber-300"
                }`}
              >
                {calc.withinBudgetCap ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Under {formatUSD(stack.budgetCapMonthly, 0)}/mo cap
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    Over {formatUSD(stack.budgetCapMonthly, 0)}/mo cap at {minutes}m
                  </>
                )}
              </span>
            )}
            <span className="text-xs text-slate-400">
              {calc.items.length} tools • Commercial rights required
              {stack.requireVoiceCloning ? " • Voice cloning included" : ""}
            </span>
          </div>

          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <div className="text-3xl sm:text-4xl font-bold text-white tabular-nums">
              {formatUSD(calc.totalMonthly)}
              <span className="text-sm font-normal text-slate-400">/mo</span>
            </div>
            <div className="text-sm text-slate-300 tabular-nums">
              {formatUSD(calc.totalAnnual)}/year ({billing})
            </div>
          </div>

          {billing === "annual" && calc.annualSavingsVsMonthly > 0 ? (
            <p className="text-xs sm:text-sm text-emerald-300 tabular-nums">
              Save <strong>{formatUSD(calc.annualSavingsVsMonthly)}/year</strong> vs month-to-month
              billing ({formatUSD(calc.standaloneMonthlyBillingTotal)}/mo).
            </p>
          ) : (
            <p className="text-xs sm:text-sm text-slate-400 tabular-nums">
              Month-to-month total: {formatUSD(calc.standaloneMonthlyBillingTotal)}/mo (
              {formatUSD(calc.standaloneAnnualBillingTotal)}/yr).
            </p>
          )}
        </div>

        <div className="shrink-0">
          <QuoteExportActions
            contextId={`stack-${stack.slug}`}
            csvFilename={`creatorcostai-${stack.slug}-${minutes}m.csv`}
            getMarkdown={() => formatStackQuoteMarkdown(buildQuoteData())}
            getText={() => formatStackQuoteText(buildQuoteData())}
            getCsv={() => formatStackCsv(buildQuoteData())}
          />
        </div>
      </div>

      {/* Tool Breakdown Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {calc.items.map(({ tool, result, monthlyBillingCost }) => (
          <div
            key={tool.slug}
            className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-white text-lg">{tool.name}</h3>
                  <p className="text-xs text-slate-400">{tool.categoryLabel}</p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xl font-bold text-emerald-400 tabular-nums">
                    {formatUSD(result.monthlyCost)}
                    <span className="text-[11px] font-normal text-slate-400">/mo</span>
                  </div>
                  {billing === "annual" && (
                    <div className="text-[11px] text-slate-400 tabular-nums">
                      Monthly: {formatUSD(monthlyBillingCost)}
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-lg bg-slate-950/75 border border-slate-800 px-3 py-2 text-xs text-slate-300 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span>
                    <strong className="text-white">Plan:</strong> {result.recommendedTier.name}
                    {result.packsNeeded > 1 ? ` ×${result.packsNeeded}` : ""}
                  </span>
                  {result.enterpriseRecommended && (
                    <span className="rounded bg-amber-500/15 border border-amber-500/40 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                      Enterprise
                    </span>
                  )}
                </div>
                <div className="tabular-nums">
                  <strong className="text-white">Allowance:</strong>{" "}
                  {result.totalIncludedMinutes.toLocaleString()} mins/mo (
                  {formatUSD(result.effectiveCostPerMinute, 3)}/min)
                </div>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">{tool.bestFor}</p>
            </div>

            <div className="flex flex-col gap-2 pt-3 border-t border-slate-800/80">
              <AffiliateLink
                slug={tool.slug}
                source={`stack_${stack.slug}`}
                directHref={directAffiliateUrls?.[tool.slug]}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-950 transition"
              >
                Try {tool.name}
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only"> (opens in new tab)</span>
              </AffiliateLink>
              <Link
                href={`/tools/${tool.slug}`}
                className="inline-flex items-center justify-center rounded-lg border border-slate-700 hover:border-slate-500 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white transition"
              >
                Full {tool.name} pricing
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
