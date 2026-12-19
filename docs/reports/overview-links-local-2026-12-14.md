# Cập nhật box Tổng quan trên localhost — 14/12/2026

Đã build và triển khai Web tại http://localhost:8080/overview.

| Box | Link |
|---|---|
| Landing Page | /landing-pages/templates |
| Kết nối Fanpage (thay Đăng bài Fanpage) | /content?tab=channels |
| Tài chính & Billing (thay Lịch hẹn & Dịch vụ) | /finance-billing |
| Quản lý nhân sự (thay Doanh thu & Báo cáo) | /hrm |

Dùng link tương đối, cập nhật mô tả/biểu tượng/từ khóa tìm kiếm và bản tiếng Anh. Giữ 12 box; tiêu đề Tổng quan giữ màu #fb923c. Source ở apps/web/src/components/overview/quick-access-section.tsx đã được đồng bộ giữa workspace chính và checkout dev, chưa commit/push thay đổi box lên GitHub trong lượt này.

Docker production build PASS, giữ lint/typecheck; image aibeego-web:overview-links-20261214. Có bản quay lui aibeego-web:before-overview-links-20261214. Chỉ recreate marketingspa-web và reload Nginx; API, Worker, PostgreSQL, Redis và container Nginx giữ ID/image/tập mount so baseline. Đồng bộ generated landing-page-builder-version.json với bundle mới để tránh lệch marker do bind mount public. Không restore hay dọn DB website.

Test Lab: http://127.0.0.1:4338

| Suite | Case | Cleanup | Run |
|---|---|---|---|
| overview-links-candidate | 8/8 PASS | PASS | 45643f2b54c2 |
| overview-links-deployed | 8/8 PASS | PASS | f954ae4340bc |

Cùng tám contract được lặp lại trước/sau triển khai, không phải 16 case nghiệp vụ độc lập. Expected từ bốn URL người dùng cung cấp, xác định trước chạy. Mỗi box kiểm trên viewport 1440 và 390: đúng tiêu đề/href, bấm cả box mở đúng pathname/query, tổng vẫn 12 box và tiêu đề Tổng quan vẫn màu cam. Input/expected/actual và ảnh lưu trong từng run. Các suite lịch sử không bị chỉnh oracle hay coi là đã chạy; không phải toàn bộ test design.

API là browser fixtures, chặn Socket.IO/WebSocket và request ngoài phạm vi. Context được đóng sau từng case; browser đóng cuối suite. Candidate container mang label runId được xóa, cổng 4337 trở về trống; deployed suite giữ nguyên website. Cleanup xác nhận riêng PASS; không ghi dữ liệu website.

Bằng chứng build/deploy: C:/Users/xuan Luong/.codex/worktrees/dev-k3s-activation/aibeego/tmp/overview-links-20261214/. Ảnh/JSON Test Lab tại tmp/test-lab/<runId>/ của checkout đó. Để chạy lại khi server Test Lab đang mở: tại checkout dev, đặt TEST_LAB_PORT=4338 rồi chạy node scripts/test-lab/run.cjs overview-links-deployed.
