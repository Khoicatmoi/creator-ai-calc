import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const TOOLS_PATH = path.join(ROOT, "src", "data", "tools.json");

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

console.log("\n[Release v3 Unit Tests] Milestone 1 — noCloak & Affiliate Config");

const toolsData = JSON.parse(readFileSync(TOOLS_PATH, "utf8"));

test("synthesia has noCloak: true in tools.json", () => {
  const synth = toolsData.tools.find((t) => t.slug === "synthesia");
  assert.ok(synth, "synthesia missing from tools.json");
  assert.equal(synth.noCloak, true, "expected synthesia.noCloak === true");
});

test("affiliates.ts exports getToolLinkConfig and getClientDirectAffiliateMap", () => {
  const affPath = path.join(ROOT, "src", "lib", "affiliates.ts");
  assert.equal(existsSync(affPath), true, "affiliates.ts missing");
  const content = readFileSync(affPath, "utf8");
  assert.ok(content.includes("export function getToolLinkConfig("), "missing getToolLinkConfig");
  assert.ok(content.includes("export function getClientDirectAffiliateMap("), "missing getClientDirectAffiliateMap");
});

const affMod = await import("../src/lib/affiliates.ts");

test("getToolLinkConfig returns direct noCloak URL when noCloak=true and live HTTPS env URL exists", () => {
  assert.equal(typeof affMod.getToolLinkConfig, "function", "getToolLinkConfig not exported");
  const synth = toolsData.tools.find((t) => t.slug === "synthesia");
  const prev = process.env[synth.affiliateEnvKey];
  process.env[synth.affiliateEnvKey] = "https://synthesia.io/?via=testpartner";
  try {
    const cfg = affMod.getToolLinkConfig(synth, "unit_test");
    assert.equal(cfg.mode, "direct-nocloak");
    assert.equal(cfg.href, "https://synthesia.io/?via=testpartner");
    assert.equal(cfg.rel, "sponsored noopener noreferrer");
  } finally {
    if (prev === undefined) delete process.env[synth.affiliateEnvKey];
    else process.env[synth.affiliateEnvKey] = prev;
  }
});

test("getToolLinkConfig returns /api/go/ redirect when noCloak=true but env URL is missing/fallback", () => {
  assert.equal(typeof affMod.getToolLinkConfig, "function", "getToolLinkConfig not exported");
  const synth = toolsData.tools.find((t) => t.slug === "synthesia");
  const prev = process.env[synth.affiliateEnvKey];
  delete process.env[synth.affiliateEnvKey];
  try {
    const cfg = affMod.getToolLinkConfig(synth, "unit_test");
    assert.equal(cfg.mode, "redirect");
    assert.equal(cfg.href, "/api/go/synthesia?src=unit_test");
    assert.equal(cfg.rel, "nofollow sponsored noopener noreferrer");
  } finally {
    if (prev === undefined) delete process.env[synth.affiliateEnvKey];
    else process.env[synth.affiliateEnvKey] = prev;
  }
});

test("getToolLinkConfig returns /api/go/ redirect for standard tools even with live affiliate URL", () => {
  assert.equal(typeof affMod.getToolLinkConfig, "function", "getToolLinkConfig not exported");
  const eleven = toolsData.tools.find((t) => t.slug === "elevenlabs");
  const prev = process.env[eleven.affiliateEnvKey];
  process.env[eleven.affiliateEnvKey] = "https://try.elevenlabs.io/testref";
  try {
    const cfg = affMod.getToolLinkConfig(eleven, "unit_test");
    assert.equal(cfg.mode, "redirect");
    assert.equal(cfg.href, "/api/go/elevenlabs?src=unit_test");
  } finally {
    if (prev === undefined) delete process.env[eleven.affiliateEnvKey];
    else process.env[eleven.affiliateEnvKey] = prev;
  }
});

console.log("\n[Release v3 Unit Tests] Milestone 2 — ROI Calculator & 10 Stacks");

