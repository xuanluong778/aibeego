# BÁO CÁO KIỂM TOÁN BẢO MẬT & TỐI ƯU KIẾN TRÚC UPLOAD ẢNH TRÊN VPS TÀI NGUYÊN THẤP
**Hệ thống:** AiBeego / MarketingSpa Monorepo (77 Business Flows — NestJS API, Next.js 15, BullMQ Worker, PostgreSQL 16, PgBouncer, Redis 7, Nginx/Caddy)  
**Ngày kiểm toán:** 11/12/2026  
**Baseline đối chiếu:** Sau bản phát hành bảo mật `security-20261210-635a284791` (mục 1–9 ngày 10/12/2026)  
**Chuẩn tham chiếu:** OWASP ASVS v4.0.3, OWASP Top 10:2025, NIST SP 800-57, CIS Docker Benchmark

---

## 1. Tóm tắt Điều hành (Executive Summary)

Đợt phát hành `security-20261210` ngày 10/12/2026 đã giải quyết tốt 9 vấn đề nền tảng (đóng đăng ký bỏ qua OTP, vá XSS trên CSS Landing Page, ẩn trường nhạy cảm API HRM, tách endpoint tải file HRM/Work, thu hồi phiên khi khóa tổ chức/nhân sự, xử lý trùng slug công khai, RBAC chi nhánh và Lua sliding-window rate limit trên Redis). Ngoài ra, hệ thống có những module được thiết kế phòng thủ rất bài bản như `ssrf-fetch.ts` (ghim IP công khai chống DNS Rebinding) và `AssistantPendingActionService` (one-time confirmation token + che PII).

Tuy nhiên, qua rà soát mã nguồn toàn diện ở cấp độ Enterprise Architecture trên toàn bộ 77 flows và cấu hình triển khai VPS, hệ thống vẫn tồn tại **13 lỗ hổng bảo mật & điểm nghẽn kiến trúc chưa được xử lý** (gồm **3 Critical - P0**, **4 High - P1**, **5 Medium - P2**, **1 Low - P3**). Đặc biệt, thiết kế pipeline upload và phục vụ ảnh hiện tại đang tiêu tốn **gấp 3–5 lần RAM/CPU cần thiết** trên VPS nhỏ và tiềm ẩn nguy cơ đánh sập toàn bộ API container (`OOM Killer` & `Prisma Connection Pool Starvation`) chỉ với vài lượt upload đồng thời.

### Bảng Tổng hợp Phát hiện Bảo mật & Vận hành

| Mã | Mức độ | Hạng mục / Lỗ hổng | Thành phần bị ảnh hưởng | Tác động chính |
| :--- | :---: | :--- | :--- | :--- |
| **SEC-01** | **CRITICAL (P0)** | Snapshot toàn bộ DB PostgreSQL được commit thẳng vào Git (`!backups/github-sync/**`) & lưu tại root | `.gitignore`, `backups/github-sync/*.zip`, `docs/reports/**/*.zip` | Lộ toàn bộ dữ liệu khách hàng, password hash, ciphertext khi lộ Git/CI token; phình dung lượng clone trên VPS |
| **SEC-02** | **CRITICAL (P0)** | `yt-dlp` tải/chạy mã JS động từ GitHub (`ejs:github`), nhận trọn `process.env` & bypass ghim IP SSRF | `video-transcription-remote.ts`, `video-transcription-stt.ts` | Rủi ro Supply-Chain RCE, lộ toàn bộ khóa chủ (`ENCRYPTION_KEY`, `DATABASE_URL`) và SSRF qua HTTP redirect/HLS |
| **SEC-03** | **CRITICAL (P0)** | `memoryStorage()` trên 13/14 endpoint upload + giải nén ZIP đồng bộ (>1 GB RAM/req) + Nginx `270m` global | `upload-policy.ts`, `template-pack.ts`, `deploy/vps-9999/nginx.conf` | Tràn bộ nhớ `OOM Killer` đánh sập API toàn sàn trên VPS ít RAM; treo cứng Event Loop |
| **SEC-04** | **HIGH (P1)** | Vỡ cô lập đa tenant (Cross-Tenant IDOR) tại `/uploads/*` cho thư mục ngoài `work/hrm` & lộ JWT trên URL | `authenticated-uploads.middleware.ts`, `main.ts` | User của Tenant B đọc được media private (`/uploads/auto-post/{orgA}/...`) của Tenant A; lộ JWT trong log |
| **SEC-05** | **HIGH (P1)** | Thiếu `PermissionsGuard` & chặn `WORK_ONLY` trên `BillingController` — cho phép hủy đơn QR của chủ Spa | `billing.controller.ts`, `billing.service.ts` | Nhân viên hoặc cộng tác viên ngoài xem hóa đơn, kích hoạt trial, hoặc làm hủy mã VietQR đang chuyển khoản |
| **SEC-06** | **HIGH (P1)** | Biến môi trường `HRM_PERMISSIONS_ENFORCE=false` tắt ngầm RBAC trên **toàn bộ hệ thống** (Shadow Mode) | `permissions.guard.ts` | Lỗi đặt tên biến khiến vận hành dễ vô hiệu hóa phân quyền của Sales, Finance, CRM, Marketing, Landing Page |
| **SEC-07** | **HIGH (P1)** | Vòng lặp `O(N)` gọi `stat()` từng file trên đĩa + ghi file ngay **bên trong DB Transaction** (`writePlanFile`) | `plan-storage.ts`, `ecosystem.config.cjs` | Làm cạn kiệt pool 6 kết nối Prisma/PgBouncer (`P2024 Timeout`), gây tê liệt toàn bộ API khi có 6 lượt upload cùng lúc |
| **SEC-08** | **MEDIUM (P2)** | Container `api` & `worker` chạy quyền `root` (`uid=0`), Redis không mật khẩu & chính sách `noeviction` | `apps/api/Dockerfile`, `apps/worker/Dockerfile`, `docker-compose.yml` | Leo thang đặc quyền nếu container bị khai thác; đầy RAM Redis 512MB sẽ làm toàn bộ API trả lỗi `503` |
| **SEC-09** | **MEDIUM (P2)** | Lỗi "Silent Empty Backup" xóa sạch bản sao lưu cũ khi `pg_dump` lỗi trong `docker/postgres/backup.sh` | `docker/postgres/backup.sh` | Tạo file `.sql.gz` rỗng 20 byte vẫn báo thành công rồi xóa bản backup thật cũ; chưa mã hóa bản lưu cục bộ |
| **SEC-10** | **MEDIUM (P2)** | Dùng chung `ENCRYPTION_KEY` để ký URL công khai, gọi `scryptSync` lặp lại không cache & lộ Page Token trên URL | `upload-signed-url.ts`, `encryption.util.ts`, `auto-post-publish.ts` | Vi phạm tách biệt khóa NIST; tốn 30–60ms CPU khóa Event Loop mỗi lần giải mã; khó xoay vòng khóa (Key Rotation) |
| **SEC-11** | **MEDIUM (P2)** | Upload thiếu kiểm tra Magic Bytes, không xóa EXIF (lộ GPS) & rò rỉ file public vĩnh viễn sau khi xóa trang | `upload-policy.ts`, `landing-pages.service.ts` | Giả mạo MIME type; lộ tọa độ GPS người chụp ảnh; ảnh của Landing Page đã xóa vẫn mở công khai và kẹt cứng quota |
| **SEC-12** | **MEDIUM (P2)** | Thiếu HTTP Security Headers (`Helmet`/CSP/HSTS), SePay HMAC không chặn replay timestamp & lộ endpoint Caddy `ask` | `main.ts`, `docker/nginx/nginx.conf`, `billing.service.ts`, `Caddyfile.landing-domains` | Giảm khả năng phòng thủ Clickjacking/MIME/SSL-strip; cho phép dò quét tên miền khách hàng qua `/domains/resolve` |
| **SEC-13** | **LOW (P3)** | Chạy DDL `ALTER TABLE` lúc khởi động API (`onModuleInit`) & dùng `$queryRawUnsafe` thay vì `Prisma.sql` | `work-management-schema.service.ts`, `chatbot-cskh.service.ts` | Tranh chấp khóa bảng (`ACCESS EXCLUSIVE`) khi scale/deploy nhiều instance; buộc tài khoản DB runtime giữ quyền DDL |

