# Test design FLOW-062: Quản trị Siêu cấp Toàn sàn (`Platform Admin`): Tenant, Billing, Credit Costs & Jobs

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-BILLING`, `FX-CREDIT`, `FX-OUTBOX`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-062-001](../flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md#tc-062-001) | P0 | Super Admin quản trị tenant | [TC-004-001](../flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md#tc-004-001) | Không ([]) |
| [TC-062-002](../flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md#tc-062-002) | P0 | Owner thường/WORK_ONLY giả admin | [TC-062-001](../flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md#tc-062-001) | Không ([]) |
| [TC-062-003](../flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md#tc-062-003) | P0 | Gift/extend/upgrade idempotency | [TC-062-001](../flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md#tc-062-001) | Không ([]) |
| [TC-062-004](../flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md#tc-062-004) | P1 | Retry job và trạng thái | [TC-062-001](../flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md#tc-062-001) | Không ([]) |
| [TC-062-005](../flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md#tc-062-005) | P0 | Billing/credit costs nhạy cảm | [TC-062-001](../flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md#tc-062-001) | Không ([]) |
| [TC-062-101](../flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md#tc-062-101) | P0 | Quà tặng Admin năm loại preview/confirm idempotent và giới hạn tháng | [TC-062-001](../flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md#tc-062-001) | Không ([]) |
| [TC-062-102](../flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md#tc-062-102) | P0 | Cộng và thu hồi AI_CREDIT quà tặng không đụng credit khách đã mua | [TC-062-001](../flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md#tc-062-001) | Không ([]) |
| [TC-062-900](../flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md#tc-062-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-062-001](../flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md#tc-062-001) | Không ([]) |

<a id="tc-062-001"></a>

## TC-062-001 — Super Admin quản trị tenant

- **Phụ thuộc nghiệp vụ**: [TC-004-001](../flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md#tc-004-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: FULL SUPER_ADMIN; tenant test riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-062-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Overview; khóa/mở org/user; đọc audit
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Đúng đối tượng; phiên/quyền theo trạng thái; audit đầy đủ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-062-002"></a>

## TC-062-002 — Owner thường/WORK_ONLY giả admin

- **Phụ thuộc nghiệp vụ**: [TC-062-001](../flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md#tc-062-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Role OWNER hoặc accountScope WORK_ONLY
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-062-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gọi mọi nhóm admin nhạy cảm
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không có quyền toàn sàn; không dựa nhãn role do client gửi
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-062-003"></a>

## TC-062-003 — Gift/extend/upgrade idempotency

- **Phụ thuộc nghiệp vụ**: [TC-062-001](../flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md#tc-062-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Subscription hiện hành; reason/reference riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-062-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gift-time/extend/upgrade; replay theo contract
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Ngày/gói đúng policy; không cấp trùng/commission ngoài cấu hình
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-062-004"></a>

## TC-062-004 — Retry job và trạng thái

- **Phụ thuộc nghiệp vụ**: [TC-062-001](../flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md#tc-062-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Job failed test; job đang chạy; job type sai
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-062-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Retry từng trường hợp
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chỉ loại/trạng thái hỗ trợ; không thực thi job tùy ý; log actor
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-062-005"></a>

## TC-062-005 — Billing/credit costs nhạy cảm

- **Phụ thuộc nghiệp vụ**: [TC-062-001](../flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md#tc-062-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Pricing test DB độc quyền; admin/staff
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-062-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Sửa cost/trial settings; tra user detail
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Validation/quyền đúng; không lộ secrets/PII không cần thiết; không sửa catalog dùng chung
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-062-101"></a>

## TC-062-101 — Quà tặng Admin năm loại preview/confirm idempotent và giới hạn tháng

- **Phụ thuộc nghiệp vụ**: [TC-062-001](../flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md#tc-062-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Super Admin, staff không quyền và org nhận quà PRO/VIP/QUOTA/EXTEND_DAYS ở mốc sát hạn mức tháng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-062-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: DT (Bảng quyết định), CONC (Tranh chấp đồng thời).
- **Nguồn đối chiếu**: [packages/shared/src/admin-gifts.ts](../../../packages/shared/src/admin-gifts.ts), [packages/database/src/gift-credit.ts](../../../packages/database/src/gift-credit.ts), [packages/database/src/gift-entitlements.ts](../../../packages/database/src/gift-entitlements.ts), [apps/api/src/platform-admin/admin-gifts.service.ts](../../../apps/api/src/platform-admin/admin-gifts.service.ts), [apps/api/src/platform-admin/admin-gifts.controller.ts](../../../apps/api/src/platform-admin/admin-gifts.controller.ts).
- **Mốc bổ sung**: 16/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Preview, confirm hai lần cùng idempotencyKey và vượt cap tháng
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Chỉ Super Admin được cấp; không hạ gói trả phí đang dùng; idempotent theo key và chặn vượt cap tháng; UI popup đóng đúng nút X
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-062-102"></a>

## TC-062-102 — Cộng và thu hồi AI_CREDIT quà tặng không đụng credit khách đã mua

- **Phụ thuộc nghiệp vụ**: [TC-062-001](../flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md#tc-062-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Ví có cả credit mua trước đó và phần AI_CREDIT quà tặng theo tháng/chu kỳ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-062-102/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: ST (Chuyển trạng thái), RECON (Đối soát số liệu bằng oracle độc lập).
- **Nguồn đối chiếu**: [packages/shared/src/admin-gifts.ts](../../../packages/shared/src/admin-gifts.ts), [packages/database/src/gift-credit.ts](../../../packages/database/src/gift-credit.ts), [packages/database/src/gift-entitlements.ts](../../../packages/database/src/gift-entitlements.ts), [apps/api/src/platform-admin/admin-gifts.service.ts](../../../apps/api/src/platform-admin/admin-gifts.service.ts), [apps/api/src/platform-admin/admin-gifts.controller.ts](../../../apps/api/src/platform-admin/admin-gifts.controller.ts).
- **Mốc bổ sung**: 16/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Cấp credit quà, cho qua biên hết hạn kỳ rồi revoke qua API
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Hết hạn hoặc thu hồi chỉ trừ phần credit quà còn lại theo ledger; phần purchasedCredit giữ nguyên vẹn; audit lưu đầy đủ lý do rollback
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-062-900"></a>

## TC-062-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-062-001](../flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md#tc-062-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-062-900/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Với từng dataset, đọc handler/controller và khóa oracle cụ thể: status, DTO, state transition, quyền, response và side effect; không chấp nhận tập 2xx/4xx tùy ý.
2. Dựng fixture riêng ở đúng prestate. Gửi đúng method/path với actor/body/query/headers phù hợp; callback dùng chữ ký/secret test, không ép JWT cho API public.
3. Chạy biến thể hợp lệ và input bất hợp lệ theo DTO, thiếu/sai danh tính hoặc chữ ký tại nơi áp dụng; tham chiếu case nghiệp vụ trong file này cho nhánh sâu.
4. Đối chiếu schema/status/quyền và dữ liệu lưu/ledger/job/file/redirect/stream tương ứng; GET có lazy refresh phải kiểm tra side effect được tài liệu hóa.

**Expected / oracle**:

- Response, status và thay đổi trạng thái khớp contract được khóa từ source cho đúng operation; không coi request không crash là PASS.
- Tham số ID/query/body không đọc/ghi chéo tenant; public/callback không lộ secret và không dùng quyền client tự khai.
- Input bị từ chối không tạo side effect nghiệp vụ trái thiết kế; mỗi biến thể có namespace riêng và cleanup riêng.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

**Dataset operation**: mỗi hàng và mỗi biến thể là một invocation độc lập (`caseId/operationId/variant/attempt`). Adapter endpoint-specific phải khóa payload và oracle cụ thể từ source trước khi đánh dấu case đã tự động hóa. Các hàng dưới là thiết kế tham số hóa, không phải bằng chứng đã chạy hết endpoint.

| Dataset | Method / URL | Oracle/source |
| --- | --- | --- |
| `OP-b158f9e3971a` | `GET /api/v1/admin/billing/orders` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 142) |
| `OP-8c39f9862e83` | `GET /api/v1/admin/billing/transactions` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 148) |
| `OP-c571b1ced547` | `POST /api/v1/admin/billing/transactions/:id/reprocess` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 154) |
| `OP-5456deddd7ab` | `GET /api/v1/admin/billing/subscriptions` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 165) |
| `OP-b934dd6d960a` | `POST /api/v1/admin/billing/orders/review` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 179) |
| `OP-532fb25cbf61` | `GET /api/v1/admin/billing/trial-settings` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 195) |
| `OP-6e5e3859862e` | `POST /api/v1/admin/billing/trial-settings` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 201) |
| `OP-08c7f6884378` | `GET /api/v1/admin/organizations/:organizationId/gifts` | [apps/api/src/platform-admin/admin-gifts.controller.ts](../../../apps/api/src/platform-admin/admin-gifts.controller.ts) (dòng 12) |
| `OP-bef1720e5115` | `POST /api/v1/admin/organizations/:organizationId/gifts/preview` | [apps/api/src/platform-admin/admin-gifts.controller.ts](../../../apps/api/src/platform-admin/admin-gifts.controller.ts) (dòng 15) |
| `OP-37efa2c0a1cc` | `POST /api/v1/admin/organizations/:organizationId/gifts/confirm` | [apps/api/src/platform-admin/admin-gifts.controller.ts](../../../apps/api/src/platform-admin/admin-gifts.controller.ts) (dòng 24) |
| `OP-19a43a143d88` | `POST /api/v1/admin/organizations/:organizationId/gifts/:giftId/revoke` | [apps/api/src/platform-admin/admin-gifts.controller.ts](../../../apps/api/src/platform-admin/admin-gifts.controller.ts) (dòng 33) |
| `OP-8eb8c95e4bc2` | `GET /api/v1/admin/credit-costs` | [apps/api/src/platform-admin/credit-costs-admin.controller.ts](../../../apps/api/src/platform-admin/credit-costs-admin.controller.ts) (dòng 15) |
| `OP-940bb334effe` | `PATCH /api/v1/admin/credit-costs/:featureCode` | [apps/api/src/platform-admin/credit-costs-admin.controller.ts](../../../apps/api/src/platform-admin/credit-costs-admin.controller.ts) (dòng 20) |
| `OP-7da3a8b4dcf8` | `GET /api/v1/admin/overview` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../../apps/api/src/platform-admin/platform-admin.controller.ts) (dòng 39) |
| `OP-af1a21fc9938` | `GET /api/v1/admin/organizations` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../../apps/api/src/platform-admin/platform-admin.controller.ts) (dòng 44) |
| `OP-0e69822bbac9` | `GET /api/v1/admin/organizations/:id` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../../apps/api/src/platform-admin/platform-admin.controller.ts) (dòng 49) |
| `OP-33317beec8aa` | `PATCH /api/v1/admin/organizations/:id/status` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../../apps/api/src/platform-admin/platform-admin.controller.ts) (dòng 54) |
| `OP-b066e663c30a` | `GET /api/v1/admin/users` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../../apps/api/src/platform-admin/platform-admin.controller.ts) (dòng 64) |
| `OP-18e9f6a53256` | `GET /api/v1/admin/users/:id` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../../apps/api/src/platform-admin/platform-admin.controller.ts) (dòng 69) |
| `OP-b9554f3b0d42` | `PATCH /api/v1/admin/users/:id/status` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../../apps/api/src/platform-admin/platform-admin.controller.ts) (dòng 74) |
| `OP-e21073e775cb` | `POST /api/v1/admin/users/:id/force-logout` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../../apps/api/src/platform-admin/platform-admin.controller.ts) (dòng 84) |
| `OP-d5750292cd31` | `POST /api/v1/admin/users/:id/soft-delete` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../../apps/api/src/platform-admin/platform-admin.controller.ts) (dòng 95) |
| `OP-e8b5eb298451` | `POST /api/v1/admin/users/:id/gift-time` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../../apps/api/src/platform-admin/platform-admin.controller.ts) (dòng 107) |
| `OP-c69549789bea` | `GET /api/v1/admin/subscriptions` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../../apps/api/src/platform-admin/platform-admin.controller.ts) (dòng 118) |
| `OP-1dc6840928d4` | `GET /api/v1/admin/subscriptions/:id` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../../apps/api/src/platform-admin/platform-admin.controller.ts) (dòng 123) |
| `OP-a541a720dae3` | `POST /api/v1/admin/subscriptions/:id/extend` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../../apps/api/src/platform-admin/platform-admin.controller.ts) (dòng 128) |
| `OP-22bb0df8b21a` | `POST /api/v1/admin/subscriptions/:id/upgrade-12m` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../../apps/api/src/platform-admin/platform-admin.controller.ts) (dòng 138) |
| `OP-a1410658e467` | `GET /api/v1/admin/usage` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../../apps/api/src/platform-admin/platform-admin.controller.ts) (dòng 148) |
| `OP-8e58d974875d` | `GET /api/v1/admin/integrations/health` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../../apps/api/src/platform-admin/platform-admin.controller.ts) (dòng 153) |
| `OP-9ee7490cadd5` | `GET /api/v1/admin/jobs/failed` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../../apps/api/src/platform-admin/platform-admin.controller.ts) (dòng 158) |
| `OP-80b34e262f07` | `POST /api/v1/admin/jobs/:type/:id/retry` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../../apps/api/src/platform-admin/platform-admin.controller.ts) (dòng 163) |
| `OP-3b0f59ccf437` | `GET /api/v1/admin/audit-logs` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../../apps/api/src/platform-admin/platform-admin.controller.ts) (dòng 174) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
