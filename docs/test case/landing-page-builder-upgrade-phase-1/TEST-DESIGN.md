# Test Design — Landing Page Builder: đợt nâng cấp 1

**Kết quả mới nhất:** [sửa P1 theo sáu gate và regression](P1-FIX-RESULTS.md); giữ expected gốc và trạng thái case đầy đủ chưa thực thi.

**Bản sửa P0:** [kết quả và test hồi quy bổ sung](P0-FIX-RESULTS.md). Contract/expected gốc được giữ nguyên; không suy các nhóm PASS thành nghiệm thu đủ 72 case.

**Kiểm chứng sau thay đổi code:** xem [báo cáo tái kiểm tra](PHASE1-RECHECK.md) để biết các lỗi còn tồn tại, native selection đã bổ sung và các lượt chạy mới. Chưa nghiệm thu đủ 72 case; expected thiết kế được giữ nguyên.

Phiên bản thiết kế: 1.0 · Ngày: 19/12/2026.

**Cập nhật rà soát 20/12/2026:** đã có adapter kiểm một phần Phase1 và kiểm tra độc lập ghi nhận11vấnđề (10nhóm lỗi tái hiện, 1điểm featureflag cần chốt contract). Xem [lỗi cần sửa và bằng chứng](PHASE1-REVIEW.md), [mapping từng case](COVERAGE-REVIEW.csv). Các con số NOT_RUN/PASS=0 ở snapshot thiết kế ban đầu dưới đây không phải tổng kết các nhóm test đã chạy sau đó; chưa có bằng chứng chạy đủ từng case trong toàn bộ72case.

**Chỉ lập tài liệu. Chưa triển khai tính năng, chưa viết adapter mới, chưa chạy test, chưa build/deploy/push.** Tổng thiết kế: **72 case duy nhất / 9 suite**, gồm **62 P0, 10 P1**. Số trường hợp chạy khi mở rộng dữ liệu tham số có thể nhiều hơn 72; không cộng số assertion thành số case. PASS=0; FAILED=0; NOT_RUN=72; cleanup=NOT_RUN. Đây là số trạng thái trong bộ tài liệu mới, không phải kết quả chạy.

Tài liệu liên quan:

- [Báo cáo phân tích nâng cấp](../../reports/landing-page-builder-upgrade-analysis-20261219.md).
- [Test Cases chi tiết — 72 case](TEST-CASES.md).
- [Test Lab README](../../../scripts/test-lab/README.md).
- [LP04 hiện có](../suites/LP04-builder-section-hang-cot-test-suites.md).

Không đổi ID, trạng thái hoặc tổng số của bộ LP04/618/688/các bộ thiết kế cũ. Namespace mới là `LPB1-Sxx-TCxxx`; mapping trong tài liệu chỉ thể hiện liên quan, không chứng minh các case cũ đã được thực thi.

## 1. Mục tiêu và phạm vi nghiệm thu

Người mới có thể mở tab Section, thêm Row theo preset, chèn Text/Ảnh/Nút/Form vào đúng Column bằng click hoặc bàn phím, chỉnh bố cục cơ bản, xem các thiết bị và lưu/xuất bản. Trang lịch sử giữ nội dung và giao diện nếu chưa chủ động dùng bố cục mới.

### 1.1. Trong phạm vi

1. Nút Add cuối tab Section và nút thêm theo Section/Row/Column; target rõ, picker giữ đúng target.
2. Tree Section→Row→Column→Element, native fields/items được chọn đúng, count Section đúng.
3. Row/Column rỗng có dữ liệu bền vững; preset12,6/6,4/4/4,3/3/3/3,8/4,4/8.
4. Chế độ Chia đều tương thích và chế độ Tỷ lệ 12 phần; span1..12, gap, wrap, resize ranh giới.
5. Move/reorder, giảm preset có mapping nội dung, khóa/ẩn; giữ ID và remap khi duplicate.
6. Column/Row controls cơ bản: span, gap, padding, căn nội dung, nền cơ bản và responsive override; dùng shell hiện tại.
7. History/autosave/conflict/reload/publish, validation, giới hạn dữ liệu và rollback reader.
8. Regression native template/HTML/free layout/resize/form/CRM/tenant; kiểm public parity.
9. Keyboard/focus, lỗi/empty state, observer cleanup và hiệu năng so baseline.

