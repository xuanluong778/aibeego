# [FLOW-038] Sáng tạo Nội dung AI, Giọng văn Cá nhân & Kiểm duyệt Chính sách Facebook

> **Tầng nghiệp vụ**: TẦNG 9: SÁNG TẠO NỘI DUNG, TELEPROMPTER & TỰ ĐỘNG ĐĂNG BÀI  
> **Mã định danh**: FLOW-038; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-007 (`BusinessProfile`), FLOW-011 (Ví Credit AI).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Content Marketer / Chuyên gia / AI Writer

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/content-marketing`, `/content`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `ContentIndustry`, `ContentMarketingPreference`, `ContentOpinionVoiceProfile`.

- [Form quan điểm](../../apps/web/src/components/content-marketing/personal-opinion-form.tsx), [chủ đề/gợi ý cục bộ](../../apps/web/src/lib/opinion-topic-themes.ts), [controller nội dung](../../apps/api/src/content-marketing/content-marketing.controller.ts).

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Thiết lập Ngành hàng (`ContentIndustry`, `ContentMarketingPreference`) và Hồ sơ giọng văn (`ContentOpinionVoiceProfile`) để AI viết đúng văn phong thương hiệu.
2. Sinh nội dung chuyên sâu (`generate-advanced`), bài chia sẻ quan điểm (`opinion/generate`), gợi ý tiêu đề/CTA, chấm điểm chất lượng bài viết (`score`, `opinion/score-naturalness`).
3. Phân tích URL quảng cáo đối thủ/tham khảo (`ad-url-analyze` an toàn SSRF).
4. Trước khi đăng/chạy ads: chạy công cụ **Kiểm tra Chính sách Facebook** (`facebook-policy/check`, `analyze-media`) phát hiện từ ngữ/hình ảnh vi phạm và viết lại an toàn (`facebook-policy/rewrite`).

5. Form quan điểm cá nhân có nhóm chủ đề, chủ đề con/ngẫu nhiên, clip hoặc câu chuyện đời sống, chọn số tiêu đề và chọn tiêu đề trước khi sinh bài; đổi ngữ cảnh cần reset lựa chọn liên quan. Một số gợi ý tiêu đề được tạo cục bộ bằng suggestOpinionTitlesLocal, không mặc định mọi nút gợi ý đều gọi AI/tốn credit.
6. Các thao tác riêng gồm phân tích câu chuyện/quan điểm, gợi ý ý tưởng/tiêu đề cá nhân, lưu voice profile, viết lại/CTA/titles cho bài nâng cao. Phân tích ad URL có job ID, tải trạng thái và hủy; chờ kết quả trước khi dùng làm ngữ cảnh bài.
7. Quản trị ngành hàng có danh sách/thêm/sửa/ẩn dành cho quyền quản trị của controller; khác lựa chọn industry preference của người dùng.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Chủ đề, ngành hàng, giọng văn, hoặc URL/media cần kiểm duyệt.
* **Đầu ra (Output)**: Bài viết hoàn chỉnh đạt chuẩn chính sách quảng cáo Facebook.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Tiêu thụ credit qua cơ chế Reserve-Commit; bảo vệ SSRF khi fetch URL media ngoài (`facebook-policy-ssrf-fetch.ts`).

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-039 (Đưa vào Teleprompter quay video), FLOW-040 (Đăng bài Fanpage), FLOW-041 (Chạy Ads)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/content`, `/content-marketing`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/content-marketing/status` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L78) |
| `GET /api/v1/content-marketing/industries` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L83) |
| `POST /api/v1/content-marketing/industry-suggestions` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L88) |
| `GET /api/v1/content-marketing/industry-preference` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L93) |
| `PUT /api/v1/content-marketing/industry-preference` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L98) |
| `GET /api/v1/content-marketing/admin/industries` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L106) |
| `POST /api/v1/content-marketing/admin/industries` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L112) |
| `PATCH /api/v1/content-marketing/admin/industries/:id` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L118) |
| `POST /api/v1/content-marketing/admin/industries/:id/hide` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L124) |
| `POST /api/v1/content-marketing/generate-advanced` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L131) |
| `POST /api/v1/content-marketing/advanced/rewrite` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L137) |
| `POST /api/v1/content-marketing/advanced/optimize-cta` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L143) |
| `POST /api/v1/content-marketing/advanced/titles` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L149) |
| `POST /api/v1/content-marketing/advanced/suggest-field` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L155) |
| `POST /api/v1/content-marketing/generate` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L161) |
| `POST /api/v1/content-marketing/check-policy` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L173) |
| `POST /api/v1/content-marketing/score` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L179) |
| `POST /api/v1/content-marketing/rewrite` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L185) |
| `POST /api/v1/content-marketing/suggest-insights` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L191) |
| `POST /api/v1/content-marketing/suggest-cta` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L197) |
| `POST /api/v1/content-marketing/ad-url-analyze` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L203) |
| `GET /api/v1/content-marketing/ad-url-analyze/:id` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L208) |
| `POST /api/v1/content-marketing/ad-url-analyze/:id/cancel` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L213) |
| `POST /api/v1/content-marketing/suggest-personal-ideas` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L219) |
| `POST /api/v1/content-marketing/suggest-personal-titles` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L225) |
| `POST /api/v1/content-marketing/analyze-opinion-story` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L231) |
| `POST /api/v1/content-marketing/opinion/analyze` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L237) |
| `POST /api/v1/content-marketing/opinion/generate` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L243) |
| `POST /api/v1/content-marketing/opinion/rewrite` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L249) |
| `POST /api/v1/content-marketing/opinion/score-naturalness` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L254) |
| `POST /api/v1/content-marketing/opinion/suggest-field` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L259) |
| `GET /api/v1/content-marketing/opinion/voice-profile` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L264) |
| `PUT /api/v1/content-marketing/opinion/voice-profile` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L269) |
| `POST /api/v1/content-marketing/facebook-policy/check` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L296) |
| `POST /api/v1/content-marketing/facebook-policy/rewrite` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L302) |
| `POST /api/v1/content-marketing/facebook-policy/import-url` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L307) |
| `POST /api/v1/content-marketing/facebook-policy/analyze-media` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L313) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/worker/src/processors/ad-url-analyze.ts](../../apps/worker/src/processors/ad-url-analyze.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-038](../Test-Design/flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-037](./FLOW-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md) | [Mục lục Flow](./README.md) | [FLOW-039 →](./FLOW-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md)
