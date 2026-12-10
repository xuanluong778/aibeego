# Kết quả triển khai bảo mật lên aibeego.com

**Đã triển khai thành công các bản sửa mục 1–9 lên https://aibeego.com ngày 10/12/2026.** API/web mới khởi chạy lúc khoảng **16:43:45, giờ Việt Nam**. Kiểm tra sau triển khai đạt; không cần kích hoạt khôi phục.

## Bản đang chạy

| Thành phần | Giá trị |
| --- | --- |
| Release | `security-20261210-635a284791` |
| Commit nền | `652376e4b4fc03f4693f2fd59472d5fbdd4f5730` |
| SHA-256 tập bản sửa | `635a284791a5c41c1660434f57b6458a39f33178c504c1b8693e1e60a1d4a647` |
| API image | `aibeego-api:security-20261210-635a284791` |
| API image ID | `sha256:2bdea737dca0fef1446caba7546c9d3ed2f40c3ca4df2c6a9b613e04bb96406b` |
| Web image | `aibeego-web:security-20261210-635a284791` |
| Web image ID | `sha256:f7ba9c90446f2c3e0d06476b44910720e9a4a15dd05522bbd6129005f105c05b` |
| Chế độ API/web | `NODE_ENV=production` |

Image ID thực tế, metadata release trong hai container và checksum của **36 file nguồn** trên VPS đã khớp gói được kiểm tra. Nguồn tại `/var/www/aibeego_com_usr/aibeego-github` nhận đúng các bản sửa; Git HEAD vẫn là commit nền và working tree có thay đổi chưa commit.

Các biến môi trường được đối chiếu riêng, không ghi giá trị bí mật vào báo cáo. Thay đổi môi trường duy nhất là `NODE_ENV` từ `development` sang `production`. Redis và SMTP hiện có được giữ nguyên.

## Phạm vi bảo mật đã đưa lên production

1. Đóng đăng ký bỏ qua OTP và chặn liên kết Google vào tài khoản mật khẩu chưa xác minh email.
2. Sửa cách render CSS Landing Page và lọc dữ liệu typography để ngăn chèn HTML/CSS không hợp lệ.
3. Giới hạn trường User trả về trong API nhân sự; tách dữ liệu hợp đồng/lương khỏi hồ sơ cơ bản.
4. Tải file HR qua API xác thực có kiểm tra quyền hiện tại; chặn URL `/uploads/hrm/*` trực tiếp, kể cả chữ ký cũ.
5. Kiểm tra trạng thái tổ chức/User/nhân viên từ DB khi dùng phiên; khóa/mở tổ chức thu hồi phiên cũ, phối hợp với refresh và WebSocket.
6. Reset mật khẩu/ngừng nhân viên và thu hồi phiên trong transaction; kiểm tra quyền quản lý tài khoản và cấp bậc.
7. Từ chối slug Landing Page mơ hồ giữa các tổ chức; kiểm tra phạm vi trước khi dùng cache và gắn tổ chức cho luồng tương tác công khai.
8. Bắt buộc quyền `settings.manage` khi thay đổi chi nhánh; cập nhật nút tạo nhanh theo quyền.
9. Dùng rate limit Redis Lua nguyên tử, có TTL/trần tài nguyên/hạn mức chung; chặn thao tác khi production không kiểm tra được quota.

Chi tiết: [bản sửa 1–4](./SECURITY-FIXES-1-4-2026-12-10.md), [bản sửa 5–9](./SECURITY-FIXES-5-9-2026-12-10.md).

## Kiểm chứng trước triển khai

| Kiểm tra | Kết quả |
| --- | --- |
| Build shared/database/API từ lockfile | Đạt |
| Build Next.js production, TypeScript và ESLint | Đạt; còn cảnh báo lint không chặn build |
| Source regression mục 1–4 | 11/11 nhóm đạt |
| Source regression mục 5–9 | 17/17 nhóm đạt |
| API thật với PostgreSQL/Redis thử nghiệm | 16/16 nhóm đạt trên image cuối cùng |
| Trình duyệt với web/API thử nghiệm | 4/4 nhóm đạt trên image cuối cùng |
| Đối chiếu cấu trúc Prisma với runtime hiện có | Khớp; không cần migration |
| Kiểm tra whitespace bằng `git diff --check` | Đạt |

16 nhóm tích hợp bao gồm: readiness PostgreSQL/Redis; cookie refresh Secure/HttpOnly; đăng ký cũ bị chặn mà không tạo User; hồ sơ không chứa hash/Google ID/hợp đồng; quyền chi nhánh; upload/download đúng byte; URL HR trực tiếp bị chặn; quyền tải bị thu hồi có hiệu lực ngay; tài liệu sai tổ chức/đã lưu trữ bị từ chối; reset mật khẩu và ngừng nhân viên làm mất hiệu lực phiên; reset/khóa tổ chức chạy đồng thời với refresh; mở lại tổ chức không phục hồi phiên cũ; slug mơ hồ bị từ chối; hai instance dùng chung counter Redis.

