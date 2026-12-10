# Phát hành bảo mật ngày 10/12/2026

Các script trong thư mục này dành riêng cho bản phát hành `security-20261210-635a284791` của aibeego.com. Không dùng như công cụ triển khai tổng quát. Script có kiểm tra commit, checksum nguồn, image, môi trường và chủ sở hữu container thử nghiệm.

## Kiểm tra trước triển khai

1. `python deploy/security-20261210/prepare.py`: tạo context từ Git HEAD và 36 file ứng dụng đã sửa. Không đưa env vào context.
2. `python deploy/security-20261210/preflight.py`: đọc trạng thái máy chủ qua SSH alias có sẵn, kiểm tra nguồn và cấu trúc Prisma. Không in bí mật hoặc ghi DB.
3. `python deploy/security-20261210/build.py api` và `.../build.py web`: dựng image Linux từ lockfile; giữ kiểm tra TypeScript/ESLint. Builder xóa nguồn cũ trước khi chép context để không mang theo file dư từ image nền.
4. `python deploy/security-20261210/qa-environment.py`: tạo PostgreSQL/Redis/API dùng dữ liệu giả trên network nội bộ; `--recreate-api` thay riêng API thử nghiệm có đúng label.
5. `python deploy/security-20261210/qa-api.py`: chạy 16 nhóm tích hợp trên API thật. Chỉ xóa counter Redis của container QA được xác minh label/network trước mỗi lần chạy.
6. `python deploy/security-20261210/qa-web.py` rồi `node deploy/security-20261210/qa-browser.cjs`: kiểm tra trang công khai, đăng nhập và tải hồ sơ bằng trình duyệt. Proxy thử nghiệm chỉ mở cổng 18041 trên loopback; các request trình duyệt ra ngoài bị chặn.

## Phát hành

`package.py` yêu cầu báo cáo tích hợp và trình duyệt khớp image cuối cùng, kiểm tra lại SHA-256 từng file rồi đóng gói image/nguồn. `upload.py` chuyển gói qua SSH/SCP, kiểm tra dung lượng và tạo thư mục riêng chỉ root truy cập được.

`promote.py --launch` khởi chạy tiến trình tách khỏi SSH trên VPS. `promote.py` đọc trạng thái. Không chạy lại bản phát hành đã hoàn tất để ghi đè một triển khai khác.

`promote-remote.py` là nội dung chạy trên máy chủ: kiểm tra baseline/checksum, nạp image, sao lưu override và nguồn, đối chiếu môi trường, chỉ thay API/web, đợi readiness, reload Nginx rồi kiểm tra URL công khai. Chỉ `NODE_ENV` chuyển sang `production`. Khi thất bại sau bước chuyển, script khôi phục override/image/nguồn đã lưu và kiểm tra lại readiness.

Không chạy migration/seed trên production. File uploads được giữ trên bind mount hiện có. PostgreSQL, Redis và Nginx phải giữ nguyên container ID.

## Bằng chứng và khôi phục

Artifact, log và báo cáo máy đọc nằm trong `tmp/security-release-20261210/` đã được Git ignore. Có thể chứa thông tin vận hành; không commit toàn bộ thư mục này. Mật khẩu trong fixture chỉ dùng cho DB thử nghiệm cô lập; không đưa credential production về máy cục bộ.

Máy chủ giữ gói tại `/opt/marketingaz/releases/security-20261210-635a284791/`: `status.json`, `receipt.json`, `runtime-before.json`, `docker-compose.release.before.yml`, `source-before.tar`, `source-metadata.json`, `promote.log`. Hai image cũ được gắn tag `aibeego-api:before-security-20261210-635a284791` và `aibeego-web:before-security-20261210-635a284791`.

Khi cần khôi phục sau một bản triển khai thành công, phải xác nhận đây vẫn là bản đang chạy, khôi phục override và 36 file nguồn theo backup/metadata, recreate riêng API/web bằng cùng bốn compose file, kiểm tra readiness và reload Nginx. Không xóa uploads hay restore DB vì bản phát hành này không đổi schema/dữ liệu. Không ghi đè một triển khai mới hơn.

Kết quả thực tế được ghi trong [báo cáo triển khai](../../review-code/SECURITY-DEPLOYMENT-2026-12-10.md).
