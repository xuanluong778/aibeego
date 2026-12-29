# Test Design — chuyển đổi Spa đợt1

**Execution revision2:** thứ tự ở `G0-EXECUTION-PLAN.md` là hiện hành. G0 chỉ
kiểm hành vi/baseline đã có; SAFE03/04/06 và FR06 chuyển sang G2 sau rollout
thật. ID/input/expected trong case gốc giữ nguyên, case chưa chạy không thành
PASS. NAV01–06 tiếp tục DEFERRED_SCOPE; acceptance phải kê phạm vi hoãn.

## 1. Phương pháp và oracle

Thiết kế dựa trên C01–C08 trong `SCOPE-AND-PLAN.md`, contract đang có của
Builder/Form và snapshot hành vi legacy trong sandbox. Expected được ghi trước
chạy. Nếu requirement cần đổi: tạo revision, nêu ảnh hưởng case, giữ kết quả
FAILED cũ; không sửa expected/fixture để hợp thức hóa actual.

Áp dụng equivalence/boundary cho giá, số điện thoại và quyền; state-transition
cho draft/save/publish; ma trận tổ chức×permission×experience; xung đột giữa
simple/advanced/autosave/tab khác; so sánh schema/semantic JSON/asset/reference
trước-sau. Không so sánh HTML động byte-for-byte thay cho đúng nội dung/Form.

## 2. Nhóm và ưu tiên

| Nhóm | Case | Rủi ro/kiểu kiểm |
|---|---:|---|
| SAFE | 6 | P0 tenant, quyền, legacy/publication, cách bật trải nghiệm |
| NAV | 6 | URL/query/i18n/active state, capability, mobile, truy cập chức năng cũ |
| TPL | 6 | Filter/default ở hai entry, preview, empty/error, version và dữ liệu mẫu |
| EDIT | 8 | Giá/ảnh/text/CTA, save/reload, cancel, lỗi/race, lock, advanced |
| LEAD | 6 | CRM đúng tenant/người, autoAssign, stale Form, preview, duplicate |
| HOME | 3 | Website Spa, header login, thông điệp trung thực và liên hệ |
| UAT | 3 | Mobile/keyboard, novice hoàn thành luồng và nhận biết trạng thái |
| REL | 2 | Bật theo tổ chức, rollback giữ dữ liệu và phạm vi phát hành |
| **Tổng** | **40** | Tất cả NOT_RUN; số bước/iteration không quy đổi thành test case mới |

P0: mất/ghi đè/rò dữ liệu, sai quyền/tenant/CRM, sai giá đã publish, báo lưu/gửi
thành công khi thực tế thất bại. P1: tính năng trong phạm vi không dùng được,
default sai, menu dead-end, không hoàn thành trên mobile. Chỉ qua gate khi các
case thuộc gate và dependency P0/P1 PASS, cleanup PASS. Không bỏ qua bug bằng
cách đổi tên/mức ưu tiên sau khi chạy mà thiếu quyết định phạm vi có lưu dấu.

## 3. Điều kiện vào test

1. Khóa đầu vào theo stage: G0 pin quyền/route/manifest review và fixture legacy;
   G1 chốt mapping cờ C01 trước triển khai; G3 chốt slug/version3 mẫu trước TPL
   và slot/trường sửa đơn giản trước EDIT. Không bắt G0 có cờ hoặc mẫu Spa mới
   chưa triển khai. Điểm chưa quyết định chặn stage phụ thuộc tương ứng, không
   thay expected theo actual trong lúc chạy.
2. Tạo sandbox PG/Redis/network/upload/storage riêng theo runId; provider ghi
   và quảng cáo/tin nhắn bị chặn. Có canary từ chối DB website; không dùng dotenv
   website hoặc script tìm tổ chức đầu tiên. Đọc secret không cần thiết bị cấm
   trong bằng chứng; chỉ lưu hash/cờ môi trường cần kiểm chứng.
3. Ghi source/image/version, feature config, quyền theo permission set, counts
   và snapshot của dữ liệu liên quan; chuẩn bị teardown trong finally trước test.
4. Khôi phục baseline fixture theo từng case bằng giao dịch/reset container cô
   lập. Không restore đè DB website, không xóa mọi dữ liệu theo tên Spa chung.

## 4. Ma trận tối thiểu

- Tổ chức A Spa opt-in; B non-Spa legacy; C Spa khác cùng slug. Bật/tắt trải
  nghiệm không thay tenant hiện hành; đổi tổ chức khi picker/save đang chờ.
- User Owner, Editor có `lead.read`+`lead.write`, Viewer chỉ`lead.read`, NoAccess
  không có lead permission, SUPER_ADMIN. Tên role không thay fixture capability.
  Quyền lịch/report lấy đúng permission manifest hiện tại trước chạy.
