# Đối chiếu phiên bản đang phục vụ aibeego.com

> Cập nhật 17:00 ngày 14/12/2026: source mới f7f13439 đã deploy thành công; xem [báo cáo phát hành source](source-release-dev-2026-12-14.md). Nội dung bên dưới là ghi nhận của đợt kiểm tra/triển khai trước đó.

Thời điểm: 2026-12-14T16:16:02+07:00.

## Kết luận

Website đang đi vào K3s đúng như cấu hình CI/CD. Tuy nhiên, bản ứng dụng được triển khai chưa bao gồm các thay đổi tính năng hiện có trong workspace chính. Nhánh origin/dev được tạo từ nền source đã commit 844028f07dea1e952d053b4305f07e00156374cc, sau đó thêm 9 commit triển khai/kiểm thử; các thay đổi ứng dụng chưa commit trong workspace không được đưa vào release. Báo cáo triển khai hạ tầng thành công trước đó không đồng nghĩa phiên bản ứng dụng mới nhất của workspace đã được triển khai.

## Bằng chứng đọc trực tiếp

- DNS aibeego.com: 116.118.45.72.
- Host Nginx upstream: 10.41.0.1:32080 (K3s).
- GET /login qua domain công khai, curl --resolve tới VPS và private K3s ingress cùng trả HTTP 200, 11902 bytes, SHA256 16e5ff5d6b1fc6d6a86b401924ff3879535c7c9bdc79d51d32734864ef3724b1.
- API 2 Ready, Web 2 Ready, Worker 1 Ready; cả ba deployment có annotation commit 7595cc4f7b5714855945bebf42de9c392f372425.
- GitHub origin/dev cùng SHA 7595cc4f7b5714855945bebf42de9c392f372425. [Run 49245062369, attempt 3](https://github.com/xuanluong778/aibeego/actions/runs/49245062369) completed/success.
- Manifest route trong Web Pod đang chạy không có route chứa content-seo.
- Trang /login được server trả cache-control: private, no-cache, no-store, max-age=0, must-revalidate. Chưa kiểm tra cache/profile trình duyệt của người dùng; bằng chứng source thiếu đã đủ giải thích vì sao tính năng mới chưa có trên server.

## Các file có ở workspace nhưng không có ở origin/dev

| File | Workspace | origin/dev |
|---|---|---|
| apps/web/src/app/(app)/content-seo/page.tsx | Có | Không |
| apps/web/src/components/content-marketing/content-ads-studio/content-ads-studio.tsx | Có | Không |
| apps/api/src/content-ai/content-ai.module.ts | Có | Không |
| apps/api/src/seo-settings/seo-settings.module.ts | Có | Không |
| apps/api/src/platform-admin/admin-gifts.service.ts | Có | Không |

Workspace chính đang ở branch feat/port-fanpage-chatbot-cskh, HEAD 844028f0; git status --porcelain --untracked-files=all ghi nhận 878 đường dẫn (263 tracked/staged entries, 615 untracked) lúc kiểm tra, gồm code, tài liệu, artifact deploy và file ZIP backup. Không được hiểu toàn bộ 878 đường dẫn đều là source cần phát hành. Cần chọn source, dependency và migration của phiên bản muốn phát hành, kết hợp với các sửa lỗi K3s đã có trước khi push origin/dev.

## Phạm vi lượt kiểm tra này

Đây là audit chỉ đọc trên VPS/GitHub/source, không phải lượt test tự động. Không chạy thêm suite Test Lab và không dùng kết quả CI trước đây để nghiệm thu các tính năng mới chưa có trong image. Không thay Nginx, restart Pod, đổi image, push code, sửa DB hoặc uploads trong lượt kiểm tra. Chỉ cập nhật tài liệu local. Chưa triển khai bổ sung tính năng mới.
