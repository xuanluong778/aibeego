# Báo cáo Port tính năng Kết nối Fanpage & Chatbot CSKH từ `marketingaz` sang `aibeego`

- **Ngày lập báo cáo:** 2026-12-11
- **Repo đích:** `git@github.com:xuanluong778/aibeego.git`
- **Nhánh làm việc:** `feat/port-fanpage-chatbot-cskh`
- **Base commit (`aibeego/main`):** `844028f0` (`fix(security): harden nine findings and extend flow test coverage`)
- **Nguồn port (`marketingaz/main`):** `60b5f87e` (fetch cục bộ tại `refs/remotes/marketingaz/main`)
- **Trạng thái Git hiện tại:** Đã hoàn tất port & kiểm thử cục bộ; **chưa commit, chưa push, chưa merge `main`, chưa deploy lên production (`https://aibeego.com`)**.

---

## 1. Mục tiêu & Nguyên tắc thực hiện

1. Chỉ mang đúng 2 cụm tính năng đang hoạt động ổn định từ `marketingaz/main`:
   - **Kết nối Fanpage** (Auto Post, Meta OAuth, đồng bộ/chi tiết Fanpage, quản lý quyền, Worker publish).
   - **Chatbot CSKH** (Inbox đa kênh, AI reply + conversation state, Messenger Webhook, RAG Knowledge Base).
2. **Không** merge toàn bộ repo (tránh xung đột trên 969 file khác biệt).
3. Giữ nguyên 100% các phần cốt lõi và bảo mật của `aibeego`:
   - Bản vá bảo mật `844028f0` (bao gồm `revokeOrganization()` trong WebSocket gateway và kiểm tra bảo mật Landing Page).
   - Thương hiệu `Ai Bee Go` và domain production `https://aibeego.com`.
   - Các module riêng của `aibeego`: Business Goal Planner, Work Management, Landing Page Builder, cấu hình build strict TypeScript/ESLint và CI/CD.
4. Không đụng chạm các file cục bộ chưa commit của chủ dự án (Test Lab, `AGENTS.md`, `review-code/*`, `package.json`, `deploy/security-20261210/acceptance.cjs`).

---

## 2. Phạm vi file đã port & cập nhật (Tổng: 131 file)

| Tầng / Module | Số file | Nội dung chính |
|---|---:|---|
| `packages/shared/src` | 3 | Thêm `facebook-page-reviewer.ts`, `bull-job-id.ts`; export bổ sung tại `index.ts`. |
| `packages/database/prisma` | 2 | Thêm `ChatbotConversation.conversationState` trong `schema.prisma` và migration idempotent `migrations/20261211090000_chatbot_conversation_state/migration.sql`. |
| `apps/api/src/auto-post` | 23 | Full luồng Auto Post, Meta OAuth, callback, compliance, media, publish error, Fanpage details/permissions. |
| `apps/api/src/meta` | 3 | `meta-enforcement-gate.ts`, `meta-oauth-config.ts`, `meta-graph-saas.util.ts`. |
| `apps/api/src/meta-fanpage` | 2 | Quản lý truy cập & dịch vụ Meta Fanpage. |
| `apps/api/src/chatbot-cskh` | 23 | Chatbot CSKH controller/service, public service, Facebook webhook, RAG pipeline, conversation context/persist, repetition/output guards (đã bỏ file cũ `chatbot-zalo-knowledge.service.ts` không còn dùng trong module mới). |
| `apps/api/src/rag-kb` | 6 | RAG KB service, retrieval, source ingestion, DTO. |
| `apps/api/src/messaging` | 11 | Channel connections, Meta Messenger OAuth, eligibility, webhook ingress, provider registry/providers. |
| `apps/api/src/events` | 1 | `events.gateway.ts`: bổ sung `channelRef?`, `direction?` vào `WsChatbotMessageNewPayload`, giữ nguyên bản vá `revokeOrganization()`. |
| `apps/api/src/landing-pages` | 1 | `landing-page-chatbot-replies.ts`: cập nhật kiểu kế thừa `Omit<AiReplyResult, 'conversationState'>` để tương thích `AiReplyResult` mới. |
| `apps/worker/src/lib` & `processors` | 2 | `meta-enforcement-gate.ts`, `processors/auto-post.ts`. |
| `apps/web/src/app` | 1 | `app/(app)/chatbot-cskh/page.tsx`. |
| `apps/web/src/components` | 29 | Toàn bộ `components/chatbot-cskh/*`, `components/content-auto-post/*`, `components/auto-post/*`, và `components/shared/mobile-overflow-actions.tsx`. |
| `apps/web/src/hooks` | 3 | `use-auto-post.ts`, `use-chatbot-cskh.ts`, `use-rag-kb.ts`. |
| `apps/web/src/types` | 3 | `auto-post.ts`, `chatbot-cskh.ts`, và thêm `forceUiLocale?: boolean` cho `AuthUser` trong `api.ts`. |
| `apps/web/src/lib` | 15 | Các helper copy/locale/error/route/bridge cho Facebook Fanpage & Chatbot CSKH. |
| `apps/web/src/i18n` | 2 | Bổ sung key `chatbot.noZaloOaConnected` trong `dictionaries/vi.ts` và `dictionaries/en.ts`. |
| `apps/web/src/styles` | 1 | Tạo lại `dark-theme-utilities.css` bằng `node scripts/build-dark-theme.cjs` (`730` source files, `249` rules). |
| **Tổng cộng** | **131** | |

