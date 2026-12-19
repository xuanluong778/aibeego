# Test design FLOW-061: Báo cáo Tổng quan Điều hành (BI Dashboard), AI Report & Nhật ký Kiểm toán

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-FINANCE`, `FX-WORK`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-061-001](../flows/TD-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md#tc-061-001) | P1 | Báo cáo dữ liệu thật/trống | [TC-004-001](../flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md#tc-004-001) | Không ([]) |
| [TC-061-002](../flows/TD-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md#tc-061-002) | P0 | Scope và PII audit | [TC-061-001](../flows/TD-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md#tc-061-001) | Không ([]) |
| [TC-061-003](../flows/TD-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md#tc-061-003) | P1 | Đối chiếu nguồn KPI | [TC-061-001](../flows/TD-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md#tc-061-001) | Không ([]) |
| [TC-061-004](../flows/TD-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md#tc-061-004) | P1 | AI report lỗi | [TC-061-001](../flows/TD-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md#tc-061-001) | Không ([]) |
| [TC-061-005](../flows/TD-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md#tc-061-005) | P1 | Phân trang và audit thay đổi | [TC-061-001](../flows/TD-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md#tc-061-001) | Không ([]) |
| [TC-061-101](../flows/TD-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md#tc-061-101) | P1 | Đồng nhất kỳ đo múi giờ tổ chức và đếm lịch hẹn gốc trên Marketing và Funnel | [TC-061-001](../flows/TD-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md#tc-061-001) | Không ([]) |
| [TC-061-900](../flows/TD-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md#tc-061-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-061-001](../flows/TD-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md#tc-061-001) | Không ([]) |

<a id="tc-061-001"></a>

## TC-061-001 — Báo cáo dữ liệu thật/trống

- **Phụ thuộc nghiệp vụ**: [TC-004-001](../flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md#tc-004-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Một org có nguồn KPI chuẩn; một org trống
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-HRM, FX-STOCK, FX-SERVICE-ORDER, FX-WORKSPACE, FX-SALES, FX-WORK, FX-FINANCE.
- **Isolation**: `runId/workerId/TC-061-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Mở overview/reports/analytics
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Counts đúng nguồn; empty state không giả dữ liệu demo thành thực tế
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-061-002"></a>

## TC-061-002 — Scope và PII audit

