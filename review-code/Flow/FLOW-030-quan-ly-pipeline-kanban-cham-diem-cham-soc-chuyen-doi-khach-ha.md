# [FLOW-030] Quản lý Pipeline Kanban, Chấm điểm, Chăm sóc & Chuyển đổi Khách hàng

> **Tầng nghiệp vụ**: TẦNG 6: QUẢN LÝ QUAN HỆ KHÁCH HÀNG (CRM 360) & ĐỊNH DANH ĐA KÊNH  
> **Mã định danh**: FLOW-030; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-029 (Lead đã có người phụ trách).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Nhân viên kinh doanh / CSKH

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/crm`, `/leads`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `FunnelPipeline`, `FunnelStage`, `Lead`, `LeadNote`, `LeadActivity`, `CrmTask`, `LeadSavedView`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Quản lý tùy biến các cột giai đoạn phễu (`FunnelStage` trong `FunnelPipeline`). Nhân viên sử dụng giao diện Kanban (`/leads` / `/crm`) và bộ lọc lưu sẵn (`LeadSavedView`).
2. Hệ thống cảnh báo các Lead bị bỏ quên lâu chưa tương tác (`GET /leads/alerts/stale`).
3. Nhân viên gọi/nhắn tư vấn, ghi chú lịch sử (`POST /leads/:id/notes`), tạo công việc hẹn gọi lại (`CrmTask`) và kéo thả Lead qua các cột trạng thái (`PATCH /leads/:id/status`).
4. Khi chốt thành công: bấm chuyển đổi thành khách hàng chính thức (`POST /leads/:id/convert-customer`) hoặc chuyển tiếp sang Đặt lịch / Tạo đơn hàng.

Ngoài notes/status/convert còn có CRUD lead, saved views, lọc/search/phân trang, pipeline stages và lead journey. Phải kiểm tra stage thuộc pipeline/tenant và cảnh báo lead cũ khi đổi bộ lọc.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Trạng thái pipeline, ghi chú tư vấn, tác vụ nhắc hẹn.
* **Đầu ra (Output)**: Lead dịch chuyển trong phễu, ghi nhận đầy đủ `LeadActivity` & chuyển đổi khách hàng.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Kiểm tra chuyển đổi trạng thái hợp lệ (`status-transitions.util.ts`), đồng bộ cập nhật với Automation Trigger (FLOW-045).

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-031 (Đặt lịch), FLOW-033 & FLOW-034 (Tạo đơn hàng)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/crm`, `/leads`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/crm/pipeline` | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L189) |
| `GET /api/v1/crm/pipelines` | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L195) |
| `POST /api/v1/crm/pipeline/stages` | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L201) |
| `PATCH /api/v1/crm/pipeline/stages/:id/deactivate` | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L207) |
| `GET /api/v1/leads` | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L46) |
| `GET /api/v1/leads/kanban` | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L52) |
| `GET /api/v1/leads/kanban/:status` | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L58) |
| `GET /api/v1/leads/alerts/stale` | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L68) |
| `GET /api/v1/leads/funnel/stats` | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L74) |
| `GET /api/v1/leads/pipeline-counts` | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L80) |
| `GET /api/v1/leads/funnel/analytics` | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L86) |
| `GET /api/v1/leads/:id/journey` | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L92) |
| `GET /api/v1/leads/saved-views` | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L98) |
| `POST /api/v1/leads/saved-views` | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L104) |
| `PATCH /api/v1/leads/saved-views/:id` | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L110) |
| `DELETE /api/v1/leads/saved-views/:id` | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L120) |
| `POST /api/v1/leads/bulk` | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L126) |
| `GET /api/v1/leads/:id` | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L132) |
| `POST /api/v1/leads` | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L138) |
| `PATCH /api/v1/leads/:id` | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L144) |
| `PATCH /api/v1/leads/:id/status` | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L150) |
| `POST /api/v1/leads/:id/convert-customer` | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L166) |
| `GET /api/v1/leads/:id/activity` | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L172) |
| `POST /api/v1/leads/:id/notes` | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L178) |
| `DELETE /api/v1/leads/:id` | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L188) |

**Xử lý nền / điểm vào dùng chung**:

- [packages/database/src/quote-followup-runtime.ts](../../packages/database/src/quote-followup-runtime.ts)
- [apps/api/src/automation/quote-followup.service.ts](../../apps/api/src/automation/quote-followup.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-030](../Test-Design/flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-029](./FLOW-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md) | [Mục lục Flow](./README.md) | [FLOW-031 →](./FLOW-031-dat-lich-hen-dich-vu-spa-kiem-tra-xung-dot-phong-giuong-ky-thu.md)
