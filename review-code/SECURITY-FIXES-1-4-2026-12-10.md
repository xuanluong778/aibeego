# Kết quả xử lý bảo mật mục 1–4

Ngày 10/12/2026. Kết quả đợt sửa ban đầu trong working tree và kiểm tra cục bộ; chưa kết nối hoặc thay đổi dữ liệu DB thật trong đợt sửa. **Cập nhật: mục 1–9 đã được triển khai lên aibeego.com**, xem [báo cáo triển khai và kiểm chứng](./SECURITY-DEPLOYMENT-2026-12-10.md). Mục 5–9 của báo cáo trước nằm ngoài đợt sửa 1–4 này.

Đợt tiếp theo đã có [báo cáo sửa mục 5–9](./SECURITY-FIXES-5-9-2026-12-10.md); các kết quả dưới đây mô tả phạm vi riêng của đợt 1–4.

## 1. Đăng ký bỏ qua OTP

- Đóng endpoint cũ `POST /api/v1/auth/register`: trả 403, mã `REGISTRATION_OTP_REQUIRED`; không tạo tài khoản/tổ chức, cấp token hoặc ghi cookie đăng nhập.
- Giữ luồng `send-otp` → `verify-otp`; tạo tài khoản và cấp phiên sau khi OTP hợp lệ được nhận dùng một lần. Trang đăng ký hiện dùng luồng này.
- Chặn tự liên kết Google vào tài khoản mật khẩu chưa xác minh email. Tài khoản đã xác minh vẫn dùng nhánh liên kết hiện có.

Nguồn: [AuthService](../apps/api/src/auth/auth.service.ts), [AuthController](../apps/api/src/auth/auth.controller.ts).

**Dữ liệu cũ cần rà soát riêng:** tài khoản từng được tạo qua endpoint cũ có thể đã bị ghi `emailVerifiedAt` dù không qua OTP. Bản sửa không thể suy ra quyền sở hữu email thật từ cột này và không tự thay dữ liệu hoặc thu hồi phiên. Cần đối chiếu audit/OTP, xác minh chủ tài khoản, rồi quyết định đặt lại mật khẩu và thu hồi phiên cho tài khoản bị ảnh hưởng. Không coi dữ liệu cũ đã được làm sạch.

## 2. XSS qua CSS của Landing Page

- Hai vị trí đưa CSS động vào thẻ style chuyển từ `dangerouslySetInnerHTML` sang text children của React, áp dụng cả dữ liệu cũ khi render phía server.
- Bộ lọc key và giá trị typography loại HTML, ký tự điều khiển và ký tự chèn thêm khai báo; vẫn giữ font, màu, gradient và thiết kế responsive hợp lệ.

Nguồn: [renderer](../apps/web/src/components/landing-pages/landing-page-renderer.tsx), [sanitizer](../packages/shared/src/landing-page-lifecycle.ts).

## 3. Lộ dữ liệu User và hợp đồng qua API nhân sự

- API nhân viên HRM và API employees cũ dùng chung danh sách trường User được phép trả về, thay cho lấy toàn bộ User/Role.
- Không trả passwordHash, googleSub hoặc trường bí mật bổ sung từ các truy vấn danh sách, chi tiết và cập nhật liên quan.
- Hồ sơ nhân viên cơ bản không trả hợp đồng/lương kèm theo. Đọc hợp đồng qua API riêng có `hrm.contract.read`, luôn kiểm tra quyền kể cả khi cấu hình HRM ở chế độ shadow.

Nguồn: [projection](../apps/api/src/common/selects/employee-user.select.ts), [HRM](../apps/api/src/hrm/hrm-employees.service.ts), [employees](../apps/api/src/employees/employees.service.ts).

Nếu mật khẩu băm đã từng bị tải xuống trước bản sửa, việc ngừng trả trường này không thu hồi bản sao đã lộ. Cần đánh giá log và xử lý tài khoản bị ảnh hưởng riêng.

## 4. Tài liệu HR: chữ ký, tổ chức và quyền tải file

