# Thanh nút kết quả Góc nhìn & Chính kiến

Chốt expected trước sửa,27/12/2026. Phạm vi: đúng thanh nút phía trên box kết quả Opinion trong PersonalPostStudio. Bốn nút chính giữ thứ tự Bài viết chuyên sâu,Kịch bản Video,Xem lớn,Copy/Copy kịch bản; ba thao tác Gửi Auto Post,Làm video,Check Ads nằm dưới nút mũi tên. Không sửa component hành động dùng chung,API,form sinh nội dung,thanh nút Chủ đề thương hiệu hoặc tab khác.

Dropdown mở khi rê chuột,di chuyển từ trigger xuống panel không tắt; rời khu vực thì đóng. Click/touch và bàn phím dùng được; Escape đóng và trả focus về trigger,click ngoài đóng. Các component hành động vẫn mounted để Drawer/modal không bị mất state khi menu ẩn. Đóng menu và focus trigger trước khi mở Drawer để đóng Drawer trả focus đúng vị trí.

| ID | Input/thao tác | Expected |
|---|---|---|
| OTB01 | Fixture article/script có kết quả; viewport320,390,768,1024,1440,1917; các mode post/video | Đúng4 nút chính +1 mũi tên hiển thị;3 thao tác khác ẩn; toolbar không overflow ngang/scrollbar,các nhãn đọc được |
| OTB02 | Hover mũi tên → panel → ngoài; click ngoài | Panel có đủ3 nút,không tắt khi chuyển vào panel; rời/ngoài đóng; nội dung/selection không đổi |
| OTB03 | Focus trigger,Enter/ArrowDown/ArrowUp/Home/End/Escape; touch390 | Mở/di chuyển focus/đóng đúng,Escape trả focus; touch mở/đóng; menu đóng không còn nút con focusable |
| OTB04 | Chuyển post/video,chỉnh text,Copy và Xem lớn | Text chỉnh không mất; Copy đúng tab; preview giữ contract ContentPreviewDialog hiện có; không sinh lại hoặc ghi dữ liệu thật |
| OTB05 | Mở3 action trong dropdown | AutoPost nhận payload cũ; Làm video nhận script đã chỉnh; Check Ads mở Drawer với nội dung điền sẵn,menu ẩn không làm mất Drawer,đóng về trigger; API/navigation đều fixture |
| OTB06 | Chuyển Chủ đề thương hiệu và kiểm scope | Thanh nút Brand giữ cấu trúc/hành động cũ,không có dropdown Opinion; ngoài2 file Opinion dự kiến,source protected không đổi; không JS errors hoặc request ngoài fixture |

Test Lab riêng port4408 (4407 đang thuộc tác vụ khác),adapter source và production khi build sẵn. Mỗi bước ghi input/expected/actual/PASS/FAILED. Setup Chromium đúng package153,context riêng,fixture localStorage/API/router,không dùng account thật/gọi LLM/video network/Meta. Test write chỉ RAM/storage context riêng; không ghi hoặc restore DB website.

Finally kể cả assertion lỗi: đóng context/browser/server/container test riêng,kiểm source/runtime baseline sau test,cleanup ghi độc lập. Chỉ nhận lượt PASS khi cleanup PASS. Không tính validator tài liệu thành test nghiệp vụ hoặc618/688 case. Nếu có deploy local,chỉ web được thay; so env/API/worker/DB/nginx,giữ image rollback và metadata version.
