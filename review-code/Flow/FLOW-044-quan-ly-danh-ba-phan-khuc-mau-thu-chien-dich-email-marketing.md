# [FLOW-044] Quản lý Danh bạ, Phân khúc, Mẫu thư & Chiến dịch Email Marketing

> **Tầng nghiệp vụ**: TẦNG 11: TIẾP THỊ TỰ ĐỘNG EMAIL, ZALO ZNS & TIN NHẮN ĐA KÊNH  
> **Mã định danh**: FLOW-044; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-016 (Đã xác minh `EmailSenderDomain`) & FLOW-028 (Tệp khách hàng CRM).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Email Marketer

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/email-marketing`, `/email-unsubscribe`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `EmailContact`, `EmailList`, `EmailSegment`, `EmailTemplate`, `EmailCampaign`, `EmailCampaignRecipient`, `EmailOutboundMessage`, `EmailEvent`, `EmailSuppression`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Đồng bộ danh bạ từ CRM (`sync-crm`, `import-customers`) hoặc file (`import-file`), tổ chức thành Danh sách (`EmailList`) và Phân khúc động (`EmailSegment`).
2. Thiết kế mẫu thư (`EmailTemplate`) hoặc dùng AI sinh nội dung (`generate`) và gửi thử kiểm tra (`send-test`).
3. Tạo chiến dịch (`EmailCampaign`), xem trước số lượng người nhận (`audience-preview`), chọn Gửi ngay (`send`) hoặc Hẹn lịch (`schedule`).
4. Khi gửi, hệ thống chèn pixel mở thư (`open/:rid`), link theo dõi click (`click/:rid` qua `email-tracked-links.ts`) và link hủy đăng ký (`unsubscribe`). Loại trừ tự động những email nằm trong `EmailSuppression`.

Có CRUD contact/list/member/segment/template/campaign, suppression, audience-members/facets và báo cáo/recipients. Campaign draft phải được lưu trước send/schedule; pause/cancel không bảo đảm thu hồi thư đã gửi.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Tệp danh bạ/phân khúc, mẫu email, tên miền gửi verified, lịch gửi.
* **Đầu ra (Output)**: Email gửi hàng loạt kèm báo cáo Open Rate, Click Rate, Bounce, Unsubscribe.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Bắt buộc domain đã verified, tự động lọc `EmailSuppression` để không gửi nhầm người đã từ chối.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-045

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/email-marketing`, `/email-unsubscribe`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/email-marketing/public/unsubscribe` | [apps/api/src/email-marketing/email-marketing-public.controller.ts](../../apps/api/src/email-marketing/email-marketing-public.controller.ts#L32) |
| `GET /api/v1/email-marketing/public/open/:rid` | [apps/api/src/email-marketing/email-marketing-public.controller.ts](../../apps/api/src/email-marketing/email-marketing-public.controller.ts#L37) |
| `GET /api/v1/email-marketing/public/click/:rid` | [apps/api/src/email-marketing/email-marketing-public.controller.ts](../../apps/api/src/email-marketing/email-marketing-public.controller.ts#L46) |
| `GET /api/v1/email-marketing/overview` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L59) |
| `GET /api/v1/email-marketing/audience-preview` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L65) |
| `GET /api/v1/email-marketing/audience-members` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L71) |
| `GET /api/v1/email-marketing/reports` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L77) |
| `GET /api/v1/email-marketing/templates` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L83) |
| `POST /api/v1/email-marketing/templates` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L89) |
| `POST /api/v1/email-marketing/generate` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L95) |
| `POST /api/v1/email-marketing/ai/suggest-text` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L101) |
| `POST /api/v1/email-marketing/ai/rewrite-text` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L107) |
| `POST /api/v1/email-marketing/ai/suggest-subject` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L113) |
| `POST /api/v1/email-marketing/ai/deliverability-check` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L119) |
| `POST /api/v1/email-marketing/send-test` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L125) |
| `PATCH /api/v1/email-marketing/templates/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L131) |
| `DELETE /api/v1/email-marketing/templates/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L141) |
| `GET /api/v1/email-marketing/contacts` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L147) |
| `GET /api/v1/email-marketing/contacts/facets` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L153) |
| `POST /api/v1/email-marketing/contacts` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L159) |
| `POST /api/v1/email-marketing/contacts/import-customers` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L165) |
| `POST /api/v1/email-marketing/contacts/sync-crm` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L171) |
| `POST /api/v1/email-marketing/contacts/import-file` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L177) |
| `PATCH /api/v1/email-marketing/contacts/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L188) |
| `DELETE /api/v1/email-marketing/contacts/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L198) |
| `GET /api/v1/email-marketing/lists` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L204) |
| `POST /api/v1/email-marketing/lists` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L210) |
| `PATCH /api/v1/email-marketing/lists/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L216) |
| `DELETE /api/v1/email-marketing/lists/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L226) |
| `GET /api/v1/email-marketing/lists/:id/members` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L232) |
| `POST /api/v1/email-marketing/lists/:id/members` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L242) |
| `DELETE /api/v1/email-marketing/lists/:id/members/:contactId` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L248) |
| `GET /api/v1/email-marketing/segments` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L258) |
| `POST /api/v1/email-marketing/segments` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L264) |
| `PATCH /api/v1/email-marketing/segments/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L270) |
| `DELETE /api/v1/email-marketing/segments/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L280) |
| `GET /api/v1/email-marketing/campaigns` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L286) |
| `POST /api/v1/email-marketing/campaigns` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L292) |
| `GET /api/v1/email-marketing/campaigns/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L298) |
| `PATCH /api/v1/email-marketing/campaigns/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L304) |
| `DELETE /api/v1/email-marketing/campaigns/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L314) |
| `POST /api/v1/email-marketing/campaigns/:id/send` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L320) |
| `POST /api/v1/email-marketing/campaigns/:id/schedule` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L326) |
| `POST /api/v1/email-marketing/campaigns/:id/pause` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L336) |
| `POST /api/v1/email-marketing/campaigns/:id/cancel` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L342) |
| `GET /api/v1/email-marketing/campaigns/:id/recipients` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L348) |
| `GET /api/v1/email-marketing/suppressions` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L358) |
| `POST /api/v1/email-marketing/suppressions` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L364) |
| `DELETE /api/v1/email-marketing/suppressions/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L370) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/worker/src/processors/email-campaign-plan.ts](../../apps/worker/src/processors/email-campaign-plan.ts)
- [apps/worker/src/processors/email-campaign-scheduled-scan.ts](../../apps/worker/src/processors/email-campaign-scheduled-scan.ts)
- [apps/worker/src/processors/email-campaign-send.ts](../../apps/worker/src/processors/email-campaign-send.ts)
- [apps/worker/src/schedulers/register-jobs.ts](../../apps/worker/src/schedulers/register-jobs.ts)
- [apps/api/src/content-marketing/content-publish-tracking.service.ts](../../apps/api/src/content-marketing/content-publish-tracking.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-044](../Test-Design/flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-043](./FLOW-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md) | [Mục lục Flow](./README.md) | [FLOW-045 →](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md)
