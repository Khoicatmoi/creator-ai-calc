import { existsSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.resolve(__dirname, "..", "src", "data", "tools.json");
const BASE_URL = (process.env.BASE_URL || "http://localhost:3000").replace(/\/+$/, "");

function loadEnvLocal() {
  const envPath = path.resolve(__dirname, "..", ".env.local");
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, "");
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvLocal();

let passed = 0;
let failed = 0;

function check(label, condition, detail = "") {
  if (condition) {
    passed += 1;
    console.log(`  PASS  ${label}`);
  } else {
    failed += 1;
    console.error(`  FAIL  ${label}${detail ? ` — ${detail}` : ""}`);
  }
}

function tierMatches(tier, input) {
  if (input.requireCommercial && !tier.commercial) return false;
  if (input.requireVoiceCloning && !tier.voiceCloning) return false;
  if (input.require4K && !tier.supports4K) return false;
  return true;
}

function pickOptimal(tool, input) {
  const minutes = Math.max(1, Math.round(input.monthlyMinutes));
  const exact = tool.tiers.filter((t) => tierMatches(t, input));
  const meets = exact.length > 0;
  const pool = meets
    ? exact
    : input.requireCommercial && tool.tiers.some((t) => t.commercial)
      ? tool.tiers.filter((t) => t.commercial)
      : tool.tiers.filter((t) => t.monthlyPrice > 0);
  const hasPaid = pool.some((t) => t.monthlyPrice > 0);
  const priceOf = (t) => (input.billing === "annual" ? t.annualMonthlyPrice : t.monthlyPrice);

  let bestCost = Infinity;
  let bestPacks = 1;
  let bestTier = pool[0];
  let bestIncluded = 0;

  const singleFits = pool.filter((t) => t.includedMinutes >= minutes);
  for (const t of singleFits) {
    const c = priceOf(t);
    if (c < bestCost || (c === bestCost && t.includedMinutes > bestIncluded)) {
      bestCost = c;
      bestTier = t;
      bestPacks = 1;
      bestIncluded = t.includedMinutes;
    }
  }
  if ((input.allowMultiPack ?? true) || singleFits.length === 0) {
    for (const t of pool) {
      if (t.monthlyPrice === 0 && hasPaid) continue;
      const packs = Math.ceil(minutes / t.includedMinutes);
      const c = priceOf(t) * packs;
      const inc = t.includedMinutes * packs;
      if (c < bestCost || (c === bestCost && inc > bestIncluded)) {
        bestCost = c;
        bestTier = t;
        bestPacks = packs;
        bestIncluded = inc;
      }
    }
  }
  return { cost: Number(bestCost.toFixed(2)), packs: bestPacks, tier: bestTier, meets };
}

async function runUnitChecks() {
  console.log("\n[1/2] Unit & Pricing Dataset Integrity Checks");
  const raw = await readFile(DATA_PATH, "utf8");
  const data = JSON.parse(raw);

  check("Has 9 tools", Array.isArray(data.tools) && data.tools.length === 9, `found ${data.tools?.length}`);
  const pairCount = (data.tools.length * (data.tools.length - 1)) / 2;
  check("Generates 36 unique comparison pairs", pairCount === 36, `found ${pairCount}`);

  const slugs = new Set(data.tools.map((t) => t.slug));
  check("All tool slugs unique", slugs.size === data.tools.length);

  for (const tool of data.tools) {
    const okNums = tool.tiers.every(
      (t) =>
        Number.isFinite(t.monthlyPrice) &&
        Number.isFinite(t.annualMonthlyPrice) &&
        t.annualMonthlyPrice <= t.monthlyPrice &&
        t.includedMinutes > 0
    );
    check(`Valid tier pricing math: ${tool.slug}`, okNums);
  }

  const heygen = data.tools.find((t) => t.slug === "heygen");
  const hg30 = pickOptimal(heygen, { monthlyMinutes: 30, billing: "annual", requireCommercial: true });
  const hg60 = pickOptimal(heygen, { monthlyMinutes: 60, billing: "annual", requireCommercial: true });
  check(
    "HeyGen cost is monotonic (30m <= 60m)",
    hg30.cost <= hg60.cost && hg30.cost === 48,
    `30m=$${hg30.cost}, 60m=$${hg60.cost}`
  );

  const opus = data.tools.find((t) => t.slug === "opusclip");
  const opAnnual = pickOptimal(opus, { monthlyMinutes: 60, billing: "annual", requireCommercial: true });
  const opMonthly = pickOptimal(opus, { monthlyMinutes: 60, billing: "monthly", requireCommercial: true });
  check(
    "OpusClip annual ($14.50) vs monthly ($15) delta is $6/yr",
    Number(((opMonthly.cost - opAnnual.cost) * 12).toFixed(2)) === 6,
    `annual=$${opAnnual.cost}, monthly=$${opMonthly.cost}`
  );

  const eleven = data.tools.find((t) => t.slug === "elevenlabs");
  const elStarter = eleven.tiers.find((t) => t.name === "Starter");
  check(
    "ElevenLabs Starter voiceCloning matches highlights",
    elStarter.voiceCloning === true
  );

  const riv = data.tools.find((t) => t.slug === "riverside");
  const rivFallback = pickOptimal(riv, {
    monthlyMinutes: 60,
    billing: "annual",
    requireCommercial: true,
    requireVoiceCloning: true,
  });
  check(
    "Fallback never drops Commercial License to $0 Free tier",
    !rivFallback.meets && rivFallback.cost > 0,
    `cost=$${rivFallback.cost}, meets=${rivFallback.meets}`
  );
}

async function runHttpChecks() {
  console.log(`\n[2/2] Live HTTP Verification against ${BASE_URL}`);
  const pages = [
    "/",
    "/tools",
    "/compare",
    "/methodology",
    "/admin/status",
    "/tools/elevenlabs",
    "/compare/heygen-vs-synthesia",
    "/alternatives/opusclip",
    "/robots.txt",
    "/opengraph-image",
  ];

  for (const p of pages) {
    const res = await fetch(`${BASE_URL}${p}`);
    check(`GET ${p} -> 200`, res.status === 200, `got ${res.status}`);
    if (p === "/") {
      const html = await res.text();
      check("Home contains canonical tag", html.includes('rel="canonical"'));
      check("Home contains Custom Stack Builder", html.includes("Custom Creator Stack Builder"));
    }
    if (p === "/alternatives/opusclip") {
      const html = await res.text();
      check(
        "Alternatives separates adjacent tools clearly",
        html.includes("Adjacent &amp; Cross-Category") || html.includes("Adjacent & Cross-Category")
      );
    }
  }

  const sitemapRes = await fetch(`${BASE_URL}/sitemap.xml`);
  const sitemapXml = await sitemapRes.text();
  const locCount = (sitemapXml.match(/<loc>/g) || []).length;
  check("GET /sitemap.xml -> 200 & >= 74 URLs", sitemapRes.status === 200 && locCount >= 74, `locs=${locCount}`);

  const robotsRes = await fetch(`${BASE_URL}/robots.txt`);
  const robotsTxt = await robotsRes.text();
  check("robots.txt disallows /api/go/ and /admin/", robotsTxt.includes("/api/go/") && robotsTxt.includes("/admin/"));

  const revRes = await fetch(`${BASE_URL}/compare/synthesia-vs-heygen`, { redirect: "manual" });
  check(
    "Reversed compare URL permanently redirects to canonical",
    revRes.status === 308 && (revRes.headers.get("location") || "").includes("/compare/heygen-vs-synthesia"),
    `status=${revRes.status}, loc=${revRes.headers.get("location")}`
  );

  const expectedElevenPrefix = (process.env.AFF_URL_ELEVENLABS || "").trim() || "https://elevenlabs.io/";
  const goRes = await fetch(`${BASE_URL}/api/go/elevenlabs?src=qa_suite`, {
    redirect: "manual",
    headers: { "User-Agent": "CreatorCostAI-QA-Bot/1.0" },
  });
  check(
    "GET /api/go/elevenlabs -> 302 with noindex header",
    goRes.status === 302 &&
      (goRes.headers.get("x-robots-tag") || "").includes("noindex") &&
      (goRes.headers.get("location") || "").startsWith(expectedElevenPrefix),
    `status=${goRes.status}, loc=${goRes.headers.get("location")}, expectedPrefix=${expectedElevenPrefix}`
  );

  const compareSamples = [
    ["elevenlabs-vs-descript", "elevenlabs", "descript"],
    ["heygen-vs-synthesia", "heygen", "synthesia"],
    ["opusclip-vs-descript", "opusclip", "descript"],
  ];
  for (const [pairSlug, slugA, slugB] of compareSamples) {
    const cmpRes = await fetch(`${BASE_URL}/compare/${pairSlug}`);
    const cmpHtml = await cmpRes.text();
    const ldMatch = cmpHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    let hasFaqSchema = false;
    let faqCount = 0;
    if (ldMatch) {
      try {
        const parsed = JSON.parse(ldMatch[1]);
        const faqNode = Array.isArray(parsed?.["@graph"])
          ? parsed["@graph"].find((n) => n?.["@type"] === "FAQPage")
          : null;
        faqCount = Array.isArray(faqNode?.mainEntity) ? faqNode.mainEntity.length : 0;
        hasFaqSchema = faqCount >= 4;
      } catch {
        hasFaqSchema = false;
      }
    }
    const hasSticky =
      cmpHtml.includes(`data-sticky-compare-cta="${pairSlug}"`) &&
      cmpHtml.includes(`href="/api/go/${slugA}?src=sticky_compare_${pairSlug}"`) &&
      cmpHtml.includes(`href="/api/go/${slugB}?src=sticky_compare_${pairSlug}"`);
    check(
      `Compare ${pairSlug} has FAQPage JSON-LD (>=4 Qs) and sticky dual CTA`,
      cmpRes.status === 200 && hasFaqSchema && hasSticky,
      `status=${cmpRes.status}, faqCount=${faqCount}, hasSticky=${hasSticky}`
    );
  }

  const rawData = JSON.parse(await readFile(DATA_PATH, "utf8"));
  for (const tool of rawData.tools) {
    const altRes = await fetch(`${BASE_URL}/alternatives/${tool.slug}`);
    const altHtml = await altRes.text();
    const ldMatch = altHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    let listOk = false;
    let listCount = 0;
    if (ldMatch) {
      try {
        const parsed = JSON.parse(ldMatch[1]);
        const listNode = Array.isArray(parsed?.["@graph"])
          ? parsed["@graph"].find((n) => n?.["@type"] === "ItemList")
          : null;
        const elems = Array.isArray(listNode?.itemListElement) ? listNode.itemListElement : [];
        listCount = elems.length;
        listOk =
          listCount >= 3 &&
          elems.every((el) => el?.item?.["@type"] === "SoftwareApplication" && el?.item?.offers?.priceCurrency === "USD");
      } catch {
        listOk = false;
      }
    }
    const calcOk =
      altHtml.includes(`data-alternatives-calculator="${tool.slug}"`) &&
      altHtml.includes('type="range"') &&
      altHtml.includes('href="/api/go/');
    check(
      `Alternatives /alternatives/${tool.slug} has SoftwareApplication ItemList & calculator`,
      altRes.status === 200 && listOk && calcOk,
      `status=${altRes.status}, listCount=${listCount}, listOk=${listOk}, calcOk=${calcOk}`
    );
  }

  for (const tool of rawData.tools) {
    const toolRes = await fetch(`${BASE_URL}/tools/${tool.slug}`);
    const toolHtml = await toolRes.text();
    const ldMatch = toolHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    let offersOk = false;
    let offerCount = 0;
    if (ldMatch) {
      try {
        const parsed = JSON.parse(ldMatch[1]);
        const appNode = Array.isArray(parsed?.["@graph"])
          ? parsed["@graph"].find((n) => n?.["@type"] === "SoftwareApplication")
          : null;
        const offers = Array.isArray(appNode?.offers) ? appNode.offers : [];
        offerCount = offers.length;
        offersOk =
          offerCount >= 1 &&
          offers.every((o) => o?.["@type"] === "Offer" && o?.price !== undefined && o?.priceCurrency === "USD");
      } catch {
        offersOk = false;
      }
    }
    const planCalcOk =
      toolHtml.includes(`data-tool-plan-calculator="${tool.slug}"`) &&
      toolHtml.includes('aria-label="Monthly usage slider"') &&
      toolHtml.includes(`href="/api/go/${tool.slug}?src=tool_plan_`);
    check(
      `Tool /tools/${tool.slug} has plan calculator & SoftwareApplication offers[]`,
      toolRes.status === 200 && offersOk && planCalcOk,
      `status=${toolRes.status}, offerCount=${offerCount}, offersOk=${offersOk}, planCalcOk=${planCalcOk}`
    );
  }

  const hubRes = await fetch(`${BASE_URL}/compare`);
  const hubHtml = await hubRes.text();
  const hubLdMatch = hubHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  let hubListOk = false;
  let hubListCount = 0;
  if (hubLdMatch) {
    try {
      const parsed = JSON.parse(hubLdMatch[1]);
      const listNode = Array.isArray(parsed?.["@graph"])
        ? parsed["@graph"].find((n) => n?.["@type"] === "ItemList")
        : null;
      const elems = Array.isArray(listNode?.itemListElement) ? listNode.itemListElement : [];
      hubListCount = elems.length;
      hubListOk =
        hubListCount >= 36 &&
        elems.every(
          (el) =>
            el?.["@type"] === "ListItem" &&
            typeof el?.position === "number" &&
            typeof el?.name === "string" &&
            typeof el?.url === "string"
        );
    } catch {
      hubListOk = false;
    }
  }
  const hubUiOk =
    hubHtml.includes('data-compare-hub="true"') &&
    hubHtml.includes('data-compare-category="all"') &&
    hubHtml.includes('data-compare-category="voice"') &&
    hubHtml.includes('data-compare-usage-slider="true"') &&
    hubHtml.includes("?src=compare_hub_");
  check(
    "Compare hub /compare has filters, usage slider, affiliate CTAs & 36-item ItemList JSON-LD",
    hubRes.status === 200 && hubListOk && hubUiOk,
    `status=${hubRes.status}, hubListCount=${hubListCount}, hubListOk=${hubListOk}, hubUiOk=${hubUiOk}`
  );

  const homeCheckRes = await fetch(`${BASE_URL}/`);
  const homeCheckHtml = await homeCheckRes.text();
  const homeLdMatch = homeCheckHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  let homeListOk = false;
  let homeListCount = 0;
  if (homeLdMatch) {
    try {
      const parsed = JSON.parse(homeLdMatch[1]);
      const listNode = Array.isArray(parsed?.["@graph"])
        ? parsed["@graph"].find((n) => n?.["@type"] === "ItemList")
        : null;
      const elems = Array.isArray(listNode?.itemListElement) ? listNode.itemListElement : [];
      homeListCount = elems.length;
      homeListOk = homeListCount === 9;
    } catch {
      homeListOk = false;
    }
  }
  const homeStackOk =
    homeCheckHtml.includes('data-homepage-stack-calc="true"') &&
    homeCheckHtml.includes("?src=homepage_stack") &&
    homeCheckHtml.includes('aria-label="Creator stack output minutes"') &&
    homeCheckHtml.includes("aria-valuemin=") &&
    homeCheckHtml.includes("aria-valuemax=") &&
    homeCheckHtml.includes("aria-valuenow=") &&
    homeCheckHtml.includes('href="/stacks"') &&
    homeCheckHtml.includes('data-copy-quote="homepage-stack"') &&
    homeCheckHtml.includes('data-export-csv="homepage-stack"');
  check(
    "Home / has stack ROI calculator, nav /stacks, copy/CSV controls & 9-tool ItemList JSON-LD",
    homeCheckRes.status === 200 && homeListOk && homeStackOk,
    `status=${homeCheckRes.status}, homeListCount=${homeListCount}, homeListOk=${homeListOk}, homeStackOk=${homeStackOk}`
  );

  // Wave 2: /stacks hub and all 6 /stacks/[slug] pages
  const stacksData = JSON.parse(
    await readFile(path.resolve(__dirname, "..", "src", "data", "stacks.json"), "utf8")
  );
  const stacksHubRes = await fetch(`${BASE_URL}/stacks`);
  const stacksHubHtml = await stacksHubRes.text();
  const stacksHubLdMatch = stacksHubHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  let stacksHubListOk = false;
  if (stacksHubLdMatch) {
    try {
      const parsed = JSON.parse(stacksHubLdMatch[1]);
      const listNode = Array.isArray(parsed?.["@graph"])
        ? parsed["@graph"].find((n) => n?.["@type"] === "ItemList")
        : null;
      stacksHubListOk =
        Array.isArray(listNode?.itemListElement) && listNode.itemListElement.length === 10;
    } catch {
      stacksHubListOk = false;
    }
  }
  check(
    "Stacks hub /stacks -> 200 with data-stacks-hub and 10-item ItemList JSON-LD",
    stacksHubRes.status === 200 &&
      stacksHubHtml.includes('data-stacks-hub="true"') &&
      stacksHubListOk,
    `status=${stacksHubRes.status}, stacksHubListOk=${stacksHubListOk}`
  );

  for (const stack of stacksData.stacks) {
    const sRes = await fetch(`${BASE_URL}/stacks/${stack.slug}`);
    const sHtml = await sRes.text();
    const sLdMatch = sHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    let schemaOk = false;
    if (sLdMatch) {
      try {
        const parsed = JSON.parse(sLdMatch[1]);
        const graph = Array.isArray(parsed?.["@graph"]) ? parsed["@graph"] : [];
        const hasBreadcrumb = graph.some((n) => n?.["@type"] === "BreadcrumbList");
        const hasFaq = graph.some((n) => n?.["@type"] === "FAQPage" && Array.isArray(n?.mainEntity) && n.mainEntity.length >= 2);
        const listNode = graph.find((n) => n?.["@type"] === "ItemList");
        const hasApps =
          Array.isArray(listNode?.itemListElement) &&
          listNode.itemListElement.length >= 2 &&
          listNode.itemListElement.every((el) => el?.item?.["@type"] === "SoftwareApplication");
        schemaOk = hasBreadcrumb && hasFaq && hasApps;
      } catch {
        schemaOk = false;
      }
    }
    const uiOk =
      sHtml.includes(`data-stack-detail-calc="${stack.slug}"`) &&
      sHtml.includes(`data-export-csv="stack-${stack.slug}"`) &&
      sHtml.includes('data-ftc-disclosure="true"') &&
      sHtml.includes(`href="/api/go/`) &&
      sitemapXml.includes(`/stacks/${stack.slug}`);
    check(
      `Stack /stacks/${stack.slug} -> 200, JSON-LD, FTC, affiliate CTAs, CSV export & sitemap`,
      sRes.status === 200 && schemaOk && uiOk,
      `status=${sRes.status}, schemaOk=${schemaOk}, uiOk=${uiOk}`
    );
  }

  const elevenToolRes = await fetch(`${BASE_URL}/tools/elevenlabs`);
  const elevenToolHtml = await elevenToolRes.text();
  check(
    "Tool /tools/elevenlabs includes copy quote & CSV export controls",
    elevenToolRes.status === 200 &&
      elevenToolHtml.includes('data-copy-quote="tool-plan"') &&
      elevenToolHtml.includes('data-export-csv="tool-plan"')
  );

  // Release v3: Legal / E-E-A-T pages
  for (const legalPath of ["/about", "/privacy", "/terms", "/affiliate-disclosure"]) {
    const lRes = await fetch(`${BASE_URL}${legalPath}`);
    const lHtml = await lRes.text();
    const ok =
      lRes.status === 200 &&
      lHtml.includes('rel="canonical"') &&
      lHtml.includes('type="application/ld+json"') &&
      sitemapXml.includes(legalPath);
    check(`Legal page ${legalPath} -> 200, canonical, JSON-LD & sitemap`, ok, `status=${lRes.status}`);
  }

  // Release v3: /roi-calculator
  const roiRes = await fetch(`${BASE_URL}/roi-calculator`);
  const roiHtml = await roiRes.text();
  const roiLdMatch = roiHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  let roiSchemaOk = false;
  if (roiLdMatch) {
    try {
      const parsed = JSON.parse(roiLdMatch[1]);
      const graph = Array.isArray(parsed?.["@graph"]) ? parsed["@graph"] : [];
      roiSchemaOk =
        graph.some((n) => n?.["@type"] === "WebApplication") &&
        graph.some((n) => n?.["@type"] === "FAQPage");
    } catch {
      roiSchemaOk = false;
    }
  }
  check(
    "ROI Calculator /roi-calculator -> 200, JSON-LD, FTC, copy/CSV & sitemap",
    roiRes.status === 200 &&
      roiSchemaOk &&
      roiHtml.includes('data-roi-calculator="true"') &&
      roiHtml.includes('data-copy-quote="roi-calculator"') &&
      roiHtml.includes('data-export-csv="roi-calculator"') &&
      roiHtml.includes('data-ftc-disclosure="true"') &&
      sitemapXml.includes("/roi-calculator"),
    `status=${roiRes.status}, roiSchemaOk=${roiSchemaOk}`
  );

  // Release v3: Conspicuous FTC disclosure across core monetization routes
  for (const ftcPath of [
    "/",
    "/tools",
    "/tools/elevenlabs",
    "/compare",
    "/compare/heygen-vs-synthesia",
    "/alternatives/opusclip",
    "/stacks/faceless-youtube-under-50",
    "/roi-calculator",
  ]) {
    const fRes = await fetch(`${BASE_URL}${ftcPath}`);
    const fHtml = await fRes.text();
    check(
      `FTC disclosure present on ${ftcPath}`,
      fRes.status === 200 && fHtml.includes('data-ftc-disclosure="true"')
    );
  }

  // Release v3: POST /api/track bot & validation checks
  const trackBotRes = await fetch(`${BASE_URL}/api/track`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "CreatorCostAI-QA-Bot/1.0",
    },
    body: JSON.stringify({ slug: "synthesia", source: "qa_suite" }),
  });
  const trackBotJson = await trackBotRes.json();
  check(
    "POST /api/track (bot UA) -> 200 ok:true tracked:false",
    trackBotRes.status === 200 && trackBotJson.ok === true && trackBotJson.tracked === false,
    `status=${trackBotRes.status}, body=${JSON.stringify(trackBotJson)}`
  );

  const trackBadRes = await fetch(`${BASE_URL}/api/track`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ slug: "not-a-real-tool", source: "qa_suite" }),
  });
  check(
    "POST /api/track (invalid slug) -> 400",
    trackBadRes.status === 400,
    `status=${trackBadRes.status}`
  );

  const trackNullRes = await fetch(`${BASE_URL}/api/track`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "null",
  });
  check(
    "POST /api/track (JSON null payload) -> 400",
    trackNullRes.status === 400,
    `status=${trackNullRes.status}`
  );

  // Release v3: /admin/status analytics & noCloak badges
  const adminRes = await fetch(`${BASE_URL}/admin/status`);
  const adminHtml = await adminRes.text();
  check(
    "Admin /admin/status shows Top Converting Sources and No-Cloak status",
    adminRes.status === 200 &&
      adminHtml.includes("Top Converting Sources") &&
      adminHtml.includes("No-Cloak"),
    `status=${adminRes.status}`
  );

  // Release v3: Internal link integrity check on primary hub pages
  const internalHrefs = new Set();
  for (const seed of ["/", "/stacks", "/roi-calculator", "/about"]) {
    const seedRes = await fetch(`${BASE_URL}${seed}`);
    const seedHtml = await seedRes.text();
    for (const m of seedHtml.matchAll(/href="(\/[^"#?]*)"/g)) {
      const href = m[1];
      if (!href.startsWith("/api/") && !href.startsWith("/_next/") && href !== "/favicon.ico") {
        internalHrefs.add(href);
      }
    }
  }
  const brokenLinks = [];
  for (const href of internalHrefs) {
    const lRes = await fetch(`${BASE_URL}${href}`, { redirect: "manual" });
    if (lRes.status !== 200 && lRes.status !== 308) {
      brokenLinks.push(`${href} (${lRes.status})`);
    }
  }
  check(
    `Internal links across core hubs resolve (${internalHrefs.size} checked)`,
    brokenLinks.length === 0,
    `broken: ${brokenLinks.join(", ")}`
  );

  const cronSecret = (process.env.CRON_SECRET || "").trim();
  if (cronSecret) {
    const unauthCronRes = await fetch(`${BASE_URL}/api/cron/daily-report`);
    check(
      "GET /api/cron/daily-report (unauth) -> 401",
      unauthCronRes.status === 401,
      `got ${unauthCronRes.status}`
    );
    const authCronRes = await fetch(`${BASE_URL}/api/cron/daily-report?dryRun=1`, {
      headers: { Authorization: `Bearer ${cronSecret}` },
    });
    const authCronJson = await authCronRes.json();
    check(
      "GET /api/cron/daily-report?dryRun=1 (auth) -> 200 ok:true",
      authCronRes.status === 200 && authCronJson.ok === true && authCronJson.telegramStatus === "dry_run",
      `status=${authCronRes.status}, body=${JSON.stringify(authCronJson)}`
    );
  } else {
    const cronRes = await fetch(`${BASE_URL}/api/cron/daily-report?dryRun=1`);
    const cronJson = await cronRes.json();
    check("GET /api/cron/daily-report?dryRun=1 -> 200 ok:true", cronRes.status === 200 && cronJson.ok === true);
  }
}

async function main() {
  try {
    await runUnitChecks();
    await runHttpChecks();
  } catch (err) {
    failed += 1;
    console.error("QA runner exception:", err);
  }

  console.log(`\nQA Summary: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main();
