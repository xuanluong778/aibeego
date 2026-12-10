# Test design FLOW-043: Đo lường Nguồn gốc Chuyển đổi (`Attribution`) & Bắn ngược `Offline Conversion CAPI`

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-SALES`, `FX-ADS`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-043-001](../flows/TD-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md#tc-043-001) | P1 | Attribution doanh thu | [TC-035-001](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001), [TC-041-001](../flows/TD-041-quan-ly-quang-cao-ai.md#tc-041-001) | Không ([]) |
| [TC-043-002](../flows/TD-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md#tc-043-002) | P0 | Không gắn sai danh tính | [TC-043-001](../flows/TD-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md#tc-043-001) | Không ([]) |
| [TC-043-003](../flows/TD-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md#tc-043-003) | P1 | Retry offline idempotent | [TC-043-001](../flows/TD-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md#tc-043-001) | Không ([]) |
| [TC-043-004](../flows/TD-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md#tc-043-004) | P0 | Hoàn tiền và dữ liệu cập nhật | [TC-043-001](../flows/TD-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md#tc-043-001) | Không ([]) |
| [TC-043-005](../flows/TD-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md#tc-043-005) | P0 | Tenant và scope reports | [TC-043-001](../flows/TD-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md#tc-043-001) | Không ([]) |
| [TC-043-900](../flows/TD-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md#tc-043-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-043-001](../flows/TD-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md#tc-043-001) | Không ([]) |

<a id="tc-043-001"></a>

## TC-043-001 — Attribution doanh thu

- **Phụ thuộc nghiệp vụ**: [TC-035-001](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001), [TC-041-001](../flows/TD-041-quan-ly-quang-cao-ai.md#tc-041-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Lead có UTM và payment đã thu một phần
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-CREDIT, FX-LP, FX-STOCK, FX-ADS, FX-SALES.
- **Isolation**: `runId/workerId/TC-043-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tính dashboard/offline event
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Doanh thu theo định nghĩa thực thu/hoàn; gắn đúng lead/campaign
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-043-002"></a>

## TC-043-002 — Không gắn sai danh tính

- **Phụ thuộc nghiệp vụ**: [TC-043-001](../flows/TD-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md#tc-043-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Phone/email trống/sai; hai lead khác tenant
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-CREDIT, FX-LP, FX-STOCK, FX-ADS, FX-SALES.
- **Isolation**: `runId/workerId/TC-043-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Upsert attribution và enqueue conversion
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không gửi dữ liệu người khác; hash/normalization theo contract
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-043-003"></a>

## TC-043-003 — Retry offline idempotent

- **Phụ thuộc nghiệp vụ**: [TC-043-001](../flows/TD-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md#tc-043-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Provider timeout sau nhận eventId
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-CREDIT, FX-LP, FX-STOCK, FX-ADS, FX-SALES.
- **Isolation**: `runId/workerId/TC-043-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Retry cùng conversion
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không tạo hai conversion hiệu lực; trạng thái log đúng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-043-004"></a>

## TC-043-004 — Hoàn tiền và dữ liệu cập nhật

- **Phụ thuộc nghiệp vụ**: [TC-043-001](../flows/TD-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md#tc-043-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Payment có refund/đơn canceled
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-CREDIT, FX-LP, FX-STOCK, FX-ADS, FX-SALES.
- **Isolation**: `runId/workerId/TC-043-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tổng hợp lại và kiểm tra event policy
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không giữ doanh thu gross sai; xử lý đảo/chỉnh theo implementation cần kiểm chứng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-043-005"></a>

## TC-043-005 — Tenant và scope reports

- **Phụ thuộc nghiệp vụ**: [TC-043-001](../flows/TD-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md#tc-043-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: A/B có campaign/stat khác nhau
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-CREDIT, FX-LP, FX-STOCK, FX-ADS, FX-SALES.
- **Isolation**: `runId/workerId/TC-043-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Đọc attribution/detail/job B bằng A
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không lộ số liệu/PII B; retry yêu cầu đúng quyền
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-043-900"></a>

## TC-043-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-043-001](../flows/TD-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md#tc-043-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-CREDIT, FX-LP, FX-STOCK, FX-ADS, FX-SALES.
- **Isolation**: `runId/workerId/TC-043-900/attempt`; không truyền artifact sang case khác.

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
| `OP-07600ee2579e` | `GET /api/v1/attribution/dashboard` | [apps/api/src/attribution/attribution.controller.ts](../../../apps/api/src/attribution/attribution.controller.ts) (dòng 23) |
| `OP-7ac905e1d046` | `GET /api/v1/attribution/leads/:leadId` | [apps/api/src/attribution/attribution.controller.ts](../../../apps/api/src/attribution/attribution.controller.ts) (dòng 28) |
| `OP-0cf7e6976dac` | `POST /api/v1/attribution/leads/:leadId` | [apps/api/src/attribution/attribution.controller.ts](../../../apps/api/src/attribution/attribution.controller.ts) (dòng 43) |
| `OP-531b72db12a2` | `GET /api/v1/attribution/offline-jobs` | [apps/api/src/attribution/attribution.controller.ts](../../../apps/api/src/attribution/attribution.controller.ts) (dòng 52) |
| `OP-0d8cc108619d` | `POST /api/v1/attribution/offline-jobs/:id/retry` | [apps/api/src/attribution/attribution.controller.ts](../../../apps/api/src/attribution/attribution.controller.ts) (dòng 61) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
