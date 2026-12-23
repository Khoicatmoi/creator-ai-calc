import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  GitCompare,
  Sparkles,
  Zap,
} from "lucide-react";
import CostCalculator from "@/components/CostCalculator";
import CustomStackBuilder from "@/components/CustomStackBuilder";
import HomepageStackCalculator from "@/components/HomepageStackCalculator";
import AffiliateDisclosureBanner from "@/components/AffiliateDisclosureBanner";
import { getClientDirectAffiliateMap } from "@/lib/affiliates";
import {
  formatUSD,
  getAllComparisonPairs,
  getAllTools,
  getDatasetMeta,
} from "@/lib/calculator";
import { getSiteUrl, SITE_NAME } from "@/lib/site";

const POPULAR_PAIR_SLUGS = [
  "heygen-vs-synthesia",
  "elevenlabs-vs-murf-ai",
  "opusclip-vs-descript",
  "heygen-vs-invideo-ai",
  "descript-vs-riverside",
  "pictory-vs-invideo-ai",
  "elevenlabs-vs-descript",
  "heygen-vs-pictory",
  "opusclip-vs-riverside",
];

const HOME_FAQS = [
  {
    q: "How does CreatorCostAI calculate effective cost per minute?",
    a: "We normalize vendor-specific credit pools, media hours, and character counts into usable monthly minutes based on each vendor's published tier limits. Effective $/min equals your total recommended monthly bill divided by your selected output volume.",
  },
  {
    q: "Why do credit-based AI video tools cost more than headline prices suggest?",
    a: "Most avatar and generative video tools advertise their lowest-tier entry price while charging 2x to 4x more credits for higher-realism models (like Avatar IV/V or 4K exports). Our calculator maps realistic effective minutes per tier so you avoid surprise overages.",
  },
  {
    q: "How often are prices checked and updated?",
    a: "An automated weekly verification script checks each tool's public pricing page and flags tier or credit changes for update. Always confirm final taxes and promotional discounts on the vendor's checkout page before purchasing.",
  },
  {
    q: "Does affiliate compensation influence tool rankings?",
    a: "No. Rankings in the calculator and head-to-head pages are computed purely mathematically from your selected monthly volume, billing cycle, and feature filters (commercial license, voice cloning, 4K export).",
  },
];

