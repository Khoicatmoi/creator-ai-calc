export type ToolCategory = "voice" | "avatar" | "clipping" | "editing";

export type BillingCycle = "annual" | "monthly";

export interface PricingTier {
  name: string;
  monthlyPrice: number;
  annualMonthlyPrice: number;
  includedMinutes: number;
  commercial: boolean;
  voiceCloning: boolean;
  supports4K: boolean;
  avatars: boolean;
  clipping: boolean;
  highlights: string[];
}

export interface Tool {
  slug: string;
  name: string;
  tagline: string;
  category: ToolCategory;
  categoryLabel: string;
  pricingUrl: string;
  affiliateEnvKey: string;
  affiliateCommissionSummary: string;
  affiliateSignupUrl: string;
  noCloak?: boolean;
  unitLabel: string;
  normalizationNote: string;
  bestFor: string;
  pros: string[];
  cons: string[];
  lastVerifiedAt: string;
  tiers: PricingTier[];
}

export interface ToolsDataset {
  lastUpdated: string;
  currency: string;
  tools: Tool[];
}

export interface CalculatorInput {
  monthlyMinutes: number;
  billing: BillingCycle;
  category?: ToolCategory | "all";
  requireCommercial?: boolean;
  requireVoiceCloning?: boolean;
  require4K?: boolean;
  allowMultiPack?: boolean;
}

export interface CalculatedResult {
  tool: Tool;
  recommendedTier: PricingTier;
  packsNeeded: number;
  totalIncludedMinutes: number;
  monthlyCost: number;
  monthlyEquivalentIfBilledMonthly: number;
  effectiveCostPerMinute: number;
  fullCapacityCostPerMinute: number;
  annualBilledUpfront: number;
  annualSavings: number;
  utilizationPercent: number;
  meetsAllRequirements: boolean;
  missingFilters: string[];
  enterpriseRecommended: boolean;
  isOneOffFreeTrial: boolean;
}

export interface ComparisonPair {
  slug: string;
  toolA: Tool;
  toolB: Tool;
}
