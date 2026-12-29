# Contract kiểm thử nâng cấp "Tạo nội dung cho mẫu bằng AI" (Production App)

- **Phạm vi whitelist:** `packages/shared/src/landing-page-template-*.ts`, `packages/shared/src/landing-page-ai-brief-suggest.ts`, `apps/api/src/landing-pages/*`, `apps/web/src/components/landing-pages/landing-page-template-content*`.
- **Vùng bảo vệ tuyệt đối không sửa:** Facebook App Review (`marketingautoaz.com`), auth, shared sidebar, subscription, OAuth/callback, kết nối Page, policies, và DB VPS `116.118.45.72:5433`.
- **Quy ước kiểm thử (`AGENTS.md`):** Chạy qua Test Lab (`http://127.0.0.1:4386`), ghi rõ input / expected / actual / PASS-FAILED và tách riêng bằng chứng cleanup + baseline diff.

## Bộ Test Case cố định trước khi sửa code

1. **`LP-AI-UP01` (Manifest hộp & Fingerprint cấu trúc — Shared):**
   - Input: mẫu Spa có các Section 2, 3, 4 hộp (`Benefits`, `Process`, `FAQ`, `Pricing`), trong đó có 1 hộp bị khóa (`elementLocked`) và 1 hộp bị ẩn (`elementHidden`), kèm icon/ảnh trang trí.
   - Expected: `buildTemplateContentManifest(spec)` đếm đúng `totalBoxes`, `writableBoxes`, `lockedBoxes`, `hiddenBoxes` theo từng Section và toàn trang; không tính icon trang trí thành hộp chữ; thêm/xóa/ẩn/khóa 1 hộp làm đổi `structureFingerprint`.
2. **`LP-AI-UP02` (Outline gắn ID hộp & Validation — Shared):**
   - Input: Sương Spa + Điêu khắc chân mày (3 hộp hợp lệ) + các trường hợp `outlineDirection`: hợp lệ (3 dòng), thiếu ý (2 dòng -> tự bổ sung đủ 3), thừa ý (4 dòng cho 3 hộp), trùng ý, rỗng khi duyệt.
   - Expected: Outline có 1 tiêu đề Section theo dịch vụ/thương hiệu và đúng 3 `boxes` mang đúng `boxId`/`titleSlotId`/`descriptionSlotId`; thừa ý báo lỗi rõ (`tối đa 3 ý`), trùng ý báo lỗi rõ (`trùng nhau`), rỗng báo lỗi rõ (`chưa có ý chính`); không bịa giá/review/công nghệ/chứng chỉ/cam kết ("không đau 100%", "đẹp vĩnh viễn").
3. **`LP-AI-UP03` (Tạo nội dung theo Outline đã duyệt, đủ hộp & chống mất dữ liệu — Shared + AI Service):**
   - Input: `approvedOutline` đã chỉnh tiêu đề phần và ý hộp 1–3; test cả nhánh AI hợp lệ (mock provider), nhánh AI bỏ sót slot (repair / fallback có đánh dấu), nhánh khóa 1 hộp trong 3 hộp (`2 hộp đã tạo, 1 hộp giữ nguyên`), và mục tiêu `booking` (`Gửi nhu cầu đặt lịch`, không xác nhận lịch hẹn).
   - Expected: Đề xuất khớp đúng ID hộp & ý đã duyệt, `boxCoverage` báo chính xác `filledBoxes / writableBoxes` và `lockedBoxes`; thay đổi mẫu từ 3 sang 4 hộp sau khi tạo bị phát hiện qua `structureFingerprint` và chặn áp dụng sai phiên bản.
4. **`LP-AI-UP04` (Gợi ý AI cho `description` & `targetCustomer` + Dịch vụ theo tenant — Shared + API Service):**
   - Input: `POST /landing-pages/ai-suggest-brief` với `field: 'description'` và `field: 'targetCustomer'` cho dịch vụ Spa + `GET /landing-pages/template-services` trên 2 tổ chức khác nhau (`ORG-A` active/inactive services, `ORG-B` services).
   - Expected: `description` và `targetCustomer` đều trả đúng 3 lựa chọn khác nhau, không bịa số/giá/cam kết; `template-services` chỉ trả dịch vụ `isActive: true` thuộc đúng `organizationId` của người gọi (0 rò rỉ dữ liệu chéo tenant); `POST /landing-pages/:id/ai-template-content/outline` chỉ trả dàn ý, không ghi nháp hay xuất bản.
5. **`LP-AI-UP05` (Giao diện Split-pane Mockup & E2E tương tác trong Chromium):**
   - Input: Render thật `LandingPageTemplateContentDialog` với mẫu Spa 3 hộp (và đổi sang 2/4 hộp), mock API `/landing-pages/business-profile`, `/landing-pages/template-services`, `/landing-pages/ai-suggest-brief`, `/landing-pages/:id/ai-template-content/outline`, `/landing-pages/:id/ai-template-content`.
   - Expected:
     - Màu xanh đậm/cam đúng mockup (`#062d24` / `#0a3d30` / `#ff7b1a`), không tràn ngang ở 1280/768/390/320.
     - Tự điền thương hiệu từ hồ sơ Spa (`✓ Từ hồ sơ Spa`), chọn được dịch vụ từ dropdown, bấm `Gợi ý AI` cho Mô tả & Khách hàng mục tiêu và chọn được phương án.
     - Khu vực **Dàn ý nội dung (Outline)** hiển thị sẵn: tạo Outline riêng, sửa ý, bấm `Dùng Outline này`, chặn ý thừa/trùng/trống, hủy tạo giữ nguyên đầu vào, đổi dịch vụ làm Outline cũ hết hiệu lực.
     - Bấm `Tạo đề xuất mẫu` / `Tạo nội dung theo Outline` -> xem trước Desktop/Mobile -> sửa chữ cập nhật preview -> `Viết lại phần này` -> `Dùng nội dung này` áp dụng vào bản nháp (không tự publish, `onApply` nhận đủ `selected` không conflict).
6. **`LP-AI-UP06` (Hồi quy & Bảo vệ Facebook App Review):**
   - Chạy hồi quy `test-landing-page-ai-brief-suggest.ts`, `test-landing-page-template-content-v2.ts`, `spa-review-g0-baseline` (`appReviewDiffs: []`), `spa-review-oauth-api`, `spa-review-login-ui`.
