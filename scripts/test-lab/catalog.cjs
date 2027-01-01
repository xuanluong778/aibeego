module.exports = [
  {
    "id": "ci-lint-api-regressions",
    "title": "CI · API lint behavior contracts",
    "count": 2,
    "kind": "unit",
    "worker": "ci-lint-api-worker.cjs",
    "description": "Discard cached metadata/read order et stream EOF/limits với transport và writes trong bộ nhớ; không network/provider."
  },
  {
    "id": "ci-lint-controls",
    "title": "CI · UTF-16 sanitizer equivalence",
    "count": 3,
    "kind": "unit",
    "worker": "ci-lint-controls-worker.cjs",
    "description": "Đối chiếu đủ 65.536 mã UTF-16 và chuỗi mẫu theo contract C0/DEL; function source thật, không DB/provider."
  },
  {
    "id": "ci-dependency-compatibility",
    "title": "CI · HTML và WebSocket/Socket.IO compatibility",
    "count": 2,
    "kind": "unit",
    "worker": "ci-dependency-worker.cjs",
    "description": "Compiled source consumers với HTML/XML thường và socket loopback; không DB/provider, cleanup socket riêng."
  },
  {
    "id": "image-upload-fixture-guards",
    "title": "Sharp upload · Kiểm chứng quota và lỗi COMMIT thực",
    "count": 2,
    "kind": "unit",
    "worker": "image-upload-worker.cjs",
    "description": "Quota source thực; lỗi COMMIT phải sau file/ledger write, rollback và cleanup riêng."
  },
  {
    "id": "landing-page-autosave-ci",
    "title": "Landing Page - Autosave source callbacks",
    "count": 1,
    "kind": "unit",
    "worker": "landing-page-ci-worker.cjs",
    "scope": "local",
    "description": "Existing autosave assertions with real callbacks, deterministic transport/timers; isolated process, source baseline and cleanup."
  },
  {
    "id": "landing-page-ci-gates",
    "title": "Landing Page - All existing CI release gates",
    "count": 4,
    "kind": "unit",
    "worker": "landing-page-ci-worker.cjs",
    "scope": "local",
    "description": "Existing SaaS-ready, phase 2, phase 3 and catalog scripts unchanged; exit zero required for every gate. No website DB/provider. Separate cleanup and source baseline."
  },
  {
    "id": "publish-lint-docs",
    "title": "GitHub dev · Recheck linked source documentation",
    "count": 3,
    "kind": "unit",
    "worker": "publish-lint-docs-worker.cjs",
    "scope": "local",
    "description": "Read-only Flow/Design/planner checks after restoring referenced deployment source docs. Separate cleanup; no DB/provider."
  },
  {
    "id": "publish-lint-dev",
    "title": "GitHub dev · Candidate lint + source mới",
    "count": 16,
    "kind": "unit",
    "worker": "publish-lint-dev-worker.cjs",
    "scope": "local",
    "description": "Candidate từ dev + lint source + checklist mới, giữ CI/proxy; full typecheck/lint và docs, fixture DB URL, cleanup riêng. Cần tmp/publish-lint release baseline."
  },
  {
    "id": "lint-remediation-static",
    "title": "Lint remediation · Full build/typecheck/lint và tài liệu",
    "count": 14,
    "kind": "unit",
    "worker": "lint-remediation-static-worker.cjs",
    "description": "Thay đổi source đã được duyệt có ledger riêng; giữ lint rules/lock/schema/baseline lịch sử, không dùng DB website. 5 full typecheck, 3 full lint, validator tài liệu và cleanup riêng.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "lint-remediation-behavior",
    "title": "Lint remediation · Regression hành vi và bảo toàn giao diện",
    "count": 6,
    "kind": "unit",
    "worker": "lint-remediation-behavior-worker.cjs",
    "description": "Filename/control characters, public preferences, media Promise, Ads fail-closed, semantic format và Web chỉ LF. DB/provider fixture, child process/thư mục tạm được cleanup kiểm chứng.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "stage1-prisma-sync",
    "title": "Giai đoạn 1 · Prisma schema qua formatter đã được duyệt",
    "count": 1,
    "kind": "unit",
    "worker": "stage1-static-worker.cjs",
    "description": "Generate client, format hai bản schema fixture rồi so khớp đầy đủ; không sửa schema sản phẩm hoặc baseline lịch sử, không migration/seed/DB website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "stage1-static",
    "title": "Giai đoạn 1 · Toolchain, Prisma, build, full typecheck/lint và tài liệu",
    "count": 16,
    "kind": "unit",
    "worker": "stage1-static-worker.cjs",
    "description": "Source local cô lập, Node20/frozen lock; không migration/seed/DB website. Giữ toàn bộ diagnostic và xác minh baseline workspace gốc; không thực thi 717 case sản phẩm.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "image-upload-stage-2",
    "title": "Sharp upload · Bước 2",
    "count": 8,
    "kind": "unit",
    "worker": "image-upload-worker.cjs",
    "description": "Ảnh fixture/Sharp thật, filesystem cô lập; không DB/provider/website writes. Cleanup riêng."
  },
  {
    "id": "image-upload-stage-3",
    "title": "Sharp upload · Bước 3",
    "count": 6,
    "kind": "unit",
    "worker": "image-upload-worker.cjs",
    "description": "Ảnh fixture/Sharp thật, filesystem cô lập; không DB/provider/website writes. Cleanup riêng."
  },
  {
    "id": "image-upload-stage-4",
    "title": "Sharp upload · Bước 4",
    "count": 6,
    "kind": "unit",
    "worker": "image-upload-worker.cjs",
    "description": "Ảnh fixture/Sharp thật, filesystem cô lập; không DB/provider/website writes. Cleanup riêng."
  },
  {
    "id": "proxy-chain",
    "title": "Client IP through Nginx and Traefik",
    "count": 3,
    "kind": "unit",
    "scope": "local",
    "description": "Real Express over isolated loopback sockets; no DB or provider calls."
  },
  {
    "id": "image-api-smoke",
    "title": "api image: runtime packaging",
    "count": 1,
    "kind": "ui",
    "worker": "image-smoke-worker.cjs",
    "runtime": "api",
    "scope": "external",
    "description": "Exact digest; Docker required; isolated container with network disabled."
  },
  {
    "id": "image-worker-smoke",
    "title": "worker image: runtime packaging",
    "count": 1,
    "kind": "ui",
    "worker": "image-smoke-worker.cjs",
    "runtime": "worker",
    "scope": "external",
    "description": "Exact digest; Docker required; isolated container with network disabled."
  },
  {
    "id": "image-web-smoke",
    "title": "web image: runtime packaging",
    "count": 1,
    "kind": "ui",
    "worker": "image-smoke-worker.cjs",
    "runtime": "web",
    "scope": "external",
    "description": "Exact digest; Docker required; isolated container with network disabled."
  },
  {
    "id": "image-migrate-smoke",
    "title": "migrate image: runtime packaging",
    "count": 1,
    "kind": "ui",
    "worker": "image-smoke-worker.cjs",
    "runtime": "migrate",
    "scope": "external",
    "description": "Exact digest; Docker required; isolated container with network disabled."
  },
  {
    "id": "k3s-deploy-contract",
    "title": "K3s Dev · Deployment contracts",
    "count": 33,
    "kind": "ui",
    "worker": "k3s-deploy-worker.cjs",
    "scope": "local",
    "description": "Offline renderer/rollout, capacity, persistent backups and root entry point contracts; Kubernetes and backup are fixtures."
  },
  {
    "id": "unit-1-4",
    "title": "Security 1–4 · Source regression",
    "count": 11,
    "kind": "unit",
    "scope": "local",
    "description": "Real source, isolated fake DB/mail and temporary files."
  },
  {
    "id": "unit-5-9",
    "title": "Security 5–9 · Source regression",
    "count": 17,
    "kind": "unit",
    "scope": "local",
    "description": "Real source, isolated fake DB/token and temporary files."
  },
  {
    "id": "admin-gifts-contract",
    "title": "Quà tặng · Bước 1: catalog và contract",
    "count": 15,
    "kind": "ui",
    "worker": "admin-gifts-contract-worker.cjs",
    "description": "Source contract trong process cô lập: 5 loại quà, hạn mức, tháng lịch, không hạ gói; không DB/provider.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "admin-gifts-policy",
    "title": "Quà tặng · Bước 2: PostgreSQL và policy",
    "count": 16,
    "kind": "ui",
    "worker": "admin-gifts-db-worker.cjs",
    "runtime": "policy",
    "description": "PostgreSQL riêng: baseline, hạn mức, quà một lần/theo chu kỳ, race, release, hết hạn và legacy.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "admin-gifts-credit",
    "title": "Quà tặng · Bước 3: AI Credit riêng",
    "count": 18,
    "kind": "ui",
    "worker": "admin-gifts-db-worker.cjs",
    "runtime": "credit",
    "description": "CreditLedger/PostgreSQL cô lập: cấp theo tháng, hết hạn/thu hồi, reserve/release và bảo toàn credit đã mua.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "admin-gifts-integrated",
    "title": "Quà tặng · API và các module tích hợp",
    "count": 41,
    "kind": "ui",
    "worker": "admin-gifts-db-worker.cjs",
    "runtime": "integration",
    "description": "25 API regression + 16 integration Billing/SEO/Work/expiry/credit. PostgreSQL riêng, không provider/DB website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "admin-gifts-build",
    "title": "Quà tặng · Kiểm tra kiểu API/UI và schema",
    "count": 3,
    "kind": "ui",
    "worker": "admin-gifts-build-worker.cjs",
    "description": "Compiler thật cho source mới và dependency, không bỏ qua diagnostic, không ghi DB website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "admin-gifts-ui",
    "title": "Quà tặng · Popup năm loại và lịch sử",
    "count": 15,
    "kind": "ui",
    "worker": "admin-gifts-ui-worker.cjs",
    "description": "React thật + hooks/API fixture, Pro/VIP, quota/credit/thời gian, confirm/thu hồi, lỗi, responsive và đóng bằng X; không DB website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "studio-final-regression",
    "title": "Content Ads Studio · 60 regression source cuối",
    "count": 60,
    "kind": "unit",
    "worker": "studio-worker.cjs",
    "description": "Chạy lại toàn bộ contract/text/media/result/rewrite/creative/offer trên source cuối; provider fixture, ffmpeg thật, cleanup riêng.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "studio-stage-10",
    "title": "Content Ads Studio · Bước 10 · HTTP/hàng đợi/hồi quy",
    "count": 15,
    "kind": "unit",
    "worker": "studio-integration-worker.cjs",
    "description": "NestJS HTTP và Redis/BullMQ thật cô lập; AI fixture, legacy regression và typecheck; không kết nối DB website. Historical checksum fixture from Windows required; latest run retains one FAILED byte-checksum due solely to CRLF/LF, 14 functional contracts PASS. Not a current default release gate.",
    "scope": "local",
    "historical": true
  },
  {
    "id": "maz152-quota",
    "title": "MAZ 1.5.2 · Gói và hạn mức SEO",
    "count": 15,
    "kind": "ui",
    "worker": "maz-quota-worker.cjs",
    "description": "PostgreSQL thật riêng: 30/120/500, cạnh tranh quota, chia sẻ tổ chức, rollback lỗi, Admin; AI và danh tính fixture.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "performance-baseline",
    "title": "Hiệu năng · 2.1 Baseline trước tối ưu",
    "count": 5,
    "kind": "ui",
    "worker": "performance-worker.cjs",
    "runtime": "baseline",
    "description": "Source snapshot, HTTP component/Prisma/PG16, BullMQ/Redis7 thật và React Query; provider/auth/socket fixture. Network/tmpfs riêng, cleanup-only; không tải production.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "performance-api",
    "title": "Hiệu năng · 2.2 Gate API trước thay đổi frontend",
    "count": 10,
    "kind": "ui",
    "worker": "performance-worker.cjs",
    "runtime": "api",
    "historical": true,
    "description": "Gate tại bước 2.2 có byte-hash UI cũ; sau bước 2.4 dùng performance-final. Oracle/lịch sử giữ nguyên. PG fixture, không website/provider, cleanup-only.",
    "scope": "local"
  },
  {
    "id": "performance-queue",
    "title": "Hiệu năng · 2.3 Hàng đợi và retry",
    "count": 7,
    "kind": "ui",
    "worker": "performance-worker.cjs",
    "runtime": "queue",
    "description": "BullMQ/Redis7 thật: 50 job bulk, payload/thứ tự/cursor/PAUSED/replay/lỗi một phần và typecheck; không worker gửi/provider. Có cleanup-only.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "performance-frontend",
    "title": "Hiệu năng · 2.4 Realtime frontend",
    "count": 10,
    "kind": "ui",
    "worker": "performance-worker.cjs",
    "runtime": "frontend",
    "description": "React Query thật, provider source/socket/auth fixture; gộp burst, prefix, scope, logout/unmount, JSX/style hash, typecheck và 29 regression. Không gọi API website/provider. Có cleanup-only.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "performance-browser",
    "title": "Hiệu năng · 2.4 React desktop/mobile",
    "count": 2,
    "kind": "ui",
    "worker": "performance-browser-worker.cjs",
    "description": "Chromium + React/React Query thật, provider source trước/sau với socket/auth fixture: DOM/pixel 1440/375px và 100→1 refetch. Component fixture, không toàn website, không DB/provider.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "performance-final",
    "title": "Hiệu năng · Hồi quy source cuối",
    "count": 24,
    "kind": "ui",
    "worker": "performance-worker.cjs",
    "runtime": "final",
    "description": "API/PG, BullMQ/Redis, frontend/query/scope/JSX/style/typecheck hiện tại và 29 regression thực thi. Giữ oracle gate cũ, không production/provider. Có cleanup-only.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "execution-inventory",
    "title": "Chuẩn hóa thực thi · 1.1 Kiểm kê và baseline",
    "count": 6,
    "kind": "unit",
    "worker": "execution-standardization-worker.cjs",
    "description": "Kiểm kê năm luồng source, guardrail và stub; không nghiệm thu lỗi chưa sửa, không DB/provider thật.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "execution-contract",
    "title": "Chuẩn hóa thực thi · 1.2 Contract và trạng thái",
    "count": 21,
    "kind": "unit",
    "worker": "execution-standardization-worker.cjs",
    "description": "20 source contract + typecheck API/worker/dependency; không giả publication/send và dry-run; không DB/provider thật.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "execution-evidence",
    "title": "Chuẩn hóa thực thi · 1.3 Biên nhận và thử lại",
    "count": 30,
    "kind": "unit",
    "worker": "execution-standardization-worker.cjs",
    "description": "Biên nhận, replay/race, timeout, mất lưu kết quả, redaction, messaging/email/Facebook API+worker; DB/provider fixture cô lập, không production.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "execution-postgres",
    "title": "Chuẩn hóa thực thi · 1.3 PostgreSQL claim/replay",
    "count": 1,
    "kind": "ui",
    "worker": "execution-postgres-worker.cjs",
    "description": "Engine + Prisma/PostgreSQL thật trong container/network mới, tmpfs; cạnh tranh claim, replay và crash. Provider fixture, không DB website. Có cleanup-only.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "vps-dev-space-verify",
    "title": "VPS Dev · Kiểm chứng sau tối ưu dung lượng",
    "count": 5,
    "kind": "ui",
    "worker": "vps-dev-space-worker.cjs",
    "runtime": "--public",
    "description": "5 SSH read-only check thật: container/image/volume trước-sau, checksum archive, DB backup directory, dung lượng và lịch sử build. Không chạy lại cleanup; cần evidence riêng của ngày 14/12/2026 và SSH alias local.",
    "scope": "remote",
    "historical": false
  },
  {
    "id": "admin-gifts-ui-artifact",
    "title": "Quà tặng · UI compiled local",
    "count": 15,
    "kind": "ui",
    "worker": "admin-gifts-ui-worker.cjs",
    "runtime": "--artifact",
    "description": "15 Chromium contract trên image candidate, actual Next providers; API fixture, không ghi website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "admin-gifts-ui-deployed",
    "title": "Quà tặng · UI đã triển khai local",
    "count": 15,
    "kind": "ui",
    "worker": "admin-gifts-ui-worker.cjs",
    "runtime": "--deployed",
    "description": "15 Chromium contract qua localhost:8080; API fixture, không ghi website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "admin-gifts-artifact",
    "title": "Quà tặng · API compiled local",
    "count": 41,
    "kind": "ui",
    "worker": "admin-gifts-db-worker.cjs",
    "runtime": "artifact",
    "description": "41 HTTP/integration contract trên image candidate thật, PostgreSQL riêng, không provider/DB website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "admin-gifts-api",
    "title": "Quà tặng · Bước 4: API xem trước/cấp/thu hồi",
    "count": 25,
    "kind": "ui",
    "worker": "admin-gifts-db-worker.cjs",
    "runtime": "service",
    "description": "Nest HTTP + PostgreSQL riêng; fixture login, guard Admin thật, idempotency, lịch quà, audit rollback và lịch sử.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "seo-pricing-local",
    "title": "Báo giá Content SEO · local",
    "count": 7,
    "kind": "ui",
    "worker": "seo-pricing-ui-worker.cjs",
    "runtime": "--local",
    "description": "Compiled UI: 30/120/500, so sánh SEO/Auto Post, giá/checkout fixture, responsive; không ghi DB website. Cleanup riêng.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "seo-pricing-local-deployed",
    "title": "Báo giá Content SEO · local đã triển khai",
    "count": 7,
    "kind": "ui",
    "worker": "seo-pricing-ui-worker.cjs",
    "runtime": "--local --deployed",
    "description": "Compiled UI: 30/120/500, so sánh SEO/Auto Post, giá/checkout fixture, responsive; không ghi DB website. Cleanup riêng.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "seo-pricing-test",
    "title": "Báo giá Content SEO · test",
    "count": 7,
    "kind": "ui",
    "worker": "seo-pricing-ui-worker.cjs",
    "runtime": "--test",
    "description": "Compiled UI: 30/120/500, so sánh SEO/Auto Post, giá/checkout fixture, responsive; không ghi DB website. Cleanup riêng.",
    "scope": "remote",
    "historical": false
  },
  {
    "id": "seo-pricing-test-deployed",
    "title": "Báo giá Content SEO · test đã triển khai",
    "count": 7,
    "kind": "ui",
    "worker": "seo-pricing-ui-worker.cjs",
    "runtime": "--test --deployed",
    "description": "Compiled UI: 30/120/500, so sánh SEO/Auto Post, giá/checkout fixture, responsive; không ghi DB website. Cleanup riêng.",
    "scope": "remote",
    "historical": false
  },
  {
    "id": "seo-pricing-native",
    "title": "Báo giá Content SEO · native",
    "count": 7,
    "kind": "ui",
    "worker": "seo-pricing-ui-worker.cjs",
    "runtime": "--native",
    "description": "Compiled UI: 30/120/500, so sánh SEO/Auto Post, giá/checkout fixture, responsive; không ghi DB website. Cleanup riêng.",
    "scope": "remote",
    "historical": false
  },
  {
    "id": "seo-pricing-native-deployed",
    "title": "Báo giá Content SEO · native đã triển khai",
    "count": 7,
    "kind": "ui",
    "worker": "seo-pricing-ui-worker.cjs",
    "runtime": "--native --deployed",
    "description": "Compiled UI: 30/120/500, so sánh SEO/Auto Post, giá/checkout fixture, responsive; không ghi DB website. Cleanup riêng.",
    "scope": "remote",
    "historical": false
  },
  {
    "id": "maz152-native-api",
    "title": "MAZ 1.5.2 · API PM2 web chính",
    "count": 10,
    "kind": "ui",
    "worker": "maz152-native-api-worker.cjs",
    "description": "Bản sao dist native đã vá; Nest HTTP và Redis fixture riêng; không DB website.",
    "scope": "remote",
    "historical": false
  },
  {
    "id": "maz152-native-ui",
    "title": "MAZ 1.5.2 · UI PM2 web chính",
    "count": 9,
    "kind": "ui",
    "worker": "maz152-native-ui-worker.cjs",
    "description": "Bản sao Next native cổng 4337, Chromium/API fixture; cleanup PID và tunnel riêng.",
    "scope": "remote",
    "historical": false
  },
  {
    "id": "maz152-deployed-native",
    "title": "MAZ 1.5.2 · UI marketingautoaz.com thật",
    "count": 9,
    "kind": "ui",
    "worker": "maz152-native-ui-worker.cjs",
    "runtime": "--deployed",
    "description": "UI public marketingautoaz.com; Chromium/API fixture, không ghi website.",
    "scope": "remote",
    "historical": false
  },
  {
    "id": "maz152-main-schema",
    "title": "MAZ 1.5.2 · Migration web chính",
    "count": 3,
    "kind": "ui",
    "worker": "maz152-schema-worker.cjs",
    "description": "PostgreSQL tmpfs: 11 bảng SEO additive, Prisma chỉ thêm model SEO, baseline được giữ nguyên.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "maz152-local-api",
    "title": "MAZ 1.5.2 · API local",
    "count": 10,
    "kind": "ui",
    "worker": "maz152-api-worker.cjs",
    "runtime": "",
    "description": "Candidate cô lập; danh tính/AI fixture; không ghi dữ liệu website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "maz152-local-ui",
    "title": "MAZ 1.5.2 · UI local",
    "count": 9,
    "kind": "ui",
    "worker": "maz152-ui-worker.cjs",
    "runtime": "",
    "description": "Candidate cô lập; danh tính/AI fixture; không ghi dữ liệu website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "maz152-deployed-local",
    "title": "MAZ 1.5.2 · UI đã triển khai local",
    "count": 9,
    "kind": "ui",
    "worker": "maz152-ui-worker.cjs",
    "runtime": "--deployed",
    "description": "Compiled UI sau triển khai; API fixture, không dùng DB website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "maz152-test-api",
    "title": "MAZ 1.5.2 · API aibeego.com",
    "count": 10,
    "kind": "ui",
    "worker": "maz152-api-worker.cjs",
    "runtime": "--test",
    "description": "Candidate cô lập; danh tính/AI fixture; không ghi dữ liệu website.",
    "scope": "remote",
    "historical": false
  },
  {
    "id": "maz152-test-ui",
    "title": "MAZ 1.5.2 · UI aibeego.com",
    "count": 9,
    "kind": "ui",
    "worker": "maz152-ui-worker.cjs",
    "runtime": "--test",
    "description": "Candidate cô lập; danh tính/AI fixture; không ghi dữ liệu website.",
    "scope": "remote",
    "historical": false
  },
  {
    "id": "maz152-deployed-test",
    "title": "MAZ 1.5.2 · UI đã triển khai aibeego.com",
    "count": 9,
    "kind": "ui",
    "worker": "maz152-ui-worker.cjs",
    "runtime": "--test --deployed",
    "description": "Compiled UI sau triển khai; API fixture, không dùng DB website.",
    "scope": "remote",
    "historical": false
  },
  {
    "id": "maz152-main-api",
    "title": "MAZ 1.5.2 · API Docker 9999 (bản thử riêng)",
    "count": 10,
    "kind": "ui",
    "worker": "maz152-api-worker.cjs",
    "runtime": "--main",
    "description": "Candidate cô lập; danh tính/AI fixture; không ghi dữ liệu website.",
    "scope": "remote",
    "historical": false
  },
  {
    "id": "maz152-main-ui",
    "title": "MAZ 1.5.2 · UI Docker 9999 (bản thử riêng)",
    "count": 9,
    "kind": "ui",
    "worker": "maz152-ui-worker.cjs",
    "runtime": "--main",
    "description": "Candidate cô lập; danh tính/AI fixture; không ghi dữ liệu website.",
    "scope": "remote",
    "historical": false
  },
  {
    "id": "maz152-deployed-main",
    "title": "MAZ 1.5.2 · Runner Docker lịch sử / URL chính",
    "count": 9,
    "kind": "ui",
    "worker": "maz152-ui-worker.cjs",
    "runtime": "--main --deployed",
    "description": "Compiled UI sau triển khai; API fixture, không dùng DB website.",
    "scope": "remote",
    "historical": false
  },
  {
    "id": "maz152-wordpress",
    "title": "MAZ 1.5.2 · WordPress và tách dịch vụ",
    "count": 14,
    "kind": "ui",
    "worker": "maz152-wordpress-worker.cjs",
    "description": "WordPress/MySQL cô lập: hồi quy bridge, origin chính/test, chuyển dịch vụ, thông báo gói và Admin đã ký.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "maz-deploy-local-ui",
    "title": "MAZ 1.5.1 · UI candidate local",
    "count": 7,
    "kind": "ui",
    "worker": "maz-deploy-ui-worker.cjs",
    "description": "Compiled Settings, Chromium/API fixture; trạng thái, pair/revoke, download, popup regression và responsive. Không DB website.",
    "scope": "local",
    "historical": true
  },
  {
    "id": "maz-deploy-production-ui",
    "title": "MAZ 1.5.1 · UI candidate production",
    "count": 7,
    "kind": "ui",
    "worker": "maz-deploy-ui-worker.cjs",
    "runtime": "--production",
    "description": "VPS candidate/SSH loopback + Chromium/API fixture; giữ tab Settings cũ, không DB website.",
    "scope": "remote",
    "historical": true
  },
  {
    "id": "maz-deployed-local-ui",
    "title": "MAZ 1.5.1 · UI sau triển khai local",
    "count": 7,
    "kind": "ui",
    "worker": "maz-deploy-ui-worker.cjs",
    "runtime": "--deployed",
    "description": "Cùng contract qua localhost:8080, browser API fixture, không DB website.",
    "scope": "local",
    "historical": true
  },
  {
    "id": "maz-deployed-public-ui",
    "title": "MAZ 1.5.1 · UI sau triển khai aibeego.com",
    "count": 7,
    "kind": "ui",
    "worker": "maz-deploy-ui-worker.cjs",
    "runtime": "--public",
    "description": "Cùng contract qua HTTPS aibeego.com, browser API fixture; không dùng credential/site thật.",
    "scope": "remote",
    "historical": true
  },
  {
    "id": "maz-deploy-local-api",
    "title": "MAZ 1.5.1 · API artifact local",
    "count": 10,
    "kind": "ui",
    "worker": "maz-deploy-api-worker.cjs",
    "description": "Compiled image + Nest HTTP/rawBody/HMAC hợp lệ + Redis riêng. Prisma/JWT identity/AI fixtures, không DB website.",
    "scope": "local",
    "historical": true
  },
  {
    "id": "maz-deploy-production-api",
    "title": "MAZ 1.5.1 · API artifact production",
    "count": 10,
    "kind": "ui",
    "worker": "maz-deploy-api-worker.cjs",
    "runtime": "--production",
    "description": "Candidate VPS cô lập, cùng 10 contract, không DB/provider website. Module/Prisma/artifact kiểm riêng.",
    "scope": "remote",
    "historical": true
  },
  {
    "id": "maz-plugin-release",
    "title": "MAZ SEO · Bước 5 · Gói ZIP 1.5.1 cuối",
    "count": 4,
    "kind": "ui",
    "worker": "maz-plugin-release-worker.cjs",
    "description": "Hai ZIP, manifest/hash, 102 file/source cuối, version và API inventory. Không sửa oracle của audit cũ; không site/provider writes.",
    "scope": "local",
    "historical": true
  },
  {
    "id": "maz-plugin-wordpress-smoke",
    "title": "MAZ SEO · Bước 4 · WordPress / MySQL thật",
    "count": 9,
    "kind": "ui",
    "worker": "maz-wordpress-worker.cjs",
    "description": "WordPress6.7/PHP8.2/MySQL8 cô lập tmpfs: activate, info, draft, apply/rollback, page, HMAC, ảnh PNG và ZIP. Chỉ thao tác hợp lệ; không site thật/khai thác.",
    "scope": "local",
    "historical": true
  },
  {
    "id": "maz-plugin-hardening-functional",
    "title": "MAZ SEO · Bước 3 · Billing / pairing / jobs / revoke",
    "count": 11,
    "kind": "ui",
    "worker": "maz-plugin-functional-worker.cjs",
    "description": "Service thật + Redis/BullMQ riêng, Prisma/identity/AI fixture; 11 contract bình thường, có thời điểm job hoàn tất; không website DB/provider hay tái hiện khai thác.",
    "scope": "local",
    "historical": true
  },
  {
    "id": "maz-plugin-hardening-compile",
    "title": "MAZ SEO · Bước 2 · Typecheck / PHP / editor JS",
    "count": 4,
    "kind": "ui",
    "worker": "maz-plugin-compile-worker.cjs",
    "description": "Typecheck thật SEO/Content AI và UI, emit riêng, editor JS và 96 PHP lint; không DB/provider.",
    "scope": "local",
    "historical": true
  },
  {
    "id": "maz-plugin-hardening-stage1",
    "title": "MAZ SEO · Bước 1 · Identity / PHP bridge",
    "count": 5,
    "kind": "ui",
    "worker": "maz-plugin-hardening-worker.cjs",
    "description": "Contract identity, TTL/site binding, legacy cache, 96 PHP lint và bridge method. Offline/source, không boot WP hoặc ghi website.",
    "scope": "local",
    "historical": true
  },
  {
    "id": "maz-plugin-artifact-audit",
    "title": "MAZ SEO · Audit artifact và tương thích",
    "count": 6,
    "kind": "ui",
    "worker": "maz-plugin-audit-worker.cjs",
    "description": "ZIP/source/hash, 96 PHP lint, method/API contract, valid-message HMAC; không boot WP hoặc tái hiện khai thác. Chỉ GET download local, không ghi DB/site. Lỗi contract giữ FAILED.",
    "scope": "local",
    "historical": true
  },
  {
    "id": "flows-content-design-review",
    "title": "Rà soát Flow · Content SEO và Ads Studio",
    "count": 4,
    "kind": "ui",
    "worker": "flow-design-review-worker.cjs",
    "description": "Chỉ kiểm tra tài liệu/source inventory, 717 design IDs, 24 unit planner và bảo toàn 618 ID cũ; không chạy case sản phẩm, DB hoặc provider.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "publishing-websites-api",
    "title": "Thêm website · 8 API contract production",
    "count": 8,
    "kind": "ui",
    "worker": "publishing-api-worker.cjs",
    "description": "Nest HTTP thực trên image production, DB/WordPress fixture riêng; không website DB.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "publishing-websites-ui",
    "title": "Thêm website · 8 UI production",
    "count": 8,
    "kind": "ui",
    "worker": "publishing-ui-worker.cjs",
    "description": "Bộ chọn đa nền tảng, popup chỉ đóng X, save/update, WordPress, lỗi và responsive. API fixture.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "publishing-websites-local-ui",
    "title": "Thêm website · 8 UI sau triển khai local",
    "count": 8,
    "kind": "ui",
    "worker": "publishing-ui-worker.cjs",
    "runtime": "--deployed",
    "description": "Cùng contract qua localhost:8080, không DB website hoặc publish thật.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "studio-release-api",
    "title": "Content Ads Studio · API production artifact",
    "count": 13,
    "kind": "ui",
    "worker": "studio-release-worker.cjs",
    "description": "12 HTTP contract trên compiled artifact + registration/binary/inventory; Redis riêng, provider fixture, không DB website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "studio-release-ui",
    "title": "Content Ads Studio · UI production trước triển khai",
    "count": 10,
    "kind": "ui",
    "worker": "studio-ui-worker.cjs",
    "runtime": "--candidate",
    "description": "9 UI contract và Ads draft regression trên image production riêng, không source mount; API fixture.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "studio-deployed-ui",
    "title": "Content Ads Studio · UI local sau triển khai",
    "count": 10,
    "kind": "ui",
    "worker": "studio-ui-worker.cjs",
    "runtime": "--deployed",
    "description": "10 UI contract qua localhost:8080, xác nhận image; API fixture, không DB/provider thật.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "studio-local-runtime",
    "title": "Content Ads Studio · API và cấu hình local sau triển khai",
    "count": 4,
    "kind": "ui",
    "worker": "studio-local-runtime-worker.cjs",
    "description": "Health/readiness HTTP thật; route auth, image/env/service ID, media private và worker Redis. Chỉ đọc, không DB/provider.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "studio-production-build",
    "title": "Content Ads Studio · Build production cô lập",
    "count": 2,
    "kind": "ui",
    "worker": "studio-build-worker.cjs",
    "description": "API compiler + Next.js production page build riêng; không thay website, không DB/provider. Phạm vi feature và dependency, không phải full application build.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "studio-stage-09",
    "title": "Content Ads Studio · Bước 9 · Giao diện thật",
    "count": 9,
    "kind": "ui",
    "worker": "studio-ui-worker.cjs",
    "description": "9 case Chromium, source Next.js riêng trên cổng 4322; API/provider fixture, không DB website; cleanup baseline riêng.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "studio-stage-01",
    "title": "Content Ads Studio · Bước 1 · Contract/chính sách",
    "count": 6,
    "kind": "unit",
    "worker": "studio-worker.cjs",
    "description": "Gate tuần tự: source thật, dữ liệu/provider fixture cô lập, input/expected/actual và cleanup riêng.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "studio-stage-02",
    "title": "Content Ads Studio · Bước 2 · Văn bản",
    "count": 12,
    "kind": "unit",
    "worker": "studio-worker.cjs",
    "description": "Gate tuần tự: source thật, dữ liệu/provider fixture cô lập, input/expected/actual và cleanup riêng.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "studio-stage-03",
    "title": "Content Ads Studio · Bước 3 · Hình ảnh",
    "count": 7,
    "kind": "unit",
    "worker": "studio-worker.cjs",
    "description": "Gate tuần tự: source thật, dữ liệu/provider fixture cô lập, input/expected/actual và cleanup riêng.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "studio-stage-04",
    "title": "Content Ads Studio · Bước 4 · Video",
    "count": 7,
    "kind": "unit",
    "worker": "studio-worker.cjs",
    "description": "Gate tuần tự: source thật, dữ liệu/provider fixture cô lập, input/expected/actual và cleanup riêng.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "studio-stage-05",
    "title": "Content Ads Studio · Bước 5 · Kết quả/lưu trữ",
    "count": 8,
    "kind": "unit",
    "worker": "studio-worker.cjs",
    "description": "Gate tuần tự: source thật, dữ liệu/provider fixture cô lập, input/expected/actual và cleanup riêng.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "studio-stage-06",
    "title": "Content Ads Studio · Bước 6 · Sửa bằng AI",
    "count": 8,
    "kind": "unit",
    "worker": "studio-worker.cjs",
    "description": "Gate tuần tự: source thật, dữ liệu/provider fixture cô lập, input/expected/actual và cleanup riêng.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "studio-stage-07",
    "title": "Content Ads Studio · Bước 7 · Mở đầu/CTA",
    "count": 6,
    "kind": "unit",
    "worker": "studio-worker.cjs",
    "description": "Gate tuần tự: source thật, dữ liệu/provider fixture cô lập, input/expected/actual và cleanup riêng.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "studio-stage-08",
    "title": "Content Ads Studio · Bước 8 · Ưu đãi",
    "count": 6,
    "kind": "unit",
    "worker": "studio-worker.cjs",
    "description": "Gate tuần tự: source thật, dữ liệu/provider fixture cô lập, input/expected/actual và cleanup riêng.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "cards-overview-release-ui",
    "title": "Box 3D · 8 regression Tổng quan trước triển khai",
    "count": 8,
    "kind": "ui",
    "runtime": "--cards-candidate",
    "description": "Chạy lại contract Tổng quan trên image box 3D mới; vẫn kiểm chứng manifest Overview và API fixture.",
    "scope": "local",
    "historical": true
  },
  {
    "id": "cards-overview-public-ui",
    "title": "Box 3D · 8 regression Tổng quan qua HTTPS",
    "count": 8,
    "kind": "ui",
    "runtime": "--cards-public",
    "description": "Kiểm chứng Tổng quan không bị ảnh hưởng bởi CSS chung trên test.aibeego.com; API fixture, không DB website.",
    "scope": "remote",
    "historical": true
  },
  {
    "id": "cards-3d-release-ui",
    "title": "Box 3D toàn ứng dụng · 16 test trước triển khai",
    "count": 16,
    "kind": "ui",
    "worker": "cards-ui-worker.cjs",
    "description": "8 module và các kiểu Card/KPI dùng chung; hover, responsive, tương phản, form và ranh giới nội dung thiết kế. Image production riêng, API fixture, không DB website.",
    "scope": "local",
    "historical": true
  },
  {
    "id": "cards-3d-public-ui",
    "title": "Box 3D toàn ứng dụng · 16 test qua HTTPS",
    "count": 16,
    "kind": "ui",
    "worker": "cards-ui-worker.cjs",
    "runtime": "--public",
    "description": "Đọc bundle thực tế trên test.aibeego.com; browser và API fixture cô lập, kiểm chứng cleanup riêng.",
    "scope": "remote",
    "historical": false
  },
  {
    "id": "overview-3d-public-ui",
    "title": "Tổng quan 3D · 8 test trên test.aibeego.com",
    "count": 8,
    "kind": "ui",
    "runtime": "--public",
    "description": "Đọc bundle production qua tên miền HTTPS thật; API fixture trong browser, không ghi DB website.",
    "scope": "remote",
    "historical": false
  },
  {
    "id": "overview-3d-release-ui",
    "title": "Tổng quan 3D · 8 test bản production trước triển khai",
    "count": 8,
    "kind": "ui",
    "runtime": "--candidate",
    "description": "Chạy đúng image web production đã build, không mount source; browser context và API fixture cô lập.",
    "scope": "local",
    "historical": true
  },
  {
    "id": "overview-3d-deployed-ui",
    "title": "Tổng quan 3D · 8 test sau triển khai",
    "count": 8,
    "kind": "ui",
    "runtime": "--deployed",
    "description": "Đọc bundle thực tế qua localhost:8080; toàn bộ API/provider được chặn bằng fixture trong browser, không ghi dữ liệu website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "overview-3d-ui",
    "title": "Tổng quan 3D · 8 test giao diện",
    "count": 8,
    "kind": "ui",
    "description": "Trình duyệt thật với source hiện tại trong Next.js riêng; API giả lập cố định, không dùng DB website. Kiểm tra 12 link, hover, tìm kiếm, responsive, giảm chuyển động, số liệu, quyền và VI/EN.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "api",
    "title": "API thật · 16 test tích hợp",
    "count": 16,
    "kind": "integration",
    "description": "HTTP + PostgreSQL/Redis/API trong sandbox Docker mới. Cần Docker và các image QA đã dựng; image cũ so với source sẽ bị chặn.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "unit-lab",
    "title": "Kiểm tra bộ ghi nhận kết quả · 4 test",
    "count": 4,
    "kind": "unit",
    "hidden": true,
    "description": "Kiểm tra chính Test Lab; không phải test nghiệp vụ.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "api-01",
    "title": "API/PostgreSQL/Redis sẵn sàng",
    "count": 1,
    "caseNumber": 1,
    "kind": "api-case",
    "description": "Sandbox mới riêng cho mỗi case; điều kiện trước case được dựng trong DB riêng, hủy toàn bộ sau khi chạy.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "api-02",
    "title": "Cookie đăng nhập Secure/HttpOnly",
    "count": 1,
    "caseNumber": 2,
    "kind": "api-case",
    "description": "Sandbox mới riêng cho mỗi case; điều kiện trước case được dựng trong DB riêng, hủy toàn bộ sau khi chạy.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "api-03",
    "title": "Đăng ký cũ bị chặn trước khi tạo tài khoản",
    "count": 1,
    "caseNumber": 3,
    "kind": "api-case",
    "description": "Sandbox mới riêng cho mỗi case; điều kiện trước case được dựng trong DB riêng, hủy toàn bộ sau khi chạy.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "api-04",
    "title": "Hồ sơ không lộ mật khẩu/hợp đồng",
    "count": 1,
    "caseNumber": 4,
    "kind": "api-case",
    "description": "Sandbox mới riêng cho mỗi case; điều kiện trước case được dựng trong DB riêng, hủy toàn bộ sau khi chạy.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "api-05",
    "title": "Chi nhánh đúng quyền và tổ chức",
    "count": 1,
    "caseNumber": 5,
    "kind": "api-case",
    "description": "Sandbox mới riêng cho mỗi case; điều kiện trước case được dựng trong DB riêng, hủy toàn bộ sau khi chạy.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "api-06",
    "title": "Upload và download HR đúng nội dung",
    "count": 1,
    "caseNumber": 6,
    "kind": "api-case",
    "description": "Sandbox mới riêng cho mỗi case; điều kiện trước case được dựng trong DB riêng, hủy toàn bộ sau khi chạy.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "api-07",
    "title": "Chặn URL HR trực tiếp dù có chữ ký",
    "count": 1,
    "caseNumber": 7,
    "kind": "api-case",
    "description": "Sandbox mới riêng cho mỗi case; điều kiện trước case được dựng trong DB riêng, hủy toàn bộ sau khi chạy.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "api-08",
    "title": "Thu hồi quyền tải có hiệu lực ngay",
    "count": 1,
    "caseNumber": 8,
    "kind": "api-case",
    "description": "Sandbox mới riêng cho mỗi case; điều kiện trước case được dựng trong DB riêng, hủy toàn bộ sau khi chạy.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "api-09",
    "title": "Chặn tài liệu khác tổ chức/đã lưu trữ",
    "count": 1,
    "caseNumber": 9,
    "kind": "api-case",
    "description": "Sandbox mới riêng cho mỗi case; điều kiện trước case được dựng trong DB riêng, hủy toàn bộ sau khi chạy.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "api-10",
    "title": "Reset mật khẩu thu hồi phiên cũ",
    "count": 1,
    "caseNumber": 10,
    "kind": "api-case",
    "description": "Sandbox mới riêng cho mỗi case; điều kiện trước case được dựng trong DB riêng, hủy toàn bộ sau khi chạy.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "api-11",
    "title": "Ngừng nhân viên vô hiệu tài khoản",
    "count": 1,
    "caseNumber": 11,
    "kind": "api-case",
    "description": "Sandbox mới riêng cho mỗi case; điều kiện trước case được dựng trong DB riêng, hủy toàn bộ sau khi chạy.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "api-12",
    "title": "Reset và refresh đồng thời",
    "count": 1,
    "caseNumber": 12,
    "kind": "api-case",
    "description": "Sandbox mới riêng cho mỗi case; điều kiện trước case được dựng trong DB riêng, hủy toàn bộ sau khi chạy.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "api-13",
    "title": "Khóa tổ chức và refresh đồng thời",
    "count": 1,
    "caseNumber": 13,
    "kind": "api-case",
    "description": "Sandbox mới riêng cho mỗi case; điều kiện trước case được dựng trong DB riêng, hủy toàn bộ sau khi chạy.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "api-14",
    "title": "Mở tổ chức không khôi phục phiên cũ",
    "count": 1,
    "caseNumber": 14,
    "kind": "api-case",
    "description": "Sandbox mới riêng cho mỗi case; điều kiện trước case được dựng trong DB riêng, hủy toàn bộ sau khi chạy.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "api-15",
    "title": "Slug trùng giữa tổ chức bị từ chối",
    "count": 1,
    "caseNumber": 15,
    "kind": "api-case",
    "description": "Sandbox mới riêng cho mỗi case; điều kiện trước case được dựng trong DB riêng, hủy toàn bộ sau khi chạy.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "api-16",
    "title": "Hai instance dùng chung quota Redis",
    "count": 1,
    "caseNumber": 16,
    "kind": "api-case",
    "description": "Sandbox mới riêng cho mỗi case; điều kiện trước case được dựng trong DB riêng, hủy toàn bộ sau khi chạy.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "lab-batch-engine",
    "title": "Test Lab · Chạy tất cả và log cho AI",
    "count": 13,
    "kind": "ui",
    "worker": "runner-selftest-worker.cjs",
    "description": "13 contract của hàng đợi, stop, cleanup, restart, stdout/stderr, redaction và AI export. Worker fixture + server loopback riêng; không DB website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "lab-batch-ui",
    "title": "Test Lab · Nút chạy tất cả trên trình duyệt",
    "count": 6,
    "kind": "ui",
    "worker": "runner-ui-worker.cjs",
    "description": "6 Chromium contract cho preview phạm vi, hàng đợi, stop, tải log AI, reload và responsive; fixture riêng, không DB website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "connections-health",
    "title": "Kết nối · 3.1 Kiểm tra trung thực và timeout",
    "count": 16,
    "kind": "ui",
    "worker": "connections-worker.cjs",
    "runtime": "health",
    "description": "Source API thật, provider/DB fixture; không gọi provider, giữ UI/schema, typecheck và cleanup riêng.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "connections-webhook",
    "title": "Kết nối · 3.2 Webhook bền vững và chống trùng",
    "count": 22,
    "kind": "ui",
    "worker": "connections-worker.cjs",
    "runtime": "webhook",
    "description": "Prisma/PostgreSQL/Redis/BullMQ thật trong sandbox tmpfs, provider/auth fixture; ACK, retry, race, rollback, email; không DB website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "connections-send",
    "title": "Kết nối · 3.3 Gửi an toàn, deadline và refresh",
    "count": 29,
    "kind": "ui",
    "worker": "connections-worker.cjs",
    "runtime": "send",
    "description": "Source gửi thật với transport fixture; Zalo lock/rotation trên PostgreSQL cô lập, hồi quy 3.1/thực thi và typecheck. Không gửi tin/email thật.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "autopilot-prompt8",
    "title": "Autopilot · 8.2–8.4 Gói duyệt, phiên bản, phạm vi & thực thi thật",
    "count": 14,
    "kind": "ui",
    "worker": "autopilot-prompt8-worker.cjs",
    "description": "14 contract PG16/Redis7 tmpfs cô lập cho Prompt 8.2–8.4: gói chờ duyệt, tồn kho/lịch trống, phiên bản/phạm vi snapshot, duyệt đồng thời/lặp/thu hồi, nối AutoPostService thật, guard production, thứ tự phụ thuộc, dừng bước chưa chạy và phân biệt COMPLETED/BLOCKED/UNKNOWN/PARTIAL_FAILURE. Hỗ trợ cleanup-only; không ghi DB website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "content-prompt9",
    "title": "Content Marketing · 9.1–9.3 Ngữ cảnh, Nhu cầu thật & Nối xuất bản-đo lường",
    "count": 12,
    "kind": "ui",
    "worker": "content-prompt9-worker.cjs",
    "description": "12 contract PG16/Redis7 tmpfs cô lập cho Prompt 9.1–9.3: tương thích ngược tài nguyên cũ, liên kết 5 loại tài nguyên theo chiến dịch, tăng version nháp & khóa tài nguyên đã duyệt, gợi ý từ hội thoại (ẩn PII, cô lập org, đánh dấu thiếu nguồn), nối xuất bản Facebook/Video/Email giữ nguyên nội dung, và đối chiếu hội thoại/lead/giao dịch không quy doanh thu sau đăng bài. Hỗ trợ cleanup-only; không ghi DB website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "transactions-prompt10",
    "title": "Giao dịch & Chăm sóc · 10.1–10.3 Chuẩn hóa, Dừng nhắc giá & Sau mua",
    "count": 14,
    "kind": "ui",
    "worker": "transactions-prompt10-worker.cjs",
    "description": "14 contract PG16/Redis7 tmpfs cô lập cho Prompt 10.1–10.3: chuẩn hóa sự kiện giao dịch tách khách hàng với billing nền tảng, bảo toàn ledger nhiều thanh toán/hoàn/COD chưa thu, dừng kịch bản hỏi giá theo đúng cơ hội/sản phẩm với idempotency & recheck pre-outbound, và 4 giai đoạn chăm sóc sau mua an toàn theo consent/hoàn trả/khiếu nại. Hỗ trợ cleanup-only; không ghi DB website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "reports-prompt11",
    "title": "Báo cáo & Nguồn · 11.1–11.3 Contract chỉ số, Chống trùng nguồn & Đối soát",
    "count": 10,
    "kind": "ui",
    "worker": "reports-prompt11-worker.cjs",
    "description": "10 contract PG16/Redis7 tmpfs cô lập cho Prompt 11.1–11.3: contract 5 chỉ số & tách Dòng tiền/Doanh thu/Giá trị đơn, cấm phân trang, nối nguồn có căn cứ & chống tính trùng đa kênh, giữ riêng UNKNOWN, phân bổ chi phí chung công khai, chặn khẳng định nhân quả và fixture đối soát tổng Sales/Finance/Attribution/Marketing/Funnel. Hỗ trợ cleanup-only; không ghi DB website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "onboarding-prompt12",
    "title": "Bắt đầu sử dụng · 12.1–12.3 Sẵn sàng vận hành, Autofill & Hành trình đầu tiên",
    "count": 12,
    "kind": "ui",
    "worker": "onboarding-prompt12-worker.cjs",
    "description": "12 contract PG16/Redis7 tmpfs cô lập cho Prompt 12.1–12.3: phân biệt 3 trạng thái tài khoản/sẵn sàng/đã thực thi, không tự chấp nhận điều khoản/cấp OPTED_IN/bật chiến dịch, tách kênh thật khỏi placeholder Integration, autofill không bịa ngân sách 10tr khi thiếu dữ liệu, nạp EmailSegment thật, cảnh báo thiếu KB/Guardrail/Credit, cô lập doanh nghiệp mới vs có dữ liệu, kiểm tra thiếu quyền/mất kết nối/dữ liệu không hợp lệ/quay lại sau gián đoạn và ranh giới đo thực thi thật. Hỗ trợ cleanup-only; không ghi DB website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "vertical-prompt13",
    "title": "Gói quy trình SME · 13.1–13.3 Catalog 3 gói đa ngành & Khả năng triển khai lặp lại",
    "count": 12,
    "kind": "ui",
    "worker": "vertical-prompt13-worker.cjs",
    "description": "12 contract PG16/Redis7 tmpfs cô lập cho Prompt 13.1–13.3: kiểm chứng 3 gói SME công khai (sme-general-marketing-v1 mặc định, service-appointment-v1, retail-ecommerce-v1) nạp được cả Service lẫn SalesProduct và alias tương thích ngược spa-appointment-v1 ở trạng thái DRAFT/tắt chờ duyệt; thử lặp lại trên nhiều tenant khác cấu hình/khác ngành, không rò rỉ dữ liệu chéo, phân quyền settings.manage, idempotency, đối soát AuditLog → Flow/Template và tách kết quả mô phỏng khỏi hiệu quả kinh doanh thật. Hỗ trợ cleanup-only; không ghi DB website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "landing-page-unit",
    "title": "Landing Page · Bộ Unit & Logic thuần (LP03, LP05, LP06, LP07, LP09, LP10, LP11)",
    "count": 57,
    "kind": "ui",
    "worker": "landing-page-unit-worker.cjs",
    "description": "Chạy 57 ca unit/logic thuần TypeScript từ tests/landing-page/suites/*.test.ts trong container aibeego9999-build cô lập (--network none, --mount readonly): autosave revision/idempotency, draft recovery, webhook SSRF + X-LP-Webhook-Secret, chatbot public config sanitation, domain DNS/CNAME, template pack, bảo vệ slot giá/Countdown và motion. Hỗ trợ cleanup-only; không ghi DB website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "landing-page-api",
    "title": "Landing Page · Contract API cô lập PG16/Redis7 (LP05, LP06, LP07, LP10-S05)",
    "count": 8,
    "kind": "ui",
    "worker": "landing-page-api-worker.cjs",
    "description": "8 contract tích hợp NestJS + Prisma + PG16 tmpfs + Redis7 cô lập (--internal network, stub Revalidate & AI): autosave race & STALE_REVISION, recover-draft & restore version giữ nguyên bản xuất bản, subdomain nền tảng & edge resolver, cacheRetryToken theo tổ chức, trùng slug đa tổ chức 404 thiếu scope, chatbot công khai (hạn mức limit_exceeded, humanTakeover, chatbot lead, CORS strict domain verified), validate-images, Template Content AI không ghi đè draftSpec & read-url SSRF, và LP07-F4 trackingConfig allowlist. Hỗ trợ cleanup-only; không ghi DB website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "landing-page-ui",
    "title": "Landing Page · Giao diện Chromium thật (Public, Builder, LeadForm, Countdown, Publish, AI)",
    "count": 16,
    "kind": "ui",
    "worker": "landing-page-ui-worker.cjs",
    "description": "16 kiểm thử trình duyệt headless Chromium đóng gói trực tiếp PublicLandingPageClient, LandingPageRenderer, LandingPageBuilder, LandingPagePublishDialog và LandingPageTemplateContentDialog với Tailwind + component CSS + API fixtures (không ghi DB website): responsive 1440px/375px, gửi LeadForm, Chatbot widget, subdomain/reserved admin, Template AI, Builder Thêm/Sửa/Xóa text + Undo mũi tên, Drag/Resize Form liên hệ + Card, bộ LP13 (Countdown + LeadForm trong registration-row & độc lập), LP-UI-12 (Section Benefits editorial-list & Một hướng hợp tác cho từng giai đoạn), LP-UI-13 (Features alternating Từ ý tưởng đến bộ tài sản dùng được đồng nhất Demo/Builder), LP-UI-14 (Chọn 2 phần tử / Nhóm: hiện thanh toolbar dọc cam + kéo di chuyển đồng thời), LP-UI-15 (Cream Editorial Demo vs Builder toàn trang 1440px), LP-UI-16 (Text Box chạm cạnh: E/W/S tăng giảm width/height, Undo và chặn overlap thật).",
    "scope": "local",
    "historical": false
  },
  {
    "id": "landing-page-text-resize",
    "title": "Landing Page · Text Box resize E/W và Undo",
    "count": 1,
    "kind": "ui",
    "worker": "landing-page-text-resize-worker.cjs",
    "description": "Chromium thật với Builder/renderer source, API fixture, tiêu đề/phụ đề/card; kiểm live và sau commit, font/cạnh trái/Undo. HTTP, browser và build container riêng; không ghi DB website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "landing-page-text-resize-release",
    "title": "Landing Page · Production image: Text Box resize",
    "count": 2,
    "kind": "ui",
    "worker": "landing-page-text-resize-release-worker.cjs",
    "description": "Production image riêng cổng loopback 4327/network bridge riêng, không nối network website; đúng image/build ID và 29 assertion resize/Undo/overlap trên Next.js thật, API fixture. Cleanup browser/container/network/cổng và kiểm container website không đổi.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "landing-page-text-resize-deployed",
    "title": "Landing Page · Sau triển khai local: Text Box resize",
    "count": 2,
    "kind": "ui",
    "worker": "landing-page-text-resize-release-worker.cjs",
    "runtime": "--deployed",
    "description": "Cùng contract production qua localhost:8080; kiểm image/build ID, giữ container API/worker/DB và chạy 29 assertion resize với API fixture. Không ghi DB, cleanup browser và kiểm website giữ nguyên.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "landing-page-text-align-release",
    "title": "Landing Page · Căn chữ production image",
    "count": 3,
    "kind": "ui",
    "worker": "landing-page-text-align-release-worker.cjs",
    "description": "Next.js production/Chromium thật, API fixture; kiểm đúng image/build ID, căn giữa/phải/trái theo toàn khung bằng DOM Range, Undo. Cleanup browser/network/container/cổng và kiểm baseline website; không DB writes.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "landing-page-text-align-deployed",
    "title": "Landing Page · Căn chữ sau triển khai",
    "count": 3,
    "kind": "ui",
    "worker": "landing-page-text-align-release-worker.cjs",
    "runtime": "--deployed",
    "description": "Next.js production/Chromium thật, API fixture; kiểm đúng image/build ID, căn giữa/phải/trái theo toàn khung bằng DOM Range, Undo. Cleanup browser/network/container/cổng và kiểm baseline website; không DB writes.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "landing-page-sidebar-release",
    "title": "Landing Page · Sidebar tương phản và không cuộn ngang production",
    "count": 5,
    "kind": "ui",
    "worker": "landing-page-sidebar-release-worker.cjs",
    "description": "Production Next/Chromium và API fixture: tương phản visibility ≥4.5:1, input padding không cắt, sidebar không cuộn ngang ở 1680/1280 và các rail; kèm alignment/resize regression. Cleanup browser/network/container/cổng và runtime baseline riêng.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "landing-page-sidebar-deployed",
    "title": "Landing Page · Sidebar tương phản và không cuộn ngang sau triển khai",
    "count": 5,
    "kind": "ui",
    "worker": "landing-page-sidebar-release-worker.cjs",
    "runtime": "--deployed",
    "description": "Production Next/Chromium và API fixture: tương phản visibility ≥4.5:1, input padding không cắt, sidebar không cuộn ngang ở 1680/1280 và các rail; kèm alignment/resize regression. Cleanup browser/network/container/cổng và runtime baseline riêng.",
    "scope": "local",
    "historical": false
  }
];

module.exports.push({ id: 'landing-page-section-height', title: 'Landing Page: N/S section height', count: 1, kind: 'ui', worker: 'landing-page-section-height-worker.cjs', description: 'LP-UI-20: real Builder/renderer and Chromium, adjacent sections on Agency and Blank Starter; 38 assertions for pointer hit-test, N/S growth/shrink, flow, Undo/Escape, natural content minimum, autosave fixture, preview/reload. No website DB writes. Separate cleanup and website baseline verification.' });
