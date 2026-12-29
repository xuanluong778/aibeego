# Sửa preview AI bị tràn ngang — kết quả

Hoàn tất và cập nhật web local 8080. **28 lượt thực thi case/nhóm PASS, cleanup PASS**: 27 lượt chức năng và 1 lượt typecheck. Có 24 ID case phân biệt; 4 case viewport được chạy cả source và production. Không tính thành toàn bộ 618/688 case Builder.

## 1. Nguyên nhân và phạm vi sửa

Đã tái hiện trên Next production với bản sao Sương Spa: ở viewport 1440px, khung clientWidth 849px nhưng page vẫn 1080px, scrollWidth 1100px và mép phải page vượt khung. Run 277401a0f09b FAILED đúng expected, cleanup PASS.

Effect cũ đo preview khi Portal chưa gắn DOM và chỉ chạy lại theo step/thiết bị; ở bước Thông tin tỷ lệ có thể giữ 1, ResizeObserver chưa được đăng ký. Sửa bằng callback ref để theo dõi đúng phần tử đã gắn, tính diện tích khả dụng theo clientWidth/padding/vùng scrollbar, rồi co cả trang Desktop 1080 hoặc Mobile 390 theo tỷ lệ phù hợp. Bỏ giới hạn tối thiểu 20% để khung nhỏ vẫn vừa. Gutter cuộn dọc được giữ ổn định; cuộn dọc tiếp tục hoạt động.

Chỉ thay đổi hai file source:

- apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx
- apps/web/src/components/landing-pages/landing-page-template-content.css

Giữ cấu trúc/nội dung spec, ảnh, Row/Column và renderer dùng chung. Không thay global CSS, Auth/Facebook, API/shared hay config/env. Không triển khai domain marketingautoaz.com.

## 2. Kiểm thử

Expected đã chốt trước sửa tại TEST-DESIGN.md. Trình duyệt Chromium thật, source React/renderer/CSS thật hoặc Next production thật; dữ liệu Sương Spa lấy SELECT trong transaction READ ONLY/ROLLBACK. Auth/page/autosave fixture trong context riêng; không ghi DB website, không gọi LLM/Meta/CRM thật.

| Suite | Run | Case/nhóm | Assertions | Kết quả | Cleanup |
|---|---|---:|---:|---|---|
| lp-ai-preview-viewport-source | 6cd18d04b78a | 4 | 14 | PASS | PASS |
| lp-ai-viewport-typecheck | d4406b0a062d | 1 | 1 | PASS | PASS |
| lp-ai-viewport-sidebar-regression | 6a056b4ef3d6 | 17 | 51 | PASS | PASS |
| lp-ai-viewport-outline-regression | 262a0d845ec3 | 2 | 8 | PASS | PASS |
| lp-ai-preview-viewport-local | 695839e3fc0b | 4 | 14 | PASS | PASS |

- VP01: Desktop 1917/1440/1280/1024; scrollWidth không vượt clientWidth, page nằm đầy đủ trong khung, body không tràn.
- VP02:960/768/390/320; Desktop/Mobile, chuyển tab và resize đều vừa khung; trang dài vẫn cuộn dọc.
- VP03: đi tới Section, chờ native smooth-scroll hoàn tất và xác nhận Section hiện trong khung; không tràn ngang.
- VP04: mở/đóng lại trên Builder thật ở cùng viewport giữ canvas và toàn bộ spec; không lỗi JS hoặc write request ra website. Source harness xác nhận chưa Apply và spec giữ nguyên.
- Hồi quy sidebar17 và Outline2 giữ thao tác input/AI suggestion/Apply/cancel/stale/focus/viewport. Typecheck noEmit 9 file không có diagnostic; full web build hoàn tất (log giữ các warning không chặn build).

Lịch sử được giữ: source run a922e973c422 dừng do adapter tìm sai nhãn tab (Xem trước thay vì Xem vị trí); run091aeed81b5f dừng khi assertion chạy trước khi smooth-scroll dài hoàn tất. Sửa selector và chờ điều kiện hiển thị, giữ nguyên expected không cắt nội dung/đúng Section; không sửa dữ liệu để đạt PASS.

## 3. Triển khai và cleanup

Chỉ build/recreate **web**. Build ID: **lpb-3af8eec8-d856-4e9a-abbd-f4e0094f3341**. Image: sha256:51184101b0151b47a15ff67989ac15cc2d35fd4eada91122cd3bdd0ff7127586.

API, worker, DB, nginx và các container khác giữ ID/image/env; nginx chỉ reload process. Environment web giữ nguyên. Source ngoài hai file trên đối chiếu không đổi. Hash trang gốc (draft/published/template/updatedAt) giữ nguyên sau test/deploy; không restore DB. Browser/context/server/container test đã được giải phóng, kết quả cleanup riêng trong mỗi run. Bản web mới được giữ theo yêu cầu triển khai.

## 4. Xem kết quả

[Test Lab](http://127.0.0.1:4403). Nếu server đã dừng, chạy node scripts/test-lab/lp-ai-preview-viewport-server.cjs. Đặt TEST_LAB_PORT=4403 rồi dùng node scripts/test-lab/run.cjs <suite>.

Report JSON: tmp/test-lab-lp-ai-viewport/<run>.json. Bằng chứng/cleanup/ảnh: tmp/test-lab/<run>/. Build log, baseline, backup và verification: tmp/lp-ai-viewport/.

Ảnh production trên bản sao: tmp/test-lab/695839e3fc0b/viewport-after-desktop.png.

Mở lại trang local bằng Ctrl+F5 để nhận bundle mới. Nội dung trang cũ không tự bị viết lại/xuất bản. Chất lượng LLM thật, UAT người mới và toàn bộ luồng Facebook App Review không được nhận PASS từ bộ kiểm viewport này.

Rollback web: dùng docker-compose.yml + docker-compose.local-db.yml + deploy/local-lp-ai-preview-viewport-rollback.yml, up -d --no-deps --no-build web; khôi phục tmp/lp-ai-viewport/public-version-before.json vào apps/web/public/landing-page-builder-version.json rồi reload nginx. Không thao tác DB/API/worker.
