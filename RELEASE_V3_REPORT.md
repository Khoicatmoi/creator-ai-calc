# Báo cáo Tổng kết Release v3 — CreatorCostAI

- **Nhánh làm việc:** `release-v3` (worktree cô lập `.worktrees/release-v3`, tách từ `growth-wave-2` `7d2b9d2`)
- **Trạng thái `main`:** Giữ nguyên an toàn, chưa merge, chưa push GitHub, chưa deploy production.
- **Bảo mật:** `.env.local` không bị commit; không có API key/token nào nằm trong mã nguồn hay diff.

## 1. Danh sách commit trên `release-v3`
| Commit | Milestone | Nội dung chính |
| --- | --- | --- |
| `c6dadcf` | Prep | Lưu kế hoạch 5 Milestone (`docs/superpowers/plans/2026-12-23-release-v3.md`). |
| `05d72ad` | M1 | Tạo 4 trang tĩnh E-E-A-T (`/about`, `/privacy`, `/terms`, `/affiliate-disclosure`), thêm cờ `noCloak: true` cho Synthesia, endpoint `POST /api/track` (beacon, lọc bot, `no-store`), component `AffiliateLink` & `AffiliateDisclosureBanner`, gắn công bố FTC nổi bật trên các trang kiếm tiền chính, cập nhật Footer & `sitemap.xml`. |
| `e8046fa` | M2 | Tạo công cụ `/roi-calculator` (Creator RPM & Freelancer/Agency break-even, `QuoteExportActions`, khôi phục URL trong `useEffect`, JSON-LD `WebApplication` & `FAQPage`), mở rộng `stacks.json` từ 6 → **10 stacks** (thêm 4 ngách B2B/Agency tính giá động), và nâng cấp bảng so sánh định lượng trên `/compare/[pair]`. |
| `bea38b0` | M3 | Hoàn thiện a11y/CWV (`.cc-slider:focus-visible`, nav mobile `min-w-0 overflow-x-auto`, chuyển `/tools` sang `AffiliateLink`), nâng cấp `/admin/status` với số trang sitemap động (**74**), bảng **Top Converting Sources** (`bySource`), **Top Clicked Tools** (`byTool`), và 4 trạng thái Affiliate (`Live (No-Cloak Direct)`, `Live Affiliate`, `Fallback (No-Cloak Ready)`, `Fallback URL`). |
| `5af3350` | M4 | Nâng cấp `scripts/generate-launch-assets.mjs` → `marketing/LAUNCH_ASSETS.md` (**10 bài đăng Reddit/X/IndieHackers** + **10 kịch bản Shorts/TikTok 20–30s** kèm dòng FTC cả chữ trên màn hình lẫn lời đọc), tạo `marketing/LAUNCH_CHECKLIST_FINAL.md`. |
| `3d99cb7` | M5 | Mở rộng `scripts/qa-suite.mjs` kiểm tra 4 trang pháp lý, `/roi-calculator`, cả 10 `/stacks/[slug]`, FTC banner trên 8 route, `POST /api/track`, `/admin/status`, kiểm tra 47 internal links, sitemap ≥ 74 URL. |
| `e33cc9a` | M5 Fix | Sửa toàn bộ góp ý **Important** từ 2 subagent kiểm toán độc lập (chi tiết bên dưới). |

## 2. Kết quả kiểm chứng mới nhất (sau commit `e33cc9a`)
- **`npm.cmd run generate-launch-assets`:** PASS (16,602 ký tự)
- **`npm.cmd run test:unit`:** **21 passed, 0 failed** (10 Wave 2 + 11 Release v3)
- **`npm.cmd run lint`:** **0 errors, 0 warnings**
- **`npm.cmd run build`:** PASS (**80/80** trang & route, exit 0)
- **`npm.cmd run qa`:** **88 passed, 0 failed** (gồm 47/47 kiểm tra internal link, 10/10 stacks, 4/4 trang pháp lý, `/roi-calculator`, 8/8 FTC disclosure, `POST /api/track`, `CRON_SECRET` 401/200)

## 3. Các phát hiện từ 2 Subagent Kiểm toán & Đã sửa sạch (`e33cc9a`)
### Từ **Code & Security Reviewer**
- Chặn HTTP 500 khi gửi JSON `null` / mảng vào `POST /api/track` → trả về `400`.
- Bổ sung kiểm tra `Origin` (khi trình duyệt gửi header), giới hạn kích thước theo `Buffer.byteLength`, và giới hạn tốc độ (30 req/phút/IP fallback) chống spam Telegram trên `POST /api/track`.
- Cho phép giá trị số âm thuần trong CSV (ví dụ `-50.00` ở `formatRoiCsv`) giữ nguyên định dạng số trong Excel/Sheets trong khi vẫn chặn công thức (`=`, `+`, `@`, `-` kèm chữ).
- Tách `getTrackedGoPath` và `isValidHttpsHref` (dùng `new URL()`) sang module thuần `src/lib/affiliate-links.ts` để `AffiliateLink.tsx` không import module đọc `process.env`.
- Chuẩn hóa `.toLocaleString("en-US")` ở `RoiCalculatorClient.tsx` và `CompareClient.tsx` để triệt tiêu nguy cơ lệch hydration theo ngôn ngữ trình duyệt.
- Tính `lowestPaidOf()` và `firstTierWith()` trong `CompareClient.tsx` theo giá annual thấp nhất thay vì phụ thuộc thứ tự mảng JSON.
- Thêm `focus-visible:ring-2` cho các ô nhập liệu và chặn giá trị âm ngay khi nhập trên `RoiCalculatorClient.tsx`.

### Từ **SEO, FTC & Conversion Auditor**
- Bổ sung dòng công bố Affiliate rõ ràng trên toàn bộ **8 bài đăng Reddit/X còn lại** (Posts 2–9) và thêm lưu ý gói Enterprise khi vượt `>3 seats`.
- Đưa `<AffiliateDisclosureBanner compact />` lên **trên** nút CTA hero trên `/tools/[slug]` để người dùng luôn thấy công bố FTC trước khi bấm link.
- Gỡ link `/admin/status` khỏi footer công khai (vì `robots.txt` đã chặn `/admin/`).
- Sửa dấu backtick thô trên `/methodology`, bổ sung nhắc tới `noCloak` và link tới `/affiliate-disclosure`.
- Thêm metadata `twitter` riêng cho `/stacks`, làm rõ nhãn `no-cloak once live` trên `/affiliate-disclosure`, và nới vùng chạm nav mobile (`min-h-[38px] px-1 sm:px-3`).

## 4. Bước tiếp theo gợi ý
Đọc chi tiết tại `marketing/LAUNCH_CHECKLIST_FINAL.md`: sau khi duyệt merge `release-v3` vào `main` và đẩy lên Vercel, hãy ưu tiên gắn tên miền `.com` + Cloudflare Email Routing, gửi `sitemap.xml` (**74 URL**) lên Google Search Console, xoay lại `GEMINI_API_KEY` mới, và triển khai lịch đăng 7 ngày đầu.
