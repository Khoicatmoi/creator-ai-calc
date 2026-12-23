"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, CheckCircle2, Sparkles } from "lucide-react";
import { calculateToolCost, formatUSD } from "@/lib/calculator";
import {
  buildToolPlanShareUrl,
  formatToolPlanCsv,
  formatToolPlanQuoteMarkdown,
  formatToolPlanQuoteText,
  type ToolPlanQuoteData,
} from "@/lib/export-utils";
import QuoteExportActions from "@/components/QuoteExportActions";
import AffiliateLink from "@/components/AffiliateLink";
import type { Tool } from "@/lib/types";

interface ToolPlanCalculatorProps {
  tool: Tool;
  directHref?: string;
}

function toTierSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "plan";
}

export default function ToolPlanCalculator({ tool, directHref }: ToolPlanCalculatorProps) {
  const [minutes, setMinutes] = useState<number>(60);

  // Restore saved minutes only after mount to prevent hydration mismatches
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const raw = Number(params.get("planMinutes"));
    if (Number.isFinite(raw) && raw >= 5 && raw <= 600) {
      setMinutes(Math.round(raw / 5) * 5);
    }
  }, []);

  const annualResult = useMemo(
    () =>
      calculateToolCost(tool, {
        monthlyMinutes: minutes,
        billing: "annual",
        requireCommercial: true,
      }),
    [tool, minutes]
  );

  const monthlyResult = useMemo(
    () =>
      calculateToolCost(tool, {
        monthlyMinutes: minutes,
        billing: "monthly",
        requireCommercial: true,
      }),
    [tool, minutes]
  );

  const tierSlug = toTierSlug(annualResult.recommendedTier.name);
  const annualSavings = Number(
    Math.max(0, (monthlyResult.monthlyCost - annualResult.monthlyCost) * 12).toFixed(2)
  );
  const monthlyDelta = Number(
    Math.max(0, monthlyResult.monthlyCost - annualResult.monthlyCost).toFixed(2)
  );

  const buildQuoteData = (): ToolPlanQuoteData => {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://creator-ai-calc-lv1o.vercel.app";
    return {
      toolName: tool.name,
      planName: `${annualResult.recommendedTier.name}${annualResult.packsNeeded > 1 ? ` ×${annualResult.packsNeeded}` : ""}`,
      minutes,
      monthlyCost: annualResult.monthlyCost,
      monthlyBillingCost: monthlyResult.monthlyCost,
      annualSavings,
      shareUrl: buildToolPlanShareUrl(origin, { slug: tool.slug, minutes }),
    };
  };

  return (
    <section
      id="plan-finder"
      data-tool-plan-calculator={tool.slug}
      aria-label={`${tool.name} plan tier estimator`}
      className="rounded-2xl border border-emerald-500/35 bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-emerald-950/25 p-5 sm:p-6"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-7 space-y-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Quick Plan Finder
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-white">
              Which {tool.name} plan fits {minutes} mins/month?
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Drag the slider to match your monthly volume ({tool.unitLabel}) with commercial
              licensing enabled.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <label htmlFor={`plan-slider-${tool.slug}`} className="font-medium text-slate-300">
                Estimated Monthly Usage
              </label>
              <span className="font-bold text-white tabular-nums">{minutes} mins / mo</span>
            </div>
            <input
              id={`plan-slider-${tool.slug}`}
              type="range"
              min={5}
              max={600}
              step={5}
              value={minutes}
              aria-label="Monthly usage slider"
              aria-valuemin={5}
              aria-valuemax={600}
              aria-valuenow={minutes}
              aria-valuetext={`${minutes} minutes per month`}
              onChange={(e) => setMinutes(Number(e.target.value))}
              className="w-full cc-slider cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
              <span>5m</span>
              <span>60m</span>
              <span>180m</span>
              <span>360m</span>
              <span>600m</span>
            </div>
          </div>
        </div>

        <div className="md:col-span-5 rounded-xl border border-slate-700/80 bg-slate-950/85 p-4 sm:p-5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">
                Recommended Tier
              </div>
              <div className="text-lg font-bold text-white">
                {annualResult.recommendedTier.name}
                {annualResult.packsNeeded > 1 ? ` ×${annualResult.packsNeeded}` : ""}
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-2xl font-bold text-emerald-400 tabular-nums">
                {formatUSD(annualResult.monthlyCost)}
                <span className="text-xs font-normal text-slate-400">/mo</span>
              </div>
              <div className="text-[11px] text-slate-400 tabular-nums">
                Monthly: {formatUSD(monthlyResult.monthlyCost)}/mo
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {annualSavings > 0
                ? `Save ${formatUSD(annualSavings)}/yr (${formatUSD(monthlyDelta)}/mo) on annual billing`
                : `Same rate billed monthly or annually at this volume`}
            </span>
          </div>

          <AffiliateLink
            slug={tool.slug}
            source={`tool_plan_${tierSlug}`}
            directHref={directHref}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition"
          >
            Start {tool.name} {annualResult.recommendedTier.name}
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only"> (opens in new tab)</span>
          </AffiliateLink>

          <div className="pt-2 border-t border-slate-800/80">
            <QuoteExportActions
              contextId="tool-plan"
              csvFilename={`creatorcostai-${tool.slug}-${minutes}m.csv`}
              getMarkdown={() => formatToolPlanQuoteMarkdown(buildQuoteData())}
              getText={() => formatToolPlanQuoteText(buildQuoteData())}
              getCsv={() => formatToolPlanCsv(buildQuoteData())}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
