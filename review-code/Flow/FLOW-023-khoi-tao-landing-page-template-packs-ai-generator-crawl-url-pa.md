# [FLOW-023] Khởi tạo Landing Page: Template Packs, AI Generator, Crawl URL & Page Doctor

> **Tầng nghiệp vụ**: TẦNG 5: LANDING PAGE BUILDER, PHỄU & XUẤT BẢN  
> **Mã định danh**: FLOW-023; cập nhật theo source ngày 10/12/2026. Số thứ tự không phải điều kiện thực thi.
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
6. Bulk ZIP có thể chứa folder nguồn và ZIP con. Parser đếm mẫu logic sau dedupe theo slug/fingerprint; ưu tiên folder nguồn so với bản đóng gói, loại gallery/metadata khỏi danh mục mẫu khi đã nhận diện được mẫu manifest. Hai bản cùng loại/cùng slug khác nội dung cần lựa chọn nguồn tường minh, không tự lấy file cuối.
7. Multipart có giới hạn 300 file, mỗi file 256MiB; collection có giới hạn giải nén riêng, tối đa 300 mẫu sau dedupe. Single pack vẫn có giới hạn 20MiB/40 entries/40MiB giải nén và asset 8MiB. Không đồng nhất số file upload với số logical templates/results.
8. Import bulk trả từng file thành công/lỗi và tổng created/updated/failed; lỗi từng pack có thể cho kết quả một phần. UI phân biệt toàn lỗi, một phần và thành công. Import/update không tự chứng minh template đã publish; update bỏ themeTokens giữ màu hiện có, còn token màu chỉ định tường minh được áp dụng theo service.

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
| `GET /api/v1/landing-pages/public/template-html/:templateId` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L57) |
| `GET /api/v1/landing-pages/public/template-assets/:templateId/:file` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L70) |
| `POST /api/v1/landing-pages/generate` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L107) |
| `POST /api/v1/landing-pages/ai-suggest-brief` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L114) |
| `POST /api/v1/landing-pages/:id/ai-template-content` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L121) |
| `POST /api/v1/landing-pages/:id/ai-template-content/validate-images` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L131) |
| `POST /api/v1/landing-pages/:id/ai-template-content/read-url` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L141) |
| `POST /api/v1/landing-pages/:id/ai-template-content/import-url-image` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L151) |
| `POST /api/v1/landing-pages/crawl-url` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L161) |
| `GET /api/v1/landing-pages/templates` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L167) |
| `POST /api/v1/landing-pages/templates/packs` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L173) |
| `POST /api/v1/landing-pages/templates/packs/bulk` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L184) |
| `GET /api/v1/landing-pages/templates/packs/export-all` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L195) |
| `GET /api/v1/landing-pages/templates/:idOrSlug/pack` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L207) |
| `POST /api/v1/landing-pages/templates/:idOrSlug/pack` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L222) |
| `GET /api/v1/landing-pages/templates/:idOrSlug/versions` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L241) |
| `POST /api/v1/landing-pages/templates/:idOrSlug/versions/:version/restore` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L248) |
| `GET /api/v1/landing-pages/templates/:idOrSlug` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L261) |
| `GET /api/v1/landing-pages` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L267) |
| `POST /api/v1/landing-pages` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L273) |
| `GET /api/v1/landing-pages/:id` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L279) |
| `POST /api/v1/landing-pages/:id/apply-business-profile` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L295) |
| `POST /api/v1/landing-pages/:id/page-doctor` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L317) |
| `POST /api/v1/landing-pages/:id/page-doctor/apply` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L323) |
| `GET /api/v1/landing-pages/:id/versions` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L333) |
| `GET /api/v1/landing-pages/:id/versions/:version` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L339) |
| `POST /api/v1/landing-pages/:id/versions/:version/restore` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L353) |
| `POST /api/v1/landing-pages/:id/duplicate` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L489) |
| `POST /api/v1/landing-pages/:id/archive` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L495) |
| `POST /api/v1/landing-pages/bulk-delete` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L501) |
| `DELETE /api/v1/landing-pages/:id` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L507) |
| `POST /api/v1/landing-pages/:id/delete` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L513) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-023](../Test-Design/flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-022](./FLOW-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md) | [Mục lục Flow](./README.md) | [FLOW-024 →](./FLOW-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md)