### 1.2. Ngoài phạm vi tính năng mới

Slider tổng quát, Instagram Feed/Blog data integration, Lottie, parallax, video nền Column, toàn bộ 40 thuộc tính Column nâng cao và redesign toàn editor. Tính năng đã có vẫn nằm trong regression khi có liên quan. Export pack hiện có được kiểm round trip; không cam kết HTML/JS tùy ý hoặc HTML standalone cho mọi trang native.

## 2. Contract làm oracle trước khi chạy

Đây là **contract đề xuất cụ thể của thiết kế v1.0** dựa trên báo cáo; không phải mô tả tính năng đã triển khai. Nhóm triển khai phải đối chiếu và ghi version contract áp dụng trước khi thực thi. Nếu chọn hành vi khác, cập nhật đặc tả/test có lý do trước lượt chạy mới, giữ nguyên kết quả FAILED cũ. Không điều chỉnh expected từ actual để đạt PASS.

| Mã | Quyết định thiết kế v1.0 | Khi chưa đáp ứng/chưa chốt |
|---|---|---|
| D01 | Giữ hai mode Equal/Chia đều và Grid12/Tỷ lệ 12 phần. Preset dùng Grid12; 5 cột đều giữ Equal. Thêm Element giữa cột là stack, thêm cột là lệnh riêng. | Case phụ thuộc BLOCKED với lý do; không coi max12 equal hiện có là đạt span. |
| D02 | Grid12 dùng 12 track đồng đều và gutter giữa track; min track `minmax(0,1fr)`, span nguyên1..12; quy tắc O-GRID dưới đây là oracle hình học. | Nếu kỹ thuật chọn weighted tracks, phải sửa contract có chủ đích trước run; không dùng chung hai công thức. |
| D03 | Đổi 3→2 cột có nội dung: cột1 giữ, cột2 giữ rồi append nội dung cột3 theo thứ tự. Có preview, Hủy giữ nguyên, Apply một transaction. ID nội dung giữ nguyên, metadata cột bỏ đi được Undo phục hồi. | Không tự xóa nội dung hoặc chọn mapping từ kết quả render. |
| D04 | Row mới Desktop4 cột; Tablet768 mặc định2 cột/hàng; Mobile390 một cột/hàng. Giữ ngưỡng mobile đang có767px; ngưỡng tablet tiếp theo dùng breakpoint hiện hành được ghi trong run manifest, không đoán/hardcode một ngưỡng khác. Legacy giữ fallback cũ. | Chưa xác định breakpoint thực cho dải khác thì case sát dải đó BLOCKED. |
| D05 | Hạn mức tham chiếu M=80 block nội dung hiện hành, có tính attached Element; Row/Column metadata không tự thành block giả. Thao tác vượt M từ chối nguyên transaction ở client/server, không truncate. | Nếu đổi M phải có quyết định sản phẩm/hiệu năng và cập nhật bộ dữ liệu/expected trước chạy; không lấy M từ actual để né lỗi. |
| D06 | Rollback: reader đọc/giữ layout mới, hoặc chặn chỉnh/lưu tài liệu mới an toàn. Flag off không được làm mất cột5..12. Ghi chiến lược thực trong manifest trước run. | Không có chiến lược reader thì gate rollback BLOCKED. |
| D07 | Handle ranh giới nhận ArrowRight: tăng cột trái1 track, giảm cột phải1; ArrowLeft ngược lại, min1; Escape hủy gesture. Có nhập số thay thế. Một gesture/commit là một bước Undo. | Chưa có keyboard contract thì case keyboard resize BLOCKED. |
| D08 | Đo performance cùng máy/build mode/fixture, 5warmup+20samples. Ngưỡng đề xuất: P95 editor-open candidate ≤baseline×1.20+200ms; selection ≤baseline×1.20+50ms; gesture commit ≤baseline×1.20+50ms. Save-network latency chỉ báo cáo riêng nếu fixture API. | Ngưỡng này là đề xuất, không phải SLO production đã xác nhận. Ghi ngưỡng được áp dụng trước run; thiếu baseline/threshold thì BLOCKED, không tự PASS. |

