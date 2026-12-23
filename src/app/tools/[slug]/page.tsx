import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ExternalLink,
  Minus,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import CostCalculator from "@/components/CostCalculator";
import ToolPlanCalculator from "@/components/ToolPlanCalculator";
import AffiliateDisclosureBanner from "@/components/AffiliateDisclosureBanner";
import AffiliateLink from "@/components/AffiliateLink";
import { getClientDirectAffiliateMap } from "@/lib/affiliates";
import {
  formatUSD,
  getAllComparisonPairs,
  getAllTools,
  getToolBySlug,
} from "@/lib/calculator";
import { getSiteUrl } from "@/lib/site";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getAllTools().map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) return {};

  const paid = tool.tiers.find((t) => t.monthlyPrice > 0) ?? tool.tiers[0];
  const title = `${tool.name} Pricing Calculator (2026) — Real Cost Per Minute`;
  const description = `Calculate your exact ${tool.name} monthly cost from ${formatUSD(paid.annualMonthlyPrice)}/mo annual. Full credit-to-minute breakdown, commercial license rules, and cheaper alternatives.`;

  return {
    title,
    description,
    alternates: { canonical: `/tools/${tool.slug}` },
    openGraph: { title, description },
    twitter: { title, description },
  };
}

export default async function ToolDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) notFound();

  const siteUrl = getSiteUrl();
  const directAffiliateUrls = getClientDirectAffiliateMap(getAllTools());
  const relatedComparisons = getAllComparisonPairs().filter(
    (p) => p.toolA.slug === tool.slug || p.toolB.slug === tool.slug
  );
  const lowestPaid = tool.tiers.find((t) => t.monthlyPrice > 0) ?? tool.tiers[0];
  const isAudioOnly = tool.category === "voice";

  const faqs = [
    {
      q: `How much does ${tool.name} cost per month?`,
      a: `${tool.name} paid plans start at ${formatUSD(lowestPaid.annualMonthlyPrice)}/month billed annually (${formatUSD(lowestPaid.monthlyPrice)}/month billed monthly) for the ${lowestPaid.name} tier.`,
    },
    {
      q: `Does ${tool.name} allow commercial use on the free plan?`,
      a: tool.tiers.some((t) => t.monthlyPrice === 0 && t.commercial)
        ? `Yes, ${tool.name} includes commercial licensing on its free tier.`
        : `No, commercial licensing starts on ${tool.name}'s paid plans (starting with ${lowestPaid.name}).`,
    },
    {
      q: `How are ${tool.name}'s credits normalized into minutes?`,
      a: tool.normalizationNote,
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Tools", item: `${siteUrl}/tools` },
          { "@type": "ListItem", position: 3, name: tool.name, item: `${siteUrl}/tools/${tool.slug}` },
        ],
      },
      {
        "@type": "SoftwareApplication",
        name: tool.name,
        applicationCategory: "MultimediaApplication",
        operatingSystem: "Web",
        dateModified: tool.lastVerifiedAt,
        description: tool.tagline,
        url: `${siteUrl}/tools/${tool.slug}`,
        offers: tool.tiers.map((tier) => ({
          "@type": "Offer",
          name: tier.name,
          price: tier.annualMonthlyPrice.toFixed(2),
          priceCurrency: "USD",
          url: tool.pricingUrl,
          description: `${tier.name} plan (${tier.includedMinutes.toLocaleString()} mins/mo; monthly billing ${formatUSD(tier.monthlyPrice)}/mo)`,
        })),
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
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div>
        <Link
          href="/tools"
          className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-emerald-400 transition mb-6"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to all AI tools
        </Link>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 mb-3">
              {tool.categoryLabel} • Verified {tool.lastVerifiedAt}
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              {tool.name} Pricing Calculator
            </h1>
            <p className="text-slate-300 mt-2 max-w-2xl">{tool.tagline}</p>
            <p className="text-sm text-slate-400 mt-1">
              <strong className="text-slate-200">Best for:</strong> {tool.bestFor}
            </p>
            <a
              href={tool.pricingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300"
            >
              Official pricing source: {tool.pricingUrl}
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <AffiliateLink
              slug={tool.slug}
              source={`tool_${tool.slug}_hero`}
              directHref={directAffiliateUrls[tool.slug]}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
            >
              Visit {tool.name}
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only"> (opens in new tab)</span>
            </AffiliateLink>
            <Link
              href={`/alternatives/${tool.slug}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-200 hover:border-slate-500 transition"
            >
              See Cheaper Alternatives
            </Link>
          </div>
        </div>
      </div>

      <AffiliateDisclosureBanner compact />

      {/* Quick interactive plan tier finder with tier-specific affiliate CTA */}
      <ToolPlanCalculator tool={tool} directHref={directAffiliateUrls[tool.slug]} />

      {/* Single-tool interactive calculator (hides 4K toggle for audio-only tools) */}
      <CostCalculator
        lockedSlugs={[tool.slug]}
        initialMinutes={60}
        sourceTag={`tool_${tool.slug}_calc`}
        hide4KFilter={isAudioOnly}
        compact
        syncUrl
        directAffiliateUrls={directAffiliateUrls}
      />

      {/* Responsive Plan Matrix: cards on mobile, full table on md+ */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/65 overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-800">
          <h2 className="text-lg font-bold text-white">
            {tool.name} Monthly vs Annual Pricing Matrix
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Normalized allowance shown in {tool.unitLabel}.
          </p>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-slate-800/80">
          {tool.tiers.map((tier) => (
            <div key={tier.name} className="p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-bold text-white text-base">{tier.name}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{tier.highlights.join(" • ")}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-bold text-emerald-400 tabular-nums">
                    {tier.annualMonthlyPrice === 0 ? "Free" : `${formatUSD(tier.annualMonthlyPrice)}/mo`}
                  </div>
                  <div className="text-[11px] text-slate-400 tabular-nums">
                    Monthly: {formatUSD(tier.monthlyPrice)}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 text-xs text-slate-300">
                <span className="px-2 py-0.5 rounded bg-slate-800 tabular-nums">
                  {tier.includedMinutes.toLocaleString()} mins/mo
                </span>
                {tier.commercial && (
                  <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                    Commercial
                  </span>
                )}
                {tier.voiceCloning && (
                  <span className="px-2 py-0.5 rounded bg-slate-800">Voice Clone</span>
                )}
                {!isAudioOnly && tier.supports4K && (
                  <span className="px-2 py-0.5 rounded bg-slate-800">4K Export</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">
              Monthly and annual pricing tiers for {tool.name}
            </caption>
            <thead className="bg-slate-950/70 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th scope="col" className="px-6 py-3 font-medium">Plan</th>
                <th scope="col" className="px-4 py-3 font-medium text-right">Monthly</th>
                <th scope="col" className="px-4 py-3 font-medium text-right">Annual (/mo)</th>
                <th scope="col" className="px-4 py-3 font-medium text-right">Est. Allowance</th>
                <th scope="col" className="px-4 py-3 font-medium text-right">$/min (Annual)</th>
                <th scope="col" className="px-4 py-3 font-medium text-center">Commercial</th>
                <th scope="col" className="px-4 py-3 font-medium text-center">Voice Clone</th>
                {!isAudioOnly && (
                  <th scope="col" className="px-4 py-3 font-medium text-center">4K</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {tool.tiers.map((tier) => (
                <tr key={tier.name} className="hover:bg-slate-800/30">
                  <td className="px-6 py-4">
                    <div className="font-semibold text-white">{tier.name}</div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {tier.highlights.join(" • ")}
                    </div>
                  </td>
                  <td className="px-4 py-4 text-right text-slate-300 tabular-nums whitespace-nowrap">
                    {formatUSD(tier.monthlyPrice)}
                  </td>
                  <td className="px-4 py-4 text-right font-semibold text-white tabular-nums whitespace-nowrap">
                    {formatUSD(tier.annualMonthlyPrice)}
                  </td>
                  <td className="px-4 py-4 text-right text-slate-300 tabular-nums whitespace-nowrap">
                    {tier.includedMinutes.toLocaleString()} mins
                  </td>
                  <td className="px-4 py-4 text-right text-emerald-400 font-medium tabular-nums whitespace-nowrap">
                    {tier.annualMonthlyPrice === 0
                      ? "Free"
                      : formatUSD(tier.annualMonthlyPrice / Math.max(1, tier.includedMinutes), 3)}
                  </td>
                  <td className="px-4 py-4 text-center">
                    {tier.commercial ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-400 mx-auto" aria-hidden="true" />
                        <span className="sr-only">Included</span>
                      </>
                    ) : (
                      <>
                        <Minus className="h-4 w-4 text-slate-400 mx-auto" aria-hidden="true" />
                        <span className="sr-only">Not included</span>
                      </>
                    )}
                  </td>
                  <td className="px-4 py-4 text-center">
                    {tier.voiceCloning ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-400 mx-auto" aria-hidden="true" />
                        <span className="sr-only">Included</span>
                      </>
                    ) : (
                      <>
                        <Minus className="h-4 w-4 text-slate-400 mx-auto" aria-hidden="true" />
                        <span className="sr-only">Not included</span>
                      </>
                    )}
                  </td>
                  {!isAudioOnly && (
                    <td className="px-4 py-4 text-center">
                      {tier.supports4K ? (
                        <>
                          <Check className="h-4 w-4 text-emerald-400 mx-auto" aria-hidden="true" />
                          <span className="sr-only">Included</span>
                        </>
                      ) : (
                        <>
                          <Minus className="h-4 w-4 text-slate-400 mx-auto" aria-hidden="true" />
                          <span className="sr-only">Not included</span>
                        </>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Pros / Cons */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/65 p-6">
          <div className="flex items-center gap-2 text-emerald-400 font-semibold mb-4">
            <ThumbsUp className="h-4 w-4" aria-hidden="true" /> Strengths
          </div>
          <ul className="space-y-2.5 text-sm text-slate-300">
            {tool.pros.map((pro) => (
              <li key={pro} className="flex items-start gap-2.5">
                <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{pro}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/65 p-6">
          <div className="flex items-center gap-2 text-amber-400 font-semibold mb-4">
            <ThumbsDown className="h-4 w-4" aria-hidden="true" /> Watch Outs
          </div>
          <ul className="space-y-2.5 text-sm text-slate-300">
            {tool.cons.map((con) => (
              <li key={con} className="flex items-start gap-2.5">
                <Minus className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{con}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Related Comparisons */}
      <section>
        <h2 className="text-xl font-bold text-white mb-4">Compare {tool.name} With Other Tools</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {relatedComparisons.map((pair) => {
            const other = pair.toolA.slug === tool.slug ? pair.toolB : pair.toolA;
            return (
              <Link
                key={pair.slug}
                href={`/compare/${pair.slug}`}
                className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 text-sm font-medium text-slate-200 hover:border-emerald-500/50 hover:text-emerald-300 transition"
              >
                {tool.name} vs {other.name} →
              </Link>
            );
          })}
        </div>
      </section>

      {/* FAQs */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold text-white mb-2">{tool.name} Pricing FAQ</h2>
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
    </div>
  );
}
