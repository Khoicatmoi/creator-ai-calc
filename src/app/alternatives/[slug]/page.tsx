import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import AlternativesClient from "@/components/AlternativesClient";
import AffiliateDisclosureBanner from "@/components/AffiliateDisclosureBanner";
import { getClientDirectAffiliateMap } from "@/lib/affiliates";
import {
  calculateToolCost,
  formatUSD,
  getAllTools,
  getAlternativesForTool,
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

  const title = `Cheaper ${tool.name} Alternatives (2026) — Exact Monthly Savings`;
  const description = `Compare the best ${tool.name} alternatives ranked strictly by real monthly cost. Adjust your workload slider to see same-category and adjacent workflow options.`;

  return {
    title,
    description,
    alternates: { canonical: `/alternatives/${tool.slug}` },
    openGraph: { title, description },
    twitter: { title, description },
  };
}

export default async function AlternativesPage({ params }: PageProps) {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) notFound();

  const siteUrl = getSiteUrl();
  const directAffiliateUrls = getClientDirectAffiliateMap(getAllTools());
  const { sameCategory, otherCategories } = getAlternativesForTool(slug);
  const rankedAll = [...sameCategory, ...otherCategories]
    .map((alt) => ({
      alt,
      cost: calculateToolCost(alt, {
        monthlyMinutes: 60,
        billing: "annual",
        requireCommercial: true,
      }).monthlyCost,
    }))
    .sort((a, b) => a.cost - b.cost);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Tools", item: `${siteUrl}/tools` },
          {
            "@type": "ListItem",
            position: 3,
            name: `${tool.name} Alternatives`,
            item: `${siteUrl}/alternatives/${tool.slug}`,
          },
        ],
      },
      {
        "@type": "ItemList",
        name: `${tool.name} Alternatives Ranked by Cost`,
        itemListElement: rankedAll.map((entry, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          item: {
            "@type": "SoftwareApplication",
            name: entry.alt.name,
            url: `${siteUrl}/tools/${entry.alt.slug}`,
            applicationCategory: "MultimediaApplication",
            operatingSystem: "Web",
            description: entry.alt.tagline,
            offers: {
              "@type": "Offer",
              price: entry.cost.toFixed(2),
              priceCurrency: "USD",
              description: `Estimated 60 mins/mo annual commercial cost (${formatUSD(entry.cost)}/mo)`,
            },
          },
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
          href={`/tools/${tool.slug}`}
          className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-emerald-400 transition mb-6"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to {tool.name} pricing
        </Link>

        <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
          Best {tool.name} Alternatives Ranked by Real Cost
        </h1>
        <p className="text-slate-300 mt-2 max-w-2xl">
          Direct {tool.categoryLabel} competitors are grouped separately from adjacent creator
          tools, and both sections are sorted strictly lowest to highest cost.
        </p>
      </div>

      <AffiliateDisclosureBanner compact />

      <AlternativesClient targetSlug={tool.slug} directAffiliateUrls={directAffiliateUrls} />
    </div>
  );
}
