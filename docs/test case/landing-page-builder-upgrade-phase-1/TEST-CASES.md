# Test Cases — Landing Page Builder: đợt nâng cấp 1

**Kết quả mới nhất:** [sáu lỗi P1 đã kiểm riêng và regression P0](P1-FIX-RESULTS.md). Các probe/nhóm PASS không được tự đổi thành PASS cho case chưa chạy đủ bước.

**Bản sửa P0:** xem [bằng chứng trước/sau và các nhóm đã chạy](P0-FIX-RESULTS.md). Giữ Actual/NOT_RUN của những case chưa được chạy đủ bước.

**Kiểm chứng sau thay đổi code:** xem [PHASE1-RECHECK.md](PHASE1-RECHECK.md). Bằng chứng mới là kiểm tra từng phần; không thay các ô NOT_RUN của case đầy đủ bằng kết quả PASS của một nhóm/probe.

Phiên bản1.0 · 19/12/2026 · [Test Design/contract/fixture/cleanup](TEST-DESIGN.md) · [Báo cáo nguồn](../../reports/landing-page-builder-upgrade-analysis-20261219.md).

**Cập nhật rà soát 20/12/2026:** xem [11vấnđề cần xử lý, các điểm thiếu và test cần bổ sung](PHASE1-REVIEW.md), [độ phủ của từng case và mã lỗi liên quan](COVERAGE-REVIEW.csv). Đã có adapter Phase1 phủ một phần; chưa chạy đầy đủ toàn bộ bước của72case. Các ô Actual/NOT_RUN gốc được giữ để tránh chuyển kết quả nhóm test thành PASS từngcase. Những mô tả “chưa có adapter mới” trong snapshot19/12 cần đọc cùng mapping cập nhật này.

**72 case duy nhất, 9 suite: 62 P0 và10 P1. Tất cả CHƯA CHẠY (NOT_RUN); chưa có adapter mới cho bộ case này.** Mọi Actual/Result/cleanup dưới đây là ô chờ thực thi, không phải bằng chứng PASS. Chỉ viết tài liệu; không sửa code, build/deploy/push hay dữ liệu website.

## Quy ước bắt buộc trước khi chạy

- Đọc Test Design, đặc biệt D01–D08, O-GRID/O-RESP/O-DATA, fixture và setup/teardown chung. Tất cả case kế thừa các bước đó. Contract là đề xuất thiết kế có version, phải xác định trước chạy; không lấy actual để sửa oracle.
- Mỗi case/iteration tạo bản fixture riêng trong môi trường cô lập. Alias A/B/C/Row/Column là nhãn logic map sang ID thực, không dùng chúng như JSON schema giả.
- Setup cụ thể của case áp dụng lên fixture trước khi chụp S0. Đường API test dùng endpoint thật đã có; cấu hình test mới chưa triển khai thì BLOCKED. Không thử trên DB/page người dùng thật.
- Mỗi step phải ghi input thực, actual (rect/ID/span/order/status/revision/payload), PASS/FAILED/BLOCKED và evidence. Các chuỗi <runId> được thay bằng giá trị thật trong log.
- Case tham số gồm nhiều iteration. Tạo lại baseline cho từng iteration; ghi expected/actual từng giá trị, một iteration FAILED thì case FAILED. Số iteration/assertion không phải số case mới.
- Automation coverage hiện tại của mỗi case mới là **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**. “E2E/API/HARNESS” dưới đây là lớp kiểm dự kiến, không phải tuyên bố đã có script.
- Nếu dùng adapter regression cũ, lưu runId và nêu rõ phần nó phủ. Không lấy việc validator tài liệu chạy xong làm PASS tính năng.
- Trong finally luôn chạy cleanup profile + baseline check kể cả assertion lỗi. Có DBwrite thì nâng lên CL-DB; không restore đè DB website. Chỉ SUCCESS khi assertion bắt buộcPASS và cleanupPASS.

## Mục lục case

