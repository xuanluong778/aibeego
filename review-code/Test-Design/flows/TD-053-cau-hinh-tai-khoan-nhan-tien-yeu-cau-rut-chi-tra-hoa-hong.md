# Test design FLOW-053: Cấu hình Tài khoản Nhận tiền, Yêu cầu Rút & Chi trả Hoa hồng

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-AFFILIATE`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-053-001](../flows/TD-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md#tc-053-001) | P0 | Payout từ số dư khả dụng | [TC-052-001](../flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md#tc-052-001) | Không ([]) |
| [TC-053-002](../flows/TD-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md#tc-053-002) | P0 | Vượt số dư/dưới tối thiểu | [TC-053-001](../flows/TD-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md#tc-053-001) | Không ([]) |
| [TC-053-003](../flows/TD-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md#tc-053-003) | P0 | Hai payout đồng thời | [TC-053-001](../flows/TD-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md#tc-053-001) | Không ([]) |
| [TC-053-004](../flows/TD-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md#tc-053-004) | P0 | Reject và mark-paid lặp | [TC-053-001](../flows/TD-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md#tc-053-001) | Không ([]) |
| [TC-053-005](../flows/TD-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md#tc-053-005) | P0 | Quyền/PII ngân hàng | [TC-053-001](../flows/TD-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md#tc-053-001) | Không ([]) |
| [TC-053-900](../flows/TD-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md#tc-053-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-053-001](../flows/TD-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md#tc-053-001) | Không ([]) |

<a id="tc-053-001"></a>

## TC-053-001 — Payout từ số dư khả dụng

- **Phụ thuộc nghiệp vụ**: [TC-052-001](../flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md#tc-052-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Available đủ mức tối thiểu; method ngân hàng test
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-AFFILIATE.
- **Isolation**: `runId/workerId/TC-053-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tạo request; admin approve; mark-paid
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Số dư/trạng thái đúng; có reference/audit; không tự suy tạo Expense
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-053-002"></a>

## TC-053-002 — Vượt số dư/dưới tối thiểu

- **Phụ thuộc nghiệp vụ**: [TC-053-001](../flows/TD-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md#tc-053-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Available có số tiền xác định
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-AFFILIATE.
- **Isolation**: `runId/workerId/TC-053-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Request các amount không hợp lệ
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không giữ tiền/commission sai; reason rõ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-053-003"></a>

## TC-053-003 — Hai payout đồng thời

- **Phụ thuộc nghiệp vụ**: [TC-053-001](../flows/TD-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md#tc-053-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Available chỉ đủ một request
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-AFFILIATE.
- **Isolation**: `runId/workerId/TC-053-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gửi hai request bằng cùng user
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không chi vượt số dư; một số tiền không dùng cho hai request
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-053-004"></a>

## TC-053-004 — Reject và mark-paid lặp

- **Phụ thuộc nghiệp vụ**: [TC-053-001](../flows/TD-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md#tc-053-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Request pending/paid/rejected riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-AFFILIATE.
- **Isolation**: `runId/workerId/TC-053-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Reject; approve/mark-paid lại
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- State guard đúng; release reservation theo policy; không chi hai lần
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-053-005"></a>

## TC-053-005 — Quyền/PII ngân hàng

- **Phụ thuộc nghiệp vụ**: [TC-053-001](../flows/TD-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md#tc-053-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: User B payout method; staff không admin
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-AFFILIATE.
- **Isolation**: `runId/workerId/TC-053-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Đọc/sửa/approve ID B
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không lộ tài khoản/chi trái quyền; thay bank method được kiểm soát
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-053-900"></a>

## TC-053-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-053-001](../flows/TD-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md#tc-053-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-AFFILIATE.
- **Isolation**: `runId/workerId/TC-053-900/attempt`; không truyền artifact sang case khác.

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
| `OP-c2da1135904f` | `GET /api/v1/admin/affiliate/payouts` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../../apps/api/src/affiliate/affiliate-admin.controller.ts) (dòng 83) |
| `OP-bd177c599891` | `POST /api/v1/admin/affiliate/payouts/:id/approve` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../../apps/api/src/affiliate/affiliate-admin.controller.ts) (dòng 88) |
| `OP-f3aab06a3f04` | `POST /api/v1/admin/affiliate/payouts/:id/reject` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../../apps/api/src/affiliate/affiliate-admin.controller.ts) (dòng 98) |
| `OP-aa5af9e16ec3` | `POST /api/v1/admin/affiliate/payouts/:id/mark-paid` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../../apps/api/src/affiliate/affiliate-admin.controller.ts) (dòng 108) |
| `OP-f16bbf66802b` | `POST /api/v1/affiliate/payout-method` | [apps/api/src/affiliate/affiliate.controller.ts](../../../apps/api/src/affiliate/affiliate.controller.ts) (dòng 60) |
| `OP-93260fe8d26c` | `POST /api/v1/affiliate/payouts` | [apps/api/src/affiliate/affiliate.controller.ts](../../../apps/api/src/affiliate/affiliate.controller.ts) (dòng 66) |
| `OP-999011df4be3` | `GET /api/v1/affiliate/payouts` | [apps/api/src/affiliate/affiliate.controller.ts](../../../apps/api/src/affiliate/affiliate.controller.ts) (dòng 72) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E12-006](../SCENARIOS.md#tc-e12-006) | [TC-E12-005](../SCENARIOS.md#tc-e12-005) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E12-007](../SCENARIOS.md#tc-e12-007) | [TC-E12-006](../SCENARIOS.md#tc-e12-006) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
