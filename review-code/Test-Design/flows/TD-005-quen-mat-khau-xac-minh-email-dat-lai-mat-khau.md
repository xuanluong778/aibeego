# Test design FLOW-005: Quên Mật khẩu, Xác minh Email & Đặt lại Mật khẩu

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-AUTH`, `FX-PROVIDERS`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-005-001](../flows/TD-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md#tc-005-001) | P0 | Reset mật khẩu hợp lệ | [TC-003-001](../flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-001) | Không ([]) |
| [TC-005-002](../flows/TD-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md#tc-005-002) | P0 | Token sai/hết hạn/đã dùng | [TC-005-001](../flows/TD-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md#tc-005-001) | Không ([]) |
| [TC-005-003](../flows/TD-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md#tc-005-003) | P1 | Email không tồn tại | [TC-005-001](../flows/TD-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md#tc-005-001) | Không ([]) |
| [TC-005-004](../flows/TD-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md#tc-005-004) | P0 | Hai request reset đồng thời | [TC-005-001](../flows/TD-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md#tc-005-001) | Không ([]) |
| [TC-005-005](../flows/TD-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md#tc-005-005) | P0 | Xác minh email lại | [TC-005-001](../flows/TD-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md#tc-005-001) | Không ([]) |
| [TC-005-101](../flows/TD-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md#tc-005-101) | P0 | Token xác minh không dùng để reset | [TC-005-001](../flows/TD-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md#tc-005-001) | Không ([]) |
| [TC-005-900](../flows/TD-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md#tc-005-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-005-001](../flows/TD-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md#tc-005-001) | Không ([]) |

<a id="tc-005-001"></a>

## TC-005-001 — Reset mật khẩu hợp lệ

- **Phụ thuộc nghiệp vụ**: [TC-003-001](../flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: User có reset token một lần còn hạn
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH.
- **Isolation**: `runId/workerId/TC-005-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Forgot; nhận link từ mail sink; reset
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Password mới dùng được; token consumed; session cũ bị thu hồi
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-005-002"></a>

## TC-005-002 — Token sai/hết hạn/đã dùng

- **Phụ thuộc nghiệp vụ**: [TC-005-001](../flows/TD-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md#tc-005-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Ba reset token fixture độc lập
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH.
- **Isolation**: `runId/workerId/TC-005-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Reset từng token không hợp lệ
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không đổi password/session ngoài thiết kế; không trả token/secrets
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-005-003"></a>

## TC-005-003 — Email không tồn tại

- **Phụ thuộc nghiệp vụ**: [TC-005-001](../flows/TD-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md#tc-005-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Email chưa đăng ký và email có thật
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH.
- **Isolation**: `runId/workerId/TC-005-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gửi forgot cho mỗi email
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không tiết lộ tài khoản qua dữ liệu nhạy cảm; không tạo user cho email lạ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-005-004"></a>

## TC-005-004 — Hai request reset đồng thời

- **Phụ thuộc nghiệp vụ**: [TC-005-001](../flows/TD-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md#tc-005-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Một reset token duy nhất
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH.
- **Isolation**: `runId/workerId/TC-005-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gửi hai password mới cùng lúc
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Tối đa một lần consume thành công; không tồn tại hai kết quả mâu thuẫn
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-005-005"></a>

## TC-005-005 — Xác minh email lại

- **Phụ thuộc nghiệp vụ**: [TC-005-001](../flows/TD-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md#tc-005-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: User chưa verify và token verification riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH.
- **Isolation**: `runId/workerId/TC-005-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Resend rồi verify; replay token
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Trạng thái verified đúng; replay bị kiểm soát; token khác user không được dùng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-005-101"></a>

## TC-005-101 — Token xác minh không dùng để reset

- **Phụ thuộc nghiệp vụ**: [TC-005-001](../flows/TD-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md#tc-005-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: User chưa xác minh có verification token và reset token riêng; snapshot password/session
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH.
- **Isolation**: `runId/workerId/TC-005-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: EP (Phân vùng tương đương), SEC (Quyền, dữ liệu và đầu vào không tin cậy).
- **Nguồn đối chiếu**: [apps/api/src/auth/auth.service.ts](../../../apps/api/src/auth/auth.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Đưa verification token vào reset-password và reset token vào verify-email
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Token sai mục đích bị từ chối; không đổi password, verifiedAt hoặc consume token đúng mục đích ngoài hợp đồng bảo mật
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-005-900"></a>

## TC-005-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-005-001](../flows/TD-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md#tc-005-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH.
- **Isolation**: `runId/workerId/TC-005-900/attempt`; không truyền artifact sang case khác.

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
| `OP-94d5efc324e8` | `POST /api/v1/auth/forgot-password` | [apps/api/src/auth/auth.controller.ts](../../../apps/api/src/auth/auth.controller.ts) (dòng 229) |
| `OP-87fc681a7e82` | `POST /api/v1/auth/reset-password` | [apps/api/src/auth/auth.controller.ts](../../../apps/api/src/auth/auth.controller.ts) (dòng 234) |
| `OP-2fcc35253456` | `POST /api/v1/auth/verify-email` | [apps/api/src/auth/auth.controller.ts](../../../apps/api/src/auth/auth.controller.ts) (dòng 239) |
| `OP-314d60fcb742` | `POST /api/v1/auth/resend-verification` | [apps/api/src/auth/auth.controller.ts](../../../apps/api/src/auth/auth.controller.ts) (dòng 244) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
