# Thiết kế kiểm thử: Thu gọn phần dư & tăng chiều cao khung Xem đề xuất Sidebar AI Landing Page

## 1. Bối cảnh & Yêu cầu
Ở bước **2 · Xem đề xuất** (`data-view="review"`) của tính năng **Tạo nội dung cho mẫu bằng AI** trên Landing Page Builder:
- Phần đầu sidebar phải (`.lp-template-ai-panel-header`) giữ nguyên cả khối giới thiệu lớn (`NỘI DUNG CHO MẪU`, `Để AI viết, bạn chỉ cần duyệt.`, 2 dòng mô tả và khoảng đệm lớn dưới thanh bước) chiếm ~190px.
- Phần chân cố định (`[data-apply-footer]`) xếp chồng thông báo chặn, nút duyệt toàn trang, nút chính, hàng nút phụ và dòng ghi chú với chiều cao ~185–255px.
- Khoảng hở ngoài dialog (`inset: 2vh 1.5vw`), thanh top bar (`60px`) và 5 khối thông báo đầu vùng cuộn khiến khung nội dung đề xuất (`[data-panel-scroll]`) bị ép còn ~190–235px trên màn hình laptop phổ biến (`1366×768` / `1280×720`), chỉ nhìn thấy khoảng 1 ô nhập tại một thời điểm.

## 2. Phạm vi sửa đổi cho phép
Chỉ giới hạn trong đúng **2 file giao diện Landing Page AI**:
- `apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx`
- `apps/web/src/components/landing-pages/landing-page-template-content.css`

Không thay đổi API, cơ sở dữ liệu, `@marketingspa/shared`, global CSS, Auth/Facebook hay các modal khác ngoài tính năng này.

## 3. Hợp đồng kỳ vọng (Expected chốt trước khi chạy test)

### A. Thu gọn phần không cần thiết ở bước `Xem đề xuất` (`data-view="review"`)
1. Ở bước **1 · Thông tin** (`step === 'info'`): vẫn hiển thị đầy đủ nhãn `NỘI DUNG CHO MẪU`, tiêu đề `Để AI viết, bạn chỉ cần duyệt.` và đoạn mô tả giới thiệu.
2. Ở bước **2 · Xem đề xuất** (`data-view="review"`):
   - Ẩn hoàn toàn `.lp-template-ai-kicker`, `.lp-template-ai-title-row` và `.lp-template-ai-intro` (`visible === false`, chiều cao chiếm dụng `0px`).
   - `.lp-template-ai-panel-header` chỉ giữ thanh chuyển bước (`1 Thông tin — 2 Xem đề xuất`) và ngữ cảnh thương hiệu/dịch vụ gọn trên 1 dòng, tổng chiều cao `<= 52px`.
   - Thẻ trạng thái `.lp-template-ai-ready` mặc định thu gọn gọn trên 1 hàng (`<= 48px`), bấm mở mới hiển thị chi tiết `[data-ready-caption]` và `[data-application-boxes]`.
   - Dòng `[data-retained-content]` thu gọn gọn (`<= 32px` khi đóng).

### B. Ngưỡng chiều cao khung nội dung `[data-panel-scroll]` và Dialog
Kiểm chứng trên **8 viewport**: `1917×1080`, `1440×900`, `1366×768`, `1280×720`, `1024×768`, `768×1024`, `390×844`, `320×568`.

1. **Chiều cao Dialog (`.lp-template-ai`)**:
   - Với `width > 560`: `dialog.height >= viewport.height - 16` và nằm trọn trong viewport (`top >= 0`, `bottom <= viewport.height + 1`).
   - Với `width <= 560`: `dialog.height >= viewport.height - 2`.
2. **Chiều cao khung nội dung `[data-panel-scroll]` ở trạng thái thường (`preserve` hoặc đã duyệt toàn trang)**:
   - Desktop / Laptop (`width >= 1024`, `height >= 720`): `scroll.height >= 0.68 * viewport.height` (ví dụ `>= 522px` trên `1366×768`, `>= 490px` trên `1280×720`).
   - Tablet / Mobile cao (`768×1024`, `390×844`): `scroll.height >= 0.65 * viewport.height`.
   - Mobile nhỏ (`320×568`): `scroll.height >= 0.55 * viewport.height`.
   - Footer `[data-apply-footer]` cao `<= 136px`, nằm trọn trong `.lp-template-ai-panel`, không tràn ngang (`scrollWidth <= innerWidth + 1`).
