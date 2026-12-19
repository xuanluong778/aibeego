# Báo cáo Prompt 13.3 — Kiểm chứng khả năng triển khai lặp lại cho 3 gói SME đa ngành (`2026.12.16-v2-sme`)

- **Ngày cập nhật:** 2026-12-17
- **Catalog hiện hành:** `VERTICAL_TEMPLATE_CATALOG_VERSION = '2026.12.16-v2-sme'` ([vertical-template-pack.ts](../../../packages/shared/src/vertical-template-pack.ts))
- **3 gói quy trình công khai cho doanh nghiệp vừa và nhỏ (SME):**
  1. `sme-general-marketing-v1@1.0.0` *(mặc định)* — **Gói Marketing Automation SME (Đa ngành)** (`SME_GENERAL`)
  2. `service-appointment-v1@1.0.0` — **Gói quy trình Dịch vụ đặt lịch (Phòng khám, Nha khoa, Tư vấn, Salon, Bảo dưỡng...)** (`SERVICE_APPOINTMENT`)
  3. `retail-ecommerce-v1@1.0.0` — **Gói quy trình Bán lẻ, Cửa hàng & Thương mại điện tử** (`RETAIL_ECOMMERCE`)
  - *(Giữ `spa-appointment-v1@1.0.0` làm alias tương thích ngược cho `AuditLog` / dữ liệu cũ, không còn là định vị mặc định trên catalog công khai.)*

---

## 1. Bằng chứng kiểm thử cô lập sau tái định vị 3 gói SME

