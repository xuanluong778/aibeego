# Test design FLOW-059: Quản lý Thu - Chi & Tổng hợp Sổ quỹ Dòng tiền (`Finance`)

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-FINANCE`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-059-001](../flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md#tc-059-001) | P1 | Finance dashboard đúng nguồn | [TC-033-001](../flows/TD-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md#tc-033-001), [TC-035-001](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001) | Không ([]) |
| [TC-059-002](../flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md#tc-059-002) | P1 | Sales báo cáo net/refund | [TC-059-001](../flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md#tc-059-001) | Không ([]) |
| [TC-059-003](../flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md#tc-059-003) | P0 | Expense CRUD và quyền | [TC-059-001](../flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md#tc-059-001) | Không ([]) |
| [TC-059-004](../flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md#tc-059-004) | P0 | Biên thời gian/currency | [TC-059-001](../flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md#tc-059-001) | Không ([]) |
| [TC-059-005](../flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md#tc-059-005) | P1 | Không tự hạch toán chưa triển khai | [TC-059-001](../flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md#tc-059-001) | Không ([]) |
| [TC-059-101](../flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md#tc-059-101) | P0 | Contract báo cáo tách Dòng tiền, Doanh thu và Giá trị đơn và cấm phân trang | [TC-059-001](../flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md#tc-059-001) | Không ([]) |
| [TC-059-102](../flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md#tc-059-102) | P0 | Kiểm chứng Sales Reports và Finance bằng fixture tính trước không cắt lô tồn 50 | [TC-059-001](../flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md#tc-059-001) | Không ([]) |
| [TC-059-900](../flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md#tc-059-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-059-001](../flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md#tc-059-001) | Không ([]) |

<a id="tc-059-001"></a>

## TC-059-001 — Finance dashboard đúng nguồn

- **Phụ thuộc nghiệp vụ**: [TC-033-001](../flows/TD-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md#tc-033-001), [TC-035-001](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Payment completed dịch vụ và Expense biết trước; SalesPayment riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SERVICE-ORDER, FX-SALES, FX-FINANCE.
- **Isolation**: `runId/workerId/TC-059-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Đọc finance dashboard
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Doanh thu/chi phí đúng nguồn FinanceService; không cộng POS tùy tiện
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-059-002"></a>

## TC-059-002 — Sales báo cáo net/refund

