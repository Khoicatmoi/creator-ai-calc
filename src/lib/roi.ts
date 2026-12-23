function escapeCsvCell(raw: string | number | boolean): string {
  let str = String(raw);
  const isPureNumericString = /^-?\d+(?:\.\d+)?$/.test(str.trim());
  if (typeof raw !== "number" && !isPureNumericString && /^\s*[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export type RoiMode = "rpm" | "agency";

export interface RoiInput {
  mode: RoiMode;
  monthlyCost: number;
  monthlyBillingCost: number;
  rpmUsd: number;
  monthlyViews: number;
  pricePerClientUsd: number;
  monthlyClients: number;
}

export interface RoiResult {
  mode: RoiMode;
  monthlyCost: number;
  annualCost: number;
  monthlyBillingCost: number;
  annualBillingSavings: number;
  estimatedMonthlyRevenue: number;
  estimatedAnnualRevenue: number;
  netMonthlyProfit: number;
  netAnnualProfit: number;
  profitMarginPercent: number;
  breakEvenViews: number | null;
  breakEvenClients: number | null;
}

export interface RoiShareState {
  mode: RoiMode;
  stackSlug: string;
  slugs: string[];
  minutes: number;
  billing: "annual" | "monthly";
  rpmUsd: number;
  monthlyViews: number;
  pricePerClientUsd: number;
  monthlyClients: number;
}

export interface RoiQuoteData {
  label: string;
  mode: RoiMode;
  minutes: number;
  billing: "annual" | "monthly";
  monthlyCost: number;
  annualCost: number;
  annualBillingSavings: number;
  estimatedMonthlyRevenue: number;
  netMonthlyProfit: number;
  breakEvenLabel: string;
  shareUrl: string;
}

function money(val: number): string {
  const num = Number(val);
  const abs = Math.abs(num).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return num < 0 ? `-$${abs}` : `$${abs}`;
}

export function calculateCreatorRoi(input: RoiInput): RoiResult {
  const monthlyCost = Number(Math.max(0, Number.isFinite(input.monthlyCost) ? input.monthlyCost : 0).toFixed(2));
  const monthlyBillingCost = Number(
    Math.max(0, Number.isFinite(input.monthlyBillingCost) ? input.monthlyBillingCost : monthlyCost).toFixed(2)
  );
  const rpmUsd = Math.max(0, Number.isFinite(input.rpmUsd) ? input.rpmUsd : 0);
  const monthlyViews = Math.max(0, Number.isFinite(input.monthlyViews) ? input.monthlyViews : 0);
  const pricePerClientUsd = Math.max(
    0,
    Number.isFinite(input.pricePerClientUsd) ? input.pricePerClientUsd : 0
  );
  const monthlyClients = Math.max(
    0,
    Number.isFinite(input.monthlyClients) ? input.monthlyClients : 0
  );

  const annualCost = Number((monthlyCost * 12).toFixed(2));
  const annualBillingSavings = Number(
    Math.max(0, (monthlyBillingCost - monthlyCost) * 12).toFixed(2)
  );

  const estimatedMonthlyRevenue = Number(
    (
      input.mode === "rpm"
        ? (monthlyViews / 1000) * rpmUsd
        : monthlyClients * pricePerClientUsd
    ).toFixed(2)
  );
  const estimatedAnnualRevenue = Number((estimatedMonthlyRevenue * 12).toFixed(2));
  const netMonthlyProfit = Number((estimatedMonthlyRevenue - monthlyCost).toFixed(2));
  const netAnnualProfit = Number((netMonthlyProfit * 12).toFixed(2));

  const profitMarginPercent =
    estimatedMonthlyRevenue > 0
      ? Number(((netMonthlyProfit / estimatedMonthlyRevenue) * 100).toFixed(1))
      : monthlyCost === 0
        ? 0
        : -100;

  let breakEvenViews: number | null = null;
  let breakEvenClients: number | null = null;

  if (input.mode === "rpm") {
    if (monthlyCost === 0) breakEvenViews = 0;
    else if (rpmUsd > 0) breakEvenViews = Math.ceil((monthlyCost / rpmUsd) * 1000);
    else breakEvenViews = null;
  } else {
    if (monthlyCost === 0) breakEvenClients = 0;
    else if (pricePerClientUsd > 0) breakEvenClients = Math.ceil(monthlyCost / pricePerClientUsd);
    else breakEvenClients = null;
  }

  return {
    mode: input.mode,
    monthlyCost,
    annualCost,
    monthlyBillingCost,
    annualBillingSavings,
    estimatedMonthlyRevenue,
    estimatedAnnualRevenue,
    netMonthlyProfit,
    netAnnualProfit,
    profitMarginPercent,
    breakEvenViews,
    breakEvenClients,
  };
}

export function buildRoiShareUrl(baseUrl: string, state: RoiShareState): string {
  const origin = baseUrl.replace(/\/+$/, "");
  const params = new URLSearchParams();
  params.set("mode", state.mode);
  params.set("stack", state.stackSlug);
  if (state.stackSlug === "custom" && state.slugs.length > 0) {
    params.set("tools", state.slugs.join(","));
  }
  params.set("m", String(Math.round(state.minutes)));
  params.set("b", state.billing);
  if (state.mode === "rpm") {
    params.set("rpm", String(state.rpmUsd));
    params.set("views", String(Math.round(state.monthlyViews)));
  } else {
    params.set("price", String(state.pricePerClientUsd));
    params.set("clients", String(state.monthlyClients));
  }
  return `${origin}/roi-calculator?${params.toString()}#roi-calculator`;
}

export function formatRoiQuoteMarkdown(data: RoiQuoteData): string {
  return [
    `### CreatorCostAI ROI Estimate: ${data.label}`,
    `- **Model:** ${data.mode === "rpm" ? "Creator Ad RPM" : "Freelancer / Agency Retainer"}`,
    `- **Workload:** ${data.minutes} mins/mo (${data.billing} billing)`,
    `- **AI Tool Cost:** ${money(data.monthlyCost)}/mo (${money(data.annualCost)}/yr)`,
    `- **Break-Even Target:** ${data.breakEvenLabel}`,
    `- **Est. Monthly Revenue:** ${money(data.estimatedMonthlyRevenue)}/mo`,
    `- **Est. Net Monthly Profit:** ${money(data.netMonthlyProfit)}/mo`,
    data.annualBillingSavings > 0
      ? `- **Annual Billing Savings:** ${money(data.annualBillingSavings)}/yr vs month-to-month`
      : null,
    "",
    `Interactive link: ${data.shareUrl}`,
  ]
    .filter((line) => line !== null)
    .join("\n");
}

export function formatRoiQuoteText(data: RoiQuoteData): string {
  return [
    `${data.label} (${data.minutes} mins/mo, ${data.billing} billing)`,
    `AI Cost: ${money(data.monthlyCost)}/mo (${money(data.annualCost)}/yr)`,
    `Break-even: ${data.breakEvenLabel}`,
    `Est. Revenue: ${money(data.estimatedMonthlyRevenue)}/mo | Net Profit: ${money(data.netMonthlyProfit)}/mo`,
    data.annualBillingSavings > 0
      ? `Annual billing savings: ${money(data.annualBillingSavings)}/yr`
      : null,
    `Shareable link: ${data.shareUrl}`,
  ]
    .filter((line) => line !== null)
    .join("\n");
}

export function formatRoiCsv(data: RoiQuoteData): string {
  const header = [
    "Stack Label",
    "Revenue Mode",
    "Monthly Minutes",
    "Billing",
    "AI Cost Monthly USD",
    "AI Cost Annual USD",
    "Annual Billing Savings USD",
    "Est Monthly Revenue USD",
    "Est Net Monthly Profit USD",
    "Break-Even Target",
    "Share URL",
  ].map(escapeCsvCell);

  const row = [
    data.label,
    data.mode,
    data.minutes,
    data.billing,
    data.monthlyCost.toFixed(2),
    data.annualCost.toFixed(2),
    data.annualBillingSavings.toFixed(2),
    data.estimatedMonthlyRevenue.toFixed(2),
    data.netMonthlyProfit.toFixed(2),
    data.breakEvenLabel,
    data.shareUrl,
  ].map(escapeCsvCell);

  return [header, row].map((line) => line.join(",")).join("\n");
}
