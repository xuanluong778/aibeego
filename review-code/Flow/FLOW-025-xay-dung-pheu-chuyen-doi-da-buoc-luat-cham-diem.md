# [FLOW-025] Xây dựng Phễu Chuyển đổi Đa bước & Luật Chấm điểm (Funnel Builder)

> **Tầng nghiệp vụ**: TẦNG 5: LANDING PAGE BUILDER, PHỄU & XUẤT BẢN  
> **Mã định danh**: FLOW-025; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-007 & FLOW-010 (Tổ chức & gói cước) hoặc FLOW-023 (Landing Page).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Growth Marketer / Chiến lược gia phễu

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/funnel`, `/funnel/preview/[id]`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `FunnelRecommendation`, `FunnelBlueprint`, `FunnelTemplate`, `FunnelVersion`, `FunnelScoringConfig`, `FunnelScoringRule`, `FunnelRuntimeLog`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. AI đề xuất cấu trúc phễu phù hợp mục tiêu (`generate-recommendations`) -> Người dùng chọn phương án (`select`) và sinh bản thảo hoàn chỉnh (`generate-complete`).
2. Chạy kiểm tra tính hợp lệ phễu (`validate`), nhận tư vấn tối ưu từ AI Consultant (`consultant/propose` -> `apply`), và gắn chatbot vào phễu (`bind-chatbot`).
3. Thiết lập cấu hình chấm điểm tiềm năng (`FunnelScoringConfig`, `FunnelScoringRule`) cho hành vi khách trong phễu.
4. Chuẩn bị & xuất bản phễu (`prepare-publish` -> `publish`), lưu snapshot `FunnelVersion` để phục vụ `/f/...` công khai.

Quản trị blueprint/template/version, scoring, validate và consultant propose/apply có các endpoint riêng; runtime public có lead/CTA và tracking. Nháp phễu chưa publish không tự thành nội dung công khai.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Mục tiêu kinh doanh, lựa chọn blueprint/template, quy tắc chấm điểm.
* **Đầu ra (Output)**: Phễu chuyển đổi hoàn chỉnh kèm công thức chấm điểm Lead.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Kiểm tra quota phễu (`GET /funnel-builder/quota`), bắt buộc pass `validate` trước khi publish.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-027 (Khách tương tác phễu công khai), FLOW-045 (Gắn Automation Workflow)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/funnel`, `/funnel/preview/[id]`, `/f/[id]`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `POST /api/v1/funnel-builder/generate-recommendations` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L80) |
| `GET /api/v1/funnel-builder/recommendations` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L89) |
| `GET /api/v1/funnel-builder/quota` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L95) |
| `GET /api/v1/funnel-builder/recommendations/:id` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L101) |
| `POST /api/v1/funnel-builder/recommendations/:id/select` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L107) |
| `POST /api/v1/funnel-builder/recommendations/:id/generate-complete` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L117) |
| `PATCH /api/v1/funnel-builder/recommendations/:id/complete-draft` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L123) |
| `GET /api/v1/funnel-builder/recommendations/:id/preview-form` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L133) |
| `PATCH /api/v1/funnel-builder/recommendations/:id/inline-content` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L139) |
| `POST /api/v1/funnel-builder/recommendations/:id/publish-live-update` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L149) |
| `GET /api/v1/funnel-builder/recommendations/:id/form` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L159) |
| `POST /api/v1/funnel-builder/recommendations/:id/bind-chatbot` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L165) |
| `GET /api/v1/funnel-builder/recommendations/:id/validate` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L175) |
| `POST /api/v1/funnel-builder/validate` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L198) |
| `POST /api/v1/funnel-builder/recommendations/:id/consultant/propose` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L215) |
| `POST /api/v1/funnel-builder/recommendations/:id/consultant/apply` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L225) |
| `POST /api/v1/funnel-builder/recommendations/:id/prepare-publish` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L235) |
| `POST /api/v1/funnel-builder/recommendations/:id/publish` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L241) |
| `POST /api/v1/funnel-builder/recommendations/:id/pause` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L251) |
| `POST /api/v1/funnel-builder/recommendations/:id/archive` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L257) |
| `DELETE /api/v1/funnel-builder/recommendations/:id` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L263) |
| `POST /api/v1/funnel-builder/recommendations/:id/clone` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L269) |
| `GET /api/v1/funnel-builder/recommendations/:id/versions` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L275) |
| `GET /api/v1/funnel-builder/recommendations/:id/versions/:versionId/diff` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L281) |
| `POST /api/v1/funnel-builder/recommendations/:id/versions/:versionId/restore` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L291) |
| `GET /api/v1/funnel-builder/recommendations/:id/runtime` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L301) |
| `GET /api/v1/funnel-builder/recommendations/:id/scoring` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L311) |
| `POST /api/v1/funnel-builder/recommendations/:id/scoring/propose` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L317) |
| `POST /api/v1/funnel-builder/recommendations/:id/scoring/apply-proposal` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L323) |
| `PATCH /api/v1/funnel-builder/recommendations/:id/scoring` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L329) |
| `GET /api/v1/funnel-builder/templates` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L341) |
| `POST /api/v1/funnel-builder/templates/sync` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L347) |
| `GET /api/v1/funnel-builder/templates/:idOrSlug` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L353) |
| `POST /api/v1/funnel-builder/templates/:idOrSlug/clone` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L359) |
| `PATCH /api/v1/funnel-builder/templates/:id` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L369) |
| `POST /api/v1/funnel-builder/templates/:idOrSlug/apply` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L379) |
| `PATCH /api/v1/funnel-builder/templates/:id/discard` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L389) |
| `GET /api/v1/funnel-builder/blueprints` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L397) |
| `GET /api/v1/funnel-builder/blueprints/:id` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L403) |
| `POST /api/v1/funnel-builder/generate` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L409) |
| `POST /api/v1/funnel-builder/apply` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L415) |
| `GET /api/v1/funnel-builder/recommendations/:id/journey` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L421) |
| `PATCH /api/v1/funnel-builder/blueprints/:id/discard` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L431) |
| `GET /api/v1/funnel-builder/public/:id/form` | [apps/api/src/funnel-builder/funnel-public.controller.ts](../../apps/api/src/funnel-builder/funnel-public.controller.ts#L19) |
| `POST /api/v1/funnel-builder/public/:id/lead` | [apps/api/src/funnel-builder/funnel-public.controller.ts](../../apps/api/src/funnel-builder/funnel-public.controller.ts#L24) |
| `POST /api/v1/funnel-builder/public/:id/cta` | [apps/api/src/funnel-builder/funnel-public.controller.ts](../../apps/api/src/funnel-builder/funnel-public.controller.ts#L29) |
| `GET /api/v1/organizations/vertical-templates` | [apps/api/src/organizations/organizations.controller.ts](../../apps/api/src/organizations/organizations.controller.ts#L31) |
| `POST /api/v1/organizations/vertical-templates/apply` | [apps/api/src/organizations/organizations.controller.ts](../../apps/api/src/organizations/organizations.controller.ts#L36) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/api/src/organizations/vertical-template-pack.service.ts](../../apps/api/src/organizations/vertical-template-pack.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-025](../Test-Design/flows/TD-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-024](./FLOW-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md) | [Mục lục Flow](./README.md) | [FLOW-026 →](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md)
