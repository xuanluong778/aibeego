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


def add(flow, sources, rows, layer='INTEGRATION', priority='P1', review_date=REVIEW_DATE):
    for line in rows.strip().splitlines():
        local_id, techniques, title, given, action, expected = line.split('|')
        CASES.append(dict(flow=flow, localId=local_id, title=title, given=given,
                          action=action, expected=expected, layer=layer, priority=priority,
                          designTechniques=techniques.split(','), sourceRefs=sources.split(),
                          reviewDate=review_date))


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

# --- Bổ sung 16/12/2026: Toàn bộ cụm tính năng cập nhật mới (Prompt 6–13, Admin Gifts, Đa nền tảng & Đa ngành) ---
REVIEW_DATE_1216 = '16/12/2026'

add(7, 'packages/shared/src/workspace-readiness.ts apps/api/src/organizations/workspace-readiness.service.ts apps/api/src/marketing-autopilot/marketing-autopilot-autofill.service.ts', '''
101|DT,RECON|Sẵn sàng vận hành tách ba trạng thái và không bịa autofill|Tenant mới, tenant có kênh placeholder và tenant có EmailSegment; thiếu dữ liệu ngân sách thực|Đọc GET readiness và gọi autofill/email segment thật|Phân biệt tài khoản/sẵn sàng/đã thực thi; không tự bật chiến dịch, tự cấp OPTED_IN hoặc điền giả 10000000đ khi thiếu dữ liệu; cô lập giữa doanh nghiệp mới và doanh nghiệp cũ
''', priority='P0', review_date=REVIEW_DATE_1216)

add(25, 'packages/shared/src/vertical-template-pack.ts apps/api/src/organizations/vertical-template-pack.service.ts', '''
101|ST,SEC|Gói chuyên ngành spa-appointment-v1 ở trạng thái nháp và kiểm soát quyền|Tenant mới, tenant đang chạy và tenant quá tải/kênh hết hạn; actor có/không settings.manage; org B|Cài spa-appointment-v1, chạy lại cùng request và truy xuất AuditLog|Tạo đủ 6 chặng ở DRAFT/isActive=false; chặn actor thiếu quyền và cross-tenant; idempotent không nhân đôi; tách mô phỏng khỏi kết quả kinh doanh thật
''', priority='P0', review_date=REVIEW_DATE_1216)

add(28, 'packages/shared/src/customer-classification.ts packages/shared/src/customer-classification-signals.ts apps/api/src/customers/customer-classification.service.ts', '''
102|DT,RECON|Phân loại khách hàng đa tín hiệu có bằng chứng và tách hợp nhất an toàn|Khách có Order/SalesOrder, lịch hẹn, hội thoại đa kênh và log merge cũ|Chấm classification, override, unmerge và kiểm tra lịch sử merge|Bắt buộc kèm bằng chứng thật, không bịa trạng thái khi thiếu dữ liệu; giữ nguyên tách biệt quyền OPTED_IN khi hợp nhất/tách bản ghi
''', priority='P0', review_date=REVIEW_DATE_1216)

add(30, 'packages/shared/src/quote-followup-workflow.ts packages/shared/src/transaction-stop-followup.ts apps/api/src/automation/quote-followup.service.ts', '''
101|DT,CONC|Dừng nhắc hỏi giá đúng cơ hội/sản phẩm và kiểm tra trước gửi|Khách hỏi hai dịch vụ độc lập, một dịch vụ vừa mua (gồm COD thu/chưa thu), cùng task thủ công|Xử lý sự kiện giao dịch, phát lại trùng event và duyệt gửi nháp|Chỉ dừng nháp/job/task khớp cơ hội/sản phẩm đã mua sau báo giá; giữ cơ hội khác và task thủ công; loại PLATFORM_BILLING & COD chưa thu; kiểm tra lại trước outbound
''', priority='P0', review_date=REVIEW_DATE_1216)

add(33, 'packages/shared/src/transaction-events.ts apps/api/src/finance/transaction-events.service.ts', '''
101|EP,RECON|Chuẩn hóa sự kiện giao dịch tách khách hàng và billing nền tảng|Đơn Order nhiều lần thu-hoàn, SalesOrder COD chưa thu/đã thu, PaymentOrder/CreditTransaction Aibeego|Chuẩn hóa sự kiện và truy vấn danh sách mặc định theo org|Bảo toàn nguyên sổ tiền khi nhiều thanh toán/hoàn; loại hoàn toàn billing Aibeego khỏi giao dịch khách; cross-tenant 404; persist snapshot idempotent
''', priority='P0', review_date=REVIEW_DATE_1216)

