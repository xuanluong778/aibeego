# [FLOW-085] Content Ads Studio: kiểm tra văn bản, hình ảnh và video

> Rà soát source ngày 12/12/2026. Entry `/content?tab=create&section=facebook-check`. Kết quả hỗ trợ rà soát, không bảo đảm Meta phê duyệt.

## 1. Điều kiện tiên quyết

JWT hợp lệ, tenant/user đúng phạm vi; Redis/repository của Studio. AI cấu hình để review text/vision; media cần storage riêng, queue và ffmpeg/ffprobe cho video. Người dùng có thể kiểm tra chữ khi không có tệp; thiếu năng lực phải báo coverage chưa đầy đủ.

## 2. Tác nhân

Người viết quảng cáo, Studio UI/service, policy engine, AI vision/OCR và worker media riêng trong API.

## 3. Thành phần hệ thống

[Controller](../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts), [service](../../apps/api/src/content-marketing/content-ads-studio/studio.service.ts), [text](../../apps/api/src/content-marketing/content-ads-studio/studio.text.ts), [image](../../apps/api/src/content-marketing/content-ads-studio/studio.image.ts), [video](../../apps/api/src/content-marketing/content-ads-studio/studio.video.ts), [UI](../../apps/web/src/components/content-marketing/content-ads-studio/content-ads-studio.tsx).

Redis có TTL 24 giờ, queue `content-ads-studio-media-v1`, storage riêng ngoài public; không thêm bảng Prisma cho Studio.

## 4. Quy trình

1. Chọn quảng cáo Meta hoặc bài đăng Facebook. Nhập nội dung/sản phẩm/đối tượng/landing; URL dùng importer FacebookPolicy hiện hữu để lấy bản sao có thể chỉnh sửa.
2. Thêm ảnh/video, kiểm tra MIME/header/size, tạo asset ID/hash và enqueue. UI poll state/progress. Giới hạn source: tối đa 6 tệp, ảnh 10 MB, video 25 MB/180 giây.
3. Vision/OCR ảnh và lấy mẫu video định kỳ/đổi cảnh tối đa 24 frame. Có âm thanh chỉ phiên âm sau consent; transcript và OCR khung video giữ mốc thời gian.
4. Check hợp nhất text, OCR, transcript, quan sát ảnh/video, landing và ưu đãi; findings chỉ rõ bằng chứng và nguồn/quy tắc.
5. Hiển thị mức rủi ro độc lập coverage. Text không có lỗi không có nghĩa video/landing đã được kiểm tra. Provider timeout, media lỗi, sampling/âm thanh thiếu phải để lại cảnh báo/phạm vi chưa đủ.
6. Lưu check/hash theo toàn bộ input và asset; đọc lại cùng tenant/user. Chuyển sửa/kiểm tra lại FLOW-086, không tự đăng.

## 5. Input / output

Input: StudioInput, tệp và consent audio. Output: assets/progress, StudioCheck với policyVersion, inputHash, findings/severity, evidence/coverage và expiresAt. Phân biệt `no_findings`, `review`, `high`, `prohibited`, `incomplete`.

## 6. Ngoại lệ và giới hạn

JwtAuthGuard/TenantGuard và resource/rate guard theo từng route. Chặn đọc chéo cả user cùng tenant; TTL hết hạn không phục hồi bản nháp từ UI. Audio dùng pricing `video.transcribe` và paid-feature khi thực sự gọi STT; không mặc định kiểm tra chữ áp cùng phí. Media cleanup trong finally, không xóa upload public của tính năng khác.

Không có từ điển cố định chứng minh mọi câu cấm; cần ngữ cảnh. Video lấy mẫu không phải quét mọi frame. Nguồn policy chưa xác minh và quyền nhạc/ảnh/giấy phép cần ghi rõ giới hạn; không suy ra approved từ điểm số.

## 7. Liên quan

FLOW-038 giữ helper/drawer legacy; FLOW-086 dùng kết quả và bắt buộc kiểm tra lại sau thay đổi. FLOW-011 chỉ liên quan nhánh có định giá credit.

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/content`, `/content-marketing`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/content-marketing/content-ads-studio/capabilities` | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts#L52) |
| `POST /api/v1/content-marketing/content-ads-studio/assets` | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts#L55) |
| `GET /api/v1/content-marketing/content-ads-studio/assets/:id` | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts#L66) |
| `POST /api/v1/content-marketing/content-ads-studio/check` | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts#L69) |
| `GET /api/v1/content-marketing/content-ads-studio/checks/:id` | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts#L74) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/api/src/content-marketing/content-ads-studio/studio.service.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.service.ts)
- [apps/api/src/content-marketing/content-ads-studio/studio.video.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.video.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

## 9. Test design

[TD-085](../Test-Design/flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md). [Báo cáo triển khai/test lịch sử](../CONTENT-ADS-STUDIO-IMPLEMENTATION-20261212.md) có fixture/provider và giới hạn riêng; không tự ánh xạ tất cả case mới thành đã chạy.
