# Contract kiểm thử rà soát & chuẩn hóa TMĐT — Luật 122/2025/QH15 & Nghị định 248/2026/NĐ-CP

**Website mục tiêu:** `marketingautoaz.com` (và đồng bộ thương hiệu sản phẩm `Ai Bee Go` / `aibeego.com` trên cùng mã nguồn)  
**Chủ quản nền tảng:** `CÔNG TY TNHH THẾ GIỚI DIGI` (MST / MSDN: `0319164563`)  
**Mô hình theo Luật TMĐT 122/2025/QH15:** Nền tảng thương mại điện tử kinh doanh trực tiếp có chức năng đặt hàng trực tuyến (Khoản 3 Điều 3, Điều 15, Điều 16 Luật 122/2025/QH15; Mẫu số 01 Phụ lục II Nghị định 248/2026/NĐ-CP).  
**Ngày chốt contract trước triển khai:** 28/12/2026

---

## Nguyên tắc bắt buộc (chốt trước khi sửa code)

1. **Không tự bịa thông tin pháp lý:** Chỉ sử dụng thông tin pháp lý đã xác minh trong hệ thống (`CÔNG TY TNHH THẾ GIỚI DIGI`, tên quốc tế `DIGI WORLD COMPANY LIMITED`, viết tắt `THEGIOI DIGI`, MST/MSDN `0319164563`, người đại diện pháp luật `LƯU XUÂN LƯỢNG`, ngày hoạt động `18/09/2025`, địa chỉ `134/93 Lý Chính Thắng, Phường Xuân Hòa, Thành phố Hồ Chí Minh, Việt Nam`, điện thoại `0976 086 500`, email `thegioimarketingdigi@gmail.com`). Các trường chưa có chứng từ gốc xác nhận trong repo (Ngày cấp & Cơ quan cấp GCN ĐKDN, chức danh cụ thể trên GCN ĐKDN, chế độ thuế GTGT chi tiết trên từng hóa đơn) chỉ khai báo qua biến cấu hình tùy chọn và ẩn khi trống, đồng thời liệt kê rõ để chủ dự án xác nhận trước khi nộp hồ sơ / deploy Production.
2. **Không thay đổi chính sách kinh doanh hiện hành:** Giữ nguyên toàn bộ mức giá gói Basic (`399.000 ₫/tháng`), Pro (`800.000 ₫/tháng`), VIP (`1.799.000 ₫/tháng`), kỳ hạn `1 / 6 / 12 tháng`, ưu đãi tặng `1 tháng` cho Pro/VIP `6 tháng`, tiết kiệm `2 tháng` cho kỳ `12 tháng`, các gói AI Credit (`500 / 1.500 / 5.000 Credit`), cơ chế dùng thử `3 ngày`, thời hạn đơn VietQR `30 phút`, tài khoản thụ hưởng `ACB - 7982468 - CONG TY TNHH THE GIOI DIGI`, thời gian xử lý xóa dữ liệu `72 giờ làm việc`, phản hồi khiếu nại `24 giờ làm việc`, đối soát lỗi `1–3 ngày làm việc`, hoàn tiền `5–7 ngày làm việc`.
3. **Không hiển thị trái phép biểu tượng đã thông báo TMĐT:** Vị trí xác nhận thông báo TMĐT tại Footer phải có sẵn trong cấu trúc nhưng **mặc định tắt (`enabled: false`)**, chỉ hiển thị khi cờ kích hoạt bằng `true` **và** có URL tra cứu xác nhận hợp lệ `https://...`.
4. **Kế thừa toàn bộ code & dữ liệu đang chạy:** Không sửa API backend, không sửa schema/dữ liệu DB, không ảnh hưởng Builder, Content Studio, Meta App Review hay các module khác.

---

## Danh mục Test Cases & Expected Oracles (Xác định trước khi chạy)

