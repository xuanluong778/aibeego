# Prompt 1.3 — Biên nhận, log và thử lại

Điều kiện bắt đầu: Gate 1.2 `9bf422e07a1f`, 21/21 PASS, cleanup PASS. Lượt `0168d0253709` FAILED ở cấu hình phân giải module của adapter typecheck được giữ nguyên; thêm đường dẫn tới source module thực, không bỏ diagnostic hoặc đổi expected. Lượt 20 case trước đó chưa có typecheck không đại diện cho gate 21 case.

Oracle xác định trước chạy:

- Mỗi kết quả asset có operationId ổn định theo tổ chức/mission/approval/asset/action; biên nhận có thời gian, nguồn và trạng thái thật. Local activation/schedule không có providerId giả.
- Claim được lưu trước hành động. Thử lại cùng thao tác hoặc hai lần đồng thời chỉ gây một side effect. Claim dở dang, timeout, mất kết quả hoặc lưu kết quả lỗi → UNKNOWN/cần đối soát, không tự chạy lại.
- Log lỗi sau khi receipt đã lưu không làm hành động chạy lại hay tăng cả executed và failed.
- Receipt cũ thiếu chứng cứ, sai tổ chức/hành động hoặc approval không chứa asset không được dùng như thành công.
- Log/metadata mới che credential, URL nhạy cảm, email và SĐT. Giữ operationId để đối chiếu BEFORE/AFTER.
- Messaging dry-run không ghi SENT/cooldown; live chỉ SENT nếu có messageId. Timeout, 5xx hoặc thiếu messageId cần đối soát và không tự gửi lại.
- Giữ UI/schema nguyên baseline. Fixture trong bộ nhớ là kiểm thử source, không phải bằng chứng tích hợp provider thật.

SQL/Prisma claim sẽ có kiểm tra PostgreSQL riêng nếu môi trường hỗ trợ; phải báo riêng kết quả và cleanup tài nguyên. Chưa chạy provider thật không được ghi là đã xác minh production.

## Mở rộng kiểm tra đường gửi trực tiếp

30 case source/fixture bao gồm email timeout/thiếu messageId/lỗi persistence, concurrency và lỗi follow-up; Facebook API đăng ngay/lên lịch và worker giữ trạng thái cần đối soát khi chưa rõ kết quả, không mất receipt khi lỗi log. Lỗi provider từ chối rõ ràng vẫn là FAILED, không tự biến thành timeout hoặc dừng cả chiến dịch.

Prisma/PostgreSQL gate `69d8272d4c41`: PASS, cleanup PASS. Kiểm engine source thật + delegate Prisma thật trên bảng asset trong DB mới, không dùng schema hay dữ liệu website. Các lỗi dựng fixture trước đó (internal Docker network không expose port; pnpm junction; thiếu native Windows engine) được giữ FAILED. Lượt `d5f4b8f3c39d` ban đầu cleanup FAILED do disconnect engine chưa khởi tạo; recovery cleanup-only xác minh resource/temp baseline và cập nhật cleanup PASS, kết quả test vẫn FAILED. Adapter mới chỉ disconnect khi đã kết nối.

Windows engine tải đúng commit `Prisma.prismaVersion.engine` bằng downloader có checksum, giữ như cache công cụ. Không sửa binaryTargets/schema/client của dự án. DB fixture nằm trên tmpfs, container/network riêng; host chỉ kết nối loopback. Không gọi provider thật hoặc triển khai production.
