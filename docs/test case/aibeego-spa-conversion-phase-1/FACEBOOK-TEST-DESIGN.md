# Test Design bảo vệ Facebook App Review — execution revision2

## 1. Phạm vi và thứ tự thực hiện

Theo yêu cầu chủ dự án: không sửa giao diện/tính năng/config phục vụ review.
Lượt được giao hiện tại: hoàn thiện tài liệu, khóa contract, chuẩn bị/kiểm G0.
Không tự chuyển sang sửa mẫu/menu/Builder hoặc chạy OAuth với Meta thật.

Thứ tự hiện hành: D1/D2 và môi trường → G0 baseline/hồi quy hành vi hiện có →
triển khai opt-in riêng LP trong sandbox → kiểm so trước/sau rollout → nâng cấp
mẫu/nội dung → nghiệm thu. Mapping chi tiết ở `G0-EXECUTION-PLAN.md` revision2.
FR06 chỉ chạy khi có rollout thật. FR01 capture trước và so sau thay đổi; không
nhận full case từ capture.11case FR02/03/04 và FR05-01/02 chạy baseline sandbox
trước code, rồi regression sau thay đổi. FR05-03 live và FR01-03 production
config giữ điều kiện quyền/evidence riêng, không giả PASS hoặc tự tác động app
Meta đã duyệt để mở gate local. Một check FAILED/BLOCKED dừng mục phụ thuộc.
Oracle P01–P07 và18case gốc được giữ nguyên.

## 2. Oracle cố định trước chạy

- P01: source UI/sidebar/navigation/auth/i18n/styles và API Meta/auto-post không
  thay đổi so snapshot bắt đầu lượt này. Baseline gồm file chưa commit hiện có,
  không lấy HEAD để đè thay đổi của chủ dự án.
- P02: config/container/reviewer gates đang chạy giữ nguyên; không provision,
  đổi quyền, đổi payment/OTP, bật enforcement global, hoặc sửa Meta Dashboard.
- P03: hồ sơ mục tiêu cần domain và App ID công khai được xác nhận. Cấu hình
  local8080 là baseline local, không tự đại diện cấu hình app review trên HTTPS.
  Tài liệu MarketingAutoAZ lịch sử không tự thay current AiBeeGo. Chưa xác định
  đúng hồ sơ thì BLOCKED, không lấy giá trị actual làm expected.
- P04: UI/route/tab/VI/EN/menu và flow reviewer kế thừa baseline. Mock không
  thay chứng cứ live grant hoặc dữ liệu Page thật được Meta trả về.
- P05: mọi request ghi, connect/disconnect/deauthorize/data deletion/post/message
  chỉ thực hiện vào provider và DB fixture cô lập có manifest, không reviewer thật.
- P06: tổ chức thử nghiệm Spa và reviewer tách biệt; khi chưa có cơ chế rollout
  thật thì case rollout NOT_RUN/BLOCKED, không giả flag trong fixture rồi nhận
  diện đó là tính năng production đã làm xong.
- P07: functional status và cleanup tách riêng; thiếu bằng chứng = NOT_RUN hoặc
  BLOCKED. Test tài liệu/hash không được quy đổi thành18 case chức năng PASS.

## 3. Ma trận và dữ liệu

Reviewer-QA: user OWNER giả lập, active subscription fixture, không bypass bởi
SUPER_ADMIN; email `reviewer@example.test`, organization REVIEW-QA. SPA-QA là
tổ chức riêng, EDITOR-QA và NONE-QA theo permission manifest. Không dùng credential
website hoặc META_REVIEWER_PASSWORD thật. Page P1/P2 có tên/avatar fixture riêng;
Page FOREIGN thuộc tổ chức khác. Provider fake ghi call ledger, không có network
ra Meta. AppId/configId của fixture có marker QA, không giả là app đã xác nhận.

Viewport1440/768/390/320, localeVI/EN; session mới/đã đăng nhập/hết hạn;
OAuth được chấp thuận hoặc hủy; Page list rỗng/lỗi/provider thành công;
save/disconnect đúng Page và case tenant khác. Public policy không cần login.

## 4. Lớp kiểm và giới hạn

1. Document gate: schema/ID/expected/actual NOT_RUN/cleanup profile/phạm vi và
   dẫn chiếu đủ. Chỉ xác minh tài liệu, không kiểm UI/API.
2. G0 capture: SHA256 source và public identifiers/config hash/image baseline
   đọc-only. Không in env secret/email/password/token hoặc raw docker inspect.
3. Sandbox preflight: mạng Docker internal, PG/Redis tmpfs, runner source RO,
   fixture writes + reset/destroy chỉ trên resource có label runId. Không mount
   `.env` vào runner, không dùng website DB. Canary thật là không có đường kết
   nối tới host/website từ runner, không phải boolean tự ghi websiteWrites=false.
4. UI/Nest/PG regression: test component/service thực tế với provider/auth fixture,
   mapping assertion từng FR case. Chưa có adapter đầy đủ thì không nhận coverage.
5. Live review: manual riêng với quyền/account được cho phép; không tự submit
   Meta hoặc disconnect Page để chứng minh. Chưa có bằng chứng live ghi NOT_RUN.

## 5. Setup/cleanup

CL-READ: before/after hash source+config/container; không HTTP auth login thật,
không DB website; owned artifacts là báo cáo được giữ. Không reset source/DB.
CL-ISOLATED: container/network tmpfs có nhãn runId; seed chỉ fixture, ghi SQL/Redis
actual; finally đóng connection, rm container/network sở hữu run và kiểm label,
cổng, mounts; hash/container website so lại. Lỗi setup một phần cũng finally.
CL-UI: browser context mới, origin fixture, deny external writes/network, provider
ledger; finally đóng context/browser/server fixture, baseline so lại.
CL-LIVE: chỉ plan/manual authorized; không chạy ở lượt này.

Không restore DB website hoặc sửa oracle để PASS. Cleanup UNKNOWN/FAILED chặn
gate ngay cả khi assertion chức năng PASS. Case chưa có adapter, thiếu manifest,
chưa test UI hoặc thiếu live đều có trạng thái riêng.

## 6. Điều kiện qua G0

Các mục G0 trong execution revision2 hoàn tất: tài liệu/manifest với provenance
rõ; protected baseline; sandbox thực tế; SAFE01/02/05; snapshot legacy;11case
review sandbox hiện có; cleanup PASS. Khi đó chỉ được ghi BASELINE_READY.
Preflight PG hoặc source hash không đủ qua G0. SAFE03/04/06 và FR06 còn NOT_RUN
cho tới sau triển khai C01, không được mô phỏng thành đã có rollout. Config
production/live không được nhận PASS từ manifest/source;18case chưa đủ evidence
thì không ghi nghiệm thu toàn bộ review. NAV01–06 đề xuất cũ DEFERRED_SCOPE.
