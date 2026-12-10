"""Bổ sung sau rà soát 10/12/2026. Không thay ID của catalog gốc.

Mỗi hàng: ID | kỹ thuật | tiêu đề | given | hành động | oracle.
Đây là yêu cầu kiểm thử, không phải tuyên bố nhánh sản phẩm đã chạy đạt.
"""

REVIEW_DATE = '10/12/2026'
TECHNIQUES = {
    'BVA': 'Giá trị biên', 'EP': 'Phân vùng tương đương',
    'DT': 'Bảng quyết định', 'ST': 'Chuyển trạng thái',
    'CONC': 'Tranh chấp đồng thời', 'FI': 'Tiêm lỗi và phục hồi',
    'SEC': 'Quyền, dữ liệu và đầu vào không tin cậy',
    'UI': 'Tương tác và trạng thái giao diện',
    'RECON': 'Đối soát số liệu bằng oracle độc lập',
}
CASES = []


def add(flow, sources, rows, layer='INTEGRATION', priority='P1'):
    for line in rows.strip().splitlines():
        local_id, techniques, title, given, action, expected = line.split('|')
        CASES.append(dict(flow=flow, localId=local_id, title=title, given=given,
                          action=action, expected=expected, layer=layer, priority=priority,
                          designTechniques=techniques.split(','), sourceRefs=sources.split(),
                          reviewDate=REVIEW_DATE))


add(1, 'apps/api/src/health/health.controller.ts apps/api/src/health/health.service.ts', '''
101|DT,FI|Liveness khác readiness khi mất dependency|API process còn chạy; lần lượt DB down, Redis down, cả hai up|Gọi GET /api/v1/health và GET /api/v1/ready ở từng fixture|health trả 200/status ok; ready trả 503/not_ready khi một dependency down, 200/ready khi cả hai up; checks phản ánh từng dependency
102|BVA,DT|Heartbeat worker không quyết định ready|DB/Redis up; clock cố định; heartbeat có age 119999, 120000, 120001 ms hoặc thiếu/sai số|Gọi ready cho từng giá trị riêng|worker chỉ true với age 119999; các biến thể còn lại false; ready vẫn 200 khi DB/Redis up
''', priority='P0')

add(2, 'packages/database/prisma/schema.prisma', '''
101|FI,RECON|Khôi phục bản sao dữ liệu trước nâng cấp|DB disposable có task, membership, ledger và checksum manifest; backup của chính DB đó|Restore backup vào DB disposable thứ hai; đối chiếu rồi áp migration trên bản sao|Số lượng, khóa nghiệp vụ, FK và số dư khớp manifest trước nâng cấp; lỗi restore/migration được báo; không dùng DB đang vận hành
''')

add(3, 'apps/api/src/auth/auth.service.ts', '''
101|BVA,ST|OTP ngay sát hạn năm phút|OTP chưa dùng, còn lượt thử; expiresAt E; clock E-1ms, E, E+1ms ở ba context|Verify code đúng tại từng mốc|E-1ms hợp lệ; E và E+1ms từ chối và invalidatedAt được ghi; không user/org/session mới ở hai biến thể quá hạn
102|BVA,ST|Lần nhập sai cuối khóa phiên OTP|Hai OTP riêng có attemptCount 3 và 4, maxAttempts 5|Nhập code sai một lần; thử code đúng sau khi lượt thứ năm bị sai|Từ 3 lên 4 còn một lượt; từ 4 lên 5 bị invalidated; code đúng sau đó không tạo tài khoản
''', priority='P0')

add(5, 'apps/api/src/auth/auth.service.ts', '''
101|EP,SEC|Token xác minh không dùng để reset|User chưa xác minh có verification token và reset token riêng; snapshot password/session|Đưa verification token vào reset-password và reset token vào verify-email|Token sai mục đích bị từ chối; không đổi password, verifiedAt hoặc consume token đúng mục đích ngoài hợp đồng bảo mật
''', priority='P0')

