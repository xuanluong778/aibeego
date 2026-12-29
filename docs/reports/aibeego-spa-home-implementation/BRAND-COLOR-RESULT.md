# Đã đổi màu thương hiệu và thêm nút Đăng nhập

Trang chủ Spa tại http://localhost:8080 đã dùng bảng màu cũ: nền xanh đậm
#072c23 xuống #041d17, thẻ #0c3d30, chữ sáng #f3f9f6 và CTA cam #f97316.
Thiết bị ở light/dark đều hiển thị cùng màu thương hiệu. Giữ nội dung và bố cục Spa.

Header có nút Đăng nhập dẫn `/login`, luôn hiện trực tiếp trên desktop và mobile.
Mobile320 ẩn dòng phụ dưới logo để chừa chỗ cho Đăng nhập và menu; logo/wordmark
vẫn hiển thị. CTA demo và các thao tác cũ được giữ.

Build Next.js15.5.29, TypeScript và prerender thành công. Image runtime mới:
`aibeego-spa-home:local-v2`, service `spa_home`. Chỉ recreate container trang chủ,
không thay Web/API/Worker/DB hoặc cấu hình route của bản trước. Chưa push GitHub
hoặc deploy production. Bản v1 và Compose trước cập nhật được giữ để rollback.

Test Lab: http://127.0.0.1:4385. Suite `aibeego-spa-home-brand`, lượt
`67574238c21c`: **5/5 nhóm PASS,29 assertions PASS, cleanup PASS**.
Contract trước chạy: `BRAND-COLOR-ACCEPTANCE.md`; adapter mới giữ riêng expected
theo yêu cầu màu mới, không đổi lịch sử test giao diện kem trước đó.

Đã kiểm màu computed và nút Đăng nhập không đè logo/menu ở320/390 light/dark;
bấm Đăng nhập desktop đến trang thật cùng origin; demo, FAQ, form và Enter;
login/register/chính sách/API health/ready trả200. Không lỗi runtime/resource hoặc
request ghi. Đã đối chiếu ảnh desktop/mobile sau deploy. Không ghi/restore DB.

Cleanup riêng xác nhận browser/context đóng và source/config/container baseline
trước-sau test không đổi. Website là baseline được giữ chạy có chủ đích.
Không quy đổi thành coverage toàn bộ Builder hay nghiệm thu gửi email/tài khoản thật.

Bằng chứng:
- `tmp/test-lab-spa-home-brand/67574238c21c.json`
- `tmp/test-lab/67574238c21c/cleanup.json`
- `tmp/test-lab/67574238c21c/spa-8080-desktop.png`
- `tmp/test-lab/67574238c21c/spa-8080-mobile.png`
- `tmp/spa-home-local-release-v2/build.log` và `deployment.json`

Rollback chỉ bản màu/nút header: khôi phục
`tmp/spa-home-local-release-v2/compose.before.yml` sang
`deploy/spa-home-local.compose.yml`, rồi chạy Compose với ba file hiện có để
`up -d --no-deps --no-build spa_home`. Bản v1 khôi phục giao diện Spa nền kem;
không dùng bản nginx.before ở release-v1 trừ khi muốn quay về trang chủ marketing
cũ. Không restore DB khi rollback giao diện.
