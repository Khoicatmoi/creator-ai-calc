export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://creatorcostai.com";
  return raw.replace(/\/+$/, "");
}

export const SITE_NAME = "CreatorCostAI";
export const SITE_DESCRIPTION =
  "Compare real monthly pricing, credit-to-minute conversions, and annual savings across 9 leading AI voice, avatar, clipping, and podcast tools.";
