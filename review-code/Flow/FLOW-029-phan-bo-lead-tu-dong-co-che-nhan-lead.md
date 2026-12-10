# [FLOW-029] Phân bổ Lead Tự động (Assignment Rules) & Cơ chế Nhận Lead (Claim)

> **Tầng nghiệp vụ**: TẦNG 6: QUẢN LÝ QUAN HỆ KHÁCH HÀNG (CRM 360) & ĐỊNH DANH ĐA KÊNH  
> **Mã định danh**: FLOW-029; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-028 (Đã tiếp nhận Lead) & FLOW-054 (Có danh sách nhân viên Sales).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Assignment Engine / Quản lý Sales / Nhân viên Sales

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/crm`, `/leads`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `LeadAssignmentRule`, `Lead`, `LeadActivity`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Quản lý thiết lập quy tắc phân bổ (`LeadAssignmentRule`): chia xoay vòng (Round-Robin), chia theo chi nhánh/nguồn đổ về, hoặc cơ chế giỏ chung cho Sales tự nhận (`claim`).
2. Khi Lead mới vào hệ thống, động cơ phân bổ áp dụng rule phù hợp để gán nhân viên phụ trách (`PATCH /leads/:id/assign`) hoặc đẩy vào giỏ để nhân viên bấm nhận (`POST /crm/leads/:id/claim`).
3. Ghi nhận sự kiện phân bổ vào `LeadActivity` và gửi thông báo realtime qua Socket.IO tới nhân viên được giao.

Rule phân bổ lead, claim và giao thủ công có bước kiểm tra phạm vi nhân viên; không dùng lại policy phân công WorkTask của FLOW-072 như thể cùng dữ liệu.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Lead mới + Cấu hình `LeadAssignmentRule`.
* **Đầu ra (Output)**: Lead có nhân viên chịu trách nhiệm chăm sóc.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Cơ chế khóa chống 2 nhân viên `claim` cùng 1 lead đồng thời.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-030

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/crm`, `/leads`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/crm/assignment-rules` | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L192) |
| `POST /api/v1/crm/assignment-rules` | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L198) |
| `DELETE /api/v1/crm/assignment-rules/:id` | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L204) |
| `POST /api/v1/crm/leads/:id/claim` | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L210) |
| `PATCH /api/v1/leads/:id/assign` | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L160) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/worker/src/processors/jobs.ts](../../apps/worker/src/processors/jobs.ts)
- [apps/worker/src/schedulers/register-jobs.ts](../../apps/worker/src/schedulers/register-jobs.ts)
- [apps/api/src/events/events.gateway.ts](../../apps/api/src/events/events.gateway.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-029](../Test-Design/flows/TD-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [Mục lục Flow](./README.md) | [FLOW-030 →](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md)
