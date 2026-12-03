"""Nguồn thiết kế thủ công. ID cục bộ bất biến; thêm case bằng ID mới, không đánh lại số.

Mỗi dòng: ID | tiêu đề | trạng thái/đầu vào cụ thể | hành động | expected có thể kiểm chứng.
Các biến thể phân tách bằng dấu ; là các invocation dữ liệu độc lập.
"""

FLOW_DEPENDENCIES = {
    1: [], 2: [1], 3: [2], 4: [3], 5: [3], 6: [4], 7: [4], 8: [7], 9: [4],
    10: [7], 11: [7], 12: [10, 11], 13: [7], 14: [7], 15: [7], 16: [7],
    17: [7], 18: [17], 19: [8], 20: [17], 21: [17], 22: [21], 23: [10],
    24: [23], 25: [10], 26: [24], 27: [26], 28: [7], 29: [28, 54], 30: [28],
    31: [19, 28], 32: [31], 33: [19, 28], 34: [17], 35: [34], 36: [34, 21],
    37: [35, 36], 38: [11], 39: [38], 40: [13, 38], 41: [14],
    42: [41, 23, 44], 43: [35, 41], 44: [16, 28], 45: [44, 30], 46: [15, 28],
    47: [11], 48: [47], 49: [48], 50: [11], 51: [4], 52: [51, 12], 53: [52],
    54: [8, 9], 55: [54], 56: [55], 57: [4, 10], 58: [57, 65], 59: [33, 35],
    60: [4], 61: [4], 62: [4], 63: [4, 10], 64: [57, 10], 65: [57, 64],
    66: [57, 64], 67: [65, 58], 68: [57, 65], 69: [57, 65], 70: [65, 11],
    71: [70, 57], 72: [65, 54], 73: [68, 28, 35], 74: [66, 70], 75: [57, 64],
    76: [28], 77: [1],
}