- File HR nội bộ dùng `GET /api/v1/hrm/documents/:id/download`, có JWT và kiểm tra quyền. Khi tải xuống, service đọc lại tài khoản/quyền hiện tại từ DB; kiểm tra tài khoản và tổ chức còn hoạt động, đúng tổ chức, tài liệu chưa lưu trữ.
- Chỉ mở file có đường dẫn hợp lệ trong thư mục tổ chức sau khi kiểm tra realpath. Phản hồi là attachment, có nosniff và private/no-store.
- Chặn tải trực tiếp toàn bộ `/uploads/hrm/*`, bao gồm URL có chữ ký cũ hoặc Bearer token. Không cấp chữ ký upload chung từ `fileUrl` do client gửi nữa.
- Đường dẫn nội bộ khi tạo tài liệu phải khớp tài liệu đã tồn tại của đúng tổ chức và nhân viên; liên kết ngoài chỉ chấp nhận HTTPS không chứa thông tin đăng nhập. Không gọi HTTP tới URL ngoài ở backend.
- Giao diện hồ sơ nhân sự tải file nội bộ bằng API có xác thực, xử lý lỗi/quyền bị thu hồi. Liên kết HTTPS ngoài vẫn mở theo chức năng tham chiếu tài liệu.

Nguồn: [service](../apps/api/src/hrm/hrm-documents.service.ts), [controller](../apps/api/src/hrm/hrm-documents.controller.ts), [kiểm tra file/quyền](../apps/api/src/hrm/hrm-document-file.ts), [uploads middleware](../apps/api/src/common/middleware/authenticated-uploads.middleware.ts), [giao diện](../apps/web/src/app/(app)/hrm/employees/[id]/page.tsx).

**Thay đổi tương thích:** URL HR cũ được chia sẻ sẽ ngừng tải trực tiếp; mở hồ sơ nhân viên để tải qua phiên có quyền. Tài liệu cũ chứa đường dẫn sai/khác tổ chức bị từ chối, cần quản trị viên rà soát và tải lại file hợp lệ. Các client/script còn gọi endpoint đăng ký trực tiếp phải chuyển sang OTP hoặc fixture test riêng; không mở lại đường bỏ qua xác minh.

## Kiểm thử và test design bổ sung

Chạy `node scripts/test-security-priority-1-4.cjs`: **11/11 nhóm đạt**. Dùng source thật của các hàm/service, stub tại ranh giới DB/mail/token; kiểm tra thẻ style bằng React SSR và parser HTML thật; thao tác file chỉ trong thư mục tạm.

| Nhóm | Flow kiểm thử | Oracle chính |
| --- | --- | --- |
| 1 | Đăng ký trực tiếp; OTP sai/đúng/lặp; Google local chưa/đã xác minh | Đường cũ không có side effect; chỉ OTP đúng được claim mới tạo/cấp token; chưa xác minh không được liên kết Google |
| 2 | Typography hợp lệ/không hợp lệ; responsive/layout; SSR CSS chứa markup vô hại | Giữ thiết kế hợp lệ; bỏ dữ liệu nguy hiểm; markup không tạo phần tử HTML ngoài style |
| 3 | HRM list/detail/create/update/deactivate; employees list/detail/update | Không có hash/định danh bí mật/hợp đồng/lương trong JSON cơ bản; các trường tài khoản phục vụ UI vẫn có |
| 4 | Tạo tài liệu khác tổ chức/chưa sở hữu; HTTPS ngoài; quyền DB mới; archive; file mất/sai đường dẫn | Từ chối trước đọc file/ghi tài liệu sai quyền; không phát sinh chữ ký; tài liệu hợp lệ vẫn tải được |
| 4 | Upload → list → download → archive → download | Nội dung file khớp; API riêng được trả về; sau archive tải lại bị từ chối |
| 4 | URL HR/work chung, biến thể chữ hoa/dấu chấm của Windows | Bị chặn trước kiểm tra chữ ký/JWT của uploads chung |
| 3–4 | Khai báo quyền route nhạy cảm | Dùng RequirePermissionsEnforced cho đọc hợp đồng và các route tài liệu |

TypeScript API, web và shared: **0 diagnostic**. Bản backup mất junction của một số thư viện pnpm, nên kiểm tra dùng compiler host phân giải thư viện có sẵn trong bộ nhớ; không sửa node_modules. Lệnh build thông thường chưa xác minh được trong môi trường backup này.

Chưa chạy E2E trên trình duyệt, DB thật, provider hoặc production. 11 nhóm unit/regression trên không phải kết quả PASS của toàn bộ 618 case thiết kế trong giáo trình. Các bảng API của Flow/test design được đồng bộ với endpoint tải mới.
