# Kết quả hoàn tất triển khai Sidebar Tạo nội dung AI (12 mục & Mockup)

- **Ngày hoàn tất:** 26/12/2026
- **Báo cáo thiết kế 12 mục:** [REPORT.md](./REPORT.md)
- **Hợp đồng triển khai & nghiệm thu:** [IMPLEMENTATION-PLAN.md](./IMPLEMENTATION-PLAN.md) · [ACCEPTANCE-PLAN.md](./ACCEPTANCE-PLAN.md)
- **Test Lab Sidebar AI:** `http://127.0.0.1:4401` (`blockedRunsCount: 0`)
- **Test Lab Bảo vệ Facebook App Review:** `http://127.0.0.1:4386` (`blockedRunsCount: 0`)
- **Bản local đã triển khai:** `http://localhost:8080` (dùng local `marketingspa-postgres`, không chạm VPS `116.118.45.72:5433`)

## 1. Tóm tắt 5 nhóm hạng mục đã hoàn thiện (giữ đúng phạm vi Landing Page AI)

1. **Footer cố định & lý do khóa rõ ràng (`P0-01`, `SB-01..03`):**
   - Tách riêng header ngắn, vùng cuộn `[data-panel-scroll]` và footer `[data-apply-footer]` luôn hiển thị ở đầu/giữa/cuối danh sách trên cả `1280 / 768 / 390 / 320px`.
   - Hiển thị lý do cụ thể ngay cạnh nút `Dùng nội dung này` khi chưa chọn nội dung, thông tin đầu vào thay đổi (`briefDirty`), đang xử lý (`busy`), có xung đột sửa đồng thời hoặc chưa duyệt thay thế toàn trang; bấm Cancel khi xác nhận không làm đổi selection/draft/public.
2. **Calendar giờ Việt Nam, ô tiền VNĐ & select chế độ đồng hồ (`P0-02`, `SB-04..07`):**
   - Tạo [landing-page-template-controls.ts](../../../../packages/shared/src/landing-page-template-controls.ts), [landing-page-template-schedule-input.tsx](../../../../apps/web/src/components/landing-pages/landing-page-template-schedule-input.tsx), [landing-page-template-value-input.tsx](../../../../apps/web/src/components/landing-pages/landing-page-template-value-input.tsx).
   - Chọn ngày kết thúc bằng lịch + giờ cố định theo `Asia/Ho_Chi_Minh` (không lệch 7 giờ dù trình duyệt ở `UTC` hay `Asia/Ho_Chi_Minh`); chặn chuỗi sai/câu văn ở `endsAt` ngay trước Apply để không lọt xuống nhánh sanitizer tự cộng `+3 ngày` trong `landing-page-lifecycle.ts`.
   - `clockMode` dùng `<select>` (`timer` / `offer`), giá VNĐ dùng `<input inputMode="numeric">`, giữ nguyên `priceControlled` chỉ đọc kèm nút dẫn về nguồn giá/lịch ở bước Thông tin.
3. **Focus trường nào cuộn & highlight đúng vị trí trên preview (`P0-03`, `SB-08..09`):**
   - Nhấp vào từng trường (`H1`, tiêu đề/mô tả từng hộp, CTA, nhãn Form) sẽ cuộn preview tới đúng anchor ổn định và viền cam nổi bật mà không giật cuộn hay làm mất caret khi gõ tiếp.
   - Trường SEO hiển thị thẻ xem trước kết quả tìm kiếm/chia sẻ (`[data-search-preview]`), không cuộn nhầm lên Header; phần tử đang ẩn không tự bật lại; trên mobile giữ nguyên tab đang nhập và chỉ chuyển sang preview khi bấm `Xem vị trí ↗`.
