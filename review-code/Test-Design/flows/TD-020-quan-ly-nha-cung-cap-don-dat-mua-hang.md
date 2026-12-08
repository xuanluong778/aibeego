# Test design FLOW-020: Quản lý Nhà cung cấp & Đơn Đặt Mua Hàng (Suppliers & Purchase Orders)

> Thiết kế 03/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-STOCK`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-020-001](../flows/TD-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md#tc-020-001) | P1 | Tạo PO và nhận hàng | [TC-017-001](../flows/TD-017-quan-ly-danh-muc-san-pham-ban-le.md#tc-017-001) | Không ([]) |
| [TC-020-002](../flows/TD-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md#tc-020-002) | P0 | Supplier/product chéo org | [TC-020-001](../flows/TD-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md#tc-020-001) | Không ([]) |
| [TC-020-003](../flows/TD-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md#tc-020-003) | P1 | Số lượng nhận vượt/âm | [TC-020-001](../flows/TD-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md#tc-020-001) | Không ([]) |
| [TC-020-004](../flows/TD-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md#tc-020-004) | P0 | Nhận trùng cùng operation | [TC-020-001](../flows/TD-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md#tc-020-001) | Không ([]) |
| [TC-020-005](../flows/TD-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md#tc-020-005) | P1 | PO chưa hợp lệ hoặc terminal | [TC-020-001](../flows/TD-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md#tc-020-001) | Không ([]) |
| [TC-020-900](../flows/TD-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md#tc-020-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-020-001](../flows/TD-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md#tc-020-001) | Không ([]) |

<a id="tc-020-001"></a>

## TC-020-001 — Tạo PO và nhận hàng

- **Phụ thuộc nghiệp vụ**: [TC-017-001](../flows/TD-017-quan-ly-danh-muc-san-pham-ban-le.md#tc-017-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Supplier/product/branch A; PO 10 sản phẩm
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-STOCK.
- **Isolation**: `runId/workerId/TC-020-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tạo PO; nhận 4 đơn vị
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Nhận đúng lượng; lot/movement tăng 4; số còn nhận đúng contract
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-020-002"></a>

## TC-020-002 — Supplier/product chéo org

- **Phụ thuộc nghiệp vụ**: [TC-020-001](../flows/TD-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md#tc-020-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: PO A tham chiếu supplier/product B
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-STOCK.
- **Isolation**: `runId/workerId/TC-020-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Create/receive
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không có PO/lot/movement chéo tenant
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-020-003"></a>

## TC-020-003 — Số lượng nhận vượt/âm

- **Phụ thuộc nghiệp vụ**: [TC-020-001](../flows/TD-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md#tc-020-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: PO còn 6; yêu cầu 7/0/âm ở các fixture riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-STOCK.
- **Isolation**: `runId/workerId/TC-020-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gửi receive
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Reject theo DTO/state; tồn không tăng sai
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-020-004"></a>

## TC-020-004 — Nhận trùng cùng operation

- **Phụ thuộc nghiệp vụ**: [TC-020-001](../flows/TD-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md#tc-020-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: PO và idempotency key riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-STOCK.
- **Isolation**: `runId/workerId/TC-020-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Receive đồng thời hai request trùng
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Một hiệu ứng kho; không tăng tồn hai lần
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-020-005"></a>

## TC-020-005 — PO chưa hợp lệ hoặc terminal

- **Phụ thuộc nghiệp vụ**: [TC-020-001](../flows/TD-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md#tc-020-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: PO trạng thái không được nhận
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-STOCK.
- **Isolation**: `runId/workerId/TC-020-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Receive rồi đọc chi tiết/lịch sử
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- State guard đúng; audit/lines không mồ côi
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-020-900"></a>

## TC-020-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-020-001](../flows/TD-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md#tc-020-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-STOCK.
- **Isolation**: `runId/workerId/TC-020-900/attempt`; không truyền artifact sang case khác.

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
| `OP-252edca6df31` | `GET /api/v1/sales/suppliers` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 267) |
| `OP-5a4291b747fa` | `POST /api/v1/sales/suppliers` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 274) |
| `OP-7bbbbed8c90e` | `GET /api/v1/sales/purchase-orders` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 281) |
| `OP-901a82379333` | `GET /api/v1/sales/purchase-orders/:id` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 288) |
| `OP-ca5e6cdd4687` | `POST /api/v1/sales/purchase-orders` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 295) |
| `OP-b59bc43fd19c` | `POST /api/v1/sales/purchase-orders/:id/receive` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 302) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
