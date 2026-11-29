# Quy ước tổ chức source và dữ liệu

## Thành phần chính

| Vị trí | Vai trò | Quy tắc |
| --- | --- | --- |
| `apps/*/src`, `packages/*/src` | Mã nguồn ứng dụng và thư viện | Giữ nguyên cấu trúc workspace và import |
| `apps/web/public` | Tài sản website và template | Không xóa theo tên hoặc chỉ vì trùng nội dung; URL có thể được lưu trong database |
| `packages/database/prisma` | Schema, migration và seed | Giữ cả lịch sử migration |
| `scripts`, `tests`, `.github` | Công cụ và kiểm thử | Giữ đường dẫn đang được package scripts và CI tham chiếu |
| `deploy`, `docker`, Compose, PM2 | Cấu hình vận hành | Không di chuyển khi chưa cập nhật toàn bộ nơi sử dụng |
| `docs`, `review-code` | Tài liệu và đặc tả | Xem [mục lục tài liệu](../README.md) |

## Cache và file sinh ra

- `node_modules`: dependencies cần cho chạy/build/test. Không xóa bản đang sử dụng để tiết kiệm dung lượng.
- `.pnpm-store`: kho tải package có thể tái tạo; không đưa vào Git hoặc Docker build context. Sau khi dọn, cài offline có thể không thực hiện được.
- `*.tsbuildinfo`: trạng thái build tăng dần của TypeScript. Chỉ dọn khi không có build/watch đang chạy.
- `.tmp/cleanup-validation`: công cụ kiểm chứng cục bộ cho đợt dọn; không phải mã nguồn ứng dụng.
- `tmp` và `.tmp` hiện còn fixture, harness, rollback và dump được script tham chiếu. Không xóa hoặc di chuyển nguyên cây chỉ vì tên là “tmp”.
- `tmp-credit-economy-build` là snapshot compile lịch sử đã được Git theo dõi. Được bảo toàn trong lần dọn này; Docker và Prettier bỏ qua. Thay đổi lưu trữ snapshot này cần kiểm tra riêng.

Các đầu ra QA mới nên nằm dưới `.tmp/qa/YYYY-MM-DD-ten-tac-vu/`. Khi thay vị trí fixture, cần cập nhật script sử dụng và kiểm thử lại. Bằng chứng cần lưu dài hạn đặt trong `docs/evidence` hoặc `docs/reports`.

## Dữ liệu cần bảo toàn

- `.env` và các khóa môi trường không được đưa vào báo cáo hoặc Git.
- `apps/api/uploads` chứa dữ liệu người dùng và đang được container API mount. Không xóa file “mồ côi” nếu chưa đối chiếu database.
- Volume PostgreSQL và Redis nằm ngoài cây source. Dọn source không bao gồm xóa volume, truncate log giao dịch hoặc chạy `docker system prune --volumes`.
- ZIP backup được giữ nguyên. Chỉ bỏ bản giải nén khi SHA-256 của từng file khớp member trong ZIP và ZIP đọc được.

## Khôi phục các bản backup giải nén đã dọn

Tại thư mục gốc, giải nén lại snapshot 11/11 khi cần restore:

```powershell
Expand-Archive -LiteralPath './marketingspa-db-full-20261111_224328.zip' -DestinationPath './backups/local-sync'
```

Snapshot 16/11 được giữ riêng:

```powershell
Expand-Archive -LiteralPath './backups/github-sync/marketingspa-sync-20261116.zip' -DestinationPath './backups/github-sync'
```

Hai ZIP là hai mốc dữ liệu khác nhau. Kiểm tra ZIP/CRC và SHA-256 không thay thế một lượt restore thử database. Xem [hướng dẫn dựng local](../../DEPLOY-LOCAL-DOCKER.md) để thực hiện restore khi cần.

## Đối chiếu lần sắp xếp này

Ánh xạ vị trí cũ/mới và SHA-256 nằm trong `docs/reports/cleanup-execution-2026-11-28/ORGANIZATION_PLAN.json`. ZIP khôi phục lưu các tệp gốc trước khi sắp xếp, không chứa `.env` hoặc uploads. Các báo cáo audit cũ được giữ làm snapshot lịch sử và có thể chứa đường dẫn trước khi di chuyển.
