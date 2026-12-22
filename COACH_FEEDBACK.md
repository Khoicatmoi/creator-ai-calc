### Title
Interactive Plan Tier Cost Calculator & Enhanced `SoftwareApplication` Rich Schema for Tool Pages (`/tools/[slug]`)

### Category
Conversion / SEO

### Why it matters
High-intent searchers landing on tool detail pages (`/tools/[slug]`) look for exact plan tier recommendations based on their monthly output. Adding an interactive usage cost estimator with tier-specific affiliate CTAs maximizes direct conversion while structured `SoftwareApplication` JSON-LD with `offers` array unlocks search rich snippets.

---

### Exact Implementation Spec

1. **Interactive Plan Tier Calculator (`src/components/ToolPlanCalculator.tsx` or inside tool client page):**
   - Create an interactive plan tier usage slider (`data-tool-plan-calculator`) on `/tools/[slug]` allowing users to select estimated monthly usage (e.g., 5 to 600 minutes or credits/month).
   - Dynamically compute and display:
     - Recommended plan tier (e.g., Free, Creator, Pro, Business) based on selected usage limit.
     - Annual vs. Monthly price differential and net annual savings ($/year).
     - Prominent primary CTA button pointing to `/api/go/[slug]?src=tool_plan_[tier]` with tracking source.
   - Mobile & Desktop UX: Full-width responsive container on mobile `<768px>`, side-by-side calculation card on desktop `>=768px`.
   - Accessibility: `aria-label="Monthly usage slider"`, `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, and keyboard support.

2. **Structured `SoftwareApplication` JSON-LD Schema (`src/app/tools/[slug]/page.tsx`):**
   - Enhance the JSON-LD script on `/tools/[slug]` to include a structured `@type: "SoftwareApplication"` definition with:
     - `name`, `applicationCategory: "MultimediaApplication"`, `operatingSystem: "Web"`
     - `offers`: an array of `Offer` schemas detailing each plan tier's price, `priceCurrency: "USD"`, and signup `url`.
     - `aggregateRating`: structured rating object based on internal tool meta rating.

---

### QA Verification Check
In `scripts/qa-suite.mjs`, add tests that assert:
1. All 9 `/tools/[slug]` pages contain `data-tool-plan-calculator` with responsive usage sliders and affiliate direct links matching `/api/go/`.
2. All 9 `/tools/[slug]` pages render valid `SoftwareApplication` JSON-LD containing an `offers` array with price and currency parameters.