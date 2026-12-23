"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, X } from "lucide-react";
import AffiliateLink from "@/components/AffiliateLink";

interface StickyCompareCTAProps {
  pairSlug: string;
  toolAName: string;
  toolASlug: string;
  toolBName: string;
  toolBSlug: string;
  cheaperName: string;
  monthlyDiffLabel: string;
  hasSavings: boolean;
  directHrefA?: string;
  directHrefB?: string;
}

export default function StickyCompareCTA({
  pairSlug,
  toolAName,
  toolASlug,
  toolBName,
  toolBSlug,
  cheaperName,
  monthlyDiffLabel,
  hasSavings,
  directHrefA,
  directHrefB,
}: StickyCompareCTAProps) {
  const storageKey = `creatorcostai:dismiss-sticky:${pairSlug}`;
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(storageKey) === "1") {
        setDismissed(true);
        return;
      }
    } catch {
      // ignore storage access errors
    }

    const handleScroll = () => {
      setVisible(window.scrollY >= 350);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [storageKey]);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(storageKey, "1");
    } catch {
      // ignore storage access errors
    }
  };

  if (dismissed) return null;

  const isShown = visible;

  return (
    <aside
      data-sticky-compare-cta={pairSlug}
      aria-label={`Quick pricing links for ${toolAName} and ${toolBName}`}
      aria-hidden={!isShown}
      className={`fixed bottom-0 inset-x-0 z-40 px-3 pb-3 sm:px-6 sm:pb-4 transition-all duration-300 ease-out will-change-transform ${
        isShown
          ? "translate-y-0 opacity-100 pointer-events-auto"
          : "translate-y-full opacity-0 pointer-events-none"
      }`}
    >
      <div className="mx-auto max-w-5xl rounded-2xl border border-slate-700/90 bg-slate-950/95 backdrop-blur-md shadow-2xl shadow-black/50 px-3 py-2.5 sm:px-5 sm:py-3">
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          <div className="hidden md:flex flex-col min-w-0">
            <span className="text-sm font-semibold text-white truncate">
              {toolAName} vs {toolBName}
            </span>
            <span className="text-xs text-emerald-300 truncate">
              {hasSavings
                ? `Save ${monthlyDiffLabel}/mo with ${cheaperName} (60m/mo annual)`
                : `Same price at 60m/mo annual billing`}
            </span>
          </div>

          <div className="flex flex-1 md:flex-none items-center gap-2 min-w-0">
            <AffiliateLink
              slug={toolASlug}
              source={`sticky_compare_${pairSlug}`}
              directHref={directHrefA}
              tabIndex={isShown ? 0 : -1}
              className="flex-1 md:flex-none inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-950 transition whitespace-nowrap"
            >
              <span className="truncate">{toolAName}</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </AffiliateLink>
            <AffiliateLink
              slug={toolBSlug}
              source={`sticky_compare_${pairSlug}`}
              directHref={directHrefB}
              tabIndex={isShown ? 0 : -1}
              className="flex-1 md:flex-none inline-flex items-center justify-center gap-1 rounded-xl border border-slate-600 bg-slate-800 hover:bg-slate-700 px-3 py-2 text-xs sm:text-sm font-semibold text-white transition whitespace-nowrap"
            >
              <span className="truncate">{toolBName}</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </AffiliateLink>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            tabIndex={isShown ? 0 : -1}
            aria-label="Dismiss comparison bar"
            className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}
