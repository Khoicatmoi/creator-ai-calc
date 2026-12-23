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

console.log(`\nRelease v3 Unit Summary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