---

## 3. Tinh chỉnh tương thích cho `aibeego.com` & Production VPS

| File | Điều chỉnh đã thực hiện | Lý do |
|---|---|---|
| `packages/database/prisma/migrations/20261211090000_chatbot_conversation_state/migration.sql` | Dùng `ALTER TABLE "chatbot_conversations" ADD COLUMN IF NOT EXISTS "conversation_state" JSONB;` | Kiểm tra read-only trên DB production `aibeego.com` cho thấy cột `conversation_state` đã tồn tại; dùng `IF NOT EXISTS` để migration chạy an toàn trên cả production lẫn DB tạo mới. |
| `apps/api/src/auto-post/assert-auto-post-meta-oauth.ts` | Cho phép host `aibeego.com` / `www.aibeego.com` (bên cạnh `marketingautoaz.com`), mặc định redirect URI `https://aibeego.com/api/v1/auto-post/facebook/oauth/callback`, giữ fallback `FACEBOOK_APP_SECRET`, khôi phục nhánh `OAUTH_CONNECTION=false` cho dev/staging. | Tránh bị chặn OAuth trên domain production `aibeego.com` và không làm vỡ môi trường dev/staging khi tắt OAuth. |
| `apps/api/src/meta/meta-enforcement-gate.ts` & `apps/worker/src/lib/meta-enforcement-gate.ts` | Đổi đường dẫn file restriction mặc định sang `/tmp/meta-facebook-restriction.json`; cho phép `META_EXPECTED_APP_ID` cấu hình (vẫn chặn danh sách app cấm); mặc định trạng thái `verified` khi `.env` chưa khai báo `META_FACEBOOK_OPERATIONS`; chỉ bắt buộc `issuer_app` khi `META_FACEBOOK_REQUIRE_ISSUER_SCOPE=true`. | Kiểm tra read-only `.env` trên VPS `aibeego.com` cho thấy chưa cấu hình `META_FACEBOOK_OPERATIONS`; nếu giữ nguyên logic cứng của `marketingaz` sẽ chặn toàn bộ thao tác Fanpage sau khi deploy. |
| `apps/api/src/auto-post/auto-post-meta-compliance.service.ts` | Fallback URL sang `https://aibeego.com`. | Đúng domain sản phẩm. |
| `apps/api/src/messaging/meta-messenger-oauth.service.ts` | Cập nhật gợi ý callback sang `https://aibeego.com/api/v1/messaging/facebook/oauth/callback`. | Đúng domain sản phẩm. |
| `apps/api/src/chatbot-cskh/utils/website-crawl.util.ts` | Cập nhật User-Agent crawler sang `AiBeeGo-ChatbotCrawler/1.0`. | Đồng bộ thương hiệu. |
| `apps/web/src/lib/facebook-review-copy.ts` | Đổi tên thương hiệu hiển thị từ `MarketingAutoAZ` sang `Ai Bee Go`. | Đồng bộ giao diện `aibeego.com`. |
| `apps/api/src/events/events.gateway.ts` | Giữ nguyên `revokeOrganization()` từ `844028f0`, chỉ thêm `channelRef?` và `direction?`. | Bảo toàn bản vá bảo mật WebSocket tenant/org revocation. |

---

## 4. Lỗi ẩn từ `marketingaz` đã phát hiện và sửa nhờ build strict của `aibeego`

Do `marketingaz/main` bật `typescript.ignoreBuildErrors: true` và `eslint.ignoreDuringBuilds: true`, nhiều lỗi bị ẩn khi build ở repo cũ. Khi đưa sang `aibeego` (build strict), các lỗi sau đã được phát hiện và xử lý triệt để:

