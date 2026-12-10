# Test design FLOW-018: Nhập Sản phẩm Hàng loạt từ Excel & Đồng bộ Cửa hàng WooCommerce

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-CATALOG`, `FX-PROVIDERS`, `FX-FILES`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-018-001](../flows/TD-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md#tc-018-001) | P1 | Import CSV/XLSX hợp lệ | [TC-017-001](../flows/TD-017-quan-ly-danh-muc-san-pham-ban-le.md#tc-017-001) | Không ([]) |
| [TC-018-002](../flows/TD-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md#tc-018-002) | P0 | Dòng sai và file không hợp lệ | [TC-018-001](../flows/TD-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md#tc-018-001) | Không ([]) |
| [TC-018-003](../flows/TD-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md#tc-018-003) | P0 | Confirm/retry chống trùng | [TC-018-001](../flows/TD-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md#tc-018-001) | Không ([]) |
| [TC-018-004](../flows/TD-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md#tc-018-004) | P0 | WooCommerce SSRF | [TC-018-001](../flows/TD-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md#tc-018-001) | Không ([]) |
| [TC-018-005](../flows/TD-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md#tc-018-005) | P0 | WooCommerce tenant và mapping | [TC-018-001](../flows/TD-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md#tc-018-001) | Không ([]) |
| [TC-018-900](../flows/TD-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md#tc-018-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-018-001](../flows/TD-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md#tc-018-001) | Không ([]) |

<a id="tc-018-001"></a>

## TC-018-001 — Import CSV/XLSX hợp lệ

- **Phụ thuộc nghiệp vụ**: [TC-017-001](../flows/TD-017-quan-ly-danh-muc-san-pham-ban-le.md#tc-017-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: File mẫu 3 SKU mới và 1 SKU cập nhật
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG.
- **Isolation**: `runId/workerId/TC-018-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Upload; preview; confirm/process
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Đúng 4 kết quả theo mapping; trạng thái job/report rõ; chưa confirm chưa ghi sản phẩm
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-018-002"></a>

## TC-018-002 — Dòng sai và file không hợp lệ

- **Phụ thuộc nghiệp vụ**: [TC-018-001](../flows/TD-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md#tc-018-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Thiếu cột; SKU trùng; giá âm; file quá hạn mức
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG.
- **Isolation**: `runId/workerId/TC-018-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Preview từng file độc lập
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Báo đúng dòng/cột; không áp một phần ngoài chế độ được công bố
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-018-003"></a>

## TC-018-003 — Confirm/retry chống trùng

- **Phụ thuộc nghiệp vụ**: [TC-018-001](../flows/TD-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md#tc-018-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Import đã xử lý hoặc worker lỗi giữa chừng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG.
- **Isolation**: `runId/workerId/TC-018-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Confirm lặp; retry cùng importId
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không nhân đôi SKU/rows; kết quả cuối kiểm chứng được
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-018-004"></a>

## TC-018-004 — WooCommerce SSRF

- **Phụ thuộc nghiệp vụ**: [TC-018-001](../flows/TD-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md#tc-018-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: URL localhost/private/redirect sang private
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG.
- **Isolation**: `runId/workerId/TC-018-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Connect/category-url/import
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không truy cập nội mạng; không gửi credential sang host redirect lạ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-018-005"></a>

## TC-018-005 — WooCommerce tenant và mapping

- **Phụ thuộc nghiệp vụ**: [TC-018-001](../flows/TD-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md#tc-018-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: A/B có connection; stub phân trang sản phẩm
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG.
- **Isolation**: `runId/workerId/TC-018-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. A import từ connection A; thử B
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Mapping/idempotency đúng; connection B không được dùng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-018-900"></a>

## TC-018-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-018-001](../flows/TD-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md#tc-018-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG.
- **Isolation**: `runId/workerId/TC-018-900/attempt`; không truyền artifact sang case khác.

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
| `OP-c3ab60e1223a` | `GET /api/v1/sales/product-imports/template` | [apps/api/src/sales/product-import.controller.ts](../../../apps/api/src/sales/product-import.controller.ts) (dòng 42) |
| `OP-05faa16f8d1c` | `GET /api/v1/sales/product-imports` | [apps/api/src/sales/product-import.controller.ts](../../../apps/api/src/sales/product-import.controller.ts) (dòng 64) |
| `OP-75e5e4395d72` | `POST /api/v1/sales/product-imports` | [apps/api/src/sales/product-import.controller.ts](../../../apps/api/src/sales/product-import.controller.ts) (dòng 69) |
| `OP-bf3203c4d5bd` | `GET /api/v1/sales/product-imports/:id` | [apps/api/src/sales/product-import.controller.ts](../../../apps/api/src/sales/product-import.controller.ts) (dòng 90) |
| `OP-a3bbd5223102` | `GET /api/v1/sales/product-imports/:id/rows` | [apps/api/src/sales/product-import.controller.ts](../../../apps/api/src/sales/product-import.controller.ts) (dòng 95) |
| `OP-95f11c6e3e33` | `GET /api/v1/sales/product-imports/:id/report.csv` | [apps/api/src/sales/product-import.controller.ts](../../../apps/api/src/sales/product-import.controller.ts) (dòng 104) |
| `OP-74661f603b74` | `POST /api/v1/sales/product-imports/:id/preview` | [apps/api/src/sales/product-import.controller.ts](../../../apps/api/src/sales/product-import.controller.ts) (dòng 115) |
| `OP-902877d14ce2` | `POST /api/v1/sales/product-imports/:id/confirm` | [apps/api/src/sales/product-import.controller.ts](../../../apps/api/src/sales/product-import.controller.ts) (dòng 124) |
| `OP-59c0cdb62536` | `POST /api/v1/sales/product-imports/:id/process` | [apps/api/src/sales/product-import.controller.ts](../../../apps/api/src/sales/product-import.controller.ts) (dòng 133) |
| `OP-b7e14feb3479` | `POST /api/v1/sales/product-imports/:id/retry` | [apps/api/src/sales/product-import.controller.ts](../../../apps/api/src/sales/product-import.controller.ts) (dòng 138) |
| `OP-973c84309251` | `GET /api/v1/sales/woocommerce` | [apps/api/src/sales/woocommerce.controller.ts](../../../apps/api/src/sales/woocommerce.controller.ts) (dòng 34) |
| `OP-b8d9aaae9521` | `POST /api/v1/sales/woocommerce` | [apps/api/src/sales/woocommerce.controller.ts](../../../apps/api/src/sales/woocommerce.controller.ts) (dòng 38) |
| `OP-501ef6d70840` | `GET /api/v1/sales/woocommerce/:id/categories` | [apps/api/src/sales/woocommerce.controller.ts](../../../apps/api/src/sales/woocommerce.controller.ts) (dòng 42) |
| `OP-f6c4a54ba9a6` | `POST /api/v1/sales/woocommerce/:id/category-url` | [apps/api/src/sales/woocommerce.controller.ts](../../../apps/api/src/sales/woocommerce.controller.ts) (dòng 49) |
| `OP-3be3a551083c` | `GET /api/v1/sales/woocommerce/:id/products` | [apps/api/src/sales/woocommerce.controller.ts](../../../apps/api/src/sales/woocommerce.controller.ts) (dòng 57) |
| `OP-2ba927bf8c22` | `POST /api/v1/sales/woocommerce/:id/import` | [apps/api/src/sales/woocommerce.controller.ts](../../../apps/api/src/sales/woocommerce.controller.ts) (dòng 65) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
