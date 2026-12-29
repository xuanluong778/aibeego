**BÁO CÁO TƯ VẤN CHUYỂN AIBEEGO THÀNH NỀN TẢNG TĂNG TRƯỞNG CHUYÊN SPA**

Ngày lập: 24/12/2026. Phạm vi: chiến lược sản phẩm, giao diện, hành trình chuyển đổi và kế hoạch triển khai. Đây là phương án đề xuất; chưa áp dụng thay đổi giao diện, cấu hình ngành hoặc tích hợp theo báo cáo này.

Hiện trạng được đối chiếu từ các module chính trong workspace: trang chủ, điều hướng, Business Profile, Landing Page, CRM, lịch hẹn, automation, messaging eligibility và attribution. Có source không đồng nghĩa tính năng đã được kiểm chứng trên website đang chạy. Chưa có số liệu khách trả phí, chi phí thu hút khách, tỷ lệ gia hạn hoặc kết quả vận hành thực tế của các Spa để khẳng định hiệu quả kinh doanh.

**1. Quyết định quan trọng nhất: bán một quy trình giúp Spa có khách đến và quay lại**

Đề xuất định vị:

> AiBeeGo giúp Spa tiếp nhận khách quan tâm, theo sát tư vấn, xác nhận lịch hẹn và chăm sóc khách quay lại trong một quy trình dễ dùng.

Thông điệp bán hàng tập trung vào bốn kết quả: khách được tiếp nhận đầy đủ; nhân viên biết cần làm gì; lịch hẹn được theo dõi đến khi khách đến; chủ Spa biết nguồn khách tạo ra doanh thu.

Phân khúc thử nghiệm ban đầu: Spa chăm sóc da và thư giãn quy mô nhỏ, ưu tiên một chi nhánh, đã có Fanpage và người phụ trách tư vấn nhưng đang dùng nhiều công cụ rời rạc. Mở rộng Spa nhiều chi nhánh sau khi quy trình đầu tiên vận hành tốt. Đây là lựa chọn phân khúc đề xuất, cần xác nhận bằng phỏng vấn khách hàng hiện hữu.

Với cơ sở có hoạt động khám chữa bệnh hoặc thủ thuật chuyên môn, cần phạm vi nghiệp vụ và rà soát riêng trước khi dùng chung kịch bản tự động. Tập dữ liệu, lời tư vấn và nội dung quảng cáo của các nhóm này có thể khác đáng kể.

Tập trung kinh doanh cho Spa, giữ những thành phần kỹ thuật dùng chung đang có: tài khoản, tổ chức, phân quyền, CRM, hàng đợi, Builder và thanh toán. Chưa cần thay engine hoặc chia thành một codebase mới.

