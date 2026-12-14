=== MAZ SEO ===
Contributors: marketingautoaz, maz-seo
Tags: seo, wordpress, maz-seo, marketingautoaz, schema, open-graph, rank-math, yoast
Requires at least: 6.0
Tested up to: 6.7
Requires PHP: 8.0
Stable tag: 1.5.2
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Kết nối WordPress với Marketing Auto AZ (MAZ SEO) — Open Graph, Schema JSON-LD, đồng bộ Rank Math/Yoast/AIOSEO, đăng bài tự động & SEO Audit.

== Description ==

MAZ SEO (slug: `maz-seo`) kết nối website WordPress với nền tảng Marketing Auto AZ / Aibeego qua Application Password (WP REST Bridge) hoặc mã ghép nối một lần (SA-XXXX-XXXX / MAZ-XXXX-XXXX) có ký số HMAC-SHA256.

Tính năng chính:
* Đồng bộ tự động SEO Title, Meta Description, Focus Keyword, Canonical, Robots, Open Graph & Schema JSON-LD cho Rank Math, Yoast SEO, All in One SEO hoặc chế độ Native tích hợp sẵn.
* Tự động tải ảnh đại diện (Featured Image) về WordPress Media Library khi xuất bản từ Content SEO.
* Hỗ trợ REST Bridge chuẩn `maz-seo/v1` và tương thích ngược `seoauto/v1`.
* Kết nối các API `/api/v1/wordpress-plugin/*` của hệ thống Marketing Auto AZ / Aibeego.
* Tự động di chuyển dữ liệu an toàn từ plugin cũ (`seoauto-seo-helper`, `siteauto-post`) không làm mất kết nối.

== Installation ==

1. Vào Cài đặt → Website xuất bản → WordPress Plugin trên hệ thống và tải file `maz-seo.zip`.
2. Trong WordPress Admin, vào Plugins → Add New → Upload Plugin, chọn `maz-seo.zip` và bấm Install Now → Activate.
3. Kết nối website qua Application Password (Cài đặt → Website xuất bản) hoặc ghép nối nhanh bằng mã tại WP Admin → MAZ SEO → Kết nối.

== Changelog ==

= 1.5.2 =
* Độc lập Marketing Auto AZ (marketingautoaz.com chính, aibeego.com test). Không dùng kết nối/gói/khóa từ dịch vụ khác; yêu cầu ghép nối lại khi chuyển máy chủ.
* Basic 30, Pro 120, VIP 500 bài SEO mỗi tháng; Admin hệ thống không giới hạn. Hạn mức dùng chung theo tổ chức, đầu tháng giờ Việt Nam; lỗi không tính, viết lại toàn bài có tính.
* Không hiển thị dữ liệu xác minh cũ hoặc mất kết nối thành “gói đã hết hạn”.

= 1.5.1 =
* Sửa bridge publish và quyền theo từng bài / loại bài / batch.
* Tải link, ảnh và gói cập nhật bằng kết nối public có giới hạn, kiểm DNS và redirect.
* Thu hồi khóa ở máy chủ trước khi báo ngắt kết nối; gợi ý AI có preview/apply/rollback.
* Đồng bộ entitlement ngắn hạn và kiểm tra lại mỗi 15 phút; nonce/counter dùng kho nguyên tử.
* Yêu cầu metadata cập nhật có chữ ký, thời hạn, checksum và kiểm cấu trúc ZIP.

= 1.5.0 =
* Rebrand hoàn chỉnh sang thương hiệu MAZ SEO (`maz-seo`) của Marketing Auto AZ.
* Tối ưu tương thích API `/api/v1/wordpress-plugin/*` cho hệ thống Aibeego & Marketing Auto AZ.
* Bổ sung REST Bridge `maz-seo/v1` (`/info`, `/seo-meta`, `/publish`) và giữ tương thích ngược `seoauto/v1/siteauto/*`.
* Hỗ trợ header nhận diện kép `X-MAZ-SEO-Helper` / `X-MAZ-SEO-Adapter` cùng header tương thích ngược.
* Tự động chuẩn hóa URL máy chủ API và hỗ trợ migration an toàn từ `seoauto-seo-helper` và `siteauto-post`.

== Requirements and operations ==

PHP cURL cần cho tải ảnh, kiểm link và cập nhật; OpenSSL cần để bảo vệ secret; ZipArchive cần để xác minh cập nhật tự động. Nên dùng PHP còn được hỗ trợ bảo mật. Entitlement được làm mới qua WP-Cron mỗi 15 phút, cần cấu hình cron máy chủ nếu WordPress ít truy cập. HMAC JSON tối đa 8 MiB, ảnh tối đa 5 MiB; hosting/proxy cần cho phép dung lượng tương ứng. Nâng backend AiBeeGo đồng thời với plugin 1.5.2. Mã ghép nối cũ cần tạo lại, kết nối hiện có giữ nguyên đến khi được thu hồi hoặc ghép lại. Publish Guard hiện đối chiếu từ khóa trong dự án, không thay kiểm định SEO ngữ nghĩa toàn website.