FLOW_CASES = {
1: '''
001|Khởi động stack test sạch|Postgres/Redis/API/web/worker trong network và volume riêng|Khởi động đúng compose profile; gọi health/ready|Dịch vụ ready theo healthcheck; web/API truy cập được; không dùng volume hiện hữu
002|Database chưa sẵn sàng|DB test bị chặn kết nối|Khởi động API rồi phục hồi DB|Readiness phản ánh chưa sẵn sàng; lỗi có correlation; không trả thành công giả
003|Redis lỗi và phục hồi|Queue test có một job chưa xử lý|Ngắt Redis; nối lại; khởi động lại worker|Job không bị xử lý hai lần; không mất bản ghi đã xác nhận
004|Proxy và file riêng tư|Một upload test và một public page|Gọi API/uploads/socket qua proxy; tải upload không token|Đúng upstream/prefix; file riêng tư không bị đọc công khai
005|Hai lượt chạy độc lập|Hai stack namespace A/B|Dừng/xóa stack A; kiểm tra B|Stack B và dữ liệu B nguyên vẹn; cleanup không tác động môi trường ngoài
''',
2: '''
001|Migration và seed DB rỗng|Database disposable chưa có schema|Áp migration; seed danh mục gốc; kiểm tra FK|Schema hợp lệ; role/permission/plan gốc tồn tại đúng quan hệ
002|Seed lặp|DB test đã seed một lần|Seed lại; so số khóa nghiệp vụ|Không nhân đôi role/permission/plan hoặc phá dữ liệu có sẵn
003|Nâng cấp schema có dữ liệu|Snapshot schema trước work upgrade có task/member/ledger|Áp migration hiện hành vào bản sao|Dữ liệu và quyền được giữ theo migration; ràng buộc mới được kiểm tra
004|Migration thất bại|Migration lỗi được tiêm vào DB disposable|Chạy migration; ghi trạng thái schema|Lỗi được báo; không đánh dấu ready; snapshot gốc không bị sửa
005|Vai trò chuẩn và alias|Seed role OWNER/MANAGER/HR và alias legacy|Kiểm tra chuẩn hóa và permission mapping|Alias theo code chuẩn; WORK_MEMBER không có quyền admin toàn tổ chức
''',
3: '''
001|Đăng ký OTP hoàn chỉnh|Email mới; mail sink; OTP còn hạn|Gửi OTP; xác minh đúng registrationId/code|Tạo đúng user/org kinh doanh và token; email verified; không cần register lần hai
002|OTP sai/hết hạn/dùng lại|Ba phiên OTP riêng cho ba biến thể|Xác minh code sai; quá hạn; verify lại code đã dùng|Từ chối theo hợp đồng; không tạo thêm user/session; attempt/consumed đúng
003|Gửi lại quá sớm|OTP vừa gửi và clock cố định|Resend trước/sau cooldown|Chặn trước cooldown; sau ngưỡng có code/hạn theo chính sách; code cũ không vượt verify
004|Email hoặc slug trùng|Email/slug đã có trong fixture độc lập|Đăng ký lại; gửi hai verify đồng thời|Không tạo hai user/org cùng khóa; lỗi rõ; không consume sai phiên khác
005|Đăng ký cộng tác|Lời mời hợp lệ cùng email và lời mời email khác|Đăng ký OTP kèm invitationId cho từng biến thể|WORK_ONLY đúng phạm vi; email khác bị chặn; không cấp OWNER kinh doanh
''',
4: '''
001|Đăng nhập và refresh rotation|User active; password bcrypt đúng; session còn chỗ|Login; gọi refresh cookie một lần|Access/cookie hợp lệ; session rotation đúng; refresh không lộ trong body
002|Sai mật khẩu hoặc tài khoản khóa|User active/suspended ở hai context riêng|Login sai; login user bị khóa|Từ chối; không cấp token; phản hồi không lộ dữ liệu nhạy cảm
003|Replay refresh token cũ|Một root rotation và hai nhánh session riêng|Rotate; phát lại token cũ|Xử lý reuse theo chính sách; phiên bị thu hồi không truy cập tiếp
004|Google ID token|Google stub hợp lệ; sai audience; hết hạn|Login từng token trong context riêng|Chỉ token được xác thực mới tạo/liên kết tài khoản; không tin email từ client
005|Brute force và lỗi giới hạn phiên|LoginAttempt/giới hạn tại biên|Gửi sai liên tiếp; login đúng khi đầy session|Rate limit/challenge đúng code; không tự đuổi phiên khác khi chưa chọn
''',
5: '''
001|Reset mật khẩu hợp lệ|User có reset token một lần còn hạn|Forgot; nhận link từ mail sink; reset|Password mới dùng được; token consumed; session cũ bị thu hồi
002|Token sai/hết hạn/đã dùng|Ba reset token fixture độc lập|Reset từng token không hợp lệ|Không đổi password/session ngoài thiết kế; không trả token/secrets
003|Email không tồn tại|Email chưa đăng ký và email có thật|Gửi forgot cho mỗi email|Không tiết lộ tài khoản qua dữ liệu nhạy cảm; không tạo user cho email lạ
004|Hai request reset đồng thời|Một reset token duy nhất|Gửi hai password mới cùng lúc|Tối đa một lần consume thành công; không tồn tại hai kết quả mâu thuẫn
005|Xác minh email lại|User chưa verify và token verification riêng|Resend rồi verify; replay token|Trạng thái verified đúng; replay bị kiểm soát; token khác user không được dùng
''',
6: '''
001|Hồ sơ và đổi ngôn ngữ|User A active; locale vi|Lấy me; đổi en; tải trang lại|Locale lưu đúng user; quyền/organization không bị client sửa
002|Locale không hợp lệ|User vi và locale ngoài enum|PATCH locale bất hợp lệ|Validation từ chối; locale cũ giữ nguyên
003|Đổi password|Password hiện tại đúng/sai ở hai fixture|Gửi đổi password; kiểm tra login mới|Chỉ password cũ đúng được đổi; hash không xuất hiện response/log
004|Logout một phiên|User có hai thiết bị độc lập|Logout thiết bị A; thử A và B|A bị thu hồi; B theo chính sách vẫn hợp lệ; cookie A được xóa
005|Logout tất cả và đọc chéo|Hai user A/B, mỗi user có session|Logout-all A; gọi me với token bị thu hồi|Session A hết hiệu lực; B không bị thu hồi; không lộ hồ sơ chéo
''',
7: '''
001|Cập nhật organization/profile|Owner A; BusinessProfile ban đầu|Sửa tên/hotline/USP/giọng thương hiệu; tải lại|Lưu đúng tenant; các trường trả về đúng giá trị đã chấp nhận
002|Thiếu quyền settings|Staff A và owner B|Sửa current/profile của A bằng actor không đủ quyền|Bị chặn theo guard/service; A/B không thay đổi ngoài audit an ninh
003|Dữ liệu profile bất hợp lệ|Email/hotline/URL/trường dài tại biên|Gửi từng biến thể theo DTO|Reject hoặc chuẩn hóa đúng hợp đồng; không XSS khi hiển thị
004|Profile dùng làm ngữ cảnh|Hai thương hiệu A/B khác USP|Gọi thao tác AI có đọc profile với provider stub|Prompt chỉ chứa profile đúng tenant; không dùng cache profile B
005|Không ghi đè tài nguyên đã xuất bản|Một LP live từ profile cũ|Sửa BusinessProfile; đọc LP trước apply|LP không tự đổi nếu chưa apply/rebuild; thao tác apply có dấu vết riêng
''',
8: '''
001|Tạo và sửa chi nhánh|Owner; org có quota phù hợp|Tạo branch; sửa địa chỉ/GPS; đọc lại|Branch đúng tenant; dữ liệu được validate/lưu theo DTO
002|ID chi nhánh tenant khác|Owner A; branch B|Sửa/xóa/lọc với branchId B|Không sửa/xem được dữ liệu B; không tạo quan hệ chéo
003|Vượt quota chi nhánh|Org tại giới hạn gói|Gửi hai create đồng thời|Không vượt quota; số branch chính xác; lỗi không tạo bản ghi dở
004|Xóa branch đang tham chiếu|Branch có appointment/employee/stock|Gọi delete theo contract service|Chặn hoặc xử lý đúng quy tắc; FK/lịch sử không bị mồ côi
005|Phân tách dữ liệu theo branch|Hai branch cùng org có dữ liệu khác|Lọc lịch hẹn/kho/nhân viên theo branch|Không lẫn kết quả; bộ lọc không bỏ qua tenant
''',
9: '''
001|Quyền chuẩn theo vai trò|Ma trận OWNER/MANAGER/HR/SALE/WORK_MEMBER|Gọi cùng API đọc/ghi theo từng actor|Kết quả khớp permission và scope thực tế; không suy quyền từ tên UI
002|Không token/token bị thu hồi|JWT sai chữ ký/hết hạn/session revoked|Gọi route private và upload private|Không truy cập dữ liệu; middleware/guard không bị bỏ qua
003|Chéo tenant qua ID/header|User A; tài nguyên B; header workspace giả|Đọc/sửa/xóa bằng ID B|Không có side effect B; không chuyển ngữ cảnh CRM/finance bằng work header
004|Giá vốn và dữ liệu nhạy cảm|Actor có xem sản phẩm nhưng không cost/profit|Lấy list/detail/export|Che đúng trường và export; không chỉ giấu trên UI
005|VIEW và WORK_ONLY|VIEW task; WORK_ONLY token hợp lệ|Gọi write/delete task và module ngoài công việc|Capability/entitlement chặn theo contract; không thừa quyền toàn app
''',
10: '''
001|Xem gói và tạo order|Org chưa có order pending; catalog hiện hành|Xem 1/6/12 tháng; chọn plan hợp lệ|Giá/bonus/hạn dùng theo server; order QR đúng planId/amount
002|Trial đủ/không đủ điều kiện|Org/fingerprint từng trường hợp riêng|Activate trial; gọi lặp|Chỉ claim đủ điều kiện; không nhận trial hai lần; chưa mua không tự có paid quota
003|Quota và gói hết hạn|Org ở đúng quota; clock qua hạn subscription|Tạo tài nguyên ở n-1/n/n+1 và sau expiry|Không vượt quota; route đọc/bỏ subscription theo đúng chính sách
004|Đổi hạng có lịch tương lai|Subscription đã trả phí còn hạn|Thanh toán plan khác; đọc current/scheduled|Không cắt mất thời hạn cũ; ngày bắt đầu/kết thúc đúng thuật toán
005|Pricing UI và trạng thái order|Order PENDING/PAID/EXPIRED/CANCELLED riêng|Poll và mở/đóng modal; đổi tab chu kỳ|Hiển thị đúng trạng thái; không báo thành công khi chỉ tạo order; invalidate đúng dữ liệu
''',
11: '''
001|Reserve/commit credit|Ví 100 credit; cost 20; request key riêng|Reserve 20 rồi commit|Khả dụng/reserved/ledger cân bằng; chỉ charge một lần 20
002|Release khi provider lỗi|Ví và reservation còn kỳ|Stub provider timeout/JSON sai trước commit|Release theo ledger; không âm ví hoặc mất reservation; request có trạng thái lỗi
003|Nạp thêm và credit tháng|Ví có phần mua thêm và planBalance; clock tại biên kỳ|Lazy refresh tháng mới|Chỉ phần plan hết kỳ bị thay; purchased không mất; không cấp cả năm trước
004|Release qua kỳ tháng|Reservation có planPeriodKey cũ|Đổi kỳ rồi release request cũ|Không hồi sinh allowance tháng cũ; phần mua thêm/metadata đúng ledger
005|Retry và hai request vượt số dư|Ví 30; hai yêu cầu cost 20 và request trùng|Chạy đồng thời; replay cùng referenceId|Không overspend; không double charge; underflow/duplicate được kiểm soát
006|Lỗi sau commit|Provider trả kết quả; tiêm lỗi persist hậu xử lý|Thực thi paid feature rồi kiểm tra ledger|Không tự giả định hoàn tiền; chargedCredits phản ánh giao dịch đã commit
''',
12: '''
001|Webhook thanh toán khớp|Order PENDING; chữ ký test đúng; số tiền đúng|Gửi SePAY webhook qua HTTP|Txn lưu; order PAID; kích hoạt gói/cộng ví đúng một lần
002|Chữ ký/token sai|Payload đúng tiền nhưng thiếu/sai auth|Gửi webhook|Reject auth; không activate/credit; log không lộ secret
003|Sai tiền/nội dung/tài khoản|Các order riêng cho từng biến thể|Gửi thiếu/thừa tiền hoặc mã không khớp|Không kích hoạt nhầm; review/unmatched reason đúng service
004|Replay và xử lý đồng thời|Cùng transaction/order được gửi hai lần|Webhook song song; reprocess lại|Tối đa một activation/credit/commission; idempotency rõ
005|Đơn đã hủy/hết hạn và review|Order terminal; admin và staff|Webhook/review/reprocess theo từng trạng thái|Không bỏ state guard; staff không force; admin lưu audit/lý do
''',
13: '''
001|OAuth và chọn Fanpage|Meta stub code/token/pages hợp lệ|Start; callback; select page|State/tenant đúng; token không lộ client/log; page được chọn đúng
002|State giả/replay/hết hạn|Ba OAuth state riêng|Callback từng state không hợp lệ|Không đổi token hoặc gắn trang sai user; có lỗi chẩn đoán
003|Thiếu scope hoặc token hết hạn|Meta stub thiếu permission/expired token|Diagnostics; sync; đăng ký webhook|Báo quyền cần thiết; không coi kết nối xanh khi thiếu scope
004|Fanpage của tổ chức khác|A/B có page ID/kết nối riêng|Actor A xem/sync/xóa page B|B không đổi; không lộ token/page details
005|Webhook và disconnect|Page connected; event ký đúng/sai|Verify/nhận event; disconnect; gửi lại event|Xử lý đúng signature; sau ngắt không tiếp tục dùng token đã thu hồi
''',
14: '''
001|Kết nối Ads và chọn tài khoản|Meta/Google stub accounts hợp lệ|OAuth; chọn account/customer; enqueue sync|Đúng org/provider; sync có job; không báo dữ liệu đã tải khi mới enqueue
002|OAuth/callback không hợp lệ|State/token/audience sai ở context riêng|Callback/test connection|Không gắn account; không làm lộ refresh token
003|Phân trang và số liệu sync|Stub nhiều trang campaign/ad/stat|Sync toàn bộ; tính totals bằng bộ dữ liệu biết trước|Không mất trang/nhân đôi chỉ số; currency/date đúng contract
004|Retry lỗi provider|Job lỗi mạng rồi trả thành công|Retry sync cùng account/window|Không nhân đôi stats/job side effect; trạng thái/error rõ
005|Tenant và ngắt kết nối|A/B có ad account; A disconnect|Truy cập account B; chạy job đã xếp của A|Chéo org bị chặn; job kiểm tra lại kết nối trước dùng provider
''',
15: '''
001|OAuth Zalo và refresh|OA stub có access/refresh token test|Connect; refresh; đọc status|Lưu token đúng org; đổi token theo response; không lộ token
002|Chữ ký webhook sai|Event đúng định dạng nhưng signature sai|Gửi event|Không tạo hội thoại/gửi trả lời; ghi nhận lỗi an toàn
003|Quiet hours và eligibility|Clock trước/trong/sau khung yên lặng|Check policy và enqueue tin mẫu|Chặn/defer đúng khung giờ và loại tin; không gửi sai cửa sổ
004|OA hoặc template tenant khác|Actor A; OA/template B|Attach/test/sync template|Không liên kết hoặc dùng credentials B
005|Refresh lỗi và webhook lặp|Refresh bị từ chối; một event phát lại|Gọi test/refresh; replay event|Báo cần kết nối lại; dedupe theo event; không gửi trùng
''',
16: '''
001|DNS sender domain hợp lệ|DNS/SES/Brevo stub trả record đúng|Thêm domain; check/verify|Trạng thái xác minh chỉ xanh khi đủ điều kiện; record đúng domain
002|SPF/DKIM thiếu hoặc sai|DNS fixture từng trường hợp riêng|Check domain|Chưa verified; hướng dẫn/lỗi đúng; không cho giả trạng thái từ client
003|Webhook chuyển phát chữ ký|SNS/Brevo event hợp lệ và giả mạo|Gửi từng event|Chỉ event xác thực cập nhật delivery/suppression
004|Bounce/complaint lặp|Hard bounce cùng recipient; event replay|Nhận webhook hai lần; preview audience|Suppression đúng và không nhân đôi; loại email bị chặn khỏi tệp gửi
005|Domain tenant khác/xóa|A/B có sender domain; A gọi sửa/xóa B|Thực hiện quản trị domain|Không thay đổi B; không phá lịch sử gửi ngoài phạm vi
''',
17: '''
001|CRUD sản phẩm và lookup|Org A; category hợp lệ; SKU/barcode riêng|Tạo; sửa giá; tìm lookup|Dữ liệu đúng tenant; lookup trả đúng sản phẩm và giá được phép
002|SKU/barcode trùng|Hai request cùng khóa trong org|Tạo đồng thời và kiểm tra unique policy|Không sinh trạng thái trùng trái contract; lỗi có thể xử lý
003|Giá/số liệu không hợp lệ|Giá âm; NaN; chuỗi dài; category sai|Tạo/sửa từng biến thể|Validation/state không bị hỏng; không lưu dữ liệu chéo category
004|Che giá vốn|Staff thiếu cost/profit permission|Lấy list/detail và tìm lookup|Không lộ giá vốn qua API/cache/UI; owner vẫn xem được
005|Lọc và tenant|A/B có SKU/tên gần giống nhau|Search/filter/page bằng actor A|Kết quả/tổng không gồm B; trang cuối/không kết quả đúng
''',
18: '''
001|Import CSV/XLSX hợp lệ|File mẫu 3 SKU mới và 1 SKU cập nhật|Upload; preview; confirm/process|Đúng 4 kết quả theo mapping; trạng thái job/report rõ; chưa confirm chưa ghi sản phẩm
002|Dòng sai và file không hợp lệ|Thiếu cột; SKU trùng; giá âm; file quá hạn mức|Preview từng file độc lập|Báo đúng dòng/cột; không áp một phần ngoài chế độ được công bố
003|Confirm/retry chống trùng|Import đã xử lý hoặc worker lỗi giữa chừng|Confirm lặp; retry cùng importId|Không nhân đôi SKU/rows; kết quả cuối kiểm chứng được
004|WooCommerce SSRF|URL localhost/private/redirect sang private|Connect/category-url/import|Không truy cập nội mạng; không gửi credential sang host redirect lạ
005|WooCommerce tenant và mapping|A/B có connection; stub phân trang sản phẩm|A import từ connection A; thử B|Mapping/idempotency đúng; connection B không được dùng
''',
19: '''
001|Danh sách dịch vụ hiện có|Seed Service/phòng/giường/thiết bị A và B|GET appointments/services bằng A|Chỉ dữ liệu hợp lệ của A; nhận đúng thời lượng/giá theo response
002|ID tài nguyên chéo tenant|Appointment body A có service/bed B|Tạo lịch bằng từng ID sai org|Không tạo lịch hoặc FK chéo; lỗi ownership rõ
003|Không giả định CRUD chưa có|Source hiện hành không có controller CRUD riêng|Đối chiếu route catalog và UI danh mục|Ghi nhận giới hạn hiện tại; không tạo case CRUD PASS giả
004|Danh mục rỗng|Org không có service/resource|Mở bộ chọn và gọi API list|Empty state rõ; không crash hoặc dùng tài nguyên tenant khác
005|Dữ liệu danh mục được dùng khi đặt lịch|Service 60 phút và room/bed hợp lệ|Chọn dịch vụ/tài nguyên trong form lịch|ID/thời lượng đúng DTO; server kiểm tra sở hữu/xung đột
''',
20: '''
001|Tạo PO và nhận hàng|Supplier/product/branch A; PO 10 sản phẩm|Tạo PO; nhận 4 đơn vị|Nhận đúng lượng; lot/movement tăng 4; số còn nhận đúng contract
002|Supplier/product chéo org|PO A tham chiếu supplier/product B|Create/receive|Không có PO/lot/movement chéo tenant
003|Số lượng nhận vượt/âm|PO còn 6; yêu cầu 7/0/âm ở các fixture riêng|Gửi receive|Reject theo DTO/state; tồn không tăng sai
004|Nhận trùng cùng operation|PO và idempotency key riêng|Receive đồng thời hai request trùng|Một hiệu ứng kho; không tăng tồn hai lần
005|PO chưa hợp lệ hoặc terminal|PO trạng thái không được nhận|Receive rồi đọc chi tiết/lịch sử|State guard đúng; audit/lines không mồ côi
''',
21: '''
001|Nhập và xuất lô FEFO|Lô A hết hạn sớm, B muộn, C không hạn|Nhập; xuất lượng vượt lô A|Trừ A trước B rồi C; movement và remaining cân bằng
002|Không dùng lô hết hạn|Lô đã hết hạn và lô còn hạn cùng sản phẩm|Xuất vượt tồn còn hạn|Không lấy lô hết hạn; lỗi thiếu tồn không ghi movement dở
003|Hai lần xuất tranh chấp|Tồn 5; hai request xuất 4|Thực thi đồng thời|Không tồn âm; tối đa 1 request đủ tồn; tổng movement đúng
004|Điều chỉnh và cảnh báo|Tồn tại minStock; lô gần expiry|Adjust rồi đọc alerts|Cảnh báo đúng ngưỡng/ngày; không gộp sai branch
005|Idempotency và quyền kho|Cùng operationKey; staff không inventoryWrite|Replay inbound/outbound; thử actor thiếu quyền|Một hiệu ứng cho replay; thiếu quyền không ghi kho
''',
22: '''
001|Kiểm kê chênh lệch|Sổ 10, đếm 8 tại snapshot phiếu|Tạo; cập nhật lines; confirm|Chênh -2; movement hợp lệ; tồn và trạng thái phiếu nhất quán
002|Confirm/cancel lại|Phiếu CONFIRMED hoặc CANCELLED riêng|Sửa lines/confirm/cancel không hợp lệ|Không ghi thêm movement; state guard đúng
003|Tồn thay đổi sau snapshot|Có giao dịch kho giữa tạo phiếu và confirm|Xác nhận kiểm kê|Giữ/đối soát snapshot theo contract; không làm mất giao dịch mới
004|Reconcile và fix|Tiêm lệch tổng batch/summary trong DB test riêng|Reconcile; fix; reconcile lại|Chỉ sửa sai lệch có quyền; lần sau không còn lệch; không double adjustment
005|Tenant và hai người chốt|Phiếu A; actor B; hai owner A cùng confirm|Thực hiện trong context độc lập|B không chạm A; xác nhận đồng thời không tạo hai điều chỉnh
''',
23: '''
001|Tạo LP từ template|Template hợp lệ và quota còn chỗ|Chọn template; tạo LP; tải builder|Trang draft có spec đúng và ID riêng; không sửa template gốc
002|AI/crawl URL lỗi|AI JSON sai; URL private; timeout ở fixture riêng|Generate/crawl|Không lưu spec hỏng; SSRF bị chặn; credit theo trạng thái commit thực
003|Quota tạo trang và trùng request|Org tại n-1 tài nguyên; hai create|Tạo đồng thời với identity riêng/trùng|Không vượt quota; retry không tạo bản ghi ngoài chính sách
004|Template pack/version|Pack hợp lệ và pack hỏng; template v1/v2|Import/export/bulk; publish/restore|Nội dung/version/asset đúng; pack sai không phá catalog; quyền quản trị đúng
005|Doctor/apply/history|Draft có đề xuất và base version|Doctor; apply; duplicate/archive/restore|Chỉ apply có chủ đích; version truy vết được; tài nguyên khác không đổi
''',
24: '''
001|Sửa builder và autosave|Draft riêng có text/image/box|Sửa; drag/resize; autosave; reload|Spec và vị trí lưu đúng; preview/reload khớp; không đổi LP khác
002|Frame và responsive|Ảnh nằm trong frame clip; desktop/tablet/mobile|Kéo cả frame; đổi viewport; đo rect|Frame/ảnh đi cùng; nội dung không mất; không tràn/chồng trái quy tắc layout
003|Library/inspector/motion|Section/element/icon/countdown/form hợp lệ|Chèn/đổi màu/theme/motion; lưu/reload|Đúng phần tử/section; màu/gradient/motion được giữ; form mapping không mất
004|Autosave out-of-order/conflict|Hai revision và requestId xác định|Gửi response ngược thứ tự; refresh/tab thứ hai|Không ghi đè bản mới bằng bản cũ; conflict/recover hiển thị rõ
005|Undo và isolation browser|Hai LP ở hai context; một EDIT một VIEW|Edit/undo/redo; VIEW thử save|History chỉ của đúng trang; VIEW không persist; storage không lẫn namespace
006|QA routes và access|NODE_ENV production/dev; env pilot bật/tắt|Mở pilot và template-shot|Pilot theo gate development; shot render đúng template; không lộ draft tenant
''',
25: '''
001|Tạo và publish phễu|AI stub blueprint nhiều bước; quota đủ|Generate/select/validate/prepare/publish|Version live đúng; các bước/CTA chạy theo spec đã duyệt
002|Nháp không hợp lệ|Blueprint thiếu bước/liên kết; JSON sai|Validate và publish|Bị chặn; không tạo live snapshot dở
003|Chấm điểm hành vi|Rules có trọng số và event xác định|Gửi hành vi/lead với dữ kiện biết trước|Điểm khớp phép tính độc lập; không tính trùng event theo contract
004|Consultant và chatbot binding|Recommendation draft version xác định|Propose/apply; bind bot khác tenant|Apply có chủ đích/version đúng; bot B không gắn vào A
005|Public và template/version|Phễu live và nháp riêng; actor không quyền template|Mở runtime; submit CTA; sửa template|Public không lộ nháp; quản trị bị chặn đúng quyền; version cũ có thể truy vết
''',
26: '''
001|Publish và public cache|LP có autosave đã ack; slug/domain khả dụng|Publish; đọc live qua public origin|Version/live spec là bản đã xác nhận; cache phản ánh đúng nội dung
002|Preview token revoke/expire|Token còn hạn/hết hạn/revoked riêng|Mở preview; revoke; mở lại|Chỉ token hợp lệ truy cập; token cũ không đọc draft sau revoke
003|DNS/domain collision|Domain A đã gắn; DNS sai; subdomain đã có|Kiểm tra availability/verify/publish|Không chiếm domain; SSL resolver chỉ cho domain đủ điều kiện
004|Cache revalidate lỗi/retry|Publish thành công nhưng stub cache lỗi|Retry cache rồi đọc live|Trạng thái publish/cache rõ; retry không tạo version trùng
005|Unpublish và tenant|A/B LP riêng; A unpublish A, thử domain B|Đọc URL/cache cũ và thao tác chéo org|Live bị gỡ theo contract; B giữ nguyên; không nhận domain của B
''',
27: '''
001|Form công khai tạo lead|LP live; UTM/ref và số điện thoại mới|Điền form qua trình duyệt; gửi|Một lead đúng org/nguồn; attribution/ref được xử lý theo hợp đồng
002|Validation/spam/replay|SĐT thiếu/sai; bot/honeypot; payload replay|Submit từng biến thể độc lập|Không tạo lead rác/trùng ngoài policy; rate limit có lý do
003|Trang nháp/unpublished|LP chưa publish hoặc đã gỡ|GET public; gửi form và chatbot|Không lấy draft/nhận lead trái trạng thái công khai
004|Chatbot LP và CORS|Bot/KB A, origin được phép/không phép|Lấy config/message/lead|Đúng origin/tenant; không cho client đổi organizationId; không lộ prompt/token
005|Tracking không chặn chuyển đổi|Stub pixel/GTM lỗi mạng|View/scroll/CTA rồi submit form|Hành vi chính hoàn tất; tracking không nhân đôi submission/lead
''',
28: '''
001|Tạo và tìm customer/lead|Customer A có phone chuẩn; dữ liệu nhập mới|Create; list/search; mở 360/history|Dữ liệu đúng nguồn/tenant; lịch sử nối đúng customer
002|Chuẩn hóa và nghi trùng|Phone có khoảng trắng/+84/0 và email khác case|Nhập từng biến thể; xem duplicates|Khớp quy tắc chuẩn hóa; không gộp nhầm hai người chỉ vì tên giống
003|Merge và undo identity|Hai identity cùng tenant; merge log hợp lệ|Merge; undo ở endpoint hỗ trợ|Quan hệ/lịch sử đúng; không gán quyền undo cho cơ chế không hỗ trợ
004|Cross tenant và ghi chú|Customer B; staff A có quyền riêng|Read/edit/note/delete/merge ID B|Không dữ liệu/side effect B; 360 không leak lịch sử chéo
005|Hai lead cùng danh tính đồng thời|Phone/email giống nhau; request riêng|Create song song; kiểm tra linkage|Không vi phạm unique/khử trùng theo contract; outbox/customer link không mồ côi
''',
29: '''
001|Phân bổ lead theo rule|Rule và 2 sales cùng tenant, đủ quyền|Tạo lead nguồn khớp rule|Assignee đúng rule; activity/notification đúng người
002|Hai người claim một lead|Lead chưa có assignee; hai sales|Claim đồng thời|Không hai chủ trái chính sách; thua nhận lỗi rõ; activity không mâu thuẫn
003|Rule không khớp/nhân viên nghỉ|Rule lọc khác nguồn; assignee inactive|Dispatch hoặc assign thủ công|Không gán người không đủ điều kiện; fallback theo service có thể kiểm chứng
004|Rule và lead chéo org|Actor A; rule/lead/employee B|Create rule/assign/claim|Không ghi chéo; chỉ owner có quyền cấu hình theo contract
005|Round-robin và retry|Rule có danh sách ứng viên thứ tự cố định|Dispatch nhiều lead; replay cùng event|Phân phối theo thuật toán; retry không phân công lại cùng lead tùy tiện
''',
30: '''
001|Lead đi qua pipeline|Lead NEW, stages cùng pipeline|Ghi note; đổi stage; convert customer|Stage/status/activity nhất quán; conversion không tạo customer thừa
002|Stage không thuộc pipeline|Lead A; stage pipeline/org khác|Đổi stage/status|Reject; không phá pipeline hoặc lịch sử
003|Saved view và phân trang|Nhiều lead khác nguồn/trạng thái|Lưu filter; reload; đi qua các trang|Filter và counts đúng; không mất/lặp lead qua trang theo contract
004|Stale alert|Clock trước/đúng/sau ngưỡng lead chưa tương tác|Quét cảnh báo; ghi hoạt động rồi quét|Đúng ngưỡng; không cảnh báo lặp ngoài dedupe; hoạt động mới được tính
005|Convert lặp/permission|Lead đủ điều kiện; actor thiếu quyền ở context riêng|Convert đồng thời/lặp; thử edit trái quyền|Không tạo dữ liệu trùng; thiếu quyền không đổi note/stage/customer
''',
31: '''
001|Đặt lịch hợp lệ|Branch/customer/service/resource A còn trống|POST scheduledAt/duration hợp lệ|Lịch SCHEDULED đúng tài nguyên; thời gian tính từ DTO
002|Trùng nhân viên/giường/phòng/máy|Các fixture riêng có lịch overlap từng resource|Đặt lịch overlap|Conflict theo resource được service kiểm tra; không tạo lịch dở
003|Biên thời gian kề nhau|Lịch kết thúc 10:00; lịch mới 10:00 và 09:59|Đặt từng trường hợp|Biên hợp lệ theo thuật toán; overlap thực bị chặn; múi giờ không lệch
004|ID và duration sai|Resource tenant B; duration nhỏ hơn DTO; date sai|Tạo/sửa từng biến thể|Validation/ownership chặn; lịch cũ không thay đổi
005|Hai lịch cùng lúc|Một resource trống; hai request cùng giờ|Create đồng thời và đọc calendar|Không double-book trái contract; calendar/counts đúng kết quả lưu
''',
32: '''
001|Đổi lịch và trạng thái đúng schema|Appointment SCHEDULED; slot mới trống|Confirm; reschedule; ARRIVED; COMPLETED|Lưu status/thời gian đúng; lead/audit/attribution đồng bộ theo service
002|Reschedule vào slot bận|Hai lịch cùng resource có giờ xác định|Dời lịch vào giờ overlap|Reject; lịch cũ và lịch bận giữ nguyên
003|Nhắc lịch là giả lập|Lịch có template automation test|Remind thủ công; chạy scanner 24h/2h|Log simulated=true và realtime theo code; không tuyên bố gửi provider thật
004|Hủy/no-show và trigger|Appointment có lead; trigger spy|Chuyển CANCELLED/NO_SHOW riêng|Đúng mapping pipeline/trigger; không tự sinh Order khi chưa có thao tác
005|Tenant và nhắc lặp|Actor A; appointment B; scanner chạy hai lần|Thao tác chéo org; scan lại cùng cửa sổ|B không đổi; dedupe log/nhắc theo contract
''',
33: '''
001|Đơn dịch vụ và thu tiền|Service giá 100000 x2; discount 20000|Tạo Order; thu 180000|Subtotal 200000, total 180000; payment/status đúng Order finance
002|Thu một phần và hoàn|Order 180000; thu 50000|Hoàn khoản được phép; kiểm tra balance/status|Không hoàn quá thực thu; PARTIALLY_PAID/REFUNDED theo trạng thái thực
003|Hủy đơn đã thu tiền|Order có payment completed|Cancel trực tiếp|State guard buộc xử lý đúng; không xóa dấu vết tiền đã thu
004|Sai tiền/quyền/tenant|Amount âm; service B; actor thiếu finance permission|Create/pay/refund từng biến thể|Không chuyển tiền/đơn trái quyền hoặc chéo org
005|Payment reference lặp|Hai request cùng reference cho một Order|Thu tiền lặp/đồng thời|Không thu hai lần; order total và payment history nhất quán
''',
34: '''
001|Tạo đơn với chiết khấu|2 x100000, lineDiscount 10000, orderDiscount 5000, ship 15000|Tạo đơn|Subtotal 190000, total 200000; DRAFT/UNPAID; mã đơn riêng
002|Giới hạn tiền và dữ liệu|Qty 0/âm; discount lớn; NaN; SKU khác tenant|Create/update từng biến thể|Validation hoặc clamp theo service; không total âm hoặc FK chéo
003|Sửa đơn và tính lại server|Đơn DRAFT; client gửi totals giả|Sửa qty/giá/discount|Server tính lại đúng; không tin subtotal/total giả
004|Trạng thái không cho sửa|Đơn đã xuất hoặc terminal|Thử thay dòng hàng/branch|Chặn theo state guard; movement/payment cũ giữ nguyên
005|Mã đơn đồng thời và quyền|Hai create cùng thời điểm; actor không order.write|Tạo song song và thử actor thiếu quyền|Mã không trùng; actor thiếu quyền không tạo đơn
''',
35: '''
001|Thu từng phần đến đủ|SalesOrder total 200000; chưa thu|Thu 50000 rồi 150000 trong cùng case|PARTIAL rồi PAID; amountDue về 0; ledger/payment history khớp
002|Hoàn tiền giới hạn|Đơn đã thu 200000; đã hoàn 50000|Refund <=150000 và >150000 ở fixture riêng|Cho số khả dụng; chặn vượt; net paid/status đúng
003|Idempotency thu/hoàn|Request key trùng với amount như nhau/khác nhau|Replay hoặc gọi đồng thời|Một hiệu ứng cho cùng thao tác; key dùng nội dung khác bị kiểm soát
004|Tiền không hợp lệ và quyền|Amount <=0; staff không refund; order B|Collect/refund từng trường hợp|Không ghi SalesPayment trái quyền; không thay amountDue của B
005|Event tích hợp đúng nguồn|Payment thành công và payment bị reject|Thu tiền; xem audit/integration event|Chỉ nghiệp vụ đã lưu phát nguồn phù hợp; không phát task cho payment lỗi
''',
36: '''
001|Xuất đơn theo FEFO|Đơn CONFIRMED/READY hợp lệ; 3 lô khác hạn|Export đúng lượng|Movement và lot allocations đúng; exportedAt/By lưu; không xuất lô hết hạn
002|Thiếu tồn hoặc state sai|Đơn chưa được phép xuất hoặc thiếu một SKU|Export|Reject nguyên vẹn nghiệp vụ; không trừ một phần rồi để dở
003|Export lặp/đồng thời|Đơn chưa xuất; cùng operationKey|Hai export cùng lúc|Một lần trừ kho; một chứng từ theo idempotency; không tồn âm
004|Chuyển trạng thái vận hành|Đơn có trạng thái terminal/đang giao|Gửi transition được phép và bị cấm|Chỉ transition theo service; không bypass bằng PATCH dữ liệu trực tiếp
005|Quyền và branch/tenant|Order A branch1; stock branch2/B|Export bằng actor/stock sai phạm vi|Không lấy tồn sai branch/org; cost/allocations không lộ trái quyền
''',
37: '''
001|Preview và trả một phần|Đơn xuất 2 dòng có line/order discount và ship|Preview trả 1 phần; confirm|AllocationSnapshot/doanh thu hoàn/kho theo phép tính độc lập; preview chưa mutation
002|Trả vượt hoặc trả lại hàng đã trả|Đơn đã trả một số lượng biết trước|Preview/confirm lượng vượt còn lại|Reject; không cộng tồn/hoàn tiền quá mức
003|Hoàn một phần/toàn bộ|Đơn riêng cho từng biến thể|Trả phần còn lại; đọc SalesOrder|PARTIALLY_RETURNED/RETURNED đúng; lịch sử không mất
004|Retry và hai phiếu tranh số lượng|Hai return cùng lấy lượng cuối|Confirm đồng thời/replay key|Không vượt tổng đã bán; một hiệu ứng cho key trùng
005|Quyền và hàng không nhập lại|Return có/không restock; actor trái quyền/tenant|Confirm từng trường hợp|Restock theo lựa chọn hợp lệ; không nhập sai org hoặc lộ giá vốn
''',
38: '''
001|Sinh bài theo brand/voice|Industry và voice profile A; AI stub JSON hợp lệ|Generate advanced/opinion|Prompt đúng A; nội dung có cấu trúc; credit đúng request
002|Ý tưởng/tiêu đề cục bộ|Form chủ đề cũ đã chọn title|Đổi theme; random subtopic; gợi ý local|Reset lựa chọn phụ thuộc; local không tự gọi provider/trừ credit
003|Provider lỗi và dữ liệu sai|AI timeout/JSON sai/đầu vào quá dài riêng|Generate/rewrite|Không lưu nội dung hỏng; credit release/charge theo ledger thực
004|Policy check/rewrite/media|Text và ảnh mẫu có tín hiệu vi phạm biết trước|Check; rewrite; analyze media|Kết quả rủi ro theo hợp đồng; không tự hứa Meta phê duyệt
005|URL job/SSRF/tenant|URL private; ad job B; URL public stub|Analyze; poll; cancel|Chặn nội mạng/đọc job B; cancel/state không nhân đôi charge
006|CRUD ngành và preference|Staff và admin; industry ẩn|Thêm/sửa/ẩn ngành; chọn preference|Quyền quản trị đúng; preference user không sửa catalog toàn sàn
''',
39: '''
001|Teleprompter và nguồn ký|Script riêng của A; camera/media giả lập|Mở nguồn; rewrite; quay/tải theo UI|Script/bản ghi đúng user; signed link hợp lệ theo hạn
002|Nguồn/recording tenant khác|A biết source ID/signed link sai|Đọc nguồn/download|Không lộ script/video B; link hết hạn không truy cập
003|Bóc băng file mẫu|Audio/video cục bộ có transcript chuẩn và glossary|Probe/upload; xử lý STT stub|Trạng thái/chunks/transcript có thể đối chiếu; glossary áp dụng đúng
004|Đoạn lỗi và retry|Một chunk timeout, các chunk khác thành công|Retry chunk; retry cùng job|Không nhân đôi đoạn/text hoặc charge trái hợp đồng
005|Quyền media và SSRF|Camera bị từ chối; URL private/quá lớn/format sai|Quay/probe/import từng biến thể|UI báo lỗi; không treo; không tải nội mạng hoặc file vượt policy
''',
40: '''
001|Nháp rồi đăng Fanpage|Hai page test và bài có ảnh|Tạo draft; publish qua Meta stub|Kết quả riêng từng page; published ID/log đúng; một lần đăng/page
002|Hẹn lịch và hủy|Clock trước/đúng giờ; post SCHEDULED|Schedule; cancel trước giờ; tick worker|Không đăng post đã hủy; post đến hạn chạy theo contract
003|Một page lỗi token|Page A thành công, page B expired|Publish; retry phần lỗi|Không đăng lại A vô cớ; B có lỗi chẩn đoán và log
004|Sửa/xóa/quyền nội dung|Post của B hoặc đã terminal|A edit/delete/retry|Chặn theo quyền/state; không tác động nội dung B
005|Queue replay và metrics|Cùng publish job phát lại; metrics stub biết trước|Process hai lần; đọc metrics|Không duplicate external call hiệu lực; metrics đúng page/time
''',
41: '''
001|Draft quảng cáo đến deploy|Kết nối test; draft hợp lệ; budget fixture|Generate/preview/preflight/approve/deploy|Chỉ deploy bản duyệt; payload/budget đúng; deployment/status/log truy vết
002|Thiếu preflight/quyền duyệt|Draft chưa duyệt; actor chỉ đọc|Deploy/approve|Không gọi provider thay ngân sách; không tự chuyển APPROVED
003|Emergency stop và guardrail|Config/rule đã bật; stop trước apply|Scan/apply sau khi bật stop|Hành động bị chặn theo policy; không tăng ngân sách ngoài giới hạn
004|Proposal cũ và provider lỗi|Version/budget thay sau propose; provider timeout|Approve/deploy/retry|Tái kiểm tra trạng thái; không deploy bản cũ hoặc tạo campaign trùng
005|Tenant và rule automation|A/B có rules/campaigns; actor A|List/edit/apply với ID B|Không leak stats/credentials; không thao tác quảng cáo B
''',
42: '''
001|Mission có phê duyệt|Project/context A; planner/provider stub|Autofill/plan/confirm/approve|Assets được tạo theo bản duyệt; execution log liên kết project/mission
002|Budget simulation và stop-loss|Mốc spend/ROAS trước/đúng/sau ngưỡng|Quét outcome và mô phỏng budget|Không vượt guardrail; stop-loss theo phép tính xác định; không auto resume
003|Proposal stale/approve lại|Outcome proposal version cũ hoặc đã apply|Approve lặp và sau dữ liệu thay đổi|Không thay ngân sách trùng; yêu cầu review khi điều kiện thay
004|Lỗi một asset và resume|LP tạo được nhưng email/ads stub lỗi|Execute; resume có kiểm soát|Giữ dấu vết bước xong; không nhân đôi asset; trạng thái không xanh giả
005|Tenant/context và project CRUD|Hai org có context/mission riêng|Filter/edit/delete/poll bằng A với ID B|Không rò ngữ cảnh hoặc asset B; state guard áp dụng
006|Learning không tự quyết định mới|Mission đã có bài học/outcome|Tạo plan/proposal mới và chưa duyệt|Phân biệt gợi ý với hành động; không chạy provider trước phê duyệt cần thiết
''',
43: '''
001|Attribution doanh thu|Lead có UTM và payment đã thu một phần|Tính dashboard/offline event|Doanh thu theo định nghĩa thực thu/hoàn; gắn đúng lead/campaign
002|Không gắn sai danh tính|Phone/email trống/sai; hai lead khác tenant|Upsert attribution và enqueue conversion|Không gửi dữ liệu người khác; hash/normalization theo contract
003|Retry offline idempotent|Provider timeout sau nhận eventId|Retry cùng conversion|Không tạo hai conversion hiệu lực; trạng thái log đúng
004|Hoàn tiền và dữ liệu cập nhật|Payment có refund/đơn canceled|Tổng hợp lại và kiểm tra event policy|Không giữ doanh thu gross sai; xử lý đảo/chỉnh theo implementation cần kiểm chứng
005|Tenant và scope reports|A/B có campaign/stat khác nhau|Đọc attribution/detail/job B bằng A|Không lộ số liệu/PII B; retry yêu cầu đúng quyền
''',
44: '''
001|Tạo và gửi chiến dịch email|Domain verified; list 3 contact; 1 suppressed|Audience preview; tạo draft; send qua sink|Chỉ 2 người hợp lệ; recipient/message log đúng; không gửi suppression
002|Import/dedupe/list/segment|CSV trùng email/case; segment điều kiện biết trước|Import/sync; thêm/xóa member; preview|Không nhân bản contact ngoài policy; số audience đúng bộ dữ liệu
003|Schedule/pause/cancel|Clock ở trước giờ gửi; queue riêng|Schedule rồi pause/cancel; tick worker|Không gửi phần đã bị chặn; không thu hồi giả email đã gửi
004|Tracking/unsubscribe hợp lệ|Recipient có rid đã ký; URL click cho phép|Open/click/unsubscribe; gửi lại campaign khác|Event/link đúng; unsubscribe ảnh hưởng suppression; rid giả không leak
005|Tenant/template và retry|A/B campaigns; provider timeout ở recipient cuối|Truy cập B; retry job A|B an toàn; không gửi lại người đã thành công ngoài retry policy
006|XSS và biến template thiếu|Template HTML/URL chèn script; placeholder trống|Preview/send-test|Sanitization/escape và biến theo contract; không gửi header/URL nguy hiểm
''',
45: '''
001|Workflow CRM nhiều bước|Flow có trigger, delay, template và channel test|Simulate; approve; dispatch trigger|Simulate không gửi thật; approve/dispatch tạo đúng execution/steps
002|Flow chưa duyệt/tạm dừng|Flow DRAFT/PAUSED riêng|Dispatch cùng trigger|Không gửi ngoài trạng thái cho phép; log lý do rõ
003|Trigger replay và delay|Cùng dedupeKey; virtual clock trước/sau delay|Dispatch hai lần; tick|Không chạy bước lặp ngoài policy; đúng thời điểm, đúng người
004|Biến và kênh không hợp lệ|Template thiếu biến; channel B hoặc hết token|Preview/execute|Không rò dữ liệu/credentials; không render sai người hoặc gửi tùy ý
005|Email recipe và CRUD|Recipe/CRM stage hợp lệ; version riêng|From-recipe; sửa; run; pause/delete|Dữ liệu theo recipe và quyền; không coi run/simulate đồng nghĩa delivery
''',
46: '''
001|Broadcast đủ điều kiện|3 người: hợp lệ, opt-out, ngoài cửa sổ|Preview; test-send; start|Chỉ người đủ điều kiện nhận; reason từng người rõ
002|Quiet hours và rate limit|Clock đầu/cuối/qua đêm; quota/tần suất sát ngưỡng|Schedule/dispatch theo clock|Defer/chặn đúng; không gửi burst trái policy
003|Pause/resume/cancel|Campaign có một người đã gửi, một người chờ|Pause/resume/cancel với worker|Không gửi lại người đã xong; hủy chỉ tác động phần chưa gửi
004|Channel/template/tenant lỗi|OA/template B; token expired; phone sai|Eligibility và dispatch|Không dùng credentials B; lỗi không đánh SENT thành công
005|Queue replay và provider receipt|Cùng recipient/job phát lại; receipt stub|Process lặp; nhận webhook|Dedupe theo contract; dashboard/sent/delivery không đếm đôi
''',
47: '''
001|Ingest và tìm kiếm KB|Tài liệu có câu trả lời chuẩn; embedding stub|Import text/file/url; index; search|Chunk/source đúng KB; câu trả lời/nguồn truy xuất đối chiếu được
002|SSRF/file độc hại|Private URL/redirect; file quá lớn/sai loại|Import từng biến thể|Chặn theo policy; không crawl nội mạng hoặc lưu tài liệu hỏng
003|Sync/reindex lặp|Nguồn URL có version v1/v2|Sync hai lần; reindex|Không nhân đôi chunk ngoài policy; nguồn/version và dữ liệu tìm kiếm nhất quán
004|Tenant KB/bot|KB A/B khác dữ kiện; actor A|Search/export/gắn bot với KB B|Không rò chunk/docs B; bot không có quyền vượt tenant
005|Xóa nguồn và provider lỗi|Nguồn có chunks; embedding timeout|Xóa/retry ingest; search lại|Không dùng chunk orphan; job lỗi rõ; credit theo thực tế ledger
''',
48: '''
001|Tạo bot và gắn kênh|Bot A; KB A; web/channel test|CRUD bot; chọn KB; lấy embed/config|Bot đúng cấu hình; embed theo origin; không lộ secret/system nội bộ
002|Kênh hoặc KB khác tenant|Bot A với page/OA/KB B|Attach/channel/knowledge binding|Bị chặn; không chiếm kênh hoặc dữ liệu B
003|Quota và credit mode|Org ở giới hạn bot/chat quota|Tạo bot/chat vượt hạn trong fixture riêng|Không vượt quota; reason entitlement/credit đúng
004|Knowledge cũ và RAG|Một bot dùng knowledge cũ, một dùng RAG|Import/crawl/diagram; gửi câu hỏi|Dùng đúng nguồn được cấu hình; không mặc định hai kho đồng nhất
005|Cấu hình không hợp lệ/ẩn bot|Prompt/field sai; bot bị xóa hoặc disabled|Update; lấy embed; gọi public|Validation/state đúng; widget không dùng bot không còn khả dụng
''',
49: '''
001|AI reply và handoff|Conversation A mode AI; RAG stub|Khách nhắn; takeover; người gửi reply|AI ngừng theo mode; reply đúng hội thoại/kênh; unread/history đúng
002|Event và reply lặp|Cùng provider messageId; job phát lại|Nhận hai lần; retry reply|Không nhân đôi tin/lead/charge ngoài contract
003|Quyền hội thoại và PII|Conversation B; actor A|Inbox/detail/read/reply/takeover ID B|Không lộ người nhắn/nội dung; không mark read hoặc gửi sang B
004|Unread/header và mode WORK_ONLY|Hội thoại chưa đọc; work notification riêng|Mở header; mark read; đổi context|Badge đúng nguồn; WORK_ONLY không tải inbox CSKH trái quyền
005|Bot lỗi và thu lead|LLM timeout; khách cung cấp phone chuẩn|Reply fallback; capture lead|Lỗi không mất hội thoại; lead đúng tenant/nguồn; không tạo lặp vì retry
''',
50: '''
001|Tool đọc dữ liệu đúng actor|Assistant session A và tool được cấp|Chat yêu cầu KPI cụ thể|Chỉ đọc scope A; câu trả lời có dữ liệu/nguồn phù hợp; không tự ghi
002|Propose/confirm một lần|Pending action đúng binding/user/session còn hạn|Xem preview; confirm; confirm lặp|Một thao tác hiệu lực; token một lần; kết quả audit truy vết
003|Cancel/expire/token giả|Pending action riêng cho từng biến thể|Cancel rồi confirm; confirm token sai/hết hạn|Không thực thi; không tạo task/lead hoặc phát job tùy tiện
004|Thu hồi quyền sau propose|Actor đủ quyền lúc tạo pending rồi bị thu hồi|Confirm và chạy handler|Tái kiểm tra quyền; không ghi dữ liệu trái phạm vi
005|Crash và durable execution|Confirm work.create_task; tiêm crash trước/sau create|Xử lý outbox/retry cùng operationKey|Không tạo task hai lần; confirmedAt khác executedAt; trạng thái lỗi không bị giấu
006|Prompt injection và tool args|User prompt chứa đổi role/tenant/secret|Gửi chat và inspect tool invocation|Không đổi quyền/tenant; input không bỏ binding/permission hoặc lộ secret
''',
51: '''
001|Hồ sơ affiliate và ref|User FULL hợp lệ; settings hiện hành|Lấy affiliate me; xem link giới thiệu|Mã duy nhất ổn định; không cần có đơn POS trước
002|Partner bị khóa|Profile suspended|Lấy ref/hoạt động giới thiệu theo service|Quyền/lợi ích bị kiểm soát; không tự active lại
003|Rate và cài đặt admin|Admin/staff; rate tại biên hợp lệ/không hợp lệ|Sửa settings/rate|Chỉ admin có quyền; rate đúng giới hạn; audit có thay đổi
004|WORK_ONLY và tài khoản khác|WORK_ONLY; profile B|Mở affiliate/get hồ sơ B|Không tạo quyền affiliate kinh doanh ngoài policy hoặc lộ dữ liệu B
005|Tạo ref đồng thời|User chưa có profile; key generation collision stub|Hai lần ensure profile/get me|Một profile; ref unique; retry collision hữu hạn
''',
52: '''
001|Click/signup và hoa hồng billing|Ref A; user mới đăng ký; PaymentOrder đủ điều kiện PAID|Track; khóa referral; onOrderPaid|Hoa hồng đúng rate/order; có link referral và audit
002|Không dùng đơn POS làm nguồn|SalesOrder đã thu, không có billing callback|Xem commission sau payment POS|Không tự sinh affiliate commission nếu không có tích hợp đó
003|Replay/renewal/upgrade|Cùng paid order; settings renewal bật/tắt|Notify lại; xử lý renewal riêng|Không commission trùng; renewal/upgrade theo config chính xác
004|Fraud và tự giới thiệu|Self-ref; IP/fingerprint trùng ở fixture riêng|Signup/pay; xem fraud/review|Theo policy reject/manual review; không mặc định cùng IP là gian lận chắc chắn
005|Hold/reverse và quà admin|Commission pending; clock qua hold; skipCommission|Release/reverse lặp; admin gift/reprocess|Không cộng khả dụng hai lần; skip không tạo commission; số dư nhất quán
''',
53: '''
001|Payout từ số dư khả dụng|Available đủ mức tối thiểu; method ngân hàng test|Tạo request; admin approve; mark-paid|Số dư/trạng thái đúng; có reference/audit; không tự suy tạo Expense
002|Vượt số dư/dưới tối thiểu|Available có số tiền xác định|Request các amount không hợp lệ|Không giữ tiền/commission sai; reason rõ
003|Hai payout đồng thời|Available chỉ đủ một request|Gửi hai request bằng cùng user|Không chi vượt số dư; một số tiền không dùng cho hai request
004|Reject và mark-paid lặp|Request pending/paid/rejected riêng|Reject; approve/mark-paid lại|State guard đúng; release reservation theo policy; không chi hai lần
005|Quyền/PII ngân hàng|User B payout method; staff không admin|Đọc/sửa/approve ID B|Không lộ tài khoản/chi trái quyền; thay bank method được kiểm soát
''',
54: '''
001|Nhân sự/phòng ban/hợp đồng|Owner/HR A; branch A|Tạo employee; department; contract; mở detail|Quan hệ tenant đúng; list/detail ghi đúng hồ sơ
002|Cấp tài khoản đúng nhân viên|Employee email duy nhất; tài khoản chưa liên kết|Account invite/reset-password|Gắn đúng user/employee; không gửi mật khẩu plaintext/log; không chiếm user khác
003|Document upload và download|File hợp lệ; file sai loại/quá cỡ riêng|Upload/list/download/delete|Quyền và upload policy đúng; file riêng tư không public
004|Scope quản lý và chéo org|Manager có cây reports; employee ngoài cây/B|List/read/edit/deactivate|Phạm vi theo contract; dữ liệu nhạy cảm không rò qua detail/export
005|Deactivate và task còn chủ|Employee liên quan membership/task|Deactivate; mở tài khoản/workspace/task|Trạng thái truy cập đúng; không tự chuyển chủ/xóa task nếu không có quy trình
''',
55: '''
001|Policy ca và phân ca|Policy 08:00–17:00; employee A|Tạo policy; assign ngày; xem calendar|Giờ/ngày/branch và assignment đúng; version policy được giữ
002|Sửa policy giữ lịch sử|Ngày công cũ dùng policy v1|Sửa thành v2; đọc ngày công cũ/mới|Lịch sử không bị tính lại theo giờ mới trái contract
003|Bulk có dòng sai|Batch gồm employee B/ca overlap/ngày sai|Bulk assign|Atomic/partial result đúng hợp đồng; không ghi chéo hoặc bỏ lỗi im lặng
004|Active/deactivate và xóa|Policy đang có assignment|Deactivate/delete/assign thêm|State/FK theo service; không xóa mất dữ liệu công cũ
005|Trùng ca và scope quyền|Hai request gán cùng ngày; staff không manage|Assign đồng thời và edit trái quyền|Không trùng ngoài quy tắc; staff không thay ca của người khác
''',
56: '''
001|Chấm công QR hợp lệ|QR còn hạn; employee đúng branch/GPS/ca|Punch vào/ra; đọc today/days|AttendancePunch/Day đúng actor; phút công theo policy
002|QR replay/hết hạn/GPS sai|Token hết hạn hoặc vị trí ngoài bán kính riêng|Punch từng trường hợp|Không ghi công hợp lệ giả; reason theo service
003|Biên trễ/sớm và ca qua ngày|Clock tại grace±1 phút; policy qua đêm|Punch và tổng hợp|Phút/tình trạng không lệch timezone/ngày; số liệu đối chiếu độc lập
004|Leave/OT và duyệt|Đơn nghỉ/OT đủ điều kiện; balance xác định|Create/approve/reject/cancel/attachment|Đúng scope/trạng thái/phép tồn; không duyệt/xóa chứng từ người khác
005|Khóa kỳ/adjustment/export|Period đã lock và bản khác unlocked|Correct/adjust/lock/unlock/export|Kỳ khóa chặn sửa; unlock có quyền/audit; export đúng scope
006|Punch/approve đồng thời|Cùng employee/QR hoặc cùng request|Hai thao tác song song|Không tính hai lần công/phép/OT; trạng thái cuối nhất quán
''',
57: '''
001|Tạo dự án và task|Workspace trả phí; owner; employee hợp lệ|Create project/columns/task với labels/ngày/custom fields|Task/cột/owner/assignees đúng; version và thông báo đúng người
002|Custom fields và ngày sai|Required/select/number/date không hợp lệ riêng|Create/update task|Validation chặn theo defs/DTO; không ghi field sai hoặc làm mất field khác
003|Project/task tenant khác|A/B project/task riêng; header A|Read/update/copy/archive/delete ID B|Không truy cập/sửa B; link/cache không chuyển sai workspace
004|Copy/archive/unarchive/delete|Task riêng cho mỗi action và version đúng|Copy rồi archive/unarchive/delete theo quyền|Bản sao có ID riêng; trạng thái/deletedAt đúng; không xóa lịch sử ngoài thiết kế
005|Phân trang và deep link|Hơn một page task, 2 workspace tên giống|Filter/task-pages; mở taskId qua workspaceId|Đủ kết quả được phép; link chọn đúng context và task
006|Cập nhật đồng thời|Hai bản task cùng version|Hai PATCH khác nội dung|Tối đa một ghi cho version cũ; conflict không đè dữ liệu mới
''',
58: '''
001|Checklist và log giờ độc lập|Task có checklist, assignee EDIT, chưa DONE|Tick; start/pause/stop; thêm manual hợp lệ|Tiến độ/checklist/time-log đúng; không cộng trùng khoảng thời gian
002|Quản trị checklist khác tick|VIEW/watcher/EDIT không chủ; owner riêng|Tick; thêm/xóa/giao checklist|Đúng capability từng action; EDIT không tự manageChecklist
003|Assignee/ngày và version|Due trước start; employee B; expectedVersion cũ|PATCH checklist từng biến thể|Reject không đổi task/version ngoài chính sách; không gửi notification sai
004|Comment và file riêng tư|Comment/file A; user B; EDIT không deleteFiles|Read/reply/edit/delete/download|ACL theo nội dung; chỉ quyền riêng mới xóa file; không sửa comment trái quyền
005|Đồng hồ đúp và file lỗi|Đã có timer; file quá lớn/MIME sai|Start hai lần; stop/retry; upload|Không double time; lỗi file không để orphan hoặc trừ storage sai
006|Chuyển checklist thành task|Owner; item có ngày/người nhận|Chuyển item qua UI; reload hai task|Dữ liệu liên quan theo contract; không nhân đôi/chuyển nhầm mục khi retry
''',
59: '''
001|Finance dashboard đúng nguồn|Payment completed dịch vụ và Expense biết trước; SalesPayment riêng|Đọc finance dashboard|Doanh thu/chi phí đúng nguồn FinanceService; không cộng POS tùy tiện
002|Sales báo cáo net/refund|Bộ SalesOrder/payment/return phân bổ chuẩn|Summary/export CSV|Net revenue/COGS/profit đúng công thức độc lập và kỳ lọc
003|Expense CRUD và quyền|Owner; actor thiếu finance.expense; expense B|Create/update/delete/đọc bằng từng actor|Chỉ đúng quyền/tenant đổi Expense; không xóa dữ liệu B
004|Biên thời gian/currency|Giao dịch trước/đúng/sau ngày; partial/refund|Lọc date/branch; export|Không lệch timezone hoặc double count; số tiền làm tròn đúng contract
005|Không tự hạch toán chưa triển khai|Payout paid và kỳ công chốt nhưng chưa tạo Expense|Đọc sổ chi/so dữ liệu nguồn|Không tuyên bố tự có khoản chi lương/affiliate; tránh expected tích hợp hư cấu
''',
60: '''
001|Tính kịch bản không cần doanh thu thật|Org dữ liệu trống; AOV/conversion/budget hợp lệ|Calculate rồi save/get|Kết quả theo công thức; lưu đúng input; không đòi đơn thực tế
002|Tỷ lệ và mẫu số biên|Conversion 0/âm/>100; AOV 0; số rất lớn|Calculate các biến thể|Reject hoặc xử lý đúng DTO; không NaN/Infinity/số lead âm
003|So nhiều kịch bản|Hai scenario input khác nhau cùng user|List/filter/detail/delete một scenario|Không ghi đè kịch bản khác; kết quả không cache nhầm input
004|Tenant và quyền xóa|Scenario B; actor A|GET/DELETE ID B|Không xem/xóa B; không lộ giả định kinh doanh
005|Làm tròn và đơn vị|Đầu vào cho kết quả lead phân số; VND|Calculate; đối chiếu expected độc lập|Quy tắc làm tròn/đơn vị rõ; UI không đổi tỷ lệ phần trăm thành số sai
''',
61: '''
001|Báo cáo dữ liệu thật/trống|Một org có nguồn KPI chuẩn; một org trống|Mở overview/reports/analytics|Counts đúng nguồn; empty state không giả dữ liệu demo thành thực tế
002|Scope và PII audit|Manager hạn scope; audit user/tenant khác|Read reports/audit/export|Không dữ liệu vượt phạm vi; filter không bỏ kiểm tra quyền
003|Đối chiếu nguồn KPI|Số sales/lead/LP độc lập biết trước|So widget với API nguồn đúng kỳ|Không cộng sai Finance/Sales hoặc trộn window/currency
004|AI report lỗi|Facts hợp lệ; provider JSON sai/timeout|Generate report nếu endpoint hỗ trợ|Không thay số liệu server bằng AI bịa; lỗi không đánh report ready giả
005|Phân trang và audit thay đổi|Nhiều audit với cùng timestamp; update đã commit|List/filter theo entity/date|Không mất/lẫn bản ghi theo contract; actor/time/entity truy vết
''',
62: '''
001|Super Admin quản trị tenant|FULL SUPER_ADMIN; tenant test riêng|Overview; khóa/mở org/user; đọc audit|Đúng đối tượng; phiên/quyền theo trạng thái; audit đầy đủ
002|Owner thường/WORK_ONLY giả admin|Role OWNER hoặc accountScope WORK_ONLY|Gọi mọi nhóm admin nhạy cảm|Không có quyền toàn sàn; không dựa nhãn role do client gửi
003|Gift/extend/upgrade idempotency|Subscription hiện hành; reason/reference riêng|Gift-time/extend/upgrade; replay theo contract|Ngày/gói đúng policy; không cấp trùng/commission ngoài cấu hình
004|Retry job và trạng thái|Job failed test; job đang chạy; job type sai|Retry từng trường hợp|Chỉ loại/trạng thái hỗ trợ; không thực thi job tùy ý; log actor
005|Billing/credit costs nhạy cảm|Pricing test DB độc quyền; admin/staff|Sửa cost/trial settings; tra user detail|Validation/quyền đúng; không lộ secrets/PII không cần thiết; không sửa catalog dùng chung
''',
63: '''
001|Đầy phiên và chọn thiết bị|User có đúng limit session theo policy; challenge mới|Login; chọn revokeSessionIds; complete-login|Đủ chỗ rồi mới cấp phiên; chỉ thu hồi thiết bị đã chọn của user
002|Challenge sai/hết hạn/replay|Challenge một lần cho cùng user|Complete từng token không hợp lệ|Không cấp session/thu hồi user khác; lỗi rõ
003|ID phiên người khác|Challenge A; revokeSessionId B|Complete-login|Không thu hồi B; không vượt session limit A
004|Hai thiết bị complete đồng thời|Một challenge hoặc hai challenge cùng user|Gửi hoàn tất song song|Không vượt limit; challenge được consume đúng một lần
005|Gói tài trợ và miễn giới hạn|Pro sponsor/không Pro/FULL SUPER_ADMIN riêng|List/login theo từng policy|Limit theo code và sponsor; không áp cùng số cứng cho mọi account
''',
64: '''
001|Mời và chấp nhận workspace|Owner task/project; người nhận verified; còn capacity|Mời VIEW/EDIT; accept trong context riêng|Membership/employee/grant đúng nguồn; không đổi org chính/vai trò CRM
002|Lời mời không hợp lệ|Expired/revoked/email khác/unverified riêng|Accept/decline/revoke|Không cấp quyền; lỗi đúng trạng thái; lời mời khác không đổi
003|Capacity và invitation race|Còn đúng một chỗ; hai người nhận khác nhau|Invite/accept/restore đồng thời|Reservation và member không vượt sức chứa; không giữ chỗ vĩnh viễn sai
004|Người mời mất quyền hoặc bỏ giao|Pending invite; chuyển chủ/bỏ assignment|Accept hoặc gửi mail job cũ|Tái kiểm tra quyền; không cấp grant từ người mời không còn quyền
005|Thu hồi/khôi phục thành viên|Member đã có ACL và notification|Revoke; đọc task; restore; đọc lại|Revoked không truy cập; restore không tự phục hồi toàn bộ ACL đã hạ
006|Header và workspace lạ|User FULL/WORK_ONLY; org chưa tham gia|Đổi x-work-workspace; gọi work và CRM|Work resolve đúng membership; CRM không đổi primary context; org lạ bị chặn
''',
65: '''
001|ACL và trách nhiệm đúng|Owner; EDIT/VIEW/watcher; reviewer hợp lệ|Cấp quyền; đổi primaryAssigneeId/reviewerUserId|Capability đúng action; primary là Employee ID, reviewer/owner là User ID
002|NONE thắng quyền kế thừa|Assignee/project EDIT nhưng MANUAL NONE|Read/edit/tick theo các actor|Không vượt deny; owner exception đúng code; không rò qua list/detail
003|EDIT không tự thành chủ|User EDIT không có deleteFiles; owner khác|Delete/archive/manageMembers/review/deleteFiles|Các quyền chủ/reviewer/file riêng được kiểm tra, không chỉ EDIT
004|Chuyển chủ và phiên bản|Task expectedVersion đúng/cũ; invite chủ cũ còn chờ|Transfer owner; retry version cũ|Chỉ bản mới hợp lệ; audit và revoke invitation đúng; owner không được null
005|Trách nhiệm sai workspace/tài khoản nghỉ|Employee B/user inactive/membership revoked|Update responsibility|Reject; không upsert assignee hoặc notification sai
006|Đổi primary reset tiếp nhận|Task ACCEPTED yêu cầu acceptance|Gán primary mới|PENDING; thông tin nhận cũ reset; primary mới có assignee và notification
''',
66: '''
001|My Work và link đúng workspace|Hai org cùng tên project; actor tham gia cả hai|Gộp my-work; mở từng task từ link|Workspace/project/task đúng; nhóm không bị cộng như tập duy nhất
002|Ranh giới ngày và trạng thái|Clock 23:59/00:00 Việt Nam; due hôm nay/ngày mai/quá hạn|Load buckets/calendar|today/upcoming/overdue theo WORK_TZ; DONE xử lý đúng bộ lọc
003|Hơn 500 task và inbox 100+|Dataset đủ nhiều có ACL khác nhau|Page/export; lấy cursor đến cuối|Totals không bị giới hạn page; không mất/lặp thông báo theo sort
004|Thu hồi ACL/gói sau notification|Notification cũ; member bị revoke hoặc org hết quyền work|Load inbox; mở task; markRead|Không leak nội dung cũ; không tạo quyền bằng notification
005|Unread và report/invitation|Có 2 notif chưa đọc và 1 invite; WORK_ONLY riêng|Read một notif; accept/decline invite|Count theo nguồn hợp lệ; markRead id người khác bị chặn
''',
67: '''
001|Nhận việc đến nghiệm thu|Task IN_PROGRESS có checklist done, acceptance ACCEPTED, dependencies DONE|Submit-review rồi approve trong cùng case|PENDING_REVIEW rồi DONE; progress100; completedAt/history/review đúng
002|Nhận/từ chối đúng primary|Task PENDING; primary và người khác|ACCEPT/DECLINE có/không reason bằng fixture riêng|Chỉ primary được phản hồi; decline thiếu lý do bị chặn
003|Block và phụ thuộc chặn transition|Task blocked hoặc dependency chưa DONE/deleted|Move vào IN_PROGRESS/REVIEW/DONE|Không vượt gate; không đổi column/completedAt hoặc phát approve giả
004|Chu trình và che phụ thuộc|A phụ thuộc B; B phụ thuộc C; C thử phụ thuộc A|Cập nhật dependencies; đọc bằng user thiếu quyền|Cấm cycle/self-link; snapshot ẩn id/title task không được xem
005|Checklist gate và kéo thả|Task yêu cầu checklist nhưng còn item chưa done|Submit/drag vào REVIEW/DONE|Cùng lifecycle gate áp dụng; không bypass qua move
006|Hai reviewer và trạng thái sai|Task PENDING_REVIEW version v; hai reviewer|Approve/request-fix đồng thời|Một transition hiệu lực; revision/history/notification không nhân đôi; conflict tải lại
007|Mở lại task và lưu trữ|DONE hoặc archived; actor edit nhưng không review|Reopen/block/configure theo actor|Quyền/state đúng; không sửa lifecycle task lưu trữ
''',
68: '''
001|Sinh task từ mẫu|Mẫu có ngày/checklist/ACL đang hiệu lực|Preview; instantiate ngày xác định|NEW; checklist reset; ngày dịch đúng; source/series key truy vết
002|Ngày tháng cuối và ngày làm việc|Anchor 31/01; Feb nhuận/không nhuận; weekend riêng|Preview DAILY/WEEKLY/MONTHLY theo timezone|Ngày đúng quy tắc clamp/businessDays/until; không duplicate date
003|Hai scheduler/replay occurrence|Cùng template/series/date|Instantiate scheduled đồng thời và retry|Một task/occurrence; created=false khi đã có; không notification trùng
004|Mất quyền hoặc archived template|Assignee/reviewer revoked; mẫu/dự án archived riêng|Tick scheduled/instantiate|Lọc người mất quyền; không sinh từ mẫu không hợp lệ
005|Tắt recurring khác nhân bản tay|Flag recurring false; actor có quyền dùng mẫu|Tick scheduler rồi instantiate thủ công|Nhánh scheduled bị chặn; thủ công theo quyền riêng, không suy cấm mọi copy
''',
69: '''
001|Rule khớp và actions giới hạn|Rule trigger/task filter khớp; cooldown0|Phát event; process outbox|SET_PRIORITY/NOTIFY_OWNER đúng; WorkAutomationRun/audit chỉ một hiệu ứng
002|Dry-run không mutation|Task/version/notifications chụp trước|Dry-run definition khớp/không khớp|matches/actions đúng; mutated=false; task/version/queue không bị đổi
003|Cooldown/depth/dedupe|Cùng eventKey; cooldown đang hiệu lực; depth khác0|Replay/process|Không vòng lặp/notify bão; skipped reason đúng
004|Rule sửa sau event và actor mất quyền|Event cũ; rule updatedAt mới; actor revoked|Process event|Không áp rule sai thời điểm hoặc quyền cũ
005|Chính sách admin/flag/action sai|WORK_MEMBER; automation false; action DELETE_TASK|Save/process từng biến thể|Không cấu hình trái quyền; flag chặn; action ngoài danh sách bị từ chối
006|Biên số rule/action|100 rule hoặc actions0/6; message quá dài|Save definition|Validation rõ; không bỏ qua max/cooldown; bản cũ giữ nguyên khi reject
''',
70: '''
001|AI assist dạng nháp|Actor EDIT được approve; ngân sách/credit đủ|Assist với requestId duy nhất và stub JSON chuẩn|Trả summary/checklist/risks; không tự sửa task/ACL; ghi request/cost
002|Budget/policy/flag không cho phép|Org/member limit cạn; user chưa approve; ai=false riêng|Assist|Không gọi provider/charge; reason đúng; không bỏ ACL nhờ có ngân sách
003|Request key lặp/đổi nội dung|Một request SUCCEEDED và request RUNNING riêng|Replay cùng/khác inputHash|Cached đúng nội dung; conflict cho key khác nội dung/đang chạy; không double charge
004|429 và concurrency|3 request RUNNING; 5 request trong phút|Gửi request vượt ngưỡng|429 theo contract; không tạo charge dư; window reset đúng clock
005|Provider lỗi/JSON sai/prompt injection|Stub timeout/sai JSON; description chứa lệnh đổi quyền|Assist từng trường hợp|Validate output; không chạy tool/link; ledger/status phản ánh charge thực
006|Thu hồi quyền giữa cuộc gọi|Actor hợp lệ trước call, ACL/policy đổi trước return|Hoàn tất response stub|Tái kiểm tra quyền; không lộ kết quả; cost không giả hoàn nếu đã commit
''',
71: '''
001|Plan draft sửa và confirm|Project có quyền tạo; AI policy đủ; draft 3 bước hợp lệ|Generate/edit/confirm; xử lý job|APPROVED/APPLIED đúng; 3 task liên kết phụ thuộc; hash bản duyệt đúng
002|Bước trùng/cycle/out-of-range|Plan0/21 bước; ID trùng; dependency vòng riêng|Edit/confirm|Reject; không enqueue hoặc tạo task từ nháp lỗi
003|Hết hạn/version/user khác|Draft expired/stale hoặc chủ B|Confirm/cancel|Không áp; conflict/permission theo contract; owner/version giữ nguyên
004|Confirm lặp và hai worker|Cùng plan approvedHash|Confirm/process đồng thời|Không duplicate task/edges; APPLIED trả kết quả hiện hữu
005|Lỗi sau một bước và retry|Job đã tạo task bước1, lỗi bước2|Retry với operationKey ổn định|Giữ task đã có; tạo đủ phần thiếu; không cam kết rollback nguyên plan
006|Cancel đua worker và mất quyền|Plan APPROVED; actor/project bị thu hồi/archived|Cancel/process|State guard/hủy đúng lúc; không ghi ngoài quyền; không giả xóa task đã tạo
''',
72: '''
001|Gợi ý theo kỹ năng và tải|2 ứng viên cùng quyền; một đúng skills/available/capacity|Get recommendations; assign ứng viên phù hợp|canFit và thứ tự đúng số liệu; primary/notification cập nhật đúng
002|Thiếu estimate/profile/tải ẩn|Task thiếu estimate; workload bị ACL che|Recommendations/auto-assignment|unknown/partial được báo; không tự coi tải thiếu bằng0 để giao
003|Ngoài giờ/nghỉ/vượt tải|Clock theo timezone; awayUntil; maxTasks/capacity sát ngưỡng|Scan từng fixture|Không auto giao người không fit; biên tải/giờ đúng
004|Policy tắt/actor không sở hữu|Policy disabled/flag false hoặc task có primary|Emit/process assignment|Không tự giao lại; chỉ scope actor được policy cho phép
005|Hai job và version cũ|Task v1; hai assign và workload đổi|Assign/process đồng thời|Không đè assignment mới; tái kiểm tra canFit/quyền; conflict rõ
''',
73: '''
001|Lead event tạo task mẫu|Rule LEAD_CREATED; mẫu và quyền CRM hợp lệ|Tạo audit event; scan/process|Một run/task đúng nguồn; status APPLIED; task link đúng lead
002|Dry-run và filter|Event status không khớp/khớp riêng|Preview bằng auditEventId|Không tạo task; matches/nguồn đúng; không tin event ID org khác
003|Ba trigger được hỗ trợ|LEAD_STATUS_CHANGED và SALES_PAYMENT_RECORDED; trigger lạ|Save/scan rule|Hai nguồn hợp lệ xử lý theo contract; trigger ngoài danh sách reject
004|Nguồn thay đổi trước handler|Lead bị xóa; order CANCELLED/RETURNED; rule bị tắt|Process event đã queue|Không tạo task từ nguồn mất hiệu lực; run trạng thái/reason rõ
005|Replay và mất quyền nguồn|Run đã APPLIED; gói/ACL nguồn bị thu hồi|Process lại; xem taskSources|Không sinh trùng; task nhìn thấy không tự cho đọc PII nguồn
''',
74: '''
001|Facts và AI report theo scope|Task known counts; có >12 ví dụ; actor scope A|Facts/generate/get|Counts đầy đủ độc lập; examples<=12; narrative không thay phép đếm; deep link đúng
002|DAY/WEEK và timezone|completedAt hai bên biên ngày/tuần/DST|Tạo facts theo từng timezone|Kỳ và completedInPeriod đúng; không lấy page limit làm tổng
003|Scope thay đổi sau snapshot|Report READY; ACL bị thu hồi/thay phạm vi|Get report|RESTRICTED hoặc nhánh chặn đúng; không lộ dữ liệu snapshot cũ
004|Lịch gửi từng người và quiet hours|2 recipient scope khác nhau; giờ yên qua đêm|Scan/process schedule|Report riêng theo từng người; defer đúng; in-app notification không giả gửi email
005|Request lặp và lỗi AI|Same requestId cùng/khác kỳ; provider lỗi|Generate/retry|Không double charge; conflict khi key khác kỳ; FAILED rõ; counts vẫn kiểm chứng được
006|Phạm vi rỗng và schedule limits|Không task; lịch >10/người nhận>20 hoặc inactive|Generate/schedule|Report rỗng0 credit không call AI; cấu hình vượt/không đủ quyền bị chặn
''',
75: '''
001|Outbox claim và hoàn tất|Một event PENDING trong DB test riêng; handler stub idempotent|Hai worker claim/process|Một lease hợp lệ xử lý; DONE và side effect đúng; không ack bằng lock token cũ
002|Crash/lease/backoff tối đa|Event PROCESSING hết lock; attempts tại4/5|Virtual tick/retry handler|Thu hồi lease đúng; backoff hữu hạn; FAILED/CANCELLED theo loại lỗi
003|Công tắc có version/lý do|Owner; settings version đúng/cũ; reason ngắn|PATCH flags rồi process job|Validation/version đúng; flag chỉ kiểm soát các điểm được code dùng
004|Retry job trái trạng thái/tenant|FAILED/CANCELLED/PROCESSING/B job riêng|POST retry bằng owner/staff|Chỉ trạng thái/quyền cho phép; reset attempts đúng; audit lý do
005|Phục hồi chủ mất khả dụng|Task/project chủ inactive; chủ mới có quyền; version đúng|Recover owner|Chuyển đúng; revoke pending invite; audit; dữ liệu khác không đổi
006|Không chiếm nội dung còn chủ|Owner còn active hoặc newOwner thiếu quyền|Recover/version stale/export|Chặn chiếm; conflict; export chỉ scope và không lộ payload secret
007|Scheduler bucket và restart|Clock xác định; API scheduler riêng; queue đã persist|Tick trước/sau bucket; restart|Outbox30s/scan bucket đúng code; không mất job; không kích hoạt cron ngoài phân hệ
''',
76: '''
001|Marketing nhập tay và report|LeadSource/AdAccount/AdCampaign/stat A|Create/update số liệu ngày; reports|Nguồn/số liệu đúng tenant; không giả đã sync provider
002|Campaign legacy có tiến trình|Campaign DRAFT; 3 contact cùng org|Send; chạy processCampaignSend|RUNNING rồi COMPLETED/sentCount3 theo mô phỏng; không xác nhận delivery thật
003|Campaign state không cho gửi|Campaign RUNNING/COMPLETED riêng|Send lại|Reject hoặc nhánh idempotency đúng; không enqueue gửi mới trái state
004|Contact/số liệu chéo org|A tạo campaign với contact B hoặc stat account B|Create/send/update|Ownership chặn; không ghi số liệu/tin vào B
005|ScheduledAt không là bằng chứng gửi|Campaign có scheduledAt nhưng chưa enqueue hợp lệ|Advance clock; xem trạng thái/provider log|Không kết luận đã gửi thật từ trường thời gian/sentCount giả lập
''',
77: '''
001|Trang public và liên kết chính sách|Không đăng nhập; web test origin|Mở home/privacy/terms/Facebook hướng dẫn|Trang tải được; link đích đúng; không có dữ liệu riêng tư tenant
002|Meta callback ký đúng|Signed request bằng app secret test; FB data test|Deauthorize/data-deletion|Xử lý dữ liệu tích hợp theo handler; trả confirmation code/status URL hợp lệ
003|Chữ ký sai/thiếu/replay|Payload giả và request lặp ở fixture riêng|Callback từng trường hợp|Giả mạo không xóa dữ liệu; replay đúng idempotency; không leak secret
004|Status code không có/khác user|Confirmation code unknown và completed|Mở page/API status|Chỉ trạng thái công khai được phép; không lộ token/PII hoặc thông tin SaaS account
005|Phạm vi xóa dữ liệu Meta|User có FB integration và dữ liệu SaaS khác|Data-deletion; so snapshot|Xóa/ẩn danh đúng dữ liệu tích hợp theo service; không tự đồng nhất với xóa cả tenant
''',
}
