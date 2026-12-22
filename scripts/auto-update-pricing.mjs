import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.resolve(__dirname, "..", "src", "data", "tools.json");
const DRY_RUN = process.argv.includes("--dry-run");
const ALLOWED_CATEGORIES = new Set(["voice", "avatar", "clipping", "editing"]);

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function stripHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 24000);
}

function validateDataset(data) {
  const errors = [];
  if (!data || typeof data !== "object") return ["Dataset root must be an object"];
  if (!Array.isArray(data.tools) || data.tools.length === 0) {
    return ["Dataset.tools must be a non-empty array"];
  }
  const slugs = new Set();
  for (const tool of data.tools) {
    if (!tool.slug || !tool.name || !tool.pricingUrl) {
      errors.push(`Tool missing slug/name/pricingUrl: ${JSON.stringify(tool.slug)}`);
      continue;
    }
    if (!ALLOWED_CATEGORIES.has(tool.category)) {
      errors.push(`Tool ${tool.slug} has invalid category: ${tool.category}`);
    }
    if (slugs.has(tool.slug)) errors.push(`Duplicate slug: ${tool.slug}`);
    slugs.add(tool.slug);
    if (!Array.isArray(tool.tiers) || tool.tiers.length === 0) {
      errors.push(`Tool ${tool.slug} has no tiers`);
      continue;
    }
    for (const tier of tool.tiers) {
      if (
        !Number.isFinite(tier.monthlyPrice) ||
        tier.monthlyPrice < 0 ||
        !Number.isFinite(tier.annualMonthlyPrice) ||
        tier.annualMonthlyPrice < 0 ||
        !Number.isFinite(tier.includedMinutes) ||
        tier.includedMinutes <= 0
      ) {
        errors.push(`Invalid pricing numbers in ${tool.slug} / ${tier.name}`);
      } else if (tier.annualMonthlyPrice > tier.monthlyPrice) {
        errors.push(`Annual price exceeds monthly price in ${tool.slug} / ${tier.name}`);
      }
    }
  }
  return errors;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 10000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchPricingText(url) {
  try {
    const res = await fetchWithTimeout(
      url,
      {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; CreatorCostAI-PriceChecker/1.0)",
        },
      },
      12000
    );
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
    const html = await res.text();
    const text = stripHtml(html);
    if (text.length < 250) {
      return { ok: false, error: "Client-rendered/insufficient text" };
    }
    return { ok: true, text };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

async function checkWithGemini(tool, pageText, apiKey) {
  const prompt = [
    `You are a strict SaaS pricing verifier. Compare the current tiers for "${tool.name}" against the scraped pricing page text below.`,
    `Return ONLY valid JSON matching: {"changed": boolean, "summary": string, "updates": [{"tierName": string, "monthlyPrice": number, "annualMonthlyPrice": number}]}`,
    `If the page text is incomplete, blocked, or matches current prices, return {"changed": false, "summary": "No verified change", "updates": []}.`,
    `Never invent negative, missing, or absurd prices. Only report changes explicitly stated in the page text.`,
    `Current tiers: ${JSON.stringify(tool.tiers.map((t) => ({ name: t.name, monthlyPrice: t.monthlyPrice, annualMonthlyPrice: t.annualMonthlyPrice })))}`,
    `Scraped text:\n${pageText}`,
  ].join("\n\n");

  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const res = await fetchWithTimeout(
    endpoint,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0,
          responseMimeType: "application/json",
        },
      }),
    },
    15000
  );

  if (!res.ok) {
    throw new Error(`Gemini HTTP ${res.status}`);
  }
  const payload = await res.json();
  const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
  return JSON.parse(rawText);
}

function isPlausiblePriceDelta(oldVal, newVal) {
  if (!Number.isFinite(newVal) || newVal < 0 || newVal > 5000) return false;
  if (oldVal === 0) return newVal <= 200;
  const ratio = newVal / oldVal;
  // Guardrail against LLM hallucinations (e.g. $29 -> $2 or $2900)
  return ratio >= 0.3 && ratio <= 3.0;
}

async function sendTelegram(message) {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) return false;
  try {
    const res = await fetchWithTimeout(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        }),
      },
      8000
    );
    return res.ok;
  } catch {
    return false;
  }
}

