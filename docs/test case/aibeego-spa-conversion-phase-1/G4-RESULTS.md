# Gate G4 Results — Lead -> CRM, Home Spa, UAT & Release Gate

- **Trạng thái Gate G4:** `SANDBOX_VERIFIED_PENDING_HUMAN_UAT`
- **Website/VPS DB:** Không ghi đè hay đụng chạm (`websiteBaselineUnchanged: true`, `websiteWrites: false`).
- **Trạng thái `blockedRuns` tại Test Lab (`http://127.0.0.1:4386`):** `0` (`blockedRunsCount=0`).

## 1. Kết quả các bộ kiểm thử G4 trong Sandbox

| Nhóm kiểm thử | Suite ID | Run ID | Kết quả | Cleanup | Phạm vi đã xác minh |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Form Landing Page -> CRM (API/DB) | `spa-review-g4-lead-api` | `6af027625e24` | `7/7 PASS` | `PASS` | `SP1-G4-LEAD-ENV`, `SP1-LEAD01`, `SP1-LEAD02`, `SP1-LEAD03`, `SP1-LEAD04`, `SP1-LEAD05-API`, `SP1-LEAD06-API` |
| Form Landing Page -> CRM (UI) | `spa-review-g4-lead-ui` | `b7c9d23f0b24` | `3/3 PASS` | `PASS` | `SP1-LEAD04-UI`, `SP1-LEAD05-UI`, `SP1-LEAD06-UI` |
| Trang chủ Spa & Route Isolation | `spa-review-g4-home-ui` | `b456d319f513` | `3/3 PASS` | `PASS` | `SP1-HOME01`, `SP1-HOME02`, `SP1-HOME03` |
| Accessibility, Touch & UAT Prep/Sim | `spa-review-g4-uat-ui` | `498548c5c9c3` | `3/3 PASS` | `PASS` | `SP1-UAT02` (Full PASS), `SP1-UAT01-SANDBOX-PREP`, `SP1-UAT03-SIM-UI` |
| Release Rollout & Rollback Gate | `spa-review-g4-rel-api` | `9b37d09a0d3b` | `3/3 PASS` | `PASS` | `SP1-G4-REL-ENV`, `SP1-REL01`, `SP1-REL02` |
| Baseline Diff (Protected Files) | `spa-review-g0-baseline` | `44fb54a9c551` | `2/2 PASS` | `PASS` | So sánh với `bb2ab3ed58f5`: `appReviewDiffs: []` (`total0: 1641`, `total1: 1645`, `totalDiffs: 37`) |
| Hồi quy App Review OAuth/Pages (API) | `spa-review-oauth-api` | `cf6f46b3a912` | `7/7 PASS` | `PASS` | `SP1-FR03-01..03`, `SP1-FR04-01..03` |
| Hồi quy App Review Login -> Channels (UI) | `spa-review-login-ui` | `6099706fce4e` | `1/1 PASS` | `PASS` | `G0-REVIEW-LOGIN-UI` (`FR02-01` UI slice) |

## 2. Các lỗi thực tế đã phát hiện và sửa trong Gate G4

1. **Chặn cross-tenant trong cấu hình Form CRM & tạo Lead (`SP1-LEAD02`):**
   - Bổ sung `assertValidLeadFormCrmScope(organizationId, spec, db)` trong `apps/api/src/landing-pages/landing-pages.service.ts` và gọi khi `create`, `update`, `autosave`, `publish` để kiểm tra `LeadForm.crm` (`pipelineId`, `stageId`, `assignedToId`) thuộc đúng `organizationId` và nhân sự `isActive === true` (trả `HTTP 400 INVALID_LEAD_FORM_CRM`).
   - Cập nhật `apps/api/src/leads/leads.service.ts` (`create`) kiểm tra phạm vi `organizationId` và trạng thái active của `dtoPipelineId` / `dto.assignedToId`.
2. **Tự động chia Lead theo nhân viên đang hoạt động (`SP1-LEAD03`):**
   - Sửa `LeadAssignmentService.autoAssign` (`LeadAssignmentMode.EMPLOYEE`) trong `apps/api/src/crm/lead-assignment.service.ts` để lọc đúng `{ id: { in: rule.employeeIds }, organizationId, isActive: true }`.
