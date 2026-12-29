# Local8080 — contract triển khai CRO

Chốt trước build/deploy,27/12/2026. Chủ dự án yêu cầu đưa bản CRO đã PASS73 nhóm lên local8080. Không push GitHub hoặc triển khai domain ngoài local.

1. Chuẩn bị context riêng: source baseline đúng bản web đang chạy (hash baseline viewport và trước CRO bằng nhau), cộng đúng10 file CRO. Loại11 sửa đổi Content Marketing của tác vụ khác khỏi artifact bằng bản trước sửa **khớp hash baseline** từ Git/runtime; không restore/ghi đè workspace. Source đang làm việc giữ nguyên. Nếu không dựng lại được hash chính xác thì dừng.
2. Build API và web trước khi thay runtime, frozen lockfile. Không migrate/seed DB, không build/recreate worker/DB/nginx. Lưu image rollback và public version cũ. Chỉ recreate API/web qua compose --no-deps --no-build, giữ environment cũ; nginx chỉ reload để nhận IP upstream.
3. Nếu kiểm tra sau triển khai lỗi: dừng tại case đó, cleanup fixture/browser/container test; quay lại image API/web và public version trước đợt này. Không restore DB. Giữ kết quả FAILED và bằng chứng trước khi xử lý/chạy lại.

## Expected cố định của4 case mới

| Case | Input/thao tác | Expected |
|---|---|---|
| CRO-LOCAL01 | Image mới,buildId/public version; GET health/ready/login/home/privacy/facebook-integration/facebook/data-deletion; so baseline58 container/source/env | API/web đúng image mới; env không đổi;56 container còn lại không đổi ID/image/env/running; source workspace không đổi; route200; buildId đúng; trang Sương Spa gốc giữ nguyên hash |
| CRO-LOCAL02 | Chạy module compiled trong API với fixture Sương Spa14 block/21 hộp, brief chân mày, fake provider/Prisma | Form nhãn riêng dịch vụ/thời gian, keys/schema giữ nguyên; CTA consult Gửi yêu cầu tư vấn; Countdown thiếu purpose phải review; Outline đủ21 hộp/vai riêng; ảnh Yoga mismatch; catalog900000/60 dùng đúng và không mang sang skin. Provider Outline nhận toàn pagePlan; không gọi LLM/Meta/DB thật |
| CRO-LOCAL03 | Next production8080,auth/page/autosave fixtures trong context riêng; compiled API tạo Outline/content cho copy; Apply,Undo,Redo,ACK,reload | Outline đã duyệt được giữ; trước Apply copy không đổi; Apply/lưu/Undo/Redo/reload đúng; Form key/lịch/public gốc không đổi; không JS error hoặc request ghi ra website/ngoài fixture; không còn nhãn Timezone nhưng timer vẫn hiển thị |
| CRO-LOCAL04 | Production dialog: catalog brow900000/60,skin500000/40; bấm dùng dữ kiện; chọn ngày15/01/2030 lúc20:00 VN; purpose+consent; đổi purpose; mobile390 | Giá chỉ dùng khi bấm; đổi dịch vụ không mang giá cũ,quay lại giữ nháp; calendar ra2030-01-15T13:00:00.000Z; đổi purpose hủy consent; không tràn viewport hoặc JS error |

Input/expected/actual/PASS/FAILED từng bước phải ghi Test Lab. Chỉ chạy case sau khi case trước PASS. Cuối lượt luôn đóng context/browser, kiểm source/runtime của **bản mới được giữ theo yêu cầu** không thay đổi trong test và hash trang gốc không đổi; cleanup ghi riêng. Fixture ghi trong RAM, không tạo lead/trang thật. Read-only transaction SELECT/ROLLBACK đóng trước/sau kiểm thử. Không nhận PASS cho LLM trả phí,OAuth/Meta thật,UAT hay73 nhóm source được chạy lại trên production.

Browser dùng đúng package Playwright1.63/headless153. Kết quả source73 nhóm được giữ riêng;4 nhóm này là nghiệm thu production local có phạm vi rõ ràng. Không cộng assertion hoặc lượt chạy lặp thành case mới.