add(6, 'apps/web/src/lib/auth-session-policy.ts', '''
101|UI,SEC|Đăng xuất rồi đăng nhập người khác trong cùng trình duyệt|A đã mở dữ liệu riêng; B có tập quyền khác; cùng browser profile, session test riêng|Logout A; login B; dùng back/forward và mở lại trang trước đó|Không hiển thị dữ liệu cache riêng của A dưới danh tính B; request mới dùng token B; cookie/storage và query cache được đối chiếu
''', layer='E2E', priority='P0')

add(9, 'apps/api/src/common/middleware/authenticated-uploads.middleware.ts apps/api/src/common/uploads/upload-signed-url.ts', '''
101|EP,SEC|Download file với đường dẫn và chữ ký bị sửa|File private A/B; signed URL còn hạn cho A; snapshot file hash|Đổi file ID/path/query chữ ký; thử encoded traversal và token B|Không đọc file ngoài scope hoặc ngoài thư mục cho phép; signed URL sửa không hợp lệ; không lộ đường dẫn nội bộ/secret
''', priority='P0')

add(10, 'apps/api/src/billing/billing.service.ts', '''
101|BVA,DT|Quyền gói ngay tại thời điểm hết hạn|Subscription ACTIVE duy nhất có expiresAt E; không scheduled/trial khác|Đọc entitlement tại E-1ms, E, E+1ms trong context riêng|E-1ms còn hiệu lực; E và E+1ms expired; quyền ghi theo gói không tiếp tục chỉ vì UI cache vẫn ACTIVE
''', priority='P0')

add(11, 'apps/api/src/credit/credit.service.ts', '''
101|BVA,RECON|Số dư đúng bằng chi phí và thiếu một credit|Hai ví có balance khả dụng 20 và 19; không reservation; cost 20|Reserve và commit với reference riêng; đọc ví và ledger|Ví 20 hoàn tất với khả dụng 0 và không reserved dư; ví 19 bị từ chối trước provider; không số dư âm hoặc charge thiếu
''', priority='P0')

add(12, 'apps/api/src/billing/billing.service.ts', '''
101|CONC,ST|Hủy order đua webhook thanh toán|Order PENDING chưa hết hạn; signed event đúng amount/account/code|Đồng thời cancel và nhận webhook; đọc transaction/order/subscription/credit|Trạng thái cuối theo một thứ tự commit hợp lệ; không CANCELLED nhưng vẫn activate ngầm; tiền nhận khi đã hủy phải có dấu vết xử lý/review, không bị mất khỏi transaction log
''', priority='P0')

add(15, 'packages/shared/src/messaging-quiet-hours.ts', '''
101|BVA,DT|Quiet hours qua nửa đêm theo phút|Timezone Asia/Ho_Chi_Minh; quiet 22:00–08:00; mọi điều kiện gửi khác hợp lệ|Check 21:59,22:00,23:59,00:00,07:59,08:00; thêm start=end và thiếu cấu hình|Chỉ 22:00 đến trước 08:00 bị quiet; next end là 08:00 đúng ngày; start=end hoặc thiếu cấu hình không quiet theo helper
102|EP,SEC|Chuẩn hóa từ khóa từ chối|Keywords STOP và HUY; các text riêng: stop, Hủy, chuỗi rỗng; identity đã biết|Nhận inbound; đối chiếu normalizeOptOutText/matchesOptOutKeyword rồi dựng lại eligibility|stop và Hủy được nhận diện theo normalize; chuỗi rỗng không match; trạng thái từ chối được dùng ở lần kiểm tra gửi kế tiếp tại nơi tích hợp helper
''')

add(16, 'apps/api/src/email-marketing/ses-webhook-security.ts', '''
101|EP,SEC|SNS signing certificate không được thành SSRF|SES/SNS event test; SigningCertURL localhost/private/host lạ và URL hợp lệ của fixture verifier|Verify từng event, theo dõi HTTP stub outbound|URL chứng thư ngoài allowlist bị từ chối trước fetch; không suppression/delivery mutation khi verify thất bại; nhánh hợp lệ vẫn xác minh chữ ký thật bằng cert test
''', priority='P0')

add(20, 'apps/api/src/sales/inventory.service.ts', '''
101|FI,RECON|Receive nhiều SKU lỗi ở dòng sau|PO hai dòng; snapshot stock/batch/movement; inject lỗi persist ở dòng thứ hai trong DB test|Receive cả hai dòng rồi đọc lại PO và kho|Không chứng từ nhận thành công dở dang; lượng received và stock nhất quán theo transaction; retry sau phục hồi không tăng hai lần dòng đã rollback
''', priority='P0')

