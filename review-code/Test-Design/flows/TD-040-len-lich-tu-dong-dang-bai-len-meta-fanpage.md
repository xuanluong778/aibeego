# Test design FLOW-040: Lên lịch & Tự động Đăng bài lên Meta Fanpage (`Auto-Post`)

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-CONTENT`, `FX-MESSAGING`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-040-001](../flows/TD-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md#tc-040-001) | P1 | Nháp rồi đăng Fanpage | [TC-013-001](../flows/TD-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md#tc-013-001), [TC-038-001](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-001) | Không ([]) |
| [TC-040-002](../flows/TD-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md#tc-040-002) | P1 | Hẹn lịch và hủy | [TC-040-001](../flows/TD-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md#tc-040-001) | Không ([]) |
| [TC-040-003](../flows/TD-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md#tc-040-003) | P0 | Một page lỗi token | [TC-040-001](../flows/TD-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md#tc-040-001) | Không ([]) |
| [TC-040-004](../flows/TD-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md#tc-040-004) | P0 | Sửa/xóa/quyền nội dung | [TC-040-001](../flows/TD-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md#tc-040-001) | Không ([]) |
| [TC-040-005](../flows/TD-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md#tc-040-005) | P1 | Queue replay và metrics | [TC-040-001](../flows/TD-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md#tc-040-001) | Không ([]) |
| [TC-040-101](../flows/TD-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md#tc-040-101) | P1 | Hẹn lịch qua ngày địa phương | [TC-040-001](../flows/TD-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md#tc-040-001) | Không ([]) |
| [TC-040-900](../flows/TD-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md#tc-040-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-040-001](../flows/TD-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md#tc-040-001) | Không ([]) |

<a id="tc-040-001"></a>

## TC-040-001 — Nháp rồi đăng Fanpage

- **Phụ thuộc nghiệp vụ**: [TC-013-001](../flows/TD-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md#tc-013-001), [TC-038-001](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Hai page test và bài có ảnh
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-CONTENT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-040-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tạo draft; publish qua Meta stub
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Kết quả riêng từng page; published ID/log đúng; một lần đăng/page
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-040-002"></a>

## TC-040-002 — Hẹn lịch và hủy

- **Phụ thuộc nghiệp vụ**: [TC-040-001](../flows/TD-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md#tc-040-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Clock trước/đúng giờ; post SCHEDULED
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-CONTENT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-040-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Schedule; cancel trước giờ; tick worker
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không đăng post đã hủy; post đến hạn chạy theo contract
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-040-003"></a>

## TC-040-003 — Một page lỗi token

- **Phụ thuộc nghiệp vụ**: [TC-040-001](../flows/TD-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md#tc-040-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Page A thành công, page B expired
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-CONTENT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-040-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Publish; retry phần lỗi
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không đăng lại A vô cớ; B có lỗi chẩn đoán và log
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-040-004"></a>

## TC-040-004 — Sửa/xóa/quyền nội dung

- **Phụ thuộc nghiệp vụ**: [TC-040-001](../flows/TD-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md#tc-040-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Post của B hoặc đã terminal
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-CONTENT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-040-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. A edit/delete/retry
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chặn theo quyền/state; không tác động nội dung B
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-040-005"></a>

## TC-040-005 — Queue replay và metrics

- **Phụ thuộc nghiệp vụ**: [TC-040-001](../flows/TD-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md#tc-040-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Cùng publish job phát lại; metrics stub biết trước
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-CONTENT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-040-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Process hai lần; đọc metrics
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không duplicate external call hiệu lực; metrics đúng page/time
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-040-101"></a>

## TC-040-101 — Hẹn lịch qua ngày địa phương

- **Phụ thuộc nghiệp vụ**: [TC-040-001](../flows/TD-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md#tc-040-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: scheduledAt là UTC instant tương ứng 00:05 ngày kế tại Việt Nam; worker clock T-1ms và T
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-CONTENT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-040-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: BVA (Giá trị biên), ST (Chuyển trạng thái).
- **Nguồn đối chiếu**: [apps/api/src/auto-post/auto-post.service.ts](../../../apps/api/src/auto-post/auto-post.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Tick scheduler riêng rồi process; đối chiếu provider stub call timestamp
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Không đăng trước instant đã lưu; đến hạn xử lý đúng bài/page một lần; UI hiển thị 00:05 đúng ngày, không lệch thành lịch ngày trước
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-040-900"></a>

## TC-040-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-040-001](../flows/TD-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md#tc-040-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-CONTENT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-040-900/attempt`; không truyền artifact sang case khác.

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
| `OP-a61d928b68eb` | `GET /api/v1/auto-post/status` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 57) |
| `OP-613d0518004f` | `POST /api/v1/auto-post/ai/generate` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 63) |
| `OP-c20e0473650d` | `POST /api/v1/auto-post/ai/rewrite` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 69) |
| `OP-3c9cb7ee17c4` | `POST /api/v1/auto-post/media/upload` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 75) |
| `OP-d2c7ea06073f` | `POST /api/v1/auto-post/drafts` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 86) |
| `OP-d758be0e5c9c` | `PUT /api/v1/auto-post/posts/:id` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 92) |
| `OP-abca267cd80d` | `GET /api/v1/auto-post/posts` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 102) |
| `OP-4ab83a51065f` | `GET /api/v1/auto-post/posts/:id` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 111) |
| `OP-faf00e287e10` | `DELETE /api/v1/auto-post/posts/:id` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 117) |
| `OP-ff5ffcfb65e2` | `POST /api/v1/auto-post/publish` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 123) |
| `OP-8a1ea22873d3` | `POST /api/v1/auto-post/schedule` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 129) |
| `OP-f4ad4c9107a5` | `POST /api/v1/auto-post/schedule/:id/cancel` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 135) |
| `OP-d9d20357ba0b` | `POST /api/v1/auto-post/posts/:id/retry` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 141) |
| `OP-7304ee95c4cb` | `GET /api/v1/auto-post/facebook/meta-metrics` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 155) |
| `OP-fb27c6b0986f` | `GET /api/v1/meta-fanpage/status` | [apps/api/src/meta-fanpage/meta-fanpage.controller.ts](../../../apps/api/src/meta-fanpage/meta-fanpage.controller.ts) (dòng 16) |
| `OP-ea3aa2047ce8` | `POST /api/v1/meta-fanpage/posts` | [apps/api/src/meta-fanpage/meta-fanpage.controller.ts](../../../apps/api/src/meta-fanpage/meta-fanpage.controller.ts) (dòng 22) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