### 2.1. O-GRID: hình học và làm tròn

Đo **content box của Row**, không dùng viewport làm W. Fixture chính: W=1200 CSS px, padding/border đã loại khỏi phép đo, g=24px. Track t=(W−11g)/12=78px. Column span s có width s×t+(s−1)×g=102s−24px.

| Bố cục | Expected width CSSpx |
|---|---|
| 12 | 1200 |
| 6+6 | 588 / 588 |
| 4+4+4 | 384 / 384 / 384 |
| 3+3+3+3 | 282 / 282 / 282 / 282 |
| 8+4 | 792 / 384 |
| 4+8 | 384 / 792 |
| 12 cột span1 | 78 mỗi cột |
| Equal N cột | (W−(N−1)g)/N; N=5:220.8 |

- Sai số width/gap/position ở fixture chuẩn: ≤1 CSSpx cho mỗi phép đo; không nâng sai số sau thất bại.
- Cùng dòng: top của **cell** lệch≤1px, không yêu cầu top các text/ảnh bên trong bằng nhau khi alignment khác nhau.
- Bounds: các cell trong content box, không horizontal page overflow quá1px; kiểm scrollWidth và rect.
- Ảnh/Element fill là assertion riêng với cell: không đánh đồng content width với grid track.
- Tại zoom z, quy đổi rect màn hình về CSSpx theo transform/scale thực đã ghi; oracle không đọc `gridTemplateColumns` actual để tính expected.
- Span tổng>12: xuống dòng theo thứ tự gốc. Trường hợp1..12 kiểm riêng; không đổi span sibling ngoài thao tác resize cặp.
- Gutter dọc không là điều kiện xóa nội dung. Mobile một cột dùng gap dọc theo cấu hình đã xác định trước.

### 2.2. O-RESP và O-DATA

- Desktop fixture contentW1200. Tablet frame768 có gutter ngoài24 mỗi cạnh nên contentW720, 2 cột:348px. Mobile frame390 cùng gutter ngoài24 nên contentW342, 1 cột342px. Đây là **fixture test**, không ép mọi template hiện có dùng padding24.
- Dùng device switcher thật và public browser viewport thật; resize cửa sổ Desktop không thay cho chọn Mobile.
- Không có edit thì đổi viewport không thay spec/revision. Base→Tablet→Mobile inheritance; reset xóa override đúng field; giữ0/false/transparent hợp lệ.
- So sánh dữ liệu giữ nguyên: IDs, parent/reference, thứ tự, text/URL/action, form fields/CRM/source, styles và published snapshot. Loại trừ timestamp/revision được phép thay; danh sách loại trừ phải được ghi trước.
- Clone/duplicate: ID mới trong bản sao, liên kết nội bộ remap đúng; không yêu cầu byte-equal ID sau clone. Move giữ ID.
- Preview/editor không tạo lead/conversion thật. Public test submit ghi đúng tenant/page/form và idempotency hiện hành.

## 3. Kiến trúc cần phủ và nguồn code

