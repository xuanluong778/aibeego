# Báo Cáo Tổng Hợp Quá Trình Tích Hợp Backblaze B2 + Cloudflare CDN (Prompts 1 → 6)

> **Mô hình môi trường đã chốt:** Local `http://localhost:8080` → DEV `https://aibeego.com` → production `https://marketingautoaz.com`. CDN dự kiến: DEV `cdn-dev.aibeego.com`, production `cdn.marketingautoaz.com`. Xem [mô hình chuẩn](../deployment-environments.md). Hạng mục1 chỉ sửa tài liệu/guard trong workspace; không đổi DNS, runtime, B2 hay OAuth. CDN cũ trong SDK/URL đã lưu được giữ tương thích đến đợt migration.


**Ngày lập báo cáo:** `31/12/2026`  
**Phạm vi:** Hệ thống Ai Bee Go (`apps/api`, `apps/web`, `packages/shared`, `packages/database`, `deploy/k3s`, `scripts/`, `http://localhost:8080`)  
**Trạng thái hiện tại:** Mã storage và các suite local/fixture đã có bằng chứng bên dưới; chưa nghiệm thu B2/Cloudflare thật trên DEV `https://aibeego.com`. Production là `https://marketingautoaz.com`; chưa triển khai production trong hạng mục1. Không coi kết quả mock là hoàn tất vận hành cloud 100%.

---

## 1. Dự án đang làm tới đâu? (Tổng kết 6 Prompt đã thực hiện)

