# Triển khai sáu hạng mục Landing Page AI CRO

Trạng thái: **source PASS73/73 nhóm; local8080 có CRO và4/4 case production PASS, cleanup PASS**. Xem [kết quả local](../../test%20case/landing-page-ai-cro-upgrade/LOCAL-RESULTS.md) và [bảng nghiệm thu source](../../test%20case/landing-page-ai-cro-upgrade/ACCEPTED-RUNS.md). Các kết quả source và baseline trước deploy phía dưới được giữ nguyên theo thời điểm thực hiện.

## 1. Form đúng ý nghĩa, giữ contract CRM

- Slot mang thêm inputType/inputRole, nhận diện theo key/kiểu trường thay vì tìm chữ `name` ở bất kỳ vị trí nào.
- `service` → Dịch vụ quan tâm; `preferred_date` → Thời gian mong muốn. Placeholder theo đúng loại dữ liệu.
- Field tùy chỉnh giữ nhãn/ví dụ cũ để duyệt; review phát hiện trùng nhãn/sai nghĩa.
- Không thay id/name/required/fieldType hoặc tự xóa field. Không bổ sung kiểu date vào schema Form cũ trong đợt này.

## 2. CTA thể hiện đúng thao tác

- Consult Spa: Gửi yêu cầu tư vấn cho các action Form/submit.
- Booking vẫn là Gửi nhu cầu đặt lịch, không xác nhận đã giữ chỗ.
- Điện thoại/email/Zalo/checkout và nhánh khóa học kế thừa hành động cũ.
- Review chỉ ra CTA gợi giữ chỗ/đặt hẹn/báo giá tức thì khi mục tiêu đang là gửi yêu cầu tư vấn. Không tự đổi URL hoặc metadata mục tiêu của trang cũ.

## 3. Countdown có mục đích và xác nhận

- Bổ sung ô hỏi đồng hồ đếm tới sự kiện/ưu đãi nào, cùng xác nhận của chủ Spa.
- Đổi mục đích hoặc lịch sẽ hủy xác nhận trước đó; lưu lại đúng brief theo org/page.
- Review yêu cầu purpose + consent + lịch tương lai khớp preview. Ngày hợp lệ riêng lẻ chưa được coi là đủ dữ kiện.
- Giữ lịch mẫu, không tự gia hạn; ẩn/hiện vẫn phải duyệt. Offer-only/khối ẩn không bị buộc duyệt timer.
- Bỏ dòng kỹ thuật `Timezone: …` khỏi canvas/trang công khai của Countdown; giữ cấu hình múi giờ và cách tính đếm ngược. Có assertion riêng kiểm timer vẫn hiển thị.

## 4. Outline phân vai toàn trang

- Benefits và từng Features có bộ ý/mục đích riêng; Process nêu quy trình gửi yêu cầu, không tự tạo quy trình chuyên môn.
- Mỗi request refine Outline nhận conversionGoal và kế hoạch tất cả Section, bên cạnh dữ kiện và Section đang viết.
- Giữ ID/fingerprint/số hộp/ý đã duyệt. Mẫu kiểm tra vẫn đủ21 hộp.
- Review phát hiện đoạn dài trùng hoặc gần như trùng giữa Section, không tự xóa nội dung. Đây là kiểm tra bảo thủ theo độ trùng từ, chưa phải bảo đảm ngữ nghĩa độc nhất của mọi câu.

## 5. Ảnh theo chủ đề và cảnh báo có ích

- Nhận diện các ảnh mẫu Spa tổng quát spa-01/02/03 lệch dịch vụ chân mày; đề xuất minh họa chủ đề tương ứng khi không có ảnh được chọn phù hợp.
- Với ảnh được chọn trong brief, ưu tiên metadata đúng chủ đề; tôn trọng primary image và ảnh khóa. Ảnh chưa xác định cần người dùng duyệt.
- Alt minh họa ghi rõ loại minh họa; ảnh tự chọn chưa mô tả được không được tự dùng tên dịch vụ làm mô tả chính xác.
- Gộp cảnh báo trùng cùng kind/block/slot để không tăng số việc phải rà soát một cách giả tạo.
- **Giới hạn:** chưa có vision model kiểm chứng nội dung mọi ảnh. Metadata/tên file chỉ là tín hiệu chọn ảnh; không chứng nhận ca thực tế/quyền sử dụng hay kết quả điều trị.

