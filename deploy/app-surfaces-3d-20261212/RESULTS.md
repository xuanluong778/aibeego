# Kết quả triển khai box 3D — 12/12/2026

Đã triển khai lên https://test.aibeego.com/content-marketing, dùng cùng hệ thống giao diện cho các module và panel dùng chung.

- Box có nền gradient, cạnh nổi, bóng đổ nhiều lớp và viền sáng màu cam khi rê chuột.
- Thẻ chức năng nâng nhẹ khi hover; panel số liệu và form giữ vị trí để dễ thao tác.
- Icon SVG có đế nổi, nhiều tông màu; chữ giữ thẳng, không dùng hiệu ứng làm mờ.
- Content Marketing có 9 thẻ cân đối 3 × 3 trên desktop; tự giảm cột trên tablet và điện thoại.
- Có focus bàn phím, hỗ trợ giảm chuyển động và quy tắc riêng khi in. Khu vực thiết kế Landing Page/email giữ nội dung riêng.

## Kiểm thử thực tế

| Phạm vi | Mã lượt Test Lab | Kết quả | Cleanup |
| --- | --- | --- | --- |
| 16 case box 3D trên image trước triển khai | `27c4c9312da0` | 16/16 PASS | PASS |
| 8 regression Tổng quan trên image mới | `fa00f066d1f2` | 8/8 PASS | PASS |
| 16 case box 3D qua HTTPS sau triển khai | `9311531dc1ef` | 16/16 PASS | PASS |
| 8 regression Tổng quan qua HTTPS | `ab619436ebcb` | 8/8 PASS | PASS |

24 contract UI được chạy trước và sau triển khai. Báo cáo từng bước, input, expected và actual tại http://127.0.0.1:4318; JSON/ảnh lưu trong `tmp/test-lab/<runId>/`. Kiểm tra gồm 8 module, KPI CRM, panel Landing Page/Content Studio, liên kết, hover/focus, responsive 320/390/768/1440px, độ tương phản, SVG, reduced motion, dialog và ranh giới nội dung thiết kế/print.

Trình duyệt dùng API fixture cố định và context riêng; kết quả này không xác nhận tích hợp DB/provider thật, không phải toàn bộ màn hình và không phải 618 case trong tài liệu thiết kế. Cleanup xác nhận riêng browser, container/network của từng lượt và baseline cổng hoặc container website.

Lịch sử lỗi được giữ nguyên: `925109a05163` có 3 case lỗi (panel Content Studio, responsive và chờ dialog đóng); `3aabdd5fed1f` có 1 case lỗi do đo khi shell đang chuyển kích thước. Đã bổ sung kiểu panel trung tính, chống tràn chữ, sửa selector test theo panel thật và chờ hoàn tất trạng thái UI. Expected về chiều sâu, không tràn và dialog phải đóng được giữ nguyên. Mọi lượt này đều cleanup PASS; chúng không được tính thành lượt đạt.

## Bằng chứng triển khai

- Image hiện tại: `aibeego-web:local-app-surfaces-3d-20261212`.
- CSS mới: `static/css/753ccb10ac18803d.css`; HTTPS trả 200 và checksum khớp artifact đã build.
- Build xác nhận 238 static asset cũ không đổi; JavaScript nghiệp vụ giữ nguyên.
- Chỉ recreate web; môi trường web và ID container API, worker, PostgreSQL, Redis, nginx được giữ nguyên. Không có migration DB.
- Bằng chứng: `tmp/app-surfaces-3d-20261212/rollout.json`, `https-verification.json` và manifest trong image.
- Image rollback: `aibeego-web:before-app-surfaces-3d-20261212`; xem lệnh trong README cùng thư mục.

Đây là triển khai trên tên miền thử nghiệm hiện hữu, qua kênh chuyển tiếp tới Docker local; chưa triển khai sang tên miền production khác.
