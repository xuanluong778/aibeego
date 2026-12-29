# Ràng buộc bắt buộc: không ảnh hưởng Facebook App Review

Theo yêu cầu mới của chủ dự án, phần giao diện và tính năng phục vụ Facebook
App Review là vùng bảo vệ. Tài liệu này ưu tiên hơn đề xuất tổ chức lại menu
hoặc thay quyền dùng chung trong kế hoạch Spa trước đó. Chỉ cập nhật kế hoạch,
chưa sửa source, chưa chạy test, chưa đổi tài khoản/config hay deploy.

## 1. Vùng giữ nguyên

- Luồng đăng nhập của reviewer, role/permission, subscription/payment/trial/OTP
  và cấu hình canary hiện có; không provision lại tài khoản reviewer.
- Menu/entry Content và các tab hiện có, nhất là `/content?tab=channels`;
  nhãn VI/EN, thao tác kết nối Facebook, chọn Fanpage, lưu, hiển thị trạng thái,
  ngắt từng Page và các bước khác trong hồ sơ review thực tế.
- OAuth/Login for Business, App ID/config ID/scopes, redirect/callback, session,
  token storage và kết nối Fanpage đã lưu. Không đổi env hoặc Meta Dashboard.
- Luồng lấy dữ liệu Fanpage, webhook, deauthorize, data deletion và API dùng
  chung; không dùng bộ chuyển đổi Spa để refactor các module này.
- `/facebook-integration`, `/privacy`, `/terms`, `/facebook/data-deletion`,
  trang trạng thái xóa dữ liệu và các URL đã nộp cho Meta.
- Sidebar/navigation, auth layout/providers, i18n và global CSS phục vụ review.
  Đợt1 không sửa những phần dùng chung này để đổi menu Spa hoặc bật quyền
  toàn hệ thống. UI Spa bổ sung chỉ nằm trong vùng Landing Page, scope tổ chức
  thử nghiệm rõ ràng; reviewer và tổ chức chưa opt-in giữ hành vi cũ.

Điểm source đã đọc: `docs/meta-app-review/REVIEWER_INSTRUCTIONS_EN.md`,
`REPORT.md`, `VIDEO_CHECKLIST.md`; `apps/web/src/lib/content-auto-post-routes.ts`;
`apps/web/src/app/facebook-integration/page.tsx`; các module
`apps/api/src/auto-post` và `apps/api/src/meta`.

**Lưu ý phiên bản:** tài liệu review trong repo có hồ sơ MarketingAutoAZ và
callback `marketingautoaz.com`. Đây là bằng chứng lịch sử, không tự kết luận
đó là app/domain đang được review hiện tại của AiBeeGo. G0 phải xác định manifest
app/domain/route/env đang dùng từ nguồn được phép, giữ nguyên giá trị; không
copy cấu hình cũ, sửa callback về localhost hoặc công bố secret.

## 2. Điều chỉnh thứ tự đợt1

**Execution revision2 hiện hành:** xem `G0-EXECUTION-PLAN.md`. Trình tự dưới
đây được cập nhật theo yêu cầu sửa dependency, giữ nguyên vùng bảo vệ và các
expected kiểm chức năng trong phần3.

1. **G0:** snapshot source/image/config cần bảo vệ, lập sơ đồ dependency và
   baseline review. Kiểm quyền trong sandbox, không bật/tắt global permission
   env trên website đang dùng cho review. Không gọi script provision reviewer.
2. **G0 tiếp tục:** SAFE01/02/05, baseline native/HTML và11case review sandbox
   không phụ thuộc cờ Spa; chỉ BASELINE_READY khi đủ test và cleanup PASS.
   Baseline không thay full case bật rollout.
   **Hoãn việc gom nhóm/đổi nhãn/menu toàn ứng dụng** và case NAV tương ứng;
   chúng không phải điều kiện được phép sửa shared sidebar trong đợt này.
3. **G1 rồiG2:** triển khai cờ opt-in riêngLP trong sandbox; sau đó mới chạy
   SAFE03/04/06 và FR06, so trước/sau source/runtime/legacy và kiểm lại review.
   Default tắt cho reviewer và tổ chức khác. Không đổi route/Form/trang cũ.
   **G3:** mẫu Spa mặc định và panel sửa đơn giản, từng mục qua test+cleanup.
4. **G4:** kiểm Form→CRM bằng tenant/provider fixture, giữ API và UI review.
5. **G4 nghiệm thu:** chỉ rollout rộng khi các case thuộc phạm vi mới, dependency và bảo vệ
   review đều PASS, cleanup PASS. Nếu thay đổi buộc chạm vùng review thì dừng
   hạng mục đó và đề xuất cách tách; không tự mở rộng phạm vi được sửa.

40 case SP1 trước đó vẫn là thiết kế NOT_RUN. Không xóa để tăng tỷ lệ PASS;
ghi case menu bị hoãn là DEFERRED_SCOPE khi lập execution plan mới, kèm lý do
và danh sách ID. Không tuyên bố đã hoàn tất40case vì chỉ làm phần LP.

## 3. Kiểm bảo vệ review cần chuẩn bị trước code

Tất cả mục dưới **NOT_RUN**, cleanup **NOT_RUN**, chưa có adapter đầy đủ.

| ID | Input/tác vụ baseline và sau thay đổi | Expected |
|---|---|---|
| FR01 | Hash/source diff vùng bảo vệ, image/config manifest trước-sau | Không đổi file hoặc giá trị bảo vệ; env chỉ ghi hash/cờ cần thiết, không log secret |
| FR02 | Reviewer fixture đăng nhập, tới Content→Kết nối kênh, VI/EN/mobile | Entry/menu/UI/URL/thao tác/quyền/gates như baseline; không bị Spa rollout hoặc permission toggle làm thay đổi |
| FR03 | OAuth start/callback với provider fixture; so app/config/scopes/redirect được pin | Contract và điều hướng giữ nguyên, không lộ token; mock chỉ chứng minh regression, không thay live OAuth grant |
| FR04 | Fixture có2Page: chọn/lưu1Page, xem trạng thái, ngắt Page đó | Chỉ Page đã chọn được lưu/ngắt; Page còn lại và dữ liệu org khác không đổi; thao tác UI giống baseline |
| FR05 | GET các URL public policy/integration và data-deletion/status fixture | Nội dung/URL/quyền truy cập public giữ nguyên; không đổi thông tin đã nộp Meta hoặc thực thi xóa dữ liệu thật |
| FR06 | Chạy song song tổ chức Spa thử nghiệm và reviewer fixture, so storage/config/data/UI | Chỉ tổ chức thử nghiệm nhận thay đổi LP; reviewer, Page connections, menu và callback không đổi |

Setup/teardown: sandbox auth+PG/Redis/provider fixture, không dùng reviewer thật
để lưu/ngắt Page hoặc xóa dữ liệu. Đóng browser/context, dọn tài nguyên sở hữu
run và kiểm baseline ngoài sandbox; cleanup khác kết quả chức năng. Chạy qua
Test Lab khi có adapter. Test live cần account/quyền riêng được cho phép; không
tự kết nối, ngắt Page, gửi tin, đăng bài hoặc sửa Meta app thật.

Không thể kết luận “không ảnh hưởng” chỉ bằng hash, HTTP200, mock hoặc vài ảnh.
Phải có diff review, regression đúng luồng, và bằng chứng live có quyền khi cần.
Nếu chưa chạy phần nào, ghi rõ giới hạn; không cam kết tuyệt đối trước thực thi.
