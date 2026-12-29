# Execution plan revision2 — kiểm trước và sau triển khai đúng thứ tự

Revision này được chủ dự án yêu cầu sửa thứ tự kiểm thử. Sửa lỗi phụ thuộc vòng
G0-PLAN-001: không bắt test bật rollout PASS trước khi được triển khai rollout.
**Không thay ID, input, expected hoặc kết quả đã có của40SP1/18FR.**
Bản kế hoạch/trạng thái trước sửa được giữ trong
`history/execution-plan-before-revision-2/`; các log/run FAILED/BLOCKED không xóa.

## 1. Trạng thái và nguyên tắc chuyển mục

- SAFE01 (`ea0b39a918f7`) và SAFE02 (`2384558585dd`) đã PASS, cleanup PASS.
- G0 **IN_PROGRESS**, chưa BASELINE_READY. SAFE05 đã PASS+cleanup PASS (`822bd4446376`); **mục tiếp theo: G0.3 legacy baseline**.
- SAFE03/04/06 chưa chạy đủ; chuyển lịch sang sau triển khai cờ C01, không
  nhận PASS và không còn là dependency chặn kiểm baseline hiện tại.
- Mục hiện tại FAILED/BLOCKED thì dừng mục phụ thuộc. Test PASS nhưng cleanup
  FAILED/UNKNOWN cũng dừng. Không dùng validator tài liệu thay test chức năng.
- MarketingAutoAZ đã được chủ dự án xác nhận duyệt; giữ nguyên app/domain,
  reviewer gates/UI/menu/OAuth/callback, không tự submit review hay thao tác Page thật.

## 2. Trình tự revision2

| Thứ tự | Nội dung thực hiện | Điều kiện hoàn tất |
|---|---|---|
| G0.1 — Giữ evidence chuẩn bị | D1 tài liệu, D2 baseline/target, PG/Redis/Nest preflight và source guard/canary đã chạy | Giữ run gốc, không nhận lại coverage mới; recheck nếu source/env thay đổi liên quan |
| G0.2 — An toàn hiện có | SAFE01→SAFE02→SAFE05; cả3case đã PASS+cleanup PASS theo từng run | Mỗi case đủ bước/iteration và cleanup PASS; không cần cờ Spa mới |
| G0.3 — Baseline legacy | Chụp/đọc native LP draft D1/public P1, HTML/CSS/domain/assets/Form/CRM hiện hữu trong sandbox | Baseline hợp lệ và lưu bằng chứng; chỉ là hoạt động chuẩn bị, **không phải full SAFE03/04 PASS** |
| G0.4 — Review hiện có | Source/runtime/config manifest; hồi quy auth/UI/OAuth/Pages/public policies hiện tại với fixtures: FR02-01..03, FR03-01..03, FR04-01..03, FR05-01..02 | 11case sandbox đủ bước/iteration PASS+cleanup PASS; source-only guard không thay reviewer login/UI |
| G0.5 — Chốt baseline | So nguồn/config/containers và quyền; pin manifest và giới hạn live; xác lập whitelist thay đổi LP riêng | Các mục G0 yêu cầu thực thi hoàn tất, không P0/P1 mở; trạng thái **BASELINE_READY**, chưa nghiệm thu rollout hoặc18FR toàn bộ |
| G1 — Cờ opt-in LP | Sau BASELINE_READY, chốt storage/API/UI mapping C01 và triển khai riêng LP ở sandbox | Cơ chế thật có org scope, default tắt; reviewer không opt-in; không sửa shared sidebar/auth/Meta/global config; test triển khai và cleanup PASS |
| G2 — Kiểm sau rollout | SAFE03→SAFE04→SAFE06→FR06-01..03; hoàn tất so trước/sau FR01-01/02 và kiểm lại review hiện có | Từng case đủ cả bước bật rollout/chuyển org và cleanup PASS; scope/source diff đúng whitelist; **ROLLOUT_VERIFIED_SANDBOX** |
| G3 — Trải nghiệm LP Spa | TPL01–06 rồi EDIT01–08, giữ route/spec/CRM/quyền | Làm từng mục nhỏ, case và cleanup PASS mới sang mục tiếp; lỗi dừng đúng mục |
| G4 — Luồng khách và nghiệm thu | LEAD01–06, HOME01–03, UAT01–03, REL01–02 và các case G2 bị thay đổi ảnh hưởng phải chạy lại | Không mất dữ liệu/sai CRM/thành công giả; test và cleanup đủ phạm vi PASS; giữ riêng live verification/release authorization |

