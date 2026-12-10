# Test design FLOW-035: Xử lý Thanh toán Đơn Bán lẻ & Hoàn tiền Trực tiếp

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-SALES`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-035-001](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001) | P0 | Thu từng phần đến đủ | [TC-034-001](../flows/TD-034-tao-don-hang-ban-le-pos-online-voi-chiet-khau-dong-chiet-khau-.md#tc-034-001) | Không ([]) |
| [TC-035-002](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-002) | P0 | Hoàn tiền giới hạn | [TC-035-001](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001) | Không ([]) |
| [TC-035-003](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-003) | P0 | Idempotency thu/hoàn | [TC-035-001](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001) | Không ([]) |
| [TC-035-004](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-004) | P0 | Tiền không hợp lệ và quyền | [TC-035-001](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001) | Không ([]) |
| [TC-035-005](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-005) | P0 | Event tích hợp đúng nguồn | [TC-035-001](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001) | Không ([]) |
| [TC-035-101](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-101) | P0 | Refund đua lần collect tiếp theo | [TC-035-001](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001) | Không ([]) |
| [TC-035-102](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-102) | P0 | Collect vượt tổng đơn bị từ chối | [TC-035-001](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001) | Không ([]) |
| [TC-035-900](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-035-001](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001) | Không ([]) |

<a id="tc-035-001"></a>

## TC-035-001 — Thu từng phần đến đủ

- **Phụ thuộc nghiệp vụ**: [TC-034-001](../flows/TD-034-tao-don-hang-ban-le-pos-online-voi-chiet-khau-dong-chiet-khau-.md#tc-034-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: SalesOrder total 200000; chưa thu
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SALES.
- **Isolation**: `runId/workerId/TC-035-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Thu 50000 rồi 150000 trong cùng case
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- PARTIAL rồi PAID; amountDue về 0; ledger/payment history khớp
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-035-002"></a>

## TC-035-002 — Hoàn tiền giới hạn

- **Phụ thuộc nghiệp vụ**: [TC-035-001](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Đơn đã thu 200000; đã hoàn 50000
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SALES.
- **Isolation**: `runId/workerId/TC-035-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Refund <=150000 và >150000 ở fixture riêng
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Cho số khả dụng; chặn vượt; net paid/status đúng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-035-003"></a>

## TC-035-003 — Idempotency thu/hoàn

- **Phụ thuộc nghiệp vụ**: [TC-035-001](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Request key trùng với amount như nhau/khác nhau
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SALES.
- **Isolation**: `runId/workerId/TC-035-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Replay hoặc gọi đồng thời
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Một hiệu ứng cho cùng thao tác; key dùng nội dung khác bị kiểm soát
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-035-004"></a>

## TC-035-004 — Tiền không hợp lệ và quyền

- **Phụ thuộc nghiệp vụ**: [TC-035-001](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Amount <=0; staff không refund; order B
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SALES.
- **Isolation**: `runId/workerId/TC-035-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Collect/refund từng trường hợp
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không ghi SalesPayment trái quyền; không thay amountDue của B
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-035-005"></a>

## TC-035-005 — Event tích hợp đúng nguồn

- **Phụ thuộc nghiệp vụ**: [TC-035-001](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Payment thành công và payment bị reject
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SALES.
- **Isolation**: `runId/workerId/TC-035-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Thu tiền; xem audit/integration event
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chỉ nghiệp vụ đã lưu phát nguồn phù hợp; không phát task cho payment lỗi
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-035-101"></a>

## TC-035-101 — Refund đua lần collect tiếp theo

- **Phụ thuộc nghiệp vụ**: [TC-035-001](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Đơn total200000 đã thu100000; collect100000 và refund50000 với hai key riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SALES.
- **Isolation**: `runId/workerId/TC-035-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: CONC (Tranh chấp đồng thời), RECON (Đối soát số liệu bằng oracle độc lập).
- **Nguồn đối chiếu**: [apps/api/src/sales/payment.service.ts](../../../apps/api/src/sales/payment.service.ts), [apps/api/src/sales/sales.service.ts](../../../apps/api/src/sales/sales.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Gửi đồng thời; đọc tất cả payments/refunds và summary
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Cả hai thao tác hợp lệ khi tuần tự hóa dưới khóa; net thực thu150000, amountDue50000; status PARTIAL nếu collect cuối hoặc PARTIALLY_REFUNDED nếu refund cuối theo hàm derive tương ứng; không mất update
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-035-102"></a>

## TC-035-102 — Collect vượt tổng đơn bị từ chối

- **Phụ thuộc nghiệp vụ**: [TC-035-001](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Đơn total200000 đã thu150000; ba fixture thu thêm49999,50000,50001
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SALES.
- **Isolation**: `runId/workerId/TC-035-102/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: BVA (Giá trị biên), RECON (Đối soát số liệu bằng oracle độc lập).
- **Nguồn đối chiếu**: [apps/api/src/sales/payment.service.ts](../../../apps/api/src/sales/payment.service.ts), [apps/api/src/sales/sales.service.ts](../../../apps/api/src/sales/sales.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Gọi addPayment qua HTTP rồi đọc payments/order
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- 49999 và50000 được nhận, net lần lượt199999/200000; 50001 bị reject trước ghi payment/audit thành công; không dùng UI amountRefundable để suy giới hạn API refund
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-035-900"></a>

## TC-035-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-035-001](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SALES.
- **Isolation**: `runId/workerId/TC-035-900/attempt`; không truyền artifact sang case khác.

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
| `OP-cdb9b8db8649` | `GET /api/v1/sales/orders/:id/payments` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 158) |
| `OP-2b775f0c2641` | `POST /api/v1/sales/orders/:id/payments` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 165) |
| `OP-846802215529` | `POST /api/v1/sales/orders/:id/refunds` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 176) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E02-007](../SCENARIOS.md#tc-e02-007) | [TC-E02-006](../SCENARIOS.md#tc-e02-006) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
