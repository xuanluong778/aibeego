# Báo cáo khả thi chuyển ảnh của Ai Bee Go sang Cloudinary

Ngày đánh giá: 14/12/2026. Phạm vi: đọc code hiện tại và đối chiếu tài liệu công khai Cloudinary. **Chưa triển khai hoặc di chuyển dữ liệu.**

## 1. Kết luận và khuyến nghị

**Khả thi, phù hợp với mục tiêu tối ưu ảnh và giảm phụ thuộc ổ đĩa VPS.** Khách hàng có thể tiếp tục upload trên website; ứng dụng tự lưu ảnh sang Cloudinary, lưu định danh ảnh trong DB và hiển thị bản tối ưu. Người dùng không phải đăng nhập Cloudinary.

Tuy nhiên, dự án hiện chưa có một lớp lưu trữ ảnh Cloudinary dùng chung. Chuyển toàn bộ ảnh cần sửa luồng lưu/đọc, hạn mức, phân quyền, liên kết cũ và các tác vụ đăng bài. Không nên chỉ thay chuỗi URL hay upload hết rồi xóa uploads.

Theo lựa chọn trước của chủ dự án, báo cáo lấy **nguồn ảnh riêng tư, có kiểm quyền**, gồm ảnh nội bộ, làm yêu cầu. Ảnh đã được chủ sở hữu cho phép xuất bản trên Landing Page/Fanpage/WordPress phải có luồng công bố riêng. Lưu riêng tư ở nguồn không đồng nghĩa mọi ảnh đều chỉ được xem sau đăng nhập.

Khuyến nghị: tạo lớp MediaStorage + bảng MediaAsset, giữ nguồn gốc, sinh các bản hiển thị phù hợp, ưu tiên API trung gian kiểm quyền cho ảnh nhạy cảm, chuyển theo từng nhóm và giữ khả năng đọc cả dữ liệu local lẫn Cloudinary.

## 2. Những gì đã và chưa được kiểm tra

- Đã đọc upload policy, upload/serve/download, tính dung lượng theo gói, Landing Page, Auto Post/Meta, Work/HRM, Ads Studio, cấu hình Next.js/K3s và xử lý media của plugin WordPress.
- Đối tượng là workspace `D:/Backup VPS/Backup new/aibeego`, branch `feat/port-fanpage-chatbot-cskh`, nền commit `844028f0` cộng thay đổi chưa commit. Đây là phân tích source, không phải chứng nhận toàn bộ runtime website trùng workspace.
- Đã mở URL Console được cung cấp bằng công cụ web; trang tài khoản không truy cập được theo cách đọc công khai này. **Chưa xác nhận plan, cloud_name, dung lượng, API quota, cấu hình bảo mật hoặc backup của tài khoản cụ thể.** Không suy đoán các thông tin đó từ mã ứng dụng trong URL.
- Chưa đăng nhập Console, tạo preset/key, upload thử, gọi API Cloudinary có xác thực, kiểm kê ảnh/DB trên VPS, chạy test hay benchmark chất lượng. Không SSH, sửa cấu hình, build, push hoặc deploy trong lượt này.
- Chỉ tạo báo cáo và danh sách hash của 16 file source đã đọc tại `tmp/cloudinary-feasibility-source-evidence-20261214.json`. Các kết quả kiểm thử của những lượt trước không được dùng làm nghiệm thu chuyển đổi này.

## 3. Hiện trạng được xác nhận từ code

