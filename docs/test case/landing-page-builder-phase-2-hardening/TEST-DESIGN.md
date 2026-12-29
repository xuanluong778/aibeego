# Test Design — Giai đoạn 2: hoàn thiện Builder hiện có

Ngày lập: 21/12/2026. Phạm vi được chủ dự án chốt: chỉ đọc code và lập tài liệu kiểm thử; không thêm tính năng, không sửa code, không chạy test, không build/deploy/push.

**Trạng thái tài liệu:** DESIGN ONLY. Mọi case mới là `NOT_RUN`; actual/evidence chưa có; cleanup `NOT_RUN`. Bộ này không kế thừa PASS từ giai đoạn 1. Số case được tính trong [README](README.md) và [CASE-INDEX.csv](CASE-INDEX.csv), không tính iteration/assertion thành case mới.

## 1. Mục tiêu và ranh giới

1. Bảo toàn nội dung, cấu trúc, ID và quan hệ khi người dùng kết hợp các tính năng đang có.
2. Kéo thả đúng đích, phản hồi rõ và đo được độ mượt; hủy thao tác luôn kết thúc sạch.
3. Chỉnh chữ, resize, chọn, kéo phần tử, kéo splitter, scroll và mở panel không tranh quyền xử lý sự kiện.
4. History, autosave, phục hồi nháp, xuất bản và nhiều tab hoạt động nhất quán qua API thật trên môi trường riêng.
5. Giao diện hiện tại dễ hiểu, dễ tìm thao tác và phục hồi sai sót cho người ít quen công nghệ. Giai đoạn này đánh giá bằng test, không chỉnh giao diện.
6. Kiểm chức năng hiện có của thư viện, template, HTML, AI, Form/CRM, preview/public và chatbot được nối với Builder.

Ngoài phạm vi phát triển: Tabs/Stack/Slider tổng quát mới, Lottie, viền/bóng riêng Column chưa có contract, thư viện cloud/global block mới, thay engine hoặc thiết kế lại giao diện. Chỉ kiểm control/entry thực sự có trong snapshot. Không biến mục đề xuất ở báo cáo cũ thành tính năng đang tồn tại.

Module CRM/chatbot/AI được kiểm ở ranh giới Builder và dữ liệu đầu ra liên quan; không tuyên bố bao phủ toàn bộ các sản phẩm đó. DNS, email, webhook, pixel và AI provider dùng sandbox/stub xác định, không tác động dịch vụ hoặc người dùng thật.

## 2. Cơ sở thiết kế

- Yêu cầu trực tiếp của chủ dự án trong lượt này là nguồn phạm vi cao nhất.
- [SOURCE-REVIEW.md](SOURCE-REVIEW.md): vị trí code, contract đang có và các rủi ro suy ra từ việc đọc.
- [SOURCE-SNAPSHOT.json](SOURCE-SNAPSHOT.json): hash file trước khi viết tài liệu; workspace dirty, HEAD không mô tả đủ source local.
- [TEST-DATA.md](TEST-DATA.md): fixture, input chuẩn và dữ liệu biên.
- [CONFLICT-MATRIX.md](CONFLICT-MATRIX.md): xung đột và thứ tự sự kiện phải kiểm.
- [TEST-CASES.md](TEST-CASES.md), [TEST-CASES.json](TEST-CASES.json): bước chạy và expected đã thiết kế trước execution.
- [Test Lab README](../../../scripts/test-lab/README.md), [giai đoạn 1](../landing-page-builder-upgrade-phase-1/TEST-DESIGN.md), [kết quả UX lịch sử](../../reports/landing-page-builder-ux-20261221.md).

Đọc source không xác nhận bundle local/server đang giống source. Lượt chạy sau phải pin commit + dirty diff/hash + image/Build ID + browser + flags + fixtures. Các báo cáo lịch sử chỉ là nguồn hồi quy, không chứng minh bộ LPB2 đã chạy.

## 3. Mô hình trạng thái và đường đi

Chuỗi chính: mở trang → chọn Section/Row/Column/Element → mở kho → xác định đích → chèn/chỉnh/di chuyển → commit transaction → chờ autosave ACK → reload → preview → publish → kiểm public.

Các trạng thái phải phân biệt: idle, selected, inline-editing/IME, drag-armed, dragging, resizing, picker-open, modal-open, saving, uncertain-write, conflict-paused, local-recovery, preview, publishing, archived/read-only, error và disposed. Chuyển thiết bị là trạng thái xem/sửa, không tự sửa dữ liệu.

