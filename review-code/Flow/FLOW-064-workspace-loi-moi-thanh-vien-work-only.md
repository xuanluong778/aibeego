# [FLOW-064] Workspace công việc, lời mời, thành viên và tài khoản WORK_ONLY

> Cập nhật theo source ngày 01/12/2026. Workspace cộng tác có ngữ cảnh riêng cho phân hệ công việc.

## 1. Điều kiện tiên quyết

- Người mời đã đăng nhập, sở hữu task/dự án cần chia sẻ; workspace có quyền sử dụng công việc theo gói.
- Người nhận có tài khoản với email đã xác minh hoặc Google. Người chưa có tài khoản đi qua đăng ký cộng tác có `invitationId`.
- Hạn mức thành viên và chỗ giữ bởi lời mời được kiểm tra khi mời, chấp nhận và khôi phục thành viên.

## 2. Tác nhân tham gia

Chủ task/dự án, chủ công ty, người nhận lời mời, cộng tác viên ngoài tổ chức.

## 3. Thành phần hệ thống liên quan

- [WorkWorkspaceService](../../apps/api/src/work-management/work-workspace.service.ts), [WorkContextGuard](../../apps/api/src/work-management/work-context.guard.ts), [AuthService](../../apps/api/src/auth/auth.service.ts).
- [Ngữ cảnh web](../../apps/web/src/lib/work-context.ts), [thông báo trên header](../../apps/web/src/components/layout/messages-header-icon.tsx).
- Model: `OrganizationMembership`, `WorkWorkspaceInvitation`, `Employee`, `WorkTaskAccess`, `WorkProjectAccess`; `User.accountScope`.

## 4. Quy trình thực hiện

1. Chủ nội dung mời bằng email, chọn đúng một `taskId` hoặc `projectId`, cấp `VIEW` hoặc `EDIT`. Backend kiểm tra quyền sở hữu, gói, email và sức chứa trước khi lưu lời mời có hạn, gửi email/thông báo theo service.
2. Tài khoản mới theo link mời thực hiện OTP hoặc Google có `invitationId`; nhánh cộng tác tạo tài khoản `WORK_ONLY` theo helper đăng ký, không chạy lại quy trình tạo tổ chức kinh doanh đầy đủ của FLOW-003.
3. Người nhận xem lời mời trên hộp thư, chấp nhận hoặc từ chối. Khi chấp nhận, backend kiểm tra lại email, người mời còn quyền, nội dung tồn tại, lời mời chưa bị bỏ giao/thu hồi và hạn mức.
4. Tạo/liên kết hồ sơ nhân viên đúng workspace, kích hoạt membership `WORK_MEMBER`, cấp ACL cho đúng nội dung. Chấp nhận lại lời mời đã nhận có nhánh trả kết quả hiện hữu.
5. Web lấy danh sách workspace, chọn workspace bằng `workspaceId` trong link và header `x-work-workspace`; guard dựng lại user theo membership đang hoạt động.
6. Chủ công ty có thể thu hồi/khôi phục thành viên; thu hồi hạ ACL và thu hồi lời mời liên quan. Khôi phục membership không tự cấp lại mọi quyền nội dung đã bị thu hồi; cần chia sẻ lại theo nhu cầu.

## 5. Dữ liệu đầu vào và đầu ra

- Vào: email, nội dung chia sẻ, mức quyền, lời mời, workspace được chọn.
- Ra: lời mời và trạng thái; membership; roster; số chỗ sử dụng/giữ chỗ; actor công việc trong workspace.

## 6. Ngoại lệ, bảo mật và kịch bản nghiệm thu

- Header chỉ đổi ngữ cảnh Work Management, không đổi tổ chức chính/vai trò chính cho CRM, tài chính hoặc marketing.
- Không chấp nhận lời mời cho email khác, email chưa xác minh, người mời mất quyền, membership bị thu hồi, hồ sơ nhân viên trùng/đã liên kết tài khoản khác hoặc workspace hết gói.
- `@SkipSubscription` ở các API liệt kê/đọc lời mời không bỏ JWT hay kiểm tra membership; service vẫn có kiểm tra gói ở các thao tác cần thiết.
- Checklist: mời người có/chưa có tài khoản; VIEW/EDIT; lời mời hết hạn; từ chối/thu hồi; vượt sức chứa do hai lời mời đồng thời; sửa header sang workspace chưa tham gia; thu hồi rồi mở lại deep link. Chưa chạy nghiệm thu trong lần sửa tài liệu.

## 7. Luồng liên quan

FLOW-003/004/063 xác thực; FLOW-010 gói; FLOW-057 dự án; FLOW-065 ACL; FLOW-066 hộp thư. [Mục lục](./README.md).

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/register`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `POST /api/v1/auth/register/send-otp` | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L97) |
| `POST /api/v1/auth/register/resend-otp` | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L103) |
| `POST /api/v1/auth/register/verify-otp` | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L113) |
| `GET /api/v1/work-workspaces/roster` | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L38) |
| `GET /api/v1/work-workspaces` | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L115) |
| `GET /api/v1/work-workspaces/invitations` | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L118) |
| `POST /api/v1/work-workspaces/invitations/:id/accept` | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L121) |
| `POST /api/v1/work-workspaces/invitations` | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L127) |
| `DELETE /api/v1/work-workspaces/invitations/:id` | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L132) |
| `PATCH /api/v1/work-workspaces/members/:userId/restore` | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L138) |
| `DELETE /api/v1/work-workspaces/members/:userId` | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L144) |
| `GET /api/v1/work-workspaces/capacity` | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L150) |
| `POST /api/v1/work-workspaces/invitations/:id/decline` | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L156) |
| `GET /api/v1/work-workspaces/context` | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L161) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/api/src/work-management/work-outbox.service.ts](../../apps/api/src/work-management/work-outbox.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-063](./FLOW-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md) | [Mục lục Flow](./README.md) | [FLOW-065 →](./FLOW-065-phan-quyen-task-trach-nhiem-chuyen-chu-so-huu.md)
