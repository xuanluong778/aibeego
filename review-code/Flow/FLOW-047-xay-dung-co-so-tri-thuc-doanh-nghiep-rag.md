# [FLOW-047] Xây dựng Cơ sở Tri thức Doanh nghiệp RAG (Multi-source Ingest & Embedding)

> **Tầng nghiệp vụ**: TẦNG 12: CƠ SỞ TRI THỨC RAG, CHATBOT CSKH & TRỢ LÝ AI NỘI BỘ  
> **Mã định danh**: FLOW-047; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-007 (Tổ chức) & FLOW-011 (Ví Credit AI cho quá trình Embedding).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Quản lý kiến thức / Đào tạo Bot

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/knowledge-base`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Shared Utils & Models**: `rag-source-collect.ts`, `rag-website-markdown.ts`, `ssrf-fetch.ts`, `RagKnowledgeBase`, `RagKbSource`, `RagKbDocument`, `RagKbChunk`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Tạo Kho tri thức (`POST /rag-kb`) hoặc xem/xuất markdown tổng hợp (`export.md`).
2. Nạp dữ liệu đa nguồn (`RagKbSource` & `RagKbDocument`): (1) Nhập văn bản thuần (`import/text`), (2) Tải file tài liệu PDF/DOCX/TXT (`import/file`), (3) Cào nội dung website chuyển sang Markdown sạch (`import/url` qua `rag-website-markdown.ts` & `ssrf-fetch.ts`), hoặc đồng bộ từ Fanpage/Zalo OA.
3. Hệ thống tách tài liệu thành các đoạn ngữ nghĩa (`RagKbChunk`), gọi OpenAI Embedding tạo vector và lưu chỉ mục.
4. Hỗ trợ đồng bộ lại nguồn (`sources/:sourceId/sync`), đánh chỉ mục lại (`reindex`), kiểm thử truy vấn ngữ nghĩa (`POST /rag-kb/search` với phạm vi KB trong body) và gán cho Chatbot qua API tại mục 8.

5. CRUD nguồn/tài liệu và nạp lại/reindex/export là các bước độc lập; theo dõi job ingest/sync và kiểm thử search trước khi gắn KB cho bot. Phân biệt KB RAG `/rag-kb` với kho knowledge cũ bên `/chatbot-cskh/knowledge`.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: File tài liệu, URL website, văn bản FAQ, nguồn đồng bộ.
* **Đầu ra (Output)**: Kho vector `RagKbChunk` chính xác cao làm nền tảng trả lời chống bịa đặt (grounding).

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Bảo vệ SSRF tuyệt đối khi nhập URL ngoài; dọn dẹp tài liệu/chunk mồ côi khi xóa source.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-048, FLOW-049, FLOW-027 (Chatbot trên Landing Page)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/knowledge-base`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/rag-kb/facebook-pages` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L43) |
| `GET /api/v1/rag-kb/:id/export.md` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L48) |
| `GET /api/v1/rag-kb/:id/sources` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L61) |
| `POST /api/v1/rag-kb/:id/sources` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L66) |
| `POST /api/v1/rag-kb/:id/sources/:sourceId/sync` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L75) |
| `PATCH /api/v1/rag-kb/:id/sources/:sourceId` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L84) |
| `DELETE /api/v1/rag-kb/:id/sources/:sourceId` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L94) |
| `GET /api/v1/rag-kb` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L103) |
| `POST /api/v1/rag-kb` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L108) |
| `POST /api/v1/rag-kb/search` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L113) |
| `GET /api/v1/rag-kb/chatbots` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L118) |
| `GET /api/v1/rag-kb/zalo-oas` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L123) |
| `PATCH /api/v1/rag-kb/chatbots/:botId` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L128) |
| `POST /api/v1/rag-kb/chatbots/:botId/consolidate` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L137) |
| `PATCH /api/v1/rag-kb/zalo-oas/:connectionId` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L142) |
| `GET /api/v1/rag-kb/:id` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L151) |
| `PATCH /api/v1/rag-kb/:id` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L156) |
| `DELETE /api/v1/rag-kb/:id` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L161) |
| `POST /api/v1/rag-kb/:id/reindex` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L166) |
| `POST /api/v1/rag-kb/:id/import/text` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L171) |
| `POST /api/v1/rag-kb/:id/import/url` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L180) |
| `POST /api/v1/rag-kb/:id/import/file` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L189) |
| `GET /api/v1/rag-kb/:id/documents/:docId` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L200) |
| `PATCH /api/v1/rag-kb/:id/documents/:docId` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L209) |
| `GET /api/v1/rag-kb/:id/documents/:docId/download` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L219) |
| `DELETE /api/v1/rag-kb/:id/documents/:docId` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L232) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/worker/src/processors/rag-source-sync.ts](../../apps/worker/src/processors/rag-source-sync.ts)
- [apps/worker/src/processors/rag-website-summary.ts](../../apps/worker/src/processors/rag-website-summary.ts)
- [apps/worker/src/schedulers/register-jobs.ts](../../apps/worker/src/schedulers/register-jobs.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-047](../Test-Design/flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [Mục lục Flow](./README.md) | [FLOW-048 →](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md)