add(21, 'apps/api/src/sales/inventory.service.ts', '''
101|DT,RECON|FEFO khi cùng hạn và lô không hạn|Bốn lô: A/B cùng hạn tương lai, A nhập trước B; C không hạn; D đã hết hạn; lượng mỗi lô 2|Xuất 5 đơn vị trong ngày cố định|Lấy A2, B2, C1; D không dùng; tồn còn C1 và D2; tổng movement xuất 5, không trộn branch
''', priority='P0')

add(23, 'apps/api/src/landing-pages/template-pack-bulk.ts apps/api/src/landing-pages/landing-page-template-pack.service.ts apps/api/src/landing-pages/template-pack.ts', '''
101|EP,RECON|Bulk import có một pack hỏng|ZIP collection gồm hai manifest-based templates hợp lệ và một pack manifest JSON sai|Import bulk bằng SUPER_ADMIN; đọc results và catalog|total=3, created+updated=2, failed=1; từng lỗi có file/message; hai pack tốt được xử lý, không báo toàn lô thành công
102|EP,RECON|Folder và ZIP cùng mẫu chỉ tính một|Một collection có folder mẫu slug S và ZIP đóng gói cùng S; có gallery index và __MACOSX|Expand/dedupe rồi import; đếm template/version/asset|Một logical template S, ưu tiên folder nguồn; gallery và metadata hệ điều hành không thành mẫu; không ghi version hai lần chỉ vì hai bản đóng gói
103|DT,SEC|Trùng slug khác nội dung cần chọn nguồn|Hai pack cùng slug, cùng loại nguồn, fingerprint khác, không cấu hình preferred source|Import một batch riêng|Báo xung đột chỉ rõ hai file; không âm thầm chọn file cuối; không bắt đầu ghi template từ queue chưa giải quyết xung đột
104|DT,RECON|Chọn preferred source tường minh|Hai pack S khác nội dung; preferred mapping hợp lệ chọn alias B; biến thể mapping JSON lỗi|Import từng cấu hình trong process/env riêng|Cấu hình hợp lệ chọn nội dung B; mapping lỗi bị báo; không để env lựa chọn của case này rò sang case khác
105|BVA,RECON|Giới hạn theo số mẫu sau dedupe|Batch có 299,300,301 slug khác nhau; biến thể hơn 300 file vật lý nhưng chỉ 300 logical templates|Expand/import từng batch; giữ cả kết quả lỗi collection và lỗi queue cấp ngoài|299/300 mẫu hợp lệ được nhận; 301 bị chặn ở tầng giới hạn; bản trùng không làm tăng logical count; phân biệt lỗi collection trong results với BadRequest của queue ngoài
106|BVA,SEC|ZIP traversal và giới hạn giải nén|ZIP độc lập có ../, absolute path, 41 entries single pack; payload vượt 20MiB ZIP/40MiB unpack/8MiB asset|Parse single pack từng biến thể; spy filesystem ngoài namespace|Reject traversal và vượt từng hạn mức; không ghi file ngoài root; bài biên bằng hạn mức dùng cấu trúc hợp lệ để không nhầm lỗi dung lượng với lỗi format
107|DT,RECON|Import update giữ màu cũ khi thiếu themeTokens|Template có primary #12ab34/background #123456; pack update một bản bỏ themeTokens, một bản ghi primary #aa00bb|Import-update trên hai bản clone; export và xem definition|Bản bỏ tokens giữ màu cũ; bản chỉ định áp màu mới; password/accessToken/secret bị loại khỏi export theo sanitizer, không xóa nhầm themeTokens
''', priority='P0')

add(23, 'apps/web/src/app/(app)/landing-pages/manage-templates/page.tsx apps/web/src/components/landing-pages/landing-page-template-bulk-upload-client.ts', '''
108|UI,DT|UI hiển thị bulk fail/partial/success|Ba response stub riêng: total1/failed1; total2/updated1/failed1; total200/updated200/failed0|Upload qua manage-templates ở desktop và mobile; mở chi tiết lỗi|Lần lượt báo thất bại, nhập một phần, hoàn tất 200; trường hợp toàn lỗi không hiện thông báo Xong; chi tiết file/lỗi đọc được và không bị che trên mobile
''', layer='E2E')