---

## 2. Phân tích Chi tiết Lỗ hổng Bảo mật & Phương án Khắc phục

### SEC-01 [CRITICAL - P0]: Rò rỉ Snapshot Cơ sở dữ liệu PostgreSQL trong Git History

- **Vị trí mã nguồn:**
  - `.gitignore` (dòng 36–38): chủ động mở ngoại lệ `!backups/github-sync/` và `!backups/github-sync/**`.
  - `backups/github-sync/README.md` & `backups/github-sync/marketingspa-sync-20261116.zip` (đang được Git theo dõi trực tiếp qua `git ls-files`).
  - `docs/reports/cleanup-execution-2026-11-28/ROLLBACK_ORGANIZATION.zip` và các gói `.zip` kiểm toán đang nằm trong Git tree.
  - Thư mục gốc workspace còn chứa bản sao lưu đầy đủ `marketingspa-db-full-20261111_224328.zip` (~23 MB).
- **Cơ chế & Tác động:**
  - Theo chính `backups/github-sync/README.md`, file `.zip` chứa toàn bộ dump PostgreSQL (`users`, `organizations`, `landing_pages`, password hashes, ciphertext tích hợp...). Trong môi trường doanh nghiệp, việc lưu dữ liệu DB thật vào Git vi phạm nghiêm trọng nguyên tắc tách biệt mã nguồn và dữ liệu (ISO 27001 A.8.12 / SOC2): mọi lập trình viên, máy build CI/CD, SSH deploy key trên VPS hoặc sự cố lộ quyền đọc repo GitHub đều dẫn đến mất toàn bộ cơ sở dữ liệu lịch sử (kể cả khi xóa ở commit mới, dữ liệu vẫn nằm vĩnh viễn trong `.git/objects`). Ngoài ra, thư mục `.git` phình to gây tốn ổ đĩa SSD trên VPS mỗi lần `git pull`/build Docker context.
- **Phương án khắc phục:**
  1. Xóa toàn bộ `backups/**` và `docs/reports/**/*.zip` khỏi lịch sử Git bằng `git filter-repo --path backups/github-sync --invert-paths` (thực hiện ngoài giờ, force-push có kiểm soát).
  2. Xóa hai dòng `!backups/github-sync/` và `!backups/github-sync/**` trong `.gitignore`; chặn cứng `*.dump`, `*.sql.gz`, `backups/**`.
  3. Thay cơ chế đồng bộ DB dev bằng `prisma db seed` sinh dữ liệu giả lập (synthetic fixtures), hoặc tải snapshot mã hóa `age`/`gpg` từ một bucket Cloudflare R2 nội bộ có phân quyền IAM ngắn hạn.
  4. Xoay vòng (rotate) mật khẩu/khóa nếu trong bản dump `20261116` từng chứa bất kỳ credential hoặc hash tài khoản quản trị nào còn đang dùng trên production.

---

### SEC-02 [CRITICAL - P0]: Rủi ro Supply-Chain RCE, Lộ Toàn bộ `process.env` & Bypass SSRF trong `yt-dlp`

- **Vị trí mã nguồn:**
  - `apps/api/src/video-transcription/video-transcription-remote.ts` (dòng 23–49).
  - `apps/worker/src/lib/video-transcription-stt.ts` (dòng 47–68).
  - `ecosystem.config.cjs` (dòng 201: `YT_DLP_REMOTE_COMPONENTS: 'ejs:github'`).
  - `apps/api/src/video-transcription/video-transcription.service.ts` (dòng 252–271).
- **Cơ chế & Tác động:**
  1. **Tải và thực thi mã nguồn động từ bên thứ ba trên Production:** Tham số `--remote-components ejs:github` kết hợp `--js-runtimes node:...` cho phép `yt-dlp` tải mã JavaScript giải challenge trực tiếp từ GitHub về chạy bằng Node.js runtime ngay trong lúc xử lý request của người dùng. Nếu repo upstream hoặc kênh phân phối gặp sự cố supply-chain, mã độc được thực thi thẳng trên máy chủ production.
  2. **Truyền trọn bộ `process.env` vào tiến trình con (`spawn(..., { env: process.env })`):** Tiến trình `yt-dlp` và runtime JS con của nó được thừa hưởng toàn bộ biến môi trường nhạy cảm của API/Worker (`DATABASE_URL`, `ENCRYPTION_KEY`, `JWT_SECRET`, `OPENAI_API_KEY`, `SEPAY_WEBHOOK_SECRET`, `BACKUP_R2_SECRET_ACCESS_KEY`...).
  3. **Khoảng trống SSRF qua Redirect & Manifest:** `VideoTranscriptionService` gọi `assertPublicHttpUrl` để kiểm tra DNS của URL đầu tiên (ví dụ shortlink hợp lệ thuộc allowlist như `vm.tiktok.com`, `fb.watch`, `youtu.be`), nhưng sau đó chuyển URL cho binary `yt-dlp` tự thực hiện kết nối mạng. Khác với `ssrf-fetch.ts`, `yt-dlp` không ghim IP đã xác thực mà tự động đi theo HTTP `301/302` redirects và các URL phân mảnh bên trong playlist HLS/M3U8/DASH.
  4. **Chạy `yt-dlp` trực tiếp trên tiến trình API (`probeUrl`):** Endpoint `probe` tạo tiến trình `yt-dlp` với timeout tới 90 giây ngay trên container `api`, dễ làm nghẽn CPU/RAM của API chính trên VPS nhỏ.
