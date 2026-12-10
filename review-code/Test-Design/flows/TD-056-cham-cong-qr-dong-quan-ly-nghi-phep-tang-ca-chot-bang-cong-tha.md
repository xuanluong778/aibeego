# Test design FLOW-056: Chấm công QR Động, Quản lý Nghỉ phép/Tăng ca & Chốt Bảng công Tháng

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-HRM`, `FX-PROVIDERS`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-056-001](../flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-001) | P1 | Chấm công QR hợp lệ | [TC-055-001](../flows/TD-055-chinh-sach-ca-lam-viec-lich-phan-ca.md#tc-055-001) | Không ([]) |
| [TC-056-002](../flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-002) | P0 | QR replay/hết hạn/GPS sai | [TC-056-001](../flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-001) | Không ([]) |
| [TC-056-003](../flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-003) | P1 | Biên trễ/sớm và ca qua ngày | [TC-056-001](../flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-001) | Không ([]) |
| [TC-056-004](../flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-004) | P1 | Leave/OT và duyệt | [TC-056-001](../flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-001) | Không ([]) |
| [TC-056-005](../flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-005) | P0 | Khóa kỳ/adjustment/export | [TC-056-001](../flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-001) | Không ([]) |
| [TC-056-006](../flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-006) | P0 | Punch/approve đồng thời | [TC-056-001](../flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-001) | Không ([]) |
| [TC-056-101](../flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-101) | P0 | Khóa kỳ trước khi thao tác điều chỉnh ghi | [TC-056-001](../flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-001) | Không ([]) |
| [TC-056-900](../flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-056-001](../flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-001) | Không ([]) |

<a id="tc-056-001"></a>

## TC-056-001 — Chấm công QR hợp lệ

- **Phụ thuộc nghiệp vụ**: [TC-055-001](../flows/TD-055-chinh-sach-ca-lam-viec-lich-phan-ca.md#tc-055-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: QR còn hạn; employee đúng branch/GPS/ca
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-HRM.
- **Isolation**: `runId/workerId/TC-056-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Punch vào/ra; đọc today/days
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- AttendancePunch/Day đúng actor; phút công theo policy
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-056-002"></a>

## TC-056-002 — QR replay/hết hạn/GPS sai