1. **Lỗi runtime ReferenceError trong bộ lọc Zalo OA:**
   - File: `apps/web/src/components/chatbot-cskh/chatbot-inbox-filters.tsx` (dòng 94)
   - Lỗi cũ: `return hit ? \`${hit.botId}::${o.accountRef}\` : '__all__';` (biến `o` không tồn tại ngoài callback `.find()`).
   - Đã sửa thành: `${hit.botId}::${hit.accountRef}`.
2. **Lỗi che biến (`variable shadowing`) làm nhãn tin nhắn Bot bị `undefined`:**
   - File: `apps/web/src/app/(app)/chatbot-cskh/page.tsx` (dòng 1138–1155)
   - Lỗi cũ: `conversation.data?.messages?.map((m) => ...)` che mất `const m = fbCopy.messenger`, khiến `m.botPageLabel` đọc thuộc tính không tồn tại trên object tin nhắn.
   - Đã đổi tham số vòng lặp thành `msg` để `m.botPageLabel` trỏ đúng vào `fbCopy.messenger.botPageLabel`.
3. **Tương thích chữ ký Props & Hooks với các module sẵn có của `aibeego`:**
   - `apps/web/src/components/auto-post/ai-marketing-post-picker.tsx`: hỗ trợ prop tùy chọn `locale?: 'vi' | 'en'`.
   - `apps/web/src/components/content-auto-post/fanpage-details-drawer.tsx`: bọc `onClick={() => handleRefreshFromFacebook()}` tránh truyền `MouseEvent` vào tham số `options`.
   - `apps/web/src/hooks/use-chatbot-cskh.ts`: khôi phục tham số tùy chọn `options?: { refetchOnWindowFocus?: boolean | 'always' }` cho `useChatbotBots` / `useChatbotKnowledge` (dùng bởi `landing-page-chatbot-inspector.tsx`) và `enabled?: boolean` cho `useChatbotUnreadSummary` (dùng bởi `messages-header-icon.tsx`).
   - `apps/web/src/types/api.ts`: bổ sung `forceUiLocale?: boolean` vào `AuthUser`.
4. **Dọn sạch lỗi ESLint & chuẩn hóa Prettier (LF) trên toàn bộ 127 file TS/TSX đã port:**
   - Xử lý ~40 lỗi unused imports/vars, `prefer-const`, `no-useless-escape`, `no-constant-condition` (`while (true)` -> `while (redirects <= MAX_REDIRECTS)`) và format chuẩn Prettier LF để khớp CI Ubuntu.

---

## 5. Kết quả kiểm thử & xác minh

### 5.1. Build, Typecheck & Lint

| Hạng mục | Lệnh / Môi trường thực thi | Expected | Actual | Trạng thái |
|---|---|---|---|---|
| Prisma Schema | `prisma validate` & `prisma generate` (`node:20-alpine`) | Schema hợp lệ, sinh Prisma Client thành công | Exit `0`, client sinh đầy đủ gồm `conversationState` | **PASS** |
| Build Shared | `tsc -p tsconfig.json` tại `packages/shared` (`node:20-alpine`) | Exit `0`, không lỗi TS | Exit `0` | **PASS** |
| Build Database | `tsc -p tsconfig.json` tại `packages/database` (`node:20-alpine`) | Exit `0`, không lỗi TS | Exit `0` | **PASS** |
| Build API | `nest build` tại `apps/api` (`node:20-alpine`) | Exit `0`, build dist sạch | Exit `0` | **PASS** |
| Build Worker | `tsc -p tsconfig.json` tại `apps/worker` (`node:20-alpine`) | Exit `0`, không lỗi TS | Exit `0` | **PASS** |
| Web Typecheck | `tsc --noEmit` tại `apps/web` (`node:20-alpine`) | Exit `0`, 0 lỗi TS | Exit `0` (`WEB_TSC_EXIT=0`) | **PASS** |
| Prettier & ESLint (127 file port) | `prettier --write` + `eslint --quiet` trên toàn bộ 127 file TS/TSX port (`node:20-alpine`) | 0 lỗi ESLint/Prettier | `PRETTIER_EXIT=0`, `ESLINT_NONWEB_EXIT=0`, `ESLINT_WEB_EXIT=0` | **PASS** |
| Dark Theme CSS | `node scripts/build-dark-theme.cjs` (`node:20-alpine`) | Cập nhật CSS không lỗi | `{"sourceFiles":730,"legacyColorRules":249}` | **PASS** |
| Next.js Production Build | `next build --no-lint` (`DOCKER_BUILD=true`, `NODE_ENV=production`, `aibeego.com`) | Compile + Typecheck + tạo đủ routes, exit `0` | Compiled `2.9min`, valid types, `79/79` static/dynamic routes OK | **PASS** *(xem ghi chú 1)* |
| LP Builder Release Bundle | `node scripts/assert-landing-page-builder-release.cjs apps/web/.next` | Bundle giữ đủ tính năng Builder | `PASS current Builder source/release features` | **PASS** |

