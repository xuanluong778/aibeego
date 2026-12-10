# Test design FLOW-064: Workspace công việc, lời mời, thành viên và tài khoản WORK_ONLY

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-064-workspace-loi-moi-thanh-vien-work-only.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-WORK`, `FX-PROVIDERS`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-064-001](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-001) | P1 | Mời và chấp nhận workspace | [TC-057-001](../flows/TD-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md#tc-057-001), [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001) | Không ([]) |
| [TC-064-002](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-002) | P0 | Lời mời không hợp lệ | [TC-064-001](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-001) | Không ([]) |
| [TC-064-003](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-003) | P1 | Capacity và invitation race | [TC-064-001](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-001) | Không ([]) |
| [TC-064-004](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-004) | P0 | Người mời mất quyền hoặc bỏ giao | [TC-064-001](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-001) | Không ([]) |
| [TC-064-005](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-005) | P0 | Thu hồi/khôi phục thành viên | [TC-064-001](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-001) | Không ([]) |
| [TC-064-006](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-006) | P1 | Header và workspace lạ | [TC-064-001](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-001) | Không ([]) |
| [TC-064-101](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-101) | P1 | Lời mời hết hạn trả sức chứa | [TC-064-001](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-001) | Không ([]) |
| [TC-064-900](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-064-001](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-001) | Không ([]) |

<a id="tc-064-001"></a>

## TC-064-001 — Mời và chấp nhận workspace

- **Phụ thuộc nghiệp vụ**: [TC-057-001](../flows/TD-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md#tc-057-001), [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Owner task/project; người nhận verified; còn capacity
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-064-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Mời VIEW/EDIT; accept trong context riêng
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Membership/employee/grant đúng nguồn; không đổi org chính/vai trò CRM
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-064-002"></a>

## TC-064-002 — Lời mời không hợp lệ

- **Phụ thuộc nghiệp vụ**: [TC-064-001](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Expired/revoked/email khác/unverified riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-064-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Accept/decline/revoke
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không cấp quyền; lỗi đúng trạng thái; lời mời khác không đổi
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-064-003"></a>

## TC-064-003 — Capacity và invitation race

- **Phụ thuộc nghiệp vụ**: [TC-064-001](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Còn đúng một chỗ; hai người nhận khác nhau
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-064-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Invite/accept/restore đồng thời
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Reservation và member không vượt sức chứa; không giữ chỗ vĩnh viễn sai
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-064-004"></a>

## TC-064-004 — Người mời mất quyền hoặc bỏ giao

- **Phụ thuộc nghiệp vụ**: [TC-064-001](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Pending invite; chuyển chủ/bỏ assignment
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-064-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Accept hoặc gửi mail job cũ
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Tái kiểm tra quyền; không cấp grant từ người mời không còn quyền
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-064-005"></a>

## TC-064-005 — Thu hồi/khôi phục thành viên

- **Phụ thuộc nghiệp vụ**: [TC-064-001](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Member đã có ACL và notification
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-064-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Revoke; đọc task; restore; đọc lại
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Revoked không truy cập; restore không tự phục hồi toàn bộ ACL đã hạ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-064-006"></a>

## TC-064-006 — Header và workspace lạ

- **Phụ thuộc nghiệp vụ**: [TC-064-001](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: User FULL/WORK_ONLY; org chưa tham gia
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-064-006/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Đổi x-work-workspace; gọi work và CRM
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Work resolve đúng membership; CRM không đổi primary context; org lạ bị chặn
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-064-101"></a>

## TC-064-101 — Lời mời hết hạn trả sức chứa

- **Phụ thuộc nghiệp vụ**: [TC-064-001](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Workspace còn một chỗ; pending invitation giữ reservation có hạn E
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-064-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: BVA (Giá trị biên), ST (Chuyển trạng thái).
- **Nguồn đối chiếu**: [apps/api/src/work-management/work-workspace.service.ts](../../../apps/api/src/work-management/work-workspace.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Đọc capacity trước/sau E; thực hiện nhánh thu hồi hết hạn rồi mời người khác
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Reservation hết hiệu lực được giải phóng theo service; không giữ chỗ vĩnh viễn; invitation cũ vẫn không accept được; không cộng đôi chỗ trống
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-064-900"></a>

## TC-064-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-064-001](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-064-900/attempt`; không truyền artifact sang case khác.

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
| `OP-655f069a7f58` | `POST /api/v1/auth/register/send-otp` | [apps/api/src/auth/auth.controller.ts](../../../apps/api/src/auth/auth.controller.ts) (dòng 104) |
| `OP-645410d89124` | `POST /api/v1/auth/register/resend-otp` | [apps/api/src/auth/auth.controller.ts](../../../apps/api/src/auth/auth.controller.ts) (dòng 110) |
| `OP-5f25cbb13e59` | `POST /api/v1/auth/register/verify-otp` | [apps/api/src/auth/auth.controller.ts](../../../apps/api/src/auth/auth.controller.ts) (dòng 120) |
| `OP-d5d775fc90be` | `GET /api/v1/work-workspaces/roster` | [apps/api/src/work-management/work-workspace.controller.ts](../../../apps/api/src/work-management/work-workspace.controller.ts) (dòng 38) |
| `OP-a986a41c70f3` | `GET /api/v1/work-workspaces` | [apps/api/src/work-management/work-workspace.controller.ts](../../../apps/api/src/work-management/work-workspace.controller.ts) (dòng 124) |
| `OP-2f060634f64f` | `GET /api/v1/work-workspaces/invitations` | [apps/api/src/work-management/work-workspace.controller.ts](../../../apps/api/src/work-management/work-workspace.controller.ts) (dòng 127) |
| `OP-206af26232bb` | `POST /api/v1/work-workspaces/invitations/:id/accept` | [apps/api/src/work-management/work-workspace.controller.ts](../../../apps/api/src/work-management/work-workspace.controller.ts) (dòng 130) |
| `OP-cbd8a596300d` | `POST /api/v1/work-workspaces/invitations` | [apps/api/src/work-management/work-workspace.controller.ts](../../../apps/api/src/work-management/work-workspace.controller.ts) (dòng 136) |
| `OP-58a69bf56597` | `DELETE /api/v1/work-workspaces/invitations/:id` | [apps/api/src/work-management/work-workspace.controller.ts](../../../apps/api/src/work-management/work-workspace.controller.ts) (dòng 141) |
| `OP-c9869ccd83a4` | `PATCH /api/v1/work-workspaces/members/:userId/restore` | [apps/api/src/work-management/work-workspace.controller.ts](../../../apps/api/src/work-management/work-workspace.controller.ts) (dòng 147) |
| `OP-abd79f66b708` | `DELETE /api/v1/work-workspaces/members/:userId` | [apps/api/src/work-management/work-workspace.controller.ts](../../../apps/api/src/work-management/work-workspace.controller.ts) (dòng 153) |
| `OP-d6887c42ea1d` | `GET /api/v1/work-workspaces/capacity` | [apps/api/src/work-management/work-workspace.controller.ts](../../../apps/api/src/work-management/work-workspace.controller.ts) (dòng 159) |
| `OP-226289abcb2b` | `POST /api/v1/work-workspaces/invitations/:id/decline` | [apps/api/src/work-management/work-workspace.controller.ts](../../../apps/api/src/work-management/work-workspace.controller.ts) (dòng 165) |
| `OP-50ec8a410357` | `GET /api/v1/work-workspaces/context` | [apps/api/src/work-management/work-workspace.controller.ts](../../../apps/api/src/work-management/work-workspace.controller.ts) (dòng 170) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E04-002](../SCENARIOS.md#tc-e04-002) | [TC-E04-001](../SCENARIOS.md#tc-e04-001) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E04-003](../SCENARIOS.md#tc-e04-003) | [TC-E04-002](../SCENARIOS.md#tc-e04-002) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
