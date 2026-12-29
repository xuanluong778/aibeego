# Landing Page: kéo element chia đều chiều rộng cột

Đã sửa source, build production và cập nhật service web local tại
http://localhost:8080 theo yêu cầu tiếp theo của chủ dự án.

## Nguyên nhân và thay đổi

Ảnh lỗi dùng section Image + Content của thư viện, gồm hai cột native. Sau khi
thêm một Gallery, host có ba cột đúng. Lần kéo Gallery tiếp theo vào cạnh Gallery
cũ bị `resolveSectionRowDrop` bắt trước bộ chọn cột của section: nó tạo một row
hai cột trong riêng cột thứ ba. Kết quả vẫn ba cột host, hai Gallery chỉ rộng
khoảng nửa cột cuối; không phải bốn cột bằng nhau trên toàn hàng.

Ngoài ra renderer giới hạn số track theo `floor((width + 24) / 344)`. Khi chọn
bốn cột nhưng phần nội dung chỉ khoảng 1120px, renderer vẫn dùng ba track và
đẩy phần tử thứ tư sang hàng sau.

- `landing-page-section-insert-target.ts`: sidebar drop ở cạnh element đang
  thuộc cột của section được chuyển cho bộ chia cột của hàng cha. Không tạo row
  con tại đó. Thao tác move row hiện có vẫn dùng model row của nó.
- `landing-page-section-elements.tsx`: cả grid section và grid card native dùng
  đúng N track `minmax(0, 1fr)`. Không ép wrap desktop bằng ngưỡng 344px; Mobile
  vẫn xếp dọc theo container query hiện có.
- Dùng lại model split/shift hiện hành nên ID nội dung, thứ tự cột, autosave và
  lịch sử Undo/Redo không cần schema hoặc migration mới.

Expected theo yêu cầu: hai cột 1/2 mỗi cột; ba cột 1/3; bốn cột 1/4. Khoảng
cách giữa cột được trừ trước khi chia phần rộng còn lại để không tràn hàng.

## Kiểm thử và bằng chứng

Test Lab: http://127.0.0.1:4359. Lệnh chạy trong
`scripts/test-lab/README.md`, dùng runner cho các suite đã đăng ký.

| Run | Phạm vi | Test | Cleanup |
| --- | --- | --- | --- |
| `1855e4288e04` | Kiểm tra baseline ban đầu: assertion đồng nhất top không đúng với native Hero căn giữa theo chiều dọc | FAILED | PASS |
| `8abaeb0d58ee` | Trước sửa: kéo lần hai vẫn ba cột, hai Gallery bị chia nhỏ trong cột cuối | FAILED | PASS |
| `96ea4d5559b6` | Sau sửa: desktop/Undo/Redo/autosave/preview/reload PASS; bước Mobile vẫn giữ device Desktop nên canvas chỉ zoom | FAILED | PASS |
| `f53872944dea` | Chọn đúng device Mobile, hai cấu trúc, 21 assertion | PASS | PASS |
| `54b47c8e5365` | Source cuối: ba cấu trúc, cạnh trái/phải, đủ 32 assertion | PASS | PASS |
| `69f0720d11a6` | Regression chiều cao section, 38 assertion | PASS | PASS |
| `852575eb33f3` | Regression resize chữ, 29 assertion | PASS | PASS |

Ba suite cuối có tổng 99 assertion trong 3 case regression; không coi là
99 case nghiệp vụ độc lập hoặc toàn bộ catalog thiết kế đã chạy.

Giữ nguyên các run lỗi. Kiểm cùng hàng được xác định bằng vùng hàng giao nhau
thay vì bắt các nội dung native có cùng top (Hero có căn giữa dọc hợp lệ).
Điều kiện chiều rộng không đổi: 1/N phần rộng sau gap, sai số ≤2px màn hình.
Bước Mobile dùng device switcher; thu cửa sổ khi vẫn ở Desktop chỉ zoom canvas
Desktop và không phải thao tác chuyển device. Không đổi expected chiều rộng,
data cột hoặc oracle để ép PASS.

LP-UI-21 dùng Chromium, mouse drag HTML5 qua `beginSidebarPresetDrag` và Builder/
renderer React thật, payload ảnh cố định `/qa-thumb.svg`, không thay handler
chèn dữ liệu. Ba cấu trúc gồm `imgc-04` giống ảnh, Hero một cột và hàng card
Features native. Kiểm 1→2→3→4, tỷ lệ chiều rộng/số cột/cùng hàng, nội dung
element lấp đầy cột, metadata cột/không row con, native indices cùng columnIndex
phủ đúng 0..N-1, Undo/Redo, autosave, preview/reload và Mobile.

Ví dụ actual trên preview cuối: grid 1120px, gap 24px, bốn cột đều 262px =
(1120 - 3×24)/4. Trước sửa, hai Gallery trong cột cuối chỉ khoảng 121.99px,
trong khi hai cột native rộng khoảng 261.54px (cùng scale màn hình).

