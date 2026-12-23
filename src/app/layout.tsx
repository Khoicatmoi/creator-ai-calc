import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { Calculator, ShieldCheck } from "lucide-react";
import { getDatasetMeta } from "@/lib/calculator";
import { getSiteUrl, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${SITE_NAME} — Real Cost Calculator for AI Video, Voice & Clipping Tools`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: `${SITE_NAME} — Real Cost Calculator for AI Creator Tools`,
    description:
      "Stop guessing credit tiers. Enter your monthly minutes and see the exact cheapest AI voice, avatar, clipping, and editing stack.",
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — AI Creator Tool Cost Calculator`,
    description:
      "Compare real $/month and $/minute pricing across 9 leading AI creator tools.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const meta = getDatasetMeta();

  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="min-h-screen antialiased bg-[#070d19] text-slate-100 flex flex-col overflow-x-clip">
        <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070d19]/95 backdrop-blur-md">
          <div className="mx-auto max-w-7xl px-2.5 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-1.5 sm:gap-4">
            <Link href="/" className="flex items-center gap-1.5 sm:gap-2 group shrink-0">
              <div className="h-7 w-7 sm:h-9 sm:w-9 rounded-lg bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400 group-hover:bg-emerald-500/25 transition">
                <Calculator className="h-3.5 w-3.5 sm:h-5 sm:w-5" aria-hidden="true" />
              </div>
              <div className="leading-tight">
                <span className="font-bold tracking-tight text-white text-[13px] sm:text-base whitespace-nowrap">
                  CreatorCost<span className="text-emerald-400">AI</span>
                </span>
                <span className="hidden md:block text-[11px] text-slate-400">
                  Checked {meta.lastUpdated}
                </span>
              </div>
            </Link>

            <nav
              aria-label="Primary"
              className="flex items-center gap-0.5 sm:gap-1.5 text-[11px] sm:text-sm font-medium min-w-0 overflow-x-auto"
            >
              <Link
                href="/#calculator"
                className="inline-flex items-center min-h-[36px] px-1.5 sm:px-3 py-2 rounded-md text-slate-200 hover:text-white hover:bg-slate-800/70 transition whitespace-nowrap"
              >
                Calc
                <span className="hidden sm:inline">ulator</span>
              </Link>
              <Link
                href="/stacks"
                className="inline-flex items-center min-h-[36px] px-1.5 sm:px-3 py-2 rounded-md text-slate-200 hover:text-white hover:bg-slate-800/70 transition whitespace-nowrap"
              >
                Stacks
              </Link>
              <Link
                href="/roi-calculator"
                className="inline-flex items-center min-h-[36px] px-1.5 sm:px-3 py-2 rounded-md text-slate-200 hover:text-white hover:bg-slate-800/70 transition whitespace-nowrap"
              >
                ROI
              </Link>
              <Link
                href="/tools"
                className="inline-flex items-center min-h-[36px] px-1.5 sm:px-3 py-2 rounded-md text-slate-200 hover:text-white hover:bg-slate-800/70 transition whitespace-nowrap"
              >
                Tools
              </Link>
              <Link
                href="/compare"
                className="inline-flex items-center min-h-[36px] px-1.5 sm:px-3 py-2 rounded-md text-slate-200 hover:text-white hover:bg-slate-800/70 transition whitespace-nowrap"
              >
                Compare
              </Link>
              <Link
                href="/methodology"
                className="hidden md:inline-flex items-center min-h-[36px] px-3 py-2 rounded-md text-slate-200 hover:text-white hover:bg-slate-800/70 transition whitespace-nowrap"
              >
                Methodology
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-slate-800/80 bg-[#050914] mt-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
            <h2 className="sr-only">Site Footer</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div>
                <div className="flex items-center gap-2 text-white font-bold text-base mb-3">
                  <Calculator className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  <span>
                    CreatorCost<span className="text-emerald-400">AI</span>
                  </span>
                </div>
                <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
                  Independent pricing benchmarks and credit-to-minute calculators for AI
                  voiceover, avatar, clipping, and podcast production software.
                </p>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-3">
                  Explore CreatorCostAI
                </h3>
                <ul className="space-y-2 text-sm text-slate-400">
                  <li>
                    <Link href="/stacks" className="hover:text-emerald-400 transition">
                      Use-Case &amp; Budget Stacks
                    </Link>
                  </li>
                  <li>
                    <Link href="/roi-calculator" className="hover:text-emerald-400 transition">
                      Creator ROI &amp; Break-Even Calculator
                    </Link>
                  </li>
                  <li>
                    <Link href="/tools" className="hover:text-emerald-400 transition">
                      All 9 AI Creator Tools
                    </Link>
                  </li>
                  <li>
                    <Link href="/compare" className="hover:text-emerald-400 transition">
                      All 36 Head-to-Head Comparisons
                    </Link>
                  </li>
                  <li>
                    <Link href="/methodology" className="hover:text-emerald-400 transition">
                      Pricing Methodology &amp; Verification
                    </Link>
                  </li>
                  <li>
                    <Link href="/about" className="hover:text-emerald-400 transition">
                      About CreatorCostAI
                    </Link>
                  </li>
                  <li>
                    <Link href="/admin/status" className="hover:text-emerald-400 transition">
                      System Ops Status
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-2">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Affiliate Disclosure
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Some links on CreatorCostAI are affiliate links. If you subscribe through our
                  links, we may earn a commission at no extra cost to you. Rankings are sorted
                  strictly by calculated price for your selected workload—never by payout rate.
                  Pricing data last verified on <span className="text-slate-200">{meta.lastUpdated}</span>.{" "}
                  <Link href="/affiliate-disclosure" className="text-sky-400 hover:text-sky-300 underline">
                    Full disclosure
                  </Link>
                </p>
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
              <span>© {new Date().getFullYear()} CreatorCostAI. Verify final checkout pricing on each vendor&apos;s official site.</span>
              <div className="flex flex-wrap items-center gap-4">
                <Link href="/about" className="hover:text-emerald-400 transition">
                  About
                </Link>
                <Link href="/privacy" className="hover:text-emerald-400 transition">
                  Privacy
                </Link>
                <Link href="/terms" className="hover:text-emerald-400 transition">
                  Terms
                </Link>
                <Link href="/affiliate-disclosure" className="hover:text-emerald-400 transition">
                  Affiliate Disclosure
                </Link>
              </div>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
