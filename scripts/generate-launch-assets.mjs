import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SITE_URL = "https://creator-ai-calc-lv1o.vercel.app";

const toolsData = JSON.parse(readFileSync(path.join(ROOT, "src", "data", "tools.json"), "utf8"));
const stacksData = JSON.parse(readFileSync(path.join(ROOT, "src", "data", "stacks.json"), "utf8"));
const toolMap = new Map(toolsData.tools.map((t) => [t.slug, t]));

function money(val) {
  return `$${Number(val).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function calcOptimal(tool, minutes, billing, requireCommercial, requireVoiceCloning) {
  const exact = tool.tiers.filter((t) => {
    if (requireCommercial && !t.commercial) return false;
    if (requireVoiceCloning && !t.voiceCloning) return false;
    return true;
  });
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
  let bestTier = pool[0];
  let bestPacks = 1;

  for (const t of pool.filter((x) => x.includedMinutes >= minutes)) {
    const c = priceOf(t);
    if (c < bestCost || (c === bestCost && t.includedMinutes > bestIncluded)) {
      bestCost = c;
      bestIncluded = t.includedMinutes;
      bestTier = t;
      bestPacks = 1;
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
      bestTier = t;
      bestPacks = packs;
    }
  }

  return {
    tool,
    tierName: `${bestTier.name}${bestPacks > 1 ? ` ×${bestPacks}` : ""}`,
    monthlyCost: Number(bestCost.toFixed(2)),
    includedMinutes: bestIncluded,
  };
}

function evaluateStack(slug) {
  const stack = stacksData.stacks.find((s) => s.slug === slug);
  if (!stack) throw new Error(`Unknown stack: ${slug}`);
  const annualItems = stack.toolSlugs.map((s) => {
    const tool = toolMap.get(s);
    return calcOptimal(
      tool,
      stack.defaultMinutes,
      "annual",
      Boolean(stack.requireCommercial),
      Boolean(stack.requireVoiceCloning && tool.category === "voice")
    );
  });
  const monthlyItems = stack.toolSlugs.map((s) => {
    const tool = toolMap.get(s);
    return calcOptimal(
      tool,
      stack.defaultMinutes,
      "monthly",
      Boolean(stack.requireCommercial),
      Boolean(stack.requireVoiceCloning && tool.category === "voice")
    );
  });
  const annualMonthlyTotal = Number(
    annualItems.reduce((sum, i) => sum + i.monthlyCost, 0).toFixed(2)
  );
  const monthlyTotal = Number(
    monthlyItems.reduce((sum, i) => sum + i.monthlyCost, 0).toFixed(2)
  );
  const annualSavings = Number(Math.max(0, (monthlyTotal - annualMonthlyTotal) * 12).toFixed(2));
  return { stack, annualItems, annualMonthlyTotal, monthlyTotal, annualSavings };
}

const yt = evaluateStack("faceless-youtube-under-50");
const pod = evaluateStack("cheapest-ai-podcast-stack");
const clip = evaluateStack("short-form-clipping-stack");
const course = evaluateStack("solo-course-creator-stack");
const agency = evaluateStack("agency-avatar-voice-stack");
const starter = evaluateStack("zero-to-launch-under-30");
const saas = evaluateStack("b2b-saas-demo-stack");
const elearn = evaluateStack("corporate-training-elearning-stack");
const dub = evaluateStack("multilingual-dubbing-stack");
const fullAgency = evaluateStack("agency-client-video-stack");

const heygen15 = calcOptimal(toolMap.get("heygen"), 15, "annual", true, false);
const synth15 = calcOptimal(toolMap.get("synthesia"), 15, "annual", true, false);
const heygen60 = calcOptimal(toolMap.get("heygen"), 60, "annual", true, false);
const synth60 = calcOptimal(toolMap.get("synthesia"), 60, "annual", true, false);
const gap15 = Number((heygen15.monthlyCost - synth15.monthlyCost).toFixed(2));
const gap60 = Number((heygen60.monthlyCost - synth60.monthlyCost).toFixed(2));

const ytBreakEven5 = Math.ceil((yt.annualMonthlyTotal / 5) * 1000);
const starterBreakEven5 = Math.ceil((starter.annualMonthlyTotal / 5) * 1000);
const agencyBreakEven500 = Math.ceil(agency.annualMonthlyTotal / 500);
const fullAgencyBreakEven750 = Math.ceil(fullAgency.annualMonthlyTotal / 750);

const fmtItems = (items) =>
  items.map((i) => `${i.tool.name} ${i.tierName} (${money(i.monthlyCost)}/mo)`).join(" + ");

const fmtNames = (items) => items.map((i) => i.tool.name).join(" + ");

const ftcOnScreen = "Affiliate links on site — we may earn a commission at no extra cost to you.";
const ftcSpoken = "Note: the free calculator site uses affiliate links that help keep it free, at zero extra cost to you.";

const md = `# CreatorCostAI — Zero-Cost Launch Assets (Release v3)

> **Generated deterministically from \`src/data/tools.json\` & \`src/data/stacks.json\` (verified \`${toolsData.lastUpdated}\`).**
> Re-run \`npm run generate-launch-assets\` after any pricing update so every figure stays 100% accurate.

---

## Part 1: 10 Value-First Posts (Reddit / X / IndieHackers)

### Post 1 — r/NewTubers (Faceless YouTube Under $50/mo)
**Title:** I normalized credit pools across 3 AI tools to verify a commercial-safe faceless YouTube stack under $50/mo

A lot of "AI YouTube stack" threads only quote free or headline prices that drop commercial licensing. Here's the real tier math for **60 mins/month** with commercial rights active on every tool:

- ${yt.annualItems.map((i) => `**${i.tool.name} (${i.tierName}):** ${money(i.monthlyCost)}/mo annual (${i.includedMinutes.toLocaleString()}m allowance)`).join("\n- ")}

**Combined total:** **${money(yt.annualMonthlyTotal)}/mo** billed annually (vs **${money(yt.monthlyTotal)}/mo** monthly — annual saves **${money(yt.annualSavings)}/yr**). At a $5 RPM, break-even is roughly **${ytBreakEven5.toLocaleString()} monetized views/mo**.

Caveat: no AI avatar talking-head is included here because avatar minutes cost significantly more than narration + B-roll. Interactive calculator (includes affiliate links, free to use): ${SITE_URL}/stacks/${yt.stack.slug}

---

### Post 2 — r/podcasting (240 mins/mo Video Podcast Stack)
**Title:** Real monthly cost of a weekly AI video podcast stack (240 mins/mo, commercial rights)

Weekly 60-minute episodes put you right at 240 mins/mo. Based on published vendor tiers (annual billing):

- ${pod.annualItems.map((i) => `**${i.tool.name} (${i.tierName}):** ${money(i.monthlyCost)}/mo`).join("\n- ")}

**Total:** **${money(pod.annualMonthlyTotal)}/mo** annual (saves **${money(pod.annualSavings)}/yr** vs **${money(pod.monthlyTotal)}/mo** month-to-month).

Honest tip: if you only pull 3–5 clips per episode, you can rely on Riverside or Descript's built-in clipping and skip OpusClip. Interactive breakdown (site contains affiliate links at no extra cost to you): ${SITE_URL}/stacks/${pod.stack.slug}

---

### Post 3 — r/ContentCreators (Zero-to-Launch Stack Under $30/mo)
**Title:** Leanest commercial-ready AI creator stack under $30/mo (30 mins/mo)

Free tiers are great for testing, but most revoke commercial rights or add watermarks. For 30 one-minute monetized videos per month:

- ${fmtItems(starter.annualItems)}

**Total:** **${money(starter.annualMonthlyTotal)}/mo** annual (vs **${money(starter.monthlyTotal)}/mo** monthly — **${money(starter.annualSavings)}/yr** saved). Break-even at $5 RPM is ~**${starterBreakEven5.toLocaleString()} views/mo**.

Full preset + CSV export (site contains affiliate links at no extra cost to you): ${SITE_URL}/stacks/${starter.stack.slug}

---

### Post 4 — r/TikTokCreators (120 mins/mo Short-Form Clipping Workflow)
**Title:** Real cost breakdown for clipping 2 hours of source footage into Shorts/Reels/TikToks every month

At **120 mins/month** with commercial rights:

- ${clip.annualItems.map((i) => `**${i.tool.name} (${i.tierName}):** ${money(i.monthlyCost)}/mo`).join("\n- ")}

**Total:** **${money(clip.annualMonthlyTotal)}/mo** annual (saves **${money(clip.annualSavings)}/yr** vs **${money(clip.monthlyTotal)}/mo** monthly).

Interactive stack calculator (site contains affiliate links at no extra cost to you): ${SITE_URL}/stacks/${clip.stack.slug}

---

### Post 5 — r/coursecreation (Solo Course Creator Stack)
**Title:** What 60 mins/mo of AI presenter + narrated course modules actually costs

Using official published plans (annual billing, commercial rights):

- ${fmtItems(course.annualItems)} = **${money(course.annualMonthlyTotal)}/mo** (saves **${money(course.annualSavings)}/yr** vs **${money(course.monthlyTotal)}/mo** monthly).

Synthesia fits slide-based modules cleanly, while Descript handles screen recordings and Murf AI handles voice-only slide decks. Note: stacks requiring >3 seats may qualify for custom Enterprise pricing. Preset link (site contains affiliate links at no extra cost to you): ${SITE_URL}/stacks/${course.stack.slug}

---

### Post 6 — r/SaaS / IndieHackers (B2B SaaS Product Demo Stack)
**Title:** Replacing studio reshoots for weekly SaaS changelog & onboarding videos — exact monthly math

For teams shipping **60 mins/month** of product walkthroughs and release explainers with commercial rights:

- ${fmtItems(saas.annualItems)}

**Total:** **${money(saas.annualMonthlyTotal)}/mo** annual (**${money(saas.annualMonthlyTotal * 12)}/yr**), saving **${money(saas.annualSavings)}/yr** vs **${money(saas.monthlyTotal)}/mo** month-to-month.

Rankings are strictly math-based from published pricing pages (note: the linked calculator site contains affiliate links at no extra cost to you). Multi-seat stacks (>3 seats) may map to custom Enterprise plans. Breakdown + CSV export for budget approval: ${SITE_URL}/stacks/${saas.stack.slug}

---

### Post 7 — r/instructionaldesign (Corporate Training & eLearning Stack)
**Title:** Costing 120 mins/mo of corporate training & compliance videos across AI tools

When L&D volume hits **2 hours/month**, tier cliffs matter:

- ${elearn.annualItems.map((i) => `**${i.tool.name} (${i.tierName}):** ${money(i.monthlyCost)}/mo`).join("\n- ")}

**Total:** **${money(elearn.annualMonthlyTotal)}/mo** annual (vs **${money(elearn.monthlyTotal)}/mo** monthly — **${money(elearn.annualSavings)}/yr** saved).

Adjust your exact training minutes and export a Markdown quote (multi-seat stacks >3 seats may use custom Enterprise billing; site contains affiliate links at no extra cost to you): ${SITE_URL}/stacks/${elearn.stack.slug}

---

### Post 8 — r/youtubers (Multilingual AI Dubbing & Localization Stack)
**Title:** Pricing check before localizing English videos with AI voice cloning + lip-sync (120 mins/mo)

Localization can unlock higher aggregate reach, but avatar lip-sync compute dominates the bill:

- ${dub.annualItems.map((i) => `**${i.tool.name} (${i.tierName}):** ${money(i.monthlyCost)}/mo`).join("\n- ")}

**Total:** **${money(dub.annualMonthlyTotal)}/mo** annual (vs **${money(dub.monthlyTotal)}/mo** monthly — **${money(dub.annualSavings)}/yr** saved). Practical tip: localize only your top-20% proven videos first, and check Enterprise plans when needing >3 seats. Link (site contains affiliate links at no extra cost to you): ${SITE_URL}/stacks/${dub.stack.slug}

---

### Post 9 — r/marketing / Agency Freelancers (Full-Service Agency Stack)
**Title:** Before quoting your next AI video retainer, check this 240 mins/mo software overhead breakdown

At **240 mins/month** across client podcasts, social clips, voice cloning, and avatar ads:

- ${fullAgency.annualItems.map((i) => `**${i.tool.name} (${i.tierName}):** ${money(i.monthlyCost)}/mo`).join("\n- ")}

**Total:** **${money(fullAgency.annualMonthlyTotal)}/mo** annual (**${money(fullAgency.monthlyTotal)}/mo** monthly, saving **${money(fullAgency.annualSavings)}/yr**). At a $750/mo client retainer, just **${fullAgencyBreakEven750} client${fullAgencyBreakEven750 === 1 ? "" : "s"}** covers the entire stack (check vendor Enterprise rates for >3 seats). Check your own retainer margin in the ROI calculator (site contains affiliate links at no extra cost to you): ${SITE_URL}/roi-calculator?mode=agency&stack=${fullAgency.stack.slug}&m=240&b=annual&price=750&clients=2#roi-calculator

---

### Post 10 — X / Twitter Thread (Creator ROI & Break-Even Reality Check)
**Tweet 1/3:**
Most creators guess whether AI subscriptions pay for themselves. I normalized 9 tools into real $/minute and built a free break-even ROI calculator (zero signup). Here are 3 real benchmarks (annual billing, commercial rights):

**Tweet 2/3:**
• Starter (${fmtNames(starter.annualItems)}): ${money(starter.annualMonthlyTotal)}/mo → ~${starterBreakEven5.toLocaleString()} views/mo @ $5 RPM
• Faceless YT (${fmtNames(yt.annualItems)}): ${money(yt.annualMonthlyTotal)}/mo → ~${ytBreakEven5.toLocaleString()} views/mo @ $5 RPM
• Agency Avatar & Voice (${fmtNames(agency.annualItems)}): ${money(agency.annualMonthlyTotal)}/mo → ${agencyBreakEven500} client @ $500/mo

**Tweet 3/3:**
Test your own RPM or client retainer and export a CSV quote here (site contains affiliate links): ${SITE_URL}/roi-calculator

---

## Part 2: 10 Short-Form Video Scripts (20–30s, YouTube Shorts / TikTok / Reels)

### Script 1 — "Can a faceless YouTube stack really stay under $50/mo?"
- **0–3s (Hook):** "Everyone claims AI YouTube costs $150/month. Let's check the real math with commercial rights ON."
- **3–18s (Screen Action):** Open the Faceless YouTube stack at **60 mins/mo**, toggle **Monthly → Annual**, showing ${fmtItems(yt.annualItems)}.
- **18–25s (Reveal):** Zoom on **${money(yt.annualMonthlyTotal)}/mo** and **Save ${money(yt.annualSavings)}/year** — break-even ~**${ytBreakEven5.toLocaleString()} views/mo** at $5 RPM.
- **25–30s (CTA):** "Test your own monthly minutes via the link in bio."
- **Shareable URL:** ${SITE_URL}/stacks/${yt.stack.slug}?m=60&b=annual#stack-calculator
- **FTC On-Screen Text:** ${ftcOnScreen}
- **FTC Spoken Line:** ${ftcSpoken}

---

### Script 2 — "Leanest commercial-ready AI stack under $30/mo"
- **0–3s (Hook):** "Stop relying on 3 free tiers that ban monetization. Here's the leanest paid stack under $30."
- **3–18s (Screen Action):** Open Zero-to-Launch stack at **30 mins/mo**, highlight the **Under $30/mo cap** badge, click **Copy Markdown**.
- **18–25s (Reveal):** Show **${money(starter.annualMonthlyTotal)}/mo** annual vs **${money(starter.monthlyTotal)}/mo** monthly.
- **25–30s (CTA):** "Grab this exact preset below before subscribing."
- **Shareable URL:** ${SITE_URL}/stacks/${starter.stack.slug}?m=30&b=annual#stack-calculator
- **FTC On-Screen Text:** ${ftcOnScreen}
- **FTC Spoken Line:** ${ftcSpoken}

---

### Script 3 — "One toggle saves ${money(pod.annualSavings)}/yr on AI podcasts"
- **0–3s (Hook):** "One billing toggle changes this podcast stack by **${money(pod.annualSavings)} a year**."
- **3–18s (Screen Action):** Open the AI Podcast stack at **240 mins/mo**. Switch **Monthly** (${money(pod.monthlyTotal)}/mo) → **Annual** (${money(pod.annualMonthlyTotal)}/mo).
- **18–25s (Reveal):** Zoom on the **Save ${money(pod.annualSavings)}/year** callout and click **Export CSV**.
- **25–30s (CTA):** "Check your own show volume at the link in bio."
- **Shareable URL:** ${SITE_URL}/stacks/${pod.stack.slug}?m=240&b=annual#stack-calculator
- **FTC On-Screen Text:** ${ftcOnScreen}
- **FTC Spoken Line:** ${ftcSpoken}

---

### Script 4 — "HeyGen vs Synthesia pricing gap at 15m vs 60m"
- **0–3s (Hook):** "HeyGen starts ${money(gap15)}/month higher than Synthesia at 15 minutes — and at 60 minutes the gap widens to ${money(gap60)}/month."
- **3–18s (Screen Action):** Open HeyGen vs Synthesia, slide from **15m → 60m** annual billing (${money(heygen15.monthlyCost)} vs ${money(synth15.monthlyCost)} → ${money(heygen60.monthlyCost)} vs ${money(synth60.monthlyCost)}).
- **18–25s (Reveal):** Scroll slightly to trigger the sticky comparison bar showing **${money(gap60)}/mo** (**${money(gap60 * 12)}/yr**) difference.
- **25–30s (CTA):** "Compare all 36 AI tool pairs via the link below."
- **Shareable URL:** ${SITE_URL}/compare/heygen-vs-synthesia
- **FTC On-Screen Text:** ${ftcOnScreen}
- **FTC Spoken Line:** ${ftcSpoken}

---

### Script 5 — "How many views to break even on your AI stack?"
- **0–3s (Hook):** "Before paying for AI tools, check how many YouTube views it takes just to break even."
- **3–18s (Screen Action):** Open \`/roi-calculator\`, pick **Faceless YouTube**, set **RPM = $5**, **Views = 50,000**.
- **18–25s (Reveal):** Highlight **${ytBreakEven5.toLocaleString()} views/mo** break-even vs **${money(yt.annualMonthlyTotal)}/mo** cost.
- **25–30s (CTA):** "Plug in your niche RPM free via the link in bio."
- **Shareable URL:** ${SITE_URL}/roi-calculator?mode=rpm&stack=${yt.stack.slug}&m=60&b=annual&rpm=5&views=50000#roi-calculator
- **FTC On-Screen Text:** ${ftcOnScreen}
- **FTC Spoken Line:** ${ftcSpoken}

---

### Script 6 — "Clipping 2 hours of footage a month under $50"
- **0–3s (Hook):** "Want daily TikToks and Reels without paying $100/month in subscriptions?"
- **3–18s (Screen Action):** Open the Short-Form Clipping stack at **120 mins/mo**, show ${fmtItems(clip.annualItems)}.
- **18–25s (Reveal):** Highlight **${money(clip.annualMonthlyTotal)}/mo** annual total and **${money(clip.annualSavings)}/yr** savings.
- **25–30s (CTA):** "Open the preset link below to test higher volume."
- **Shareable URL:** ${SITE_URL}/stacks/${clip.stack.slug}?m=120&b=annual#stack-calculator
- **FTC On-Screen Text:** ${ftcOnScreen}
- **FTC Spoken Line:** ${ftcSpoken}

---

### Script 7 — "B2B SaaS demo stack vs booking a studio reshoot"
- **0–3s (Hook):** "Still reshooting product demos every time your UI changes? Look at this stack cost."
- **3–18s (Screen Action):** Open B2B SaaS Demo stack (**60 mins/mo**, annual billing), show ${fmtItems(saas.annualItems)}.
- **18–25s (Reveal):** Zoom on **${money(saas.annualMonthlyTotal)}/mo** (**${money(saas.annualMonthlyTotal * 12)}/yr**) and click **Export CSV**.
- **25–30s (CTA):** "Download the exact CSV for your team at the link below."
- **Shareable URL:** ${SITE_URL}/stacks/${saas.stack.slug}?m=60&b=annual#stack-calculator
- **FTC On-Screen Text:** ${ftcOnScreen}
- **FTC Spoken Line:** ${ftcSpoken}

---

### Script 8 — "Corporate training AI video cost at 2 hours/month"
- **0–3s (Hook):** "Here's what 120 minutes a month of AI training videos actually costs across 3 tools."
- **3–18s (Screen Action):** Open Corporate eLearning stack (**120 mins/mo**), point out **Synthesia + Murf AI + Descript** tier breakdown.
- **18–25s (Reveal):** Show **${money(elearn.annualMonthlyTotal)}/mo** annual vs **${money(elearn.monthlyTotal)}/mo** monthly.
- **25–30s (CTA):** "Try your team's monthly minutes at the link in bio."
- **Shareable URL:** ${SITE_URL}/stacks/${elearn.stack.slug}?m=120&b=annual#stack-calculator
- **FTC On-Screen Text:** ${ftcOnScreen}
- **FTC Spoken Line:** ${ftcSpoken}

---

### Script 9 — "Multilingual AI dubbing reality check (120 mins/mo)"
- **0–3s (Hook):** "Before translating your whole channel with AI dubbing, check this cost first."
- **3–18s (Screen Action):** Open Multilingual Dubbing stack (**120 mins/mo**, voice cloning ON), scroll across **${fmtNames(dub.annualItems)}**.
- **18–25s (Reveal):** Show **${money(dub.annualMonthlyTotal)}/mo** and explain localizing top-20% videos first.
- **25–30s (CTA):** "Run your own volume math at the link below."
- **Shareable URL:** ${SITE_URL}/stacks/${dub.stack.slug}?m=120&b=annual#stack-calculator
- **FTC On-Screen Text:** ${ftcOnScreen}
- **FTC Spoken Line:** ${ftcSpoken}

---

### Script 10 — "Agency retainer math: 1 client pays for the whole AI stack"
- **0–3s (Hook):** "Quoting client video retainers without checking AI software overhead? Watch this."
- **3–18s (Screen Action):** Open \`/roi-calculator\` in **Freelancer / Agency** mode, choose **Agency Client Video (240m/mo)**, enter **$750/client**.
- **18–25s (Reveal):** Show **${money(fullAgency.annualMonthlyTotal)}/mo** software cost and **${fullAgencyBreakEven750} client${fullAgencyBreakEven750 === 1 ? "" : "s"}/mo** break-even target.
- **25–30s (CTA):** "Export your client margin quote via the link in bio."
- **Shareable URL:** ${SITE_URL}/roi-calculator?mode=agency&stack=${fullAgency.stack.slug}&m=240&b=annual&price=750&clients=2#roi-calculator
- **FTC On-Screen Text:** ${ftcOnScreen}
- **FTC Spoken Line:** ${ftcSpoken}
`;

mkdirSync(path.join(ROOT, "marketing"), { recursive: true });
const outPath = path.join(ROOT, "marketing", "LAUNCH_ASSETS.md");
writeFileSync(outPath, md, "utf8");
console.log(`Generated ${outPath} (${md.length} chars)`);
