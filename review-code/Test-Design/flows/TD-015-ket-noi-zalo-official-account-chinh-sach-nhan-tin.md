# Test design FLOW-015: Kết nối Zalo Official Account (OA / ZNS / ZBS) & Chính sách Nhắn tin

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-MESSAGING`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-015-001](../flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-001) | P0 | OAuth Zalo và refresh | [TC-007-001](../flows/TD-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md#tc-007-001) | Không ([]) |
| [TC-015-002](../flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-002) | P0 | Chữ ký webhook sai | [TC-015-001](../flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-001) | Không ([]) |
| [TC-015-003](../flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-003) | P1 | Quiet hours và eligibility | [TC-015-001](../flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-001) | Không ([]) |
| [TC-015-004](../flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-004) | P0 | OA hoặc template tenant khác | [TC-015-001](../flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-001) | Không ([]) |
| [TC-015-005](../flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-005) | P0 | Refresh lỗi và webhook lặp | [TC-015-001](../flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-001) | Không ([]) |
| [TC-015-101](../flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-101) | P1 | Quiet hours qua nửa đêm theo phút | [TC-015-001](../flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-001) | Không ([]) |
| [TC-015-102](../flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-102) | P1 | Chuẩn hóa từ khóa từ chối | [TC-015-001](../flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-001) | Không ([]) |
| [TC-015-900](../flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-015-001](../flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-001) | Không ([]) |

<a id="tc-015-001"></a>

## TC-015-001 — OAuth Zalo và refresh

- **Phụ thuộc nghiệp vụ**: [TC-007-001](../flows/TD-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md#tc-007-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: OA stub có access/refresh token test
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-015-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Connect; refresh; đọc status
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Lưu token đúng org; đổi token theo response; không lộ token
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-015-002"></a>

## TC-015-002 — Chữ ký webhook sai

- **Phụ thuộc nghiệp vụ**: [TC-015-001](../flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Event đúng định dạng nhưng signature sai
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-015-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gửi event
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không tạo hội thoại/gửi trả lời; ghi nhận lỗi an toàn
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-015-003"></a>

## TC-015-003 — Quiet hours và eligibility

- **Phụ thuộc nghiệp vụ**: [TC-015-001](../flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Clock trước/trong/sau khung yên lặng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-015-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Check policy và enqueue tin mẫu
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chặn/defer đúng khung giờ và loại tin; không gửi sai cửa sổ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-015-004"></a>

## TC-015-004 — OA hoặc template tenant khác

- **Phụ thuộc nghiệp vụ**: [TC-015-001](../flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Actor A; OA/template B
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-015-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Attach/test/sync template
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không liên kết hoặc dùng credentials B
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-015-005"></a>

## TC-015-005 — Refresh lỗi và webhook lặp

- **Phụ thuộc nghiệp vụ**: [TC-015-001](../flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Refresh bị từ chối; một event phát lại
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-015-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gọi test/refresh; replay event
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Báo cần kết nối lại; dedupe theo event; không gửi trùng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-015-101"></a>

## TC-015-101 — Quiet hours qua nửa đêm theo phút

- **Phụ thuộc nghiệp vụ**: [TC-015-001](../flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Timezone Asia/Ho_Chi_Minh; quiet 22:00–08:00; mọi điều kiện gửi khác hợp lệ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-015-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: BVA (Giá trị biên), DT (Bảng quyết định).
- **Nguồn đối chiếu**: [packages/shared/src/messaging-quiet-hours.ts](../../../packages/shared/src/messaging-quiet-hours.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Check 21:59,22:00,23:59,00:00,07:59,08:00; thêm start=end và thiếu cấu hình
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Chỉ 22:00 đến trước 08:00 bị quiet; next end là 08:00 đúng ngày; start=end hoặc thiếu cấu hình không quiet theo helper
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-015-102"></a>

## TC-015-102 — Chuẩn hóa từ khóa từ chối

- **Phụ thuộc nghiệp vụ**: [TC-015-001](../flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Keywords STOP và HUY; các text riêng: stop, Hủy, chuỗi rỗng; identity đã biết
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-015-102/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: EP (Phân vùng tương đương), SEC (Quyền, dữ liệu và đầu vào không tin cậy).
- **Nguồn đối chiếu**: [packages/shared/src/messaging-quiet-hours.ts](../../../packages/shared/src/messaging-quiet-hours.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Nhận inbound; đối chiếu normalizeOptOutText/matchesOptOutKeyword rồi dựng lại eligibility
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- stop và Hủy được nhận diện theo normalize; chuỗi rỗng không match; trạng thái từ chối được dùng ở lần kiểm tra gửi kế tiếp tại nơi tích hợp helper
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-015-900"></a>

## TC-015-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-015-001](../flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-015-900/attempt`; không truyền artifact sang case khác.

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
| `OP-cdb9b9e9b671` | `GET /api/v1/automation/channel-connections` | [apps/api/src/messaging/channel-connections.controller.ts](../../../apps/api/src/messaging/channel-connections.controller.ts) (dòng 22) |
| `OP-aa26b61acbb6` | `POST /api/v1/automation/channel-connections/messenger` | [apps/api/src/messaging/channel-connections.controller.ts](../../../apps/api/src/messaging/channel-connections.controller.ts) (dòng 28) |
| `OP-91bc8f5861b1` | `POST /api/v1/automation/channel-connections/zalo` | [apps/api/src/messaging/channel-connections.controller.ts](../../../apps/api/src/messaging/channel-connections.controller.ts) (dòng 34) |
| `OP-fcbfde39a223` | `POST /api/v1/automation/channel-connections/zbs` | [apps/api/src/messaging/channel-connections.controller.ts](../../../apps/api/src/messaging/channel-connections.controller.ts) (dòng 40) |
| `OP-9ea0a070589c` | `POST /api/v1/automation/channel-connections/:id/test` | [apps/api/src/messaging/channel-connections.controller.ts](../../../apps/api/src/messaging/channel-connections.controller.ts) (dòng 46) |
| `OP-89b4bbb02a15` | `POST /api/v1/automation/channel-connections/:id/reconnect` | [apps/api/src/messaging/channel-connections.controller.ts](../../../apps/api/src/messaging/channel-connections.controller.ts) (dòng 52) |
| `OP-12b47ff04c43` | `PATCH /api/v1/automation/channel-connections/:id/pause` | [apps/api/src/messaging/channel-connections.controller.ts](../../../apps/api/src/messaging/channel-connections.controller.ts) (dòng 62) |
| `OP-ecb607172e21` | `DELETE /api/v1/automation/channel-connections/:id` | [apps/api/src/messaging/channel-connections.controller.ts](../../../apps/api/src/messaging/channel-connections.controller.ts) (dòng 68) |
| `OP-c8135a0d8de3` | `POST /api/v1/automation/eligibility/check` | [apps/api/src/messaging/messaging-eligibility.controller.ts](../../../apps/api/src/messaging/messaging-eligibility.controller.ts) (dòng 16) |
| `OP-4e4f8ac2be8b` | `GET /api/v1/automation/messaging-policy` | [apps/api/src/messaging/messaging-org-policy.controller.ts](../../../apps/api/src/messaging/messaging-org-policy.controller.ts) (dòng 16) |
| `OP-639490a485d9` | `PATCH /api/v1/automation/messaging-policy` | [apps/api/src/messaging/messaging-org-policy.controller.ts](../../../apps/api/src/messaging/messaging-org-policy.controller.ts) (dòng 22) |
| `OP-0470d65e5142` | `GET /api/v1/messaging/webhooks/messenger` | [apps/api/src/messaging/messaging-webhook.controller.ts](../../../apps/api/src/messaging/messaging-webhook.controller.ts) (dòng 26) |
| `OP-c2a14b9ea8ae` | `POST /api/v1/messaging/webhooks/messenger` | [apps/api/src/messaging/messaging-webhook.controller.ts](../../../apps/api/src/messaging/messaging-webhook.controller.ts) (dòng 36) |
| `OP-763aee5caf78` | `POST /api/v1/messaging/webhooks/zalo` | [apps/api/src/messaging/messaging-webhook.controller.ts](../../../apps/api/src/messaging/messaging-webhook.controller.ts) (dòng 51) |
| `OP-46194bccad6f` | `GET /api/v1/messaging/facebook/oauth/start` | [apps/api/src/messaging/meta-messenger-oauth.controller.ts](../../../apps/api/src/messaging/meta-messenger-oauth.controller.ts) (dòng 15) |
| `OP-22d4faabb483` | `POST /api/v1/webhooks/zalo` | [apps/api/src/webhooks/zalo-webhook.controller.ts](../../../apps/api/src/webhooks/zalo-webhook.controller.ts) (dòng 27) |
| `OP-aceb71bcbb5a` | `GET /api/v1/zalo/connections` | [apps/api/src/zalo/zalo-connections.controller.ts](../../../apps/api/src/zalo/zalo-connections.controller.ts) (dòng 16) |
| `OP-a418b2f2fb1e` | `POST /api/v1/zalo/connections` | [apps/api/src/zalo/zalo-connections.controller.ts](../../../apps/api/src/zalo/zalo-connections.controller.ts) (dòng 22) |
| `OP-4fc3c3cfa035` | `POST /api/v1/zalo/connections/:id/test` | [apps/api/src/zalo/zalo-connections.controller.ts](../../../apps/api/src/zalo/zalo-connections.controller.ts) (dòng 28) |
| `OP-1414d70d0b70` | `POST /api/v1/zalo/connections/:id/refresh-token` | [apps/api/src/zalo/zalo-connections.controller.ts](../../../apps/api/src/zalo/zalo-connections.controller.ts) (dòng 34) |
| `OP-c24eed00fb64` | `POST /api/v1/zalo/connections/:id/messages` | [apps/api/src/zalo/zalo-connections.controller.ts](../../../apps/api/src/zalo/zalo-connections.controller.ts) (dòng 40) |
| `OP-86d3a72ad854` | `DELETE /api/v1/zalo/connections/:id` | [apps/api/src/zalo/zalo-connections.controller.ts](../../../apps/api/src/zalo/zalo-connections.controller.ts) (dòng 50) |
| `OP-8f95710563e0` | `GET /api/v1/zalo/health` | [apps/api/src/zalo/zalo-health.controller.ts](../../../apps/api/src/zalo/zalo-health.controller.ts) (dòng 13) |
| `OP-d687458d6a3e` | `GET /api/v1/zalo/health/org` | [apps/api/src/zalo/zalo-health.controller.ts](../../../apps/api/src/zalo/zalo-health.controller.ts) (dòng 19) |
| `OP-e8ad9e4fe032` | `GET /api/v1/zalo-marketing/public/oauth/callback` | [apps/api/src/zalo-marketing/zalo-marketing-public.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing-public.controller.ts) (dòng 15) |
| `OP-704ba7ce46db` | `GET /api/v1/zalo-marketing/public/oauth/config` | [apps/api/src/zalo-marketing/zalo-marketing-public.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing-public.controller.ts) (dòng 62) |
| `OP-1ad40c790db4` | `GET /api/v1/zalo-marketing/oa` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 56) |
| `OP-4ecb309edb2c` | `GET /api/v1/zalo-marketing/oa/:id` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 62) |
| `OP-d9781c04d09a` | `POST /api/v1/zalo-marketing/oa/:id/disconnect` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 68) |
| `OP-39bc2cea01fd` | `POST /api/v1/zalo-marketing/oa/:id/refresh` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 74) |
| `OP-fcd8b191b2b9` | `POST /api/v1/zalo-marketing/oauth/start` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 80) |
| `OP-bcc4699b3db7` | `POST /api/v1/zalo-marketing/oa/zbs` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 103) |
| `OP-d457c125f10c` | `POST /api/v1/zalo-marketing/templates/sync` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 109) |
| `OP-916d227823fd` | `GET /api/v1/zalo-marketing/templates` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 115) |
| `OP-a97eadf4304c` | `POST /api/v1/zalo-marketing/audience/preview` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 181) |
| `OP-5fb11b6eb83c` | `POST /api/v1/zalo-marketing/audience/import` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 187) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E09-001](../SCENARIOS.md#tc-e09-001) | Không ([]) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E09-005](../SCENARIOS.md#tc-e09-005) | [TC-E09-004](../SCENARIOS.md#tc-e09-004) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