- **Phương án khắc phục:**
  1. **Cắt đứt `process.env` khi gọi `spawn`:** Chỉ truyền môi trường tối thiểu:
     ```ts
     const safeEnv = {
       PATH: process.env.PATH || '/usr/local/bin:/usr/bin:/bin',
       HOME: '/tmp',
       TMPDIR: '/tmp',
       LANG: 'C.UTF-8',
       NO_PROXY: '*',
     };
     ```
  2. **Đóng băng thành phần `yt-dlp` lúc Build:** Gỡ `--remote-components ejs:github` khỏi runtime production; cài đặt phiên bản `yt-dlp` và gói solver cố định có kiểm tra SHA-256 trong bước build image, đồng thời truyền thêm `--no-exec --max-filesize 200M --compat-options no-external-downloader`.
  3. **Cô lập mạng Egress cho tiến trình tải media:** Đưa cả `probeUrl` về chạy qua hàng đợi Worker hoặc một sidecar container `media-fetcher` chạy trên Docker network riêng không có route tới `postgres`, `redis`, `api` và chặn dải RFC1918 / `169.254.0.0/16` ở tầng `iptables`/proxy.

---

### SEC-03 [CRITICAL - P0]: Cạn kiệt RAM (`OOM DoS`) do `memoryStorage()` Toàn cục & Giải nén ZIP Đồng bộ

- **Vị trí mã nguồn:**
  - `apps/api/src/common/uploads/upload-policy.ts` (dòng 129–142 & 243–249): `storage: memoryStorage()` cho tất cả profile (`work`: **100 MB**, `media`: **25 MB**, `lp_background`: **25 MB**, `document`: **25 MB**, `image`: **10 MB**, `video_transcription`: mặc định **500 MB** — riêng controller `video-transcription` đã ghi đè sang `diskStorage`, nhưng 13 điểm upload còn lại đều giữ `memoryStorage()`).
  - `apps/api/src/landing-pages/landing-pages.controller.ts` (dòng 63–66): `FilesInterceptor('files', 300, { storage: memoryStorage(), limits: { fileSize: 256MB, files: 300 } })`.
  - `apps/api/src/landing-pages/template-pack.ts` (dòng 176–239) & `template-pack-bulk.ts` (dòng 166–233): `inflateRawSync` giải nén đồng bộ tối đa **400 MiB** vào `Map<string, Buffer>` rồi đóng gói lại bằng `Buffer.concat` (~400 MiB nữa) -> **> 1.05 GB RAM đỉnh trên một request đơn lẻ**.
  - `deploy/vps-9999/nginx.conf` (dòng 8): `client_max_body_size 270m;` đặt ở cấp `server` cho **mọi URL**.
- **Tác động:**
  - Trên VPS 4 GB RAM (đã chia sẻ cho PostgreSQL, Redis 512 MB, Next.js, Worker và 2 instance API), chỉ cần **4–6 người dùng hợp lệ** tải đồng thời file đính kèm công việc (`work` 80–100 MB) sẽ đẩy bộ nhớ RSS của Node.js vượt trần, kích hoạt Linux `OOM Killer` giết chết tiến trình API, làm gián đoạn toàn bộ phiên làm việc và webhook thanh toán/tin nhắn.
- **Phương án khắc phục:**
  1. Chuyển toàn bộ profile có `maxBytes > 2 MB` trong `createUploadMulterOptions` từ `memoryStorage()` sang `diskStorage()` ghi tạm vào `/tmp/aibeego-uploads` (kèm middleware `res.on('finish')` dọn file tạm chắc chắn), hoặc chuyển hẳn sang **Presigned Upload lên Cloudflare R2** (xem Mục 3).
  2. Giới hạn `client_max_body_size 2m;` mặc định ở khối `server` trong mọi file `nginx.conf`; chỉ mở `25m` hoặc `100m` ở đúng `location` upload cụ thể.
  3. Với `template-pack-bulk`, chuyển giải nén ZIP sang luồng stream bất đồng bộ (`yauzl` theo từng entry) hoặc đẩy vào BullMQ job cho Super Admin thay vì chạy `inflateRawSync` trên Event Loop của API.

---

### SEC-04 [HIGH - P1]: Vỡ Cô lập Đa Tenant (Cross-Tenant IDOR) tại Middleware `/uploads/*` & Lộ JWT qua URL

- **Vị trí mã nguồn:**
  - `apps/api/src/common/middleware/authenticated-uploads.middleware.ts` (dòng 66–127).
  - `apps/api/src/main.ts` (dòng 64–85).
  - `apps/api/src/auto-post/auto-post-media.util.ts` (dòng 99–125: lưu file tại `/uploads/auto-post/{orgId}/{file}`).
- **Cơ chế & Tác động:**
  - Middleware chặn truy cập trực tiếp với hai thư mục `work` và `hrm` (dòng 69), mở công khai cho `public/` (dòng 79), nhưng với tất cả các đường dẫn private còn lại trong `/uploads/*` (điển hình là `/uploads/auto-post/{orgId}/{file}`), nhánh xác thực Bearer JWT (dòng 113–127) chỉ kiểm tra người gọi có phiên đăng nhập hợp lệ ở **bất kỳ tổ chức nào** (`!payload?.organizationId || !payload.sub`), **không hề kiểm tra thư mục `{orgId}` trong đường dẫn file có trùng với `payload.organizationId` hay không**!
  - Đồng thời, dòng 99–108 vẫn tiếp nhận `?access_token=<JWT>` trên query string (dù đã gắn header `Deprecation`), khiến JWT phiên làm việc bị ghi thẳng vào access log của Nginx, lịch sử trình duyệt và rò rỉ qua `Referer` header nếu trang chứa liên kết ngoài.
- **Phương án khắc phục:**
  1. Áp dụng nguyên tắc **Deny-by-Default theo Tenant Path**: Mọi đường dẫn private dưới `/uploads/<module>/<orgId>/...` bắt buộc phải trích xuất segment `<orgId>` và so sánh chặt `requestedOrgId === payload.organizationId`; nếu đường dẫn không tuân theo cấu trúc `<module>/<orgId>/...` thì trả `403 Forbidden` (chỉ phục vụ qua Resource Controller riêng như HRM/Work).
  2. Gỡ bỏ hoàn toàn việc đọc `req.query.access_token`.

---

### SEC-05 [HIGH - P1]: Thiếu Phân quyền RBAC & Chặn `WORK_ONLY` trên `BillingController`

- **Vị trí mã nguồn:**
  - `apps/api/src/billing/billing.controller.ts` (dòng 89–128).
  - `apps/api/src/billing/billing.service.ts` (dòng 594–750).
- **Cơ chế & Tác động:**
  - Các route `GET billing/subscription`, `GET billing/entitlements`, `GET billing/trial/status` đã có kiểm tra `if (user.accountScope === 'WORK_ONLY')`, nhưng 6 route thao tác quan trọng ngay bên dưới (`POST billing/trial/activate`, `POST billing/orders`, `POST billing/credit-orders`, `GET billing/orders`, `GET billing/orders/:idOrCode`, `POST billing/orders/:id/cancel`) chỉ dùng `@UseGuards(JwtAuthGuard, TenantGuard)` — **không có `PermissionsGuard` và không chặn `WORK_ONLY`**.
  - Đặc biệt, hàm `createOrder` (`billing.service.ts:603`) tự động hủy toàn bộ đơn `PENDING` hiện có của tổ chức (`status: CANCELLED`). Một nhân viên bình thường hoặc cộng tác viên ngoài (`WORK_ONLY`) có thể: (a) xem toàn bộ lịch sử mua gói của công ty; (b) tự ý bấm kích hoạt mất lượt dùng thử 3 ngày; (c) gọi tạo đơn hoặc hủy đơn làm **vô hiệu hóa mã VietQR ngay lúc Chủ Spa đang chuyển khoản**, khiến tiền vẫn trừ ở ngân hàng nhưng SePay webhook nhận về bị lệch trạng thái đơn đã `CANCELLED`!
