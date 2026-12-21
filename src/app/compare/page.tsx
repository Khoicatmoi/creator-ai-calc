import type { Metadata } from "next";
import CompareDirectory from "@/components/CompareDirectory";
import { getAllComparisonPairs, getDatasetMeta } from "@/lib/calculator";
import { getSiteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "All 36 AI Creator Tool Comparisons (2026 Pricing)",
  description:
    "Search and filter all 36 head-to-head AI tool pricing calculators covering ElevenLabs, HeyGen, Synthesia, OpusClip, Descript, Murf AI, Pictory, Riverside, and InVideo AI.",
  alternates: { canonical: "/compare" },
  openGraph: {
    title: "All 36 AI Tool Comparisons | CreatorCostAI",
    description:
      "Side-by-side $/month and $/minute calculators for every major AI voice, avatar, clipping, and editing pair.",
  },
};

export default function CompareIndexPage() {
  const totalPairs = getAllComparisonPairs().length;
  const meta = getDatasetMeta();
  const siteUrl = getSiteUrl();

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Comparisons", item: `${siteUrl}/compare` },
    ],
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      <div>
        <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
          All {totalPairs} Head-to-Head Pricing Comparisons
        </h1>
        <p className="text-slate-300 mt-2 max-w-2xl">
          Filter any pair to launch a synced, interactive side-by-side cost calculator. Last verified{" "}
          {meta.lastUpdated}.
        </p>
      </div>

      <CompareDirectory />
    </div>
  );
}
