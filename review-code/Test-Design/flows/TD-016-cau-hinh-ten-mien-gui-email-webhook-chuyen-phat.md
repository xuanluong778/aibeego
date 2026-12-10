# Test design FLOW-016: Cấu hình Tên miền Gửi Email (SPF/DKIM/DMARC) & Webhook Chuyển phát

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-EMAIL`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-016-001](../flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-001) | P1 | DNS sender domain hợp lệ | [TC-007-001](../flows/TD-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md#tc-007-001) | Không ([]) |
| [TC-016-002](../flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-002) | P1 | SPF/DKIM thiếu hoặc sai | [TC-016-001](../flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-001) | Không ([]) |
| [TC-016-003](../flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-003) | P1 | Webhook chuyển phát chữ ký | [TC-016-001](../flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-001) | Không ([]) |
| [TC-016-004](../flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-004) | P1 | Bounce/complaint lặp | [TC-016-001](../flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-001) | Không ([]) |
| [TC-016-005](../flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-005) | P0 | Domain tenant khác/xóa | [TC-016-001](../flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-001) | Không ([]) |
| [TC-016-101](../flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-101) | P0 | SNS signing certificate không được thành SSRF | [TC-016-001](../flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-001) | Không ([]) |
| [TC-016-900](../flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-016-001](../flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-001) | Không ([]) |

<a id="tc-016-001"></a>

## TC-016-001 — DNS sender domain hợp lệ

- **Phụ thuộc nghiệp vụ**: [TC-007-001](../flows/TD-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md#tc-007-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: DNS/SES/Brevo stub trả record đúng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-EMAIL.
- **Isolation**: `runId/workerId/TC-016-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Thêm domain; check/verify
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Trạng thái xác minh chỉ xanh khi đủ điều kiện; record đúng domain
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-016-002"></a>

## TC-016-002 — SPF/DKIM thiếu hoặc sai

- **Phụ thuộc nghiệp vụ**: [TC-016-001](../flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: DNS fixture từng trường hợp riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-EMAIL.
- **Isolation**: `runId/workerId/TC-016-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Check domain
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chưa verified; hướng dẫn/lỗi đúng; không cho giả trạng thái từ client
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-016-003"></a>

## TC-016-003 — Webhook chuyển phát chữ ký

- **Phụ thuộc nghiệp vụ**: [TC-016-001](../flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: SNS/Brevo event hợp lệ và giả mạo
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-EMAIL.
- **Isolation**: `runId/workerId/TC-016-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gửi từng event
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chỉ event xác thực cập nhật delivery/suppression
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-016-004"></a>

## TC-016-004 — Bounce/complaint lặp

- **Phụ thuộc nghiệp vụ**: [TC-016-001](../flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Hard bounce cùng recipient; event replay
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-EMAIL.
- **Isolation**: `runId/workerId/TC-016-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Nhận webhook hai lần; preview audience
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Suppression đúng và không nhân đôi; loại email bị chặn khỏi tệp gửi
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-016-005"></a>

## TC-016-005 — Domain tenant khác/xóa

- **Phụ thuộc nghiệp vụ**: [TC-016-001](../flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: A/B có sender domain; A gọi sửa/xóa B
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-EMAIL.
- **Isolation**: `runId/workerId/TC-016-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Thực hiện quản trị domain
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không thay đổi B; không phá lịch sử gửi ngoài phạm vi
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-016-101"></a>

## TC-016-101 — SNS signing certificate không được thành SSRF

- **Phụ thuộc nghiệp vụ**: [TC-016-001](../flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: SES/SNS event test; SigningCertURL localhost/private/host lạ và URL hợp lệ của fixture verifier
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-EMAIL.
- **Isolation**: `runId/workerId/TC-016-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: EP (Phân vùng tương đương), SEC (Quyền, dữ liệu và đầu vào không tin cậy).
- **Nguồn đối chiếu**: [apps/api/src/email-marketing/ses-webhook-security.ts](../../../apps/api/src/email-marketing/ses-webhook-security.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Verify từng event, theo dõi HTTP stub outbound
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- URL chứng thư ngoài allowlist bị từ chối trước fetch; không suppression/delivery mutation khi verify thất bại; nhánh hợp lệ vẫn xác minh chữ ký thật bằng cert test
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-016-900"></a>

## TC-016-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-016-001](../flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-EMAIL.
- **Isolation**: `runId/workerId/TC-016-900/attempt`; không truyền artifact sang case khác.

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
| `OP-f9471c7596d7` | `POST /api/v1/email-marketing/public/ses-events` | [apps/api/src/email-marketing/email-marketing-public.controller.ts](../../../apps/api/src/email-marketing/email-marketing-public.controller.ts) (dòng 57) |
| `OP-efd09a288a19` | `GET /api/v1/email-marketing/domains` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 348) |
| `OP-67a6ac14cebf` | `POST /api/v1/email-marketing/domains` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 354) |
| `OP-93a464e653c7` | `PATCH /api/v1/email-marketing/domains/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 360) |
| `OP-8f3861372150` | `POST /api/v1/email-marketing/domains/:id/verify` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 370) |
| `OP-2ff10c55f2be` | `POST /api/v1/email-marketing/domains/:id/check` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 376) |
| `OP-fc212458f47b` | `DELETE /api/v1/email-marketing/domains/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 382) |
| `OP-5132b28c4300` | `POST /api/v1/webhooks/brevo` | [apps/api/src/webhooks/brevo-webhook.controller.ts](../../../apps/api/src/webhooks/brevo-webhook.controller.ts) (dòng 30) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E08-001](../SCENARIOS.md#tc-e08-001) | Không ([]) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E08-002](../SCENARIOS.md#tc-e08-002) | [TC-E08-001](../SCENARIOS.md#tc-e08-001) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
