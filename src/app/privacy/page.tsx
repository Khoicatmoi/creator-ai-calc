import type { Metadata } from "next";
import Link from "next/link";
import { Lock } from "lucide-react";
import { getDatasetMeta } from "@/lib/calculator";
import { getSiteUrl, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy — Minimal Data & Anonymous Click Metrics",
  description:
    "How CreatorCostAI handles anonymous outbound click counts, browser session storage, and third-party vendor links without requiring user accounts.",
  alternates: { canonical: "/privacy" },
  openGraph: {
    title: `Privacy Policy | ${SITE_NAME}`,
    description:
      "CreatorCostAI requires no signup and collects only minimal anonymous aggregate click counts.",
  },
  twitter: {
    title: `Privacy Policy | ${SITE_NAME}`,
    description:
      "Minimal data practices: no accounts, no personal profiles, aggregate click counts only.",
  },
};

export default function PrivacyPage() {
  const siteUrl = getSiteUrl();
  const meta = getDatasetMeta();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Privacy Policy", item: `${siteUrl}/privacy` },
        ],
      },
      {
        "@type": "WebPage",
        name: `Privacy Policy — ${SITE_NAME}`,
        url: `${siteUrl}/privacy`,
        dateModified: meta.lastUpdated,
      },
    ],
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-medium text-slate-300">
          <Lock className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
          Last reviewed {meta.lastUpdated}
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
          Privacy Policy
        </h1>
        <p className="text-slate-300 leading-relaxed">
          {SITE_NAME} is designed to work with minimal data collection. You do not need to create
          an account, submit an email address, or enter payment details to use any calculator on
          this site.
        </p>
      </header>

      <div className="space-y-6 text-sm text-slate-300 leading-relaxed">
        <section className="rounded-2xl border border-slate-800 bg-slate-900/65 p-6 space-y-3">
          <h2 className="text-lg font-bold text-white">1. Anonymous Outbound Click Counters</h2>
          <p>
            When you click an outbound vendor link (either via our redirect endpoint{" "}
            <code className="text-slate-200">/api/go/[tool]</code> or a direct-link beacon via{" "}
            <code className="text-slate-200">/api/track</code>), we record only aggregate,
            non-identifying counters:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-slate-300">
            <li>The tool slug clicked (for example, <code>elevenlabs</code>).</li>
            <li>A sanitized page source tag (for example, <code>home_calc</code>).</li>
            <li>A coarse country code derived from request headers (when provided by the host).</li>
          </ul>
          <p>
            We do not store your full IP address, name, email address, or personal browsing history
            inside our click analytics store.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/65 p-6 space-y-3">
          <h2 className="text-lg font-bold text-white">2. Local Browser Storage &amp; URL Parameters</h2>
          <p>
            Some UI conveniences (such as remembering if you dismissed the sticky comparison bar
            for the current tab) use your browser&apos;s <code className="text-slate-200">sessionStorage</code>.
            Shareable calculator links encode your selected minutes, billing toggle, or tool slugs
            directly in the page URL query string so links can be bookmarked or shared without a
            server-side database profile.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/65 p-6 space-y-3">
          <h2 className="text-lg font-bold text-white">3. Third-Party Vendor Sites &amp; Hosting</h2>
          <p>
            Clicking an outbound link leaves {SITE_NAME} and takes you to a third-party software
            vendor (which may set affiliate attribution cookies under its own privacy policy). Our
            site is hosted on serverless infrastructure that processes standard HTTP request logs
            for reliability and security.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/65 p-6 space-y-3">
          <h2 className="text-lg font-bold text-white">4. Changes &amp; Related Disclosures</h2>
          <p>
            If our analytics or features change meaningfully, we will update this page and its
            review date. Please also review our{" "}
            <Link href="/terms" className="text-sky-400 hover:text-sky-300 underline">
              Terms of Use
            </Link>{" "}
            and{" "}
            <Link href="/affiliate-disclosure" className="text-sky-400 hover:text-sky-300 underline">
              Affiliate Disclosure
            </Link>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
