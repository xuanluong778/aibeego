# Sửa chiều cao section Landing Page — 19/12/2026

Đã sửa source và triển khai production image lên website local tại
http://localhost:8080 theo yêu cầu tiếp theo của chủ dự án.

## Patch GitHub được tách riêng

Nhánh `codex/landing-section-height` dựa trên `origin/main` tại `1683da9f`.
Chỉ port các hunk xử lý chiều cao ở bốn file sản phẩm, kèm regression/adapter
và tài liệu; không chép các sửa UI/resize/nhóm phần tử khác từ workspace local.
Giữ hành vi resize ngang hiện có của main, bổ sung hủy Escape riêng cho thao tác
chiều cao section. Không thay staging của checkout đang phục vụ website.

Kiểm lại chính source của nhánh qua Test Lab http://127.0.0.1:4358:

| Run nhánh riêng | Kết quả | Cleanup |
| --- | --- | --- |
| `b97d1603708f` | FAILED trước case: chưa tìm được Playwright trong worktree | PASS |
| `ac9485ab8d70` | FAILED trước case: thiếu đường dẫn dependency zod trong image fixture | PASS |
| `f61d418008d8` | FAILED: main chưa hủy thao tác chiều cao bằng Escape | PASS |
| `0964c3ee5abc` | PASS 1 case LP-UI-20, đủ 38 assertion trên hai renderer | PASS |

Giữ nguyên input/expected của 38 assertion. Hai lỗi đầu được sửa trong thiết lập
harness/dependency resolution; lỗi Escape được sửa trong implementation riêng
cho chiều cao. Không đổi oracle để đạt PASS. Adapter và lệnh chạy của nhánh nằm
trong `scripts/test-lab/README.md`. Các lượt build/deploy production phía dưới
là lịch sử workspace local; không coi chúng là full production build mới của
nhánh đã tách. Nhánh này chưa chạy lại toàn application build hoặc toàn bộ test.

## Tích hợp vào dev

Theo yêu cầu tiếp theo, cherry-pick riêng patch vào `origin/dev` tại `8004c51b`.
Giải quyết xung đột ở live geometry: giữ `--lp-free-w` của dev cho resize offset
và dùng nhánh riêng cho chiều cao flow. Dev đã có Escape handler nên giữ handler
đó thay vì thêm listener trùng. Không merge toàn bộ main vào dev.

Kiểm chính source đã tích hợp: run `3f40fcf3c3b3` trên Test Lab 4358 PASS 1 case,
đủ 38 assertion, cleanup PASS; baseline website local không thay đổi.
Chưa chạy lại full application build của bản tích hợp; các gate CI/CD dev
sẽ chạy theo workflow hiện hành sau push.

## Nguyên nhân và thay đổi

- Section kế tiếp có lớp nội dung ở cùng stacking level với section được chọn,
  che điểm kéo nằm giữa cạnh dưới. Hit-test thực tế trả về `<section>` kế tiếp
  thay vì nút resize. Nâng lớp hiển thị của section đang chọn để cạnh nhận pointer.
- Resize N/S của section trong luồng trước đây đi qua phép dịch chuyển/clamp và
  collision dành cho box tự do; hai section sát cạnh cũng bị coi là va chạm.
  Xử lý riêng chiều cao trong luồng, giữ gốc trên/chiều rộng và cho section sau
  dịch chuyển theo chiều cao thực tế.
- `minHeight` đã lưu trên section con có thể giữ lại kích thước cũ trong lúc kéo.
  Đồng bộ chiều cao tối thiểu qua CSS variable của shell, với fallback bản lưu
  cho public/preview. Giữ chiều cao tự nhiên của nội dung khi kéo quá nhỏ.
- Commit chỉ ghi `style.minHeight`; không chuyển section thành absolute/free.
  Hủy thao tác phục hồi inline style ban đầu; Undo phục hồi bản lưu.

Các file sản phẩm: `landing-page-canvas-ux.tsx`, `landing-page-free-drag.tsx`,
`landing-page-section-surface.ts`, `landing-page-builder.tsx` trong
`apps/web/src/components/landing-pages/`.

## Bằng chứng kiểm thử

Test Lab: http://127.0.0.1:4357. Dùng runner theo `scripts/test-lab/README.md`.

| Lượt chạy | Phạm vi | Assertion | Test | Cleanup |
| --- | --- | ---: | --- | --- |
| `800f0d9ca196` | Tái hiện trước sửa: kéo -60px, chiều cao không đổi | 1 | FAILED | PASS |
| `e281b84e1487` | Sửa logic chiều cao, chưa sửa điểm kéo bị che | 1 | FAILED | PASS |
| `2fdf581115e1` | Hit-test xác nhận section sau che cạnh dưới | 1 | FAILED | PASS |
| `a50920d306f5` | Hai renderer, N/S, Undo, autosave, preview, tải lại | 32 | PASS | PASS |
| `8606d4994a8d` | LP-UI-20 cuối: thêm Escape, giới hạn nội dung và Undo | 38 | PASS | PASS |
| `99df8ef8b80f` | LP-UI-16 regression resize chữ E/W/S, Undo, overlap | 29 | PASS | PASS |

