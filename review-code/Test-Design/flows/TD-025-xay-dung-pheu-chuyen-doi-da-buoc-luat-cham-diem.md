# Test design FLOW-025: Xây dựng Phễu Chuyển đổi Đa bước & Luật Chấm điểm (Funnel Builder)

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-FUNNEL`, `FX-CREDIT`, `FX-PROVIDERS`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-025-001](../flows/TD-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md#tc-025-001) | P1 | Tạo và publish phễu | [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001) | Không ([]) |
| [TC-025-002](../flows/TD-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md#tc-025-002) | P0 | Nháp không hợp lệ | [TC-025-001](../flows/TD-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md#tc-025-001) | Không ([]) |
| [TC-025-003](../flows/TD-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md#tc-025-003) | P0 | Chấm điểm hành vi | [TC-025-001](../flows/TD-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md#tc-025-001) | Không ([]) |
| [TC-025-004](../flows/TD-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md#tc-025-004) | P1 | Consultant và chatbot binding | [TC-025-001](../flows/TD-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md#tc-025-001) | Không ([]) |
| [TC-025-005](../flows/TD-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md#tc-025-005) | P0 | Public và template/version | [TC-025-001](../flows/TD-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md#tc-025-001) | Không ([]) |
| [TC-025-101](../flows/TD-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md#tc-025-101) | P0 | Gói chuyên ngành spa-appointment-v1 ở trạng thái nháp và kiểm soát quyền | [TC-025-001](../flows/TD-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md#tc-025-001) | Không ([]) |
| [TC-025-900](../flows/TD-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md#tc-025-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-025-001](../flows/TD-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md#tc-025-001) | Không ([]) |

<a id="tc-025-001"></a>

## TC-025-001 — Tạo và publish phễu

- **Phụ thuộc nghiệp vụ**: [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: AI stub blueprint nhiều bước; quota đủ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP, FX-FUNNEL.
- **Isolation**: `runId/workerId/TC-025-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Generate/select/validate/prepare/publish
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Version live đúng; các bước/CTA chạy theo spec đã duyệt
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-025-002"></a>

## TC-025-002 — Nháp không hợp lệ

