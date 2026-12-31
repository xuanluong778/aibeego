# Bốn góc resize, dấu + giữa cạnh và giãn hàng

Chốt contract trước sửa theo yêu cầu ảnh ngày 30/12/2026. Phạm vi chỉ Landing Page Builder/render Landing Page. Không API, OAuth/App Review, DB, tabs Content Studio hoặc CSS toàn ứng dụng.

1. Gate R1: Text và Element chỉ có `nw/ne/sw/se`, không có `n/e/s/w`; dấu + nằm giữa cạnh khi không có nút Section tại đó. Nếu cạnh không đủ chứa nút 26px cộng kích thước hai nửa góc và 4px đệm (đo theo zoom thực), giữ trung điểm dọc cạnh nhưng dịch nút ra ngoài để vùng bấm không che hai góc. Không che góc; click + vẫn mở đúng popover và chèn đúng hướng. Element khóa không có resize/+.
2. Gate R2: Kéo ngang một góc tự thay chiều cao theo tỷ lệ; Text scale typography theo tỷ lệ, chiều cao đã lưu là mức tối thiểu, nội dung dài hơn tự nở trong flow. Undo/Redo, lưu/reload, cancel và viewport nhỏ vẫn hoạt động; không cắt nội dung hoặc đè phần tử kế tiếp. Ảnh giữ tỷ lệ. Giữ collision guard và giới hạn canvas.
3. Gate R3: Cột flow có khoảng cách dọc 16px; hai Row liên tiếp cách ít nhất 24px. Giữ khoảng cách chia grid đã cấu hình, kể cả gap=0. Chiều cao cột/card bao được nội dung; responsive không tràn ngang. Selector chỉ ở Landing Page.
4. Hồi quy: Flatsome 8 nhóm, preset khóa 2 nhóm, merge/Undo/Redo/reload 1 nhóm, TypeScript, full build, candidate và local sau cập nhật. Chỉ chuyển gate khi test và cleanup PASS.

## Dữ liệu và case chốt trước thực thi

| ID | Input / thao tác | Expected |
| --- | --- | --- |
| CR01 | Text 300px, di chuột giữa cạnh phải/dưới và click + | Đúng 4 góc, + giữa cạnh sai số <=3px, góc không bị che, popover mở |
| CR02 | Text khóa | Không xuất hiện tay nắm hoặc + cho Text đó |
| CR03 | Ảnh 320×180, kéo góc SE ngang +48px | 4 góc; W tăng, H/W giữ tỷ lệ sai số <=0.02 |
| CR04 | Text 300px/20px, kéo SE ngang +60px | W tăng, font và chiều cao tăng theo tỷ lệ, Undo/Redo khôi phục |
| CR05 | Text height lưu 32px, 120 từ; sửa/lưu/reload. Card height=40px, mô tả 16 câu | Khung >= chiều cao chữ, nội dung sau nằm dưới, dữ liệu giữ theo contract persist sau reload; card tự nở và không overflow:hidden |
| CR06 | Kéo góc rồi Escape; mobile 390px | Cancel khôi phục hình học; không tràn ngang khi đổi viewport |
| CR07 | Cột có 2 Element và 2 Row liên tiếp; Hero có 3 trustPoint trong cột canonical như ảnh | Gap Element/trustPoint >=16px, gap hai Row >=24px; cột chứa đủ nội dung |
| CR08 | Row grid gapX=0/gapY=0 | Không thay gap cấu hình; phần khác không nhận selector |
| CR09 | Flow mobile 390px, nội dung dài | Xếp hàng đúng, không đè/cắt/tràn ngang |

Legacy LP-UI-16 giữ nguyên file/oracle, không chạy như hợp đồng mới vì nó yêu cầu 8 nút E/W/N/S đã bị yêu cầu mới thay thế. CR01/03/04/05/06 kiểm tra hợp đồng 4 góc; không sửa oracle cũ để ép PASS. Toàn bộ case mới ghi input/expected/actual từng bước trong Test Lab.

Setup: lưu hash nguồn/runtime, fixture trong browser riêng, không ghi DB. Teardown kể cả lỗi: đóng context/browser/server, xóa container/build tạm thuộc đúng run; so baseline nguồn ngoài scope và runtime. Kết quả chức năng và cleanup tách riêng. Không coi toàn bộ test design cũ là đã chạy.

## Đối chiếu contract CR05 sau lượt cb4147b310bd

Lượt đầu giữ FAILED + cleanup PASS. Fixture dùng trường Tiêu đề nhưng kỳ vọng lưu toàn bộ 30 câu, trái contract `landing-page-lifecycle.ts` (Tiêu đề tối đa 200 ký tự). Không mở rộng giới hạn sản phẩm ngoài phạm vi. Giữ nguyên dữ liệu nhập và các assertion hình học; bổ sung assertion persist chính xác 200 ký tự theo contract trước khi chạy lại. Kiểm tra sau reload dùng cùng contract 200 ký tự. Đây là sửa sai trong test harness, không coi FAILED cũ là PASS và không nới dung sai/loại bỏ kiểm tra auto-height.
