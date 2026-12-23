export interface StackQuoteRow {
  toolName: string;
  planName: string;
  minutes: number;
  billing: "annual" | "monthly";
  monthlyCost: number;
  annualCost: number;
  monthlyBillingCost: number;
  annualSavings: number;
}

export interface StackQuoteData {
  title: string;
  minutes: number;
  billing: "annual" | "monthly";
  shareUrl: string;
  totalMonthly: number;
  totalAnnual: number;
  annualSavings: number;
  rows: StackQuoteRow[];
}

export interface ToolPlanQuoteData {
  toolName: string;
  planName: string;
  minutes: number;
  monthlyCost: number;
  monthlyBillingCost: number;
  annualSavings: number;
  shareUrl: string;
}

function money(val: number): string {
  return `$${Number(val).toFixed(2)}`;
}

export function escapeCsvCell(raw: string | number | boolean): string {
  let str = String(raw);
  // Neutralize spreadsheet formula injection on strings (=, +, -, @, tab, CR, incl. leading whitespace)
  if (typeof raw !== "number" && /^\s*[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildStackShareUrl(
  baseUrl: string,
  opts: {
    slugs?: string[];
    minutes: number;
    billing: "annual" | "monthly";
    path?: string;
    hash?: string;
  }
): string {
  const origin = baseUrl.replace(/\/+$/, "");
  const routePath = opts.path ? (opts.path.startsWith("/") ? opts.path : `/${opts.path}`) : "/";
  const params = new URLSearchParams();
  if (opts.slugs && opts.slugs.length > 0) {
    params.set("stack", opts.slugs.join(","));
  }
  params.set("m", String(Math.round(opts.minutes)));
  params.set("b", opts.billing);
  const hash = opts.hash ? `#${opts.hash.replace(/^#/, "")}` : "";
  return `${origin}${routePath}?${params.toString()}${hash}`;
}

export function buildToolPlanShareUrl(
  baseUrl: string,
  opts: { slug: string; minutes: number }
): string {
  const origin = baseUrl.replace(/\/+$/, "");
  const params = new URLSearchParams();
  params.set("planMinutes", String(Math.round(opts.minutes)));
  return `${origin}/tools/${encodeURIComponent(opts.slug)}?${params.toString()}#plan-finder`;
}

export function formatStackQuoteMarkdown(data: StackQuoteData): string {
  const lines = [
    `### ${data.title} (${data.minutes} mins/mo, ${data.billing} billing)`,
    "",
    "| Tool | Plan | Effective $/mo | Annual Total | Monthly-Billed $/mo |",
    "| --- | --- | ---: | ---: | ---: |",
    ...data.rows.map(
      (r) =>
        `| ${r.toolName} | ${r.planName} | ${money(r.monthlyCost)} | ${money(r.annualCost)} | ${money(r.monthlyBillingCost)} |`
    ),
    "",
    `**Combined Total:** ${money(data.totalMonthly)}/mo (${money(data.totalAnnual)}/yr)`,
  ];
  if (data.annualSavings > 0) {
    lines.push(`**Annual Billing Savings:** ${money(data.annualSavings)}/yr vs month-to-month`);
  }
  lines.push("", `Interactive link: ${data.shareUrl}`);
  return lines.join("\n");
}

export function formatStackQuoteText(data: StackQuoteData): string {
  const lines = [
    `${data.title} — ${data.minutes} mins/mo (${data.billing} billing)`,
    ...data.rows.map(
      (r) => `- ${r.toolName} (${r.planName}): ${money(r.monthlyCost)}/mo (${money(r.annualCost)}/yr)`
    ),
    `Total: ${money(data.totalMonthly)}/mo (${money(data.totalAnnual)}/yr)`,
  ];
  if (data.annualSavings > 0) {
    lines.push(`Savings vs month-to-month: ${money(data.annualSavings)}/yr`);
  }
  lines.push(`Shareable link: ${data.shareUrl}`);
  return lines.join("\n");
}

export function formatToolPlanQuoteMarkdown(data: ToolPlanQuoteData): string {
  const lines = [
    `### ${data.toolName} Plan Estimate (${data.minutes} mins/mo)`,
    `- **Recommended Plan:** ${data.planName}`,
    `- **Annual Billing:** ${money(data.monthlyCost)}/mo (${money(data.monthlyCost * 12)}/yr)`,
    `- **Monthly Billing:** ${money(data.monthlyBillingCost)}/mo`,
  ];
  if (data.annualSavings > 0) {
    lines.push(`- **Annual Savings:** ${money(data.annualSavings)}/yr`);
  }
  lines.push("", `Interactive link: ${data.shareUrl}`);
  return lines.join("\n");
}

export function formatToolPlanQuoteText(data: ToolPlanQuoteData): string {
  const lines = [
    `${data.toolName} Plan Estimate — ${data.minutes} mins/mo`,
    `Recommended: ${data.planName} at ${money(data.monthlyCost)}/mo annual (monthly: ${money(data.monthlyBillingCost)}/mo)`,
  ];
  if (data.annualSavings > 0) {
    lines.push(`Annual savings: ${money(data.annualSavings)}/yr`);
  }
  lines.push(`Shareable link: ${data.shareUrl}`);
  return lines.join("\n");
}

export function formatStackCsv(data: StackQuoteData): string {
  const header = [
    "Stack",
    "Tool",
    "Plan",
    "Monthly Minutes",
    "Billing",
    "Effective Monthly USD",
    "Annual Total USD",
    "Monthly Billing USD",
    "Annual Savings USD",
    "Share URL",
  ].map(escapeCsvCell);

  const rows = data.rows.map((r) =>
    [
      data.title,
      r.toolName,
      r.planName,
      r.minutes,
      r.billing,
      r.monthlyCost.toFixed(2),
      r.annualCost.toFixed(2),
      r.monthlyBillingCost.toFixed(2),
      r.annualSavings.toFixed(2),
      data.shareUrl,
    ].map(escapeCsvCell)
  );

  const totalRow = [
    data.title,
    "TOTAL",
    "-",
    data.minutes,
    data.billing,
    data.totalMonthly.toFixed(2),
    data.totalAnnual.toFixed(2),
    data.rows.reduce((s, r) => s + r.monthlyBillingCost, 0).toFixed(2),
    data.annualSavings.toFixed(2),
    data.shareUrl,
  ].map(escapeCsvCell);

  return [header, ...rows, totalRow].map((line) => line.join(",")).join("\n");
}

export function formatToolPlanCsv(data: ToolPlanQuoteData): string {
  const header = [
    "Tool",
    "Plan",
    "Monthly Minutes",
    "Annual Monthly USD",
    "Monthly Billing USD",
    "Annual Savings USD",
    "Share URL",
  ].map(escapeCsvCell);

  const row = [
    data.toolName,
    data.planName,
    data.minutes,
    data.monthlyCost.toFixed(2),
    data.monthlyBillingCost.toFixed(2),
    data.annualSavings.toFixed(2),
    data.shareUrl,
  ].map(escapeCsvCell);

  return [header, row].map((line) => line.join(",")).join("\n");
}

export function triggerCsvDownload(filename: string, csvContent: string): void {
  if (typeof window === "undefined") return;
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