Preflight build hai lần dừng vì một worker Opinion Test Lab khác xuất hiện/biến mất. Chưa có image/site nào bị thay. Trước kiểm thử local, phân biệt58 container website baseline với helper `opinion-upg-<runId>` của tác vụ kia: chỉ nhận diện khi có report đúng runId và network none. Vẫn bảo vệ toàn bộ58 baseline (chỉ2 API/web được thay khi deploy); helper ngoài scope được ghi riêng, không dừng/xóa hoặc nhận cleanup hộ. Container lạ khác hoặc thay đổi bất kỳ baseline protected nào đều phải dừng. Đây là bổ sung phạm vi tài nguyên trước chạy case, không thay expected56 container website còn lại bất biến.

## Build gate phát hiện thêm lỗi

Build API đầu PASS; web compile PASS nhưng lint FAILED do pure utility có tên `useTemplateServiceFacts` bị hiểu thành React Hook khi gọi trong onClick và code CRO chưa Prettier. Không tắt lint hoặc quy tắc Hooks. Đổi tên canonical thành `applyTemplateServiceFacts`, giữ alias cũ cùng tham chiếu để tương thích; định dạng đúng10 file CRO, chỉ8 file thực sự đổi hash. Lưu source trước/sau tại build-fix-source.json, giữ log FAILED. Không thay logic nghiệp vụ hoặc sửa Content Marketing. Chạy lại nguyên3 case facts +3 facts UI trên source sau sửa;4 case production chạy sau full build mới. LOCAL02 bổ sung expected `factsAliasCompatible:true`; các expected nội dung/schema/giá/lịch giữ nguyên.

Khi API image đã build xong và web còn build, chạy trước cùng case `CRO-LOCAL02` bằng adapter `lp-ai-cro-candidate` trong container network none, không bootstrap server/DB. Dùng nguyên expected của production LOCAL02 (`local-expected.cjs`). Đây là lần thực thi thêm của cùng ID case, không tính case phân biệt thứ5; chỉ deploy sau candidate PASS+cleanup PASS và web full build PASS.

Trước triển khai, bổ sung candidate preflight cho compiled `LandingPagesService.generateTemplateContent`: snapshot Sương Spa, cùng brief, provider không cấu hình, Prisma/billing/Redis fixtures; expected proposals không rỗng, đủ21 hộp, source fallback. Đây là phần kiểm tra generation được dùng lại trong LOCAL03, không ghi trang thật hoặc hạ expected khi lỗi.

## Source của tác vụ khác tiếp tục thay đổi trước deploy

API/web full build đã PASS nhưng guard global source dừng finalize trước khi chạm website: tác vụ Content Marketing tiếp tục đổi10 trong11 file đã loại khỏi artifact. Danh sách/hash lưu concurrent-source-drift.json, giữ nguyên các file ấy. Context đã đóng băng chỉ chứa baseline cũ +10 file CRO nên không phải build lại/đưa phần sửa của tác vụ kia vào website. Trước khi chạy bất kỳ production case nào, chốt lại phạm vi source guard: toàn bộ source ngoài đúng11 path được loại trừ phải bất biến (bao gồm tất cả10 file CRO và Auth/Facebook); thay đổi ở11 path của tác vụ kia được ghi hash riêng, không nhận là do task này sửa hoặc cleanup hộ. File mới/khác danh sách vẫn làm FAILED. Case LOCAL01 và cleanup kiểm protected source theo phạm vi này, cùng dữ liệu trang và56 container khác như expected ban đầu. Không thay kết quả/expected của các lượt đã chạy; candidate preflight vẫn kiểm toàn bộ source snapshot của riêng lượt đó.

## Giữ bản kết hợp đã được tác vụ kia deploy

Trước khi up API/web, guard phát hiện Opinion release đã thay cả hai image. Không ghi đè bằng candidate cũ vì sẽ mất nâng cấp Content Marketing. Đối chiếu trong API mới: đúng8 file CRO API/Shared khớp source hiện hành, gồm canonical/alias mới. Chấp nhận kiểm tra **bản kết hợp đang chạy**, giữ cả hai nâng cấp; LOCAL01 expected identity trỏ image thực tế được ghi rõ provenance trong deployed.json, không trỏ candidate chưa deploy. Expected hành vi của cả4 case giữ nguyên, chưa có production run nào trước quyết định này.

Public version còn ghi build cũ nên chỉ đồng bộ metadata với .next/BUILD_ID thực tế. Không recreate container, không ghi DB.56 container và env vẫn đối chiếu baseline ban đầu. Lưu tag backup riêng cho bản kết hợp; không dùng rollback trước Opinion release để xóa nâng cấp của tác vụ kia. Nếu test lỗi, giữ image kết hợp và dừng xử lý tại case đó, không tự rollback image do task khác đã deploy.