Trình duyệt đã mở Landing Page qua Next SSR, đăng nhập qua form thực, vào hồ sơ nhân viên và tải tài liệu bằng nút giao diện với nội dung byte khớp. Không có lỗi JavaScript chưa được xử lý trên các trang đã kiểm tra.

Môi trường thử dùng dữ liệu giả, PostgreSQL/Redis riêng và network nội bộ. Không sử dụng credential hoặc dữ liệu khách hàng production. Các request trình duyệt ra ngoài môi trường thử bị chặn.

Sau khi xác minh website thật, đã dọn 5 container và 2 network thử nghiệm của đợt phát hành, hủy dữ liệu/credential QA. Các container cục bộ khác không bị thay đổi.

## Kiểm chứng sau triển khai

| URL công khai | HTTP thực tế | Ý nghĩa |
| --- | --- | --- |
| `/login` | 200 | Trang đăng nhập hoạt động |
| `/api/v1/health` | 200 | API phản hồi |
| `/api/v1/ready` | 200 | Readiness đạt |
| `/api/v1/auth/me`, không đăng nhập | 401 | Không cấp thông tin người dùng ẩn danh |
| `/uploads/hrm/security-probe/nonexistent.txt` | 403 | Đường tải HR trực tiếp bị chặn |
| `/api/v1/hrm/documents/00000000-0000-4000-8000-000000000000/download`, không đăng nhập | 401 | API tài liệu yêu cầu xác thực |

Kiểm tra thêm bằng Chromium trên website thật: form đăng nhập hydrate thành công; **16 script JavaScript** tĩnh tải thành công; không ghi nhận lỗi tài nguyên tĩnh hoặc lỗi JavaScript chưa xử lý. Không gửi thông tin đăng nhập hay tạo/sửa dữ liệu nghiệp vụ trong kiểm tra production.

API/web đều `running`, `RestartCount=0` khi bàn giao. PostgreSQL, Redis và Nginx giữ nguyên container ID. Nginx được kiểm tra cấu hình và reload để nhận địa chỉ API/web mới. Uploads giữ trên bind mount hiện có. Không chạy migration, seed hoặc thao tác làm sạch dữ liệu production.

## Bản dự phòng và hồ sơ triển khai

VPS giữ thư mục chỉ root truy cập: `/opt/marketingaz/releases/security-20261210-635a284791/`.

- `receipt.json`, `status.json`, `promote.log`: checksum gói, image, kết quả và nhật ký triển khai.
- `docker-compose.release.before.yml`, `runtime-before.json`: cấu hình/image trước triển khai.
- `source-before.tar`, `source-metadata.json`: nguồn cũ và thông tin chủ sở hữu/quyền file.
- Hai image trước triển khai có tag `aibeego-api:before-security-20261210-635a284791` và `aibeego-web:before-security-20261210-635a284791`.

Quy trình có tự khôi phục nếu lỗi trong lúc chuyển hoặc kiểm tra sau chuyển. Bản phát hành này đã hoàn tất, không kích hoạt nhánh đó. Xem [script và hướng dẫn vận hành](../deploy/security-20261210/README.md) trước khi khôi phục thủ công; cần kiểm tra không có bản mới hơn đang chạy.

## Việc còn cần theo dõi

- Dữ liệu lịch sử có thể bị ảnh hưởng trước bản sửa: tài khoản từng đăng ký không qua OTP, hash từng bị đọc hoặc tài liệu từng được chia sẻ. Cần đối chiếu audit và xác minh chủ tài khoản trước khi quyết định thu hồi phiên/đặt lại mật khẩu. Triển khai này không tự xóa hoặc sửa hàng loạt tài khoản cũ.
- Theo dõi 429/503 và điều chỉnh hạn mức theo lưu lượng thực tế; chưa chạy kiểm thử tải lớn trên production.
- Kết quả xác nhận phạm vi bản sửa 1–9 và các luồng đã kiểm tra; không phải chứng nhận toàn bộ ứng dụng không còn lỗ hổng. Luồng gửi email/OTP, Google OAuth thật và các provider trả phí chưa được chạy đầu cuối trong đợt phát hành này.
- Mã nguồn và tài liệu bàn giao được đồng bộ vào nhánh `main` của [repository aibeego](https://github.com/xuanluong778/aibeego). Container hiện tại được dựng từ commit nền cộng tập bản sửa có checksum nêu trên; Git HEAD của checkout trên VPS vẫn giữ commit nền tại thời điểm triển khai. Lần deploy từ Git tiếp theo cần mang theo tập bản sửa này.