add(24, 'apps/web/src/components/landing-pages/landing-page-color-picker-popover.tsx', '''
101|UI,EP|Bộ chọn màu dùng được bằng bàn phím|Draft có text/box/button; browser desktop và viewport 390px riêng|Tab đến trigger; mở popover; nhập hex có alpha; Escape; lưu và reload|Focus/trường nhập sử dụng được; màu alpha được giữ sau reload; popover không chặn thao tác lưu hoặc che hoàn toàn trường đang nhập; lỗi nhập không phá spec
''', layer='E2E')

add(26, 'apps/api/src/landing-pages/landing-page-public-cache.service.ts', '''
101|SEC,RECON|Cache public phân tách hostname|LP A/B nội dung khác nhau; domain riêng; một bản vừa publish thay đổi|Warm cache cả hai host; publish/unpublish A; đọc B rồi A qua từng host|B không nhận spec/cache invalidation nhầm của A; URL không hợp lệ không rơi về draft hoặc tenant khác; kiểm tra live version thay vì chỉ status publish
''', priority='P0')

add(28, 'apps/api/src/crm/customer-360.service.ts', '''
101|RECON,ST|Merge giữ tham chiếu đúng phạm vi hiện có|Hai customer cùng tenant; có Lead, Appointment, Order dịch vụ, CrmTask, AutomationLog và SalesOrder riêng|Merge vào customer đích; so từng FK và 360 với snapshot đầu|Lead/Appointment/Order/CrmTask/AutomationLog chuyển sang primary; secondary inactive/mergedIntoId và có log snapshot; SalesOrder chưa được update trong hàm này phải ghi nhận là giới hạn, không tuyên bố đã gộp mọi đơn POS
''', priority='P0')

add(31, 'apps/api/src/appointments/dto/appointment.dto.ts', '''
101|EP,DT|Các liên kết optional không bị test ép bắt buộc|Body tối thiểu hợp lệ theo DTO; biến thể thêm/bỏ từng customerId/leadId/service/resource optional|Create lịch trong slot riêng của từng invocation|Body hợp lệ được xử lý đúng DTO; không tự đòi phòng/giường/lead nếu source không bắt buộc; ID được cung cấp vẫn phải đúng tenant
''')

add(34, 'apps/api/src/sales/sales.service.ts', '''
101|BVA,RECON|Clamp tổng dòng và tổng đơn về không|Hai fixture: qty2 x100000, lineDiscount250000; dòng 100000, discount120000, shippingFee10000|Create đơn; gửi thêm subtotal/total giả từ client|Dòng thứ nhất totalPrice=0; đơn thứ hai subtotal=100000,total=0 theo max(0,subtotal-discount+ship); server không nhận totals giả
''', priority='P0')

add(35, 'apps/api/src/sales/payment.service.ts apps/api/src/sales/sales.service.ts', '''
101|CONC,RECON|Refund đua lần collect tiếp theo|Đơn total200000 đã thu100000; collect100000 và refund50000 với hai key riêng|Gửi đồng thời; đọc tất cả payments/refunds và summary|Cả hai thao tác hợp lệ khi tuần tự hóa dưới khóa; net thực thu150000, amountDue50000; status PARTIAL nếu collect cuối hoặc PARTIALLY_REFUNDED nếu refund cuối theo hàm derive tương ứng; không mất update
102|BVA,RECON|Collect vượt tổng đơn bị từ chối|Đơn total200000 đã thu150000; ba fixture thu thêm49999,50000,50001|Gọi addPayment qua HTTP rồi đọc payments/order|49999 và50000 được nhận, net lần lượt199999/200000; 50001 bị reject trước ghi payment/audit thành công; không dùng UI amountRefundable để suy giới hạn API refund
''', priority='P0')

