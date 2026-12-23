import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const TOOLS_PATH = path.join(ROOT, "src", "data", "tools.json");
const STACKS_PATH = path.join(ROOT, "src", "data", "stacks.json");

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  ${name} — ${err instanceof Error ? err.message : String(err)}`);
  }
}

function tierMatches(tier, input) {
  if (input.requireCommercial && !tier.commercial) return false;
  if (input.requireVoiceCloning && !tier.voiceCloning) return false;
  return true;
}

function calcOptimalMonthly(tool, minutes, billing, requireCommercial, requireVoiceCloning) {
  const exact = tool.tiers.filter((t) =>
    tierMatches(t, { requireCommercial, requireVoiceCloning })
  );
  const pool =
    exact.length > 0
      ? exact
      : requireCommercial && tool.tiers.some((t) => t.commercial)
        ? tool.tiers.filter((t) => t.commercial)
        : tool.tiers.filter((t) => t.monthlyPrice > 0);
  const hasPaid = pool.some((t) => t.monthlyPrice > 0);
  const priceOf = (t) => (billing === "annual" ? t.annualMonthlyPrice : t.monthlyPrice);

  let bestCost = Infinity;
  let bestIncluded = 0;
  for (const t of pool.filter((x) => x.includedMinutes >= minutes)) {
    const c = priceOf(t);
    if (c < bestCost || (c === bestCost && t.includedMinutes > bestIncluded)) {
      bestCost = c;
      bestIncluded = t.includedMinutes;
    }
  }
  for (const t of pool) {
    if (t.monthlyPrice === 0 && hasPaid) continue;
    const packs = Math.ceil(minutes / t.includedMinutes);
    const c = priceOf(t) * packs;
    const inc = t.includedMinutes * packs;
    if (c < bestCost || (c === bestCost && inc > bestIncluded)) {
      bestCost = c;
      bestIncluded = inc;
    }
  }
  return Number(bestCost.toFixed(2));
}

console.log("\n[Wave 2 Unit Tests] Use-Case & Budget Stacks");

const REQUIRED_SLUGS = [
  "faceless-youtube-under-50",
  "cheapest-ai-podcast-stack",
  "short-form-clipping-stack",
  "solo-course-creator-stack",
  "agency-avatar-voice-stack",
  "zero-to-launch-under-30",
];

test("src/data/stacks.json exists and contains all 6 required slugs", () => {
  assert.equal(existsSync(STACKS_PATH), true, "src/data/stacks.json is missing");
  const data = JSON.parse(readFileSync(STACKS_PATH, "utf8"));
  assert.equal(Array.isArray(data.stacks), true, "stacks must be an array");
  assert.equal(data.stacks.length, 6, `expected 6 stacks, got ${data.stacks.length}`);
  const slugs = data.stacks.map((s) => s.slug);
  for (const required of REQUIRED_SLUGS) {
    assert.ok(slugs.includes(required), `missing required stack slug: ${required}`);
  }
});

test("Every stack references valid tools, workflow steps, and FAQs", () => {
  assert.equal(existsSync(STACKS_PATH), true, "src/data/stacks.json is missing");
  const toolsData = JSON.parse(readFileSync(TOOLS_PATH, "utf8"));
  const validSlugs = new Set(toolsData.tools.map((t) => t.slug));
  const data = JSON.parse(readFileSync(STACKS_PATH, "utf8"));
  for (const stack of data.stacks) {
    assert.ok(stack.title && stack.tagline && stack.audience, `${stack.slug} missing copy`);
    assert.ok(Array.isArray(stack.toolSlugs) && stack.toolSlugs.length >= 2, `${stack.slug} needs >=2 tools`);
    for (const slug of stack.toolSlugs) {
      assert.ok(validSlugs.has(slug), `${stack.slug} references unknown tool ${slug}`);
    }
    assert.ok(Array.isArray(stack.workflowSteps) && stack.workflowSteps.length >= 3, `${stack.slug} needs >=3 workflow steps`);
    assert.ok(Array.isArray(stack.faqs) && stack.faqs.length >= 2, `${stack.slug} needs >=2 FAQs`);
  }
});

test("Budget-capped stacks strictly stay under their stated monthly cap (annual math)", () => {
  assert.equal(existsSync(STACKS_PATH), true, "src/data/stacks.json is missing");
  const toolsData = JSON.parse(readFileSync(TOOLS_PATH, "utf8"));
  const toolMap = new Map(toolsData.tools.map((t) => [t.slug, t]));
  const data = JSON.parse(readFileSync(STACKS_PATH, "utf8"));

  const capped = data.stacks.filter((s) => typeof s.budgetCapMonthly === "number");
  assert.ok(capped.length >= 3, `expected >=3 budget-capped stacks, got ${capped.length}`);

  for (const stack of capped) {
    let total = 0;
    for (const slug of stack.toolSlugs) {
      const tool = toolMap.get(slug);
      total += calcOptimalMonthly(
        tool,
        stack.defaultMinutes,
        "annual",
        Boolean(stack.requireCommercial),
        Boolean(stack.requireVoiceCloning && tool.category === "voice")
      );
    }
    total = Number(total.toFixed(2));
    assert.ok(
      total <= stack.budgetCapMonthly,
      `${stack.slug} total $${total}/mo exceeds budget cap $${stack.budgetCapMonthly}/mo`
    );
  }
});

console.log(`\nWave 2 Unit Summary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
