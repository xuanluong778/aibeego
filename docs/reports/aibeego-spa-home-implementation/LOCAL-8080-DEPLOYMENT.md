# Đã cập nhật trang chủ Spa lên localhost:8080

Cập nhật tiếp theo: image hiện hành `aibeego-spa-home:local-v2` đã dùng màu xanh
đậm/cam như trang cũ và thêm Đăng nhập trên header theo yêu cầu chủ dự án.
Xem `BRAND-COLOR-RESULT.md`. Các lượt v1 dưới đây là lịch sử triển khai ban đầu.

Website: http://localhost:8080. Test Lab: http://127.0.0.1:4384.

## Phạm vi triển khai

Build Next.js15.5.29 với Build ID `spa-home-local-v1`; compile, TypeScript và
prerender thành công. Đóng gói image `aibeego-spa-home:local-v1` chứa artifact và
font, chạy service `spa_home`/container `aibeego-spa-home-local`, restart
`unless-stopped`. Runtime không phụ thuộc thư mục artifact tạm trong workspace.

Nginx local chuyển riêng `/`, `/spa-home-assets/_next/` và `/fonts/spa/` sang
service trang chủ. Các route ứng dụng còn lại, API, uploads và custom-domain
Landing Pages giữ cấu hình cũ. Namespace CSS/JS riêng tránh lẫn bundle với
website hiện có. Link đăng nhập/đăng ký/pháp lý dùng anchor để tải đúng ứng dụng
khi chuyển trang. Không build hoặc phát hành kèm các thay đổi Builder đang dở.

Các container Web/API/Worker/Postgres/Redis/Nginx cũ giữ nguyên ID/image.
Không ghi hay restore DB. Chưa push GitHub hoặc triển khai production.

## Kiểm chứng

Expected được định nghĩa trước trong adapter:
1. `/` trả200 với nội dung Spa, toàn bộ CSS/JS namespace trả200, container cũ giữ nguyên.
2. Tab hành trình, xác nhận lịch có điều kiện, lời nhắn và FAQ hoạt động.
3. Form rỗng báo lỗi/focus, submit bằng Enter kiểm tra thông tin và email draft;
   không hiển thị đã gửi hoặc tạo lịch thật.
4. Touch320/390 light/dark không tràn, màu heading và form đúng thiết kế.
5. Login/register/chính sách/health/ready trả200; bấm đăng nhập cùng origin và
   trở lại trang chủ chạy được demo; không lỗi runtime/resource hoặc request ghi.

Lịch sử kết quả được giữ nguyên:

| Run | Kết quả | Cleanup |
|---|---|---|
| `dc0c5a174cbe` | FAILED: Nginx rewrite chạy trước khởi tạo upstream variable, gây lỗi asset500 | PASS |
| `2e4a3e637f09` | FAILED: ứng dụng cũ chưa nhận font Lora mới, font404 | PASS |
| `72d1639d042c` | 5/5 nhóm,29 assertions PASS trên bản mount artifact | PASS |
| `202fe170ef5c` | 5/5 nhóm,29 assertions PASS sau đóng gói runtime image độc lập | PASS |

Đã sửa thứ tự cấu hình upstream/rewrite và chuyển riêng font Spa sang service
mới. Giữ expected của test. Browser/context được đóng, source/config và
container baseline trước/sau test không đổi; deployment chủ đích được giữ chạy.
Build container `--rm` đã dọn. Không tính 29 assertions thành29 test case hoặc
coverage toàn bộ Builder. Chưa kiểm provider gửi email/đăng ký tài khoản thật.

Bằng chứng cuối:
- `tmp/test-lab-spa-home-deployed/202fe170ef5c.json`
- `tmp/test-lab/202fe170ef5c/cleanup.json`
- `tmp/test-lab/202fe170ef5c/spa-8080-desktop.png`
- `tmp/test-lab/202fe170ef5c/spa-8080-mobile.png`
- `tmp/spa-home-local-release-v1/build.log`, `build-result.json`, `deployment.json`

## Vận hành local

Service bổ sung được khai báo trong `deploy/spa-home-local.compose.yml`:

```powershell
docker compose -p aibeego -f docker-compose.yml -f docker-compose.local.yml -f deploy/spa-home-local.compose.yml up -d --no-deps --no-build spa_home
```

Chạy lại kiểm thử website:

```powershell
node scripts/test-lab/aibeego-spa-home-deployed-server.cjs
# Nếu Test Lab4384 đang chạy thì không cần khởi động thêm.
$env:TEST_LAB_PORT='4384'
node scripts/test-lab/run.cjs aibeego-spa-home-deployed
```

Rollback riêng trang chủ (không DB): chép
`tmp/spa-home-local-release-v1/nginx.before.conf` trở lại
`docker/nginx/nginx.local.conf`, chạy `docker exec marketingspa-nginx nginx -t`,
sau đó `docker exec marketingspa-nginx nginx -s reload`. Kiểm lại `/` và `/login`,
rồi mới dừng `aibeego-spa-home-local` nếu muốn. Giữ backup này cho tới khi bản
local được chấp nhận. File Nginx đang bind-mount; không reload nếu `nginx -t` lỗi.
