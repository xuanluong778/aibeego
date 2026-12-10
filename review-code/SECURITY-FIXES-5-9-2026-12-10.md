# Kết quả xử lý bảo mật mục 5–9

Ngày 10/12/2026. Kết quả đợt sửa ban đầu trong working tree, tiếp nối [mục 1–4](./SECURITY-FIXES-1-4-2026-12-10.md); đợt sửa không kết nối/chỉnh sửa DB thật, không chạy migration, seed hay provider. **Cập nhật: mục 1–9 đã được triển khai lên aibeego.com**, xem [báo cáo triển khai và kiểm chứng](./SECURITY-DEPLOYMENT-2026-12-10.md).

## 5. Tổ chức bị khóa vẫn dùng phiên hoặc refresh

- Kiểm tra danh tính đang hoạt động trực tiếp từ DB khi dùng access token, bao gồm tổ chức, User và hồ sơ nhân viên liên kết. HTTP, WebSocket và uploads dùng chung kiểm tra phiên này; cache thông tin User không quyết định quyền duy trì phiên.
- Refresh và mọi nhánh cấp token kiểm tra lại danh tính. Việc cấp token và khóa/mở tổ chức dùng chung khóa transaction theo tổ chức; refresh và chọn phiên lấy khóa tổ chức trước khi sửa các hàng session.
- Khóa tổ chức thu hồi toàn bộ thế hệ session, chặn token legacy và dùng hết login challenge trong cùng transaction. Mở lại tổ chức cũng thu hồi phiên cũ nếu tổ chức trước đó bị khóa, bao gồm trường hợp khóa bằng phiên bản ứng dụng cũ. Người dùng phải đăng nhập lại.
- Sau commit, gửi tín hiệu ngắt socket trong tổ chức, gồm WORK_ONLY; chuyển tín hiệu sang các API khác qua Redis realtime bridge. Kiểm tra phiên định kỳ của socket là lớp dự phòng khi tín hiệu không đến.

Nguồn: [AuthSessionsService](../apps/api/src/auth/auth-sessions.service.ts), [AuthService](../apps/api/src/auth/auth.service.ts), [PlatformAdminService](../apps/api/src/platform-admin/platform-admin.service.ts), [EventsGateway](../apps/api/src/events/events.gateway.ts), [RealtimeBridge](../apps/api/src/events/realtime-bridge.service.ts).

## 6. Đặt lại mật khẩu/ngừng nhân sự không thu hồi phiên

- Helper dùng chung cập nhật mật khẩu hoặc ngừng User, thu hồi mọi session, chặn token legacy, vô hiệu login challenge và link PASSWORD_RESET còn dùng được, trong cùng transaction với thay đổi hồ sơ.
- Áp dụng cho HRM reset password, deactivate, PATCH isActive=false/status=TERMINATED, cùng PATCH/DELETE của API employees cũ. Nhân sự đã TERMINATED không được giữ isActive=true qua PATCH.
- Sử dụng cùng khóa User với đăng nhập/refresh. Nếu thu hồi phiên thất bại, transaction hủy cả thay đổi mật khẩu/trạng thái. Cache và socket được xử lý sau commit.
- Khi ảnh hưởng tài khoản liên kết, kiểm tra hrm.account.manage, tổ chức và cấp bậc tài khoản đích; không cho tự vô hiệu hóa tài khoản đang dùng. Các route thay đổi tài khoản/ngừng nhân sự luôn kiểm quyền dù HRM chạy shadow mode.
- Tài khoản từ dữ liệu cũ còn isActive=true nhưng gắn với Employee đã inactive/TERMINATED cũng bị từ chối access/refresh/cấp phiên mới bằng kiểm tra DB. Bản sửa không tự đổi các bản ghi đó.

Nguồn: [helper thu hồi](../apps/api/src/auth/employee-credentials.ts), [HRM employees](../apps/api/src/hrm/hrm-employees.service.ts), [employees cũ](../apps/api/src/employees/employees.service.ts), [điều kiện danh tính](../apps/api/src/auth/auth-sessions.service.ts).

