# Vận hành nén ảnh upload Aibeego

## Phạm vi đang tích hợp

| Luồng | Chính sách | Kết quả |
|---|---|---|
| Landing Page upload/import ảnh | artwork | WebP lossless, giữ độ phân giải; giữ file cũ nếu nhỏ hơn và đáp ứng kiểm tra metadata |
| Landing Page ảnh nền | hero | Cạnh dài tối đa1920, WebP82; có alpha dùng lossless |
| Auto Post ảnh | social | JPEG90 4:4:4 hoặc PNG lossless, giữ kích thước để không đổi bố cục bài |
| GIF/WebP động, APNG | preserve animation | Giữ nguyên byte, kiểm byte/pixel/frame; không làm phẳng ảnh động |
| Work/HRM/diagram/OCR/Ads Studio | luồng gốc | Không tái mã hóa chứng từ, thay hash phân tích hoặc đổi quyền tải |
| Video/tài liệu | luồng gốc | Không đi qua Sharp |

Các preset avatar512/content1600 có sẵn cho backend dùng khi có ngữ cảnh tài nguyên
phù hợp; không tự thêm endpoint, UI hoặc áp preset này lên mọi ảnh. Không phân loại
giấy tờ/QR dựa vào tên file. Landing image chung chọn lossless vì có thể chứa QR/chữ.
Ảnh JPEG đã nén có thể được giữ nguyên; không hứa mọi ảnh đều giảm byte.

## Cấu hình

Các biến là cấu hình backend, đọc khi singleton khởi tạo; cần khởi động lại API/pod
khi thay đổi. Không đưa vào NEXT_PUBLIC hoặc frontend.

| Biến | Mặc định | Phạm vi |
|---|---|---|
| IMAGE_OPTIMIZATION_ENABLED | true | true/false |
| IMAGE_WEBP_QUALITY | 82 | 75–95 |
| IMAGE_JPEG_QUALITY | 90 | 85–95 |
| IMAGE_AVATAR_SIZE | 512 | 128–1024 |
| IMAGE_CONTENT_SIZE | 1600 | 800–2560 |
| IMAGE_HERO_SIZE | 1920 | 1280–3840 |
| IMAGE_MAX_PIXELS | 24000000 | 1000000–40000000, tính gộp frame |
| IMAGE_MAX_FRAMES | 60 | 1–120 |
| IMAGE_MAX_CONCURRENT | 1 | 1–4 trên mỗi process |
| IMAGE_TIMEOUT_SECONDS | 15 | 1–30 trên mỗi thao tác native |

Không có hàng đợi buffer chờ trong processor. Hết slot trả503 để client thử lại;
không âm thầm giữ bộ đệm vô hạn. libvips dùng1 thread, cache16MiB, không cache file.
Giới hạn10MiB/ảnh và giới hạn riêng của profile/gói vẫn kiểm trước nén.
Multer vẫn dùng memoryStorage; giới hạn processor không phải giới hạn tổng RAM
của mọi request đang nhận. Khi vận hành SaaS cần rate limit và giới hạn kết nối/body
tại ingress, cùng đo RAM API thực tế trước khi tăng concurrency/pixel hoặc HPA.

## Quota và dữ liệu

Ảnh mới chỉ giữ một file kết quả; không tự tạo nhiều thumbnail hoặc giữ song song
bản gốc nếu không có nhu cầu. Ghi byte thực vào PlanStoredFile bằng transaction có
advisory lock theo tổ chức. Giới hạn file đầu vào của gói vẫn áp dụng trước nén.

writeImagePlanFile sở hữu file mới bằng open(wx), không ghi đè hoặc xóa file khi
EEXIST. Lỗi write/ledger/COMMIT phải đóng handle và dọn file đã sở hữu. Hàm ghi
chung writePlanFile giữ nguyên logic cũ cho tài liệu/video/teleprompter.

Auto Post chỉ bắt đầu ghi ledger cho ảnh upload mới. Ảnh Auto Post cũ chưa được
ledger quản lý không tự động được truy thu quota. Tổng quota chỉ đầy đủ với các
file được ledger theo dõi; cần một đợt inventory/reconcile riêng trước khi coi
đây là số liệu toàn bộ kho cũ. Không tự hồi tố hoặc xóa ảnh khách hàng.