- **Phụ thuộc nghiệp vụ**: [TC-059-001](../flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md#tc-059-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Bộ SalesOrder/payment/return phân bổ chuẩn
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SERVICE-ORDER, FX-SALES, FX-FINANCE.
- **Isolation**: `runId/workerId/TC-059-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Summary/export CSV
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Net revenue/COGS/profit đúng công thức độc lập và kỳ lọc
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-059-003"></a>

## TC-059-003 — Expense CRUD và quyền

- **Phụ thuộc nghiệp vụ**: [TC-059-001](../flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md#tc-059-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Owner; actor thiếu finance.expense; expense B
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SERVICE-ORDER, FX-SALES, FX-FINANCE.
- **Isolation**: `runId/workerId/TC-059-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Create/update/delete/đọc bằng từng actor
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chỉ đúng quyền/tenant đổi Expense; không xóa dữ liệu B
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-059-004"></a>

## TC-059-004 — Biên thời gian/currency

- **Phụ thuộc nghiệp vụ**: [TC-059-001](../flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md#tc-059-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Giao dịch trước/đúng/sau ngày; partial/refund
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SERVICE-ORDER, FX-SALES, FX-FINANCE.
- **Isolation**: `runId/workerId/TC-059-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Lọc date/branch; export
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không lệch timezone hoặc double count; số tiền làm tròn đúng contract
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-059-005"></a>

## TC-059-005 — Không tự hạch toán chưa triển khai

- **Phụ thuộc nghiệp vụ**: [TC-059-001](../flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md#tc-059-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Payout paid và kỳ công chốt nhưng chưa tạo Expense
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SERVICE-ORDER, FX-SALES, FX-FINANCE.
- **Isolation**: `runId/workerId/TC-059-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Đọc sổ chi/so dữ liệu nguồn
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không tuyên bố tự có khoản chi lương/affiliate; tránh expected tích hợp hư cấu
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-059-101"></a>

## TC-059-101 — Contract báo cáo tách Dòng tiền, Doanh thu và Giá trị đơn và cấm phân trang

- **Phụ thuộc nghiệp vụ**: [TC-059-001](../flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md#tc-059-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Đơn thu một phần, Payment đổi trạng thái REFUNDED, đơn COD chưa thu tiền, query chứa take/pageSize
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SERVICE-ORDER, FX-SALES, FX-FINANCE.
- **Isolation**: `runId/workerId/TC-059-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: DT (Bảng quyết định), RECON (Đối soát số liệu bằng oracle độc lập).
- **Nguồn đối chiếu**: [packages/shared/src/reporting-kpi-contract.ts](../../../packages/shared/src/reporting-kpi-contract.ts), [apps/api/src/finance/reporting-contract.service.ts](../../../apps/api/src/finance/reporting-contract.service.ts), [apps/api/src/finance/finance.service.ts](../../../apps/api/src/finance/finance.service.ts).
- **Mốc bổ sung**: 16/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Đọc contract và gọi evaluateCanonicalSnapshot với dữ liệu ranh giới 23:30 UTC+7
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Tách bạch Cash Flow, Recognized Revenue và Order Value; không trừ hai lần Payment REFUNDED; từ chối 400 nếu dùng take/pageSize cho tổng chỉ số
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-059-102"></a>

## TC-059-102 — Kiểm chứng Sales Reports và Finance bằng fixture tính trước không cắt lô tồn 50

- **Phụ thuộc nghiệp vụ**: [TC-059-001](../flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md#tc-059-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Fixture có 55 lô hết hạn, đơn hoàn một phần, chi phí Ads trùng AdDailyStat và đơn ngoài ranh giới múi giờ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SERVICE-ORDER, FX-SALES, FX-FINANCE.
- **Isolation**: `runId/workerId/TC-059-102/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: BVA (Giá trị biên), RECON (Đối soát số liệu bằng oracle độc lập).
- **Nguồn đối chiếu**: [packages/shared/src/reporting-kpi-contract.ts](../../../packages/shared/src/reporting-kpi-contract.ts), [apps/api/src/finance/reporting-contract.service.ts](../../../apps/api/src/finance/reporting-contract.service.ts), [apps/api/src/finance/finance.service.ts](../../../apps/api/src/finance/finance.service.ts).
- **Mốc bổ sung**: 16/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Chạy summary và getDashboard với expected tính tay trước khi thực thi
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- kpis.expiredBatches trả đúng 55 dù danh sách preview giữ 50; chi phí Ads không cộng trùng; tất cả tổng đối soát khớp bảng expected độc lập
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-059-900"></a>

## TC-059-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-059-001](../flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md#tc-059-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SERVICE-ORDER, FX-SALES, FX-FINANCE.
- **Isolation**: `runId/workerId/TC-059-900/attempt`; không truyền artifact sang case khác.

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
| `OP-9c820d0d03ed` | `GET /api/v1/finance/dashboard` | [apps/api/src/finance/finance.controller.ts](../../../apps/api/src/finance/finance.controller.ts) (dòng 50) |
| `OP-4915a0eb9f6b` | `GET /api/v1/finance/expenses` | [apps/api/src/finance/finance.controller.ts](../../../apps/api/src/finance/finance.controller.ts) (dòng 99) |
| `OP-4ac8cfa7de9e` | `POST /api/v1/finance/expenses` | [apps/api/src/finance/finance.controller.ts](../../../apps/api/src/finance/finance.controller.ts) (dòng 106) |
| `OP-11434bf8ecc0` | `PATCH /api/v1/finance/expenses/:id` | [apps/api/src/finance/finance.controller.ts](../../../apps/api/src/finance/finance.controller.ts) (dòng 113) |
| `OP-aa0a8b902585` | `DELETE /api/v1/finance/expenses/:id` | [apps/api/src/finance/finance.controller.ts](../../../apps/api/src/finance/finance.controller.ts) (dòng 124) |
| `OP-06a6c6ddf151` | `GET /api/v1/finance/transaction-events/contract` | [apps/api/src/finance/finance.controller.ts](../../../apps/api/src/finance/finance.controller.ts) (dòng 132) |
| `OP-efeee8aa76cd` | `GET /api/v1/finance/transaction-events` | [apps/api/src/finance/finance.controller.ts](../../../apps/api/src/finance/finance.controller.ts) (dòng 140) |
| `OP-671ca04ce61d` | `POST /api/v1/finance/transaction-events/normalize` | [apps/api/src/finance/finance.controller.ts](../../../apps/api/src/finance/finance.controller.ts) (dòng 148) |
| `OP-2b53360dad13` | `GET /api/v1/finance/metrics-contract` | [apps/api/src/finance/finance.controller.ts](../../../apps/api/src/finance/finance.controller.ts) (dòng 159) |
| `OP-832a95dda133` | `GET /api/v1/finance/metrics-contract/evaluate` | [apps/api/src/finance/finance.controller.ts](../../../apps/api/src/finance/finance.controller.ts) (dòng 167) |
| `OP-9b34e2fba098` | `GET /api/v1/sales/reports/summary` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 85) |
| `OP-6a2669e8e46f` | `GET /api/v1/sales/reports/export.csv` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 92) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
