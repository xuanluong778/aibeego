# Corner resize: không phát sinh xuống dòng khi scale

Chốt trước sửa: bốn góc là scale đồng thời khung chữ và typography. Khi chưa chạm giới hạn canvas/cỡ chữ, giữ nguyên các dòng hiển thị và từ ở mỗi dòng. Khi chạm biên, cỡ chữ phải dựa trên chiều rộng thực được phép; không tăng chữ trong một khung đã bị chặn. Không ép nowrap toàn trang hoặc bỏ tự xuống dòng đoạn văn/mobile. Không tự reset width/cỡ chữ đã lưu của các trang cũ.

| Case | Input cụ thể | Expected |
| --- | --- | --- |
| WR01 | Hai tiêu đề đúng ảnh: “Dịch vụ gồm những gì?”, “Bạn được tư vấn ra sao?”; font 34px, rộng hug-content, kéo ngang từng góc ±8/24/60px, preview có zoom | Trong lúc kéo và sau thả, giữ số dòng và các từ mỗi dòng; khung/font cùng tỷ lệ; Undo khôi phục |
| WR02 | Tiêu đề canh giữa trong Section và cột 6/6; kéo SE +600px sát biên | Chữ chỉ scale theo width thực đã clamp; không tự tăng số dòng, không tràn khung hoặc cột |
| WR03 | Đoạn văn nhiều dòng, letter-spacing 0.5px, font rem ở root 18px | Giữ các dòng khi scale cả nhóm; dùng font px thực đang render; height tự nở, không cắt chữ |
| WR04 | Lưu/reload, Preview và mobile 390px sau resize | Desktop không thêm dòng sau commit/persist; mobile vẫn wrap theo viewport, không tràn ngang |

Đếm dòng bằng Range.getClientRects theo từng từ và so sánh nhóm từ trên cùng hàng, không chỉ lấy chiều cao box. Dung sai tọa độ 1 screen pixel; không đổi oracle/dữ liệu để ép PASS. Kỳ vọng hình học được xác định từ yêu cầu và contract trước chạy. Ca không đủ chỗ để resize có thể bị chặn đồng bộ cả khung/chữ, không được làm riêng chữ tăng.

Setup/teardown: fixture browser/API/autosave cô lập, snapshot hash source/runtime trước test, đóng browser/container/server và kiểm chứng baseline kể cả assertion lỗi. Không ghi/restore DB website. Kết quả chức năng và cleanup riêng, báo cáo qua Test Lab. Hồi quy hợp đồng bốn góc/+/auto-height/spacing và preset/merge. Full Next build, candidate rồi local từng gate PASS + cleanup PASS; giữ API, OAuth/App Review và tab khác.

Luồng WR04 trên shell production: sau khi tắt Preview, đóng popover native đang mở bằng Escape và đưa trỏ chuột ra canvas trước khi bấm Mobile. Không dùng force-click, không xóa popover bằng DOM, giữ nguyên expected dòng chữ và không tràn viewport. Lượt candidate đầu nếu bị popup che vẫn giữ FAILED + cleanup riêng trong lịch sử.

## Tích hợp sau deploy đồng thời Header Dock

Candidate 9a0e09b2a410 đạt 25/25 chức năng nhưng cleanup phát hiện Web local bị một tác vụ khác thay image. Dừng deploy, nhận diện image Header Dock mới và xác nhận 57 dịch vụ/environment Web còn nguyên; cleanup reconcile riêng, giữ run FAILED. Snapshot mới thiếu các bản sửa Builder đã được nghiệm thu trước đó. Trước build tích hợp: khóa manifest `integration.json`, giữ đúng 23 file Header Dock theo hash, áp hai file sửa hiện tại (Builder đã giống bản Header mới nên không tạo diff), khôi phục sáu module Builder/Shared từ image candidate đã kiểm thử trước. Expected inventory mới là đúng bảy file khác snapshot Header Dock, không đổi file workspace ngoài hai file của task và không ghép thay đổi ngoài manifest. Kiểm tra inventory/hash trước build, build PASS + cleanup PASS rồi candidate 25 case và local 25 case. Không rollback đè deploy đồng thời, không restore DB.
