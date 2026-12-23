import Link from "next/link";
import { Info } from "lucide-react";

interface AffiliateDisclosureBannerProps {
  compact?: boolean;
}

export default function AffiliateDisclosureBanner({ compact = false }: AffiliateDisclosureBannerProps) {
  return (
    <div
      data-ftc-disclosure="true"
      role="note"
      aria-label="Affiliate disclosure"
      className={`rounded-xl border border-slate-700/80 bg-slate-900/85 text-slate-300 flex items-start gap-2.5 ${
        compact ? "px-3.5 py-2.5 text-xs" : "px-4 py-3 text-xs sm:text-sm"
      }`}
    >
      <Info className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
      <p className="leading-relaxed">
        <strong className="text-white">Disclosure:</strong> Some links on this page are affiliate
        links. If you purchase through them, we may earn a commission at no extra cost to you.
        Rankings and math are never influenced by commissions.{" "}
        <Link
          href="/affiliate-disclosure"
          className="text-sky-400 hover:text-sky-300 underline underline-offset-2 whitespace-nowrap"
        >
          Learn more
        </Link>
        .
      </p>
    </div>
  );
}
