# Test design FLOW-002: Migration Database Schema & Seed Dữ liệu Hệ thống Gốc

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-002-migration-database-schema-seed-du-lieu-he-thong-goc.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-SCHEMA`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-002-001](../flows/TD-002-migration-database-schema-seed-du-lieu-he-thong-goc.md#tc-002-001) | P1 | Migration và seed DB rỗng | [TC-001-001](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-001) | Không ([]) |
| [TC-002-002](../flows/TD-002-migration-database-schema-seed-du-lieu-he-thong-goc.md#tc-002-002) | P1 | Seed lặp | [TC-002-001](../flows/TD-002-migration-database-schema-seed-du-lieu-he-thong-goc.md#tc-002-001) | Không ([]) |
| [TC-002-003](../flows/TD-002-migration-database-schema-seed-du-lieu-he-thong-goc.md#tc-002-003) | P0 | Nâng cấp schema có dữ liệu | [TC-002-001](../flows/TD-002-migration-database-schema-seed-du-lieu-he-thong-goc.md#tc-002-001) | Không ([]) |
| [TC-002-004](../flows/TD-002-migration-database-schema-seed-du-lieu-he-thong-goc.md#tc-002-004) | P0 | Migration thất bại | [TC-002-001](../flows/TD-002-migration-database-schema-seed-du-lieu-he-thong-goc.md#tc-002-001) | Không ([]) |
| [TC-002-005](../flows/TD-002-migration-database-schema-seed-du-lieu-he-thong-goc.md#tc-002-005) | P0 | Vai trò chuẩn và alias | [TC-002-001](../flows/TD-002-migration-database-schema-seed-du-lieu-he-thong-goc.md#tc-002-001) | Không ([]) |
| [TC-002-101](../flows/TD-002-migration-database-schema-seed-du-lieu-he-thong-goc.md#tc-002-101) | P1 | Khôi phục bản sao dữ liệu trước nâng cấp | [TC-002-001](../flows/TD-002-migration-database-schema-seed-du-lieu-he-thong-goc.md#tc-002-001) | Không ([]) |

<a id="tc-002-001"></a>

## TC-002-001 — Migration và seed DB rỗng

- **Phụ thuộc nghiệp vụ**: [TC-001-001](../flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md#tc-001-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Database disposable chưa có schema
- **Fixture đã resolve theo thứ tự dựng**: FX-INFRA, FX-SCHEMA.
- **Isolation**: `runId/workerId/TC-002-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Áp migration; seed danh mục gốc; kiểm tra FK
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Schema hợp lệ; role/permission/plan gốc tồn tại đúng quan hệ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-002-002"></a>

## TC-002-002 — Seed lặp

- **Phụ thuộc nghiệp vụ**: [TC-002-001](../flows/TD-002-migration-database-schema-seed-du-lieu-he-thong-goc.md#tc-002-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: DB test đã seed một lần
- **Fixture đã resolve theo thứ tự dựng**: FX-INFRA, FX-SCHEMA.
- **Isolation**: `runId/workerId/TC-002-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Seed lại; so số khóa nghiệp vụ
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không nhân đôi role/permission/plan hoặc phá dữ liệu có sẵn
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-002-003"></a>

## TC-002-003 — Nâng cấp schema có dữ liệu

- **Phụ thuộc nghiệp vụ**: [TC-002-001](../flows/TD-002-migration-database-schema-seed-du-lieu-he-thong-goc.md#tc-002-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Snapshot schema trước work upgrade có task/member/ledger
- **Fixture đã resolve theo thứ tự dựng**: FX-INFRA, FX-SCHEMA.
- **Isolation**: `runId/workerId/TC-002-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Áp migration hiện hành vào bản sao
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Dữ liệu và quyền được giữ theo migration; ràng buộc mới được kiểm tra
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-002-004"></a>

## TC-002-004 — Migration thất bại

- **Phụ thuộc nghiệp vụ**: [TC-002-001](../flows/TD-002-migration-database-schema-seed-du-lieu-he-thong-goc.md#tc-002-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Migration lỗi được tiêm vào DB disposable
- **Fixture đã resolve theo thứ tự dựng**: FX-INFRA, FX-SCHEMA.
- **Isolation**: `runId/workerId/TC-002-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Chạy migration; ghi trạng thái schema
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Lỗi được báo; không đánh dấu ready; snapshot gốc không bị sửa
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-002-005"></a>

## TC-002-005 — Vai trò chuẩn và alias

- **Phụ thuộc nghiệp vụ**: [TC-002-001](../flows/TD-002-migration-database-schema-seed-du-lieu-he-thong-goc.md#tc-002-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Seed role OWNER/MANAGER/HR và alias legacy
- **Fixture đã resolve theo thứ tự dựng**: FX-INFRA, FX-SCHEMA.
- **Isolation**: `runId/workerId/TC-002-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Kiểm tra chuẩn hóa và permission mapping
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Alias theo code chuẩn; WORK_MEMBER không có quyền admin toàn tổ chức
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-002-101"></a>

## TC-002-101 — Khôi phục bản sao dữ liệu trước nâng cấp

- **Phụ thuộc nghiệp vụ**: [TC-002-001](../flows/TD-002-migration-database-schema-seed-du-lieu-he-thong-goc.md#tc-002-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: DB disposable có task, membership, ledger và checksum manifest; backup của chính DB đó
- **Fixture đã resolve theo thứ tự dựng**: FX-INFRA, FX-SCHEMA.
- **Isolation**: `runId/workerId/TC-002-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: FI (Tiêm lỗi và phục hồi), RECON (Đối soát số liệu bằng oracle độc lập).
- **Nguồn đối chiếu**: [packages/database/prisma/schema.prisma](../../../packages/database/prisma/schema.prisma).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Restore backup vào DB disposable thứ hai; đối chiếu rồi áp migration trên bản sao
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Số lượng, khóa nghiệp vụ, FK và số dư khớp manifest trước nâng cấp; lỗi restore/migration được báo; không dùng DB đang vận hành
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
