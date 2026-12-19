# Content Ads Studio — triển khai tuần tự

Phạm vi: thêm module riêng dưới `content-marketing/content-ads-studio`; thay giao diện tab `facebook-check`. Giữ nguyên endpoint, engine, drawer và bridge cũ để các tính năng đang dùng tiếp tục tương thích. Không chỉnh theme toàn ứng dụng, schema DB, pipeline đăng bài hoặc thực hiện lệnh với DB website.

Contract mới: hai chế độ policy; findings có bằng chứng và nguồn; mức rủi ro độc lập coverage; assets gắn ID/hash; snapshot theo tenant/user và toàn bộ đầu vào; bản sửa xác nhận trước khi áp dụng, bắt buộc kiểm tra lại; ưu đãi chỉ từ dữ liệu được xác nhận; không có điểm dự đoán chuyển đổi giả.

Nguồn Meta Business truy cập được ngày 12/12/2026. Transparency và các điều khoản chưa tải được được đánh dấu cần rà soát thêm, không coi như đã xác nhận mọi điều khoản hiện hành.

Mười gate Test Lab: contract → text → image → video → aggregate/persistence → rewrite → hook/CTA → offer → UI → regression/build. Chỉ chuyển gate sau khi test và cleanup PASS. Kết quả thực tế và giới hạn sẽ cập nhật sau từng gate. Bản thiết kế 618 case không nằm trong tuyên bố đã chạy.

## Kết quả hoàn thành

Đã code tab Content Ads Studio theo bố cục hai khung. Người mới nhập bài, thêm tệp rồi bấm một nút kiểm tra; thông tin sản phẩm/đối tượng/ưu đãi nâng cao được thu gọn. Có hai chế độ bài đăng và quảng cáo, bằng chứng theo đoạn chữ/vùng ảnh/mốc video, phân biệt rủi ro và phạm vi đã kiểm tra.

Đã bổ sung AI sửa toàn bài hoặc phần/lỗi được chọn; ba biến thể nội dung; năm câu mở đầu; ba CTA theo mục tiêu; cấu hình quà tặng/khuyến mãi có xác nhận; so sánh và xác nhận trước khi áp dụng; tự kiểm tra lại sau áp dụng. Các phép kiểm chứng dữ liệu từ chối giá/số liệu/ưu đãi do AI tự thêm trong các contract đã kiểm thử. Không dùng điểm dự đoán chuyển đổi giả.

Backend có namespace, repository, queue và storage riêng. Redis lưu kết quả, metadata tệp và bản nháp có TTL 24 giờ, ràng buộc tenant + user. Handoff được server kiểm tra snapshot/hash trước khi chuyển; Ads có khung nhận bản nháp riêng, Auto Post dùng bridge hiện hữu. Tệp đăng cần được chọn trong công cụ đích; thao tác chuyển không tự chạy ads/đăng bài.

| Bước | Số case | Lượt đạt | Test | Cleanup |
| --- | ---: | --- | --- | --- |
| 1. Contract/chính sách | 6 | `d4bcafc67ce7` | PASS | PASS |
| 2. Văn bản | 12 | `f19e62d64602` | PASS | PASS |
| 3. Hình ảnh | 7 | `eebd6d9315be` | PASS | PASS |
| 4. Video | 7 | `a4412057796a` | PASS | PASS |
| 5. Kết quả/lưu trữ | 8 | `44cca9b849fb` | PASS | PASS |
| 6. Sửa bằng AI | 8 | `dfdbe8f2ca6a` | PASS | PASS |
| 7. Mở đầu/CTA | 6 | `5720c32a9a2d` | PASS | PASS |
| 8. Ưu đãi | 6 | `89e31f42d3e2` | PASS | PASS |
| 9. UI Chromium, responsive, phạm vi module | 9 | `2053c93ae027` | PASS | PASS |
| 10. HTTP/NestJS, Redis/BullMQ, hồi quy, typecheck | 15 | `8c621c302993` | PASS | PASS |
| API compiler + Next production feature build | 2 | `6126e2c029c2` | PASS | PASS |

Tổng 84 case ở 10 gate và 2 kiểm tra build. Chạy lại 60 regression source tại `6e808638456b` cũng PASS/cleanup PASS; đây là lượt lặp lại, không cộng thành 60 contract mới. Các lượt gate đầu được thực hiện tuần tự và chỉ chuyển khi test + cleanup đạt. Những lần chạy lại sau sửa được giữ riêng trong lịch sử.

Test Lab: http://127.0.0.1:4318. JSON và ảnh dưới `tmp/test-lab/<runId>/`. Ảnh UI cuối: `tmp/test-lab/2053c93ae027/desktop.png`, `mobile.png`. Báo cáo có input, expected, actual, assertion, các lời gọi HTTP được ghi nhận riêng và teardown. Setup/teardown HTTP kiểm chứng server đã đóng, key Redis của case được xóa; cleanup toàn lượt kiểm chứng container/network/cổng/thư mục về baseline.

## Bảo vệ phạm vi và kiểm chứng

- Engine/rules/controller/service FacebookPolicy cũ, drawer cũ và bridge cũ được so checksum với baseline trước khi làm; các file trong manifest này không đổi. Hai regression helper policy/UI cũ chạy nguyên assertion và đạt.
- Chỉ ba file tích hợp app có thay đổi: đăng ký module mới, entry tab `facebook-check`, và wrapper nhận bản nháp trên trang Ads (chỉ hiện khi có query tương ứng). CSS mới được scope trong component; không sửa theme toàn hệ thống.
- Chromium kiểm tra CRM vẫn có đúng ba chức năng, công cụ tạo content vẫn riêng; UI mới không thay các màn hình này.
- Đã triển khai riêng web/API lên local sau khi các gate đạt. Không chạy migration/restore DB; giữ nguyên container worker, nginx, PostgreSQL và Redis. Web/API dùng image production, không mount source. Thông tin release và bản quay lại ghi ở phần triển khai local bên dưới.
- Artifact API emit tại `tmp/content-ads-studio/build/api`; Next.js production build tại `tmp/content-ads-studio/build/web`. Build web là trang feature và dependency, không phải full application build. Typecheck feature API/web và dependency không có diagnostic.

