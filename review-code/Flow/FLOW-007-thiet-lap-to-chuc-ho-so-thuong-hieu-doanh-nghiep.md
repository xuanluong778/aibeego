# [FLOW-007] Thiết lập Tổ chức & Hồ sơ Thương hiệu Doanh nghiệp

> **Tầng nghiệp vụ**: TẦNG 2: TỔ CHỨC, CHI NHÁNH, RBAC & GÓI CƯỚC / CREDIT  
> **Mã định danh**: FLOW-007; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-004 (Đã đăng nhập với quyền Quản trị tổ chức).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Chủ doanh nghiệp (Org Owner / Admin)

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/settings`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `Organization`, `BusinessProfile`, `OrganizationActivationEvent`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Truy cập `/settings`, cập nhật thông tin tổ chức (`Organization`: tên, hotline, email, địa chỉ, logo, múi giờ, tiền tệ).
2. Thiết lập Hồ sơ Doanh nghiệp (`BusinessProfile`): mô tả thương hiệu, tệp khách hàng mục tiêu, lợi thế cạnh tranh (USP), tông giọng thương hiệu, thông tin liên hệ.
3. Dữ liệu `BusinessProfile` được tái sử dụng làm ngữ cảnh chung cho AI Landing Page, AI Content Marketing, Marketing Autopilot và RAG Chatbot.

Hồ sơ doanh nghiệp được tái sử dụng theo từng tính năng có đọc BusinessProfile; sửa thông tin thương hiệu không tự cập nhật mọi tài nguyên đã xuất bản nếu chưa gọi apply/rebuild.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Thông tin tổ chức & hồ sơ doanh nghiệp (`BusinessProfile`).
* **Đầu ra (Output)**: Bản ghi `Organization` và `BusinessProfile` hoàn chỉnh.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Cách ly dữ liệu nghiêm ngặt theo `organizationId` (Multi-tenant isolation).

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-008, FLOW-009, FLOW-010, FLOW-012, FLOW-013, FLOW-014, FLOW-015, FLOW-016

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/settings`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/landing-pages/business-profile` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L82) |
| `PATCH /api/v1/landing-pages/business-profile` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L88) |
| `GET /api/v1/organizations/readiness` | [apps/api/src/organizations/organizations.controller.ts](../../apps/api/src/organizations/organizations.controller.ts#L26) |
| `GET /api/v1/organizations/vertical-templates` | [apps/api/src/organizations/organizations.controller.ts](../../apps/api/src/organizations/organizations.controller.ts#L31) |
| `POST /api/v1/organizations/vertical-templates/apply` | [apps/api/src/organizations/organizations.controller.ts](../../apps/api/src/organizations/organizations.controller.ts#L36) |
| `GET /api/v1/organizations/current` | [apps/api/src/organizations/organizations.controller.ts](../../apps/api/src/organizations/organizations.controller.ts#L43) |
| `PATCH /api/v1/organizations/current` | [apps/api/src/organizations/organizations.controller.ts](../../apps/api/src/organizations/organizations.controller.ts#L48) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/api/src/organizations/workspace-readiness.service.ts](../../apps/api/src/organizations/workspace-readiness.service.ts)
- [apps/api/src/organizations/vertical-template-pack.service.ts](../../apps/api/src/organizations/vertical-template-pack.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-007](../Test-Design/flows/TD-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-006](./FLOW-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md) | [Mục lục Flow](./README.md) | [FLOW-008 →](./FLOW-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md)
