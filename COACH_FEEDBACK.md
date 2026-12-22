### 1. Title
**Sticky Affiliate Conversion Bar & Interactive FAQ Structured Data for Head-to-Head Comparison Pages**

---

### 2. Category
**Conversion / SEO**

---

### 3. Why it matters
Head-to-head comparison pages target creators at the bottom of the funnel with high buying intent, but users frequently scroll past the initial pricing table without clicking outbound affiliate links. Adding a sticky conversion bar during long-page scroll alongside structured `FAQPage` JSON-LD schema will capture SERP rich snippets and significantly boost affiliate click-through rates on `/compare/[pair]`.

---

### 4. Exact implementation spec

#### Files to create/edit:
- `src/components/StickyCompareCTA.tsx` *(new client component)*
- `src/app/compare/[pair]/page.tsx` *(edit: integrate sticky CTA & inject dynamic FAQ JSON-LD schema)*

#### User-facing behavior:
1. **Sticky Conversion Bar (`src/components/StickyCompareCTA.tsx`):**
   - Triggers when the user scrolls 350px+ down any `/compare/[pair]` page.
   - Displays tool logos/names, key price differential (e.g., "Save $X/mo with Tool A"), and dual primary CTA buttons linking directly to `/api/go/[toolA-slug]` and `/api/go/[toolB-slug]`.
   - Includes a close ("X") button allowing users to dismiss it for the remainder of their session.
2. **Dynamic FAQ Structured Data (`src/app/compare/[pair]/page.tsx`):**
   - Automatically generates a `<script type="application/ld+json">` containing `FAQPage` schema based on the comparison metrics (e.g., "Which tool is cheaper for 10 hours of video editing?", "Does Tool A offer a free tier?").

#### Mobile & Desktop Requirements:
- **Mobile (<768px):** Compact bottom bar featuring side-by-side CTA buttons for both tools to prevent UI clutter.
- **Desktop (≥768px):** Full-width sticky bar showing monthly/annual price difference tag + dual high-contrast affiliate CTA buttons.
- Fully accessible (`aria-label`, keyboard navigable), hardware-accelerated animations (`transform/opacity`), zero layout shift.

---

### 5. QA verification check

In `scripts/qa-suite.mjs`, add assertions to verify:
1. Fetching 3 sample comparison pages (e.g., `/compare/descript-vs-elevenlabs`) returns HTTP 200 and contains valid `FAQPage` JSON-LD (`application/ld+json`) in the markup.
2. The HTML payload includes the sticky CTA element wrapper with valid affiliate redirect endpoints (`href="/api/go/..."`) for both compared tools.