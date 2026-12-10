# [FLOW-072] Gợi ý và tự phân công theo kỹ năng, tải việc, lịch sẵn sàng

> Cập nhật theo source ngày 01/12/2026. Không suy luận năng lực/phẩm chất nhân viên từ dữ liệu thiếu.

## 1. Điều kiện tiên quyết

FLOW-054/064 có nhân viên/tài khoản đang hoạt động; FLOW-057 có task. Người phân công có `manageMembers`; cấu hình chính sách bởi chủ workspace.

## 2. Tác nhân tham gia

Chủ workspace, chủ task, người nhận việc, bộ quét tự phân công.

## 3. Thành phần hệ thống liên quan

- [WorkAssignmentService](../../apps/api/src/work-management/work-assignment.service.ts), [panel phân công](../../apps/web/src/components/work-management/work-assignment-panel.tsx), [work-events.ts](../../apps/api/src/work-management/work-events.ts).
- Model: `WorkAssignmentProfile`, `WorkAssignmentPolicy`, `WorkTask`, `WorkOutbox`.

## 4. Quy trình thực hiện

1. Cấu hình từng hồ sơ: kỹ năng, phút sức chứa, số task tối đa, cờ sẵn sàng, ngày/giờ làm việc, múi giờ, ngày vắng. Cập nhật có kiểm tra version.
2. Chủ workspace chọn nhóm tự giao, kỹ năng yêu cầu, phút ước tính mặc định và bật/tắt policy. Tự động còn phụ thuộc công tắc `autoAssignment`.
3. Xem gợi ý theo task: lọc tài khoản còn quyền edit; tính tải mở từ task chưa xong/chưa lưu trữ, loại mẫu và đếm qua các trang DB.
4. Trả kỹ năng phù hợp, số việc/phút mở, phần tải không được phép xem, số việc thiếu ước tính và lịch sẵn sàng. Chỉ `canFit` khi đủ dữ liệu, kỹ năng, thời gian và sức chứa; sắp xếp ưu tiên phù hợp rồi tải thấp.
5. Phân công thủ công gửi Employee ID và `expectedVersion`, tái kiểm tra quyền nhận việc; gọi service trách nhiệm để cập nhật phụ trách chính/thông báo.
6. Tự phân công phát job khi policy bật, task thuộc actor sở hữu được cấu hình và chưa có phụ trách chính. Khi xử lý kiểm tra lại policy/version, quyền, dữ liệu tải và điều kiện phù hợp trước khi gán; không có ứng viên thì giữ task chờ xử lý.

## 5. Dữ liệu đầu vào và đầu ra

- Vào: profile/policy/version; task và Employee ID nhận việc.
- Ra: danh sách ứng viên kèm chứng cứ tải/khả dụng, phụ trách chính, audit và thông báo.

## 6. Ngoại lệ, bảo mật và kịch bản nghiệm thu

- `partialWorkload`, `unknownEstimates`, thiếu estimate/profile đều phải hiển thị/được tính đúng; không lấy phần nhìn thấy làm toàn bộ tải để tự động giao.
- Checklist: đang nghỉ/vắng; ngoài giờ; sai kỹ năng; đủ tải; thiếu estimate; tải bị giới hạn ACL; nhận việc khác làm thay đổi tải; hai job giao cùng task; policy bị tắt/nhân sự bị thu hồi. Chưa chạy trong lần cập nhật này.

## 7. Luồng liên quan

FLOW-065 trách nhiệm; FLOW-067 tiếp nhận; FLOW-068/071 tạo task; FLOW-075 điều phối. [Mục lục](./README.md).

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/work-management`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/work-management/assignment/settings` | [apps/api/src/work-management/work-assignment.controller.ts](../../apps/api/src/work-management/work-assignment.controller.ts#L48) |
| `PATCH /api/v1/work-management/assignment/profile` | [apps/api/src/work-management/work-assignment.controller.ts](../../apps/api/src/work-management/work-assignment.controller.ts#L51) |
| `PATCH /api/v1/work-management/assignment/policy` | [apps/api/src/work-management/work-assignment.controller.ts](../../apps/api/src/work-management/work-assignment.controller.ts#L54) |
| `GET /api/v1/work-management/assignment/tasks/:id` | [apps/api/src/work-management/work-assignment.controller.ts](../../apps/api/src/work-management/work-assignment.controller.ts#L57) |
| `POST /api/v1/work-management/assignment/tasks/:id` | [apps/api/src/work-management/work-assignment.controller.ts](../../apps/api/src/work-management/work-assignment.controller.ts#L60) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/api/src/work-management/work-scheduler.service.ts](../../apps/api/src/work-management/work-scheduler.service.ts)
- [apps/api/src/work-management/work-outbox.service.ts](../../apps/api/src/work-management/work-outbox.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-072](../Test-Design/flows/TD-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-071](./FLOW-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md) | [Mục lục Flow](./README.md) | [FLOW-073 →](./FLOW-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md)
