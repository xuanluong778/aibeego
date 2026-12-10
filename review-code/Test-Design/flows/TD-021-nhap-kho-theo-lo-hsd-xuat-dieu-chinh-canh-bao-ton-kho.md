# Test design FLOW-021: Nhập Kho Theo Lô/HSD (FEFO), Xuất/Điều chỉnh & Cảnh báo Tồn kho

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-STOCK`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-021-001](../flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-001) | P1 | Nhập và xuất lô FEFO | [TC-017-001](../flows/TD-017-quan-ly-danh-muc-san-pham-ban-le.md#tc-017-001) | Không ([]) |
| [TC-021-002](../flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-002) | P1 | Không dùng lô hết hạn | [TC-021-001](../flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-001) | Không ([]) |
| [TC-021-003](../flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-003) | P1 | Hai lần xuất tranh chấp | [TC-021-001](../flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-001) | Không ([]) |
| [TC-021-004](../flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-004) | P1 | Điều chỉnh và cảnh báo | [TC-021-001](../flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-001) | Không ([]) |
| [TC-021-005](../flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-005) | P0 | Idempotency và quyền kho | [TC-021-001](../flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-001) | Không ([]) |
| [TC-021-101](../flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-101) | P0 | FEFO khi cùng hạn và lô không hạn | [TC-021-001](../flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-001) | Không ([]) |
| [TC-021-900](../flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-021-001](../flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-001) | Không ([]) |

<a id="tc-021-001"></a>

## TC-021-001 — Nhập và xuất lô FEFO

- **Phụ thuộc nghiệp vụ**: [TC-017-001](../flows/TD-017-quan-ly-danh-muc-san-pham-ban-le.md#tc-017-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Lô A hết hạn sớm, B muộn, C không hạn
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-STOCK.
- **Isolation**: `runId/workerId/TC-021-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Nhập; xuất lượng vượt lô A
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Trừ A trước B rồi C; movement và remaining cân bằng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-021-002"></a>

## TC-021-002 — Không dùng lô hết hạn

- **Phụ thuộc nghiệp vụ**: [TC-021-001](../flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Lô đã hết hạn và lô còn hạn cùng sản phẩm
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-STOCK.
- **Isolation**: `runId/workerId/TC-021-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Xuất vượt tồn còn hạn
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không lấy lô hết hạn; lỗi thiếu tồn không ghi movement dở
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-021-003"></a>

## TC-021-003 — Hai lần xuất tranh chấp

- **Phụ thuộc nghiệp vụ**: [TC-021-001](../flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Tồn 5; hai request xuất 4
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-STOCK.
- **Isolation**: `runId/workerId/TC-021-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Thực thi đồng thời
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không tồn âm; tối đa 1 request đủ tồn; tổng movement đúng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-021-004"></a>

## TC-021-004 — Điều chỉnh và cảnh báo

- **Phụ thuộc nghiệp vụ**: [TC-021-001](../flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Tồn tại minStock; lô gần expiry
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-STOCK.
- **Isolation**: `runId/workerId/TC-021-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Adjust rồi đọc alerts
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Cảnh báo đúng ngưỡng/ngày; không gộp sai branch
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-021-005"></a>

## TC-021-005 — Idempotency và quyền kho

- **Phụ thuộc nghiệp vụ**: [TC-021-001](../flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Cùng operationKey; staff không inventoryWrite
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-STOCK.
- **Isolation**: `runId/workerId/TC-021-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Replay inbound/outbound; thử actor thiếu quyền
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Một hiệu ứng cho replay; thiếu quyền không ghi kho
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-021-101"></a>

## TC-021-101 — FEFO khi cùng hạn và lô không hạn

- **Phụ thuộc nghiệp vụ**: [TC-021-001](../flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Bốn lô: A/B cùng hạn tương lai, A nhập trước B; C không hạn; D đã hết hạn; lượng mỗi lô 2
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-STOCK.
- **Isolation**: `runId/workerId/TC-021-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: DT (Bảng quyết định), RECON (Đối soát số liệu bằng oracle độc lập).
- **Nguồn đối chiếu**: [apps/api/src/sales/inventory.service.ts](../../../apps/api/src/sales/inventory.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Xuất 5 đơn vị trong ngày cố định
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Lấy A2, B2, C1; D không dùng; tồn còn C1 và D2; tổng movement xuất 5, không trộn branch
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-021-900"></a>

## TC-021-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-021-001](../flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-STOCK.
- **Isolation**: `runId/workerId/TC-021-900/attempt`; không truyền artifact sang case khác.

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
| `OP-b59bc43fd19c` | `POST /api/v1/sales/purchase-orders/:id/receive` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 302) |
| `OP-e114233f8522` | `GET /api/v1/sales/stock/batches` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 313) |
| `OP-6bc7643ae02a` | `GET /api/v1/sales/stock/movements` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 320) |
| `OP-beaa5a198616` | `GET /api/v1/sales/stock/alerts` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 330) |
| `OP-11f981bf59d3` | `POST /api/v1/sales/stock/inbound` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 354) |
| `OP-86edd2c9e501` | `POST /api/v1/sales/stock/outbound` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 361) |
| `OP-9ed79eb1deee` | `POST /api/v1/sales/stock/adjust` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 368) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E07-003](../SCENARIOS.md#tc-e07-003) | [TC-E07-002](../SCENARIOS.md#tc-e07-002) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E07-004](../SCENARIOS.md#tc-e07-004) | [TC-E07-003](../SCENARIOS.md#tc-e07-003) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
