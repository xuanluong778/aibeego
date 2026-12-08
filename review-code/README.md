# Tài liệu Flow nghiệp vụ AiBeego

[Mục lục 77 Flow và bản đồ phụ thuộc](./Flow/README.md) được rà soát theo source tại workspace ngày 01/12/2026, gồm cả code đang sửa/chưa commit.

- Giữ mã và tên file FLOW-001–062; bổ sung FLOW-063–077 cho phiên thiết bị, workspace/cộng tác, ACL/trách nhiệm, vòng đời task, mẫu/lặp, automation, AI, kế hoạch, phân công, kết nối nghiệp vụ, báo cáo, vận hành và các điểm vào còn thiếu.
- [Bảng đối chiếu code](./Flow/MATRIX-CODE.md) liên kết màn hình/API với Flow phụ trách; mỗi Flow có danh sách endpoint và link controller.
- [Lịch sử cập nhật](./Flow/CHANGELOG.md) ghi các mô tả đã sửa và cách kiểm tra lại.
- [Test design cho 77 Flow](./Test-Design/README.md) bổ sung ngày 03/12/2026: từng case có phụ thuộc nghiệp vụ/thực thi, fixture riêng và quy tắc BLOCKED để tránh lỗi dây chuyền.

Số Flow là định danh tham chiếu, không phải chuỗi bắt buộc thực thi. Điều kiện từng luồng mới quyết định dữ liệu/quyền cần có trước.

Độ phủ danh mục source không thay thế kiểm thử chức năng. Lần cập nhật tài liệu không thay đổi code ứng dụng, database hoặc trạng thái hệ thống đang chạy.