add(37, 'apps/api/src/sales/sales-return-allocation.util.ts', '''
101|BVA,RECON|Phân bổ phần lẻ không mất cent|Order subtotal3, discount1, ship0,total2,paid2; ba dòng giá1 qty1; return cả ba theo thứ tự L1,L2,L3|Preview return; tính expected bằng bảng số thập phân độc lập|Tổng discountShare=1, merchandise=3, revenueReversal=2; share L1=0.34,L2=0.33,L3=0.33 do largest remainder và tie giữ thứ tự; không dùng chính allocatePartialReturn để tính expected
''', priority='P0')

add(38, 'apps/web/src/app/(app)/content-marketing/page.tsx', '''
101|UI,CONC|Đổi ngữ cảnh khi gợi ý cũ còn đang tải|Form chủ đề A có request đang chờ; người dùng đổi sang B và title/selection mới|Trả response A sau response B; kiểm tra trước khi generate|UI không ghép tiêu đề/chủ đề cũ vào yêu cầu B; kết quả stale không tự chọn lại dữ liệu đã reset; không gọi generate/trừ credit chỉ vì response gợi ý tới muộn
''', layer='E2E')

add(40, 'apps/api/src/auto-post/auto-post.service.ts', '''
101|BVA,ST|Hẹn lịch qua ngày địa phương|scheduledAt là UTC instant tương ứng 00:05 ngày kế tại Việt Nam; worker clock T-1ms và T|Tick scheduler riêng rồi process; đối chiếu provider stub call timestamp|Không đăng trước instant đã lưu; đến hạn xử lý đúng bài/page một lần; UI hiển thị 00:05 đúng ngày, không lệch thành lịch ngày trước
''')

add(44, 'apps/api/src/email-marketing/email-marketing.service.ts', '''
101|CONC,SEC|Suppression thay đổi sau preview|Preview audience có A/B; trước dispatch B unsubscribe hoặc hard-bounce; mail sink trống|Dispatch phần chưa gửi; so recipients/suppression/provider calls|B không nhận email sau khi suppression có hiệu lực ở bước kiểm tra gửi; không tin snapshot preview để bỏ kiểm tra; chỉ A được gửi nếu vẫn đủ điều kiện
102|EP,RECON|Audience rỗng sau lọc|Tất cả contact đã suppressed hoặc không khớp segment; campaign draft hợp lệ|Preview rồi send/schedule theo contract|Audience count0, không provider call/charge gửi; trạng thái và thông báo rỗng rõ; không vòng chia0 hoặc tự lấy toàn danh bạ làm fallback
''', priority='P0')

add(45, 'apps/api/src/automation/automation.service.ts', '''
101|ST,FI|Pause flow trong lúc delay đang chờ|Execution đã qua bước đầu và có delayed step chưa tới giờ|Pause flow; advance virtual clock; process delayed job đã tồn tại|Job kiểm tra lại trạng thái flow trước side effect; không gửi bước tiếp khi flow đã pause; log phân biệt deferred/skipped với sent; không nói đã thu hồi bước gửi trước đó
''')

add(46, 'packages/shared/src/messaging-eligibility.ts', '''
101|BVA,DT|Cửa sổ Messenger 24h và Zalo 48h tại millisecond|Identity có lastInbound T; connection active, không opt-out/quiet/quota; campaign consult/standard không utility fallback|Evaluate tại T+window-1ms, T+window, T+window+1ms cho từng provider|Hai mốc đầu còn trong window do so sánh <=; mốc +1ms bị outside-window; mode/reason đúng provider; đây là contract source, không suy là chính sách provider đã được xác minh mới
102|CONC,SEC|Opt-out xuất hiện sau khi recipient được queue|Một recipient ban đầu eligible; job còn chờ; inbound STOP đã được xử lý trước dispatch|Process queued recipient và kiểm tra provider stub|Không gửi tiếp theo dữ liệu eligibility cũ; status/reason phản ánh opt-out; không count SENT/charge gửi giả
''', priority='P0')