| Thành phần | Bằng chứng source | Hiện trạng và ảnh hưởng chuyển đổi |
|---|---|---|
| Kiểm tra upload | [upload-policy.ts:213](</D:/Backup VPS/Backup new/aibeego/apps/api/src/common/uploads/upload-policy.ts:213>), [Multer:243](</D:/Backup VPS/Backup new/aibeego/apps/api/src/common/uploads/upload-policy.ts:243>) | Có kiểm đuôi file, MIME khai báo, kích thước và tên nguy hiểm; ảnh thường giới hạn 10 MB. Cho phép application/octet-stream trong một số kiểm tra. Chưa phải cơ chế giải mã/xác thực byte ảnh đồng nhất cho mọi luồng. |
| Nén ảnh đầu vào | [Landing Page:3239](</D:/Backup VPS/Backup new/aibeego/apps/api/src/landing-pages/landing-pages.service.ts:3239>), [Auto Post:145](</D:/Backup VPS/Backup new/aibeego/apps/api/src/auto-post/auto-post.service.ts:145>) | Hai luồng này ghi file.buffer trực tiếp. Chưa có bước nén/resize chung trước lưu; không thấy lời gọi sharp/Jimp/Imagemagick trong phần backend đã tìm. Override sharp ở package.json không chứng minh upload đã được nén. |
| Ảnh Landing Page | [landing-pages.service.ts:3253](</D:/Backup VPS/Backup new/aibeego/apps/api/src/landing-pages/landing-pages.service.ts:3253>) | Tạo uploads/public/landing-pages/org/page/file, trả URL /uploads/...; cần giữ các trang đã publish và ảnh nền. |
| Auto Post | [auto-post.service.ts:145](</D:/Backup VPS/Backup new/aibeego/apps/api/src/auto-post/auto-post.service.ts:145>), [resolver:102](</D:/Backup VPS/Backup new/aibeego/apps/api/src/auto-post/auto-post-media.util.ts:102>), [Meta:295](</D:/Backup VPS/Backup new/aibeego/apps/api/src/auto-post/auto-post-meta.service.ts:295>) | Ghi ảnh local; URL được ký bằng cơ chế của ứng dụng. API có nhánh đọc binary local gửi Meta. Worker/API cần resolver Cloudinary, không chỉ URL mới. |
| Phân quyền /uploads | [middleware:38](</D:/Backup VPS/Backup new/aibeego/apps/api/src/common/middleware/authenticated-uploads.middleware.ts:38>) | public/ được phép đọc công khai; work/hrm bị chặn ở endpoint tổng và phải qua API tài nguyên. Phải giữ những ranh giới này khi thay nơi lưu. |
| Dung lượng theo gói | [plan-storage.ts:5](</D:/Backup VPS/Backup new/aibeego/apps/api/src/common/uploads/plan-storage.ts:5>), [schema:4345](</D:/Backup VPS/Backup new/aibeego/packages/database/prisma/schema.prisma:4345>) | Đọc stat(file.path); ENOENT thì xóa bản ghi quota. Nếu chuyển file đi nhưng giữ logic này, lần upload sau có thể tính sai dung lượng. Đây là điểm bắt buộc sửa trước chuyển dữ liệu. |
| Ảnh/file Work | [work-collab.service.ts:417](</D:/Backup VPS/Backup new/aibeego/apps/api/src/work-management/work-collab.service.ts:417>), [download:456](</D:/Backup VPS/Backup new/aibeego/apps/api/src/work-management/work-collab.service.ts:456>) | Có organization/project/task ACL; download đọc stream từ file local. Cần thay nguồn stream, giữ nguyên kiểm quyền trước khi đọc. |
| HRM | [hrm-documents.service.ts:259](</D:/Backup VPS/Backup new/aibeego/apps/api/src/hrm/hrm-documents.service.ts:259>) | Kiểm lại người dùng/quyền hiện tại trong DB, rồi xác minh đường dẫn thuộc tổ chức. Không được thay bằng link Cloudinary lâu dài làm mất khả năng thu hồi quyền. Profile document hiện nhận PDF/DOC/DOCX/TXT, không phải mọi file HRM đều là ảnh. |
| Ads Studio | [studio.service.ts:152](</D:/Backup VPS/Backup new/aibeego/apps/api/src/content-marketing/content-ads-studio/studio.service.ts:152>), [studio.image.ts:12](</D:/Backup VPS/Backup new/aibeego/apps/api/src/content-marketing/content-ads-studio/studio.image.ts:12>) | Lưu nguyên dữ liệu vào file .bin; có kiểm chữ ký một số định dạng trong bước phân tích, không phải bước xác thực upload chung. Có lưu giữ khoảng 24 giờ; phải đồng bộ việc hết hạn/xóa trên Cloudinary. |
| Frontend | [next.config.js:17](</D:/Backup VPS/Backup new/aibeego/apps/web/next.config.js:17>), [product-image.tsx](</D:/Backup VPS/Backup new/aibeego/apps/web/src/components/sales/product-image.tsx>) | Có khai báo AVIF/WebP cho Next Image, nhưng một số màn hình dùng img thường; không đồng nghĩa ảnh gốc đã nén. Chỗ dùng next/image cần remotePatterns hoặc loader phù hợp, tránh tối ưu hai lần. |
| WordPress/SEO | [Media_Service.php:91](</D:/Backup VPS/Backup new/aibeego/packages/wp-plugin/maz-seo/includes/Media/Media_Service.php:91>) | Plugin nhận URL hoặc binary/base64 và có thể tải ảnh về WordPress. Đổi nguồn app không tự chuyển toàn bộ Media Library của WordPress sang Cloudinary. |
| K3s | [render.py:86](</D:/Backup VPS/Backup new/aibeego/deploy/k3s/render.py:86>) | API/Worker vẫn có mount uploads/private media local. Chuyển ảnh giúp giảm ràng buộc này, nhưng video, file khác và thư mục xử lý tạm vẫn cần storage. |

