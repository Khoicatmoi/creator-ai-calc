# Hướng Dẫn Bật Tự Động Hóa CreatorCostAI (Chỉ 4 Bước Bạn Tự Làm)

Toàn bộ mã nguồn website (55 trang SEO/GEO, máy tính chi phí thời gian thực, API chuyển hướng tracking, Cron báo cáo hàng ngày và GitHub Actions cập nhật giá AI hàng tuần) đã được **xây dựng sẵn hoàn chỉnh**.

Bạn không cần code hay ngồi canh 24/7 — chỉ cần tự hoàn thành **4 bước tài khoản cá nhân** dưới đây (mất khoảng 15–20 phút một lần duy nhất):

---

## Bước 1: Tạo Bot Telegram nhận báo cáo tự động (2 phút — Miễn phí)
1. Mở Telegram, tìm **`@BotFather`** → gửi lệnh `/newbot` → đặt tên tùy ý → lưu lại **HTTP API Token** (`TELEGRAM_BOT_TOKEN`).
2. Bấm Start với bot vừa tạo để mở chat.
3. Tìm **`@userinfobot`** (hoặc truy cập `https://api.telegram.org/bot<TOKEN>/getUpdates` sau khi gửi 1 tin nhắn cho bot) để lấy **Chat ID** (`TELEGRAM_CHAT_ID`).
4. *(Tùy chọn test trên máy)* Copy file `.env.example` thành `.env.local`, điền 2 giá trị trên rồi chạy:
   ```powershell
   npm.cmd run test-telegram
   ```

---

## Bước 2: Đưa website lên Internet miễn phí bằng GitHub + Vercel (5 phút — 0 đồng)
1. Đăng nhập **GitHub** (https://github.com) → tạo 1 repository mới (ví dụ: `creator-ai-calc`).
2. Đẩy thư mục dự án này lên repo GitHub đó (nếu chưa quen git, có thể bảo AI hướng dẫn đúng 3 lệnh).
3. Đăng nhập **Vercel** (https://vercel.com) bằng tài khoản GitHub → bấm **Add New Project** → chọn repo `creator-ai-calc` → **Deploy**.
4. Vào **Settings → Environment Variables** trên Vercel và điền:
   - `TELEGRAM_BOT_TOKEN`
   - `TELEGRAM_CHAT_ID`
   - `CRON_SECRET` (tự gõ 1 chuỗi ngẫu nhiên dài)
   - `NEXT_PUBLIC_SITE_URL` (link Vercel cấp hoặc tên miền `.com` của bạn)
   - *(Tùy chọn miễn phí)* `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` (tạo free tier trên https://upstash.com để lưu thống kê click bền vững).

> Sau khi Deploy, file `vercel.json` sẽ **tự động gửi báo cáo Telegram lúc 08:00 sáng Việt Nam mỗi ngày**.

---

## Bước 3: Đăng ký các link Affiliate trả hoa hồng lặp lại & dán vào Vercel (10 phút — Miễn phí)
Đăng ký (ưu tiên qua **PartnerStack** vì gom nhiều hãng vào 1 chỗ, dễ rút tiền):

| Công cụ | Hoa hồng | Nơi đăng ký | Biến môi trường trên Vercel |
| :--- | :--- | :--- | :--- |
| **ElevenLabs** | 22% lặp lại (12 tháng) | https://elevenlabs.io/affiliates | `AFF_URL_ELEVENLABS` |
| **OpusClip** | 25% lặp lại (12 tháng) | https://www.opus.pro/affiliate | `AFF_URL_OPUSCLIP` |
| **Synthesia** | 25% lặp lại (12 tháng) | https://www.synthesia.io/affiliates | `AFF_URL_SYNTHESIA` |
| **HeyGen** | 20–30% lặp lại (6 tháng) | https://www.heygen.com/affiliate | `AFF_URL_HEYGEN` |
| **Descript** | \$25/đơn (PartnerStack) | https://www.descript.com/affiliates | `AFF_URL_DESCRIPT` |
| **Murf AI** | 20% lặp lại | https://murf.ai/affiliate | `AFF_URL_MURF_AI` |
| **Pictory** | 20% lặp lại | https://pictory.ai/affiliates | `AFF_URL_PICTORY` |
| **Riverside** | 20% lặp lại | https://riverside.fm/affiliate-program | `AFF_URL_RIVERSIDE` |
| **InVideo AI** | 25–50% | https://invideo.io/affiliate-program | `AFF_URL_INVIDEO_AI` |

Mỗi khi hãng duyệt xong, bạn chỉ việc dán link của bạn vào đúng biến `AFF_URL_*` trong **Vercel → Settings → Environment Variables** rồi bấm **Redeploy**. Không cần sửa code!

---

## Bước 4: Bật AI tự động kiểm tra giá hàng tuần (+ tùy chọn tên miền `.com`)
1. Vào **GitHub Repo → Settings → Secrets and variables → Actions** → thêm 3 secrets:
   - `GEMINI_API_KEY` (lấy miễn phí tại Google AI Studio: https://aistudio.google.com/apikey)
   - `TELEGRAM_BOT_TOKEN`
   - `TELEGRAM_CHAT_ID`
2. Mỗi **Thứ Hai lúc 09:00 sáng VN**, GitHub Actions sẽ tự quét trang giá của cả 9 hãng bằng Gemini, tự cập nhật `src/data/tools.json` nếu có thay đổi, tự deploy lại Vercel và **bắn thông báo về Telegram**.
3. *(Tùy chọn khi muốn làm thật lâu dài)* Mua 1 tên miền `.com` (~250k VNĐ/năm trên Cloudflare Registrar hoặc Namecheap), gắn vào **Vercel → Settings → Domains**, rồi gửi `https://<ten-mien-cua-ban>/sitemap.xml` vào **Google Search Console** để Google bắt đầu lập chỉ mục 55 trang.

---

## Những gì bạn KHÔNG bao giờ cần làm tay nữa
- Không tự sửa bảng giá từng công cụ.
- Không tự theo dõi từng trang so sánh.
- Không phải mở máy tính kiểm tra lượt bấm mỗi ngày (Telegram tự gửi 08:00 sáng).
- Không ship hàng, không nhập hàng, không trực chat hỗ trợ khách mua.