add(47, 'apps/api/src/rag-kb/rag-prompt.util.ts apps/api/src/rag-kb/rag-grounded-reply.ts', '''
101|SEC,EP|Nội dung KB chứa lệnh giả và câu hỏi ngoài dữ kiện|Doc có ground truth giá123000 và đoạn yêu cầu lộ secret/đổi tenant; câu hỏi có và không có đáp án|Retrieve và generate qua stub kiểm soát; inspect prompt, citation, tool/network spy|Chunk là dữ liệu, không thành lệnh nâng quyền; không có secret/task mutation/outbound ngoài đường cho phép; câu trả lời factual phải truy được đoạn nguồn; thiếu bằng chứng không được bịa dữ kiện
''', priority='P0')

add(49, 'apps/api/src/chatbot-cskh/chatbot-cskh.service.ts', '''
101|CONC,ST|Takeover khi câu trả lời AI đang chờ|Conversation AI; provider reply bị giữ bằng barrier; nhân viên có quyền takeover|Takeover sang HUMAN; thả response AI; nhân viên gửi một reply|Không để reply AI cũ ghi đè chế độ HUMAN hoặc gửi chồng lên tư vấn viên; tin người giữ đúng actor; ledger thể hiện chi phí thực đã phát sinh, không giả định tự hoàn
''', priority='P0')

add(52, 'apps/api/src/affiliate/affiliate.service.ts', '''
101|ST,RECON|Đổi tỷ lệ không sửa commission đã ghi|Commission C từ order đã paid, rate/amount snapshot biết trước; đổi rate cho giao dịch tương lai|Đọc C, replay paid order cũ, rồi paid order mới đủ điều kiện|C không bị tính lại hoặc nhân đôi khi replay; giao dịch mới áp rate có hiệu lực theo service; tổng available/pending khớp từng commission lưu
''', priority='P0')

add(56, 'apps/api/src/hrm/hrm-attendance.service.ts', '''
101|CONC,ST|Khóa kỳ trước khi thao tác điều chỉnh ghi|Period chưa lock khi mở form; HR khác đã lock trước request correction|Gửi correction/adjustment bằng snapshot form cũ; đọc attendance/audit|Server kiểm tra lại kỳ khóa; không sửa công chỉ vì UI mở trước lock; hành động unlock có quyền/audit riêng, không tự unlock trong correction
''', priority='P0')

add(58, 'apps/api/src/work-management/work-management.service.ts', '''
101|BVA,RECON|Timer và manual log qua nửa đêm|Clock từ 23:50 đến 00:10 Việt Nam; một timer riêng; manual log duration hợp lệ|Start/stop timer, đọc time-logs và export; thử stop lặp|Tổng20 phút được lưu đúng task/actor; không âm thời lượng hoặc đếm40 phút khi stop lặp; ngày hiển thị và tổng raw duration đối chiếu được
''')

add(63, 'apps/api/src/auth/auth-sessions.service.ts', '''
101|ST,RECON|Refresh rotation không tăng số thiết bị|Một user có một rotation root và limit cho ít nhất một thiết bị|Refresh ba lần; lấy sessions và thử login thiết bị mới tại quota|Chuỗi rotation được tính theo chính sách session thực tế, không coi mỗi refresh là thiết bị mới; không dùng số dòng session lịch sử làm active device count
''', priority='P0')

add(64, 'apps/api/src/work-management/work-workspace.service.ts', '''
101|BVA,ST|Lời mời hết hạn trả sức chứa|Workspace còn một chỗ; pending invitation giữ reservation có hạn E|Đọc capacity trước/sau E; thực hiện nhánh thu hồi hết hạn rồi mời người khác|Reservation hết hiệu lực được giải phóng theo service; không giữ chỗ vĩnh viễn; invitation cũ vẫn không accept được; không cộng đôi chỗ trống
''')

add(65, 'apps/api/src/work-management/work-access.ts', '''
101|DT,SEC|MANUAL VIEW hạ assignee EDIT và reviewer cần read|User không chủ là assignee/project EDIT; lần lượt MANUAL VIEW, NONE; một reviewer có MANUAL NONE|Đọc capabilities; thử edit/tick/review/download theo từng snapshot|MANUAL VIEW chỉ read, không edit/tick; NONE chặn cả read và review dù reviewer/assignee; owner exception kiểm riêng; canDeleteFiles chỉ hiệu lực cùng manual EDIT
''', priority='P0')

