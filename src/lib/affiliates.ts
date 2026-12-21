import type { Tool } from "./types";

function isSafeHttpsUrl(value: string | undefined): value is string {
  if (!value) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function hasLiveAffiliateUrl(tool: Tool): boolean {
  return isSafeHttpsUrl(process.env[tool.affiliateEnvKey]);
}

export function resolveAffiliateUrl(tool: Tool): string {
  const envUrl = process.env[tool.affiliateEnvKey];
  if (isSafeHttpsUrl(envUrl)) {
    return envUrl.trim();
  }
  if (isSafeHttpsUrl(tool.pricingUrl)) {
    const url = new URL(tool.pricingUrl);
    url.searchParams.set("ref", "creatorcostai");
    return url.toString();
  }
  return "https://creatorcostai.com";
}

export function getTrackedGoPath(slug: string, source = "site"): string {
  return `/api/go/${encodeURIComponent(slug)}?src=${encodeURIComponent(source)}`;
}
