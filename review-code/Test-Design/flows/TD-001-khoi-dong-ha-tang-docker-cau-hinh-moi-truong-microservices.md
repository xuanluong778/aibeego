# Test design FLOW-001: Khởi động Hạ tầng Docker, Cấu hình Môi trường & Microservices

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-INFRA`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-001-001](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-001) | P1 | Khởi động stack test sạch | Không ([]) | Không ([]) |
| [TC-001-002](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-002) | P1 | Database chưa sẵn sàng | [TC-001-001](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-001) | Không ([]) |
| [TC-001-003](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-003) | P1 | Redis lỗi và phục hồi | [TC-001-001](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-001) | Không ([]) |
| [TC-001-004](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-004) | P1 | Proxy và file riêng tư | [TC-001-001](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-001) | Không ([]) |
| [TC-001-005](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-005) | P1 | Hai lượt chạy độc lập | [TC-001-001](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-001) | Không ([]) |
| [TC-001-101](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-101) | P0 | Liveness khác readiness khi mất dependency | [TC-001-001](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-001) | Không ([]) |
| [TC-001-102](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-102) | P0 | Heartbeat worker không quyết định ready | [TC-001-001](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-001) | Không ([]) |
| [TC-001-900](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-001-001](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-001) | Không ([]) |

<a id="tc-001-001"></a>

## TC-001-001 — Khởi động stack test sạch

- **Phụ thuộc nghiệp vụ**: Không ([]).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Postgres/Redis/API/web/worker trong network và volume riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-INFRA.
- **Isolation**: `runId/workerId/TC-001-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Khởi động đúng compose profile; gọi health/ready
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Dịch vụ ready theo healthcheck; web/API truy cập được; không dùng volume hiện hữu
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-001-002"></a>

## TC-001-002 — Database chưa sẵn sàng

- **Phụ thuộc nghiệp vụ**: [TC-001-001](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: DB test bị chặn kết nối
- **Fixture đã resolve theo thứ tự dựng**: FX-INFRA.
- **Isolation**: `runId/workerId/TC-001-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Khởi động API rồi phục hồi DB
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Readiness phản ánh chưa sẵn sàng; lỗi có correlation; không trả thành công giả
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-001-003"></a>

## TC-001-003 — Redis lỗi và phục hồi

- **Phụ thuộc nghiệp vụ**: [TC-001-001](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Queue test có một job chưa xử lý
- **Fixture đã resolve theo thứ tự dựng**: FX-INFRA.
- **Isolation**: `runId/workerId/TC-001-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Ngắt Redis; nối lại; khởi động lại worker
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Job không bị xử lý hai lần; không mất bản ghi đã xác nhận
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-001-004"></a>

## TC-001-004 — Proxy và file riêng tư

- **Phụ thuộc nghiệp vụ**: [TC-001-001](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Một upload test và một public page
- **Fixture đã resolve theo thứ tự dựng**: FX-INFRA.
- **Isolation**: `runId/workerId/TC-001-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gọi API/uploads/socket qua proxy; tải upload không token
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Đúng upstream/prefix; file riêng tư không bị đọc công khai
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-001-005"></a>

## TC-001-005 — Hai lượt chạy độc lập

- **Phụ thuộc nghiệp vụ**: [TC-001-001](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Hai stack namespace A/B
- **Fixture đã resolve theo thứ tự dựng**: FX-INFRA.
- **Isolation**: `runId/workerId/TC-001-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Dừng/xóa stack A; kiểm tra B
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Stack B và dữ liệu B nguyên vẹn; cleanup không tác động môi trường ngoài
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-001-101"></a>

## TC-001-101 — Liveness khác readiness khi mất dependency

- **Phụ thuộc nghiệp vụ**: [TC-001-001](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: API process còn chạy; lần lượt DB down, Redis down, cả hai up
- **Fixture đã resolve theo thứ tự dựng**: FX-INFRA.
- **Isolation**: `runId/workerId/TC-001-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: DT (Bảng quyết định), FI (Tiêm lỗi và phục hồi).
- **Nguồn đối chiếu**: [apps/api/src/health/health.controller.ts](../../../apps/api/src/health/health.controller.ts), [apps/api/src/health/health.service.ts](../../../apps/api/src/health/health.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Gọi GET /api/v1/health và GET /api/v1/ready ở từng fixture
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- health trả 200/status ok; ready trả 503/not_ready khi một dependency down, 200/ready khi cả hai up; checks phản ánh từng dependency
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-001-102"></a>

## TC-001-102 — Heartbeat worker không quyết định ready

- **Phụ thuộc nghiệp vụ**: [TC-001-001](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: DB/Redis up; clock cố định; heartbeat có age 119999, 120000, 120001 ms hoặc thiếu/sai số
- **Fixture đã resolve theo thứ tự dựng**: FX-INFRA.
- **Isolation**: `runId/workerId/TC-001-102/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: BVA (Giá trị biên), DT (Bảng quyết định).
- **Nguồn đối chiếu**: [apps/api/src/health/health.controller.ts](../../../apps/api/src/health/health.controller.ts), [apps/api/src/health/health.service.ts](../../../apps/api/src/health/health.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Gọi ready cho từng giá trị riêng
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- worker chỉ true với age 119999; các biến thể còn lại false; ready vẫn 200 khi DB/Redis up
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-001-900"></a>

## TC-001-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-001-001](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-INFRA.
- **Isolation**: `runId/workerId/TC-001-900/attempt`; không truyền artifact sang case khác.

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
| `OP-da9640082252` | `GET /api/v1/health` | [apps/api/src/health/health.controller.ts](../../../apps/api/src/health/health.controller.ts) (dòng 10) |
| `OP-2762e7231c92` | `GET /api/v1/ready` | [apps/api/src/health/health.controller.ts](../../../apps/api/src/health/health.controller.ts) (dòng 21) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