| Nguồn kiểm chứng (PG16/Redis7 tmpfs cô lập) | Mã lượt chạy | Phạm vi đã chạy | Kết quả & Dọn dữ liệu |
| --- | --- | --- | --- |
| **Test Lab `vertical-prompt13`** ([prompt13-cases.cjs](../../../scripts/test-lab/vertical/prompt13-cases.cjs)) | `a506f0d9591b` *(lượt nền trước đó: `cc38c1aaa44e`)* | 10 case (`VT-P13-01`..`VT-P13-10`) kiểm chứng tương thích ngược `spa-appointment-v1@1.0.0`, 6 chặng, phân quyền `settings.manage`, idempotency, quá tải lịch/kênh `EXPIRED`/`CreditWallet = 0` | **10/10 PASS**, **`cleanup: PASS`** |
| **Kiểm chứng 3 gói SME đa ngành** ([verify-sme-positioning.cjs](file:///C:/Users/xuan%20Luong/.gemini/antigravity/brain/a2e5ef9c-ffd0-4836-9701-37cbc2265606/scratch/verify-sme-positioning.cjs)) | `c00c2f97284f` | `listPacksForOrganization` trả đúng 3 gói SME; mặc định `applyPackAsDraft()` chọn `sme-general-marketing-v1`; thử cả 3 gói trên 3 profile SME khác ngành (`SalesProduct`, `Service`, tenant trống), fallback funnel/blueprint, prompt Chatbot AI theo ngành thật | **PASS**, **`cleanup-resource: PASS`** (`containers: 0`, `networks: 0`, `websiteWrites: false`) |
| **Hồi quy Test Lab liên quan sau cập nhật SME** | `84a02ad7c016` (`onboarding-prompt12`), `df33d9bbcbf8` (`autopilot-prompt8`) | `OB-P12-01`..`OB-P12-12` (readiness/onboarding), `AP-P8-01`..`AP-P8-14` (Autopilot approval/execution) | **12/12 PASS** & **14/14 PASS**, **`cleanup: PASS`** |

> Ghi chú minh bạch: Adapter `vertical-prompt13` trong Test Lab (`catalog.cjs`) hiện vẫn giữ 10 case gốc để bảo toàn tương thích bộ đếm `suite.count = 10` cho hàng đợi `aa7ecfd08d5a` đang chạy trên Test Lab server; phần kiểm chứng riêng cho 3 gói SME mới được chạy qua `verify-sme-positioning.cjs` (`c00c2f97284f`) sử dụng cùng sandbox PG16/Redis7 tmpfs.

---

## 2. Kết quả triển khai lặp lại trên các cấu hình tenant SME khác nhau

### A. 3 profile SME đa ngành (`c00c2f97284f`)

| Profile doanh nghiệp thử nghiệm | Gói áp dụng | Thời gian thiết lập đo được | Nguồn danh mục & hành vi bản nháp | Phần phải chỉnh riêng theo từng doanh nghiệp |
| --- | --- | --- | --- | --- |
| **Kho Gia Dụng An Phát** (`Retail_SalesProduct`, có `SalesProduct` `'Bình giữ nhiệt Bí Mật 99'`) | `retail-ecommerce-v1@1.0.0` | `152 ms` | Đọc `SalesProduct` (`Cửa hàng Gia dụng Minh Khôi` trước đó cũng xác nhận `inventory.status = SUFFICIENT`, `requiresPriceConfirmation = false`); tạo `4` flow tắt, `draftOnly: true`, ghi `AuditLog` `retail-ecommerce-v1@1.0.0` | Rà soát tồn kho/ưu đãi theo SKU trên `MessageTemplate`, gắn kênh gửi thật (`Zalo OA`/`Messenger`/`Email`), duyệt & bật từng flow thủ công |
| **Nha khoa Tâm Đức** (`Service_Appointment`, có `Service` `'Bọc răng sứ Zirconia'`) | `service-appointment-v1@1.0.0` | `137 ms` | Đọc `Service` của Nha khoa; chatbot AI prompt nhận đúng ngành `'Nha khoa thẩm mỹ'` (không ép digital marketing hay rò rỉ spa); tạo `4` flow tắt, `draftOnly: true`, ghi `AuditLog` `service-appointment-v1@1.0.0` | Nhập thêm bác sĩ/nhân sự, lịch hẹn/slot theo chi nhánh, xác nhận bảng giá & thông tin pháp lý y tế trước khi duyệt outbound |
| **Công ty Phần mềm Việt** (`New_Empty_SME_General`, `0` dịch vụ, `0` sản phẩm) | `sme-general-marketing-v1@1.0.0` *(mặc định khi bỏ trống `packId`)* | `165 ms` | `requiresPriceConfirmation: true`; tạo đủ `1` Bot `DRAFT`, `1` KB nháp, `4` Template `DRAFT`, `4` Flow tắt (`flowsCreated: 4`), ghi `AuditLog` `sme-general-marketing-v1@1.0.0` | Bắt buộc nhập tối thiểu `1` `Service` hoặc `1` `SalesProduct` + đơn giá, nhân sự phụ trách, nạp KB tài liệu công ty, kết nối kênh thật `ACTIVE` & `Guardrail` |

### B. 3 profile tương thích ngược đặt lịch (`cc38c1aaa44e` / `a506f0d9591b`, `spa-appointment-v1@1.0.0`)

| Profile kiểm thử (`VT-P13-03` .. `VT-P13-05`) | Cấu hình đầu vào | Trạng thái năng lực & kiểm soát |
| --- | --- | --- |
| **Tenant A (`VT-P13-03`)** — Cơ sở mới tinh | 0 dịch vụ, 0 nhân sự, 0 chi nhánh, 0 kênh thật | `capacityStatus: NO_DATA`; `requiresPriceConfirmation: true`; `readyToRunBeforeCustomization: false`; toàn bộ giữ nháp |
| **Tenant B (`VT-P13-04`)** — Đa chi nhánh đủ dữ liệu | 2 chi nhánh, 3 dịch vụ, 2 nhân sự, 1 lịch hẹn, Zalo OA `ACTIVE`, KB RAG, Guardrail | `capacityStatus: AVAILABLE`; `requiresPriceConfirmation: false`; `readyToRun: true`; tất cả Template `DRAFT` & Flow `isActive: false` |
| **Tenant C (`VT-P13-05`)** — Quá tải + kênh hết hạn + hết credit | 40 lịch hẹn / 42 slot 7 ngày, Zalo OA `EXPIRED`, `CreditWallet = 0` | `capacityStatus: CONFLICT_OR_FULL`; `readiness` chặn kênh hết hạn (`EXPIRED` không được tính `ACTIVE`) và cảnh báo `AI Credit = 0` |

---

## 3. Đánh giá lặp lại, cô lập dữ liệu chéo & khả năng đối soát

1. **Tốc độ & cấu trúc đồng nhất:** Thời gian seed + áp dụng gói qua `VerticalTemplatePackService.applyPackAsDraft` dao động **`137–165 ms`** trên 3 profile SME (`c00c2f97284f`) và **`~200 ms`** trên 3 profile đặt lịch (`cc38c1aaa44e`); mọi cấu hình đều tạo đủ `4` `AutomationFlow` tắt (`isActive: false`) + `4` `MessageTemplate` `DRAFT`.
2. **Cô lập dữ liệu giữa các tenant:**
   - Giữa `Kho Gia Dụng An Phát` (`Bình giữ nhiệt Bí Mật 99`) và `Nha khoa Tâm Đức` (`Bọc răng sứ Zirconia`) xác nhận **`0` rò rỉ dữ liệu chéo** (`crossTenantLeak: false`).
   - Giữa `VT-P13-06` (dịch vụ/địa chỉ/khách riêng) và tenant mới tiếp tục PASS (`crossTenantDataCopied: false`).
3. **Đối soát AuditLog → Flow/Template:** Mỗi lượt áp dụng ghi `AuditLog` (`action = 'VERTICAL_TEMPLATE_APPLIED_DRAFT'`) gắn đúng phiên bản gói (`sme-general-marketing-v1@1.0.0`, `service-appointment-v1@1.0.0`, `retail-ecommerce-v1@1.0.0`, hoặc alias `spa-appointment-v1@1.0.0`).
4. **Sửa lỗi đã thực hiện trong chuỗi kiểm chứng:**
   - [workspace-readiness.service.ts](../../../apps/api/src/organizations/workspace-readiness.service.ts) & [approval-package-readiness.util.ts](../../../apps/api/src/marketing-autopilot/orchestrator/approval-package-readiness.util.ts): Chỉ tính kênh `status: 'ACTIVE'` (loại `EXPIRED` / `REAUTH_REQUIRED` / `PAUSED`).
   - [vertical-template-pack.service.ts](../../../apps/api/src/organizations/vertical-template-pack.service.ts): Hỗ trợ nạp đồng thời `Service` và `SalesProduct`, trả đủ 3 gói SME trong `PUBLIC_VERTICAL_TEMPLATE_PACKS`, mặc định `sme-general-marketing-v1`.
   - [chatbot-ai.util.ts](../../../apps/api/src/chatbot-cskh/utils/chatbot-ai.util.ts) & [industry-context.util.ts](../../../apps/api/src/content-marketing/industry-context.util.ts): Không ép ngữ cảnh agency/spa khi tenant thuộc ngành khác.

---

## 4. Tách kết quả mô phỏng / kiểm thử khỏi hiệu quả kinh doanh thật

- Toàn bộ kết quả trong `a506f0d9591b`, `cc38c1aaa44e` và `c00c2f97284f` là **kiểm thử kỹ thuật trong sandbox PG16/Redis7**, **KHÔNG phải số liệu kinh doanh thật**:
  - `totalOutbound = 0` (`c00c2f97284f`), `outboundSentCount = 0`, `realBusinessRevenueCount = 0`, `liveOutboundActivated = false`, `businessOutcomeMeasured = false`.
  - Tỷ lệ chuyển đổi lead → đơn/lịch hẹn, doanh thu tăng thêm hoặc retention đa ngành **chưa được đo trên khách hàng thật**.

---

## 5. Trạng thái runtime local & Điều kiện còn thiếu trước pilot thực tế

### Trạng thái build & giao diện local (`http://localhost:8080`)
- Đã rebuild và khởi động lại `marketingspa-api`, `marketingspa-web` và restart `marketingspa-nginx` (`docker compose -f docker-compose.yml -f docker-compose.local.yml`).
- Build/Typecheck/Lint sau lần sửa code cuối đạt: `SHARED=OK`, `WEB_TSC=OK`, `WEB_LINT=OK`, `API_TSC=OK` *(trừ lỗi có sẵn `image-processing.service.ts(2,38)` thiếu `sharp`)*, `GUARD=0`.
- **Phần chưa xác minh trực quan:** Tác nhân kiểm thử Chrome DevTools (`http://localhost:8080`) báo **BLOCKED** vì Chrome trên máy chưa bật Remote Debugging (`DevToolsActivePort` không tồn tại tại `C:\Users\xuan Luong\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`). Cần kiểm tra thủ công hoặc qua Chrome đã bật remote debugging các màn `/`, `/login`, `/register`, `/settings?tab=account` (thẻ 3 gói SME) và `/chatbot-cskh`.

### 5 điều kiện còn thiếu trước khi pilot thương mại đa ngành
1. **Kiểm tra giao diện trực tiếp trên trình duyệt thật:** Xác nhận hiển thị đủ 3 thẻ gói SME tại `/settings?tab=account`, flow tạo/chỉnh bot tại `/chatbot-cskh`, và luồng `/login` / `/register` trên `http://localhost:8080`.
2. **Chuẩn hóa phân loại ngành trên `Organization` & dữ liệu billing:** Bổ sung trường ngành chuẩn hóa (dịch vụ đặt lịch vs bán lẻ/TMĐT vs đa ngành), tách các org/đơn test nội bộ khỏi báo cáo doanh thu thật và đồng bộ xử lý các subscription `ACTIVE` quá hạn.
3. **Điều kiện sẵn sàng tối thiểu của từng doanh nghiệp SME pilot:** Tự nhập ít nhất `1` `Service` hoặc `1` `SalesProduct` + đơn giá, `1` nhân sự, `1` kênh thật `ACTIVE` (`Fanpage` / `Zalo OA` / `Email`), tài liệu KB thật, danh bạ `OPTED_IN` và `Guardrail`.
4. **Quy trình duyệt thủ công trước khi bật outbound:** Chủ doanh nghiệp pilot rà soát câu chữ trên 4 `MessageTemplate` `DRAFT` rồi mới duyệt `APPROVED` và bật từng `AutomationFlow` theo hạn mức gửi (`maxSendsPerDay`, `quietHours`).
5. **Khung theo dõi pilot 2–4 tuần theo từng gói SME:** So sánh riêng theo `sme-general-marketing-v1`, `service-appointment-v1` và `retail-ecommerce-v1` trên 3 chỉ số thật: thời gian tới đơn/lịch hẹn đầu tiên, tỷ lệ **Trial → Paid**, và tỷ lệ opt-out / lỗi gửi tin thật.

---

## 6. Bằng chứng Cleanup

- **Test Lab `vertical-prompt13` (`a506f0d9591b`):** `VT-P13-01` .. `VT-P13-10` **PASS**, `cleanup: PASS`.
- **Kiểm chứng 3 gói SME (`c00c2f97284f`):** `status: PASS`, `cleanup-resource` (`2026-12-16T17:58:04.778Z`): **`PASS`** (`expected: { containers: 0, networks: 0, websiteWrites: false }`, `actual: { containers: 0, networks: 0, websiteWrites: false, errors: [] }`).
