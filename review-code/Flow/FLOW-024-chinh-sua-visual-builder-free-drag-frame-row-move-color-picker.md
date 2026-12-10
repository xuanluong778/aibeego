# [FLOW-024] Chỉnh sửa Visual Builder: Free-Drag Frame, Row Move, Color Picker & LP Chatbot

> **Tầng nghiệp vụ**: TẦNG 5: LANDING PAGE BUILDER, PHỄU & XUẤT BẢN  
> **Mã định danh**: FLOW-024; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-023 (Đã có bản nháp `LandingPage`).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Người thiết kế / Marketer

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/landing-pages/builder/[id]`.
* **Frontend Components**: `landing-page-builder.tsx`, `landing-page-free-drag.tsx` (`resolveClippedPaintHost`), `landing-page-element-vertical-toolbar.tsx`, `landing-page-section-row-move.ts`, `landing-page-color-picker-popover.tsx`, `landing-page-fixed-header.tsx`, `landing-page-chatbot-inspector.tsx`, `landing-page-agency-portfolio-blocks.tsx`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.

- [Builder](../../apps/web/src/components/landing-pages/landing-page-builder.tsx), [thư viện section](../../apps/web/src/components/landing-pages/landing-page-section-library-v2.tsx), [element library](../../apps/web/src/components/landing-pages/landing-page-element-library-modal.tsx), [motion](../../apps/web/src/components/landing-pages/landing-page-motion-panel.tsx).

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Người dùng mở trình dựng `/landing-pages/builder/[id]` chỉnh sửa trực quan Desktop/Mobile.
2. **Kéo thả phần tử & Khung ảnh**: Thanh công cụ dọc (`landing-page-element-vertical-toolbar.tsx`) hỗ trợ kéo tự do (free-drag) hoặc kéo đổi hàng/cột với preview trượt theo con trỏ (`beginSectionRowMove`). Đặc biệt khi kéo ảnh/box nằm trong khung bo góc/clip (`.photo-frame`, `.work-media`, `[data-lp-image-frame]`), `resolveClippedPaintHost` tự động di chuyển cả khung chứa thay vì chỉ dịch ảnh bên trong.
3. **Bộ chọn màu đồng nhất**: Dùng `LandingPageColorPickerPopover` (2 tab **Màu đơn** / **Màu tán sắc Gradient**, bảng Chủ đề & Màu gần đây, thanh kéo Hue, Opacity, thanh kéo Đậm/Nhạt hoặc 2 điểm dừng Gradient, ô Hex 8 ký tự và Eyedropper) cho Box, Section, Button, Text, Icon.
4. **Header điều hướng & Chatbot LP**: Tùy chỉnh menu header cố định (`landing-page-fixed-header.tsx`) và bật cấu hình **Chatbot AI nhúng trực tiếp trên Landing Page** (`landing-page-chatbot-inspector.tsx`, chọn bot/avatar robot, lời chào, thu thập lead).
5. Hệ thống tự động lưu nháp (`POST /landing-pages/:id/autosave`) và hỗ trợ khôi phục draft nếu mất kết nối (`recover-draft`).

6. Dùng thư viện section/element để chèn nội dung vào đúng vị trí; chỉnh text, ảnh, box, icon, nút, form thu lead/CRM, countdown và menu qua inspector. Kiểm tra preview desktop/tablet/mobile và bố cục không chồng lấn sau thao tác.
7. Tùy chỉnh theme/global design, responsive, background, motion và thư viện nội dung có sẵn theo các panel được builder import. Các thao tác cục bộ sửa spec; lưu nháp/version/publish là các bước riêng.
8. Route `/lp-template-shot/[slug]` là trang render mẫu cho pipeline QA không liên kết trong menu; `/lp-agency-pilot` chỉ mở khi NODE_ENV development và LP_AGENCY_PILOT_QA=1. Không tính đây là chức năng tạo trang dành cho khách hàng.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Thao tác chỉnh sửa bố cục, màu sắc, ảnh, menu, form và cấu hình chatbot LP.
* **Đầu ra (Output)**: Spec JSON của `LandingPage` được cập nhật realtime và autosave an toàn.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Chống overlap ngoài khung (`landing-page-no-overlap`), khôi phục draft an toàn, upload media gắn với `plan-storage`.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-026 (Xuất bản trang)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/landing-pages/builder/[id]`, `/lp-agency-pilot`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `PATCH /api/v1/landing-pages/:id` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L285) |
| `POST /api/v1/landing-pages/:id/ai-suggest-field` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L306) |
| `POST /api/v1/landing-pages/:id/recover-draft` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L392) |
| `POST /api/v1/landing-pages/:id/autosave` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L402) |
| `POST /api/v1/landing-pages/:id/upload-image` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L412) |
| `POST /api/v1/landing-pages/:id/upload-background` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L423) |
| `GET /api/v1/landing-pages/:id/media` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L434) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-024](../Test-Design/flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [Mục lục Flow](./README.md) | [FLOW-025 →](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md)