## Lượt lỗi và phần đã sửa

Giữ nguyên các lượt FAILED: `3b27c39b7b49` phát hiện lấy frame cuối ở video FPS thấp; `a2fb047f2535` phát hiện accessible label không ổn định khi nhập nội dung; `a173885fd384` là lỗi cú pháp adapter trước setup; `d465a949707d` là lỗi fixture xác thực và lỗi queue connection khi đóng. Đã sửa frame timestamp, explicit accessible names, adapter, fixture Passport strategy và error handling/readiness của queue riêng. Bổ sung kiểm tra OCR khung video giữ timestamp qua HTTP.

Cleanup các lượt lỗi đã được kiểm chứng; hai lượt process kết thúc đột ngột được recovery riêng. Recovery không đổi kết quả test FAILED thành PASS. Các lượt đạt trong bảng là các lần chạy hoàn chỉnh sau sửa.

## Giới hạn thực tế

- AI text/vision/STT trong test là fixture; chưa đo độ chính xác mô hình thật, chưa gọi provider trả phí. Video test dùng ffmpeg/ffprobe thật và file video/âm thanh được tạo trong sandbox.
- HTTP dùng JwtAuthGuard thực với Passport strategy fixture; không xác nhận việc ký/verify JWT production hoặc toàn bộ middleware application.
- Video lấy mẫu định kỳ và đổi cảnh, tối đa 24 frame cho video tối đa 180 giây; không kiểm tra mọi frame. Trạng thái và ghi chú sampling được trả về. Quyền nhạc/hình và giấy phép sản phẩm cần bằng chứng riêng.
- Nguồn Transparency chưa truy cập được đầy đủ được đánh dấu cần đối chiếu; không tuyên bố tất cả điều khoản mới nhất đã xác nhận.
- Cần OpenAI cấu hình hợp lệ, ffmpeg/ffprobe trong API runtime, Redis và thư mục riêng có quyền ghi khi triển khai. Phiên âm audio chỉ chạy sau lựa chọn của người dùng, tính credit theo pricing hiện hữu.
- Chưa tích hợp số liệu chuyển đổi chiến dịch thật. Các biến thể phục vụ thử nghiệm; không cam kết mức tăng chuyển đổi. Không đánh dấu 618 case tài liệu thiết kế là đã thực thi.

Hướng dẫn runtime/build: `deploy/content-ads-studio-20261212/README.md`.

## Triển khai local ngày 12/12/2026

Đã chạy tại [Content Ads Studio local](http://localhost:8080/content?tab=create&section=facebook-check). Chỉ bổ sung module/asset đã kiểm thử trên nền hai image đang chạy; không build/deploy các thay đổi khác trong working tree. Giữ nguyên 231 file static web cũ và 1.237 file API cũ theo checksum; chỉ đổi đăng ký module API và hai ranh giới render web cần thiết. Các chunk mới có tên mới, giữ chunk cũ phục vụ cache hiện hữu.

Biến môi trường, cổng và mount cũ được đối chiếu trước/sau, giữ nguyên. Có thêm mount media riêng ngoài public và ffmpeg/ffprobe trong API. Worker riêng của Studio đã được xác nhận kết nối Redis; worker cũ và ba dịch vụ hạ tầng không bị recreate. Health/readiness thật trả 200; các route Studio kiểm tra từ chối truy cập không đăng nhập bằng 401.

| Kiểm tra release | Lượt | Case | Test | Cleanup |
| --- | --- | ---: | --- | --- |
| UI trên image production riêng | `3cba0bc23ec2` | 9 | PASS | PASS |
| Compiled API, HTTP/Redis/media cô lập | `8dd842e94bd2` | 13 | PASS | PASS |
| UI local và Ads nhận bản nháp | `864382567a60` | 10 | PASS | PASS |
| Runtime HTTP/cấu hình/media/worker local | `062ad17923b2` | 4 | PASS | PASS |

Các bộ UI/API artifact vẫn dùng provider fixture, không phát sinh credit thật. Kiểm tra runtime chỉ đọc; không tạo dữ liệu DB website. Đây là các lượt kiểm chứng release/hồi quy, không cộng lại như các contract nghiệp vụ mới. Ảnh giao diện local ở `tmp/test-lab/864382567a60/desktop.png` và `mobile.png`.

Lượt local `6e77335fc3d4` giữ nguyên FAILED/cleanup PASS: assertion media đọc trạng thái trước khi kết quả bất đồng bộ render xong; ảnh lỗi đã hiển thị đúng trạng thái yêu cầu. Adapter bổ sung chờ trạng thái trước assertion, không đổi expected hoặc fixture. Lượt cuối bổ sung kiểm tra trang Ads thường không hiện nháp và query cụ thể nhận đúng nháp, không tự tạo campaign.

Lệnh quay lại: `python deploy/content-ads-studio-20261212/apply-local.py --rollback`. Không xóa media hoặc restore DB. Chi tiết image ID, bằng chứng checksum, snapshot runtime riêng và giới hạn tái sử dụng script nằm trong README release.
