import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDatasetMeta } from "@/lib/calculator";
import { getDailyStats, getYesterdayKey } from "@/lib/stats";
import { escapeTelegramHtml, sendTelegramMessage } from "@/lib/telegram";

export const dynamic = "force-dynamic";

function secretsMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const isProd = process.env.NODE_ENV === "production" && process.env.VERCEL === "1";

  if (cronSecret) {
    const authHeader = request.headers.get("authorization") || "";
    const expected = `Bearer ${cronSecret}`;
    if (!secretsMatch(authHeader, expected)) {
      return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
    }
  } else if (isProd) {
    // Fail closed in deployed production environments
    return NextResponse.json({ ok: false, error: "cron_secret_missing" }, { status: 500 });
  }

  const windowParam = request.nextUrl.searchParams.get("window");
  const targetDate = windowParam === "yesterday" ? getYesterdayKey() : undefined;
  const stats = await getDailyStats(targetDate);
  const meta = getDatasetMeta();

  const topTools = Object.entries(stats.byTool)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => `  - ${escapeTelegramHtml(name)}: ${count} click`)
    .join("\n");

  const lines = [
    `📊 <b>Báo cáo CreatorCostAI (${escapeTelegramHtml(stats.date)})</b>`,
    `• Tổng lượt bấm link Affiliate: <b>${stats.totalClicks}</b>`,
    `• Kho lưu trữ thống kê: <code>${stats.storage}</code>`,
    `• Dữ liệu giá cập nhật lần cuối: <code>${escapeTelegramHtml(meta.lastUpdated)}</code> (${meta.toolCount} công cụ)`,
  ];

  if (topTools) {
    lines.push("", "<b>Top công cụ được bấm:</b>", topTools);
  } else {
    lines.push("", "<i>Chưa có click nào được ghi nhận trong kỳ báo cáo.</i>");
  }

  const isDryRun = request.nextUrl.searchParams.get("dryRun") === "1";
  const tgResult = isDryRun
    ? { sent: false, reason: "dry_run" as const }
    : await sendTelegramMessage(lines.join("\n"));

  return NextResponse.json({
    ok: true,
    reportSent: tgResult.sent,
    telegramStatus: tgResult.reason ?? "sent",
    stats,
    datasetLastUpdated: meta.lastUpdated,
  });
}
