# Test design FLOW-039: Quay Video với Teleprompter & Bóc băng Giọng nói AI (Video Transcription)

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-CONTENT`, `FX-BROWSER`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-039-001](../flows/TD-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md#tc-039-001) | P1 | Teleprompter và nguồn ký | [TC-038-001](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-001) | Không ([]) |
| [TC-039-002](../flows/TD-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md#tc-039-002) | P0 | Nguồn/recording tenant khác | [TC-039-001](../flows/TD-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md#tc-039-001) | Không ([]) |
| [TC-039-003](../flows/TD-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md#tc-039-003) | P1 | Bóc băng file mẫu | [TC-039-001](../flows/TD-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md#tc-039-001) | Không ([]) |
| [TC-039-004](../flows/TD-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md#tc-039-004) | P1 | Đoạn lỗi và retry | [TC-039-001](../flows/TD-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md#tc-039-001) | Không ([]) |
| [TC-039-005](../flows/TD-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md#tc-039-005) | P0 | Quyền media và SSRF | [TC-039-001](../flows/TD-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md#tc-039-001) | Không ([]) |
| [TC-039-900](../flows/TD-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md#tc-039-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-039-001](../flows/TD-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md#tc-039-001) | Không ([]) |

<a id="tc-039-001"></a>

## TC-039-001 — Teleprompter và nguồn ký

- **Phụ thuộc nghiệp vụ**: [TC-038-001](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Script riêng của A; camera/media giả lập
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-CONTENT.
- **Isolation**: `runId/workerId/TC-039-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Mở nguồn; rewrite; quay/tải theo UI
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Script/bản ghi đúng user; signed link hợp lệ theo hạn
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-039-002"></a>

## TC-039-002 — Nguồn/recording tenant khác

- **Phụ thuộc nghiệp vụ**: [TC-039-001](../flows/TD-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md#tc-039-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: A biết source ID/signed link sai
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-CONTENT.
- **Isolation**: `runId/workerId/TC-039-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Đọc nguồn/download
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không lộ script/video B; link hết hạn không truy cập
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-039-003"></a>

## TC-039-003 — Bóc băng file mẫu

- **Phụ thuộc nghiệp vụ**: [TC-039-001](../flows/TD-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md#tc-039-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Audio/video cục bộ có transcript chuẩn và glossary
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-CONTENT.
- **Isolation**: `runId/workerId/TC-039-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Probe/upload; xử lý STT stub
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Trạng thái/chunks/transcript có thể đối chiếu; glossary áp dụng đúng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-039-004"></a>

## TC-039-004 — Đoạn lỗi và retry

- **Phụ thuộc nghiệp vụ**: [TC-039-001](../flows/TD-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md#tc-039-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Một chunk timeout, các chunk khác thành công
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-CONTENT.
- **Isolation**: `runId/workerId/TC-039-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Retry chunk; retry cùng job
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không nhân đôi đoạn/text hoặc charge trái hợp đồng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-039-005"></a>

## TC-039-005 — Quyền media và SSRF

- **Phụ thuộc nghiệp vụ**: [TC-039-001](../flows/TD-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md#tc-039-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Camera bị từ chối; URL private/quá lớn/format sai
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-CONTENT.
- **Isolation**: `runId/workerId/TC-039-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Quay/probe/import từng biến thể
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- UI báo lỗi; không treo; không tải nội mạng hoặc file vượt policy
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-039-900"></a>

## TC-039-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-039-001](../flows/TD-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md#tc-039-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-CONTENT.
- **Isolation**: `runId/workerId/TC-039-900/attempt`; không truyền artifact sang case khác.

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
| `OP-98ddf17f409a` | `POST /api/v1/content-marketing/analyze-video` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 167) |
| `OP-51bdfaeb97cc` | `POST /api/v1/content-marketing/teleprompter/rewrite` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 277) |
| `OP-fc28127c0559` | `POST /api/v1/content-marketing/teleprompter-source` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 282) |
| `OP-91dc31d58b43` | `GET /api/v1/content-marketing/teleprompter-source/:id` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 290) |
| `OP-41ef37ff5a60` | `GET /api/v1/content-marketing/teleprompter-signed/:id` | [apps/api/src/content-marketing/teleprompter-signed-download.controller.ts](../../../apps/api/src/content-marketing/teleprompter-signed-download.controller.ts) (dòng 11) |
| `OP-12a4d2d38eeb` | `POST /api/v1/video-transcriptions` | [apps/api/src/video-transcription/video-transcription.controller.ts](../../../apps/api/src/video-transcription/video-transcription.controller.ts) (dòng 45) |
| `OP-f8e78771c1cb` | `POST /api/v1/video-transcriptions/probe-url` | [apps/api/src/video-transcription/video-transcription.controller.ts](../../../apps/api/src/video-transcription/video-transcription.controller.ts) (dòng 76) |
| `OP-b8318f5d3e15` | `GET /api/v1/video-transcriptions/glossary` | [apps/api/src/video-transcription/video-transcription.controller.ts](../../../apps/api/src/video-transcription/video-transcription.controller.ts) (dòng 81) |
| `OP-c83a7a06f850` | `GET /api/v1/video-transcriptions/:id` | [apps/api/src/video-transcription/video-transcription.controller.ts](../../../apps/api/src/video-transcription/video-transcription.controller.ts) (dòng 86) |
| `OP-a92b8a6bbf94` | `GET /api/v1/video-transcriptions/:id/download-video` | [apps/api/src/video-transcription/video-transcription.controller.ts](../../../apps/api/src/video-transcription/video-transcription.controller.ts) (dòng 91) |
| `OP-688578764f27` | `GET /api/v1/video-transcriptions/:id/download-transcript` | [apps/api/src/video-transcription/video-transcription.controller.ts](../../../apps/api/src/video-transcription/video-transcription.controller.ts) (dòng 100) |
| `OP-31fff035c74f` | `PATCH /api/v1/video-transcriptions/:id` | [apps/api/src/video-transcription/video-transcription.controller.ts](../../../apps/api/src/video-transcription/video-transcription.controller.ts) (dòng 110) |
| `OP-f4d317ada1b0` | `POST /api/v1/video-transcriptions/:id/retry` | [apps/api/src/video-transcription/video-transcription.controller.ts](../../../apps/api/src/video-transcription/video-transcription.controller.ts) (dòng 119) |
| `OP-435619db04eb` | `POST /api/v1/video-transcriptions/:id/cancel` | [apps/api/src/video-transcription/video-transcription.controller.ts](../../../apps/api/src/video-transcription/video-transcription.controller.ts) (dòng 124) |
| `OP-cf1cc2fac692` | `POST /api/v1/video-transcriptions/:id/retry-chunk` | [apps/api/src/video-transcription/video-transcription.controller.ts](../../../apps/api/src/video-transcription/video-transcription.controller.ts) (dòng 129) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
