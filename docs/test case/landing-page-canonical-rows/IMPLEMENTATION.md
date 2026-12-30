# Section → Row → Column → Element

Phạm vi đã duyệt: Landing Page Builder, schema Shared của Landing Page, 200 mẫu hệ thống có tag `pack:managed`, 100 mẫu Section Library, Blank và đọc tương thích bản nháp cũ. Các thay đổi sản phẩm được liệt kê tại `scripts/test-lab/lp-canonical-rows/product-files.json`.

Nội dung có sẵn liên kết qua `nativeSlots`; không sao chép chữ/ảnh thành dữ liệu mới. `nativeFlow: preserve` chỉ bổ sung cây điều hướng, giữ nguyên DOM và giao diện mặc định. Khi người dùng thực sự đổi bố cục, renderer chuyển sang các đích React portal trong Row/Column. Các lớp CSS của Section, typography, form, menu, CTA và anchor được giữ. Không di chuyển thủ công các DOM node do React sở hữu.

Nút `+` ở bốn cạnh dùng portal overlay và vùng đệm hover. Popover tìm kiếm cạnh dấu `+` có mục đầu `Row — Chia cột tùy ý`, đồng bộ ngữ cảnh Sidebar. Trên/dưới chèn trong cùng Column; trái/phải thêm Column hoặc bọc riêng phần tử đang xếp chồng trong Row con. Tại title/description bên trong card, Row con giữ vị trí trong card. Mobile dùng popover mà không mở thêm modal Sidebar che Canvas.

Preset và tỷ lệ tự nhập dùng cùng phép biến đổi. Grid12 nhận số nguyên tổng bằng 12; Equal hỗ trợ đến 12 cột bằng nhau. Editor hỗ trợ kéo vách, bàn phím, Escape, xác nhận khi giảm cột và giữ nội dung/Row con. Mỗi lần áp dụng tạo một history entry. Khóa tổ tiên, D01 và giới hạn 250 block được kiểm tra trước commit.

Nhân bản Row chứa nội dung native được giải thích trong UI: dùng **Nhân bản Section** để có bản sao dữ liệu độc lập. Nhân bản Row chứa các phần tử đã thêm vẫn giữ hành vi và subtree cũ. Trang nháp cũ được chuẩn hóa trong bộ nhớ khi mở; chỉ xem không tự autosave. Bản public và bản nháp của khách hàng không thuộc migration.

Migration sử dụng backup JSON ghi bền vững trước khi ghi, điều kiện CAS theo ID/version/nội dung và transaction cho đúng 200 managed templates. Có rehearsal trên PostgreSQL riêng dùng tmpfs và internal network. Không restore toàn DB để cleanup. Rollback chỉ các bản ghi do migration thay đổi và chỉ khi trạng thái sau còn khớp.

Build Web kế thừa context của bản local đã nghiệm thu, overlay đúng danh sách file sản phẩm; tránh đưa các chỉnh sửa không liên quan trong workspace vào bản phát hành. API kế thừa image đang chạy, thay các module Shared cần thiết, giữ API dist/Auth/OAuth. Triển khai local chỉ hai service API/Web, không rebuild hoặc recreate các service còn lại.

Kết quả thực thi, lịch sử FAILED và giới hạn xác nhận nằm ở `RESULTS.md` sau khi các gate hoàn tất. Tài liệu này mô tả cách triển khai, không tự đại diện cho test PASS.