async function main() {
  const raw = await readFile(DATA_PATH, "utf8");
  const dataset = JSON.parse(raw);

  const errors = validateDataset(dataset);
  if (errors.length > 0) {
    console.error("Schema validation failed:\n" + errors.join("\n"));
    process.exit(1);
  }

  const toolCount = dataset.tools.length;
  const pairCount = (toolCount * (toolCount - 1)) / 2;

  if (DRY_RUN) {
    console.log(`[DRY RUN] Dataset valid: ${toolCount} tools, ${pairCount} comparison pairs.`);
    console.log(`[DRY RUN] Last updated: ${dataset.lastUpdated}`);
    for (const tool of dataset.tools) {
      console.log(`  - ${tool.name} (${tool.slug}): ${tool.tiers.length} tiers | ${tool.pricingUrl}`);
    }
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    console.log("GEMINI_API_KEY not set. Skipping live AI pricing check.");
    await sendTelegram(
      `ℹ️ <b>CreatorCostAI Weekly Check</b>\nChưa cấu hình <code>GEMINI_API_KEY</code> trên GitHub Secrets nên đã bỏ qua quét giá tự động.`
    );
    return;
  }

  const today = new Date().toISOString().slice(0, 10);
  const changes = [];
  const rejected = [];
  let checkedCount = 0;

  for (const tool of dataset.tools) {
    const fetched = await fetchPricingText(tool.pricingUrl);
    if (!fetched.ok) {
      console.log(`Skipped ${tool.slug}: ${fetched.error}`);
      continue;
    }
    try {
      const verdict = await checkWithGemini(tool, fetched.text, apiKey);
      checkedCount += 1;
      if (verdict.changed && Array.isArray(verdict.updates)) {
        for (const upd of verdict.updates) {
          const target = tool.tiers.find((t) => t.name === upd.tierName);
          if (!target) continue;
          const m = Number(upd.monthlyPrice);
          const a = Number(upd.annualMonthlyPrice);
          if (
            isPlausiblePriceDelta(target.monthlyPrice, m) &&
            isPlausiblePriceDelta(target.annualMonthlyPrice, a) &&
            a <= m &&
            (m !== target.monthlyPrice || a !== target.annualMonthlyPrice)
          ) {
            changes.push(
              `${tool.name} (${target.name}): $${target.monthlyPrice}/$${target.annualMonthlyPrice} → $${m}/$${a}`
            );
            target.monthlyPrice = m;
            target.annualMonthlyPrice = a;
          } else if (m !== target.monthlyPrice || a !== target.annualMonthlyPrice) {
            rejected.push(`${tool.name} (${target.name}): $${m}/$${a} (ngoài ngưỡng an toàn)`);
          }
        }
      }
      tool.lastVerifiedAt = today;
    } catch (err) {
      console.log(`Gemini verification skipped for ${tool.slug}: ${err.message}`);
    }
  }

  // Never fake freshness if zero tools were verified successfully
  if (checkedCount === 0) {
    console.log("No pricing pages could be verified. Leaving tools.json untouched.");
    await sendTelegram(
      `⚠️ <b>CreatorCostAI Weekly Check (${today})</b>\nKhông quét được trang giá nào (bị chặn bot hoặc lỗi mạng). Dữ liệu giữ nguyên.`
    );
    return;
  }

  dataset.lastUpdated = today;
  const postErrors = validateDataset(dataset);
  if (postErrors.length > 0) {
    console.error("Aborting write due to validation error:", postErrors);
    process.exit(1);
  }

  await writeFile(DATA_PATH, JSON.stringify(dataset, null, 2) + "\n", "utf8");

  const parts = [
    changes.length > 0
      ? `🔄 <b>CreatorCostAI tự cập nhật giá (${today})</b>\nĐã kiểm tra ${checkedCount}/${toolCount} công cụ.\n\n<b>Thay đổi áp dụng:</b>\n${changes.map((c) => `• ${escapeHtml(c)}`).join("\n")}`
      : `✅ <b>CreatorCostAI kiểm tra giá hàng tuần (${today})</b>\nĐã kiểm tra ${checkedCount}/${toolCount} công cụ. Tất cả giá hợp lệ không đổi.`,
  ];

  if (rejected.length > 0) {
    parts.push(`\n<b>Cần duyệt tay:</b>\n${rejected.map((r) => `• ${escapeHtml(r)}`).join("\n")}`);
  }

  const summary = parts.join("\n");
  console.log(summary.replace(/<[^>]+>/g, ""));
  await sendTelegram(summary);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