Với mỗi mutation ghi S0 trước thao tác, S1 sau commit, S2 sau ACK/GET lại, S3 sau reload và S4 sau publish nếu thuộc case. So sánh nội dung chuẩn hóa và tập reference; không chỉ nhìn ảnh hoặc HTTP 200.

## 4. Các lớp kiểm thử

| Lớp | Mục đích | Giới hạn |
| --- | --- | --- |
| Contract/unit | Layout, validation, IDs, clone, recovery decisions | Không chứng minh DOM, HTTP hoặc DB |
| Component + Chromium | Handler thật, native mouse/pointer, geometry, gesture/history | API fixture không chứng minh persistence |
| HTTP + DB test riêng | Autosave/concurrency/tenant/form/version/public snapshots | Không dùng DB website để ghi test |
| Production-bundle test cô lập | Đúng build, parity, interaction trên Next standalone | Fixture vẫn phải được ghi rõ |
| Manual exploratory/UX | Người mới, focus, touch, hành vi trình duyệt và thao tác khó dự đoán | Cần actual và evidence, không tự đánh dấu từ checklist |
| Performance/soak | Latency/frame, heap/listener, lặp thao tác và session dài | Phải ghi máy, tải nền, dữ liệu, phương pháp đo |

## 5. Quy tắc oracle

**O-I — Integrity và phạm vi:** ID duy nhất; mọi Section/Row/Column/form/anchor tham chiếu tồn tại, đúng owner; không vòng lặp/orphan; metadata ngoài thao tác giữ nguyên. Mutation không hợp lệ là atomic: dữ liệu trước/sau bằng nhau. Clone có ID mới và remap nội bộ; move giữ ID. Không bỏ nội dung để đạt validation.

**O-G — Geometry:** tại chiều rộng nội dung W=1200, gap=24, đơn vị track u=(W−11×gap)/12=78. Span s rộng s×u+(s−1)×gap: 6→588, 4→384, 3→282, 8→792px. Chia đều N cột: (W−(N−1)×gap)/N, nên 5 cột =220,8px. Sai số mặc định ≤2 CSS px; so độ rộng hai cột bằng nhau ≤1px. Row con dùng W của vùng nội dung Column cha sau padding, không dùng 1200 toàn trang. Gap=0 phải giữ 0; tổng track/gap không tràn.

**O-D — Drop:** tâm Column xếp dọc; giữa Element chèn đúng thứ tự; cạnh Column chỉ thêm cột khi indicator thể hiện ý định đó; Row mới chỉ khi indicator thể hiện Row. Đích cột con rỗng không rơi sang Section. Cột/Row khóa không fallback. Đặt rõ tọa độ bằng rect + offset và ghi lại indicator, resolver target, spec cuối. Payload sidebar, block reorder, item reorder không dùng lẫn. Native mouse drag bắt buộc cho smoke; dispatch DragEvent chỉ là bằng chứng handler bổ sung.

**O-H — History:** một gesture/add/preset/apply thành một transaction; cancel/no-op không tạo lịch sử mutation; Undo/Redo khôi phục cả cấu trúc, nội dung, style, ID và reference. Nhập IME không mất dấu. Ctrl/Cmd+Z trong input theo contract Builder hiện hành; không áp oracle native-input undo trái với code/yêu cầu dự án.

**O-S — Save:** ACK phải khớp requestId/clientRevision đã gửi. Timeout hoặc mạng lỗi không báo đã lưu. Retry uncertain-write giữ cùng request/body; sửa mới xếp sau receipt. Stale hiện tại có thể HTTP 200 với `rejected:true, reason:STALE_REVISION`: đây là từ chối, không phải save thành công. Không ghi đè tab khác bằng cách tự tăng revision. Reload lấy đúng nội dung đã ACK; local recovery chỉ áp dụng theo baseRevision/content contract.

**O-P — Publish/preview:** flush edit + đợi autosave trước publish; draft chưa publish không đổi public. Version, snapshot và revision nhất quán. Cache refresh lỗi có thông báo riêng, không phủ nhận publish đã commit hoặc báo public chắc chắn mới. Draft preview không index, không ghi analytics/lead thật; public page được kiểm trên tenant/DB test riêng.

