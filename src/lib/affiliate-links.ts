export function getTrackedGoPath(slug: string, source = "site"): string {
  return `/api/go/${encodeURIComponent(slug)}?src=${encodeURIComponent(source)}`;
}

export function isValidHttpsHref(value: string | undefined): value is string {
  if (!value) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}