| Lớp | Nguồn hiện có | Rủi ro cần kiểm |
|---|---|---|
| Data/layout | `packages/shared/src/landing-page-section-rows.ts`, `landing-page-section-elements.ts`, `landing-page-types.ts`, `landing-page-canvas.ts` | Legacy row chỉ{id,c}, max4; section equal max12; thiếu empty Column độc lập. |
| Lifecycle | `packages/shared/src/landing-page-lifecycle.ts` | Cắt80 block; round trip metadata; clone/remap. |
| Insert/tree | `landing-page-add-components-panel.tsx`, `landing-page-builder.tsx` | Root cards chặn click; flat list từspec.blocks; stale picker target. |
| DnD/renderer | `landing-page-sidebar-dnd.ts`, `landing-page-section-insert-target.ts`, `landing-page-section-elements.tsx`, `landing-page-renderer.tsx` | Nested split, DOM ownership/portal/observer, flow/free, public parity. |
| Inspector/responsive | `landing-page-inspector-context.ts`, design/rail/responsive files, `landing-page-device-frame.tsx` | Context Row/Column mới, ghi đúng owner/device; frameTablet768/Mobile390. |
| Backend | `apps/api/src/landing-pages/`, `packages/database/prisma/schema.prisma` | Full draft save, revisions, published JSON, tenant, Form/CRM, export/import. |
| Regression | `scripts/test-lab/`, LP04 suites | Adapter chỉ phủ contract đang có, nhiều test design vẫn todo. |

Các đường component trong bảng thuộc `apps/web/src/components/landing-pages/`. Báo cáo phân tích có link file/dòng chi tiết. Tên field layout mới chưa được chốt trong code; fixtures dưới đây là mô hình logic, không bịa JSON schema đã tồn tại.

## 4. Suite và mức ưu tiên

| Suite | Phạm vi | Case | P0 | P1 |
|---|---|---:|---:|---:|
| LPB1-S01 | Thêm phần tử theo ngữ cảnh | 8 | 6 | 2 |
| LPB1-S02 | Lưới 12 phần và preset | 8 | 8 | 0 |
| LPB1-S03 | Cây cấu trúc và selection | 8 | 6 | 2 |
| LPB1-S04 | Kéo thả và flow/free | 8 | 7 | 1 |
| LPB1-S05 | History, autosave và publish | 8 | 8 | 0 |
| LPB1-S06 | Responsive và giao diện | 8 | 6 | 2 |
| LPB1-S07 | Bảo toàn dữ liệu và validation | 8 | 8 | 0 |
| LPB1-S08 | Tương thích, public, template và tenant | 8 | 8 | 0 |
| LPB1-S09 | Bàn phím, khả dụng, hiệu năng và harness | 8 | 5 | 3 |

P0 bảo vệ đường chính, mất dữ liệu, nguồn lead/quyền và khả năng khôi phục. P1 bảo vệ tính dễ dùng, UI và hiệu năng. Mức ưu tiên của case regression không đồng nghĩa phải phát triển thêm tính năng P2.

### 4.1. Các kỹ thuật thiết kế

- Phân lớp: page trống/có nội dung; native/attached/new layout/HTML/free; target sống/xóa/khóa.
- Biên: span0,1,12,13; cột1,4,5,12,13; block78,79,80,81; sát breakpoint767/768.
- Trạng thái: picker open/cancel/resolve; drag idle/live/cancel/commit; save pending/ack/fail/conflict; draft/published.
- Negative/API validation: dữ liệu sai kiểu, reference thiếu/cross-owner/cycle; tenant trái quyền.
- Metamorphic: Undo→Redo, save→reload, clone độc lập, export→import giữ ý nghĩa; mỗi phép có oracle riêng.
- Data-driven có tham số được ghi rõ: preset list, span1..12, legacy/template×viewport; lưu kết quả từng iteration, không bỏ biến thể lỗi.

## 5. Fixture và test data có thể tái lập

Tên bên dưới là **alias logic**, ánh xạ sang ID thực được sinh từ factory/API hiện có trong môi trường test. Chưa tạo data hoặc file fixture trong lượt tài liệu này. Mỗi case có bản sao riêng. Nếu Setup case sửa một fixture (ví dụ B2 rỗng), lưu snapshot sau setup làm S0 trước bước1.