export default function HomePage() {
  const tools = getAllTools();
  const meta = getDatasetMeta();
  const allPairs = getAllComparisonPairs();
  const popularPairs = POPULAR_PAIR_SLUGS.map((slug) =>
    allPairs.find((p) => p.slug === slug)
  ).filter((p): p is NonNullable<typeof p> => Boolean(p));
  const siteUrl = getSiteUrl();
  const directAffiliateUrls = getClientDirectAffiliateMap(tools);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: SITE_NAME,
        url: siteUrl,
      },
      {
        "@type": "WebSite",
        name: SITE_NAME,
        url: siteUrl,
      },
      {
        "@type": "WebApplication",
        name: SITE_NAME,
        url: siteUrl,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Any",
        dateModified: meta.lastUpdated,
        description:
          "Interactive pricing calculator comparing real monthly cost and effective cost per minute across 9 AI voice, avatar, clipping, and podcast tools.",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
      },
      {
        "@type": "ItemList",
        name: "AI Creator Tools Tracked on CreatorCostAI",
        numberOfItems: tools.length,
        itemListElement: tools.map((tool, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          item: {
            "@type": "SoftwareApplication",
            name: tool.name,
            url: `${siteUrl}/tools/${tool.slug}`,
            description: tool.tagline,
            applicationCategory: "MultimediaApplication",
            operatingSystem: "Web",
          },
        })),
      },
      {
        "@type": "FAQPage",
        mainEntity: HOME_FAQS.map((faq) => ({
          "@type": "Question",
          name: faq.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.a,
          },
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-800/80 bg-[radial-gradient(ellipse_at_top,_rgba(16,185,129,0.14),_transparent_58%)]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-18">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-medium text-emerald-300 mb-5">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {meta.toolCount} AI Creator Tools • {allPairs.length} Comparisons • Verified {meta.lastUpdated}
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12]">
              Know the <span className="text-emerald-400">real cost per minute</span> before
              you subscribe to an AI tool.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
              Stop translating confusing credits, character pools, and media hours by hand.
              Slide your monthly workload to compare exact bills, visual cost charts, and
              annual savings across 9 leading AI creator tools.
            </p>

            <div className="mt-7 flex flex-wrap gap-4 text-xs sm:text-sm text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" /> Credit-to-minute math
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-emerald-400" aria-hidden="true" /> Shareable URL quotes
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BarChart3 className="h-4 w-4 text-emerald-400" aria-hidden="true" /> Ranked strictly by cost
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Calculator + Custom Stack Builder */}
      <section id="calculator" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-14 space-y-10">
        <AffiliateDisclosureBanner compact />
        <CostCalculator sourceTag="home_calc" syncUrl directAffiliateUrls={directAffiliateUrls} />
        <HomepageStackCalculator directAffiliateUrls={directAffiliateUrls} />
        <CustomStackBuilder directAffiliateUrls={directAffiliateUrls} />
      </section>

      {/* Popular Comparisons */}
      <section
        id="comparisons"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 border-t border-slate-800/80"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-1.5">
              <GitCompare className="h-4 w-4" aria-hidden="true" />
              Side-by-Side Pricing
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Popular Head-to-Head Comparisons
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Interactive calculators locked to the exact two tools you are deciding between.
            </p>
          </div>
          <Link
            href="/compare"
            className="text-sm font-medium text-emerald-400 hover:text-emerald-300 whitespace-nowrap"
          >
            Browse all {allPairs.length} comparisons →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {popularPairs.map((pair) => (
            <Link
              key={pair.slug}
              href={`/compare/${pair.slug}`}
              className="group rounded-xl border border-slate-800 bg-slate-900/60 p-5 hover:border-emerald-500/50 hover:bg-slate-900 transition flex items-center justify-between gap-3"
            >
              <div>
                <div className="font-semibold text-white group-hover:text-emerald-300 transition">
                  {pair.toolA.name} vs {pair.toolB.name}
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  {pair.toolA.categoryLabel} • Pricing &amp; $/min breakdown
                </div>
              </div>
              <ArrowRight
                className="h-4 w-4 text-slate-400 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition shrink-0"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </section>

      {/* All Tools Directory */}
      <section
        id="tools"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 border-t border-slate-800/80"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mb-1">
              All {tools.length} Tracked AI Creator Tools
            </h2>
            <p className="text-sm text-slate-400">
              Inspect full monthly vs annual plan matrices, hidden credit limits, and cheaper alternatives.
            </p>
          </div>
          <Link
            href="/tools"
            className="text-sm font-medium text-emerald-400 hover:text-emerald-300 whitespace-nowrap"
          >
            Open Tools Directory →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {tools.map((tool) => {
            const cheapestPaid = tool.tiers.find((t) => t.monthlyPrice > 0) ?? tool.tiers[0];
            return (
              <div
                key={tool.slug}
                className="rounded-2xl border border-slate-800 bg-slate-900/65 p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div>
                      <h3 className="text-lg font-bold text-white">{tool.name}</h3>
                      <span className="text-xs text-emerald-400">{tool.categoryLabel}</span>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-slate-400">Paid from</div>
                      <div className="text-base font-bold text-white tabular-nums">
                        {formatUSD(cheapestPaid.annualMonthlyPrice)}/mo
                      </div>
                    </div>
                  </div>
                  <p className="text-sm text-slate-400 leading-relaxed mb-4">{tool.bestFor}</p>
                </div>

                <div className="flex items-center gap-3 pt-4 border-t border-slate-800/80 text-xs font-medium">
                  <Link
                    href={`/tools/${tool.slug}`}
                    className="text-emerald-400 hover:text-emerald-300 transition"
                  >
                    Full Pricing Matrix →
                  </Link>
                  <Link
                    href={`/alternatives/${tool.slug}`}
                    className="text-slate-300 hover:text-white transition"
                  >
                    Alternatives
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 border-t border-slate-800/80">
        <h2 className="text-2xl font-bold text-white tracking-tight mb-6 text-center">
          Frequently Asked Questions
        </h2>
        <div className="space-y-3">
          {HOME_FAQS.map((faq) => (
            <details
              key={faq.q}
              className="group rounded-xl border border-slate-800 bg-slate-900/60 p-5"
            >
              <summary className="font-semibold text-white cursor-pointer list-none flex items-center justify-between gap-4">
                <span>{faq.q}</span>
                <span
                  aria-hidden="true"
                  className="text-emerald-400 text-xl leading-none font-normal transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm text-slate-300 leading-relaxed">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