Auth/API/autosave dùng fixture trong browser context mới, không ghi/restore DB
website hoặc gọi provider. Setup/build ở container network none, source
read-only. Cuối mỗi case đóng context; finally đóng browser/HTTP, xóa container
đúng label/thư mục build và kiểm baseline container website Compose `aibeego`.
Cleanup ghi riêng với assertion; các run trên đều xác nhận PASS.

Báo cáo/runner log ở `tmp/landing-equal-columns-test-lab/`; bounding rect, ảnh và
build log ở `tmp/test-lab/<runId>/`. Đây là kiểm thử source/component, không phải
toàn bộ 618/688 case thiết kế, toàn bộ template hoặc nghiệm thu production deploy.

## Build production và cập nhật local

Full production build PASS: shared TypeScript, Next.js compile, lint/typecheck,
85 trang static và standalone image. Giữ warning trong build log, không tắt
gate lint/typecheck. Build từ workspace hiện tại, chuẩn hóa CRLF như Dockerfile
hiện hành. Sáu file liên quan chia cột/chiều cao được ghi hash trong source
manifest của image và đối chiếu trước/sau cập nhật.

- Image: `aibeego-web:equal-columns-20261219`, đồng thời cập nhật tag latest.
- Image ID: `sha256:8a28b9b03034ccaa752421311605507c44204353f1ae1c96567563b9c38c4d10`.
- Build ID: `lpb-0bb757ef-8005-42ea-8c60-18fed84486bd`.
- Web container: `3831ecbd3016caf7573d18da3dd409ea272a6307269a8fc4f77f698e462e783e`.
- Rollback: `aibeego-web:before-equal-columns-20261219`, giữ image cũ
  `sha256:119ab403fa373d2eb5dfe990b694d66ed33562fdeba78f670b3e8f068f5bf610`.
- Đích local: http://localhost:8080; không triển khai VPS/domain public trong lượt này.

Chỉ recreate web bằng Compose `--no-deps --no-build`, kiểm/reload nginx và đồng
bộ public builder version với BUILD_ID. Login/API health đều HTTP 200. Container
khác trong baseline giữ ID/image; tập bind mount của web giữ nguyên. Không
migration, ghi/restore DB website hoặc restart API/worker/database.

| Run production | Phạm vi | Test | Cleanup |
| --- | --- | --- | --- |
| `c42f60cfae59` | Selector adapter dùng quick-image không có trên panel production; chưa thực hiện kéo ảnh. Provenance/height/text đã chạy | FAILED | PASS |
| `85a4f3a7b3bc` | Native mouse drag headless Windows bị kẹt; sau provenance và baseline chưa hoàn tất case cột; các case sau chưa chạy | FAILED | PASS sau recovery |
| `5f22941f106d` | Candidate: 4 case, 103 assertion | PASS | PASS |
| `9dc0dc2b025e` | Sau cập nhật local: 4 case, 104 assertion | PASS | PASS |

Run treo được giữ FAILED. Đã xác minh PID browser thuộc worker của đúng runId,
dừng cây tiến trình đó, rồi cleanup-only kiểm lại các PID không tồn tại, image/
ID/mount web đúng baseline và xóa/kiểm container-network riêng. Bằng chứng PID
trước dừng và recovery được lưu cùng run; cleanup ban đầu chưa xác nhận không
được coi là thành công hay chuyển test thành PASS.

Hai lượt cuối giữ nguyên fixture và expected 32 assertion cột: chia đều 2/3/4,
native indices/columnIndex, Undo/Redo, autosave, preview/reload và Mobile.
Production dùng DragEvent HTML5/DataTransfer đi qua chính handler của tile Ảnh,
Quản lý Media và canvas để tránh native drag bị kẹt trong headless Windows.
Không thay thuật toán hoặc chèn nút test vào sản phẩm. Suite source trước đó
đã dùng mouse drag thật; không gọi run native production bị treo là PASS.
Fixture template được tạo từ catalog/factory source.

Mỗi suite cuối gồm 99 assertion UI (32 cột + 38 chiều cao + 29 resize chữ),
cộng provenance image/HTTP/build/source manifest; suite deployed kiểm thêm
baseline container. Hai suite lặp cùng contract, không cộng thành case nghiệp
vụ mới. Auth/API/autosave đều là fixture; chưa xác nhận DB/provider integration
thật hoặc toàn bộ template.

Candidate ở bridge network riêng/cổng loopback 4327. Cleanup xác nhận context/
browser đóng, container/network theo label đã xóa, cổng candidate đóng và web
ID/image/mount không đổi trong từng suite. Suite deployed không dừng web.
Manifest, build/deploy log, baseline, fixture và script rollback nằm tại
`tmp/landing-equal-columns-release-20261219/`; báo cáo/ảnh production trong
`tmp/landing-equal-columns-test-lab/`. Test Lab: http://127.0.0.1:4359.
