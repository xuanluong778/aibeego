# Kết quả Gate G1 — Cơ chế bật trải nghiệm Spa theo tổ chức (riêng Landing Page)

**Trạng thái G1:** `PASS` (`cleanup: PASS`, `blockedRuns: []`, chưa chạy G2 `SP1-SAFE03/04/06` và `SP1-FR06-01..03`).  
**Bảo toàn App Review:** `marketingautoaz.com` · `appId: 1045516051171576` · `appReviewCodeChanged: false` · `runtimeEqual: true`.  
**Test Lab:** http://127.0.0.1:4386

## 1. Whitelist thay đổi đã triển khai (chỉ Schema + Landing Pages)

- Schema: `packages/database/prisma/schema.prisma` thêm cột `Organization.lpSpaExperienceEnabled Boolean @default(false)` (`lp_spa_experience_enabled`).
- Backend API (`/api/v1/landing-pages/*`):
  - `apps/api/src/landing-pages/dto/landing-pages.dto.ts`: `SetLandingPageSpaExperienceDto` bảo toàn raw boolean (không bị `enableImplicitConversion` ép chuỗi `'yes'`/`'false'` thành `true`).
  - `apps/api/src/landing-pages/landing-pages.service.ts`: `getSpaExperience`, `setSpaExperience` (yêu cầu `typeof enabled === 'boolean'`, chỉ cập nhật `Organization.lpSpaExperienceEnabled`, không suy đoán từ `Organization.name` hay `BusinessProfile.industry`), và trả thêm `spaExperienceEnabled` trong `overview`.
  - `apps/api/src/landing-pages/landing-pages.controller.ts`: `GET /landing-pages/spa-experience` (`@RequirePermissions('lead.read')`) và `PATCH /landing-pages/spa-experience` (`@RequirePermissions('settings.manage')`).
- Frontend UI (`apps/web/src`, chỉ trong phạm vi Landing Pages):
  - `apps/web/src/components/landing-pages/use-lp-spa-experience.ts`: hook đọc/cập nhật theo `organizationId` dùng `AbortController`, reset ngay khi đổi org và bỏ qua response trễ của org cũ.
  - `apps/web/src/app/(app)/landing-pages/page.tsx`: panel `Trải nghiệm Spa (riêng Landing Page)` (nút bật/tắt chỉ hiển thị khi có quyền quản trị/cài đặt).
  - `apps/web/src/app/(app)/landing-pages/create/page.tsx` & `landing-page-template-picker.tsx`: mặc định `template` + nhóm `spa` chỉ khi org đã opt-in và chưa có thiết lập/chọn tay khác; vẫn cho đổi sang AI hoặc `Tất cả mẫu`; hủy request khi đổi org.
  - `apps/web/src/app/(app)/landing-pages/templates/page.tsx`: đồng bộ `categoryInitOrg` trước khi tải danh sách mẫu để mở nhóm `spa` khi opt-in mà không bắn request thừa, giữ quyền bấm `Tất cả`.

## 2. Kết quả chạy kiểm thử trong sandbox

| Suite trên Test Lab | Run | Kết quả chức năng | Cleanup | Phạm vi đã kiểm |
|---|---|---|---|---|
| `spa-review-g1-optin-api` | `9a193ee072be` | PASS (4/4: Env + 3 G1 API) | PASS | Default OFF kể cả `name`/`industry='spa'`; `403` với `None`/`Viewer`/`Editor` thiếu `settings.manage`/cross-tenant; `400` với `{ enabled: 'yes' }`; bật/tắt chỉ đổi Org A, giữ nguyên `LP-A-OLD`, `LP-B-HTML`, lead, FB connection |
| `spa-review-g1-optin-ui` | `f4172c8f8fe2` | PASS (3/3 Chromium UI) | PASS | Org chưa opt-in giữ AI & `Tất cả`; bật opt-in đổi Create→Template(`spa`) & Templates→`spa`, user đổi tay không bị ghi đè, tắt lại về mặc định; `/content?tab=channels` của Reviewer-QA giữ nguyên |
| `spa-review-g0-baseline` | `46eef42e5a38` | PASS (2/2) | PASS | Đối chiếu hash `protected-source.json` & `runtime-baseline.json` vs `bb2ab3ed58f5`: không sửa file App Review/Auth/Sidebar/Meta/`.env`; containers website không đổi |

> [!NOTE]
> `packages/database/prisma/schema.prisma` đã thêm cột `lp_spa_experience_enabled`. Các môi trường PG16 sandbox đã push tự động; DB website local/production chưa bị chạm trong lượt G1 và cần migrate/generate trước khi deploy code mới lên runtime thật.

## 3. Bước tiếp theo (chờ chạy ở G2)

G2 sẽ thực thi tuần tự **`SP1-SAFE03` → `SP1-SAFE04` → `SP1-SAFE06` → `SP1-FR06-01..03` → đối chiếu `SP1-FR01-01/02` & hồi quy review liên quan** bằng cơ chế `spa-experience` thật trong sandbox.
