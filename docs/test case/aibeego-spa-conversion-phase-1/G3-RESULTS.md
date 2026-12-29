# Kết quả Gate G3 — Bộ mẫu Spa nâng cấp (`SP1-TPL01..06`) & Chế độ sửa đơn giản (`SP1-EDIT01..08`)

**Trạng thái G3:** `G3_VERIFIED_SANDBOX` (`PASS`, `cleanup: PASS`, `blockedRuns: []`).  
**Bảo toàn App Review:** `marketingautoaz.com` · `appId: 1045516051171576` · `appReviewCodeChanged: false` · `nonLpDiffs: []` · `runtimeEqual: true`.  
**Test Lab:** http://127.0.0.1:4386

## 1. Kết quả kiểm thử tuần tự (mỗi bộ đều đạt test PASS + cleanup PASS)

| Suite trên Test Lab | Run | Case / Hạng mục | Kết quả | Cleanup | Môi trường & phạm vi đã kiểm |
|---|---|---|---|---|---|
| `spa-review-g3-tpl-api` | `c03540e79fbe` | `SP1-G3-TPL-ENV`, `SP1-TPL01-API`, `SP1-TPL03`, `SP1-TPL06` | PASS (4/4) | PASS | NestJS `LandingPagesController/Service` + `LandingPageTemplatePackService` + PG16 `tmpfs` + Redis7: chuẩn hóa 3 flagship Spa (`spa-wellness-booking-first`, `spa-wellness-offer-conversion`, `spa-wellness-local-business`) kèm asset SVG nội bộ, `#lead-form`, disclaimer giá mẫu, `templateSlug`/`templateVersion`, và tăng `version` đơn điệu khi cập nhật/publish mẫu không làm thay đổi trang đã tạo trước đó. |
| `spa-review-g3-tpl-ui` | `d8138ffd6f15` | `SP1-TPL01-UI`, `SP1-TPL02`, `SP1-TPL04`, `SP1-TPL05`, `SP1-TPL03-UI` | PASS (5/5) | PASS | Chromium + TSX thật (`TemplatesPage`, `LandingPageRenderer`) ở `1440px` và `390px`: 3 mẫu flagship khác biệt rõ nội dung, 0 ảnh vỡ, preview form chỉ mô phỏng (`0` ghi DB), nút `"Thử lại"` khi lỗi API, trạng thái trống + `"Xem tất cả mẫu"`, và hủy/chống ghi đè khi chuyển preview liên tiếp (lượt `A` trễ 2s bị bỏ qua khi chọn `B`). |
| `spa-review-g3-edit-api` | `fbdfb5f549a2` | `SP1-G3-EDIT-ENV`, `SP1-EDIT01-02-API`, `SP1-EDIT03-API`, `SP1-EDIT06-07-API` | PASS (4/4) | PASS | NestJS + PG16 `tmpfs` + Redis7: chuẩn hóa/validate giá VNĐ (`0đ`, `399.000đ`/`599.000đ`, chặn `-1`/`abc`/`sale > original`), upload ảnh qua endpoint thật với stub `sharp`, phát hiện xung đột revision (`STALE_REVISION`), giữ `Row`/`CRM` khi bật `rowLayoutDisabled`, và chặn sửa từ user thiếu quyền `lead.write`. |
| `spa-review-g3-edit-ui` | `f3f10d67b3e0` | `SP1-EDIT01-02-UI`, `SP1-EDIT03-UI`, `SP1-EDIT04-UI`, `SP1-EDIT05-06-UI`, `SP1-EDIT07-08-UI`, `SP1-EDIT07-VIEWER-UI` | PASS (6/6) | PASS | Chromium + TSX thật (`LandingPageBuilder`, `LandingPageSimpleEditor`, `LandingPageImageField`, `LandingPageRenderer`): sửa giá VNĐ & giữ biên `0`, chặn `-1`/`abc`/`599001`, upload ảnh & giữ ảnh cũ khi lỗi `400`/`503`, Tiếng Việt IME & chặn XSS `<img src=x onerror=alert(1)>` (`0` alert / `0` node tiêm), autosave `503` giữ draft + Retry lưu thành công, Publish đợi autosave trễ 2s mới xuất bản đúng revision + cảnh báo `STALE`, tôn trọng `locked`/`rowLayoutDisabled`, chuyển mode `Đơn giản` ↔ `Nâng cao`/Hủy giữ đúng draft, và tài khoản chỉ xem bị khóa nút Lưu. |
| `spa-review-g0-baseline` | `358499761546` | `FR-G0-BASE01`, `FR-G0-BASE02` (`SP1-FR01-01/02`) | PASS (2/2) | PASS | Đối chiếu hash `protected-source.json` (`1644` file, tăng `3` file mới thuộc LP/shared) so với mốc `bb2ab3ed58f5` (`1641` file): `24` file thay đổi/thêm đều nằm trong Landing Page và re-export tại `packages/shared/src/index.ts` (`nonLpDiffs: []`), `appReviewCodeChanged: false`, `runtimeEqual: true`. |
| `spa-review-oauth-api` | `207abcb939b5` | `SP1-OAUTH-PAGES-ENV`, `SP1-FR03-01..03`, `SP1-FR04-01..03` | PASS (7/7) | PASS | Hồi quy OAuth/Pages API + PG16/Redis7 (`Graph` stub qua fetch intercept, `0` external call) xác nhận toàn bộ luồng Fanpage review giữ nguyên. |
| `spa-review-login-ui` | `f80ba7a06a67` | `G0-REVIEW-LOGIN-UI` (`SP1-FR02-01` UI) | PASS (1/1) | PASS | Hồi quy UI đăng nhập Reviewer-QA → Overview → `/content?tab=channels` không bị chặn bởi chế độ Spa, OTP hay thanh toán. |