| Fixture | Nội dung định trước |
|---|---|
| F0 | Trang tạo bằng luồng blank hiện hành; chưa có Section do người dùng thêm. Placeholder hệ thống được nhận diện riêng, không nhầm với node mới. |
| FBASE | 3 Section A=Giới thiệu,B=Dịch vụ,C=Đăng ký. A có T-A; B có RB1 6/6,B1=[T-B1],B2=[IMG-B2]; C có Form-test. Mọi text là marker phân biệt. |
| FGRID | Bản test flow mới, content box1200px,gap24, Row6/6,C1/C2 có ID ổn định; nội dung theo setup mỗi case. |
| FEQUAL | Hai cột Equal, có marker/native content, W1200,gap24; không ép Grid12 trước khi thao tác. |
| FREDUCE | Row4/4/4,C1=[T1],C2=[IMG1],C3=[FORM1]; T1='Dịch vụ mẫu',IMG1=media-a.svg,FORM1 có name/email; CTA/anchor được thêm khi case yêu cầu. |
| FSTACK | B1=[T1='Đầu',T2='Cuối']; B2 rỗng; Row6/6. |
| FNATIVE | Tạo từ catalog/factory thật template imgc-04, copy+ảnh native hai cột; ghi native IDs/content trước thêm Gallery. |
| FFREE | Bản copy có một Text free trong A với tọa độ hợp lệ ghi trước, flow Row trong B và hai Section sát nhau phục vụ resize. |
| FRESP | New Row4cột, D content1200,T content720 trong frame768,M content342 trong frame390; gutter ngoài fixture24/cạnh. |
| FOVERFLOW | Span1/11; token 'A' lặp80 ký tự,ảnhlocal1600×900,form có label/input; không URL mạng ngoài. |
| F79/F78 | 79/78 block hợp lệ từ factory, IDs khác nhau, marker B001..B079/B078; attached Element cũng tính. F79 có B host+3child ở case duplicate. |
| FLEGACY | Các bản copy Agency,Blank Starter,imgc-04,Features cards,libraryv1/v2,legacy row{id,c}; mỗi bản có manifest template/version/renderer và snapshot baseline riêng. |
| FLONG | 20 Section+60 attached Element=80 block, một Element/nhãn đích trong S15, đủ nhiều cấp và asset local; không dùng trang thật. |
| FHTML | HTML2section,style scope,text HTML-ORIGINAL,ảnhlocal và script marker chỉ tăngwindow.__qaMarker; expected marker không chạy. |
| FTENANT | Hai org QA-A/QA-B,test users thuộc từng org,Page/TPL riêng; không dùng admin để giả tenant quyền thấp. |
| FFORM | Form-test trong tenant QA-A,field name/email,local CRM/event sink,runId trong external test metadata; provider outbound bị chặn. |
| FHARNESS | Runcon có resource đúnglabel,cổngloopback,1fixturepage và failure injection; không dùng resource phiên khác. |

Media test: `media-a.svg` kích thước1600×900,alt='Ảnh QA LPB1', phục vụ cùng test origin hoặc intercept. Không tải ảnh người dùng/production để làm fixture. Chuỗi Text chuẩn: T-NEW-B2,STACK-B1,OFFLINE-B2; URL CTA nội bộ `#lead-test`; email `lpb1+<runId>@example.test`. Trường runId được render ra giá trị thực và lưu trong log, không gửi nguyên placeholder.

## 6. Môi trường, setup chung và baseline

### 6.1. Hai mức môi trường

- **Component/browser fixture:** React Builder và renderer thật; auth/API/autosave bằng fixture có trạng thái và recorded payload. Phù hợp geometry/selection/target/Undo. Không đủ xác nhận DB/API tenant/publish/CRM.
- **Integration E2E:** web/API/DB/Redis/assets/mail/CRM sink test riêng; loopback/network/resource có label runId. API/migration chỉ vào DB test. Chặn external provider; publish dùng domain/origin test, không VPS/web production.
- Candidate production và deployed regression chỉ thực hiện ở nhiệm vụ build/deploy được giao sau này; thiết kế tài liệu không tự triển khai website.

### 6.2. Setup bắt buộc cho từng case