| Giai đoạn | Nội dung triển khai chính | Thành phần/File chính | Trạng thái & Bằng chứng Test Lab |
| --- | --- | --- | --- |
| **Prompt 1 — Audit Read-Only** | Kiểm kê toàn bộ 17 luồng upload (chia 4 nhóm Public / Private Persistent / Local Scratch / Memory-Only), phát hiện 7 nút thắt (`plan-storage.ts` `ENOENT`, `listMedia` đọc đĩa, video Auto-Post sót quota, thiếu CDN `remotePatterns`, thiếu Soft Delete & Reference Check). | Báo cáo Audit & Bộ 6 Prompt chuẩn hóa | **Hoàn tất** (không sửa runtime trước khi chốt kiến trúc) |
| **Prompt 2 — Storage Adapter & DB Schema** | Tạo lớp `StorageService` theo Adapter Pattern hỗ trợ 3 driver (`local` \| `b2` \| `r2`) + `S3V4Client` ký AWS4-HMAC-SHA256; tạo migration cộng thêm bảng `media_assets` & cột `plan_stored_files.storage_driver`; nâng cấp `plan-storage.ts` tính quota theo DB cho cloud; nối `LandingPagesService` & `AutoPostService` (kèm quota video Auto-Post). | `apps/api/src/common/storage/*`, `packages/database/prisma/schema.prisma`, migration `20261231112000_unified_storage_media_assets`, `apps/api/src/common/uploads/plan-storage.ts`, `apps/api/src/auto-post/*` | **PASS** — [4442](http://127.0.0.1:4442) (`storage-b2-adapter-source` `46f271591bf9` **7/7**, `storage-b2-adapter-local` `8425716e92b8` **4/4**, cleanup `PASS`) |
| **Prompt 3 — Cloudflare CDN & Bandwidth Alliance** | Chuẩn hóa URL sạch `hostname CDN cấu hình theo môi trường/<envPrefix>/lp/<orgId>/<pageId>/<file>` (không lộ `/file/<bucket>/` hay `backblazeb2.com`); bổ sung `isRawStorageProviderUrl`, `normalizeCdnOrigin`, `rewireMediaUrlCdnOrigin`, `isAllowedCdnUrl`, vá lọc `data:text/html` trong HTML import; cấu hình `images.remotePatterns` trong `apps/web/next.config.js`; lập Runbook cấu hình B2 + Cloudflare Free. | `packages/shared/src/cdn-media.ts`, `packages/shared/src/landing-page-html-import.ts`, `apps/web/next.config.js`, `docs/storage-b2-cloudflare-setup.md` | **PASS** — [4449](http://127.0.0.1:4449) (`storage-b2-cdn-source` `81fbcce66fb4` **6/6**, `storage-b2-cdn-local` `6e0541b206f5` **4/4**, cleanup `PASS`) |
| **Prompt 4 — Nén ảnh Sharp, Thumbnail & Dedup** | Thêm `generateThumbnail()` (`<= 400px` WebP, giữ nguyên chốt `sharp.concurrency(1)` / `memory: 16MB`); chống upload trùng `SHA-256` theo từng `organizationId` + atomic rollback xóa cả file chính & `.thumb.webp` trên B2 khi lỗi DB; cập nhật UI `MediaModal` & `TemplateContentDialog` hiển thị `thumbnailUrl` lazy trong lưới & giữ `url` gốc khi chèn; tối ưu `loading="eager"` + `fetchPriority="high"` cho Hero vs `lazy` ở section dưới. | `apps/api/src/common/uploads/image-processing.service.ts`, `prepare-image-upload.ts`, `apps/web/src/components/landing-pages/landing-page-media-modal.tsx`, `landing-page-renderer.tsx`, các component block | **PASS** — [4450](http://127.0.0.1:4450) (`image-opt-dedup-source` `e5c4fddb9991` **5/5**, `image-opt-dedup-local` `ab3be7afb233` **4/4**, cleanup `PASS`) |
| **Prompt 5 — Resilience, Multi-Tenant Security & Soft Delete** | Bổ sung timeout `AbortController`, retry Exponential Backoff + Jitter trên `429`/`5xx`/timeout (ký lại SigV4 từng lần, không retry `400`/`401`/`403`/`404`/`409`), giới hạn đồng thời theo Pod `STORAGE_MAX_CONCURRENT_UPLOADS`, log cảnh báo `[STORAGE_OPS_ALERT]` che secrets/signatures; thêm header `Cache-Control: private, no-store` & `X-Content-Type-Options: nosniff` cho `WorkManagementController.downloadFile`; xây dựng `MediaLifecycleService` quét tham chiếu 5 bảng (`LandingPage`, `AutoPost` active, `AdDraft`, `ContentAiProject`, `MarketingAutopilotDraft`), chặn xóa `409 MEDIA_IN_USE`, Soft Delete 14 ngày + Khôi phục + Tự dọn nền + UI Thùng rác trên `LandingPageMediaModal`. | `apps/api/src/common/storage/s3-v4-client.ts`, `storage.service.ts`, `media-lifecycle.service.ts`, `storage.module.ts`, `work-management.controller.ts`, `landing-pages.controller.ts`, `landing-pages.service.ts`, `apps/web/src/lib/api-client.ts`, `landing-page-media-modal.tsx` | **PASS** — [4451](http://127.0.0.1:4451) (`storage-resilience-security-source` `8c54de7889e5` **5/5**, `storage-resilience-security-local` `240ff65eddda` **4/4**, cleanup `PASS`) |
| **Prompt 6 — Migration CLI, Kiểm thử tổng & Runbook** | Xây dựng CLI `scripts/migrate-media-to-b2.cjs` (`--dry-run`, `--execute` có `checkpoint` + `SHA-256`, `--switch-urls` kiểm tra CDN `200`, `--rollback-urls` khôi phục URL giữ nguyên sửa mới và không dùng `pg_restore`, không xóa file gốc); fix `listMedia` khử trùng ảnh đã migrate + lọc file `0B`; lập Runbook Cutover & Rollback `< 1 phút`. | `scripts/migrate-media-to-b2.cjs`, `apps/api/src/landing-pages/landing-pages.service.ts`, `docs/storage-b2-migration-runbook.md` | **PASS** — [4452](http://127.0.0.1:4452) (`migration-b2-cutover-source` `49effca7b9f1` **5/5**, `migration-b2-cutover-local` `c1bb181e8f5c` **4/4**, cleanup `PASS`) |

### Snapshot nghiệm thu B2 local ngày `31/12/2026` (lịch sử)

Các image/build và số lượng file dưới đây là snapshot tại lúc nghiệm thu B2, không chứng nhận Web hiện tại. Web sau đó đã được cập nhật resize Builder, giữ phần storage: [bằng chứng bản local mới hơn](landing-page-free-axis-resize/VERIFICATION.json).
- **Local Docker Stack (`http://localhost:8080`)**:
  - `marketingspa-api`: `aibeego-api:migration-b2-cutover-20261231-local` (`sha256:a3f6951de8566921`)
  - `marketingspa-web`: `aibeego-web:storage-resilience-20261231-local` (`sha256:f576da8684ecb11e`, build `lpb-p5-c6b8a17e-f99`)
  - `/api/v1/health` = `ok`, `/api/v1/ready` = `ready` (`postgres: true`, `redis: true`, `worker: true`).
  - **Biến `STORAGE_*` thực tế trong `marketingspa-api`**: hiện đang để trống (`{}` → mặc định an toàn `STORAGE_DRIVER=local`), `media_assets = 0`, `plan_stored_files = 0`.
- **Kiểm định tổng hợp sau lần deploy cuối**:
  - Toàn bộ **11 suite Test Lab** trên 6 cổng (`4452`, `4451`, `4450`, `4449`, `4442`, `4428` K3s contract `33/33`) + `test-auto-post.cjs` + `scan-committed-secrets.cjs` (0 secret, 0 data dump tracked) + ESLint Docker (0 error) + Web `tsc --noEmit` đều **PASS** và `cleanup: PASS`.
  - Cổng `scripts/test-landing-page-saas-ready.cjs` trong container Linux `BUILDDEPS_TAG` đạt **31/32 gate PASS** (bao gồm `API_NEST_BUILD`); riêng 1 gate `AUTOSAVE_SCRIPT` báo lỗi tiền tồn tại (`blurInspectorEditors` vốn không còn trong `landing-page-builder.tsx` từ baseline `557c068bd03a` trước chuỗi B2).
  - **Điểm cần lưu ý trung thực:** Các thử nghiệm upload B2, retry `503`/`429`, CDN `200`/`404` và `--execute`/`--switch-urls` mới kiểm chứng bằng **Mock S3 SigV4 + Mock CDN Edge HTTP** và `--dry-run` chỉ đọc trên DB/`/app/uploads` thật; **chưa nối mạng trực tiếp vào bucket Backblaze B2 hoặc subdomain Cloudflare `cdn-dev.aibeego.com` thật** vì anh chưa tạo bucket/key và chưa trỏ DNS.

---

## 2. Phân loại từng luồng Media: Phần nào đã gắn `StorageService` vs Phần nào đang giữ Local?

Kiểm tra trực tiếp mã nguồn `apps/api/src/**` cho thấy rõ phạm vi đã kết nối hiện tại:

| Module / Thư mục | Đã nối `StorageService` (B2/R2)? | Trạng thái & Hành vi hiện tại |
| --- | --- | --- |
| **Landing Page — Upload ảnh & Background** (`uploadPublicImage`, `uploadPublicBackground`, `listMedia`, `deleteMediaAsset`, `restoreMediaAsset`) | **ĐÃ NỐI ĐẦY ĐỦ** | Nếu `STORAGE_DRIVER=b2` → nén Sharp + thumb `400px` + dedup `SHA-256` theo Org → lưu Public Bucket → trả `hostname CDN cấu hình theo môi trường/...`. Nếu `local` → lưu `/uploads/public/landing-pages/...`. |
| **Auto-Post Fanpage** (`AutoPostService.uploadMedia`, `AutoPostMetaService`, `authenticated-uploads.middleware.ts`) | **ĐÃ NỐI ĐẦY ĐỦ** | Nếu `STORAGE_DRIVER=b2` → lưu **Private Bucket** (`<envPrefix>/private/auto-post/<orgId>/...`), đăng bài hẹn giờ đọc stream từ B2 Private; trả JWT-protected URL `/uploads/auto-post/...`. Video đã được tính quota đầy đủ. |
| **Work Management** (`WorkManagementController.downloadFile`, `work-collab.service.ts`) | **Mới gia cố Header bảo mật** *(ghi file vẫn dùng `/app/uploads/work`)* | Đã gắn `Cache-Control: private, no-store` & `X-Content-Type-Options: nosniff`, chặn `/uploads/work/*` trực tiếp `403`. **Chưa nối `work-collab.service.ts` vào `StorageService` Private Bucket.** |
| **HRM Documents & Leave** (`hrm-documents.service.ts`, `hrm-leave.service.ts`) | **Mới giữ guard `403` + `no-store`** *(ghi file vẫn dùng `/app/uploads/hrm`)* | Đã khóa chặt `/uploads/hrm/*` trả `403`, tải qua RBAC. **Chưa nối ghi/đọc Private Bucket B2** (có thể giữ PVC hoặc nối ở pha mở rộng Private sau). |
| **Landing Page Template Packs** (`landing-page-template-pack.service.ts`, `/app/uploads/landing-template-packs/`) | **Chưa nối `StorageService`** | 682 ảnh của 200 Template trong DB phục vụ qua `/api/v1/landing-pages/public/template-assets/...`. **Chưa nằm trong `--scope=public-landing-pages` của `migrate-media-to-b2.cjs`.** |
| **Teleprompter Recordings** (`teleprompter-recording.service.ts`) | **Chưa nối `StorageService`** | Lưu file ghép xong tại `/app/uploads/teleprompter-recordings` (thuộc nhóm Private Persistent). |
| **Video Transcription & Ads Studio Buffer** | **Cố ý giữ Local Scratch** | Đĩa tạm `/app/uploads/video-transcriptions` & `/app/uploads-private/content-ads-studio` phục vụ `ffmpeg` rồi Worker tự xóa, không đẩy B2. |

---

## 3. Những hình ảnh & file hiện tại trên Hosting Web App bây giờ phải làm gì?

Qua kiểm kê trực tiếp trên container `marketingspa-api` và `apps/web/public` ở thời điểm hiện tại, tổng dung lượng `/app/uploads` là **`411.634.938 bytes` (~`392,6 MiB`, `738` file)** và `apps/web/public` có `1.489` file tĩnh. **Không được xử lý tất cả giống nhau** — hành động đúng cho từng nhóm như sau:

| Vị trí hiện tại trên Hosting | Số liệu đo thực tế | Việc cần làm ngay | Có chạy `migrate-media-to-b2.cjs`? | Có xóa trên đĩa VPS không? |
| --- | --- | --- | --- | --- |
| **1. `/app/uploads/public/landing-pages/<org>/<page>/...`** *(Ảnh/background khách tự upload trong Builder)* | `17` files (`2.343.483 bytes` ~ `2,23 MiB`); `12` URL đang gắn trong `23` `LandingPage` | Sau khi bật `STORAGE_DRIVER=b2` trên DEV/PROD, chạy đúng chu trình 4 bước: `--dry-run` → `--execute` → kiểm tra CDN `200` → `--switch-urls`. | **CÓ** (`--scope=public-landing-pages`) | **KHÔNG xóa ngay!** Giữ ít nhất **30 ngày** song song để đảm bảo rollback `< 10s` nếu cần và phục vụ các link chia sẻ/email cũ nếu có. |
| **2. `/app/uploads/landing-template-packs/<templateId>/...`** *(Bộ ảnh đi kèm 200 Landing Page Templates)* | `682` files (`88.933.886 bytes` ~ `84,8 MiB`); `676` URL trong `200` Template & `23` URL trong `LandingPage` | **Giữ nguyên trên hosting `/app/uploads/landing-template-packs/`** trong đợt Go-Live đầu tiên để tránh gãy 200 Template (vì các URL này đi qua API `/api/v1/landing-pages/public/template-assets/...`). Nếu muốn tiết kiệm thêm ~85 MiB PVC ở đợt sau, cần viết thêm sub-scope `--scope=published-template-packs` cho bảng `LandingPageTemplate` & `LandingPage`. | **Chưa** (ngoài phạm vi Prompt 6) | **Tuyệt đối không xóa** (xóa sẽ làm vỡ ảnh toàn bộ thư viện 200 mẫu). |
| **3. `/app/uploads/teleprompter-recordings/...`** *(Video quay Teleprompter)* | `3` files (`221.427.135 bytes` ~ `211,2 MiB`, chiếm **>53%** dung lượng `/app/uploads`) | Dữ liệu **Private** của người dùng; giữ nguyên trên PVC/VPS cho tới khi anh muốn nâng cấp module Teleprompter đẩy sang **Private Bucket B2**. Chỉ rà DB kiểm tra xem file nào là rác test cũ không còn bản ghi `ContentTeleprompterRecording` thì mới dọn thủ công. | **Không** (Private, chưa gắn adapter) | **Không tự ý xóa** khi chưa đối chiếu bản ghi DB. |
| **4. `/app/uploads/video-transcriptions/...`** *(File xử lý tách âm thanh Whisper/ffmpeg)* | `31` files (`96.542.590 bytes` ~ `92,1 MiB`) | Dữ liệu tạm **Local Scratch**. Giữ nguyên trên ổ đĩa cục bộ cho Worker `ffmpeg`. Có thể chạy dọn định kỳ các thư mục job đã hoàn tất/hết hạn từ lâu để giải phóng ~92 MiB đĩa VPS. | **Không** | Chỉ dọn thư mục job cũ đã kết thúc. |
| **5. `/app/uploads/work/...`** *(Tệp đính kèm dự án/công việc)* | `5` files (`2.387.844 bytes` ~ `2,28 MiB`) | Dữ liệu **Private RBAC**. Giữ nguyên trên `/app/uploads/work/` và tiếp tục tải qua API `/api/v1/work-management/files/:id/download` (đã ép `private, no-store`). | **Không** | **Không xóa** (trừ file đã xóa vĩnh viễn trong module Work). |
| **6. `apps/web/public/*`** *(Ảnh hệ thống, logo, `/landing-pages/`, `/landing-page-assets/` đóng gói theo Web Docker)* | `1.489` files (gồm `970` `landing-pages`, `476` `landing-page-assets`, `35` `teleprompter`, v.v.) | **Giữ nguyên trong repo & Web image**. Khi domain `aibeego.com` chạy sau Cloudflare Proxy, trình duyệt và Edge tự cache các file tĩnh này với chi phí `0đ`. | **Không** | **Không xóa**. |

> **Trả lời ngắn gọn về ảnh trên hosting cũ:**
> 1. Trên VPS/hosting thực tế, ảnh Landing Page của khách (`/uploads/public/landing-pages/...`) sẽ được copy lên B2 bằng `scripts/migrate-media-to-b2.cjs --execute`, đối chiếu `SHA-256`, chuyển URL DB bằng `--switch-urls`, và **giữ nguyên bản gốc trên hosting ít nhất 30 ngày** làm lưới an toàn.
> 2. Bộ ảnh `landing-template-packs/` (682 file, ~85 MiB) và ảnh tĩnh `apps/web/public/` **giữ nguyên trên hosting/Web image**, không chạy migration tool lên chúng.
> 3. Tuyệt đối **không xóa** `/app/uploads/work/`, `/app/uploads/hrm/`, `/app/uploads/teleprompter-recordings/` — nếu VPS đầy đĩa, chỉ dọn các thư mục tạm cũ trong `/app/uploads/video-transcriptions/` sau khi đối chiếu job đã kết thúc.

---

## 4. Tiếp theo anh cần phải làm những gì? (Roadmap theo thứ tự ưu tiên)

### Pha A — Thiết lập hạ tầng B2 & Cloudflare cho môi trường DEV (Làm trước, KHÔNG đụng PROD)
1. **Trên Backblaze B2 Console** (chi tiết tại [docs/storage-b2-cloudflare-setup.md](../storage-b2-cloudflare-setup.md)):
   - Tạo 2 bucket DEV tách biệt: `aibeego-dev-public` (**Public**) và `aibeego-dev-private` (**Private**).
   - Tạo **Restricted Application Key** chỉ giới hạn quyền trên 2 bucket DEV này (tuyệt đối không dùng Master Key).
   - Bật **CORS Rule** (GET/HEAD) trên `aibeego-dev-public` và **Lifecycle Rule `AbortIncompleteMultipartUpload = 1 ngày`** trên cả 2 bucket.
   - Ghi lại: Endpoint (`https://s3.<region>.backblazeb2.com`), Region, Friendly Host (`f00X.backblazeb2.com`), `keyID`, `applicationKey`.
2. **Trên Cloudflare Dashboard (zone `aibeego.com`, Free Plan)**:
   - DNS Records: thêm `CNAME cdn-dev` → `f00X.backblazeb2.com`, bật **Proxied (mây cam)**.
   - SSL/TLS: bật **Full (strict)** (hoặc Configuration Rule SSL Strict cho `cdn-dev.aibeego.com`).
   - Transform Rule (`Rewrite URL`): khớp `(http.host eq "cdn-dev.aibeego.com" and starts_with(http.request.uri.path, "/dev/lp/") and not contains(http.request.uri.path, ".."))` → rewrite path thành `concat("/file/aibeego-dev-public", http.request.uri.path)`.
   - Transform Rule (`Modify Response Header`): xóa `x-bz-file-id`, `x-bz-file-name`, `x-bz-content-sha1`, `x-bz-upload-timestamp`, `x-amz-request-id`, `x-amz-id-2`; thêm `X-Content-Type-Options: nosniff`, `Cross-Origin-Resource-Policy: cross-origin`, `Access-Control-Allow-Origin: *`.
   - Cache Rule + Tiered Cache: cache status `200` tôn trọng `Cache-Control` origin (`immutable`), không cache `5xx`, bật **Smart Tiered Cache**.

### Pha B — Nạp biến & Diễn tập Migration trên DEV aibeego.com

Chỉ dùng hướng dẫn K3s khi đã xác minh cluster/context và vùng dữ liệu DEV. File cấu hình mẫu không chứng minh DEV đã chạy K3s.
3. **Cập nhật Secret `aibeego-runtime` của namespace `aibeego-dev`** (và biến build Web `NEXT_PUBLIC_CDN_URL=https://cdn-dev.aibeego.com` nếu build ảnh Web mới):
   ```ini
   STORAGE_DRIVER=b2
   STORAGE_ENV_PREFIX=dev
   STORAGE_S3_ENDPOINT=https://s3.<region>.backblazeb2.com
   STORAGE_S3_REGION=<region>
   STORAGE_S3_ACCESS_KEY_ID=<dev-b2-key-id>
   STORAGE_S3_SECRET_ACCESS_KEY=<dev-b2-application-key>
   STORAGE_S3_FORCE_PATH_STYLE=true
   STORAGE_PUBLIC_BUCKET=aibeego-dev-public
   STORAGE_PRIVATE_BUCKET=aibeego-dev-private
   STORAGE_PUBLIC_CDN_URL=https://cdn-dev.aibeego.com
   STORAGE_PRIVATE_URL_TTL_SECONDS=300
   ```
   Sau đó restart Pod `api` & `worker` trong `aibeego-dev` (không cần sửa `deploy/k3s/render.py`).
4. **Kiểm thử upload mới & `CF-Cache-Status: HIT` trên DEV**:
   - Upload 1 ảnh mới trong Landing Page Builder DEV → kiểm tra URL trả về có dạng `https://cdn-dev.aibeego.com/dev/lp/...` và không chứa `/file/aibeego-dev-public/`.
   - Chạy `curl -I "<CDN_URL>"` 2 lần liên tiếp để xác nhận lần 2 trả **`cf-cache-status: HIT`**, `cache-control: public, max-age=31536000, immutable`, **không** còn `x-bz-*`.
   - Thử gọi `https://cdn-dev.aibeego.com/file/aibeego-dev-private/...` để xác nhận bị chặn `403`/`404`.
5. **Diễn tập Migration & Rollback trên DEV** (chi tiết tại [docs/storage-b2-migration-runbook.md](../storage-b2-migration-runbook.md)):
   ```bash
   node scripts/migrate-media-to-b2.cjs --dry-run --scope=public-landing-pages
   node scripts/migrate-media-to-b2.cjs --execute --scope=public-landing-pages --org=<ORG_ID_TEST> --batch-size=50 --concurrency=3
   node scripts/migrate-media-to-b2.cjs --switch-urls --scope=public-landing-pages --org=<ORG_ID_TEST>
   # Diễn tập Rollback < 1 phút:
   node scripts/migrate-media-to-b2.cjs --rollback-urls --scope=public-landing-pages --org=<ORG_ID_TEST>
   ```
   Kiểm tra lại hiển thị Landing Page bản nháp, bản xuất bản, nhân bản trang, preview token, Custom Domain và Thùng rác/Khôi phục trên Media Library.

### Pha C — Chuẩn bị Go-Live Production (`cdn.marketingautoaz.com`) & Mở rộng tùy chọn
6. **Chỉ sau khi DEV đạt 100% checklist ở Pha B mới thao tác cho Production**:
   - Tạo cặp bucket riêng `aibeego-prod-public` & `aibeego-prod-private` + Application Key PROD riêng.
   - Tạo `CNAME cdn` trong zone `marketingautoaz.com` → `f00X.backblazeb2.com` (Proxied) + Transform Rule `/prod/lp/` riêng cho production.
   - Chạy backup DB (`node scripts/backup-landing-page-db.cjs backup`) trước giờ cutover PROD.
   - Nhánh `dev` chỉ triển khai DEV `https://aibeego.com`. Production `https://marketingautoaz.com` dùng workflow production riêng, từ `main`/release tag/commit đã nghiệm thu, GitHub environment `production` và đường dẫn VPS production đã xác minh. Chỉ sau khi được duyệt mới bật cấu hình storage production và migrate từng lô; không dùng renderer K3s DEV hoặc pipeline DEV để triển khai production.
7. **Hạng mục mở rộng tùy chọn sau Go-Live (chưa nằm trong đợt 1)**:
   - Nếu cần cắt tiếp ~85 MiB thư mục `landing-template-packs/` hoặc ~211 MiB `teleprompter-recordings/` & `work/`/`hrm/` khỏi PVC VPS sang B2: triển khai pha mở rộng riêng nối `StorageService` vào 3 service đó và bổ sung sub-scope migration tương ứng.

---

## 5. Tài liệu tham chiếu liên quan
- [Hướng dẫn cấu hình Backblaze B2 & Cloudflare Free CDN](../storage-b2-cloudflare-setup.md)
- [Runbook Migration B2, Diễn tập DEV, Rollback < 1 phút & Checklist Go-Live PROD](../storage-b2-migration-runbook.md)
- [Công cụ Migration CLI (`scripts/migrate-media-to-b2.cjs`)](../../scripts/migrate-media-to-b2.cjs)
- [Nhật ký bằng chứng Test Lab đầy đủ (`scripts/test-lab/README.md`)](../../scripts/test-lab/README.md)
