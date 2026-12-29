# Test Case chi tiết bảo vệ Facebook App Review

Revision1;18 case/36 bước; tất cả NOT_RUN, cleanup NOT_RUN. Expected P01–P07
được khóa trước chạy tại FACEBOOK-TEST-DESIGN.md. Mỗi iteration có actual riêng.
Các suite chuẩn bị G0 không được tính là đã chạy18case dưới đây.

## SP1-FR01-01 — Baseline source vùng bảo vệ

- P0; oracle: P01; cleanup: CL-READ.
- Setup: Design P01–P07 đã khóa; manifest target được xác nhận trước case phụ thuộc; môi trường và fixture theo FACEBOOK-TEST-DESIGN.md; không login/provider/DB thật.
- Trạng thái: NOT_RUN; cleanup NOT_RUN; automation NOT_MAPPED_FULL_CASE.

| Bước | Thao tác / input | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Đọc source hiện có: Danh sách file UI/auth/sidebar/i18n/CSS/Meta/auto-post theo protected manifest | Ghi path+hash, không sửa/reset; file dirty vẫn là baseline | CHƯA CHẠY | NOT_RUN |
| 2 | Đối chiếu sau lượt: Tính lại hash cùng tập file và phát hiện file thêm/xóa | Tập file và hash giữ nguyên; khác biệt có danh sách, không tự xóa diff | CHƯA CHẠY | NOT_RUN |

## SP1-FR01-02 — Baseline runtime/config

- P0; oracle: P02; cleanup: CL-READ.
- Setup: Design P01–P07 đã khóa; manifest target được xác nhận trước case phụ thuộc; môi trường và fixture theo FACEBOOK-TEST-DESIGN.md; không login/provider/DB thật.
- Trạng thái: NOT_RUN; cleanup NOT_RUN; automation NOT_MAPPED_FULL_CASE.

| Bước | Thao tác / input | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Đọc config có giới hạn: Inspect local containers, chỉ lấy image/id/env digest/public identifiers | Không log secret/reviewer email/password; runtime local được gắn nhãn local | CHƯA CHẠY | NOT_RUN |
| 2 | So sau lượt: So cùng containers/config/mounts và source .env digest | Không restart/update các service website; config/gates giữ nguyên | CHƯA CHẠY | NOT_RUN |

## SP1-FR01-03 — Khóa đúng hồ sơ đang review

- P0; oracle: P03; cleanup: CL-READ.
- Setup: Design P01–P07 đã khóa; manifest target được xác nhận trước case phụ thuộc; môi trường và fixture theo FACEBOOK-TEST-DESIGN.md; không login/provider/DB thật.
- Trạng thái: NOT_RUN; cleanup NOT_RUN; automation NOT_MAPPED_FULL_CASE.

| Bước | Thao tác / input | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Nhận manifest mục tiêu: Domain HTTPS/AppId được chủ dự án xác nhận, nguồn config runtime review được phép | Không suy từ tài liệu cũ hoặc local8080; thiếu dữ liệu ghi BLOCKED | CHƯA CHẠY | NOT_RUN |
| 2 | So config và URL public: Đối chiếu current review target và các URL/callback được pin | AppId/domain/callback đúng manifest; không tự sửa config khi lệch; mismatch FAILED/BLOCKED | CHƯA CHẠY | NOT_RUN |

## SP1-FR02-01 — Reviewer đăng nhập không đổi gates

- P0; oracle: P02, P04; cleanup: CL-ISOLATED.
- Setup: Design P01–P07 đã khóa; manifest target được xác nhận trước case phụ thuộc; môi trường và fixture theo FACEBOOK-TEST-DESIGN.md; không login/provider/DB thật.
- Trạng thái: NOT_RUN; cleanup NOT_RUN; automation NOT_MAPPED_FULL_CASE.

| Bước | Thao tác / input | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Login fixture: Reviewer-QA OWNER, subscription active, không SUPER_ADMIN | Login vào đúng tổ chức, không payment/SMS OTP mới; session đúng contract auth baseline | CHƯA CHẠY | NOT_RUN |
| 2 | Kiểm route chức năng: Mở Content và Connect channels với reviewer fixture | Không bị Spa flag/đổi quyền global chặn; không provision account thật | CHƯA CHẠY | NOT_RUN |

## SP1-FR02-02 — Entry menu và VI/EN