**O-R — Responsive:** base/Desktop → Tablet → Mobile theo từng thuộc tính được hỗ trợ; reset xóa override. Layout breakpoint 767/768 và 1023/1024 khác ngưỡng shell/drawer 1279/1280. Device switcher không đồng nghĩa resize cửa sổ. So canvas/preview/public ở cùng viewport hiệu dụng, cùng nội dung/font/media; giữ 0/false/transparent. Không yêu cầu override cho thuộc tính Column chưa có schema.

**O-M — Media/text:** ảnh thuần trong Column giữ tỷ lệ tự nhiên theo style đã chọn, mặc định không biến thành card tên UUID; `cover` có thể crop, `contain` phải giữ đủ ảnh. Tỷ lệ sai số ≤3% sau decode. Text giữ tiếng Việt, newline và link; căn giữa/phải đo vùng text/khung thực, không suy từ riêng class CSS. Drag không thay font size, resize width không vô tình scale font.

**O-X — Isolation:** đúng tenant/quyền; không rò dữ liệu/secret trong spec public/log; provider side effects chỉ tới stub thuộc run. Auth/permission/functionality tests dùng thư viện và luồng hiện hữu, không tìm cách phá cơ chế mật mã.

**O-C — Cleanup:** assertion và cleanup là hai kết quả riêng. Chỉ gọi lượt chạy thành công khi assertion bắt buộc PASS và cleanup PASS. Cleanup UNKNOWN/FAILED không được đổi thành PASS vì trang còn trả HTTP 200.

## 6. Chất lượng kéo thả và ổn định

**O-PERF** là oracle đo lường của mục này; không lấy screenshot hoặc cảm nhận thay timing/frame/trace.

Các ngưỡng dưới là **mục tiêu nghiệm thu đề xuất của đợt 2**, chưa đo và chưa chứng nhận code đạt. Chốt phiên bản oracle + cấu hình máy trước execution; không nới ngưỡng sau khi xem actual để đạt PASS.

| Phép đo | Dữ liệu và cách lấy | Mục tiêu đề xuất |
| --- | --- | --- |
| Pointer → visual update | 30 drag × 2 giây, performance mark + frame rect; không sleep giả để che stall | p95≤50ms máy chuẩn; p95≤100ms profile CPU chậm ×4 |
| Frame interval trong drag | rAF trong đúng cửa sổ gesture, cùng refresh rate, không gồm thời gian chờ API | p95≤32ms trang chuẩn; ≤50ms F80; không freeze giao diện liên tục >200ms |
| Commit sau pointerup | 30 lần, từ pointerup đến spec/DOM ổn định | p95≤200ms; đúng một commit mutation mỗi gesture |
| Chọn node | 30 mẫu F80 sau warmup | p95≤300ms, không mẫu >1500ms |
| Mở Builder | cold/warm tách riêng, API test đáp ứng ≤200ms | warm≤3s; cold F80≤15s; lỗi font/media phải có thông tin riêng |
| Soak | 200 mutation + 20 lần vào/ra editor, đo sau idle + GC nếu công cụ hỗ trợ | 0 crash/unhandled error/data mismatch; heap tăng ≤max(20%,20MiB) so baseline sau warmup |
| Network/save | throttle 2s RTT, disconnect/timeout rồi reconnect theo kịch bản | không mất/ghi đè dữ liệu; phản ánh trạng thái thật, UI vẫn thao tác được |

Nếu không đo được heap/GC/latency trên browser đã chọn thì ghi BLOCKED_METRIC cho phép đo đó; không suy PASS từ “cảm giác mượt”. Run có tải nền cạnh tranh phải lưu thông số và tách nhóm so sánh, không xóa kết quả thất bại. Chụp video/trace khi kiểm smooth; ảnh tĩnh không đủ.

## 7. Giao diện cho người ít quen công nghệ

Kiểm các control hiện có, không yêu cầu màn hình hoặc nút tính năng mới. Mục tiêu đề xuất:

- Hành động chính tìm thấy bằng nhãn tiếng Việt hoặc tooltip/focus rõ; phân biệt thêm Section với thêm vào Column; luôn nhìn được đích chèn.
- Sidebar tại 320px và zoom trình duyệt 100%/125%/150% không cuộn ngang hoặc cắt nút chính; toolbar không che text/resize/drop target. Nút chính mục tiêu vùng bấm ≥44×44px; control nhỏ phải có vùng hit tương đương hoặc được ghi nhận là UX issue.
- Người dùng có thể hoàn thành bằng click và menu hiện có khi khó kéo. Không bắt buộc họ biết CSS, ID, breakpoint hoặc JSON để làm tác vụ cơ bản.
- 5 người tham gia tự xác nhận ít dùng công cụ thiết kế; 8 task tại TEST-DATA. Ghi từng bước, số lần bấm nhầm, trợ giúp, hoàn thành, thời gian và đánh giá dễ dùng 1–7; không lấy ý kiến của người viết code thay người dùng.
- Mục tiêu: ≥4/5 người hoàn thành từng task cơ bản không cần hướng dẫn trực tiếp; 100% không mất dữ liệu sau sửa sai; median task tạo 2 cột + thêm Text ≤3 phút; điểm dễ dùng median≥5/7. Nếu không có người tham gia, ghi NOT_RUN, không dùng review source để cho PASS.
- Phát hiện nhãn khó hiểu, menu sâu, focus mất hoặc lỗi báo không hành động được được ghi đề xuất cải thiện UI; không sửa trong lượt lập tài liệu này.

## 8. Ma trận nền tảng và dữ liệu

- Browser chính: Chromium Chrome và Edge trên Windows, ghi phiên bản thực khi chạy; Firefox/Safari kiểm tương thích nếu thuộc tập browser được dự án hỗ trợ. Không ghi “latest” mà thiếu version.
- Viewport: 1720×1050, 1366×768, shell 1279/1280px, effective canvas 1200/1024/1023/768/767/390/360px. Mobile thực/touch cho luồng click và pointer đã hỗ trợ; không mặc định HTML5 drag desktop hoạt động trên mọi điện thoại.
- Zoom: browser 100/125/150%; canvas 50/75/100% khi điều khiển hiện có cho phép; ghi scale thực từ DOM.
- Dữ liệu: trống, legacy, 2 cột, 3 cấp cột con, native content, mixed flow/free, đủ 80 block, 41 Row, ảnh tải chậm/lỗi, hai tenant, nhiều tab, version/template/HTML.
- Catalog: mỗi 17 block type có case riêng; parameter sweep mọi preset/variant đang hiển thị được chụp vào manifest. 100 Section-library legacy là một tập riêng theo contract catalog; các mẫu/native/API bổ sung phải có manifest riêng. Không coi 17 case type là đã kiểm mọi template.

## 9. Setup, teardown và baseline

**CL-UI:** context/profile tạm riêng, mock auth/API/provider, ghi S0 và website baseline trước test; finally đóng context/browser, dọn fixture server/port/container/thư mục có ownership, so lại baseline. Test Lab web server được giữ để xem báo cáo; cổng fixture của test phải đóng.

**CL-DB:** DB/Redis/uploads/storage/network riêng theo runId; trước seed ghi số lượng/ID/hash các sentinel không thuộc run. Seed tenant A/B, page và các liên kết cần thiết. Chỉ xóa dữ liệu/assets/job/cache do run sở hữu theo thứ tự FK; xác nhận không còn hàng/job/request đang pending và sentinel giữ nguyên. Không restore đè DB website. Không xác minh được cleanup thì ghi UNKNOWN/FAILED và giữ evidence.

**CL-EXT:** provider/DNS/webhook/mail/pixel/chatbot sandbox, egress allowlist và counter; dọn queued job/upload/receipt do run tạo, đối chiếu counter và log đã che secret. Tích hợp không có sandbox/adapter là BLOCKED, không gọi endpoint thật để “thử”.

**CL-UX:** context và page test riêng, đồng ý ghi hình, mã người tham gia vô danh, không dùng tài khoản/lead thật; lưu evidence rồi dọn theo CL-UI hoặc CL-DB tương ứng.

**CL-PERF:** thêm idle/GC/observer baseline, finally bỏ instrumentation, cancel rAF/listener/trace, so heap/listener + tài nguyên. Không dùng reload để che leak mà không ghi rõ.

Fixture phải được validation trước run và được đóng băng cùng expected. Fixture lỗi không được “sửa cho PASS” giữa các iteration; tạo revision thiết kế/fixture mới kèm lý do và giữ run cũ.

## 10. Cách ghi kết quả và kế hoạch tự động hóa

Namespace `LPB2-Sxx-TCxxx` độc lập với LPB1/LP04/618/688; không sửa tổng/trạng thái của bộ cũ. Mỗi case có setup/input/expected, các bước, oracle, actual/evidence, teardown và hai trạng thái Test/Cleanup.

