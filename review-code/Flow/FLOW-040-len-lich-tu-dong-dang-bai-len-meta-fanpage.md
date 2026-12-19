# [FLOW-040] Lên lịch & Tự động Đăng bài lên Meta Fanpage (`Auto-Post`)

> **Tầng nghiệp vụ**: TẦNG 9: SÁNG TẠO NỘI DUNG, TELEPROMPTER & TỰ ĐỘNG ĐĂNG BÀI  
> **Mã định danh**: FLOW-040; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-013 (Đã kết nối Meta Fanpage `AutoPostFacebookPage`) & FLOW-038/039 (Có nội dung/video).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Social Marketer / BullMQ Scheduler Worker

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/auto-post`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `AutoPost`, `AutoPostPublishLog`, `AutoPostApiLog`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Tạo bài nháp (`POST /auto-post/drafts`) kèm ảnh/video và chọn danh sách các Fanpage đích.
2. Chọn **Đăng ngay** (`POST /auto-post/publish`) hoặc **Hẹn giờ đăng** (`POST /auto-post/schedule` kèm thời điểm `scheduledAt`).
3. Worker theo lịch gọi Meta Graph API để xuất bản bài viết, lưu chi tiết kết quả vào `AutoPostPublishLog` & `AutoPostApiLog`.
4. Nếu đăng lỗi do mạng/token: dùng `POST /auto-post/posts/:id/retry`; theo dõi tương tác thực tế qua `GET /auto-post/facebook/meta-metrics`.

5. Thư viện bài hỗ trợ danh sách/chi tiết/sửa/xóa, hủy lịch, chọn lại nội dung để đăng; mỗi Fanpage có kết quả riêng. Kết nối quản trị trực tiếp qua MetaFanpageController là nhánh riêng có status/posts, kiểm tra điều kiện service trước khi xuất bản.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

Bổ sung 12/12/2026: có thể nhận nội dung nháp qua bridge của [FLOW-086](./FLOW-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md). Chuyển nháp không tự chọn Fanpage, tải mọi media riêng hoặc gọi publish; điều kiện kênh/quyền/lịch của Flow này vẫn phải đủ.

* **Đầu vào (Input)**: Nội dung, media, danh sách `fanpageIds`, lịch đăng.
* **Đầu ra (Output)**: Bài viết đã xuất bản trên Fanpage kèm log và chỉ số tương tác.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Kiểm tra quyền Fanpage còn hiệu lực trước khi publish; hỗ trợ hủy lịch trước giờ đăng (`schedule/:id/cancel`).

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-041 (Chuyển bài tương tác tốt thành bài chạy Ads)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/auto-post`, `/content`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/auto-post/status` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L57) |
| `POST /api/v1/auto-post/ai/generate` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L63) |
| `POST /api/v1/auto-post/ai/rewrite` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L69) |
| `POST /api/v1/auto-post/media/upload` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L75) |
| `POST /api/v1/auto-post/drafts` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L86) |
| `PUT /api/v1/auto-post/posts/:id` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L92) |
| `GET /api/v1/auto-post/posts` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L102) |
| `GET /api/v1/auto-post/posts/:id` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L111) |
| `DELETE /api/v1/auto-post/posts/:id` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L117) |
| `POST /api/v1/auto-post/publish` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L123) |
| `POST /api/v1/auto-post/schedule` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L129) |
| `POST /api/v1/auto-post/schedule/:id/cancel` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L135) |
| `POST /api/v1/auto-post/posts/:id/retry` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L141) |
| `GET /api/v1/auto-post/facebook/meta-metrics` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L155) |
| `GET /api/v1/meta-fanpage/status` | [apps/api/src/meta-fanpage/meta-fanpage.controller.ts](../../apps/api/src/meta-fanpage/meta-fanpage.controller.ts#L16) |
| `POST /api/v1/meta-fanpage/posts` | [apps/api/src/meta-fanpage/meta-fanpage.controller.ts](../../apps/api/src/meta-fanpage/meta-fanpage.controller.ts#L22) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/worker/src/processors/auto-post.ts](../../apps/worker/src/processors/auto-post.ts)
- [apps/api/src/content-marketing/content-publish-tracking.service.ts](../../apps/api/src/content-marketing/content-publish-tracking.service.ts)
- [apps/api/src/marketing-autopilot/orchestrator/marketing-autopilot-execution-engine.service.ts](../../apps/api/src/marketing-autopilot/orchestrator/marketing-autopilot-execution-engine.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-040](../Test-Design/flows/TD-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-039](./FLOW-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md) | [Mục lục Flow](./README.md) | [FLOW-041 →](./FLOW-041-quan-ly-quang-cao-ai.md)
