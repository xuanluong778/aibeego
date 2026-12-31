# Hướng dẫn cấu hình Backblaze B2 + Cloudflare CDN (Bandwidth Alliance — 0đ Egress)

> **Mô hình môi trường đã chốt:** Local `http://localhost:8080` → DEV `https://aibeego.com` → production `https://marketingautoaz.com`. CDN dự kiến: DEV `cdn-dev.aibeego.com`, production `cdn.marketingautoaz.com`. Xem [mô hình chuẩn](deployment-environments.md). Hạng mục1 chỉ sửa tài liệu/guard trong workspace; không đổi DNS, runtime, B2 hay OAuth. CDN cũ trong SDK/URL đã lưu được giữ tương thích đến đợt migration.


Tài liệu này là quy trình thao tác chuẩn cho Ai Bee Go trên K3s (`dev` trước, `prod` sau) để dùng **Backblaze B2** làm Object Storage đứng sau **Cloudflare Free CDN**, tận dụng **Bandwidth Alliance ($0 egress)** giữa B2 và Cloudflare mà **không làm lộ tên bucket `/file/<bucket>/` hay host `backblazeb2.com`** trong `LandingPage.draftSpec`, `publishedSpec`, hoặc HTML export.

> **QUAN TRỌNG:**
> - **TUYỆT ĐỐI KHÔNG** thay đổi DNS live hoặc biến môi trường **Production (`marketingautoaz.com` / `cdn.marketingautoaz.com`)** khi chưa kiểm chứng hoàn chỉnh trên DEV (`cdn-dev.aibeego.com`) và chưa có xác nhận phê duyệt triển khai.
> - **TUYỆT ĐỐI KHÔNG** dùng Backblaze Master Application Key trong runtime K3s. Luôn tạo key riêng giới hạn đúng bucket.
> - **TUYỆT ĐỐI KHÔNG** nối Cloudflare CDN công khai vào bucket Private (`aibeego-*-private`). Dữ liệu Private (CRM/HRM/AutoPost/Teleprompter/Work) chỉ đọc qua backend API bằng Presigned URL ngắn hạn (`STORAGE_PRIVATE_URL_TTL_SECONDS=300`).

---

## 1. Kiến trúc URL chuẩn & tính độc lập nhà cung cấp

- **URL lưu vào DB (`LandingPage`, `MediaAsset`) & HTML export:**
  - DEV: `https://cdn-dev.aibeego.com/dev/lp/<organizationId>/<pageId>/<filename>`
  - PROD: `https://cdn.marketingautoaz.com/prod/lp/<organizationId>/<pageId>/<filename>`
- **Đường đi thực tế khi người dùng tải ảnh từ Landing Page hoặc Custom Domain khách:**
  1. Trình duyệt gửi `GET https://cdn-dev.aibeego.com/dev/lp/org_1/page_1/hero.webp`.
  2. Cloudflare Edge kiểm tra Cache (HIT → trả ngay từ Edge).
  3. Nếu Cache MISS: Cloudflare Transform Rule rewrite path nội bộ thành `/file/aibeego-dev-public/dev/lp/org_1/page_1/hero.webp` và kéo từ `f00X.backblazeb2.com` qua HTTPS (TLS Full Strict).
  4. Cloudflare Modify Response Header xóa toàn bộ header nội bộ `x-bz-*`, thêm `X-Content-Type-Options: nosniff` và CORS `Access-Control-Allow-Origin: *`, rồi cache lại theo header `Cache-Control: public, max-age=31536000, immutable` do `StorageService` gửi lên khi upload.
- **Lợi ích khi chuyển sang Cloudflare R2 / nhà cung cấp khác:**
  - Landing Page chỉ giữ đường dẫn sạch trên hostname CDN cấu hình theo môi trường + `/<envPrefix>/lp/...`, không chứa `/file/<bucket>/`. Đổi bucket/driver chỉ cần cấu hình Transform Rule/CNAME ở Cloudflare và đổi `STORAGE_DRIVER` trên API, không gãy một ảnh nào trên các trang đã xuất bản.

---

## 2. Cấu hình Backblaze B2 (DEV trước, PROD tương ứng sau)

