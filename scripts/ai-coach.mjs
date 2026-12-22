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

loadEnvLocal();

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error("Missing GEMINI_API_KEY in environment or .env.local");
  process.exit(1);
}

const diff = execSync("git status -s && git diff --stat", { encoding: "utf8" });
const report = fs.existsSync("COACH_REPORT.md")
  ? fs.readFileSync("COACH_REPORT.md", "utf8")
  : "(No previous report yet — this is round 1.)";

const prompt = `Bạn là Growth & Product Coach cho website affiliate CreatorCostAI (Next.js 15, Tailwind, TypeScript).
Dựa trên thay đổi gần nhất và báo cáo dưới đây, hãy chỉ ra đúng 1 hạng mục ưu tiên cao nhất tiếp theo (SEO, UX, hoặc tỷ lệ chuyển đổi Affiliate) có thể code xong trong 1 vòng và kiểm chứng được bằng npm run build & npm run qa.

Git status/diff:
${diff || "(clean)"}

Báo cáo từ Worker:
${report}`;

const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const res = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
  {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
  }
);

const data = await res.json();
const feedback = data?.candidates?.[0]?.content?.parts?.[0]?.text;
if (!feedback) {
  throw new Error(`Gemini API error: ${JSON.stringify(data)}`);
}

fs.writeFileSync("COACH_FEEDBACK.md", feedback, "utf8");
console.log("Updated COACH_FEEDBACK.md");
