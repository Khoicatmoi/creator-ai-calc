import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { formatUSD, getAllTools, getDatasetMeta } from "@/lib/calculator";
import { getClientDirectAffiliateMap } from "@/lib/affiliates";
import AffiliateDisclosureBanner from "@/components/AffiliateDisclosureBanner";
import AffiliateLink from "@/components/AffiliateLink";
import { getSiteUrl } from "@/lib/site";
import type { ToolCategory } from "@/lib/types";

export const metadata: Metadata = {
  title: "All 9 AI Creator Tools — Pricing Directory (2026)",
  description:
    "Browse real monthly pricing, starting tiers, and credit-to-minute benchmarks across AI voice, avatar, video clipping, and podcast editing software.",
  alternates: { canonical: "/tools" },
  openGraph: {
    title: "All 9 AI Creator Tools — Pricing Directory | CreatorCostAI",
    description:
      "Compare starting plans and cost per minute across ElevenLabs, Murf AI, HeyGen, Synthesia, OpusClip, Descript, Pictory, Riverside, and InVideo AI.",
  },
};

const GROUPS: Array<{ id: ToolCategory; title: string; subtitle: string }> = [
  { id: "voice", title: "AI Voice Generators", subtitle: "Narration, voice cloning, and dubbing." },
  {
    id: "avatar",
    title: "AI Avatars & Video Generators",
    subtitle: "Talking-head avatars, UGC ads, and prompt-to-video creation.",
  },
  { id: "clipping", title: "Shorts & Clipping Tools", subtitle: "Automated podcast-to-vertical clips." },
  {
    id: "editing",
    title: "Podcast & Video Editing",
    subtitle: "Recording studios, transcript editing, and multi-track workflows.",
  },
];

export default function ToolsIndexPage() {
  const tools = getAllTools();
  const meta = getDatasetMeta();
  const siteUrl = getSiteUrl();
  const directAffiliateUrls = getClientDirectAffiliateMap(tools);

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Tools", item: `${siteUrl}/tools` },
    ],
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      <div>
        <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
          AI Creator Tools Pricing Directory
        </h1>
        <p className="text-slate-300 mt-2 max-w-2xl">
          All {meta.toolCount} tracked platforms grouped by workflow, showing annual starting
          prices and effective cost per minute. Verified {meta.lastUpdated}.
        </p>
      </div>

      <AffiliateDisclosureBanner compact />

      {GROUPS.map((group) => {
        const list = tools.filter((t) => t.category === group.id);
        return (
          <section key={group.id} className="space-y-4">
            <div>
              <h2 className="text-2xl font-bold text-white">{group.title}</h2>
              <p className="text-sm text-slate-400">{group.subtitle}</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {list.map((tool) => {
                const paid = tool.tiers.find((t) => t.monthlyPrice > 0) ?? tool.tiers[0];
                const hasFree = tool.tiers.some((t) => t.monthlyPrice === 0);
                return (
                  <div
                    key={tool.slug}
                    className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div>
                          <h3 className="text-lg font-bold text-white">{tool.name}</h3>
                          {hasFree && (
                            <span className="inline-block mt-1 text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-200">
                              Free tier available
                            </span>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs text-slate-400">From</div>
                          <div className="text-xl font-bold text-emerald-400 tabular-nums">
                            {formatUSD(paid.annualMonthlyPrice)}/mo
                          </div>
                        </div>
                      </div>
                      <p className="text-sm text-slate-300 mt-2 mb-3">{tool.tagline}</p>
                      <p className="text-xs text-slate-400">{tool.bestFor}</p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-800 flex flex-wrap items-center gap-3 text-xs font-medium">
                      <Link
                        href={`/tools/${tool.slug}`}
                        className="text-emerald-400 hover:text-emerald-300"
                      >
                        Pricing Matrix →
                      </Link>
                      <Link
                        href={`/alternatives/${tool.slug}`}
                        className="text-slate-300 hover:text-white"
                      >
                        Alternatives
                      </Link>
                      <AffiliateLink
                        slug={tool.slug}
                        source="tools_directory"
                        directHref={directAffiliateUrls[tool.slug]}
                        className="ml-auto inline-flex items-center gap-1 text-slate-200 hover:text-emerald-400"
                      >
                        Visit <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </AffiliateLink>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