4. **Sidebar dạng Outline xổ xuống theo Section/hộp, giảm cảnh báo & thanh cuộn lồng nhau (`P1-01/02/05`, `SB-10..11`):**
   - Tạo [landing-page-template-sidebar.ts](../../../../apps/web/src/components/landing-pages/landing-page-template-sidebar.ts) và [landing-page-template-slot-group.tsx](../../../../apps/web/src/components/landing-pages/landing-page-template-slot-group.tsx): sắp đúng thứ tự Section thực tế trên trang (SEO ở cuối), mở một Section đang sửa, gom các hộp thành nhóm xổ xuống (`Hộp 1`, `Hộp 2`...), một vùng cuộn chính không có scrollbar lồng nhau trong khung cảnh báo.
   - Phân biệt rõ trạng thái `Đang ẩn` và `Đang khóa`; khối bảng giá rỗng hiển thị `Chưa có gói hiển thị` thay vì `0/0`; dòng tóm tắt `Nội dung giữ nguyên · N đã chỉnh · M khóa` rõ ràng ngay trên tiêu đề thu gọn.
5. **Nhãn dễ hiểu, ví dụ mờ riêng từng trường & Gợi ý AI tại chỗ (`P1-03/04`, `SB-12..15`):**
   - Nhãn thân thiện tiếng Việt và placeholder `Ví dụ: ...` riêng từng loại trường (chỉ hiện khi rỗng, không biến thành dữ liệu thật hay bằng chứng AI).
   - Tạo [landing-page-template-field-ai.tsx](../../../../apps/web/src/components/landing-pages/landing-page-template-field-ai.tsx): nút `✦ Gợi ý AI` / `Gợi ý nút` cho từng trường chữ hợp lệ, đi qua `validateTemplateContentProposals` (giữ chặt kiểm chứng dữ kiện/chống bịa cam kết/giá/số suất, không bật AI cho ô giá và ngày), chặn gọi lặp, hỗ trợ hủy và không ghi đè nội dung vừa sửa tay; chọn gợi ý chỉ cập nhật đề xuất trước khi bấm `Dùng nội dung này`.

## 2. Hai điểm bổ sung trong chặng hoàn thiện cuối

1. **`packages/shared/src/landing-page-template-controls.ts` (`331d63b91da5` → `30502a54b109`):** Bổ sung giá trị mặc định `offset = ''` và `Boolean(offset)` cho kết quả regex destructuring để thỏa `noUncheckedIndexedAccess` của TypeScript `5.9.3` (0 lỗi trên cả 9 file mục tiêu lẫn toàn bộ monorepo `next build`).
2. **`apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx` (`f3e0d722f32f` → `8d2f7d0abe76`):** Gắn `data-retained-content` lên `<details className="lp-template-ai-retained-details">` và hiển thị tóm tắt `Nội dung giữ nguyên · {retainedProtectedCount} đã chỉnh · {retainedLockedCount} khóa` ngay trên `<summary>`, giúp người dùng thấy ngay số vị trí giữ nguyên/khóa mà không cần mở hộp chi tiết và giữ nguyên 100% oracle kiểm thử `P001-U01`.

## 3. Bằng chứng kiểm thử tại Test Lab (tách riêng chức năng & cleanup)

### A. Test Lab Sidebar AI & Hồi quy P0/Evidence (`http://127.0.0.1:4401`)

