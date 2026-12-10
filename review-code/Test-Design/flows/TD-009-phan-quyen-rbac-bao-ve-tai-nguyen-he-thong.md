# Test design FLOW-009: Phân quyền RBAC & Bảo vệ Tài nguyên Hệ thống

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-WORK`, `FX-SALES`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-009-001](../flows/TD-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md#tc-009-001) | P0 | Quyền chuẩn theo vai trò | [TC-004-001](../flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md#tc-004-001) | Không ([]) |
| [TC-009-002](../flows/TD-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md#tc-009-002) | P0 | Không token/token bị thu hồi | [TC-009-001](../flows/TD-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md#tc-009-001) | Không ([]) |
| [TC-009-003](../flows/TD-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md#tc-009-003) | P0 | Chéo tenant qua ID/header | [TC-009-001](../flows/TD-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md#tc-009-001) | Không ([]) |
| [TC-009-004](../flows/TD-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md#tc-009-004) | P0 | Giá vốn và dữ liệu nhạy cảm | [TC-009-001](../flows/TD-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md#tc-009-001) | Không ([]) |
| [TC-009-005](../flows/TD-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md#tc-009-005) | P0 | VIEW và WORK_ONLY | [TC-009-001](../flows/TD-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md#tc-009-001) | Không ([]) |
| [TC-009-101](../flows/TD-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md#tc-009-101) | P0 | Download file với đường dẫn và chữ ký bị sửa | [TC-009-001](../flows/TD-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md#tc-009-001) | Không ([]) |

<a id="tc-009-001"></a>

## TC-009-001 — Quyền chuẩn theo vai trò

- **Phụ thuộc nghiệp vụ**: [TC-004-001](../flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md#tc-004-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Ma trận OWNER/MANAGER/HR/SALE/WORK_MEMBER
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-HRM, FX-STOCK, FX-WORKSPACE, FX-SALES, FX-WORK.
- **Isolation**: `runId/workerId/TC-009-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gọi cùng API đọc/ghi theo từng actor
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Kết quả khớp permission và scope thực tế; không suy quyền từ tên UI
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-009-002"></a>

## TC-009-002 — Không token/token bị thu hồi

- **Phụ thuộc nghiệp vụ**: [TC-009-001](../flows/TD-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md#tc-009-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: JWT sai chữ ký/hết hạn/session revoked
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-HRM, FX-STOCK, FX-WORKSPACE, FX-SALES, FX-WORK.
- **Isolation**: `runId/workerId/TC-009-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gọi route private và upload private
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không truy cập dữ liệu; middleware/guard không bị bỏ qua
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-009-003"></a>

## TC-009-003 — Chéo tenant qua ID/header

- **Phụ thuộc nghiệp vụ**: [TC-009-001](../flows/TD-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md#tc-009-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: User A; tài nguyên B; header workspace giả
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-HRM, FX-STOCK, FX-WORKSPACE, FX-SALES, FX-WORK.
- **Isolation**: `runId/workerId/TC-009-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Đọc/sửa/xóa bằng ID B
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không có side effect B; không chuyển ngữ cảnh CRM/finance bằng work header
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-009-004"></a>

## TC-009-004 — Giá vốn và dữ liệu nhạy cảm

- **Phụ thuộc nghiệp vụ**: [TC-009-001](../flows/TD-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md#tc-009-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Actor có xem sản phẩm nhưng không cost/profit
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-HRM, FX-STOCK, FX-WORKSPACE, FX-SALES, FX-WORK.
- **Isolation**: `runId/workerId/TC-009-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Lấy list/detail/export
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Che đúng trường và export; không chỉ giấu trên UI
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-009-005"></a>

## TC-009-005 — VIEW và WORK_ONLY

- **Phụ thuộc nghiệp vụ**: [TC-009-001](../flows/TD-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md#tc-009-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: VIEW task; WORK_ONLY token hợp lệ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-HRM, FX-STOCK, FX-WORKSPACE, FX-SALES, FX-WORK.
- **Isolation**: `runId/workerId/TC-009-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gọi write/delete task và module ngoài công việc
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Capability/entitlement chặn theo contract; không thừa quyền toàn app
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-009-101"></a>

## TC-009-101 — Download file với đường dẫn và chữ ký bị sửa

- **Phụ thuộc nghiệp vụ**: [TC-009-001](../flows/TD-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md#tc-009-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: File private A/B; signed URL còn hạn cho A; snapshot file hash
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-HRM, FX-STOCK, FX-WORKSPACE, FX-SALES, FX-WORK.
- **Isolation**: `runId/workerId/TC-009-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: EP (Phân vùng tương đương), SEC (Quyền, dữ liệu và đầu vào không tin cậy).
- **Nguồn đối chiếu**: [apps/api/src/common/middleware/authenticated-uploads.middleware.ts](../../../apps/api/src/common/middleware/authenticated-uploads.middleware.ts), [apps/api/src/common/uploads/upload-signed-url.ts](../../../apps/api/src/common/uploads/upload-signed-url.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Đổi file ID/path/query chữ ký; thử encoded traversal và token B
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Không đọc file ngoài scope hoặc ngoài thư mục cho phép; signed URL sửa không hợp lệ; không lộ đường dẫn nội bộ/secret
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