- P0; oracle: P04; cleanup: CL-UI.
- Setup: Design P01–P07 đã khóa; manifest target được xác nhận trước case phụ thuộc; môi trường và fixture theo FACEBOOK-TEST-DESIGN.md; không login/provider/DB thật.
- Trạng thái: NOT_RUN; cleanup NOT_RUN; automation NOT_MAPPED_FULL_CASE.

| Bước | Thao tác / input | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Mở menu baseline: 1440/768,VI/EN; Content→Kết nối kênh | Tên/icon/thứ tự/nút và active state theo baseline; route /content?tab=channels không đổi | CHƯA CHẠY | NOT_RUN |
| 2 | Refresh/Back: Reload tab channels, đổi tab rồi Back | Đúng tab/query, không nhảy về mode Spa hoặc mất điều khiển review | CHƯA CHẠY | NOT_RUN |

## SP1-FR02-03 — Reviewer mobile và keyboard

- P0; oracle: P04; cleanup: CL-UI.
- Setup: Design P01–P07 đã khóa; manifest target được xác nhận trước case phụ thuộc; môi trường và fixture theo FACEBOOK-TEST-DESIGN.md; không login/provider/DB thật.
- Trạng thái: NOT_RUN; cleanup NOT_RUN; automation NOT_MAPPED_FULL_CASE.

| Bước | Thao tác / input | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Mở trên mobile: 390/320; drawer/tab Connect channels; Tab/ShiftTab/Enter/Escape | Nút connect/list/save/disconnect còn truy cập được; layout/focus như baseline | CHƯA CHẠY | NOT_RUN |
| 2 | Đổi viewport/locale: 390VI→1440EN rồi về390VI | Không mất quyền/Page selection, không overlay Spa che đường review | CHƯA CHẠY | NOT_RUN |

## SP1-FR03-01 — OAuth start giữ đúng contract

- P0; oracle: P02, P03; cleanup: CL-ISOLATED.
- Setup: Design P01–P07 đã khóa; manifest target được xác nhận trước case phụ thuộc; môi trường và fixture theo FACEBOOK-TEST-DESIGN.md; không login/provider/DB thật.
- Trạng thái: NOT_RUN; cleanup NOT_RUN; automation NOT_MAPPED_FULL_CASE.

| Bước | Thao tác / input | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Start fixture: Reviewer-QA start Fanpage OAuth, provider stub; manifest app/config/scopes/callback đã pin | Request đúng flow và config; không trộn Messenger/Ads; không gọi Meta thật | CHƯA CHẠY | NOT_RUN |
| 2 | Đọc redirect đã che xác thực: So host/callback/app/config với manifest | Không chuyển callback sanglocalhost hoặc app khác; token không lộ URL/UI/evidence | CHƯA CHẠY | NOT_RUN |

## SP1-FR03-02 — Callback thành công fixture

- P0; oracle: P04, P05; cleanup: CL-ISOLATED.
- Setup: Design P01–P07 đã khóa; manifest target được xác nhận trước case phụ thuộc; môi trường và fixture theo FACEBOOK-TEST-DESIGN.md; không login/provider/DB thật.
- Trạng thái: NOT_RUN; cleanup NOT_RUN; automation NOT_MAPPED_FULL_CASE.

| Bước | Thao tác / input | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Grant fixture: Provider trả profile/Page fixture theo contract callback hiện có | Về đúng Content channels, session đúng tenant; không tạo workflow Spa | CHƯA CHẠY | NOT_RUN |
| 2 | Kiểm ledger/storage: Đọc server fixture và DOM sau callback | Chỉ tenant reviewer fixture có dữ liệu; không log token hoặc ghi Page production | CHƯA CHẠY | NOT_RUN |

## SP1-FR03-03 — Hủy OAuth và lỗi provider

- P0; oracle: P04, P05; cleanup: CL-ISOLATED.
- Setup: Design P01–P07 đã khóa; manifest target được xác nhận trước case phụ thuộc; môi trường và fixture theo FACEBOOK-TEST-DESIGN.md; không login/provider/DB thật.
- Trạng thái: NOT_RUN; cleanup NOT_RUN; automation NOT_MAPPED_FULL_CASE.

| Bước | Thao tác / input | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Hủy dialog: Provider fixture trả access_denied trong từng phiên sạch | Có thông báo/retry đúng baseline, không ghi Connected giả | CHƯA CHẠY | NOT_RUN |
| 2 | Giả lỗi Page list: Provider500 sau callback fixture | Lỗi rõ; các Page đã lưu trước đó còn nguyên, không tự disconnect hoặc đổi account | CHƯA CHẠY | NOT_RUN |

## SP1-FR04-01 — Danh sách Page do provider trả

