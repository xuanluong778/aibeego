# MAZ SEO 1.5.2 — tách dịch vụ, hạn mức và triển khai

Ngày ghi nhận: 13/12/2026, giờ Việt Nam.

## Kết quả

- Đã phát hành backend/UI mới trên **marketingautoaz.com** (web chính, PM2), **aibeego.com** (web test, Docker) và local `127.0.0.1:8080`.
- Đã cập nhật **MAZ SEO 1.5.1 → 1.5.2** trên **itsieuviet.com** bằng chức năng upload/cập nhật plugin của WordPress. WordPress xác nhận cập nhật thành công; trang Tổng quan hiển thị phiên bản 1.5.2 và máy chủ `https://marketingautoaz.com`.
- Trang plugin không còn hiển thị thông báo hết hạn sai. Trạng thái hiện tại là **Chưa kết nối**; đang chờ xác nhận riêng cho bước cấp kết nối HMAC lâu dài tới web chính.
- Tài khoản Platform Super Admin đang đăng nhập trên marketingautoaz.com hiển thị **“Admin · Đầy đủ quyền, không giới hạn bài viết”** từ dữ liệu backend thật.

## Quy tắc gói

| Gói Content SEO | Hạn mức mỗi tháng |
|---|---:|
| Basic | 30 bài |
| Pro | 120 bài |
| VIP | 500 bài |
| Platform Super Admin (`SUPER_ADMIN`) | Không giới hạn |

Hạn mức dùng chung theo tổ chức, bao gồm các thành viên và website kết nối. Đặt lại đầu tháng dương lịch theo `Asia/Ho_Chi_Minh`. Nâng/hạ gói hoặc đổi thành viên không xóa số lượt đã dùng trong tháng.

Viết đơn, viết hàng loạt và viết lại toàn bài dùng chung bộ đếm `seo_articles` trong `plan_usage`. Chấm điểm, gợi ý ngắn và đăng lại nội dung đã có không tính thành một bài AI mới. Giữ chỗ trước khi gọi AI; dùng transaction và khóa PostgreSQL để không nhận vượt hạn mức khi nhiều yêu cầu chạy cùng lúc. Lượt lỗi/hủy được trả lại khi pipeline kết thúc xử lý lỗi; bài đang xử lý vẫn chiếm lượt giữ chỗ.

Quyền Admin dựa trên role từ database, yêu cầu tài khoản/tổ chức còn hoạt động và không thuộc `WORK_ONLY`. Không biến mọi quản trị viên WordPress hoặc chủ cửa hàng thành Platform Super Admin. Giữ nguyên kiểm tra đăng nhập, HMAC, nonce, quyền từng bài và giới hạn kỹ thuật. Các hạn mức Auto Post/ảnh/email và giá gói hiện hữu không đổi. Gói `msp-*` cũ được giữ quyền SEO với mức Pro 120 bài; gói `abg-*` theo đúng tier.

## Nguyên nhân và cách sửa

Link gia hạn trước đây được tạo từ `api_base` đã kế thừa trong dữ liệu plugin cũ. Vì vậy thay tên plugin chưa đủ để loại bỏ máy chủ cũ. Bản mới giới hạn máy chủ dịch vụ vào Marketing Auto AZ/AiBeeGo, mặc định web chính; không gửi khóa đã cấp cho dịch vụ khác sang máy chủ mới. Khi chuyển từ nguồn ngoài danh sách, chỉ xóa kết nối/cache quyền trong namespace MAZ, giữ bài viết, media và thiết lập SEO. Người dùng cần ghép nối lại với đúng hệ thống.

Dữ liệu xác minh quá cũ, chưa ghép nối hoặc mất kết nối không còn bị gắn nhãn chung là “Gói đã hết hạn”. Chỉ lý do hết hạn thực mới dùng thông báo hết hạn. Các tên class/constant legacy còn lại phục vụ tương thích mã và dữ liệu; không phải kết nối tới seoauto.vn.

Backend cấp quyền plugin từ gói thật và role thật, bổ sung hạn mức đã ký vào entitlement. UI WordPress và mục Website & Plugin hiển thị gói/hạn mức tương ứng, tách rõ phiên bản ZIP tải xuống với trạng thái plugin đã xác minh trên website.

## Triển khai và bảo toàn

Web chính thực tế chạy tại `/var/www/marketingaut_usr/data/releases/aibeego-merge-20261208` bằng PM2. Đã cập nhật hai tiến trình API (44, 46) và web (48), giữ PID các worker và dịch vụ khác. Chỉ thêm mô-đun SEO/Content AI, phần Website & Plugin, ZIP và Prisma client mở rộng theo schema cũ của chính môi trường này. Migration thêm 11 bảng SEO, không sửa/xóa dữ liệu nghiệp vụ cũ, không restore database. Bản sao runtime/khôi phục được giữ riêng trên máy chủ với quyền truy cập hạn chế.

