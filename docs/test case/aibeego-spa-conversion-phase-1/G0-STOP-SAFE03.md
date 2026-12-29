# Dừng tuần tự tại điều kiện vào SAFE03

**Hồ sơ lịch sử revision1.** Chủ dự án đã yêu cầu sửa thứ tự; revision2 tại
`G0-EXECUTION-PLAN.md` đã xử lý dependency của kế hoạch, G0 tiếp tục SAFE05.
SAFE03 được lên lịch sau rollout, vẫn NOT_RUN; không được coi lịch sử BLOCKED
hoặc expected dưới đây đã bị xóa/thay để PASS. Không sửa code để xử lý issue kế hoạch.

## 1. Các mục đã thực thi trong lượt này

| Lượt | Kết quả | Cleanup | Coverage được nhận |
|---|---|---|---|
| `ea0b39a918f7` / spa-review-safe01 | Môi trường và functional case PASS | PASS | SP1-SAFE01,2bước: EditorA GET/PATCH page foreign404; SQL/spec/owner/version không đổi |
| `dd8c88dbc0a1` / spa-review-safe02 | Môi trường và policy probe PASS | PASS | Probe HTTP dùng PATCH name; chưa nhận đúng input giá của SP1-SAFE02 |
| `2384558585dd` / spa-review-safe02 | Môi trường và functional case PASS | PASS | SP1-SAFE02,2bước: enforcement/permission fixture, NoneGET403, ViewerPATCH giá399000 và publish403; SQL/version/lead count không đổi |

SAFE02 chỉ chạy sau SAFE01+cleanup PASS. Probe đầu SAFE02 được giữ lịch sử;
đã hoàn thiện adapter đúng input giá gốc và chạy lại, không đổi expected403
hoặc dữ liệu chỉ để đạt PASS. Không cộng probe đầu thành một case SP1 khác.
Tổng coverage mới được nhận: **2case/4bước SP1**, không phải6case vì có3suite.

Controller/service/TenantGuard/PermissionsGuard lấy source thật. Auth identity
là fixture (không JWT thật); source chỉ đọc, enforce đặt trong container riêng,
provider fixture, PostgreSQL/Redis/network riêng. Không thay env website hoặc
tài khoản reviewer. Hai org của harness là alias kỹ thuật; foreignC của case
được ánh xạ thành ORG_B trong runner, không dùng dữ liệu website thật.

## 2. Điểm chặn có bằng chứng: G0-PLAN-001

**Loại:** lỗi thứ tự/phụ thuộc trong kế hoạch kiểm thử, không phải lỗi Facebook
App Review hoặc kết luận hệ thống bị rò quyền. **Mức:** chặn hoàn tất G0.

SAFE03 bước2 yêu cầu “Bật trải nghiệm Spa rồi tải lại”; SAFE04 bước2 và SAFE06
cũng cần rollout theo tổ chức thực tế. Nhưng C01 trong `SCOPE-AND-PLAN.md` nói
đây là contract đề xuất, “Tên cờ/cấu trúc lưu là quyết định kỹ thuật sau, không
coi source đã có cờ này”. Chưa có mapping action/flag/storage/API được pin để
thực hiện điều kiện đó. Trong các file đã đối chiếu:

- create/page.tsx đang mặc định mode AI;
- templates/page.tsx category mặc định rỗng;
- BusinessProfile DTO/service có industry/business signals, không xác lập đó
  là cờ rollout C01. Không được tự coi đổi industry là đã bật trải nghiệm mới.

Như vậy kế hoạch cũ đặt một số bài kiểm **sau triển khai rollout** vào gate
**trước triển khai**, tạo phụ thuộc vòng. Đây là vấn đề của kế hoạch đã lập;
không được đổ thành một bug chức năng App Review hoặc vá app đã duyệt.

**Actual SAFE03:** BLOCKED_PRECONDITION, chưa gửi action bật Spa, chưa chạy2bước,
cleanup NOT_RUN vì không tạo tài nguyên cho case này. SAFE04–06 và18FR vẫn
NOT_RUN. Không chạy vượt SAFE03, không giả flag trong fixture để nhận PASS.

## 3. Phương án xử lý cụ thể — đề xuất revision, chưa đánh PASS thay

Giữ nguyên expected của40case và18FR. Tách execution plan thành:

1. G0 trước thay đổi: kiểm tenant/quyền/public slug, baseline native+HTML hiện
   hữu, UI/auth/review fixture hiện có, protected source/runtime/config.
   Probe baseline không được nhận toàn bộ SAFE03/04 khi chưa có bước rollout.
2. Sau triển khai cờ opt-in **riêng LP** trong sandbox: chạy đầy đủ SAFE03,
   SAFE04, SAFE06 và FR06 trước bất kỳ rollout rộng nào.
3. Dùng tên trạng thái khác nhau: BASELINE_READY và PHASE1_ACCEPTED; không gọi
   tất cả case đã PASS từ một nhãn G0 mới. Giữ case chưa chạy/hoãn và lý do rõ.

Phương án này sửa dependency của execution plan, không hạ oracle, bỏ test khó,
đổi expected theo actual hoặc triển khai chức năng khi test chưa PASS. Chưa tự
áp revision để đi qua gate đang bị chặn. Cần khóa revision/mapping trước khi
tiếp tục theo trình tự yêu cầu. Không sửa sidebar/auth/OAuth/config App Review.

## 4. Bằng chứng và trạng thái

Test Lab: http://127.0.0.1:4386.

- `tmp/test-lab-spa-review-g0/ea0b39a918f7.json`
- `tmp/test-lab-spa-review-g0/dd8c88dbc0a1.json` (probe lịch sử)
- `tmp/test-lab-spa-review-g0/2384558585dd.json`
- `tmp/test-lab/<runId>/phase2-api.log`, `phase2-baseline.json`,
  `phase2-website-after.json`; runtime/case teardown và cleanup trong event log.

G0 toàn phần **BLOCKED_DEPENDENCY** tại SAFE03, chưa hoàn tất. Chưa chuyển sang
FR hoặc nâng cấp Spa. MarketingAutoAZ đã duyệt giữ nguyên; không deploy hoặc
tác động Page/Meta Dashboard, không ghi/restore DB website trong lượt này.
