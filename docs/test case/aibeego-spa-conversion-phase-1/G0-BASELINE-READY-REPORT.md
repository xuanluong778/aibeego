# Báo cáo hoàn tất Gate G0 (G0.4 + G0.5 · `BASELINE_READY`)

**Trạng thái G0:** `BASELINE_READY` (chỉ xác nhận sẵn sàng baseline trước triển khai Spa ở G1; chưa triển khai cờ Spa và chưa nghiệm thu toàn bộ `SP1`/`FR`).  
**Mục tiêu Facebook App Review được giữ nguyên:** `marketingautoaz.com` · `appId: 1045516051171576` · `appReviewCodeChanged: false`.  
**Test Lab:** http://127.0.0.1:4386 · `blockedRuns: []`.

## 1. Tổng hợp kết quả G0.4 (`G0_REVIEW_BASELINE` — 11 case sandbox)

| Nhóm case | Suite trên Test Lab | Run cuối | Kết quả chức năng | Cleanup | Phạm vi & điều kiện cô lập |
|---|---|---|---|---|---|
| `SP1-FR02-01` | `spa-review-auth-api` · `spa-review-login-ui` | `e637cbb1332d` · `4ca902d730b1` | PASS (2/2 · 1/1) | PASS | Auth/Session/JWT/Tenant/Permissions thật + PG16/Redis7 tmpfs + UI Login/AppShell/Channels |
| `SP1-FR02-02` | `spa-review-menu-ui` | `4f22fc5bec38` | PASS (1/1) | PASS | Chromium 1440/768 × VI/EN; menu/tab `/content?tab=channels`, reload & history |
| `SP1-FR02-03` | `spa-review-mobile-ui` | `23ab860bcea7` | PASS (1/1) | PASS | Chromium 390/320 touch & Tab/Shift+Tab/Enter/Escape + `390VI → 1440EN → 390VI` |
| `SP1-FR03-01..03`, `SP1-FR04-01..03` (Backend) | `spa-review-oauth-api` | `509d96bbf073` | PASS (7/7: 1 Env + 6 FR) | PASS | `AutoPostController` / `AutoPostFacebookService` / `AutoPostMetaService` / Guards + PG16/Redis7; Graph stub qua fetch intercept, 0 external call |
| `SP1-FR03-02..03`, `SP1-FR04-01..03` (UI) | `spa-review-oauth-ui` | `b8fa205ddd8d` | PASS (5/5 UI) | PASS | `AutoPostChannelsPanelReviewer` trong Chromium: `oauth_connected`, `access_denied`/500 giữ Page cũ, P1/P2 vs `[]`, chọn P1 reload, ngắt riêng P1 |
| `SP1-FR05-01`, `SP1-FR05-02` (UI) | `spa-review-policy-ui` | `82cd45e6b96d` | PASS (2/2) | PASS | `/facebook-integration`, `/privacy`, `/terms`, `/facebook/data-deletion` (1440/390/320 không login) + `/facebook/data-deletion/status/QA-code` (PENDING/COMPLETED) |
| `SP1-FR05-02` (Backend) | `spa-review-data-deletion-api` | `64335596f773` | PASS (2/2: 1 Env + 1 FR) | PASS | `AutoPostController` / `AutoPostMetaComplianceService` + `signed_request` + PG16/Redis7; cô lập Org A, giữ nguyên Org C |

## 2. Xác nhận G0.5 (`BASELINE_READY`)

- Chạy lại baseline `spa-review-g0-baseline`: run `53ed1bbc3b61` → **PASS (2/2), Cleanup: PASS**.
- Đối chiếu `1.641` file trong `protected-source.json` giữa baseline ban đầu (`bb2ab3ed58f5`) và hiện tại (`53ed1bbc3b61`): không có file bị xóa, `runtime-baseline.json` trùng khớp hoàn toàn (`runtimeEqual: true`), không chạm container hay DB website.
- Chỉ có 2 file Landing Page thuộc bản vá CTA từ G0.3 (`apps/web/src/components/landing-pages/landing-page-canvas-ux.tsx`, `apps/web/src/components/landing-pages/landing-page-section-elements.tsx`) thay đổi; toàn bộ mã App Review, OAuth, Auth, Sidebar/Navigation, Meta config giữ nguyên.

## 3. Các phần giữ `NOT_RUN` / `DEFERRED_SCOPE` (chưa tính PASS)

- `SP1-FR05-03` (live Meta App Review trên production): `NOT_RUN`.
- `SP1-FR01-01`, `SP1-FR01-02`, `SP1-FR01-03` (kiểm tra trước/sau rollout & cấu hình production): `NOT_RUN`.
- `SP1-SAFE03`, `SP1-SAFE04`, `SP1-SAFE06`, `SP1-FR06-01..03` (chờ G1/G2): `NOT_RUN`.
- `SP1-TPL01..06`, `SP1-EDIT01..08`, `SP1-LEAD01..06`, `SP1-HOME01..03`, `SP1-UAT01..03`, `SP1-REL01..02` (G3–G4): `NOT_RUN`.
- `SP1-NAV01..06`: `DEFERRED_SCOPE`.

## 4. Điểm dừng tuần tự — bước tiếp theo

Theo kế hoạch revision 2 (`G0-EXECUTION-PLAN.md`), toàn bộ G0 (`G0.1`–`G0.5`) đã hoàn tất PASS và cleanup PASS. Bước tiếp theo là **G1**: triển khai cơ chế bật trải nghiệm Spa giới hạn theo tổ chức cho riêng Landing Page, giữ nguyên App Review / `marketingautoaz.com` / menu dùng chung.