Actual phải là giá trị đo/đọc thật: danh sách ID, parentColId, rowRef, số block/column, rect, computed styles, revision/request receipt, HTTP + JSON, DB snapshot, lỗi console, frame/timing và hash file. Không ghi lại expected vào ô actual. Với case tham số chức năng, lưu từng iteration và kết luận case chỉ PASS khi tất cả iteration bắt buộc PASS. Riêng phép đo percentile và nghiên cứu người dùng dùng quy tắc tổng hợp đã chốt trước (p95 hoặc ≥4/5), vẫn ghi mọi sample/participant thất bại trung thực; không sửa sample để đạt ngưỡng.

Tất cả ID LPB2 hiện **chưa có adapter đầy đủ**. Các adapter hiện hữu chỉ là ứng viên tái sử dụng, ghi tại CASE-INDEX; phải xác minh mapping assertion trước khi nhận coverage. Không gọi `run.cjs LPB2-...` vì chưa có suite tương ứng.

Sau khi được giao thực thi, mọi suite đã có adapter chạy bằng `node scripts/test-lab/run.cjs <suite>` với `TEST_LAB_PORT` theo README. Adapter LPB2 còn thiếu cần công việc riêng sau lượt tài liệu này. Manual UX cũng cần kết quả từng case và đưa vào báo cáo web Test Lab bằng luồng ingest/adapter được xác minh; hiện chưa thiết lập luồng đó, không tạo báo cáo PASS giả.

Trạng thái Test: NOT_RUN/PASS/FAILED/BLOCKED; trạng thái Cleanup: NOT_RUN/PASS/FAILED/UNKNOWN. Lý do BLOCKED như ENV/ADAPTER/ORACLE/PROVIDER/METRIC/USER_STUDY phải tách riêng. Log lỗi setup/cleanup vẫn giữ được dữ liệu input và các bước đã làm.

## 11. Ưu tiên và điều kiện nghiệm thu

P0: mất/ghi đè dữ liệu, sai owner/tenant, sai đích chèn, vi phạm khóa, orphan, sai publish/lead/action. P1: thao tác cơ bản, responsive, performance, khả năng sửa sai và UX cản trở. P2: polish không cản việc hoàn thành, vẫn phải có disposition nếu chưa đạt.

Thứ tự chạy dự kiến: pin baseline → contract/validation → insert/tree/layout → native drag/inline/resize/lock → history → save/recovery HTTP thật → libraries/template/HTML → public/publish/version/form/AI → responsive + conflict matrix → perf/soak → người mới → regression cuối.

Exit: mỗi case/iteration bắt buộc có actual/evidence hoặc disposition rõ; mọi P0 PASS; không còn lỗi High/Critical chưa xử lý; P1 còn lại có quyết định nghiệm thu rõ; contract mở phải được chốt; mọi cleanup xác minh PASS; public/template/legacy/tenant/CRM và browser mục tiêu đạt phạm vi đã chốt. NOT_RUN/BLOCKED không phải PASS. Không hứa “không bao giờ có lỗi” chỉ từ một tập kiểm thử hữu hạn.

## 12. Điểm cần chốt trước khi execution

1. D01: `rowLayoutDisabled` chặn thay đổi cấu trúc chắc chắn; phạm vi khóa cả gap/style còn khác biệt với báo cáo cũ. Case riêng dùng OPEN_CONTRACT cho gap; không lấy hành vi hiện tại làm expected để che BUG-011.
2. D02: xác nhận cấu hình máy và ngưỡng UX/performance đề xuất ở mục 6–7 trước khi đo; giữ nguyên sau khi chạy.
3. D03: pin danh sách preset/variant/API catalog và browser hỗ trợ; liệt kê các iteration thay vì tự gọi toàn bộ là đã phủ.
4. D04: xác nhận provider stub/DB test/ingest manual Test Lab. Chưa có thì trường hợp phụ thuộc ghi BLOCKED khi thực thi, không chạy trên dữ liệu website.
5. D05: submit từ Form DOM public cũ sau khi bản publish thay/xóa Form. Cần chốt quy tắc chấp nhận/từ chối và CRM route theo version trước assertion chính của S20-TC014. Các invariant tenant/không thành công giả vẫn bắt buộc; không tự chọn một outcome sau khi nhìn actual.