### Bước 2.1: Tạo 2 bucket tách biệt hoàn toàn theo môi trường

Tạo riêng bucket cho DEV và PROD trong Backblaze B2 Console (**Buckets → Create a Bucket**):

| Môi trường | Bucket Name | Files in Bucket | Ghi chú |
| --- | --- | --- | --- |
| **DEV** | `aibeego-dev-public` | **Public** | Chỉ chứa media Landing Page public (`dev/lp/...`), đi qua `cdn-dev.aibeego.com` |
| **DEV** | `aibeego-dev-private` | **Private** | Chứa `dev/auto-post/...`, `dev/work/...`, `dev/hrm/...`, `dev/teleprompter/...` |
| **PROD** | `aibeego-prod-public` | **Public** | Chỉ chứa media Landing Page public (`prod/lp/...`), đi qua `cdn.marketingautoaz.com` |
| **PROD** | `aibeego-prod-private` | **Private** | Dữ liệu nội bộ khách hàng PROD — cấm nối CDN công khai |

Ghi lại từ trang chi tiết bucket:
- **Endpoint S3** (ví dụ `https://s3.us-west-004.backblazeb2.com`)
- **Region** (ví dụ `us-west-004`)
- **Friendly URL host** cho Cloudflare CNAME (ví dụ `f004.backblazeb2.com`, xem trong mục *Friendly URL* của một object hoặc phần *Bucket Info*).

### Bước 2.2: Tạo Restricted Application Keys (Least Privilege)

Vào **App Keys → Add a New Application Key**. Khuyến nghị tạo 2 key tách biệt (hoặc ít nhất 1 key DEV và 1 key PROD hoàn toàn riêng biệt — **không dùng chung key giữa DEV và PROD**, **không tạo Master Key**):

- Quyền tối thiểu cần chọn (tùy giao diện S3-Compatible App Key của B2):
  - **Bucket scope:** chỉ chọn đúng 2 bucket DEV (`aibeego-dev-public` / `aibeego-dev-private`) cho môi trường DEV; chọn 2 bucket PROD cho môi trường PROD (hoặc tạo 2 key tách biệt Public / Private nếu vận hành cần cô lập sâu hơn).
  - **Name Prefix (tùy chọn):** `dev/` cho DEV, `prod/` cho PROD.
  - **Capabilities:** `listBuckets` (chỉ nếu công cụ backup cần), `listFiles`, `readFiles`, `writeFiles`, `deleteFiles`.
  - Ghi lại `keyID` (`STORAGE_S3_ACCESS_KEY_ID`) và `applicationKey` (`STORAGE_S3_SECRET_ACCESS_KEY`) ngay lúc tạo (B2 chỉ hiển thị `applicationKey` một lần).

### Bước 2.3: Cấu hình CORS cho bucket Public (`aibeego-dev-public` / `aibeego-prod-public`)

Mở **Bucket Settings → CORS Rules** trên bucket **Public** (không cần bật CORS công khai cho bucket Private) và chọn **Share everything in this bucket with every origin** hoặc cấu hình JSON S3/B2 tương ứng:

- **Allowed Origins:**
  - DEV: `https://aibeego.com`, `https://cdn-dev.aibeego.com` (hoặc `*` cho tài nguyên ảnh/video công khai trên Custom Domain của khách).
  - PROD: `*` trên bucket `*-public` cho phương thức chỉ đọc `GET, HEAD` là an toàn vì mọi khách hàng đều có thể gắn tên miền riêng (**Customer Custom Domain**) để tải ảnh/font Landing Page từ CDN.
- **Allowed Operations:** `b2_download_file_by_name`, `s3_get`, `s3_head`.
- **Expose Headers:** `ETag`, `Content-Length`, `Content-Type`, `Accept-Ranges`.
- **Max Age Seconds:** `86400`.

### Bước 2.4: Lifecycle Rules (Xóa Incomplete Multipart Uploads sau 24 giờ)

