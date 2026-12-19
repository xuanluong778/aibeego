# [FLOW-086] Content Ads Studio: sửa bằng AI, tối ưu nội dung và chuyển bản nháp

> Rà soát source ngày 12/12/2026; không cam kết tăng chuyển đổi hoặc Meta duyệt.

## 1. Điều kiện tiên quyết

Đăng nhập đúng tenant/user và có input. Sửa lỗi được chọn cần check hiện tại; handoff cần check/input/assets đồng nhất và điều kiện kiểm duyệt đạt. Provider AI phục vụ viết lại; mẫu fallback phải có nhãn.

## 2. Tác nhân

Người viết, optimize/creative/offer service, repository Studio và công cụ đích Auto Post/Ads.

## 3. Thành phần hệ thống

[Optimize](../../apps/api/src/content-marketing/content-ads-studio/studio.optimize.ts), [creative](../../apps/api/src/content-marketing/content-ads-studio/studio.creative.ts), [offer](../../apps/api/src/content-marketing/content-ads-studio/studio.offer.ts), [handoff decision](../../apps/api/src/content-marketing/content-ads-studio/studio.results.ts), [draft inbox Ads](../../apps/web/src/components/content-marketing/content-ads-studio/studio-draft-inbox.tsx).

## 4. Quy trình

1. Chọn sửa toàn bài, headline/primaryText/CTA hoặc findings đã chọn; giữ bản gốc để so sánh. Selected repair chỉ sửa đúng span được chỉ định và dùng evidence hiện tại.
2. Tạo ba biến thể tối ưu hoặc năm mở đầu/ba CTA theo mục tiêu. Dựa vào fact/giá/thông tin đã cung cấp; không tạo số liệu hiệu quả hoặc khan hiếm giả.
3. Nhập quà tặng/khuyến mãi và điều kiện/thời hạn; xác nhận tính chính xác. Thay nội dung ưu đãi làm mất xác nhận; dữ liệu chưa xác nhận không được đưa vào đề xuất như fact.
4. Xem trước–sau, hủy hoặc áp dụng. Áp dụng đề xuất đổi input, kết quả check cũ không còn đủ; UI kiểm tra lại trước khi tiếp tục.
5. Copy/lưu version và mở lại trong TTL. Server handoff so hash và coverage, chặn high/prohibited/chưa kiểm tra đủ; review cần xác nhận đúng contract.
6. Chuyển sang Ads bằng `contentAdsDraft` để đọc bản nháp, hoặc Auto Post bằng bridge hiện hữu. Chọn media, tệp đích, tài khoản/campaign và thao tác publish nằm ở công cụ đích, không tự thực hiện bởi handoff.

```mermaid
flowchart LR
  C[Check hiện tại] --> A[Đề xuất AI / hook / CTA / offer]
  A --> D[So sánh và xác nhận áp dụng]
  D --> R[Kiểm tra lại]
  R --> G{Hash và risk/coverage hợp lệ?}
  G -->|Có| H[Bản nháp Ads / Auto Post]
  G -->|Không| C
```

## 5. Input / output

Input: input/options/findingIds/checkId, confirmed offer/handoff, target. Output: variants/hooks/CTAs/warnings, version/draft ID và kết quả check lại. Bản nháp không đồng nghĩa chiến dịch/bài đăng đã tạo trên provider.

## 6. Ngoại lệ và giới hạn

Check hết hạn, input/asset đổi hoặc check khác owner phải bị từ chối theo service. Guard dữ kiện không thay thế review con người hoặc test hiệu quả A/B. Không đưa ra điểm tăng chuyển đổi giả; template fallback phải được phân biệt AI. Handoff không tự tải toàn bộ tệp riêng sang kho media public.

## 7. Liên quan

FLOW-085 (check), FLOW-040 (Auto Post), FLOW-041 (Ads). FLOW-080/081 là luồng SEO riêng; không mặc định share project/version với Studio.

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/ads`, `/auto-post`, `/content`, `/content-marketing`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `POST /api/v1/content-marketing/content-ads-studio/optimize` | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts#L81) |
| `POST /api/v1/content-marketing/content-ads-studio/creative` | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts#L91) |
| `POST /api/v1/content-marketing/content-ads-studio/handoff` | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts#L96) |
| `POST /api/v1/content-marketing/content-ads-studio/versions` | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts#L105) |
| `GET /api/v1/content-marketing/content-ads-studio/versions/:id` | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts#L108) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/api/src/content-marketing/content-ads-studio/studio.service.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

## 9. Test design

[TD-086](../Test-Design/flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md). Case mới giữ DESIGNED/NOT_IMPLEMENTED; evidence regression trước chỉ là tài liệu tham khảo, chưa ánh xạ một-một.
