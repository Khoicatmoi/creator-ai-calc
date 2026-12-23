import type { Metadata } from "next";
import RoiCalculatorClient from "@/components/RoiCalculatorClient";
import AffiliateDisclosureBanner from "@/components/AffiliateDisclosureBanner";
import { getAllTools, getDatasetMeta } from "@/lib/calculator";
import { getAllStacks } from "@/lib/stacks";
import { getClientDirectAffiliateMap } from "@/lib/affiliates";
import { getSiteUrl, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Creator ROI & Break-Even Calculator (2026 AI Stack Pricing)",
  description:
    "Calculate how many YouTube views or agency clients you need each month to break even on AI voice, avatar, clipping, and editing tools using live published pricing.",
  alternates: { canonical: "/roi-calculator" },
  openGraph: {
    title: `Creator ROI & Break-Even Calculator | ${SITE_NAME}`,
    description:
      "Turn AI tool bills into exact break-even views or client retainers with annual billing savings and CSV export.",
  },
  twitter: {
    title: `Creator ROI & Break-Even Calculator | ${SITE_NAME}`,
    description:
      "Estimate break-even views (RPM) or client retainers for any AI creator stack.",
  },
};

const ROI_FAQS = [
  {
    q: "How is break-even view count calculated in Creator RPM mode?",
    a: "Break-even views per month equal (Total Monthly AI Cost / Your RPM) × 1,000. For example, a $50/mo stack at a $5 RPM requires 10,000 monetized views per month to cover software overhead.",
  },
  {
    q: "How does Freelancer / Agency break-even work?",
    a: "Break-even clients equal the ceiling of (Total Monthly AI Cost / Average Monthly Revenue per Client). Even one modest client retainer typically covers an entire agency video and voice stack.",
  },
  {
    q: "Does this calculator include non-software costs like labor or ads?",
    a: "No. It isolates AI software subscription overhead against gross estimated ad or retainer revenue so you can compare tool stacks cleanly before factoring in editing time, taxes, or paid acquisition.",
  },
];

export default function RoiCalculatorPage() {
  const siteUrl = getSiteUrl();
  const meta = getDatasetMeta();
  const tools = getAllTools();
  const stacks = getAllStacks();
  const directAffiliateUrls = getClientDirectAffiliateMap(tools);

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
            name: "ROI Calculator",
            item: `${siteUrl}/roi-calculator`,
          },
        ],
      },
      {
        "@type": "WebApplication",
        name: "CreatorCostAI ROI & Break-Even Calculator",
        url: `${siteUrl}/roi-calculator`,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Any",
        dateModified: meta.lastUpdated,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        description:
          "Interactive break-even calculator comparing AI creator stack costs against YouTube/TikTok RPM revenue or freelancer/agency retainers.",
      },
      {
        "@type": "FAQPage",
        mainEntity: ROI_FAQS.map((faq) => ({
          "@type": "Question",
          name: faq.q,
          acceptedAnswer: { "@type": "Answer", text: faq.a },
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

      <header className="max-w-3xl space-y-3">
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
          Live Pricing Data • Verified {meta.lastUpdated}
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
          Creator ROI &amp; Break-Even Calculator
        </h1>
        <p className="text-slate-300 leading-relaxed">
          Pick one of our {stacks.length} workflow stacks (or select 1–4 tools manually), enter your
          expected RPM or client retainer, and see exactly how many views or clients it takes to
          pay back your AI software bill every month.
        </p>
      </header>

      <AffiliateDisclosureBanner compact />

      <RoiCalculatorClient
        stacks={stacks}
        tools={tools}
        directAffiliateUrls={directAffiliateUrls}
      />

      <section className="space-y-3 pt-4">
        <h2 className="text-xl font-bold text-white">Frequently Asked Questions</h2>
        {ROI_FAQS.map((f) => (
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