Để tránh file upload dở dang (multipart upload bị ngắt giữa chừng) chiếm dung lượng âm thầm:
1. Mở **Bucket Settings → Lifecycle Settings** trên cả bucket Public và Private.
2. Thêm rule Custom Lifecycle hoặc cấu hình B2 CLI/S3 Lifecycle:
   - Prefix: `""` (toàn bộ bucket)
   - `daysFromUploadingToHiding`: `null` (không tự động ẩn file đang hoạt động)
   - `daysFromHidingToDeleting`: `1` (hoặc bật **Keep only the last version** nếu không cần giữ version cũ vĩnh viễn)
   - **Quan trọng nhất (S3 AbortIncompleteMultipartUpload):** đặt **`AbortIncompleteMultipartUpload: DaysAfterInitiation = 1`** (24 giờ) qua B2 Bucket Lifecycle / `aws s3api put-bucket-lifecycle-configuration`.

Ví dụ file JSON cho lệnh `put-bucket-lifecycle-configuration`:

```json
{
  "Rules": [
    {
      "ID": "abort-incomplete-multipart-24h",
      "Filter": { "Prefix": "" },
      "Status": "Enabled",
      "AbortIncompleteMultipartUpload": {
        "DaysAfterInitiation": 1
      }
    }
  ]
}
```

---

## 3. Cấu hình Cloudflare DNS, SSL, Transform Rules & Cache Rules (Free Plan)

Cấu hình theo đúng zone và đối chiếu các chức năng/giới hạn của gói Cloudflare tại thời điểm triển khai; chưa coi các ví dụ là cấu hình đã nghiệm thu trên cloud.

### Bước 3.1: DNS Records (Proxied)

DEV: vào Cloudflare Dashboard → zone `aibeego.com` → **DNS → Records**. Production dùng riêng zone `marketingautoaz.com`; không tạo record production trong zone DEV.

| Type | Name | Target (B2 Friendly Host) | Proxy status | Môi trường |
| --- | --- | --- | --- | --- |
| `CNAME` | `cdn-dev` | `f00X.backblazeb2.com` *(thay bằng cluster thật của bạn)* | **Proxied (mây cam)** | DEV — zone `aibeego.com` |
| `CNAME` | `cdn` | `f00X.backblazeb2.com` *(giữ chưa trỏ nếu PROD chưa duyệt)* | **Proxied (mây cam)** | PROD — zone `marketingautoaz.com` |

> Lưu ý: Bắt buộc bật **Proxied (mây cam)** để lưu lượng đi qua Cloudflare Edge và kích hoạt **Bandwidth Alliance ($0 egress)**. Không trỏ DNS `cdn-dev` sang `s3.*.backblazeb2.com` nếu không dùng rule S3 tương ứng; dùng **Friendly URL host (`f00X.backblazeb2.com`)** kết hợp Transform Rule `/file/<bucket>` bên dưới là chuẩn Bandwidth Alliance chính thức của Backblaze.

### Bước 3.2: SSL/TLS Encryption Mode

Vào **SSL/TLS → Overview**:
- Bắt buộc chọn **Full (strict)**.
- Tuyệt đối không dùng **Flexible** (vì kết nối từ Cloudflare tới Backblaze B2 luôn hỗ trợ chứng chỉ TLS hợp lệ trên `*.backblazeb2.com`; nếu có subdomain khác trong zone chưa hỗ trợ HTTPS, dùng **Configuration Rules** riêng cho `cdn-dev.aibeego.com` / `cdn.marketingautoaz.com` đặt SSL = **Strict**).

### Bước 3.3: Transform Rules — URL Rewrite (Giấu tên bucket B2)

Vào **Rules → Transform Rules → Rewrite URL**:

1. **Rule cho DEV (`b2-clean-url-dev`):**
   - **When incoming requests match (Custom filter expression):**
     ```text
     (http.host eq "cdn-dev.aibeego.com" and starts_with(http.request.uri.path, "/dev/lp/") and not contains(http.request.uri.path, ".."))
     ```
   - **Path → Rewrite to → Dynamic:**
     ```text
     concat("/file/aibeego-dev-public", http.request.uri.path)
     ```
   - **Query:** Preserve.