- **Phương án khắc phục:**
  1. Bổ sung `PermissionsGuard` và `@RequirePermissionsEnforced('billing.manage')` (hoặc giới hạn chỉ `OWNER` / `SUPER_ADMIN`) cho toàn bộ nhóm route tạo/xem/hủy đơn và kích hoạt trial.
  2. Chặn cứng `if (user.accountScope === 'WORK_ONLY') throw new ForbiddenException(...)` ngay tại Guard hoặc đầu các hàm service của `BillingService`.

---

### SEC-06 [HIGH - P1]: Bẫy Cấu hình `HRM_PERMISSIONS_ENFORCE=false` Vô hiệu hóa RBAC Toàn Hệ thống

- **Vị trí mã nguồn:** `apps/api/src/common/guards/permissions.guard.ts` (dòng 44–58).
- **Cơ chế & Tác động:**
  ```ts
  const enforce = process.env.HRM_PERMISSIONS_ENFORCE !== 'false' || forceEnforce === true;
  if (!enforce) {
    this.logger.warn(`[shadow] thiếu quyền ...`);
    return true;
  }
  ```
  - Dù biến môi trường mang tên `HRM_PERMISSIONS_ENFORCE`, `PermissionsGuard` lại là guard bảo vệ quyền cho **toàn bộ ứng dụng** (Landing Pages, Sales, Finance, CRM, Leads, Zalo Marketing, Email Marketing...). Phần lớn các controller dùng `@RequirePermissions(...)` (không có `forceEnforce = true`). Nếu kỹ sư vận hành đặt `HRM_PERMISSIONS_ENFORCE=false` để test mềm phân hệ Nhân sự, toàn bộ kiểm soát phân quyền của hàng chục phân hệ tài chính/kinh doanh khác sẽ âm thầm mở toang (chỉ ghi warning vào log và cho phép thực thi!).
- **Phương án khắc phục:**
  1. Trên môi trường `NODE_ENV === 'production'`, bắt buộc `enforce = true` tuyệt đối cho mọi quyền, không cho phép tắt qua biến môi trường.
  2. Nếu vẫn cần chế độ shadow ở môi trường dev/staging cho riêng HRM, phải giới hạn phạm vi: `const isHrmOnly = required.every((p) => p.startsWith('hrm.'));`.

---

### SEC-07 [HIGH - P1]: Cạn kiệt Connection Pool Database do Vòng lặp `O(N)` Disk `stat()` trong DB Transaction

- **Vị trí mã nguồn:**
  - `apps/api/src/common/uploads/plan-storage.ts` (dòng 12–59).
  - `ecosystem.config.cjs` (dòng 141–143: `API_INSTANCES = 2`, `API_PRISMA_POOL = 6`).
- **Cơ chế & Tác động:**
  - Mỗi khi upload bất kỳ file nào (ảnh Landing Page, đính kèm HRM, Work, Video), `writePlanFile` mở một PostgreSQL `$transaction` (timeout 30 giây) giữ `pg_advisory_xact_lock`, tải toàn bộ danh sách `planStoredFile` của tổ chức rồi chạy vòng lặp tuần tự `await stat(file.path)` trên ổ đĩa cho **tất cả các file từng tải lên trong lịch sử**, sau đó mới thực thi callback `writeFileSync` ghi file mới xuống đĩa, rồi mới commit transaction!
  - Với giới hạn `connection_limit = 6` kết nối Prisma mỗi API instance, khi khách hàng tích lũy vài nghìn file ảnh hoặc đĩa VPS bị nghẽn I/O (ví dụ lúc chạy backup hoặc nén video), mỗi lượt upload giữ chặt 1 connection DB trong nhiều giây. Chỉ **6 lượt upload đồng thời** sẽ rút cạn 100% connection pool, làm toàn bộ API đăng nhập, đặt lịch, POS, webhook đều sập với lỗi `Timed out fetching a new connection from the connection pool`.
- **Phương án khắc phục:**
  1. Thực hiện thao tác ghi đĩa / đẩy object storage **bên ngoài** DB transaction.
  2. Thay vòng lặp `stat()` trên filesystem bằng cột bộ đếm nguyên tử `storageUsedBytes BigInt @default(0)` trên bảng `Organization` (hoặc truy vấn `SELECT COALESCE(SUM(size_bytes), 0) FROM plan_stored_files WHERE organization_id = $1` có index — tốn `< 1ms` thay vì hàng nghìn lệnh `stat()`).
  3. Đưa việc đối soát file mồ côi trên đĩa về một BullMQ cron job chạy nền lúc 03:00 sáng với batch nhỏ.

---

### SEC-08 [MEDIUM - P2]: Container `api` & `worker` Chạy Quyền `root`, Redis Không Mật khẩu & Rủi ro `noeviction`

- **Vị trí mã nguồn:**
  - `apps/api/Dockerfile` (dòng 23–29) & `apps/worker/Dockerfile` (dòng 16–21): thiếu chỉ thị `USER node`.
  - `docker-compose.yml` (dòng 22–39, 56–57, 92–93): Redis không cấu hình `--requirepass`; `maxmemory-policy noeviction`; port `4000:4000` và `3000:3000` bind trên `0.0.0.0`.
- **Cơ chế & Tác động:**
  1. `api` và `worker` là hai tiến trình trực tiếp xử lý dữ liệu không tin cậy từ bên ngoài (parse ZIP, Excel, PDF, gọi `yt-dlp`/`ffmpeg`) và mount thư mục host `/uploads`. Chạy dưới `uid=0 (root)` làm tăng nghiêm trọng mức độ thiệt hại nếu xảy ra lỗi thoát container hoặc ghi file tùy ý.
  2. Trên Linux, Docker tự tạo rule `iptables` ở chuỗi `DOCKER` mở thẳng các port khai báo `"4000:4000"` ra card mạng ngoài, bỏ qua tường lửa `ufw` của hệ điều hành nếu không chỉ định `127.0.0.1:4000:4000`.
  3. Redis dùng chung một instance 512 MB với `--maxmemory-policy noeviction` cho cả BullMQ jobs, Socket.IO adapter và `RateLimitService`. Vì bản vá mục 9 ngày 10/12/2026 đã đổi `RateLimitService` sang chế độ **fail-closed (trả `503` khi Redis lỗi ghi)**, nếu BullMQ hoặc log job giữ lại làm đầy 512 MB Redis, lệnh `EVAL` của Lua Rate Limiter sẽ nhận lỗi `OOM command not allowed when used memory > 'maxmemory'`, kéo theo **toàn bộ tính năng đăng nhập/API có rate-limit ngừng hoạt động với mã `503`**!
