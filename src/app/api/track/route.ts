import { NextRequest, NextResponse } from "next/server";
import { getToolBySlug } from "@/lib/calculator";
import { recordAffiliateClick, sanitizeStatKey } from "@/lib/stats";
import { escapeTelegramHtml, sendTelegramMessage } from "@/lib/telegram";

export const dynamic = "force-dynamic";

const BOT_UA_RE = /bot|crawler|spider|slurp|mediapartners|facebookexternalhit|lighthouse|pingdom|uptime/i;
const MAX_BODY_BYTES = 2048;
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 30;

const globalForRate = globalThis as unknown as {
  __ccTrackRate?: Map<string, { count: number; resetAt: number }>;
};
const rateMap = globalForRate.__ccTrackRate ?? new Map<string, { count: number; resetAt: number }>();
if (!globalForRate.__ccTrackRate) {
  globalForRate.__ccTrackRate = rateMap;
}

function isRateLimited(ipKey: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(ipKey);
  if (!entry || now >= entry.resetAt) {
    if (rateMap.size > 500) {
      for (const [k, v] of rateMap.entries()) {
        if (now >= v.resetAt) rateMap.delete(k);
      }
    }
    rateMap.set(ipKey, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  if (entry.count >= RATE_LIMIT_MAX) return true;
  entry.count += 1;
  return false;
}

function applyNoStore(res: NextResponse): NextResponse {
  res.headers.set("Cache-Control", "no-store, max-age=0");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export async function POST(request: NextRequest) {
  // Optional same-origin check when browser sends Origin header
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== request.nextUrl.host) {
        return applyNoStore(NextResponse.json({ ok: false, error: "forbidden_origin" }, { status: 403 }));
      }
    } catch {
      return applyNoStore(NextResponse.json({ ok: false, error: "invalid_origin" }, { status: 403 }));
    }
  }

  const contentLength = Number(request.headers.get("content-length") || "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return applyNoStore(NextResponse.json({ ok: false, error: "payload_too_large" }, { status: 413 }));
  }

  let parsed: unknown;
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) {
      return applyNoStore(NextResponse.json({ ok: false, error: "payload_too_large" }, { status: 413 }));
    }
    parsed = JSON.parse(raw);
  } catch {
    return applyNoStore(NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 }));
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return applyNoStore(NextResponse.json({ ok: false, error: "invalid_payload" }, { status: 400 }));
  }

  const body = parsed as { slug?: unknown; source?: unknown };
  const slug = typeof body.slug === "string" ? body.slug.trim() : "";
  const tool = getToolBySlug(slug);
  if (!tool) {
    return applyNoStore(NextResponse.json({ ok: false, error: "unknown_tool" }, { status: 400 }));
  }

  const ua = request.headers.get("user-agent") || "";
  const isBot = BOT_UA_RE.test(ua);
  if (isBot) {
    return applyNoStore(NextResponse.json({ ok: true, tracked: false, reason: "skipped_bot" }));
  }

  const ipKey = (request.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim().slice(0, 64);
  if (isRateLimited(ipKey)) {
    return applyNoStore(NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 }));
  }

  const source = sanitizeStatKey(
    typeof body.source === "string" ? body.source : "direct_nocloak",
    "other"
  );
  const country = sanitizeStatKey(
    request.headers.get("x-vercel-ip-country") || "unknown",
    "unknown"
  );

  const notifyEnabled =
    process.env.TELEGRAM_NOTIFY_EACH_CLICK?.trim().toLowerCase() !== "false";

  const tasks: Array<Promise<unknown>> = [
    recordAffiliateClick({ slug: tool.slug, source, country }).catch(() => undefined),
  ];

  if (notifyEnabled) {
    tasks.push(
      sendTelegramMessage(
        `🖱️ <b>Click Affiliate (Direct / No-Cloak)</b>\n• Công cụ: <b>${escapeTelegramHtml(tool.name)}</b>\n• Nguồn trang: <code>${escapeTelegramHtml(source)}</code>\n• Quốc gia: <code>${escapeTelegramHtml(country)}</code>`,
        2000
      ).catch(() => undefined)
    );
  }

  await Promise.allSettled(tasks);
  return applyNoStore(NextResponse.json({ ok: true, tracked: true }));
}