## 2. Các lỗi thật được test UI bắt gặp và đã sửa triệt để trong G3

1. **Thông báo lỗi tải ảnh thiếu `role="alert"`:** Trong `landing-page-image-field.tsx`, thẻ hiển thị lỗi upload chưa gắn `role="alert"` nên hỗ trợ truy cập và kiểm thử không bắt được cảnh báo khi upload `400`/`503`. Đã bổ sung `role="alert" data-lp-image-error="1"`.
2. **Race condition trong mutex `persist()` khi Publish lúc autosave đang in-flight:** Trong `landing-page-builder.tsx`, khi autosave đang chờ mạng (`2s`) và người dùng bấm Publish (`wait: true`), waiter đặt `autosaveQueuedRef.current = true` vô điều kiện dù revision chưa đổi và `finally` đánh thức waiter trước khi chain flush tự chạy, gây vòng lặp `_flushDepth > 12` và báo `"Chưa lưu xong bản nháp"`. Đã sửa để waiter chỉ xếp hàng flush khi `revisionRef.current > startedRev`, và giữ waiters đến khi chuỗi self-flush hoàn tất.
3. **Chế độ Đơn giản gửi cả section đã khóa khi Lưu section khác:** Trong `landing-page-simple-editor.tsx`, `handleSave()` từng truyền toàn bộ `draft` (kể cả section `Hero` có `locked: true`) vào `applySimpleEditPatch`, làm chặn lưu thay đổi hợp lệ ở bảng giá `Pricing`. Đã sửa để `handleSave()` chỉ đưa các section/mục không bị khóa vào patch (vẫn giữ nguyên chặn trực tiếp ở `applySimpleEditPatch` cho API/caller ngoài).

## 3. Trạng thái tiến độ & giới hạn chưa chạy (`NOT_RUN`)

- **Đã xác nhận trong sandbox:**
  - `SP1CasesExecuted: 20` (`SP1CasesPassed: 20` — gồm `SP1-SAFE01..06`, `SP1-TPL01..06`, `SP1-EDIT01..08`; tất cả đều `PASS + cleanup: PASS`).
  - `functionalFacebookCasesExecuted: 16/18` (`SP1-FR01-01`, `SP1-FR01-02`, `SP1-FR02-01..03`, `SP1-FR03-01..03`, `SP1-FR04-01..03`, `SP1-FR05-01..02`, `SP1-FR06-01..03`).
- **Vẫn giữ trạng thái `NOT_RUN` (chưa thực thi):**
  - `SP1-FR01-03` (snapshot runtime/env production thực tế — chưa đụng VPS/production).
  - `SP1-FR05-03` (kiểm tra App Review / Meta OAuth live với Graph thật).
  - Toàn bộ các case **Gate G4** trong `G0-CASE-RESULTS.json`: `SP1-LEAD01..06`, `SP1-HOME01..03`, `SP1-UAT01..03`, `SP1-REL01..02`.
- **Ngoài phạm vi chuyển đổi Phase 1 (`DEFERRED_SCOPE`):** `SP1-NAV01..06`.

> [!NOTE]
> Toàn bộ kiểm thử G3 chạy hoàn toàn trong sandbox Docker/Chromium cô lập; không có thay đổi nào ngoài phạm vi Landing Page (`nonLpDiffs: []`) và không đụng tới container hay dữ liệu của website local/production.

## 4. Bước tiếp theo (chờ xác nhận của chủ dự án)

Gate G3 đã hoàn tất (`G3_VERIFIED_SANDBOX`, `blockedRuns: []`). Bước tiếp theo là **Gate G4**:
1. Luồng khách để lại thông tin trên Landing Page → CRM (`SP1-LEAD01..06`).
2. Chỉ số màn hình Home theo dữ liệu Spa (`SP1-HOME01..03`).
3. Nghiệm thu UAT và cổng phát hành cuối (`SP1-UAT01..03`, `SP1-REL01..02`).

Bạn xác nhận để tôi tiếp tục triển khai và kiểm thử **Gate G4**?
