# Test design FLOW-044: Quản lý Danh bạ, Phân khúc, Mẫu thư & Chiến dịch Email Marketing

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-EMAIL`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-044-001](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001) | P1 | Tạo và gửi chiến dịch email | [TC-016-001](../flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-001), [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001) | Không ([]) |
| [TC-044-002](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-002) | P0 | Import/dedupe/list/segment | [TC-044-001](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001) | Không ([]) |
| [TC-044-003](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-003) | P0 | Schedule/pause/cancel | [TC-044-001](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001) | Không ([]) |
| [TC-044-004](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-004) | P1 | Tracking/unsubscribe hợp lệ | [TC-044-001](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001) | Không ([]) |
| [TC-044-005](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-005) | P0 | Tenant/template và retry | [TC-044-001](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001) | Không ([]) |
| [TC-044-006](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-006) | P1 | XSS và biến template thiếu | [TC-044-001](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001) | Không ([]) |
| [TC-044-101](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-101) | P0 | Suppression thay đổi sau preview | [TC-044-001](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001) | Không ([]) |
| [TC-044-102](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-102) | P0 | Audience rỗng sau lọc | [TC-044-001](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001) | Không ([]) |
| [TC-044-900](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-044-001](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001) | Không ([]) |

<a id="tc-044-001"></a>

## TC-044-001 — Tạo và gửi chiến dịch email

- **Phụ thuộc nghiệp vụ**: [TC-016-001](../flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-001), [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Domain verified; list 3 contact; 1 suppressed
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-EMAIL.
- **Isolation**: `runId/workerId/TC-044-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Audience preview; tạo draft; send qua sink
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chỉ 2 người hợp lệ; recipient/message log đúng; không gửi suppression
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-044-002"></a>

## TC-044-002 — Import/dedupe/list/segment

