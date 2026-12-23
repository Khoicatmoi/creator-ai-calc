import { CheckCircle2, Lock, XCircle, Send, Activity } from "lucide-react";
import { getAllComparisonPairs, getAllTools, getDatasetMeta } from "@/lib/calculator";
import { getAllStacks } from "@/lib/stacks";
import { hasLiveAffiliateUrl } from "@/lib/affiliates";
import { getDailyStats } from "@/lib/stats";
import { escapeTelegramHtml, sendTelegramMessage } from "@/lib/telegram";

export const dynamic = "force-dynamic";

interface StatusPageProps {
  searchParams: Promise<{ key?: string; sent?: string }>;
}

async function sendTestReportAction(formData: FormData) {
  "use server";
  const providedKey = String(formData.get("key") || "");
  const adminSecret = process.env.ADMIN_SECRET?.trim();
  if (adminSecret && providedKey !== adminSecret) return;

  const stats = await getDailyStats();
  const meta = getDatasetMeta();
  const text = [
    `🧪 <b>Báo cáo thử CreatorCostAI (${escapeTelegramHtml(stats.date)})</b>`,
    `• Tổng lượt bấm Affiliate hôm nay: <b>${stats.totalClicks}</b>`,
    `• Kho lưu trữ thống kê: <code>${stats.storage}</code>`,
    `• Dữ liệu giá cập nhật lần cuối: <code>${escapeTelegramHtml(meta.lastUpdated)}</code> (${meta.toolCount} công cụ)`,
  ].join("\n");
  await sendTelegramMessage(text);
}

