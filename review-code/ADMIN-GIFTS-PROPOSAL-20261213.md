# Đề xuất quà tặng quản trị — 13/12/2026

Phạm vi: đọc source local và ảnh người dùng, tư vấn sản phẩm và minh họa giao diện.
Chưa sửa source ứng dụng, chưa phát hành, chưa cấp quà thật. Các bước kiểm thử bên dưới là kế hoạch,
chưa chạy; không tính chúng là case đã nghiệm thu tại Test Lab.

## Kết luận từ code hiện tại

- `gift-subscription-dialog.tsx` chỉ có thời hạn và AI Credit. Payload không có mã gói,
  tính năng hoặc hạn mức, nên popup hiện chưa có lựa chọn Basic/Pro/VIP.
- `useAdminGiftSubscription` gửi `/admin/subscriptions/:id/gift-time`. Trong controller source local
  được rà soát, có route người dùng `/admin/users/:id/gift-time` và subscription extend/upgrade,
  chưa thấy handler subscription gift-time tương ứng. Cần đối chiếu backend artifact và version API
  khi triển khai; đây chưa phải kết luận endpoint production lỗi vì lần này không truy cập VPS.
- `suggestedCreditGrant` tìm gói active đầu tiên có thời lượng 6/12 tháng, chưa phân biệt tier.
  Có rủi ro gợi ý credit từ gói khác; nên lấy từ gói được chọn và backend preview.
- Basic đã có Chatbot, Content AI/Content Ads, Auto Post, Work và hạn mức Fanpage. Tặng lại quyền
  đã có cần hiện rõ “Đã có trong gói”, gợi ý cộng bot, trang, lượt sử dụng hoặc thời gian quyền đó.
- `subscription-catalog.ts` chưa định danh độc lập Content SEO/Check Content Ads/kết nối Fanpage;
  chưa có limit số dự án. Không thể hứa tặng thêm dự án chỉ bằng thêm ô nhập vào popup.
- `PlanPolicy`, billing interceptor, quota SEO, work-member policy đang tính quyền/hạn mức ở các nơi
  khác nhau. Cần một bộ tính quyền hiệu lực dùng chung cho HTTP, worker, chatbot public và UI.

## Giao diện được đề xuất

Giữ một nút Quà tặng trên mỗi tổ chức. Mở cửa sổ rộng khoảng 900–1040px trên desktop, chia hai cột:
bên trái chọn và cấu hình quà; bên phải danh sách quà và quyền lợi trước–sau. Mobile xếp dọc,
nút xem lại/xác nhận luôn dễ tiếp cận. Nội dung dài chỉ cuộn phần thân, tiêu đề/nút hành động rõ ràng.

Đầu cửa sổ: tên tổ chức, người đại diện, gói hiện tại, ngày hết hạn, nguồn gói mua/tặng.
Ghi rõ quà áp dụng cho tổ chức. Năm lựa chọn cấp cao:

| Lựa chọn | Cấu hình chính |
|---|---|
| Gói đăng ký | Ba thẻ Basic/Pro/VIP; thời gian sử dụng; bắt đầu ngay/sau gói hiện tại |
| Tính năng | Tìm theo tên tab; chọn một hoặc nhiều tính năng; thời hạn; hạn mức đi kèm |
| Hạn mức | Chọn loại; cộng bao nhiêu; một lần hay mỗi chu kỳ nếu là lượt dùng; hạn áp dụng |
| AI Credit | Số credit, ngày hết hạn riêng, số dư còn lại theo nguồn tặng |
| Thời hạn | Cộng ngày/tháng/năm vào gói hiện tại, ngày hết hạn trước–sau |

Mỗi lựa chọn có “Thêm vào quà tặng”, được phép kết hợp nhiều quyền lợi trong một lần cấp.
Ban đầu danh sách quà trống; không tự chọn quà hoặc credit khi mở popup.

Mẫu nhanh nên có: “Trải nghiệm Pro”, “Mở rộng Fanpage”, “Thêm Chatbot”, “Bổ sung SEO”.
Mẫu chỉ điền form và cho xem lại, không cấp ngay. Cấu hình chi tiết/nhiều tài nguyên nằm trong
phần mở rộng; tránh một danh sách checkbox dài ngay lần đầu mở.

