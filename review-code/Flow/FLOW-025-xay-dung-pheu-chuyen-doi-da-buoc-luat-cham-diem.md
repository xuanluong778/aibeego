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
| `POST /api/v1/funnel-builder/generate-recommendations` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L84) |
| `GET /api/v1/funnel-builder/recommendations` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L93) |
| `GET /api/v1/funnel-builder/quota` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L99) |
| `GET /api/v1/funnel-builder/recommendations/:id` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L105) |
| `POST /api/v1/funnel-builder/recommendations/:id/select` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L111) |
| `POST /api/v1/funnel-builder/recommendations/:id/generate-complete` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L121) |
| `PATCH /api/v1/funnel-builder/recommendations/:id/complete-draft` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L127) |
| `GET /api/v1/funnel-builder/recommendations/:id/preview-form` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L137) |
| `PATCH /api/v1/funnel-builder/recommendations/:id/inline-content` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L143) |
| `POST /api/v1/funnel-builder/recommendations/:id/publish-live-update` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L153) |
| `GET /api/v1/funnel-builder/recommendations/:id/form` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L163) |
| `POST /api/v1/funnel-builder/recommendations/:id/bind-chatbot` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L169) |
| `GET /api/v1/funnel-builder/recommendations/:id/validate` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L179) |
| `POST /api/v1/funnel-builder/validate` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L202) |
| `POST /api/v1/funnel-builder/recommendations/:id/consultant/propose` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L219) |
| `POST /api/v1/funnel-builder/recommendations/:id/consultant/apply` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L229) |
| `POST /api/v1/funnel-builder/recommendations/:id/prepare-publish` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L239) |
| `POST /api/v1/funnel-builder/recommendations/:id/publish` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L245) |
| `POST /api/v1/funnel-builder/recommendations/:id/pause` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L255) |
| `POST /api/v1/funnel-builder/recommendations/:id/archive` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L261) |
| `DELETE /api/v1/funnel-builder/recommendations/:id` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L267) |
| `POST /api/v1/funnel-builder/recommendations/:id/clone` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L273) |
| `GET /api/v1/funnel-builder/recommendations/:id/versions` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L279) |
| `GET /api/v1/funnel-builder/recommendations/:id/versions/:versionId/diff` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L285) |
| `POST /api/v1/funnel-builder/recommendations/:id/versions/:versionId/restore` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L295) |
| `GET /api/v1/funnel-builder/recommendations/:id/runtime` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L305) |
| `GET /api/v1/funnel-builder/recommendations/:id/scoring` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L315) |
| `POST /api/v1/funnel-builder/recommendations/:id/scoring/propose` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L321) |
| `POST /api/v1/funnel-builder/recommendations/:id/scoring/apply-proposal` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L327) |
| `PATCH /api/v1/funnel-builder/recommendations/:id/scoring` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L333) |
| `GET /api/v1/funnel-builder/templates` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L345) |
| `POST /api/v1/funnel-builder/templates/sync` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L354) |
| `GET /api/v1/funnel-builder/templates/:idOrSlug` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L360) |
| `POST /api/v1/funnel-builder/templates/:idOrSlug/clone` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L366) |
| `PATCH /api/v1/funnel-builder/templates/:id` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L376) |
| `POST /api/v1/funnel-builder/templates/:idOrSlug/apply` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L386) |
| `PATCH /api/v1/funnel-builder/templates/:id/discard` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L396) |
| `GET /api/v1/funnel-builder/blueprints` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L404) |
| `GET /api/v1/funnel-builder/blueprints/:id` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L410) |
| `POST /api/v1/funnel-builder/generate` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L416) |
| `POST /api/v1/funnel-builder/apply` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L422) |
| `GET /api/v1/funnel-builder/recommendations/:id/journey` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L428) |
| `PATCH /api/v1/funnel-builder/blueprints/:id/discard` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L438) |
| `GET /api/v1/funnel-builder/public/:id/form` | [apps/api/src/funnel-builder/funnel-public.controller.ts](../../apps/api/src/funnel-builder/funnel-public.controller.ts#L19) |
| `POST /api/v1/funnel-builder/public/:id/lead` | [apps/api/src/funnel-builder/funnel-public.controller.ts](../../apps/api/src/funnel-builder/funnel-public.controller.ts#L24) |
| `POST /api/v1/funnel-builder/public/:id/cta` | [apps/api/src/funnel-builder/funnel-public.controller.ts](../../apps/api/src/funnel-builder/funnel-public.controller.ts#L29) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-024](./FLOW-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md) | [Mục lục Flow](./README.md) | [FLOW-026 →](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md)
