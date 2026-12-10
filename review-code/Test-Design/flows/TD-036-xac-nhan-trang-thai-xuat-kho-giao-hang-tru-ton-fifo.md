# Test design FLOW-036: Xác nhận Trạng thái, Xuất kho Giao hàng & Trừ tồn FEFO (`Export`)

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-SALES`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-036-001](../flows/TD-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md#tc-036-001) | P0 | Xuất đơn theo FEFO | [TC-034-001](../flows/TD-034-tao-don-hang-ban-le-pos-online-voi-chiet-khau-dong-chiet-khau-.md#tc-034-001), [TC-021-001](../flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-001) | Không ([]) |
| [TC-036-002](../flows/TD-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md#tc-036-002) | P0 | Thiếu tồn hoặc state sai | [TC-036-001](../flows/TD-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md#tc-036-001) | Không ([]) |
| [TC-036-003](../flows/TD-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md#tc-036-003) | P0 | Export lặp/đồng thời | [TC-036-001](../flows/TD-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md#tc-036-001) | Không ([]) |
| [TC-036-004](../flows/TD-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md#tc-036-004) | P0 | Chuyển trạng thái vận hành | [TC-036-001](../flows/TD-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md#tc-036-001) | Không ([]) |
| [TC-036-005](../flows/TD-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md#tc-036-005) | P0 | Quyền và branch/tenant | [TC-036-001](../flows/TD-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md#tc-036-001) | Không ([]) |
| [TC-036-900](../flows/TD-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md#tc-036-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-036-001](../flows/TD-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md#tc-036-001) | Không ([]) |

<a id="tc-036-001"></a>

## TC-036-001 — Xuất đơn theo FEFO

- **Phụ thuộc nghiệp vụ**: [TC-034-001](../flows/TD-034-tao-don-hang-ban-le-pos-online-voi-chiet-khau-dong-chiet-khau-.md#tc-034-001), [TC-021-001](../flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Đơn CONFIRMED/READY hợp lệ; 3 lô khác hạn
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SALES.
- **Isolation**: `runId/workerId/TC-036-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Export đúng lượng
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Movement và lot allocations đúng; exportedAt/By lưu; không xuất lô hết hạn
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-036-002"></a>

## TC-036-002 — Thiếu tồn hoặc state sai

- **Phụ thuộc nghiệp vụ**: [TC-036-001](../flows/TD-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md#tc-036-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Đơn chưa được phép xuất hoặc thiếu một SKU
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SALES.
- **Isolation**: `runId/workerId/TC-036-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Export
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Reject nguyên vẹn nghiệp vụ; không trừ một phần rồi để dở
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-036-003"></a>

## TC-036-003 — Export lặp/đồng thời

- **Phụ thuộc nghiệp vụ**: [TC-036-001](../flows/TD-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md#tc-036-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Đơn chưa xuất; cùng operationKey
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SALES.
- **Isolation**: `runId/workerId/TC-036-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Hai export cùng lúc
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Một lần trừ kho; một chứng từ theo idempotency; không tồn âm
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-036-004"></a>

## TC-036-004 — Chuyển trạng thái vận hành

- **Phụ thuộc nghiệp vụ**: [TC-036-001](../flows/TD-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md#tc-036-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Đơn có trạng thái terminal/đang giao
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SALES.
- **Isolation**: `runId/workerId/TC-036-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gửi transition được phép và bị cấm
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chỉ transition theo service; không bypass bằng PATCH dữ liệu trực tiếp
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-036-005"></a>

## TC-036-005 — Quyền và branch/tenant

- **Phụ thuộc nghiệp vụ**: [TC-036-001](../flows/TD-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md#tc-036-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Order A branch1; stock branch2/B
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SALES.
- **Isolation**: `runId/workerId/TC-036-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Export bằng actor/stock sai phạm vi
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không lấy tồn sai branch/org; cost/allocations không lộ trái quyền
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-036-900"></a>

## TC-036-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-036-001](../flows/TD-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md#tc-036-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-STOCK, FX-SALES.
- **Isolation**: `runId/workerId/TC-036-900/attempt`; không truyền artifact sang case khác.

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
| `OP-fdcb44499845` | `POST /api/v1/sales/orders/:id/status` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 140) |
| `OP-daa91804a353` | `POST /api/v1/sales/orders/:id/export` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 151) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E02-008](../SCENARIOS.md#tc-e02-008) | [TC-E02-007](../SCENARIOS.md#tc-e02-007) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
