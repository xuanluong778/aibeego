# Tài liệu Flow nghiệp vụ AiBeego

[Mục lục 86 Flow và bản đồ phụ thuộc](./Flow/README.md) được cập nhật ngày **16/12/2026** trên working tree hiện tại; giữ nguyên 77 mã/file Flow gốc và toàn bộ 688 ID thiết kế trước đó (`618` gốc + `70` đợt 12/12).

- Giữ mã và tên file FLOW-001–062; bổ sung FLOW-063–077 cho phiên thiết bị, workspace/cộng tác, ACL/trách nhiệm, vòng đời task, mẫu/lặp, automation, AI, kế hoạch, phân công, kết nối nghiệp vụ, báo cáo, vận hành và các điểm vào còn thiếu.
- Bổ sung FLOW-078–086: cấu hình SEO, website/WordPress, viết bài đơn, scorer/autofix/link/ảnh, bulk/lịch, Auto Update/restore, knowledge/map/skill, Ads check đa phương tiện và AI tối ưu/handoff.
- [Bảng đối chiếu code](./Flow/MATRIX-CODE.md) liên kết màn hình/API với Flow phụ trách; mỗi Flow có danh sách endpoint và link controller.
- [Lịch sử cập nhật](./Flow/CHANGELOG.md) ghi các mô tả đã sửa và cách kiểm tra lại.
- [Flow test case và tra cứu 86 Flow](./Flow/TEST-CASE-FLOWS.md): quy trình thực hiện test, sơ đồ và liên kết case/scenario của từng Flow.
- [Test design cho 86 Flow](./Test-Design/README.md): **706 mã case**, gồm 522 case nghiệp vụ, 84 case contract tham số hóa và 100 bước E2E trong 16 scenario. Đợt 12/12 thêm 70 ID; đợt 16/12 bổ sung 18 ID và tối ưu `sourceImpactMap`, giữ đủ 688 ID trước đó.
- [Bảng quyết định, dữ liệu biên và kỹ thuật thiết kế](./Test-Design/DESIGN-MATRICES.md): quyền, OTP, gói, credit, tiền, kho, messaging, ZIP, tranh chấp async, tài chính 11.1–11.3, chống trùng nguồn, onboarding/vertical pack và quà tặng Admin.
- [Mẫu ghi kết quả test](./Test-Design/TEST-RUN-TEMPLATE.md) và [báo cáo phần bổ sung 10/12](./Test-Design/REVIEW-2026-12-10.md).
- [Rà soát Content SEO / Content Ads ngày 12/12](./Test-Design/REVIEW-2026-12-12.md) và [Rà soát & tối ưu ngày 16/12](./Test-Design/REVIEW-2026-12-16.md): phạm vi, ánh xạ Test Lab cô lập, giới hạn source và bằng chứng kiểm tra tài liệu; khác kết quả test sản phẩm.

Số Flow là định danh tham chiếu, không phải chuỗi bắt buộc thực thi. Điều kiện từng luồng mới quyết định dữ liệu/quyền cần có trước.

Manifest thiết kế giữ DESIGNED / NOT_IMPLEMENTED; **không tuyên bố 706 case đã chạy**. Các bộ regression cô lập trong Test Lab (`connections-*`, `admin-gifts-*`, `autopilot-prompt8`, `content-prompt9`, `transactions-prompt10`, `reports-prompt11`, `onboarding-prompt12`, `vertical-prompt13`, `studio-*`, ...) có evidence riêng theo từng adapter, chưa ánh xạ một-một toàn bộ 706 ID này. Độ phủ danh mục source không thay thế kiểm thử chức năng.