Các chuỗi cloudinary.com hiện thấy trong bộ nhận dạng URL ảnh không phải tích hợp upload/quản lý Cloudinary. Chưa thấy SDK Cloudinary trong dependency API/Worker được rà soát.

**Lưu ý bảo mật cần đánh giá trong thiết kế:** handler generic cho các file riêng tư ngoài work/hrm xác minh token/phiên; trong chính hàm đó chưa thấy đối chiếu chủ sở hữu đường dẫn với tổ chức trong token. Đây là nhận xét tĩnh, không phải kết luận đã khai thác hay đã rò dữ liệu. MediaAsset và API tài nguyên cần kiểm ACL rõ ràng, không kế thừa mặc định mọi hành vi link cũ.

## 4. Phạm vi “toàn bộ ảnh” cần xác định

| Nhóm | Khả năng chuyển | Điều kiện |
|---|---|---|
| Ảnh khách upload, ảnh sản phẩm/avatar/logo thuộc quyền quản lý | Cao | Kiểm định dạng thật, chủ sở hữu/tổ chức, quan hệ sử dụng và quota. |
| Ảnh Landing Page đang publish | Cao, cần tương thích | Giữ alias link cũ và quyền công bố; đọc cả URL trong HTML/JSON/CSS nền, không chỉ một cột DB. |
| Ảnh nội bộ, ảnh đính kèm Work, ảnh nhạy cảm | Khả thi, yêu cầu bảo mật cao | Nguồn riêng tư; kiểm quyền theo tài nguyên khi xem/tải. |
| Ảnh Ads Studio | Khả thi | Giữ hash/idempotency và thời hạn lưu; file .bin có thể là ảnh, không chỉ quét .jpg/.png. Không kéo dài lưu ảnh đã hết hạn. |
| Ảnh tĩnh giao diện và thư viện mẫu | Có thể làm sau | Sửa tham chiếu build/import/CSS, cache và asset manifest; không bắt buộc chuyển cùng đợt ảnh khách upload. |
| URL ảnh bên ngoài/WooCommerce/Wikimedia/WordPress | Không tự nhận là ảnh thuộc app | Cần xác minh quyền sao chép, license/attribution và ai quản lý nguồn. Chuyển Cloudinary không tự thu hồi hay thay bản đã được đăng ra nền tảng khác. |
| Video, audio, PDF, tài liệu, ZIP | Ngoài đề xuất chuyển ảnh đợt đầu | Có luồng và chi phí riêng; không chuyển mọi thứ thành resource_type=image hoặc xóa cả thư mục uploads. |

Chưa có inventory thực tế nên chưa thể khẳng định số ảnh, tổng GB, thời gian copy hoặc số GB VPS sẽ giải phóng. Chuyển ảnh không tự giải phóng Docker build cache, DB, log hay backup.

## 5. Luồng upload mới được đề xuất

```mermaid
flowchart LR
    U[Khách upload trên web] --> A[API kiểm đăng nhập, tài nguyên và ảnh]
    A --> Q[Giữ chỗ quota và cấp assetId]
    Q --> C[Cloudinary: nguồn ảnh riêng tư]
    C --> D[DB: định danh, kích thước, owner và trạng thái]
    V[Người xem] --> G[API kiểm quyền hoặc trạng thái publish]
    G --> C
    G --> V
    W[Worker đăng bài] --> C
    W --> P[Meta hoặc WordPress]
```

