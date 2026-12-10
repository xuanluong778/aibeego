# Test design FLOW-014: Kết nối Tài khoản Quảng cáo Meta Ads & Google Ads

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-ADS`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-014-001](../flows/TD-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md#tc-014-001) | P1 | Kết nối Ads và chọn tài khoản | [TC-007-001](../flows/TD-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md#tc-007-001) | Không ([]) |
| [TC-014-002](../flows/TD-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md#tc-014-002) | P0 | OAuth/callback không hợp lệ | [TC-014-001](../flows/TD-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md#tc-014-001) | Không ([]) |
| [TC-014-003](../flows/TD-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md#tc-014-003) | P1 | Phân trang và số liệu sync | [TC-014-001](../flows/TD-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md#tc-014-001) | Không ([]) |
| [TC-014-004](../flows/TD-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md#tc-014-004) | P1 | Retry lỗi provider | [TC-014-001](../flows/TD-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md#tc-014-001) | Không ([]) |
| [TC-014-005](../flows/TD-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md#tc-014-005) | P0 | Tenant và ngắt kết nối | [TC-014-001](../flows/TD-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md#tc-014-001) | Không ([]) |
| [TC-014-900](../flows/TD-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md#tc-014-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-014-001](../flows/TD-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md#tc-014-001) | Không ([]) |

<a id="tc-014-001"></a>

## TC-014-001 — Kết nối Ads và chọn tài khoản

- **Phụ thuộc nghiệp vụ**: [TC-007-001](../flows/TD-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md#tc-007-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Meta/Google stub accounts hợp lệ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP, FX-ADS.
- **Isolation**: `runId/workerId/TC-014-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. OAuth; chọn account/customer; enqueue sync
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Đúng org/provider; sync có job; không báo dữ liệu đã tải khi mới enqueue
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-014-002"></a>

## TC-014-002 — OAuth/callback không hợp lệ

- **Phụ thuộc nghiệp vụ**: [TC-014-001](../flows/TD-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md#tc-014-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: State/token/audience sai ở context riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP, FX-ADS.
- **Isolation**: `runId/workerId/TC-014-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Callback/test connection
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không gắn account; không làm lộ refresh token
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-014-003"></a>

## TC-014-003 — Phân trang và số liệu sync

- **Phụ thuộc nghiệp vụ**: [TC-014-001](../flows/TD-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md#tc-014-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Stub nhiều trang campaign/ad/stat
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP, FX-ADS.
- **Isolation**: `runId/workerId/TC-014-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Sync toàn bộ; tính totals bằng bộ dữ liệu biết trước
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không mất trang/nhân đôi chỉ số; currency/date đúng contract
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-014-004"></a>

## TC-014-004 — Retry lỗi provider

- **Phụ thuộc nghiệp vụ**: [TC-014-001](../flows/TD-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md#tc-014-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Job lỗi mạng rồi trả thành công
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP, FX-ADS.
- **Isolation**: `runId/workerId/TC-014-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Retry sync cùng account/window
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không nhân đôi stats/job side effect; trạng thái/error rõ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-014-005"></a>

## TC-014-005 — Tenant và ngắt kết nối

- **Phụ thuộc nghiệp vụ**: [TC-014-001](../flows/TD-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md#tc-014-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: A/B có ad account; A disconnect
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP, FX-ADS.
- **Isolation**: `runId/workerId/TC-014-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Truy cập account B; chạy job đã xếp của A
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chéo org bị chặn; job kiểm tra lại kết nối trước dùng provider
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-014-900"></a>

## TC-014-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-014-001](../flows/TD-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md#tc-014-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP, FX-ADS.
- **Isolation**: `runId/workerId/TC-014-900/attempt`; không truyền artifact sang case khác.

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
| `OP-94eba4f26996` | `GET /api/v1/ad-performance/facebook/oauth/start` | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts) (dòng 18) |
| `OP-909fbcff2c68` | `GET /api/v1/ad-performance/facebook/oauth/callback` | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts) (dòng 24) |
| `OP-6e3e090be0c5` | `GET /api/v1/ad-performance/facebook/status` | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts) (dòng 35) |
| `OP-3943b198a3ca` | `GET /api/v1/ad-performance/facebook/ad-accounts` | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts) (dòng 41) |
| `OP-ccc7c253b617` | `POST /api/v1/ad-performance/facebook/ad-account` | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts) (dòng 47) |
| `OP-1e85fef55d4a` | `POST /api/v1/ad-performance/facebook/sync` | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts) (dòng 53) |
| `OP-8f22fe5bcb36` | `GET /api/v1/ad-performance/facebook/campaigns` | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts) (dòng 59) |
| `OP-16d97ab44a6d` | `GET /api/v1/ad-performance/facebook/sync-logs` | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts) (dòng 65) |
| `OP-c52c81a1c16a` | `DELETE /api/v1/ad-performance/facebook/disconnect` | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts) (dòng 71) |
| `OP-727014c6e0bf` | `GET /api/v1/ad-performance/google/oauth/start` | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts) (dòng 20) |
| `OP-f66b0e796322` | `GET /api/v1/ad-performance/google/oauth/callback` | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts) (dòng 27) |
| `OP-a181506e97de` | `GET /api/v1/ad-performance/google/status` | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts) (dòng 38) |
| `OP-352397036671` | `GET /api/v1/ad-performance/google/customers` | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts) (dòng 45) |
| `OP-ee895e355523` | `GET /api/v1/ad-performance/google/accounts` | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts) (dòng 52) |
| `OP-1ee9372ea45a` | `POST /api/v1/ad-performance/google/customer` | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts) (dòng 59) |
| `OP-9683de956894` | `POST /api/v1/ad-performance/google/accounts` | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts) (dòng 66) |
| `OP-219d90eb1b2c` | `POST /api/v1/ad-performance/google/sync` | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts) (dòng 73) |
| `OP-035a2900f445` | `GET /api/v1/ad-performance/google/sync-jobs/:jobId` | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts) (dòng 80) |
| `OP-5d7a98945175` | `DELETE /api/v1/ad-performance/google/disconnect` | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts) (dòng 87) |
| `OP-955b77dd36cd` | `GET /api/v1/integrations` | [apps/api/src/integrations/integrations.controller.ts](../../../apps/api/src/integrations/integrations.controller.ts) (dòng 17) |
| `OP-bcec868a5401` | `POST /api/v1/integrations/:provider/connect` | [apps/api/src/integrations/integrations.controller.ts](../../../apps/api/src/integrations/integrations.controller.ts) (dòng 23) |
| `OP-5840317cbe74` | `POST /api/v1/integrations/:provider/test` | [apps/api/src/integrations/integrations.controller.ts](../../../apps/api/src/integrations/integrations.controller.ts) (dòng 33) |
| `OP-0c8633682408` | `DELETE /api/v1/integrations/:provider` | [apps/api/src/integrations/integrations.controller.ts](../../../apps/api/src/integrations/integrations.controller.ts) (dòng 39) |
| `OP-cf4324314e5a` | `GET /api/v1/integrations/:provider/campaigns` | [apps/api/src/integrations/integrations.controller.ts](../../../apps/api/src/integrations/integrations.controller.ts) (dòng 45) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