1. Tạo runId/caseId/iteration, ghi source commit+dirty manifest/hash, buildID,imageID nếu có, browser/version,OS/viewport/device/zoom và contract version.
2. Ghi baseline website ở dạng fingerprint tối thiểu: container ID/image/mount/service, cổng do test có thể ảnh hưởng; không dump secret/env/token.
3. Tạo resource cô lập, ghi ownership manifest cụ thể: names/IDs/PIDs/network/ports/temp-root, tenant/page/lead/template/media IDs sở hữu.
4. Tạo fixture qua factory/API test hoặc browser intercept, lưu spec trước test và sau setup thành S0; có checksum ID/content/reference và ảnh/rect cần thiết.
5. Ghi Expected từ case/O-GRID/O-RESP trước thao tác; bỏ qua bước phụ thuộc khi setup thất bại, vẫn chạy finally.
6. Tạo context sạch, clock/timezone/font/media deterministic; không kết nối account người dùng thật.

Baseline S0 dùng để so hành vi. Website baseline dùng để kiểm không ảnh hưởng môi trường. Hai loại evidence riêng, không lấy việc web còn HTTP200 thay cho kiểm data cleanup.

## 7. Teardown và kiểm chứng cleanup

**Áp dụng cho mọi case kể cả FAILED/BLOCKED/timeout.** Case tham chiếu profile ở Test Cases nhưng luôn phải thực thi đầy đủ phần chung. Không “restore DB website” để làm cleanup.

| Profile | Dọn đúng ownership và bằng chứng bắt buộc |
|---|---|
| CL-UI | Đóng page/context/browser do run tạo; dừng đúng worker/process và observer/server test; gỡ route/time override; xóa temp output trong root đã xác minh; giữ evidence. Kiểm PID/cổng/resource baseline, không dừng website. |
| CL-DB | Toàn bộ CL-UI; rollback transaction nếu fixture có transaction test, hoặc xóa đúng IDs/foreign keys run trong DBtest. Kiểm page/template/lead/event/media đã tạo không còn; kiểm baseline số lượng/hash dữ liệu test không thuộc run; không xóa theo tên chung. |
| CL-HARNESS | CL-DB cho run con; fault injectioncleanup được gỡ và recovery cleanup-only dọn đúng run; giữ child runFAILED. Parent chỉ được hoàn tất nếu mọi resource của cả hai child run được xác minh dọn. |

- Dọn theo ownership manifest; kiểm đường dẫn tuyệt đối thuộc temp-root trước recursive remove/move trên Windows. Không dùng wildcard/label rộng của nhiệm vụ khác.
- Mọi resource tạo thêm trong case phải tự nâng profile: có DBwrite thì áp CL-DB dù bảng case ghi CL-UI; resource không khai báo là lỗi harness.
- Bằng chứng cleanup gồm danh sách kiểm actual: process/context closed,ports released,test rows absent,network/container removed,non-run baseline unchanged và website baseline unchanged.
- Không xác nhận được mục nào thì cleanup=PENDING hoặc FAILED, overall không SUCCESS. Recovery cleanup-only có run/evidence mới, không sửa assertionFAILED của run gốc thànhPASS.
- Artifact/log/ảnh kết quả được giữ để review, không coi là rác cần xóa. Gỡ fixture/temp runtime tách với việc lưu artifact.

## 8. Automation và Test Lab

Bộ72 case **chưa tự động hóa đầy đủ**. Hiện đã có `landing-page-phase1-contract` (9 nhóm) và `landing-page-phase1-ui` (4 nhóm), cùng bộ audit tách riêng trong PHASE1-REVIEW.md. Chúng chỉ phủ một phần kịch bản; mã case LPB1 trong tài liệu không tự trở thành tên suite có thể gọi bằng runner. Mapping và các lỗi cần sửa được ghi tại COVERAGE-REVIEW.csv; không gán PASS cho đủ72case từ các nhóm test này.

