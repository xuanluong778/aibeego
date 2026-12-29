# Kết quả bản vẽ tương tác sidebar AI

Prototype `aibeego-ai-sidebar-simple.html` giữ bảng màu xanh/cam AiBeeGo.
Có Outline7 phần xổ/thu, gợi ý dàn ý toàn trang theo Spa/dịch vụ, chỉnh chữ
theo từng hộp, preview cuộn theo focus, lịch chọn ngày/giờ, giá/chế độ ưu đãi,
gợi ý AI mô phỏng3 lựa chọn, SEO/ảnh chia sẻ, Form demo, footer Apply,
xác nhận viết lại toàn trang và Hoàn tác.

## Kiểm thử prototype

- Contract chốt trước chạy: `DEMO-ACCEPTANCE.md`.
- Test Lab: http://127.0.0.1:4399, suite `landing-page-ai-sidebar-demo`.
- Lượt cuối **`da2aa6a89b14`:7 case /54 assertions PASS**, cleanup **PASS**.
- Lượt trước `19e740132f48`:7/50 PASS + cleanup PASS;
  `8ad427b3e53d`:7/52 PASS + cleanup PASS. Các lượt sau bổ sung dàn ý chi tiết
  và hành vi thu/mở accordion, giữ nguyên expected đã có; không cộng ba lượt
  thành số case nghiệp vụ mới.
- Kiểm tra1024/768/390/320px, light/dark, bàn phím Enter/Escape.
- Xem ảnh desktop/mobile thực tế Chromium trong artifacts của lượt cuối.

Report: `tmp/test-lab-ai-sidebar-demo/da2aa6a89b14.json`.
Evidence/ảnh/snapshot: `tmp/test-lab/da2aa6a89b14/`.
Cleanup riêng: `tmp/test-lab/da2aa6a89b14/cleanup.json`:
browser/context/server được đóng, cổng tạm giải phóng, source/config/runtime
website không đổi, không dùng DB, không request ngoài origin.
Test Lab4399 được giữ chạy để xem báo cáo.

Fragment cuối64,483bytes; SHA256
`05c2e3bb03f7c38af269d29af30243793a9743b42a384823d62503b4c82ae173`.

## Giới hạn

Đây là bản vẽ tương tác độc lập, AI dùng dữ liệu mô phỏng. Apply chỉ cập nhật
bản nháp trong bộ nhớ trình duyệt. Chưa triển khai giao diện/tính năng này
vào app hoặc website local8080. Không kiểm AI/provider thật, CRM thật hay
toàn bộ bộ Test Design ứng dụng. Không thay Facebook App Review,
marketingautoaz.com, cấu hình, source app hoặc dữ liệu website.
