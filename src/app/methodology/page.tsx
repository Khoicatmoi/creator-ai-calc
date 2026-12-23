import type { Metadata } from "next";
import Link from "next/link";
import { Calculator, ExternalLink, RefreshCw, ShieldCheck } from "lucide-react";
import { getAllTools, getDatasetMeta } from "@/lib/calculator";
import { getSiteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Pricing Methodology & Verification Standards",
  description:
    "How CreatorCostAI normalizes AI video credits, voice characters, and media hours into cost per minute—plus our automated weekly verification process and affiliate independence.",
  alternates: { canonical: "/methodology" },
  openGraph: {
    title: "Pricing Methodology | CreatorCostAI",
    description:
      "Transparent credit-to-minute formulas, weekly verification checks, and strict cost-only ranking rules.",
  },
};

export default function MethodologyPage() {
  const tools = getAllTools();
  const meta = getDatasetMeta();
  const siteUrl = getSiteUrl();

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Methodology", item: `${siteUrl}/methodology` },
    ],
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      <div>
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 mb-3">
          E-E-A-T &amp; Data Transparency • Updated {meta.lastUpdated}
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
          Pricing Methodology &amp; Verification
        </h1>
        <p className="text-slate-300 mt-3 leading-relaxed">
          AI software vendors bill in wildly incompatible units—characters, avatar credits,
          processing minutes, and media hours. CreatorCostAI converts every tier into real
          monthly usable minutes so creators can compare apples to apples before subscribing.
        </p>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/65 p-5">
          <Calculator className="h-5 w-5 text-emerald-400 mb-3" aria-hidden="true" />
          <h2 className="font-bold text-white mb-1.5">Effective $/min Formula</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Calculated as total monthly bill divided by your requested monthly minutes. We also
            surface full-capacity $/min when utilization is under 60% so you spot unused quota.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/65 p-5">
          <RefreshCw className="h-5 w-5 text-emerald-400 mb-3" aria-hidden="true" />
          <h2 className="font-bold text-white mb-1.5">Weekly Automated Audit</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            A scheduled GitHub Actions workflow checks public vendor pricing pages every Monday
            with strict delta guardrails before any price update is committed.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/65 p-5">
          <ShieldCheck className="h-5 w-5 text-emerald-400 mb-3" aria-hidden="true" />
          <h2 className="font-bold text-white mb-1.5">Zero Paid Placement</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Affiliate commission rates never affect sort order, badges, or comparison verdicts.
            Every ranking is computed deterministically from your filters and workload.
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-bold text-white">
          Per-Tool Normalization Assumptions &amp; Official Sources
        </h2>
        <div className="space-y-3">
          {tools.map((tool) => (
            <div
              key={tool.slug}
              className="rounded-xl border border-slate-800 bg-slate-900/65 p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Link
                    href={`/tools/${tool.slug}`}
                    className="font-bold text-white hover:text-emerald-400 transition"
                  >
                    {tool.name}
                  </Link>
                  <span className="text-xs text-slate-400">
                    ({tool.categoryLabel} • Checked {tool.lastVerifiedAt})
                  </span>
                </div>
                <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
                  {tool.normalizationNote}
                </p>
              </div>
              <a
                href={tool.pricingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300 shrink-0"
              >
                Source <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/65 p-6 space-y-2">
        <h2 className="text-lg font-bold text-white">FTC Affiliate Disclosure</h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          CreatorCostAI is reader-supported. Some outbound links use tracked affiliate redirects (
          <code className="text-slate-200">/api/go/[tool]</code>) or direct no-cloak partner URLs
          (for programs whose terms disallow redirects), which may earn us a commission if you
          purchase a paid plan—at zero additional cost to you. Read our full{" "}
          <a href="/affiliate-disclosure" className="text-sky-400 hover:text-sky-300 underline">
            Affiliate Disclosure
          </a>
          . Always verify taxes, seat terms, and current promotions on the vendor&apos;s official
          checkout page before subscribing.
        </p>
      </section>
    </div>
  );
}
