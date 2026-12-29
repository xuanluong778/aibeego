# Content Ads Studio — vùng đọc gần trọn viewport

Contract trước sửa, 28/12/2026. Bản local hiện tại c1222d90 đúng bản vừa phát hành: ở 1366×900 panel chỉ 562px, textarea342px còn bị vùng cuộn cắt mất một phần. Cần tăng vùng thực sự nhìn thấy rõ rệt, không chỉ tăng CSS min-height hoặc đẩy nội dung xuống dưới dock.

Chỉ thay TSX/CSS của Content Ads Studio. Desktop dùng workspace dưới menu ứng dụng, toolbar riêng một hàng, panel chiếm phần còn lại phía trên dock. Không sửa shell, menu, API/client, OAuth hoặc Facebook App Review. Ô nội dung ưu tiên trước thông tin mục tiêu/sản phẩm/phạm vi nguồn; tất cả trường, cảnh báo và consent vẫn giữ và truy cập được qua cuộn panel. Mobile giữ bố cục một cột, không khóa body hoặc bàn phím.

| ID | Input | Expected chốt trước chạy |
| --- | --- | --- |
| HGT01 | 1366×900,1366×768,1917×1080,1024×768,1366×640 | Desktop panel ở dưới menu và trên dock. Tại900: panel≥670,textarea≥480,phần textarea nhìn thấy≥480px; tại1080: panel≥850,textarea/nhìn thấy≥650; tại768: panel≥530,textarea≥380,nhìn thấy≥360. Không tràn ngang |
| HGT02 | Nội dung1500ký tự; nhập mục tiêu/sản phẩm, nhập linkFacebook,đổi scope rồi quay lại ô nhập | Dữ liệu/guard giữ nguyên; các trường đều truy cập được, ô nhập ở đầu cột, không mất text khi scroll |
| HGT03 | Cuộn trang, cuộn panel, đổi sidebar/maxwidth | Workspace desktop đứng dưới menu, không dịch khi cuộn trang; dock thẳng lề, không che panel. Hai panel cuộn độc lập |
| HGT04 | Đổi desktop→390×844→320×568→desktop | Không mất nội dung, mobile xếp cột, không tràn ngang, nút fixed ở trong viewport; desktop quay lại đủ chiều cao |
| HGT05 | Rời Studio sang Brand/CRM hoặc unmount fixture | Không còn workspace/dock fixed, không đổi body overflow hoặc style của tab khác |

Gates tuần tự: tái hiện trên bản cũ → UI chiều cao5 → UI hồi quy16 → logic86 → typecheck → full Next build → candidate22 → chỉ Web local → local22. Mỗi gate test PASS và cleanup PASS trước khi chuyển. Dữ liệu browser auth/API/provider/storage fixture; không ghi DB website hoặc gọi AI/Meta thật. Expected/input/actual ghi từng bước, tệp cleanup riêng và baseline trước/sau; không restore DB. Không quy đổi thành 618/688 case. Các test deadline dùng đồng hồ browser mô phỏng.
