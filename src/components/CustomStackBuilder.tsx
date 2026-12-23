"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Layers, Sparkles } from "lucide-react";
import { calculateToolCost, formatUSD, getAllTools } from "@/lib/calculator";
import AffiliateLink from "@/components/AffiliateLink";
import type { BillingCycle } from "@/lib/types";

const PRESET_STACKS = [
  {
    id: "faceless-yt",
    name: "Faceless YouTube Stack",
    description: "Weekly script narration paired with prompt-to-video B-roll assembly.",
    minutes: 60,
    voice: "elevenlabs",
    avatar: "invideo-ai",
    editing: "",
    requireVoiceCloning: false,
  },
  {
    id: "ugc-studio",
    name: "AI UGC Ad Studio",
    description: "Talking-head avatar ads paired with studio-grade instant voice cloning.",
    minutes: 30,
    voice: "elevenlabs",
    avatar: "heygen",
    editing: "",
    requireVoiceCloning: true,
  },
  {
    id: "podcast-shorts",
    name: "Podcast-to-Shorts Machine",
    description: "Record remote 4K interviews and auto-clip viral vertical shorts.",
    minutes: 240,
    voice: "",
    avatar: "",
    editing: "riverside",
    clipping: "opusclip",
    requireVoiceCloning: false,
  },
];

interface CustomStackBuilderProps {
  directAffiliateUrls?: Record<string, string>;
}

