"use client";

import type { ReactNode } from "react";
import { getTrackedGoPath, isValidHttpsHref } from "@/lib/affiliate-links";

interface AffiliateLinkProps {
  slug: string;
  source: string;
  directHref?: string;
  className?: string;
  tabIndex?: number;
  ariaLabel?: string;
  children: ReactNode;
}

export default function AffiliateLink({
  slug,
  source,
  directHref,
  className,
  tabIndex,
  ariaLabel,
  children,
}: AffiliateLinkProps) {
  const isDirectNoCloak = isValidHttpsHref(directHref);
  const href = isDirectNoCloak ? directHref.trim() : getTrackedGoPath(slug, source);
  const rel = isDirectNoCloak
    ? "sponsored noopener noreferrer"
    : "nofollow sponsored noopener noreferrer";

  const handleDirectClick = () => {
    if (!isDirectNoCloak) return;
    const payload = JSON.stringify({ slug, source });
    try {
      if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
        const blob = new Blob([payload], { type: "application/json" });
        const queued = navigator.sendBeacon("/api/track", blob);
        if (queued) return;
      }
      void fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      });
    } catch {
      // Never block outbound vendor navigation on analytics failure
    }
  };

  return (
    <a
      href={href}
      target="_blank"
      rel={rel}
      tabIndex={tabIndex}
      aria-label={ariaLabel}
      data-affiliate-mode={isDirectNoCloak ? "direct-nocloak" : "redirect"}
      onClick={isDirectNoCloak ? handleDirectClick : undefined}
      className={className}
    >
      {children}
    </a>
  );
}
