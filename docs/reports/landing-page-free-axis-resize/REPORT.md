# Resize bốn góc: rộng/hẹp/cao/thấp, chữ theo khung

Đã cập nhật [local8080](http://localhost:8080). Build `lpb-86f5ac62-8b76-494f-abe2-5fd9c0299751`.

Bốn góc thay đổi chiều rộng và chiều cao độc lập theo hướng kéo. Kéo ngang chỉ đổi rộng/hẹp khi nội dung còn vừa; kéo dọc đổi cao/thấp; kéo chéo đổi cả hai. Font lớn/nhỏ theo kích thước khung. Thu hẹp cho phép xuống dòng tự nhiên. Height là mức tối thiểu: khung tự nở khi chữ cần thêm chỗ, không cắt chữ. Góc đối diện giữ neo; dừng tại mép cha. Giữ giới hạn cỡ chữ 10..96px, bốn góc, dấu +, Undo/Redo/Escape, lưu/reload, Preview/mobile.

Nguyên nhân bản cũ: nhánh Text suy cả width và height từ một hệ số font làm tròn; nhánh transform ảnh/card ép height theo width. Bản mới giữ delta W/H riêng, dùng hệ số font sqrt(tỷ lệ rộng nội dung × tỷ lệ cao) để chữ phản hồi cả hai trục. Đã sửa thêm clamp góc trên để không đẩy góc dưới khi chạm mép. Kiểm tra kéo cao180px phát hiện trần H/mép dưới bị đóng băng theo Section ban đầu: bản sửa cho text flow tăng H trong giới hạn2400px và kiểm mép dưới cha sau reflow, vẫn giữ collision guard/khung cố định.

| Lab | Suite | Run | PASS | FAILED | Cleanup |
| --- | --- | --- | ---: | ---: | --- |
| 4447 | lp-flatsome-typecheck | [4b897967c457](http://127.0.0.1:4447/api/runs/4b897967c457/summary) | 1 | 0 | PASS |
| 4447 | lp-axis-regression | [1df367984ac7](http://127.0.0.1:4447/api/runs/1df367984ac7/summary) | 18 | 0 | PASS |
| 4447 | lp-axis-ui | [494c274e0c28](http://127.0.0.1:4447/api/runs/494c274e0c28/summary) | 7 | 0 | PASS |
| 4448 | lp-axis-local | [3c679aa8eee7](http://127.0.0.1:4448/api/runs/3c679aa8eee7/summary) | 26 | 0 | PASS |
| 4448 | lp-axis-deploy | [bed39133c4c3](http://127.0.0.1:4448/api/runs/bed39133c4c3/summary) | 1 | 0 | PASS |
| 4448 | lp-axis-candidate | [f45d895c1b71](http://127.0.0.1:4448/api/runs/f45d895c1b71/summary) | 26 | 0 | PASS |
| 4448 | lp-axis-build | [d02d583ba754](http://127.0.0.1:4448/api/runs/d02d583ba754/summary) | 1 | 0 | PASS |

AX01..07 kiểm ngang/dọc/chéo bốn góc, chạm mép cha, kéo cao vượt khung cha ban đầu, xuống dòng khi hẹp, font theo box, lưu/reload/Preview/mobile, ảnh resize độc lập, Undo/Redo/cancel. Hồi quy18 nhóm kiểm dấu +, khóa, auto-height, spacing, preset khóa cột, merge và Flatsome. Giữ nguyên CR03/04 và WR01..04 lịch sử; không chạy/đánh PASS các oracle khóa tỷ lệ/giữ nguyên xuống dòng đã bị yêu cầu mới thay thế.

Giữ lịch sử FAILED và cleanup riêng: fa1255ceeea8 tái hiện cơ chế cũ; df3080f7196a phát hiện góc trên bị mất neo khi clamp, cùng hai giả định sai trong test draft (kéo xuyên mép cha; mở rộng luôn phải về một dòng). 6cdc5b88bfb1 đạt năm case, AX06 còn kỳ vọng H cố định dù font lớn làm chữ cao hơn mức90. Đã ghi hiệu chỉnh contract trước lượt chạy kế tiếp, giữ nguyên dữ liệu fixture và không sửa lỗi bằng ép nowrap/cắt chữ. AX01 vẫn kiểm H ổn định khi nội dung vừa khung. 1667a006ecf5 đạt sáu case nhưng AX07 phát hiện kéo cao180px chỉ tăng44.98px do mép cha cũ; đã sửa implementation, giữ nguyên input/expected AX07. Xem lịch sử đầy đủ trong VERIFICATION.json.

Phạm vi sản phẩm chỉ hai module Builder: landing-page-canvas-ux.tsx và landing-page-free-drag.tsx. Image dùng snapshot Storage Resilience mới nhất làm base, bảo toàn16 file Storage theo hash; inventory ngoài hai file resize giữ nguyên. Chỉ thay container Web; API và 57 dịch vụ khác tính từ baseline triển khai mới, env/mount/port/network Web giữ nguyên. Không sửa API/OAuth/Facebook App Review hoặc DB, không ghi/restore DB website. UI dùng API/auth/autosave fixture; chưa xác nhận toàn bộ tab ứng dụng hay OAuth/CRM thật. Không tự sửa/reset kích thước/font đã lưu của trang khách hàng.

Deploy03d96a6e8423 giữ FAILED + cleanup PASS: Docker trả cùng tập mount ở thứ tự ngược, checker so mảng theo thứ tự và rollback Web. Đã sửa phép so sánh bằng cách sắp theo destination, giữ nguyên mọi trường source/destination/type/rw. Trong thời gian tác vụ tạm dừng, Storage Resilience/API được triển khai độc lập; guard không deploy/rollback đè image mới. Đã giữ image/context/kết quả attempt đầu, ghép đúng hai file resize lên snapshot Storage mới, kiểm chứng16 file Storage, chạy lại source/build/candidate trước deploy. API mới được giữ nguyên; không lấy baseline API4 giờ sáng để restore. Xem integration và concurrentChanges trong bằng chứng.

[Test Design](../../test%20case/landing-page-free-axis-resize/TEST-DESIGN.md) · [Input/expected/actual](CASE-LEDGER.json) · [Bằng chứng và cleanup](VERIFICATION.json) · [Test Lab nguồn](http://127.0.0.1:4447) · [Test Lab local](http://127.0.0.1:4448)
