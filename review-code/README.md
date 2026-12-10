# Tài liệu Flow nghiệp vụ AiBeego

[Mục lục 77 Flow và bản đồ phụ thuộc](./Flow/README.md) được cập nhật ngày **10/12/2026** trên working tree hiện tại; giữ nguyên mã Flow và mã test case cũ.

- Giữ mã và tên file FLOW-001–062; bổ sung FLOW-063–077 cho phiên thiết bị, workspace/cộng tác, ACL/trách nhiệm, vòng đời task, mẫu/lặp, automation, AI, kế hoạch, phân công, kết nối nghiệp vụ, báo cáo, vận hành và các điểm vào còn thiếu.
- [Bảng đối chiếu code](./Flow/MATRIX-CODE.md) liên kết màn hình/API với Flow phụ trách; mỗi Flow có danh sách endpoint và link controller.
- [Lịch sử cập nhật](./Flow/CHANGELOG.md) ghi các mô tả đã sửa và cách kiểm tra lại.
- [Flow test case và tra cứu 77 Flow](./Flow/TEST-CASE-FLOWS.md): quy trình thực hiện test, sơ đồ và liên kết case/scenario của từng Flow.
- [Test design cho 77 Flow](./Test-Design/README.md): **618 mã case**, gồm 459 case nghiệp vụ, 75 case contract tham số hóa và 84 bước E2E trong 14 scenario. Đợt này thêm 55 case nghiệp vụ và 8 scenario/49 bước; giữ 514 ID cũ.
- [Bảng quyết định, dữ liệu biên và kỹ thuật thiết kế](./Test-Design/DESIGN-MATRICES.md): quyền, OTP, gói, credit, tiền, kho, messaging, ZIP và tranh chấp async.
- [Mẫu ghi kết quả test](./Test-Design/TEST-RUN-TEMPLATE.md) và [báo cáo phần bổ sung](./Test-Design/REVIEW-2026-12-10.md).

Số Flow là định danh tham chiếu, không phải chuỗi bắt buộc thực thi. Điều kiện từng luồng mới quyết định dữ liệu/quyền cần có trước.

Đã kiểm tra tính nhất quán tài liệu, dependency/fixture và planner. **Chưa chạy các case sản phẩm**: tất cả giữ DESIGNED / NOT_IMPLEMENTED. Độ phủ danh mục source không thay thế kiểm thử chức năng; lần cập nhật này chỉ sửa tài liệu và công cụ thiết kế.
