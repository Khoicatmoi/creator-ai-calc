import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Calculator, ShieldCheck } from "lucide-react";
import { getDatasetMeta } from "@/lib/calculator";
import { getSiteUrl, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "About CreatorCostAI — Independent AI Pricing Benchmark",
  description:
    "How CreatorCostAI normalizes vendor credit pools into real monthly costs, stays independent of vendor sponsorships, and funds upkeep via transparent affiliate links.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: `About ${SITE_NAME}`,
    description:
      "Independent pricing calculators and head-to-head cost comparisons for AI voice, avatar, clipping, and podcast software.",
  },
  twitter: {
    title: `About ${SITE_NAME}`,
    description:
      "Independent pricing calculators built to translate confusing AI credit pools into real $/minute costs.",
  },
};

export default function AboutPage() {
  const siteUrl = getSiteUrl();
  const meta = getDatasetMeta();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "About", item: `${siteUrl}/about` },
        ],
      },
      {
        "@type": "AboutPage",
        name: `About ${SITE_NAME}`,
        url: `${siteUrl}/about`,
        dateModified: meta.lastUpdated,
      },
    ],
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
          <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
          Independent Pricing Tool • Updated {meta.lastUpdated}
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
          About {SITE_NAME}
        </h1>
        <p className="text-slate-300 leading-relaxed text-base sm:text-lg">
          {SITE_NAME} is an independent web utility built to help video creators, podcasters, course
          builders, and small agencies compare the real monthly cost of AI production software
          without decoding opaque credit tables by hand.
        </p>
      </header>

      <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/65 p-6 sm:p-8">
        <h2 className="text-xl font-bold text-white">What We Measure (and What We Don&apos;t)</h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          We track published tier pricing, commercial licensing rules, voice cloning gates, 4K
          export availability, and realistic minute-equivalents across {meta.toolCount} widely used
          AI creator tools. Every ranking on this site is computed mathematically from the volume
          and filters you choose.
        </p>
        <p className="text-sm text-slate-300 leading-relaxed">
          We do not publish fake star ratings, fabricated user reviews, or paid &ldquo;best
          tool&rdquo; placements. Always verify final checkout totals, taxes, and promo terms
          directly on the vendor&apos;s official pricing page before subscribing.
        </p>
      </section>

      <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/65 p-6 sm:p-8">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-400" aria-hidden="true" />
          How {SITE_NAME} Is Funded
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          Every calculator, comparison, CSV export, and workflow blueprint on {SITE_NAME} is free to
          use with no account required. To cover hosting and pricing-verification upkeep, some
          outbound links to software vendors are affiliate links that may pay us a commission when
          a visitor upgrades to a paid plan — at zero extra cost to you.
        </p>
        <p className="text-sm text-slate-300 leading-relaxed">
          Read the full breakdown on our{" "}
          <Link href="/affiliate-disclosure" className="text-sky-400 hover:text-sky-300 underline">
            Affiliate Disclosure
          </Link>{" "}
          page.
        </p>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          href="/methodology"
          className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 hover:border-emerald-500/50 transition space-y-1.5"
        >
          <div className="font-semibold text-white">Pricing Methodology</div>
          <p className="text-xs text-slate-400">How credits convert to usable minutes.</p>
          <span className="inline-flex items-center gap-1 text-xs text-emerald-400 pt-1">
            Read <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </Link>
        <Link
          href="/stacks"
          className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 hover:border-emerald-500/50 transition space-y-1.5"
        >
          <div className="font-semibold text-white">Use-Case Stacks</div>
          <p className="text-xs text-slate-400">Curated budgets for real workflows.</p>
          <span className="inline-flex items-center gap-1 text-xs text-emerald-400 pt-1">
            Explore <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </Link>
        <Link
          href="/roi-calculator"
          className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 hover:border-emerald-500/50 transition space-y-1.5"
        >
          <div className="font-semibold text-white">ROI Calculator</div>
          <p className="text-xs text-slate-400">Estimate break-even views or clients.</p>
          <span className="inline-flex items-center gap-1 text-xs text-emerald-400 pt-1">
            Launch <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </Link>
      </section>
    </div>
  );
}