Ví dụ có thể tặng: +5 trang Fanpage trong 3 tháng; +1 bot; +1.000 lượt trả lời/tháng trong 2 tháng;
+50 bài SEO/tháng trong 3 tháng; +5 tài khoản cộng tác công việc; +3 Landing Page.
Tài khoản dùng toàn bộ phần mềm và tài khoản chỉ cộng tác công việc là hai hạn mức riêng.
Các mức ví dụ này là đề xuất thao tác, không phải quy định gói mới.

Trước xác nhận: hiển thị quà, thời điểm bắt đầu/kết thúc, hạn mức trước–sau, lý do tặng và ghi chú.
Quà gói bắt đầu trong tương lai phải có mốc thời gian riêng trong bản xem trước; không cộng quà
đã hết hạn vào hạn mức của một thời điểm sau đó. Nút cuối ghi “Xác nhận tặng”, không mở popup lồng.
Popup thật có tiêu đề truy cập được, giữ focus và trả focus về nút gọi khi đóng.
Không click nền làm mất dữ liệu đang nhập; bàn phím và thao tác đóng cần nhất quán với quy ước ứng dụng.

## Quy tắc gói đăng ký

1. Chưa có gói/còn trial/hết hạn: có thể nhận Basic/Pro/VIP từ thời điểm chọn.
2. Đang có gói trả phí: mặc định xếp quà sau kỳ hiện tại. Không sửa ngày hết hạn hoặc giá trị
   hợp đồng đã mua để đổi sang gói quà thấp hơn.
3. Trải nghiệm gói cao hơn ngay: quyền bổ sung có thời hạn riêng; gói mua vẫn chạy theo lịch cũ.
   Cần nói rõ điều này trước xác nhận. Khi quà hết hạn, trở về các quyền còn hiệu lực của gói mua.
4. Không tự hạ VIP thành Basic. Gói thấp hơn có thể xếp vào tương lai nếu admin chủ động chọn.
5. Basic/Pro/VIP có quota SEO 30/120/500 bài/tháng. Tặng gói dùng cùng chính sách quyền lợi và
   credit theo chu kỳ của gói, không tự cộng thêm một ví credit lần nữa. Credit bổ sung là quà riêng.
6. Quà 6/12 tháng dùng đúng thời lượng admin chọn. Ưu đãi tháng thêm dành cho mua hàng không tự
   áp vào quà tặng nếu chưa có chính sách rõ ràng và preview xác nhận.
7. Không tính quà thành giao dịch thu tiền hoặc tạo hoa hồng giới thiệu như đơn đã thanh toán.

## Tính năng và hạn mức

Quyền sản phẩm hiệu lực là các quyền của gói cùng các quyền tặng đang còn hiệu lực.
Quyền thương mại này vẫn chịu phân quyền nhân viên và phạm vi tài khoản; không cấp vai trò
quản trị nền tảng, quyền dữ liệu tổ chức khác hoặc tự chuyển WORK_ONLY thành tài khoản đầy đủ.

Nếu tổ chức không có gói, quà riêng Chatbot chỉ mở đúng Chatbot và phụ thuộc cần thiết, kèm hạn mức
được cấp. Các module khác vẫn theo chính sách của chúng. Không dùng điều kiện “có bất kỳ quà nào”
để mở toàn phần mềm. Module cần cấu hình/provider vẫn yêu cầu kết nối hợp lệ và nguồn AI Credit.
Mở tính năng không tự tăng quyền Meta/Facebook hoặc tự kết nối Fanpage của khách.

Tách hai loại quota:

- Sức chứa đồng thời: Fanpage, bot, tài khoản cộng tác, Landing Page, website. Cộng vào trần sử dụng
  trong thời gian quà còn hiệu lực, không ghi “mỗi tháng” hoặc tự nhân số lượng qua nhiều tháng.
- Lượt sử dụng: bài SEO, lượt trả lời, email, bài đăng, ảnh AI. Có lựa chọn bonus một lần hoặc
  bổ sung mỗi chu kỳ. Dùng đúng chu kỳ resource hiện có: SEO tháng lịch Việt Nam, các resource
  khác hiện có thể theo tháng thanh toán. Không đổi mốc reset chung chỉ vì thêm quà.

Hai gói đầy đủ chồng thời gian không cộng hai bộ hạn mức cùng loại một cách mặc định; lấy quyền
phù hợp tốt nhất, sau đó cộng các quota bổ sung độc lập đang hiệu lực. Không reset usage khi cấp,
thu hồi hoặc đổi gói. Một Fanpage dùng ở Auto Post/Inbox/Chatbot chỉ đếm một lần như policy hiện có.