Giai đoạn đầu nên giữ upload qua backend để tận dụng kiểm quyền/giới hạn sẵn có. Ảnh tự sang Cloudinary sau khi API chấp nhận; DB chỉ lưu metadata và liên kết, không lưu blob/base64 toàn bộ ảnh.

Lớp lưu trữ cần các thao tác put/readStream/getVariant/delete/exists, hỗ trợ cả disk và Cloudinary. MediaAsset tối thiểu có organizationId, uploaderId, tài nguyên liên quan, provider, asset_id/public_id/version, resourceType/deliveryType, định dạng/kích thước/bytes/hash gốc, trạng thái, quyền xem, lịch hết hạn và thời điểm xóa. Giữ legacy URL/path để hỗ trợ dữ liệu cũ. Folder chứa orgId giúp tổ chức file nhưng không thay ACL.

Multer hiện dùng memoryStorage: file được đệm vào RAM. Đẩy ảnh lên Cloudinary không tự loại bỏ chi phí RAM này; phải hạn chế upload đồng thời, kích thước và số pixel, hoặc thiết kế stream/staging phù hợp với giới hạn Pod.

Upload cần: kiểm tên/MIME/chữ ký byte và giải mã an toàn; giới hạn pixel, bytes, số file và concurrency; giữ chỗ quota trong transaction ngắn; upload mạng ngoài transaction; xác nhận kết quả provider rồi hoàn tất bản ghi. Nếu lưu DB lỗi phải có tác vụ bù xóa file mồ côi, retry có idempotency và nhật ký. Không giữ transaction advisory lock 30 giây trong khi chờ Cloudinary.

Hạn mức phải tính theo sổ metadata có trạng thái reserve/ready/deleting, đọc được cả local/remote. Xác định rõ quota của khách tính bytes ảnh gốc hay dữ liệu được quản lý; không đếm hai lần cùng một ảnh khi giữ hai bản trong đợt chuyển. Chi phí Cloudinary và quota gói khách là hai phép tính khác nhau.