### Case `ECOM-01` — Định danh pháp lý CÔNG TY TNHH THẾ GIỚI DIGI tại Footer & các trang liên quan
- **Input:** Mở lần lượt (không đăng nhập) các route: `/`, `/pricing`, `/terms`, `/privacy`, `/payment-policy`, `/service-delivery-policy`, `/refund-policy`, `/complaint-policy`, `/facebook-integration`, `/facebook/data-deletion`, `/login`, `/register`.
- **Expected:**
  - Tất cả các trang đều hiển thị tên pháp nhân `CÔNG TY TNHH THẾ GIỚI DIGI` và mã số doanh nghiệp/mã số thuế `0319164563`.
  - Footer pháp lý (`LegalFooter` và Footer trang chủ `SpaHome`) hiển thị đầy đủ: Tên doanh nghiệp, Mã số doanh nghiệp/MST `0319164563`, Người đại diện pháp luật `LƯU XUÂN LƯỢNG`, Địa chỉ trụ sở `134/93 Lý Chính Thắng, Phường Xuân Hòa, Thành phố Hồ Chí Minh, Việt Nam`, Điện thoại `0976 086 500` (`tel:0976086500`), Email `thegioimarketingdigi@gmail.com` (`mailto:thegioimarketingdigi@gmail.com`).
  - Không xuất hiện bất kỳ thông tin pháp lý giả định/placeholder dạng `TODO`, `XXX`, `[Điền sau]` trên giao diện hiển thị cho người dùng.

### Case `ECOM-02` — Đầy đủ 8 nhóm nội dung chính sách bắt buộc & truy cập công khai không cần đăng nhập
- **Input:** Truy cập bằng context trình duyệt sạch (không token, không cookie phiên đăng nhập) tới:
  - `/terms` (và alias `/terms-of-use`) — Điều khoản sử dụng & Điều kiện giao dịch chung
  - `/privacy` (và alias `/privacy-policy`) — Chính sách bảo mật thông tin cá nhân
  - `/payment-policy` — Chính sách thanh toán
  - `/service-delivery-policy` — Chính sách cung cấp dịch vụ, gia hạn & hủy gói
  - `/refund-policy` — Chính sách hoàn tiền
  - `/complaint-policy` — Chính sách giải quyết phản ánh, khiếu nại
- **Expected:**
  - Toàn bộ trả mã HTTP `200` (hoặc redirect `308`/`301` hợp lệ từ alias sang trang đích `200`), giữ nguyên pathname trang chính sách, **không bị redirect sang `/login`**.
  - Mỗi trang có `<h1>` rõ ràng, mục lục điều hướng, thẻ pháp nhân `LegalCompanyCard`, `LegalFooter` và nội dung đáp ứng Luật 122/2025/QH15 & Nghị định 248/2026/NĐ-CP:
    - `/terms`: nêu rõ nền tảng TMĐT kinh doanh trực tiếp, quy trình giao kết hợp đồng trực tuyến, tiêu chí hiển thị gói cố định minh bạch, lưu trữ/tra cứu giao dịch.
    - `/privacy`: nêu rõ đơn vị thu thập/quản lý dữ liệu, mục đích, phạm vi, thời hạn lưu trữ, mã hóa `AES-256-GCM`, quyền chủ thể dữ liệu và cơ chế khiếu nại về sử dụng thông tin cá nhân.
    - `/payment-policy`: nêu rõ thanh toán VietQR/SePay, tài khoản thụ hưởng doanh nghiệp (`CONG TY TNHH THE GIOI DIGI`, ngân hàng `ACB`), thời hạn mã đơn `30 phút`, không tự động lưu thẻ/trừ tiền ngầm, hóa đơn điện tử.
    - `/service-delivery-policy`: nêu rõ phương thức cung cấp SaaS trực tuyến (phí vận chuyển `0`), kích hoạt `5–60 giây` (rà soát tối đa `24 giờ làm việc`), các điều kiện & giới hạn cung cấp dịch vụ (Điều 9 NĐ 248/2026/NĐ-CP), quy tắc gia hạn cùng hạng / đổi hạng / từ dùng thử, và quy tắc hủy đơn `PENDING` / ngừng gia hạn không phí phạt.
    - `/refund-policy`: nêu rõ các trường hợp hoàn tiền 100% / theo tỷ lệ, các trường hợp không hoàn tiền (bao gồm bản chất hạn mức của AI Credit), phương thức chuyển khoản hoàn trả và thời hạn `5–7 ngày làm việc`.
    - `/complaint-policy`: nêu rõ kênh tiếp nhận trực tuyến, quy trình xử lý, thời hạn phản hồi ban đầu `24 giờ làm việc`, thời hạn giải quyết theo từng loại vấn đề (`1–3`, `3–7`, `5–7`, tối đa `15 ngày làm việc`), phân định trách nhiệm và cơ quan tài phán tại TP. Hồ Chí Minh.

