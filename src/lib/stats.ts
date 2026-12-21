export interface ClickEvent {
  slug: string;
  source: string;
  country?: string;
}

export interface DailyStats {
  date: string;
  totalClicks: number;
  byTool: Record<string, number>;
  bySource: Record<string, number>;
  byCountry: Record<string, number>;
  storage: "upstash" | "memory";
}

interface MemoryBucket {
  total: number;
  byTool: Record<string, number>;
  bySource: Record<string, number>;
  byCountry: Record<string, number>;
}

interface MemoryStore {
  byDate: Map<string, MemoryBucket>;
}

const MAX_MEMORY_DAYS = 30;
const SAFE_KEY_RE = /^[a-z0-9_-]{1,40}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const globalForStats = globalThis as unknown as { __creatorCostStats?: MemoryStore };
const memoryStore: MemoryStore = globalForStats.__creatorCostStats ?? { byDate: new Map() };
if (!globalForStats.__creatorCostStats) {
  globalForStats.__creatorCostStats = memoryStore;
}

export function sanitizeStatKey(raw: string | undefined, fallback = "other"): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  return SAFE_KEY_RE.test(trimmed) ? trimmed.toLowerCase() : fallback;
}

export function getTodayKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function getYesterdayKey(date = new Date()): string {
  const d = new Date(date.getTime());
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

function getUpstashConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  return { url, token };
}

async function upstashPipeline(commands: Array<Array<string | number>>): Promise<unknown[] | null> {
  const cfg = getUpstashConfig();
  if (!cfg) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetch(`${cfg.url}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(commands),
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ result?: unknown; error?: string }>;
    if (data.some((d) => d.error)) return null;
    return data.map((d) => d.result);
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function recordAffiliateClick(event: ClickEvent): Promise<void> {
  const dateKey = getTodayKey();
  const safeSlug = sanitizeStatKey(event.slug, "unknown");
  const safeSource = sanitizeStatKey(event.source, "other");
  const safeCountry = sanitizeStatKey(event.country, "unknown");

  const cfg = getUpstashConfig();
  if (cfg) {
    const ttlSeconds = 60 * 60 * 24 * 90;
    await upstashPipeline([
      ["INCR", `cc:clicks:${dateKey}:total`],
      ["EXPIRE", `cc:clicks:${dateKey}:total`, ttlSeconds],
      ["HINCRBY", `cc:clicks:${dateKey}:tools`, safeSlug, 1],
      ["EXPIRE", `cc:clicks:${dateKey}:tools`, ttlSeconds],
      ["HINCRBY", `cc:clicks:${dateKey}:sources`, safeSource, 1],
      ["EXPIRE", `cc:clicks:${dateKey}:sources`, ttlSeconds],
      ["HINCRBY", `cc:clicks:${dateKey}:countries`, safeCountry, 1],
      ["EXPIRE", `cc:clicks:${dateKey}:countries`, ttlSeconds],
    ]);
    return;
  }

  // Prune old in-memory days
  if (memoryStore.byDate.size > MAX_MEMORY_DAYS) {
    const oldestKey = memoryStore.byDate.keys().next().value;
    if (oldestKey) memoryStore.byDate.delete(oldestKey);
  }

  const bucket = memoryStore.byDate.get(dateKey) ?? {
    total: 0,
    byTool: {},
    bySource: {},
    byCountry: {},
  };
  bucket.total += 1;
  bucket.byTool[safeSlug] = (bucket.byTool[safeSlug] ?? 0) + 1;
  bucket.bySource[safeSource] = (bucket.bySource[safeSource] ?? 0) + 1;
  bucket.byCountry[safeCountry] = (bucket.byCountry[safeCountry] ?? 0) + 1;
  memoryStore.byDate.set(dateKey, bucket);
}

function hashArrayToRecord(value: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!Array.isArray(value)) return out;
  for (let i = 0; i < value.length - 1; i += 2) {
    const key = String(value[i]);
    const num = Number(value[i + 1] ?? 0);
    if (Number.isFinite(num)) out[key] = num;
  }
  return out;
}

export async function getDailyStats(dateStr?: string): Promise<DailyStats> {
  const safeDate = dateStr && DATE_RE.test(dateStr) ? dateStr : getTodayKey();
  const cfg = getUpstashConfig();
  if (cfg) {
    const results = await upstashPipeline([
      ["GET", `cc:clicks:${safeDate}:total`],
      ["HGETALL", `cc:clicks:${safeDate}:tools`],
      ["HGETALL", `cc:clicks:${safeDate}:sources`],
      ["HGETALL", `cc:clicks:${safeDate}:countries`],
    ]);
    if (results) {
      return {
        date: safeDate,
        totalClicks: Number(results[0] ?? 0) || 0,
        byTool: hashArrayToRecord(results[1]),
        bySource: hashArrayToRecord(results[2]),
        byCountry: hashArrayToRecord(results[3]),
        storage: "upstash",
      };
    }
  }

  const bucket = memoryStore.byDate.get(safeDate);
  return {
    date: safeDate,
    totalClicks: bucket?.total ?? 0,
    byTool: { ...(bucket?.byTool ?? {}) },
    bySource: { ...(bucket?.bySource ?? {}) },
    byCountry: { ...(bucket?.byCountry ?? {}) },
    storage: "memory",
  };
}