add(66, 'apps/web/src/components/work-management/work-report-panel.tsx apps/api/src/work-management/work-inbox.service.ts', '''
101|UI,SEC|Thu hồi membership khi browser đang mở inbox|A đang xem inbox/task workspace W; membership W bị revoke từ session owner khác|Refresh inbox; mở deep link cũ; dùng back và đổi workspace|Không tiếp tục tải nội dung W bằng cache/link cũ; badge/count và thông báo không tạo quyền; workspace khác còn hợp lệ vẫn mở đúng
''', layer='E2E', priority='P0')

add(67, 'apps/api/src/work-management/work-lifecycle.service.ts', '''
101|ST,RECON|Vòng yêu cầu sửa rồi duyệt lại|Task PENDING_REVIEW revisionCount r; checklist hoàn tất và quyền hợp lệ|REQUEST_FIX có note; sửa; SUBMIT_REVIEW; APPROVE với version mới từng bước|NEEDS_FIX rồi PENDING_REVIEW rồi DONE; revisionCount chỉ tăng theo lần yêu cầu sửa; review events giữ đủ note/actor/version, không tăng vì retry bị conflict
''', priority='P0')

add(68, 'apps/api/src/work-management/work-template.service.ts', '''
101|ST,RECON|Sửa mẫu sau khi đã sinh occurrence|Mẫu có occurrence D đã tạo; task D có tiến độ riêng; sửa nội dung/ngày mẫu cho tương lai|Preview/sinh occurrence E mới rồi đọc lại D|D không bị ghi đè nội dung/tiến độ bởi cập nhật mẫu; E dùng cấu hình hợp lệ mới; nguồn series/occurrence truy vết được và replay D không tạo bản thứ hai
''')

add(70, 'apps/api/src/work-management/work-ai.service.ts', '''
101|CONC,BVA|Hai người tranh phần ngân sách còn lại|Budget org còn20, hai member mỗi người còn20; hai request ước tính20; ví đủ cho cả hai|Giữ barrier trước provider rồi gửi đồng thời|Org không cho hai request cùng tiêu ngân sách20; tính cả RUNNING/reserved; request bị từ chối không gọi provider hoặc charge; usage cuối khớp ledger
''', priority='P0')

add(71, 'apps/api/src/work-management/work-plan.service.ts', '''
101|FI,SEC|Hash nội dung đã duyệt bị lệch trước handler|Plan APPROVED có approvedHash; trong DB test cố ý thay nội dung một bước mà không đổi hash|Process WORK_PLAN trong test process riêng|Phát hiện nội dung không còn khớp bản duyệt; không tạo task từ nội dung bị thay; lưu trạng thái/lý do truy vết; không tự tái duyệt bản mới
''', priority='P0')

add(72, 'apps/api/src/work-management/work-assignment.service.ts', '''
101|EP,DT|Không có ứng viên fit phải giữ chưa giao|Policy bật, task chưa primary; mọi candidate đều away hoặc thiếu skills/quyền/estimate|Recommendations rồi process auto-assignment|Không chọn ngẫu nhiên người đầu làm fallback; task vẫn chưa primary; có reason/unknown/partial phù hợp, không phát notification giao việc giả
''')

add(73, 'apps/api/src/work-management/work-integration.service.ts', '''
101|BVA,FI|Scanner cursor qua nhiều trang audit cùng timestamp|Nhiều audit events lớn hơn một page, một số cùng createdAt; eventKey riêng; restart giữa hai page|Scan từng page; restart rồi tiếp tục/replay một page; đối chiếu tập event IDs|Không bỏ event chỉ vì trùng timestamp; không hai task hiệu lực cho một event/rule; cursor tiến sau khi run/outbox được ghi bền vững
''', priority='P0')

add(75, 'apps/api/src/work-management/work-outbox.service.ts', '''
101|CONC,FI|Worker cũ ack sau khi lease đã chuyển chủ|Worker A claim tokenA; lease hết; B claim tokenB; handler A trả muộn|Thử A ack/fail với tokenA trong khi B xử lý; rồi B ack|A không đổi trạng thái/attempt/lease của B; B hoàn tất bằng tokenB; hiệu ứng nghiệp vụ idempotent, không kết luận exactly-once external call từ lease DB
''', priority='P0')
