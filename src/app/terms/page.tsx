import type { Metadata } from "next";
import Link from "next/link";
import { FileText } from "lucide-react";
import { getDatasetMeta } from "@/lib/calculator";
import { getSiteUrl, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of Use — Pricing Estimates & Independent Benchmarks",
  description:
    "Terms governing use of CreatorCostAI pricing calculators, ROI estimates, CSV exports, and links to third-party AI software vendors.",
  alternates: { canonical: "/terms" },
  openGraph: {
    title: `Terms of Use | ${SITE_NAME}`,
    description:
      "Pricing calculations on CreatorCostAI are informational estimates; confirm final pricing on official vendor pages.",
  },
  twitter: {
    title: `Terms of Use | ${SITE_NAME}`,
    description:
      "Informational pricing benchmarks and terms for using CreatorCostAI calculators and exports.",
  },
};

export default function TermsPage() {
  const siteUrl = getSiteUrl();
  const meta = getDatasetMeta();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Terms of Use", item: `${siteUrl}/terms` },
        ],
      },
      {
        "@type": "WebPage",
        name: `Terms of Use — ${SITE_NAME}`,
        url: `${siteUrl}/terms`,
        dateModified: meta.lastUpdated,
      },
    ],
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-medium text-slate-300">
          <FileText className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
          Last reviewed {meta.lastUpdated}
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">Terms of Use</h1>
        <p className="text-slate-300 leading-relaxed">
          By accessing or using {SITE_NAME}, you agree to these simple terms.
        </p>
      </header>

      <div className="space-y-6 text-sm text-slate-300 leading-relaxed">
        <section className="rounded-2xl border border-slate-800 bg-slate-900/65 p-6 space-y-3">
          <h2 className="text-lg font-bold text-white">1. Informational Estimates Only</h2>
          <p>
            All pricing figures, credit-to-minute normalizations, stack totals, and break-even ROI
            projections provided by {SITE_NAME} are estimates for planning and comparison purposes
            only. AI software vendors frequently change credit rules, overage rates, taxes, and
            regional pricing.
          </p>
          <p>
            Always verify current terms, licensing rights, and final checkout amounts directly on
            the vendor&apos;s official website before making a purchase or quoting a client.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/65 p-6 space-y-3">
          <h2 className="text-lg font-bold text-white">2. No Financial, Legal, or Tax Advice</h2>
          <p>
            Our calculators and content do not constitute financial, legal, licensing, or tax
            advice. You are responsible for reviewing each software vendor&apos;s commercial-use
            terms for your specific project.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/65 p-6 space-y-3">
          <h2 className="text-lg font-bold text-white">3. Trademarks &amp; Third-Party Links</h2>
          <p>
            Product names, logos, and trademarks mentioned on {SITE_NAME} belong to their
            respective owners and are used solely for identification and price comparison. {SITE_NAME}{" "}
            is not responsible for the availability, policies, or billing practices of linked
            third-party websites.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/65 p-6 space-y-3">
          <h2 className="text-lg font-bold text-white">4. Limitation of Liability</h2>
          <p>
            {SITE_NAME} is provided &ldquo;as is&rdquo; without warranties of any kind. We are not
            liable for subscription charges, overages, or business decisions made in reliance on
            calculator outputs. See also our{" "}
            <Link href="/methodology" className="text-sky-400 hover:text-sky-300 underline">
              Pricing Methodology
            </Link>
            ,{" "}
            <Link href="/privacy" className="text-sky-400 hover:text-sky-300 underline">
              Privacy Policy
            </Link>
            , and{" "}
            <Link href="/affiliate-disclosure" className="text-sky-400 hover:text-sky-300 underline">
              Affiliate Disclosure
            </Link>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
