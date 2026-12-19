# [FLOW-028] Tiếp nhận Lead, Khử trùng lặp & Hợp nhất Định danh Khách hàng 360

> **Tầng nghiệp vụ**: TẦNG 6: QUẢN LÝ QUAN HỆ KHÁCH HÀNG (CRM 360) & ĐỊNH DANH ĐA KÊNH  
> **Mã định danh**: FLOW-028; cập nhật theo source ngày 10/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-027 (Lead từ LP/Funnel), FLOW-013 (Lead Ads Facebook) hoặc FLOW-049 (Lead từ Chatbot).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Hệ thống CRM / Nhân viên CSKH

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/customers`, `/customers/[id]`, `/leads`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `Customer`, `CustomerIdentity`, `CustomerMergeLog`, `Lead`, `MessagingContactIdentity`, `MessagingIdentityMergeLog`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Khi có Lead mới, hệ thống chuẩn hóa số điện thoại/email và đối chiếu với `Customer` & `CustomerIdentity`.
2. Nếu phát hiện khách hàng cũ (trùng SĐT/Email/Messaging Identity): gợi ý liên kết hoặc tự động gắn `Lead` mới vào hồ sơ `Customer` sẵn có để không tạo bản sao rác.
3. Trên màn hình Khách hàng 360 (`/customers/[id]`), nhân viên xem được toàn bộ lịch sử mua hàng, lịch hẹn spa, tương tác chat Messenger/Zalo và danh sách nghi ngờ trùng lặp (`duplicates`).
4. Nếu có 2 hồ sơ trùng nhau: dùng `POST /crm/customers/merge` cho customer hoặc `messaging-identities/merge` cho messaging identity. Hai cơ chế lưu log riêng; chỉ dùng undo ở endpoint/service có triển khai, không suy từ sự tồn tại của CustomerMergeLog.

5. Khách hàng độc lập còn có danh sách/tìm kiếm/lọc nguồn, tạo/sửa/xóa, lịch sử và ghi chú qua `/customers`; `/contacts` là alias legacy. Merge customer và merge messaging identity là hai cơ chế khác nhau, chỉ hoàn tác khi endpoint/service tương ứng có hỗ trợ.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Payload Lead / Identity từ đa kênh (Web, Facebook, Zalo).
* **Đầu ra (Output)**: Hồ sơ `Customer` 360 độ sạch, thống nhất định danh đa kênh.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* [Customer360Service.mergeCustomers](../../apps/api/src/crm/customer-360.service.ts) chuyển Lead, Appointment, Order dịch vụ, CrmTask và AutomationLog sang primary, hợp nhất một số trường/tags, đánh dấu secondary inactive và lưu snapshot. Hàm này chưa chuyển SalesOrder POS; không mô tả như đã hợp nhất mọi đơn bán lẻ. Customer merge có log không đồng nghĩa đã có API undo; undo messaging identity là cơ chế riêng.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-029, FLOW-031, FLOW-033, FLOW-034, FLOW-044

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/crm`, `/customers/[id]`, `/customers`, `/leads`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/crm/customers/:id/360` | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L237) |
| `GET /api/v1/crm/customers/:id/duplicates` | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L243) |
| `POST /api/v1/crm/customers/merge` | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L249) |
| `GET /api/v1/crm/customers/:id/merge-logs` | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L260) |
| `POST /api/v1/crm/customers/merge-logs/:logId/unmerge` | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L266) |
| `GET /api/v1/crm/customers/:id/classification` | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L272) |
| `POST /api/v1/crm/customers/:id/classification/override` | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L278) |
| `DELETE /api/v1/crm/customers/:id/classification/override` | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L294) |
| `GET /api/v1/crm/leads/:leadId/journey` | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L300) |
| `GET /api/v1/customers/sources` | [apps/api/src/customers/customers.controller.ts](../../apps/api/src/customers/customers.controller.ts#L27) |
| `GET /api/v1/customers/classification-options` | [apps/api/src/customers/customers.controller.ts](../../apps/api/src/customers/customers.controller.ts#L33) |
| `GET /api/v1/customers` | [apps/api/src/customers/customers.controller.ts](../../apps/api/src/customers/customers.controller.ts#L39) |
| `GET /api/v1/customers/:id/history` | [apps/api/src/customers/customers.controller.ts](../../apps/api/src/customers/customers.controller.ts#L45) |
| `POST /api/v1/customers/:id/notes` | [apps/api/src/customers/customers.controller.ts](../../apps/api/src/customers/customers.controller.ts#L51) |
| `GET /api/v1/customers/:id` | [apps/api/src/customers/customers.controller.ts](../../apps/api/src/customers/customers.controller.ts#L61) |
| `POST /api/v1/customers` | [apps/api/src/customers/customers.controller.ts](../../apps/api/src/customers/customers.controller.ts#L67) |
| `PATCH /api/v1/customers/:id` | [apps/api/src/customers/customers.controller.ts](../../apps/api/src/customers/customers.controller.ts#L73) |
| `DELETE /api/v1/customers/:id` | [apps/api/src/customers/customers.controller.ts](../../apps/api/src/customers/customers.controller.ts#L79) |
| `GET /api/v1/contacts` | [apps/api/src/customers/customers.controller.ts](../../apps/api/src/customers/customers.controller.ts#L92) |
| `POST /api/v1/contacts` | [apps/api/src/customers/customers.controller.ts](../../apps/api/src/customers/customers.controller.ts#L97) |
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
| `GET /api/v1/messaging-identities` | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../apps/api/src/messaging-identity/messaging-identity.controller.ts#L21) |
| `GET /api/v1/messaging-identities/merge-logs` | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../apps/api/src/messaging-identity/messaging-identity.controller.ts#L27) |
| `GET /api/v1/messaging-identities/:id` | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../apps/api/src/messaging-identity/messaging-identity.controller.ts#L36) |
| `GET /api/v1/messaging-identities/:id/suggest-links` | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../apps/api/src/messaging-identity/messaging-identity.controller.ts#L42) |
| `POST /api/v1/messaging-identities/upsert` | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../apps/api/src/messaging-identity/messaging-identity.controller.ts#L48) |
| `PATCH /api/v1/messaging-identities/:id/link` | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../apps/api/src/messaging-identity/messaging-identity.controller.ts#L54) |
| `POST /api/v1/messaging-identities/:id/link-verified-phone` | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../apps/api/src/messaging-identity/messaging-identity.controller.ts#L60) |
| `POST /api/v1/messaging-identities/merge` | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../apps/api/src/messaging-identity/messaging-identity.controller.ts#L66) |
| `POST /api/v1/messaging-identities/merge-logs/:logId/undo` | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../apps/api/src/messaging-identity/messaging-identity.controller.ts#L72) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/worker/src/processors/customer-360-sync.ts](../../apps/worker/src/processors/customer-360-sync.ts)
- [packages/database/src/customer-identity-contract.ts](../../packages/database/src/customer-identity-contract.ts)
- [apps/api/src/customers/customer-classification.service.ts](../../apps/api/src/customers/customer-classification.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-028](../Test-Design/flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-027](./FLOW-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md) | [Mục lục Flow](./README.md) | [FLOW-029 →](./FLOW-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md)
