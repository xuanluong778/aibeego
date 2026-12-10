# [FLOW-068] Mẫu công việc, lịch lặp và sinh task chống trùng

> Cập nhật theo source ngày 01/12/2026. Sinh task từ mẫu có nhánh thủ công và nhánh scheduler.

## 1. Điều kiện tiên quyết

FLOW-057 có task mẫu; người cấu hình là chủ/có `manageChecklist`; người sinh có quyền tạo trong dự án. Nhánh tự động cần gói công việc và công tắc `recurring` đang bật.

## 2. Tác nhân tham gia

Chủ task mẫu, thành viên có quyền dùng mẫu, scheduler công việc.

## 3. Thành phần hệ thống liên quan

- [WorkTemplateService](../../apps/api/src/work-management/work-template.service.ts), [WorkInsightsService](../../apps/api/src/work-management/work-insights.service.ts), [DTO mẫu](../../apps/api/src/work-management/dto/work-template.dto.ts).
- [Panel mẫu](../../apps/web/src/components/work-management/work-task-template-panel.tsx).
- Model: `WorkTask` với recurrence config/series/occurrence key, `WorkChecklistItem`, `WorkScheduleLease`.

## 4. Quy trình thực hiện

1. Chủ task cấu hình lịch `DAILY`/`WEEKLY`/`MONTHLY`, interval, ngày mốc, ngày kết thúc, múi giờ, ngày trong tuần, `businessDays`, bật/tắt; gửi `expectedVersion`.
2. Xem trước ngày sinh qua API template. Tính ngày theo múi giờ cấu hình; nhánh tháng co ngày về cuối tháng nếu cần; ngày cuối tuần có thể dời sang ngày làm việc.
3. Sinh thủ công theo ngày; scheduler vật hóa các lần lặp trong cửa sổ sắp tới từ các mẫu đang hoạt động, có phân trang/cursor.
4. Tạo task ở cột `NEW`, dịch ngày task/checklist theo ngày sinh, giữ nội dung và tiêu chí nghiệm thu, reset checklist chưa xong và tiếp nhận về chờ nếu cần.
5. Lọc assignee/watcher/reviewer và ACL đã mất hiệu lực. Sao chép quyền thủ công hợp lệ nhưng không sao chép quyền xóa file.
6. Dùng occurrence key theo series/ngày hoặc operation key của tác vụ nghiệp vụ; nếu đã tồn tại trả task cũ, `created: false`. Tạo mới gửi thông báo và phát sự kiện automation/phân công.

## 5. Dữ liệu đầu vào và đầu ra

- Vào: task mẫu, config lịch, ngày sinh, phiên bản.
- Ra: config/ngày xem trước, task được tạo hoặc task đã tồn tại, audit nguồn mẫu.

## 6. Ngoại lệ, bảo mật và kịch bản nghiệm thu

- Không sinh từ mẫu/task/dự án đã lưu trữ, đã xóa hoặc người tạo không còn quyền. Công tắc recurring kiểm soát nhánh scheduled; không mô tả như cấm mọi lần nhân bản thủ công.
- Checklist: tháng 28/29/30/31 ngày; ngày cuối tuần; until; chạy scheduler lặp lại/hai instance; thu hồi thành viên trước ngày sinh; tắt recurring; checklist reset và ngày dịch đúng. Chưa chạy trong lần cập nhật này.

## 7. Luồng liên quan

FLOW-069 sự kiện; FLOW-072 phân công; FLOW-073 task từ CRM/bán hàng; FLOW-075 scheduler. [Mục lục](./README.md).

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/work-management`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/work-management/tasks/:id/template` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L68) |
| `PATCH /api/v1/work-management/tasks/:id/template` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L77) |
| `POST /api/v1/work-management/tasks/:id/template/instantiate` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L86) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/api/src/work-management/work-scheduler.service.ts](../../apps/api/src/work-management/work-scheduler.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-068](../Test-Design/flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-067](./FLOW-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md) | [Mục lục Flow](./README.md) | [FLOW-069 →](./FLOW-069-tu-dong-hoa-cong-viec-dry-run-outbox.md)