| Bộ kiểm thử | Lượt chạy cuối | Chức năng | Cleanup | Phạm vi xác nhận |
|---|---|---|---|---|
| `lp-ai-sidebar-typecheck` | `30502a54b109` | **PASS (1/1)** | **PASS** | TypeScript `5.9.3` `noEmit` trên 9 file mục tiêu (`targetErrors: []`, `dependencyDiagnostics: 0`). |
| `lp-ai-sidebar-complete-ui` | `7a73f2649e02` | **PASS (17/17)** | **PASS** | Tổng hợp toàn bộ 17 case Chromium UI (`SB-01..03-C`, `SB-04-U`, `SB-06-U`, `SB-07-U`, `SB-08`, `SB-08-M`, `SB-09`, `SB-10..15`). |
| `lp-ai-evidence-logic` | `a7ba574e9ea0` | **PASS (7/7)** | **PASS** | Catalog fact ID, kiểm chứng dữ kiện & chặn bịa cam kết (`EVD-01..07`). |
| `lp-ai-p001-logic` | `57b08313b609` | **PASS (4/4)** | **PASS** | Phạm vi giữ phần chỉnh tay vs duyệt toàn trang, khóa/ẩn, apply atomic. |
| `lp-ai-p001-ui` | `8d2f7d0abe76` | **PASS (3/3)** | **PASS** | Chromium UI phạm vi áp dụng, Cancel/Accept, giữ Form CRM & trang public (`P001-U01..03`). |
| `lp-ai-p002-logic` | `1df0907972d6` | **PASS (5/5)** | **PASS** | Đối soát cảnh báo rà soát, đếm hộp thực tế áp dụng (`P002-L01..05`). |
| `lp-ai-p002-ui` | `93ab70ba7442` | **PASS (3/3)** | **PASS** | Chromium UI điều hướng cảnh báo, bỏ chọn từng ô, cảnh báo sau Apply & responsive (`P002-U01..03`). |
| `lp-ai-existing-api` | `3bcd5a9f14db` | **PASS (4/4)** | **PASS** | Hồi quy Manifest hộp, Outline riêng, Gợi ý AI brief & `template-services` (`LP-AI-UP01..04`). |
| `lp-ai-existing-ui` | `6ce8d05755b7` | **PASS (1/1)** | **PASS** | Hồi quy luồng tạo/sửa/duyệt Outline → sinh nội dung → Apply → responsive 320–1280 (`LP-AI-UP05`). |
| `lp-ai-p0-typecheck` | `5432f74790b9` | **PASS (1/1)** | **PASS** | TypeScript `noEmit` cho nhóm P0 shared/dialog. |

*(Các lượt chạy từng nhóm trước đó `e95d445b547f`, `a743d7983079`, `aa2fbf4efd32`, `fccc76988176`, `f8b96709071b`, `2db24e6e72b2` đều PASS + cleanup PASS; các lượt FAILED lịch sử `03b7e4e0a09a`, `296e792a5eff`, `c7a1e717b51f`, `331d63b91da5`, `f3e0d722f32f` được giữ nguyên để truy vết.)*

### B. Bảo vệ Facebook App Review & cô lập phạm vi (`SB-18`, `http://127.0.0.1:4386`)

- Đối chiếu hash toàn bộ source bảo vệ so với G0 `bb2ab3ed58f5` và baseline trước đợt sidebar `1cc6d86b48c8`: **chỉ đúng 12 file trong vùng Landing Page AI thay đổi**, `protectedAppReviewDiffsSinceG0: []` (0 thay đổi ở Auth, Sidebar dùng chung, Subscription, Facebook OAuth/callback/Pages, Policy hay Auto Post).
- `spa-review-g0-baseline`: `6ed2de78ef60` (trước deploy) & `af6f8dbab060` (sau deploy) — **2/2 PASS**, **cleanup PASS**.
- `spa-review-oauth-api`: `cf983380b94f` — **7/7 PASS**, **cleanup PASS**.
- `spa-review-login-ui`: `8cb58cc67c33` — **1/1 PASS**, **cleanup PASS**.

### C. Hạng mục ghi rõ trạng thái chưa chạy / ngoài phạm vi tự động hóa

- **UAT người dùng mới thực tế** (đo thời gian/tỷ lệ người thật tự thao tác): `NOT_RUN` (chưa lấy test Chromium tự động thay cho UAT con người).
- **618/688 mã TC thiết kế tổng thể của hệ thống:** không đánh dấu là đã chạy từ các suite hồi quy chọn lọc này.

## 4. Triển khai & kiểm chứng trên bản local (`http://localhost:8080`)

- Đã rebuild sạch toàn bộ `aibeego-api`, `aibeego-worker`, `aibeego-web` bằng `docker compose -f docker-compose.yml -f docker-compose.local-db.yml up -d --build api worker web`.
- Xác nhận `marketingspa-api` trỏ đúng DB local `postgres:5432/marketingspa`; `/api/v1/health` = `200`, `/api/v1/landing-pages/template-services` = `200`, `/landing-pages` = `200`, `/` = `200`.
- Xác nhận chunk production mới `/app/apps/web/.next/static/chunks/6355-17e6b197ef19e256.js` trong `marketingspa-web` chứa đầy đủ 5 nhóm đánh dấu giao diện mới (`data-apply-footer`, `data-template-schedule`, `data-template-field-ai`, `data-template-box`, `data-search-preview`).