async function runRoiAndStackTests() {
  const STACKS_PATH = path.join(ROOT, "src", "data", "stacks.json");
  const V3_STACK_SLUGS = [
    "b2b-saas-demo-stack",
    "corporate-training-elearning-stack",
    "multilingual-dubbing-stack",
    "agency-client-video-stack",
  ];

  test("stacks.json has 10 stacks including all 4 B2B/Agency stacks", () => {
    const data = JSON.parse(readFileSync(STACKS_PATH, "utf8"));
    assert.equal(data.stacks.length, 10, `expected 10 stacks, got ${data.stacks.length}`);
    const slugs = data.stacks.map((s) => s.slug);
    for (const s of V3_STACK_SLUGS) {
      assert.ok(slugs.includes(s), `missing v3 stack slug: ${s}`);
    }
  });

  let roiMod;
  try {
    roiMod = await import("../src/lib/roi.ts");
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  src/lib/roi.ts importable — ${err instanceof Error ? err.message : String(err)}`);
    return;
  }

  test("RPM mode break-even math (normal, rpm=0, cost=0)", () => {
    const normal = roiMod.calculateCreatorRoi({
      mode: "rpm",
      monthlyCost: 50,
      monthlyBillingCost: 70,
      rpmUsd: 5,
      monthlyViews: 50000,
      pricePerClientUsd: 0,
      monthlyClients: 0,
    });
    assert.equal(normal.breakEvenViews, 10000);
    assert.equal(normal.estimatedMonthlyRevenue, 250);
    assert.equal(normal.netMonthlyProfit, 200);
    assert.equal(normal.profitMarginPercent, 80);
    assert.equal(normal.annualBillingSavings, 240);

    const zeroRpm = roiMod.calculateCreatorRoi({
      mode: "rpm",
      monthlyCost: 50,
      monthlyBillingCost: 50,
      rpmUsd: 0,
      monthlyViews: 50000,
      pricePerClientUsd: 0,
      monthlyClients: 0,
    });
    assert.equal(zeroRpm.breakEvenViews, null);
    assert.equal(Number.isFinite(zeroRpm.estimatedMonthlyRevenue), true);
    assert.equal(Number.isFinite(zeroRpm.profitMarginPercent), true);

    const zeroCost = roiMod.calculateCreatorRoi({
      mode: "rpm",
      monthlyCost: 0,
      monthlyBillingCost: 0,
      rpmUsd: 5,
      monthlyViews: 10000,
      pricePerClientUsd: 0,
      monthlyClients: 0,
    });
    assert.equal(zeroCost.breakEvenViews, 0);
    assert.equal(zeroCost.netMonthlyProfit, 50);
    assert.equal(zeroCost.profitMarginPercent, 100);
  });

  test("Agency/Freelancer mode break-even math (normal, price=0, cost=0)", () => {
    const normal = roiMod.calculateCreatorRoi({
      mode: "agency",
      monthlyCost: 122,
      monthlyBillingCost: 152,
      rpmUsd: 0,
      monthlyViews: 0,
      pricePerClientUsd: 500,
      monthlyClients: 3,
    });
    assert.equal(normal.breakEvenClients, 1);
    assert.equal(normal.estimatedMonthlyRevenue, 1500);
    assert.equal(normal.netMonthlyProfit, 1378);
    assert.equal(normal.annualBillingSavings, 360);

    const zeroPrice = roiMod.calculateCreatorRoi({
      mode: "agency",
      monthlyCost: 122,
      monthlyBillingCost: 122,
      rpmUsd: 0,
      monthlyViews: 0,
      pricePerClientUsd: 0,
      monthlyClients: 3,
    });
    assert.equal(zeroPrice.breakEvenClients, null);

    const zeroCost = roiMod.calculateCreatorRoi({
      mode: "agency",
      monthlyCost: 0,
      monthlyBillingCost: 0,
      rpmUsd: 0,
      monthlyViews: 0,
      pricePerClientUsd: 500,
      monthlyClients: 1,
    });
    assert.equal(zeroCost.breakEvenClients, 0);
  });

  test("ROI share URL, markdown, text, and CSV formatters handle quoting and formula injection", () => {
    const shareUrl = roiMod.buildRoiShareUrl("https://creator-ai-calc-lv1o.vercel.app", {
      mode: "rpm",
      stackSlug: "faceless-youtube-under-50",
      slugs: ["elevenlabs", "invideo-ai"],
      minutes: 60,
      billing: "annual",
      rpmUsd: 6,
      monthlyViews: 40000,
      pricePerClientUsd: 500,
      monthlyClients: 2,
    });
    assert.ok(shareUrl.includes("/roi-calculator?"));
    assert.ok(shareUrl.includes("mode=rpm"));
    assert.ok(shareUrl.includes("rpm=6"));

    const md = roiMod.formatRoiQuoteMarkdown({
      label: "=SUM(1,2) Stack",
      mode: "rpm",
      minutes: 60,
      billing: "annual",
      monthlyCost: 36.5,
      annualCost: 438,
      annualBillingSavings: 246,
      estimatedMonthlyRevenue: 240,
      netMonthlyProfit: 203.5,
      breakEvenLabel: "6,084 views/mo",
      shareUrl,
    });
    assert.ok(md.includes("$36.50") && md.includes("$203.50") && md.includes(shareUrl));

    const csv = roiMod.formatRoiCsv({
      label: "=SUM(1,2) Stack",
      mode: "rpm",
      minutes: 60,
      billing: "annual",
      monthlyCost: 36.5,
      annualCost: 438,
      annualBillingSavings: 246,
      estimatedMonthlyRevenue: 240,
      netMonthlyProfit: 203.5,
      breakEvenLabel: "+6,084 views/mo",
      shareUrl,
    });
    assert.ok(csv.includes("'=SUM(1,2) Stack"));
    assert.ok(csv.includes("'+6,084 views/mo"));

    const negCsv = roiMod.formatRoiCsv({
      label: "Loss Test",
      mode: "rpm",
      minutes: 60,
      billing: "annual",
      monthlyCost: 50,
      annualCost: 600,
      annualBillingSavings: 0,
      estimatedMonthlyRevenue: 0,
      netMonthlyProfit: -50,
      breakEvenLabel: "10,000 views/mo",
      shareUrl,
    });
    assert.ok(negCsv.includes(",-50.00,"), "negative numeric CSV cell must stay numeric (not '-50.00)");
  });
}

await runRoiAndStackTests();

console.log("\n[Release v3 Unit Tests] Milestone 4 — Launch Assets & Final Checklist");

test("marketing/LAUNCH_ASSETS.md has 10 posts, 10 scripts, FTC disclosures, and >=20 live URLs", () => {
  const assetsPath = path.join(ROOT, "marketing", "LAUNCH_ASSETS.md");
  assert.equal(existsSync(assetsPath), true, "LAUNCH_ASSETS.md missing");
  const content = readFileSync(assetsPath, "utf8");
  const posts = content.match(/^### Post (10|[1-9]) /gm) || [];
  const scripts = content.match(/^### Script (10|[1-9]) /gm) || [];
  const ftcOnScreen = content.match(/\*\*FTC On-Screen Text:\*\*/g) || [];
  const ftcSpoken = content.match(/\*\*FTC Spoken Line:\*\*/g) || [];
  const urls = content.match(/https:\/\/creator-ai-calc-lv1o\.vercel\.app\S*/g) || [];
  assert.equal(posts.length, 10, `expected 10 posts, got ${posts.length}`);
  assert.equal(scripts.length, 10, `expected 10 scripts, got ${scripts.length}`);
  assert.ok(ftcOnScreen.length >= 10, `expected >=10 FTC On-Screen disclosures, got ${ftcOnScreen.length}`);
  assert.ok(ftcSpoken.length >= 10, `expected >=10 FTC Spoken disclosures, got ${ftcSpoken.length}`);
  assert.ok(urls.length >= 20, `expected >=20 live URLs, got ${urls.length}`);
});

test("marketing/LAUNCH_CHECKLIST_FINAL.md exists with core sections", () => {
  const checklistPath = path.join(ROOT, "marketing", "LAUNCH_CHECKLIST_FINAL.md");
  assert.equal(existsSync(checklistPath), true, "LAUNCH_CHECKLIST_FINAL.md missing");
  const content = readFileSync(checklistPath, "utf8");
  assert.ok(content.includes("Search Console"), "missing Search Console section");
  assert.ok(content.includes("domain"), "missing domain section");
  assert.ok(content.includes("Affiliate"), "missing Affiliate section");
  assert.ok(content.includes("7 ngày"), "missing 7-day launch plan");
});

console.log(`\nRelease v3 Unit Summary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