Đặt lịch, quản lý khách và chăm sóc quay lại đã là những nhóm chức năng xuất hiện trong sản phẩm chuyên ngành như [Fresha dành cho Spa](https://www.fresha.com/for-business/spa-and-sauna). Lợi thế AiBeeGo nên được kiểm chứng ở khả năng nối hoạt động marketing với khách thực sự đến Spa, cùng trải nghiệm tiếng Việt dễ vận hành.

**2. AiBeeGo đã có nền tảng gì để kế thừa?**

| Thành phần đối chiếu | Hiện trạng đọc được trong source | Hướng sử dụng cho Spa | Điều cần kiểm chứng trước phát hành |
|---|---|---|---|
| Trang chủ | Đã nói về khách hỏi giá, CRM, lịch hẹn, mua và quay lại | Giữ cấu trúc giải quyết vấn đề; thay ví dụ và thông điệp cho chủ Spa | Nội dung thực tế, CTA và độ rõ trên điện thoại |
| Thương hiệu | Trang chủ dùng nền xanh đậm và màu nhấn cam | Giữ nhận diện; tổ chức lại nội dung và thứ bậc hành động | Tương phản, vùng bấm và mức độ dễ đọc |
| Hồ sơ doanh nghiệp | Có ngành, thương hiệu, dịch vụ, khách mục tiêu, USP, địa chỉ, hotline | Là nguồn dữ liệu gốc cho trang và nội dung Spa | Giá, giờ làm việc và thông tin từng chi nhánh chính xác |
| CRM | Có pipeline mặc định dành cho Spa, phân công và SLA | Gom khách mới, việc cần tư vấn và lịch sử theo khách | Không mất/trùng/sai chủ sở hữu; nhân viên thao tác được |
| Dịch vụ và lịch hẹn | Có giá, thời lượng, nhân viên, phòng, giường, thiết bị và kiểm tra xung đột | Kế thừa lịch hẹn nội bộ | Kiểm chứng cạnh tranh đặt cùng giờ và toàn bộ nguồn lực |
| Landing Page | Có Builder, Form, luồng tạo Lead và cấu hình CRM | Đóng gói một số mẫu theo dịch vụ, cho sửa nội dung đơn giản | Đợt hardening Builder còn cần hoàn tất; chưa coi toàn bộ chức năng đã nghiệm thu |
| Automation | Có trigger, bước xử lý, hàng đợi và log | Đóng gói kịch bản Spa để bật sau khi kiểm tra đầu vào | Retry, hủy lịch, đổi lịch, dừng chuỗi và lỗi nhà cung cấp |
| Kênh nhắn tin | Có Fanpage/Chatbot, Zalo, email và kiểm tra điều kiện gửi | Chọn kênh phù hợp với từng khách và tình huống | Quyền tài khoản, loại tin, hạn mức, consent, webhook và trạng thái gửi thật |
| Attribution | Có liên kết nguồn khách, lịch hẹn, đơn hàng và payment | Đưa chi phí trên khách đến/khách mua lên dashboard | Chi tiêu, hoàn tiền, trùng sự kiện và thời gian ghi nhận |
| Điều hướng | Có nhiều nhóm CRM, Landing Page, quảng cáo, nội dung, HRM, bán hàng, tài chính | Tạo trải nghiệm Spa với nhóm việc rõ ràng | Không làm mất quyền truy cập của người đang dùng các module khác |

Hai nhận xét cần dùng khi thiết kế:

- Controller lịch hẹn đã đọc là luồng nội bộ có đăng nhập. Chưa xác nhận một luồng khách ngoài chọn khung giờ trống và giữ chỗ xuyên suốt trong phần đã rà soát. Vì vậy, bản thử nghiệm có thể bắt đầu bằng yêu cầu lịch hẹn và nhân viên xác nhận.
- `AppointmentsService.create` có thể tạo/gắn hồ sơ Customer từ Lead trước khi có giao dịch mua. Chỉ số “khách mới trả tiền” phải đối chiếu payment, không suy ra từ số dòng Customer. Attribution hiện có đường đọc payment `COMPLETED` để tham khảo và kiểm chứng tiếp.

**3. Thứ tự giải quyết những chỗ thất thoát khách**

| Ưu tiên | Vấn đề kinh doanh | AiBeeGo cần giúp người dùng làm được | Chỉ số đánh giá |
|---|---|---|---|
| 1 | Dịch vụ/đề nghị chưa đủ hấp dẫn, khách không biết vì sao nên để lại thông tin | Chọn một dịch vụ chủ lực, giá/điều kiện rõ, ảnh thật và hành động dễ hiểu | Khách quan tâm hợp lệ trên lượt truy cập/chi tiêu |
| 2 | Khách để lại thông tin nhưng bị bỏ sót | Nhận đúng CRM, có người chịu trách nhiệm, có hạn xử lý | Tỷ lệ tiếp nhận đủ; thời gian đến phản hồi đầu |
| 3 | Tư vấn kéo dài mà không chốt bước tiếp theo | Nhắc nhân viên, lưu nhu cầu và đề xuất lịch phù hợp | Khách quan tâm → lịch được xác nhận |
| 4 | Có lịch nhưng khách không đến | Nhắc đúng lịch hiện hành; xác nhận, đổi hoặc hủy thuận tiện | Tỷ lệ đến trên lịch hợp lệ |
| 5 | Khách đến nhưng không mua hoặc không được ghi nhận kết quả | Nhân viên cập nhật kết quả, lý do và payment liên quan | Khách đến → khách mua; doanh thu thực thu |
| 6 | Khách đã sử dụng dịch vụ rồi bị quên | Chăm sóc sau buổi hẹn và nhắc quay lại theo dịch vụ | Tỷ lệ quay lại theo nhóm khách và chu kỳ |
| 7 | Chủ Spa không biết nguồn nào hiệu quả | Nối nguồn khách với lịch, lượt đến và payment | Chi phí/khách đến; CAC; lãi đóng góp sau marketing |

Luồng sản phẩm trung tâm:

**Nguồn khách → Trang/Form hoặc hội thoại → CRM → Người tư vấn → Lịch xác nhận → Khách đến → Thanh toán → Chăm sóc quay lại.**

Tự động hóa cần cả nguồn truy cập, đề nghị phù hợp và người vận hành. Cài thêm chatbot hoặc tạo nhiều bài viết chưa đủ chứng minh Spa có thêm khách mua.

**4. Tách rõ ba giao diện phục vụ ba đối tượng**

| Giao diện | Người sử dụng | Câu hỏi phải trả lời | CTA chính |
|---|---|---|---|
| Website AiBeeGo | Chủ Spa đang tìm phần mềm | Hệ thống giúp Spa tôi xử lý khách và đo kết quả ra sao? | Xem quy trình mẫu / Đặt buổi hướng dẫn |
| Ứng dụng AiBeeGo | Chủ Spa, tư vấn viên, lễ tân, marketing | Hôm nay tôi cần xử lý khách hoặc lịch nào? | Xử lý khách / Xác nhận lịch / Tạo chiến dịch |
| Trang dịch vụ của từng Spa | Người có nhu cầu sử dụng dịch vụ | Dịch vụ phù hợp không, ở đâu, giá thế nào, liên hệ/đặt hẹn ra sao? | Nhận tư vấn / Chọn giờ mong muốn |

Giá dịch vụ và lời giới thiệu chăm sóc da thuộc trang của từng Spa. Website bán phần mềm AiBeeGo dùng ví dụ vận hành và kết quả kinh doanh đã xác minh để thuyết phục chủ Spa.

**5. Phương án website AiBeeGo bán cho chủ Spa**

Giữ logo, màu xanh đậm và cam đang có. Hero thể hiện một thông điệp, một hình sản phẩm và một hành động chính.

Nội dung gợi ý:

> **Theo sát khách Spa từ lúc hỏi giá đến lịch hẹn và lần quay lại.**
>
> Gom khách từ Fanpage và trang dịch vụ, phân công tư vấn, theo dõi lịch hẹn và biết nguồn khách tạo ra doanh thu.

CTA chính: **Xem quy trình mẫu cho Spa**. CTA phụ: **Đặt buổi hướng dẫn**. Chỉ dùng CTA dùng thử nếu đăng ký, kết nối và kích hoạt đã đủ dễ cho khách tự hoàn thành.

Thứ tự nội dung trang:

1. Nêu vấn đề và kết quả mong muốn ngay đầu trang.
2. Ba tình huống dễ nhận ra: khách hỏi giá chưa được xử lý; lịch chưa xác nhận; khách cũ cần chăm lại.
3. Minh họa một khách đi qua toàn bộ hành trình bằng ảnh sản phẩm hoặc demo có nhãn dữ liệu minh họa.
4. Giới thiệu ba quy trình: tìm khách mới, chốt lịch, chăm sóc quay lại.
5. Trình bày vai trò của chủ Spa và nhân viên trong một ngày làm việc.
6. Đưa bằng chứng từ Spa thử nghiệm khi đã có quyền sử dụng và số liệu kiểm chứng.
7. Trình bày gói dịch vụ, công thiết lập, phí kênh và ngân sách quảng cáo rõ ràng.
8. FAQ về kết nối Fanpage, Zalo, dữ liệu cũ, người vận hành và hỗ trợ.
9. Lặp lại CTA chính ở cuối trang.

Giai đoạn chưa có case study: dùng demo mô phỏng được ghi nhãn rõ. Không gắn số lịch hẹn, doanh thu hoặc tên Spa giả thành bằng chứng khách hàng.

**6. Phương án ứng dụng: tổ chức quanh công việc hằng ngày**

Đề xuất bảy nhóm điều hướng cho trải nghiệm Spa:

| Nhóm hiển thị | Nội dung chính | Module kế thừa |
|---|---|---|
| Hôm nay | Khách cần trả lời, lịch cần xác nhận, việc quá hạn | Overview, Lead, Appointment, task |
| Khách hàng | Khách mới, đang tư vấn, đã đến, đã mua; lịch sử tương tác | CRM, Leads, Customers, funnel |
| Lịch hẹn | Ngày/tuần; xác nhận; đổi/hủy; check-in | Appointments, services, nguồn lực |
| Tìm khách mới | Trang dịch vụ, chiến dịch, nội dung, nguồn truy cập | Landing Pages, nội dung, quảng cáo |
| Chăm sóc tự động | Kịch bản Spa, khách đang trong chuỗi, việc chờ duyệt/lỗi | Automation, messaging, chatbot |
| Kết quả | Nguồn khách, lịch hẹn, khách đến, khách mua, chi phí | Attribution, reports, finance |
| Cài đặt Spa | Hồ sơ, dịch vụ, nhân viên phụ trách, giờ làm việc, kết nối | Settings, Business Profile và module liên quan |

Nhân sự, kho, tài chính chi tiết và cấu hình nâng cao tiếp tục truy cập theo quyền/gói hoặc khu vực bổ sung. Việc rút gọn menu cần giữ các đường dẫn và dữ liệu người đang sử dụng.

Màn hình Hôm nay nên ưu tiên:

- Danh sách khách chưa được xử lý, sắp đến hạn và quá hạn; mỗi dòng có việc tiếp theo và người phụ trách.
- Lịch hôm nay phân biệt chờ xác nhận, đã xác nhận, đã đến và không đến.
- Cảnh báo có thể xử lý: kênh cần kết nối lại, tin bị chặn điều kiện gửi, tác vụ cần nhân viên.
- Chỉ số tóm tắt phục vụ vai trò; bấm vào số sẽ mở đúng danh sách tạo nên số đó.

Các số trên đây là loại chỉ số cần hiển thị, không phải số liệu hiện có của Spa. Owner xem kết quả tổng hợp; lễ tân ưu tiên khách và lịch; marketing ưu tiên chiến dịch và nguồn khách. Quyền xem dữ liệu vẫn phải kiểm tra ở API.

Ngôn ngữ gợi ý: “Khách cần tư vấn”, “Tự nhắc khách chưa phản hồi”, “Nguồn khách mang lại doanh thu”. Thuật ngữ UTM, webhook, dataset, trigger và các thiết lập tương tự đặt trong phần nâng cao.

**7. Onboarding và mẫu trang Spa dành cho người ít quen công nghệ**

Onboarding đề xuất năm bước có thể lưu nháp:

1. Nhập hồ sơ Spa: tên, chi nhánh đầu tiên, địa chỉ, giờ làm, hotline, logo.
2. Chọn một dịch vụ chủ lực: giá công bố, thời lượng, điều kiện ưu đãi và nội dung được phê duyệt.
3. Kết nối một kênh nhận khách trước; hiển thị kết quả kết nối và quyền thực tế.
4. Chọn người phụ trách, giờ có người trực, cách xác nhận hẹn và kênh chăm sóc phù hợp.
5. Xem trang mẫu, kiểm tra một lượt nhận khách và bật quy trình đã sẵn sàng.

Đích kích hoạt là nhận được một khách thử nghiệm vào đúng CRM và biết bước xử lý tiếp theo. Đăng một bài viết hoặc mở được dashboard chưa đủ cho đích này.

Với Builder, kế thừa engine, Section, Row và các control đang có. Trải nghiệm mặc định cho chủ Spa nên là sửa nội dung trong mẫu: ảnh, giá, dịch vụ, ưu đãi, địa chỉ, CTA. Phần sửa bố cục mở qua chế độ nâng cao. Nếu dùng `rowLayoutDisabled` để bảo vệ bố cục, phải giữ đúng contract đã chốt: khóa toàn bộ chỉnh sửa Row/Column, gồm spacing và thiết kế.

Đợt đầu đóng gói một nhóm mẫu nhỏ, chẳng hạn: dịch vụ chăm sóc da, dịch vụ thư giãn, đăng ký tư vấn và chăm sóc khách quay lại. Mỗi mẫu cần có:

- Tên dịch vụ và vị trí Spa rõ ở màn hình đầu.
- Giá hoặc điều kiện nhận báo giá rõ ràng.
- Ảnh thực tế, quy trình dịch vụ và thông tin người tư vấn phù hợp.
- Địa chỉ, bản đồ, giờ làm và bằng chứng khách hàng được phép sử dụng.
- FAQ trả lời các vướng mắc phổ biến trước khi liên hệ.
- Một hành động chính, dễ dùng trên điện thoại.

Form khởi đầu: số điện thoại, tên nếu cần và dịch vụ quan tâm đã được chọn theo trang. Giờ mong muốn là trường tùy chọn. Giải thích ai sẽ liên hệ, về việc gì và cách dừng nhận chăm sóc marketing; không gộp mọi mục đích vào một nút đồng ý mơ hồ.

Hai mức đặt hẹn cần phân biệt:

| Mức | Cách vận hành | Thông báo cho khách |
|---|---|---|
| Bản thử nghiệm | Khách gửi dịch vụ/giờ mong muốn; nhân viên kiểm tra và xác nhận | “Đã nhận yêu cầu. Spa sẽ liên hệ xác nhận lịch.” |
| Đặt lịch trực tiếp | Khách chọn slot thật; hệ thống giữ và xác nhận nguồn lực hợp lệ | Chỉ báo xác nhận sau khi thao tác giữ lịch thành công |

Đặt lịch trực tiếp cần xử lý thời lượng, lịch nhân viên, giường/phòng, nghỉ ca, trùng slot, đổi/hủy và nhiều khách đặt đồng thời. Không nên suy từ việc đã có lịch nội bộ rằng đã sẵn sàng mở đặt lịch công khai.

**8. Thiết kế nguồn khách: chọn một chiến dịch đầu tiên có thể đo được**

Ba nhóm nguồn nên có trong kế hoạch:

| Nguồn | Công việc đề xuất | Vai trò AiBeeGo |
|---|---|---|
| Meta: Fanpage, hội thoại, quảng cáo/Form | Một dịch vụ chủ lực, nội dung thật, khu vực phục vụ phù hợp, giới hạn chi tiêu | Nhận khách, lưu nguồn, phân công, theo sát đến lịch hẹn và payment |
| Google Search/Maps tại địa phương | Hoàn thiện thông tin Spa, giờ làm, dịch vụ, ảnh và đường liên hệ/đặt hẹn phù hợp | Trang dịch vụ theo chi nhánh; nhận nguồn qua link theo dõi; theo dõi kết quả |
| Khách đã có quan hệ với Spa | Chăm sóc sau dịch vụ, nhắc quay lại phù hợp, giới thiệu bạn bè khi tự nguyện | Lọc đúng khách, kiểm điều kiện liên hệ, dừng đúng tình huống và ghi nhận lịch mới |

Google hướng dẫn tối ưu hồ sơ và quản lý đánh giá để hỗ trợ khả năng được tìm thấy tại địa phương; liên kết đặt hẹn có điều kiện hiển thị tùy loại hồ sơ. Bản đầu có thể hướng dẫn chủ Spa thiết lập thủ công, sau đó đo luồng về trang dịch vụ. [Hướng dẫn thứ hạng địa phương](https://support.google.com/business/answer/7091?hl=vi), [liên kết doanh nghiệp](https://support.google.com/business/answer/6218037?hl=vi).

Wizard chiến dịch đề xuất: chọn mục tiêu → dịch vụ → đề nghị/ưu đãi đã duyệt → địa điểm phục vụ → nội dung/trang → ngân sách và người xử lý → xem trước/phê duyệt. Hệ thống hiển thị rõ khi nào mới tạo nháp và khi nào bắt đầu phát sinh chi phí.

Nội dung tạo theo bốn nhóm: trải nghiệm thực tại Spa; giải thích dịch vụ và điều kiện; trả lời thắc mắc; lời mời tư vấn hoặc chọn hẹn. Giá, chương trình và phát biểu chuyên môn phải có người Spa duyệt.

Sau khi dữ liệu CRM đủ tin cậy và tích hợp đủ điều kiện, mới mở rộng phản hồi kết quả phù hợp về nền tảng quảng cáo. Meta có tài liệu về nối CRM để tối ưu khách có chất lượng. Đây là hướng tích hợp cần kiểm tra theo từng nguồn và tài khoản, không phải cam kết giảm chi phí cho AiBeeGo. [Meta Blueprint](https://www.facebookblueprint.com/student/activity/597555).

**9. Sáu kịch bản tự động hóa nên đóng gói trước**

Các mốc thời gian dưới đây là thiết lập vận hành đề xuất, Spa có thể điều chỉnh. Không phải lịch điều trị hoặc cam kết tốc độ hiện tại của hệ thống.

| Kịch bản | Đầu vào và hành động | Khi dừng/đổi bước | Người chịu trách nhiệm |
|---|---|---|---|
| Khách quan tâm mới | Tạo/cập nhật đúng Lead; ghi nguồn; phân công; thông báo tiếp nhận nếu kênh đủ điều kiện | Khách đã trả lời hoặc có người đang xử lý thì dừng chuỗi tư vấn trùng | Tư vấn viên; quản lý nhận việc quá hạn |
| Hỏi giá chưa chốt | Nhắc bước tiếp theo, nội dung dựa trên dịch vụ/giá đã duyệt; tối đa số lần được cấu hình | Đã trả lời, đặt hẹn, từ chối hoặc hết thời hạn chăm sóc | Tư vấn viên |
| Lịch được xác nhận | Gửi thông tin ngày giờ, chi nhánh, dịch vụ, cách đổi/hủy | Lịch thay đổi thì hủy thông báo cũ và tạo thông báo cho lịch mới | Lễ tân |
| Nhắc lịch | Dùng mốc 24h/2h đã có trigger khi phù hợp; chỉ lên lịch cho thời điểm chưa qua | Hủy, đổi lịch, khách đã đến hoặc trạng thái không phù hợp | Lễ tân |
| Không đến | Tạo việc liên hệ hỗ trợ đổi hẹn; tránh tự ghi là đã đến hoặc đã mua | Khách từ chối liên hệ/đã có lịch mới | Tư vấn viên |
| Sau dịch vụ và quay lại | Cảm ơn, lấy phản hồi, nhắc theo chu kỳ dịch vụ được Spa duyệt | Có lịch tương lai, chưa tới chu kỳ, hủy nhận tin hoặc cần nhân viên giải quyết | Chăm sóc khách hàng |

Giai đoạn đầu có thể dùng SLA 15 phút đang xuất hiện trong pipeline mặc định cho khách mới, áp dụng trong giờ có người trực. Mục tiêu phản hồi nhanh hơn phải đi cùng khả năng trực thật của Spa; ngoài giờ cần hẹn thời điểm liên hệ rõ.

Đóng gói giao diện bật kịch bản bằng các câu hỏi: áp dụng cho ai, gửi qua đâu, lúc nào, tối đa bao nhiêu lần, ai xử lý khi lỗi. Màn hình cần phân biệt chờ duyệt, chờ gửi, đã được nhà cung cấp tiếp nhận, thất bại, bị chặn điều kiện và đã dừng. “Được tiếp nhận” không tự suy thành “khách đã đọc”.

Zalo phân biệt các loại tin và điều kiện sử dụng, gồm tin tư vấn và template được duyệt. Có số điện thoại trong Form chưa đủ để khẳng định gửi được mọi loại tin OA. Quy trình cần kiểm đúng loại tin, định danh, quyền và hạn mức; nếu chưa đủ điều kiện thì tạo việc để nhân viên xử lý. [Tin tư vấn Zalo OA](https://oa.zalo.me/home/documents/guides/tin-tu-van), [phân loại tin và template](https://oa.zalo.me/home/resources/library/cham-soc-khach-hang-hieu-qua-voi-nhan-tin-va-goi-thoai_729563123387551711).

Chương trình xin đánh giá cần mời khách phản ánh trải nghiệm thật theo tiêu chí trung lập. Không đổi ưu đãi lấy đánh giá và không chỉ mời nhóm hài lòng để thao túng điểm. [Chính sách Google Maps](https://support.google.com/contributionpolicy/answer/7400114?hl=vi).

**10. Dashboard và chỉ số phải nối đến khách trả tiền**

| Chỉ số | Cách định nghĩa đề xuất |
|---|---|
| Khách quan tâm hợp lệ | Hồ sơ có cách liên hệ hợp lệ, có nhu cầu được ghi nhận; loại test/spam/trùng theo quy tắc rõ |
| Tốc độ phản hồi | Tách thông báo tự động tiếp nhận và phản hồi tư vấn đầu tiên; đo trong/ngoài giờ trực riêng |
| Tỷ lệ đặt hẹn | Lead đủ điều kiện có ít nhất một lịch được xác nhận / Lead đủ điều kiện trong cùng nhóm theo dõi |
| Tỷ lệ đến | Lịch hợp lệ đã đến / lịch đủ thời gian quan sát; trình bày lịch hủy và đổi riêng |
| Tỷ lệ mua | Khách đến có payment phù hợp / khách đã đến trong cùng nhóm theo dõi |
| CPL | Chi phí quảng cáo / Lead hợp lệ; ghi rõ mẫu số |
| Chi phí/khách đến | Chi phí quảng cáo / khách được xác nhận đã đến |
| CAC quảng cáo | Chi phí quảng cáo / khách mua lần đầu được liên kết hợp lệ |
| CAC đầy đủ | Chi phí thu hút phân bổ, gồm các khoản đã chọn / khách mua lần đầu; hiển thị khác CAC quảng cáo |
| Doanh thu thực thu | Payment phù hợp đã thu, đối soát hoàn tiền và hủy; không lấy giá trị Form làm doanh thu |
| Quay lại | Khách mua có lần sử dụng/mua tiếp theo trong chu kỳ theo dõi; tách từng cohort |

Không cộng trùng một người vì nhiều form, hội thoại, lịch hoặc sự kiện retry. Khách mới trả tiền phải được xác định theo giao dịch đầu tiên hợp lệ, không dựa vào ngày tạo hồ sơ Customer. UTM và first/last touch giúp mô tả nguồn được ghi nhận; chưa tự chứng minh tác động nhân quả của quảng cáo.

Ví dụ minh họa cách ra quyết định, **không phải dự báo kết quả hay ngân sách đề nghị**:

- Quảng cáo: 6.000.000đ; 100 Lead hợp lệ; 40 lịch xác nhận; 28 khách đến; 14 khách mua mới.
- Giá trị thực thu trung bình lần đầu: 700.000đ → tổng 9.800.000đ.
- CPL: 60.000đ; chi phí/lịch: 150.000đ; chi phí/khách đến: khoảng 214.286đ; CAC quảng cáo: khoảng 428.571đ.
- ROAS thực thu: khoảng 1,63. Giả sử lãi đóng góp sau chi phí trực tiếp là 60%, phần đóng góp lần đầu là 5.880.000đ, thấp hơn tiền quảng cáo 120.000đ, trước các chi phí thu hút khác chưa tính.
- Lãi đóng góp/khách mới: 420.000đ; tỷ lệ Lead → khách mua mới: 14%; CPL hòa vốn theo lần đầu trong ví dụ: 58.800đ, nếu các giả định còn lại giữ nguyên.

Vì vậy, dashboard cần giúp chủ Spa quyết định dựa trên khách mua, biên đóng góp và khách quay lại thực tế. Tăng lượt tương tác hoặc có ROAS lớn hơn 1 chưa đủ kết luận có lãi.

**11. Backlog ưu tiên để giao cho đội sản phẩm**

| Thứ tự | Hạng mục | Đầu ra cần có | Phân loại công việc |
|---|---|---|---|
| 1 | Chốt phân khúc Spa và dịch vụ thử nghiệm | Chân dung khách, một vấn đề chính, baseline theo từng Spa | Nghiên cứu và sản phẩm |
| 2 | Khép kín một hành trình khách | Nguồn → CRM → người phụ trách → lịch → đến → payment | Kế thừa, kiểm chứng, nối chặng còn thiếu |
| 3 | Chống mất khách và thông báo sai | Dedupe, ownership, retry, trạng thái thật, dừng chuỗi | Hoàn thiện độ tin cậy |
| 4 | Giao diện Hôm nay và điều hướng Spa | Việc cần xử lý, nút hành động rõ, màn hình theo vai trò | Đóng gói UI hiện có |
| 5 | Một bộ trang dịch vụ và onboarding | Chủ Spa tự sửa nội dung, kiểm tra và nhận khách | Đóng gói Builder và Business Profile |
| 6 | Xác nhận/nhắc/đổi hẹn và chăm sóc lại | Một số kịch bản sẵn, có kiểm tra điều kiện gửi | Đóng gói automation và lịch hiện có |
| 7 | Dashboard nguồn khách và doanh thu | Số liệu drill-down, đối soát được, định nghĩa rõ | Kiểm chứng attribution và payment |
| 8 | Pilot trả phí, sửa theo quan sát | Dữ liệu hiệu quả, mức dùng, công hỗ trợ, gia hạn | Vận hành và thương mại |
| 9 | Đặt lịch công khai hoàn chỉnh và tối ưu quảng cáo nâng cao | Chỉ mở sau khi nguồn lực, dữ liệu và tích hợp đủ điều kiện | Mở rộng có kiểm soát |

Nhóm lỗi mất dữ liệu, sai tổ chức, gửi sai khách, lịch xác nhận sai hoặc chi tiêu ngoài phê duyệt phải chặn phát hành. Các cải tiến menu và template được triển khai theo từng nhóm, có kiểm thử hồi quy.

Đặt sau vòng thử nghiệm đầu: thêm số lượng lớn widget Builder, làm lại engine, ứng dụng di động riêng, nâng cấp toàn bộ HRM/kho/POS và nhiều loại hình Spa cùng lúc. Các module đang có tiếp tục được bảo toàn theo quyền sử dụng.

**12. Gói bán hàng và cách triển khai cho Spa**

Ba lớp chi phí phải trình bày rõ: phí phần mềm; phí thiết lập/hỗ trợ; chi phí sử dụng kênh, AI và quảng cáo. Ngân sách quảng cáo và phí nhà cung cấp không nên bị hiểu là đã nằm trong một mức thuê bao không giới hạn.

Đề xuất cấu trúc gói, chưa đề xuất giá khi chưa có dữ liệu chi phí:

| Gói | Đối tượng và giá trị chính |
|---|---|
| Spa Khởi động | Một chi nhánh; một luồng nhận khách; trang dịch vụ; CRM và lịch cơ bản; hỗ trợ kích hoạt |
| Spa Tăng trưởng | Nhiều người xử lý; các kịch bản chăm sóc; báo cáo nguồn khách, lịch và doanh thu; hạn mức phù hợp |
| Chuỗi Spa | Phân quyền và báo cáo nhiều chi nhánh; phân phối khách theo năng lực; dịch vụ hỗ trợ phù hợp |

Hỗ trợ thiết lập ban đầu có thể bao gồm rà soát hồ sơ, một dịch vụ, một trang, một kênh và đào tạo người phụ trách. Tách rõ gói phần mềm và dịch vụ vận hành marketing nếu có cung cấp cả hai.

Đợt đầu tuyển 5–10 Spa đúng phân khúc, ưu tiên có người vận hành và đồng ý ghi nhận kết quả. Đây là cỡ pilot đề xuất để học sản phẩm; chưa đủ để khẳng định hiệu quả cho toàn bộ thị trường. Đo cả công hỗ trợ và khả năng trả phí/gia hạn.

**13. Lộ trình triển khai đề xuất theo các cổng nghiệm thu**

Khung tám tuần dưới đây dùng để tổ chức công việc; cần ước lượng lại sau khi chốt phạm vi kỹ thuật, nhân sự và quyền các kênh. Thời gian chờ duyệt/tích hợp nhà cung cấp có thể nằm ngoài khả năng kiểm soát của đội phát triển.

| Giai đoạn | Khoảng thời gian tham khảo | Việc thực hiện | Điều kiện đi tiếp |
|---|---|---|---|
| 1. Chốt thị trường và baseline | Tuần 1 | Phỏng vấn Spa; chọn dịch vụ; định nghĩa kết quả; lập bản đồ khách đi qua công cụ hiện tại | Có nhóm pilot, người xử lý và số liệu nền |
| 2. Thiết kế trải nghiệm Spa | Tuần 2–3 | Nội dung website B2B; menu; Hôm nay; onboarding; trang dịch vụ; prototype chưa nối dữ liệu thật | Chủ Spa/lễ tân làm được các nhiệm vụ chính và hiểu CTA |
| 3. Hoàn thiện hành trình đầu tiên | Tuần 4–5 | Nối và kiểm chứng một nguồn khách với CRM/lịch/payment; cấu hình kịch bản; xử lý lỗi | Kiểm thử luồng chính và các lỗi chặn phát hành PASS; cleanup xác minh |
| 4. Pilot và tối ưu | Tuần 6–8 | Mở theo nhóm nhỏ, theo dõi hằng ngày, hỗ trợ người phụ trách, so cùng cohort và baseline | Quy trình ổn định, số liệu đối soát được, có tín hiệu sử dụng và trả phí |

Sau pilot, quyết định mở rộng từ dữ liệu: hiệu quả trên khách đến/khách mua, chi phí hỗ trợ, biên đóng góp, mức dùng và gia hạn. Trường hợp chỉ khâu tư vấn hoặc dịch vụ chưa hiệu quả, cần sửa đúng chặng trước khi mở thêm tính năng/kênh.

**14. Các kiểm chứng bắt buộc khi chuyển từ tư vấn sang triển khai**

Đây là danh sách nghiệm thu đề xuất; chưa chạy trong lượt tư vấn này.

- Một Lead từ mỗi nguồn pilot xuất hiện đúng tổ chức, đúng người và đúng dịch vụ; không mất attribution cần thiết.
- Webhook hoặc job được gửi lại nhiều lần không tạo nhiều Lead/lịch/tin trùng ngoài contract.
- Nhân viên nhìn thấy khách cần xử lý, nhận việc và hoàn tất mà không phải hiểu thuật ngữ kỹ thuật.
- Form thất bại, kênh mất kết nối hoặc chưa đủ điều kiện gửi đều có trạng thái hành động được; không báo thành công giả.
- Đổi/hủy lịch làm thông báo cũ mất hiệu lực. Nhiều người cùng chọn một slot không nhận xác nhận vượt năng lực.
- Khách trả lời, từ chối hoặc hủy nhận tin làm dừng đúng chuỗi; việc thiết yếu khác được xử lý theo điều kiện của nó.
- Người ngoài không lấy được dữ liệu người khác bằng liên kết xác nhận/đổi hẹn; nhân viên chỉ truy cập phạm vi được phân quyền.
- Payment, hủy/hoàn và dữ liệu test không làm sai khách mua mới, doanh thu và kết quả chiến dịch.
- Trên điện thoại, khách gửi yêu cầu xong hiểu được đó là đã nhận yêu cầu hay đã xác nhận hẹn.
- Người ít quen công nghệ thử các nhiệm vụ bằng quan sát thực tế; không dùng đánh giá của người viết code thay nghiệm thu người dùng.

Khi được giao thực thi, thiết kế expected và dữ liệu trước run, dùng Test Lab cho suite có adapter, tách kết quả test/cleanup, kiểm tra provider bằng sandbox hoặc dữ liệu pilot được phép. Phần chưa có adapter hay chưa được chạy phải giữ trạng thái tương ứng.

**15. AI, dữ liệu và giới hạn vận hành cần đưa vào thiết kế ngay**

AI nên hỗ trợ soạn nội dung, trả lời từ kho tri thức đã duyệt, phân loại nhu cầu, tóm tắt hội thoại và gợi ý việc tiếp theo. Giá, ưu đãi, khung giờ và kết quả thanh toán phải đọc từ nguồn được phê duyệt/cập nhật, không để AI tự bịa.

Những việc cần người phê duyệt: nội dung có phát biểu chuyên môn, chương trình ưu đãi, chiến dịch phát sinh chi phí và tình huống khiếu nại hoặc AI không có thông tin chắc chắn. Nhân viên tiếp quản phải nhận được ngữ cảnh và lý do chuyển.

Khuyến nghị thiết kế dữ liệu:

- Tách thông tin liên hệ và lịch dịch vụ cần thiết khỏi ghi chú chuyên môn hoặc thông tin nhạy cảm.
- Ghi mục đích liên hệ, lựa chọn nhận chăm sóc, kênh phù hợp và lịch sử hủy nhận.
- Quy định quyền xem ảnh/ghi chú, thời hạn lưu và cách xử lý yêu cầu liên quan dữ liệu của khách.
- Tích hợp quảng cáo chỉ gửi dữ liệu được phép đối với tài khoản và loại hình kinh doanh đó; không chuyển nguyên hội thoại, ảnh hay thông tin sức khỏe vào sự kiện tracking.

Meta nêu hạn chế với dữ liệu nhạy cảm trong Business Tools và trách nhiệm của đơn vị tích hợp. Điều kiện áp dụng cần được đối chiếu khi triển khai từng Spa; việc đổi tên sự kiện không tự tạo quyền gửi dữ liệu. [Meta — Data Privacy & Compliance](https://business.facebook.com/business/data-privacy/compliance).

**16. Cách chuyển dần mà kế thừa được nền tảng hiện tại**

- Dùng thông tin ngành trong Business Profile và cấu hình trải nghiệm để chọn menu, thuật ngữ, mẫu và kịch bản mặc định phù hợp.
- Tách thay đổi giao diện/đóng gói khỏi thay đổi dữ liệu nghiệp vụ. Ưu tiên tái sử dụng module và API hiện có.
- Áp dụng trước cho tổ chức pilot. Người đang dùng các nhóm chức năng khác giữ dữ liệu và quyền truy cập tương ứng.
- Lịch sử Lead, Customer, lịch hẹn, payment và attribution cần giữ ID/liên kết; tránh tạo một bộ CRM Spa thứ hai không đồng bộ.
- Nội dung mới đi qua nháp, phê duyệt và xuất bản; cập nhật kết nối/kịch bản có hướng dẫn và khả năng tạm dừng.
- Theo dõi lỗi và phản hồi, có cách trả lại cấu hình giao diện cũ nếu đợt pilot gặp vấn đề.

**17. Những việc nên chuẩn bị ngay sau báo cáo này**

1. Chọn phân khúc Spa đầu tiên và mời 5–10 cơ sở tham gia phỏng vấn/pilot.
2. Chọn một dịch vụ/đề nghị dùng làm hành trình mẫu, ghi lại cách họ nhận khách và chốt lịch hiện tại.
3. Lập baseline: Lead hợp lệ, thời gian phản hồi, lịch xác nhận, khách đến, khách mua, thực thu và chi phí.
4. Viết yêu cầu cho một hành trình khép kín, xác định rõ công việc do người làm và do hệ thống làm.
5. Thiết kế prototype ba màn hình trước: Hôm nay của nhân viên, quy trình tạo chiến dịch/trang dịch vụ của chủ Spa, trang gửi yêu cầu hẹn của khách.
6. Cho chủ Spa và lễ tân thực hiện nhiệm vụ trên prototype; sửa điểm gây hiểu nhầm.
7. Sau khi chốt phạm vi, lập backlog kỹ thuật, Test Design/Test Case và kế hoạch pilot. Chỉ triển khai code ở bước được giao sau đó.

**18. Phân công để kế hoạch có người vận hành**

| Vai trò | Trách nhiệm và đầu ra |
|---|---|
| Chủ sản phẩm AiBeeGo | Chốt phân khúc, mục tiêu, phạm vi bản đầu và quyết định mở rộng từ số liệu pilot |
| Thiết kế/sản phẩm | Prototype ba giao diện, nhãn tiếng Việt, onboarding và quan sát người dùng |
| Phát triển | Tái sử dụng module, nối luồng, xử lý trạng thái và lỗi; ước lượng các phần chưa xác nhận |
| QA | Expected trước run, dữ liệu cô lập, bằng chứng, hồi quy và cleanup; công bố phần còn chưa chạy |
| Chủ Spa pilot | Duyệt dịch vụ/giá/nội dung/ngân sách; bố trí nhân viên; xác nhận điều kiện nguồn lực |
| Người phụ trách tư vấn/lễ tân | Xử lý khách đến hạn, xác nhận hẹn và cập nhật việc đến/không đến; chuyển việc khi cần |
| Người đối soát | Kiểm tra payment, chi phí, hoàn/hủy và số liệu hiệu quả |

Một người có thể đảm nhiệm nhiều vai trò ở Spa nhỏ, nhưng mỗi đầu việc cần một người chịu trách nhiệm rõ. Trong pilot, AiBeeGo nên có đầu mối hỗ trợ kích hoạt và ghi nhận lỗi hằng ngày. Nếu không có người theo sát khách ở phía Spa, các kịch bản tiếp nhận tự động vẫn chưa hoàn thành được quy trình bán dịch vụ.

**19. Các nguồn code đã đối chiếu cho báo cáo**

| Nguồn trong dự án | Cơ sở cho nhận xét |
|---|---|
| [README](../../../README.md) | Mục tiêu gốc của dự án đã nhắc SaaS marketing Spa |
| [Trang chủ](../../../apps/web/src/app/page.tsx) và [màu trang chủ](../../../apps/web/src/components/home/home.module.css) | Thông điệp theo hành trình, nhận diện xanh/cam hiện có |
| [Điều hướng](../../../apps/web/src/config/navigation.ts) | Các nhóm tính năng đang được cấu hình |
| [Schema](../../../packages/database/prisma/schema.prisma) | BusinessProfile.industry, dịch vụ, hồ sơ khách và tài nguyên Spa |
| [Pipeline](../../../apps/api/src/crm/pipeline.service.ts) | Pipeline Spa và SLA mặc định cho khách mới |
| [Lịch hẹn — controller](../../../apps/api/src/appointments/appointments.controller.ts) | Các endpoint lịch nội bộ có đăng nhập |
| [Lịch hẹn — service](../../../apps/api/src/appointments/appointments.service.ts) | Liên kết Lead/Customer, dịch vụ và nguồn lực |
| [Kiểm tra xung đột hẹn](../../../apps/api/src/crm/appointment-conflict.service.ts) | Đã có logic liên quan nhân viên/phòng/giường/thiết bị |
| [Leads](../../../apps/api/src/leads/leads.service.ts) | Tiếp nhận, attribution, SLA và dispatch automation |
| [Automation](../../../apps/api/src/crm/automation-engine.service.ts) | Các loại hành động, queue, điều kiện gửi và log |
| [Messaging eligibility](../../../apps/api/src/messaging/messaging-eligibility.service.ts) | Cơ sở kế thừa việc kiểm tra điều kiện liên hệ |
| [Attribution](../../../apps/api/src/attribution/attribution.service.ts) | Source/touch và đường đọc thực thu từ payment |
| [Public Landing Page](../../../apps/web/src/components/landing-pages/public-landing-page-client.tsx) | Luồng Form public/preview cần kiểm chứng khi phát hành |

Các nhận xét về source là kiểm tra tĩnh có phạm vi. Hiệu quả quảng cáo, quyền nhà cung cấp, tính sẵn sàng production và mức dễ dùng vẫn cần kiểm chứng theo kế hoạch, không được suy ra từ việc tồn tại file hoặc bảng dữ liệu.