Số dự án: cần xác định trước chính sách đếm dự án đang hoạt động/lưu trữ, trần từng gói và cách giữ
quyền khách hàng cũ. Nếu gói hiện chưa bị giới hạn thì không tạo một trần mới để rồi “tặng thêm”.
Tùy chọn quà số dự án chỉ mở khi có quota thực sự và backend đã thực thi nhất quán.

Hết hạn/thu hồi: không xóa bài, dự án, bot hay ngắt xóa kết nối. Thông báo quyền/hạn mức mới;
cho khách chọn tài nguyên được giữ hoạt động, bảo toàn quyền đọc/xuất dữ liệu theo phân quyền.
Quyền riêng hết hạn phải dừng các tác vụ tương ứng ở worker/public endpoint; không chỉ ẩn menu.
Có thể báo trước 7/3/1 ngày để khách chủ động.

## Cách triển khai

- Catalog quyền lợi thống nhất: tách feature code và resource code, tên hiển thị theo tab, đơn vị,
  phụ thuộc, resource có chu kỳ/sức chứa, mức tối thiểu khi tặng module riêng. Giữ tương thích gói cũ.
- Mô hình đề xuất: GiftGrant theo tổ chức, nhiều GiftGrantItem, scope/kind/value, start/end,
  nguồn chương trình, lý do, admin cấp/thu hồi và trạng thái scheduled/active/expired/revoked.
  Snapshot quyền lợi khi cấp hoặc version catalog rõ ràng để chỉnh giá/catalog sau này không đổi quà cũ.
- Bộ tính quyền hiệu lực dùng chung: cập nhật billing, PlanPolicy, quota SEO, Work policy và các
  worker/public handlers đang đọc trực tiếp planDefinition. Giao diện chỉ hiển thị kết quả backend.
- API xem trước tính theo giờ server, có version/hash kết quả; API xác nhận kiểm tra lại trong
  transaction để xử lý đổi gói/usage trong lúc popup mở. Khóa idempotency có scope actor/org/action,
  cùng key nhưng payload khác phải báo xung đột. Không dựa vào trạng thái button để chống tặng trùng.
- Wallet credit có sổ cộng/trừ và nguồn quà, hết hạn/thu hồi phần chưa dùng; không trừ nhầm credit
  khách đã mua. Có lịch sử trước–sau, người thực hiện, lý do; tài khoản bị khóa không được nhận quyền.
- Trang tổ chức có “Quà đang dùng” và “Lịch sử quà tặng”: loại quà, người cấp, thời gian, còn lại,
  trạng thái và thu hồi. Hiển thị rõ nguồn quyền “Gói mua”/“Quà tặng” để chăm sóc khách dễ tra cứu.
- API v2 được phát hành trước và giữ endpoint cũ; sau đó UI mới theo feature flag. Kiểm tra dependency
  các luồng tặng thời hạn người dùng/subscription để tránh hai cách tính quyền khác nhau.

## Thứ tự triển khai và gate kiểm thử — chưa chạy

1. Chốt catalog/quy tắc, kiểm tra baseline các gói hiện tại và hợp đồng API.
2. Migration thêm bảng + bộ tính quyền chung; quà trống phải giữ đúng toàn bộ quyền/quota baseline.
3. Gift preview/confirm/revoke và ledger credit. Test cô lập: cùng yêu cầu gửi hai lần, đồng thời,
   lỗi rollback, khác tổ chức, lịch quà, hết hạn, thời điểm cuối tháng và thu hồi credit còn lại.
4. UI năm lựa chọn và trước–sau. Test Basic/Pro/VIP, quà phối hợp, đã có tính năng, không có gói,
   gói thấp hơn/cao hơn, pending, lỗi API, keyboard và mobile.
5. Regression HTTP/worker/chatbot public/SEO/Work/Fanpage và gói legacy; xác minh usage không reset,
   tài nguyên không bị xóa và quyền theo vai trò còn nguyên. Case nguồn input/expected cố định trước.
6. Test Lab từng suite, chỉ đi bước sau khi test và cleanup/baseline cùng PASS. Staging trước;
   production chỉ khi có chỉ đạo phát hành cho phạm vi tính năng này. Không restore DB website để dọn.

Tài liệu thiết kế giao diện tham khảo:
- https://www.nngroup.com/articles/progressive-disclosure/
- https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