- **Phương án khắc phục:**
  1. Chuyển sang `USER node` (uid 1000) trong `apps/api/Dockerfile` và `apps/worker/Dockerfile` (đảm bảo `chown -R 1000:1000` thư mục bind mount `uploads` một lần lúc deploy), thêm `security_opt: ["no-new-privileges:true"]` và `cap_drop: ["ALL"]`.
  2. Sửa toàn bộ `ports` nội bộ trong `docker-compose.yml` thành `127.0.0.1:4000:4000` và `127.0.0.1:3000:3000` (chỉ duy nhất Nginx/Caddy mở port 80/443).
  3. Đặt `--requirepass ${REDIS_PASSWORD}` cho Redis; giảm `removeOnComplete` / `removeOnFail` của BullMQ xuống mức gọn (`count: 20, age: 3600`) và thiết lập cảnh báo khi `used_memory` của Redis vượt 70% (350 MB).

---

### SEC-09 [MEDIUM - P2]: Lỗi "Silent Empty Backup" Xóa Mất Bản Sao Lưu Thật trong `docker/postgres/backup.sh`

- **Vị trí mã nguồn:** `docker/postgres/backup.sh` (dòng 5–26).
- **Cơ chế & Tác động:**
  ```sh
  set -e
  PGPASSWORD="$POSTGRES_PASSWORD" pg_dump ... | gzip > "$BACKUP_DIR/$FILENAME"
  find "$BACKUP_DIR" -name "marketingspa_*.sql.gz" -mtime +"$RETENTION_DAYS" -delete
  ```
  - Trong POSIX `/bin/sh` (`ash`/`dash` trên Alpine), `set -e` chỉ kiểm tra mã thoát của **lệnh cuối cùng trong pipeline (`gzip`)**. Khi `pg_dump` thất bại (sai biến môi trường, DB đang restart, hết connection), `gzip` nén 0 byte đầu vào thành một file `.sql.gz` hợp lệ nặng ~20 bytes và thoát với mã `0`. Script tưởng đã sao lưu thành công và tiếp tục chạy `find ... -delete` xóa dần các bản backup thật của những ngày trước, đồng thời bản lưu không được mã hóa!
- **Phương án khắc phục:**
  1. Dump trực tiếp ra định dạng custom nén sẵn của PostgreSQL (`pg_dump -Fc -Z 6 -f "$TMP_FILE"`), kiểm tra trực tiếp mã thoát của `pg_dump` và xác minh mục lục bằng `pg_restore --list "$TMP_FILE" >/dev/null` cùng kích thước tối thiểu trước khi `mv` sang file chính thức và chạy lệnh xóa bản cũ.
  2. Mã hóa file backup bằng `age` hoặc `openssl enc -aes-256-cbc -pbkdf2` và đồng bộ tự động lên Cloudflare R2 (hợp nhất với cơ chế `BACKUP_ENCRYPTION_KEY_FILE` + `BACKUP_R2_BUCKET` đã khai báo trong `ecosystem.config.cjs`).

---

### SEC-10 [MEDIUM - P2]: Yếu điểm Mật mã học (Dùng chung `ENCRYPTION_KEY`, `scryptSync` Không Cache & Token trên Query URL)

- **Vị trí mã nguồn:**
  - `apps/api/src/common/uploads/upload-signed-url.ts` (dòng 7–13).
  - `apps/api/src/common/utils/encryption.util.ts` (dòng 12–36).
  - `apps/worker/src/lib/auto-post-publish.ts` (dòng 11–27, 42–46, 68–77).
- **Cơ chế & Tác động:**
  1. **Dùng chung khóa cho hai mục đích khác nhau:** `upload-signed-url.ts` fallback sang `ENCRYPTION_KEY` để ký HMAC-SHA256 cho URL công khai (`?exp=...&sig=...` có TTL mặc định 7 ngày). Theo NIST SP 800-57, một khóa chủ đối xứng dùng cho AES-GCM bảo vệ bí mật DB tuyệt đối không được tái sử dụng trực tiếp làm khóa HMAC cho dữ liệu phơi bày ra bên ngoài.
  2. **Nghẽn CPU do `scryptSync` lặp lại:** Mỗi lần gọi `encryptSecret` hoặc `decryptSecret` (ví dụ khi đồng bộ hàng chục Fanpage/Ads/Zalo), hàm tính toán lại `scryptSync(encryptionKey, SALT, 32)` ngay trên luồng chính Node.js (~30–60ms CPU block/lần), dù đầu vào `encryptionKey` và `SALT` hoàn toàn không đổi trong suốt vòng đời tiến trình. Ngoài ra chưa có tiền tố phiên bản (`v1:`) để hỗ trợ xoay vòng khóa không gián đoạn, và dùng IV 16-byte thay vì chuẩn 12-byte tối ưu của AES-GCM.
  3. **Lộ `pageAccessToken` trên URL:** `auto-post-publish.ts` gắn `access_token` của Facebook Page vào chuỗi URL (`?...&access_token=...`) thay vì gửi trong body hoặc header `Authorization: Bearer`, dễ bị ghi lại bởi Sentry HTTP breadcrumbs hoặc log lỗi mạng.
- **Phương án khắc phục:**
  1. Dùng `crypto.hkdfSync('sha256', masterKey, salt, 'aibeego:aes-gcm:v2', 32)` và `'aibeego:upload-hmac:v1'` để dẫn xuất hai khóa độc lập hoàn toàn ở thời điểm khởi động ứng dụng và **cache Buffer khóa trong bộ nhớ** (giảm thời gian giải mã từ ~40ms xuống `< 0.02ms`).
  2. Gắn tiền tố `v2:` (dùng IV 12-byte + kiểm tra `buf.length > 28`) khi ghi mới, giữ nhánh đọc tương thích ngược cho ciphertext cũ.
  3. Chuyển `access_token` khi gọi Meta Graph API sang header `Authorization: Bearer ${pageAccessToken}` hoặc `application/x-www-form-urlencoded` body.

---

### SEC-11 [MEDIUM - P2]: Thiếu Kiểm tra Magic Bytes khi Upload, Lộ EXIF GPS & Rò rỉ File Mồ côi Vĩnh viễn

- **Vị trí mã nguồn:**
  - `apps/api/src/common/uploads/upload-policy.ts` (dòng 215–277).
  - `apps/api/src/landing-pages/landing-pages.service.ts` (dòng 1364–1413 & 3239–3316).
- **Cơ chế & Tác động:**
  1. `assertUploadFile` chỉ tin vào phần mở rộng tên file và header `Content-Type` do trình duyệt gửi lên (thậm chí chấp nhận `application/octet-stream` cho mọi loại file), không kiểm tra chữ ký nhị phân thực tế (Magic Bytes) của file như hàm `fetchPublicImageSafe` đã làm.
  2. Ảnh người dùng upload lên Landing Page được ghi thẳng ra đĩa (`writeFileSync(absPath, file.buffer!)`) không qua bước strip metadata EXIF, làm phơi bày thông tin thiết bị, thời gian và **tọa độ GPS chính xác** nơi chụp ảnh của chủ Spa/khách hàng ra URL công khai.
  3. Khi người dùng xóa (`delete` / `bulkDelete`) hoặc gỡ xuất bản (`unpublish`) Landing Page, hệ thống chỉ xóa bản ghi trong PostgreSQL, **bỏ mặc toàn bộ thư mục `uploads/public/landing-pages/{orgId}/{pageId}/*` trên ổ đĩa**. Các file này vừa tiếp tục truy cập công khai vô thời hạn nếu ai đó còn giữ link, vừa làm hạn mức `storageMb` của tổ chức bị chiếm dụng vĩnh viễn không cách nào giải phóng trên UI.