- **Phụ thuộc nghiệp vụ**: [TC-025-001](../flows/TD-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md#tc-025-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Blueprint thiếu bước/liên kết; JSON sai
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP, FX-FUNNEL.
- **Isolation**: `runId/workerId/TC-025-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Validate và publish
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Bị chặn; không tạo live snapshot dở
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-025-003"></a>

## TC-025-003 — Chấm điểm hành vi

- **Phụ thuộc nghiệp vụ**: [TC-025-001](../flows/TD-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md#tc-025-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Rules có trọng số và event xác định
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP, FX-FUNNEL.
- **Isolation**: `runId/workerId/TC-025-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gửi hành vi/lead với dữ kiện biết trước
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Điểm khớp phép tính độc lập; không tính trùng event theo contract
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-025-004"></a>

## TC-025-004 — Consultant và chatbot binding

- **Phụ thuộc nghiệp vụ**: [TC-025-001](../flows/TD-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md#tc-025-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Recommendation draft version xác định
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP, FX-FUNNEL.
- **Isolation**: `runId/workerId/TC-025-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Propose/apply; bind bot khác tenant
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Apply có chủ đích/version đúng; bot B không gắn vào A
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-025-005"></a>

## TC-025-005 — Public và template/version

- **Phụ thuộc nghiệp vụ**: [TC-025-001](../flows/TD-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md#tc-025-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Phễu live và nháp riêng; actor không quyền template
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP, FX-FUNNEL.
- **Isolation**: `runId/workerId/TC-025-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Mở runtime; submit CTA; sửa template
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Public không lộ nháp; quản trị bị chặn đúng quyền; version cũ có thể truy vết
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-025-101"></a>

## TC-025-101 — Gói chuyên ngành spa-appointment-v1 ở trạng thái nháp và kiểm soát quyền

- **Phụ thuộc nghiệp vụ**: [TC-025-001](../flows/TD-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md#tc-025-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Tenant mới, tenant đang chạy và tenant quá tải/kênh hết hạn; actor có/không settings.manage; org B
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP, FX-FUNNEL.
- **Isolation**: `runId/workerId/TC-025-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: ST (Chuyển trạng thái), SEC (Quyền, dữ liệu và đầu vào không tin cậy).
- **Nguồn đối chiếu**: [packages/shared/src/vertical-template-pack.ts](../../../packages/shared/src/vertical-template-pack.ts), [apps/api/src/organizations/vertical-template-pack.service.ts](../../../apps/api/src/organizations/vertical-template-pack.service.ts).
- **Mốc bổ sung**: 16/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Cài spa-appointment-v1, chạy lại cùng request và truy xuất AuditLog
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Tạo đủ 6 chặng ở DRAFT/isActive=false; chặn actor thiếu quyền và cross-tenant; idempotent không nhân đôi; tách mô phỏng khỏi kết quả kinh doanh thật
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-025-900"></a>

## TC-025-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-025-001](../flows/TD-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md#tc-025-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP, FX-FUNNEL.
- **Isolation**: `runId/workerId/TC-025-900/attempt`; không truyền artifact sang case khác.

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
| `OP-fde59f98a4e3` | `POST /api/v1/funnel-builder/generate-recommendations` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 80) |
| `OP-e70b501ff41a` | `GET /api/v1/funnel-builder/recommendations` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 89) |
| `OP-7517cc3c616c` | `GET /api/v1/funnel-builder/quota` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 95) |
| `OP-cacc805b54a7` | `GET /api/v1/funnel-builder/recommendations/:id` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 101) |
| `OP-75cced308cca` | `POST /api/v1/funnel-builder/recommendations/:id/select` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 107) |
| `OP-5295c5ef6e6d` | `POST /api/v1/funnel-builder/recommendations/:id/generate-complete` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 117) |
| `OP-fe726770f423` | `PATCH /api/v1/funnel-builder/recommendations/:id/complete-draft` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 123) |
| `OP-8507f1cefa1a` | `GET /api/v1/funnel-builder/recommendations/:id/preview-form` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 133) |
| `OP-08adb9058f0d` | `PATCH /api/v1/funnel-builder/recommendations/:id/inline-content` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 139) |
| `OP-02a2e42f3bb2` | `POST /api/v1/funnel-builder/recommendations/:id/publish-live-update` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 149) |
| `OP-2122aeb63279` | `GET /api/v1/funnel-builder/recommendations/:id/form` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 159) |
| `OP-92ddc533b072` | `POST /api/v1/funnel-builder/recommendations/:id/bind-chatbot` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 165) |
| `OP-136fb92f2a3c` | `GET /api/v1/funnel-builder/recommendations/:id/validate` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 175) |
| `OP-e69d39a12273` | `POST /api/v1/funnel-builder/validate` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 198) |
| `OP-bb7e651fbd1f` | `POST /api/v1/funnel-builder/recommendations/:id/consultant/propose` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 215) |
| `OP-3cfedb0331b8` | `POST /api/v1/funnel-builder/recommendations/:id/consultant/apply` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 225) |
| `OP-b57b75740e2e` | `POST /api/v1/funnel-builder/recommendations/:id/prepare-publish` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 235) |
| `OP-57041a72b409` | `POST /api/v1/funnel-builder/recommendations/:id/publish` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 241) |
| `OP-d6c3638aefa5` | `POST /api/v1/funnel-builder/recommendations/:id/pause` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 251) |
| `OP-b9070242d611` | `POST /api/v1/funnel-builder/recommendations/:id/archive` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 257) |
| `OP-91e6fae24f09` | `DELETE /api/v1/funnel-builder/recommendations/:id` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 263) |
| `OP-6b09ca0d5605` | `POST /api/v1/funnel-builder/recommendations/:id/clone` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 269) |
| `OP-14760fb7c5ca` | `GET /api/v1/funnel-builder/recommendations/:id/versions` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 275) |
| `OP-6d6b129b8175` | `GET /api/v1/funnel-builder/recommendations/:id/versions/:versionId/diff` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 281) |
| `OP-84ed4964ea87` | `POST /api/v1/funnel-builder/recommendations/:id/versions/:versionId/restore` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 291) |
| `OP-2a6861d294d9` | `GET /api/v1/funnel-builder/recommendations/:id/runtime` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 301) |
| `OP-f844adedf94d` | `GET /api/v1/funnel-builder/recommendations/:id/scoring` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 311) |
| `OP-12eeccf49d97` | `POST /api/v1/funnel-builder/recommendations/:id/scoring/propose` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 317) |
| `OP-9949c7575ca2` | `POST /api/v1/funnel-builder/recommendations/:id/scoring/apply-proposal` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 323) |
| `OP-8f31936d7e48` | `PATCH /api/v1/funnel-builder/recommendations/:id/scoring` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 329) |
| `OP-4d6c83b2e7ad` | `GET /api/v1/funnel-builder/templates` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 341) |
| `OP-9c2c8bab8056` | `POST /api/v1/funnel-builder/templates/sync` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 347) |
| `OP-d095b9a27bc8` | `GET /api/v1/funnel-builder/templates/:idOrSlug` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 353) |
| `OP-e3fc3f41a8f9` | `POST /api/v1/funnel-builder/templates/:idOrSlug/clone` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 359) |
| `OP-10be5bdc3654` | `PATCH /api/v1/funnel-builder/templates/:id` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 369) |
| `OP-457a6635e556` | `POST /api/v1/funnel-builder/templates/:idOrSlug/apply` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 379) |
| `OP-d22bb05af38e` | `PATCH /api/v1/funnel-builder/templates/:id/discard` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 389) |
| `OP-e9d7ac51252b` | `GET /api/v1/funnel-builder/blueprints` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 397) |
| `OP-9cbba85162a4` | `GET /api/v1/funnel-builder/blueprints/:id` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 403) |
| `OP-df5ac2cbd48d` | `POST /api/v1/funnel-builder/generate` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 409) |
| `OP-522404df50b6` | `POST /api/v1/funnel-builder/apply` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 415) |
| `OP-4ecff77dc72b` | `GET /api/v1/funnel-builder/recommendations/:id/journey` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 421) |
| `OP-f50639def8f2` | `PATCH /api/v1/funnel-builder/blueprints/:id/discard` | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../../apps/api/src/funnel-builder/funnel-builder.controller.ts) (dòng 431) |
| `OP-6b2846e23c97` | `GET /api/v1/funnel-builder/public/:id/form` | [apps/api/src/funnel-builder/funnel-public.controller.ts](../../../apps/api/src/funnel-builder/funnel-public.controller.ts) (dòng 19) |
| `OP-befefde38e20` | `POST /api/v1/funnel-builder/public/:id/lead` | [apps/api/src/funnel-builder/funnel-public.controller.ts](../../../apps/api/src/funnel-builder/funnel-public.controller.ts) (dòng 24) |
| `OP-553595b59ac0` | `POST /api/v1/funnel-builder/public/:id/cta` | [apps/api/src/funnel-builder/funnel-public.controller.ts](../../../apps/api/src/funnel-builder/funnel-public.controller.ts) (dòng 29) |
| `OP-c1c9b203dc96` | `GET /api/v1/organizations/vertical-templates` | [apps/api/src/organizations/organizations.controller.ts](../../../apps/api/src/organizations/organizations.controller.ts) (dòng 31) |
| `OP-200aa3ecc6a1` | `POST /api/v1/organizations/vertical-templates/apply` | [apps/api/src/organizations/organizations.controller.ts](../../../apps/api/src/organizations/organizations.controller.ts) (dòng 36) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
