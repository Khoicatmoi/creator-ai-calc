import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envLocalPath = path.resolve(__dirname, "..", ".env.local");

async function loadEnvLocal() {
  try {
    const content = await readFile(envLocalPath, "utf8");
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const idx = trimmed.indexOf("=");
      if (idx === -1) continue;
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
      if (!process.env[key]) process.env[key] = val;
    }
  } catch {
    // No .env.local present; use process.env directly
  }
}

async function main() {
  await loadEnvLocal();
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();

  if (!token || !chatId) {
    console.error("Thiếu TELEGRAM_BOT_TOKEN hoặc TELEGRAM_CHAT_ID trong .env.local hoặc biến môi trường.");
    process.exit(1);
  }

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      parse_mode: "HTML",
      text: "🚀 <b>CreatorCostAI kết nối Telegram thành công!</b>\nHệ thống sẽ tự động báo cáo lượt bấm Affiliate và thay đổi giá AI mỗi ngày/tuần.",
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    console.error(`Gửi thất bại (HTTP ${res.status}): ${body}`);
    process.exit(1);
  }

  console.log("✅ Đã gửi tin nhắn test Telegram thành công!");
}

main();