add(38, 'packages/shared/src/content-context.ts packages/shared/src/content-demand.ts apps/api/src/content-marketing/content-context.service.ts apps/api/src/content-marketing/content-demand.service.ts', '''
102|SEC,RECON|Gắn ngữ cảnh chiến dịch tương thích cũ và gợi ý nội dung ẩn PII từ hội thoại|Tài nguyên cũ không link, chiến dịch đã khóa approvalVersion, hội thoại chứa SĐT/địa chỉ ở org A/B|Liên kết 5 loại tài nguyên và trích gợi ý nhu cầu thật|Giữ tương thích tài nguyên cũ và khóa bản đã duyệt; che PII, cô lập org và báo thiếu nguồn khi hội thoại không đủ bằng chứng
103|ST,RECON|Nối xuất bản đo lường giữ nguyên nội dung và đa ngành không thiên vị|Bài duyệt trên Facebook/Video/Email, template trung tính nhiều ngành nghề, giao dịch phát sinh sau đăng|Xuất bản qua link tracking và đối chiếu hậu kiểm theo campaign/post|Giữ nguyên bản duyệt qua tracking; đối chiếu hội thoại/lead/đơn không khẳng định quan hệ nhân quả; không gán cứng câu chữ một ngành sang ngành khác
''', priority='P1', review_date=REVIEW_DATE_1216)

add(42, 'packages/shared/src/marketing-autopilot-approval.ts apps/api/src/marketing-autopilot/orchestrator/approval-package-readiness.util.ts apps/api/src/marketing-autopilot/orchestrator/approval-snapshot-state.util.ts', '''
101|ST,CONC|Gói duyệt Autopilot khóa phiên bản phạm vi và chặn thực thi sau thu hồi|Gói chờ duyệt đủ/thiếu tồn kho-lịch trống; hai actor duyệt đồng thời hoặc thu hồi trước chạy|Preview gói, duyệt theo version/scope, sửa rồi chạy lại bản duyệt cũ|Khóa snapshot version/scope; duyệt trùng hoặc thu hồi phải từ chối nhất quán; thiếu tồn/lịch báo rõ lý do trước khi tạo job thực thi
102|DT,FI|Thực thi Autopilot nối AutoPost thật và phân biệt bốn trạng thái kết quả|Mission đã duyệt có bước phụ thuộc, cờ production guard, provider thành công/lỗi/timeout từng phần|Chạy mission orchestrator và đọc trạng thái cuối cùng|Nối AutoPostService thật không giả thành công; dừng bước chưa chạy khi lỗi phụ thuộc; phân biệt COMPLETED, BLOCKED, UNKNOWN và PARTIAL_FAILURE
''', priority='P0', review_date=REVIEW_DATE_1216)

add(43, 'packages/shared/src/source-attribution.ts apps/api/src/attribution/source-attribution.service.ts', '''
101|DT,RECON|Nối nguồn có căn cứ chống tính trùng đa kênh và phân bổ chi phí chung công khai|Khách chạm Ads (fbclid), Content (trackingCode) và Email tuần tự; một đơn không nguồn; Expense chung không gắn campaign|Lưu rule, link nguồn hợp lệ/lỗi chéo tenant/billing nền tảng, tính tổng theo rule LAST và FIRST|Mỗi đơn chỉ ghi nhận 100% vào một kênh chính (tổng khớp tuyệt đối); giữ riêng bucket UNKNOWN; phân bổ chi phí chung công khai theo công thức khớp từng đồng
102|SEC,RECON|Attribution Dashboard chống nhân quả giả và bao gồm nguồn không xác định|Tập dữ liệu hỗn hợp có LeadAttribution, SalesPayment, Payment hoàn tiền và đơn thiếu nguồn|Gọi getDashboard có và không có bộ lọc nguồn|Luôn gắn causalClaimBlocked=true và cảnh báo phi nhân quả; hiển thị dòng UNKNOWN khi chưa lọc; không dùng kết quả so sánh trước-sau làm quan hệ nhân quả
''', priority='P0', review_date=REVIEW_DATE_1216)

add(45, 'packages/shared/src/post-purchase-care.ts apps/api/src/automation/post-purchase-care.service.ts', '''
102|ST,SEC|Chăm sóc sau mua bốn giai đoạn an toàn theo consent, hoàn trả và khiếu nại|Đơn mua nhiều sản phẩm, khách OPTED_IN/UNKNOWN, bản mẫu chứa tự giảm giá/upsell, hoàn một phần và tin khiếu nại|Tạo nháp 4 chặng, xử lý hoàn trả/khiếu nại và thử approve gửi pre-outbound|Chặn 403 mọi cấu hình tự tạo ưu đãi/hoàn tiền/upsell/bật tự động hoặc mẫu chưa duyệt; chặn REPURCHASE_TIMING khi thiếu OPTED_IN; hủy ngay khi hoàn/khiếu nại trước gửi
''', priority='P0', review_date=REVIEW_DATE_1216)

