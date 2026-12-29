# Kiểm tra Builder: Section mặc định, cột con và kéo thả

Ngày: 21/12/2026. Phạm vi: kế thừa Builder hiện có, bổ sung hành vi mở cây Section khi vào trang và sửa các xung đột thả Element vào cột con. Không thay giao diện tổng thể.

## 1. Lỗi cần sửa và kết quả tái hiện

| Ưu tiên | Lỗi | Expected xác định trước khi chạy | Actual trước sửa | Nguyên nhân |
| --- | --- | --- | --- | --- |
| P1 | Thả Text vào cột con bị khóa vẫn mở picker | Không mở picker, không thêm phần tử | Có 28 preset Text trong picker; phần tử hiện có vẫn còn | Resolver từ chối cột khóa nhưng tiếp tục tìm đích Section/layer dự phòng |
| P1 | Thả Text sát mép dưới của cột con rỗng chèn sai đích | Một Text trong đúng cột con; cột cha giữ nguyên | Text trong cột con = 0, tổng phần tử = 2: phần tử mới bị chèn sang đích khác | Nhánh mép Row trả thẳng `null` khi không thể tạo sibling Row, khiến resolver bỏ qua cột con rỗng |
| P2 | Khi vào Builder không thấy cây Section mặc định | Panel mở, tab Section hiện danh sách, không ở palette Thêm | Panel cây Section không hiển thị | State mặc định mở Inspector Element; sau tải dữ liệu còn tự chọn Section đầu tiên và chuyển sang Inspector |

Lượt tái hiện `d112a831c348`: 1/4 case PASS, 3/4 FAILED; cleanup PASS. Giữ nguyên bằng chứng thất bại. Lượt trung gian `7a49ef20f375`: hai lỗi kéo thả đã PASS, việc mở Section còn FAILED; cleanup PASS.

## 2. Thay đổi thực hiện

1. `landing-page-builder.tsx`: khởi tạo surface Thêm thành phần với root mode `layers` (tab Section). Khi tải trang, không tự chọn Section đầu tiên để tránh thay thế cây bằng Inspector. Hành vi bấm chọn phần tử để mở Inspector được giữ qua các kiểm thử hồi quy.
2. `landing-page-section-insert-target.ts`: chặn fallback toàn cục nếu điểm thả thuộc Row/Column bị khóa; không mở picker/chèn sang Section dự phòng.
3. Cùng resolver: nếu không tạo được sibling Row ở mép cột rỗng, tiếp tục dùng chính cột đang trỏ tới, giữ Row ID/Column ID của cột con.
4. Hồi quy phát hiện trong lượt `08feafb4dda0`: sau khi đổi mặc định sang Section, nút “+” trên inspector rail chỉ đổi surface nên vẫn giữ root mode Section. Case FLONG dừng do không tìm thấy tile Video; cleanup PASS. Đã sửa nút này gọi luồng mở Thêm hiện có để reset đúng palette. Giữ nguyên test, expected và fixture; chạy lại toàn suite `cf203eecbb4a`: 4/4 PASS, 20 assertion PASS, cleanup PASS. Candidate build đầu tiên chưa có sửa bổ sung này không được triển khai.

Các phần chia cột con đã có thêm thay đổi trong workspace khi tiếp tục kiểm tra. Giữ và kiểm chứng chúng: Row con dùng `parentColId`; mỗi Row có lưới 12 track tương đối với cột cha; renderer và cây Section hiển thị nhiều cấp; preset giảm cột giữ nội dung; thao tác nhân bản/xóa và khóa xử lý cả nhánh. Không thay lại bằng implementation cũ.

Desktop tự mở cây Section. Cửa sổ nhỏ tiếp tục dùng drawer hiện có để giữ vùng canvas sử dụng được.

## 3. Test Design bổ sung

Expected xuất phát từ yêu cầu và contract, được viết trước lượt tái hiện. Không đổi expected hoặc fixture để biến FAILED thành PASS.

| Case | Setup/input cụ thể | Expected |
| --- | --- | --- |
| LPB-UX-01 | Desktop 1720×1050; một Section có Row 6/6; mở Builder, không bấm Thêm | Cây Section mở sẵn; Section `host` hiện; palette Text không hiện |
| LPB-UX-02 | Cột `root_b` của Row 6/6 → Thêm phần tử → Row → preset 2 cột → Áp dụng | Row cha vẫn 2 cột; Row con 2 cột bằng nhau trong `root_b`, không tràn; giữ nội dung `keep`; autosave giữ linkage; Undo/Redo hoạt động |
| LPB-UX-03 | Native mouse drag tile Text vào cách mép dưới cột rỗng `nested_b` 3px; chọn preset Text | Đúng 1 Text trong `nested_b`; tổng phần tử 2; cột cha không đổi; autosave tham chiếu `nested`/`nested_b` |
| LPB-UX-04 | Native mouse drag Text vào giữa cột con `nested_b` có `locked=true` | Picker không mở; không chèn phần tử; nội dung cũ giữ nguyên |

