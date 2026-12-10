# Test design FLOW-052: Theo dõi Click/Referral, Tính Hoa hồng & Kiểm duyệt Gian lận

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-AFFILIATE`, `FX-PROVIDERS`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-052-001](../flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md#tc-052-001) | P1 | Click/signup và hoa hồng billing | [TC-051-001](../flows/TD-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md#tc-051-001), [TC-012-001](../flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-001) | Không ([]) |
| [TC-052-002](../flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md#tc-052-002) | P1 | Không dùng đơn POS làm nguồn | [TC-052-001](../flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md#tc-052-001) | Không ([]) |
| [TC-052-003](../flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md#tc-052-003) | P0 | Replay/renewal/upgrade | [TC-052-001](../flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md#tc-052-001) | Không ([]) |
| [TC-052-004](../flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md#tc-052-004) | P0 | Fraud và tự giới thiệu | [TC-052-001](../flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md#tc-052-001) | Không ([]) |
| [TC-052-005](../flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md#tc-052-005) | P1 | Hold/reverse và quà admin | [TC-052-001](../flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md#tc-052-001) | Không ([]) |
| [TC-052-101](../flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md#tc-052-101) | P0 | Đổi tỷ lệ không sửa commission đã ghi | [TC-052-001](../flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md#tc-052-001) | Không ([]) |
| [TC-052-900](../flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md#tc-052-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-052-001](../flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md#tc-052-001) | Không ([]) |

<a id="tc-052-001"></a>

## TC-052-001 — Click/signup và hoa hồng billing

- **Phụ thuộc nghiệp vụ**: [TC-051-001](../flows/TD-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md#tc-051-001), [TC-012-001](../flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Ref A; user mới đăng ký; PaymentOrder đủ điều kiện PAID
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-AFFILIATE.
- **Isolation**: `runId/workerId/TC-052-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Track; khóa referral; onOrderPaid
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Hoa hồng đúng rate/order; có link referral và audit
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-052-002"></a>

## TC-052-002 — Không dùng đơn POS làm nguồn

- **Phụ thuộc nghiệp vụ**: [TC-052-001](../flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md#tc-052-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: SalesOrder đã thu, không có billing callback
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-AFFILIATE.
- **Isolation**: `runId/workerId/TC-052-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Xem commission sau payment POS
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không tự sinh affiliate commission nếu không có tích hợp đó
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-052-003"></a>

## TC-052-003 — Replay/renewal/upgrade

- **Phụ thuộc nghiệp vụ**: [TC-052-001](../flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md#tc-052-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Cùng paid order; settings renewal bật/tắt
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-AFFILIATE.
- **Isolation**: `runId/workerId/TC-052-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Notify lại; xử lý renewal riêng
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không commission trùng; renewal/upgrade theo config chính xác
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-052-004"></a>

## TC-052-004 — Fraud và tự giới thiệu

- **Phụ thuộc nghiệp vụ**: [TC-052-001](../flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md#tc-052-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Self-ref; IP/fingerprint trùng ở fixture riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-AFFILIATE.
- **Isolation**: `runId/workerId/TC-052-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Signup/pay; xem fraud/review
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Theo policy reject/manual review; không mặc định cùng IP là gian lận chắc chắn
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-052-005"></a>

## TC-052-005 — Hold/reverse và quà admin

- **Phụ thuộc nghiệp vụ**: [TC-052-001](../flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md#tc-052-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Commission pending; clock qua hold; skipCommission
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-AFFILIATE.
- **Isolation**: `runId/workerId/TC-052-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Release/reverse lặp; admin gift/reprocess
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không cộng khả dụng hai lần; skip không tạo commission; số dư nhất quán
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-052-101"></a>

## TC-052-101 — Đổi tỷ lệ không sửa commission đã ghi

- **Phụ thuộc nghiệp vụ**: [TC-052-001](../flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md#tc-052-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Commission C từ order đã paid, rate/amount snapshot biết trước; đổi rate cho giao dịch tương lai
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-AFFILIATE.
- **Isolation**: `runId/workerId/TC-052-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: ST (Chuyển trạng thái), RECON (Đối soát số liệu bằng oracle độc lập).
- **Nguồn đối chiếu**: [apps/api/src/affiliate/affiliate.service.ts](../../../apps/api/src/affiliate/affiliate.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Đọc C, replay paid order cũ, rồi paid order mới đủ điều kiện
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- C không bị tính lại hoặc nhân đôi khi replay; giao dịch mới áp rate có hiệu lực theo service; tổng available/pending khớp từng commission lưu
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-052-900"></a>

## TC-052-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-052-001](../flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md#tc-052-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-AFFILIATE.
- **Isolation**: `runId/workerId/TC-052-900/attempt`; không truyền artifact sang case khác.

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
| `OP-e09bbcb5c5fb` | `GET /api/v1/admin/affiliate/referrals` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../../apps/api/src/affiliate/affiliate-admin.controller.ts) (dòng 53) |
| `OP-2e38ccbbe083` | `GET /api/v1/admin/affiliate/commissions` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../../apps/api/src/affiliate/affiliate-admin.controller.ts) (dòng 58) |
| `OP-d483d980b3c3` | `POST /api/v1/admin/affiliate/commissions/:id/approve` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../../apps/api/src/affiliate/affiliate-admin.controller.ts) (dòng 63) |
| `OP-5b53ab7a7443` | `POST /api/v1/admin/affiliate/commissions/:id/reverse` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../../apps/api/src/affiliate/affiliate-admin.controller.ts) (dòng 73) |
| `OP-ac9ebb7b96e8` | `GET /api/v1/admin/affiliate/fraud` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../../apps/api/src/affiliate/affiliate-admin.controller.ts) (dòng 118) |
| `OP-96830f7de724` | `POST /api/v1/affiliate/track` | [apps/api/src/affiliate/affiliate.controller.ts](../../../apps/api/src/affiliate/affiliate.controller.ts) (dòng 16) |
| `OP-157e65ce533e` | `GET /api/v1/affiliate/referrals` | [apps/api/src/affiliate/affiliate.controller.ts](../../../apps/api/src/affiliate/affiliate.controller.ts) (dòng 30) |
| `OP-df11e41b774e` | `GET /api/v1/affiliate/commissions` | [apps/api/src/affiliate/affiliate.controller.ts](../../../apps/api/src/affiliate/affiliate.controller.ts) (dòng 44) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E12-005](../SCENARIOS.md#tc-e12-005) | [TC-E12-004](../SCENARIOS.md#tc-e12-004) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
