# MAZ SEO 1.5.1 — sửa bảo mật và hoàn thiện tương thích

Ngày: **12/12/2026**, múi giờ Asia/Saigon. Căn cứ: [audit 1.5.0](MAZ-SEO-SECURITY-COMPATIBILITY-AUDIT-20261212.md).

Đã sửa source plugin, backend đồng hành và UI trạng thái; tạo gói **1.5.1**. Đã kiểm tra bình thường trên WordPress/MySQL cô lập. Đây là bản sửa code và artifact, **chưa thay image web/API đang chạy, chưa cài plugin lên website WordPress khách hàng**. Backend/UI và ZIP cần phát hành cùng nhau; không chỉ thay ZIP trên backend cũ.

## Gói bàn giao

- `maz-seo.zip` ở root và `apps/api/assets/maz-seo.zip` có cùng byte.
- Version main/readme/backend/UI fallback: **1.5.1**.
- 102 file, 96 PHP; root ZIP `maz-seo/`, không có file đi ra ngoài thư mục.
- Kích thước **193.149 byte**; SHA-256 **`d0ac6973da182c7e922cd01a1f7df5127c2cb919aefeffe9505b57ab4d39ec96`**.
- Build lại: `python scripts/build-maz-seo-plugin.py`. Manifest từng file: `tmp/maz-seo-release/1.5.1/manifest.json`. Timestamp ZIP cố định để cùng source sinh cùng artifact.
- Snapshot trước sửa: `tmp/maz-seo-hardening-20261212/before.zip`. Không commit hoặc gộp các thay đổi khác đang có trong workspace.

## Những thay đổi chính

