# [FLOW-081] Chấm SEO, tự sửa bài, internal link và hình ảnh

> Rà soát source ngày 12/12/2026; thao tác biên tập trên Content SEO.

## 1. Điều kiện tiên quyết

Đăng nhập; có keyword/HTML/metadata. Chấm điểm quy tắc không bắt buộc gọi AI; autofix cần provider FLOW-078. Xuất bản cần FLOW-079 riêng.

## 2. Tác nhân

Người biên tập, scorer cục bộ/server, LLM và nguồn link/hình trong service.

## 3. Thành phần hệ thống

[Scorer API](../../apps/api/src/content-ai/content-ai-seo-scorer.ts), [scorer UI](../../apps/web/src/components/content-seo/seo-score-local.ts), [editor](../../apps/web/src/components/content-seo/content-editor.tsx), [step modals](../../apps/web/src/components/content-seo/step-modals.tsx), ContentAiService.

## 4. Quy trình

1. Đọc tiêu đề, slug, meta, từ khóa, nội dung; chấm theo tập quy tắc, hiển thị lỗi và thống kê.
2. Chọn autofix để tạo HTML/metadata đề xuất; xem nội dung thực tế sau sửa và tính lại điểm, không mặc định điểm tăng là chất lượng hoặc thứ hạng tăng.
3. Gợi ý internal link từ nguồn website/dự án/nguồn được service hỗ trợ; người dùng chọn URL và anchor trước khi áp dụng.
4. Tìm/chọn ảnh, chèn vào bài hoặc chọn ảnh đại diện. Theo dõi URL/alt/caption, kích thước và yêu cầu ảnh trước đăng nếu cấu hình bật.
5. Lưu bản đã biên tập vào project FLOW-080; xuất bản là hành động riêng FLOW-079.

## 5. Input / output

Input: keyword/title/slug/meta/content, nguồn link và lựa chọn ảnh. Output: score/rule results, HTML sửa, danh sách link/ảnh và nội dung sau áp dụng.

## 6. Ngoại lệ và giới hạn

Điểm là heuristic nội bộ, không chứng minh Google index/ranking, không xác nhận bản quyền ảnh. Cần đối chiếu hai scorer trên cùng fixture; xác minh HTML/link/ảnh an toàn, ảnh lỗi và provider lỗi không ghi đè nội dung đã lưu ngoài yêu cầu. Không xem local preview là đã publish.

## 7. Liên quan

FLOW-080 (bài đơn), FLOW-082 (hàng loạt), FLOW-083 (bài cũ), FLOW-079 (xuất bản). Không đồng nhất với kiểm duyệt quảng cáo FLOW-085.

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/content-seo`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `POST /api/v1/content-ai/seo-score` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L259) |
| `POST /api/v1/content-ai/seo-autofix` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L265) |
| `POST /api/v1/content-ai/internal-links/suggest` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L271) |
| `POST /api/v1/content-ai/internal-links/apply` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L277) |
| `POST /api/v1/content-ai/web-images/search` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L283) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/api/src/content-ai/content-ai.service.ts](../../apps/api/src/content-ai/content-ai.service.ts)
- [apps/api/src/content-ai/content-ai-llm.service.ts](../../apps/api/src/content-ai/content-ai-llm.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

## 9. Test design

[TD-081](../Test-Design/flows/TD-081-content-seo-cham-diem-sua-bai-link-anh.md). Case mới chưa có adapter tự động.
