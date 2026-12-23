# Launch Checklist cuối (Release v3) — Theo thứ tự ưu tiên

> Danh sách ngắn gọn những việc **chính chủ** cần làm sau khi merge nhánh `release-v3` vào `main`.

## 1. Merge & Deploy bản Release v3 (5 phút)
- Xác nhận merge `release-v3` vào `main` và đẩy lên GitHub `Khoicatmoi/creator-ai-calc` để Vercel tự build bản 80 trang/route (74 URL trong `sitemap.xml`).
- Mở `/admin/status` xác nhận số trang Sitemap hiện `74` và trạng thái Affiliate rõ ràng cho cả 9 công cụ.

## 2. Gắn tên miền riêng `.com` & Email doanh nghiệp (15 phút, ~250k VNĐ/năm)
- Mua 1 tên miền `.com` (gợi ý Cloudflare Registrar để giá gốc và DNS nhanh).
- Trỏ domain vào Vercel Project `creator-ai-calc-lv1o` và cập nhật `NEXT_PUBLIC_SITE_URL` sang domain mới.
- Bật **Cloudflare Email Routing** miễn phí (ví dụ `hello@tenmiencuaban.com` chuyển về Gmail) để tăng uy tín SEO và đăng ký được các chương trình B2B như **Synthesia**.

## 3. Google Search Console (10 phút)
- Xác minh quyền sở hữu domain trên Google Search Console.
- Gửi sitemap mới: `https://<ten-mien-cua-ban>/sitemap.xml` (đủ **74 URL** gồm `/`, `/stacks`, 10 `/stacks/[slug]`, `/roi-calculator`, `/tools`, 9 `/tools/[slug]`, 9 `/alternatives/[slug]`, `/compare`, 36 `/compare/[pair]`, `/methodology`, `/about`, `/privacy`, `/terms`, `/affiliate-disclosure`).
- Bấm **Request Indexing** trước cho 4 trang ưu tiên: `/`, `/roi-calculator`, `/stacks/faceless-youtube-under-50`, `/compare/heygen-vs-synthesia`.

## 4. Hoàn tất Affiliate & Bảo mật (20 phút)
- **Đang chạy thật:** ElevenLabs (`AFF_URL_ELEVENLABS`).
- **Theo dõi duyệt:** Descript & Murf AI (PartnerStack).
- **Nộp tiếp:** OpusClip, HeyGen, Riverside, Pictory, InVideo AI. Khi duyệt có link, dán vào biến `AFF_URL_*` trên Vercel rồi Redeploy.
- **Lưu ý đặc biệt Synthesia (`noCloak: true`):** Hệ thống đã hỗ trợ trỏ link trực tiếp không qua `/api/go/` và đếm click bằng beacon `POST /api/track` để tuân thủ điều khoản cấm che link của Synthesia.
- **Bảo mật quan trọng:** Xoay/tạo lại `GEMINI_API_KEY` mới (do key cũ từng dán trong chat) và cập nhật vào GitHub Actions Secrets + `.env.local` để bật lịch quét giá sáng Thứ Hai.

## 5. Lịch đăng 7 ngày đầu (0 đồng quảng cáo — lấy sẵn từ `marketing/LAUNCH_ASSETS.md`)
- **Ngày 1:** Đăng **Post 1** (r/NewTubers — Faceless YT < \$50) + quay nhanh **Script 1** (Shorts/TikTok).
- **Ngày 2:** Đăng **Post 3** (r/ContentCreators — Starter < \$30) + **Script 2**.
- **Ngày 3:** Đăng **Post 2** (r/podcasting — Podcast 240m) + **Script 3**.
- **Ngày 4:** Đăng **Post 10** (X thread về ROI Calculator) + **Script 5**.
- **Ngày 5:** Đăng **Post 4** (r/TikTokCreators — Clipping 120m) + **Script 4** (HeyGen vs Synthesia).
- **Ngày 6:** Đăng **Post 6** (r/SaaS hoặc IndieHackers — B2B SaaS Demo) + **Script 7**.
- **Ngày 7:** Đăng **Post 9** (Agency Retainer Math) + **Script 10**. Xem `/admin/status` để kiểm tra **Top Converting Sources** và tối ưu bài có nhiều click nhất.
