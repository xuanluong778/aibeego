# Test design FLOW-006: Quản lý Hồ sơ Cá nhân, Ngôn ngữ UI & Kiểm soát Phiên Đăng nhập

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-AUTH`, `FX-BROWSER`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-006-001](../flows/TD-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md#tc-006-001) | P0 | Hồ sơ và đổi ngôn ngữ | [TC-004-001](../flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md#tc-004-001) | Không ([]) |
| [TC-006-002](../flows/TD-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md#tc-006-002) | P1 | Locale không hợp lệ | [TC-006-001](../flows/TD-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md#tc-006-001) | Không ([]) |
| [TC-006-003](../flows/TD-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md#tc-006-003) | P1 | Đổi password | [TC-006-001](../flows/TD-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md#tc-006-001) | Không ([]) |
| [TC-006-004](../flows/TD-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md#tc-006-004) | P0 | Logout một phiên | [TC-006-001](../flows/TD-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md#tc-006-001) | Không ([]) |
| [TC-006-005](../flows/TD-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md#tc-006-005) | P0 | Logout tất cả và đọc chéo | [TC-006-001](../flows/TD-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md#tc-006-001) | Không ([]) |
| [TC-006-101](../flows/TD-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md#tc-006-101) | P0 | Đăng xuất rồi đăng nhập người khác trong cùng trình duyệt | [TC-006-001](../flows/TD-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md#tc-006-001) | Không ([]) |
| [TC-006-900](../flows/TD-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md#tc-006-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-006-001](../flows/TD-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md#tc-006-001) | Không ([]) |

<a id="tc-006-001"></a>

## TC-006-001 — Hồ sơ và đổi ngôn ngữ

- **Phụ thuộc nghiệp vụ**: [TC-004-001](../flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md#tc-004-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: User A active; locale vi
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH.
- **Isolation**: `runId/workerId/TC-006-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Lấy me; đổi en; tải trang lại
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Locale lưu đúng user; quyền/organization không bị client sửa
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-006-002"></a>

## TC-006-002 — Locale không hợp lệ

- **Phụ thuộc nghiệp vụ**: [TC-006-001](../flows/TD-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md#tc-006-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: User vi và locale ngoài enum
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH.
- **Isolation**: `runId/workerId/TC-006-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. PATCH locale bất hợp lệ
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Validation từ chối; locale cũ giữ nguyên
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-006-003"></a>

## TC-006-003 — Đổi password

- **Phụ thuộc nghiệp vụ**: [TC-006-001](../flows/TD-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md#tc-006-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Password hiện tại đúng/sai ở hai fixture
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH.
- **Isolation**: `runId/workerId/TC-006-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gửi đổi password; kiểm tra login mới
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chỉ password cũ đúng được đổi; hash không xuất hiện response/log
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-006-004"></a>

## TC-006-004 — Logout một phiên

- **Phụ thuộc nghiệp vụ**: [TC-006-001](../flows/TD-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md#tc-006-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: User có hai thiết bị độc lập
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH.
- **Isolation**: `runId/workerId/TC-006-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Logout thiết bị A; thử A và B
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- A bị thu hồi; B theo chính sách vẫn hợp lệ; cookie A được xóa
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-006-005"></a>

## TC-006-005 — Logout tất cả và đọc chéo

- **Phụ thuộc nghiệp vụ**: [TC-006-001](../flows/TD-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md#tc-006-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Hai user A/B, mỗi user có session
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH.
- **Isolation**: `runId/workerId/TC-006-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Logout-all A; gọi me với token bị thu hồi
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Session A hết hiệu lực; B không bị thu hồi; không lộ hồ sơ chéo
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-006-101"></a>

## TC-006-101 — Đăng xuất rồi đăng nhập người khác trong cùng trình duyệt

- **Phụ thuộc nghiệp vụ**: [TC-006-001](../flows/TD-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md#tc-006-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / E2E; DOMAIN.
- **Given / dữ liệu đầu vào**: A đã mở dữ liệu riêng; B có tập quyền khác; cùng browser profile, session test riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH.
- **Isolation**: `runId/workerId/TC-006-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: UI (Tương tác và trạng thái giao diện), SEC (Quyền, dữ liệu và đầu vào không tin cậy).
- **Nguồn đối chiếu**: [apps/web/src/lib/auth-session-policy.ts](../../../apps/web/src/lib/auth-session-policy.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Logout A; login B; dùng back/forward và mở lại trang trước đó
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Không hiển thị dữ liệu cache riêng của A dưới danh tính B; request mới dùng token B; cookie/storage và query cache được đối chiếu
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-006-900"></a>

## TC-006-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-006-001](../flows/TD-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md#tc-006-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH.
- **Isolation**: `runId/workerId/TC-006-900/attempt`; không truyền artifact sang case khác.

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
| `OP-f33955ffb058` | `POST /api/v1/auth/logout` | [apps/api/src/auth/auth.controller.ts](../../../apps/api/src/auth/auth.controller.ts) (dòng 203) |
| `OP-b73cbacee369` | `POST /api/v1/auth/logout-all` | [apps/api/src/auth/auth.controller.ts](../../../apps/api/src/auth/auth.controller.ts) (dòng 217) |
| `OP-10bd734b68a9` | `POST /api/v1/auth/change-password` | [apps/api/src/auth/auth.controller.ts](../../../apps/api/src/auth/auth.controller.ts) (dòng 250) |
| `OP-3a07c723fb9a` | `GET /api/v1/auth/me` | [apps/api/src/auth/auth.controller.ts](../../../apps/api/src/auth/auth.controller.ts) (dòng 266) |
| `OP-3b24a4391917` | `PATCH /api/v1/auth/locale` | [apps/api/src/auth/auth.controller.ts](../../../apps/api/src/auth/auth.controller.ts) (dòng 272) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E01-004](../SCENARIOS.md#tc-e01-004) | [TC-E01-003](../SCENARIOS.md#tc-e01-003) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
