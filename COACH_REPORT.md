# CreatorCostAI — Worker ↔ Coach Improvement Log

## Round 1
- **Coach recommendation:** Sticky Affiliate Conversion Bar & Interactive FAQ Structured Data for Head-to-Head Comparison Pages (`Conversion / SEO`).
- **Changes made:**
  - Created `src/components/StickyCompareCTA.tsx` (appears after scrolling 350px, session-dismissible via `X` button, compact dual buttons on mobile `<768px`, price-differential summary + dual affiliate CTAs on desktop `>=768px`, `aria-label` + `aria-hidden` + hardware-accelerated transform/opacity).
  - Updated `src/app/compare/[pair]/page.tsx` to mount `StickyCompareCTA` and expand the dynamic `FAQPage` JSON-LD & FAQ accordion from 2 to 5 data-driven questions (60m annual comparison, 10-hour/600m production pricing, free tier availability, annual billing savings, and best-fit recommendation).
  - Updated `scripts/qa-suite.mjs` to assert `FAQPage` JSON-LD (>=4 Qs) and `data-sticky-compare-cta` dual `/api/go/...` links on `elevenlabs-vs-descript`, `heygen-vs-synthesia`, and `opusclip-vs-descript`.
- **Verification:** `npm.cmd run build` -> PASS (64/64 pages, 0 errors); `npm.cmd run qa` -> 38 passed, 0 failed.

## Round 2
- **Coach recommendation:** Interactive Usage Savings Calculator & Structured `ItemList` Schema for Alternatives Pages (`/alternatives/[slug]`) (`Conversion / SEO`).
- **Changes made:**
  - Upgraded `src/components/AlternativesClient.tsx` with `data-alternatives-calculator`, ARIA slider attributes (`aria-label`, `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, `aria-valuetext`), a prominent **Best Value Alternative** spotlight card displaying exact annual savings + direct affiliate CTA (`/api/go/[slug]?src=alt_best_*`), and yearly savings labels (`$X/yr`) + Best Value badge on winning alternative cards.
  - Upgraded `src/app/alternatives/[slug]/page.tsx` `ItemList` JSON-LD so every `itemListElement` embeds a structured `SoftwareApplication` item with `applicationCategory`, `operatingSystem`, and `offers` (`Offer` with `price` and `priceCurrency: "USD"`).
  - Updated `scripts/qa-suite.mjs` to assert `SoftwareApplication` `ItemList` JSON-LD and `data-alternatives-calculator` across all 9 `/alternatives/[slug]` pages.
- **Verification:** `npm.cmd run build` -> PASS (64/64 pages, 0 errors); `npm.cmd run qa` -> 47 passed, 0 failed.

## Round 3
- **Coach recommendation:** Interactive Plan Tier Cost Calculator & Enhanced `SoftwareApplication` Rich Schema for Tool Pages (`/tools/[slug]`) (`Conversion / SEO`).
- **Changes made:**
  - Created `src/components/ToolPlanCalculator.tsx` (`data-tool-plan-calculator`, accessible slider from 5 to 600 mins/mo with `aria-label="Monthly usage slider"`, live recommended tier, monthly vs annual savings breakdown, and tier-specific affiliate CTA `/api/go/[slug]?src=tool_plan_[tier]`).
  - Updated `src/app/tools/[slug]/page.tsx` to mount `ToolPlanCalculator` and upgrade `SoftwareApplication.offers` from a single `AggregateOffer` to a full `Offer[]` array covering every plan tier (`name`, `price`, `priceCurrency: "USD"`, `url`). (Intentionally omitted fabricated `aggregateRating` to stay compliant with Google structured data policies.)
  - Updated `scripts/qa-suite.mjs` to assert `data-tool-plan-calculator`, slider ARIA label, `/api/go/[slug]?src=tool_plan_`, and `SoftwareApplication.offers[]` across all 9 `/tools/[slug]` pages.
- **Verification:** `npm.cmd run build` -> PASS (64/64 pages, 0 errors); `npm.cmd run qa` -> 56 passed, 0 failed.

## Round 4
- **Coach recommendation:** Interactive Category-Filtered Comparison Matrix & Hub `ItemList` Structured Data (`/compare`) (`SEO / Conversion`).
- **Changes made:**
  - Upgraded `src/components/CompareDirectory.tsx` with `data-compare-hub`, category filter pills (`data-compare-category`: `all`, `voice`, `avatar`, `clipping`, `editing`) horizontally scrollable on mobile, sticky toolbar on desktop, interactive monthly usage slider (`data-compare-usage-slider`, 10–300 mins/mo), live annual savings badges (`Save up to $X/yr with [Cheaper Tool]`), and dual CTAs per card (`/api/go/[cheaper]?src=compare_hub_[pair]` + `/compare/[pair]`).
  - Updated `src/app/compare/page.tsx` with `@graph` JSON-LD combining `BreadcrumbList` and a 36-item `ItemList` (`position`, `name`, `url`, `description`).
  - Updated `scripts/qa-suite.mjs` to assert `data-compare-hub`, category filters, usage slider, `?src=compare_hub_` CTAs, and 36-item `ItemList` JSON-LD on `/compare`.
- **Verification:** `npm.cmd run build` -> PASS (64/64 pages, 0 errors); `npm.cmd run qa` -> 57 passed, 0 failed.

## Round 5
- **Coach recommendation:** Interactive Custom Creator Stack ROI Calculator & `ItemList` Schema for the Homepage (`/`) (`Conversion / SEO`). *(Generated via `gemini-3.5-flash-lite` after transient HTTP 503 on `gemini-3.5-flash`.)*
- **Changes made:**
  - Created `src/components/HomepageStackCalculator.tsx` (`data-homepage-stack-calc`, 2–4 tool checkboxes with min 44px mobile touch targets, accessible slider 10–500 mins/mo with `aria-label="Creator stack output minutes"`, annual vs month-to-month totals & savings breakdown, direct `/api/go/[slug]?src=homepage_stack` CTAs, and mobile sticky summary bar).
  - Updated `src/app/page.tsx` to mount `HomepageStackCalculator` inside `#calculator` and inject a 9-tool `SoftwareApplication` `ItemList` node into the homepage `@graph` JSON-LD.
  - Updated `scripts/qa-suite.mjs` to assert `data-homepage-stack-calc`, ARIA slider attributes, `?src=homepage_stack` affiliate links, and the 9-tool `ItemList` JSON-LD on `/`.
- **Verification:** `npm.cmd run build` -> PASS (64/64 pages, 0 errors); `npm.cmd run qa` -> 58 passed, 0 failed.
