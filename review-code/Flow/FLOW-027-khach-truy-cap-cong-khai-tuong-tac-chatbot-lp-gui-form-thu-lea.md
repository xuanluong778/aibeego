# [FLOW-027] Khách Truy cập Công khai, Tương tác Chatbot LP & Gửi Form Thu Lead

> **Tầng nghiệp vụ**: TẦNG 5: LANDING PAGE BUILDER, PHỄU & XUẤT BẢN  
> **Mã định danh**: FLOW-027; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-026 (Landing Page đã xuất bản) hoặc FLOW-025 (Phễu đã xuất bản).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Khách hàng vãng lai (Public Visitor)

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Components**: `/p/[slug]`, `public-landing-page-client.tsx`, `landing-page-chatbot-widget.tsx`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `LandingPageEvent`, `Lead`, `CustomerOutboxEvent`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Khách truy cập qua link quảng cáo/chia sẻ (chứa `utm_*`, `fbclid`, `gclid`, `ref`). `GET /landing-pages/public/:slug` trả nội dung trang siêu nhanh từ public cache.
2. Trình duyệt ghi nhận sự kiện xem/cuộn/click CTA (`POST :slug/events` -> `LandingPageEvent`) và bắn Pixel (`Meta Pixel`, `GTM`).
3. **Luồng Form**: Khách điền form -> `POST :slug/lead` (hoặc `/funnel-builder/public/:id/lead`) gửi thông tin + UTM + affiliate ref.
4. **Luồng Chatbot nhúng trên LP**: Widget chatbot (`landing-page-chatbot-widget.tsx` với avatar robot) tải cấu hình (`GET :slug/chatbot/config` có kiểm tra CORS), trả lời khách dựa theo ngữ cảnh trang & RAG (`POST :slug/chatbot/message`), thu thông tin và gọi `POST :slug/chatbot/lead` + thông báo realtime (`landing-page-chatbot-notification.service.ts`).

Phân biệt trang live, preview token và template assets. Gửi form/chatbot cần kiểm tra trạng thái công khai, giới hạn/rate limit và ownership từ slug/config; không nhận organizationId do khách tự chọn làm nguồn tin cậy.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Dữ liệu Form / Tin nhắn chat trên LP + tham số UTM / Ref.
* **Đầu ra (Output)**: Sự kiện đo lường `LandingPageEvent` và yêu cầu tạo Lead đẩy sang CRM.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Public CORS policy cho domain/subdomain hợp lệ, rate limit chống spam form/chat, chống XSS dữ liệu nhập.

Sau bản sửa bảo mật 5–9 ngày 10/12/2026, lead/tracking dùng cùng bộ phân giải trang không mơ hồ với HTML/cache scope. Client gắn organizationId từ payload vào lead/event/chatbot để giữ đúng tổ chức khi có trang khác publish cùng slug. Xem [báo cáo và flow kiểm thử 5–9](../SECURITY-FIXES-5-9-2026-12-10.md).

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-028 (Tiếp nhận Lead CRM), FLOW-043 (Attribution)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/f/[id]`, `/p/[slug]`, `/p/preview/[token]`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/landing-pages/public/:slug` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L102) |
| `POST /api/v1/landing-pages/public/:slug/lead` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L116) |
| `GET /api/v1/landing-pages/public/:slug/chatbot/config` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L127) |
| `POST /api/v1/landing-pages/public/:slug/chatbot/message` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L139) |
| `POST /api/v1/landing-pages/public/:slug/chatbot/lead` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L160) |
| `POST /api/v1/landing-pages/public/:slug/events` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L188) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-027](../Test-Design/flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | [Mục lục Flow](./README.md) | [FLOW-028 →](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md)
