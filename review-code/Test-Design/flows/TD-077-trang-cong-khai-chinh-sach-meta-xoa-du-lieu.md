# Test design FLOW-077: Trang giới thiệu, chính sách, Meta thu hồi quyền và xóa dữ liệu

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-PUBLIC`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-077-001](../flows/TD-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md#tc-077-001) | P0 | Trang public và liên kết chính sách | [TC-001-001](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-001) | Không ([]) |
| [TC-077-002](../flows/TD-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md#tc-077-002) | P1 | Meta callback ký đúng | [TC-077-001](../flows/TD-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md#tc-077-001) | Không ([]) |
| [TC-077-003](../flows/TD-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md#tc-077-003) | P1 | Chữ ký sai/thiếu/replay | [TC-077-001](../flows/TD-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md#tc-077-001) | Không ([]) |
| [TC-077-004](../flows/TD-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md#tc-077-004) | P0 | Status code không có/khác user | [TC-077-001](../flows/TD-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md#tc-077-001) | Không ([]) |
| [TC-077-005](../flows/TD-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md#tc-077-005) | P0 | Phạm vi xóa dữ liệu Meta | [TC-077-001](../flows/TD-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md#tc-077-001) | Không ([]) |
| [TC-077-900](../flows/TD-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md#tc-077-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-077-001](../flows/TD-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md#tc-077-001) | Không ([]) |

<a id="tc-077-001"></a>

## TC-077-001 — Trang public và liên kết chính sách

- **Phụ thuộc nghiệp vụ**: [TC-001-001](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Không đăng nhập; web test origin
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-PUBLIC.
- **Isolation**: `runId/workerId/TC-077-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Mở home/privacy/terms/Facebook hướng dẫn
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Trang tải được; link đích đúng; không có dữ liệu riêng tư tenant
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-077-002"></a>

## TC-077-002 — Meta callback ký đúng

- **Phụ thuộc nghiệp vụ**: [TC-077-001](../flows/TD-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md#tc-077-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Signed request bằng app secret test; FB data test
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-PUBLIC.
- **Isolation**: `runId/workerId/TC-077-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Deauthorize/data-deletion
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Xử lý dữ liệu tích hợp theo handler; trả confirmation code/status URL hợp lệ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-077-003"></a>

## TC-077-003 — Chữ ký sai/thiếu/replay

- **Phụ thuộc nghiệp vụ**: [TC-077-001](../flows/TD-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md#tc-077-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Payload giả và request lặp ở fixture riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-PUBLIC.
- **Isolation**: `runId/workerId/TC-077-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Callback từng trường hợp
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Giả mạo không xóa dữ liệu; replay đúng idempotency; không leak secret
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-077-004"></a>

## TC-077-004 — Status code không có/khác user

- **Phụ thuộc nghiệp vụ**: [TC-077-001](../flows/TD-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md#tc-077-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Confirmation code unknown và completed
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-PUBLIC.
- **Isolation**: `runId/workerId/TC-077-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Mở page/API status
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chỉ trạng thái công khai được phép; không lộ token/PII hoặc thông tin SaaS account
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-077-005"></a>

## TC-077-005 — Phạm vi xóa dữ liệu Meta

- **Phụ thuộc nghiệp vụ**: [TC-077-001](../flows/TD-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md#tc-077-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: User có FB integration và dữ liệu SaaS khác
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-PUBLIC.
- **Isolation**: `runId/workerId/TC-077-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Data-deletion; so snapshot
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Xóa/ẩn danh đúng dữ liệu tích hợp theo service; không tự đồng nhất với xóa cả tenant
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-077-900"></a>

## TC-077-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-077-001](../flows/TD-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md#tc-077-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-PUBLIC.
- **Isolation**: `runId/workerId/TC-077-900/attempt`; không truyền artifact sang case khác.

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
| `OP-bcbbc290f516` | `POST /api/v1/auto-post/facebook/deauthorize` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 268) |
| `OP-8788a0a71cd8` | `POST /api/v1/auto-post/facebook/data-deletion` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 284) |
| `OP-95ba4f55e6db` | `GET /api/v1/auto-post/facebook/data-deletion/status/:code` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 297) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