- **Phương án khắc phục:**
  1. Bắt buộc kiểm tra Magic Bytes (16 byte đầu tiên) cho mọi file upload nhị phân (`JPG`, `PNG`, `GIF`, `WebP`, `PDF`, `ZIP`, `MP4`, `MP3`, `WAV`, `DOCX/XLSX`).
  2. Tái mã hóa (re-encode) và loại bỏ toàn bộ EXIF/GPS đối với ảnh công khai (ưu tiên nén WebP ở client + xác thực/strip nhanh ở server hoặc Worker).
  3. Khi xóa Landing Page/bài đăng, ghi nhận danh sách file vào hàng đợi dọn rác để xóa file vật lý và trừ hoàn lại `storageUsedBytes` cho tenant.

---

### SEC-12 [MEDIUM - P2]: Thiếu HTTP Security Headers, SePay HMAC Chưa Kiểm tra Độ tươi Timestamp & Bảo vệ Endpoint Caddy `ask`

- **Vị trí mã nguồn:**
  - `apps/api/src/main.ts`, `docker/nginx/nginx.conf`, `apps/web/next.config.js`.
  - `apps/api/src/billing/billing.service.ts` (dòng 1534–1544).
  - `docker/caddy/Caddyfile.landing-domains` & `apps/api/src/landing-pages/landing-pages-public.controller.ts` (dòng 38–54).
- **Phương án khắc phục:**
  1. **Security Headers tại Nginx/Next.js/NestJS:** Bổ sung `Strict-Transport-Security: max-age=31536000; includeSubDomains`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(self), microphone=(self), geolocation=()` (lưu ý giữ `camera=(self), microphone=(self)` cho tính năng quay Teleprompter trên app chính, chặn trên Landing Page công khai), và `Content-Security-Policy` với `frame-ancestors 'self'`.
  2. **SePay HMAC Timestamp Window:** Tại `billing.service.ts:1537`, kiểm tra `const tsNum = Number(ts); if (!Number.isFinite(tsNum) || Math.abs(Date.now() / 1000 - tsNum) > 300) throw new UnauthorizedException(...)` (chấp nhận cả mili-giây nếu SePay gửi ms).
  3. **Khóa nội bộ cho `/domains/allow-certificate` và `/domains/resolve`:** Gắn thêm query secret nội bộ trên Caddyfile (`ask http://api:4000/api/v1/landing-pages/public/domains/allow-certificate?edgeKey=${EDGE_INTERNAL_SECRET}`) hoặc chỉ cho phép IP thuộc dải mạng Docker nội bộ / loopback kèm Rate Limit theo IP, ngăn kẻ tấn công dò quét danh sách custom domain của khách hàng.

---

### SEC-13 [LOW - P3]: DDL Runtime (`ALTER TABLE` lúc Khởi động API) & Chuẩn hóa `$queryRawUnsafe`

- **Vị trí mã nguồn:**
  - `apps/api/src/work-management/work-management-schema.service.ts` (dòng 21–40).
  - `apps/api/src/chatbot-cskh/chatbot-cskh.service.ts` (dòng 647–666 & 758–775).
- **Phương án khắc phục:**
  1. Chuyển toàn bộ các lệnh `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` trong `WorkManagementSchemaService` vào migration chính thức của Prisma (`prisma migrate deploy` trong pipeline deploy), gỡ `OnModuleInit` chạy DDL mỗi khi boot API để tránh tranh chấp khóa bảng giữa nhiều worker PM2 và tiến tới tách tài khoản PostgreSQL runtime không giữ quyền `ALTER/DROP`.
  2. Dù `chatbot-cskh.service.ts` hiện đã truyền biến qua placeholder `$1, $2` an toàn, nên chuyển từ `$queryRawUnsafe` sang tagged template `this.prisma.$queryRaw` kết hợp `Prisma.sql` / `Prisma.join` và thêm rule ESLint cấm `$queryRawUnsafe` / `$executeRawUnsafe` trong code nghiệp vụ mới.

---

## 3. Kiến trúc Tối ưu Chi phí & Tài nguyên VPS cho Hệ thống Upload Ảnh

### 3.1. Chẩn đoán 5 "Nút thắt Đốt Tài nguyên" Hiện tại trên VPS Nhỏ

Qua truy vết thực tế từ `next.config.js`, `docker/nginx/nginx.conf`, `authenticated-uploads.middleware.ts`, `upload-policy.ts` và `landing-pages.service.ts`, một tấm ảnh Landing Page hiện đang tiêu tốn tài nguyên VPS theo cách rất bất lợi:

1. **Phục vụ ảnh tĩnh đi vòng qua 2 tiến trình Node.js (Triple-Hop Streaming):**
   - Trong `docker/nginx/nginx.conf`, **không có `location /uploads/`**. Khi khách hàng mở Landing Page tải 15 tấm ảnh `/uploads/public/...`:
   - Luồng đi thực tế: `Trình duyệt -> Nginx -> Next.js Server (rewrites ở next.config.js:75) -> NestJS API (authenticated-uploads.middleware.ts:129 gọi 3 lệnh đồng bộ existsSync + statSync x2 + createReadStream) -> Next.js -> Nginx -> Trình duyệt`.
   - Ngay cả trong `deploy/vps-9999/nginx.conf` (có `location /uploads/ { proxy_pass http://api:4000; }`), toàn bộ byte ảnh công khai vẫn bị ép chảy qua Event Loop của NestJS thay vì để nhân Linux (`Nginx sendfile`) bắn thẳng từ page cache ra card mạng, lại không hỗ trợ `ETag` / `304 Not Modified` và chỉ cache 1 giờ (`max-age=3600`).
2. **Lưu nguyên ảnh thô chưa nén (5–10 MB/ảnh PNG/JPEG):**
   - Thư viện `sharp` chưa hề được sử dụng trong pipeline upload của `apps/api`. Chủ Spa thường xuất ảnh từ Canva hoặc chụp bằng iPhone (PNG/JPEG 3000–4000px nặng 4–10 MB). Một Landing Page có 12 ảnh buộc VPS phải bơm **50–100 MB băng thông** cho mỗi lượt khách nhấp quảng cáo!
3. **Đệm toàn bộ file vào V8 Heap (`memoryStorage()`) + `writeFileSync` + Vòng lặp `stat()` trong DB Transaction:**
   - Vừa tốn gấp đôi RAM khi upload, vừa đóng băng Event Loop, vừa giữ chặt kết nối PgBouncer.