- **Phụ thuộc nghiệp vụ**: [TC-044-001](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: CSV trùng email/case; segment điều kiện biết trước
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-EMAIL.
- **Isolation**: `runId/workerId/TC-044-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Import/sync; thêm/xóa member; preview
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không nhân bản contact ngoài policy; số audience đúng bộ dữ liệu
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-044-003"></a>

## TC-044-003 — Schedule/pause/cancel

- **Phụ thuộc nghiệp vụ**: [TC-044-001](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Clock ở trước giờ gửi; queue riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-EMAIL.
- **Isolation**: `runId/workerId/TC-044-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Schedule rồi pause/cancel; tick worker
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không gửi phần đã bị chặn; không thu hồi giả email đã gửi
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-044-004"></a>

## TC-044-004 — Tracking/unsubscribe hợp lệ

- **Phụ thuộc nghiệp vụ**: [TC-044-001](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Recipient có rid đã ký; URL click cho phép
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-EMAIL.
- **Isolation**: `runId/workerId/TC-044-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Open/click/unsubscribe; gửi lại campaign khác
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Event/link đúng; unsubscribe ảnh hưởng suppression; rid giả không leak
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-044-005"></a>

## TC-044-005 — Tenant/template và retry

- **Phụ thuộc nghiệp vụ**: [TC-044-001](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: A/B campaigns; provider timeout ở recipient cuối
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-EMAIL.
- **Isolation**: `runId/workerId/TC-044-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Truy cập B; retry job A
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- B an toàn; không gửi lại người đã thành công ngoài retry policy
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-044-006"></a>

## TC-044-006 — XSS và biến template thiếu

- **Phụ thuộc nghiệp vụ**: [TC-044-001](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Template HTML/URL chèn script; placeholder trống
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-EMAIL.
- **Isolation**: `runId/workerId/TC-044-006/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Preview/send-test
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Sanitization/escape và biến theo contract; không gửi header/URL nguy hiểm
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-044-101"></a>

## TC-044-101 — Suppression thay đổi sau preview

- **Phụ thuộc nghiệp vụ**: [TC-044-001](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Preview audience có A/B; trước dispatch B unsubscribe hoặc hard-bounce; mail sink trống
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-EMAIL.
- **Isolation**: `runId/workerId/TC-044-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: CONC (Tranh chấp đồng thời), SEC (Quyền, dữ liệu và đầu vào không tin cậy).
- **Nguồn đối chiếu**: [apps/api/src/email-marketing/email-marketing.service.ts](../../../apps/api/src/email-marketing/email-marketing.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Dispatch phần chưa gửi; so recipients/suppression/provider calls
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- B không nhận email sau khi suppression có hiệu lực ở bước kiểm tra gửi; không tin snapshot preview để bỏ kiểm tra; chỉ A được gửi nếu vẫn đủ điều kiện
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-044-102"></a>

## TC-044-102 — Audience rỗng sau lọc

- **Phụ thuộc nghiệp vụ**: [TC-044-001](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Tất cả contact đã suppressed hoặc không khớp segment; campaign draft hợp lệ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-EMAIL.
- **Isolation**: `runId/workerId/TC-044-102/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: EP (Phân vùng tương đương), RECON (Đối soát số liệu bằng oracle độc lập).
- **Nguồn đối chiếu**: [apps/api/src/email-marketing/email-marketing.service.ts](../../../apps/api/src/email-marketing/email-marketing.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Preview rồi send/schedule theo contract
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Audience count0, không provider call/charge gửi; trạng thái và thông báo rỗng rõ; không vòng chia0 hoặc tự lấy toàn danh bạ làm fallback
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-044-900"></a>

## TC-044-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-044-001](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-EMAIL.
- **Isolation**: `runId/workerId/TC-044-900/attempt`; không truyền artifact sang case khác.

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
| `OP-da49780fb877` | `GET /api/v1/email-marketing/public/unsubscribe` | [apps/api/src/email-marketing/email-marketing-public.controller.ts](../../../apps/api/src/email-marketing/email-marketing-public.controller.ts) (dòng 32) |
| `OP-25faed9bbcac` | `GET /api/v1/email-marketing/public/open/:rid` | [apps/api/src/email-marketing/email-marketing-public.controller.ts](../../../apps/api/src/email-marketing/email-marketing-public.controller.ts) (dòng 37) |
| `OP-e671e7c7b528` | `GET /api/v1/email-marketing/public/click/:rid` | [apps/api/src/email-marketing/email-marketing-public.controller.ts](../../../apps/api/src/email-marketing/email-marketing-public.controller.ts) (dòng 46) |
| `OP-898b65670c78` | `GET /api/v1/email-marketing/overview` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 59) |
| `OP-aa503638e6fd` | `GET /api/v1/email-marketing/audience-preview` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 65) |
| `OP-e6bf0b29b365` | `GET /api/v1/email-marketing/audience-members` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 71) |
| `OP-d1a80a63bb6e` | `GET /api/v1/email-marketing/reports` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 77) |
| `OP-311e472ead41` | `GET /api/v1/email-marketing/templates` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 83) |
| `OP-92bfc5b058f1` | `POST /api/v1/email-marketing/templates` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 89) |
| `OP-a81ff61734e9` | `POST /api/v1/email-marketing/generate` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 95) |
| `OP-c3e2b354cb21` | `POST /api/v1/email-marketing/ai/suggest-text` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 101) |
| `OP-23b2ae41b1b4` | `POST /api/v1/email-marketing/ai/rewrite-text` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 107) |
| `OP-433aa55a0b06` | `POST /api/v1/email-marketing/ai/suggest-subject` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 113) |
| `OP-d780af5ab4fa` | `POST /api/v1/email-marketing/ai/deliverability-check` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 119) |
| `OP-a329d54650ef` | `POST /api/v1/email-marketing/send-test` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 125) |
| `OP-cf514a161a59` | `PATCH /api/v1/email-marketing/templates/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 131) |
| `OP-cc327f9301af` | `DELETE /api/v1/email-marketing/templates/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 141) |
| `OP-1210db130c96` | `GET /api/v1/email-marketing/contacts` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 147) |
| `OP-5258d3426bbe` | `GET /api/v1/email-marketing/contacts/facets` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 153) |
| `OP-dff8a616d18c` | `POST /api/v1/email-marketing/contacts` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 159) |
| `OP-f23e84962287` | `POST /api/v1/email-marketing/contacts/import-customers` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 165) |
| `OP-9a89d93434a2` | `POST /api/v1/email-marketing/contacts/sync-crm` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 171) |
| `OP-638361d6efe9` | `POST /api/v1/email-marketing/contacts/import-file` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 177) |
| `OP-39014af54dc1` | `PATCH /api/v1/email-marketing/contacts/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 188) |
| `OP-6173f008bb7c` | `DELETE /api/v1/email-marketing/contacts/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 198) |
| `OP-991d7fabe8e5` | `GET /api/v1/email-marketing/lists` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 204) |
| `OP-6bdb7a411da8` | `POST /api/v1/email-marketing/lists` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 210) |
| `OP-af9b8574d7a2` | `PATCH /api/v1/email-marketing/lists/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 216) |
| `OP-37d0a3b7375a` | `DELETE /api/v1/email-marketing/lists/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 226) |
| `OP-0c9102c09a72` | `GET /api/v1/email-marketing/lists/:id/members` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 232) |
| `OP-08c78c90f004` | `POST /api/v1/email-marketing/lists/:id/members` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 242) |
| `OP-23724fef1225` | `DELETE /api/v1/email-marketing/lists/:id/members/:contactId` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 248) |
| `OP-69bacd84f81f` | `GET /api/v1/email-marketing/segments` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 258) |
| `OP-efcb0840e058` | `POST /api/v1/email-marketing/segments` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 264) |
| `OP-19397a66caea` | `PATCH /api/v1/email-marketing/segments/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 270) |
| `OP-4b79d9210ab4` | `DELETE /api/v1/email-marketing/segments/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 280) |
| `OP-167a3b0fc4f6` | `GET /api/v1/email-marketing/campaigns` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 286) |
| `OP-e5bb7ee908b0` | `POST /api/v1/email-marketing/campaigns` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 292) |
| `OP-01be7d6969eb` | `GET /api/v1/email-marketing/campaigns/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 298) |
| `OP-47fa017222ac` | `PATCH /api/v1/email-marketing/campaigns/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 304) |
| `OP-fb6ac7ae10b7` | `DELETE /api/v1/email-marketing/campaigns/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 314) |
| `OP-3edc588c0ed4` | `POST /api/v1/email-marketing/campaigns/:id/send` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 320) |
| `OP-32b0ce3d0352` | `POST /api/v1/email-marketing/campaigns/:id/schedule` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 326) |
| `OP-f35ad8464a2b` | `POST /api/v1/email-marketing/campaigns/:id/pause` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 336) |
| `OP-13c71f6d2abd` | `POST /api/v1/email-marketing/campaigns/:id/cancel` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 342) |
| `OP-f4678f88609e` | `GET /api/v1/email-marketing/campaigns/:id/recipients` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 348) |
| `OP-fb6b08547a40` | `GET /api/v1/email-marketing/suppressions` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 358) |
| `OP-e7388da5ff81` | `POST /api/v1/email-marketing/suppressions` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 364) |
| `OP-03bafdd1789d` | `DELETE /api/v1/email-marketing/suppressions/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 370) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E08-003](../SCENARIOS.md#tc-e08-003) | [TC-E08-002](../SCENARIOS.md#tc-e08-002) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E08-004](../SCENARIOS.md#tc-e08-004) | [TC-E08-003](../SCENARIOS.md#tc-e08-003) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E08-005](../SCENARIOS.md#tc-e08-005) | [TC-E08-004](../SCENARIOS.md#tc-e08-004) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E08-006](../SCENARIOS.md#tc-e08-006) | [TC-E08-005](../SCENARIOS.md#tc-e08-005) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
