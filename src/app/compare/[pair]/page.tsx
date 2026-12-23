import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import CompareClient from "@/components/CompareClient";
import StickyCompareCTA from "@/components/StickyCompareCTA";
import AffiliateDisclosureBanner from "@/components/AffiliateDisclosureBanner";
import { getClientDirectAffiliateMap } from "@/lib/affiliates";
import {
  calculateToolCost,
  formatUSD,
  getAllComparisonPairs,
  getAllTools,
  getComparisonByPair,
} from "@/lib/calculator";
import { getSiteUrl } from "@/lib/site";

interface PageProps {
  params: Promise<{ pair: string }>;
}

export function generateStaticParams() {
  return getAllComparisonPairs().map((p) => ({ pair: p.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { pair } = await params;
  const resolved = getComparisonByPair(pair);
  if (!resolved) return {};

  const { toolA, toolB, slug } = resolved.pair;
  const title = `${toolA.name} vs ${toolB.name} Pricing (2026) — Which Is Cheaper?`;
  const description = `Side-by-side cost calculator for ${toolA.name} vs ${toolB.name}. Compare effective $/minute, annual savings, commercial licenses, and exact best-value plans.`;

  return {
    title,
    description,
    alternates: { canonical: `/compare/${slug}` },
    openGraph: { title, description },
    twitter: { title, description },
  };
}

export default async function ComparePage({ params }: PageProps) {
  const { pair } = await params;
  const resolved = getComparisonByPair(pair);
  if (!resolved) notFound();

  if (!resolved.isCanonical) {
    permanentRedirect(`/compare/${resolved.pair.slug}`);
  }

  const { toolA, toolB, slug } = resolved.pair;
  const siteUrl = getSiteUrl();
  const directAffiliateUrls = getClientDirectAffiliateMap(getAllTools());

  const benchmarkMinutes = 60;
  const resA = calculateToolCost(toolA, {
    monthlyMinutes: benchmarkMinutes,
    billing: "annual",
    requireCommercial: true,
  });
  const resB = calculateToolCost(toolB, {
    monthlyMinutes: benchmarkMinutes,
    billing: "annual",
    requireCommercial: true,
  });
  const cheaper = resA.monthlyCost <= resB.monthlyCost ? resA : resB;
  const pricier = resA.monthlyCost <= resB.monthlyCost ? resB : resA;
  const monthlyDiff = Number((pricier.monthlyCost - cheaper.monthlyCost).toFixed(2));

  const relatedComparisons = getAllComparisonPairs()
    .filter(
      (p) =>
        p.slug !== slug &&
        (p.toolA.slug === toolA.slug ||
          p.toolB.slug === toolA.slug ||
          p.toolA.slug === toolB.slug ||
          p.toolB.slug === toolB.slug)
    )
    .slice(0, 6);

  const heavyMinutes = 600;
  const heavyA = calculateToolCost(toolA, {
    monthlyMinutes: heavyMinutes,
    billing: "annual",
    requireCommercial: true,
  });
  const heavyB = calculateToolCost(toolB, {
    monthlyMinutes: heavyMinutes,
    billing: "annual",
    requireCommercial: true,
  });
  const heavyCheaper = heavyA.monthlyCost <= heavyB.monthlyCost ? heavyA : heavyB;
  const heavyPricier = heavyA.monthlyCost <= heavyB.monthlyCost ? heavyB : heavyA;
  const heavyDiff = Number((heavyPricier.monthlyCost - heavyCheaper.monthlyCost).toFixed(2));

  const monthlyBillA = calculateToolCost(toolA, {
    monthlyMinutes: benchmarkMinutes,
    billing: "monthly",
    requireCommercial: true,
  });
  const monthlyBillB = calculateToolCost(toolB, {
    monthlyMinutes: benchmarkMinutes,
    billing: "monthly",
    requireCommercial: true,
  });
  const toolAFreeTier = toolA.tiers.find((t) => t.monthlyPrice === 0);
  const toolBFreeTier = toolB.tiers.find((t) => t.monthlyPrice === 0);
  const freeTierAnswer =
    toolAFreeTier && toolBFreeTier
      ? `Yes — both ${toolA.name} (${toolAFreeTier.name}: ${toolAFreeTier.includedMinutes} mins) and ${toolB.name} (${toolBFreeTier.name}: ${toolBFreeTier.includedMinutes} mins) offer free tiers for testing before upgrading.`
      : toolAFreeTier
        ? `${toolA.name} offers a free tier (${toolAFreeTier.name}, up to ${toolAFreeTier.includedMinutes} mins), while ${toolB.name} starts with paid plans.`
        : toolBFreeTier
          ? `${toolB.name} offers a free tier (${toolBFreeTier.name}, up to ${toolBFreeTier.includedMinutes} mins), while ${toolA.name} starts with paid plans.`
          : `Neither ${toolA.name} nor ${toolB.name} currently lists an ongoing $0 free tier with commercial usage rights.`;

  const annualSaveA = Number(Math.max(0, (monthlyBillA.monthlyCost - resA.monthlyCost) * 12).toFixed(2));
  const annualSaveB = Number(Math.max(0, (monthlyBillB.monthlyCost - resB.monthlyCost) * 12).toFixed(2));

  const faqs = [
    {
      q: `Is ${toolA.name} cheaper than ${toolB.name}?`,
      a:
        monthlyDiff === 0
          ? `At ${benchmarkMinutes} mins/month on annual billing with a commercial license, both cost ${formatUSD(cheaper.monthlyCost)}/month.`
          : `At ${benchmarkMinutes} mins/month on annual billing with a commercial license, ${cheaper.tool.name} is cheaper at ${formatUSD(cheaper.monthlyCost)}/month—saving ${formatUSD(monthlyDiff)}/month (${formatUSD(monthlyDiff * 12)}/year) compared to ${pricier.tool.name}.`,
    },
    {
      q: `Which tool is cheaper for 10 hours (${heavyMinutes} mins/month) of production?`,
      a:
        heavyDiff === 0
          ? `At 10 hours/month on annual billing with commercial rights, both ${toolA.name} and ${toolB.name} come out to ${formatUSD(heavyCheaper.monthlyCost)}/month.`
          : `At 10 hours/month (${heavyMinutes} mins), ${heavyCheaper.tool.name} costs ${formatUSD(heavyCheaper.monthlyCost)}/month (${heavyCheaper.recommendedTier.name}) versus ${formatUSD(heavyPricier.monthlyCost)}/month for ${heavyPricier.tool.name}—saving ${formatUSD(heavyDiff)}/month.`,
    },
    {
      q: `Do ${toolA.name} or ${toolB.name} offer a free tier?`,
      a: freeTierAnswer,
    },
    {
      q: `How much can you save with annual billing on ${toolA.name} vs ${toolB.name}?`,
      a: `For ${benchmarkMinutes} mins/month with commercial licensing, annual billing saves ${formatUSD(annualSaveA)}/year on ${toolA.name} and ${formatUSD(annualSaveB)}/year on ${toolB.name} compared to paying month-to-month.`,
    },
    {
      q: `Who should pick ${toolA.name} instead of ${toolB.name}?`,
      a: `${toolA.name} is strongest for: ${toolA.bestFor}. ${toolB.name} is strongest for: ${toolB.bestFor}.`,
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Comparisons", item: `${siteUrl}/compare` },
          {
            "@type": "ListItem",
            position: 3,
            name: `${toolA.name} vs ${toolB.name}`,
            item: `${siteUrl}/compare/${slug}`,
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div>
        <Link
          href="/compare"
          className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-emerald-400 transition mb-6"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All comparisons
        </Link>

        <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
          {toolA.name} vs {toolB.name} Pricing Calculator
        </h1>
        <p className="text-slate-300 mt-2 max-w-2xl">
          Slide your monthly production minutes to update the verdict banner, visual bar chart,
          and feature table in real time.
        </p>
      </div>

      <AffiliateDisclosureBanner compact />

      <CompareClient
        pairSlug={slug}
        slugA={toolA.slug}
        slugB={toolB.slug}
        directAffiliateUrls={directAffiliateUrls}
      />

      {/* Related Comparisons */}
      <section className="pt-4">
        <h2 className="text-xl font-bold text-white mb-4">Related Pricing Comparisons</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {relatedComparisons.map((p) => (
            <Link
              key={p.slug}
              href={`/compare/${p.slug}`}
              className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 text-sm font-medium text-slate-200 hover:border-emerald-500/50 hover:text-emerald-300 transition"
            >
              {p.toolA.name} vs {p.toolB.name} →
            </Link>
          ))}
        </div>
      </section>

      {/* FAQs */}
      <section className="space-y-3 pb-14">
        <h2 className="text-xl font-bold text-white">Frequently Asked Questions</h2>
        {faqs.map((f) => (
          <details
            key={f.q}
            className="group rounded-xl border border-slate-800 bg-slate-900/60 p-4"
          >
            <summary className="font-semibold text-white cursor-pointer list-none flex items-center justify-between gap-4">
              <span>{f.q}</span>
              <span
                aria-hidden="true"
                className="text-emerald-400 text-lg leading-none transition-transform group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">{f.a}</p>
          </details>
        ))}
      </section>

      <StickyCompareCTA
        pairSlug={slug}
        toolAName={toolA.name}
        toolASlug={toolA.slug}
        toolBName={toolB.name}
        toolBSlug={toolB.slug}
        cheaperName={cheaper.tool.name}
        monthlyDiffLabel={formatUSD(monthlyDiff)}
        hasSavings={monthlyDiff > 0}
        directHrefA={directAffiliateUrls[toolA.slug]}
        directHrefB={directAffiliateUrls[toolB.slug]}
      />
    </div>
  );
}
