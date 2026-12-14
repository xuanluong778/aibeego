# Nén ảnh upload bằng Sharp — khảo sát và triển khai

> Báo cáo dưới đây ghi kết quả nghiệm thu local trước phát hành. Các dòng
> "chưa push/deploy" mô tả thời điểm nghiệm thu đó. Commit phát hành đưa tính năng
> lên nhánh dev; trạng thái build/rollout cần đối chiếu SHA tại GitHub Actions,
> không suy ra đã deploy chỉ từ tài liệu này.

## Chuẩn bị push nhánh dev

Checkout phát hành dựa trên origin/dev f87102a8, chỉ gồm thay đổi nén ảnh và các
adapter/tài liệu liên quan. Không đưa thay đổi web/worker/schema hoặc upload/backup
vào commit. Chạy lại48 kiểm tra tại Test Lab4339: stage2 (4e7376977bda), stage3
(6fa7a68c7dc6), stage4 (af7341924bbf), unit1–4 (5034387c84f7), unit5–9
(bf70ac44cef2), tất cả PASS và cleanup PASS.

CI thêm20 contract Sharp portable (stage2–4) vào gate nguồn trước build. Smoke của
API image đã publish kiểm native Sharp, đọc ảnh đã tối ưu và APNG giữ nguyên byte
trước deploy. Baseline task local stage1/7 không bị dùng làm gate CI khi checkout
mới không có baseline. Preflight VPS dev trước push:34,18GiB trống, API2/Web2/Worker1
Ready, node không DiskPressure/MemoryPressure. Chưa phải bằng chứng rollout commit này.

**Kết quả cuối: đã hoàn thiện code local; chưa commit, push hoặc deploy.** Bảy gate
theo phạm vi Aibeego có46 lượt kiểm tra PASS, cleanup PASS; thêm88 lượt hồi quy
bảo mật/Ads Studio PASS. Không phải toàn bộ688 case thiết kế hoặc kiểm thử tải SaaS.

Đối chiếu1082 file được bảo vệ, gồm759 file web và63 file worker: không đổi hash;
không thêm file mới vào vùng web/worker/schema/controller được bảo vệ. Không đổi
container website, DB hoặc khởi động lại API/web/worker đang phục vụ.

Candidate riêng: `aibeego-api:sharp-candidate`, image config
`sha256:95c954e5854567e09cb8187fb346da2043e906d005d7a2021edaf3c26f05108d`.
Build frozen-lockfile, Prisma generate, shared/database/API compile và native Sharp
Linux Alpine đều thành công. Source7 file API trong image khớp byte với workspace.
Hướng dẫn cấu hình/rollout/rollback: [sharp-image-uploads.md](../sharp-image-uploads.md).

## Gate và bằng chứng cuối

Web Test Lab chuyên tính năng: http://127.0.0.1:4348.
Hồi quy có sẵn: http://127.0.0.1:4318.

| Bước | Phạm vi | PASS | Run cuối | Cleanup |
|---|---|---:|---|---|
|1|Khảo sát, policy hiện có và baseline|4|5d6d10ebfeb2|PASS|
|2|Sharp thật: resize, EXIF, alpha, MIME/size|8|6e163240e8cd|PASS|
|3|Service upload, response, quota và cleanup|6|14f6e5c98dd5|PASS|
|4|Artwork, chứng từ, GIF động, social, resolver|6|3e06b4c2edfb|PASS|
|5|Byte/signature/pixel/frame, concurrency, Docker native/APNG|6|ef48c2b02bae|PASS|
|6|HTTP multipart, quality, PostgreSQL lock/COMMIT, APNG|12|718551551cd1|PASS|
|7|Bảo toàn source/runtime theo phạm vi, guide, source image và gate1–6|4|faa0e5714a37|PASS|

| Hồi quy có sẵn | PASS | Run | Cleanup |
|---|---:|---|---|
|unit-1-4|11|04f388af1379|PASS|
|unit-5-9|17|05b67d18375b|PASS|
|studio-final-regression|60|f7d535618ea3|PASS|

Các lần chạy lại lặp contract, không cộng thành case nghiệp vụ mới. Test HTTP dùng
Multer, service methods và middleware thật với danh tính/Prisma bộ nhớ fixture.
Test PostgreSQL dùng Prisma + compiled writeImagePlanFile thật, network internal,
DB/tmpfs riêng; policy gói là fixture cố định, không kiểm toàn bộ subscription/gift
hay auth HTTP production. Đã xác nhận1/2 upload8 byte trong quota10 byte thành công,
hai org độc lập, lỗi deferred FK tại COMMIT không để lại file/row, EEXIST giữ file cũ.
Baseline DB trước/sau0 row,0 file; container/network/HTTP fixture đã dọn và kiểm lại.

## Lịch sử lỗi và điều chỉnh có căn cứ

