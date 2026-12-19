# [FLOW-077] Trang giới thiệu, chính sách, Meta thu hồi quyền và xóa dữ liệu

> Cập nhật theo source ngày 01/12/2026. Gồm các điểm vào công khai ngoài phân hệ có đăng nhập.

## 1. Điều kiện tiên quyết

Web/API được triển khai (FLOW-001). Callback Meta cần cấu hình xác thực ứng dụng theo code; không cần JWT người dùng cho callback công khai.

## 2. Tác nhân tham gia

Khách truy cập, người đọc chính sách, người dùng Facebook và Meta callback.

## 3. Thành phần hệ thống liên quan

- Trang `/`, `/privacy`, `/terms`, `/facebook-integration`, `/facebook/data-deletion`, `/facebook/data-deletion/status/[code]`.
- [AutoPostController](../../apps/api/src/auto-post/auto-post.controller.ts), [dịch vụ tuân thủ Meta](../../apps/api/src/auto-post/auto-post-meta-compliance.service.ts).

## 4. Quy trình thực hiện

1. Khách mở trang giới thiệu, đi đến đăng ký/đăng nhập và đọc điều khoản/chính sách riêng tư.
2. Trang hướng dẫn tích hợp Facebook mô tả quy trình kết nối; OAuth chọn Fanpage đi theo FLOW-013.
3. Meta gửi deauthorize hoặc data-deletion dạng signed request đến callback `/auto-post/facebook/...`; controller kiểm tra yêu cầu và gọi service xử lý kết nối/dữ liệu tích hợp tương ứng.
4. Data-deletion trả confirmation code và URL trạng thái; người dùng mở trang trạng thái, backend tra theo code. Đây là xác nhận xóa dữ liệu tích hợp theo handler, không tự đồng nhất với xóa toàn bộ tài khoản SaaS.
5. Hủy đăng ký email qua `/email-unsubscribe` thuộc FLOW-044; trang công khai LP/phễu và widget thuộc FLOW-025/026/027/049.

## 5. Dữ liệu đầu vào và đầu ra

- Vào: request khách, signed_request Meta, confirmation code.
- Ra: trang thông tin, kết quả callback và trạng thái yêu cầu xóa dữ liệu tích hợp.

## 6. Ngoại lệ, bảo mật và kịch bản nghiệm thu

- Chữ ký sai/thiếu phải đi nhánh từ chối; trạng thái không công khai token hoặc dữ liệu tenant qua code tùy ý.
- Checklist: truy cập chưa đăng nhập; callback chữ ký hợp lệ/sai; deauthorize lặp; mã trạng thái không tồn tại; link chính sách trong login/footer và link xác nhận callback. Chưa chạy trong lần cập nhật này.

## 7. Luồng liên quan

FLOW-003/004 tạo tài khoản/đăng nhập; FLOW-013 OAuth; FLOW-040 đăng bài; FLOW-044 unsubscribe. [Mục lục](./README.md).

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/data-deletion`, `/facebook/data-deletion`, `/facebook/data-deletion/status/[code]`, `/facebook-integration`, `/`, `/payment-policy`, `/privacy`, `/privacy-policy`, `/refund-policy`, `/terms`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `POST /api/v1/auto-post/facebook/deauthorize` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L283) |
| `POST /api/v1/auto-post/facebook/data-deletion` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L299) |
| `GET /api/v1/auto-post/facebook/data-deletion/status/:code` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L312) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-077](../Test-Design/flows/TD-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-076](./FLOW-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md) | [Mục lục Flow](./README.md)
