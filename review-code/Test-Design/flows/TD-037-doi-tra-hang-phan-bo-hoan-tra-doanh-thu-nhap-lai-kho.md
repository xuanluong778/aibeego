# Test design FLOW-037: Đổi Trả Hàng, Phân bổ Hoàn trả Doanh thu (`AllocationSnapshot`) & Nhập lại Kho

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-SALES`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-037-001](../flows/TD-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md#tc-037-001) | P0 | Preview và trả một phần | [TC-035-001](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001), [TC-036-001](../flows/TD-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md#tc-036-001) | Không ([]) |
| [TC-037-002](../flows/TD-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md#tc-037-002) | P0 | Trả vượt hoặc trả lại hàng đã trả | [TC-037-001](../flows/TD-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md#tc-037-001) | Không ([]) |
| [TC-037-003](../flows/TD-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md#tc-037-003) | P0 | Hoàn một phần/toàn bộ | [TC-037-001](../flows/TD-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md#tc-037-001) | Không ([]) |
| [TC-037-004](../flows/TD-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md#tc-037-004) | P0 | Retry và hai phiếu tranh số lượng | [TC-037-001](../flows/TD-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md#tc-037-001) | Không ([]) |
| [TC-037-005](../flows/TD-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md#tc-037-005) | P0 | Quyền và hàng không nhập lại | [TC-037-001](../flows/TD-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md#tc-037-001) | Không ([]) |
| [TC-037-101](../flows/TD-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md#tc-037-101) | P0 | Phân bổ phần lẻ không mất cent | [TC-037-001](../flows/TD-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md#tc-037-001) | Không ([]) |
| [TC-037-900](../flows/TD-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md#tc-037-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-037-001](../flows/TD-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md#tc-037-001) | Không ([]) |

<a id="tc-037-001"></a>

## TC-037-001 — Preview và trả một phần

- **Phụ thuộc nghiệp vụ**: [TC-035-001](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001), [TC-036-001](../flows/TD-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md#tc-036-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Đơn xuất 2 dòng có line/order discount và ship
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SALES.
- **Isolation**: `runId/workerId/TC-037-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Preview trả 1 phần; confirm
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- AllocationSnapshot/doanh thu hoàn/kho theo phép tính độc lập; preview chưa mutation
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-037-002"></a>

## TC-037-002 — Trả vượt hoặc trả lại hàng đã trả

- **Phụ thuộc nghiệp vụ**: [TC-037-001](../flows/TD-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md#tc-037-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Đơn đã trả một số lượng biết trước
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SALES.
- **Isolation**: `runId/workerId/TC-037-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Preview/confirm lượng vượt còn lại
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Reject; không cộng tồn/hoàn tiền quá mức
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-037-003"></a>

## TC-037-003 — Hoàn một phần/toàn bộ

- **Phụ thuộc nghiệp vụ**: [TC-037-001](../flows/TD-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md#tc-037-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Đơn riêng cho từng biến thể
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SALES.
- **Isolation**: `runId/workerId/TC-037-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Trả phần còn lại; đọc SalesOrder
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- PARTIALLY_RETURNED/RETURNED đúng; lịch sử không mất
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-037-004"></a>

## TC-037-004 — Retry và hai phiếu tranh số lượng

- **Phụ thuộc nghiệp vụ**: [TC-037-001](../flows/TD-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md#tc-037-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Hai return cùng lấy lượng cuối
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SALES.
- **Isolation**: `runId/workerId/TC-037-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Confirm đồng thời/replay key
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không vượt tổng đã bán; một hiệu ứng cho key trùng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-037-005"></a>

## TC-037-005 — Quyền và hàng không nhập lại

- **Phụ thuộc nghiệp vụ**: [TC-037-001](../flows/TD-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md#tc-037-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Return có/không restock; actor trái quyền/tenant
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SALES.
- **Isolation**: `runId/workerId/TC-037-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Confirm từng trường hợp
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Restock theo lựa chọn hợp lệ; không nhập sai org hoặc lộ giá vốn
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-037-101"></a>

## TC-037-101 — Phân bổ phần lẻ không mất cent

- **Phụ thuộc nghiệp vụ**: [TC-037-001](../flows/TD-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md#tc-037-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Order subtotal3, discount1, ship0,total2,paid2; ba dòng giá1 qty1; return cả ba theo thứ tự L1,L2,L3
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SALES.
- **Isolation**: `runId/workerId/TC-037-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: BVA (Giá trị biên), RECON (Đối soát số liệu bằng oracle độc lập).
- **Nguồn đối chiếu**: [apps/api/src/sales/sales-return-allocation.util.ts](../../../apps/api/src/sales/sales-return-allocation.util.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Preview return; tính expected bằng bảng số thập phân độc lập
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Tổng discountShare=1, merchandise=3, revenueReversal=2; share L1=0.34,L2=0.33,L3=0.33 do largest remainder và tie giữ thứ tự; không dùng chính allocatePartialReturn để tính expected
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-037-900"></a>

## TC-037-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-037-001](../flows/TD-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md#tc-037-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SALES.
- **Isolation**: `runId/workerId/TC-037-900/attempt`; không truyền artifact sang case khác.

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
| `OP-8e08b118b34b` | `POST /api/v1/sales/returns/preview` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 187) |
| `OP-bc012199dd96` | `POST /api/v1/sales/returns` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 194) |
| `OP-9d30dc7751dd` | `GET /api/v1/sales/returns` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 201) |
| `OP-6f5479cd20d1` | `GET /api/v1/sales/returns/:id` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 208) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E02-009](../SCENARIOS.md#tc-e02-009) | [TC-E02-008](../SCENARIOS.md#tc-e02-008) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