Hai bộ cuối có 67 assertion trong 2 case regression, không phải 618/688 case
thiết kế. LP-UI-20 chạy cả `blank-starter-v1` giống ảnh lỗi và
`agency-portfolio-v2`, hai section sát nhau, minHeight ban đầu 720px,
kéo N/S tăng/giảm 60px màn hình. Input/expected cố định trước thao tác;
actual có bounding rect, scale, hit-test và request autosave fixture.

Ví dụ actual: ở scale 0.731944, kéo giảm 60px đưa minHeight từ 720 xuống
638px CSS; chiều cao trên màn hình từ 527 xuống 466.981px. Section kế tiếp
dịch từ y=617 xuống y=556.981. Sau preview/tải lại vẫn 638px CSS.

## Cleanup và giới hạn

Kết quả cleanup được ghi riêng: browser/context đóng, cổng HTTP test đóng,
container đúng label đã xóa, thư mục build đã xóa. Hai lượt cuối đối chiếu
baseline container website Compose `aibeego`: không thay đổi. Baseline lưu tại
`tmp/test-lab/<runId>/website-baseline.json`.

Auth/API/autosave đều là fixture trong browser, không ghi/restore DB website,
không publish hoặc gọi provider. Báo cáo/runner log giữ tại
`tmp/landing-section-height-test-lab/`; ảnh và build log tại
`tmp/test-lab/<runId>/`. Các lượt FAILED được giữ nguyên.

Các lượt source ở trên dùng esbuild + Tailwind và Chromium thật. Phần dưới
ghi riêng full production build và kiểm runtime sau deploy. Chưa kiểm toàn bộ
mẫu landing page hoặc toàn bộ case nghiệp vụ của ứng dụng.

## Build và triển khai

Full build bằng Dockerfile web hiện hành đã PASS: shared TypeScript, Next.js
compile, lint/typecheck, 85 trang static và standalone image. Các warning có
sẵn được giữ trong build log; không tắt lint hoặc typecheck. Source input là
workspace hiện tại; Dockerfile chuẩn hóa CRLF như quy trình đang dùng. Image
chứa source manifest cho bốn file sửa lỗi, được đối chiếu trước và sau deploy.

- Image: `aibeego-web:section-height-20261219`, đồng thời cập nhật tag latest.
- Image ID: `sha256:d0c601f36743149c572f5bd90a5d430eee742d66b88e92be20cb1a65dfbfc37c`.
- Build ID: `lpb-c88f1a7b-6302-4692-bc9c-9ab96a93472d`.
- Web container: `5584dd07b095b8fe137e55fa77a4b61dade8c80f07a03f40c0529d7622c97088`.
- Rollback: `aibeego-web:before-section-height-20261219`, giữ image
  `sha256:5826f54c510a404d3a02b895a3627b475c479ab4e5cc15bce5bdd464c23a2eb5`.
- Đích: http://localhost:8080; chưa triển khai VPS/domain public.

Recreate riêng service web bằng Compose `--no-deps --no-build`, kiểm cấu hình
và reload nginx, đồng bộ public builder version với BUILD_ID. Login và API
health đều HTTP 200. Các container khác trong baseline giữ ID/image; tập mount
web giữ nguyên. Không migration, restore hoặc ghi DB website.

Lượt chuyển bản đầu tự rollback vì phép so sánh mảng mount coi thứ tự hai bind
mount là khác biệt. Tập đường dẫn/quyền thực tế không thay đổi. Sửa script vận
hành để so sánh tập mount theo Destination, không đổi contract hoặc dữ liệu test.
Giữ log lỗi `deploy-1-mount-order-failed.log`, `rollback.json` và snapshot gốc;
lượt triển khai tiếp theo thành công. Bản rollback tạm đã được thay bằng image
mới trước khi chạy suite sau deploy.

| Run production | Case | Assertion | Test | Cleanup |
| --- | ---: | ---: | --- | --- |
| `9cb81ac7d162` trước deploy | 3 | 71 | PASS | PASS |
| `d2a686626506` sau deploy | 3 | 72 | PASS | PASS |

Mỗi suite chạy provenance image/HTTP/build/source manifest, LP-UI-20 với
38 assertion và LP-UI-16 với 29 assertion. Suite sau deploy có thêm kiểm baseline
các container khác. Hai suite lặp cùng contract; không cộng như case nghiệp vụ
mới. Candidate dùng network bridge riêng và loopback 4327, không nối network
website. Suite deployed đi qua nginx local 8080. Auth/API/autosave là fixture
trong browser, không ghi DB/provider thật.

Cleanup xác nhận context/browser đóng, resource candidate theo label đã xóa,
cổng candidate đóng và web ID/image/tập mount giữ nguyên trong từng suite.
Manifest, baseline, build/deploy log và script rollback tại
`tmp/landing-section-height-release-20261219/`; kết quả/ảnh production tại
`tmp/landing-section-height-test-lab/`. Báo cáo web: http://127.0.0.1:4357.