Tải trực tiếp browser → Cloudinary bằng chữ ký có thể làm sau để giảm tải API. Backend vẫn phải ràng buộc owner, publicId, preset, loại ảnh, trạng thái hoàn tất và kiểm quota; không tin metadata client gửi. Không đưa API secret vào frontend. Chữ ký upload chuẩn có hiệu lực một giờ, không được giả định TTL vài phút của phiên ứng dụng làm chữ ký đó hết hạn. [Upload API authentication](https://cloudinary.com/documentation/upload_images).

## 6. Nén nhẹ và giữ độ nét

Mục tiêu thực tế là **nhẹ nhất trong ngưỡng chất lượng chấp nhận cho từng mục đích**, không phải mọi ảnh có cùng số KB hoặc cam kết nén mất dữ liệu mà luôn nét y nguyên.

Cloudinary hỗ trợ q_auto cân bằng chất lượng/kích thước và f_auto chọn định dạng giao cho trình duyệt. f_auto áp dụng khi phân phối, không đặt trong incoming/named transformation. [Image optimization](https://cloudinary.com/documentation/image_optimization).

Đề xuất sau là cấu hình khởi đầu để benchmark, chưa phải số đo của ảnh trong dự án:

| Cách dùng | Kích thước bản hiển thị khởi đầu | Mục tiêu dung lượng tham khảo |
|---|---|---|
| Avatar | 256/512 px | 10–80 KB |
| Thumbnail/card | 480/768 px | 30–150 KB |
| Ảnh sản phẩm/bài viết | 960/1440 px, bản xem lớn khi cần | 80–300 KB |
| Banner/hero | khoảng 1920 px; 2560 chỉ khi thực sự cần | 150–500 KB |
| Ảnh có chữ nhỏ/QR/chứng từ | Theo nhu cầu đọc, giữ bản gốc | Chất lượng đọc đúng quan trọng hơn ép số KB |

- Giữ một bản gốc riêng tư trước; nén các rendition để hiển thị. Không nén mất dữ liệu ngay khi nhập toàn bộ kho cũ.
- Dùng c_limit/giới hạn kích thước để tránh phóng ảnh nhỏ; chọn theo khung hiển thị × DPR, có thể chặn DPR tối đa 2 sau benchmark. Không cắt mất sản phẩm, chữ hay chứng từ chỉ để vừa khung.
- Dùng srcset/sizes để mobile không tải ảnh desktop lớn; chỉ cho phép một tập kích thước chuẩn để tránh tạo vô hạn biến thể.
- Ảnh chữ/QR/logo cần mức chất lượng cao hơn ảnh thumbnail; giữ transparency/animation khi có yêu cầu. Không đổi hàng loạt GIF động hoặc PNG trong suốt thành JPEG.
- Bản hiển thị cần xử lý hướng ảnh và metadata nhạy cảm theo chính sách; không đưa nguyên EXIF của tài liệu nhạy cảm ra bản công bố. Bản gốc lưu riêng để đối chiếu.
- Tránh nén lại liên tiếp Cloudinary → Next Image → JPEG nhiều lần. Chọn một tầng xử lý rendition chính; Next vẫn có thể quản lý layout/lazy loading.
- Bản gửi Meta/WordPress dùng định dạng xuất được kiểm thử riêng, chẳng hạn JPEG/PNG; không dựa vào browser Accept/f_auto cho mọi bot hay API bên ngoài.

Cloudinary không thể khôi phục chi tiết vốn đã mất trong ảnh nguồn. Tỷ lệ giảm dung lượng và độ nét cần đo bằng ảnh thật của dự án; chưa có căn cứ hứa giảm cố định 70–90%.

## 7. Quyền truy cập và ảnh nội bộ

Các điểm của Cloudinary cần phân biệt: private bảo vệ bản gốc nhưng bản biến đổi có thể công khai; authenticated bảo vệ cả hai. URL ký thông thường có thể được chia sẻ và không tự trở thành URL có hạn dùng. Token/cookie theo thời hạn cần Advanced trở lên; cookie còn cần CNAME. private_download_url có hạn dùng nhưng không dùng CDN và không phù hợp nhúng ảnh liên tục vì chi phí băng thông cao hơn. [Access control](https://cloudinary.com/documentation/control_access_to_media).

Thiết kế khuyến nghị cho ứng dụng:

| Tài nguyên | Cách xem/tải đề xuất | Đánh đổi |
|---|---|---|
| Ảnh HRM/Work có yêu cầu thu hồi quyền ngay | API kiểm lại phiên, tổ chức, quyền tài nguyên; lấy stream từ nguồn riêng tư và trả private/no-store | Giảm lưu đĩa nhưng dữ liệu ảnh vẫn đi qua VPS/API. |
| Ảnh riêng tư thông thường được phép có khoảng hiệu lực ngắn | API cấp quyền rồi phát token CDN nếu gói/cấu hình hỗ trợ | Giảm tải băng thông API; quyền đã cấp có thể còn hiệu lực đến khi token hết hạn. |
| Ảnh Landing Page được phép công bố | URL ổn định theo tài nguyên đã publish hoặc rendition công bố được quản lý riêng | Phải cho phép người xem ẩn danh đúng phạm vi, không mở cả kho nội bộ. |
| Ảnh đăng Fanpage/WordPress | Worker lấy ảnh đúng thời điểm đăng; ưu tiên stream/binary hoặc cơ chế tải dành riêng cho connector | Không lưu URL hết hạn làm nguồn vĩnh viễn cho lịch đăng dài ngày. |

Giữ nguyên việc HRM kiểm quyền hiện tại trong DB; không đổi thành “có đường link là tải được”. Proxy không nên redirect trình duyệt tới URL nguồn riêng tư lâu dài. Ảnh private dùng img thường không tự gửi Bearer: cần cơ chế fetch ảnh có kiểm quyền hoặc session cookie phù hợp; không thêm access_token vào URL để xử lý tắt.

Cloudinary không biết quyền nhân viên/dự án của hệ thống; ứng dụng phải quyết định. Chặn đăng ký asset của tổ chức khác, đoán ID, tạo URL sai variant và xuất bản ảnh nội bộ. Không ghi token/URL nhạy cảm trong log hoặc trường DB dùng lâu dài. Ảnh đã được người xem tải/chụp lại không thể được thu hồi tuyệt đối.

## 8. Ưu và nhược điểm

| Ưu điểm | Giá trị đối với dự án |
|---|---|
| Ảnh không nằm trong filesystem của container ứng dụng | Thuận lợi khi Web/API có replicas, rollout hoặc mở rộng nhiều node. |
| Có cơ chế tạo rendition và phân phối qua CDN | Đỡ tự xây một hệ thống xử lý ảnh riêng cho nhiều kích thước. [Delivery options](https://cloudinary.com/documentation/image_delivery_options). |
| Có metadata quản lý ảnh và tích hợp API | Có thể thống nhất luồng upload và truy vết ảnh theo tài nguyên. |
| Có thể giảm dung lượng ảnh tải và lưu local | Hiệu quả sau khi bản Cloudinary được xác minh và bản local đủ điều kiện loại bỏ. |

| Nhược điểm | Ý nghĩa thực tế |
|---|---|
| Phí định kỳ và khó dự đoán nếu không đo | Lưu bản gốc, rendition, lượng xem và xử lý đều ảnh hưởng ngân sách. |
| Cần sửa nhiều luồng đang phụ thuộc local | Không phải cấu hình một biến môi trường là hoàn tất. |
| Phụ thuộc mạng/nhà cung cấp | Upload và xem ảnh mới có thể bị ảnh hưởng khi provider lỗi hoặc hạn chế tài khoản. |
| URL và transform tạo ràng buộc nhà cung cấp | Cần assetId nội bộ, adapter và bản sao gốc độc lập để đổi provider sau này. |
| Riêng tư nghiêm ngặt và CDN nhanh có đánh đổi | API proxy vẫn dùng băng thông VPS; token CDN không thay việc kiểm quyền ứng dụng. |
| Di chuyển không tự giải quyết các file còn lại | PDF/video/thư mục xử lý/backup vẫn cần kế hoạch storage và retention. |

## 9. Chi phí và khả năng dùng gói hiện tại

Giá niêm yết Image & Video API tại thời điểm đọc, không phải xác nhận gói tài khoản của bạn:

| Gói | Trả theo tháng | Giá tháng khi thanh toán năm | Credit công bố |
|---|---:|---:|---:|
| Free | 0 USD | 0 USD | 25 |
| Plus | 99 USD | 89 USD | 225 |
| Advanced | 249 USD | 224 USD | 600 |

Nguồn: [Cloudinary pricing](https://cloudinary.com/pricing). Giá chưa bao gồm những khoản thuế/dịch vụ khác nếu có; cần xác nhận điều kiện thực tế khi mua.

Credit là ngân sách dùng chung, không phải đồng thời được đủ ba hạn mức riêng. Quy đổi cơ bản: 1 credit tương ứng 1 GB lưu trữ, hoặc 1 GB băng thông xem, hoặc 1.000 đơn vị transformation tiêu chuẩn. [Credit rules](https://cloudinary.com/documentation/developer_onboarding_faq_credits).

Mô hình sơ bộ: credits ≈ S_GB + B_GB + T_quy_đổi/1000. Ví dụ giả định 6 GB storage + 60 GB delivery + 5.000 đơn vị transformation tiêu chuẩn ≈ 71 credits. Đây không phải dự báo của dự án. T phải quy đổi theo tính năng/định dạng; không đếm đơn giản số ảnh upload. [Transformation counts](https://cloudinary.com/documentation/transformation_counts).

Lưu trữ tính cả bản gốc, bản biến đổi và revision được lưu; usage được theo dõi trong cửa sổ 30 ngày gần nhất. [Theo dõi usage](https://cloudinary.com/documentation/developer_onboarding_faq_track_credits).

Cần đo: số ảnh/GB hiện có, ảnh mới mỗi tháng, tỷ lệ xóa, số bản hiển thị, lượt xem/bytes trả về, bot traffic và tỷ lệ ảnh riêng tư. Pilot Free có thể hữu ích, nhưng chưa thể kết luận đủ cho toàn hệ thống. Chưa có dữ liệu để kết luận tiết kiệm bao nhiêu tiền hoặc nên mua gói nào.

## 10. Rủi ro và cách giảm

| Rủi ro | Mức | Biện pháp trước chuyển thật |
|---|---|---|
| Lộ ảnh nội bộ/cross-tenant | Rất cao | Nguồn riêng tư, MediaAsset có owner/ACL, kiểm quyền tài nguyên; kiểm không đăng nhập, khác tổ chức và sau thu hồi quyền. |
| Hỏng ảnh trên trang/bài đăng cũ | Cao | Alias URL cũ, mapping đầy đủ, xử lý HTML/JSON/CSS có cấu trúc; không SQL replace hàng loạt mọi chuỗi. |
| Hỏng lịch đăng vì URL hết hạn | Cao | Payload lưu assetId ổn định; Worker resolve stream/URL tại lúc chạy; giữ tương thích job cũ. |
| Hạn mức storage bị tính sai | Cao | Thay fs.stat/ENOENT bằng ledger hiểu provider; reservation và finalize có idempotency. |
| Tăng phí do bot, quá nhiều biến thể hoặc dữ liệu giữ quá lâu | Cao | Whitelist variant, ký transform cần thiết, rate limit theo tenant và cảnh báo usage/ngân sách. |
| Mờ chữ, mất alpha/animation, mất bản gốc | Cao | Giữ gốc riêng tư; benchmark từng nhóm; không incoming lossy hàng loạt. |
| Cloud upload thành công nhưng DB thất bại, hoặc ngược lại | Cao | State machine, outbox, tác vụ bù, retry giới hạn và kiểm file mồ côi. |
| Provider lỗi/quota/rate limit | Cao | Trả trạng thái đúng, retry có backoff, theo dõi, bản sao và phương án phục hồi đã thử; không báo upload thành công với URL rỗng. |
| Xóa ở DB nhưng còn bản cache/revision/backup | Cao | Quy trình xóa theo provider, version, biến thể và retention; không hứa purge tức thì. CDN invalidation có độ trễ. [CDN invalidation](https://cloudinary.com/documentation/invalidate_cached_media_assets_on_the_cdn). |
| Xóa file đang được nhiều tài nguyên dùng chung | Cao | Quan hệ tham chiếu, soft delete và GC sau khi không còn tham chiếu hợp lệ. |
| Chính sách lưu dữ liệu nhạy cảm hoặc quyền ảnh bên ngoài chưa rõ | Cao | Chốt quyền sở hữu, khu vực lưu trữ, retention, hợp đồng và nguồn cấp phép trước triển khai. |
| Không giải phóng được nhiều đĩa như kỳ vọng | Trung bình | Đo riêng phần ảnh có thể di chuyển; giữ các file khác và bản quay lui theo thời hạn đã duyệt. |

Các biện pháp là kế hoạch, chưa có kết quả thực nghiệm chứng minh trong lượt đọc code này.

## 11. Kế hoạch thực hiện được đề xuất — chưa thực thi

| Đợt | Công việc | Điều kiện qua bước |
|---|---|---|
| 0. Kiểm kê và tài khoản | Đọc inventory file/DB/reference, phân loại quyền và chủ sở hữu, xác nhận plan/quota; chọn nhóm ảnh thí điểm | Có baseline và ngân sách, không có ảnh chưa rõ quyền bị tự động công khai. |
| 1. Bản chuyển tiếp | Thêm MediaAsset/adapter/ledger và alias, nhưng vẫn ghi local; API/Worker đọc được cả hai provider | Có bản quay lui hiểu Cloudinary trước khi phát sinh ảnh chỉ ở Cloudinary. |
| 2. Pilot ảnh mới | Một nhóm/tenant thử, backend upload, rendition chuẩn; đo chất lượng, truy cập và chi phí | Luồng quota/ACL/upload/delete/đăng bài đạt yêu cầu, cleanup fixture xác nhận được. |
| 3. Mở các module | Landing Page, Auto Post, Work/ảnh nội bộ, Ads Studio; sửa frontend và connector theo từng nhóm | Không mất link cũ; hạn mức/thu hồi quyền/tác vụ background đúng. |
| 4. Ảnh cũ theo lô | Dry-run danh mục, upload nguồn riêng tư có idempotency, kiểm file gốc/hash, lưu manifest, chuyển mapping từng batch | Mỗi asset có owner, trạng thái verified và link cũ vẫn hoạt động. |
| 5. Theo dõi và kết thúc | Theo dõi lỗi/bytes/chi phí; đối chiếu đủ trước khi xóa đúng ảnh local đã chuyển | Đã thử phục hồi; có bản sao phù hợp; không đụng DB, video, tài liệu hoặc file chưa xác minh. |

Không thay thế mọi ảnh thành một URL Cloudinary công khai duy nhất. Không ghi URL ký hết hạn vào nội dung/DB như địa chỉ vĩnh viễn. Không lấy riêng etag của provider làm bằng chứng SHA256 gốc; cần phương pháp đối chiếu dữ liệu gốc được xác định trước. Hash rendition khác gốc là bình thường.

Cần thử migration trong môi trường cô lập trước. Không restore DB website để dọn test. Giai đoạn đọc cả hai nơi phải giữ kiểm quyền ở mọi nhánh fallback.

**Rollback không chỉ là đổi MEDIA_STORAGE_PROVIDER về disk.** Ảnh mới chỉ có trên Cloudinary sẽ không có file local. Phải có bản chuyển tiếp đọc được cả hai, hoặc bản sao ảnh mới đủ để phục hồi; tắt ghi Cloudinary không được làm mất khả năng đọc những asset đã chuyển. Nếu rollback image API/Worker cũ chỉ biết filesystem, phải xử lý tương thích dữ liệu trước.

Có thể giữ bản local thêm 14–30 ngày như một mốc đề xuất để theo dõi, tùy dung lượng và chính sách riêng tư. Đây không phải bảo đảm an toàn tự động sau số ngày đó. Ảnh tạm Ads Studio vẫn phải tuân thủ lịch hết hạn ngắn, không mặc định giữ thêm một tháng. Backup Cloudinary không thay bản sao độc lập cùng DB mapping và quy trình phục hồi.

## 12. Nghiệm thu cần có trước bật thật

Tất cả các mục sau hiện **DESIGNED / CHƯA CHẠY**, chưa có adapter Cloudinary được thực thi trong lượt này:

- Upload đúng/sai MIME-byte, file hỏng, tên nguy hiểm, ảnh vượt bytes/pixel, upload đồng thời và vượt quota.
- Tổ chức A không xem/gắn/xóa được ảnh B; nhân viên bị khóa hoặc thu hồi quyền không tải được ảnh HRM/Work qua đường vòng.
- Bản gốc và bản biến đổi của ảnh nội bộ không lộ qua URL không được cấp quyền; cache không trở thành đường bỏ qua ACL.
- Bộ mẫu ảnh sản phẩm, chữ nhỏ/giá/QR, alpha, ảnh động, ảnh xoay, avatar và banner: kích thước hiển thị, khả năng đọc, bytes và chất lượng có expected được chốt trước.
- Bài đăng Meta chạy muộn hơn thời hạn URL cũ; WordPress nhận ảnh đúng và không tạo trùng không cần thiết; ảnh Landing Page publish/unpublish đúng trạng thái.
- Cloud timeout/429, DB lỗi sau upload, retry nhiều lần, provider delete lỗi, nhiều resource dùng một asset.
- Mixed-version rollout API/Worker, dữ liệu mới phát sinh sau cutover và rollback có thể đọc ảnh mới.
- Đối chiếu original/metadata, số liên kết theo tenant và manifest; không xóa nguồn khi chưa có bằng chứng verified.
- Mỗi suite tương lai phải có input/expected/actual, setup/teardown trên DB/Cloudinary namespace thử riêng, baseline cleanup, báo cáo Test Lab; không tự sửa oracle để đạt PASS.

Ước lượng kỹ thuật sơ bộ: pilot hẹp khoảng 2–4 ngày công; phạm vi toàn bộ ảnh với private/ACL, quota, Worker, link cũ và kiểm thử khoảng 10–20 ngày công cho một người đã quen dự án. Đây là ước lượng chưa có inventory/POC, không phải cam kết tiến độ; thời gian copy/giám sát dữ liệu và xác nhận gói tài khoản tính riêng.

**Quyết định đề xuất:** nên làm theo từng đợt. Trước khi chuyển tất cả, ưu tiên xác nhận nhóm ảnh/khối lượng, cơ chế riêng tư được chọn và ngân sách; sau đó triển khai bản chuyển tiếp + pilot. Hiện chưa có điều kiện để khẳng định “chuyển ngay toàn bộ, không rủi ro, miễn phí và nét tuyệt đối”.
