import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { getAllTools, getDatasetMeta } from "@/lib/calculator";
import { getSiteUrl, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Affiliate Disclosure — FTC Transparency Statement",
  description:
    "Clear FTC affiliate disclosure explaining how CreatorCostAI earns referral commissions, keeps rankings strictly math-based, and handles direct no-cloak links.",
  alternates: { canonical: "/affiliate-disclosure" },
  openGraph: {
    title: `Affiliate Disclosure | ${SITE_NAME}`,
    description:
      "Transparency on affiliate partnerships, vendor attribution rules, and unbiased pricing math.",
  },
  twitter: {
    title: `Affiliate Disclosure | ${SITE_NAME}`,
    description:
      "How affiliate links support CreatorCostAI without affecting calculator math or rankings.",
  },
};

export default function AffiliateDisclosurePage() {
  const siteUrl = getSiteUrl();
  const meta = getDatasetMeta();
  const tools = getAllTools();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          {
            "@type": "ListItem",
            position: 2,
            name: "Affiliate Disclosure",
            item: `${siteUrl}/affiliate-disclosure`,
          },
        ],
      },
      {
        "@type": "WebPage",
        name: `Affiliate Disclosure — ${SITE_NAME}`,
        url: `${siteUrl}/affiliate-disclosure`,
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
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          FTC-Aligned Disclosure • Updated {meta.lastUpdated}
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
          Affiliate Disclosure
        </h1>
        <p className="text-slate-300 leading-relaxed">
          In accordance with FTC guidelines for clear and conspicuous endorsements, {SITE_NAME}{" "}
          discloses that some outbound links to AI software providers on this website are affiliate
          (referral) links.
        </p>
      </header>

      <div className="space-y-6 text-sm text-slate-300 leading-relaxed">
        <section className="rounded-2xl border border-slate-800 bg-slate-900/65 p-6 space-y-3">
          <h2 className="text-lg font-bold text-white">How Referral Commissions Work</h2>
          <p>
            If you click an affiliate link and later subscribe to a paid plan, the software vendor
            may pay us a referral commission at <strong className="text-white">zero additional cost to you</strong>.
            These commissions help cover hosting and recurring pricing verification for all free
            calculators, comparison pages, and CSV exports.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/65 p-6 space-y-3">
          <h2 className="text-lg font-bold text-white">Math-First Ranking Independence</h2>
          <p>
            Commission rates <strong className="text-white">never</strong> determine which tool wins
            in a comparison, appears as the &ldquo;Best Value Alternative,&rdquo; or fits a budget
            stack. Tools without an active affiliate link are still ranked side by side with active
            partners using the exact same pricing formula described in our{" "}
            <Link href="/methodology" className="text-sky-400 hover:text-sky-300 underline">
              Pricing Methodology
            </Link>
            .
          </p>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/65 p-6 space-y-3">
          <h2 className="text-lg font-bold text-white">Link Formats &amp; No-Cloak Policy</h2>
          <p>
            Standard partner links use <code className="text-slate-200">/api/go/[tool]</code> with{" "}
            <code className="text-slate-200">rel=&quot;nofollow sponsored&quot;</code> and{" "}
            <code className="text-slate-200">X-Robots-Tag: noindex</code> to count anonymous clicks
            before redirecting immediately to the vendor. For programs whose partner terms disallow
            redirect links (marked <code className="text-slate-200">noCloak</code>), buttons point
            directly to the vendor&apos;s unmodified affiliate URL with{" "}
            <code className="text-slate-200">rel=&quot;sponsored noopener noreferrer&quot;</code>.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/65 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800">
            <h2 className="text-base font-bold text-white">
              Tracked Tools &amp; Link Policy ({tools.length} Programs)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-950/70 text-slate-400 uppercase text-[11px] tracking-wider">
                <tr>
                  <th scope="col" className="px-6 py-3 font-medium">Tool</th>
                  <th scope="col" className="px-4 py-3 font-medium">Link Policy</th>
                  <th scope="col" className="px-6 py-3 font-medium">Official Pricing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {tools.map((tool) => (
                  <tr key={tool.slug}>
                    <td className="px-6 py-2.5 font-medium text-white">{tool.name}</td>
                    <td className="px-4 py-2.5 text-slate-300">
                      {tool.noCloak ? "Direct link (no-cloak once live)" : "Tracked redirect"}
                    </td>
                    <td className="px-6 py-2.5">
                      <a
                        href={tool.pricingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-400 hover:text-sky-300 underline underline-offset-2"
                      >
                        Official page ↗
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