**Thay đổi nghiệp vụ:** người chỉ có quyền sửa hồ sơ không đủ quyền ngừng tài khoản liên kết. Kích hoạt lại hồ sơ không tự bật lại User hoặc khôi phục phiên cũ; cần người có quyền bật tài khoản và đăng nhập mới. Các lần reset mật khẩu trước bản sửa cần rà soát riêng nếu nghi ngờ phiên đã bị lộ; không suy ra được toàn bộ lịch sử compromise từ trạng thái hiện tại.

## 7. Slug Landing Page trùng giữa nhiều tổ chức

- Thống nhất cách tìm trang cho HTML, cache scope, lead và tracking: nếu thiếu organizationId và có nhiều trang PUBLISHED cùng slug thì từ chối 404, thay cho chọn trang publish gần nhất.
- URL có scope tổ chức hoặc khóa domain đã xác minh tiếp tục được phân giải theo tổ chức. Không sửa slug hoặc áp đặt unique toàn cục lên dữ liệu hiện có.
- Next kiểm tra scope hiện tại bằng no-store trước khi dùng dữ liệu trang được cache. Request lấy trang gắn organizationId; payload phải khớp cả organizationId và pageId đã phân giải.
- Client gửi organizationId từ payload cho lead, tracking và chatbot, tránh đổi tổ chức khi có trang khác xuất bản cùng slug sau khi người dùng đã mở trang.

Nguồn: [LandingPagesService](../apps/api/src/landing-pages/landing-pages.service.ts), [trang public Next](../apps/web/src/app/p/[slug]/page.tsx), [public client](../apps/web/src/components/landing-pages/public-landing-page-client.tsx).

**Thay đổi tương thích:** URL `/p/:slug` đang trùng giữa tổ chức sẽ trả 404. Cần dùng domain/subdomain đã gắn đúng trang hoặc đổi slug cho đường dẫn cũ hết trùng; không còn cơ chế chọn một tổ chức ngầm theo publishedAt.

## 8. Thiếu RBAC ở thao tác chi nhánh

- POST/PATCH/DELETE chi nhánh yêu cầu settings.manage qua PermissionsGuard và RequirePermissionsEnforced. OWNER/SUPER_ADMIN tuân theo cơ chế quyền hiện có, vẫn thao tác trong tổ chức hiện tại.
- Giữ kiểm tra organizationId tại service khi sửa/ngừng chi nhánh; ID thuộc tổ chức khác bị từ chối.
- Nút tạo nhanh chi nhánh trong hai form nhân viên bị vô hiệu hóa nếu thiếu quyền; chọn chi nhánh có sẵn vẫn dùng được.

Nguồn: [OrganizationsController](../apps/api/src/organizations/organizations.controller.ts), [OrganizationsService](../apps/api/src/organizations/organizations.service.ts), [form nhân viên](../apps/web/src/components/employees/employee-form-dialog.tsx), [form HRM](../apps/web/src/components/hrm/hrm-employee-form-dialog.tsx).

## 9. Rate limiter tăng bộ nhớ và không có hạn mức dùng chung

- Redis chạy Lua nguyên tử cho sliding window, TTL, số key, tổng lượt đang lưu và hạn mức tổng. Các API dùng chung counter và cùng hash slot Redis Cluster; không nhân hạn mức theo số API process.
- Key được hash, không lưu nguyên email/chuỗi định danh trong tên key. Bucket có TTL theo cửa sổ; index tổng cũng có TTL. Đạt trần thì từ chối, không xóa counter còn hiệu lực để cấp chỗ cho key mới.
- Khi Redis đã cấu hình nhưng lỗi/chưa sẵn sàng, trả 503; không chuyển âm thầm sang counter cục bộ. Production thiếu Redis cũng trả 503 cho thao tác có kiểm hạn mức.
- Chế độ local chỉ dùng khi không inject Redis trong môi trường ngoài production: có trần key/lượt, hạn mức tổng, cleanup định kỳ 30 giây và hủy timer khi module dừng.
- Chuyển đầy đủ 44 lời gọi sang await quyết định hạn mức, gồm nhánh gọi qua throttle của WooCommerce. Lỗi quota phải chặn trước bước ghi dữ liệu/gửi tin tiếp theo.

