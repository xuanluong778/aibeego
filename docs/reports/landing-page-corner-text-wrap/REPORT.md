# Sửa chữ tự xuống dòng khi kéo bốn góc

Đã cập nhật [local 8080](http://localhost:8080) lúc 2026-12-31T03:33:33.831Z. Build: `lpb-30ec114a-511d-4562-be2a-54eb5e76f5f5`.

Đã tái hiện đúng hai tiêu đề trong ảnh: kéo nhẹ 8px có thể đẩy “gì?” xuống dòng; sau lưu/reload “sao?” cũng có thể rơi xuống dòng. Bộ test cũ chỉ so tỷ lệ/chiều cao, chưa đếm dòng chữ trong từng frame nên bỏ sót lỗi này.

Nguyên nhân: font được làm tròn theo pixel trong khi width được làm tròn độc lập; font đã làm tròn lớn hơn phần width tương ứng. Khoảng cách chữ px không scale theo font. Có nhánh chặn width sau khi font đã tăng. Mobile còn nhận width desktop quá lớn.

Bản sửa tính width từ chính font đã làm tròn, giữ số đo khung ban đầu có phần lẻ, scale letter-spacing và lấy cỡ font px thực đang render (kể cả rem). Chặn kích thước trước khi tính typography và giới hạn theo cột cha. Width responsive không vượt phần chứa. Không ép nowrap toàn trang, không đổi nội dung/SEO và không tự reset dữ liệu đã lưu. Typography/geometry vẫn chung một bước Undo/Redo.

| Lab | Suite | Run / báo cáo web | PASS | FAILED | Cleanup |
| --- | --- | --- | ---: | ---: | --- |
| 4445 | lp-flatsome-typecheck | [df8ba9369fce](http://127.0.0.1:4445/api/runs/df8ba9369fce/summary) | 1 | 0 | PASS |
| 4445 | lp-wrap-regression | [4c2e885195d7](http://127.0.0.1:4445/api/runs/4c2e885195d7/summary) | 20 | 0 | PASS |
| 4445 | lp-wrap-ui | [671f7f9920c1](http://127.0.0.1:4445/api/runs/671f7f9920c1/summary) | 4 | 0 | PASS |
| 4446 | lp-wrap-local | [7bab48ed4c04](http://127.0.0.1:4446/api/runs/7bab48ed4c04/summary) | 25 | 0 | PASS |
| 4446 | lp-wrap-deploy | [703ce5a872a7](http://127.0.0.1:4446/api/runs/703ce5a872a7/summary) | 1 | 0 | PASS |
| 4446 | lp-wrap-candidate | [142efdb80b29](http://127.0.0.1:4446/api/runs/142efdb80b29/summary) | 25 | 0 | PASS |
| 4446 | lp-wrap-build | [7bda7830e3ba](http://127.0.0.1:4446/api/runs/7bda7830e3ba/summary) | 1 | 0 | PASS |

WR01 dùng hai tiêu đề từ ảnh, bốn góc và ba mức kéo; đo các từ trên mỗi dòng trong 120 frame và sau thả. WR02 kiểm tra biên cột. WR03 kiểm tra đoạn nhiều dòng, letter-spacing và rem với root 18px. WR04 kiểm tra lưu/reload, Preview và mobile. Hồi quy giữ đủ 20 nhóm bốn góc/+/auto-height/spacing/preset/merge/Flatsome. Mỗi gate chỉ qua khi test và cleanup PASS.

Lịch sử giữ nguyên: 0b389ce44018 tái hiện lỗi thật trước sửa (WR01/03/04 FAILED, cleanup PASS). 086c47209571 đạt WR01/02/03 nhưng WR04 phát hiện overflow mobile, đã sửa width responsive. c8790bc1ef67 đạt ba case đầu nhưng selector Preview còn dùng data-lp-inline-field của chế độ Edit; đã chuyển sang data-lp-field-anchor được renderer cung cấp cả Edit/Preview, giữ nguyên expected dòng chữ. Không đổi oracle hoặc dữ liệu để ép PASS.

Candidate 965da8b96e58 giữ FAILED + cleanup PASS: WR04 bị popup Header Dock che nút Mobile sau khi tắt Preview. Các assertion xuống dòng/lưu/reload/Preview đã PASS, bước đổi thiết bị chưa thực thi được. Đã thêm thao tác Escape và đưa trỏ ra canvas để đóng popup native trước khi bấm Mobile; không force-click, không xóa DOM, không đổi expected và không sửa Header Dock. Sau đó chạy lại toàn bộ candidate.

Candidate 9a0e09b2a410 đạt đủ 25/25 chức năng nhưng cleanup ban đầu FAILED vì tác vụ Header Dock thay Web trong lúc test. Đã xác minh 57 dịch vụ và environment Web còn nguyên, nhận diện provenance của image mới, reconcile cleanup riêng; run giữ FAILED. Chưa deploy đè bản đó. Lượt build 3a6f617c0e99 bị guard chặn vì candidate cũ chưa được archive, cleanup PASS; đã lưu archive và tạo manifest tích hợp trước build mới.

Mã sửa mới trong workspace chỉ thuộc `landing-page-canvas-ux.tsx` và `landing-page-builder.tsx`. Bản tích hợp dùng snapshot Header Dock vừa deploy làm base, giữ đúng 23 file Header Dock theo hash, khôi phục sáu module Builder/Shared từ candidate đã được nghiệm thu (bốn góc/giãn hàng/auto-height/preset khóa/merge). Builder đã có cùng hash trong Header mới; inventory cuối khác base ở đúng bảy file theo manifest chốt trước build. Không sửa các file workspace ngoài hai file của task và không ghép thay đổi ngoài manifest. Chỉ thay Web; API và 57 dịch vụ khác, environment/mount/port/network Web giữ nguyên. Không ghi/restore DB. UI dùng API/auth/autosave fixture; chưa chứng nhận OAuth/CRM thật hoặc toàn bộ test design cũ.

Khung đã co hẹp và lưu từ trước giữ nguyên dữ liệu. Để mở lại khung đó một lần, chọn chữ → “Khung chữ” → “Chiều rộng (px)”; điều khiển này đổi chiều rộng mà không scale font. Các lần kéo góc sau dùng phép scale mới, giữ cách chia dòng hiện có.

[Test Design](../../test%20case/landing-page-corner-text-wrap/TEST-DESIGN.md) · [Bằng chứng](VERIFICATION.json) · [Input/expected/actual](CASE-LEDGER.json) · [Test Lab nguồn](http://127.0.0.1:4445) · [Test Lab production](http://127.0.0.1:4446)