3. **Chiều cao khung nội dung `[data-panel-scroll]` ở trạng thái `Viết lại nội dung toàn trang` chưa duyệt (đúng trạng thái ảnh chụp phản ánh của người dùng)**:
   - Vẫn hiển thị đầy đủ `[data-apply-reason]`, nút `[data-action="approve-whole-page"]`, nút `[data-action="apply"]` (disabled), `Sửa thông tin`, `Tạo lại đề xuất` và ghi chú bản nháp, với tổng chiều cao footer `<= 185px`.
   - Desktop / Laptop (`1366×768`, `1280×720`): `scroll.height >= 0.60 * viewport.height` (`>= 460px` tại `768px`, `>= 432px` tại `720px` — tăng hơn gấp đôi mức ~190–235px cũ).
   - Mobile `390×844`: `scroll.height >= 0.58 * viewport.height`.
   - Mobile nhỏ `320×568`: `scroll.height >= 0.45 * viewport.height`.
   - Mật độ hiển thị thực tế: tại `1366×768` ngay cả khi chưa duyệt toàn trang, mở phần `Phần đầu trang` (`hero`) hiển thị đồng thời **ít nhất 3 dòng trường `[data-slot-row]`** nằm trong vùng nhìn thấy của `[data-panel-scroll]`.

## 4. Danh sách Test Cases

### Lớp Source UI cô lập (`lp-ai-sidebar-height-source`, Test Lab port `4412`)
- **LPSH-01**: Thu gọn khối tiêu đề/mô tả dư ở bước `Xem đề xuất`, giữ nguyên ở bước `Thông tin` và khi chuyển qua lại giữa 2 bước; thu gọn thẻ trạng thái đề xuất & nội dung giữ nguyên.
- **LPSH-02**: Đo geometry Dialog, Header, `[data-panel-scroll]` và `[data-apply-footer]` ở chế độ mặc định trên 8 viewport (`1917×1080` → `320×568`), không tràn ngang.
- **LPSH-03**: Đo geometry và số lượng trường hiển thị đồng thời ở chế độ `Viết lại nội dung toàn trang` chưa duyệt (tái hiện đúng màn hình người dùng phản ánh) trên `1366×768`, `1280×720`, `390×844`, `320×568`.
- **LPSH-04**: Cuộn dọc tới phần cuối (`@page` SEO), sửa trường, dùng `✦ Gợi ý AI` tại chỗ, duyệt thay thế toàn trang (xác nhận vùng cuộn mở rộng thêm sau khi duyệt) và `Dùng nội dung này` áp dụng vào bản nháp (`conflicts: 0`, giữ nguyên trang public).
- **LPSH-05**: Kiểm chứng phạm vi file nguồn (chỉ đúng 2 file Landing Page AI), 0 lỗi JS runtime, 0 request mạng ngoài fixture.

### Lớp Production Local 8080 (`lp-ai-sidebar-height-local`, Test Lab port `4412`)
- **LPSH-P01**: Mở Builder thật trên `http://127.0.0.1:8080` với fixture cô lập (không ghi DB), đo geometry bước `Xem đề xuất` trên 8 viewport cho cả 2 trạng thái (chưa duyệt toàn trang & đã duyệt) và chụp ảnh bằng chứng.
- **LPSH-P02**: Sửa đề xuất, cuộn cuối trang, bấm `Dùng nội dung này` → `Đóng và xem bản nháp`, xác nhận autosave fixture nhận đúng dữ liệu, Canvas ổn định, không ghi DB thật.
- **LPSH-P03**: Kiểm chứng `BUILD_ID`, `/landing-page-builder-version.json`, `/api/v1/health`, `/api/v1/ready` và xác nhận toàn bộ các container khác + biến môi trường giữ nguyên.

## 5. Giới hạn & Quy ước minh bạch
- Toàn bộ bài kiểm thử ghi tách biệt kết quả chức năng và kết quả `cleanup` (đóng browser/server/container tạm, đối chiếu baseline source & runtime, không restore DB website).
- Các suite hồi quy chọn lọc (`lp-ai-sidebar-complete-ui` 17 case, `lp-ai-p001-ui`, `lp-ai-p002-ui`, `lp-ai-existing-ui`, `lp-ai-preview-viewport-source/local`) được chạy kèm để đảm bảo không vỡ chức năng cũ.
- Không quy đổi các case này thành toàn bộ 618/688 case thiết kế tổng thể của Builder; UAT người dùng thật và LLM trả phí live không tự động hóa trong môi trường test cô lập.
