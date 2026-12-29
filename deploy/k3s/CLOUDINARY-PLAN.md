# Cloudinary cho toàn bộ ảnh — thiết kế chưa triển khai

Đã chọn ngày 14/12/2026: tất cả ảnh user upload, gồm ảnh nội bộ, chuyển sang Cloudinary; cần tối ưu ảnh và kiểm quyền tải. Chủ dự án chưa có tài khoản. Chưa có credential, chưa thay các controller/service upload, chưa chuyển file hoặc URL trong database.

## Hiện trạng đã đọc

- API VPS bind `/var/www/marketingaut_usr/data/www/marketingautoaz.com/apps/api/uploads` vào `/app/uploads`.
- Source Landing Page ghi nguyên buffer dưới `uploads/public/landing-pages/<org>/<page>/`; Auto Post dưới `uploads/auto-post/<org>/`. Các FE tương ứng append file đã chọn vào FormData, không nén trước upload.
- Policy chung kiểm extension/MIME khai báo/size/tên file. Ảnh JPG/JPEG/PNG/GIF/WebP có cap 10 MiB. MIME `application/octet-stream` được chấp nhận qua một nhánh chung. Chưa có giải mã ảnh/magic-byte validation thống nhất.
- Studio có kho riêng `uploads-private/content-ads-studio`; Work/HRM có quyền riêng trên file/attachment. Video/recordings còn có đường dẫn riêng. Không suy diễn rằng mọi module dùng cùng pipeline validation hoặc cùng thư mục.
- Đây là kết quả rà source local; chưa đối chiếu từng artifact đang chạy trên VPS với source mới.

## Luồng cần triển khai

1. API xác thực user/tenant/quyền đối với đối tượng đích trước upload. Backend xác nhận số byte thực, định dạng nhận diện từ buffer, giải mã ảnh thành công, kích thước/pixel và giới hạn frame. Không tin extension hoặc MIME do client gửi. Chặn SVG trong pipeline raster hiện tại. Đặt chính sách riêng GIF động để không làm mất animation ngoài ý muốn.
2. Bộ xử lý ảnh áp dụng auto-orientation, giới hạn kích thước theo mục đích, bỏ metadata nhạy cảm và encode lại. Chọn giữ original hay chỉ giữ master tối ưu theo từng nghiệp vụ; không tự xóa ảnh gốc lịch sử. Nếu cần original để chỉnh sửa, lưu riêng và có quyền hạn tương ứng.
3. Upload ký từ backend lên Cloudinary với **delivery type `authenticated`**, unique public_id theo tenant/asset. Không dùng unsigned preset cho toàn hệ thống. `private` đơn thuần không đủ cho yêu cầu vì bản biến đổi có thể công khai; `authenticated` bảo vệ cả original và derived.
4. Lưu metadata trong DB: provider, asset_id/public_id, version, format, width/height, số byte, tenant/owner, mục đích sử dụng, đối tượng liên kết, visibility và trạng thái. DB lưu ID/provider key, không coi URL người dùng nhập là bằng chứng sở hữu.
5. Backend kiểm ACL khi tải ảnh nội bộ. Dùng proxy tải có xác thực hoặc quyền tải ngắn hạn đáp ứng chính sách đã chọn. Signed delivery URL thông thường **không tự hết hạn** và có thể bị chia sẻ; không được dùng nó để tuyên bố đã giữ nguyên RBAC/thu hồi phiên. Không ghi signed private URLs vào HTML/cache công khai hoặc audit log.
6. Ảnh gắn landing page đã publish được phục vụ theo quyền công khai của **trang đang xuất bản**, không theo JWT của người xem. Unpublish/đổi quyền cần chặn lần tải tiếp theo theo chính sách cache; ảnh công khai đã tải về không thể thu hồi khỏi thiết bị người xem. Auto Post/ads cần cách cấp media cho provider tải tại thời điểm đăng/lên lịch, không lưu URL ngắn hạn sẽ hết trước giờ đăng.
7. Kế hoạch delivery cho authenticated assets cần kiểm bản eager được tạo khi upload; không giả định mọi transformation on-the-fly đều hoạt động. Các preset responsive và q/format phải được kiểm với account thật. Tối ưu bản delivery không đồng nghĩa original đã giảm dung lượng.
8. Xóa ảnh theo quan hệ sử dụng/retention; không xóa ảnh Cloudinary còn được bài đăng/trang/tác vụ đang dùng. Thao tác upload DB lỗi cần cleanup asset mới và bằng chứng riêng; không xóa asset cũ để che upload thất bại.

## Chuyển ảnh cũ

Inventory → checksum/file metadata → xác nhận tenant/ACL → upload idempotent → đối chiếu file/DB và render → chuyển URL qua asset mapping → theo dõi → mới xét retention file cũ. Có rollback mapping; không restore đè DB website để quay lui. Không chỉ tìm-thay mọi chuỗi `/uploads/` vì có video, tài liệu nội bộ, signed URLs và nhiều bảng/trang/bài đã lưu HTML/JSON.

Các module tối thiểu cần adapter: Landing Page image/background/library, Auto Post media, Content Marketing, Studio, Work attachments và ảnh trong HRM. Tài liệu/video giữ kho hiện có cho tới khi có yêu cầu/thiết kế chuyển tương ứng. URL ảnh cũ tiếp tục phải được phục vụ trong giai đoạn chuyển.

## Tài khoản và kiểm thử còn thiếu

- Tạo [Cloudinary account](https://cloudinary.com/users/register_free). Lấy cloud name, API key và API secret từ Console. Giữ secret trên server/Secret manager; không gửi API secret vào chat/Git và không đặt trong biến `NEXT_PUBLIC_*`.
- Chỉ cấu hình `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` sau khi đã có provider code. Các biến này hiện chưa kích hoạt một integration tự động trong ứng dụng.
- Kiểm tính năng authenticated/eager/giới hạn dung lượng, credit và delivery phù hợp account/gói thực tế. Chưa có dữ liệu upload/lượt xem để ước tính chi phí.
- Cần Test Lab adapters cho buffer thật hợp lệ/hỏng/giả định dạng, pixel/frame limits, tối ưu byte/chất lượng, ACL/cross-tenant/thu hồi quyền, public-page unpublish, provider fetch khi đăng bài, Cloudinary lỗi và cleanup. Provider fixture và test account thật phải báo cáo riêng. **Chưa tự động hóa/chưa chạy** các kiểm thử này.

Nguồn: [Cloudinary access control](https://cloudinary.com/documentation/control_access_to_media), [optimization](https://cloudinary.com/documentation/image_optimization), [upload API](https://cloudinary.com/documentation/image_upload_api_reference), [pricing](https://cloudinary.com/pricing).
