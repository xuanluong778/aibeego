# Landing Page sidebar: màu visibility và thanh cuộn ngang

## Phát hiện và sửa

Section Visibility đặt nền trắng bằng inline style nhưng không đặt màu chữ ở
trạng thái chưa chọn; giao diện tối cấp chữ sáng. Lượt tái hiện cho thấy chữ
rgb(242,247,243) trên nền trắng có tương phản 1,08:1. Trạng thái được chọn dùng
xanh sáng trên nền xanh nhạt chỉ đạt 3,55:1.

Bảng Hộp dùng TextQuickPanel embedded có vùng cuộn `max-height:70vh` lồng trong
vùng cuộn inspector. `overflow-y:auto` khiến chiều ngang cũng trở thành auto.
Grid padding ba cột để input giữ width cố định, làm ô bên phải vượt mép 30px;
vùng trong rộng 292px nhưng scrollWidth 310px.

Sửa theo component UI:

- Ghép rõ màu chữ/nền của nút visibility, có `aria-pressed` cho section; icon
  kế thừa màu nút. Áp dụng chung section và Text Box, có focus outline.
- Embedded dùng scroller dọc của inspector thay vì thêm scroller lồng nhau.
- Grid dùng cột minmax(0,1fr), stepper/input tự co; range input có min-width 0.
- Giới hạn chiều ngang các vùng sidebar, giữ cuộn dọc và wrap nội dung dài.
  Không chỉ giấu scrollbar: test đo cả vị trí/chiều rộng các ô padding.

## Kiểm thử

[Test Lab sidebar](http://127.0.0.1:4355), output riêng
`tmp/landing-sidebar-test-lab/`. Next.js production và Chromium thật, API/auth/
autosave fixture. Input/expected cố định trước thao tác; actual có màu/contrast,
clientWidth/scrollWidth và rect từng control, PNG ở thư mục run.

| Run | Test | Cleanup |
| --- | --- | --- |
| `7cb360b9b7bc` | FAILED trước sửa: visibility không đạt 4.5:1; horizontal scroller và input bị cắt được tái hiện; alignment/resize PASS | PASS |

Run đầu còn có provenance baseline FAILED vì đã thu cả Redis fixture của một
nhiệm vụ Connections đang chạy, sau đó fixture đó được nhiệm vụ kia dọn đi.
Giữ run FAILED và snapshot gốc `container-baseline-including-concurrent-fixtures.json`.
Baseline mới được chụp từ các container website có Compose project `aibeego`;
không xóa/chạy lại fixture Connections hoặc đổi oracle của test UI. Test Lab
dùng output riêng để không can thiệp hàng đợi/kết quả cleanup của nhiệm vụ khác.

Các case mới kiểm hai component visibility, các trạng thái chọn/hover/focus,
padding và rail content/design/advanced/theme/add ở các chiều rộng đã nêu.
Không coi đây là toàn bộ 618/688 case thiết kế hoặc tích hợp DB/provider thật.
Cleanup kiểm context/browser đóng, container/network theo label không còn,
cổng candidate đóng và web ID/image/tập mount giữ nguyên trong quá trình test.
Kết quả cleanup tách riêng với assertion.

## Build

Lượt build đầu FAILED tại lint định dạng: một JSX className mới trong QuickPanel
và một dòng JSX Overview đã có thay đổi khác trong workspace. Chỉ ngắt dòng
theo Prettier, không thay logic Overview và không tắt lint/typecheck. Log gốc
giữ tại `tmp/landing-sidebar-release-20261218/build-1-format-failed.log`.
Formatter host báo CRLF ở ba component; đối chiếu nội dung chuẩn LF PASS và
Dockerfile vẫn chuẩn hóa CRLF trong builder Linux như quy trình hiện hành.

Lượt build cuối PASS: shared TypeScript, Next.js compile, lint/typecheck, 85
trang static và standalone image. Không tắt các gate.

## Bản đã triển khai

- Image `aibeego-web:sidebar-20261218`, đồng thời cập nhật tag latest.
- Image ID `sha256:fa6dfaa5e2876111b6264495571e83621f72943d480b5de6a906cfab4dac5b3a`.
- Build ID `lpb-bb417fba-7446-4983-8927-40fe037f8d9c`.
- Container web `b946b299f0da1da90c12f9e74551c9ea7c8544e685252f785b86b7195aa99940`.
- Rollback `aibeego-web:before-sidebar-20261218` giữ image trước sửa.
- Đích local `http://localhost:8080`; không triển khai VPS/domain public.

Recreate riêng service web bằng Compose `--no-deps --no-build`, kiểm nginx
config và reload; đồng bộ public builder version với BUILD_ID của image.
Login/API health trả 200. API/worker/nginx cùng các container website trong
baseline giữ ID/image. Không migration, restore hoặc ghi DB website.
Manifest, source hash, baseline, log và script rollback ở
`tmp/landing-sidebar-release-20261218/`.

| Run bản mới | Test | Cleanup |
| --- | --- | --- |
| `127ec112520c` | PASS 5/5 trước deploy: 18 assertion sidebar, 6 alignment/preview, 29 resize và 3 provenance | PASS |
| `03e09be98cec` | PASS 5/5 sau deploy: cùng 53 assertion UI và 4 provenance/baseline runtime | PASS |

Tương phản sau sửa: active 6,95:1, inactive 11,64:1; icon cùng màu chữ. Các ô
padding nằm gọn trong grid: top/bottom width80, input30; left/right width86,
input36 ở cả 1680/1280. Không còn horizontal scroller hoặc control vượt mép
trong năm rail đã kiểm. Các range input vẫn là điều khiển chỉnh số; phần bỏ
là thanh cuộn ngang nội dung sidebar như ảnh báo lỗi. Cuộn dọc vẫn dùng được.
