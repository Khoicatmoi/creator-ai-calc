1. **Title**: Interactive Custom Creator Stack ROI Calculator & `ItemList` Schema for the Homepage (`/`)
2. **Category**: `Conversion / SEO`
3. **Why it matters**: The homepage `/` is our primary top-of-funnel landing page, but currently lacks an interactive conversion widget and structured `ItemList` markup for our 9 AI creator tools. Adding a multi-tool custom stack cost calculator with live bundled annual savings and rich structured data will immediately boost engagement, dwell time, and affiliate click-through rates.
4. **Exact implementation spec**:
   - **Files to Edit/Create**:
     - Create `src/components/HomepageStackCalculator.tsx` with `data-homepage-stack-calc`. Features: multi-checkbox toggle for selecting 2 to 4 tools from our 9 tools, an interactive monthly output minutes slider (10 to 500 mins/mo, ARIA attributes `aria-label="Creator stack output minutes"`, `aria-valuemin`, `aria-valuemax`, `aria-valuenow`), a live combined annual cost vs. standalone costs breakdown, and direct affiliate CTA buttons (`/api/go/[slug]?src=homepage_stack`) for each selected tool. Mobile: vertical stacked layout with sticky bottom summary bar when 2+ tools are checked. Desktop: 2-column layout with left tool selector checkboxes and right real-time savings card.
     - Update `src/app/page.tsx` to mount `HomepageStackCalculator` in a prominent section and inject a JSON-LD `ItemList` schema containing all 9 tools (`position`, `name`, `url`, `description`, `applicationCategory`, `operatingSystem`).
   - **User-Facing Behavior**: Creators land on `/`, check the tools they currently use or want in their pipeline (e.g. ElevenLabs + Descript), adjust their monthly minute volume, see exact bundled savings, and click directly through affiliate tracking URLs.
   - **Mobile & Desktop Requirements**: Mobile `<768px`: touch-friendly checkboxes (min 44px hit targets), sticky summary banner at viewport bottom. Desktop `>=768px`: clean side-by-side builder with instant calculations and high-contrast CTA buttons.
5. **QA verification check**:
   - Update `scripts/qa-suite.mjs` to fetch `http://localhost:3000/` and assert:
     - Presence of `data-homepage-stack-calc`.
     - Presence of `@type": "ItemList"` JSON-LD containing 9 items.
     - Presence of at least one `/api/go/...` link with `?src=homepage_stack`.
     - Presence of ARIA slider attributes on the usage slider.