3. **Hiển thị rõ trạng thái Draft Preview Form (`SP1-LEAD06-UI`):**
   - Cập nhật `apps/web/src/components/landing-pages/public-landing-page-client.tsx` hiển thị `'Đang xem thử — Preview: form không gửi lead thật (0 lead, 0 lịch hẹn được tạo).'` khi ở chế độ xem thử, bảo đảm `0` request `/lead`, `/events` hoặc tạo lịch hẹn.
4. **Chuẩn Keyboard & Touch 44px cho UAT Accessibility (`SP1-UAT02`):**
   - `apps/web/src/components/landing-pages/landing-page-simple-editor.tsx`: nâng các nút thao tác chính (`Lưu thay đổi`, `Hủy`, `Thử lại lưu`) lên `min-h-[44px]` cho màn hình mobile `320px/390px`.
   - `apps/web/src/components/landing-pages/landing-page-builder.tsx`: bổ sung `[data-lp-publish-dialog], [role="dialog"][data-state="open"]` vào ngoại lệ handler `Escape` toàn cục để không chặn đóng Radix Dialog.
   - `apps/web/src/components/landing-pages/landing-page-publish-dialog.tsx`: bổ sung `returnFocusRef` qua `onOpenAutoFocus` / `onCloseAutoFocus` để khôi phục đúng focus về nút Publish sau khi nhấn `Escape`.

## 3. Hạng mục chưa hoàn tất / chờ người thật (Trung thực theo `AGENTS.md`)

- **`SP1-UAT01` (`PENDING_HUMAN_UAT`):** Đã chuẩn bị xong môi trường kỹ thuật cho 5 tổ chức sandbox độc lập (`SP1-UAT01-SANDBOX-PREP`, run `498548c5c9c3`), nhưng **chưa đo với 5 người dùng thật** (mục tiêu `>= 4/5` người tự tạo mẫu Spa, đổi tên/giá/ảnh và lưu/reload thành công).
- **`SP1-UAT03` (`PENDING_HUMAN_UAT`):** Đã kiểm chứng kỹ thuật mô phỏng lỗi lưu `503` giữ dữ liệu và `Retry` thành công (`SP1-UAT03-SIM-UI`, run `498548c5c9c3`), nhưng **chưa có 5 phiên thao tác người dùng thật** để ghi nhận lỗi thao tác/thời gian khôi phục thực tế.
- **`SP1-FR01-03`, `SP1-FR05-03` (`NOT_RUN`):** Các case yêu cầu snapshot production hoặc gọi Meta Graph API trực tiếp vẫn giữ nguyên trạng thái chưa chạy.
- **`SP1-NAV01..06` (`DEFERRED_SCOPE`):** Giữ nguyên phạm vi hoãn của Giai đoạn 1.
- **Lưu ý môi trường local/VPS:** Như đã ghi nhận khi chạy container local trỏ về PostgreSQL `116.118.45.72:5433`, cột `organizations.lp_spa_experience_enabled` của Gate G1 chưa được migrate trên DB đó; cần chạy migration ở cửa sổ phát hành chính thức sau khi hoàn tất UAT người dùng thật.

## 4. Quy trình nghiệm thu 5 người dùng thật cho `SP1-UAT01` & `SP1-UAT03`

1. Cấp 5 tài khoản sandbox cô lập (5 chủ/quản lý Spa chưa xem tài liệu hướng dẫn code).
2. **`SP1-UAT01`:** Đo thời gian & kết quả hoàn thành luồng: đăng nhập -> Landing Page -> chọn 1 mẫu Spa -> đổi tên Spa, giá 1 dịch vụ (VND), 1 ảnh dịch vụ -> Lưu nháp -> Reload xác nhận giữ dữ liệu (`Pass >= 4/5`).
3. **`SP1-UAT03`:** Giả lập mất mạng/lỗi lưu tạm thời khi đang sửa -> quan sát xem người dùng có nhận ra cảnh báo giữ dữ liệu nhập, bấm `Thử lại lưu` thành công và không làm hỏng trang đã public hay không (`Pass >= 4/5`).
4. Ghi biên bản kết quả thực tế vào `SP1-UAT01` và `SP1-UAT03` trong `G0-CASE-RESULTS.json` và `G0-PROGRESS.json` trước khi chạy migration production và release gate thật.