4. **Rủi ro nghẽn CPU từ `next/image` trên VPS nhỏ:**
   - `apps/web/next.config.js` bật `images: { formats: ['image/avif', 'image/webp'] }`. Nén `image/avif` trên server bằng CPU tiêu tốn CPU **cao gấp 5–8 lần WebP**! Trên VPS chỉ có 2–4 vCPU, nếu các component dùng `<Image>` kích hoạt nén AVIF on-the-fly sẽ làm nghẽn CPU của Next.js SSR.
5. **Tích tụ File Mồ côi làm đầy ổ cứng NVMe/SSD của VPS và phình chi phí Backup:**
   - Ổ cứng gắn kèm VPS có đơn giá/GB rất đắt so với Object Storage; việc không xóa ảnh khi xóa trang/thay ảnh khiến dung lượng đĩa tăng tuyến tính một chiều.

---

### 3.2. Lộ trình Tối ưu 2 Giai đoạn (Từ Quick-Win \$0 trong 24h đến Kiến trúc Zero-VPS-Load với Cloudflare R2)

> **Lợi thế sẵn có của hệ thống:** Kiểm tra `ecosystem.config.cjs` (dòng 43–47) cho thấy dự án **đã có sẵn hạ tầng Cloudflare R2** (`BACKUP_R2_BUCKET`, `BACKUP_R2_ENDPOINT`, `BACKUP_R2_ACCESS_KEY_ID`). Cloudflare R2 miễn phí hoàn toàn băng thông chiều ra (**\$0 Egress Fee**) và có CDN Edge ngay tại Việt Nam (Hà Nội, TP.HCM, Đà Nẵng).

#### Giai đoạn 1: Quick-Win Ngay trong 24 Giờ (Chi phí \$0 — Giảm ngay ~80% RAM/CPU/Băng thông trên VPS hiện tại)

Áp dụng ngay lập tức mà **chưa cần đổi cơ sở dữ liệu hay chuyển sang Object Storage**:

1. **Đẩy 100% tải nén & resize ảnh sang CPU Trình duyệt người dùng (Client-Side WebP Compression):**
   - Viết một tiện ích nhẹ ~40 dòng dùng `createImageBitmap` + `HTMLCanvasElement.toBlob('image/webp', 0.82)` ngay tại `apps/web` trước khi gọi mọi API upload ảnh (Landing Page Builder, Auto-Post, Avatar, Sản phẩm):
     - Giới hạn kích thước thông minh theo ngữ cảnh: Hero/Background tối đa `1920px`, ảnh block nội dung/sản phẩm tối đa `1280px`, Avatar/Logo tối đa `400px`.
     - Chỉ giữ nguyên file gốc nếu là ảnh động `.gif`.
   - **Hiệu quả tức thì:** Ảnh PNG/JPEG 8 MB từ máy khách được chính CPU máy tính/điện thoại của khách nén xuống còn **120 KB – 220 KB WebP** (giảm **96% dung lượng**) *trước khi gửi qua mạng lên VPS*, đồng thời tự động xóa sạch 100% metadata EXIF/GPS!
2. **Phục vụ `/uploads/public/` trực tiếp từ Nginx Kernel (`sendfile`), bỏ qua hoàn toàn Next.js & NestJS:**
   - Mount thư mục `uploads/public` ở chế độ chỉ đọc (`:ro`) vào container `nginx` và thêm block sau vào `docker/nginx/nginx.conf` (đặt **trước** `location /`):
     ```nginx
     location ^~ /uploads/public/ {
         alias /var/www/uploads/public/;
         sendfile on;
         tcp_nopush on;
         aio threads;
         open_file_cache max=2000 inactive=60s;
         open_file_cache_valid 120s;
         expires 365d;
         add_header Cache-Control "public, max-age=31536000, immutable" always;
         add_header X-Content-Type-Options "nosniff" always;
         add_header Content-Security-Policy "default-src 'none'; style-src 'unsafe-inline'; sandbox" always;
         limit_except GET HEAD { deny all; }
     }
     ```
   - Vì `randomStoredFilename` đã sinh tên file bằng `UUID` mới mỗi lần upload, việc đặt cache `immutable` 1 năm là hoàn toàn an toàn (khi người dùng đổi ảnh trên Landing Page, URL đổi sang UUID mới nên không bao giờ bị dính cache ảnh cũ!).
3. **Bỏ `image/avif` trong `next.config.js` trên VPS ít CPU:**
   - Đổi `images: { formats: ['image/webp'] }` trong `apps/web/next.config.js` để tránh Next.js đốt CPU VPS vào thuật toán nén AVIF nặng nề.
4. **Đổi `memoryStorage()` sang `diskStorage()` tạm + Sửa `writePlanFile` sang `SUM(size_bytes)` SQL:**
   - Giải phóng ngay V8 Heap RAM và chấm dứt hiện tượng giữ khóa connection PgBouncer khi upload.

---

#### Giai đoạn 2: Kiến trúc Đích Chuẩn Tập đoàn cho VPS Nhỏ — Direct-to-Cloudflare R2 Presigned Upload (Zero-VPS-Load)

Giải phóng **tiệm cận 100%** CPU, RAM, Disk SSD và Băng thông mạng của VPS khỏi việc nhận và phát file media:

```
[Trình duyệt User]
   │ 1. Nén ảnh bằng Canvas -> WebP (~150KB) + tính SHA-256
   │ 2. POST /api/v1/media/presign (chỉ ~300 bytes JSON: mime, size, sha256, scope)
   ▼
[NestJS API trên VPS]
   │ - Kiểm tra JWT, RBAC, đối chiếu SHA-256 (nếu trùng ảnh cũ trong cùng Org -> trả URL ngay, không cần upload lại!)
   │ - Kiểm tra quota O(1) qua cột storageUsedBytes; ghi bản ghi MediaAsset (status = STAGED)
   │ - Ký S3 Presigned PUT URL (khoá chặt Content-Type, Content-Length <= 5MB, TTL = 120s)
   ▼
[Trình duyệt User] ══════ 3. HTTP PUT trực tiếp 150KB WebP (0 byte đi qua VPS!) ══════► [Cloudflare R2 Bucket]
   │ 4. POST /api/v1/media/:id/complete                                                      │
   ▼                                                                                         ▼
[NestJS API] (Xác nhận HEAD object & chuyển status = ACTIVE)                  [Cloudflare CDN (cdn.aibeego.com)]
                                                                               - Cache tại Edge Hà Nội / TP.HCM
                                                                               - $0 phí băng thông Egress!
```

##### Thiết kế Phân tách Rạch ròi Public vs. Private trên Cloudflare R2:
1. **Media Công khai (Ảnh Landing Page, Thumbnail sản phẩm, Ảnh Auto-Post cho Meta kéo về):**
   - Lưu dưới key `public/{orgId}/{yyyy-mm}/{sha256_16}-{uuid}.webp`.
   - Phục vụ qua custom domain `https://cdn.aibeego.com/public/...` bật Cloudflare Cache Rule (`Edge Cache TTL: 1 month`, `Browser Cache TTL: 1 year`).
   - Meta Graph API khi đăng Auto-Post cũng kéo ảnh trực tiếp từ `cdn.aibeego.com`, không chạm tới VPS.
