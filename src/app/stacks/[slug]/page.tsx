import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import StackDetailClient from "@/components/StackDetailClient";
import AffiliateDisclosureBanner from "@/components/AffiliateDisclosureBanner";
import { formatUSD, getAllTools } from "@/lib/calculator";
import { getClientDirectAffiliateMap } from "@/lib/affiliates";
import { calculateStackPricing, getAllStacks, getStackBySlug } from "@/lib/stacks";
import { getSiteUrl } from "@/lib/site";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getAllStacks().map((stack) => ({ slug: stack.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const stack = getStackBySlug(slug);
  if (!stack) return {};

  const calc = calculateStackPricing(stack);
  const title = `${stack.title} (2026) — ${formatUSD(calc.totalMonthly)}/mo Real Cost`;
  const description = `${stack.tagline} Total estimated bill: ${formatUSD(calc.totalMonthly)}/mo (${formatUSD(calc.totalAnnual)}/yr) on annual billing with commercial rights.`;

  return {
    title,
    description,
    alternates: { canonical: `/stacks/${stack.slug}` },
    openGraph: { title, description },
    twitter: { title, description },
  };
}

export default async function StackDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const stack = getStackBySlug(slug);
  if (!stack) notFound();

  const calc = calculateStackPricing(stack);
  const otherStacks = getAllStacks().filter((s) => s.slug !== stack.slug).slice(0, 3);
  const siteUrl = getSiteUrl();
  const directAffiliateUrls = getClientDirectAffiliateMap(getAllTools());

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Use-Case Stacks", item: `${siteUrl}/stacks` },
          {
            "@type": "ListItem",
            position: 3,
            name: stack.shortTitle,
            item: `${siteUrl}/stacks/${stack.slug}`,
          },
        ],
      },
      {
        "@type": "ItemList",
        name: `${stack.title} — Included Tools`,
        numberOfItems: calc.items.length,
        itemListElement: calc.items.map(({ tool, result }, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          item: {
            "@type": "SoftwareApplication",
            name: tool.name,
            url: `${siteUrl}/tools/${tool.slug}`,
            applicationCategory: "MultimediaApplication",
            operatingSystem: "Web",
            description: tool.tagline,
            offers: {
              "@type": "Offer",
              price: result.monthlyCost.toFixed(2),
              priceCurrency: "USD",
              url: tool.pricingUrl,
              description: `${result.recommendedTier.name}${result.packsNeeded > 1 ? ` ×${result.packsNeeded}` : ""} (${calc.minutes} mins/mo annual billing)`,
            },
          },
        })),
      },
      {
        "@type": "FAQPage",
        mainEntity: stack.faqs.map((faq) => ({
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

      <div className="space-y-4">
        <Link
          href="/stacks"
          className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-emerald-400 transition"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All use-case stacks
        </Link>

        <div className="max-w-3xl space-y-2.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
            {stack.audience}
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
            {stack.title}
          </h1>
          <p className="text-slate-300 leading-relaxed">{stack.tagline}</p>
        </div>
      </div>

      <AffiliateDisclosureBanner compact />

      <StackDetailClient stack={stack} directAffiliateUrls={directAffiliateUrls} />

      {/* Workflow Blueprint */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">
        <h2 className="text-xl font-bold text-white">Recommended Monthly Workflow</h2>
        <ol className="space-y-3">
          {stack.workflowSteps.map((step, idx) => (
            <li key={step} className="flex items-start gap-3 text-sm text-slate-300">
              <span className="shrink-0 h-6 w-6 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-center mt-0.5">
                {idx + 1}
              </span>
              <span className="leading-relaxed">{step}</span>
            </li>
          ))}
        </ol>
        <div className="pt-2 flex items-center gap-2 text-xs text-slate-400">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
          All pricing verified from official vendor pages; adjust the slider above for your exact monthly output.
        </div>
      </section>

      {/* FAQs */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold text-white">Frequently Asked Questions</h2>
        {stack.faqs.map((f) => (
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

      {/* Related Stacks */}
      <section className="pt-2 space-y-4">
        <h2 className="text-xl font-bold text-white">Explore More Creator Stacks</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {otherStacks.map((other) => {
            const otherCalc = calculateStackPricing(other);
            return (
              <Link
                key={other.slug}
                href={`/stacks/${other.slug}`}
                className="group rounded-xl border border-slate-800 bg-slate-900/60 p-4 hover:border-emerald-500/50 transition flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="font-semibold text-white group-hover:text-emerald-300 transition">
                    {other.shortTitle}
                  </div>
                  <div className="text-xs text-slate-400 mt-1 tabular-nums">
                    {formatUSD(otherCalc.totalMonthly)}/mo • {otherCalc.minutes}m/mo
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                  View blueprint <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
