# Dữ liệu thử, setup và teardown

Toàn bộ tên/giá/số dưới đây là dữ liệu giả lập nội bộ, không liên hệ thật. ID là
alias, runner phải tạo UUID hợp lệ trong sandbox, gắn `SP1_<runId>` và ghi manifest.

| Fixture | Nội dung cố định |
|---|---|
| ORG-A | An Nhiên Spa QA, trải nghiệm Spa bật, OWNER-A/EDITOR-A/VIEWER-A/NONE-A |
| ORG-B | Digi QA legacy, trải nghiệm Spa tắt; dữ liệu ngành khác |
| ORG-C | Mộc QA Spa khác, cờ Spa bật; có page cùng slug vớiA |
| USER-A1 | User active cùngA, có nhận Lead; assignedTo manual target |
| USER-A2 | User active cùngA, duy nhất eligible trong policy autoAssign đã khóa |
| USER-C1 | User active củaC, không được dùng trong CRM/Form củaA |
| Perm Editor | `lead.read`, `lead.write`; quyền module khác theo manifest, không suy từ role |
| Perm Viewer | Chỉ`lead.read`; API create/update/publish bị từ chối |
| Perm None | Không có`lead.read`/`lead.write`, không OWNER/SUPER_ADMIN bypass |
| PIPE-A/STAGE-A | Pipeline/stage cùngA; stage thuộcPIPE-A; mapping được ghi trước chạy |
| PIPE-C/STAGE-C | CủaC để kiểm tenant; không attach vào pageA |
| LP-A-OLD | Native page trước chuyển đổi, Grid12/cột con, Form F1+CTA; published khác draft |
| LP-B-HTML | Trang HTML import trước chuyển đổi, ảnh cũ và CSS riêng; URL/domain fixture giữ nguyên |
| LP-A-DUP/LP-C-DUP | Cùng slug `qa-spa-duplicate`, hai tenant; public thiếu scope không chọn ngẫu nhiên |
| T-A/T-B/T-C |3 mẫu từ hướng booking-first/offer-conversion/local-business; slug/version/checksum phải điền bằng catalog sandbox thực tế |
| T-OTHER |1 mẫu ngành khác đang dùng, không xóa hoặc đổi category |
| SERVICE-1 | Chăm sóc da QA, giá gốc599000, ưu đãi399000, thời lượng60 phút |
| IMAGE-1/2 | File PNG1024×768 vàJPEG800×600 do QA tạo/sở hữu; file hỏng `.jpg`; object củaC để kiểm quyền |
| LEAD-1 | Khách QA01, điện thoại0900000001, email `qa01@example.test`, need=Chăm sóc da QA |
| LEAD-2 | Khách QA02,0900000002, email `qa02@example.test`, lịch mong muốn15:00 ngày fixture |
| UTM | source=`qa_spa`, medium=`test`, campaign=`SP1_<runId>` |

Không dùng số điện thoại giả để gửi SMS/gọi, không gửi email tới alias. Sandbox
provider sink đếm message/write, expected0 trừ API ghi fixture được chủ đích test.
Không dùng ảnh/tên khách thật, không sao chép DB website để có fixture tiện hơn.

## Các profile setup/cleanup dùng trong case

- **CL-UI:** profile browser mới, API fixture theo permission/tenant, chặn mọi
  request ghi ngoài fixture. Sau case đóng tab/context/browser, xóa storage và
  request routes do case tạo; ghi lỗi console, baseline file/container unchanged.
- **CL-DATA:** PG/Redis/upload/network disposable; manifest UUID/runId; seed
  bản dữ liệu trên, đọc baseline row counts+semantic hashes+publication+owner.
  Case ghi dữ liệu chỉ vào đây. Finally ngắt browser/worker, rollback transaction
  hoặc hủy container/volume/network/uploads sở hữu run; xác minh không còn handle,
  cổng, file tạm hoặc job của run. Kiểm canary website không có write từ run.
- **CL-UAT:** tài khoản sandbox riêng cho từng người, ngừng provider; trước mỗi
  người khôi phục fixture riêng. Ghi trợ giúp/thời gian/chỉ số với đồng ý tham gia;
  sau buổi đóng session, dọn dữ liệu sandbox và xóa PII khỏi evidence chia sẻ.
- **CL-RELEASE:** môi trường sandbox clone cấu hình ứng dụng, image/source/config
  manifest được pin; bật/tắt rollout có snapshot config. Sau test giữ lại đúng
  dữ liệu mới chủ đích của kịch bản rollback để assert, rồi dọn môi trường sở hữu
  run. Không “dọn” bằng restore DB website. Deploy website thật là lượt riêng,
  tài nguyên giữ chạy phải được kê là deployment baseline, không giả đã xóa.

Setup thất bại một phần cũng đi finally; cleanup có lỗi ghi FAILED/UNKNOWN,
không tự gọi PASS. Tái sử dụng tag cũ hoặc delete không scoped run bị cấm.

Baseline bất biến phải đối chiếu ngoài counts: ID/orgId, draft/published specs,
schema/meta chưa sửa, CRM/assignee/pipeline, asset reference, slug/domain,
permission sets và public URL. Counts bằng nhau chưa chứng minh không mất dữ liệu.
