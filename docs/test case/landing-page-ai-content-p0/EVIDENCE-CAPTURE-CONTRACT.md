# Capture trước sửa AI_EVIDENCE_INVALID

Chốt trước chạy, 26/12/2026. Chưa sửa source sản phẩm.

EVD-CAP01: đọc copy trang Sương Spa bằng transaction readonly; brief cố định Sương Spa/Điêu khắc chân mày 3D giống LOCAL-02 trước. Wrapper chỉ lưu proposal text/evidence/factIds từ kết quả thực của chatCompletion, không chỉnh response, prompt, validator hoặc input để đạt PASS.

Expected của bước chụp: provider có ít nhất một call HTTP thành công; lưu được ít nhất một proposal raw có slotId để đối chiếu evidence. Case này chỉ là chuẩn bị bằng chứng, không tính AI đã tạo nội dung hợp lệ, không thay expected LOCAL-02 (phải có slot nguồn ai).

Setup/teardown: source/runtime baseline, copy bộ nhớ, credit fixture như LOCAL-ACCEPTANCE; giữ hash draft/published gốc; không ghi DB website hoặc gọi Meta. Cleanup riêng kể cả khi capture fail. Không lưu API key/header hoặc dữ liệu CRM vào artifact.