| Adapter hiện có | Khả năng reuse | Khoảng trống |
|---|---|---|
| landing-page-equal-columns | LP-UI-21, equal native/attached cols, Undo/reload/mobile | Không phủ span12/tree/empty columns/targetclick mới. |
| landing-page-section-height | Flow Section N/S regression | Không thay Column span resize. |
| landing-page-text-resize | Text E/W/S regression | Không phủ responsive/HTML/new tree toàn bộ. |
| landing-page-ui | UI contracts đang được worker thực thi | Không suy toàn bộ72case đã có automation. |
| release/deployed suites tương ứng | Provenance và production regression khi đã có candidate/deploy | Không thực thi chỉ để lập tài liệu. |

Lần triển khai sau, với suite đã có adapter, dùng `node scripts/test-lab/run.cjs <suite>` theo README. Ví dụ source regression đã được cấu hình dùng server4359:

```powershell
node scripts/test-lab/landing-page-equal-columns-server.cjs
# Ở terminal khác, cùng workspace:
$env:TEST_LAB_PORT='4359'
node scripts/test-lab/run.cjs landing-page-equal-columns
node scripts/test-lab/run.cjs landing-page-section-height
node scripts/test-lab/run.cjs landing-page-text-resize
```

Đây là hướng dẫn cho lượt triển khai/test sau; **chưa chạy các lệnh trên**. Nếu cổng đã thuộc phiên khác, không dừng phiên đó; chọn cổng/hướng dẫn adapter được hỗ trợ và ghi manifest. `landing-page-ui` có cách phục vụ riêng trong README, không giả định mọi suite dùng4359.

Kế hoạch adapter mới: command/layout roundtrip + validation unit/integration; browser semantic fixtures + native mouse/keyboard; API thật tenant/version/form; public production render parity. Ưu tiên chạy cùng các contract expected trong tài liệu, không mock thuật toán layout cần kiểm. DragEvent tổng hợp được ghi rõ; không gọi nó là bằng chứng native mouse drag.

## 9. Bản ghi kết quả cần có khi thực thi

Mỗi step ở Test Cases có cột Actual và Result. Hiện chúng ghi CHƯA CHẠY/NOT_RUN. Khi chạy cần bổ sung:

| Trường | Nội dung |
|---|---|
| Run/case/iteration | IDduynhất,fixtureID,contractversion,source/build,browser,viewport/device/timezone |
| Input/Expected | Giá trị đã cố định trước thao tác, snapshot/hàmoracleversion |
| Actual | Giá trị thật: rect/IDs/order/span/payload/status/revision; không chỉ ghi “đúng” |
| Step/case result | PASS/FAILED; BLOCKED khi thiếu điều kiện; NOT_RUN khi chưa chạy. Không gộp skip vàoPASS. |
| Evidence | Screenshot/trace/log,APIreceipt và server persistence phù hợp lớp kiểm |
| Cleanup result | PASS/FAILED/PENDING/NOT_RUN kèm từngresourcecheck độc lập |
| Overall | SUCCESS chỉ khi mọi assertion bắt buộcPASS và cleanupPASS; cófailed thìFAILED; blocked thìBLOCKED, không gánSUCCESS |
| Defect | Trigger,input,expected,actual,source/build,scope,repro và linkevidence |

API fixtureack chỉ chứng minh payload/hành vi client. Assertion persistence thật phải đọc lại DB/API ở integrationstack. Screenshot/sourcevalidator không thay assertion nghiệp vụ. Một parameter iterationFAIL làm caseFAIL; giữ tất cả input/actual của iteration.

## 10. Truy vết 22 tình huống báo cáo và yêu cầu

