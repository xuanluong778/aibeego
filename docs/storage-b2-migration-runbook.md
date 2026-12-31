# Kế hoạch Migration B2/Cloudflare CDN, Báo cáo DEV & Lộ trình Go-Live Production (Prompt 6)

> **Mô hình môi trường đã chốt:** Local `http://localhost:8080` → DEV `https://aibeego.com` → production `https://marketingautoaz.com`. CDN dự kiến: DEV `cdn-dev.aibeego.com`, production `cdn.marketingautoaz.com`. Xem [mô hình chuẩn](deployment-environments.md). Hạng mục1 chỉ sửa tài liệu/guard trong workspace; không đổi DNS, runtime, B2 hay OAuth. CDN cũ trong SDK/URL đã lưu được giữ tương thích đến đợt migration.


Tài liệu này tổng hợp đầy đủ quy trình chuyển đổi an toàn tài nguyên Landing Page công khai từ ổ đĩa VPS (`/app/uploads/public/landing-pages/...`) sang **Backblaze B2 + Cloudflare Free CDN (`Bandwidth Alliance — 0đ egress`)**, kèm kế hoạch nghiệm thu trên DEV (`cdn-dev.aibeego.com`) và phương án Rollback `< 1 phút` trước khi xin phê duyệt Go-Live cho Production (`cdn.marketingautoaz.com`).

> **Nguyên tắc an toàn bắt buộc:**
> - **Không xóa** bất kỳ file nào trong `/app/uploads/` trong suốt quá trình `--dry-run`, `--execute`, `--switch-urls` và ít nhất **30 ngày** sau Go-Live PROD (giữ làm lưới an toàn 100%).
> - **Không tìm-thay chuỗi `/uploads/` mù quáng**: chỉ thay chính xác URL có trong bảng ánh xạ `oldUrl ↔ newUrl` và chỉ nằm trong `public/landing-pages/...` (`work/`, `hrm/`, `auto-post/` và URL nội bộ giữ nguyên 100%).
> - **Không dùng `pg_restore` để rollback**: sử dụng trực tiếp `--rollback-urls` khôi phục URL trong bản ghi hiện hành, giữ nguyên mọi chỉnh sửa nội dung mới của khách hàng.
> - **Tuyệt đối không động vào DNS/biến PROD (`marketingautoaz.com` / `cdn.marketingautoaz.com`)** khi chưa hoàn tất bước kiểm chứng thực tế trên DEV và chưa được chủ dự án phê duyệt.

---

## 1. Công cụ chuẩn & các chế độ vận hành (`scripts/migrate-media-to-b2.cjs`)

| Chế độ | Lệnh mẫu | Hành vi & Cam kết an toàn |
| --- | --- | --- |
| **Dry-Run (mặc định)** | `node scripts/migrate-media-to-b2.cjs --dry-run --scope=public-landing-pages` | Thống kê số lượng file hợp lệ, dung lượng theo `organizationId`, thumbnail đi kèm, link lỗi thiếu file trên đĩa. **0 byte ghi lên B2, 0 ghi DB, 0 xóa file.** |
| **Canary / Execute (từng Org hoặc toàn bộ)** | `node scripts/migrate-media-to-b2.cjs --execute --scope=public-landing-pages --org=<ORG_ID> --batch-size=50 --concurrency=3` | Upload idempotent theo lô có giới hạn đồng thời, lưu `checkpoint` sau mỗi lô (mất mạng/dừng giữa chừng chạy lại sẽ tự bỏ qua file `VERIFIED`), đối chiếu byte + `SHA-256` sau upload, đăng ký `MediaAsset`, xuất file ánh xạ `oldUrl ↔ newUrl`. |
| **Switch URLs** | `node scripts/migrate-media-to-b2.cjs --switch-urls --scope=public-landing-pages --org=<ORG_ID>` | Bắn kiểm tra từng `newUrl` trên CDN phải đạt **`HTTP 200` + khớp `Content-Length` + khớp `Content-Type`**. Chỉ khi đạt mới cập nhật `LandingPage` (`draftSpec`, `publishedSpec`, `ogImage`) theo transaction và lưu nhật ký rollback. |
| **Rollback URLs (< 1 phút)** | `node scripts/migrate-media-to-b2.cjs --rollback-urls --scope=public-landing-pages --org=<ORG_ID>` | Đọc bảng `newUrl ↔ oldUrl` và chuyển ngược về `/uploads/...` trong transaction trên dữ liệu trang hiện hành (giữ nguyên mọi thay đổi văn bản/style sau cutover). |