Không thay schema, URL/đường dẫn ảnh cũ, response keys hoặc ACL. Các file mới
dùng UUID/extension thực tế và mode0600; API/worker cần cùng UID hoặc quyền đọc
tương thích với volume khi thay cấu hình chạy container. Không đổi UID/K3s ở đợt này.

## Chất lượng và giới hạn

Quality82 không có nghĩa giữ82% chất lượng. Lossy luôn cần đánh giá ảnh thật ở kích
thước hiển thị. Không ép mọi ảnh về cùng KB, không phóng lớn và không reencode khi
đọc/đăng lại. Bước tối ưu thông thường autoOrient/sRGB, bỏ EXIF/XMP/IPTC; giữ bản gốc
và animation là ngoại lệ có thể giữ metadata. Không coi việc nén là công cụ xóa mọi
thông tin nhạy cảm trong nội dung ảnh.

APNG: Sharp/libvips không báo pages và không giải mã toàn bộ frame phụ. Backend
kiểm tra decode ảnh mặc định, cấu trúc chunk, số/thứ tự frame và canvas/pixel budget,
rồi giữ byte gốc. Chưa có bộ giải mã kiểm chứng đầy đủ mọi frame APNG hay CRC riêng
cho từng chunk animation. GIF/WebP animation được native decode theo animated:true.

Đo mẫu hiện tại là ảnh tổng hợp có kiểm soát, không đại diện toàn bộ ảnh điện thoại,
CMYK, HDR hay ảnh của khách hàng. Chưa benchmark tải SaaS thực tế, chưa kiểm chứng
toàn bộ tab bằng trình duyệt và chưa gọi Meta/provider thật.

## Rollout và rollback

1. Review code và báo cáo Test Lab; thử thêm bộ ảnh thật đã được phép sử dụng, nhất
   là ảnh có chữ nhỏ, nền trong suốt, màu thương hiệu và ảnh chụp điện thoại.
2. Build API bằng pnpm frozen-lockfile trong Docker Linux; chạy các gate và kiểm
   UID/quyền đọc volume. Không cần build hoặc sửa frontend cho tính năng này.
3. Khi được yêu cầu triển khai, rollout ở dev trước, quan sát503,400 do giới hạn ảnh,
   byte trước/sau, thời gian xử lý, RAM/CPU và worker đọc ảnh. Đợt hiện tại chưa deploy.
4. Nếu cần tắt encode cho upload mới: IMAGE_OPTIMIZATION_ENABLED=false và rollout
   API; validation vẫn hoạt động, ảnh đã tạo tiếp tục đọc được.
5. Quay lại image API cũ khi cần: định dạng WebP/JPEG/PNG/GIF đã nằm trong allowlist
   cũ và URL cũ không đổi. Không restore DB, xóa file hoặc chuyển lại ảnh đã nén để rollback.

Tăng replica không giải quyết lưu trữ nhiều node: volume hiện tại phải còn được
API/worker truy cập chung. Chuyển R2/Cloudinary/shared storage là nhiệm vụ riêng.

## Kiểm thử và bằng chứng

Mở Test Lab chuyên tính năng: node scripts/test-lab/image-upload-server.cjs
(http://127.0.0.1:4348). Terminal khác trong PowerShell:

```powershell
$env:TEST_LAB_PORT='4348'
node scripts/test-lab/run.cjs image-upload-stage-1
# Tiếp tục stage-2 ... stage-7 chỉ khi test và cleanup đều PASS.
```

Ảnh/HTTP/billing-policy identity dùng fixture; PostgreSQL/Prisma thật chạy trong
network internal và tmpfs riêng. Không credential/provider/DB website. Baseline
trước sửa tại tmp/image-upload, evidence tại tmp/image-upload-lab/<runId>.
Các gate bảo toàn baseline dành cho workspace đợt này; thiếu baseline phải báo
chưa chạy/FAILED, không tự tạo baseline mới thay cho trạng thái trước sửa.

Build candidate: docker build -f apps/api/Dockerfile -t aibeego-api:sharp-candidate .
Không dùng candidate thay container website trong nhiệm vụ này.

Nguồn: https://sharp.pixelplumbing.com/api-output/#webp,
https://sharp.pixelplumbing.com/api-constructor/,
https://sharp.pixelplumbing.com/api-operation/#autoorient,
https://sharp.pixelplumbing.com/install/.