G0.3 không được bật cờ giả. Case SAFE03/04 giữ nguyên yêu cầu so **trước và sau**
bật C01; snapshot ởG0.3 chỉ cung cấp dữ liệu trước. SAFE06/FR06 chạy khi có cơ
chế thật; mock không được coi là rollout production đã triển khai.

## 3. Mapping đầy đủ và trạng thái case

| Case/nhóm | Thời điểm | Hiện trạng / điều kiện nhận coverage |
|---|---|---|
| SP1-SAFE01/02 | G0.2 | PASS + cleanup PASS theo run gốc |
| SP1-SAFE05 | G0.2 | PASS+cleanup PASS, run822bd4446376; public duplicate slug + scoped Form sandbox |
| SP1-SAFE03/04 | Baseline G0.3, full case G2 | NOT_RUN, scheduled POST_ROLLOUT; history SAFE03 BLOCKED_PRECONDITION ởrev1 giữ nguyên |
| SP1-SAFE06 | G2 | NOT_RUN, scheduled POST_ROLLOUT |
| SP1-NAV01–06 | Ngoài đợt sửa app dùng chung | DEFERRED_SCOPE, không gọi PASS hoặc tự thay menu để qua gate |
| SP1-TPL/EDIT/LEAD/HOME/UAT/REL | G3/G4 như bảng trên | NOT_RUN; prerequisite cụ thể theo case gốc |
| SP1-FR01-01/02 | Capture G0; so đầy đủ trước/sau G2 và sau mỗi thay đổi | NOT_RUN full case; capture/source hashes không tự chứng minh UI không ảnh hưởng |
| SP1-FR01-03 | Pin target G0; đối chiếu config production riêng khi có nguồn được phép | Full case NOT_RUN; target declaration đã PASS không thay xác minh runtime production |
| SP1-FR02-01..03/FR03-01..03/FR04-01..03/FR05-01..02 | G0.4 trước thay đổi; chạy lại sau thay đổi liên quan | NOT_RUN full cases; fixtures cô lập, không JWT/live acceptance từ source-only |
| SP1-FR06-01..03 | G2 sau cơ chế thật | NOT_RUN, scheduled POST_ROLLOUT |
| SP1-FR05-03 | Manual live riêng khi có quyền và evidence, không chặn chuẩn bị local G0 bằng thao tác Meta thật | NOT_RUN; không tự connect/save/disconnect Page thật, không suy PASS từ app đã duyệt hoặc mocks |

G0 BASELINE_READY và ROLLOUT_VERIFIED_SANDBOX là mốc kỹ thuật giới hạn, **không
phải PHASE1_ACCEPTED/PRODUCTION_ACCEPTED**. Muốn nhận toàn bộ18FR phải có đủ
evidence từng case, gồm production config/live nếu nằm trong yêu cầu case;
thiếu thì ghi NOT_RUN/BLOCKED và phạm vi chưa được nghiệm thu. NAV bị hoãn phải
được kê rõ trong release scope; không báo40/40 hoặc18/18 từ số gate đã PASS.

## 4. Phạm vi sửa được/không được ở bước triển khai sau

Đợt chỉnh kế hoạch này chỉ sửa tài liệu/trạng thái, không sửa source ứng dụng.
Tới G1 phải pin whitelist file riêng Landing Page trước code và chứng minh
không đổi source dùng chung/reviewer flags. Không thay OTP/payment/subscription,
global permission env, Meta app/scopes/config ID/callback, auth, navigation,
webhook hoặc data deletion. Dependency buộc chạm vùng bảo vệ thì dừng/tách mục.
Không ghi/restore DB website; mọi test ghi dữ liệu dùng sandbox riêng.

## 5. Lịch sử và lệnh

Test Lab http://127.0.0.1:4386; các suite chuẩn bị và SAFE01/02 giữ nguyên log.
`spa-review-safe01` và `spa-review-safe02` mỗi suite1environment+1functional case;
không cộng environment hoặc probe PATCH-name thành case SP1 mới.

SAFE05, baseline UI legacy và regression review cần mapping adapter đủ trước
chạy; chưa có adapter không đánh PASS. Lượt sửa kế hoạch này không chạy test
nghiệp vụ và không đổi kết quả chức năng/cleanup đã ghi.
