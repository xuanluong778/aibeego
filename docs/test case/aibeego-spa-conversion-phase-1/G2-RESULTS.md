# Kết quả Gate G2 — Kiểm chứng Rollout & Bảo toàn sau Opt-in trong Sandbox

**Trạng thái G2:** `ROLLOUT_VERIFIED_SANDBOX` (`PASS`, `cleanup: PASS`, `blockedRuns: []`).  
**Bảo toàn App Review:** `marketingautoaz.com` · `appId: 1045516051171576` · `appReviewCodeChanged: false` · `nonLpDiffs: []` · `runtimeEqual: true`.  
**Test Lab:** http://127.0.0.1:4386

## 1. Kết quả kiểm thử tuần tự (mỗi bước đều đạt test PASS + cleanup PASS)

| Suite trên Test Lab | Run | Case / Hạng mục | Kết quả | Cleanup | Môi trường & phạm vi |
|---|---|---|---|---|---|
| `spa-review-g2-safe03-04` | `abfbdee7bf6e` | `SP1-G2-SAFE03-04-ENV`, `SP1-SAFE03`, `SP1-SAFE04` | PASS (3/3) | PASS | NestJS `LandingPagesController/Service/Guards` + PG16 `tmpfs` + Redis7: bật Spa qua `PATCH /landing-pages/spa-experience` ở Org A giữ 100% `D1`/`P1`/Grid12/CTA/CRM/Form receipt `LP-A-OLD`; Org B giữ `lpSpaExperienceEnabled=false`, HTML/CSS/custom domain/Form lead riêng. |
| `spa-review-g2-safe06` | `3be816db1aa4` | `SP1-SAFE06` | PASS (1/1) | PASS | Chromium + TSX thật (`AppLayout`, `useLpSpaExperience`, `Templates`, `Create`) với `AbortController`: phản hồi Org A trễ 2s trên Templates/Create bị hủy/bỏ qua khi chuyển sang Org B; tạo trang sau race chỉ ghi vào Org B, không rò template/CRM A. |
| `spa-review-g2-fr06-api` | `f21e6d3df9c0` | `SP1-G2-FR06-ENV`, `SP1-FR06-01`, `SP1-FR06-02`, `SP1-FR06-03` | PASS (4/4) | PASS | NestJS `LandingPagesController` + `AuthController` + `AutoPostController/AutoPostFacebookService` + PG16 `tmpfs` + Redis7 (`0` external call): Reviewer-QA (`ORG_B`) giữ `lpSpaExperienceEnabled=false` và kết nối `P1`/`P2` không đổi khi Spa-QA (`ORG_A`) bật Spa, tạo/publish/nhận lead, rồi rollback tắt Spa (trang & lead Spa-QA vẫn còn nguyên). |
| `spa-review-g2-fr06-ui` | `c43e27b2f01a` | `SP1-FR06-01-UI`, `SP1-FR06-02-UI`, `SP1-FR06-03-UI` | PASS (3/3) | PASS | Chromium + TSX thật (`ContentPage`, `LandingPagesOverview`, `LandingPagesCreate`): đổi giữa Spa-QA và Reviewer-QA, tạo LP từ mẫu Spa ở Spa-QA, và tắt opt-in Spa vẫn giữ nguyên trang đã tạo và giữ nguyên tab + Fanpage `P1`/`P2` trên `/content?tab=channels`. |
| `spa-review-g0-baseline` | `012f80ae77f4` | `FR-G0-BASE01`, `FR-G0-BASE02` (`SP1-FR01-01/02`) | PASS (2/2) | PASS | Đối chiếu hash `protected-source.json` (`1642` file) & `runtime-baseline.json` so với `bb2ab3ed58f5`: chỉ `10` file Landing Page/opt-in thay đổi (`nonLpDiffs: []`), `appReviewCodeChanged: false`, `runtimeEqual: true`. |
| `spa-review-oauth-api` | `cfb306ee82a3` | `SP1-OAUTH-PAGES-ENV`, `SP1-FR03-01..03`, `SP1-FR04-01..03` | PASS (7/7) | PASS | Hồi quy OAuth/Pages API + PG16/Redis7 (`Graph` stub qua fetch intercept, `0` external call) xác nhận toàn bộ luồng Fanpage review giữ nguyên. |
| `spa-review-login-ui` | `d70a62c232f1` | `G0-REVIEW-LOGIN-UI` (`SP1-FR02-01` UI) | PASS (1/1) | PASS | Hồi quy UI đăng nhập Reviewer-QA → Overview → `/content?tab=channels` không bị chặn bởi Spa opt-in hay OTP/payment. |

*Ghi chú lịch sử chạy test trong G2:* Ba lượt chạy adapter trước đó (`7af73686a9e8`, `b1ccb57c0cde` do thiếu seed User/Role hoặc so sánh tên trang cứng trong script test; `3749a6a02d55` do `addInitScript` ghi đè `localStorage` khi `page.goto`) đều có `cleanup: PASS` trước khi sửa harness và chạy lại đạt `PASS` toàn phần.

## 2. Trạng thái bảo toàn & giới hạn chưa chạy (`NOT_RUN`)

- **Đã xác nhận trong sandbox:**
  - `SP1CasesExecuted: 6` (`SP1-SAFE01..06` PASS + cleanup PASS).
  - `functionalFacebookCasesExecuted: 16/18` (`SP1-FR01-01`, `SP1-FR01-02`, `SP1-FR02-01..03`, `SP1-FR03-01..03`, `SP1-FR04-01..03`, `SP1-FR05-01..02`, `SP1-FR06-01..03`).
- **Vẫn giữ trạng thái `NOT_RUN` (chưa thực thi):**
  - `SP1-FR01-03` (snapshot runtime/env production thực tế — chưa đụng VPS/production).
  - `SP1-FR05-03` (kiểm tra App Review / Meta OAuth live với Graph thật).
  - Toàn bộ case G3–G4 trong `G0-CASE-RESULTS.json`: `SP1-TPL01..06`, `SP1-EDIT01..08`, `SP1-LEAD01..06`, `SP1-HOME01..03`, `SP1-UAT01..03`, `SP1-REL01..02`.
- **Ngoài phạm vi chuyển đổi Phase 1 (`DEFERRED_SCOPE`):** `SP1-NAV01..06`.

> [!NOTE]
> `ROLLOUT_VERIFIED_SANDBOX` xác nhận cơ chế `lpSpaExperienceEnabled` an toàn trong sandbox cô lập và không động vào mã/cấu hình Facebook App Review của `marketingautoaz.com`. Không có container/DB của website local hay production nào bị chỉnh sửa.

## 3. Bước tiếp theo (chờ xác nhận của chủ dự án)

Gate G2 đã hoàn tất. Cần bạn xác nhận trước khi chuyển sang **G3 — Nâng cấp thư viện mẫu Landing Page Spa (`SP1-TPL01..06`) và chế độ sửa nội dung đơn giản cho người không rành kỹ thuật (`SP1-EDIT01..08`)**, tiếp tục giữ nguyên phần Facebook App Review, OAuth, đăng nhập và menu dùng chung.
