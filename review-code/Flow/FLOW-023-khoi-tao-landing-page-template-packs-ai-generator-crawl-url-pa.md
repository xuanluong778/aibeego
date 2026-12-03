# [FLOW-023] Khởi tạo Landing Page: Template Packs, AI Generator, Crawl URL & Page Doctor

> **Tầng nghiệp vụ**: TẦNG 5: LANDING PAGE BUILDER, PHỄU & XUẤT BẢN  
> **Mã định danh**: FLOW-023; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-007 (`BusinessProfile`), FLOW-010 (Gói cước), FLOW-011 (Credit AI nếu dùng AI).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Marketer / Admin / AI Generator

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/landing-pages/create`, `/landing-pages/templates`, `/landing-pages/manage-templates`, `/landing-pages/pages`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `LandingPageTemplate`, `LandingPageTemplateVersion`, `LandingPage`, `LandingPageVersion`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Người dùng chọn tạo trang từ: (1) Kho mẫu `LandingPageTemplate` (hỗ trợ xuất/nhập gói mẫu `packs` & `packs/bulk`), (2) AI tạo tự động từ brief (`POST /landing-pages/generate`), hoặc (3) Cào nội dung tham khảo từ URL (`crawl-url` an toàn SSRF).
2. Áp dụng nhanh thông tin thương hiệu từ `BusinessProfile` (`apply-business-profile`) hoặc nhờ AI sinh nội dung từng block (`ai-template-content`, `ai-suggest-field`) kèm kiểm duyệt ảnh (`validate-images`, `import-url-image`).
3. Chạy công cụ khám bệnh trang **Page Doctor** (`POST /landing-pages/:id/page-doctor`) để chấm điểm UX/chuyển đổi/nội dung và bấm áp dụng đề xuất (`page-doctor/apply`).
4. Quản lý lịch sử phiên bản (`versions`, `versions/:version/restore`), nhân bản (`duplicate`) và lưu trữ (`archive`).

5. Quản trị template pack gồm xuất từng pack/xuất tất cả, import/bulk import, publish template và restore version template; phân biệt lịch sử template với lịch sử trang được tạo từ template. Xóa/nhân bản/lưu trữ trang chỉ thao tác đúng phạm vi và trạng thái cho phép.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Brief chiến dịch, Template ID/Pack, hoặc URL nguồn.
* **Đầu ra (Output)**: Bản nháp `LandingPage` với cấu trúc blocks & nội dung hoàn chỉnh.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Kiểm soát quota số trang theo `Subscription`, SSRF check khi crawl URL/import ảnh ngoài.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-024 (Chỉnh sửa trực quan Canvas)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/landing-pages/create`, `/landing-pages/manage-templates`, `/landing-pages`, `/landing-pages/pages`, `/landing-pages/templates`, `/lp-template-shot/[slug]`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/landing-pages/public/template-html/:templateId` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L46) |
| `GET /api/v1/landing-pages/public/template-assets/:templateId/:file` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L56) |
| `POST /api/v1/landing-pages/generate` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L113) |
| `POST /api/v1/landing-pages/ai-suggest-brief` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L120) |
| `POST /api/v1/landing-pages/:id/ai-template-content` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L127) |
| `POST /api/v1/landing-pages/:id/ai-template-content/validate-images` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L133) |
| `POST /api/v1/landing-pages/:id/ai-template-content/read-url` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L139) |
| `POST /api/v1/landing-pages/:id/ai-template-content/import-url-image` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L145) |
| `POST /api/v1/landing-pages/crawl-url` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L151) |
| `GET /api/v1/landing-pages/templates` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L157) |
| `POST /api/v1/landing-pages/templates/packs` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L166) |
| `POST /api/v1/landing-pages/templates/packs/bulk` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L174) |
| `GET /api/v1/landing-pages/templates/packs/export-all` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L185) |
| `GET /api/v1/landing-pages/templates/:idOrSlug/pack` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L197) |
| `POST /api/v1/landing-pages/templates/:idOrSlug/pack` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L212) |
| `GET /api/v1/landing-pages/templates/:idOrSlug/versions` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L231) |
| `POST /api/v1/landing-pages/templates/:idOrSlug/versions/:version/restore` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L238) |
| `GET /api/v1/landing-pages/templates/:idOrSlug` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L251) |
| `GET /api/v1/landing-pages` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L257) |
| `POST /api/v1/landing-pages` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L263) |
| `GET /api/v1/landing-pages/:id` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L269) |
| `POST /api/v1/landing-pages/:id/apply-business-profile` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L285) |
| `POST /api/v1/landing-pages/:id/page-doctor` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L307) |
| `POST /api/v1/landing-pages/:id/page-doctor/apply` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L313) |
| `GET /api/v1/landing-pages/:id/versions` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L323) |
| `GET /api/v1/landing-pages/:id/versions/:version` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L329) |
| `POST /api/v1/landing-pages/:id/versions/:version/restore` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L343) |
| `POST /api/v1/landing-pages/:id/duplicate` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L475) |
| `POST /api/v1/landing-pages/:id/archive` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L481) |
| `POST /api/v1/landing-pages/bulk-delete` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L487) |
| `DELETE /api/v1/landing-pages/:id` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L493) |
| `POST /api/v1/landing-pages/:id/delete` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L499) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-022](./FLOW-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md) | [Mục lục Flow](./README.md) | [FLOW-024 →](./FLOW-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md)