| Hạng mục từ audit | Thay đổi đã làm | Kiểm chứng / giới hạn |
| --- | --- | --- |
| Nhãn Plugin OK sai | Không dùng header để tự kết luận MAZ. Info/status cần `ok=true`, slug, version hợp lệ và capabilities. Không tự điền version khi thiếu. Cache gắn URL và hết hạn sau 15 phút; cache cũ không xanh. | Contract identity/TTL, nhãn UI; chưa kiểm kê plugin trực tiếp trên itsieuviet.com. |
| Verified lẫn với plugin | UI tách kết nối WordPress khỏi trạng thái plugin. Paired entry hiển thị đã ghép nối/chưa xác minh; có nút thu hồi kết nối. | Typecheck component và unit nhãn; chưa browser E2E. |
| S01 — Quyền AJAX/ContentOps | Guard kiểm `edit_post` khi có target. ContentOps kiểm từng bài với WP actor và kiểm mọi bài khi truy cập batch; job editor gắn user/post qua transient trước khi poll. | Apply/rollback thật dưới admin fixture; chưa nghiệm thu ma trận author/contributor/custom role qua HTTP. Không chạy thử vượt quyền. |
| S02/S03 — Outbound link/media | Dùng chung transport public có kiểm DNS, pin IP đã kiểm, TLS, cổng chuẩn, redirect từng bước và giới hạn byte/header/timeout. Thiếu cURL thì báo lỗi, không fallback sang transport không pin. | PHP lint/WordPress load; ảnh base64 thật PASS. Chưa test đường tải URL/redirect ngoài mạng. |
| S04 — PRO cố định | Quyền từ user/org đang hoạt động, thuê bao còn hạn, trial policy và feature gói. Trả plan thực; quyền ký chỉ tối đa một giờ và không vượt kỳ thuê bao. Quota thêm site theo hạn mức domain của gói, kiểm tổng kết nối trong tổ chức dưới transaction/row lock; không tự ngắt site hiện hữu khi thay gói. | BASIC/không thuê bao là fixture, kiểm contract và cấp quyền; chưa tích hợp billing DB production hoặc test tranh chấp PostgreSQL. |
| S05 — Client ghi trạng thái | Preferences không nhận sửa cấu hình kết nối nội bộ; không đọc-merge-ghi lại key/status khi lưu preference và không trả config nội bộ trong response. Verifier/pair/revoke cập nhật cấu hình dưới row lock. | Unit preference và source/typecheck. |
| S06 — Thu hồi key | Có endpoint revoke theo tài khoản và HMAC disconnect. Thu hồi xóa secret phía SaaS, bỏ cache xanh. WordPress disconnect gọi SaaS trước khi xóa local, chỉ báo thành công sau xác nhận. Xóa publishing site cũng thu hồi paired key liên quan. | Revoke service fixture PASS; chưa test disconnect qua Internet từ WP tới SaaS thật. |
| S07 — Pairing | Code chỉ lưu theo hash trong Redis, TTL 15 phút, consume một lần bằng GETDEL. Có quota tạo/thử code; transaction tạo site/paired entry. Identity giữ cả URL/path, không thay cặp cùng hostname khác thư mục. | Pair hợp lệ + key tiêu thụ + row lock được kiểm qua service/Redis thật, Prisma fixture. Chưa chạy thử tranh chấp hoặc dò mã. |
| S08 — Nonce/rate | SaaS nonce dùng Redis NX/TTL 660 giây, không fallback Map trong process. WP nonce dùng unique option, không đẩy nonce còn hạn khỏi cache vì dung lượng. Counter WP dùng upsert SQL nguyên tử. | Ba request HMAC hợp lệ qua WP/MySQL thật và nonce Redis thật. Không thử replay hoặc vượt rate. |
| S09 — Updater | Bắt buộc metadata có HMAC signature, hạn dùng, SHA và kiểm ZIP; thiếu ZipArchive thì dừng. Tải public có giới hạn, không tự chuyển tiếp auth khi redirect. Backend có thể đưa offer khi đã cấu hình HTTPS public URL và có artifact. | Verifier ZIP/hash/chữ ký hợp lệ trong WP thật. Chưa chạy thay phiên bản bằng WP Upgrader hoặc cấu hình publisher PKI độc lập. |
| S10 — Loại bài | Bridge kiểm capability create/publish của post type, giữ kiểm `edit_post` với target update; từ chối loại bài không được cấu hình. | Admin tạo post/page draft thật PASS; chưa ma trận custom role/CPT. |
| C01 — Hàm không tồn tại | Bridge gọi đúng `sanitize_content()`. | Tạo bản nháp thật và method inventory PASS. |
| C02 — Thiếu API AI | Có POST/GET suggestions; BullMQ lưu job, provider/KB gắn owner từ connection, giới hạn input/tần suất/output. Có lỗi rõ ràng khi provider thất bại; không trả AI giả. | Redis/BullMQ thật + provider fixture. Chưa gọi AI trả phí hoặc đánh giá chất lượng mô hình thật. |
| C03 — Kết quả job giả | Intent kết quả lưu trong job, poll lấy đúng owner/site/connection và loại job; ID không có trả 404. Hoàn tất được đọc lại để tránh snapshot pending nhưng status đã completed. | Kết quả medium/1 match giữ nguyên; test riêng thời điểm chuyển sang completed PASS. |
| Editor AI | Có poll, xem trước, chọn trường SEO/tóm tắt để áp dụng, backup/rollback. Render dữ liệu bằng text/React text, bỏ ghép HTML từ thông báo động. Không tự xuất bản hoặc ghi body từ gợi ý. | Cú pháp JS và core apply/rollback thật; chưa thao tác editor bằng trình duyệt. |
| Lỗi runtime tìm thêm | Nạp file/media/image helpers trước khi tạo file tạm; incoming tmp_name chỉ nhận upload hợp lệ. | Ảnh PNG 8×8 thật vào Media Library và featured image PASS. |
| Media/cron/min PHP | HMAC JSON 8 MiB phù hợp ảnh base64 tối đa 5 MiB; thống nhất metadata PHP8.0. Refresh entitlement mỗi 15 phút, chuyển cron cũ khi boot; cache quyền quá một giờ không tiếp tục cho mutation. | PHP8.2/WordPress6.7 smoke. Hosting/proxy vẫn cần cho phép dung lượng tương ứng. |

Các sửa quyền và outbound là biện pháp phòng vệ từ đọc code. Không gán các finding tĩnh thành kết quả đã tái hiện khai thác.

## Cách UI mới xác minh

1. Kết nối WordPress/REST thành công chỉ xác nhận kết nối.
2. Probe info hoặc status có xác thực phải nhận diện đúng MAZ SEO và lưu nguồn, thời gian, URL đã kiểm.
3. Chỉ trạng thái active còn hạn được hiển thị MAZ SEO OK. Ghép nối mới, cache legacy, kết quả cũ, lỗi mạng/auth và không phát hiện được tách riêng.
4. Khi đổi URL, bằng chứng URL trước không tiếp tục được dùng. Sau 15 phút, cần kiểm tra lại; badge trên trang mở lâu cũng hết trạng thái xanh.