2. **Tài liệu Nhạy cảm (Hồ sơ HRM, Hợp đồng, Đính kèm Work Management):**
   - Lưu dưới prefix `private/{module}/{orgId}/{uuid}.{ext}` (không mở public domain).
   - Khi người dùng bấm tải file, gọi `GET /api/v1/hrm/documents/:id/download`: NestJS kiểm tra JWT, trạng thái nhân sự/tổ chức và quyền RBAC mới nhất trong DB, sau đó ký **R2 Presigned `GET` URL có hiệu lực chỉ 60 giây** kèm tham số `response-content-disposition=attachment; filename="..."` và trả `302 Found` (hoặc JSON URL). Bảo mật chặt tương đương stream qua API nhưng **VPS tốn 0 MB RAM và 0 Mbps băng thông truyền file**.
3. **Khử trùng lặp (Deduplication) & Dọn rác Tự động (Garbage Collection):**
   - Bảng `MediaAsset` lưu `organizationId, sha256, storageKey, sizeBytes, status (STAGED | ATTACHED | ORPHANED), refCount`.
   - Một Spa thường dùng đi dùng lại cùng bộ 20–30 ảnh không gian/logo/chứng nhận cho hàng chục Landing Page và bài đăng Fanpage. Nhờ kiểm tra `sha256` theo từng `organizationId`, hệ thống tái sử dụng ngay object đã có mà không tốn thời gian upload lại hay nhân đôi dung lượng!
   - Cron job trên BullMQ Worker lúc `03:00 AM` hằng ngày quét và xóa bằng `DeleteObjectsCommand` (batch 1000 keys/lần) các bản ghi `STAGED` quá 24 giờ (người dùng chọn ảnh nhưng đóng tab không lưu) và các bản ghi `ORPHANED` quá 7 ngày (sau khi xóa Landing Page), đồng thời trừ trả lại `storageUsedBytes` cho tổ chức.

### 3.3. So sánh Hiệu quả Tài nguyên & Chi phí Thực tế (Unit Economics)

Giả định quy mô **500 Spa hoạt động**, lưu trữ **200.000 ảnh** và đạt **10.000.000 lượt tải ảnh Landing Page/tháng**:

| Chỉ số Vận hành & Chi phí | Hiện trạng (Lưu thô trên VPS + Proxy qua Node.js) | Sau Giai đoạn 1 (Client WebP + Nginx `sendfile` trên VPS) | Sau Giai đoạn 2 (Client WebP + Direct Cloudflare R2 + CDN) |
| :--- | :--- | :--- | :--- |
| **Dung lượng trung bình / ảnh** | ~3.5 MB (PNG/JPEG gốc) | ~160 KB (WebP nén tại trình duyệt) | ~160 KB (kèm khử trùng SHA-256 giảm thêm ~30%) |
| **Tổng dung lượng đĩa cần dùng** | **~700 GB SSD VPS** (rất đắt) | **~32 GB SSD VPS** | **0 GB trên VPS** (~22 GB trên R2) |
| **RAM API tiêu thụ khi 10 người upload cùng lúc** | **100 MB – 1.000+ MB** (nguy cơ OOM Crash) | **< 15 MB** (stream disk + file nhỏ) | **< 1 MB** (chỉ xử lý JSON 300 bytes) |
| **Tải CPU & Node Event Loop khi khách xem LP** | **Rất cao** (chảy qua cả Next.js & NestJS) | **~0% Node.js** (chỉ Nginx kernel `sendfile`) | **0% toàn VPS** (Cloudflare Edge trả trực tiếp) |
| **Băng thông Egress VPS / tháng** | **~35 TB/tháng** (vượt quota hầu hết VPS) | **~1.6 TB/tháng** | **0 GB/tháng trên VPS** (\$0 phí Egress R2) |
| **Chi phí lưu trữ & băng thông ảnh ước tính** | **\$40 – \$120+/tháng** (nâng cấp ổ NVMe, RAM & băng thông VPS) | **\$0 phát sinh thêm** (tận dụng tối đa VPS nhỏ hiện tại) | **~\$0.18/tháng** (`12 GB vượt gói Free 10GB * \$0.015/GB` ≈ **4.500 VNĐ/tháng**) |

---

## 4. Lộ trình Triển khai Khuyến nghị (Actionable Roadmap)

### Tuần 1 — Chốt chặn Khẩn cấp P0/P1 & Giải cứu Tài nguyên VPS (Không đổi kiến trúc DB lớn)
1. **[Ngày 1]** Gỡ `backups/github-sync/**` khỏi Git tracking & lịch sử; khóa `.gitignore`; sửa lỗi silent-failure + thêm mã hóa cho `docker/postgres/backup.sh`.
2. **[Ngày 1–2]** Vá `BillingController` (bổ sung `PermissionsGuard` + chặn `WORK_ONLY`); khóa cứng `PermissionsGuard` không cho phép `HRM_PERMISSIONS_ENFORCE=false` tắt RBAC trên production; kiểm tra khớp `payload.organizationId` với đường dẫn thư mục tại `authenticated-uploads.middleware.ts` và bỏ `?access_token=`.
3. **[Ngày 2–3]** Cô lập `yt-dlp`: xóa `{ env: process.env }`, bỏ `--remote-components ejs:github` runtime, chuyển `probeUrl` khỏi luồng chính API.
4. **[Ngày 3–4]** Triển khai **Giai đoạn 1 Tối ưu Ảnh**: thêm nén WebP client-side trên `apps/web`, cấu hình Nginx `location ^~ /uploads/public/` dùng `sendfile` + `immutable` cache, đổi `memoryStorage()` sang `diskStorage()` cho file lớn, thu hẹp `client_max_body_size` mặc định của Nginx về `2m`, và thay vòng lặp `stat()` trong `writePlanFile` bằng truy vấn `SUM(size_bytes)` SQL.

### Tuần 2–3 — Chuẩn hóa Hạ tầng Bảo mật P2 & Chuyển dịch sang Cloudflare R2
1. Chuyển `apps/api/Dockerfile` và `apps/worker/Dockerfile` sang `USER node`; bind port Docker nội bộ vào `127.0.0.1`; bật mật khẩu Redis và tinh chỉnh giới hạn lưu job BullMQ để không chạm trần `512MB noeviction`.
2. Tách khóa mật mã bằng `HKDF-SHA256` (cache key trong RAM thay vì gọi `scryptSync` mỗi lần), thêm prefix `v2:` hỗ trợ xoay vòng khóa, chuyển Facebook `access_token` khỏi URL query string, bổ sung kiểm tra cửa sổ thời gian `±300s` cho SePay HMAC và khóa secret nội bộ cho endpoint Caddy `allow-certificate`.
3. Bổ sung HTTP Security Headers (`HSTS`, `CSP frame-ancestors`, `Permissions-Policy`, `Referrer-Policy`) và kiểm tra Magic Bytes 16 byte đầu cho mọi file upload.
4. Xây dựng module `MediaService` với **Presigned Direct-to-R2 Upload**, domain CDN `cdn.aibeego.com`, khử trùng lặp SHA-256 theo tổ chức và cron job dọn file mồ côi tự động lúc 03:00 sáng.