| Case | Ưu tiên | Tên | Fixture | Thực thi |
|---|---|---|---|---|
| [LPB1-S01-TC001](#lpb1-s01-tc001) | P0 | Thêm Section đầu tiên từ tab Section | F0 | NOT_RUN |
| [LPB1-S01-TC002](#lpb1-s01-tc002) | P1 | Nút Add cuối danh sách dài | FLONG | NOT_RUN |
| [LPB1-S01-TC003](#lpb1-s01-tc003) | P0 | Chèn Text vào đúng Column bằng click | FBASE | NOT_RUN |
| [LPB1-S01-TC004](#lpb1-s01-tc004) | P0 | Thêm Section phía dưới khác với thêm vào Section | FBASE | NOT_RUN |
| [LPB1-S01-TC005](#lpb1-s01-tc005) | P0 | Chèn ảnh qua Media đúng target | FBASE | NOT_RUN |
| [LPB1-S01-TC006](#lpb1-s01-tc006) | P0 | Hủy picker không sửa dữ liệu | FBASE | NOT_RUN |
| [LPB1-S01-TC007](#lpb1-s01-tc007) | P0 | Target bị xóa/khóa khi picker đang mở | FBASE | NOT_RUN |
| [LPB1-S01-TC008](#lpb1-s01-tc008) | P1 | Nút Add khi chưa chọn và khi đang chọn Element | FBASE | NOT_RUN |
| [LPB1-S02-TC001](#lpb1-s02-tc001) | P0 | Các preset 1/2/3/4 cột bằng nhau | FGRID | NOT_RUN |
| [LPB1-S02-TC002](#lpb1-s02-tc002) | P0 | Preset trái lớn và phải lớn | FGRID | NOT_RUN |
| [LPB1-S02-TC003](#lpb1-s02-tc003) | P0 | Span từ 1 đến 12 và wrap | FGRID | NOT_RUN |
| [LPB1-S02-TC004](#lpb1-s02-tc004) | P0 | Span không hợp lệ bị chặn rõ ràng | FGRID | NOT_RUN |
| [LPB1-S02-TC005](#lpb1-s02-tc005) | P0 | Chia đều 2→3→4→5 giữ tương thích | FEQUAL | NOT_RUN |
| [LPB1-S02-TC006](#lpb1-s02-tc006) | P0 | Row có đủ 12 Column và thêm Column thứ13 | FGRID | NOT_RUN |
| [LPB1-S02-TC007](#lpb1-s02-tc007) | P0 | Kéo ranh giới 6/6 thành 8/4 và hủy | FGRID | NOT_RUN |
| [LPB1-S02-TC008](#lpb1-s02-tc008) | P0 | Giảm preset 3 cột có nội dung thành2 | FREDUCE | NOT_RUN |
| [LPB1-S03-TC001](#lpb1-s03-tc001) | P0 | Tree phản ánh quan hệ và số Section | FBASE | NOT_RUN |
| [LPB1-S03-TC002](#lpb1-s03-tc002) | P0 | Tree chọn đúng text field trong native item | FLEGACY | NOT_RUN |
| [LPB1-S03-TC003](#lpb1-s03-tc003) | P0 | Canvas đồng bộ tree và mở tổ tiên | FBASE | NOT_RUN |
| [LPB1-S03-TC004](#lpb1-s03-tc004) | P1 | Giữ trạng thái mở/đóng và vị trí cuộn | FLONG | NOT_RUN |
| [LPB1-S03-TC005](#lpb1-s03-tc005) | P1 | Đổi tên node không đổi ID và nội dung | FBASE | NOT_RUN |
| [LPB1-S03-TC006](#lpb1-s03-tc006) | P0 | Trạng thái ẩn và khóa theo node thật | FBASE | NOT_RUN |
| [LPB1-S03-TC007](#lpb1-s03-tc007) | P0 | Di chuyển bằng menu và giữ ID | FBASE | NOT_RUN |
| [LPB1-S03-TC008](#lpb1-s03-tc008) | P0 | Chặn container vào chính hậu duệ | FBASE | NOT_RUN |
| [LPB1-S04-TC001](#lpb1-s04-tc001) | P0 | Drop giữa Column tạo stack | FBASE | NOT_RUN |
| [LPB1-S04-TC002](#lpb1-s04-tc002) | P0 | Drop giữa hai Element giữ vị trí chính xác | FSTACK | NOT_RUN |
| [LPB1-S04-TC003](#lpb1-s04-tc003) | P0 | Side drop tạo cột sibling, không chia lồng | FNATIVE | NOT_RUN |
| [LPB1-S04-TC004](#lpb1-s04-tc004) | P0 | Drop trên/dưới Row tạo hàng mới | FBASE | NOT_RUN |
| [LPB1-S04-TC005](#lpb1-s04-tc005) | P0 | Drop ngoài Section tạo Section trước/sau | FBASE | NOT_RUN |
| [LPB1-S04-TC006](#lpb1-s04-tc006) | P0 | Hủy drag và ghost click | FBASE | NOT_RUN |
| [LPB1-S04-TC007](#lpb1-s04-tc007) | P1 | Zoom/scroll không làm lệch drop target | FLONG | NOT_RUN |
| [LPB1-S04-TC008](#lpb1-s04-tc008) | P0 | Flow/free và khóa tổ tiên | FFREE | NOT_RUN |
| [LPB1-S05-TC001](#lpb1-s05-tc001) | P0 | Chèn Row/Element là một bước Undo | FBASE | NOT_RUN |
| [LPB1-S05-TC002](#lpb1-s05-tc002) | P0 | Typing/resize gom giao dịch và flush trước Undo | FGRID | NOT_RUN |
| [LPB1-S05-TC003](#lpb1-s05-tc003) | P0 | Save/reload giữ empty Column và IDs | FGRID | NOT_RUN |
| [LPB1-S05-TC004](#lpb1-s05-tc004) | P0 | Xóa Element cuối giữ Column và placeholder | FGRID | NOT_RUN |
| [LPB1-S05-TC005](#lpb1-s05-tc005) | P0 | Offline, save lỗi và retry không mất bản nháp | FBASE | NOT_RUN |
| [LPB1-S05-TC006](#lpb1-s05-tc006) | P0 | Hai tab revision conflict không ghi đè | FBASE | NOT_RUN |
| [LPB1-S05-TC007](#lpb1-s05-tc007) | P0 | Publish flush bản mới nhất, sửa draft không đổi public | FBASE | NOT_RUN |
| [LPB1-S05-TC008](#lpb1-s05-tc008) | P0 | Lỗi publish không báo thành công và không phá version | FBASE | NOT_RUN |
| [LPB1-S06-TC001](#lpb1-s06-tc001) | P0 | Responsive preset4 cột | FRESP | NOT_RUN |
| [LPB1-S06-TC002](#lpb1-s06-tc002) | P0 | Sát breakpoint và viewport public thật | FRESP | NOT_RUN |
| [LPB1-S06-TC003](#lpb1-s06-tc003) | P0 | Responsive override và reset inheritance | FGRID | NOT_RUN |
| [LPB1-S06-TC004](#lpb1-s06-tc004) | P0 | Giữ giá trị 0/false/transparent | FGRID | NOT_RUN |
| [LPB1-S06-TC005](#lpb1-s06-tc005) | P0 | Text dài/ảnh lớn trong cột hẹp | FOVERFLOW | NOT_RUN |
| [LPB1-S06-TC006](#lpb1-s06-tc006) | P1 | Inspector/theme hiện tại và Column control cơ bản | FBASE | NOT_RUN |
| [LPB1-S06-TC007](#lpb1-s06-tc007) | P1 | Panel không tràn ở màn nhỏ và nhãn Việt | FBASE | NOT_RUN |
| [LPB1-S06-TC008](#lpb1-s06-tc008) | P0 | Thứ tự đọc/focus sau responsive wrap | FREDUCE | NOT_RUN |
| [LPB1-S07-TC001](#lpb1-s07-tc001) | P0 | Biên79→80 và từ chối81 block | F79 | NOT_RUN |
| [LPB1-S07-TC002](#lpb1-s07-tc002) | P0 | Thêm nhiều block/preset vượt hạn mức là atomic | F79 | NOT_RUN |
| [LPB1-S07-TC003](#lpb1-s07-tc003) | P0 | Nhân bản Section nhiều con vượt hạn mức | F79 | NOT_RUN |
| [LPB1-S07-TC004](#lpb1-s07-tc004) | P0 | Xóa Section và Undo không orphan | FBASE | NOT_RUN |
| [LPB1-S07-TC005](#lpb1-s07-tc005) | P0 | Duplicate Row/Section remap đúng references | FREDUCE | NOT_RUN |
| [LPB1-S07-TC006](#lpb1-s07-tc006) | P0 | Xóa target đang được chọn và stale action | FBASE | NOT_RUN |
| [LPB1-S07-TC007](#lpb1-s07-tc007) | P0 | Layout malformed và cross-section reference | FBASE | NOT_RUN |
| [LPB1-S07-TC008](#lpb1-s07-tc008) | P0 | Ẩn không xóa; khóa áp dụng mọi entry point | FBASE | NOT_RUN |
| [LPB1-S08-TC001](#lpb1-s08-tc001) | P0 | Legacy/template/native không đổi khi chưa opt-in | FLEGACY | NOT_RUN |
| [LPB1-S08-TC002](#lpb1-s08-tc002) | P0 | Flow/free và resize regression đã có | FFREE | NOT_RUN |
| [LPB1-S08-TC003](#lpb1-s08-tc003) | P0 | HTML import legacy tiếp tục cách ly | FHTML | NOT_RUN |
| [LPB1-S08-TC004](#lpb1-s08-tc004) | P0 | Clone template có layout mới độc lập | FREDUCE | NOT_RUN |
| [LPB1-S08-TC005](#lpb1-s08-tc005) | P0 | Export/import pack round trip layout | FREDUCE | NOT_RUN |
| [LPB1-S08-TC006](#lpb1-s08-tc006) | P0 | Rollback hoặc flag off không phá cột5..12 | FGRID | NOT_RUN |
| [LPB1-S08-TC007](#lpb1-s08-tc007) | P0 | Tenant isolation với draft/layout/template | FTENANT | NOT_RUN |
| [LPB1-S08-TC008](#lpb1-s08-tc008) | P0 | Form/lead/tracking sau move và duplicate | FFORM | NOT_RUN |
| [LPB1-S09-TC001](#lpb1-s09-tc001) | P0 | Tạo bố cục bằng bàn phím, không cần drag | F0 | NOT_RUN |
| [LPB1-S09-TC002](#lpb1-s09-tc002) | P0 | Resize Column bằng bàn phím và numeric input | FGRID | NOT_RUN |
| [LPB1-S09-TC003](#lpb1-s09-tc003) | P1 | Search tiếng Việt/alias và không có tile giả | FBASE | NOT_RUN |
| [LPB1-S09-TC004](#lpb1-s09-tc004) | P0 | Không rò editor chrome và style ra public/shell | FBASE | NOT_RUN |
| [LPB1-S09-TC005](#lpb1-s09-tc005) | P0 | Không thực thi mã qua nhãn/layout input mới | FBASE | NOT_RUN |
| [LPB1-S09-TC006](#lpb1-s09-tc006) | P1 | Hiệu năng tree/select/drag so với baseline | FLONG | NOT_RUN |
| [LPB1-S09-TC007](#lpb1-s09-tc007) | P1 | Listener/observer cleanup khi mở/đóng editor | FBASE | NOT_RUN |
| [LPB1-S09-TC008](#lpb1-s09-tc008) | P0 | Lỗi assertion vẫn cleanup; báo cáo tách test và cleanup | FHARNESS | NOT_RUN |

## Suite LPB1-S01 — Thêm phần tử theo ngữ cảnh

### LPB1-S01-TC001

**Thêm Section đầu tiên từ tab Section**

- Ưu tiên: **P0**. Truy vết: `ADD-01;QA-N01`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **F0**. Setup riêng: Mở trang trống, chưa có Section do người dùng thêm.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Mở tab Section bằng chuột. | Có nút + Thêm phần tử, không yêu cầu kéo thả. | CHƯA CHẠY | NOT_RUN |
| 2 | Bấm nút; chọn Thêm Section và mẫu phần trống một lần. | Có đúng 1 Section mới; được chọn và hiển thị trên canvas/tree. | CHƯA CHẠY | NOT_RUN |
| 3 | Kiểm dữ liệu và Undo một lần. | Delta đúng một Section; Undo trở lại trạng thái F0. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S01-TC002

**Nút Add cuối danh sách dài**

- Ưu tiên: **P1**. Truy vết: `ADD-01;QA-N01`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FLONG**. Setup riêng: Mở trang dài với 20 Section hợp lệ.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Mở tab Section, cuộn danh sách xuống cuối. | Nút + Thêm phần tử tìm được trong vùng cuộn; toolbar/Inspector không che nút. | CHƯA CHẠY | NOT_RUN |
| 2 | Chọn thêm Section phía dưới Section cuối. | Chỉ có 1 Section mới ở cuối; danh sách và canvas chọn cùng Section. | CHƯA CHẠY | NOT_RUN |
| 3 | Quay lại tab Section sau khi xem Inspector. | Vị trí cuộn/lựa chọn được giữ hợp lý, không mất node. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S01-TC003

**Chèn Text vào đúng Column bằng click**

- Ưu tiên: **P0**. Truy vết: `ADD-02;QA-N02`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: Section B có Row RB1 6/6; cột B2 đang rỗng.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Bấm + của B2. | Kho ghi đích B › RB1 › B2. | CHƯA CHẠY | NOT_RUN |
| 2 | Click Văn bản, chọn đoạn văn và nhập T-NEW-B2. | Có đúng 1 Text tương ứng trong B2; không tạo cột/Section mới. | CHƯA CHẠY | NOT_RUN |
| 3 | Đọc tree/model và lựa chọn canvas. | Text mới được chọn đúng field; Section A và B1 giữ nguyên nội dung/ID. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S01-TC004

**Thêm Section phía dưới khác với thêm vào Section**

- Ưu tiên: **P0**. Truy vết: `ADD-02;QA-N02`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: Chọn Section B.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Mở menu + của B; chọn Thêm Section phía dưới; chọn phần trống. | Section mới là sibling giữa B và C, không thành Element của B. | CHƯA CHẠY | NOT_RUN |
| 2 | Undo; chọn Thêm phần tử trong B và nhập IN-B-END. | Chỉ thêm nội dung ở cuối vùng nội dung B theo contract; số Section cấp cao không tăng. | CHƯA CHẠY | NOT_RUN |
| 3 | Kiểm thứ tự và một lần Undo. | Thứ tự cũ phục hồi đầy đủ; không có orphan layout. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S01-TC005

**Chèn ảnh qua Media đúng target**

- Ưu tiên: **P0**. Truy vết: `ADD-02;QA-N03`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: B2 rỗng; Media fixture media-a.svg tồn tại tại test origin.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Mở + B2, chọn Ảnh. | Picker giữ target B2 và không gọi Media/provider thật. | CHƯA CHẠY | NOT_RUN |
| 2 | Chọn media-a.svg một lần. | Một ảnh mới trong B2; URL/alt đúng fixture; không có ảnh mới ở A. | CHƯA CHẠY | NOT_RUN |
| 3 | Lưu, reload và chọn ảnh từ tree. | Ảnh giữ đích và chọn đúng Image Inspector. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S01-TC006

**Hủy picker không sửa dữ liệu**

- Ưu tiên: **P0**. Truy vết: `ADD-03;QA-N03`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: Ghi snapshot trước mở picker và số request save.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Mở + B2 → Ảnh rồi bấm Hủy. | Không tạo block, Row, Column hoặc request save do thay đổi nội dung. | CHƯA CHẠY | NOT_RUN |
| 2 | Mở lại → Ảnh rồi Escape. | Đóng picker theo cấp; snapshot và dirty state về như trước. | CHƯA CHẠY | NOT_RUN |
| 3 | Bấm + B1, thêm Text CANCEL-RETRY. | Text vào B1; không dùng lại target B2 đã hủy. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S01-TC007

**Target bị xóa/khóa khi picker đang mở**

- Ưu tiên: **P0**. Truy vết: `ADD-03;QA-N12`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: Dùng hook fixture cập nhật draft hợp lệ qua command, không sửa DOM giả.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Mở picker tại B2; fixture xóa B trước khi trả lựa chọn media. | Chưa chèn media; target không còn hợp lệ. | CHƯA CHẠY | NOT_RUN |
| 2 | Trả lựa chọn media-a.svg. | Báo target không còn tồn tại; không chèn ở Section khác, không orphan; draft sau xóa giữ nguyên. | CHƯA CHẠY | NOT_RUN |
| 3 | Reset FBASE; lặp lại nhưng khóa B khi picker mở. | Chèn bị chặn bởi lock; không thay spec hoặc autosave nội dung. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S01-TC008

**Nút Add khi chưa chọn và khi đang chọn Element**

- Ưu tiên: **P1**. Truy vết: `ADD-02;QA-N02`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: Có A,B,C; chưa chọn node.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Bấm Add cuối tab; chưa chọn Section. | UI yêu cầu chọn đích hoặc Thêm Section; chưa sinh node. | CHƯA CHẠY | NOT_RUN |
| 2 | Chọn rõ B2 và thêm Text TARGET-B2. | Một Text tại B2; đường dẫn đích khớp. | CHƯA CHẠY | NOT_RUN |
| 3 | Chọn Text T-A của A; bấm Add cuối tab. | Đích đề xuất theo lựa chọn A được hiển thị, không lấy B2 từ thao tác trước. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

## Suite LPB1-S02 — Lưới 12 phần và preset

### LPB1-S02-TC001

**Các preset 1/2/3/4 cột bằng nhau**

- Ưu tiên: **P0**. Truy vết: `GRID-01;QA-N04`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FGRID**. Setup riêng: Row content box W=1200 CSS px, gap ngang 24px; bỏ padding/border khỏi vùng đo.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Tạo lần lượt preset 12;6+6;4+4+4;3+3+3+3 trên các bản fixture riêng. | Số cột 1/2/3/4; model span tương ứng; Row mới không có Element giả. | CHƯA CHẠY | NOT_RUN |
| 2 | Đo rect từng cột ở Desktop scale=1. | Width tương ứng 1200;588;384;282px, sai số ≤1 CSS px; cùng hàng; không overflow. | CHƯA CHẠY | NOT_RUN |
| 3 | Lưu/reload từng preset. | Số cột, thứ tự, span và hình học giữ nguyên. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S02-TC002

**Preset trái lớn và phải lớn**

- Ưu tiên: **P0**. Truy vết: `GRID-01;QA-N05`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FGRID**. Setup riêng: W=1200, gap=24; dùng lưới 12 track theo O-GRID.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Tạo Row 8/4 và đo hai Column. | Span [8,4]; width [792,384]px ±1; gap24px ±1. | CHƯA CHẠY | NOT_RUN |
| 2 | Tạo bản khác với Row 4/8. | Span [4,8]; width [384,792]px ±1; thứ tự trái/phải đúng thumbnail. | CHƯA CHẠY | NOT_RUN |
| 3 | Chèn Text vào cột nhỏ và lưu/reload. | Giữ tỷ lệ; Text không tự chuyển Row về Chia đều. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S02-TC003

**Span từ 1 đến 12 và wrap**

- Ưu tiên: **P0**. Truy vết: `GRID-02;QA-N05`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FGRID**. Setup riêng: Dùng 12 bản fixture độc lập, mỗi Row có C1,C2; C2 span1; có nhãn C1/C2.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Với k=1..12, nhập span C1=k; C2=1; commit. | Span C1 đúng k, C2 đúng1; ID/nội dung không đổi. | CHƯA CHẠY | NOT_RUN |
| 2 | Đo width C1, C2 và vị trí dòng. | C1=102k−24 px; C2=78px ±1; k≤11 cùng dòng; k=12 C2 xuống dòng, không đổi DOM order. | CHƯA CHẠY | NOT_RUN |
| 3 | Undo một lần ở mỗi k có thay đổi. | Phục hồi giá trị trước nhập; không mất Column/Element. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S02-TC004

**Span không hợp lệ bị chặn rõ ràng**

- Ưu tiên: **P0**. Truy vết: `GRID-02;QA-N05`.
- Lớp dự kiến: **E2E+API**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FGRID**. Setup riêng: Row6/6, ghi snapshot trước thử.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Nhập lần lượt 0,13,−1,2.5,abc và rỗng rồi commit; reset về snapshot giữa lần thử. | Không lưu span ngoài 1..12 nguyên; có lỗi dễ hiểu; không biến Column thành span0 hoặc xóa nó. | CHƯA CHẠY | NOT_RUN |
| 2 | Gửi cùng các giá trị sai tới API save trong môi trường test riêng. | API từ chối payload layout sai; bản nháp lưu trước đó không bị ghi đè. | CHƯA CHẠY | NOT_RUN |
| 3 | Nhập 8 vào C1 với C2=6. | Theo O-WRAP, C2 xuống dòng; không tự cắt/đổi span hoặc nội dung. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-DB** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S02-TC005

**Chia đều 2→3→4→5 giữ tương thích**

- Ưu tiên: **P0**. Truy vết: `GRID-03;QA-N06`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FEQUAL**. Setup riêng: Row Chia đều có hai cột, W1200,g24.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Dùng Thêm cột lần lượt lên3,4,5; sau mỗi bước đo và đọc model. | Width mỗi cột lần lượt384,282,220.8px ±1; reflow ở cấp Row; mode vẫn Chia đều. | CHƯA CHẠY | NOT_RUN |
| 2 | Chèn Text vào cột5; lưu/reload. | 5 cột vẫn bằng nhau; không ép thành 2+2+2+3+3; Text ở cột5. | CHƯA CHẠY | NOT_RUN |
| 3 | Undo/Redo thao tác thêm cột trên bản fixture mới. | Mỗi lần tương ứng một thao tác; nội dung/cột cũ còn nguyên. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S02-TC006

**Row có đủ 12 Column và thêm Column thứ13**

- Ưu tiên: **P0**. Truy vết: `GRID-02;QA-N05`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FGRID**. Setup riêng: Row có 12 Column span1, mỗi cột chứa nhãn C01..C12.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Đo Row ở Desktop. | 12 cột cùng dòng, mỗi cột78px ±1; model đủ12 ID khác nhau. | CHƯA CHẠY | NOT_RUN |
| 2 | Dùng Thêm cột và thử side drop để tạo cột thứ13. | Không tạo cột thứ13 trong cùng Row; báo giới hạn/chọn tạo Row mới, không âm thầm đổi nội dung. | CHƯA CHẠY | NOT_RUN |
| 3 | Chọn Tạo Row mới nếu có và Undo. | Row mới được tạo bằng thao tác rõ ràng; Undo giữ Row12 cột ban đầu. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S02-TC007

**Kéo ranh giới 6/6 thành 8/4 và hủy**

- Ưu tiên: **P0**. Truy vết: `GRID-04;QA-N10`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FGRID**. Setup riêng: Row6/6, gap24; snap ranh giới theo track; ghi rect/model.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Kéo ranh giới từ6/6 tới8/4, đọc live value, bấm Escape. | Live preview8/4; Escape khôi phục6/6 cả DOM/model, không commit save. | CHƯA CHẠY | NOT_RUN |
| 2 | Kéo lại tới8/4 rồi thả. | Commit đúng span8/4, width792/384px ±1; tổng12; ID/content giữ nguyên. | CHƯA CHẠY | NOT_RUN |
| 3 | Undo rồi Redo. | Undo6/6, Redo8/4; mỗi hướng đúng một transaction. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S02-TC008

**Giảm preset 3 cột có nội dung thành2**

- Ưu tiên: **P0**. Truy vết: `GRID-05;QA-N09`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FREDUCE**. Setup riêng: C1=[T1],C2=[IMG1],C3=[FORM1]; Row4/4/4.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Chọn preset6/6 rồi xem preview; bấm Hủy. | Hiển thị mapping theo D03; Hủy giữ đủ3 cột và snapshot/selection trước đó. | CHƯA CHẠY | NOT_RUN |
| 2 | Chọn lại, Áp dụng một lần. | C1=[T1],C2=[IMG1,FORM1] theo thứ tự; giữ IDs/action/form; không xóa node nội dung. | CHƯA CHẠY | NOT_RUN |
| 3 | Undo một lần rồi reload sau save. | Undo phục hồi3 cột và ownership cũ; reload khớp bản sau Undo. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

## Suite LPB1-S03 — Cây cấu trúc và selection

### LPB1-S03-TC001

**Tree phản ánh quan hệ và số Section**

- Ưu tiên: **P0**. Truy vết: `TREE-01;QA-N11`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: Có A,B,C, mỗi Row/Column/Element logical theo fixture.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Mở tab Section và bung toàn bộ A/B/C. | Hiện Section→Row→Column→Element đúng ownership; không lặp cùng Element ở root. | CHƯA CHẠY | NOT_RUN |
| 2 | Đọc số Section và thêm Text vào B2. | Số Section vẫn3; số Element tăng1; không đếm Row/Column là Section. | CHƯA CHẠY | NOT_RUN |
| 3 | Chọn từng node Row/Column/Element. | Inspector/breadcrumb đúng loại; không bịa nút chỉnh Column legacy chưa có contract. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S03-TC002

**Tree chọn đúng text field trong native item**

- Ưu tiên: **P0**. Truy vết: `TREE-02;QA-N11`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FLEGACY**. Setup riêng: Features có card đầu gồm tiêu đề CARD-TITLE và mô tả CARD-BODY.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Mở native card trong tree, chọn node CARD-BODY. | Canvas chọn field mô tả của đúng item; Text Inspector hiển thị CARD-BODY. | CHƯA CHẠY | NOT_RUN |
| 2 | Nhập BODY-EDIT rồi chọn title. | Chỉ mô tả đổi; title vẫn CARD-TITLE; ID item giữ nguyên. | CHƯA CHẠY | NOT_RUN |
| 3 | Undo rồi chọn card wrapper. | Undo nội dung đúng; chọn wrapper mở Card context, không chọn mọi field trong card. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S03-TC003

**Canvas đồng bộ tree và mở tổ tiên**

- Ưu tiên: **P0**. Truy vết: `TREE-02;QA-N11`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: Gập Section B; mở tree.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Click Text T-B1 trên canvas. | Tree mở B/RB1/B1; node Text được chọn và cuộn vào vùng nhìn. | CHƯA CHẠY | NOT_RUN |
| 2 | Click ảnh B2 trên canvas. | Lựa chọn chuyển sang đúng Image; không giữ Text Inspector cũ. | CHƯA CHẠY | NOT_RUN |
| 3 | Click node T-A trong tree. | Canvas cuộn tới T-A và outline đúng field; không chọn toàn Section A. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S03-TC004

**Giữ trạng thái mở/đóng và vị trí cuộn**

- Ưu tiên: **P1**. Truy vết: `TREE-03;QA-N11`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FLONG**. Setup riêng: 20 Section; mở S15/S16, gập S01..S14; cuộn tới S15.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Chọn Element trong S15, mở Inspector rồi trở về Section. | S15/S16 còn mở, nhóm trước còn gập, selected node vẫn nhìn thấy. | CHƯA CHẠY | NOT_RUN |
| 2 | Chuyển tab Thêm rồi quay lại Section. | Không reset tree về đầu hoặc bung mọi node. | CHƯA CHẠY | NOT_RUN |
| 3 | Sửa Text trong S15. | Không làm toàn cây mất lựa chọn hoặc giật về đầu. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S03-TC005

**Đổi tên node không đổi ID và nội dung**

- Ưu tiên: **P1**. Truy vết: `TREE-03;QA-N11`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: Chọn Row RB1 và Column B2.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Đổi tên Row thành Hàng dịch vụ; Column thành Ảnh minh họa. | Tree/breadcrumb đổi nhãn; ID/parent/content giữ nguyên. | CHƯA CHẠY | NOT_RUN |
| 2 | Lưu/reload. | Nhãn giữ nguyên; đổi tên không đổi public heading/anchor. | CHƯA CHẠY | NOT_RUN |
| 3 | Undo lần đổi tên trên fixture mới. | Trả đúng nhãn trước; không xóa node. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S03-TC006

**Trạng thái ẩn và khóa theo node thật**

- Ưu tiên: **P0**. Truy vết: `TREE-04;QA-N12`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: B hiện và chưa khóa.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Khóa B qua action; quan sát tree. | Có ký hiệu/tooltip Khóa từ dữ liệu; con không chèn/sửa/di chuyển trái lock. | CHƯA CHẠY | NOT_RUN |
| 2 | Mở khóa, ẩn B trên Mobile; chọn B từ tree khi đang Mobile. | Vẫn chọn/sửa cấu hình visibility được trong editor; trạng thái ẩn có nhãn rõ. | CHƯA CHẠY | NOT_RUN |
| 3 | Mở preview Mobile rồi Desktop. | Mobile không render vùng B; Desktop giữ B và con; không xóa dữ liệu. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S03-TC007

**Di chuyển bằng menu và giữ ID**

- Ưu tiên: **P0**. Truy vết: `TREE-05;QA-N07`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: B1 có T-B1; B2 có IMG-B2.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Chọn T-B1 → Di chuyển tới… → B2 → sau IMG-B2. | Thứ tự B2=[IMG-B2,T-B1]; B1 giữ Column rỗng. | CHƯA CHẠY | NOT_RUN |
| 2 | Đọc IDs và các Section không liên quan. | T-B1 giữ ID/nội dung; A,C không đổi. | CHƯA CHẠY | NOT_RUN |
| 3 | Undo một lần. | T-B1 về đúng vị trí cũ, B2 chỉ còn IMG-B2. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S03-TC008

**Chặn container vào chính hậu duệ**

- Ưu tiên: **P0**. Truy vết: `TREE-05;QA-N12`.
- Lớp dự kiến: **E2E+API**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: B chứa RB1 chứa B1.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Kéo RB1 vào B1 trong tree. | Không có drop hợp lệ; báo ngắn nếu thả; không cycle/sửa spec. | CHƯA CHẠY | NOT_RUN |
| 2 | Thử menu Di chuyển tới B1 và API payload parent cycle trong stack test. | UI không cung cấp target sai; API từ chối cấu trúc cycle, không lưu. | CHƯA CHẠY | NOT_RUN |
| 3 | Reload và mở tree. | Cây hữu hạn, đủ node trước đó, không crash/observer loop. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-DB** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

## Suite LPB1-S04 — Kéo thả và flow/free

### LPB1-S04-TC001

**Drop giữa Column tạo stack**

- Ưu tiên: **P0**. Truy vết: `DND-01;QA-N07`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: B1 có T-B1; ghi span/count trước kéo.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Kéo Text card tới giữa B1. | Indicator ghi Thêm vào cột này; không hiển thị chia cột. | CHƯA CHẠY | NOT_RUN |
| 2 | Thả và chọn đoạn văn STACK-B1. | Một Text sau T-B1 trong B1; span/count các cột giữ nguyên. | CHƯA CHẠY | NOT_RUN |
| 3 | Undo một lần. | Xóa đúng Text vừa chèn, layout ban đầu phục hồi. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S04-TC002

**Drop giữa hai Element giữ vị trí chính xác**

- Ưu tiên: **P0**. Truy vết: `DND-01;QA-N07`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FSTACK**. Setup riêng: B1=[T1,T2], cả hai có nội dung phân biệt.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Kéo Button vào khe giữa T1 và T2. | Indicator ngang nằm đúng khe trong B1. | CHƯA CHẠY | NOT_RUN |
| 2 | Thả/chọn nút CTA-MID với href #lead-test. | B1=[T1,CTA-MID,T2]; action đúng; không thêm Section/cột. | CHƯA CHẠY | NOT_RUN |
| 3 | Lưu/reload. | Thứ tự và link giữ nguyên. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S04-TC003

**Side drop tạo cột sibling, không chia lồng**

- Ưu tiên: **P0**. Truy vết: `DND-02;QA-N06`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FNATIVE**. Setup riêng: Hero imgc-04 có copy+ảnh; Row equal W1200.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Kéo Gallery vào cạnh phải ảnh; tiếp tục kéo Gallery thứ2 cạnh phải phần tử mới. | Sau từng drop có3 rồi4 cột cùng cấp; không nhét cả2 Gallery vào một cột cũ. | CHƯA CHẠY | NOT_RUN |
| 2 | Đo cell và đọc ownership. | 3 cột384px,4 cột282px ±1 saugap; native copy/ảnh giữ ID/content; Gallery đúng cột sibling. | CHƯA CHẠY | NOT_RUN |
| 3 | Undo/Redo từng thao tác. | Mỗi thao tác trở lại cấu trúc2/3/4 cột tương ứng. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S04-TC004

**Drop trên/dưới Row tạo hàng mới**

- Ưu tiên: **P0**. Truy vết: `DND-02;QA-N07`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: B có RB1 chứa Text/ảnh.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Kéo Text tới mép trên RB1 và thả; nhập ROW-BEFORE. | Một Row mới trước RB1 trong B, có một Column chứa Text. | CHƯA CHẠY | NOT_RUN |
| 2 | Kéo Text tới mép dưới RB1, thả và nhập ROW-AFTER. | Một Row mới sau RB1 trong B; không trở thành Section root. | CHƯA CHẠY | NOT_RUN |
| 3 | Đọc tree/order và Undo hai lần. | Thứ tự đúng; sau2Undo trở lại FBASE. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S04-TC005

**Drop ngoài Section tạo Section trước/sau**

- Ưu tiên: **P0**. Truy vết: `DND-02;QA-N07`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: A,B,C hiển thị liên tiếp.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Kéo một Section preset vào khe A/B. | Indicator Thêm Section; không chọn Column của A hoặc B. | CHƯA CHẠY | NOT_RUN |
| 2 | Thả chọn mẫu một lần. | Một Section mới giữa A/B; A,B,C và references giữ nguyên. | CHƯA CHẠY | NOT_RUN |
| 3 | Bấm click phát sinh sau drag. | Không có Section/Element thứ2 được chèn. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S04-TC006

**Hủy drag và ghost click**

- Ưu tiên: **P0**. Truy vết: `DND-03;QA-N03`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: Ghi snapshot, dirty và request count.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Kéo Image tới B2 rồi Escape hoặc thả ngoài vùng hợp lệ; chạy mỗi tình huống trên fixture mới. | Không thay model/history/save; indicator và trạng thái kéo được dọn. | CHƯA CHẠY | NOT_RUN |
| 2 | Kéo/thả Image thành công rồi phát click lên tile nguồn. | Một ảnh duy nhất; ghost click không mở picker/chèn thêm. | CHƯA CHẠY | NOT_RUN |
| 3 | Click tile lại bằng thao tác mới có chủ ý. | Mở picker một lần với target hiện hành, suppression không khóa click vĩnh viễn. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S04-TC007

**Zoom/scroll không làm lệch drop target**

- Ưu tiên: **P1**. Truy vết: `DND-04;QA-N07`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FLONG**. Setup riêng: Desktop, S15 có Row2 cột; các asset local.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Zoom canvas50%, cuộn tới S15; kéo Image tới giữa cột2. | Indicator nằm trên cột2 thực tế, không lệch do scale/scroll. | CHƯA CHẠY | NOT_RUN |
| 2 | Thả/chọn media-a.svg; lặp trên fixture mới zoom100%. | Cả hai lần chèn đúng S15/cột2; không đặt free coords sai. | CHƯA CHẠY | NOT_RUN |
| 3 | Kéo gần mép vùng scroll. | Auto scroll có giới hạn, hủy kéo dừng scroll và dọn listener. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S04-TC008

**Flow/free và khóa tổ tiên**

- Ưu tiên: **P0**. Truy vết: `DND-03;QA-N12`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FFREE**. Setup riêng: Có free Text ở A và flow Row ở B; B bị khóa.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Thử kéo mới vào B bằng sidebar, tree và menu. | Các đường đều bị chặn; không tạo node hoặc save. | CHƯA CHẠY | NOT_RUN |
| 2 | Mở khóa B; chèn Text vào B1. | Element mới dùng flow; không ghi tọa độ absolute để giả Column. | CHƯA CHẠY | NOT_RUN |
| 3 | Di chuyển free Text trong A rồi Undo. | Free Text vẫn dùng cơ chế free cũ; Row B không bị sửa bởi giao dịch A. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

## Suite LPB1-S05 — History, autosave và publish

### LPB1-S05-TC001

**Chèn Row/Element là một bước Undo**

- Ưu tiên: **P0**. Truy vết: `SAVE-01;QA-N09`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: Không có edit pending; ghi snapshot S0.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Chèn preset Row6/6 rỗng trong B. | Có một Row/hai Column; history tăng một transaction. | CHƯA CHẠY | NOT_RUN |
| 2 | Undo một lần, Redo một lần. | Undo đúng S0; Redo phục hồi cùng Row/Column IDs của giao dịch vừa undo. | CHƯA CHẠY | NOT_RUN |
| 3 | Chèn Text mới rồi Undo một lần. | Chỉ Text mới bị undo; Row/hai Column còn nguyên. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S05-TC002

**Typing/resize gom giao dịch và flush trước Undo**

- Ưu tiên: **P0**. Truy vết: `SAVE-01;QA-N10`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FGRID**. Setup riêng: Một Text EDIT-OLD và Row6/6.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Sửa Text thành EDIT-NEW, chưa blur; bấm Undo rồi Redo. | Undo phục hồi EDIT-OLD; Redo EDIT-NEW; không mất keystroke cuối. | CHƯA CHẠY | NOT_RUN |
| 2 | Kéo ranh giới qua nhiều pointermove tới8/4 rồi thả. | Chỉ commit một gesture, giữ8/4. | CHƯA CHẠY | NOT_RUN |
| 3 | Undo một lần và kiểm native Text. | Row về6/6; Text không bị revert ngoài giao dịch đó. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S05-TC003

**Save/reload giữ empty Column và IDs**

- Ưu tiên: **P0**. Truy vết: `SAVE-02;QA-N08;QA-N17`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FGRID**. Setup riêng: Row6/6, C1 có Text PERSIST, C2 rỗng.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Lưu và chờ API xác nhận revision cụ thể. | Chỉ báo Đã lưu sau ack; payload có đầy đủ Row/Columns/Element. | CHƯA CHẠY | NOT_RUN |
| 2 | Reload bằng response đã lưu, không reseed fixture. | Row/Column/Element IDs và nội dung giữ nguyên; C2 vẫn tồn tại. | CHƯA CHẠY | NOT_RUN |
| 3 | Đóng/mở editor lại cùng page. | Kết quả giống saved draft; không thêm default mới ngoài ý định. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S05-TC004

**Xóa Element cuối giữ Column và placeholder**

- Ưu tiên: **P0**. Truy vết: `GRID-06;QA-N08`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FGRID**. Setup riêng: C1=[T1],C2=[IMG1] của Row6/6.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Xóa IMG1 qua thao tác người dùng. | C2 giữ ID/span, trở thành rỗng và hiện + Thêm phần tử ở editor. | CHƯA CHẠY | NOT_RUN |
| 2 | Lưu/reload rồi xem preview. | C2 vẫn có trong layout; preview không có dấu cộng hoặc nhãn editor. | CHƯA CHẠY | NOT_RUN |
| 3 | Undo trên phiên mới có giao dịch xóa. | Khôi phục IMG1 đúng ID/Column/action; không tạo ảnh duplicate. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S05-TC005

**Offline, save lỗi và retry không mất bản nháp**

- Ưu tiên: **P0**. Truy vết: `SAVE-03;QA-N17`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: Intercept API fixture lỗi mạng, local storage riêng context.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Tắt mạng save; thêm Text OFFLINE-B2 vào B2. | Text hiện trong draft; báo chưa lưu/lỗi, không giả Đã lưu. | CHƯA CHẠY | NOT_RUN |
| 2 | Đóng/mở editor trong cùng test profile với server vẫn giữ bản cũ. | Có recovery bản local theo luồng hiện hành; OFFLINE-B2 không âm thầm mất. | CHƯA CHẠY | NOT_RUN |
| 3 | Bật mạng, retry rồi reload sau ack. | Server có đúng1 Text OFFLINE-B2 và đúng ownership; dirty hết sau lưu thành công. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S05-TC006

**Hai tab revision conflict không ghi đè**

- Ưu tiên: **P0**. Truy vết: `SAVE-03;QA-N17`.
- Lớp dự kiến: **E2E+API**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: Hai context A/B cùng page revision R0; dùng API test thật.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | A sửa headline thành A-REV1 và save. | Server revision tăng; lưu giá trị A-REV1. | CHƯA CHẠY | NOT_RUN |
| 2 | B còn R0, thêm Text B-LOCAL và save. | Conflict hiển thị; không force bump revision; server vẫn A-REV1. | CHƯA CHẠY | NOT_RUN |
| 3 | B chọn tải bản mới theo UI, giữ recovery theo luồng hiện hành. | Server không bị B ghi đè; B chỉ sửa tiếp sau resolve; bằng chứng server/client riêng. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-DB** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S05-TC007

**Publish flush bản mới nhất, sửa draft không đổi public**

- Ưu tiên: **P0**. Truy vết: `SAVE-04;QA-N16`.
- Lớp dự kiến: **E2E+API**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: Page test riêng; draft Row6/6; public version V0.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Đổi Row8/4 và Text PUB-NEW; lập tức Publish khi save đang pending. | Publish chờ flush/ack đúng draft; version V1 chứa8/4 và PUB-NEW, không lấy closure cũ. | CHƯA CHẠY | NOT_RUN |
| 2 | Mở public V1, sau đó sửa draft thành4/8 và DRAFT-ONLY. | Public vẫn8/4/PUB-NEW; draft có4/8/DRAFT-ONLY. | CHƯA CHẠY | NOT_RUN |
| 3 | Reload public và builder. | Hai snapshot đúng phạm vi; không tự publish lại. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-DB** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S05-TC008

**Lỗi publish không báo thành công và không phá version**

- Ưu tiên: **P0**. Truy vết: `SAVE-04;QA-N16`.
- Lớp dự kiến: **E2E+API**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: V0 đã publish; fault injection fail bước ghi version trong stack test.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Chỉnh draft PUB-FAIL rồi Publish với lỗi được cấu hình. | Thông báo lỗi, không báo URL/version mới thành công. | CHƯA CHẠY | NOT_RUN |
| 2 | Đọc draft/public/version trong API test. | Draft còn PUB-FAIL; public và version hiện hành vẫn V0, không version nửa chừng. | CHƯA CHẠY | NOT_RUN |
| 3 | Gỡ lỗi, thử Publish một lần. | Tạo một version thành công đúng draft; không có bản duplicate do retry lỗi. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-DB** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

## Suite LPB1-S06 — Responsive và giao diện

### LPB1-S06-TC001

**Responsive preset4 cột**

- Ưu tiên: **P0**. Truy vết: `RESP-01;QA-N13`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FRESP**. Setup riêng: Dùng device switcher thật Desktop/Tablet768/Mobile390; O-RESP.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Desktop đo Row4 cột trong content box1200. | 4 cột282px ±1, theo thứ tự C1,C2,C3,C4. | CHƯA CHẠY | NOT_RUN |
| 2 | Chọn Tablet768; content box720; sau đó Mobile390; box342. | Tablet hai hàng2 cột mỗi cột348px ±1; Mobile4 hàng mỗi cột342px ±1; không overflow. | CHƯA CHẠY | NOT_RUN |
| 3 | Trở Desktop. | Trở4 cột cũ; chỉ đổi viewport không đổi persisted spec/revision. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S06-TC002

**Sát breakpoint và viewport public thật**

- Ưu tiên: **P0**. Truy vết: `RESP-01;QA-N13`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FRESP**. Setup riêng: Ghi breakpoint production thực B_mobile=767 và ngưỡng tablet đã chốt trong D04.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Mở preview và public với content container sát hai phía767/768; thêm host viewport thay đổi nhưng container giữ cố định. | Mobile rule theo container/viewport đúng contract; không lấy độ rộng browser Desktop làm độ rộng canvas Mobile. | CHƯA CHẠY | NOT_RUN |
| 2 | Đo tại public390,768,1440 và builder device frame tương ứng. | Số cột/order của từng thiết bị khớp O-RESP, không thêm breakpoint cạnh tranh. | CHƯA CHẠY | NOT_RUN |
| 3 | Mở panel320px rồi đóng ở host1280. | Panel không khiến Desktop tự lưu span Mobile; hình học phản ánh vùng render thật. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S06-TC003

**Responsive override và reset inheritance**

- Ưu tiên: **P0**. Truy vết: `RESP-02;QA-N13`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FGRID**. Setup riêng: Base6/6; tablet/mobile chưa override.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Đặt Mobile cột1 span12, gap0; trở Desktop. | Mobile giữ override, Desktop vẫn6/6,gap24. | CHƯA CHẠY | NOT_RUN |
| 2 | Reset gap Mobile; reset span Mobile. | Bỏ đúng key override; giá trị quay về fallback O-RESP, không sao chép cứng Desktop xuống Mobile. | CHƯA CHẠY | NOT_RUN |
| 3 | Lưu/reload và kiểm các bucket dữ liệu. | Không mất base hoặc override thiết bị khác; key đã reset không tự sinh trở lại. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S06-TC004

**Giữ giá trị 0/false/transparent**

- Ưu tiên: **P0**. Truy vết: `RESP-02;QA-N13`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FGRID**. Setup riêng: Chỉ áp dụng các thuộc tính cơ bản được triển khai trong đợt1.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Đặt Row gap0, Column padding0 và nền transparent; visibility=true rồi hiện lại. | 0/transparent được giữ; trạng thái boolean hiển thị đúng, không rơi về default bằng truthy fallback. | CHƯA CHẠY | NOT_RUN |
| 2 | Đo canvas, preview và public. | Không có gutter/padding mặc định tự quay lại; nền trong suốt đúng scope; sibling giữ style riêng. | CHƯA CHẠY | NOT_RUN |
| 3 | Lưu/reload, reset từng trường. | Giữ explicit values trước reset; reset bỏ override đúng owner. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S06-TC005

**Text dài/ảnh lớn trong cột hẹp**

- Ưu tiên: **P0**. Truy vết: `RESP-03;QA-N13`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FOVERFLOW**. Setup riêng: C1span1 có token80 ký tự A; C2span11 có ảnh1600×900, form input.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Mở Desktop1200 và Mobile390. | Text wrap hợp lệ, ảnh/form không vượt content box; không che nút thao tác. | CHƯA CHẠY | NOT_RUN |
| 2 | Đo scrollWidth/clientWidth và rect nội dung. | Không scroll ngang toàn trang; sai số overflow hình học ≤1 CSSpx. | CHƯA CHẠY | NOT_RUN |
| 3 | Chỉnh Text và resize ảnh theo UI hiện có. | Field/content không bị cắt dữ liệu; aspect ratio/flow theo quyền hiện hành. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S06-TC006

**Inspector/theme hiện tại và Column control cơ bản**

- Ưu tiên: **P1**. Truy vết: `UI-01;QA-N11`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: Host1440; chọn Row rồi Column.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Chọn RB1, B2 từ tree. | Dùng cùng rail/panel320px ±1 ở desktop, theme/tabs hiện có; không mở sidebar thứ2. | CHƯA CHẠY | NOT_RUN |
| 2 | Chỉnh span, gap, padding16px, align=start bằng control cơ bản. | Mỗi trường đúng owner; đổi gap không sửa Text style hoặc Section A. | CHƯA CHẠY | NOT_RUN |
| 3 | Chuyển sang Button/Form Inspector và quay lại. | Các Inspector hiện có còn truy cập được; nhóm nâng cao không bung toàn bộ. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S06-TC007

**Panel không tràn ở màn nhỏ và nhãn Việt**

- Ưu tiên: **P1**. Truy vết: `UI-01;QA-N11`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: Host1280×800 rồi390×844; canvas chọn B2.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Mở tree, kho, Column Inspector ở1280. | Không scroll ngang panel, input/nút Add/back không bị cắt. | CHƯA CHẠY | NOT_RUN |
| 2 | Ở host390 mở/đóng panel theo UI thích ứng. | Đóng được, không khóa scroll vĩnh viễn; phần tử có thể chọn lại. | CHƯA CHẠY | NOT_RUN |
| 3 | Đọc nhãn/tooltip các nút Add trong Section/Column. | Phân biệt Thêm vào Section và Thêm Section phía dưới; trạng thái không phụ thuộc màu đơn lẻ. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S06-TC008

**Thứ tự đọc/focus sau responsive wrap**

- Ưu tiên: **P0**. Truy vết: `RESP-03;QA-N13`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FREDUCE**. Setup riêng: C1Text/link1,C2Image/link2,C3Form với label; Row theo fixture.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Mobile xếp dọc, dùng Tab từ đầu vùng nội dung. | Focus theo DOM/nội dung C1→C2→C3, không nhảy sai thứ tự thị giác. | CHƯA CHẠY | NOT_RUN |
| 2 | Thử wrap spans8+6 trên Desktop. | C2 xuống dòng nhưng vẫn sauC1 cả tree/DOM/focus. | CHƯA CHẠY | NOT_RUN |
| 3 | Kiểm heading/label/alt sau đổi preset. | Ngữ nghĩa và liên kết form/aria còn nguyên, không có ID DOM trùng. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

## Suite LPB1-S07 — Bảo toàn dữ liệu và validation

### LPB1-S07-TC001

**Biên79→80 và từ chối81 block**

- Ưu tiên: **P0**. Truy vết: `SAFE-01;QA-N14`.
- Lớp dự kiến: **E2E+API**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **F79**. Setup riêng: 79 block hợp lệ gồm Element; chụp manifest ID/content của cả79.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Thêm một Text LIMIT-80. | Đủ80 block, giữ nguyên79 cũ và thêm đúng1. | CHƯA CHẠY | NOT_RUN |
| 2 | Thêm Text LIMIT-81. | Từ chối nguyên transaction, báo giới hạn80; đủ80 ID/content trước đó, không mất block cuối. | CHƯA CHẠY | NOT_RUN |
| 3 | Gửi payload81 block tới API test rồi reload. | API từ chối rõ, saved draft không bị truncate/ghi đè; báo lỗi có thể xử lý. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-DB** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S07-TC002

**Thêm nhiều block/preset vượt hạn mức là atomic**

- Ưu tiên: **P0**. Truy vết: `SAFE-01;QA-N14`.
- Lớp dự kiến: **E2E+API**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **F79**. Setup riêng: Có79 block; thao tác preset tạo2 block nội dung theo factory thực.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Áp dụng preset gồm2 block trong một thao tác. | 79+2>80: từ chối toàn bộ; không chèn riêng block đầu. | CHƯA CHẠY | NOT_RUN |
| 2 | Đọc lịch sử, saved draft và selection. | Không no-op history giả, không chọn ID không tồn tại; dữ liệu79 block giữ nguyên. | CHƯA CHẠY | NOT_RUN |
| 3 | Thử cùng preset trên fixture78 block. | Thành công đủ80; toàn bộ nội dung/reference hợp lệ. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-DB** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S07-TC003

**Nhân bản Section nhiều con vượt hạn mức**

- Ưu tiên: **P0**. Truy vết: `SAFE-01;QA-N14`.
- Lớp dự kiến: **E2E+API**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **F79**. Setup riêng: Section B có1 host+3 Element; tổng79 block.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Nhân bản B bằng menu tree. | Từ chối vì thêm4>80; không tạo host rỗng hay một phần children. | CHƯA CHẠY | NOT_RUN |
| 2 | Kiểm block/Form IDs và anchors. | Toàn bộ79 block gốc giữ nguyên; không alias/form trùng hoặc orphan. | CHƯA CHẠY | NOT_RUN |
| 3 | Undo sau thao tác từ chối. | Không undo nhầm thao tác thành công trước đó do tạo history no-op. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-DB** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S07-TC004

**Xóa Section và Undo không orphan**

- Ưu tiên: **P0**. Truy vết: `SAFE-02;QA-N18`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: B có Row/Columns/Element/Form thuộc B; A,C độc lập.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Xóa B theo action và xác nhận hiện hành. | B và các con/layout liên quan cùng bị xóa; A,C giữ nguyên. | CHƯA CHẠY | NOT_RUN |
| 2 | Kiểm tree/model/render trước lưu. | Không còn orphan hoặc node được promote ra root. | CHƯA CHẠY | NOT_RUN |
| 3 | Undo một lần, lưu/reload. | Khôi phục B và toàn bộ children/IDs/reference đúng trạng thái trước xóa. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S07-TC005

**Duplicate Row/Section remap đúng references**

- Ưu tiên: **P0**. Truy vết: `SAFE-02;QA-N18`.
- Lớp dự kiến: **E2E+API**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FREDUCE**. Setup riêng: Có Form,Image,CTA anchor, Row/Column và custom DOM ID test.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Duplicate Row một lần rồi duplicate Section trên bản fixture riêng. | Mọi container/Element được copy có ID mới trong đúng scope; bản gốc giữ nguyên. | CHƯA CHẠY | NOT_RUN |
| 2 | Kiểm CTA→form/anchor và custom DOM IDs. | Copy trỏ đúng target trong bản copy theo contract, không dùng nhầm Form gốc; DOM IDs không trùng. | CHƯA CHẠY | NOT_RUN |
| 3 | Sửa Text của copy, Undo và lưu/reload. | Bản gốc không đổi; history/serialization giữ references hợp lệ. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-DB** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S07-TC006

**Xóa target đang được chọn và stale action**

- Ưu tiên: **P0**. Truy vết: `SAFE-02;QA-N12`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: Đang chọn B2 và mở Column Inspector.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Xóa Row RB1 bằng action hợp lệ. | Selection được chuyển về ancestor hợp lệ/none; không crash. | CHƯA CHẠY | NOT_RUN |
| 2 | Commit giá trị từ control cũ hoặc trả picker pending. | Target đã mất: chặn, không tạo lại Row/Column sai chỗ. | CHƯA CHẠY | NOT_RUN |
| 3 | Undo việc xóa. | Row/Columns/nội dung trở lại; chọn/sửa tiếp được, không dùng object ref cũ. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S07-TC007

**Layout malformed và cross-section reference**

- Ưu tiên: **P0**. Truy vết: `SAFE-03;QA-N17`.
- Lớp dự kiến: **API**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: API test riêng; lưu snapshot hợp lệ trước mỗi payload.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Gửi layout có Column ID trùng; parent không tồn tại; Element B trỏ Column thuộc A trái contract. | Từng payload bị từ chối; không lưu cấu trúc mập mờ/orphan. | CHƯA CHẠY | NOT_RUN |
| 2 | Gửi span NaN/null/object và row columns không phải array theo schema đã chốt. | Runtime validation client/server từ chối sai kiểu, không crash hoặc silently coerce thành layout khác. | CHƯA CHẠY | NOT_RUN |
| 3 | GET lại bản nháp sau mỗi lần. | ID/content/layout vẫn bằng snapshot hợp lệ; lỗi có chi tiết xử lý. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-DB** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S07-TC008

**Ẩn không xóa; khóa áp dụng mọi entry point**

- Ưu tiên: **P0**. Truy vết: `SAFE-03;QA-N12`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: Lần lượt lock Section B, Row RB1, Column B2 trên fixtures mới.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Thử Add click, keyboard, drop, tree move và Inspector patch vào node/con bị khóa. | Tất cả entry point từ chối edit thuộc lock; không dirty/save ngoài thay đổi lock. | CHƯA CHẠY | NOT_RUN |
| 2 | Ẩn B2 trên Mobile và chọn từ tree để mở khóa/hiện lại. | Node và children giữ IDs/content; vẫn tìm được cấu hình quản lý visibility/lock. | CHƯA CHẠY | NOT_RUN |
| 3 | Lưu/reload rồi preview3 thiết bị. | Trạng thái lưu/render đúng device; không xóa node vì hidden. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

## Suite LPB1-S08 — Tương thích, public, template và tenant

### LPB1-S08-TC001

**Legacy/template/native không đổi khi chưa opt-in**

- Ưu tiên: **P0**. Truy vết: `COMP-01;QA-N15`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FLEGACY**. Setup riêng: Chụp baseline cùng source trước nâng cấp từ các bản copy độc lập Agency, Blank Starter, imgc-04, Features cards, libraryv1/v2 và legacy row{id,c}.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Mở từng fixture trong editor rồi preview tại390/768/1440; chưa chọn layout mới. | IDs/content/anchors và geometry semantic khớp baseline; không tự lưu default layout mới. | CHƯA CHẠY | NOT_RUN |
| 2 | Lưu một thay đổi Text không liên quan bố cục rồi reload. | Ngoài field được sửa, layout/native style giữ baseline; không tự migrate cả trang. | CHƯA CHẠY | NOT_RUN |
| 3 | So diff model, ảnh và rect; ghi riêng mỗi fixture/viewport. | Mỗi biến thể có evidence riêng; một mẫu lỗi làm case FAILED, không lấy mẫu khác thay thế. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S08-TC002

**Flow/free và resize regression đã có**

- Ưu tiên: **P0**. Truy vết: `COMP-01;QA-N15`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FFREE**. Setup riêng: Có Section sát nhau, Text chạm cạnh, free layer và Row mới.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Chạy regression height/text/equal-columns qua các adapter hiện có đúng hướng dẫn. | Ghi run ID thực và cleanup từng suite; chưa chạy thì NOT_RUN, không suy PASS từ source. | CHƯA CHẠY | NOT_RUN |
| 2 | Ở fixture có Row mới, resize Section N/S ±60px và Text E/W/S theo contract suite gốc. | Section giữ flow/top/width hợp lệ, neighbor dịch đúng; Text không đổi font; Undo/Escape theo contract gốc. | CHƯA CHẠY | NOT_RUN |
| 3 | Reload rồi kiểm free layer cũ. | Tọa độ free/ID/style không tự bị chuyển sang grid; Row mới giữ ownership. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S08-TC003

**HTML import legacy tiếp tục cách ly**

- Ưu tiên: **P0**. Truy vết: `COMP-02;QA-N19`.
- Lớp dự kiến: **E2E+API**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FHTML**. Setup riêng: Template HTML local có2section, style nền, text HTML-ORIGINAL; script marker không gây side effect bên ngoài.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Import pack HTML vào tenant test, mở editor/preview. | Nội dung/CSS trong phạm vi hỗ trợ hiển thị; script không chạy, note giới hạn được giữ. | CHƯA CHẠY | NOT_RUN |
| 2 | Sửa text HTML-ORIGINAL thành HTML-EDIT bằng HTML Inspector; lưu/reload. | GiữHTML-EDIT và style; không ép HTML DOM thành Row/Column giả có span edit chưa hỗ trợ. | CHƯA CHẠY | NOT_RUN |
| 3 | Mở public trong stack test. | Script marker vẫn không chạy; admin shell không bị CSS HTML ảnh hưởng. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-DB** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S08-TC004

**Clone template có layout mới độc lập**

- Ưu tiên: **P0**. Truy vết: `COMP-02;QA-N18`.
- Lớp dự kiến: **E2E+API**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FREDUCE**. Setup riêng: Lưu template test TPL-B1 trong tenant test với Row/Column/Form.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Dùng mẫu tạo Page P1 và P2. | Mỗi page có bộ ID nội dung/container độc lập; template giữ snapshot gốc. | CHƯA CHẠY | NOT_RUN |
| 2 | Sửa span và Text của P1; save/publish P1. | P2/template không đổi; P1 public đúng draft đã publish. | CHƯA CHẠY | NOT_RUN |
| 3 | Kiểm form/anchor/CRM config và mở lại cả3. | Không trỏ nhầm page/form giữa P1/P2; template có thể dùng tiếp. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-DB** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S08-TC005

**Export/import pack round trip layout**

- Ưu tiên: **P0**. Truy vết: `COMP-02;QA-N19`.
- Lớp dự kiến: **E2E+API**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FREDUCE**. Setup riêng: Template pack có native layout mới, ảnh local, Form/action; môi trường assets riêng.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Export pack qua API hiện có; ghi manifest/hash và giải nén trong thư mục run. | Có spec/assets theo contract, đủ Row/Columns/Element; không claim mọi native page có HTMLexport. | CHƯA CHẠY | NOT_RUN |
| 2 | Import pack vào template test mới và tạo page. | Cấu trúc/span/order/style/media/action giữ ý nghĩa; ID mới được remap hợp lệ, không yêu cầu byte-equal ID. | CHƯA CHẠY | NOT_RUN |
| 3 | Render390/768/1440, save/reload. | Hình học/nội dung theo O-GRID/O-RESP; không mất asset hoặc xuất hiện editor chrome. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-DB** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S08-TC006

**Rollback hoặc flag off không phá cột5..12**

- Ưu tiên: **P0**. Truy vết: `COMP-03;QA-N20`.
- Lớp dự kiến: **E2E+API**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FGRID**. Setup riêng: Saved draft Row có5 rồi12 Column; mỗi cột có marker khác nhau; hai bản fixture độc lập.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Tắt flag bằng cấu hình test hoặc mở bằng reader rollback được thiết kế. | Dữ liệu cột5..12 được giữ và đọc được; hoặc editor chặn lưu an toàn theo D06. | CHƯA CHẠY | NOT_RUN |
| 2 | Thử chỉnh/saving tài liệu mới trên reader cũ. | Không ép c về0..3, không làm mất metadata/cột; nếu chưa có reader an toàn thì BLOCKED, không tuyên bố rollback đạt. | CHƯA CHẠY | NOT_RUN |
| 3 | Bật lại bản mới, đọc saved draft/public. | Đủ marker/IDs/columns trước rollback; không âm thầm ghi bản suy giảm. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-DB** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S08-TC007

**Tenant isolation với draft/layout/template**

- Ưu tiên: **P0**. Truy vết: `SAFE-04;QA-N21`.
- Lớp dự kiến: **API**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FTENANT**. Setup riêng: Tenant QA-A và QA-B trong DBtest; Page P-A/TPL-A thuộc QA-A.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | QA-B gửi GET/save/publish/clone/export cho ID P-A/TPL-A biết trước. | Bị403 hoặc404 theo contract API hiện hành; không rò spec/media riêng/revision. | CHƯA CHẠY | NOT_RUN |
| 2 | Kiểm P-A bằng QA-A. | Không thay đổi draft/layout/public/version do request trái quyền. | CHƯA CHẠY | NOT_RUN |
| 3 | QA-A thao tác layout hợp lệ. | Được phép trong tenant của mình; test không dùng tài khoản production. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-DB** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S08-TC008

**Form/lead/tracking sau move và duplicate**

- Ưu tiên: **P0**. Truy vết: `SAFE-04;QA-N21`.
- Lớp dự kiến: **E2E+API**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FFORM**. Setup riêng: Form test fields name/email; CRM/sink local; nhận diện runId; chặn toàn bộ provider outbound.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Move Form sang B2, duplicate Section sang page test khác; save/publish. | Form/action/attribution được remap đúng page/tenant và Column; không trùng DOMID. | CHƯA CHẠY | NOT_RUN |
| 2 | Ở public, submit1 lần name=QA LPB1,email=lpb1+<runId>@example.test; retry cùng request id. | Có đúng1 lead theo idempotency contract hiện hành, đúng page/form/tenant; ghi CRM/test event đúng nguồn. | CHƯA CHẠY | NOT_RUN |
| 3 | Mở editor/preview, chọn/đổi layout nhưng không submit. | Không sinh lead hoặc conversion giả; kiểm sink DB/event riêng với bằng chứng. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-DB** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

## Suite LPB1-S09 — Bàn phím, khả dụng, hiệu năng và harness

### LPB1-S09-TC001

**Tạo bố cục bằng bàn phím, không cần drag**

- Ưu tiên: **P0**. Truy vết: `ACCESS-01;QA-N22`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **F0**. Setup riêng: Dùng bàn phím từ điểm focus đầu editor, chưa có người dùng tương tác chuột.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Tab tới Section/Add, Enter; tạo Row2 cột bằng keyboard. | Focus visible; chèn đúng1 Row, không bị keyboard trap. | CHƯA CHẠY | NOT_RUN |
| 2 | Đi tới + C1; thêm Text KEYBOARD-TEXT; tới + C2 thêm ảnhfixture. | Các chức năng tương đương click; Text/ảnh đúng cột. | CHƯA CHẠY | NOT_RUN |
| 3 | Escape picker/menu và quay về trigger. | Đóng theo cấp, focus về trigger hợp lệ; không mất draft. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S09-TC002

**Resize Column bằng bàn phím và numeric input**

- Ưu tiên: **P0**. Truy vết: `ACCESS-01;QA-N10`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FGRID**. Setup riêng: Chọn ranh giới Row6/6; ghi cặp span.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Focus handle, dùng phím tăng2 track theo contract D07. | Live/readout và span cuối8/4; có accessible name/value; không yêu cầu thao tác chuột. | CHƯA CHẠY | NOT_RUN |
| 2 | Undo; dùng numeric input đặt8/4. | Kết quả geometry/model bằng thao tác keyboard/mouse tương ứng. | CHƯA CHẠY | NOT_RUN |
| 3 | Thử tăng tại11/1 và nhấn Escape trong edit. | Không tạo span0; Escape giữ snapshot trước edit; focus không mất. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S09-TC003

**Search tiếng Việt/alias và không có tile giả**

- Ưu tiên: **P1**. Truy vết: `ACCESS-02;QA-N03`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: Catalog fixture từ danh mục thật, gồm Văn bản/Text,Ảnh/Image,Row/Hàng.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Tìm lần lượt văn bản,van ban,text,ảnh,image,hàng,row. | Kết quả tương ứng có thể thao tác; không lặp cùng phần tử do alias. | CHƯA CHẠY | NOT_RUN |
| 2 | Tìm zzz-khong-ton-tai-901 rồi Xóa tìm kiếm. | Có empty state, không chèn; xóa query phục hồi catalog đầy đủ. | CHƯA CHẠY | NOT_RUN |
| 3 | Kiểm các mục công bố và chèn Text/Image/Button/Form; quan sát Lottie/Feed chưa làm. | Mục có thật hoạt động; tính năng chưa triển khai không xuất hiện thành nút có vẻ hoạt động. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S09-TC004

**Không rò editor chrome và style ra public/shell**

- Ưu tiên: **P0**. Truy vết: `UI-02;QA-N16`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: Có Column rỗng được chọn, menu/indicator đang mở trong editor.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Mở preview và public, kiểm DOM hiển thị. | Không có nút Add, handle, viền chọn, nhãn Row/Column hay menu editor. | CHƯA CHẠY | NOT_RUN |
| 2 | Đặt nền Column local và CSS đã hỗ trợ; mở dashboard test kế bên. | Style chỉ áp node/page; shell/Section sibling không bị đổi. | CHƯA CHẠY | NOT_RUN |
| 3 | Chuyển lại editor và bỏ chọn. | Chrome chỉ xuất hiện theo tương tác; public không cần editor handlers để có layout đúng. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S09-TC005

**Không thực thi mã qua nhãn/layout input mới**

- Ưu tiên: **P0**. Truy vết: `SAFE-03;QA-N17`.
- Lớp dự kiến: **E2E+API**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: Fixture attack marker chỉ tăng window.__qaMarker trong context test, không mạng hoặc đọc bí mật.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Đặt layerName/row label là <img src=x onerror='window.__qaMarker=1'> và chuỗi HTML tương tự trong tên Column. | Hiển thị như text/được xử lý theo policy, marker không chạy ở tree/tooltip/Inspector. | CHƯA CHẠY | NOT_RUN |
| 2 | Gửi span/string style độc hại trái schema mới qua APItest. | Bị validation xử lý rõ; không đưa chuỗi đó vào DOM/CSS ngoài contract. | CHƯA CHẠY | NOT_RUN |
| 3 | Save/reload, preview/public. | Marker không chạy; nội dung hợp lệ khác được giữ, admin shell không bị truy cập. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-DB** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S09-TC006

**Hiệu năng tree/select/drag so với baseline**

- Ưu tiên: **P1**. Truy vết: `OPS-01;QA-N22`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FLONG**. Setup riêng: Cùng máy/browser,fixture20Section/60Element với80 block,5warmup+20samples; ngưỡng D08 được đóng băng trước chạy.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Đo build baseline và candidate cùng dữ liệu: mở editor,select,drag frame,save. | Có raw timings và P50/P95 của từng metric, source/build/máy/viewport ghi rõ; chưa có baseline thì BLOCKED. | CHƯA CHẠY | NOT_RUN |
| 2 | Mở/gập cây,chọn node20lần,resize20gesture; đọc console/observer. | Không runtime error/observer loop hoặc duplicate subscription; mỗi gesture commit một transaction. | CHƯA CHẠY | NOT_RUN |
| 3 | So candidate với ngưỡng D08 và lưu traces. | PASS/FAILED theo ngưỡng đã chốt, không điều chỉnh threshold từ kết quả; không dùng thời gian APIfixture giả để claim production speed. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S09-TC007

**Listener/observer cleanup khi mở/đóng editor**

- Ưu tiên: **P1**. Truy vết: `OPS-02;QA-N22`.
- Lớp dự kiến: **E2E**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FBASE**. Setup riêng: Instrument counters test-only, không chỉnh source sản phẩm để bỏ assertion.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Mở/đóng editor10lần; mỗi lần mở tree,drag hủy,resize hủy. | Sau unmount, số context/listener/observer thuộc editor về baseline đã ghi. | CHƯA CHẠY | NOT_RUN |
| 2 | Mở lại, thực hiện1 lần clickAdd và1 drag. | Mỗi hành động1 callback/transaction; không handler bị đăng ký lặp. | CHƯA CHẠY | NOT_RUN |
| 3 | Đóng toàn bộ context và chạy teardown. | Không browser/process/network/cổng/file tạm sở hữu run bị sót; cleanup có evidence riêng. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-UI** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

### LPB1-S09-TC008

**Lỗi assertion vẫn cleanup; báo cáo tách test và cleanup**

- Ưu tiên: **P0**. Truy vết: `OPS-02;QA-N22`.
- Lớp dự kiến: **HARNESS**. Automation: **CHƯA TỰ ĐỘNG HÓA ĐẦY ĐỦ**; xem COVERAGE-REVIEW.csv để biết phần đã có adapter.
- Fixture: **FHARNESS**. Setup riêng: Fault-injection mode của harness/test stack riêng, không can thiệp test website đang chạy khác.
- Setup chung: tạo run/case/iteration, resource ownership và website baseline; seed fixture cô lập, ghi S0/IDs/content/geometry và contract version trước bước1 theo Test Design mục6.
- Trạng thái case: **NOT_RUN — CHƯA CHẠY**. Run ID/source/build/evidence: **CHƯA CÓ**.

| Bước | Input / thao tác cụ thể | Expected xác định trước | Actual thực tế | Kết quả |
|---|---|---|---|---|
| 1 | Tạo run có1fixturepage,1browsercontext,1resource mang label runId; cố ý phát assertion lỗi trong ca kiểm harness này. | Child run ghi FAILED kèm actual/trace, không đổi oracle để pass. | CHƯA CHẠY | NOT_RUN |
| 2 | Cho finally chạy hoặc recovery cleanup-only nếu worker lỗi. | Chỉ tài nguyên đúng owner được dọn, website baseline không đổi; kết quả cleanup ghi riêng. | CHƯA CHẠY | NOT_RUN |
| 3 | Tạo child run thứ2 giả lỗi cleanup được kiểm soát; xem tổng hợp. | Childrun2 không được gọi thành công khi cleanup PENDING/FAILED; giữ log lỗi và thao tác khôi phục. Parent case chỉ PASS nếu đã chứng minh các expected, không sửa child run FAILED. | CHƯA CHẠY | NOT_RUN |

**Teardown bắt buộc trong finally:** áp dụng **CL-HARNESS** và phần chung của Test Design mục7; đóng đúng context/process/worker, dọn đúng resource/ID thuộc run; giữ artifact bằng chứng. Nếu setup tạo DBdata thì phải dùng CL-DB. Kiểm trạng thái dữ liệu test và website/resource baseline độc lập với assertion nghiệp vụ; không khôi phục DB website.

| Bằng chứng sau case | Actual | Kết quả |
|---|---|---|
| Cleanup resource/context/process/port/test data theo ownership manifest | CHƯA THỰC HIỆN | NOT_RUN |
| Kiểm baseline ngoài tài nguyên run và baseline website | CHƯA KIỂM CHỨNG | NOT_RUN |

**Kết quả kiểm thử:** NOT_RUN. **Kết quả cleanup:** NOT_RUN. **Overall:** NOT_RUN. Defect/recovery/evidence: chưa có.

## Tổng hợp trạng thái ban đầu

| Chỉ tiêu | Giá trị |
|---|---:|
| Case duy nhất | 72 |
| P0 / P1 | 62 / 10 |
| PASS / FAILED / BLOCKED | 0 / 0 / 0 |
| NOT_RUN | 72 |
| Cleanup đã xác nhận | 0 |
| Adapter mới đã viết | 0 |
| Test chức năng đã chạy trong nhiệm vụ tài liệu | 0 |

Các ca chưa có tính năng/adapter/môi trường sẽ được ghi BLOCKED khi có một lượt thực thi thực sự gặp điều kiện đó; hiện tại tất cả chỉ là NOT_RUN. Không cộng bộ72case này vào trạng thái thực thi của bộ design cũ.

Trình tự và gate nghiệm thu nằm trong Test Design mục11. Tài liệu này là căn cứ triển khai/test đợt1, không phải giấy xác nhận tính năng đã đạt.
