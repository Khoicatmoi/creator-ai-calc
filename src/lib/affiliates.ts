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

export interface ToolLinkConfig {
  mode: "direct-nocloak" | "redirect";
  href: string;
  rel: string;
}

export function getToolLinkConfig(tool: Tool, source = "site"): ToolLinkConfig {
  const envUrl = process.env[tool.affiliateEnvKey];
  if (tool.noCloak && isSafeHttpsUrl(envUrl)) {
    return {
      mode: "direct-nocloak",
      href: envUrl.trim(),
      rel: "sponsored noopener noreferrer",
    };
  }
  return {
    mode: "redirect",
    href: getTrackedGoPath(tool.slug, source),
    rel: "nofollow sponsored noopener noreferrer",
  };
}

export function getClientDirectAffiliateMap(tools: Tool[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const tool of tools) {
    if (!tool.noCloak) continue;
    const envUrl = process.env[tool.affiliateEnvKey];
    if (isSafeHttpsUrl(envUrl)) {
      map[tool.slug] = envUrl.trim();
    }
  }
  return map;
}