2. **Rule cho PROD (`b2-clean-url-prod`, tạo sẵn hoặc bật khi lên PROD):**
   - **Custom filter expression:**
     ```text
     (http.host eq "cdn.marketingautoaz.com" and starts_with(http.request.uri.path, "/prod/lp/") and not contains(http.request.uri.path, ".."))
     ```
   - **Path → Rewrite to → Dynamic:**
     ```text
     concat("/file/aibeego-prod-public", http.request.uri.path)
     ```
   - **Query:** Preserve.

> **Lớp bảo vệ path:** Nhờ điều kiện `starts_with(http.request.uri.path, "/dev/lp/")` và `not contains(..., "..")`:
> - Người ngoài không thể gọi `https://cdn-dev.aibeego.com/file/aibeego-prod-private/...` để nhảy sang bucket khác.
> - URL gốc luôn sạch `https://cdn-dev.aibeego.com/dev/lp/<org>/<page>/<file>`.

### Bước 3.4: Transform Rules — Modify Response Header (Xóa `x-bz-*`, thêm Security & CORS Headers)

Tạo rule riêng trong từng zone. Mẫu dưới đây dành cho DEV; khi triển khai production, tạo bản riêng trong zone `marketingautoaz.com` và đổi host thành `cdn.marketingautoaz.com`.

Vào **Rules → Transform Rules → Modify Response Header → Create rule**:
- **Rule name:** `cdn-public-clean-headers`
- **Custom filter expression:**
  ```text
  (http.host eq "cdn-dev.aibeego.com")
  ```
- **Actions:**
  1. `Remove` response header: `x-bz-file-id`
  2. `Remove` response header: `x-bz-file-name`
  3. `Remove` response header: `x-bz-content-sha1`
  4. `Remove` response header: `x-bz-upload-timestamp`
  5. `Remove` response header: `x-amz-request-id`
  6. `Remove` response header: `x-amz-id-2`
  7. `Set static` response header: `X-Content-Type-Options` = `nosniff`
  8. `Set static` response header: `Cross-Origin-Resource-Policy` = `cross-origin`
  9. `Set static` response header: `Access-Control-Allow-Origin` = `*`
  10. `Set static` response header: `Access-Control-Allow-Methods` = `GET, HEAD, OPTIONS`

> Nếu số lượng Modify Response Header action bị giới hạn theo gói Free tại thời điểm cấu hình, ưu tiên giữ theo thứ tự: xóa `x-bz-file-name`, `x-bz-file-id`, `x-bz-content-sha1` + set `X-Content-Type-Options: nosniff` và `Access-Control-Allow-Origin: *` (kết hợp B2 CORS rule ở Bước 2.3 để luôn trả header CORS đầy đủ).

### Bước 3.5: Cache Rules (Cache Everything + Respect Immutable TTL)

Tạo Cache Rule riêng theo zone/host tương tự quy tắc header; không áp dụng cache lên API/private.

Vào **Caching → Cache Rules → Create rule**:
- **Rule name:** `aibeego-cdn-media-immutable`
- **Custom filter expression:**
  ```text
  (http.host eq "cdn-dev.aibeego.com" and not contains(http.request.uri.path, ".."))
  ```
- **Cache eligibility:** `Eligible for cache`
- **Edge TTL:** `Use cache-control header if present, cache request with Cloudflare's default TTL if not` (hoặc Override tối đa `1 year` cho các status `200`, không cache `4xx/5xx`: đặt `Status code TTL: 404 = 10s, 500..599 = 0s`).
- **Browser TTL:** `Respect origin` (backend gửi sẵn `Cache-Control: public, max-age=31536000, immutable` và `Content-Disposition: inline`).
- Đối chiếu Smart Shield/Tiered Cache và gói Cloudflare trước khi bật; không coi mọi tùy chọn nâng cao đều miễn phí. Xem https://developers.cloudflare.com/smart-shield/get-started/.

---

## 4. Mẫu biến môi trường API/Worker & Next.js (DEV vs production)

Renderer `deploy/k3s/render.py` chỉ nhận DEV; không dùng renderer đó cho production. Các mẫu B2 dưới đây chưa được nạp vào runtime bởi hạng mục1.

