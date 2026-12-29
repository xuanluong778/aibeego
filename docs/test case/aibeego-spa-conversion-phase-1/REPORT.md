# Báo cáo kiểm tra và kế hoạch chuyển đổi Spa đợt1

## 1. Việc quan trọng nhất: bảo toàn dữ liệu và quyền trước

Đề xuất nâng cấp tiếp theo từng nhóm nhỏ, kế thừa backend/Builder hiện có.
Chưa nên đổi đồng loạt toàn bộ menu và mẫu của mọi tổ chức. Website AiBeeGo
đã chuyên Spa; phần còn lại là đưa trải nghiệm ứng dụng và tạo trang về đúng
hành trình của Spa mà không làm hỏng khách đang dùng ngành khác.

Chưa kiểm cấu hình quyền runtime nên không kết luận website đang hở quyền.
Nhưng source có shadow-mode cho permission guard; sidebar nhánh dựng nhóm chỉ
lọc mục admin. Đây là rủi ro cần kiểm P0, không được chỉ đổi nhãn rồi phát hành.

## 2. Những gì có sẵn, không cần xây lại

- Trang chủ Spa xanh đậm/cam và header Đăng nhập đã được triển khai trước đó.
- Source có10 hướng thiết kế Spa và copy riêng; chọn3 hướng để kiểm thử trước.
- API thư viện có filter category; editor có spec/slot/content, upload, autosave,
  preview và lịch sử; Form có routing CRM/assignee theo bản publish.
- Test Builder/Form/save/tenant/parity đã có nhiều adapter dùng lại được.

Đã có source không đồng nghĩa template đang publish hoặc luồng đã được nghiệm
thu. Đợt này chưa truy vấn DB catalog, chưa chạy test hay kiểm website lại.

## 3. Những gì còn thiếu trong phạm vi đề xuất

1. Mapping menu Spa theo công việc và quyền; giữ entry Chức năng khác/URL cũ.
2. Default Spa ở **cả thư viện và tạo mới**, đồng thời giữ lựa chọn chủ động.
3. Lối sửa thủ công đơn giản; không bắt người mới tạo nội dung bằng AI/credit.
4. Kiểm hành trình mẫu→sửa→lưu/reload→publish→Form→CRM→người phụ trách.
5. Rollout theo tổ chức và rollback giữ dữ liệu đã tạo; nghiệm thu với người mới.

Không tạo lịch xác nhận từ một yêu cầu hẹn, không tự bật kịch bản/gửi tin, không
xóa template ngành khác hoặc ép trang cũ chuyển mẫu. Website tư vấn mailto/tel
và LeadForm của Spa là hai luồng khác nhau.

## 4. Tài liệu đã lập

- `SCOPE-AND-PLAN.md`: phạm vi,8 contract đề xuất, menu kế thừa route,6 gateG0–G5.
- `TEST-DESIGN.md`: rủi ro, ma trận, oracle, race/conflict, điều kiện vào/ra.
- `TEST-DATA.md`: alias tổ chức/user/permission/CRM/page/mẫu/ảnh/khách thử; setup,
  teardown và baseline/canary cho môi trường cô lập.
- `TEST-CASES.md` và JSON:40 case,80 bước đã ghi input/expected; actual chưa chạy.
- `REUSE-MATRIX.md`: phần tái sử dụng và adapter/mapping còn thiếu, tránh viết
  lại toàn bộ315case Builder.
- `SOURCE-REVIEW.md` và snapshot: các file đã đối chiếu, khoảng thiếu và bằng chứng.

## 5. Điểm cần khóa trước giao code

Các contract C01–C08 là đề xuất để chủ dự án xem xét, chưa được áp vào hệ thống.
Cần chốt việc rollout theo tổ chức, default mẫu, trường trong panel đơn giản và
mapping quyền. Cần lấy slug/version thực của3 mẫu trong sandbox và permission
manifest của module ngoài LP. Thiếu đầu vào đó thì đánh BLOCKED ở gate tương ứng,
không để người sửa code tự thay expected khi đang chạy test.

Kiểm thử CRM/lịch đang có một số script đọc Prisma và chọn tổ chức đầu tiên.
Không chạy trực tiếp script đó vào DB website; chỉ tái sử dụng sau khi bọc
adapter PG/Redis/provider riêng có cleanup/baseline được chứng minh.

## 6. Trạng thái và bước tiếp theo

Lượt này **chỉ đọc source và tạo tài liệu**, không sửa source ứng dụng, không
chạy test nghiệp vụ, không ghi/restore DB, không deploy hoặc chạy quảng cáo.
40case và cleanup đều **NOT_RUN**; chưa có adapter/mapping đầy đủ cho bộ SP1.
Đối chiếu cấu trúc tài liệu hoặc hash file không được tính thành test PASS.

Tiếp theo là khóa contract/fixture, lập prompt giao **riêng G0**, rồi triển khai
và test G0 trong môi trường cô lập. Chỉ qua G1 khi test và cleanupG0 đều PASS.
Không cần viết prompt dài hoặc viết lại engine. Khi thực thi phải xuất báo cáo
Test Lab, lưu riêng functional result và cleanup. Phase2 G08/G09 cũ vẫn chưa
được tự động coi hoàn tất bởi kế hoạch mới này.
