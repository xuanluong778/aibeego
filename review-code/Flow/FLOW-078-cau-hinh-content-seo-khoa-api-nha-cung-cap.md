# [FLOW-078] Cấu hình Content SEO: khóa API, nhà cung cấp AI và tùy chọn

> Rà soát source ngày 12/12/2026. Mã tham chiếu, không phải thứ tự chạy. Có code không đồng nghĩa đã kiểm thử hoặc đang chạy đúng trên production.

## 1. Điều kiện tiên quyết

Đăng nhập FLOW-004; schema SEO hiện hành của FLOW-002. Muốn sinh nội dung cần khóa của nhà cung cấp được hỗ trợ hoặc cấu hình môi trường phù hợp. Không mặc định mọi thao tác Content SEO đi qua ví credit FLOW-011.

## 2. Tác nhân

Người dùng cấu hình SEO của chính mình; ContentAiLlmService chọn khóa và gọi provider.

## 3. Thành phần hệ thống

- Màn hình `/settings?tab=websites`, các mục khóa API, nhà cung cấp AI, email và hệ thống.
- [SeoSettingsService](../../apps/api/src/seo-settings/seo-settings.service.ts), [LLM service](../../apps/api/src/content-ai/content-ai-llm.service.ts), [UI settings](../../apps/web/src/components/seo-settings/seo-settings-view.tsx).
- Dữ liệu `SeoUserApiKey`, `SeoAiProviderPref`, `SeoUserSetting`; secret mã hóa bằng [seo-crypto.util.ts](../../apps/api/src/seo-settings/seo-crypto.util.ts).

## 4. Quy trình

1. Đọc bootstrap, cấu hình hiện tại và quyền hiển thị của UI.
2. Thêm khóa với provider, tên gợi nhớ, ưu tiên, giới hạn/ngày; kiểm tra, bật/tắt, sửa hoặc xóa khóa.
3. Chọn provider mặc định và tùy chọn pipeline. LLM service giải quyết khóa theo người dùng, thứ tự ưu tiên và fallback được code hỗ trợ; một yêu cầu có thể thử nhiều khóa khi provider lỗi.
4. Lưu tùy chọn email/hệ thống/Search Console. Việc lưu measurement/property URL không phải bằng chứng đã xác thực Google hoặc gửi báo cáo.
5. Dùng cấu hình khi viết bài FLOW-080, tối ưu FLOW-081, viết hàng loạt FLOW-082 và hỗ trợ skill/topical map FLOW-084.

## 5. Input / output

Input: provider/key, dailyLimit, priority, enabled, provider preference, JSON tùy chọn. Output: cấu hình và trạng thái kiểm tra, khóa được che; hoặc lỗi provider được trả về. Không đưa secret vào tài liệu/evidence.

## 6. Ngoại lệ và giới hạn

- JWT và phạm vi `userId` của các method phải được kiểm tra; không suy từ nút ẩn trong UI thành bảo vệ API.
- Không có khóa hợp lệ, vượt giới hạn, provider lỗi hoặc rỗng phải phân biệt với sinh nội dung thành công.
- Bộ đếm dùng khóa/ngày và fallback của LLM riêng không mặc định là reserve/commit credit nền tảng. Muốn khẳng định phí thực cần test riêng.

## 7. Liên quan

FLOW-006 (cài đặt chung), FLOW-079 (website), FLOW-080–084 (SEO). Chuỗi này không bắt buộc phải mua quảng cáo hoặc kết nối Meta.

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/settings`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/seo-settings/health` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L27) |
| `GET /api/v1/seo-settings/bootstrap` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L32) |
| `POST /api/v1/seo-settings/api-keys/verify` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L38) |
| `POST /api/v1/seo-settings/api-keys` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L44) |
| `PATCH /api/v1/seo-settings/api-keys/:id` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L50) |
| `DELETE /api/v1/seo-settings/api-keys/:id` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L60) |
| `POST /api/v1/seo-settings/api-keys/:id/test` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L66) |
| `PATCH /api/v1/seo-settings/ai-provider` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L72) |
| `PATCH /api/v1/seo-settings/preferences` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L182) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/api/src/content-ai/content-ai-llm.service.ts](../../apps/api/src/content-ai/content-ai-llm.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

## 9. Test design

[TD-078](../Test-Design/flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md). Case mới DESIGNED / NOT_IMPLEMENTED; chưa chạy nghiệp vụ trong đợt rà soát này.
