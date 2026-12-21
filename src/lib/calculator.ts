import rawDataset from "@/data/tools.json";
import type {
  CalculatedResult,
  CalculatorInput,
  ComparisonPair,
  PricingTier,
  Tool,
  ToolsDataset,
} from "./types";

const dataset = rawDataset as ToolsDataset;

export const WORKLOAD_PRESETS = [
  { id: "test", label: "Test / Hobby", helper: "~10m trial", minutes: 10 },
  { id: "tiktok", label: "30 TikToks", helper: "30 × 1m", minutes: 30 },
  { id: "youtube", label: "4 YouTube Videos", helper: "4 × 15m", minutes: 60 },
  { id: "weekly", label: "Weekly Creator", helper: "8 × 15m", minutes: 120 },
  { id: "podcast", label: "8 Podcasts", helper: "8 × 45m", minutes: 360 },
] as const;

export function getDatasetMeta(): { lastUpdated: string; currency: string; toolCount: number } {
  return {
    lastUpdated: dataset.lastUpdated,
    currency: dataset.currency,
    toolCount: dataset.tools.length,
  };
}

export function getMaxAnnualDiscountPercent(): number {
  let maxPct = 0;
  for (const tool of dataset.tools) {
    for (const tier of tool.tiers) {
      if (tier.monthlyPrice > 0 && tier.annualMonthlyPrice < tier.monthlyPrice) {
        const pct = Math.round(
          ((tier.monthlyPrice - tier.annualMonthlyPrice) / tier.monthlyPrice) * 100
        );
        if (pct > maxPct) maxPct = pct;
      }
    }
  }
  return maxPct;
}

export function getAllTools(): Tool[] {
  return dataset.tools;
}

export function getToolBySlug(slug: string): Tool | undefined {
  return dataset.tools.find((tool) => tool.slug === slug);
}

export function getAllComparisonPairs(): ComparisonPair[] {
  const tools = dataset.tools;
  const pairs: ComparisonPair[] = [];
  for (let i = 0; i < tools.length; i++) {
    for (let j = i + 1; j < tools.length; j++) {
      pairs.push({
        slug: `${tools[i].slug}-vs-${tools[j].slug}`,
        toolA: tools[i],
        toolB: tools[j],
      });
    }
  }
  return pairs;
}

export function getCanonicalPairSlug(slugA: string, slugB: string): string | undefined {
  const found = getAllComparisonPairs().find(
    (p) =>
      (p.toolA.slug === slugA && p.toolB.slug === slugB) ||
      (p.toolA.slug === slugB && p.toolB.slug === slugA)
  );
  return found?.slug;
}

export function getComparisonByPair(
  pairSlug: string
): { pair: ComparisonPair; isCanonical: boolean } | undefined {
  const direct = getAllComparisonPairs().find((p) => p.slug === pairSlug);
  if (direct) return { pair: direct, isCanonical: true };

  const parts = pairSlug.split("-vs-");
  if (parts.length !== 2) return undefined;
  const [slugA, slugB] = parts;
  const canonicalSlug = getCanonicalPairSlug(slugA, slugB);
  if (!canonicalSlug) return undefined;
  const canonicalPair = getAllComparisonPairs().find((p) => p.slug === canonicalSlug);
  if (!canonicalPair) return undefined;
  return { pair: canonicalPair, isCanonical: false };
}

export function getAlternativesForTool(slug: string): {
  sameCategory: Tool[];
  otherCategories: Tool[];
} {
  const target = getToolBySlug(slug);
  if (!target) return { sameCategory: [], otherCategories: [] };
  return {
    sameCategory: dataset.tools.filter((t) => t.slug !== slug && t.category === target.category),
    otherCategories: dataset.tools.filter((t) => t.slug !== slug && t.category !== target.category),
  };
}

function tierMatches(tier: PricingTier, input: CalculatorInput): boolean {
  if (input.requireCommercial && !tier.commercial) return false;
  if (input.requireVoiceCloning && !tier.voiceCloning) return false;
  if (input.require4K && !tier.supports4K) return false;
  return true;
}

function getMissingFilters(tool: Tool, input: CalculatorInput): string[] {
  const missing: string[] = [];
  if (input.requireCommercial && !tool.tiers.some((t) => t.commercial)) {
    missing.push("Commercial License");
  }
  if (input.requireVoiceCloning && !tool.tiers.some((t) => t.voiceCloning)) {
    missing.push("Voice Cloning");
  }
  if (input.require4K && !tool.tiers.some((t) => t.supports4K)) {
    missing.push("4K Export");
  }
  // Also catch combo gaps where individual features exist on different tiers
  if (missing.length === 0 && !tool.tiers.some((t) => tierMatches(t, input))) {
    if (input.requireCommercial) missing.push("Commercial");
    if (input.requireVoiceCloning) missing.push("Voice Cloning");
    if (input.require4K) missing.push("4K Export");
  }
  return missing;
}

function priceForBilling(tier: PricingTier, billing: CalculatorInput["billing"]): number {
  return billing === "annual" ? tier.annualMonthlyPrice : tier.monthlyPrice;
}