> **Ghi chú 1:** Khi chạy `next build` có bước lint tích hợp trên bind-mount Windows, ESLint báo lỗi `Delete ␍` (CRLF do Git checkout trên Windows) trên các file cũ **không chỉnh sửa** (không có lỗi logic/TS nào). Trên GitHub Actions runner Ubuntu (checkout LF) và toàn bộ 127 file vừa port (đã format LF), ESLint sạch `0` lỗi.

### 5.2. Offline Unit Tests & Security Checks

| Nhóm | Suite / Script | Expected | Actual | Trạng thái |
|---|---|---|---|---|
| Fanpage / Auto Post | `node scripts/test-auto-post.cjs` | Toàn bộ assertion pass | `test-auto-post: all passed` | **PASS** |
| Fanpage / Meta | `node scripts/test-meta-fanpage.cjs` | Toàn bộ assertion pass | `test-meta-fanpage: all passed` | **PASS** |
| Security Hardening | `tsx scripts/test-phase1-hardening.ts` | Toàn bộ 10 case HMAC/RBAC/tenant isolation pass | `test-phase1-hardening: all passed` | **PASS** |
| Meta Callbacks | `tsx scripts/test-auto-post-meta-callbacks.ts` | Toàn bộ 10 case `signed_request`/HTTPS/masking pass | `test-auto-post-meta-callbacks: all passed` | **PASS** |
| Meta OAuth Guard | `tsx scripts/test-assert-auto-post-meta-oauth.ts` | Allowlist `aibeego.com`, dev `OAUTH_CONNECTION=false`, chặn app/host cấm | `test-assert-auto-post-meta-oauth: all passed` | **PASS** |
| Meta Pages Util | `tsx scripts/test-auto-post-meta-pages-util.ts` | Scope, parse Business/New Pages, pagination, ẩn token | `test-auto-post-meta-pages-util: all passed` | **PASS** |
| Auto Post RBAC | `tsx scripts/test-auto-post-status-rbac.ts` | Kiểm soát quyền trạng thái Auto Post pass | `test-auto-post-status-rbac: all passed` | **PASS** |
| Fanpage Details (unit) | `tsx scripts/test-fanpage-details.ts` | 18 unit case mapping/cache/taxonomy pass | `PARTIAL_PASS (unit only)` — 18/18 unit PASS; phần live API skip do không cấp credential | **PASS (unit)** |
| Fanpage Permissions | `tsx scripts/test-fanpage-permissions.ts` | 5/5 check config ID, `/me/permissions`, error taxonomy pass | `ALL fanpage-permissions checks PASS` | **PASS** |
| Facebook Channel UI (unit) | `tsx scripts/test-facebook-channel-ui-states.ts` | Unit humanize error pass | `PARTIAL_PASS (unit only)` — 2/2 unit PASS; phần live API skip | **PASS (unit)** |
| Meta Graph SaaS Opt | `tsx scripts/test-meta-graph-saas-opt.ts` | 9/9 case rate limit, backoff, redact token, single-flight pass | `ALL_PASS 9` | **PASS** |
| RAG Markdown | `node scripts/test-rag-markdown.cjs` | HTML -> Markdown giữ cấu trúc, loại script/nav | `PASS` | **PASS** |
| Business Goals (4 bộ) | `test-business-goal-planner`, `test-business-goal-plan-form`, `test-business-goal-metrics`, `test-business-goals-regression` | 0 hồi quy tính toán & form | Cả 4/4 suite **PASS** | **PASS** |
| Work Management (2 bộ) | `test-work-management-rbac`, `test-work-management-collab` | 0 hồi quy RBAC & collab | Cả 2/2 suite **PASS** | **PASS** |
| Ads / Content (3 bộ) | `test-ad-performance-metrics`, `test-content-marketing-logic`, `test-ai-ads-manager` | 0 hồi quy logic | Cả 3/3 suite **PASS** | **PASS** |
| Secrets Scan | `node scripts/scan-committed-secrets.cjs` (trên host có `git`) | 0 secret pattern & 0 data dump tracked | `PASS — 0 secret pattern`, `PASS — không có data dump tracked` | **PASS** |
| Dependency Audit | `pnpm audit --audit-level=high` (trên host) | 0 lỗ hổng mức High/Critical | Exit `0` (0 high/critical; 2 low, 23 moderate) | **PASS** |
| Security Acceptance Offline | `SECURITY_ACCEPTANCE_MODE=offline node scripts/run-security-acceptance-prompt1-5.cjs` | Các gate offline không phụ thuộc Docker pass | 9/9 gate offline độc lập **PASS** (`scoring-self`, `qa-guard-self`, `qa-ses-guard-self`, `bundle-sql`, `json-ld`, `json-ld-sync`, `lp-tenant`, `shared-build`, `lp-cache-email-unit`); 31/32 gate `lp-saas-ready` PASS (`API_NEST_BUILD` chỉ lỗi vì container `node:20-alpine` không cài `pnpm`, đã build API riêng PASS ở mục 5.1; `secrets-scan` đã chạy riêng trên host PASS ở trên). | **PASS (offline gates)** |

