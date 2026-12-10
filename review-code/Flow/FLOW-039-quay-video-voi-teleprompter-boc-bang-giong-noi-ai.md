# [FLOW-039] Quay Video với Teleprompter & Bóc băng Giọng nói AI (Video Transcription)

> **Tầng nghiệp vụ**: TẦNG 9: SÁNG TẠO NỘI DUNG, TELEPROMPTER & TỰ ĐỘNG ĐĂNG BÀI  
> **Mã định danh**: FLOW-039; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-038 (Có kịch bản nội dung) & FLOW-011 (Credit AI).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Nhà sáng tạo nội dung / Chuyên gia / Chủ Spa

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/teleprompter`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `ContentTeleprompterSource`, `ContentTeleprompterRecording`, `VideoTranscription`, `VideoTranscriptionGlossary`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. **Quay Video Teleprompter**: Đưa kịch bản vào `/teleprompter` (hoặc nhờ AI viết lại cho văn nói qua `teleprompter/rewrite`). Mở camera quay video với chữ chạy trên màn hình và tải bản ghi an toàn qua signed download URL.
2. **Bóc băng Video AI**: Nhập link video hoặc tải video lên (`POST /video-transcriptions`, kiểm tra trước bằng `probe-url`).
3. Hệ thống chia nhỏ âm thanh, dùng từ điển chuyên ngành (`VideoTranscriptionGlossary`) để chuyển giọng nói thành văn bản chính xác cao (hỗ trợ `retry-chunk` nếu đoạn lỗi) và cho phép tải bản chép lời (`download-transcript`).

4. Kịch bản teleprompter có nguồn theo tenant, tải nguồn/signed URL theo kiểm tra quyền; bản ghi và lịch sử trên trình duyệt cần phân biệt với file đã lưu trên server. Bóc băng là job có trạng thái, glossary và download/retry theo đúng API tại mục 8.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Kịch bản văn bản hoặc Video/URL cần bóc băng.
* **Đầu ra (Output)**: Video hoàn chỉnh & Bản transcript văn bản tái sử dụng cho bài viết/KB.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Signed URL có chữ ký hết hạn cho file video quay; xử lý nền theo chunk với cơ chế retry/cancel.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-040 (Đăng video lên mạng xã hội), FLOW-047 (Nạp transcript vào Kho tri thức RAG)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/content-marketing`, `/teleprompter`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `POST /api/v1/content-marketing/analyze-video` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L167) |
| `POST /api/v1/content-marketing/teleprompter/rewrite` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L277) |
| `POST /api/v1/content-marketing/teleprompter-source` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L282) |
| `GET /api/v1/content-marketing/teleprompter-source/:id` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L290) |
| `GET /api/v1/content-marketing/teleprompter-signed/:id` | [apps/api/src/content-marketing/teleprompter-signed-download.controller.ts](../../apps/api/src/content-marketing/teleprompter-signed-download.controller.ts#L11) |
| `POST /api/v1/video-transcriptions` | [apps/api/src/video-transcription/video-transcription.controller.ts](../../apps/api/src/video-transcription/video-transcription.controller.ts#L45) |
| `POST /api/v1/video-transcriptions/probe-url` | [apps/api/src/video-transcription/video-transcription.controller.ts](../../apps/api/src/video-transcription/video-transcription.controller.ts#L76) |
| `GET /api/v1/video-transcriptions/glossary` | [apps/api/src/video-transcription/video-transcription.controller.ts](../../apps/api/src/video-transcription/video-transcription.controller.ts#L81) |
| `GET /api/v1/video-transcriptions/:id` | [apps/api/src/video-transcription/video-transcription.controller.ts](../../apps/api/src/video-transcription/video-transcription.controller.ts#L86) |
| `GET /api/v1/video-transcriptions/:id/download-video` | [apps/api/src/video-transcription/video-transcription.controller.ts](../../apps/api/src/video-transcription/video-transcription.controller.ts#L91) |
| `GET /api/v1/video-transcriptions/:id/download-transcript` | [apps/api/src/video-transcription/video-transcription.controller.ts](../../apps/api/src/video-transcription/video-transcription.controller.ts#L100) |
| `PATCH /api/v1/video-transcriptions/:id` | [apps/api/src/video-transcription/video-transcription.controller.ts](../../apps/api/src/video-transcription/video-transcription.controller.ts#L110) |
| `POST /api/v1/video-transcriptions/:id/retry` | [apps/api/src/video-transcription/video-transcription.controller.ts](../../apps/api/src/video-transcription/video-transcription.controller.ts#L119) |
| `POST /api/v1/video-transcriptions/:id/cancel` | [apps/api/src/video-transcription/video-transcription.controller.ts](../../apps/api/src/video-transcription/video-transcription.controller.ts#L124) |
| `POST /api/v1/video-transcriptions/:id/retry-chunk` | [apps/api/src/video-transcription/video-transcription.controller.ts](../../apps/api/src/video-transcription/video-transcription.controller.ts#L129) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/worker/src/processors/video-transcription.ts](../../apps/worker/src/processors/video-transcription.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-039](../Test-Design/flows/TD-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [Mục lục Flow](./README.md) | [FLOW-040 →](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md)
