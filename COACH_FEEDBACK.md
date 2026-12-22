### Title
Interactive Usage Savings Calculator & Structured ItemList Schema for Alternatives Pages (`/alternatives/[slug]`)

---

### Category
Conversion / SEO

---

### Why it matters
Searchers visiting tool alternative pages (e.g., `/alternatives/elevenlabs`) are high-intent buyers actively seeking lower-cost options for their specific volume. Adding an interactive usage calculator alongside `ItemList` structured data boosts organic search snippet visibility and converts price-sensitive creators directly via tool affiliate links.

---

### Exact implementation spec
1. **Interactive Alternatives Savings Calculator Component (`src/components/AlternativesCalculator.tsx`)**:
   - Create a interactive client component mounted near the top of `/alternatives/[slug]/page.tsx`.
   - **User Input & Behavior**: Includes a responsive usage slider (e.g., monthly audio/video minutes or voice generation characters depending on category unit) pre-populated from standard tier baselines.
   - **Real-Time Dynamic Math**: Uses tier rules from `src/lib/calculator.ts` to calculate real-time monthly & annual costs for the target tool vs. all alternative tools as the slider moves.
   - **Visual Hierarchy & Badges**: Dynamically highlights the lowest-cost alternative with a prominent "Best Value Alternative" badge and direct affiliate CTA (`/api/go/[slug]`). Shows potential yearly savings compared to keeping the target tool.
   - **Mobile & Desktop**: Stacked single-column on mobile (`<768px`) with touch-friendly slider thumbs and dual-column interactive preview on desktop (`>=768px`). Accessibility attributes (`aria-label`, `aria-valuenow`, `aria-valuemin`, `aria-valuemax`) included.

2. **Page & Schema Enhancements (`src/app/alternatives/[slug]/page.tsx`)**:
   - Integrate `AlternativesCalculator` client component into the alternatives layout.
   - Add dynamic JSON-LD `@type: "ItemList"` schema markup listing all alternatives as `SoftwareApplication` elements with position, name, URL, and estimated starting price.

---

### QA verification check
In `scripts/qa-suite.mjs`:
1. Assert that all 9 alternatives pages (`/alternatives/elevenlabs`, `/alternatives/synthesia`, `/alternatives/descript`, etc.) contain valid `@type: "ItemList"` JSON-LD schema with at least 3 `itemListElement` entries.
2. Assert that alternatives pages render `data-alternatives-calculator` containing responsive range inputs and outbound affiliate links matching `/api/go/`.
3. Confirm `npm run build` and `npm run qa` pass with 0 errors.