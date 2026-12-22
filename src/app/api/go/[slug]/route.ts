import { NextRequest, NextResponse } from "next/server";
import { getToolBySlug } from "@/lib/calculator";
import { resolveAffiliateUrl } from "@/lib/affiliates";
import { recordAffiliateClick, sanitizeStatKey } from "@/lib/stats";
import { escapeTelegramHtml, sendTelegramMessage } from "@/lib/telegram";

export const dynamic = "force-dynamic";

const BOT_UA_RE = /bot|crawler|spider|slurp|mediapartners|facebookexternalhit|lighthouse|pingdom|uptime/i;

function applyRedirectHeaders(res: NextResponse, notifyStatus?: string): NextResponse {
  res.headers.set("Cache-Control", "no-store, max-age=0");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  if (notifyStatus) {
    res.headers.set("X-Telegram-Notify", notifyStatus);
  }
  return res;
}

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  const { slug } = await context.params;
  const tool = getToolBySlug(slug);

  if (!tool) {
    return applyRedirectHeaders(NextResponse.redirect(new URL("/", request.url), { status: 302 }));
  }

  const ua = request.headers.get("user-agent") || "";
  const isBot = BOT_UA_RE.test(ua);
  const source = sanitizeStatKey(request.nextUrl.searchParams.get("src") || "site", "other");
  const country = sanitizeStatKey(
    request.headers.get("x-vercel-ip-country") || "unknown",
    "unknown"
  );
  const destination = resolveAffiliateUrl(tool);

  let notifyStatus = "skipped_bot";

  if (!isBot) {
    const notifyEnabled =
      process.env.TELEGRAM_NOTIFY_EACH_CLICK?.trim().toLowerCase() !== "false";

    const tasks: Array<Promise<unknown>> = [
      recordAffiliateClick({ slug: tool.slug, source, country }).catch(() => undefined),
    ];

    if (notifyEnabled) {
      tasks.push(
        sendTelegramMessage(
          `🖱️ <b>Click Affiliate mới</b>\n• Công cụ: <b>${escapeTelegramHtml(tool.name)}</b>\n• Nguồn trang: <code>${escapeTelegramHtml(source)}</code>\n• Quốc gia: <code>${escapeTelegramHtml(country)}</code>`,
          2500
        ).then((res) => {
          notifyStatus = res.sent ? "sent" : res.reason === "not_configured" ? "not_configured" : "error";
        })
      );
    } else {
      notifyStatus = "disabled";
    }

    await Promise.allSettled(tasks);
  }

  return applyRedirectHeaders(NextResponse.redirect(destination, { status: 302 }), notifyStatus);
}