Trên aibeego.com và local, chỉ thay các phần cần thiết của API/Settings, giữ các module và static asset ngoài phạm vi. Đã kiểm tra HTTP health/readiness, route mới yêu cầu xác thực, checksum ZIP và artifact runtime sau phát hành.

Một lượt thử trước đó nhắm vào stack Docker `aibeego9999` trên VPS web chính đã tự rollback API/web vì endpoint public không khớp. Đây là stack khác với PM2 đang phục vụ tên miền. Migration additive của lượt thử vẫn còn trong DB Docker riêng; không restore hoặc xóa DB để dọn. Kết quả thử Docker không được dùng để tuyên bố web chính đã phát hành; xác nhận cuối dựa trên PM2 và URL public thật.

## Kiểm thử có báo cáo Test Lab

Mở **http://127.0.0.1:4318**. Các lượt dưới đây đều có expected/input/actual và kết quả cleanup riêng.

| Suite | Lượt chạy | Case | Kết quả / cleanup |
|---|---|---:|---|
| Typecheck API/UI, editor JS, 96 PHP lint | `2aa58ecdb4cf` | 4 | PASS / PASS |
| Quota và quyền, PostgreSQL riêng | `097ba5196798` | 15 | PASS / PASS |
| WordPress 6.7/PHP 8.2/MySQL 8 riêng | `891d974146f3` | 14 | PASS / PASS |
| Migration additive, baseline và lặp lại | `847b2cef9eb1` | 3 | PASS / PASS |
| API artifact local | `f8cd64261db6` | 10 | PASS / PASS |
| UI artifact local | `923a1106ba5a` | 9 | PASS / PASS |
| API artifact aibeego.com | `4d2c0f717945` | 10 | PASS / PASS |
| UI artifact aibeego.com | `2f5647335360` | 9 | PASS / PASS |
| API native PM2 web chính | `ec291c7154a2` | 10 | PASS / PASS |
| UI native trước phát hành | `2a15bdd1a774` | 9 | PASS / PASS |
| UI local sau phát hành | `a7a374f6146c` | 9 | PASS / PASS |
| UI aibeego.com sau phát hành | `3e6dc927b473` | 9 | PASS / PASS |
| UI marketingautoaz.com sau phát hành | `1b9b861d8636` | 9 | PASS / PASS |

Đây là các lượt kiểm tra có hồi quy lặp lại, **không phải toàn bộ 688 case thiết kế đã chạy**. API/Chromium dùng danh tính, DB nghiệp vụ và AI fixture; quota có PostgreSQL thật riêng; WordPress có MySQL thật riêng. Không tạo/xuất bản bài thử hoặc gọi AI trả phí trên website khách hàng. Thao tác cập nhật plugin thật được kiểm chứng bằng giao diện quản trị, không gán thành case tự động hóa.

Các lượt lỗi cũ được giữ nguyên. Lượt UI native `4785e2ebf491` lỗi khi đo ngay lúc chuyển viewport và lỗi nhận diện PID Next đổi process title; cleanup lúc đó vẫn ghi FAILED. Đã dọn tiến trình thử sau khi xác minh cwd/executable, bổ sung chờ layout responsive ổn định, chạy lại đạt và xác nhận riêng cổng 4337 đóng/PID thử không còn. Không sửa expected hoặc đổi lượt lỗi cũ thành PASS.

## Gói phát hành

- Phiên bản: **1.5.2**, 102 file, 96 file PHP.
- ZIP: **194454 byte**.
- SHA256: `739474e1243b98e66e7be5dc4eb882bc343aaf590452746deb43ec9490f4ed5f`.
- Root `maz-seo.zip`, `apps/api/assets/maz-seo.zip` và ZIP do các runtime phục vụ đã được đối chiếu.
- Web chính: `https://marketingautoaz.com/settings?tab=websites#wordpress-plugin`.
- Web test: `https://aibeego.com/settings?tab=websites#wordpress-plugin`.

## Giới hạn đã ghi nhận

Chưa xác nhận ghép nối HMAC và chạy AI trên itsieuviet.com; đang chờ xác nhận quyền kết nối. Chưa kiểm toàn bộ phiên bản WordPress/PHP hoặc các SEO adapter ngoài native trong sandbox. Quota trả lượt cho lỗi/hủy mà pipeline bắt được; chưa bổ sung đối soát tự động lượt giữ chỗ khi tiến trình bị dừng đột ngột. Không khẳng định mọi chức năng toàn hệ thống đã được hồi quy.
