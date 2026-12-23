# Growth Wave 2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship 6 long-tail Use-Case & Budget Stack SEO pages (`/stacks` and `/stacks/[slug]`), Copy Quote (Markdown/Text) + Share URL + CSV Export utilities on calculators, and a deterministic zero-cost traffic asset kit (`marketing/LAUNCH_ASSETS.md`) on the isolated `growth-wave-2` branch.

**Architecture:** All stack pricing is derived dynamically from the existing `src/data/tools.json` dataset and `src/lib/calculator.ts` engine (no duplicated hardcoded prices). Pure export/formatting logic lives in `src/lib/export-utils.ts` without `@/` aliases so Node 22 unit tests execute directly. URL query restoration runs strictly inside `useEffect` to prevent React hydration mismatches.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4, Lucide icons, Node v22 native test/script runner.

**Spec:** User Growth Wave 2 request (2026-12-23).

## Global Constraints
- Forked from `auto-improve` inside isolated git worktree `.worktrees/growth-wave-2` on branch `growth-wave-2`.
- Do NOT modify `main`, push to GitHub, or deploy to Vercel.
- NEVER commit `.env.local` or print raw API keys/tokens.
- Preserve all existing pricing math in `src/lib/calculator.ts` and all 58 existing sitemap URLs.
- Hydration safety: read `window.location.search` only inside `useEffect`.
- CSV formula neutralization: prefix cells beginning with `=`, `+`, `-`, `@` with `'`.

## Review Focus
1. **Budget cap truth:** Stacks advertised as "Under \$50/mo" or "Under \$30/mo" must strictly stay under their stated cap using real annual pricing math.
2. **Voice cloning filter scope:** `requireVoiceCloning: true` must apply only to `voice` category tools so video/editing tools do not falsely drop to fallback plans.
3. **Hydration mismatches:** Initial SSR and client hydration must render identically even when URL contains `?stack=...&m=...` or `?planMinutes=...`.
4. **CSV injection & quoting:** Quotes, commas, newlines, and leading formula chars (`=`, `+`, `-`, `@`) must be safely escaped in CSV exports.
5. **Mobile header overflow (390px):** Adding `Stacks` to primary `<nav>` must fit cleanly at 390px without horizontal overflow.

---

### Task 1: Use-Case & Budget Stacks (`/stacks` & `/stacks/[slug]`)
- **Files:** `src/data/stacks.json`, `src/lib/stacks.ts`, `src/components/StackDetailClient.tsx`, `src/app/stacks/page.tsx`, `src/app/stacks/[slug]/page.tsx`, `src/app/sitemap.ts`, `src/app/layout.tsx`, `scripts/wave2-unit-tests.mjs`
- **Interfaces:** `getAllStacks()`, `getStackBySlug(slug)`, `calculateStackPricing(stack, options?)`
- [ ] Step 1: Write failing unit tests in `scripts/wave2-unit-tests.mjs` covering the 6 required slugs, valid tool slug references, and strict budget caps.
- [ ] Step 2: Run `npm.cmd run test:unit` and verify RED failure.
- [ ] Step 3: Implement `stacks.json`, `stacks.ts`, `StackDetailClient.tsx`, `/stacks`, `/stacks/[slug]`, sitemap, and header/footer links.
- [ ] Step 4: Run `npm.cmd run test:unit` and `npm.cmd run build` (GREEN).
- [ ] Step 5: Commit `feat(wave2): add 6 use-case budget stacks hub and detail pages`.

### Task 2: Copy Quote (Markdown/Text), Share URL & CSV Export
- **Files:** `src/lib/export-utils.ts`, `src/components/QuoteExportActions.tsx`, `src/components/HomepageStackCalculator.tsx`, `src/components/ToolPlanCalculator.tsx`, `src/components/StackDetailClient.tsx`, `scripts/wave2-unit-tests.mjs`
- **Interfaces:** `buildStackShareUrl`, `buildToolPlanShareUrl`, `formatStackQuoteMarkdown`, `formatStackQuoteText`, `formatStackCsv`, `formatToolPlanCsv`, `triggerCsvDownload`
- [ ] Step 1: Extend `scripts/wave2-unit-tests.mjs` with failing tests for share URLs, Markdown/Text quotes, CSV quoting, and CSV formula injection neutralization.
- [ ] Step 2: Run `npm.cmd run test:unit` and verify RED failure.
- [ ] Step 3: Implement `export-utils.ts`, `QuoteExportActions.tsx`, and wire into `HomepageStackCalculator`, `ToolPlanCalculator`, and `StackDetailClient` (URL restoration inside `useEffect`).
- [ ] Step 4: Run `npm.cmd run test:unit` and `npm.cmd run build` (GREEN).
- [ ] Step 5: Commit `feat(wave2): add copy quote markdown/text, share links, and CSV export`.

### Task 3: Zero-Cost Traffic Launch Kit (`marketing/LAUNCH_ASSETS.md`)
- **Files:** `scripts/generate-launch-assets.mjs`, `marketing/LAUNCH_ASSETS.md`, `package.json`, `scripts/wave2-unit-tests.mjs`
- [ ] Step 1: Create deterministic generator computing real pricing/savings from `tools.json` and `stacks.json` into 6 Reddit/X posts and 5 20s YouTube Shorts/TikTok scripts with exact shareable URLs.
- [ ] Step 2: Run `npm.cmd run generate-launch-assets`.
- [ ] Step 3: Assert 6 posts, 5 scripts, and valid live URLs in `scripts/wave2-unit-tests.mjs`.
- [ ] Step 4: Commit `feat(wave2): add deterministic launch assets generator and marketing/LAUNCH_ASSETS.md`.

### Task 4: QA Suite Expansion, Code Review & Branch Finish
- **Files:** `scripts/qa-suite.mjs`
- [ ] Step 1: Add live HTTP assertions for `/stacks`, all 6 `/stacks/[slug]` (JSON-LD `BreadcrumbList` + `ItemList` + `FAQPage`, affiliate CTAs, export buttons), header nav `/stacks`, sitemap >= 65 URLs, and export/copy attributes on `/` and `/tools/elevenlabs`.
- [ ] Step 2: Run `npm.cmd run test:unit`, `npm.cmd run lint`, `npm.cmd run build`, and `npm.cmd run qa` against fresh temp server.
- [ ] Step 3: Commit QA expansion.
- [ ] Step 4: Request independent code review (`research` subagent), fix any Critical/Important findings, and re-run full verification.
- [ ] Step 5: Present `finishing-a-development-branch` options and wait for user decision.