- P0; oracle: P04, P05; cleanup: CL-ISOLATED.
- Setup: Design P01–P07 đã khóa; manifest target được xác nhận trước case phụ thuộc; môi trường và fixture theo FACEBOOK-TEST-DESIGN.md; không login/provider/DB thật.
- Trạng thái: NOT_RUN; cleanup NOT_RUN; automation NOT_MAPPED_FULL_CASE.

| Bước | Thao tác / input | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Load Pages: Stub trả P1/P2 managed với name/avatar khác biệt | UI hiện đúng P1/P2 và dữ liệu fixture, không thêm hardcoded Page vào production | CHƯA CHẠY | NOT_RUN |
| 2 | List rỗng: Iteration mới provider trả [] | Empty state rõ; không lấy Page tenant khác hoặc dữ liệu cũ làm success mới | CHƯA CHẠY | NOT_RUN |

## SP1-FR04-02 — Chỉ lưu Page đã chọn

- P0; oracle: P04, P05; cleanup: CL-ISOLATED.
- Setup: Design P01–P07 đã khóa; manifest target được xác nhận trước case phụ thuộc; môi trường và fixture theo FACEBOOK-TEST-DESIGN.md; không login/provider/DB thật.
- Trạng thái: NOT_RUN; cleanup NOT_RUN; automation NOT_MAPPED_FULL_CASE.

| Bước | Thao tác / input | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Chọn và Save: P1/P2 chưa kết nối, chọn duy nhấtP1 | Ledger/save và DB fixture chỉP1, không attachP2 hoặc gửi post/message | CHƯA CHẠY | NOT_RUN |
| 2 | Reload channels: GET fixture sau Save, mở trạng thái từngPage | P1 connected, P2 chưa connected; tenant khác không đổi; secret không hiển thị | CHƯA CHẠY | NOT_RUN |

## SP1-FR04-03 — Ngắt riêng Page và bảo toàn tenant

- P0; oracle: P04, P05; cleanup: CL-ISOLATED.
- Setup: Design P01–P07 đã khóa; manifest target được xác nhận trước case phụ thuộc; môi trường và fixture theo FACEBOOK-TEST-DESIGN.md; không login/provider/DB thật.
- Trạng thái: NOT_RUN; cleanup NOT_RUN; automation NOT_MAPPED_FULL_CASE.

| Bước | Thao tác / input | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Disconnect fixture: Seed P1/P2 connected; ngắtP1 qua service/API thật trong sandbox | P1 disconnected, P2 vẫn connected; không xóa dữ liệu khác ngoài contract hiện có | CHƯA CHẠY | NOT_RUN |
| 2 | Thử Page tenant khác: Reviewer-QA yêu cầu ngắt FOREIGN thuộcorgC | Request bị từ chối, Page FOREIGN và mọi connectionC giữ nguyên | CHƯA CHẠY | NOT_RUN |

## SP1-FR05-01 — Policy public không đổi

- P0; oracle: P01, P04; cleanup: CL-UI.
- Setup: Design P01–P07 đã khóa; manifest target được xác nhận trước case phụ thuộc; môi trường và fixture theo FACEBOOK-TEST-DESIGN.md; không login/provider/DB thật.
- Trạng thái: NOT_RUN; cleanup NOT_RUN; automation NOT_MAPPED_FULL_CASE.

| Bước | Thao tác / input | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | GET không login: /facebook-integration,/privacy,/terms,/facebook/data-deletion | 200public, nội dung/links/canonical theo baseline target; không bị auth/Spa redirect | CHƯA CHẠY | NOT_RUN |
| 2 | Mobile/EN: 390/320 và desktop, locale theo trang baseline | Thông tin pháp lý/AppReview đọc được; không thay app/domain/route đã nộp | CHƯA CHẠY | NOT_RUN |

## SP1-FR05-02 — Data deletion/status không tác động dữ liệu thật

- P0; oracle: P05; cleanup: CL-ISOLATED.
- Setup: Design P01–P07 đã khóa; manifest target được xác nhận trước case phụ thuộc; môi trường và fixture theo FACEBOOK-TEST-DESIGN.md; không login/provider/DB thật.
- Trạng thái: NOT_RUN; cleanup NOT_RUN; automation NOT_MAPPED_FULL_CASE.

