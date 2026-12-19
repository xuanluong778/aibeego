# Test design FLOW-041: Quản lý Quảng cáo AI (AI Ads Manager, Google Campaign Builder & Ads Actions)

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-041-quan-ly-quang-cao-ai.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-ADS`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-041-001](../flows/TD-041-quan-ly-quang-cao-ai.md#tc-041-001) | P1 | Draft quảng cáo đến deploy | [TC-014-001](../flows/TD-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md#tc-014-001) | Không ([]) |
| [TC-041-002](../flows/TD-041-quan-ly-quang-cao-ai.md#tc-041-002) | P0 | Thiếu preflight/quyền duyệt | [TC-041-001](../flows/TD-041-quan-ly-quang-cao-ai.md#tc-041-001) | Không ([]) |
| [TC-041-003](../flows/TD-041-quan-ly-quang-cao-ai.md#tc-041-003) | P0 | Emergency stop và guardrail | [TC-041-001](../flows/TD-041-quan-ly-quang-cao-ai.md#tc-041-001) | Không ([]) |
| [TC-041-004](../flows/TD-041-quan-ly-quang-cao-ai.md#tc-041-004) | P0 | Proposal cũ và provider lỗi | [TC-041-001](../flows/TD-041-quan-ly-quang-cao-ai.md#tc-041-001) | Không ([]) |
| [TC-041-005](../flows/TD-041-quan-ly-quang-cao-ai.md#tc-041-005) | P0 | Tenant và rule automation | [TC-041-001](../flows/TD-041-quan-ly-quang-cao-ai.md#tc-041-001) | Không ([]) |
| [TC-041-900](../flows/TD-041-quan-ly-quang-cao-ai.md#tc-041-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-041-001](../flows/TD-041-quan-ly-quang-cao-ai.md#tc-041-001) | Không ([]) |

<a id="tc-041-001"></a>

## TC-041-001 — Draft quảng cáo đến deploy

- **Phụ thuộc nghiệp vụ**: [TC-014-001](../flows/TD-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md#tc-014-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Kết nối test; draft hợp lệ; budget fixture
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP, FX-ADS.
- **Isolation**: `runId/workerId/TC-041-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Generate/preview/preflight/approve/deploy
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chỉ deploy bản duyệt; payload/budget đúng; deployment/status/log truy vết
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-041-002"></a>

## TC-041-002 — Thiếu preflight/quyền duyệt

