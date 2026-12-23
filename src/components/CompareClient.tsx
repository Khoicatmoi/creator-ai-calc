"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Award, Check, Minus } from "lucide-react";
import CostCalculator, { type CalculatorState } from "@/components/CostCalculator";
import AffiliateLink from "@/components/AffiliateLink";
import { calculateToolCost, formatUSD, getToolBySlug } from "@/lib/calculator";

interface CompareClientProps {
  pairSlug: string;
  slugA: string;
  slugB: string;
  directAffiliateUrls?: Record<string, string>;
}

export default function CompareClient({
  pairSlug,
  slugA,
  slugB,
  directAffiliateUrls,
}: CompareClientProps) {
  const toolA = useMemo(() => getToolBySlug(slugA)!, [slugA]);
  const toolB = useMemo(() => getToolBySlug(slugB)!, [slugB]);
  const lockedSlugs = useMemo(() => [toolA.slug, toolB.slug], [toolA.slug, toolB.slug]);

  const [state, setState] = useState<CalculatorState>({
    monthlyMinutes: 60,
    billing: "annual",
    category: "all",
    requireCommercial: true,
    requireVoiceCloning: false,
    require4K: false,
    allowMultiPack: true,
  });

  const handleStateChange = useCallback((nextState: CalculatorState) => {
    setState((prev) =>
      prev.monthlyMinutes === nextState.monthlyMinutes &&
      prev.billing === nextState.billing &&
      prev.category === nextState.category &&
      prev.requireCommercial === nextState.requireCommercial &&
      prev.requireVoiceCloning === nextState.requireVoiceCloning &&
      prev.require4K === nextState.require4K &&
      prev.allowMultiPack === nextState.allowMultiPack
        ? prev
        : nextState
    );
  }, []);

  const resA = useMemo(
    () =>
      calculateToolCost(toolA, {
        monthlyMinutes: state.monthlyMinutes,
        billing: state.billing,
        requireCommercial: state.requireCommercial,
        requireVoiceCloning: state.requireVoiceCloning,
        require4K: state.require4K,
        allowMultiPack: state.allowMultiPack,
      }),
    [toolA, state]
  );

  const resB = useMemo(
    () =>
      calculateToolCost(toolB, {
        monthlyMinutes: state.monthlyMinutes,
        billing: state.billing,
        requireCommercial: state.requireCommercial,
        requireVoiceCloning: state.requireVoiceCloning,
        require4K: state.require4K,
        allowMultiPack: state.allowMultiPack,
      }),
    [toolB, state]
  );

  const bothMatch = resA.meetsAllRequirements && resB.meetsAllRequirements;
  const winner =
    resA.meetsAllRequirements && !resB.meetsAllRequirements
      ? resA
      : !resA.meetsAllRequirements && resB.meetsAllRequirements
        ? resB
        : resA.monthlyCost <= resB.monthlyCost
          ? resA
          : resB;
  const runnerUp = winner.tool.slug === resA.tool.slug ? resB : resA;
  const monthlyDiff = Number(Math.abs(runnerUp.monthlyCost - winner.monthlyCost).toFixed(2));

  const lowestPaidOf = (t: typeof toolA) => {
    const paid = t.tiers.filter((tier) => tier.monthlyPrice > 0);
    if (paid.length === 0) return t.tiers[0];
    return paid.reduce((best, cur) =>
      cur.annualMonthlyPrice < best.annualMonthlyPrice ? cur : best
    );
  };
  const freeTierOf = (t: typeof toolA) => t.tiers.find((tier) => tier.monthlyPrice === 0);
  const maxMinsOf = (t: typeof toolA) => Math.max(...t.tiers.map((tier) => tier.includedMinutes));
  const firstTierWith = (t: typeof toolA, pred: (tier: (typeof toolA.tiers)[number]) => boolean) => {
    const matches = t.tiers.filter(pred);
    if (matches.length === 0) return "No";
    const cheapest = matches.reduce((best, cur) =>
      cur.annualMonthlyPrice < best.annualMonthlyPrice ? cur : best
    );
    return `Yes (${cheapest.name})`;
  };

  const paidA = lowestPaidOf(toolA);
  const paidB = lowestPaidOf(toolB);
  const freeA = freeTierOf(toolA);
  const freeB = freeTierOf(toolB);

  const featureRows: Array<{ label: string; a: string | boolean; b: string | boolean }> = [
    { label: "Category", a: toolA.categoryLabel, b: toolB.categoryLabel },
    {
      label: "Lowest Paid Plan (Annual / Monthly)",
      a: `${paidA.name}: ${formatUSD(paidA.annualMonthlyPrice)}/mo (${formatUSD(paidA.monthlyPrice)} monthly)`,
      b: `${paidB.name}: ${formatUSD(paidB.annualMonthlyPrice)}/mo (${formatUSD(paidB.monthlyPrice)} monthly)`,
    },
    {
      label: "Free Tier & Included Allowance",
      a: freeA ? `Yes (${freeA.includedMinutes.toLocaleString("en-US")} mins)` : "None",
      b: freeB ? `Yes (${freeB.includedMinutes.toLocaleString("en-US")} mins)` : "None",
    },
    {
      label: `Price at ${state.monthlyMinutes} mins/mo (${state.billing})`,
      a: `${resA.monthlyCost === 0 ? "Free" : `${formatUSD(resA.monthlyCost)}/mo`} (${resA.recommendedTier.name}${resA.packsNeeded > 1 ? ` ×${resA.packsNeeded}` : ""})${resA.meetsAllRequirements ? "" : " *"}`,
      b: `${resB.monthlyCost === 0 ? "Free" : `${formatUSD(resB.monthlyCost)}/mo`} (${resB.recommendedTier.name}${resB.packsNeeded > 1 ? ` ×${resB.packsNeeded}` : ""})${resB.meetsAllRequirements ? "" : " *"}`,
    },
    {
      label: `Included Allowance at ${state.monthlyMinutes} mins/mo`,
      a: `${resA.totalIncludedMinutes.toLocaleString("en-US")} mins/mo`,
      b: `${resB.totalIncludedMinutes.toLocaleString("en-US")} mins/mo`,
    },
    {
      label: `Effective $/min (${state.billing})`,
      a: resA.monthlyCost === 0 ? "Free" : formatUSD(resA.effectiveCostPerMinute, 3),
      b: resB.monthlyCost === 0 ? "Free" : formatUSD(resB.effectiveCostPerMinute, 3),
    },
    {
      label: "Max Single-Tier Allowance",
      a: `${maxMinsOf(toolA).toLocaleString("en-US")} mins/mo`,
      b: `${maxMinsOf(toolB).toLocaleString("en-US")} mins/mo`,
    },
    {
      label: "Commercial License",
      a: firstTierWith(toolA, (t) => t.commercial),
      b: firstTierWith(toolB, (t) => t.commercial),
    },
    {
      label: "Voice Cloning",
      a: firstTierWith(toolA, (t) => t.voiceCloning),
      b: firstTierWith(toolB, (t) => t.voiceCloning),
    },
    {
      label: "4K Video Export",
      a: firstTierWith(toolA, (t) => t.supports4K),
      b: firstTierWith(toolB, (t) => t.supports4K),
    },
    {
      label: "Meets Selected Filters",
      a: resA.meetsAllRequirements,
      b: resB.meetsAllRequirements,
    },
    {
      label: "AI Avatars",
      a: toolA.tiers.some((t) => t.avatars),
      b: toolB.tiers.some((t) => t.avatars),
    },
    {
      label: "Auto Shorts Clipping",
      a: toolA.tiers.some((t) => t.clipping),
      b: toolB.tiers.some((t) => t.clipping),
    },
  ];

  const hide4K = toolA.category === "voice" && toolB.category === "voice";

  return (
    <div className="space-y-10 min-w-0 max-w-full">
      {/* Live Dynamic Verdict Banner */}
      <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Award className="h-6 w-6 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
              Live Verdict at {state.monthlyMinutes} mins/mo ({state.billing}
              {state.requireCommercial ? " • commercial" : ""})
            </div>
            <div className="text-base sm:text-lg font-bold text-white mt-0.5">
              {!resA.meetsAllRequirements && !resB.meetsAllRequirements
                ? "Neither tool meets every selected filter — review closest options below."
                : !bothMatch
                  ? `${winner.tool.name} is the only match (missing on ${runnerUp.tool.name}: ${runnerUp.missingFilters.join(", ")})`
                  : monthlyDiff === 0
                    ? `Tie: Both cost ${winner.monthlyCost === 0 ? "Free" : `${formatUSD(winner.monthlyCost)}/mo`}`
                    : `${winner.tool.name} is ${formatUSD(monthlyDiff)}/mo cheaper (${formatUSD(monthlyDiff * 12)}/yr saved)`}
            </div>
          </div>
        </div>
        <AffiliateLink
          slug={winner.tool.slug}
          source={`compare_${pairSlug}_verdict`}
          directHref={directAffiliateUrls?.[winner.tool.slug]}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition shrink-0"
        >
          Try {winner.tool.name}
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only"> (opens in new tab)</span>
        </AffiliateLink>
      </div>

      {/* Synced Interactive Comparison Calculator */}
      <CostCalculator
        lockedSlugs={lockedSlugs}
        directAffiliateUrls={directAffiliateUrls}
        initialMinutes={60}
        sourceTag={`compare_${pairSlug}`}
        hide4KFilter={hide4K}
        syncUrl
        onStateChange={handleStateChange}
      />

      {/* Dynamic Feature-by-Feature Table */}
      <section className="min-w-0 max-w-full rounded-2xl border border-slate-800 bg-slate-900/65 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800">
          <h2 className="text-lg font-bold text-white">Feature-by-Feature Comparison</h2>
        </div>
        <div className="w-full max-w-full overflow-x-auto overscroll-x-contain">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">
              Feature and pricing comparison between {toolA.name} and {toolB.name}
            </caption>
            <thead className="bg-slate-950/70 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th scope="col" className="px-6 py-3 font-medium">Dimension</th>
                <th scope="col" className="px-4 py-3 font-medium">{toolA.name}</th>
                <th scope="col" className="px-4 py-3 font-medium">{toolB.name}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {featureRows.map((row) => (
                <tr key={row.label}>
                  <td className="px-6 py-3.5 text-slate-300 font-medium">{row.label}</td>
                  <td className="px-4 py-3.5 text-white tabular-nums">
                    {typeof row.a === "boolean" ? (
                      row.a ? (
                        <>
                          <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                          <span className="sr-only">Included</span>
                        </>
                      ) : (
                        <>
                          <Minus className="h-4 w-4 text-slate-400" aria-hidden="true" />
                          <span className="sr-only">Not included</span>
                        </>
                      )
                    ) : (
                      row.a
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-white tabular-nums">
                    {typeof row.b === "boolean" ? (
                      row.b ? (
                        <>
                          <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                          <span className="sr-only">Included</span>
                        </>
                      ) : (
                        <>
                          <Minus className="h-4 w-4 text-slate-400" aria-hidden="true" />
                          <span className="sr-only">Not included</span>
                        </>
                      )
                    ) : (
                      row.b
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {(!resA.meetsAllRequirements || !resB.meetsAllRequirements) && (
          <p className="px-6 py-3 text-xs text-amber-300 border-t border-slate-800">
            * Missing one or more selected filters; showing closest matching plan.
          </p>
        )}
      </section>

      {/* Who Should Choose */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[toolA, toolB].map((tool, idx) => (
          <div
            key={tool.slug}
            className="rounded-2xl border border-slate-800 bg-slate-900/65 p-6 flex flex-col justify-between"
          >
            <div>
              <h2 className="text-lg font-bold text-white mb-2">Choose {tool.name} if...</h2>
              <p className="text-sm text-slate-300 mb-4">{tool.bestFor}</p>
              <ul className="space-y-2 text-sm text-slate-300">
                {tool.pros.map((p) => (
                  <li key={p} className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6 flex items-center gap-3">
              <AffiliateLink
                slug={tool.slug}
                source={`compare_${pairSlug}_choose${idx === 0 ? "A" : "B"}`}
                directHref={directAffiliateUrls?.[tool.slug]}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 hover:text-slate-950 transition"
              >
                Visit {tool.name} <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only"> (opens in new tab)</span>
              </AffiliateLink>
              <Link href={`/tools/${tool.slug}`} className="text-xs text-slate-300 hover:text-white">
                Full Pricing →
              </Link>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