### DEV — chỉ dùng K3s sau khi hạ tầng đã được xác minh (`STORAGE_*` trong Secret/ConfigMap DEV — chỉ kích hoạt khi hạ tầng B2 + DNS `cdn-dev` sẵn sàng)

```ini
STORAGE_DRIVER=b2
STORAGE_ENV_PREFIX=dev
STORAGE_S3_ENDPOINT=https://s3.us-west-004.backblazeb2.com
STORAGE_S3_REGION=us-west-004
STORAGE_S3_ACCESS_KEY_ID=<dev-b2-key-id>
STORAGE_S3_SECRET_ACCESS_KEY=<dev-b2-application-key>
STORAGE_S3_FORCE_PATH_STYLE=true
STORAGE_PUBLIC_BUCKET=aibeego-dev-public
STORAGE_PRIVATE_BUCKET=aibeego-dev-private
STORAGE_PUBLIC_CDN_URL=https://cdn-dev.aibeego.com
STORAGE_PRIVATE_URL_TTL_SECONDS=300
STORAGE_REQUEST_TIMEOUT_MS=20000

# Web Next.js (build/runtime env cho <Image />, không chứa secret)
NEXT_PUBLIC_CDN_URL=https://cdn-dev.aibeego.com
```

### Production marketingautoaz.com — quy trình riêng (CHỈ áp dụng sau khi DEV nghiệm thu đầy đủ và được duyệt)

```ini
STORAGE_DRIVER=b2
STORAGE_ENV_PREFIX=prod
STORAGE_S3_ENDPOINT=https://s3.<prod-region>.backblazeb2.com
STORAGE_S3_REGION=<prod-region>
STORAGE_S3_ACCESS_KEY_ID=<prod-b2-key-id>
STORAGE_S3_SECRET_ACCESS_KEY=<prod-b2-application-key>
STORAGE_S3_FORCE_PATH_STYLE=true
STORAGE_PUBLIC_BUCKET=aibeego-prod-public
STORAGE_PRIVATE_BUCKET=aibeego-prod-private
STORAGE_PUBLIC_CDN_URL=https://cdn.marketingautoaz.com
STORAGE_PRIVATE_URL_TTL_SECONDS=300
```

> **Backward compatibility:** Toàn bộ file cũ đã lưu ở `/uploads/...` trước ngày chuyển sang B2 vẫn tiếp tục được phục vụ song song bởi Nginx (`location /uploads/`) và backend fallback cho tới khi chạy script backfill (Prompt 4).

---

## 5. Checklist nghiệm thu trực tiếp trên `cdn-dev.aibeego.com` trước khi duyệt PROD

Sau khi thao tác xong Phần 2 và Phần 3 trên Cloudflare + B2 DEV, chạy kiểm tra thực tế từ terminal:

```bash
# 1. Xác nhận URL sạch trả về qua Cloudflare (lần 1 MISS hoặc DYNAMIC, lần 2 phải HIT)
curl -I "https://cdn-dev.aibeego.com/dev/lp/<orgId>/<pageId>/<sample>.webp"
curl -I "https://cdn-dev.aibeego.com/dev/lp/<orgId>/<pageId>/<sample>.webp"

# Kiểm tra bắt buộc trên header response:
# - HTTP/2 200
# - cf-cache-status: HIT (ở lần gọi thứ 2+)
# - cache-control: public, max-age=31536000, immutable
# - x-content-type-options: nosniff
# - KHÔNG có header x-bz-file-name / x-bz-file-id

# 2. Xác nhận chặn path traversal & chặn truy cập bucket private qua CDN
curl -I "https://cdn-dev.aibeego.com/file/aibeego-dev-private/dev/auto-post/test.png"
# Kỳ vọng: 404 Not Found hoặc 403 Forbidden

# 3. Kiểm tra ảnh/video trên Custom Domain Landing Page:
# - DevTools Network tab tải ảnh 200 OK, không lỗi CORS / Mixed Content / CSP
# - Kiểm tra JSON draftSpec & HTML export không chứa chuỗi "/file/" hay "backblazeb2.com"
```

Khi toàn bộ mục trên đều PASS trên DEV mới đề xuất triển khai lên PROD (`cdn.marketingautoaz.com`).