Nguồn: [RateLimitService](../apps/api/src/common/services/rate-limit.service.ts) và các caller Auth, Landing Page/chatbot/domain, Assistant, ad URL, video transcription, WooCommerce.

| Cấu hình tùy chọn | Mặc định | Ý nghĩa |
| --- | --- | --- |
| RATE_LIMIT_MAX_KEYS | 10000 | Số bucket đồng thời; dùng chung khi chạy Redis |
| RATE_LIMIT_MAX_HITS | 100000 | Tổng lượt còn trong cửa sổ được lưu |
| RATE_LIMIT_GLOBAL_CHECKS_PER_MINUTE | 60000 | Số lần kiểm quota dùng chung mỗi phút; một request có thể kiểm nhiều quota |

Giới hạn từng nghiệp vụ giữ nguyên. Cần kiểm tra tải/hạn mức trên staging theo lưu lượng thật trước triển khai. Hết hạn mức trả 429; Redis không kiểm tra được trả 503.

## Kiểm thử và Flow test case

| Lệnh | Kết quả | Phạm vi |
| --- | --- | --- |
| node scripts/test-security-priority-5-9.cjs | 17/17 nhóm đạt | Source service/helper thật; DB/transaction, JWT, socket, HTTP fetch dùng fixture/stub |
| python -B scripts/test-security-rate-limit-lua.py | 4/4 đạt | Chạy đúng script Lua production bằng Lua runtime, Redis command fixture và hai client giả lập |
| node scripts/test-security-priority-1-4.cjs | 11/11 nhóm đạt | Kiểm tra lại bốn mục đã sửa trước |

Test Lua cần lupa; thư viện phục vụ kiểm tra đã cài riêng trong `.tmp/security-test-deps`, không thêm dependency vào ứng dụng/lockfile. Đây là kiểm tra Lua thực thi với fixture, chưa phải integration Redis server.

| Mục / Flow liên quan | Chuỗi kiểm tra và oracle |
| --- | --- |
| 5 / FLOW-004, 062, 063 | Phiên/legacy hợp lệ → khóa org → access/refresh bị từ chối → mở lại → phiên cũ vẫn không dùng được; org khác không bị ảnh hưởng; khóa sau lần đọc User đầu vẫn không cấp token |
| 6 / FLOW-054 | Reset password → commit đổi hash và thu hồi mọi thế hệ phiên/challenge/reset link → thông báo; tiêm lỗi thu hồi → rollback cả hash; deactivate/PATCH/DELETE → User liên kết bị ngừng; dữ liệu nghỉ việc cũ cũng bị chặn |
| 7 / FLOW-026, 027 | Hai org cùng slug → trang/scope/lead/tracking không chọn ngầm; scope tường minh đúng org; scope mới khác payload cache → không render nhầm |
| 8 / FLOW-008, 009 | Staff thiếu settings.manage bị từ chối cả shadow mode; OWNER/người có quyền đi tiếp; ID chi nhánh org khác không được sửa |
| 9 / FLOW-009 | Chạm limit và đúng mốc hết cửa sổ; đổi key vẫn chạm quota tổng; đầy key/hits không làm mất counter cũ; cleanup idle; Redis lỗi không fallback; quota async bị từ chối không chạy bước ghi/gửi tiếp |

TypeScript API/web: **0 diagnostic**, kiểm tra bằng compiler host phân giải junction của bản backup trong bộ nhớ. Build chuẩn vẫn chưa xác minh vì liên kết thư viện pnpm của backup bị hỏng.

Chưa chạy browser E2E, integration PostgreSQL/Redis server, thử tải hoặc production. Chưa chứng minh race/khóa bằng DB thật; cần chạy chuỗi cạnh tranh reset–refresh và khóa tổ chức–cấp phiên trên staging trước triển khai. 32 kiểm thử/nhóm cục bộ đạt không thay cho thực thi toàn bộ 618 ID thiết kế trong giáo trình, cũng không phải chứng nhận mọi lỗ hổng của ứng dụng đã được loại bỏ.
