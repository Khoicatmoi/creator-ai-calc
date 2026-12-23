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
  assert.ok(data.stacks.length >= 6, `expected >=6 stacks, got ${data.stacks.length}`);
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

console.log("\n[Wave 2 Unit Tests] Quote, Share URL & CSV Export Utils");

async function runExportTests() {
  const exportPath = path.join(ROOT, "src", "lib", "export-utils.ts");
  let mod;
  try {
    mod = await import("../src/lib/export-utils.ts");
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  src/lib/export-utils.ts importable — ${err instanceof Error ? err.message : String(err)}`);
    return;
  }

  test("src/lib/export-utils.ts exists", () => {
    assert.equal(existsSync(exportPath), true);
  });

  test("buildStackShareUrl encodes slugs, minutes, billing, and hash", () => {
    const url = mod.buildStackShareUrl("https://creator-ai-calc-lv1o.vercel.app", {
      slugs: ["elevenlabs", "invideo-ai"],
      minutes: 120,
      billing: "monthly",
      path: "/",
      hash: "homepage-stack",
    });
    assert.equal(
      url,
      "https://creator-ai-calc-lv1o.vercel.app/?stack=elevenlabs%2Cinvideo-ai&m=120&b=monthly#homepage-stack"
    );
  });

  test("buildToolPlanShareUrl encodes planMinutes and hash", () => {
    const url = mod.buildToolPlanShareUrl("https://creator-ai-calc-lv1o.vercel.app", {
      slug: "elevenlabs",
      minutes: 180,
    });
    assert.equal(
      url,
      "https://creator-ai-calc-lv1o.vercel.app/tools/elevenlabs?planMinutes=180#plan-finder"
    );
  });

  test("formatStackQuoteMarkdown & Text include tool names, totals, savings, and shareUrl", () => {
    const sample = {
      title: "Faceless YouTube Stack",
      minutes: 60,
      billing: "annual",
      shareUrl: "https://creator-ai-calc-lv1o.vercel.app/stacks/faceless-youtube-under-50?m=60",
      totalMonthly: 44.83,
      totalAnnual: 537.96,
      annualSavings: 182.04,
      rows: [
        {
          toolName: "ElevenLabs",
          planName: "Creator",
          minutes: 60,
          billing: "annual",
          monthlyCost: 18.33,
          annualCost: 219.96,
          monthlyBillingCost: 22,
          annualSavings: 44.04,
        },
        {
          toolName: "InVideo AI",
          planName: "Pro",
          minutes: 60,
          billing: "annual",
          monthlyCost: 12,
          annualCost: 144,
          monthlyBillingCost: 30,
          annualSavings: 216,
        },
      ],
    };
    const md = mod.formatStackQuoteMarkdown(sample);
    assert.ok(md.includes("ElevenLabs") && md.includes("InVideo AI"));
    assert.ok(md.includes("$44.83") && md.includes("$537.96") && md.includes("$182.04"));
    assert.ok(md.includes(sample.shareUrl));

    const txt = mod.formatStackQuoteText(sample);
    assert.ok(txt.includes("ElevenLabs") && txt.includes("$44.83/mo") && txt.includes(sample.shareUrl));
  });

  test("formatStackCsv quotes commas/quotes and neutralizes formula injection", () => {
    const csv = mod.formatStackCsv({
      title: "=HYPERLINK(\"http://evil\")",
      minutes: 60,
      billing: "annual",
      shareUrl: "https://example.com/?a=1,2",
      totalMonthly: 10,
      totalAnnual: 120,
      annualSavings: 24,
      rows: [
        {
          toolName: "+SUM(A1:A2)",
          planName: "Pro, \"Plus\"",
          minutes: 60,
          billing: "annual",
          monthlyCost: 10,
          annualCost: 120,
          monthlyBillingCost: 12,
          annualSavings: 24,
        },
        {
          toolName: "@cmd|calc",
          planName: "-negative",
          minutes: 60,
          billing: "annual",
          monthlyCost: 0,
          annualCost: 0,
          monthlyBillingCost: 0,
          annualSavings: 0,
        },
      ],
    });
    assert.ok(csv.includes("'+SUM(A1:A2)"), "leading + must be neutralized");
    assert.ok(csv.includes("'@cmd|calc"), "leading @ must be neutralized");
    assert.ok(csv.includes("'-negative"), "leading - must be neutralized");
    assert.ok(csv.includes("\"'=HYPERLINK(\\\"http://evil\\\")\"") || csv.includes("'=HYPERLINK"), "leading = must be neutralized");
    assert.ok(csv.includes("\"Pro, \"\"Plus\"\"\""), "commas and double quotes must be RFC-4180 escaped");
    assert.ok(csv.includes("\"https://example.com/?a=1,2\""), "URL with comma must be quoted");
  });

  test("formatToolPlanCsv outputs header, tier row, and neutralized cells", () => {
    const csv = mod.formatToolPlanCsv({
      toolName: "ElevenLabs",
      planName: "=Pro",
      minutes: 60,
      monthlyCost: 18.33,
      monthlyBillingCost: 22,
      annualSavings: 44.04,
      shareUrl: "https://creator-ai-calc-lv1o.vercel.app/tools/elevenlabs?planMinutes=60#plan-finder",
    });
    const lines = csv.split("\n");
    assert.equal(lines.length, 2, `expected header + 1 row, got ${lines.length}`);
    assert.ok(lines[0].includes("Tool,Plan,Monthly Minutes"));
    assert.ok(lines[1].includes("'=Pro"));
    assert.ok(lines[1].includes("18.33"));
  });
}

await runExportTests();

console.log("\n[Wave 2 Unit Tests] Launch Assets Kit");
test("marketing/LAUNCH_ASSETS.md contains 6 posts, 5 scripts, and live URLs", () => {
  const assetsPath = path.join(ROOT, "marketing", "LAUNCH_ASSETS.md");
  assert.equal(existsSync(assetsPath), true, "marketing/LAUNCH_ASSETS.md is missing");
  const content = readFileSync(assetsPath, "utf8");
  const postMatches = content.match(/^### Post [1-6] /gm) || [];
  const scriptMatches = content.match(/^### Script [1-5] /gm) || [];
  const urlMatches = content.match(/https:\/\/creator-ai-calc-lv1o\.vercel\.app\S*/g) || [];
  assert.equal(postMatches.length, 6, `expected 6 Reddit/X posts, got ${postMatches.length}`);
  assert.equal(scriptMatches.length, 5, `expected 5 short-form scripts, got ${scriptMatches.length}`);
  assert.ok(urlMatches.length >= 10, `expected >=10 shareable URLs, got ${urlMatches.length}`);
});

console.log(`\nWave 2 Unit Summary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