Giữ nguyên các report FAILED, không ghi đè hoặc thay baseline:
- `d5f52884f63a`: native Sharp trong backup không phù hợp Windows, chưa chạy case.
  Cài đúng Sharp0.35.6 trong toolchain riêng và nối dependency API; không reinstall
  toàn bộ node_modules của workspace. Frozen-lockfile Linux đã kiểm chứng bằng build.
- `ad26f7c10aa1`: đường dẫn require Nest trong adapter sai; sửa adapter, không sửa expected.
- `df06fc0f7ee3`: HTTP adapter dùng app.use làm mất tiền tố /uploads; main.ts dùng
  GET /uploads/*. Sửa fixture mount tương đương production, giữ nguyên expected201/200/403.
- `bcdd225d3d3f`: unit-5-9 case17 yêu cầu mọi callback rate limiter có await rõ ràng;
  callback Ads Studio có sẵn trả Promise trực tiếp. Thêm async/await để tuân contract,
  giữ truyền kết quả/rejection; cả17 security và60 Studio regression chạy lại PASS.
- `ad4d05685e86`: gate đầu yêu cầu không container nào trên toàn Docker host đổi
  restart. Bốn container dự án khác đã có847–882 restart trong baseline gốc và vẫn
  crash loop: beego-web, beego-voice-workers, beego-voice-gateway, seoauto-worker.
  Image/mount không đổi, OOM=false, thuộc beego-full/seoauto-main; không sửa các app này.
  **Gate sức khỏe toàn host này vẫn FAILED**, không dùng nó để tuyên bố host khỏe.
  Gate cuối đổi contract công khai theo phạm vi: kiểm toàn bộ image/mount/volume,
  kiểm runtime Aibeego và các container vốn ổn định; chỉ quan sát runtime4 crash loop
  có sẵn với baseline restart>800 và OOM=false. Exception khai báo trong input test,
  không thay expected cho lỗi tính năng hoặc thay dữ liệu/baseline để đạt PASS.
  Chi tiết nằm trong runtime-preservation.json của run cuối; mọi drift khác vẫn fail.

Phát hiện APNG được bổ sung vào contract: libvips không báo pages, do đó đã thêm
parser cấu trúc và giữ byte thay vì encode làm mất animation. Chạy lại gate1–6
trên source cuối và đối chiếu source trong candidate. Các ca bổ sung làm mạnh hơn
kiểm tra, không hạ chuẩn chất lượng hay loại bỏ lỗi đã ghi nhận.

## Chất lượng đo được và giới hạn

Ảnh tổng hợp2400×1600, PNG1.211.512 byte → WebP14.626 byte ở1600×1067;
PSNR48,19dB so với ảnh gốc resize về cùng kích thước, vượt gate35dB đặt trước chạy.
Thời gian cụ thể ở quality-metrics.json của run718551551cd1. Không suy rộng tỷ lệ
giảm byte này sang ảnh chụp thực tế. Artwork tương phản mô phỏng QR kiểm trùng từng
pixel sau decode; chưa kiểm máy quét QR thật hoặc nghiệm thu bộ ảnh khách hàng.

APNG giữ nguyên byte; kiểm ảnh mặc định/cấu trúc/frame/pixel budget, chưa giải mã
đầy đủ frame phụ/kiểm CRC animation độc lập. Không hứa kiểm chứng mọi APNG hỏng.
Multer vẫn nhận file vào RAM; processor bound decode/encode, không thay ingress.
Hết slot xử lý trả503; cần đo tải/RAM trước tăng concurrency hoặc HPA.

Chưa kiểm toàn bộ tab end-to-end, chưa gọi Meta/provider thật, chưa benchmark tải
SaaS, chưa chuyển kho ảnh hoặc reconcile quota ảnh Auto Post cũ. Feature không tự
biến toàn ứng dụng thành SaaS đã nghiệm thu. Giữ nguyên tài liệu/video/ảnh gốc OCR.
Build còn warning deprecated dependency/bin ở pnpm deploy của cây dependency hiện
có; compiler/native runtime gate không lỗi. Không sửa dependency ngoài Sharp trong đợt này.

## Bước 1: Khảo sát

Phạm vi: backend, ảnh upload mới, lưu trên filesystem hiện tại. Không thay UI,
không migrate/xóa ảnh cũ, không push/deploy, không dùng dịch vụ ảnh bên ngoài.

Các nguồn đã đọc:
- `apps/api/src/common/uploads/upload-policy.ts`: memoryStorage, 1 file; ảnh JPG/PNG/GIF/WebP tối đa 10 MiB; kiểm extension/MIME nhưng chưa giải mã chung.
- `apps/api/src/common/uploads/plan-storage.ts`: advisory lock theo tổ chức, kiểm file/total quota và stat thực; phải xử lý ảnh trước transaction. Lỗi commit transaction cần cleanup ngoài callback.
- `apps/api/src/landing-pages/landing-pages.service.ts`: uploadPublicImage/uploadPublicBackground kiểm quyền page trước ghi; ảnh public trong thư mục org/page; trả URL/mimeType/sizeBytes/originalName.
- `apps/api/src/auto-post/auto-post.service.ts`: uploadMedia ghi ảnh/video, URL ký 7 ngày; chưa dùng writePlanFile. Cần tính quota cho ảnh mới, giữ video nguyên hành vi.
- `apps/api/src/auto-post/auto-post-media.util.ts`: API/worker đọc file theo path/extension; đầu ra social dùng JPEG hoặc PNG để tương thích Meta.
- `apps/api/src/work-management/work-collab.service.ts`: attachment có ACL project/task và tải bản gốc; giữ bytes để không thay nội dung đính kèm.
- `apps/api/src/hrm/hrm-leave.service.ts`: minh chứng nghỉ phép, không tự nén mất dữ liệu.
- `apps/api/src/hrm/hrm-documents.service.ts`: PDF/DOC/DOCX/TXT, không thuộc ảnh tối ưu.
- `apps/api/src/content-marketing/content-ads-studio/studio.service.ts`: giữ ảnh gốc để OCR/phân tích/hash, retention 24 giờ; không tái mã hóa đầu vào phân tích.
- `apps/api/src/content-marketing/content-marketing.service.ts`: Facebook policy analysis cần ảnh gốc/OCR; giữ nguyên.
- `apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts`: diagram import, không ảnh hiển thị thông thường.
- `apps/api/Dockerfile`: Node20 Alpine, pnpm deploy production; phải xác minh native Sharp trên Linux musl.

Thiết kế: ImageProcessingService singleton dùng chung, cấu hình tập trung; helper
chuẩn hóa buffer/MIME/ext/size; service hiện có giữ auth và response contract.
Avatar 512, content 1600, hero 1920; WebP quality82 là điểm bắt đầu. Social giữ
JPEG/PNG, ảnh có alpha lossless, GIF/ảnh động giữ nguyên sau validation có giới hạn.
Không nén mất dữ liệu giấy tờ, ảnh OCR, diagram hoặc QR: giữ byte gốc theo ngữ cảnh;
landing image chung dùng lossless để bảo toàn chữ/QR khi không có phân loại đáng tin.
Hero/background có thể resize theo policy. Không suy đoán loại ảnh bằng tên file.

Giới hạn dự kiến: pixel/frame/timeout; một decode/encode tại mỗi process, từ chối
khi đầy thay vì giữ hàng đợi buffer; quota cuối vẫn serialize theo org. Không thêm
queue bất đồng bộ khi luồng hiện tại đồng bộ và không cần retention/staging mới.

Baseline riêng: tmp/image-upload/baseline.json ghi hash web, controller, middleware,
schema, worker và trạng thái git trước sửa. Test ghi dữ liệu chỉ dùng fixture riêng.
Gate bước1 chỉ xác nhận khảo sát và baseline/policy hiện có, chưa kiểm nén ảnh.

## Tiến độ

Các bước2–7 đã hoàn tất theo gate và phạm vi ghi ở đầu báo cáo. Tài liệu/validator
không được tính thay cho test tính năng; các giới hạn chưa chạy được ghi rõ riêng.

### Chính sách tích hợp sau bước 3–4

Landing image (bao gồm ảnh import qua uploadPublicImage): `artwork`, lossless,
giữ kích thước vì có thể là logo/QR/chữ. Background ảnh: `hero`, cạnh dài1920,
WebP quality82; ảnh có alpha và GIF tĩnh lossless. Auto Post: `social`, JPEG90
4:4:4 hoặc PNG lossless, không resize để giữ bố cục đăng bài. GIF động giữ nguyên
byte sau kiểm giới hạn và decode; không đổi hành vi tích hợp cũ hay hứa Meta hỗ trợ
mọi ảnh động. Video không qua Sharp, giữ contract và hành vi cũ.

Work/HRM/diagram/OCR/Ads Studio giữ nguyên bản gốc và luồng xử lý hiện có; không
đổi hash phân tích, nội dung chứng từ, tải bản gốc hay quyền tải. Avatar/content
có preset sẵn nhưng không tự tạo endpoint/tab mới khi chưa có luồng upload tương ứng.
Không dùng heuristic tên file hoặc classifier để đoán giấy tờ trong ảnh tùy ý.

Ảnh mới giữ một file kết quả; không tự lưu đồng thời original và nhiều thumbnail.
Với trường hợp preserve/animation giữ nguyên metadata là ngoại lệ chủ đích nhằm
giữ byte gốc. Ảnh thường được autoOrient/đổi sRGB và bỏ EXIF/XMP/IPTC mặc định.

## Nguồn kỹ thuật

- https://sharp.pixelplumbing.com/api-output/#webp
- https://sharp.pixelplumbing.com/api-resize/
- https://sharp.pixelplumbing.com/api-constructor/
- https://sharp.pixelplumbing.com/install/