export default function CustomStackBuilder({ directAffiliateUrls }: CustomStackBuilderProps) {
  const tools = useMemo(() => getAllTools(), []);
  const voiceTools = useMemo(() => tools.filter((t) => t.category === "voice"), [tools]);
  const videoTools = useMemo(() => tools.filter((t) => t.category === "avatar"), [tools]);
  const clipEditTools = useMemo(
    () => tools.filter((t) => t.category === "clipping" || t.category === "editing"),
    [tools]
  );

  const [minutes, setMinutes] = useState<number>(60);
  const [billing, setBilling] = useState<BillingCycle>("annual");
  const [voiceSlug, setVoiceSlug] = useState<string>("elevenlabs");
  const [videoSlug, setVideoSlug] = useState<string>("heygen");
  const [clipEditSlug, setClipEditSlug] = useState<string>("opusclip");

  const selectedItems = useMemo(() => {
    const slugs = [voiceSlug, videoSlug, clipEditSlug].filter(Boolean);
    return slugs
      .map((slug) => tools.find((t) => t.slug === slug))
      .filter((t): t is NonNullable<typeof t> => Boolean(t))
      .map((tool) =>
        calculateToolCost(tool, {
          monthlyMinutes: minutes,
          billing,
          requireCommercial: true,
        })
      );
  }, [voiceSlug, videoSlug, clipEditSlug, tools, minutes, billing]);

  const totalMonthly = selectedItems.reduce((s, i) => s + i.monthlyCost, 0);
  const totalSavings = selectedItems.reduce((s, i) => s + i.annualSavings, 0);

  const presetCards = useMemo(
    () =>
      PRESET_STACKS.map((stack) => {
        const stackSlugs = [stack.voice, stack.avatar, stack.editing, stack.clipping].filter(
          Boolean
        ) as string[];
        const items = stackSlugs
          .map((slug) => tools.find((t) => t.slug === slug))
          .filter((t): t is NonNullable<typeof t> => Boolean(t))
          .map((tool) =>
            calculateToolCost(tool, {
              monthlyMinutes: stack.minutes,
              billing,
              requireCommercial: true,
              requireVoiceCloning: stack.requireVoiceCloning && tool.category === "voice",
            })
          );
        return {
          ...stack,
          items,
          totalMonthly: items.reduce((s, i) => s + i.monthlyCost, 0),
          totalSavings: items.reduce((s, i) => s + i.annualSavings, 0),
        };
      }),
    [tools, billing]
  );

  return (
    <section id="stacks" className="space-y-8 pt-6">
      <div>
        <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-1.5">
          <Layers className="h-4 w-4" aria-hidden="true" />
          Multi-Tool Workflow Budget
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Custom Creator Stack Builder
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Combine Voice + Video/Avatar + Clipping/Editing tools to price your full monthly stack.
        </p>
      </div>

      {/* Interactive Custom Stack Picker */}
      <div className="rounded-2xl border border-emerald-500/30 bg-slate-900/75 p-5 sm:p-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="stack-voice" className="block text-xs font-medium text-slate-300 mb-1.5">
                  1. AI Voice Tool
                </label>
                <select
                  id="stack-voice"
                  value={voiceSlug}
                  onChange={(e) => setVoiceSlug(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="">None (skip)</option>
                  {voiceTools.map((t) => (
                    <option key={t.slug} value={t.slug}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="stack-video" className="block text-xs font-medium text-slate-300 mb-1.5">
                  2. Avatar / Video AI
                </label>
                <select
                  id="stack-video"
                  value={videoSlug}
                  onChange={(e) => setVideoSlug(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="">None (skip)</option>
                  {videoTools.map((t) => (
                    <option key={t.slug} value={t.slug}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="stack-clip" className="block text-xs font-medium text-slate-300 mb-1.5">
                  3. Clipping / Editing
                </label>
                <select
                  id="stack-clip"
                  value={clipEditSlug}
                  onChange={(e) => setClipEditSlug(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="">None (skip)</option>
                  {clipEditTools.map((t) => (
                    <option key={t.slug} value={t.slug}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-2">
              <div className="flex-1">
                <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5">
                  <label htmlFor="stack-minutes">Monthly volume per tool</label>
                  <span className="font-semibold text-white tabular-nums">{minutes} mins/mo</span>
                </div>
                <input
                  id="stack-minutes"
                  type="range"
                  min={15}
                  max={360}
                  step={15}
                  value={minutes}
                  onChange={(e) => setMinutes(Number(e.target.value))}
                  className="w-full cc-slider cursor-pointer"
                />
              </div>

              <div className="inline-flex rounded-lg border border-slate-700 bg-slate-950 p-1 text-xs self-start">
                <button
                  type="button"
                  aria-pressed={billing === "annual"}
                  onClick={() => setBilling("annual")}
                  className={`px-3 py-1.5 rounded-md font-medium cursor-pointer ${
                    billing === "annual"
                      ? "bg-emerald-500 text-slate-950"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  Annual
                </button>
                <button
                  type="button"
                  aria-pressed={billing === "monthly"}
                  onClick={() => setBilling("monthly")}
                  className={`px-3 py-1.5 rounded-md font-medium cursor-pointer ${
                    billing === "monthly"
                      ? "bg-emerald-500 text-slate-950"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  Monthly
                </button>
              </div>
            </div>
          </div>

          {/* Combined Summary Box */}
          <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-slate-950/80 p-5 flex flex-col justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Combined Stack Total
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-3xl font-bold text-emerald-400 tabular-nums">
                  {formatUSD(totalMonthly)}
                </span>
                <span className="text-sm text-slate-400">/mo</span>
              </div>
              {totalSavings > 0 && (
                <div className="mt-1 text-xs text-slate-300 tabular-nums">
                  {billing === "annual" ? "Saves" : "Save up to"}{" "}
                  <strong className="text-emerald-400">{formatUSD(totalSavings)}/yr</strong> on
                  annual plans
                </div>
              )}

              <div className="mt-4 pt-4 border-t border-slate-800 space-y-2.5 text-xs">
                {selectedItems.length === 0 ? (
                  <p className="text-slate-400">Select at least one tool to build your stack.</p>
                ) : (
                  selectedItems.map((item) => (
                    <div key={item.tool.slug} className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <AffiliateLink
                          slug={item.tool.slug}
                          source="custom_stack"
                          directHref={directAffiliateUrls?.[item.tool.slug]}
                          className="font-semibold text-white hover:text-emerald-400 inline-flex items-center gap-1"
                        >
                          {item.tool.name}
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </AffiliateLink>
                        <span className="block text-[11px] text-slate-400 truncate">
                          {item.recommendedTier.name}
                          {item.packsNeeded > 1 ? ` ×${item.packsNeeded}` : ""}
                        </span>
                      </div>
                      <span className="font-semibold text-slate-200 tabular-nums shrink-0">
                        {formatUSD(item.monthlyCost)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Popular Preset Stacks */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {presetCards.map((stack) => (
          <div
            key={stack.id}
            className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-2">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {stack.minutes} mins / mo preset
              </div>
              <h3 className="text-lg font-bold text-white">{stack.name}</h3>
              <p className="text-sm text-slate-400 mt-1 mb-5">{stack.description}</p>

              <div className="space-y-2.5 text-sm border-t border-slate-800 pt-4">
                {stack.items.map((item) => (
                  <div key={item.tool.slug} className="flex items-center justify-between gap-2">
                    <div>
                      <Link
                        href={`/tools/${item.tool.slug}`}
                        className="font-medium text-slate-200 hover:text-emerald-400 transition"
                      >
                        {item.tool.name}
                      </Link>
                      <span className="text-xs text-slate-400 ml-1.5">
                        ({item.recommendedTier.name}
                        {item.packsNeeded > 1 ? ` ×${item.packsNeeded}` : ""})
                      </span>
                    </div>
                    <AffiliateLink
                      slug={item.tool.slug}
                      source={`preset_${stack.id}`}
                      directHref={directAffiliateUrls?.[item.tool.slug]}
                      className="font-semibold text-white hover:text-emerald-400 inline-flex items-center gap-0.5 tabular-nums"
                    >
                      {formatUSD(item.monthlyCost)}
                      <ArrowUpRight className="h-3 w-3 text-slate-400" aria-hidden="true" />
                    </AffiliateLink>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-800 flex items-end justify-between">
              <div>
                <div className="text-xs text-slate-400">Combined Cost</div>
                <div className="text-2xl font-bold text-emerald-400 tabular-nums">
                  {formatUSD(stack.totalMonthly)}
                  <span className="text-xs font-normal text-slate-400">/mo</span>
                </div>
              </div>
              {stack.totalSavings > 0 && (
                <span className="text-xs text-slate-200 bg-slate-800 px-2.5 py-1 rounded-full tabular-nums">
                  Save {formatUSD(stack.totalSavings)}/yr
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
