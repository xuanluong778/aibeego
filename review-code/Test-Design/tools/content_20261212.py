"""Content SEO / Ads Studio design extension, 12/12/2026.

Only designs. Does not execute products or import historical PASS results.
Existing 618 IDs remain stable; new flows 078..086 own new case IDs.
"""
REVIEW_DATE = '12/12/2026'
FLOW_DEPENDENCIES = {78:[4],79:[4],80:[78],81:[80],82:[78,79],83:[79],84:[4],85:[4],86:[85]}
FLOW_CASES = {
78: '''
001|Khóa API riêng theo user và che secret|User A/B, key test OpenAI của A, provider stub|Tạo key A; bootstrap A/B; gọi lấy key B bằng A|Chỉ A thấy metadata/keyMasked; không response plaintext; không đọc/ghi key B
002|Ưu tiên và fallback provider|Hai key stub cùng provider, priority 1/2; key1 lỗi 429, key2 thành công|Sinh gợi ý bằng auto, ghi call log và số lần dùng key|Thử đúng thứ tự và kết quả đến từ key2; lỗi được phân biệt; không gọi provider thật
003|Giới hạn ngày và khóa disabled|Key disabled, key đạt dailyLimit và key còn lượt ở ba fixture|Yêu cầu sinh nội dung, inject clock cùng ngày/sang ngày mới|Không chọn key disabled/quá limit theo resolver; đếm key/ngày đúng; không đồng nhất số lần dùng key với credit ví
004|Sửa cấu hình và đọc lại|Preference mặc định auto, email off, JSON system riêng|Lưu provider/email/system rồi bootstrap mới|Đúng giá trị lưu được hỗ trợ; không tự gửi email/xác thực Search Console; không đổi user B
005|Provider lỗi hoặc rỗng|Chỉ key lỗi timeout/empty response, project A đã có HTML|Gọi sinh nội dung riêng cho từng biến thể|Trả lỗi hoặc job error đúng contract; không ghi nhận bài ready từ response rỗng hoặc làm mất bản đã lưu ngoài yêu cầu
''',
79: '''
001|Lưu website đa nền tảng không giả kết nối|A/B, URL public fixture; 7 platform ngoài WP|Tạo từng platform không credential; kiểm tra lại và đọc danh sách|Lưu URL, status warning, mô tả chưa đăng tự động; không yêu cầu/lưu token hoặc hiện Verified WP
002|Popup chỉ đóng X và không tạo trùng|Browser mới, form Thêm website|Nhập form; click nền, Escape, lưu rồi lưu tiếp; cuối cùng X|Chỉ X đóng; dữ liệu giữ khi click ngoài/Escape/lỗi; lần lưu tiếp PATCH cùng ID; trở lại focus nút thêm
003|WP REST và HMAC đúng phạm vi|WP sink riêng có credential test và plugin ghép nối, A/B có site khác nhau|Verify hai nhánh; publish draft rồi cập nhật remote ID đó|Đúng WP account/site, draft chưa live; cập nhật đúng bài, ID/URL/status phản ánh remote; không lộ secret
004|WP lỗi và retry cần đối soát|Sink nhận bài nhưng phản hồi timeout, hoặc lỗi auth ở fixture riêng|Đăng rồi đối soát remote; thử lại theo nhánh REST/HMAC cụ thể|Không báo publish thành công khi remote chưa được xác nhận; ghi bằng chứng duplicate/idempotency từng nhánh, không giả định exactly-once
005|URL và ownership không hợp lệ|Site thuộc B; localhost/metadata/URL có credential và scheme ftp ở fixture riêng|A sửa/xóa/verify site B; tạo site bằng URL lỗi|Từ chối owner sai; URL bị chặn theo production safe-fetch; không thay site/credential/schedule của B
''',
80: '''
001|Viết bài đơn có project và job|A có provider stub trả HTML/SEO cố định, keyword bình giữ nhiệt|Generate; poll job đến terminal; đọc project|Trả projectId/jobId; queued/running tới completed; HTML và metadata đúng fixture, project ready và owner A
002|Bản nháp và mở lại đúng chủ|Project A/B, URL p trỏ A, localStorage bản nháp A|F5; sửa/lưu A; đổi tài khoản B và mở ID A|A khôi phục đúng bản theo quy tắc hydrate; B không lấy project/job A; bản nháp local không vượt quyền server
003|Hủy job không làm hỏng bài khác|A có job đang chạy và project ready không thuộc job; B có job khác|A cancel đúng job; thử cancel job B; đợi provider fixture đang chạy|Job đúng chuyển cancelled theo contract; bài ready/bài B giữ nguyên; không tự coi là hoàn phí hoặc hủy provider từ xa
004|Provider lỗi và process restart|Job DB running có provider chờ trong sandbox|Tiêm lỗi provider; lần khác restart API process của sandbox khi job đang chạy|Lỗi provider dẫn tới failed/error; nhánh restart hiện không tự resume runner: job DB chưa được completed và không có lần gọi provider mới cho job cũ; ghi rõ giới hạn phục hồi
005|Gợi ý, outline và kiểm tra trùng có phạm vi|Kho A có keyword đã dùng, B có keyword riêng, URL outline sink|Gợi ý trường, duplicate-check và outline-reference|Kết quả chỉ trong nguồn được phép; URL unsafe bị chặn; không tuyên bố đã so đạo văn toàn Internet
''',
81: '''
001|Chấm điểm SEO bằng oracle độc lập|Fixture HTML 1000 từ, keyword/title/meta/slug đã xác định|Chấm API và local scorer; so từng rule/stat với bảng expected|Rule/stat/score đúng phiên bản scorer; sai lệch client/server được báo, không chỉnh HTML để ép điểm PASS
002|AI autofix giữ dữ kiện và cần xem lại|Bài có giá 299000, brand QA và lỗi heading; provider trả đề xuất|Autofix, xem nội dung trước/sau, chấm lại và lưu nếu người dùng chọn|Không tự publish; không coi điểm tăng là đảm bảo rank; đề xuất làm sai dữ kiện phải phát hiện khi review/test
003|Chèn internal link có chọn lọc|Kho/link sink có URL A/B, nội dung đã có một anchor|Suggest rồi chỉ chọn 1 URL/anchor hợp lệ để apply|Chỉ link đã chọn xuất hiện đúng vị trí, không phá HTML/nhân đôi ngoài contract; URL B không bị lộ
004|Ảnh lỗi và quyền sử dụng chưa xác nhận|Nguồn ảnh fixture có ảnh hợp lệ, URL hỏng và nội dung không phải ảnh|Tìm/chèn/chọn ảnh đại diện, thử đăng với requireImage bật/tắt|Phản hồi từng biến thể rõ; metadata/alt theo lựa chọn; không suy ra quyền bản quyền hoặc bypass kiểm tra media
005|Không ghi đè HTML khi autofix lỗi|Project A có nội dung đã lưu và bản nháp cục bộ khác; provider timeout|Gọi autofix và hủy/đóng đề xuất|Bản đã lưu giữ nguyên; lỗi có thông báo; không đánh dấu đã áp dụng hoặc xuất bản
''',
82: '''
001|Import từ khóa nhiều định dạng và giới hạn|CSV/XLSX fixture 3 dòng với 1 dòng sai; file đúng 10MB và lớn hơn 1 byte|Import mode được parser hỗ trợ, đọc kết quả từng dòng|Header/dòng hợp lệ đúng mapping; dòng sai có báo cáo; file vượt 10MB bị từ chối, không mất board đã có
002|Bulk viết một bài lỗi không che bài thành công|3 project A, provider lần lượt success/error/success; B có project riêng|Bulk write A rồi poll job tới terminal|Counter total/succeeded/failed khớp 3/2/1 và trạng thái từng bài theo contract; B giữ nguyên
003|Chọn ID khác chủ và hủy job|A/B mỗi bên có project đang viết và ready|A bulk write/delete/cancel theo tập trộn A/B ở các fixture riêng|Không đọc/ghi project B; hủy không reset nhầm project ready; input bị từ chối không tạo job ngoài phạm vi
004|Lịch đăng và hủy theo clock|2 bài ready, WP sink, clock 2026-12-12T10:00:00+07:00, lịch T+60s|Lưu lịch; kiểm tra trước hạn; hủy một lịch; quét tại/sau hạn|Không đăng trước hạn; chỉ lịch còn scheduled được chạy; lịch hủy không gửi provider và bài về ready theo contract
005|Hai scheduler và timeout sau remote write|2 API instance sandbox cùng lịch, WP sink đếm remote writes|Cho hai scanner chạy đồng thời; tiêm timeout sau sink nhận bài|Đối chiếu remote count và trạng thái DB; duplicate/thiếu atomic claim phải FAILED, không thay số lần expected để đạt PASS
''',
83: '''
001|Fetch bài và snapshot gốc|WP sink có bài ID101, HTML checksum H1; A sở hữu site|Scan/fetch URL rồi đọc snapshot|Gắn đúng site/postId; originalHtml giữ H1, seoBefore đúng fixture; không tự cập nhật remote
002|Biên tập và AI không ghi đè bản gốc|Snapshot H1 của A, updatedHtml H2 và provider cho H3|Patch snapshot; AI dùng currentHtml; đọc lại|Original vẫn H1; updatedHtml/seoAfter phản ánh bản đã sửa; history chỉ A
003|Publish draft và update bài cũ|Snapshot A có site/postId101, remote đã có 101|Chọn draft rồi publish theo từng fixture|Cập nhật đúng 101, không tạo bài mới ngoài contract; mode/status khớp remote; chỉ ghi thành công khi remote xác nhận
004|Restore và thiếu linkage|Snapshot A/B, một snapshot thiếu site/postId, một snapshot có H1/H3|Restore hợp lệ, thử restore snapshot B và thiếu remote ID|Chỉ bản A đủ linkage được phục hồi HTML H1 trên đúng ID; hai trường hợp lỗi không ghi remote; kiểm tra rõ status publish và metadata thực tế
005|Bản gốc snapshot và giới hạn history|Snapshot original H1; remote đã đổi H2; A có 51 snapshot với timestamp cố định|Đọc snapshot/history; chưa gọi publish/restore|Snapshot vẫn giữ HTML H1, không tự thay bằng H2; history đúng 50 bản mới nhất theo user, không lộ B; đọc không gây remote write
''',
84: '''
001|Knowledge context đúng phạm vi|SEO KB A/B và RAG org A/B chứa chuỗi ground truth riêng|Options/preview theo từng mode và ID trộn quyền|Không đưa marker B vào context A; nguồn/đoạn trích đúng; fallback/không có nguồn có nhãn rõ
002|Topical map lưu dưới knowledge document|A có KB, map gồm pillar và 2 cluster; B có map riêng|Generate stub, lưu, mở lại, gắn project rồi xóa map A|JSON sourceType topical_map đúng, linkage/status đúng dự án A; không có bảng map giả hoặc thay dữ liệu B
003|Skill mặc định và none|2 skill A, 1 preset, 1 skill B; default A1|Chọn A2, none, default ở từng lần viết riêng|Resolved prompt đúng lựa chọn; none không chèn skill mặc định; B không được truy cập hoặc clone trái phép
004|Import/export Markdown và slug trùng|File skill hợp lệ/sai frontmatter, hai skill cùng tên trong A|Import, clone và export lại|Slug được xử lý theo contract, prompt giữ đúng nội dung; file lỗi có thông báo; không thực thi lệnh trong tài liệu
005|AI skill draft và preset không tự áp dụng|A chưa có skill mới, AI fixture trả draft; preset đã cài một lần|Generate draft; hủy; cài lại preset theo contract|Không tự đổi default/skill đã dùng khi chưa lưu; xử lý cài lặp đúng; không công bố AI draft là policy hệ thống
''',
85: '''
001|Text bằng chứng theo chế độ|Copy Bạn đang bị nám da, mô tả sản phẩm hợp lệ và hai mode meta_ads/facebook_post|Check cả hai mode trên fixture policy cố định|Findings/rule/evidence đúng đoạn và mode; không kết luận luôn cấm một từ thiếu ngữ cảnh; no_findings không được gọi Meta-approved
002|Ảnh và video giữ coverage cùng timestamp|PNG/JPEG thật, video 2s có chữ rủi ro ở frame thứ hai và audio rủi ro|Upload; poll; check; đối chiếu vùng OCR/mốc video/transcript|Phát hiện fixture risk có bằng chứng đúng; sampling được ghi rõ; không gọi mọi frame đã quét
003|Consent STT và credit|Video có âm thanh, pricing fixture100 credit/phút, hai bản consent false/true|Analyze hai fixture độc lập và đối chiếu provider/ledger|Không STT và không tính credit audio khi false; true tính duration qua pricing/reservation đúng, không dùng phí cố định bịa
004|Giới hạn, lỗi provider và cleanup|6 assets hợp lệ và file thứ7; video181s/ảnh quá10MB/file sai header, provider timeout|Gửi từng biến thể; poll; ghi thư mục/key trước/sau cleanup|Chặn vượt giới hạn theo contract; lỗi media/provider giữ incomplete/failed và không xanh giả; temp file dọn trong finally
005|Owner, TTL và snapshot input|A/B khác org và C cùng org A; check A, clock E-1ms/E/E+1ms|Đọc asset/check bằng B/C; đổi copy/asset; hết TTL|Chặn khác user/tenant; không dùng check đã hết hạn hoặc stale như check hiện tại; không lộ private media
''',
86: '''
001|Sửa selected đúng span và giữ dữ kiện|Copy có 2 lỗi, giá299000 và brand QA; chọn finding1|Optimize selected, so diff rồi hủy/áp dụng ở fixture riêng|Chỉ span finding1 đổi trong selected repair; giá/brand giữ; hủy giữ bản gốc, áp dụng yêu cầu check lại
002|3 biến thể, 5 mở đầu và 3 CTA có nhãn nguồn|Input đầy đủ fact; AI configured/unavailable ở hai fixture|Optimize/creative theo mục tiêu messages|AI fixture hợp lệ trả 3 biến thể, 5 hook và 3 CTA; thiếu AI thì optimize không có variant và creative dùng source template; không tạo điểm chuyển đổi giả
003|Ưu đãi xác nhận và không tự bịa khan hiếm|Offer gift Tặng túi vải với điều kiện đơn299000, confirmed false/true|Optimize ở hai trạng thái; sửa điều kiện sau xác nhận|Chưa xác nhận không dùng làm fact; thay điều kiện hủy xác nhận; không tự thêm còn3 suất hoặc deadline không có
004|Handoff khóa stale/risk/coverage/mode|Check A còn hạn với các biến thể high/prohibited/review/incomplete, mode post/ads|Handoff target ads/auto_post và confirmed false/true theo bảng quyết định|Chặn high/prohibited/incomplete/stale/expired; ads yêu cầu mode meta_ads; review cần xác nhận; không tự publish
005|Version và draft đích không chạy provider|A lưu version, B thử mở; Ads URL có/không contentAdsDraft|Mở lại version cùng owner, vào Ads/Auto Post qua handoff|Đúng copy/check hash và TTL, B bị chặn; Ads thường không chèn nháp; handoff không tạo campaign hoặc gửi provider thật
''',
}
FIXTURES = {
 'FX-SEO': (['FX-AUTH','FX-PROVIDERS','FX-FILES'], 'CASE', 'User A/B, key test, SEO KB/doc, project/job/skill/map của chính namespace; HTML/score/fact ground truth cố định.', 'Schema SEO hiện hành, owner IDs chuẩn; dữ liệu seed bằng fixture builder riêng, không gọi SUT đang kiểm thử; no provider real.', 'Dừng generation/timer; xóa đúng project/job/KB/doc/skill/key/setting theo namespace; xóa localStorage/context; kiểm chứng baseline.'),
 'FX-WORDPRESS': (['FX-SEO','FX-CLOCK'], 'CASE', 'WP REST/HMAC sink riêng có post101, revision, ảnh/danh mục, secret test và remote call log; publishing site A/B.', 'Sink chỉ lắng nghe loopback/network test, payload/hash/status oracle biết trước; không domain/credential website thật.', 'Drain lịch/job; hủy site/snapshot/schedule và WP sink của context; đối chiếu không remote write ngoài namespace, không restore DB website.'),
 'FX-ADS-STUDIO': (['FX-AUTH','FX-CLOCK','FX-PROVIDERS','FX-FILES','FX-CREDIT'], 'CASE', 'Redis/queue/storage private riêng theo runId, text/media/OCR/STT thật dữ liệu giả, provider fixture, owner A/B/C.', 'ffmpeg/ffprobe có thật, policyVersion/hash/pricing/consent và frame timestamps cố định; API guard test có danh tính rõ; không credit thật.', 'Đóng/drain worker/API/browser, xóa key/file của lượt hoặc hủy sandbox tmpfs; xác nhận cổng/network/process/context/file baseline kể cả assertion lỗi.'),
}
FLOW_FIXTURES = {78:['FX-SEO'],79:['FX-WORDPRESS','FX-BROWSER'],80:['FX-SEO','FX-BROWSER'],81:['FX-SEO'],82:['FX-WORDPRESS'],83:['FX-WORDPRESS'],84:['FX-SEO'],85:['FX-ADS-STUDIO'],86:['FX-ADS-STUDIO','FX-BROWSER']}
SCENARIOS = {
 'E15': ('SEO cấu hình → viết → tối ưu → WordPress → snapshot → restore', ['FX-WORDPRESS','FX-BROWSER'], [
  (78,'Chuẩn bị provider SEO','Lưu và verify key fixture của scenario; khóa priority/fallback','KeyMasked/config đúng và provider stub sẵn sàng',['seoKeyId']),
  (79,'Kết nối WP sink','Thêm site WP và verify REST/HMAC fixture','Site của actor, danh mục đúng, không leak credential',['publishingSiteId']),
  (84,'Chuẩn bị knowledge và skill','Tạo KB/doc, skill và map chứa keyword bình giữ nhiệt','Nguồn đúng owner; context có fact QA xác định',['seoKbId','skillId','topicalMapId']),
  (80,'Viết và lưu bài đơn','Generate dùng các ID trên; poll tới terminal; lưu project','Nội dung đúng fixture, project ready của actor',['projectId','generationJobId']),
  (81,'Chấm và sửa bài','Chấm rule, autofix fixture và chọn internal link/ảnh; lưu bản sửa','Fact/HTML đúng expected, không tự publish',['editedHtml']),
  (79,'Xuất bản có chủ đích','Publish project lên WP sink, giữ remote ID','Đúng HTML/metadata/status, chỉ bài của scenario được ghi',['wpPostId','wpPostUrl']),
  (83,'Snapshot và biên tập bài đã đăng','Fetch đúng wpPostId, snapshot H1; sửa thành H2','original H1 không đổi, updated H2 và score đúng',['snapshotId']),
  (83,'Cập nhật và phục hồi','Publish H2 rồi restore original qua snapshot','Cùng remote ID, HTML cuối H1; kiểm tra status và trường được thực sự phục hồi',[]),
 ]),
 'E16': ('Ads nhập → media → kiểm tra → AI → kiểm tra lại → nhận nháp', ['FX-ADS-STUDIO','FX-BROWSER'], [
  (85,'Nhập brief và chế độ','Chọn meta_ads, copy/fact có giá299000 và text fixture risk','Chưa có kết quả giả; input theo actor',['studioInput']),
  (85,'Phân tích media của scenario','Upload ảnh/video fixture với consent audio xác định; poll','State/coverage/timestamp đúng; private media cùng owner',['studioAssetIds']),
  (85,'Kiểm tra lần đầu','Check text và asset IDs; xem finding/evidence','Risk và coverage độc lập, evidence đúng đoạn/mốc',['studioCheckId']),
  (86,'Tạo bản sửa và hook/CTA','Sửa finding đã chọn, sinh hook/CTA từ facts','Đề xuất đúng scope, không bịa giá/ưu đãi',['studioProposal']),
  (86,'Áp dụng bản sửa có xác nhận','So sánh trước/sau, chọn áp dụng một đề xuất','Bản gốc giữ để so; input mới làm check cũ stale',['studioRevisedInput']),
  (85,'Kiểm tra lại input hiện tại','Check lại toàn bộ input/assets của scenario','Hash mới khớp input, đủ coverage và không high/prohibited',['studioRecheckedId']),
  (86,'Chuyển bản nháp','Handoff target ads; xác nhận review nếu còn warning','Chỉ tạo draft ID có owner/TTL; không gửi provider Ads',['contentAdsDraftId']),
  (41,'Nhận nháp trong Ads','Mở Ads URL với contentAdsDraftId của scenario','Đọc đúng copy; không tự tạo/chạy campaign, browser khác không đọc được bản nháp',[]),
 ]),
}
