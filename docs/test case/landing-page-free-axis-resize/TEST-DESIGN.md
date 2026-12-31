# Resize bốn góc tự do theo từng trục, chữ theo kích thước box

Hiệu chỉnh test draft sau lượt `df3080f7196a` (giữ nguyên FAILED lịch sử):
AX02/AX03 dùng khoảng trống đến mép trên cha đo **trước** gesture để tính mức tăng H tối đa; khi chạm mép, phải giữ góc đối diện và dừng tăng H. Không kỳ vọng kéo xuyên Section. AX06 bỏ giả định phụ “tăng rộng 140px chắc chắn về một dòng”: yêu cầu người dùng cho phép xuống dòng khi chiều rộng không đủ, đồng thời yêu cầu font lớn theo box. AX06 kiểm tra đúng delta W, font tăng, nguyên văn, Undo/Redo/Escape; H phải bao đủ chữ vì height là mức tối thiểu, không ép H=90 khi font lớn làm nội dung cao hơn. Lượt `6cdc5b88bfb1` giữ FAILED vì test draft còn kỳ vọng H ổn định ở fixture không vừa nội dung. AX01 kiểm tra riêng H ổn định khi chữ vừa khung. Không thay dữ liệu thử để ép PASS.

Contract chốt theo yêu cầu mới: kéo ngang đổi rộng/hẹp; kéo dọc đổi cao/thấp; kéo chéo đổi cả W/H. Không khóa tỷ lệ. Chữ tăng khi box lớn lên, giảm khi box nhỏ lại; box hẹp cho phép xuống dòng tự nhiên. Giữ bốn góc, neo góc đối diện, dấu +, giới hạn canvas/cột và bảo vệ nội dung khỏi bị cắt.

Quy tắc typography triển khai: dùng tỷ lệ tuyến tính tương đương của diện tích (`sqrt(W'/W × H'/H)`) để chữ phản hồi cả hai chiều, thay vì ép W/H cùng tỷ lệ. Khi cả hai chiều cùng tăng k lần thì font tăng k lần; khi chỉ thay một chiều font đổi nhẹ hơn, nên thu hẹp khung vẫn có thể xuống dòng. Cỡ chữ giữ giới hạn hiện có và số nguyên theo contract persist. Height đã lưu là mức tối thiểu; nội dung nhiều dòng được phép làm khung cao thêm để không cắt chữ.

| Case | Input cụ thể | Expected chốt trước chạy |
| --- | --- | --- |
| AX01 | Text W400/H160/font20; góc SE kéo ngang +80/-80 screen px | W theo dx (sai số <=4 screen px sau zoom); H không bị ép theo W khi chữ còn vừa box; font tăng/giảm theo chiều đổi |
| AX02 | Bốn góc, kéo dọc ±24px; W400/H160/font20 | H theo dy trong giới hạn; W giữ nguyên; font đổi đúng chiều; neo góc đối diện |
| AX03 | Bốn góc, kéo chéo ±60/±40px | W và H cùng theo dx/dy, không tự ép tỷ lệ; font tăng/giảm đúng; Undo khôi phục |
| AX04 | Paragraph <=400 ký tự W400/H200/font20, thu hẹp; lưu/reload/Preview/mobile | Có thể xuống nhiều dòng hơn khi hẹp; giữ dữ liệu/sizing sau tải lại; không clip/tràn ngang |
| AX05 | Ảnh, bốn góc; riêng ngang +40px rồi riêng dọc +40px | Chỉ đổi trục tương ứng; không khóa tỷ lệ ảnh-box, giữ 4 góc |
| AX06 | Tiêu đề từ ảnh đã lưu W240/H90/font34 thành 2 dòng; kéo ngang rộng ra | Khung rộng và font tăng; có thể trở về 1 dòng; Undo/Redo/cancel đúng; không đổi text |
| AX07 | Text W400/H160/font20; SE kéo dọc +180screenpx, vượt chiều cao cha ban đầu | H tăng theo pointer (<=4px sai số), W ổn định; font tăng; Section flow nở theo và đẩy nội dung sau xuống; Undo khôi phục |

Expected geometry được tính từ delta pointer theo zoom, không dùng hàm resize sản phẩm làm oracle. Typography kiểm tra chiều tăng/giảm theo yêu cầu. Không thay oracle/dữ liệu chỉ để PASS. Ghi input/expected/actual từng bước và cleanup độc lập qua Test Lab.

Hồi quy 18 nhóm: CR01/02 (4 góc/+ và khóa), CR05/06 (auto-height/cancel/mobile), CR07..09 (spacing), FIX1-UI01/02, FIX2-UI01 và FLT01..08. CR03 (khóa tỷ lệ ảnh), CR04 (phóng đồng tỷ lệ) và WR01..04 (giữ nguyên xuống dòng khi scale đồng đều) là contract cũ được yêu cầu mới thay thế: giữ nguyên file/oracle, không nhận là đã chạy trong gate mới.

Setup fixture browser/API/autosave cô lập, snapshot source/runtime; không ghi hoặc restore DB. Teardown kể cả assertion lỗi: đóng context/browser, dọn đúng container/server/build tạm và xác minh baseline. Chỉ chuyển gate khi chức năng và cleanup PASS. Compile/typecheck/full Next build, candidate rồi local theo thứ tự. Không đổi API/OAuth/App Review hoặc UI tab khác.
