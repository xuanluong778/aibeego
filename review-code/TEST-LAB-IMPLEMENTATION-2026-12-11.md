# Trang kiểm thử trực quan — 11/12/2026

Đã xây dựng và mở trang tại **http://127.0.0.1:4318** trên máy cục bộ. Lần sau nhấp đúp `Mo-trang-kiem-thu.cmd` trong thư mục dự án để mở lại. Không cần tự nhập các lệnh Docker hoặc xử lý database.

## Những gì trang cung cấp

- Hai bộ kiểm thử source hiện có: 11 case cho mục bảo mật 1–4, 17 case cho mục 5–9.
- Chọn và chạy độc lập 16 case API với PostgreSQL/Redis/API thật trong sandbox mới cho mỗi case.
- Hiển thị trực tiếp các bước chuẩn bị, input cụ thể, lời gọi HTTP/hàm, expected, actual, assertion đạt/lỗi và teardown.
- Lịch sử từng lượt chạy và JSON đầy đủ. “Đã ghi nhận” là thao tác quan sát, không tự biến thành PASS. Một case không có assertion được ghi nhận sẽ không được chấp nhận PASS.
- Tab tra cứu 618 mã case thiết kế. Các case này vẫn ghi rõ chưa tự động hóa; bộ regression chưa được gán một-một vào toàn bộ mã TC.

## Dữ liệu và phục hồi

Input đã xác định trước trong code: owner `qa-owner-lab00001@example.invalid`, HR `qa-hr-lab00001@example.invalid`, mật khẩu giả `Fixture-only-password-7!`, tổ chức `QA Security A/B`, nội dung tài liệu `private QA fixture`. HTTP được đối chiếu status cụ thể, không chấp nhận mọi status 2xx như nhau. Các lỗi phân quyền/tải file/phiên phải khớp 403/401 tương ứng với từng điều kiện.

Test source có fixture trong bộ nhớ và dọn file tạm theo case. Test API dựng điều kiện tiên quyết trong DB riêng rồi chạy case đích; sau đó hủy đúng container/network có label runId, PG/Redis/uploads nằm trên tmpfs. Baseline trước và sau là không tồn tại dữ liệu/tài nguyên của runId đó. Dữ liệu website không được dùng để làm sạch bằng restore đè.

Test lỗi vẫn chạy finally. Nếu máy mất điện hoặc tiến trình bị cưỡng bức kết thúc, cleanup chưa thể được bảo đảm; trạng thái sẽ là gián đoạn/chưa xác nhận. Trang có nút dọn lại sandbox của đúng lượt chạy. Cleanup thất bại hoặc không đủ case khiến toàn lượt không PASS.

## Kiểm chứng đã thực hiện

| Kiểm tra | Kết quả |
| --- | --- |
| Source bảo mật mục 1–4 | 11/11 đạt, cleanup đạt |
| Source bảo mật mục 5–9 qua giao diện trình duyệt | 17/17 đạt, cleanup đạt |
| Scenario tích hợp API đầy đủ, với HTTP expected cụ thể | 16/16 đạt, cleanup đạt |
| Case API 10 chạy độc lập — reset mật khẩu | Đạt, hủy sandbox và kiểm chứng baseline đạt |
| Case API 16 chạy độc lập — hai instance chia sẻ quota Redis | Đạt, hủy sandbox và kiểm chứng baseline đạt |
| Case API 1 với preflight đối chiếu source đầy đủ | Đạt, cleanup đạt |
| Lỗi cố ý sau setup để kiểm tra teardown | Lượt chạy trả lỗi đúng như dự kiến; cleanup đạt, không còn container/network |
| Kiểm tra chính bộ ghi kết quả | 4/4 đạt; có phép kiểm tra sai expected 200 so với actual 403 phải tạo FAILED |
| Chromium: mở trang, chạy test, xem bước, tra cứu thiết kế | Đạt; hiển thị 618 mã thiết kế; không có lỗi JavaScript chưa xử lý |
| Kiểm tra whitespace | Đạt |

Các kết quả trên có bằng chứng JSON cục bộ trong `tmp/test-lab/`. Ảnh kiểm tra giao diện: `tmp/test-lab-preview.png`. Báo cáo/dữ liệu tạm không được Git theo dõi. Lượt diagnostic gây lỗi là phép thử công cụ, không phải lỗi của ứng dụng.

## Giới hạn cần hiểu rõ

- Chưa tự động hóa toàn bộ 618 case. Chỉ các adapter hiện có mới có nút chạy; không suy diễn độ phủ từ số lượng thiết kế.
- Sandbox API hiện sử dụng image QA local của release bảo mật đã kiểm tra. Runner đối chiếu cả tập bản sửa và source API/shared/database/lockfile với artifact; khi source thay đổi cần dựng và xác minh artifact mới. Không tắt gate này để dùng image cũ rồi tuyên bố đã test code mới.
- Chưa triển khai trang điều khiển test lên website công khai. Nó chỉ lắng nghe loopback và không cho nhập tùy ý lệnh shell hay URL production.
- Chạy script test cũ trực tiếp không tự có báo cáo; dùng Test Lab runner. Quy ước này đã được ghi trong `AGENTS.md` để các lượt làm việc tiếp theo thực hiện theo.

Code và hướng dẫn: [scripts/test-lab/README.md](../scripts/test-lab/README.md).
