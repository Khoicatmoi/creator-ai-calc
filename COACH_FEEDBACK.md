### 1. Title
Interactive Category-Filtered Comparison Matrix & Hub `ItemList` Structured Data (`/compare`)

### 2. Category
SEO / Conversion

### 3. Why it matters
The `/compare` index hub page target high-intent comparison traffic, but currently lacks category-based navigation and structured data indexing. Adding interactive category filters, live usage cost-differential badges on comparison cards, direct affiliate CTAs, and an `ItemList` JSON-LD schema speeds up buyer decisions and maximizes organic indexation for tool comparison search terms.

---

### 4. Exact Implementation Spec

#### **Files to Create / Edit:**
- `src/components/CompareHubClient.tsx` (New client component for category filtering & usage preview)
- `src/app/compare/page.tsx` (Edit page layout to mount `CompareHubClient` and add JSON-LD `ItemList` schema)
- `scripts/qa-suite.mjs` (Add test assertions for compare hub structure, filters, CTAs, and schema)

#### **User-Facing Behavior & Layout:**
- **Interactive Category Filter Tabs:**
  - `All Pairs` (default), `Voice & Audio` (ElevenLabs, Descript, Murf AI), `Video & Avatars` (HeyGen, Synthesia, Runway ML), `Shorts & Editing` (OpusClip, Captions, Descript, Midjourney).
  - Smooth client-side state filtering without page reloads.
- **Interactive Monthly Usage Slider & Live Cost Badging:**
  - Range slider (10 to 300 mins/mo, default 60 mins/mo) that updates the projected annual cost differential on every visible comparison card.
  - Card highlight badge: `"Save up to $X/yr with [Cheaper Tool]"` based on selected usage minutes.
- **Dual Action CTAs per Card:**
  - Primary CTA: Direct affiliate link to the cheaper tool for selected usage (`/api/go/[cheaper_slug]?src=compare_hub_[pair]`).
  - Secondary CTA: Deep-dive comparison link (`/compare/[pair]`).
- **Mobile & Desktop Requirements:**
  - **Mobile (`<768px`):** Horizontal scrollable filter pills, full-width card layout with stacked CTA buttons.
  - **Desktop (`>=768px`):** Grid layout (2-column or 3-column), sticky top toolbar for category filter and usage slider.
- **Structured Data:**
  - Inject an `ItemList` JSON-LD script into `/compare` listing all head-to-head comparison pairs with `position`, `name`, `url`, and `description`.

---

### 5. QA Verification Check

Add a test suite block in `scripts/qa-suite.mjs` verifying:
1. `GET /compare` status `200` with container attribute `data-compare-hub`.
2. Presence of category filter buttons (`data-compare-category="all"`, `data-compare-category="voice"`, etc.).
3. Interactive usage slider presence (`data-compare-usage-slider`).
4. Direct affiliate CTA links matching `/api/go/*?src=compare_hub_` on pair cards.
5. Structured `ItemList` JSON-LD containing at least 36 `itemListElement` items with valid `@type: "ListItem"`, `position`, `name`, and absolute/relative `url`.