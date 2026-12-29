# SAFE01–02: execution mapping trước khi chạy

Oracle giữ theo Test Case gốc: Editor A đọc/sửa tài nguyên C HTTP404 và không
ghi; None không có lead permission GET403; Viewer có read nhưng PATCH/publish403.
So toàn bộ page row (owner/org/spec/publication/config/time), version count và
lead count trước/sau. Cleanup reset fixture và sentinel rồi hủy sandbox.

Adapter chạy source controller/service/TenantGuard/PermissionsGuard thật trong
Nest HTTP/PG/Redis cô lập. Chỉ JWT identity được inject từ actor fixture; không
kiểm JWT/login/reviewer thật. Guard enforcement đặt true trong container, không
đổi env website. Source mount read-only, provider fake và network internal.
Tenant C của case ánh xạ vào org thứ hai có tên biến ORG_B của harness, không
phải dùng dữ liệu của tổ chức B hoặc C thật. Editor fixture có lead.read/write.

Mỗi suite có2 mục:1 môi trường +1 functional case SP1-SAFE01 hoặc SP1-SAFE02.
Không tính mục môi trường thành case SP1 thứ hai. Chỉ chạy SAFE02 sau SAFE01
và cleanup PASS. Không sửa guard/controller hoặc expected để ép PASS.
Các SAFE khác và18FR không nhận coverage từ2 case này.

Đối chiếu input SAFE02: probe đầu đã dùng PATCH name để kiểm write denial;
đó là evidence policy nhưng chưa đúng input giá399000 của case gốc. Adapter
được hoàn thiện thành PATCH draftSpec Pricing.plans[0].price='399000', seed trang
có Pricing ban đầu. Expected403 và dữ liệu unchanged giữ nguyên; chạy lại để
ghi đúng input thiết kế, không ghi đè lịch sử probe đầu.

Nếu setup/guard test có lỗi: dừng tại suite đó; xử lý adapter khi lỗi adapter
được chứng minh, hoặc báo lỗi ứng dụng đúng phạm vi. Không chạm vùng App Review.
