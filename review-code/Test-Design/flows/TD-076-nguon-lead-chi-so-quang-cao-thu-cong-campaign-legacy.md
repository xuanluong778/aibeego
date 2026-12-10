# Test design FLOW-076: Nguồn lead, thống kê quảng cáo thủ công và Campaign legacy

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-CRM`, `FX-ADS`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-076-001](../flows/TD-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md#tc-076-001) | P0 | Marketing nhập tay và report | [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001) | Không ([]) |
| [TC-076-002](../flows/TD-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md#tc-076-002) | P1 | Campaign legacy có tiến trình | [TC-076-001](../flows/TD-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md#tc-076-001) | Không ([]) |
| [TC-076-003](../flows/TD-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md#tc-076-003) | P1 | Campaign state không cho gửi | [TC-076-001](../flows/TD-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md#tc-076-001) | Không ([]) |
| [TC-076-004](../flows/TD-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md#tc-076-004) | P1 | Contact/số liệu chéo org | [TC-076-001](../flows/TD-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md#tc-076-001) | Không ([]) |
| [TC-076-005](../flows/TD-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md#tc-076-005) | P1 | ScheduledAt không là bằng chứng gửi | [TC-076-001](../flows/TD-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md#tc-076-001) | Không ([]) |
| [TC-076-900](../flows/TD-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md#tc-076-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-076-001](../flows/TD-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md#tc-076-001) | Không ([]) |

<a id="tc-076-001"></a>

## TC-076-001 — Marketing nhập tay và report

- **Phụ thuộc nghiệp vụ**: [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: LeadSource/AdAccount/AdCampaign/stat A
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-LP, FX-ADS.
- **Isolation**: `runId/workerId/TC-076-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Create/update số liệu ngày; reports
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Nguồn/số liệu đúng tenant; không giả đã sync provider
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-076-002"></a>

## TC-076-002 — Campaign legacy có tiến trình

- **Phụ thuộc nghiệp vụ**: [TC-076-001](../flows/TD-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md#tc-076-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Campaign DRAFT; 3 contact cùng org
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-LP, FX-ADS.
- **Isolation**: `runId/workerId/TC-076-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Send; chạy processCampaignSend
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- RUNNING rồi COMPLETED/sentCount3 theo mô phỏng; không xác nhận delivery thật
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-076-003"></a>

## TC-076-003 — Campaign state không cho gửi

- **Phụ thuộc nghiệp vụ**: [TC-076-001](../flows/TD-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md#tc-076-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Campaign RUNNING/COMPLETED riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-LP, FX-ADS.
- **Isolation**: `runId/workerId/TC-076-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Send lại
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Reject hoặc nhánh idempotency đúng; không enqueue gửi mới trái state
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-076-004"></a>

## TC-076-004 — Contact/số liệu chéo org

- **Phụ thuộc nghiệp vụ**: [TC-076-001](../flows/TD-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md#tc-076-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: A tạo campaign với contact B hoặc stat account B
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-LP, FX-ADS.
- **Isolation**: `runId/workerId/TC-076-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Create/send/update
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Ownership chặn; không ghi số liệu/tin vào B
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-076-005"></a>

## TC-076-005 — ScheduledAt không là bằng chứng gửi

- **Phụ thuộc nghiệp vụ**: [TC-076-001](../flows/TD-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md#tc-076-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Campaign có scheduledAt nhưng chưa enqueue hợp lệ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-LP, FX-ADS.
- **Isolation**: `runId/workerId/TC-076-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Advance clock; xem trạng thái/provider log
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không kết luận đã gửi thật từ trường thời gian/sentCount giả lập
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-076-900"></a>

## TC-076-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-076-001](../flows/TD-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md#tc-076-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-LP, FX-ADS.
- **Isolation**: `runId/workerId/TC-076-900/attempt`; không truyền artifact sang case khác.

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
| `OP-0d942d93d68b` | `GET /api/v1/campaigns` | [apps/api/src/campaigns/campaigns.controller.ts](../../../apps/api/src/campaigns/campaigns.controller.ts) (dòng 14) |
| `OP-a1b3b0938dcc` | `GET /api/v1/campaigns/:id` | [apps/api/src/campaigns/campaigns.controller.ts](../../../apps/api/src/campaigns/campaigns.controller.ts) (dòng 19) |
| `OP-1fa89b36cb89` | `POST /api/v1/campaigns` | [apps/api/src/campaigns/campaigns.controller.ts](../../../apps/api/src/campaigns/campaigns.controller.ts) (dòng 24) |
| `OP-1fe18c1b198b` | `POST /api/v1/campaigns/:id/send` | [apps/api/src/campaigns/campaigns.controller.ts](../../../apps/api/src/campaigns/campaigns.controller.ts) (dòng 29) |
| `OP-3b53c4803beb` | `GET /api/v1/marketing/lead-sources` | [apps/api/src/marketing/marketing.controller.ts](../../../apps/api/src/marketing/marketing.controller.ts) (dòng 25) |
| `OP-8331e25b229d` | `POST /api/v1/marketing/lead-sources` | [apps/api/src/marketing/marketing.controller.ts](../../../apps/api/src/marketing/marketing.controller.ts) (dòng 30) |
| `OP-a29220c2c839` | `PATCH /api/v1/marketing/lead-sources/:id` | [apps/api/src/marketing/marketing.controller.ts](../../../apps/api/src/marketing/marketing.controller.ts) (dòng 35) |
| `OP-0ab584a15c8d` | `GET /api/v1/marketing/ad-accounts` | [apps/api/src/marketing/marketing.controller.ts](../../../apps/api/src/marketing/marketing.controller.ts) (dòng 44) |
| `OP-9306d84d4a96` | `POST /api/v1/marketing/ad-accounts` | [apps/api/src/marketing/marketing.controller.ts](../../../apps/api/src/marketing/marketing.controller.ts) (dòng 49) |
| `OP-b07b8b8b4174` | `GET /api/v1/marketing/ad-campaigns` | [apps/api/src/marketing/marketing.controller.ts](../../../apps/api/src/marketing/marketing.controller.ts) (dòng 54) |
| `OP-55e5e7f5fbb2` | `POST /api/v1/marketing/ad-campaigns` | [apps/api/src/marketing/marketing.controller.ts](../../../apps/api/src/marketing/marketing.controller.ts) (dòng 59) |
| `OP-4850a56e4616` | `POST /api/v1/marketing/ad-daily-stats` | [apps/api/src/marketing/marketing.controller.ts](../../../apps/api/src/marketing/marketing.controller.ts) (dòng 64) |
| `OP-4a63854adbb7` | `GET /api/v1/marketing/reports` | [apps/api/src/marketing/marketing.controller.ts](../../../apps/api/src/marketing/marketing.controller.ts) (dòng 69) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
