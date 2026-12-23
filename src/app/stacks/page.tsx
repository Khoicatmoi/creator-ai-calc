import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Layers } from "lucide-react";
import { formatUSD, getDatasetMeta } from "@/lib/calculator";
import { calculateStackPricing, getAllStacks } from "@/lib/stacks";
import { getSiteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Best AI Creator Stacks by Budget & Use Case (2026)",
  description:
    "Explore 10 real-world AI creator and B2B stacks for faceless YouTube, podcasts, TikTok clipping, SaaS demos, corporate training, dubbing, and agencies — computed from live tool pricing.",
  alternates: { canonical: "/stacks" },
  openGraph: {
    title: "Use-Case & Budget AI Creator Stacks | CreatorCostAI",
    description:
      "Pre-built multi-tool AI workflows ranked by exact monthly and annual cost with commercial licensing included.",
  },
  twitter: {
    title: "Use-Case & Budget AI Creator Stacks | CreatorCostAI",
    description:
      "10 curated AI creator and B2B stacks ranked by exact monthly cost with commercial licensing.",
  },
};

export default function StacksIndexPage() {
  const stacks = getAllStacks();
  const meta = getDatasetMeta();
  const siteUrl = getSiteUrl();

  const evaluated = stacks.map((stack) => calculateStackPricing(stack));

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Use-Case Stacks", item: `${siteUrl}/stacks` },
        ],
      },
      {
        "@type": "ItemList",
        name: "AI Creator Workflow & Budget Stacks",
        numberOfItems: evaluated.length,
        itemListElement: evaluated.map((entry, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: entry.stack.title,
          url: `${siteUrl}/stacks/${entry.stack.slug}`,
          description: `${entry.stack.tagline} Estimated ${formatUSD(entry.totalMonthly)}/mo on annual billing.`,
        })),
      },
    ],
  };

  return (
    <div
      data-stacks-hub="true"
      className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="max-w-3xl space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          {stacks.length} Curated Workflow Stacks • Verified {meta.lastUpdated}
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
          AI Creator Stacks by Budget &amp; Workflow
        </h1>
        <p className="text-slate-300 leading-relaxed">
          Every stack below pulls exact published tier pricing from our dataset with commercial
          licensing enabled — open any blueprint to adjust monthly minutes, export CSV quotes, or
          jump directly to vendor pricing.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {evaluated.map((entry) => (
          <Link
            key={entry.stack.slug}
            href={`/stacks/${entry.stack.slug}`}
            className="group rounded-2xl border border-slate-800 bg-slate-900/70 p-6 hover:border-emerald-500/55 hover:bg-slate-900 transition flex flex-col justify-between gap-5"
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {entry.stack.budgetCapMonthly !== null ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Under {formatUSD(entry.stack.budgetCapMonthly, 0)}/mo
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-300">
                    {entry.minutes} mins/mo benchmark
                  </span>
                )}
                <span className="text-xs font-semibold text-emerald-400 tabular-nums">
                  Save {formatUSD(entry.annualSavingsVsMonthly)}/yr
                </span>
              </div>

              <h2 className="text-xl font-bold text-white group-hover:text-emerald-300 transition">
                {entry.stack.title}
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">{entry.stack.tagline}</p>

              <div className="flex flex-wrap gap-2 pt-1">
                {entry.items.map(({ tool }) => (
                  <span
                    key={tool.slug}
                    className="rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200"
                  >
                    {tool.name}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between gap-3">
              <div>
                <div className="text-2xl font-bold text-white tabular-nums">
                  {formatUSD(entry.totalMonthly)}
                  <span className="text-xs font-normal text-slate-400">/mo</span>
                </div>
                <div className="text-xs text-slate-400 tabular-nums">
                  {formatUSD(entry.totalAnnual)}/yr annual • {entry.minutes}m/mo
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-400 group-hover:translate-x-0.5 transition">
                Open stack
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