- **Phụ thuộc nghiệp vụ**: [TC-056-001](../flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Token hết hạn hoặc vị trí ngoài bán kính riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-HRM.
- **Isolation**: `runId/workerId/TC-056-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Punch từng trường hợp
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không ghi công hợp lệ giả; reason theo service
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-056-003"></a>

## TC-056-003 — Biên trễ/sớm và ca qua ngày

- **Phụ thuộc nghiệp vụ**: [TC-056-001](../flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Clock tại grace±1 phút; policy qua đêm
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-HRM.
- **Isolation**: `runId/workerId/TC-056-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Punch và tổng hợp
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Phút/tình trạng không lệch timezone/ngày; số liệu đối chiếu độc lập
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-056-004"></a>

## TC-056-004 — Leave/OT và duyệt

- **Phụ thuộc nghiệp vụ**: [TC-056-001](../flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Đơn nghỉ/OT đủ điều kiện; balance xác định
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-HRM.
- **Isolation**: `runId/workerId/TC-056-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Create/approve/reject/cancel/attachment
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Đúng scope/trạng thái/phép tồn; không duyệt/xóa chứng từ người khác
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-056-005"></a>

## TC-056-005 — Khóa kỳ/adjustment/export

- **Phụ thuộc nghiệp vụ**: [TC-056-001](../flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Period đã lock và bản khác unlocked
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-HRM.
- **Isolation**: `runId/workerId/TC-056-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Correct/adjust/lock/unlock/export
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Kỳ khóa chặn sửa; unlock có quyền/audit; export đúng scope
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-056-006"></a>

## TC-056-006 — Punch/approve đồng thời

- **Phụ thuộc nghiệp vụ**: [TC-056-001](../flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Cùng employee/QR hoặc cùng request
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-HRM.
- **Isolation**: `runId/workerId/TC-056-006/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Hai thao tác song song
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không tính hai lần công/phép/OT; trạng thái cuối nhất quán
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-056-101"></a>

## TC-056-101 — Khóa kỳ trước khi thao tác điều chỉnh ghi

- **Phụ thuộc nghiệp vụ**: [TC-056-001](../flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Period chưa lock khi mở form; HR khác đã lock trước request correction
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-HRM.
- **Isolation**: `runId/workerId/TC-056-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: CONC (Tranh chấp đồng thời), ST (Chuyển trạng thái).
- **Nguồn đối chiếu**: [apps/api/src/hrm/hrm-attendance.service.ts](../../../apps/api/src/hrm/hrm-attendance.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Gửi correction/adjustment bằng snapshot form cũ; đọc attendance/audit
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Server kiểm tra lại kỳ khóa; không sửa công chỉ vì UI mở trước lock; hành động unlock có quyền/audit riêng, không tự unlock trong correction
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-056-900"></a>

## TC-056-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-056-001](../flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-HRM.
- **Isolation**: `runId/workerId/TC-056-900/attempt`; không truyền artifact sang case khác.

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
| `OP-ed59ce79f055` | `GET /api/v1/hrm/attendance/days/export` | [apps/api/src/hrm/hrm-attendance.controller.ts](../../../apps/api/src/hrm/hrm-attendance.controller.ts) (dòng 25) |
| `OP-f185a87500f0` | `GET /api/v1/hrm/attendance/days` | [apps/api/src/hrm/hrm-attendance.controller.ts](../../../apps/api/src/hrm/hrm-attendance.controller.ts) (dòng 38) |
| `OP-0287b694254e` | `GET /api/v1/hrm/attendance/today` | [apps/api/src/hrm/hrm-attendance.controller.ts](../../../apps/api/src/hrm/hrm-attendance.controller.ts) (dòng 44) |
| `OP-eb774b0a5777` | `POST /api/v1/hrm/attendance/punch` | [apps/api/src/hrm/hrm-attendance.controller.ts](../../../apps/api/src/hrm/hrm-attendance.controller.ts) (dòng 50) |
| `OP-4720b2b54bf2` | `POST /api/v1/hrm/attendance/days/:id/correct` | [apps/api/src/hrm/hrm-attendance.controller.ts](../../../apps/api/src/hrm/hrm-attendance.controller.ts) (dòng 65) |
| `OP-7beab36fb127` | `POST /api/v1/hrm/attendance/adjustments` | [apps/api/src/hrm/hrm-attendance.controller.ts](../../../apps/api/src/hrm/hrm-attendance.controller.ts) (dòng 81) |
| `OP-2b687708674c` | `GET /api/v1/hrm/attendance/qr-tokens` | [apps/api/src/hrm/hrm-attendance.controller.ts](../../../apps/api/src/hrm/hrm-attendance.controller.ts) (dòng 96) |
| `OP-d673d571e95f` | `POST /api/v1/hrm/attendance/qr-tokens` | [apps/api/src/hrm/hrm-attendance.controller.ts](../../../apps/api/src/hrm/hrm-attendance.controller.ts) (dòng 102) |
| `OP-06dfe65a6ed5` | `GET /api/v1/hrm/leave-requests` | [apps/api/src/hrm/hrm-leave.controller.ts](../../../apps/api/src/hrm/hrm-leave.controller.ts) (dòng 40) |
| `OP-0830c9d7f1a6` | `GET /api/v1/hrm/leave-requests/balance` | [apps/api/src/hrm/hrm-leave.controller.ts](../../../apps/api/src/hrm/hrm-leave.controller.ts) (dòng 46) |
| `OP-1a7f05deca56` | `POST /api/v1/hrm/leave-requests` | [apps/api/src/hrm/hrm-leave.controller.ts](../../../apps/api/src/hrm/hrm-leave.controller.ts) (dòng 52) |
| `OP-bc8f8819764c` | `GET /api/v1/hrm/leave-requests/:id/attachment` | [apps/api/src/hrm/hrm-leave.controller.ts](../../../apps/api/src/hrm/hrm-leave.controller.ts) (dòng 77) |
| `OP-2bafb7114104` | `POST /api/v1/hrm/leave-requests/:id/approve` | [apps/api/src/hrm/hrm-leave.controller.ts](../../../apps/api/src/hrm/hrm-leave.controller.ts) (dòng 94) |
| `OP-2012832364cc` | `POST /api/v1/hrm/leave-requests/:id/reject` | [apps/api/src/hrm/hrm-leave.controller.ts](../../../apps/api/src/hrm/hrm-leave.controller.ts) (dòng 110) |
| `OP-cb15b67e3868` | `POST /api/v1/hrm/leave-requests/:id/cancel` | [apps/api/src/hrm/hrm-leave.controller.ts](../../../apps/api/src/hrm/hrm-leave.controller.ts) (dòng 126) |
| `OP-a54d80723d82` | `GET /api/v1/hrm/overtime-requests` | [apps/api/src/hrm/hrm-leave.controller.ts](../../../apps/api/src/hrm/hrm-leave.controller.ts) (dòng 148) |
| `OP-2600cf25d47c` | `POST /api/v1/hrm/overtime-requests` | [apps/api/src/hrm/hrm-leave.controller.ts](../../../apps/api/src/hrm/hrm-leave.controller.ts) (dòng 154) |
| `OP-762a5ceeeccb` | `POST /api/v1/hrm/overtime-requests/:id/approve` | [apps/api/src/hrm/hrm-leave.controller.ts](../../../apps/api/src/hrm/hrm-leave.controller.ts) (dòng 169) |
| `OP-de358455d993` | `POST /api/v1/hrm/overtime-requests/:id/reject` | [apps/api/src/hrm/hrm-leave.controller.ts](../../../apps/api/src/hrm/hrm-leave.controller.ts) (dòng 185) |
| `OP-2deae9c628fa` | `POST /api/v1/hrm/overtime-requests/:id/cancel` | [apps/api/src/hrm/hrm-leave.controller.ts](../../../apps/api/src/hrm/hrm-leave.controller.ts) (dòng 201) |
| `OP-cf5f07478fd8` | `GET /api/v1/hrm/timesheet-periods` | [apps/api/src/hrm/hrm-timesheet.controller.ts](../../../apps/api/src/hrm/hrm-timesheet.controller.ts) (dòng 21) |
| `OP-d291c80a8a0c` | `POST /api/v1/hrm/timesheet-periods` | [apps/api/src/hrm/hrm-timesheet.controller.ts](../../../apps/api/src/hrm/hrm-timesheet.controller.ts) (dòng 27) |
| `OP-10653db41364` | `POST /api/v1/hrm/timesheet-periods/:id/lock` | [apps/api/src/hrm/hrm-timesheet.controller.ts](../../../apps/api/src/hrm/hrm-timesheet.controller.ts) (dòng 40) |
| `OP-8c2f84049736` | `POST /api/v1/hrm/timesheet-periods/:id/unlock` | [apps/api/src/hrm/hrm-timesheet.controller.ts](../../../apps/api/src/hrm/hrm-timesheet.controller.ts) (dòng 49) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E11-003](../SCENARIOS.md#tc-e11-003) | [TC-E11-002](../SCENARIOS.md#tc-e11-002) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E11-004](../SCENARIOS.md#tc-e11-004) | [TC-E11-003](../SCENARIOS.md#tc-e11-003) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E11-005](../SCENARIOS.md#tc-e11-005) | [TC-E11-004](../SCENARIOS.md#tc-e11-004) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E11-006](../SCENARIOS.md#tc-e11-006) | [TC-E11-005](../SCENARIOS.md#tc-e11-005) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