add(59, 'packages/shared/src/reporting-kpi-contract.ts apps/api/src/finance/reporting-contract.service.ts apps/api/src/finance/finance.service.ts', '''
101|DT,RECON|Contract báo cáo tách Dòng tiền, Doanh thu và Giá trị đơn và cấm phân trang|Đơn thu một phần, Payment đổi trạng thái REFUNDED, đơn COD chưa thu tiền, query chứa take/pageSize|Đọc contract và gọi evaluateCanonicalSnapshot với dữ liệu ranh giới 23:30 UTC+7|Tách bạch Cash Flow, Recognized Revenue và Order Value; không trừ hai lần Payment REFUNDED; từ chối 400 nếu dùng take/pageSize cho tổng chỉ số
102|BVA,RECON|Kiểm chứng Sales Reports và Finance bằng fixture tính trước không cắt lô tồn 50|Fixture có 55 lô hết hạn, đơn hoàn một phần, chi phí Ads trùng AdDailyStat và đơn ngoài ranh giới múi giờ|Chạy summary và getDashboard với expected tính tay trước khi thực thi|kpis.expiredBatches trả đúng 55 dù danh sách preview giữ 50; chi phí Ads không cộng trùng; tất cả tổng đối soát khớp bảng expected độc lập
''', priority='P0', review_date=REVIEW_DATE_1216)

add(61, 'packages/shared/src/sales-report-time.ts apps/api/src/marketing/marketing.service.ts apps/api/src/leads/funnel-analytics.service.ts apps/api/src/leads/leads.service.ts', '''
101|RECON,DT|Đồng nhất kỳ đo múi giờ tổ chức và đếm lịch hẹn gốc trên Marketing và Funnel|Tổ chức TZ Asia/Ho_Chi_Minh; trùng sự kiện APPOINTMENT_BOOKED; lịch đổi rescheduledFromId và NO_SHOW|Chạy getCampaignReports, getAnalytics và getFunnelStats cùng khoảng custom|Quy đổi ranh giới UTC theo salesReportTimezone thay vì setHours local; dedupe sự kiện trùng và loại lịch cha đã dời nhưng giữ NO_SHOW trong mẫu số
''', priority='P1', review_date=REVIEW_DATE_1216)

add(62, 'packages/shared/src/admin-gifts.ts packages/database/src/gift-credit.ts packages/database/src/gift-entitlements.ts apps/api/src/platform-admin/admin-gifts.service.ts apps/api/src/platform-admin/admin-gifts.controller.ts', '''
101|DT,CONC|Quà tặng Admin năm loại preview/confirm idempotent và giới hạn tháng|Super Admin, staff không quyền và org nhận quà PRO/VIP/QUOTA/EXTEND_DAYS ở mốc sát hạn mức tháng|Preview, confirm hai lần cùng idempotencyKey và vượt cap tháng|Chỉ Super Admin được cấp; không hạ gói trả phí đang dùng; idempotent theo key và chặn vượt cap tháng; UI popup đóng đúng nút X
102|ST,RECON|Cộng và thu hồi AI_CREDIT quà tặng không đụng credit khách đã mua|Ví có cả credit mua trước đó và phần AI_CREDIT quà tặng theo tháng/chu kỳ|Cấp credit quà, cho qua biên hết hạn kỳ rồi revoke qua API|Hết hạn hoặc thu hồi chỉ trừ phần credit quà còn lại theo ledger; phần purchasedCredit giữ nguyên vẹn; audit lưu đầy đủ lý do rollback
''', priority='P0', review_date=REVIEW_DATE_1216)

add(79, 'apps/api/src/seo-settings/seo-settings.service.ts apps/api/src/seo-settings/wp-plugin-status.ts apps/api/src/seo-settings/wordpress-plugin.controller.ts', '''
101|EP,SEC|Cấu hình Haravan API theo trường hợp lệ và thu hồi kết nối plugin WordPress|Cửa hàng Haravan có/thiếu shopDomain-accessToken-blogId; site WordPress đang paired và request disconnect/revoke|Lưu site Haravan nhiều biến thể và thu hồi/ngắt kết nối plugin WP|Validate đủ trường bắt buộc của Haravan khi dùng API; không hiển thị ô nhập thừa lệch hàng; thu hồi/disconnect WP hủy hiệu lực ký/tương tác ngay
''', priority='P1', review_date=REVIEW_DATE_1216)

