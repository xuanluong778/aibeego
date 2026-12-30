# Kết quả Row / Column / Element

Đã cập nhật local8080, Web build **lpb-9e933630-032e-4f2c-b26a-1442c657d588**, API **828e98729cc1**. Đúng 22 file sản phẩm được overlay từ bản local đã nghiệm thu.

Đã chuẩn hóa **200 managed templates** trong DB bằng backup + CAS transaction. Nội dung/ID/metadata ngoài hierarchy được giữ; digest toàn bộ trang khách hàng và template ngoài phạm vi giữ nguyên. Backup: `D:\Backup VPS\Backup new\aibeego\tmp\test-lab\67ea6ecf1c1d\templates-before.json`. Không restore toàn DB.

| Gate thực thi | Nhóm PASS | Cleanup | Run |
| --- | --- | --- | --- |
| lp-rows-shared | 12/12 | PASS | c2e9a50c6c0d |
| lp-rows-directional | 8/8 | PASS | 3dba04142e94 |
| lp-rows-nested-regression | 6/6 | PASS | b322675771ce |
| lp-rows-catalog | 4/4 | PASS | ca4dd8afe0ac |
| lp-rows-compile | 1/1 | PASS | f586324d45dd |
| lp-rows-typecheck | 1/1 | PASS | 539072a74faa |
| lp-rows-layout-ui | 7/7 | PASS | 915604783a4d |
| lp-rows-overlay-ui | 8/8 | PASS | 0051eea5ce29 |
| lp-rows-native-ui | 4/4 | PASS | bc56e74a7fe4 |
| lp-rows-compat-ui | 4/4 | PASS | 0f13fa29028a |
| lp-rows-scope | 1/1 | PASS | 1192ce28ea7c |
| lp-rows-migration | 1/1 | PASS | cbb437d59b55 |
| lp-rows-build-web | 1/1 | PASS | 850639ca23e2 |
| lp-rows-build-api | 1/1 | PASS | afc351ce1d4b |
| lp-rows-artifact | 3/3 | PASS | ba1da277f36b |
| lp-rows-candidate-ui | 21/21 | PASS | b6aae713efb3 |
| lp-rows-deploy | 1/1 | PASS | ccff6dba9faf |
| lp-rows-local-artifact | 3/3 | PASS | 4a4aefa398a9 |
| lp-rows-local-ui | 21/21 | PASS | f712a89d7a7b |
| lp-rows-live-migration | 1/1 | PASS | 67ea6ecf1c1d |

Compat gồm400 phép đối chiếu toàn bộ200mẫu × hai viewport375/1366, kèm form callback, xóa/Undo, mobile popover và kéo splitter. Native gồm17loại block, Agency/Cream typography, Pricing, Countdown, HTML và anchor lead. Production candidate và local chạy bundle Next thật; dữ liệu API/auth/autosave được cô lập ở trình duyệt.

Giữ nguyên **56 service khác**, môi trường API/Web và byte API dist/Auth/OAuth; artifact gate đối chiếu trước/sau. Thay đổi topbar từ tác vụ đồng thời được giữ riêng, không đưa vào overlay Builder và không restore đè. Bằng chứng tại `tmp/lp-canonical-rows-20261229/external-source-drift.json`.

## Lịch sử lỗi và sửa

Giữ toàn bộ các run FAILED/INTERRUPTED trong Test Lab. Các lỗi thật đã xử lý: mất nội dung Pricing, mất CSS/eyebrow native sau đổi Row, header cố định bị ảnh hưởng bởi metadata, popover mobile bị modal Sidebar che, preset Row chèn sai ngữ cảnh và nhân bản Row cũ thêm thừa wrapper. Các lỗi fixture/adapter (selector, await, slug mẫu, animation stabilization, dùng compiled artifact cũ và script rehearsal đóng Prisma trước khi await snapshot) được phân biệt với lỗi sản phẩm; expected nội dung/geometry không hạ chuẩn để đạt PASS.

Run `d5f7bbeb8649` bị ngắt khi Windows chặn atomic rename; recovery-only có proof tài nguyên và runtime. Run `bb7aa24d018a` còn FAILED, cleanup ban đầu phát hiện tác vụ ngoài sửa topbar; recovery xác nhận tài nguyên riêng đã dọn và giữ file ngoài phạm vi, rồi gate được chạy mới. Không đổi các lượt này thành test PASS. Run `f0b01e8b8941` có 7 nhóm UI PASS nhưng bị chặn cleanup khi tác vụ header triển khai Web song song; recovery-only xác minh tài nguyên và baseline tích hợp, giữ trạng thái test FAILED. Bản Builder kế thừa release header đã nghiệm thu local 5/5, không rollback bản header. Chi tiết lịch sử trong IMPLEMENTATION-VERIFICATION.json.

## Giới hạn xác nhận

- Form/CRM được kiểm ở contract field names và host callback bằng fixture; chưa chạy gửi lead thật vào CRM của khách hàng.
- Không gọi AI trả phí, Meta API thật hoặc thực hiện lại Facebook OAuth/App Review.
- Đối chiếu mẫu dùng ảnh/font ngoài bị chặn và thời gian cố định; không nhận PASS cho khả dụng asset bên ngoài hoặc độ giống mọi animation.
- Không gán618/688/315case thiết kế thành đã chạy. Sau gate UI, full build phát hiện lỗi lint/Prettier; đã xử lý biến thừa và định dạng, giữ tương đương AST của22file qua bằng chứng format-semantic-proof.json, rồi compile/build và production UI lại.

Một assertion build đã ghi cấu hình môi trường nhạy cảm ra log do nhầm image-env với runtime-env. Các log local của lượt đó đã được che và kiểm lại không còn khớp giá trị khóa đã biết; kiểm tra mới chỉ ghi digest. Giá trị từng xuất hiện trong output cuộc trò chuyện không thể thu hồi bằng việc che file local, nên các khóa đó cần được thay có phối hợp với các tích hợp. Không tự xoay khóa/OAuth trong tác vụ Builder.

Test Lab: http://127.0.0.1:4424. Mỗi suite chạy bằng `TEST_LAB_PORT=4424 node scripts/test-lab/run.cjs <suite>` (PowerShell: đặt `$env:TEST_LAB_PORT="4424"` trước lệnh).


Ảnh nghiệm thu local (API/auth/autosave fixture trên bundle production thật): [Popover4hướng](images/element-popover.png), [Bảng chia cột](images/custom-row-editor.png).

Chưa chạy riêng: Redo bằng thao tác UI sau mọi biến thể Row; đóng overlay khi kéo Element/chuyển Preview; thiết bị cảm ứng thật, Firefox/Safari; stress hiệu năng Canvas250block; đối chiếu custom layout trên toàn bộ200mẫu. Đối chiếu400phép ở trên là metadata preserve, không được tính thành200mẫu đã thử mọi kiểu chia cột.
