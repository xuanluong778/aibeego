# Test design FLOW-051: Đăng ký Đối tác Affiliate, Cấu hình Hoa hồng & Cấp Link Giới thiệu

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-AFFILIATE`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-051-001](../flows/TD-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md#tc-051-001) | P1 | Hồ sơ affiliate và ref | [TC-004-001](../flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md#tc-004-001) | Không ([]) |
| [TC-051-002](../flows/TD-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md#tc-051-002) | P0 | Partner bị khóa | [TC-051-001](../flows/TD-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md#tc-051-001) | Không ([]) |
| [TC-051-003](../flows/TD-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md#tc-051-003) | P0 | Rate và cài đặt admin | [TC-051-001](../flows/TD-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md#tc-051-001) | Không ([]) |
| [TC-051-004](../flows/TD-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md#tc-051-004) | P0 | WORK_ONLY và tài khoản khác | [TC-051-001](../flows/TD-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md#tc-051-001) | Không ([]) |
| [TC-051-005](../flows/TD-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md#tc-051-005) | P0 | Tạo ref đồng thời | [TC-051-001](../flows/TD-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md#tc-051-001) | Không ([]) |
| [TC-051-900](../flows/TD-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md#tc-051-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-051-001](../flows/TD-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md#tc-051-001) | Không ([]) |

<a id="tc-051-001"></a>

## TC-051-001 — Hồ sơ affiliate và ref

- **Phụ thuộc nghiệp vụ**: [TC-004-001](../flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md#tc-004-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: User FULL hợp lệ; settings hiện hành
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-AFFILIATE.
- **Isolation**: `runId/workerId/TC-051-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Lấy affiliate me; xem link giới thiệu
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Mã duy nhất ổn định; không cần có đơn POS trước
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-051-002"></a>

## TC-051-002 — Partner bị khóa

- **Phụ thuộc nghiệp vụ**: [TC-051-001](../flows/TD-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md#tc-051-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Profile suspended
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-AFFILIATE.
- **Isolation**: `runId/workerId/TC-051-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Lấy ref/hoạt động giới thiệu theo service
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Quyền/lợi ích bị kiểm soát; không tự active lại
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-051-003"></a>

## TC-051-003 — Rate và cài đặt admin

- **Phụ thuộc nghiệp vụ**: [TC-051-001](../flows/TD-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md#tc-051-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Admin/staff; rate tại biên hợp lệ/không hợp lệ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-AFFILIATE.
- **Isolation**: `runId/workerId/TC-051-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Sửa settings/rate
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chỉ admin có quyền; rate đúng giới hạn; audit có thay đổi
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-051-004"></a>

## TC-051-004 — WORK_ONLY và tài khoản khác

- **Phụ thuộc nghiệp vụ**: [TC-051-001](../flows/TD-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md#tc-051-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: WORK_ONLY; profile B
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-AFFILIATE.
- **Isolation**: `runId/workerId/TC-051-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Mở affiliate/get hồ sơ B
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không tạo quyền affiliate kinh doanh ngoài policy hoặc lộ dữ liệu B
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-051-005"></a>

## TC-051-005 — Tạo ref đồng thời

- **Phụ thuộc nghiệp vụ**: [TC-051-001](../flows/TD-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md#tc-051-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: User chưa có profile; key generation collision stub
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-AFFILIATE.
- **Isolation**: `runId/workerId/TC-051-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Hai lần ensure profile/get me
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Một profile; ref unique; retry collision hữu hạn
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-051-900"></a>

## TC-051-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-051-001](../flows/TD-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md#tc-051-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-AFFILIATE.
- **Isolation**: `runId/workerId/TC-051-900/attempt`; không truyền artifact sang case khác.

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
| `OP-89fabbb87e0a` | `GET /api/v1/admin/affiliate/overview` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../../apps/api/src/affiliate/affiliate-admin.controller.ts) (dòng 23) |
| `OP-a4233a0fd826` | `GET /api/v1/admin/affiliate/partners` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../../apps/api/src/affiliate/affiliate-admin.controller.ts) (dòng 28) |
| `OP-9aa45af569b5` | `PATCH /api/v1/admin/affiliate/partners/:id/status` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../../apps/api/src/affiliate/affiliate-admin.controller.ts) (dòng 33) |
| `OP-81840273940e` | `PATCH /api/v1/admin/affiliate/partners/:id/rate` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../../apps/api/src/affiliate/affiliate-admin.controller.ts) (dòng 43) |
| `OP-7de9bcbef61f` | `GET /api/v1/admin/affiliate/settings` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../../apps/api/src/affiliate/affiliate-admin.controller.ts) (dòng 123) |
| `OP-d7bbdacd8460` | `PATCH /api/v1/admin/affiliate/settings` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../../apps/api/src/affiliate/affiliate-admin.controller.ts) (dòng 128) |
| `OP-4a77d9569827` | `GET /api/v1/admin/affiliate/audit-logs` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../../apps/api/src/affiliate/affiliate-admin.controller.ts) (dòng 137) |
| `OP-fef7a283cfb0` | `GET /api/v1/affiliate/me` | [apps/api/src/affiliate/affiliate.controller.ts](../../../apps/api/src/affiliate/affiliate.controller.ts) (dòng 24) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E12-001](../SCENARIOS.md#tc-e12-001) | Không ([]) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
