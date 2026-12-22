import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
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

function listRoutes(dir, base = dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      listRoutes(full, base, acc);
    } else if (/^(page|route|opengraph-image)\.(ts|tsx)$/.test(entry.name)) {
      const rel = path.relative(base, full).replace(/\\/g, "/");
      acc.push(rel);
    }
  }
  return acc.sort();
}

function runGit(cmd) {
  try {
    return execSync(cmd, { encoding: "utf8" }).trim();
  } catch (err) {
    return `(error running ${cmd}: ${err instanceof Error ? err.message : String(err)})`;
  }
}

loadEnvLocal();

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error("Missing GEMINI_API_KEY in environment or .env.local");
  process.exit(1);
}

const gitStatus = runGit("git status -s");
const gitDiffStat = runGit("git diff --stat");
const gitLog = runGit("git log -n 10 --oneline");
const routes = listRoutes(path.resolve(process.cwd(), "src", "app"));
const report = fs.existsSync("COACH_REPORT.md")
  ? fs.readFileSync("COACH_REPORT.md", "utf8")
  : "(No previous report yet — this is Round 1.)";

const prompt = `You are a pragmatic Growth, SEO & Product Coach for CreatorCostAI (Next.js 15 App Router, Tailwind CSS v4, TypeScript), an AI creator tool pricing calculator & comparison affiliate website (9 tools, 36 head-to-head comparison pairs, 9 alternatives pages, /tools, /compare, /methodology, /admin/status, /opengraph-image, /api/go/[slug], /api/cron/daily-report).

Your task: Propose EXACTLY ONE distinct, concrete, high-ROI improvement for the NEXT round (SEO, UX, affiliate conversion rate, or on-site revenue capture).

Strict rules:
- MUST be a new task NOT already completed in the git log or COACH_REPORT.md below.
- MUST be code-only / on-site, requiring NO external paid services, NO external accounts, NO API keys, NO DNS changes, and NO manual logins.
- MUST NOT break core pricing math in src/lib/calculator.ts or delete existing sitemap URLs.
- MUST be small enough to implement cleanly in ONE round and verify with \`npm run build\` and \`npm run qa\`.
- Output concisely in English or Vietnamese with:
  1. **Title** (one line)
  2. **Category** (SEO / UX / Conversion / Revenue)
  3. **Why it matters** (2 sentences max)
  4. **Exact implementation spec** (specific files to create/edit, user-facing behavior, mobile & desktop requirements)
  5. **QA verification check** (what to assert in scripts/qa-suite.mjs)

Current src/app routes:
${routes.map((r) => `- ${r}`).join("\n")}

Recent git log:
${gitLog || "(none)"}

Current git status:
${gitStatus || "(clean)"}

Current git diff --stat:
${gitDiffStat || "(none)"}

Previous COACH_REPORT.md:
${report}`;

const model = process.env.GEMINI_MODEL || "gemini-3.5-flash";
const res = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
  }
);

if (!res.ok) {
  const errText = await res.text();
  throw new Error(`Gemini API HTTP ${res.status} (${model}): ${errText.slice(0, 500)}`);
}

const data = await res.json();
const feedback = data?.candidates?.[0]?.content?.parts?.[0]?.text;
if (!feedback) {
  throw new Error(`Gemini API returned empty content: ${JSON.stringify(data).slice(0, 500)}`);
}

fs.writeFileSync("COACH_FEEDBACK.md", feedback, "utf8");
console.log(`Updated COACH_FEEDBACK.md using ${model} (${feedback.length} chars)`);
