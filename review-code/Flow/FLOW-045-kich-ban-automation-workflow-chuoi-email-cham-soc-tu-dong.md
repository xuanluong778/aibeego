# [FLOW-045] Kịch bản Automation Workflow & Chuỗi Email Chăm sóc Tự động

> **Tầng nghiệp vụ**: TẦNG 11: TIẾP THỊ TỰ ĐỘNG EMAIL, ZALO ZNS & TIN NHẮN ĐA KÊNH  
> **Mã định danh**: FLOW-045; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-025 (Phễu) / FLOW-030 (CRM Stages) / FLOW-044 (Email Templates).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Growth Marketer / Automation Engine

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/automation`, `/email-marketing`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `AutomationFlow`, `AutomationLog`, `EmailAutomation`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Chọn công thức có sẵn (`recipes` -> `from-recipe`) hoặc tự dựng kịch bản `AutomationFlow` gắn với sự kiện CRM/Funnel (VD: khi Lead mới vào, hoặc khi Lead chuyển sang stage `Tiềm năng`).
2. Thiết lập các biến động (`automation/variables`, cá nhân hóa tên khách theo `messaging-name-vars.ts`) và các bước chờ/gửi tin/gửi email.
3. Chạy mô phỏng kiểm thử (`POST /automation/flows/:id/simulate`) trước khi phê duyệt kích hoạt (`approve`).
4. Worker lắng nghe sự kiện phát sinh, tự động thực thi chuỗi hành động và ghi nhận toàn bộ lịch sử vào `AutomationLog`.

Workflow có CRUD template/flow, preview biến, approve, simulate, pause và logs; email automation có recipe/CRM stages, CRUD và run riêng. Mô phỏng không phải chứng cứ đã gửi tới nhà cung cấp.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Trigger sự kiện CRM/Funnel, các bước hành động (Email/Zalo/Gán tag).
* **Đầu ra (Output)**: Luồng chăm sóc tự động 24/7 theo hành vi khách hàng.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Bắt buộc qua bước `approve` mới chạy thật; hỗ trợ tạm dừng `pause` tức thì khi cần điều chỉnh.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: Tăng tỷ lệ chuyển đổi từ Lead thành khách hàng mua lại

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/automation`, `/email-marketing`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/automation/variables` | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L41) |
| `GET /api/v1/automation/templates` | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L47) |
| `POST /api/v1/automation/templates` | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L53) |
| `PATCH /api/v1/automation/templates/:id` | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L59) |
| `POST /api/v1/automation/templates/:id/preview` | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L69) |
| `DELETE /api/v1/automation/templates/:id` | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L79) |
| `GET /api/v1/automation/funnels` | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L85) |
| `GET /api/v1/automation/flows` | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L91) |
| `POST /api/v1/automation/flows` | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L97) |
| `PATCH /api/v1/automation/flows/:id` | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L103) |
| `POST /api/v1/automation/flows/:id/approve` | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L113) |
| `DELETE /api/v1/automation/flows/:id` | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L119) |
| `PATCH /api/v1/automation/flows/:id/pause` | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L125) |
| `POST /api/v1/automation/flows/:id/simulate` | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L135) |
| `GET /api/v1/automation/logs` | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L145) |
| `GET /api/v1/email-marketing/automations/recipes` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L388) |
| `GET /api/v1/email-marketing/automations/crm-stages` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L394) |
| `GET /api/v1/email-marketing/automations` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L400) |
| `POST /api/v1/email-marketing/automations/from-recipe` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L406) |
| `POST /api/v1/email-marketing/automations` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L415) |
| `PATCH /api/v1/email-marketing/automations/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L421) |
| `DELETE /api/v1/email-marketing/automations/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L431) |
| `POST /api/v1/email-marketing/automations/:id/run` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L437) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/worker/src/processors/automation-run.ts](../../apps/worker/src/processors/automation-run.ts)
- [apps/worker/src/processors/jobs.ts](../../apps/worker/src/processors/jobs.ts)
- [apps/worker/src/processors/messaging-send.ts](../../apps/worker/src/processors/messaging-send.ts)
- [apps/worker/src/schedulers/register-jobs.ts](../../apps/worker/src/schedulers/register-jobs.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-045](../Test-Design/flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [Mục lục Flow](./README.md) | [FLOW-046 →](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md)
