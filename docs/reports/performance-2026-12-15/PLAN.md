# Hạng mục 2 — Hiệu năng, contract trước triển khai

Thứ tự bắt buộc: 2.1 baseline → 2.2 API/DB → 2.3 queue → 2.4 frontend. Chỉ chuyển gate khi test và cleanup PASS. Không deploy, dùng tài khoản thật, gọi provider hoặc ghi DB website.

Môi trường đo: cùng máy, Node/Prisma hiện có; PostgreSQL16 và Redis7 mới, tmpfs/network/cổng loopback riêng theo runId. 1.000 bot org-a (600 ACTIVE, 400 DRAFT, mainServices 4.000 ký tự); org-b kiểm tách tenant. 900 recipient campaign-a, 9 trạng thái ×100, eligible 600/900, cost 0,10 mỗi recipient; campaign-b là đối chứng. Chunk dispatch thực tế 50. Realtime burst 100 sự kiện trong cùng một JS turn, React Query thật và socket/auth fixture.

Ứng viên đã đọc source: overview đang findMany bot rồi đếm; aggregates có 10 count +1 sum; dispatch await add từng recipient; realtime invalidate cùng query theo từng sự kiện. Chỉ tối ưu sau khi baseline ghi nhận tương ứng, không suy diễn đây là số đo production.

Oracle nghiệp vụ: API overview giữ đủ field, giá trị và tenant; thống kê giữ total/eligible/excluded/status/cost chính xác, kể cả rỗng; job giữ payload/id/attempt/backoff/order/cursor, không worker gửi thật; realtime vẫn cập nhật đủ query, không bỏ sự kiện sau flush, dispose hủy công việc chờ. Không đổi JSX/CSS/DOM, menu hay hành vi auth. Không cache dữ liệu khách dùng chung giữa tenant.

Gate hiệu năng xác định trước: overview không vận chuyển toàn bộ bot để đếm; aggregate đọc ≤2 query thay vì 11; dispatch một bulk call thay vì 50 add call, giữ số job; burst realtime giảm invalidation/refetch trùng. Ghi p50/p95 thực tế nhưng không ép ngưỡng thời gian trên host dùng chung. Đo trước/sau cùng fixture, warm-up và số mẫu; không đổi expected/dữ liệu để PASS.

Snapshot source trước sửa tại tmp/performance-2026-12-15/original, đối chiếu baseline-source.json. Thiếu snapshot thì báo chưa chạy, không tái tạo source cũ từ code mới. Không đánh dấu 618/688 case đã chạy. Test source, component HTTP, PG/Redis và frontend logic phải mô tả phạm vi riêng.

Hiệu chỉnh phương pháp ghi số đo cuối (v2): kích thước là JSON biểu diễn dữ liệu ORM, không phải byte trên dây mạng. Chỉ tính kích thước lần đầu trong warm-up; dữ liệu fixture không đổi trong profile. Tránh đưa chi phí stringify hàng MB vào mỗi mẫu thời gian. Giữ nguyên dữ liệu, oracle, 2 warm-up/9 mẫu và mọi lượt v1; bảng thời gian cuối chỉ so cặp before/after cùng v2, không trộn v1 với v2. Queue đo 9 mẫu sau 2 warm-up; realtime báo số refetch, không dùng thời gian chờ settle làm tốc độ tải trang.
