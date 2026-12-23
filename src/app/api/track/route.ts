import { NextRequest, NextResponse } from "next/server";
import { getToolBySlug } from "@/lib/calculator";
import { recordAffiliateClick, sanitizeStatKey } from "@/lib/stats";
import { escapeTelegramHtml, sendTelegramMessage } from "@/lib/telegram";

export const dynamic = "force-dynamic";

const BOT_UA_RE = /bot|crawler|spider|slurp|mediapartners|facebookexternalhit|lighthouse|pingdom|uptime/i;

function applyNoStore(res: NextResponse): NextResponse {
  res.headers.set("Cache-Control", "no-store, max-age=0");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export async function POST(request: NextRequest) {
  let body: { slug?: unknown; source?: unknown } = {};
  try {
    const raw = await request.text();
    if (raw.length > 2048) {
      return applyNoStore(NextResponse.json({ ok: false, error: "payload_too_large" }, { status: 413 }));
    }
    body = JSON.parse(raw) as { slug?: unknown; source?: unknown };
  } catch {
    return applyNoStore(NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 }));
  }

  const slug = typeof body.slug === "string" ? body.slug.trim() : "";
  const tool = getToolBySlug(slug);
  if (!tool) {
    return applyNoStore(NextResponse.json({ ok: false, error: "unknown_tool" }, { status: 400 }));
  }

  const ua = request.headers.get("user-agent") || "";
  const isBot = BOT_UA_RE.test(ua);
  const source = sanitizeStatKey(
    typeof body.source === "string" ? body.source : "direct_nocloak",
    "other"
  );
  const country = sanitizeStatKey(
    request.headers.get("x-vercel-ip-country") || "unknown",
    "unknown"
  );

  if (isBot) {
    return applyNoStore(NextResponse.json({ ok: true, tracked: false, reason: "skipped_bot" }));
  }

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