| Báo cáo | Yêu cầu thiết kế | Case mới |
|---|---|---|
| QA-N01 | ADD-01: Add trong Section trống/dài | S01-TC001–002 |
| QA-N02 | ADD-02: Target cụ thể và phân biệt thêmSection/thêmvàoSection | S01-TC003–005,008 |
| QA-N03 | ADD-03/ACCESS-02: Picker/cancel/click/ghostclick/catalog | S01-TC005–006;S04-TC005–006;S09-TC003 |
| QA-N04 | GRID-01: Preset/equal geometry | S02-TC001 |
| QA-N05 | GRID-01–02: Tỷlệ/span/boundaries | S02-TC002–004,006 |
| QA-N06 | GRID-03/DND-02: Chiađều và native sibling | S02-TC005;S04-TC003 |
| QA-N07 | TREE-05/DND-01–04: Stack/insert/row/move | S03-TC007;S04-TC001–007 |
| QA-N08 | GRID-06/SAVE-02: EmptyColumn bềnvững | S05-TC003–004 |
| QA-N09 | GRID-05/SAVE-01: Đổipreset/Undo | S02-TC008;S05-TC001 |
| QA-N10 | GRID-04/SAVE-01/ACCESS-01: Resize/keyboard | S02-TC007;S05-TC002;S09-TC002 |
| QA-N11 | TREE-01–03/UI-01: Tree/selection/panel | S03-TC001–005;S06-TC006–007 |
| QA-N12 | TREE-04–05/SAFE-03: Lock/stale/cycle | S01-TC007;S03-TC006,008;S04-TC008;S07-TC006,008 |
| QA-N13 | RESP-01–03: Device/inheritance/overflow | S06-TC001–005,008 |
| QA-N14 | SAFE-01: Hạnmức/atomicity | S07-TC001–003 |
| QA-N15 | COMP-01: Legacy/native/free | S08-TC001–002 |
| QA-N16 | SAVE-04/UI-02: Publish và public | S05-TC007–008;S09-TC004 |
| QA-N17 | SAVE-02–03/SAFE-03: Roundtrip/network/validation | S05-TC003,005–006;S07-TC007;S09-TC005 |
| QA-N18 | SAFE-02/COMP-02: Copy/delete/reference | S07-TC004–005;S08-TC004 |
| QA-N19 | COMP-02: HTML/pack | S08-TC003–005 |
| QA-N20 | COMP-03: Rollbackreader | S08-TC006 |
| QA-N21 | SAFE-04: Tenant/Form/CRM | S08-TC007–008 |
| QA-N22 | ACCESS-01/OPS-01–02: Keyboard/perf/cleanup | S09-TC001–002,006–008 |

Tiền tố đầy đủ của mã rút gọn trong bảng là `LPB1-`. Các mã yêu cầu nội bộ ADD/GRID/TREE/DND/SAVE/RESP/SAFE/COMP/ACCESS/UI/OPS là mã truy vết của thiết kế mới này, không phải trường/API đã có.

## 11. Điều kiện vào/ra và thứ tự chạy sau khi triển khai

**Entry:** source/buildmanifest rõ; contract D01–D08 được ghi version; schema/feature đã có đủ cho case định chạy; baseline/fixture/runtimeadapter hoặc kịch bản manual phù hợp; môi trường test isolation và cleanup đã kiểm. Thiếu điều kiện thì BLOCKED, không sửa expected để chấp nhận feature thiếu.

**Thứ tự:** geometry/validation nhỏ → Add/tree/DnD/Undo → save/conflict/public → legacy/template/form/tenant/rollback → UI/keyboard/perf/harness. Regression height/text/equalcolumns chạy khi phần liên quan đã đổi; không lặp vô hạn sau khi đã đạt mà không có thay đổi mới.

**Exit đợt1:** mọi72case có kết quả thực và evidence hoặc disposition có lý do; toàn bộ P0 phảiPASS, các mục P1 ảnh hưởng dữ liệu/khảdụng không để lửng; cleanup của mọi run được xác nhận; không có lỗi critical/high chưa xử lý; legacy/public/template/form/tenant đạt phạm vi đã chốt. Case BLOCKED/NOT_RUN không được gọi đạt và phải hiển thị trong quyết định nghiệm thu.

Tài liệu này không cho phép tự coi adapter cũ là bằng chứng tính năng mới, tự publish production hoặc xóa dữ liệu website. Deploy/push thuộc nhiệm vụ triển khai được giao riêng. Hiện tại bước hoàn tất là **hai tài liệu thiết kế/case**, không có kết quả chạy mới.
