# CreatorCostAI — Worker ↔ Coach Improvement Log

## Round 1
- **Coach recommendation:** Sticky Affiliate Conversion Bar & Interactive FAQ Structured Data for Head-to-Head Comparison Pages (`Conversion / SEO`).
- **Changes made:**
  - Created `src/components/StickyCompareCTA.tsx` (appears after scrolling 350px, session-dismissible via `X` button, compact dual buttons on mobile `<768px`, price-differential summary + dual affiliate CTAs on desktop `>=768px`, `aria-label` + `aria-hidden` + hardware-accelerated transform/opacity).
  - Updated `src/app/compare/[pair]/page.tsx` to mount `StickyCompareCTA` and expand the dynamic `FAQPage` JSON-LD & FAQ accordion from 2 to 5 data-driven questions (60m annual comparison, 10-hour/600m production pricing, free tier availability, annual billing savings, and best-fit recommendation).
  - Updated `scripts/qa-suite.mjs` to assert `FAQPage` JSON-LD (>=4 Qs) and `data-sticky-compare-cta` dual `/api/go/...` links on `elevenlabs-vs-descript`, `heygen-vs-synthesia`, and `opusclip-vs-descript`.
- **Verification:** `npm.cmd run build` -> PASS (64/64 pages, 0 errors); `npm.cmd run qa` -> 38 passed, 0 failed.