---

## 2. Trình tự triển khai thử nghiệm trên DEV `aibeego.com`

Xác minh DEV thực tế đã dùng K3s trước khi áp dụng các lệnh kubectl dưới đây. Nếu còn Docker/PM2, dùng quy trình phù hợp môi trường hiện hữu. Luồng production riêng không dùng renderer DEV; DB/Redis/uploads riêng phải được xác minh ở hạng mục2.

1. **Hoàn tất cấu hình B2 DEV & Cloudflare DEV** theo [docs/storage-b2-cloudflare-setup.md](file:///d:/Backup%20VPS/Backup%20new/aibeego/docs/storage-b2-cloudflare-setup.md) (`aibeego-dev-public`, `aibeego-dev-private`, key giới hạn bucket, CORS, Lifecycle 24h, Cloudflare `cdn-dev.aibeego.com` Proxied + Transform Rule `/dev/lp/` + Cache Rule + Smart Tiered Cache).
2. **Nạp Secret DEV K3s** (chưa chuyển PROD): `STORAGE_DRIVER=b2`, `STORAGE_ENV_PREFIX=dev`, `STORAGE_PUBLIC_CDN_URL=https://cdn-dev.aibeego.com`, khóa B2 DEV vào Kubernetes Secret namespace `aibeego-dev`, giữ PVC `/app/uploads` gắn song song read/serve.
3. **Dry-Run kiểm kê DEV**:
   ```bash
   node scripts/migrate-media-to-b2.cjs --dry-run --scope=public-landing-pages
   ```
4. **Canary Migration cho 1 tổ chức nội bộ (`--org=<dev_org_id>`)**:
   ```bash
   node scripts/migrate-media-to-b2.cjs --execute --scope=public-landing-pages --org=<dev_org_id> --batch-size=50 --concurrency=3
   ```
5. **Kiểm tra header CDN thật (`curl -I`) trên `cdn-dev.aibeego.com`**:
   - Lần 1: `cf-cache-status: MISS` (hoặc `EXPIRED` / `DYNAMIC`), HTTP `200`, có `cache-control: public, max-age=31536000, immutable`, `x-content-type-options: nosniff`, **không** còn header `x-bz-*`.
   - Lần 2+: **`cf-cache-status: HIT`**, `TTFB` từ Cloudflare Edge < origin VPS.
6. **Chuyển URL Canary & Nghiệm thu giao diện + tính năng**:
   ```bash
   node scripts/migrate-media-to-b2.cjs --switch-urls --scope=public-landing-pages --org=<dev_org_id>
   ```
   Kiểm tra trên trang Canary DEV: hiển thị `draftSpec`, `publishedSpec`, nhân bản trang, xuất bản, Preview token, Custom Domain, tải Media Library (không trùng item, có nút xóa/thùng rác/khôi phục).
7. **Diễn tập Rollback trên DEV trước khi duyệt PROD**:
   ```bash
   node scripts/migrate-media-to-b2.cjs --rollback-urls --scope=public-landing-pages --org=<dev_org_id>
   ```
   Xác nhận URL quay lại `/uploads/public/landing-pages/...` trong `< 5 giây`, chỉnh sửa mới vẫn giữ nguyên, rồi có thể `--switch-urls` lại cho DEV.

---

## 3. Khung đo lường Trước / Sau (Local Baseline vs Mục tiêu DEV/PROD thật)

| Hạng mục đo | Baseline Local `http://localhost:8080` (`STORAGE_DRIVER=local`) | Kết quả kiểm chứng tự động (Test Lab Prompt 4/5/6) | Chỉ tiêu xác nhận trên K3s DEV thật (`cdn-dev.aibeego.com`) *(chưa chạy trực tiếp vì local chưa bật B2/DNS DEV)* |
| --- | --- | --- | --- |
| **Tối ưu ảnh & Thumbnail (Sharp Linux)** | Lưu file gốc không nén / chưa tự tạo thumb | **Đo thật Sharp `0.35.6` Linux**: Hero `3.930.262B → 327.968B` WebP + thumb `400px` `13.458B` (`607ms`) | Kiểm tra tải lưới Media Library sử dụng `thumbnailUrl` `<= 400px` (~13-35KB) |
| **Edge Caching & Bandwidth** | Proxy qua VPS/Nginx trực tiếp (`no cf-cache-status`) | **Edge Simulator HTTP**: Rewrite `/dev/lp/` → `/file/<bucket>`, xóa `x-bz-*`, MISS → HIT | Đo `curl -w "%{time_starttransfer}" -I`: xác nhận `cf-cache-status: HIT`, TTFB Edge giảm rõ so với VPS |
| **Egress Backblaze B2 → Cloudflare** | Không áp dụng (`local`) | Transform Rule giữ URL sạch `hostname CDN cấu hình theo môi trường/<env>/lp/...` | Kiểm tra B2 Reports / Cloudflare Analytics: **\$0 egress Bandwidth Alliance** |
| **Dung lượng PVC/Đĩa VPS giải phóng dự kiến** | 100% ảnh công khai nằm trên PVC `/app/uploads` | Giữ nguyên file gốc trong suốt cửa sổ an toàn 30 ngày (`0` xóa sớm) | Sau 30 ngày hậu Go-Live PROD ổn định mới thực hiện archival riêng file public đã verify CDN |
| **Tải CPU/RAM Pod `api`** | Phục vụ cả upload lẫn static `/uploads/public/*` | `sharp.concurrency(1)` + `STORAGE_MAX_CONCURRENT_UPLOADS=4`, timeout `AbortError` nhả slot `0` | Giám sát `kubectl top pods -n aibeego-dev` trong khi migration (`--concurrency=3`) và khi CDN gánh `GET` ảnh |
| **Toàn vẹn bố cục & Rollback** | Local `/uploads/...` | `MIG-P6-03` & `04`: giữ 100% `width/height/x/y/styles`, khôi phục URL giữ nguyên chỉnh sửa mới | Chạy Playwright visual parity + kiểm tra Console/Network tab trên Custom Domain |

---

## 4. Phương án Rollback `< 1 phút` trên DEV / Production

| Tình huống | Lệnh thao tác ngay | Thời gian dự kiến | Ghi chú |
| --- | --- | --- | --- |
| **Tình huống 1: Đã `--switch-urls` nhưng phát hiện trang hiển thị lỗi từ CDN** | `node scripts/migrate-media-to-b2.cjs --rollback-urls --scope=public-landing-pages` | `< 10 giây` | File gốc trong `/app/uploads/` vẫn nguyên vẹn; Landing Page đọc lại trực tiếp từ VPS Nginx ngay lập tức. Không mất chỉnh sửa mới. |
| **Tình huống 2: Backblaze B2 gián đoạn diện rộng, cần tạm ngừng upload mới lên B2** | Đổi Secret `STORAGE_DRIVER=local` → `kubectl rollout restart deployment/api deployment/worker -n aibeego-dev` (hoặc namespace PROD) | `< 45 giây` | Pod mới ghi upload về PVC cục bộ như trước; không ảnh hưởng ảnh đã migrate hay tính năng CRM/HRM/Billing/Chat. |

---

## 5. Checklist Điều kiện Go-Live Production (`cdn.marketingautoaz.com`)

Chỉ thực hiện khi chủ dự án phê duyệt sau khi các mục sau đều đã xác nhận **PASS trên DEV thật**:
1. [ ] 2 Bucket PROD (`aibeego-prod-public`, `aibeego-prod-private`) + Application Key PROD riêng biệt + Lifecycle 24h đã sẵn sàng.
2. [ ] Cloudflare DNS `cdn.marketingautoaz.com` (Proxied) + SSL `Full (strict)` + Transform Rules (`/prod/lp/...`) + Modify Headers (xóa `x-bz-*`) + Cache Rule đã kiểm tra `curl -I` đạt `cf-cache-status: HIT`.
3. [ ] Đã chạy trên DEV thành công đủ 4 pha: `--dry-run` → `--execute` → `--switch-urls` → diễn tập `--rollback-urls` → khôi phục lại `--switch-urls`.
4. [ ] Bản backup PostgreSQL (`scripts/backup-landing-page-db.cjs backup`) vừa tạo trước giờ cutover PROD còn hợp lệ.
5. [ ] Lưu sẵn file `b2-migration-url-map-prod.json` và `b2-migration-rollback-prod.json` tại thư mục vận hành bảo mật để phản ứng `< 1 phút` nếu cần.
