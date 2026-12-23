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

const heygen15 = calcOptimal(toolMap.get("heygen"), 15, "annual", true, false);
const synth15 = calcOptimal(toolMap.get("synthesia"), 15, "annual", true, false);
const heygen60 = calcOptimal(toolMap.get("heygen"), 60, "annual", true, false);
const synth60 = calcOptimal(toolMap.get("synthesia"), 60, "annual", true, false);
const gap15 = Number((heygen15.monthlyCost - synth15.monthlyCost).toFixed(2));
const gap60 = Number((heygen60.monthlyCost - synth60.monthlyCost).toFixed(2));

const fmtItems = (items) =>
  items.map((i) => `${i.tool.name} ${i.tierName} (${money(i.monthlyCost)}/mo)`).join(" + ");

const fmtNames = (items) => items.map((i) => i.tool.name).join(" + ");

const md = `# CreatorCostAI — Zero-Cost Launch Assets

> **Generated deterministically from \`src/data/tools.json\` & \`src/data/stacks.json\` (verified \`${toolsData.lastUpdated}\`).**
> Re-run \`npm run generate-launch-assets\` whenever pricing changes so every number stays accurate.

---

## Part 1: 6 Value-First Reddit & X Posts

### Post 1 — r/NewTubers (Faceless YouTube Budget Breakdown)
**Title:** I normalized credit pools across 3 AI tools to see if a commercial-safe faceless YouTube stack fits under $50/mo

A lot of "AI YouTube stack" threads only quote entry-level headline prices that strip commercial licensing or run out of credits after 2 videos. I mapped out the exact tier math for **60 mins/month** of output with commercial rights turned ON across all 3 tools:

- ${yt.annualItems.map((i) => `**${i.tool.name} (${i.tierName}):** ${money(i.monthlyCost)}/mo annual (${i.includedMinutes.toLocaleString()}m allowance)`).join("\n- ")}

**Combined total:** **${money(yt.annualMonthlyTotal)}/mo** billed annually (vs **${money(yt.monthlyTotal)}/mo** month-to-month — annual saves **${money(yt.annualSavings)}/yr**).

Tradeoff to know: no AI avatar talking-head is included here because avatar minutes cost far more per minute than narration + B-roll. If you want to slide your own monthly minutes or export the CSV, here's the exact calculator preset: ${SITE_URL}/stacks/${yt.stack.slug}

---

### Post 2 — r/podcasting (240 mins/mo Remote Video Podcast Stack)
**Title:** Real monthly cost of a 4-episode AI video podcast stack (240 mins/mo, commercial rights)

If you publish weekly 60-minute episodes, 240 mins/mo is where pricing jumps get sneaky. Here's the breakdown I computed from official published tiers on annual billing:

- ${pod.annualItems.map((i) => `**${i.tool.name} (${i.tierName}):** ${money(i.monthlyCost)}/mo`).join("\n- ")}

**Total:** **${money(pod.annualMonthlyTotal)}/mo** annual (**${money(pod.monthlyTotal)}/mo** month-to-month, saving **${money(pod.annualSavings)}/yr** on annual).

Honest caveat: if you only cut a handful of clips per episode, you can skip OpusClip and rely on Riverside or Descript's built-in clipping to bring the bill down even further. Interactive breakdown: ${SITE_URL}/stacks/${pod.stack.slug}

---

### Post 3 — r/ContentCreators (Beginner Under-$30 Launch Stack)
**Title:** The leanest commercial-ready AI creator stack I found under $30/mo (30 mins/mo)

Free tiers are fine for testing, but almost all of them drop commercial licensing or slap watermarks on exports. If you're shipping 30 one-minute videos a month and want commercial rights from day one:

- ${fmtItems(starter.annualItems)}

**Total:** **${money(starter.annualMonthlyTotal)}/mo** billed annually (vs **${money(starter.monthlyTotal)}/mo** monthly — **${money(starter.annualSavings)}/yr** saved).

Check if your exact output crosses the next tier cliff before subscribing: ${SITE_URL}/stacks/${starter.stack.slug}

---

### Post 4 — r/TikTokCreators (120 mins/mo Short-Form Clipping Workflow)
**Title:** Pricing breakdown for clipping 2 hours of source footage into Shorts/Reels every month (<$50)

When comparing clipping stacks, people forget to add voice intros and clean audio/caption finishing. At **120 mins/month** on annual billing with commercial rights:

- ${clip.annualItems.map((i) => `**${i.tool.name} (${i.tierName}):** ${money(i.monthlyCost)}/mo`).join("\n- ")}

**Total:** **${money(clip.annualMonthlyTotal)}/mo** (saves **${money(clip.annualSavings)}/yr** vs **${money(clip.monthlyTotal)}/mo** month-to-month).

Interactive version with Markdown/CSV export: ${SITE_URL}/stacks/${clip.stack.slug}

---

### Post 5 — r/coursecreation (Solo Course Creator Stack vs Agency Avatars)
**Title:** How much an AI presenter + narration stack actually costs for 60 mins of course modules

For structured course lessons (60 mins/mo, commercial rights, annual billing), here's the math for Synthesia + Descript + Murf AI:

- ${fmtItems(course.annualItems)} = **${money(course.annualMonthlyTotal)}/mo** (vs **${money(course.monthlyTotal)}/mo** monthly, saving **${money(course.annualSavings)}/yr**).

Meanwhile, if an agency needs HeyGen + ElevenLabs voice cloning + Descript at the same 60 mins/mo volume, it jumps to **${money(agency.annualMonthlyTotal)}/mo** annual (**${money(agency.monthlyTotal)}/mo** monthly). Compare both blueprints before locking a retainer quote:
- Course Creator: ${SITE_URL}/stacks/${course.stack.slug}
- Agency Avatar & Voice: ${SITE_URL}/stacks/${agency.stack.slug}

---

### Post 6 — X / Twitter Thread (Multi-Tool Pricing Trap)
**Tweet 1/3:**
Most AI creator pricing pages hide the real $/minute behind credits and characters. I normalized 9 tools into actual minutes with commercial rights required. Here's what 3 real stacks actually cost/mo (annual billing):

**Tweet 2/3:**
• Starter (30m/mo): ${money(starter.annualMonthlyTotal)}/mo (${fmtNames(starter.annualItems)})
• Faceless YT (60m/mo): ${money(yt.annualMonthlyTotal)}/mo (${fmtNames(yt.annualItems)})
• Podcast (240m/mo): ${money(pod.annualMonthlyTotal)}/mo (${fmtNames(pod.annualItems)})

**Tweet 3/3:**
Paying month-to-month instead of annual adds ${money(starter.annualSavings)}–${money(pod.annualSavings)}/yr in pure overhead on those exact stacks. Try your own combo + export a CSV quote (free, no signup): ${SITE_URL}/?stack=elevenlabs%2Cinvideo-ai%2Copusclip&m=60&b=annual#homepage-stack

---

## Part 2: 5 Twenty-Second Screen-Recording Scripts (YouTube Shorts / TikTok / Reels)

### Script 1 — "Can you build a faceless YouTube stack under $50/mo?"
- **0–3s (Hook):** "Everyone says AI YouTube costs $150/month. Let's check the real math with commercial rights ON."
- **3–14s (Screen Action):** Open the Faceless YouTube stack page, drag the slider to **60 mins/mo**, toggle **Monthly → Annual**. Show the tool cards updating live: ${fmtItems(yt.annualItems)}.
- **14–18s (Reveal):** Zoom on **${money(yt.annualMonthlyTotal)}/mo** and **Save ${money(yt.annualSavings)}/year**.
- **18–20s (CTA):** "Link in bio to test your own monthly minutes."
- **Shareable URL:** ${SITE_URL}/stacks/${yt.stack.slug}?m=60&b=annual#stack-calculator

---

### Script 2 — "The cheapest commercial-ready stack under $30/mo"
- **0–3s (Hook):** "Stop relying on 3 free tiers that ban monetization. Here's the leanest paid stack under $30."
- **3–14s (Screen Action):** Open Zero-to-Launch stack, leave slider at **30 mins/mo**, highlight the green **Under $30/mo cap** badge and click **Copy Markdown** to show instant quote export.
- **14–18s (Reveal):** Show **${money(starter.annualMonthlyTotal)}/mo** total vs **${money(starter.monthlyTotal)}/mo** month-to-month.
- **18–20s (CTA):** "Grab the preset link below before you subscribe."
- **Shareable URL:** ${SITE_URL}/stacks/${starter.stack.slug}?m=30&b=annual#stack-calculator

---

### Script 3 — "Annual vs Monthly: how much are creators quietly losing?"
- **0–3s (Hook):** "One toggle changes this podcast stack bill by **${money(pod.annualSavings)} a year**."
- **3–14s (Screen Action):** Open the AI Podcast stack at **240 mins/mo**. Click **Monthly** (${money(pod.monthlyTotal)}/mo), then click **Annual** (${money(pod.annualMonthlyTotal)}/mo).
- **14–18s (Reveal):** Highlight **Save ${money(pod.annualSavings)}/year** banner and the **Export CSV** button.
- **18–20s (CTA):** "Check your own stack cost at the link in bio."
- **Shareable URL:** ${SITE_URL}/stacks/${pod.stack.slug}?m=240&b=annual#stack-calculator

---

### Script 4 — "HeyGen vs Synthesia pricing reality check"
- **0–3s (Hook):** "HeyGen starts ${money(gap15)}/month higher than Synthesia at 15 minutes — and at 60 minutes the gap widens to ${money(gap60)}/month."
- **3–14s (Screen Action):** Open the HeyGen vs Synthesia comparison page, drag the workload slider from **15m → 60m**, pause as the verdict bar updates (${money(heygen15.monthlyCost)} vs ${money(synth15.monthlyCost)} at 15m; ${money(heygen60.monthlyCost)} vs ${money(synth60.monthlyCost)} at 60m annual).
- **14–18s (Reveal):** Scroll slightly to trigger the sticky comparison bar showing the exact **${money(gap60)}/mo** (${money(gap60 * 12)}/yr) difference at 60m.
- **18–20s (CTA):** "Compare all 36 AI tool pairs via the link below."
- **Shareable URL:** ${SITE_URL}/compare/heygen-vs-synthesia

---

### Script 5 — "Agency pricing trap: avatar + voice cloning math"
- **0–3s (Hook):** "Quoting a client retainer for AI avatar ads without checking credit math? Watch this."
- **3–14s (Screen Action):** Open the Agency Avatar & Voice stack (**60 mins/mo**, voice cloning enabled). Show the per-tool breakdown (${fmtItems(agency.annualItems)}) and click **Export CSV**.
- **14–18s (Reveal):** Zoom on **${money(agency.annualMonthlyTotal)}/mo** (${money(agency.annualMonthlyTotal * 12)}/yr) overhead before margin.
- **18–20s (CTA):** "Download the exact CSV quote from the link in bio."
- **Shareable URL:** ${SITE_URL}/stacks/${agency.stack.slug}?m=60&b=annual#stack-calculator
`;

mkdirSync(path.join(ROOT, "marketing"), { recursive: true });
const outPath = path.join(ROOT, "marketing", "LAUNCH_ASSETS.md");
writeFileSync(outPath, md, "utf8");
console.log(`Generated ${outPath} (${md.length} chars)`);