- **Phụ thuộc nghiệp vụ**: [TC-041-001](../flows/TD-041-quan-ly-quang-cao-ai.md#tc-041-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Draft chưa duyệt; actor chỉ đọc
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP, FX-ADS.
- **Isolation**: `runId/workerId/TC-041-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Deploy/approve
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không gọi provider thay ngân sách; không tự chuyển APPROVED
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-041-003"></a>

## TC-041-003 — Emergency stop và guardrail

- **Phụ thuộc nghiệp vụ**: [TC-041-001](../flows/TD-041-quan-ly-quang-cao-ai.md#tc-041-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Config/rule đã bật; stop trước apply
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP, FX-ADS.
- **Isolation**: `runId/workerId/TC-041-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Scan/apply sau khi bật stop
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Hành động bị chặn theo policy; không tăng ngân sách ngoài giới hạn
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-041-004"></a>

## TC-041-004 — Proposal cũ và provider lỗi

- **Phụ thuộc nghiệp vụ**: [TC-041-001](../flows/TD-041-quan-ly-quang-cao-ai.md#tc-041-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Version/budget thay sau propose; provider timeout
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP, FX-ADS.
- **Isolation**: `runId/workerId/TC-041-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Approve/deploy/retry
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Tái kiểm tra trạng thái; không deploy bản cũ hoặc tạo campaign trùng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-041-005"></a>

## TC-041-005 — Tenant và rule automation

- **Phụ thuộc nghiệp vụ**: [TC-041-001](../flows/TD-041-quan-ly-quang-cao-ai.md#tc-041-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: A/B có rules/campaigns; actor A
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP, FX-ADS.
- **Isolation**: `runId/workerId/TC-041-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. List/edit/apply với ID B
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không leak stats/credentials; không thao tác quảng cáo B
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-041-900"></a>

## TC-041-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-041-001](../flows/TD-041-quan-ly-quang-cao-ai.md#tc-041-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP, FX-ADS.
- **Isolation**: `runId/workerId/TC-041-900/attempt`; không truyền artifact sang case khác.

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
| `OP-0aedb9125d27` | `GET /api/v1/ads-actions` | [apps/api/src/ads-actions/ads-action.controller.ts](../../../apps/api/src/ads-actions/ads-action.controller.ts) (dòng 16) |
| `OP-878a0d4610d2` | `GET /api/v1/ads-actions/:id` | [apps/api/src/ads-actions/ads-action.controller.ts](../../../apps/api/src/ads-actions/ads-action.controller.ts) (dòng 26) |
| `OP-285bb02a4493` | `POST /api/v1/ads-actions/propose` | [apps/api/src/ads-actions/ads-action.controller.ts](../../../apps/api/src/ads-actions/ads-action.controller.ts) (dòng 32) |
| `OP-59d70b7d13ca` | `POST /api/v1/ads-actions/:id/submit` | [apps/api/src/ads-actions/ads-action.controller.ts](../../../apps/api/src/ads-actions/ads-action.controller.ts) (dòng 38) |
| `OP-13df04a3832c` | `POST /api/v1/ads-actions/:id/approve` | [apps/api/src/ads-actions/ads-action.controller.ts](../../../apps/api/src/ads-actions/ads-action.controller.ts) (dòng 44) |
| `OP-aa4f6d347cd4` | `POST /api/v1/ads-actions/:id/reject` | [apps/api/src/ads-actions/ads-action.controller.ts](../../../apps/api/src/ads-actions/ads-action.controller.ts) (dòng 54) |
| `OP-3d32bbdd3a6d` | `GET /api/v1/ai-ads-manager/dashboard` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 61) |
| `OP-653fecba2eb4` | `GET /api/v1/ai-ads-manager/connections` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 67) |
| `OP-1e95ab4e4b2c` | `GET /api/v1/ai-ads-manager/meta/oauth/start` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 73) |
| `OP-d99859179f51` | `GET /api/v1/ai-ads-manager/google/oauth/start` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 79) |
| `OP-d7c5af8aa612` | `GET /api/v1/ai-ads-manager/google/customers` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 85) |
| `OP-f4c06cff3e12` | `POST /api/v1/ai-ads-manager/google/customer` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 91) |
| `OP-010a909aaad6` | `GET /api/v1/ai-ads-manager/google/accounts` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 101) |
| `OP-de2ea3835cef` | `POST /api/v1/ai-ads-manager/google/accounts` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 107) |
| `OP-eb2afd7b49b4` | `POST /api/v1/ai-ads-manager/google/sync` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 113) |
| `OP-b83de8f5a622` | `POST /api/v1/ai-ads-manager/connections/google` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 120) |
| `OP-7d96dbad3f19` | `POST /api/v1/ai-ads-manager/connections/gmail` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 126) |
| `OP-a581e5dab932` | `DELETE /api/v1/ai-ads-manager/connections/:provider` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 132) |
| `OP-e9b252f9cc15` | `POST /api/v1/ai-ads-manager/sync` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 138) |
| `OP-477c13fae733` | `GET /api/v1/ai-ads-manager/sync-jobs` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 144) |
| `OP-66e7405f633d` | `GET /api/v1/ai-ads-manager/sync-jobs/:jobId` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 150) |
| `OP-d3393a6a0b2f` | `GET /api/v1/ai-ads-manager/campaigns` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 156) |
| `OP-4a5dd3bc5cef` | `GET /api/v1/ai-ads-manager/settings` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 166) |
| `OP-44919548fcbf` | `PATCH /api/v1/ai-ads-manager/settings/auto-mode` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 172) |
| `OP-4cb90da48f02` | `PATCH /api/v1/ai-ads-manager/settings/emergency-stop` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 178) |
| `OP-2699da62dca3` | `GET /api/v1/ai-ads-manager/rules` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 184) |
| `OP-7d0a9c70d8ad` | `POST /api/v1/ai-ads-manager/rules` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 190) |
| `OP-e9fc38d52bd7` | `PATCH /api/v1/ai-ads-manager/rules/:id` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 196) |
| `OP-f6d12906acff` | `DELETE /api/v1/ai-ads-manager/rules/:id` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 206) |
| `OP-d53f26100a8b` | `POST /api/v1/ai-ads-manager/campaigns/pause` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 212) |
| `OP-350ec9233e3d` | `POST /api/v1/ai-ads-manager/campaigns/enable` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 218) |
| `OP-e1f8de95db77` | `POST /api/v1/ai-ads-manager/campaigns/optimize` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 224) |
| `OP-c59ba55db568` | `GET /api/v1/ai-ads-manager/logs` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 230) |
| `OP-2bc25685a585` | `GET /api/v1/ai-ads-manager/drafts` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 236) |
| `OP-51baf44eb04a` | `POST /api/v1/ai-ads-manager/drafts/generate` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 243) |
| `OP-4faa4761e5e7` | `POST /api/v1/ai-ads-manager/drafts/publish` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 249) |
| `OP-a1f2f5b705cf` | `GET /api/v1/ai-ads-manager/google/campaign-builder/drafts` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 255) |
| `OP-9ab06ea7c75a` | `POST /api/v1/ai-ads-manager/google/campaign-builder/drafts` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 261) |
| `OP-25346d7260ed` | `GET /api/v1/ai-ads-manager/google/campaign-builder/drafts/:id` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 270) |
| `OP-77273bedbd0d` | `POST /api/v1/ai-ads-manager/google/campaign-builder/drafts/:id/preview` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 276) |
| `OP-c08b50d4c1e0` | `POST /api/v1/ai-ads-manager/google/campaign-builder/drafts/:id/preflight` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 282) |
| `OP-940aab074d58` | `POST /api/v1/ai-ads-manager/google/campaign-builder/drafts/:id/approve` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 288) |
| `OP-9b02fedebf6f` | `POST /api/v1/ai-ads-manager/google/campaign-builder/drafts/:id/deploy` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 298) |
| `OP-c3b377cad8ec` | `GET /api/v1/ai-ads-manager/google/campaign-builder/deployments/:id` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 304) |
| `OP-bf33c934be1e` | `POST /api/v1/ai-ads-manager/google/campaign-builder/deployments/:id/retry` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 310) |
| `OP-e5e2f09d8cef` | `GET /api/v1/ai-ads-manager/google/autopilot/config` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 316) |
| `OP-54090bd2ee72` | `POST /api/v1/ai-ads-manager/google/autopilot/config` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 325) |
| `OP-9b580674e93a` | `GET /api/v1/ai-ads-manager/google/autopilot/proposals` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 334) |
| `OP-d9f32110501d` | `GET /api/v1/ai-ads-manager/google/autopilot/actions` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 344) |
| `OP-bb8097a57ec0` | `POST /api/v1/ai-ads-manager/google/autopilot/proposals/:id/approve` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 350) |
| `OP-4a9c6fbdc265` | `POST /api/v1/ai-ads-manager/google/autopilot/proposals/:id/reject` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 360) |
| `OP-a558e4c06b27` | `POST /api/v1/ai-ads-manager/google/autopilot/scan` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 370) |
| `OP-3f64c66342c0` | `POST /api/v1/ai-ads-manager/google/optimization/analyze` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 377) |
| `OP-43c22f00688a` | `POST /api/v1/ai-ads-manager/google/optimization/explain` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 384) |
| `OP-c91565462fd1` | `GET /api/v1/ai-ads-manager/email-reports` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 395) |
| `OP-4e9377fdc94e` | `POST /api/v1/ai-ads-manager/email-reports` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 401) |
| `OP-eeabad0a0d3f` | `POST /api/v1/ai-ads-manager/email-reports/send` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts) (dòng 407) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E16-008](../SCENARIOS.md#tc-e16-008) | [TC-E16-007](../SCENARIOS.md#tc-e16-007) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
