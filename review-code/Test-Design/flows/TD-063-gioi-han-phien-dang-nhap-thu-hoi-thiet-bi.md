# Test design FLOW-063: Giới hạn phiên đăng nhập và chọn thiết bị cần đăng xuất

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-BILLING`, `FX-AUTH`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-063-001](../flows/TD-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md#tc-063-001) | P0 | Đầy phiên và chọn thiết bị | [TC-004-001](../flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md#tc-004-001), [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001) | Không ([]) |
| [TC-063-002](../flows/TD-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md#tc-063-002) | P0 | Challenge sai/hết hạn/replay | [TC-063-001](../flows/TD-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md#tc-063-001) | Không ([]) |
| [TC-063-003](../flows/TD-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md#tc-063-003) | P0 | ID phiên người khác | [TC-063-001](../flows/TD-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md#tc-063-001) | Không ([]) |
| [TC-063-004](../flows/TD-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md#tc-063-004) | P0 | Hai thiết bị complete đồng thời | [TC-063-001](../flows/TD-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md#tc-063-001) | Không ([]) |
| [TC-063-005](../flows/TD-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md#tc-063-005) | P1 | Gói tài trợ và miễn giới hạn | [TC-063-001](../flows/TD-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md#tc-063-001) | Không ([]) |
| [TC-063-101](../flows/TD-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md#tc-063-101) | P0 | Refresh rotation không tăng số thiết bị | [TC-063-001](../flows/TD-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md#tc-063-001) | Không ([]) |
| [TC-063-900](../flows/TD-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md#tc-063-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-063-001](../flows/TD-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md#tc-063-001) | Không ([]) |

<a id="tc-063-001"></a>

## TC-063-001 — Đầy phiên và chọn thiết bị

- **Phụ thuộc nghiệp vụ**: [TC-004-001](../flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md#tc-004-001), [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: User có đúng limit session theo policy; challenge mới
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING.
- **Isolation**: `runId/workerId/TC-063-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Login; chọn revokeSessionIds; complete-login
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Đủ chỗ rồi mới cấp phiên; chỉ thu hồi thiết bị đã chọn của user
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-063-002"></a>

## TC-063-002 — Challenge sai/hết hạn/replay

- **Phụ thuộc nghiệp vụ**: [TC-063-001](../flows/TD-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md#tc-063-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Challenge một lần cho cùng user
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING.
- **Isolation**: `runId/workerId/TC-063-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Complete từng token không hợp lệ
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không cấp session/thu hồi user khác; lỗi rõ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-063-003"></a>

## TC-063-003 — ID phiên người khác

- **Phụ thuộc nghiệp vụ**: [TC-063-001](../flows/TD-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md#tc-063-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Challenge A; revokeSessionId B
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING.
- **Isolation**: `runId/workerId/TC-063-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Complete-login
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không thu hồi B; không vượt session limit A
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-063-004"></a>

## TC-063-004 — Hai thiết bị complete đồng thời

- **Phụ thuộc nghiệp vụ**: [TC-063-001](../flows/TD-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md#tc-063-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Một challenge hoặc hai challenge cùng user
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING.
- **Isolation**: `runId/workerId/TC-063-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gửi hoàn tất song song
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không vượt limit; challenge được consume đúng một lần
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-063-005"></a>

## TC-063-005 — Gói tài trợ và miễn giới hạn

- **Phụ thuộc nghiệp vụ**: [TC-063-001](../flows/TD-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md#tc-063-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Pro sponsor/không Pro/FULL SUPER_ADMIN riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING.
- **Isolation**: `runId/workerId/TC-063-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. List/login theo từng policy
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Limit theo code và sponsor; không áp cùng số cứng cho mọi account
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-063-101"></a>

## TC-063-101 — Refresh rotation không tăng số thiết bị

- **Phụ thuộc nghiệp vụ**: [TC-063-001](../flows/TD-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md#tc-063-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Một user có một rotation root và limit cho ít nhất một thiết bị
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING.
- **Isolation**: `runId/workerId/TC-063-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: ST (Chuyển trạng thái), RECON (Đối soát số liệu bằng oracle độc lập).
- **Nguồn đối chiếu**: [apps/api/src/auth/auth-sessions.service.ts](../../../apps/api/src/auth/auth-sessions.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Refresh ba lần; lấy sessions và thử login thiết bị mới tại quota
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Chuỗi rotation được tính theo chính sách session thực tế, không coi mỗi refresh là thiết bị mới; không dùng số dòng session lịch sử làm active device count
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-063-900"></a>

## TC-063-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-063-001](../flows/TD-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md#tc-063-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING.
- **Isolation**: `runId/workerId/TC-063-900/attempt`; không truyền artifact sang case khác.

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
| `OP-8d576d7c0e6d` | `GET /api/v1/auth/sessions` | [apps/api/src/auth/auth.controller.ts](../../../apps/api/src/auth/auth.controller.ts) (dòng 160) |
| `OP-3b53420871da` | `DELETE /api/v1/auth/sessions/:id` | [apps/api/src/auth/auth.controller.ts](../../../apps/api/src/auth/auth.controller.ts) (dòng 165) |
| `OP-1874fcac3695` | `POST /api/v1/auth/sessions/complete-login` | [apps/api/src/auth/auth.controller.ts](../../../apps/api/src/auth/auth.controller.ts) (dòng 170) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E01-003](../SCENARIOS.md#tc-e01-003) | [TC-E01-002](../SCENARIOS.md#tc-e01-002) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