### Case `ECOM-03` — Công khai Bảng giá (`/pricing`), quy trình mua gói, thanh toán, kích hoạt & hỗ trợ khách hàng
- **Input:**
  1. Khách chưa đăng nhập mở `/pricing` (desktop & mobile).
  2. Thao tác chuyển kỳ thanh toán `1 tháng` → `6 tháng` → `12 tháng · Tiết kiệm 2 tháng`, mở bảng so sánh chi tiết, bấm nút `Chọn Basic`.
  3. Người dùng đã đăng nhập (auth/API fixture cô lập, không ghi DB) mở `/pricing`, chọn gói tạo đơn `PENDING` (`MKTA123456`) và xem hộp thoại thanh toán VietQR + mục lịch sử đơn hàng.
- **Expected:**
  1. Khi **chưa đăng nhập**: `/pricing` hiển thị công khai không bị đẩy về `/login`; hiển thị đủ 3 gói `Basic` (`399.000`), `Pro` (`800.000`), `VIP` (`1.799.000`), đổi kỳ `1/6/12 tháng` chính xác, hiển thị bảng gói AI Credit bổ sung (`99.000`, `249.000`, `699.000`), quy trình 4 bước mua & kích hoạt dịch vụ, minh bạch phí vận chuyển `0` & chi phí bên thứ ba, thông tin hỗ trợ (`0976 086 500`, `thegioimarketingdigi@gmail.com`) và `LegalFooter`. Bấm `Chọn Basic` điều hướng sang `/login?next=/pricing`.
  2. Khi **đã đăng nhập**: `/pricing` hiển thị trong `AppShell` như cũ, bấm chọn gói mở hộp thoại `Thanh toán đơn hàng` có mã VietQR, mã đơn, số tiền, nội dung CK, STK, chủ TK `CONG TY TNHH THE GIOI DIGI`, ngân hàng `ACB`, thời điểm hết hạn, nút `Hủy đơn`, kèm liên kết điều kiện giao dịch/chính sách thanh toán/hoàn tiền và đầu mối hỗ trợ.
  3. Trang `/register` hiển thị rõ thông báo đồng ý `Điều khoản sử dụng` và `Chính sách bảo mật` trước khi đăng ký cùng liên kết công khai dưới chân trang.

### Case `ECOM-04` — Tương thích Desktop & Mobile (1440px, 768px, 390px, 320px)
- **Input:** Kiểm tra các trang công khai (`/`, `/pricing`, `/terms`, `/privacy`, `/payment-policy`, `/service-delivery-policy`, `/refund-policy`, `/complaint-policy`, `/register`) ở các viewport `1440x900`, `768x900`, `390x844`, `320x740`.
- **Expected:**
  - Không tràn chiều ngang (`document.documentElement.scrollWidth <= window.innerWidth + 2`).
  - Mục lục trang chính sách dùng được trên cả mobile và desktop.
  - Bảng so sánh gói tại `/pricing` cuộn ngang trong khung riêng (`role="region"`), không làm vỡ khung trang ở `320px` và `390px`.
  - Không phát sinh `pageerror` hay lỗi HTTP `>= 400` cho tài nguyên trang.

### Case `ECOM-05` — Vị trí hiển thị xác nhận thông báo TMĐT tại Footer (Cổng an toàn bật/tắt)
- **Input:**
  1. Cấu hình mặc định (`NEXT_PUBLIC_ECOMMERCE_NOTICE_ENABLED` chưa bật / `false`).
  2. Kiểm thử logic `resolveEcommerceNotice(env)` với các tổ hợp: `(false, 'https://online.gov.vn/...')`, `(true, '')`, `(true, 'http://insecure.example')`, `(true, 'javascript:alert(1)')`, và `(true, 'https://online.gov.vn/Home/WebDetails/12345', code: 'TB-2026-001')`.
- **Expected:**
  1. Ở trạng thái mặc định trên website DEV: phần tử neo `[data-ecommerce-notice-slot]` tồn tại tại Footer nhưng ở trạng thái ẩn (`data-enabled="false"`), **tuyệt đối không hiển thị** chữ hay biểu tượng `"Đã thông báo"` ra giao diện công khai.
  2. Hàm cổng kiểm soát chỉ trả `enabled: true` duy nhất khi cờ bật `true` **và** URL xác nhận bắt đầu bằng `https://` hợp lệ (chặn tuyệt đối URL rỗng, `http://`, `javascript:` hoặc thiếu cờ kích hoạt); khi hợp lệ trả đầy đủ `verifyUrl`, `label`, `confirmationCode`, `authorityLabel`, `badgeImageUrl`.