# --- Bổ sung 17/12/2026: Tối ưu Test Design cụm Landing Page (FLOW-023, 024, 026, 027) ---
REVIEW_DATE_1217 = '17/12/2026'

add(23, 'apps/api/src/landing-pages/landing-pages.service.ts apps/api/src/landing-pages/landing-page-ai.service.ts packages/shared/src/landing-page-template-content.ts', '''
109|EP,SEC,CONC|AI Template Content theo slot, bảo vệ giá và Countdown, không tự ghi nháp|Trang từ mẫu hợp lệ, bộ ảnh thư viện org và ảnh của org khác; box Pricing có pricingTargetId và block Countdown; khóa idempotencyKey|Gọi validate-images (30/31 ảnh, ảnh chéo org) và ai-template-content ở hai requestHash giống/khác nhau|Tối đa 30 ảnh và chỉ nhận ảnh thuộc org; khóa giá/Countdown trong protectedSlotIds; rate limit 8/min user và 24/min org; không tự ghi đè draftSpec
110|SEC,FI|Đọc URL công khai và nhập ảnh nguồn trong Template Content AI|Trang từ mẫu hợp lệ; URL public hợp lệ, URL private/localhost (SSRF); ảnh trong và ngoài source.images|Gọi read-url, dùng sourceId cho import-url-image của cùng user và của user/page khác hoặc sau TTL|Chặn SSRF ở cả read-url và import-url-image; sourceId khóa theo org/user/page và hết hạn sau 15 phút (URL_SOURCE_EXPIRED); từ chối ảnh ngoài nguồn đã đọc; limit 10/min
''', priority='P0', review_date=REVIEW_DATE_1217)

add(23, 'apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx', '''
111|UI,DT|Hộp thoại Tạo nội dung AI cho mẫu: xem trước diff, xung đột slot và áp dụng chọn lọc|Builder mở trang từ mẫu; response generateTemplateContent với slot ready/missing và trường hợp currentSpec bị sửa trong lúc AI chạy|Đổi viewport desktop/tablet/mobile, đổi brief sau khi đã sinh, bỏ chọn một số slot rồi áp dụng|Đổi brief đánh dấu cần tạo lại; slot bị sửa trên canvas hiện cảnh báo conflict không ghi đè thầm lặng; chỉ các slot được chọn được cập nhật vào bản nháp
''', layer='E2E', priority='P1', review_date=REVIEW_DATE_1217)

add(24, 'apps/api/src/landing-pages/landing-pages.service.ts apps/web/src/components/landing-pages/landing-page-draft-recovery.ts', '''
102|ST,CONC,RECON|Khôi phục bản nháp cục bộ tạo snapshot bảo vệ và không chạm bản công khai|Trang PUBLISHED có publishedSpec S, storedRevision R+2 và bản nháp máy baseRevision R; biến thể base khớp R+2|Gọi POST recover-draft cho từng biến thể trong namespace riêng rồi đọc versions và GET public|Khi base lệch tạo LandingPageVersion before-local-recovery và nâng revision max+1; khi base khớp đi nhánh autosave không tạo guard version; publishedSpec giữ nguyên S
103|DT,SEC|Cấu hình Chatbot LP trong builder: ràng buộc org/bot/tri thức và gate trial|Org A có bot ACTIVE đủ nguồn tri thức và bot chưa ACTIVE/thiếu tri thức; bot thuộc org B; cờ LP_CHATBOT_TRIAL_ENFORCE bật/tắt|Gửi autosave và publish với chatbot.enabled=true cho từng cấu hình; sau đó clone trang/template|Chặn bot khác org, bot chưa ACTIVE, bot thiếu tri thức và org ngoài allowlist trial (LP_CHATBOT_TRIAL_ORG_DENIED); clone template tự gỡ botId cũ (stripLandingPageChatbotOrgBindings)
''', priority='P0', review_date=REVIEW_DATE_1217)

add(26, 'apps/api/src/landing-pages/landing-page-platform-domain.ts', '''
102|BVA,DT,CONC|Subdomain nền tảng: chuẩn hóa, tên dành riêng, tranh chấp đồng thời và tháo binding|Flag LANDING_PAGE_PLATFORM_SUBDOMAINS_ENABLED=true; label 2/3/63/64 ký tự, xn-- punycode, tên hệ thống app/api; hai trang cùng org hoặc khác org|Kiểm tra subdomain-availability và gửi publish đồng thời với publicationTarget=subdomain rồi publish lại bằng path|Từ chối <3/>63 ký tự và xn--; SYSTEM_LABELS trả SUBDOMAIN_RESERVED; hai request trùng subdomain chỉ một thắng (SUBDOMAIN_TAKEN); chọn path tháo binding cũ
''', priority='P0', review_date=REVIEW_DATE_1217)