- Native LP, HTML nhập cũ, trang cũ draft/published khác nội dung, slug trùng
  giữa tenant, template3 hướng Spa +1 mẫu ngành khác. Tối thiểu1 snapshot đa cấp
  Grid12/Form/CTA và1 custom-domain fixture để bảo toàn giao diện cũ.
- Chrome desktop1440 và tablet768; touch320/390; OS light/dark với màu brand
  cố định; keyboard/IME tiếng Việt. Safari/Firefox để trạng thái riêng nếu chưa
  có runner, không suy từ Chromium.
- Thành công, timeout/lỗi mạng, retry, save đang chờ, publish trước ACK, response
  cũ về sau, tab khác cập nhật Form. Dùng latency fixture có điều khiển; không
  dùng sleep hoặc phép đo bị thay để ép PASS.

## 5. Xung đột bắt buộc

| Tình huống | Case | Invariant |
|---|---|---|
| Đổi tổ chức trong picker | SAFE06, NAV06 | Không apply mẫu hoặc quyền tenant cũ |
| Filter Spa và query/mode chủ động | TPL02 | Không mất lựa chọn hoặc ép tạo trang khác |
| Simple edit và autosave/publish | EDIT05–06 | Revision đúng; lỗi không hiện đã lưu; published không đổi ngoài chủ đích |
| Simple và advanced/khóa tổ tiên | EDIT07–08 | Không mất draft, không lách lock, CRM hoặc cấu trúc |
| Sửa giá/ảnh và Form hidden metadata | EDIT01–04, LEAD01 | Chỉ slot xác nhận đổi, Form ID/CRM/receipt phù hợp |
| Publish Form mới trong tab khác | LEAD04 | Stale Form bị từ chối, không ghi sai CRM |
| Hai click gửi | LEAD05 |1 lead mới cho cùng lượt; response chặn duplicate không giả thành công |
| Tắt rollout sau khi đã tạo dữ liệu | REL02 | Giữ page/lead mới, không DB restore |

## 6. Bằng chứng và cổng nghiệm thu

Mỗi case có prerequisite, fixture, từng bước/input/expected, actual, status và
cleanup profile. Khi chạy phải ghi actual từng bước từ DOM, response, DB read
scoped hoặc counters provider; không chép expected vào actual. Mỗi iteration
width/template/user của case phải có kết quả riêng; thiếu iteration => chưa
hoàn thành case đó. Screenshot không thay kiểm DB/API.

Mỗi run ghi riêng: chức năng PASS/FAILED/BLOCKED, cleanup PASS/FAILED/UNKNOWN,
baseline before/after, case nào NOT_RUN. Test PASS nhưng cleanup UNKNOWN vẫn
không qua gate. Lưu lịch sử lỗi. Test Lab bắt buộc khi chạy; dùng
`node scripts/test-lab/run.cjs <suite>` cho adapter đã có. Chưa có adapter/mapping
ID thì ghi NOT_AUTOMATED/NOT_MAPPED, không gọi40case này là suite đã chạy.

Release khi các case thuộc phạm vi phát hành đã khóa và dependency hoàn thành, không còn
P0/P1 mở, không rò tenant/provider write, restore/tắt rollout đã được kiểm trong
sandbox; UAT ít nhất4/5 người hoàn thành, tất cả nhận biết đúng lỗi/chưa publish.
Mốc4/5 và10 phút là ngưỡng đề xuất cho pilot, không phải số liệu đã đo.

BASELINE_READY củaG0 chỉ mở đường triển khai opt-in LP trong sandbox; không
thay PHASE1_ACCEPTED hoặc PRODUCTION_ACCEPTED. Giữ đủ40SP1/18FR trong inventory;
chưa chạy/live chưa được phép/ngoài scope phải ghi riêng, không báo40/40 hoặc
18/18 từ số gate. Full case SAFE03/04 chỉ được nhận khi có cả trước và sau bật
rollout; baseline G0 không chứng minh tính năng tương lai. Kết quả lịch sử và
execution hiện tại đọc từ `G0-CASE-RESULTS.json`, không ghi đè thiết kế đã khóa.

## 7. Trạng thái tài liệu này

File case gốc là thiết kế NOT_RUN; SAFE01/02 đã có evidence thực thi riêng ở
`G0-CASE-RESULTS.json`. Lượt sửa thứ tự revision2 không chạy thêm test nghiệp vụ,
không thêm PASS và không sửa source ứng dụng. Các báo cáo homepage/Builder
trước có phạm vi riêng, không tự kế thừa PASS.