Record 1.4.0/rankmath đang tồn tại không được tự sửa thành đã cài 1.5.1. Sau phát hành backend/UI mới, cần bấm kiểm tra lại để có bằng chứng mới.

## Kết quả Test Lab

Xem [Test Lab local](http://127.0.0.1:4318). Expected được giữ riêng với actual; cleanup ghi riêng, không restore DB website.

| Suite | Số case | Lượt cuối | Kết quả | Cleanup |
| --- | ---: | --- | --- | --- |
| maz-plugin-hardening-stage1 | 5 | eb1742bc05da | PASS | PASS |
| maz-plugin-hardening-compile | 4 | dbb8a9cd56f7 | PASS | PASS |
| maz-plugin-hardening-functional | 11 | 8a3562c94e1d | PASS | PASS |
| maz-plugin-wordpress-smoke | 9 | 43dc47d37124 | PASS | PASS |
| maz-plugin-release | 4 | fdbec00534e8 | PASS | PASS |

Đây là 33 lượt kiểm tra trong 5 bộ; lint/contract có lặp giữa các bước. Không phải 33 lỗ hổng đã thử, không phải toàn bộ test design 688 case. API được typecheck/emit theo module SEO và Content AI cùng dependency; UI được typecheck, không coi đó là full Next.js production build.

WordPress smoke dùng image `wordpress:6.7-php8.2-apache` (digest `sha256:85c7d25eaf9726eeff21adad930aa43d2894bd73e9253ab250737b6d994a1181`) và MySQL8, DB/files tmpfs, network internal không mở cổng. WordPress admin là fixture, REST dispatcher chạy bằng PHP CLI; không xác nhận browser, Application Password HTTP/TLS/proxy thật. Redis/BullMQ suite chức năng dùng container riêng và loopback port; Prisma/identity/AI/outbound là fixture. Không có dữ liệu website/provider thật được ghi.

Các lượt lỗi vẫn còn: audit `6b0e461785a8`; compile `4b74b1dbde4a`, `a524b106c863`; setup functional `6dcf32c9b01f`; completion race `714cd69987cf`; WP `bff453372de2`, `31c10ffb9a28`. Fixture WP ban đầu ký route namespace thiếu phần HTTP `/wp-json`; đã sửa biểu diễn transport theo contract, không đổi expected. Lỗi media sau đó là lỗi implementation thật và đã sửa trước lượt PASS.

## Điều kiện phát hành và giới hạn còn lại

- Phát hành backend/UI và plugin cùng đợt. Code pair cũ trong JSON không còn được dùng; tạo code mới. Kết nối hiện có giữ identity đến khi thu hồi hoặc ghép lại. Không có migration DB mới trong bản này.
- Redis phải sẵn sàng cho nonce/pair/jobs; lỗi kho xác thực dừng xác minh thay vì cho qua. Worker dùng kết nối Redis riêng có retry và không dùng timeout ngắn của HTTP command cho blocking queue.
- Auto-update chỉ đưa offer khi backend có `API_PUBLIC_URL` hoặc `APP_PUBLIC_URL` HTTPS hợp lệ và ZIP. Chưa cấu hình thì cập nhật thủ công. Chữ ký release hiện là HMAC theo site + TLS; chưa có khóa ký nhà phát hành độc lập/PKI hoặc nghiệm thu updater production.
- Thu hồi trên SaaS chặn truy cập tới SaaS. WordPress còn có snapshot quyền ngắn hạn; chưa có push-revoke độc lập để bảo đảm tắt ngay snapshot ở website từ xa. Ngắt trong WordPress sau xác nhận sẽ xóa key local; bản quyền snapshot có trần một giờ và cron làm mới 15 phút.
- PHP cURL cần cho transport public, ZipArchive cần cho kiểm ZIP, OpenSSL bảo vệ secret. WP-Cron phải chạy; site ít truy cập nên có cron hệ điều hành.
- Chưa nghiệm thu multisite/network activation, nhiều phiên bản PHP/WordPress, custom roles/CPT, các adapter Rank Math/Yoast/AIOSEO thật, URL-download/proxy/WAF, khóa ký release độc lập, provider AI thật hoặc tranh chấp transaction PostgreSQL. Chưa tuyên bố an toàn tuyệt đối hay tương thích mọi hosting.

Không sửa dữ liệu DB đang chạy hoặc tự cài plugin vào WordPress của khách hàng trong lượt này.
