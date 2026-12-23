import rawStacks from "@/data/stacks.json";
import { calculateToolCost, getToolBySlug } from "@/lib/calculator";
import type { BillingCycle, CalculatedResult, Tool } from "@/lib/types";

export interface StackFaq {
  q: string;
  a: string;
}

export interface UseCaseStack {
  slug: string;
  title: string;
  shortTitle: string;
  tagline: string;
  audience: string;
  defaultMinutes: number;
  defaultBilling: BillingCycle;
  requireCommercial: boolean;
  requireVoiceCloning: boolean;
  budgetCapMonthly: number | null;
  toolSlugs: string[];
  workflowSteps: string[];
  faqs: StackFaq[];
}

export interface StackCalculationItem {
  tool: Tool;
  result: CalculatedResult;
  monthlyBillingCost: number;
}

export interface StackCalculation {
  stack: UseCaseStack;
  minutes: number;
  billing: BillingCycle;
  items: StackCalculationItem[];
  totalMonthly: number;
  totalAnnual: number;
  standaloneMonthlyBillingTotal: number;
  standaloneAnnualBillingTotal: number;
  annualSavingsVsMonthly: number;
  withinBudgetCap: boolean | null;
}

const dataset = rawStacks as { stacks: UseCaseStack[] };

export function getAllStacks(): UseCaseStack[] {
  return dataset.stacks;
}

export function getStackBySlug(slug: string): UseCaseStack | undefined {
  return dataset.stacks.find((stack) => stack.slug === slug);
}

export function calculateStackPricing(
  stack: UseCaseStack,
  options?: { minutes?: number; billing?: BillingCycle }
): StackCalculation {
  const minutes = Math.max(10, Math.round(options?.minutes ?? stack.defaultMinutes));
  const billing: BillingCycle = options?.billing ?? stack.defaultBilling;

  const items: StackCalculationItem[] = stack.toolSlugs
    .map((slug) => getToolBySlug(slug))
    .filter((tool): tool is Tool => Boolean(tool))
    .map((tool) => {
      const requireVoiceCloning = Boolean(
        stack.requireVoiceCloning && tool.category === "voice"
      );
      const result = calculateToolCost(tool, {
        monthlyMinutes: minutes,
        billing,
        requireCommercial: stack.requireCommercial,
        requireVoiceCloning,
      });
      const monthlyBillingResult = calculateToolCost(tool, {
        monthlyMinutes: minutes,
        billing: "monthly",
        requireCommercial: stack.requireCommercial,
        requireVoiceCloning,
      });
      return {
        tool,
        result,
        monthlyBillingCost: monthlyBillingResult.monthlyCost,
      };
    });

  const totalMonthly = Number(
    items.reduce((sum, item) => sum + item.result.monthlyCost, 0).toFixed(2)
  );
  const totalAnnual = Number((totalMonthly * 12).toFixed(2));
  const standaloneMonthlyBillingTotal = Number(
    items.reduce((sum, item) => sum + item.monthlyBillingCost, 0).toFixed(2)
  );
  const standaloneAnnualBillingTotal = Number((standaloneMonthlyBillingTotal * 12).toFixed(2));
  const annualSavingsVsMonthly = Number(
    Math.max(0, standaloneAnnualBillingTotal - totalAnnual).toFixed(2)
  );

  const withinBudgetCap =
    typeof stack.budgetCapMonthly === "number" ? totalMonthly <= stack.budgetCapMonthly : null;

  return {
    stack,
    minutes,
    billing,
    items,
    totalMonthly,
    totalAnnual,
    standaloneMonthlyBillingTotal,
    standaloneAnnualBillingTotal,
    annualSavingsVsMonthly,
    withinBudgetCap,
  };
}