- **Phụ thuộc nghiệp vụ**: [TC-061-001](../flows/TD-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md#tc-061-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Manager hạn scope; audit user/tenant khác
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-HRM, FX-STOCK, FX-SERVICE-ORDER, FX-WORKSPACE, FX-SALES, FX-WORK, FX-FINANCE.
- **Isolation**: `runId/workerId/TC-061-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Read reports/audit/export
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không dữ liệu vượt phạm vi; filter không bỏ kiểm tra quyền
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-061-003"></a>

## TC-061-003 — Đối chiếu nguồn KPI

- **Phụ thuộc nghiệp vụ**: [TC-061-001](../flows/TD-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md#tc-061-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Số sales/lead/LP độc lập biết trước
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-HRM, FX-STOCK, FX-SERVICE-ORDER, FX-WORKSPACE, FX-SALES, FX-WORK, FX-FINANCE.
- **Isolation**: `runId/workerId/TC-061-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. So widget với API nguồn đúng kỳ
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không cộng sai Finance/Sales hoặc trộn window/currency
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-061-004"></a>

## TC-061-004 — AI report lỗi

- **Phụ thuộc nghiệp vụ**: [TC-061-001](../flows/TD-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md#tc-061-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Facts hợp lệ; provider JSON sai/timeout
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-HRM, FX-STOCK, FX-SERVICE-ORDER, FX-WORKSPACE, FX-SALES, FX-WORK, FX-FINANCE.
- **Isolation**: `runId/workerId/TC-061-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Generate report nếu endpoint hỗ trợ
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không thay số liệu server bằng AI bịa; lỗi không đánh report ready giả
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-061-005"></a>

## TC-061-005 — Phân trang và audit thay đổi

- **Phụ thuộc nghiệp vụ**: [TC-061-001](../flows/TD-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md#tc-061-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Nhiều audit với cùng timestamp; update đã commit
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-HRM, FX-STOCK, FX-SERVICE-ORDER, FX-WORKSPACE, FX-SALES, FX-WORK, FX-FINANCE.
- **Isolation**: `runId/workerId/TC-061-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. List/filter theo entity/date
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không mất/lẫn bản ghi theo contract; actor/time/entity truy vết
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-061-101"></a>

## TC-061-101 — Đồng nhất kỳ đo múi giờ tổ chức và đếm lịch hẹn gốc trên Marketing và Funnel

- **Phụ thuộc nghiệp vụ**: [TC-061-001](../flows/TD-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md#tc-061-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Tổ chức TZ Asia/Ho_Chi_Minh; trùng sự kiện APPOINTMENT_BOOKED; lịch đổi rescheduledFromId và NO_SHOW
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-HRM, FX-STOCK, FX-SERVICE-ORDER, FX-WORKSPACE, FX-SALES, FX-WORK, FX-FINANCE.
- **Isolation**: `runId/workerId/TC-061-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: RECON (Đối soát số liệu bằng oracle độc lập), DT (Bảng quyết định).
- **Nguồn đối chiếu**: [packages/shared/src/sales-report-time.ts](../../../packages/shared/src/sales-report-time.ts), [apps/api/src/marketing/marketing.service.ts](../../../apps/api/src/marketing/marketing.service.ts), [apps/api/src/leads/funnel-analytics.service.ts](../../../apps/api/src/leads/funnel-analytics.service.ts), [apps/api/src/leads/leads.service.ts](../../../apps/api/src/leads/leads.service.ts).
- **Mốc bổ sung**: 16/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Chạy getCampaignReports, getAnalytics và getFunnelStats cùng khoảng custom
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Quy đổi ranh giới UTC theo salesReportTimezone thay vì setHours local; dedupe sự kiện trùng và loại lịch cha đã dời nhưng giữ NO_SHOW trong mẫu số
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-061-900"></a>

## TC-061-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-061-001](../flows/TD-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md#tc-061-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-HRM, FX-STOCK, FX-SERVICE-ORDER, FX-WORKSPACE, FX-SALES, FX-WORK, FX-FINANCE.
- **Isolation**: `runId/workerId/TC-061-900/attempt`; không truyền artifact sang case khác.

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
| `OP-e7ccaacedb46` | `GET /api/v1/attribution/metrics-contract` | [apps/api/src/attribution/attribution.controller.ts](../../../apps/api/src/attribution/attribution.controller.ts) (dòng 61) |
| `OP-2b53360dad13` | `GET /api/v1/finance/metrics-contract` | [apps/api/src/finance/finance.controller.ts](../../../apps/api/src/finance/finance.controller.ts) (dòng 159) |
| `OP-832a95dda133` | `GET /api/v1/finance/metrics-contract/evaluate` | [apps/api/src/finance/finance.controller.ts](../../../apps/api/src/finance/finance.controller.ts) (dòng 167) |
| `OP-7363bd3b83f3` | `GET /api/v1/hrm/audit` | [apps/api/src/hrm/hrm-audit.controller.ts](../../../apps/api/src/hrm/hrm-audit.controller.ts) (dòng 15) |
| `OP-aaa03f505811` | `GET /api/v1/landing-pages/overview` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 76) |
| `OP-5bf0c7d93446` | `GET /api/v1/landing-pages/analytics` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 94) |
| `OP-9b34e2fba098` | `GET /api/v1/sales/reports/summary` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 85) |
| `OP-6a2669e8e46f` | `GET /api/v1/sales/reports/export.csv` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 92) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
