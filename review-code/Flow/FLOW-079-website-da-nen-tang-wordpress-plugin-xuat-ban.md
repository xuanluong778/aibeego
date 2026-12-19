# [FLOW-079] Website đa nền tảng, ghép nối plugin và xuất bản WordPress

> Rà soát source ngày 12/12/2026; phân biệt lưu website và tích hợp đăng bài thực tế.

## 1. Điều kiện tiên quyết

FLOW-004 và schema SEO. Lưu website ngoài WordPress chỉ cần thông tin URL theo validation. Đăng WordPress cần site của người dùng, nội dung và Application Password/username hoặc cấu hình Plugin HMAC hợp lệ.

## 2. Tác nhân

Người dùng, chủ website WordPress, plugin MAZ SEO và API SEO/ContentAiService.

## 3. Thành phần hệ thống

- `/settings?tab=websites#publishing`, `#wordpress-plugin`; nút đăng trong `/content-seo`.
- [Publishing UI](../../apps/web/src/components/seo-settings/publishing-section.tsx), [settings service](../../apps/api/src/seo-settings/seo-settings.service.ts), [plugin controller](../../apps/api/src/seo-settings/wordpress-plugin.controller.ts), [publish service](../../apps/api/src/content-ai/content-ai.service.ts).
- `SeoPublishingSite`, cấu hình ghép nối trong `SeoUserSetting`, project/schedule/snapshot tham chiếu site.

## 4. Quy trình

1. Thêm website; chọn WordPress, Shopify, Haravan, Webcake, Wix, Webflow, Sapo hoặc Website khác.
2. Ngoài WordPress: lưu URL để quản lý, trạng thái cảnh báo/đăng thủ công; không cần token và chưa có connector đăng tự động. Kiểm tra URL không phải xác thực quyền xuất bản.
3. WordPress: nhập tài khoản/Application Password hoặc tải/cài MAZ SEO rồi ghép nối theo controller. Kiểm tra REST/HMAC, danh mục và trạng thái plugin trước khi đăng.
4. Popup chỉ đóng bằng X; click nền/Escape/lưu không đóng. Lưu mới chuyển sang sửa cùng ID; để trống credential khi sửa WP giữ khóa cũ. Kiểm tra đang chạy thì nút X bị khóa.
5. Đăng bài từ Content SEO: chọn site, danh mục, trạng thái draft/publish/future theo DTO. Service chọn nhánh Plugin HMAC hoặc REST; tải media/metadata theo nhánh hỗ trợ, lưu remote ID/URL và trạng thái cục bộ khi thành công.
6. Khi có `wpPostId`, cập nhật bài đích theo ID thay vì tự hiểu mọi lần lưu là tạo bài mới. Lịch và hàng loạt đi qua FLOW-082; khôi phục qua FLOW-083.

## 5. Input / output

Input: platform, name, siteUrl, credential chỉ với WP; siteId/projectId/wpPostId, HTML, metadata và postStatus. Output: site đã lưu hoặc kết quả remote ID/URL/status; lỗi kết nối/xuất bản không được coi là đã đăng.

## 6. Ngoại lệ và giới hạn

- Đọc/sửa/xóa site theo chủ sở hữu; secret được mã hóa và không đưa vào response công khai.
- URL/fetch/redirect tuân thủ safe-fetch và cấu hình môi trường hiện hành; không bỏ kiểm tra khi tải ảnh hoặc plugin.
- Bài draft không đồng nghĩa live. Timeout sau khi provider có thể đã tạo bài cần đối soát remote trước retry; không khẳng định mọi nhánh REST có exactly-once.
- Download plugin/public callback có contract riêng; không ép JWT vào mọi operation trong test.

## 7. Liên quan

FLOW-078, FLOW-080, FLOW-082, FLOW-083. Kết nối website không phụ thuộc FLOW-013 Meta Fanpage.

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/settings`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `POST /api/v1/content-ai/publish-wordpress` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L289) |
| `GET /api/v1/seo-settings/bootstrap` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L32) |
| `POST /api/v1/seo-settings/publishing-sites/test-connection` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L148) |
| `POST /api/v1/seo-settings/publishing-sites` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L154) |
| `PATCH /api/v1/seo-settings/publishing-sites/:id` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L160) |
| `DELETE /api/v1/seo-settings/publishing-sites/:id` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L170) |
| `POST /api/v1/seo-settings/publishing-sites/:id/verify` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L176) |
| `GET /api/v1/wordpress-plugin/download` | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../apps/api/src/seo-settings/wordpress-plugin.controller.ts#L15) |
| `POST /api/v1/wordpress-plugin/pairing-code` | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../apps/api/src/seo-settings/wordpress-plugin.controller.ts#L46) |
| `POST /api/v1/wordpress-plugin/pair` | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../apps/api/src/seo-settings/wordpress-plugin.controller.ts#L52) |
| `GET /api/v1/wordpress-plugin/entitlement` | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../apps/api/src/seo-settings/wordpress-plugin.controller.ts#L62) |
| `POST /api/v1/wordpress-plugin/updates/check` | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../apps/api/src/seo-settings/wordpress-plugin.controller.ts#L67) |
| `POST /api/v1/wordpress-plugin/publish-guard/intent-checks` | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../apps/api/src/seo-settings/wordpress-plugin.controller.ts#L73) |
| `GET /api/v1/wordpress-plugin/publish-guard/intent-checks/:jobId` | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../apps/api/src/seo-settings/wordpress-plugin.controller.ts#L79) |
| `POST /api/v1/wordpress-plugin/disconnect` | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../apps/api/src/seo-settings/wordpress-plugin.controller.ts#L83) |
| `POST /api/v1/wordpress-plugin/connections/:siteId/revoke` | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../apps/api/src/seo-settings/wordpress-plugin.controller.ts#L89) |
| `POST /api/v1/wordpress-plugin/ai-seo/suggestions` | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../apps/api/src/seo-settings/wordpress-plugin.controller.ts#L96) |
| `GET /api/v1/wordpress-plugin/ai-seo/suggestions/:jobId` | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../apps/api/src/seo-settings/wordpress-plugin.controller.ts#L102) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/api/src/content-ai/content-ai.service.ts](../../apps/api/src/content-ai/content-ai.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

## 9. Test design

[TD-079](../Test-Design/flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md). Evidence kiểm thử popup lịch sử được ghi riêng ở [release website](../../deploy/publishing-websites-20261212/README.md); không tự chuyển trạng thái test design mới thành PASSED.
