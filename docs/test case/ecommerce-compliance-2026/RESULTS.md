# Báo cáo kiểm thử & rà soát tuân thủ TMĐT — `marketingautoaz.com` (Luật 122/2025/QH15 & Nghị định 248/2026/NĐ-CP)

**Ngày thực hiện:** 29/12/2026  
**Môi trường đã triển khai & kiểm thử:** Local DEV (`http://localhost:8080`)  
**Cổng Test Lab (đang phục vụ báo cáo web):** `http://127.0.0.1:4419` (`scripts/test-lab/ecommerce-compliance-server.cjs`)  
**Contract tham chiếu:** [CONTRACT.md](file:///d:/Backup%20VPS/Backup%20new/aibeego/docs/test%20case/ecommerce-compliance-2026/CONTRACT.md)  
**Trạng thái Production:** **Chưa triển khai lên Production** (chờ chủ dự án rà soát và xác nhận các nội dung còn thiếu bên dưới).

---

## 1. Phạm vi triển khai mã nguồn (Kế thừa code hiện tại, không đụng DB / API / module khác)

1. **Thông tin pháp nhân & cổng bật/tắt thông báo TMĐT:**
   - [legal.ts](file:///d:/Backup%20VPS/Backup%20new/aibeego/apps/web/src/config/legal.ts): Cố định thông tin xác thực của `CÔNG TY TNHH THẾ GIỚI DIGI` (MST `0319164563`, người ĐDPL `LƯU XUÂN LƯỢNG`, ngày hoạt động `18/09/2025`, trụ sở `134/93 Lý Chính Thắng, Phường Xuân Hòa, Thành phố Hồ Chí Minh, Việt Nam`, SĐT `0976 086 500`, email `thegioimarketingdigi@gmail.com`, TK thụ hưởng `ACB - 7982468 - CONG TY TNHH THE GIOI DIGI`, TTL đơn `30` phút), danh mục AI Credit (`500 / 1.500 / 5.000 Credit` — `99.000 / 249.000 / 699.000 VNĐ`), danh sách `LEGAL_FOOTER_LINKS`, và hàm cổng an toàn `resolveEcommerceNotice(env)` + `isValidHttpsVerifyUrl(raw)`.
   - [ecommerce-notice-badge.tsx](file:///d:/Backup%20VPS/Backup%20new/aibeego/apps/web/src/components/shared/ecommerce-notice-badge.tsx): Slot neo `[data-ecommerce-notice-slot="footer"]` mặc định ẩn (`data-enabled="false"`), chỉ kích hoạt hiển thị khi `NEXT_PUBLIC_ECOMMERCE_NOTICE_ENABLED=true` **và** có URL tra cứu `https://...` hợp lệ.
   - [legal-footer.tsx](file:///d:/Backup%20VPS/Backup%20new/aibeego/apps/web/src/components/shared/legal-footer.tsx), [public-policy-header.tsx](file:///d:/Backup%20VPS/Backup%20new/aibeego/apps/web/src/components/shared/public-policy-header.tsx), [legal-company-card.tsx](file:///d:/Backup%20VPS/Backup%20new/aibeego/apps/web/src/components/shared/legal-company-card.tsx), [brand-logo.tsx](file:///d:/Backup%20VPS/Backup%20new/aibeego/apps/web/src/components/brand/brand-logo.tsx): Header & Footer công khai có đầy đủ link chính sách, thông tin doanh nghiệp và liên kết `/` dùng `<a href="/">` để tránh prefetch RSC lệch chunk sang container `aibeego-spa-home-local` trên DEV.

2. **Các trang chính sách & xác thực công khai không cần đăng nhập:**
   - `/terms` ([terms/page.tsx](file:///d:/Backup%20VPS/Backup%20new/aibeego/apps/web/src/app/terms/page.tsx)) + alias `/terms-of-use` ([terms-of-use/page.tsx](file:///d:/Backup%20VPS/Backup%20new/aibeego/apps/web/src/app/terms-of-use/page.tsx))
   - `/privacy` ([privacy/page.tsx](file:///d:/Backup%20VPS/Backup%20new/aibeego/apps/web/src/app/privacy/page.tsx)) + alias `/privacy-policy` ([privacy-policy/page.tsx](file:///d:/Backup%20VPS/Backup%20new/aibeego/apps/web/src/app/privacy-policy/page.tsx))
   - `/payment-policy` ([payment-policy/page.tsx](file:///d:/Backup%20VPS/Backup%20new/aibeego/apps/web/src/app/payment-policy/page.tsx))
   - `/service-delivery-policy` ([service-delivery-policy/page.tsx](file:///d:/Backup%20VPS/Backup%20new/aibeego/apps/web/src/app/service-delivery-policy/page.tsx))
   - `/refund-policy` ([refund-policy/page.tsx](file:///d:/Backup%20VPS/Backup%20new/aibeego/apps/web/src/app/refund-policy/page.tsx))
   - `/complaint-policy` ([complaint-policy/page.tsx](file:///d:/Backup%20VPS/Backup%20new/aibeego/apps/web/src/app/complaint-policy/page.tsx))
   - `/facebook-integration`, `/facebook/data-deletion` (+ `/data-deletion` alias)
   - `/login`, `/register`, `/(auth)/layout.tsx`: Bổ sung `PublicPolicyHeader` và `LegalFooter`, giữ tham số `?next=` và `invite`, bổ sung thông báo đồng ý Điều khoản sử dụng & Chính sách bảo mật tại `[data-register-legal-notice="1"]` trên `/register`.

3. **Công khai bảng giá `/pricing`, quy trình mua gói & hỗ trợ:**
   - Di chuyển `/pricing` ra khỏi nhóm `(app)` (vốn bị `AuthGuard` đẩy sang `/login`) thành trang công khai [pricing/page.tsx](file:///d:/Backup%20VPS/Backup%20new/aibeego/apps/web/src/app/pricing/page.tsx) và [pricing-page-client.tsx](file:///d:/Backup%20VPS/Backup%20new/aibeego/apps/web/src/components/billing/pricing-page-client.tsx):
     - **Chưa đăng nhập (`PublicPricingView`):** Hiển thị đầy đủ 3 gói Basic (`399.000 ₫/tháng`), Pro (`800.000 ₫/tháng`), VIP (`1.799.000 ₫/tháng`), chuyển kỳ `1 / 6 / 12 tháng`, bảng so sánh chi tiết, phần giới thiệu dùng thử 3 ngày, bảng gói AI Credit bổ sung (`99.000`, `249.000`, `699.000 ₫`), quy trình 4 bước giao kết & kích hoạt, phí vận chuyển `0 VNĐ`, lưu ý chi phí bên thứ ba, thông tin hỗ trợ & `LegalFooter`. Bấm chọn gói điều hướng về `/login?next=/pricing`.
     - **Đã đăng nhập (`AuthenticatedPricingInner` trong `AuthGuard` + `AppShell`):** Giữ nguyên toàn bộ luồng dùng thử, chọn gói tạo đơn VietQR qua SePay (`PaymentModal` kèm liên kết chính sách trước khi chuyển khoản), lịch sử đơn hàng của tổ chức (`PricingOrdersHistory` với `useMyPaymentOrders`), phần AI Credit + quy trình 4 bước + hỗ trợ + `LegalFooter`.
   - [credits/page.tsx](file:///d:/Backup%20VPS/Backup%20new/aibeego/apps/web/src/app/(app)/credits/page.tsx): Bổ sung thông tin ngân hàng thụ hưởng, thời điểm hết hạn đơn và `PaymentOrderLegalLinks` trong hộp thoại thanh toán mua lẻ AI Credit.

4. **Triển khai cô lập trên DEV (`http://localhost:8080`):**
   - Thực hiện bằng [release.cjs](file:///d:/Backup%20VPS/Backup%20new/aibeego/scripts/test-lab/ecommerce-compliance/release.cjs) chỉ cập nhật `marketingspa-web` (`aibeego-web:ecommerce-compliance-2026-local`, `BUILD_ID=lpb-225c728b-530e-4840-b992-4ba1614b3584`) và `aibeego-spa-home-local` (`aibeego-spa-home:local-v3`), kèm reload `marketingspa-nginx`.
   - Các container `marketingspa-api`, `marketingspa-worker`, `marketingspa-postgres`, `marketingspa-redis`, `.env` và dữ liệu DB hoàn toàn giữ nguyên (`noDatabaseRestore: true`).

---

## 2. Kết quả kiểm thử tại Test Lab (`http://127.0.0.1:4419`)

> Lưu ý tách riêng bằng chứng kết quả test (`status`) và kết quả xác nhận nền sau test (`cleanup`) theo quy ước dự án. Tất cả lượt chạy dùng dữ liệu cô lập/fixture trình duyệt, **0 lượt ghi vào DB website**.

### Các lượt chạy sau bản sửa code cuối cùng (Tất cả đều `PASS` & `cleanup: PASS`)

| Suite | Run ID | Thời gian chạy | Kết quả kiểm thử | Cleanup sau test | Nội dung đã kiểm chứng |
|---|---|---|---|---|---|
| `ecom-logic` | `bf0e8bbffa95` | ~9.5s | **PASS** (`4/4`) | **PASS** (`sourceUnchanged: true`, `runtimeUnchanged: true`) | `LEGAL_ENTITY` & `PUBLIC_CREDIT_PACKAGES` khớp dữ liệu gốc; `resolveEcommerceNotice()` chặn URL rỗng/`http://`/`javascript:`/cờ tắt và chỉ bật khi `true` + `https://`; catalog `BASIC/PRO/VIP` `1/6/12` tháng + `AI Credit`; đủ file route công khai & xóa route cũ sau `AuthGuard`. |
| `ecom-typecheck` | `3b2a5d9da07a` | ~1m38s | **PASS** (`2/2`) | **PASS** | Full `tsc --noEmit` trên toàn bộ `apps/web` (`ECOM-TYPE-01`); `eslint` (kèm Prettier) trên toàn bộ 29 file pháp lý/giá/auth/trang chủ/brand (`ECOM-LINT-01`). |
| `ecom-build` | `24d249306087` | ~8m31s | **PASS** (`2/2`) | **PASS** | Full production Docker build `aibeego-web:ecommerce-compliance-2026-local` (`ECOM-BUILD-01`) & `aibeego-spa-home:local-v3` (`ECOM-BUILD-02`). |
| `ecom-candidate` | `493202d1f6a5` | ~1m14s | **PASS** (`5/5`) | **PASS** | Chạy Chromium headless qua Playwright trên container production cô lập cho `ECOM-01..05`. |
| `ecom-local` | `47fc01985611` | ~1m10s | **PASS** (`5/5`) | **PASS** | Chạy Chromium headless trực tiếp trên `http://localhost:8080` sau khi deploy DEV: `ECOM-01..05` đều PASS, không `pageerror`, không lỗi HTTP `>= 400`, không `write` trái phép; đã kiểm tra trực quan `desktop.png` (1440px) và `mobile.png` (390px). |

### Các lượt chạy trung gian trước đó (ghi nhận minh bạch lỗi đã phát hiện & đã sửa)

- `1aa0a36e1f7f` (`ecom-logic`, FAILED, cleanup PASS): Phát hiện 1 regex trong adapter unit check cũ chưa khớp cấu trúc trước khi chuẩn hóa assertion.
- `86e2df2b76a1` (`ecom-logic`, PASS, cleanup PASS), `ddae95da47ef` (`ecom-typecheck`, PASS, cleanup PASS): Chạy đạt trước lần sửa link `/`.
- `b74119b3cc3d`, `8b54ac8785bd` (`ecom-build`, FAILED, cleanup PASS): Lỗi `copyTree` gặp Windows `tsconfig.base.json` (directory) và pnpm junction; đã sửa `copyTree()`.
- `ccbb95d742d9` (`ecom-build`, FAILED lúc đầu do một file API không liên quan `studio.optimize.ts` được lưu đồng thời trong lúc Docker build làm `sourceUnchanged: false`; đã phục hồi `cleanup: PASS` qua `recover.py` và chạy lại sạch ở `24d249306087`).
- `149153c8e49a`, `fc0c8252e633` (`ecom-candidate`, FAILED, cleanup PASS): Phát hiện `--network none` không bind port Docker + thiếu mock `/work-workspaces/inbox` và `/chatbot-cskh/inbox/unread-summary` trong fixture auth; đã sửa ở [ui-worker.cjs](file:///d:/Backup%20VPS/Backup%20new/aibeego/scripts/test-lab/ecommerce-compliance/ui-worker.cjs) và chạy lại đạt `a45380157d8a` và `493202d1f6a5`.
- `4b2448345b18` (`ecom-local`, FAILED, cleanup PASS): Phát hiện lỗi thực tế trên DEV khi các trang con của `marketingspa-web` prefetch `<Link href="/">` sang container `spa_home` gây 404 chunk JS + kết nối `/socket.io/` làm `networkidle` treo; đã sửa `<a href="/">` + abort `/socket.io/` trong test fixture và chạy lại đạt ở `47fc01985611`.

### Kiểm tra HTTP trực tiếp trên DEV (`http://127.0.0.1:8080`) sau deploy cuối

- Trả **HTTP `200`**: `/`, `/pricing`, `/terms`, `/privacy`, `/payment-policy`, `/service-delivery-policy`, `/refund-policy`, `/complaint-policy`, `/facebook-integration`, `/facebook/data-deletion`, `/login`, `/register`, `/sitemap.xml`, `/robots.txt`, `/api/v1/health`, `/api/v1/ready`, `/api/v1/billing/plans`.
- Trả **HTTP `308` Redirect** hợp lệ: `/terms-of-use` -> `/terms`, `/privacy-policy` -> `/privacy`, `/data-deletion` -> `/facebook/data-deletion`.

### Giới hạn phạm vi chưa chạy / chưa tự động hóa

- **Không đánh tráo số lượng case:** Bộ Test Lab TMĐT chỉ chạy 5 case nghiệp vụ E2E (`ECOM-01..05`) + kiểm tra logic/typecheck/build phục vụ hồ sơ TMĐT 2026; **chưa chạy** bộ Test Design tổng quát toàn hệ thống (`review-code/Test-Design/manifest.json`) hay các suite của module khác trên môi trường DEV sau deploy.
- **Chưa test giao dịch chuyển khoản thật (SePay webhook thật)** hoặc luồng OTP đăng ký email thật — phần đã đăng nhập trong `ECOM-03` dùng Playwright API fixture cô lập để đảm bảo zero ghi DB.
- **Chưa triển khai lên Production (`marketingautoaz.com`)**.

---

## 3. Các nội dung còn thiếu / cần chủ dự án xác nhận trước khi nộp hồ sơ & deploy Production

1. **Thông tin bổ sung trên Giấy chứng nhận đăng ký doanh nghiệp (hiện đang ẩn khi trống, không tự bịa):**
   - `NEXT_PUBLIC_COMPANY_REPRESENTATIVE_TITLE`: Chức danh chính xác của ông `LƯU XUÂN LƯỢNG` trên GCN ĐKDN (ví dụ: `Giám đốc`).
   - `NEXT_PUBLIC_COMPANY_LICENSE_ISSUED_DATE`: Ngày cấp GCN ĐKDN (lần đầu và/hoặc ngày thay đổi gần nhất).
   - `NEXT_PUBLIC_COMPANY_LICENSE_ISSUER`: Cơ quan cấp GCN ĐKDN (ví dụ: `Phòng Đăng ký kinh doanh - Sở Tài chính Thành phố Hồ Chí Minh` hoặc theo đúng dòng ghi trên GCN ĐKDN).

2. **Chế độ thuế GTGT của các gói phần mềm & AI Credit (`Điều 8 Nghị định 248/2026/NĐ-CP`):**
   - Hiện `NEXT_PUBLIC_PRICING_TAX_NOTE` đang để trống. Đề nghị xác nhận giá niêm yết (`399.000`, `800.000`, `1.799.000 VNĐ` và gói AI Credit `99.000`, `249.000`, `699.000 VNĐ`) là **đã gồm VAT**, **chưa gồm VAT**, hay **thuộc đối tượng phần mềm không chịu VAT** theo chế độ xuất hóa đơn thực tế của `CÔNG TY TNHH THẾ GIỚI DIGI`.

3. **Cấu hình tên miền Production (`marketingautoaz.com` vs `aibeego.com`):**
   - Đã kiểm tra thực tế tại `http://127.0.0.1:8080/sitemap.xml`: vì `.env` DEV chưa đặt `NEXT_PUBLIC_SITE_URL`, các URL trong `sitemap.xml` và metadata canonical đang mặc định trỏ `https://aibeego.com`.
   - Khi build/deploy lên VPS Production phục vụ hồ sơ `marketingautoaz.com`, **bắt buộc cấu hình**:
     - `NEXT_PUBLIC_SITE_URL=https://marketingautoaz.com`
     - `NEXT_PUBLIC_ECOMMERCE_DOMAIN=marketingautoaz.com`
     - `NEXT_PUBLIC_APP_URL=https://marketingautoaz.com` (và đối soát `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_WS_URL`).

4. **Kích hoạt xác nhận thông báo thương mại điện tử ở Footer (CHỈ BẬT SAU KHI ĐƯỢC DUYỆT HỒ SƠ):**
   - Hiện trạng trên DEV đang tắt (`NEXT_PUBLIC_ECOMMERCE_NOTICE_ENABLED=false`), biểu tượng không hiển thị ra giao diện.
   - Sau khi nộp Mẫu số 01 Phụ lục II Nghị định 248/2026/NĐ-CP và nhận xác nhận chính thức, bổ sung vào biến build/runtime Production:
     - `NEXT_PUBLIC_ECOMMERCE_NOTICE_ENABLED=true`
     - `NEXT_PUBLIC_ECOMMERCE_VERIFY_URL=https://...` *(URL tra cứu chính thức do cơ quan quản lý cấp)*
     - Tùy chọn điền kèm: `NEXT_PUBLIC_ECOMMERCE_NOTICE_CODE`, `NEXT_PUBLIC_ECOMMERCE_NOTICE_DATE`, `NEXT_PUBLIC_ECOMMERCE_NOTICE_AUTHORITY`, `NEXT_PUBLIC_ECOMMERCE_BADGE_IMAGE_URL`.

5. **Tài liệu hành chính & xác nhận luồng thực tế khi thẩm định:**
   - Bản sao/scan GCN ĐKDN `CÔNG TY TNHH THẾ GIỚI DIGI` (MST `0319164563`) để đối chiếu từng chữ với Footer & `/terms`.
   - Xác nhận giữ nguyên toàn bộ chính sách kinh doanh hiện hành đang công bố trên DEV (dùng thử `3 ngày`, kỳ `1/6/12 tháng`, hoàn tiền `5–7 ngày làm việc`, xóa dữ liệu tối đa `72 giờ làm việc`, không tự động trừ tiền định kỳ).
   - Chuẩn bị tài khoản demo/kiểm thử (nếu cán bộ thẩm định yêu cầu đăng nhập trải nghiệm luồng tạo đơn VietQR từ `/pricing` và tra cứu lịch sử đơn).