| Bước | Thao tác / input | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Chạy status fixture: Page /facebook/data-deletion/status/QA-code với API fixture trạng thái chờ/hoàn tất | Hiện đúng trạng thái như baseline; không gửi request deletion thật | CHƯA CHẠY | NOT_RUN |
| 2 | Callback deletion fixture: Request đã xác thực theo contract hiện có, DB/provider giả lập trong sandbox | Chỉ dữ liệu QA trong phạm vi contract đổi; websiteDB và Page thật không bị xóa | CHƯA CHẠY | NOT_RUN |

## SP1-FR05-03 — Live hồ sơ review hiện tại

- P0; oracle: P03, P07; cleanup: CL-LIVE.
- Setup: Design P01–P07 đã khóa; manifest target được xác nhận trước case phụ thuộc; môi trường và fixture theo FACEBOOK-TEST-DESIGN.md; không login/provider/DB thật.
- Trạng thái: NOT_RUN; cleanup NOT_RUN; automation NOT_MAPPED_FULL_CASE.

| Bước | Thao tác / input | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Đối chiếu hồ sơ được phép: Nguồn Meta Dashboard/notes hiện tại hoặc evidence cung cấp có quyền | Đúng app/domain/callback, account flow; không dùng hồ sơ lịch sử thay current | CHƯA CHẠY | NOT_RUN |
| 2 | Live grant có quyền: Account được cho phép qua luồng Meta→Page list→select/save trong phạm vi cho phép riêng | Cần evidence live; mock/source check không được nhận PASS cho bước này; chưa được phép thì NOT_RUN/BLOCKED | CHƯA CHẠY | NOT_RUN |

## SP1-FR06-01 — Reviewer không nhận rollout Spa

- P0; oracle: P06; cleanup: CL-UI.
- Setup: Design P01–P07 đã khóa; manifest target được xác nhận trước case phụ thuộc; môi trường và fixture theo FACEBOOK-TEST-DESIGN.md; không login/provider/DB thật.
- Trạng thái: NOT_RUN; cleanup NOT_RUN; automation NOT_MAPPED_FULL_CASE.

| Bước | Thao tác / input | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Hai org fixture: Reviewer-QA và Spa-QA, chỉ Spa-QA opt-in bằng cơ chế rollout thực tế | Reviewer menu/tab/UI/gates giữ baseline; Spa thay đổi chỉ LP; chưa có cờ thật thì BLOCKED | CHƯA CHẠY | NOT_RUN |
| 2 | Đổi session: Logout/login rồi đổi organization trong khi request đang chờ | Không rò mode/quyền/template/connection giữa org; không dùng stale response tenant cũ | CHƯA CHẠY | NOT_RUN |

## SP1-FR06-02 — Connections giữ nguyên sau thay đổi LP

- P0; oracle: P01, P05, P06; cleanup: CL-ISOLATED.
- Setup: Design P01–P07 đã khóa; manifest target được xác nhận trước case phụ thuộc; môi trường và fixture theo FACEBOOK-TEST-DESIGN.md; không login/provider/DB thật.
- Trạng thái: NOT_RUN; cleanup NOT_RUN; automation NOT_MAPPED_FULL_CASE.

| Bước | Thao tác / input | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Baseline reviewer fixture: P1/P2 connected và hash config/menu/auth trước thử nghiệmLP | Manifest có IDs/reference/counters và state để so | CHƯA CHẠY | NOT_RUN |
| 2 | Thử LP Spa trong org khác: Create/edit/save sandbox pageA rồi kiểm org reviewer | P1/P2/config/menu/auth không đổi;0 provider write thực; LP không sửa Form/connection review | CHƯA CHẠY | NOT_RUN |

## SP1-FR06-03 — Rollback Spa không đổi hồ sơ review

- P0; oracle: P02, P05, P06; cleanup: CL-ISOLATED.
- Setup: Design P01–P07 đã khóa; manifest target được xác nhận trước case phụ thuộc; môi trường và fixture theo FACEBOOK-TEST-DESIGN.md; không login/provider/DB thật.
- Trạng thái: NOT_RUN; cleanup NOT_RUN; automation NOT_MAPPED_FULL_CASE.

| Bước | Thao tác / input | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | Pin hai org trước rollback: Page/LeadA mới trongSpa; reviewer connections/gates trước tắtSpa | Lưu manifest alias/hash của fixture, không dữ liệu thật | CHƯA CHẠY | NOT_RUN |
| 2 | Tắt rollout compatible: Rollback config UI Spa trongsandbox, đọc lại hai org | Giữ Page/Lead mớiA và connections reviewer; không restoreDB hoặc reset reviewer/subscription/OAuth | CHƯA CHẠY | NOT_RUN |

