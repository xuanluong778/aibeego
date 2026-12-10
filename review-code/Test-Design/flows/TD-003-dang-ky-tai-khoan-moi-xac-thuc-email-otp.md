# Test design FLOW-003: Đăng ký Tài khoản Mới & Xác thực Email OTP

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-AUTH`, `FX-PROVIDERS`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-003-001](../flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-001) | P0 | Đăng ký OTP hoàn chỉnh | [TC-002-001](../flows/TD-002-migration-database-schema-seed-du-lieu-he-thong-goc.md#tc-002-001) | Không ([]) |
| [TC-003-002](../flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-002) | P1 | OTP sai/hết hạn/dùng lại | [TC-003-001](../flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-001) | Không ([]) |
| [TC-003-003](../flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-003) | P1 | Gửi lại quá sớm | [TC-003-001](../flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-001) | Không ([]) |
| [TC-003-004](../flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-004) | P0 | Email hoặc slug trùng | [TC-003-001](../flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-001) | Không ([]) |
| [TC-003-005](../flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-005) | P1 | Đăng ký cộng tác | [TC-003-001](../flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-001) | Không ([]) |
| [TC-003-101](../flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-101) | P0 | OTP ngay sát hạn năm phút | [TC-003-001](../flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-001) | Không ([]) |
| [TC-003-102](../flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-102) | P0 | Lần nhập sai cuối khóa phiên OTP | [TC-003-001](../flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-001) | Không ([]) |
| [TC-003-900](../flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-003-001](../flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-001) | Không ([]) |

<a id="tc-003-001"></a>

## TC-003-001 — Đăng ký OTP hoàn chỉnh

- **Phụ thuộc nghiệp vụ**: [TC-002-001](../flows/TD-002-migration-database-schema-seed-du-lieu-he-thong-goc.md#tc-002-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Email mới; mail sink; OTP còn hạn
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH.
- **Isolation**: `runId/workerId/TC-003-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gửi OTP; xác minh đúng registrationId/code
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Tạo đúng user/org kinh doanh và token; email verified; không cần register lần hai
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-003-002"></a>

## TC-003-002 — OTP sai/hết hạn/dùng lại

- **Phụ thuộc nghiệp vụ**: [TC-003-001](../flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Ba phiên OTP riêng cho ba biến thể
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH.
- **Isolation**: `runId/workerId/TC-003-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Xác minh code sai; quá hạn; verify lại code đã dùng
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Từ chối theo hợp đồng; không tạo thêm user/session; attempt/consumed đúng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-003-003"></a>

## TC-003-003 — Gửi lại quá sớm

- **Phụ thuộc nghiệp vụ**: [TC-003-001](../flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: OTP vừa gửi và clock cố định
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH.
- **Isolation**: `runId/workerId/TC-003-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Resend trước/sau cooldown
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chặn trước cooldown; sau ngưỡng có code/hạn theo chính sách; code cũ không vượt verify
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-003-004"></a>

## TC-003-004 — Email hoặc slug trùng

- **Phụ thuộc nghiệp vụ**: [TC-003-001](../flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Email/slug đã có trong fixture độc lập
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH.
- **Isolation**: `runId/workerId/TC-003-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Đăng ký lại; gửi hai verify đồng thời
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không tạo hai user/org cùng khóa; lỗi rõ; không consume sai phiên khác
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-003-005"></a>

## TC-003-005 — Đăng ký cộng tác

- **Phụ thuộc nghiệp vụ**: [TC-003-001](../flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Lời mời hợp lệ cùng email và lời mời email khác
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH.
- **Isolation**: `runId/workerId/TC-003-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Đăng ký OTP kèm invitationId cho từng biến thể
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- WORK_ONLY đúng phạm vi; email khác bị chặn; không cấp OWNER kinh doanh
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-003-101"></a>

## TC-003-101 — OTP ngay sát hạn năm phút

- **Phụ thuộc nghiệp vụ**: [TC-003-001](../flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: OTP chưa dùng, còn lượt thử; expiresAt E; clock E-1ms, E, E+1ms ở ba context
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH.
- **Isolation**: `runId/workerId/TC-003-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: BVA (Giá trị biên), ST (Chuyển trạng thái).
- **Nguồn đối chiếu**: [apps/api/src/auth/auth.service.ts](../../../apps/api/src/auth/auth.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Verify code đúng tại từng mốc
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- E-1ms hợp lệ; E và E+1ms từ chối và invalidatedAt được ghi; không user/org/session mới ở hai biến thể quá hạn
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-003-102"></a>

## TC-003-102 — Lần nhập sai cuối khóa phiên OTP

- **Phụ thuộc nghiệp vụ**: [TC-003-001](../flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Hai OTP riêng có attemptCount 3 và 4, maxAttempts 5
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH.
- **Isolation**: `runId/workerId/TC-003-102/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: BVA (Giá trị biên), ST (Chuyển trạng thái).
- **Nguồn đối chiếu**: [apps/api/src/auth/auth.service.ts](../../../apps/api/src/auth/auth.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Nhập code sai một lần; thử code đúng sau khi lượt thứ năm bị sai
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Từ 3 lên 4 còn một lượt; từ 4 lên 5 bị invalidated; code đúng sau đó không tạo tài khoản
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-003-900"></a>

## TC-003-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-003-001](../flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH.
- **Isolation**: `runId/workerId/TC-003-900/attempt`; không truyền artifact sang case khác.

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
| `OP-2d39ae6167f3` | `POST /api/v1/auth/register` | [apps/api/src/auth/auth.controller.ts](../../../apps/api/src/auth/auth.controller.ts) (dòng 94) |
| `OP-655f069a7f58` | `POST /api/v1/auth/register/send-otp` | [apps/api/src/auth/auth.controller.ts](../../../apps/api/src/auth/auth.controller.ts) (dòng 104) |
| `OP-645410d89124` | `POST /api/v1/auth/register/resend-otp` | [apps/api/src/auth/auth.controller.ts](../../../apps/api/src/auth/auth.controller.ts) (dòng 110) |
| `OP-5f25cbb13e59` | `POST /api/v1/auth/register/verify-otp` | [apps/api/src/auth/auth.controller.ts](../../../apps/api/src/auth/auth.controller.ts) (dòng 120) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E01-001](../SCENARIOS.md#tc-e01-001) | Không ([]) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E12-002](../SCENARIOS.md#tc-e12-002) | [TC-E12-001](../SCENARIOS.md#tc-e12-001) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
