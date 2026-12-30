# Row / Column / Element — contract triển khai

Nguồn yêu cầu: báo cáo `bao-cao-thuc-hien-row-column-element.md` của Antigravity, video cá nhân90.8giây và hai ảnh. Người dùng đã duyệt “hãy làm luôn”, gồm phương án khuyến nghị ở cả3điểm: popover Element có mục Row đầu tiên, neo tại dấu+ và đồng bộ Sidebar, chuẩn hóa200template hệ thống/100Section/Blank/trang nháp cũ. Không cần hỏi duyệt lại.

## Bất biến

- Schema Section→Row→Column→Element có nativeSlots liên kết nội dung có sẵn, không sao chép hoặc viết lại nội dung. Các renderer chuyên biệt giữ giao diện mặc định khi chưa sửa layout. Không ghi publishedSpec của các trang khách hàng.
- nativeSlots phải qua sanitizer/validator; clone remap ID, không lặp slot, không dùng nội dung slot làm CSS selector không escape. Đọc/chuẩn hóa nhiều lần cho cùng kết quả, không sinh thêm Row hoặc đổi ID đã có.
- Grid12:1..12cột, mỗi span là số nguyên1..12, tổng custom=12. EqualN hỗ trợ5,7,..12cột thực sự bằng nhau. Mọi preset/custom dùng chung D03 khi giảm cột: giữ toàn bộ element và Row con, xác nhận trước khi gộp, một lần Undo khôi phục nguyên trạng.
- Tăng LP_MAX_BLOCKS80→250 theo phạm vi đã duyệt;250hợp lệ,251bị từ chối và không bị lưu cắt lén. Trường hợp schema không hợp lệ phải hiện lỗi, không sửa dữ liệu để ép PASS.
- D01 rowLayoutDisabled/khóa tổ tiên khóa toàn bộ sửa Row/Column, khoảng cách/thiết kế và nút+ liên quan. Không đổi chính sách khóa cũ.
- +Trên/Dưới chèn sát Element trong cùng Column; +Trái/Phải chọn Element sẽ thêm cột khi chỉ có1phần tử, hoặc Row con6/6 bao đúng phần tử khi đang xếp chồng. Chọn Row mở bộ chia cột, không tự thêm nội dung.
- Overlay portal không làm đổi kích thước phần tử, không tràn/cắt bởi canvas; có vùng đệm hover, hỗ trợ click/touch/bàn phím/Escape, đóng đúng khi bắt đầu edit/drag/resize/preview hoặc khi khóa. Giữ Undo/Redo, IME, CTA/Form/CRM và các tab khác.

## Gate1 — Shared và normalization (12case trước sửa)

| ID | Input | Expected |
| --- | --- | --- |
| SHR01 |Custom3-6-3,5/7,2 5 5|Parse đúng spans; row hợp lệ |
| SHR02 |0,âm,số lẻ,>12cột,tổng≠12,chuỗi lỗi|Từ chối rõ ràng,không clamp thành hợp lệ |
| SHR03 |Equal5,Equal7,Equal12|Đúng số cột,repeat(N,minmax(0,1fr)),không grid12 giả |
| SHR04 |Mỗi17loại block và field/list/form/media|MỗiSection cóRow/Column,slot không lặp,không đổi field nội dung |
| SHR05 |Chuẩn hóa2lần cùng spec|Deep-equal; input ban đầu không bị mutate;ID ổn định |
| SHR06 |nativeSlots đúng và slot chứa CSS/HTML hoặc bị lặp|Giữ slot đúng qua sanitizer, validator chặn input sai |
| SHR07 |Row con và child có placement cũ|ID/spans/khóa/parentColId và placement đúng giữ nguyên |
| SHR08 |250và251block|250hợp lệ,251bị chặn,LP_MAX_BLOCKS=250 |
| SHR09 |Toàn bộ200seedtemplate đang có|Chuẩn hóa đủ,giữ toàn bộ nội dung/metadata/ID trừ thêm hierarchy |
| SHR10 |Giảm custom3cột xuống2, cột cuối có element/Row con|D03 preview đúng; xác nhận giữ toàn bộ phần tử/nhánh |
| SHR11 |Host/Row/Column bị khóa, rowLayoutDisabled|Các phép custom/directional bị từ chối, đầu vào không đổi |
| SHR12 |Clone spec có nativeSlots gắnitem/plan|Remap tham chiếu hợp lệ, không trỏ về ID cũ |

## Các gate tiếp theo

2. Tích hợp200seed/100SectionLibrary/Blank/lazy draft; Sidebar và custom splitter: test input cụ thể tại adapter trước chạy, gồm3-6-3/5-7/2-5-5, Equal5/7, kéo vách, xác nhận giảm cột và Undo/Redo; đối chiếu hình/DOM trước-sau trên các renderer đại diện. Chạy regressions Row con, khóa, history và save.
3. Overlay/popover và4hướng: Element native/inserted, title bên trongcard, cột xếp chồng, giới hạn12, viewport320..1920, zoom/scroll/lock/IME/drag; kiểm thứ tự cây, vị trí thực trong preview và lưu/tải lại.
4. Compile/build API+Web; migration rehearsed trên DB cô lập; backup thật trước apply vào200managedtemplates với điều kiện version/hash để tránh ghi đè sửa đồng thời. Chỉ cập nhật template đã chọn, giữ publishedSpec/draftSpec của trang khách hàng; rollback chỉ các bản ghi do migration sửa và chỉ khi hash vẫn khớp, không restore toàn DB. CandidateUI→deploy local8080→UI/HTTP/API đối chứng→nghiệm thu.

Mỗi gate phải test PASS và cleanup PASS mới chuyển. Test Lab4424, runner `node scripts/test-lab/run.cjs <suite>` với TEST_LAB_PORT=4424. Test ghi dữ liệu dùng DB/tmpfs hoặc memory riêng; setup/finally cleanup và baseline được lưu riêng, kể cả assertion lỗi. Bảo toàn run FAILED. Chưa chạy/thiếu adapter phải ghi rõ; không gán618case/315case G0 thành đã chạy. Video đã đối chiếu bằng sparse frames0..90giây, không tuyên bố đã xem liên tục mọi khung hình hoặc nghe âm thanh (video không có audio).