add(26, 'apps/web/src/app/api/landing-pages/revalidate/route.ts apps/api/src/landing-pages/landing-page-public-cache.service.ts packages/shared/src/landing-page-public-cache.ts', '''
103|SEC,FI|Xác thực làm mới cache ISR và cacheRetryToken theo tổ chức sau xóa trang|Route revalidate có secret cấu hình và biến thể thiếu secret; trang PUBLISHED của org A bị xóa trả cacheRetryToken|Gọi /api/landing-pages/revalidate không/sai/đúng Bearer và body sai UUID/slug; dùng token A bằng actor org A và org B|Revalidate trả 503 khi thiếu cấu hình, 401 khi sai token, 400 khi scope sai, 200 kèm tags tính từ server; retry-public-cache chặn token của org A khi org B gọi (403)
''', priority='P0', review_date=REVIEW_DATE_1217)

add(26, 'apps/api/src/landing-pages/landing-page-domain-manager.ts', '''
104|ST,SEC|Vòng đời tên miền riêng: pending claim, TXT có/không ngoặc kép, HTTPS probe và tháo domain|LP A/B; DNS stub trả TXT có ngoặc kép kiểu FastPanel/BIND, IP private và HTTPS probe header x-lp-page-id; cooldown 5 giây|Lưu domain, thử verify liên tiếp <5s, verify khi TXT/CNAME/HTTPS đủ điều kiện rồi gọi DELETE domain|Pending không chiếm custom_domain; verified của trang khác bị chặn 409; TXT có ngoặc kép khớp chuẩn hóa; IP private bị loại; DELETE domain xóa sạch binding và trạng thái
''', priority='P1', review_date=REVIEW_DATE_1217)

add(27, 'apps/api/src/landing-pages/landing-pages.service.ts apps/web/src/app/p/[slug]/page.tsx', '''
101|SEC,DT|Trùng slug đa tổ chức phải từ chối mơ hồ thay vì trả nhầm tenant và đối chiếu cacheScope|Hai org A/B cùng có trang PUBLISHED trùng slug S (legacy/seed); không dùng host custom domain|Gọi GET public/:slug và public/:slug/cache-scope có và không có ?organizationId|Khi trùng slug mà thiếu scope org/domain thì trả 404 (không tự chọn bản mới nhất); có đúng organizationId trả đúng trang và cacheScope khớp tổ chức
''', priority='P0', review_date=REVIEW_DATE_1217)

add(27, 'apps/api/src/landing-pages/landing-page-chatbot.service.ts apps/api/src/landing-pages/landing-page-chatbot-cors.ts', '''
102|ST,SEC,CONC|Chatbot LP công khai: preview, CORS strict, limit_exceeded, takeover và dedup handoff 10 phút|LP có chatbot ACTIVE và customDomain verified; biến thể previewToken, conversation humanTakeover=true, org hết hạn mức AI và origin HTTP/HTTPS lạ|Gọi OPTIONS/GET/POST chatbot config/message/lead từ origin hợp lệ và giả mạo; gửi 2 lead trùng trong 10 phút|CORS chỉ cấp cho HTTPS origin khớp domain đã verify và header Content-Type; preview không ghi lead/usage; takeover trả tin chờ nhân viên; limit_exceeded bật handoff; gửi lặp 10 phút trả deduped=true
''', priority='P0', review_date=REVIEW_DATE_1217)

add(27, 'apps/api/src/landing-pages/landing-pages.service.ts packages/shared/src/landing-page-webhook.ts apps/web/src/components/landing-pages/lp-tracking.ts', '''
103|DT,SEC|Form lead công khai: định tuyến CRM, webhook SSRF/HMAC, automation trigger và tracking XSS|LP live có LeadForm cấu hình pipeline/stage/autoAssign/webhookUrl public và private (SSRF), webhookSecret; trackingConfig có dấu nháy đơn|Submit form lần đầu và lần lặp (>12s) qua public/:slug/lead; kiểm tra trackingConfig lưu và render công khai|Gán đúng pipeline/stage/tags; chặn webhook URL nội mạng (unsafe_url), gửi X-LP-Webhook-Secret cho URL an toàn; LANDING_PAGE_LEAD_CREATED chỉ bắn khi !isUpdate; ghi nhận vi phạm an toàn nếu tracking ID thoát chuỗi script
''', priority='P0', review_date=REVIEW_DATE_1217)