function pickOptimalTierAndPacks(
  tool: Tool,
  input: CalculatorInput
): {
  tier: PricingTier;
  packsNeeded: number;
  meetsAllRequirements: boolean;
  missingFilters: string[];
} {
  const minutes = Math.max(1, Math.round(input.monthlyMinutes));
  const allowMultiPack = input.allowMultiPack ?? true;

  const exactMatches = tool.tiers.filter((t) => tierMatches(t, input));
  const meetsAllRequirements = exactMatches.length > 0;
  const missingFilters = meetsAllRequirements ? [] : getMissingFilters(tool, input);

  // If exact filters fail, NEVER drop Commercial License silently if user requested it
  let candidateTiers: PricingTier[];
  if (meetsAllRequirements) {
    candidateTiers = exactMatches;
  } else if (input.requireCommercial && tool.tiers.some((t) => t.commercial)) {
    candidateTiers = tool.tiers.filter((t) => t.commercial);
  } else {
    candidateTiers = tool.tiers.some((t) => t.monthlyPrice > 0)
      ? tool.tiers.filter((t) => t.monthlyPrice > 0)
      : tool.tiers;
  }

  const paidCandidatesExist = candidateTiers.some((t) => t.monthlyPrice > 0);

  let bestTier = candidateTiers[0];
  let bestPacks = 1;
  let bestCost = Number.POSITIVE_INFINITY;
  let bestIncluded = 0;

  // Evaluate single-plan fits first (always valid)
  const singleFits = candidateTiers.filter((t) => t.includedMinutes >= minutes);
  for (const tier of singleFits) {
    const cost = priceForBilling(tier, input.billing);
    if (cost < bestCost || (cost === bestCost && tier.includedMinutes > bestIncluded)) {
      bestCost = cost;
      bestTier = tier;
      bestPacks = 1;
      bestIncluded = tier.includedMinutes;
    }
  }

  // Evaluate multi-pack stacking when allowed (or when no single tier fits)
  if (allowMultiPack || singleFits.length === 0) {
    for (const tier of candidateTiers) {
      if (tier.includedMinutes <= 0) continue;
      if (tier.monthlyPrice === 0 && paidCandidatesExist) continue;
      const packs = Math.ceil(minutes / tier.includedMinutes);
      if (packs <= 1 && singleFits.length > 0) continue;
      const totalCost = priceForBilling(tier, input.billing) * packs;
      const totalMinutes = tier.includedMinutes * packs;
      if (
        totalCost < bestCost ||
        (totalCost === bestCost && totalMinutes > bestIncluded)
      ) {
        bestCost = totalCost;
        bestTier = tier;
        bestPacks = packs;
        bestIncluded = totalMinutes;
      }
    }
  }

  return {
    tier: bestTier,
    packsNeeded: bestPacks,
    meetsAllRequirements,
    missingFilters,
  };
}

export function calculateToolCost(tool: Tool, input: CalculatorInput): CalculatedResult {
  const minutes = Math.max(1, Math.min(2000, Math.round(input.monthlyMinutes)));
  const normalizedInput: CalculatorInput = { ...input, monthlyMinutes: minutes };

  const activePick = pickOptimalTierAndPacks(tool, normalizedInput);
  const monthlyPick = pickOptimalTierAndPacks(tool, { ...normalizedInput, billing: "monthly" });
  const annualPick = pickOptimalTierAndPacks(tool, { ...normalizedInput, billing: "annual" });

  const monthlyCost = Number(
    (priceForBilling(activePick.tier, input.billing) * activePick.packsNeeded).toFixed(2)
  );
  const cheapestMonthlyBill = Number(
    (monthlyPick.tier.monthlyPrice * monthlyPick.packsNeeded).toFixed(2)
  );
  const cheapestAnnualBill = Number(
    (annualPick.tier.annualMonthlyPrice * annualPick.packsNeeded).toFixed(2)
  );
  const totalIncludedMinutes = activePick.tier.includedMinutes * activePick.packsNeeded;
  const effectiveCostPerMinute =
    monthlyCost === 0 ? 0 : Number((monthlyCost / minutes).toFixed(3));
  const fullCapacityCostPerMinute =
    monthlyCost === 0 ? 0 : Number((monthlyCost / Math.max(1, totalIncludedMinutes)).toFixed(3));
  const annualBilledUpfront = Number((monthlyCost * 12).toFixed(2));
  const annualSavings = Math.max(
    0,
    Number(((cheapestMonthlyBill - cheapestAnnualBill) * 12).toFixed(2))
  );
  const utilizationPercent = Math.min(
    100,
    Math.round((minutes / Math.max(1, totalIncludedMinutes)) * 100)
  );

  return {
    tool,
    recommendedTier: activePick.tier,
    packsNeeded: activePick.packsNeeded,
    totalIncludedMinutes,
    monthlyCost,
    monthlyEquivalentIfBilledMonthly: cheapestMonthlyBill,
    effectiveCostPerMinute,
    fullCapacityCostPerMinute,
    annualBilledUpfront,
    annualSavings,
    utilizationPercent,
    meetsAllRequirements: activePick.meetsAllRequirements,
    missingFilters: activePick.missingFilters,
    enterpriseRecommended: activePick.packsNeeded > 3,
    isOneOffFreeTrial:
      tool.slug === "riverside" && activePick.tier.monthlyPrice === 0,
  };
}

export function rankToolsForWorkload(
  input: CalculatorInput,
  lockedSlugs?: string[]
): CalculatedResult[] {
  let pool = dataset.tools;
  if (lockedSlugs && lockedSlugs.length > 0) {
    pool = pool.filter((tool) => lockedSlugs.includes(tool.slug));
  } else if (input.category && input.category !== "all") {
    pool = pool.filter((tool) => tool.category === input.category);
  }

  return pool
    .map((tool) => calculateToolCost(tool, input))
    .sort((a, b) => {
      if (a.meetsAllRequirements !== b.meetsAllRequirements) {
        return a.meetsAllRequirements ? -1 : 1;
      }
      const priceDiff = a.monthlyCost - b.monthlyCost;
      if (priceDiff !== 0) return priceDiff;
      return b.totalIncludedMinutes - a.totalIncludedMinutes;
    });
}

export function formatUSD(amount: number, decimals?: number): string {
  const digits = decimals !== undefined ? decimals : Number.isInteger(amount) ? 0 : 2;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(amount);
}
