# Đổi màu trang chủ Spa và thêm Đăng nhập trên header

Expected theo yêu cầu mới: giữ nội dung/bố cục Spa; dùng bảng màu trang chủ cũ
trong `tmp/spa-home-implementation/home.before.css`: nền #072c23 xuống #041d17,
surface #0c3d30, chữ #f3f9f6, chữ phụ #c2ddd0, CTA #f97316 và nhấn #fb923c.
Áp dụng cố định cả khi thiết bị chọn light/dark. Không quay lại nội dung marketing cũ.

Header có link **Đăng nhập** href `/login`, luôn thấy trực tiếp trên desktop và
mobile320/390, không cần mở menu, không đè logo/nút menu; click tới đăng nhập thật.
Giữ CTA demo, menu mobile, form và các nút hiện có. Mobile320 không tràn.

Kiểm qua adapter `aibeego-spa-home-brand` trong Test Lab4385 sau khi build/deploy
image mới lên8080. Giữ các expected chức năng của suite deployed trước; expected
màu được version riêng theo yêu cầu mới này, không sửa lịch sử test cũ. Kiểm màu
thực tế, header login và đường dẫn, demo/FAQ, form, responsive và API. Có setup,
cleanup browser/context, baseline container/source/config trước-sau riêng.
Không ghi/restore DB. Build và deploy chỉ service trang chủ Spa; giữ app/API hiện có.