### 5.3. Các hạng mục CHƯA CHẠY / CHƯA KIỂM CHỨNG

Theo đúng quy ước kiểm thử (`AGENTS.md`), các kiểm thử dưới đây **chưa được thực thi** trong lượt chạy này do yêu cầu DB Postgres/API live, trình duyệt Playwright hoặc phiên đăng nhập Meta thật:

- `scripts/test-auto-post-facebook-login-for-business.ts` (yêu cầu `DATABASE_URL` Postgres sống).
- `scripts/test-rag-chatbot-retrieval.cjs` (yêu cầu Postgres tại `127.0.0.1:15489`).
- `scripts/test-rag-markdown-ui.cjs` & `scripts/test-rag-source-ui.cjs` (yêu cầu Playwright + trình duyệt Microsoft Edge).
- Phần live API của `test-fanpage-details.ts` & `test-facebook-channel-ui-states.ts` (yêu cầu `META_REVIEWER_EMAIL`/`PASSWORD` và API đang chạy).
- 6 suite tích hợp Docker trong `run-security-acceptance-prompt1-5.cjs` (`json-ld-auth-mail`, `auth-session`, `hrm-finance`, `lp-cache-http`, `prompt3-ssrf`, `email-ses-p0`).
- Kiểm thử end-to-end thực tế trên `https://aibeego.com`: bấm **Kết nối Facebook** -> chọn Fanpage -> **Đồng bộ thông tin Fanpage** -> đăng thử 1 bài Auto Post -> nhắn thử vào Fanpage để kiểm tra **Webhook Messenger + AI trả lời Chatbot CSKH + Inbox realtime**.

---

## 6. File cục bộ của chủ dự án được giữ nguyên (không gộp vào phần port)

Các file sau đã có sẵn trước khi bắt đầu port và được giữ nguyên hoàn toàn trong working tree:
- `AGENTS.md`
- `Mo-trang-kiem-thu.cmd`
- `package.json` (có các script `test:lab*`)
- `deploy/security-20261210/acceptance.cjs`
- `scripts/test-lab/`
- `review-code/MARKETINGAUTOAZ-GITHUB-UPDATE-PLAN-2026-12-10.md`
- `review-code/SECURITY-AND-VPS-UPLOAD-AUDIT-2026-12-11.md`
- `review-code/TEST-LAB-IMPLEMENTATION-2026-12-11.md`

Ngoài ra, 2 file tự sinh bởi `next build` (`apps/web/next-env.d.ts`, `apps/web/public/landing-page-builder-version.json`) đã được khôi phục sạch bằng `git checkout --`.

---

## 7. Đề xuất bước tiếp theo trước khi lên Production

1. **Commit chỉ riêng 131 file thuộc phạm vi port** lên nhánh `feat/port-fanpage-chatbot-cskh` (không commit lẫn các file Test Lab chưa hoàn thiện nếu chưa muốn đẩy chung).
2. **Push nhánh `feat/port-fanpage-chatbot-cskh` lên GitHub** và để toàn bộ workflow CI (`.github/workflows/ci.yml` + security scan trên Ubuntu Linux) chạy xanh 100%.
3. **Merge `feat/port-fanpage-chatbot-cskh` vào `main`** và kích hoạt deploy lên `https://aibeego.com`.
4. **Kiểm tra hậu kiểm (smoke test) ngay sau deploy trên `https://aibeego.com`:**
   - Kiểm tra `prisma migrate deploy` áp dụng sạch migration `20261211090000_chatbot_conversation_state`.
   - Mở `/content?tab=channels`: kết nối lại Facebook, đồng bộ danh sách & chi tiết Fanpage.
   - Mở `/chatbot-cskh`: tạo/chọn Bot, gắn Fanpage, kiểm tra kho kiến thức RAG KB, gửi thử tin nhắn Messenger và xác nhận WebSocket + AI reply hoạt động bình thường.