Setup/teardown: fixture auth/API/autosave cô lập, browser context mới cho từng case; đóng context cả khi assertion lỗi; dọn browser/cổng/container/thư mục build thuộc test. Ghi và so sánh baseline container website độc lập với assertion. Không ghi hoặc restore đè DB website.

## 4. Kết quả đã thực thi trên source

| Suite / lượt chạy | Case/nhóm PASS | Assertion PASS | Cleanup |
| --- | ---: | ---: | --- |
| UX mới, sau sửa nút “+” — `6a506c513e3c` | 4/4 | 8/8 | PASS |
| Contract cột con — `30f2a0746d91` | 6/6 | 14/14 | PASS |
| Chromium cột con đa cấp — `898d93ba73af` | 4/4 | 10/10 | PASS |
| Hồi quy 6 lỗi P1 — `ed26d1e086dc` | 6/6 | 34/34 | PASS |
| Kéo ảnh chia đều cột 2/3/4 — `92f93d8c8026` | 1/1 | 32/32 | PASS |
| Phase 1 UI — `cf203eecbb4a` | 4/4 | 20/20 | PASS |

Tổng các suite source trong bảng: 25 case/nhóm được chọn, 118 assertion PASS. Lượt UX trước sửa nút “+” là `a9d8c72e92b4` cũng PASS 4/4; không cộng lại vào tổng.

## 5. Build, cập nhật local và kiểm chứng production

- Build production PASS: Shared TypeScript, Next.js compile, lint/type checking và 85 trang static. Không tắt các bước kiểm tra build.
- Image triển khai: `aibeego-web:builder-ux-final-20261221-081047-local`.
- Build ID: `lpb-d0a8f93d-d6e7-44b8-8d31-f1bb6ff1d117`.
- Cập nhật Web tại http://localhost:8080 lúc 15:20 ngày 21/12/2026 (UTC+7). Năm container còn lại giữ nguyên ID/image; env, mount, port và network của Web được đối chiếu với baseline. Không restore DB.
- Trước cập nhật: đối chiếu hash tám file nguồn quan trọng với manifest build, kiểm tra website chưa thay đổi trong lúc build và lưu image/version cũ cho rollback. Chưa thực thi rollback.
- Lượt kiểm production `6d4f0339c19f`: **9/9 case PASS, 28/28 assertion PASS; cleanup PASS**. Kết quả test và cleanup là hai mục độc lập trong JSON.

Suite production kiểm image Web, API giữ nguyên, `/login`, health/ready, auth 401, public version JSON, Build ID bên trong container và manifest nguồn. Validation đã biên dịch của API chấp nhận Row con hợp lệ, từ chối parent thiếu/vòng lặp. Sau đó thực thi lại bốn case UX và bốn case cột con đa cấp trên bundle Next.js thật.

Cleanup production: browser đã đóng, baseline runtime giữ nguyên sau test, không ghi website, không có lỗi cleanup. API/auth/autosave fixture và chặn ghi được áp dụng trong context trình duyệt; không tạo/xóa landing page thật trong DB.

Artifact build/deploy gốc: `tmp/landing-builder-ux-local-20261221-v2/`. Bản sao release/deployment/manifest/log và kết quả production nằm trong thư mục bằng chứng ở dưới.

## 6. Báo cáo web và cách chạy lại

- Test Lab UX: http://127.0.0.1:4371 — `node scripts/test-lab/landing-page-builder-ux-server.cjs`; đặt `TEST_LAB_PORT=4371`, chạy `node scripts/test-lab/run.cjs landing-page-builder-ux`.
- Test Lab cột con: http://127.0.0.1:4370 — suite `landing-page-nested-columns` và `landing-page-nested-columns-ui`.
- Test Lab hồi quy: http://127.0.0.1:4318 — các suite Phase 1 và chia đều cột.
- JSON UX: `tmp/test-lab-builder-ux/<runId>.json`; JSON cột con: `tmp/test-lab-nested-columns/<runId>.json`; JSON hồi quy: `tmp/test-lab/<runId>.json`.
- Ảnh/log riêng từng lượt: `tmp/test-lab/<runId>/`. Source snapshot trước sửa UX tại `tmp/landing-nested-columns-20261220/*-current-before-ux.*`.
- Bản sao JSON gốc (kể cả FAILED), ảnh source và patch giới hạn hai file sửa UX: [bằng chứng lưu trong dự án](../evidence/landing-page-builder-ux-20261221/). Patch này so với snapshot trước sửa UX trong workspace hiện tại, không gộp các thay đổi từ nhiệm vụ khác.

## 7. Giới hạn kết luận

Đây là kiểm chứng các luồng được liệt kê, không phải toàn bộ 72 case Phase 1, 618/688 case thiết kế hoặc mọi tính năng Flatsome. Kéo thả được chạy trực tiếp với Text, ảnh chia đều cột và splitter; chưa bao phủ mọi loại Element và mọi tổ hợp reorder trong cây. Các test UI dùng API fixture nên không thay thế E2E lưu dữ liệu thật qua HTTP/DB. Validation nested Row của API được kiểm bằng hàm thuần từ package đã biên dịch trong container đang chạy; không thực hiện ghi DB để kiểm chứng.