export default async function AdminStatusPage({ searchParams }: StatusPageProps) {
  const { key } = await searchParams;
  const adminSecret = process.env.ADMIN_SECRET?.trim();

  if (adminSecret && key !== adminSecret) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center space-y-4">
        <Lock className="h-10 w-10 text-amber-400 mx-auto" aria-hidden="true" />
        <h1 className="text-2xl font-bold text-white">Operations Dashboard Locked</h1>
        <p className="text-sm text-slate-400">
          Set <code className="text-slate-200">?key=&lt;ADMIN_SECRET&gt;</code> in the URL to
          view live system readiness and click analytics.
        </p>
      </div>
    );
  }

  const tools = getAllTools();
  const pairs = getAllComparisonPairs();
  const stacks = getAllStacks();
  const meta = getDatasetMeta();
  const stats = await getDailyStats();
  const sitemapCount = 10 + stacks.length + tools.length * 2 + pairs.length;
  const toolNameMap = new Map(tools.map((t) => [t.slug, t.name]));
  const topSources = Object.entries(stats.bySource).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const topTools = Object.entries(stats.byTool).sort((a, b) => b[1] - a[1]).slice(0, 10);

  const checks = [
    {
      label: "Telegram Bot Token & Chat ID",
      ready: Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim() && process.env.TELEGRAM_CHAT_ID?.trim()),
      hint: "Required for daily 08:00 AM VN Telegram reports.",
    },
    {
      label: "CRON_SECRET configured",
      ready: Boolean(process.env.CRON_SECRET?.trim()),
      hint: "Protects /api/cron/daily-report (required in production).",
    },
    {
      label: "Gemini API Key (Weekly Price Check)",
      ready: Boolean(process.env.GEMINI_API_KEY?.trim()),
      hint: "Enables automated weekly pricing verification in GitHub Actions.",
    },
    {
      label: "Upstash Redis Persistent Analytics",
      ready: Boolean(
        process.env.UPSTASH_REDIS_REST_URL?.trim() &&
          process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
      ),
      hint: `Currently using: ${stats.storage}. Add Upstash free tier for cross-deploy click history.`,
    },
  ];

  const liveAffCount = tools.filter((t) => hasLiveAffiliateUrl(t)).length;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-2">
            <Activity className="h-4 w-4" aria-hidden="true" />
            Owner Operations Console
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">System Status &amp; Monetization</h1>
          <p className="text-sm text-slate-400 mt-1">
            Live readiness checklist, affiliate link coverage, and today&apos;s click metrics.
          </p>
        </div>
        <form action={sendTestReportAction}>
          <input type="hidden" name="key" value={key || ""} />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/50 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500 hover:text-slate-950 transition cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            Send Test Report to Telegram
          </button>
        </form>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="text-xs text-slate-400">Sitemap Pages</div>
          <div className="text-3xl font-bold text-white tabular-nums mt-1">
            {sitemapCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {tools.length} tools • {pairs.length} comparisons • {stacks.length} stacks
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="text-xs text-slate-400">Live Affiliate Links</div>
          <div className="text-3xl font-bold text-emerald-400 tabular-nums mt-1">
            {liveAffCount}/{tools.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Fallback: official pricing URLs</div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="text-xs text-slate-400">Today&apos;s Tracked Clicks</div>
          <div className="text-3xl font-bold text-white tabular-nums mt-1">
            {stats.totalClicks}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {stats.date} ({stats.storage})
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="text-xs text-slate-400">Pricing Dataset Date</div>
          <div className="text-2xl font-bold text-white tabular-nums mt-2">{meta.lastUpdated}</div>
          <div className="text-[11px] text-slate-400 mt-1">Auto-checked Mondays</div>
        </div>
      </div>

      {/* Integration Readiness */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/65 p-6 space-y-4">
        <h2 className="text-lg font-bold text-white">Automation Integrations</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {checks.map((c) => (
            <div
              key={c.label}
              className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 flex items-start gap-3"
            >
              {c.ready ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <XCircle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div>
                <div className="text-sm font-semibold text-white">{c.label}</div>
                <div className="text-xs text-slate-400 mt-0.5">{c.hint}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Conversion Analytics by Source & Tool */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/65 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800">
            <h2 className="text-base font-bold text-white">Top Converting Sources (Today)</h2>
            <p className="text-xs text-slate-400 mt-0.5">Clicks grouped by sanitized <code>src</code> parameter.</p>
          </div>
          {topSources.length === 0 ? (
            <div className="px-6 py-8 text-xs text-slate-400">
              No outbound clicks recorded for {stats.date} yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-950/70 text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th scope="col" className="px-6 py-2.5 font-medium">Source</th>
                    <th scope="col" className="px-4 py-2.5 font-medium text-right">Clicks</th>
                    <th scope="col" className="px-6 py-2.5 font-medium text-right">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {topSources.map(([src, count]) => (
                    <tr key={src}>
                      <td className="px-6 py-2.5 font-mono text-xs text-slate-200">{src}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-white tabular-nums">{count}</td>
                      <td className="px-6 py-2.5 text-right text-emerald-400 tabular-nums">
                        {stats.totalClicks > 0 ? `${Math.round((count / stats.totalClicks) * 100)}%` : "0%"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/65 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800">
            <h2 className="text-base font-bold text-white">Top Clicked Tools (Today)</h2>
            <p className="text-xs text-slate-400 mt-0.5">Clicks grouped by tool slug across all pages.</p>
          </div>
          {topTools.length === 0 ? (
            <div className="px-6 py-8 text-xs text-slate-400">
              No outbound clicks recorded for {stats.date} yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-950/70 text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th scope="col" className="px-6 py-2.5 font-medium">Tool</th>
                    <th scope="col" className="px-4 py-2.5 font-medium text-right">Clicks</th>
                    <th scope="col" className="px-6 py-2.5 font-medium text-right">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {topTools.map(([slug, count]) => (
                    <tr key={slug}>
                      <td className="px-6 py-2.5 font-semibold text-white">{toolNameMap.get(slug) ?? slug}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-white tabular-nums">{count}</td>
                      <td className="px-6 py-2.5 text-right text-emerald-400 tabular-nums">
                        {stats.totalClicks > 0 ? `${Math.round((count / stats.totalClicks) * 100)}%` : "0%"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Affiliate Link Status Table */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/65 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800">
          <h2 className="text-lg font-bold text-white">Affiliate Link Coverage (9 Programs)</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Affiliate signup and configuration status</caption>
            <thead className="bg-slate-950/70 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th scope="col" className="px-6 py-3 font-medium">Tool</th>
                <th scope="col" className="px-4 py-3 font-medium">Env Var</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="px-4 py-3 font-medium">Commission</th>
                <th scope="col" className="px-4 py-3 font-medium text-right">Clicks Today</th>
                <th scope="col" className="px-6 py-3 font-medium text-right">Signup</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {tools.map((tool) => {
                const live = hasLiveAffiliateUrl(tool);
                return (
                  <tr key={tool.slug}>
                    <td className="px-6 py-3 font-semibold text-white">{tool.name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-300">
                      {tool.affiliateEnvKey}
                    </td>
                    <td className="px-4 py-3">
                      {live && tool.noCloak ? (
                        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 whitespace-nowrap">
                          Live (No-Cloak Direct)
                        </span>
                      ) : live ? (
                        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 whitespace-nowrap">
                          Live Affiliate
                        </span>
                      ) : tool.noCloak ? (
                        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 whitespace-nowrap">
                          Fallback (No-Cloak Ready)
                        </span>
                      ) : (
                        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 whitespace-nowrap">
                          Fallback URL
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300">
                      {tool.affiliateCommissionSummary}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-white tabular-nums">
                      {stats.byTool[tool.slug] ?? 0}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <a
                        href={tool.affiliateSignupUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-sky-400 hover:text-sky-300"
                      >
                        Apply ↗
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
