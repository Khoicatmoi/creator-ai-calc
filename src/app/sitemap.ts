import type { MetadataRoute } from "next";
import { getAllComparisonPairs, getAllTools, getDatasetMeta } from "@/lib/calculator";
import { getAllStacks } from "@/lib/stacks";
import { getSiteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const datasetDate = new Date(getDatasetMeta().lastUpdated);

  const toolEntries: MetadataRoute.Sitemap = getAllTools().map((tool) => ({
    url: `${siteUrl}/tools/${tool.slug}`,
    lastModified: new Date(tool.lastVerifiedAt),
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const alternativeEntries: MetadataRoute.Sitemap = getAllTools().map((tool) => ({
    url: `${siteUrl}/alternatives/${tool.slug}`,
    lastModified: new Date(tool.lastVerifiedAt),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const compareEntries: MetadataRoute.Sitemap = getAllComparisonPairs().map((pair) => {
    const dateA = new Date(pair.toolA.lastVerifiedAt);
    const dateB = new Date(pair.toolB.lastVerifiedAt);
    return {
      url: `${siteUrl}/compare/${pair.slug}`,
      lastModified: dateA >= dateB ? dateA : dateB,
      changeFrequency: "weekly",
      priority: 0.8,
    };
  });

  const stackEntries: MetadataRoute.Sitemap = getAllStacks().map((stack) => ({
    url: `${siteUrl}/stacks/${stack.slug}`,
    lastModified: datasetDate,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  return [
    {
      url: `${siteUrl}/`,
      lastModified: datasetDate,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteUrl}/stacks`,
      lastModified: datasetDate,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/roi-calculator`,
      lastModified: datasetDate,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/tools`,
      lastModified: datasetDate,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/compare`,
      lastModified: datasetDate,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/methodology`,
      lastModified: datasetDate,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${siteUrl}/about`,
      lastModified: datasetDate,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/privacy`,
      lastModified: datasetDate,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: `${siteUrl}/terms`,
      lastModified: datasetDate,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: `${siteUrl}/affiliate-disclosure`,
      lastModified: datasetDate,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    ...stackEntries,
    ...toolEntries,
    ...alternativeEntries,
    ...compareEntries,
  ];
}