## 6. Tái sử dụng dữ kiện, tránh mang nhầm giữa dịch vụ

- Danh mục dịch vụ hiện có hiển thị giá/thời lượng kèm nút Dùng giá và thời lượng này. Chỉ khi bấm mới đưa vào brief; không biến giá0 thành miễn phí hoặc tự tạo giảm giá.
- FAQ giá/thời gian dùng dữ kiện đã cung cấp; câu trả lời chỉ mời liên hệ khi chưa đủ thông tin được review riêng.
- Đổi dịch vụ sẽ dùng mô tả đúng dịch vụ mới, không tự chuyển giá/offer/review/lịch/cam kết/ảnh chọn của dịch vụ trước.
- Giữ nháp riêng theo dịch vụ trong phiên dialog, bao gồm dịch vụ tự nhập chưa có ID. Quay lại sẽ khôi phục phần đã chỉnh.
- Mô tả đầy không bị cắt để nhét thêm thời lượng; hiển thị yêu cầu rút gọn. Trường hợp chỉ có thời lượng không được gây lỗi hoặc ghi đè giá người dùng đang nhập.
- Không ghi lại danh mục gốc, không tự xác nhận dữ kiện do AI suy đoán.

## 7. Source và phạm vi bảo vệ

Bảy file hiện có sửa trong Landing Page AI:

- `packages/shared/src/landing-page-template-content.ts`
- `packages/shared/src/landing-page-template-content-plan.ts`
- `packages/shared/src/landing-page-template-content-review.ts`
- `apps/api/src/landing-pages/landing-page-ai.service.ts`
- `apps/api/src/landing-pages/landing-pages.service.ts`
- `apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx`
- `apps/web/src/components/landing-pages/landing-page-renderer.tsx`

Ba helper mới: `landing-page-template-form-semantics.ts`, `landing-page-template-media-quality.ts`, `landing-page-template-service-brief.ts` trong shared/src.

Không sửa CSS/menu/tab dùng chung, Auth/Facebook/OAuth/webhook hay env. Không ghi lên trang Sương Spa thật. [Bằng chứng cuối](./IMPLEMENTATION-VERIFICATION.json) PASS: đúng10 file sản phẩm trong scope,11 file Content Marketing từ tác vụ khác giữ nguyên;58 container giữ ID/image/env/running; draft/published của trang gốc giữ nguyên digest. Không đồng nghĩa đã test chức năng Meta thật hoặc mọi tab khác.

## 8. Cách kiểm thử và giới hạn triển khai

Test Lab: http://127.0.0.1:4404; adapter `lp-ai-cro-*`, các suite hồi quy giữ expected. [Test Design](../../test%20case/landing-page-ai-cro-upgrade/TEST-DESIGN.md), [Test Case](../../test%20case/landing-page-ai-cro-upgrade/TEST-CASES.md), [kết quả](../../test%20case/landing-page-ai-cro-upgrade/RESULTS.md).

Đợt source ban đầu được kiểm thử bằng môi trường cô lập, trước khi có yêu cầu deploy tiếp theo. Không nhận PASS cho AI trả phí, UAT người mới, A/B conversion hoặc Meta/OAuth thật; không nhận toàn bộ618/688 case chỉ từ các suite đã chạy.

Cập nhật theo yêu cầu deploy tiếp theo: đã sửa tên pure utility thành `applyTemplateServiceFacts` (giữ alias cũ), định dạng Prettier, chạy lại6 lượt facts PASS+cleanup; full API/web candidate build PASS. Guard phát hiện Opinion release đã deploy đủ CRO nên giữ bản kết hợp để bảo toàn Content Marketing. Đã đồng bộ public version, kiểm4 case production local PASS+cleanup. [Bằng chứng hiện hành](./LOCAL-DEPLOYMENT-VERIFICATION.json), build `lpb-a985c370-cc8a-4876-a812-38ff4950a0a8`; provenance image thực tế khác candidate riêng được ghi trong báo cáo local.

Nghiệm thu gồm26 nhóm mới và47 hồi quy (72 chức năng +1 typecheck16/noEmit),162 assertions; Builder Apply/Undo/Redo/autosave/reload PASS hai lượt liên tiếp. Không chạy full monorepo build/typecheck: còn1 diagnostic dependency `sharp` trong image cũ ngoài target. Lịch sử FAILED và cách xử lý nguồn thay đổi đồng thời/browser không khớp được giữ trong báo cáo, không sửa oracle để nhận PASS.
