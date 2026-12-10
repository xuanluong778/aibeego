# [FLOW-063] Giới hạn phiên đăng nhập và chọn thiết bị cần đăng xuất

> Cập nhật theo source ngày 01/12/2026. Mã Flow là định danh, không phải thứ tự bắt buộc.

## 1. Điều kiện tiên quyết

- FLOW-003/004: có tài khoản hợp lệ, đăng nhập bằng mật khẩu hoặc Google.
- Giới hạn phiên áp dụng theo chính sách gói Pro và workspace tài trợ trong `AuthSessionsService.limit`; không mặc định mọi tài khoản đều bị giới hạn.

## 2. Tác nhân tham gia

Người đăng nhập, chủ tài khoản đang quản lý thiết bị.

## 3. Thành phần hệ thống liên quan

- [AuthService](../../apps/api/src/auth/auth.service.ts), [AuthSessionsService](../../apps/api/src/auth/auth-sessions.service.ts).
- [Hộp chọn phiên](../../apps/web/src/components/auth/session-limit-choice.tsx), [hook phiên](../../apps/web/src/hooks/use-auth-sessions.ts).
- Model: `AuthSession`, `AuthLoginChallenge`; chính sách `AUTH_PRO_MAX_SESSIONS` và `WORK_COLLABORATION_POLICY`.

## 4. Quy trình thực hiện

1. Xác thực thông tin đăng nhập trước khi kiểm tra sức chứa phiên, gộp chuỗi refresh rotation thành thiết bị/phiên theo code.
2. Nếu còn chỗ, cấp token theo FLOW-004. Nếu đầy, trả `SESSION_LIMIT_REACHED` kèm `challengeToken`, giới hạn và danh sách phiên để người dùng chọn.
3. Người dùng chọn phiên cần thu hồi rồi gửi `challengeToken`, `revokeSessionIds` đến `POST /auth/sessions/complete-login`.
4. Backend xác minh challenge chưa dùng/chưa hết hạn, khóa và kiểm tra lại sức chứa, thu hồi đúng các phiên của tài khoản rồi cấp phiên mới. Cookie refresh chỉ được thiết lập khi hoàn tất.
5. Khi đã đăng nhập, `GET /auth/sessions` xem các thiết bị; `DELETE /auth/sessions/:id` thu hồi một phiên. Đăng xuất mọi thiết bị dùng FLOW-006.

## 5. Dữ liệu đầu vào và đầu ra

- Vào: thông tin xác thực, challenge, ID phiên được chọn.
- Ra: danh sách phiên hoặc access token/cookie refresh mới; phiên bị thu hồi không tiếp tục sử dụng được.

## 6. Ngoại lệ, bảo mật và kịch bản nghiệm thu

- Challenge gắn tài khoản, lưu hash, có hạn và chỉ dùng một lần. Không dùng challenge như JWT truy cập nghiệp vụ.
- Cần đọc giới hạn từ chính sách hiện hành, kể cả tài khoản cộng tác nhận chính sách từ workspace tài trợ; Super Admin `FULL` có nhánh miễn giới hạn.
- Kịch bản cần kiểm thử: còn chỗ; đầy và chọn đủ phiên; challenge hết hạn/dùng lại; ID phiên của người khác; hai thiết bị hoàn tất cùng lúc; refresh từ phiên đã thu hồi. Đây là checklist, chưa chạy trong lần cập nhật tài liệu này.

Sau bản sửa bảo mật 5–9 ngày 10/12/2026, phiên không còn hợp lệ khi tổ chức hoặc Employee liên kết bị ngừng/TERMINATED. Luồng chọn thiết bị và refresh lấy khóa tổ chức trước khi thay session/cấp token; reset/offboard cũng vô hiệu login challenge cũ. Xem [báo cáo và flow kiểm thử 5–9](../SECURITY-FIXES-5-9-2026-12-10.md).

## 7. Luồng liên quan

FLOW-004 cấp token; FLOW-006 quản lý đăng xuất; FLOW-064 cộng tác nhiều workspace. Xem [mục lục](./README.md).

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/login`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/auth/sessions` | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L160) |
| `DELETE /api/v1/auth/sessions/:id` | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L165) |
| `POST /api/v1/auth/sessions/complete-login` | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L170) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-063](../Test-Design/flows/TD-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [Mục lục Flow](./README.md) | [FLOW-064 →](./FLOW-064-workspace-loi-moi-thanh-vien-work-only.md)
