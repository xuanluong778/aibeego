# Rà soát độc lập Landing Page Builder — Phase 1

**Cập nhật mới nhất:** [kết quả sửa tuần tự sáu lỗi P1](P1-FIX-RESULTS.md). Bản sửa P0 được giữ; các phát hiện/run FAILED bên dưới là lịch sử, không tự đại diện cho source sau sửa.

**Bản sửa mới nhất:** [kết quả sửa bốn lỗi P0](P0-FIX-RESULTS.md). Giữ các run FAILED bên dưới làm lịch sử; không dùng trạng thái trước sửa làm kết luận của source mới.

**Đã kiểm chứng lại sau khi code thay đổi:** xem [PHASE1-RECHECK.md](PHASE1-RECHECK.md). Mười nhóm lỗi vẫn tái hiện; phạm vi feature flag vẫn cần chốt. CR-01 đã được giải quyết một phần: native headline chọn đúng field, nhưng card còn thiếu node body. Số liệu/run/line code bên dưới là snapshot lần rà soát đầu, không tự cập nhật theo source mới.

Ngày: 20/12/2026. Căn cứ: nội dung người dùng gửi trong Pasted text.txt, code local hiện tại, [Test Design](TEST-DESIGN.md), [72 Test Cases](TEST-CASES.md), source của các adapter và báo cáo Test Lab thực tế.

**Kết quả: 11 vấn đề cần xử lý, gồm 10 nhóm lỗi sản phẩm/command/validator đã tái hiện và 1 điểm về phạm vi feature flag cần chốt contract. Có bằng chứng Chromium thật cho 5 vấn đề; có thêm 2 thiếu sót qua đọc code và 10 điểm cần hoàn thiện bộ kiểm thử/báo cáo. Chưa đạt điều kiện nghiệm thu toàn bộ Phase 1.**

Lượt rà soát chỉ thêm công cụ kiểm tra cô lập và tài liệu/bằng chứng. **Không sửa code sản phẩm, không build/restart/deploy/push website, không ghi hoặc restore DB website.** Các app chạy trong UI test là source/component fixture, không phải bản production đang phục vụ localhost:8080.

## 1. Kết quả quan trọng nhất và phạm vi bằng chứng

| Ưu tiên | Lỗi | Bằng chứng |
|---|---|---|
| P0 | LPB1-BUG-001 — Chèn preset Text ở mức 80 block làm rơi phần tử cũ | LPB1-AUD-01; LPB1-AUD-UI05 |
| P0 | LPB1-BUG-002 — Row thứ 41 bị cắt âm thầm dù strict validation cho phép | LPB1-AUD-02 |
| P0 | LPB1-BUG-003 — Strict validator bỏ lọt block ID trùng | LPB1-AUD-04 |
| P0 | LPB1-BUG-004 — Orphan Element được chấp nhận khi trang không có root Section | LPB1-AUD-05 |
| P1 | LPB1-BUG-005 — Reference explicit Column/Row không tồn tại vẫn qua validator | LPB1-AUD-06 |
| P1 | LPB1-BUG-006 — Duplicate Row chưa remap anchor giữa các child được copy | LPB1-AUD-09 |
| P1 | LPB1-BUG-007 — Mobile bỏ qua style override của Tablet khi không có Mobile override | LPB1-AUD-03; LPB1-AUD-UI03 |
| P1 | LPB1-BUG-008 — Splitter bên trái vẫn sửa được Column bên phải đang khóa | LPB1-AUD-07; LPB1-AUD-UI01 |
| P1 | LPB1-BUG-009 — Command Move chỉ kiểm target, bỏ qua lock của Row/Column nguồn | LPB1-AUD-11 |
| P1 | LPB1-BUG-010 — Xóa một cột Chia đều không cập nhật equalCount | LPB1-AUD-08; LPB1-AUD-UI02 |
| P1 | LPB1-BUG-011 — Cờ tắt chỉnh layout chưa chặn các control ngoài span/preset | LPB1-AUD-10; LPB1-AUD-UI04 |

Phân loại:

- **Tái hiện shared/handler:** chạy hàm shared thật và hàm Builder được trích nguyên AST từ source. Store/React callbacks là fixture trong bộ nhớ; không phải HTTP/DB E2E.
- **Tái hiện browser:** Chromium chạy Builder/renderer thật với auth/API/autosave fixture. Dữ liệu thao tác, DOM và ảnh được ghi thực tế; chưa chứng minh API persistence hoặc lead/CRM.
- **Đọc code:** có đường code cụ thể cho thấy thiếu guard hoặc thiếu chức năng. Phần chưa chạy được ghi riêng, không nhập chung với lỗi đã tái hiện.
- **Coverage PARTIAL:** có một số assertion liên quan, chưa đủ toàn bộ input/step/expected của case gốc. Không có nghĩa case đầy đủ PASS.
- **Coverage NOT_COVERED:** chưa tìm được evidence thực thi riêng phù hợp case; không suy chức năng hỏng chỉ từ việc chưa có test.

## 2. Kiểm tra lại thông tin các lượt chạy trong nội dung gửi kèm

Đã đọc đủ nội dung tệp gửi kèm, gồm phần nhật ký thao tác và phần tổng kết. Các dòng “Ran/Analyzed/Edited” là nhật ký, không phải kết quả kiểm thử độc lập. Những chỉ dẫn triển khai trong nội dung dán được xem là bối cảnh, không thực hiện lại build/restart/push.

Các run JSON dưới đây tồn tại, có status PASS và cleanup PASS:

| Suite | Run gốc | Phạm vi ghi nhận |
|---|---|---|
| landing-page-phase1-contract | [83bad949d2b7](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/83bad949d2b7.json>) | 9 nhóm / 9 event assertion; PASS / cleanup PASS |
| landing-page-phase1-ui | [f9ae9ea3ba88](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/f9ae9ea3ba88.json>) | 4 nhóm / 16 event assertion; PASS / cleanup PASS |
| landing-page-unit | [43d0dd36acc7](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/43d0dd36acc7.json>) | 57; PASS / cleanup PASS |
| landing-page-api | [e70e29d6a6c8](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/e70e29d6a6c8.json>) | 8; PASS / cleanup PASS |
| landing-page-ui | [7f0eee857f72](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/7f0eee857f72.json>) | 18 nhóm / 138 event assertion; PASS / cleanup PASS |
| landing-page-equal-columns | [d6237f7a229a](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/d6237f7a229a.json>) | 1 nhóm / 32 event assertion; PASS / cleanup PASS |
| landing-page-section-height | [51e7abfb4902](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/51e7abfb4902.json>) | 1 nhóm / 38 event assertion; PASS / cleanup PASS |
| landing-page-text-resize | [07782b7a4765](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/07782b7a4765.json>) | 1 nhóm / 29 event assertion; PASS / cleanup PASS |

Các số event assertion là event do reporter phát ra, không phải số mọi `assert` nội bộ. Một case contract tổng hợp nhiều ID vẫn là một nhóm thực thi, không tự tách thành từng case gốc đã đạt.

Đã chạy lại đủ8suite bằng đúng adapter qua Test Lab4318 trên source đang rà soát:

| Run mới | Suite | Kết quả assertion | Cleanup |
|---|---|---|---|
| [e6020c176868](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/e6020c176868.json>) | landing-page-phase1-contract | 9/9 nhóm PASS | PASS |
| [d47018e878d3](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/d47018e878d3.json>) | landing-page-phase1-ui | 4/4 nhóm, 16 event assertion PASS | PASS |
| [030490c3a6fe](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/030490c3a6fe.json>) | landing-page-unit | 57/57 nhóm PASS | PASS |
| [fa52176ca5f2](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/fa52176ca5f2.json>) | landing-page-api | 8/8 nhóm PASS | PASS |
| [78019c4cf446](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/78019c4cf446.json>) | landing-page-ui | 18/18 nhóm, 138 event assertion PASS | PASS |
| [d23fff80ef7c](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/d23fff80ef7c.json>) | landing-page-equal-columns | 1/1 nhóm, 32 event assertion PASS | PASS |
| [274045b42da2](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/274045b42da2.json>) | landing-page-section-height | 1/1 nhóm, 38 event assertion PASS | PASS |
| [6e8b8e183823](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/6e8b8e183823.json>) | landing-page-text-resize | 1/1 nhóm, 29 event assertion PASS | PASS |

Đã chạy bộ kiểm tra bổ sung với expected giữ nguyên, nhằm kiểm những đường còn thiếu:

| Run mới | Loại kiểm tra | Kết quả | Cleanup / website baseline |
|---|---|---|---|
| [6e28ec60685b](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-audit/6e28ec60685b.json>) | 12 probe shared/handler, Docker readonly + network none | **11 FAILED, 1 PASS** | PASS, baseline không đổi |
| [55372fe55ae4](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-audit-ui/55372fe55ae4.json>) | 5 case Chromium độc lập | **5 FAILED** | PASS, context/browser/cổng/container đã dọn, baseline không đổi |

Các case FAIL mới là bằng chứng không đạt expected đã đặt trước; **không sửa oracle hoặc chuyển chúng thành PASS**. Năm FAIL browser kiểm chứng lại5vấnđề trong nhóm shared/handler, không cộng thành16lỗi độc lập. Riêng AUD-10/UI04 về phạm vi featureflag phải chốt ý nghĩa editing-disabled trước khi kết luận sửa sản phẩm hay điều chỉnh contract cho lượt sau; kết quả FAIL đã chạy vẫn được giữ nguyên. Control LPB1-AUD-12 kiểm preset8/4 và clone hợp lệ PASS.

Trang báo cáo:

- [Test Lab các run gốc/rerun](http://127.0.0.1:4318).
- [Test Lab audit shared/handler](http://127.0.0.1:4363), run6e28ec60685b.
- [Test Lab audit Chromium](http://127.0.0.1:4364), run55372fe55ae4.

Hai report server4363/4364 được giữ chạy để mở báo cáo; đây không phải cổng fixture trình duyệt. Cổng fixture, browser/context và container phục vụ từng lượt đã được dọn theo các cleanup event. Không dừng website để cleanup.

Đọc testcase/log/json cụ thể để biết scope. Cả8suite trong bảng rerun đã được thực thi mới và cleanupPASS. Các run gốc ở bảng trước vẫn là lịch sử riêng; không thay bằng run mới và không cộng các lượt kiểm cùng contract thành số case nghiệp vụ độc lập.

Suite API lịch sử có các nhóm autosave/concurrency, recover/version, domain, lead/chatbot/tracking. Sự tồn tại của 8 nhóm đó chưa chứng minh các payload layout mới hoặc reference lỗi ở BUG003–005 đã được gửi qua HTTP và kiểm persisted draft.

## 3. Các lỗi cần sửa theo thứ tự ưu tiên

### 3.1. LPB1-BUG-001 — P0: Chèn preset Text ở mức 80 block làm rơi phần tử cũ

- **Case liên quan:** `LPB1-S07-TC001`, `LPB1-S07-TC002`, `LPB1-S01-TC003`.
- **Tái hiện:** LPB1-AUD-01; LPB1-AUD-UI05. Có bằng chứng Chromium và shared/handler.
- **Setup/input:** 80 block hợp lệ; chọn Column đã có nội dung; bấm Văn bản rồi preset tiêu đề.
- **Expected trước chạy:** Từ chối nguyên thao tác; giữ tất cả ID/nội dung cũ, không thêm Text mới, không báo chèn thành công.
- **Actual:** Handler giữ count=80 nhưng allOriginalIds=false và newTitle=true. Chromium ghi nhận mất original_78, thêm benefits_zrmr8xxu.
- **Nguồn:** [apps/web/src/components/landing-pages/landing-page-builder.tsx:2545](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-builder.tsx:2545>), [packages/shared/src/landing-page-lifecycle.ts:652](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-lifecycle.ts:652>).
- **Nguyên nhân:** Các hàm insertTitle/Paragraph/List/Button/Media… chuẩn hóa bằng sanitizeLandingPageDraftSpec trước khi pushHistory kiểm giới hạn. Sanitizer đã slice(0,80), nên guard count trong pushHistory không còn thấy 81.
- **Hướng sửa sản phẩm:** Kiểm hạn mức trên raw transaction trước mọi sanitize; dùng một command thêm block thống nhất cho click/drag/library/preset. Commit thất bại không đổi selection, dirty/history hoặc phát thông báo thành công.
- **Cần bổ sung Test Design/Test Case:** Mở rộng S07-TC001/002 thành ma trận từng entry point Text, Paragraph, List, Button, Group, Media, Form, Countdown và drag. So manifest toàn bộ ID/content trước/sau, không chỉ so tổng count.
- **Cleanup của lượt tái hiện:** PASS. **Trạng thái sửa:** CHƯA SỬA; lượt này chỉ kiểm tra.

### 3.2. LPB1-BUG-002 — P0: Row thứ 41 bị cắt âm thầm dù strict validation cho phép

- **Case liên quan:** `LPB1-S05-TC003`, `LPB1-S07-TC007`.
- **Tái hiện:** LPB1-AUD-02. Có bằng chứng shared/handler; chưa kiểm biến thể này qua UI/HTTP đầy đủ.
- **Setup/input:** Một Section có 41 lpRows hợp lệ với ID/Column khác nhau.
- **Expected trước chạy:** Bảo toàn đủ metadata hoặc từ chối rõ ràng và atomic trước lưu; không cắt âm thầm.
- **Actual:** validateLandingPageLayoutIntegrity trả ok=true; sanitizeLandingPageSpec chỉ còn 40 Row. Probe validatedRejectOrPreserved=false.
- **Nguồn:** [packages/shared/src/landing-page-section-rows.ts:489](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-section-rows.ts:489>), [packages/shared/src/landing-page-section-rows.ts:511](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-section-rows.ts:511>).
- **Nguyên nhân:** sanitizeLpRows dùng input.slice(0,40), nhưng validateLpRowsStrict và luồng thêm Row không có hạn mức tương ứng.
- **Hướng sửa sản phẩm:** Chốt giới hạn Row công khai; kiểm trước add/import/save/clone ở client và server, hoặc bỏ truncation với giới hạn được kiểm chứng. Bảo toàn cấu hình khi từ chối.
- **Cần bổ sung Test Design/Test Case:** Bổ sung case riêng biên 39/40/41 Row, gồm Row rỗng và Row có child. Kiểm UI message/selection, reload và public; hạn mức Row tách khỏi 80 block.
- **Cleanup của lượt tái hiện:** PASS. **Trạng thái sửa:** CHƯA SỬA; lượt này chỉ kiểm tra.

### 3.3. LPB1-BUG-003 — P0: Strict validator bỏ lọt block ID trùng

- **Case liên quan:** `LPB1-S07-TC007`, `LPB1-S07-TC005`.
- **Tái hiện:** LPB1-AUD-04. Có bằng chứng shared/handler; chưa kiểm biến thể này qua UI/HTTP đầy đủ.
- **Setup/input:** blocks gồm hai block root cùng id='duplicate'.
- **Expected trước chạy:** Validator từ chối; API giữ nguyên draft hợp lệ.
- **Actual:** Validator trả ok=true. Đây là tái hiện trên shared validator, chưa gửi HTTP cho biến thể này.
- **Nguồn:** [packages/shared/src/landing-page-lifecycle.ts:502](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-lifecycle.ts:502>).
- **Nguyên nhân:** Validator dùng Set cho Section ID và Map cho child nhưng chưa kiểm tính duy nhất của mọi block.id trước khi insert.
- **Hướng sửa sản phẩm:** Validate ID bắt buộc/đúng định dạng/duy nhất trên toàn trang, bao gồm root và attached Element; reject trước sanitizer.
- **Cần bổ sung Test Design/Test Case:** Bổ sung root-root, root-child, child-child duplicate và ID rỗng; thêm HTTP integration kiểm không thay draft/revision sau request bị từ chối.
- **Cleanup của lượt tái hiện:** PASS. **Trạng thái sửa:** CHƯA SỬA; lượt này chỉ kiểm tra.

### 3.4. LPB1-BUG-004 — P0: Orphan Element được chấp nhận khi trang không có root Section

- **Case liên quan:** `LPB1-S07-TC007`, `LPB1-S07-TC004`.
- **Tái hiện:** LPB1-AUD-05. Có bằng chứng shared/handler; chưa kiểm biến thể này qua UI/HTTP đầy đủ.
- **Setup/input:** Chỉ một attached Element, sectionId='missing', không có root Section.
- **Expected trước chạy:** Từ chối orphan, không lưu Element không có owner.
- **Actual:** Validator trả ok=true khi roots=0; rejected=false.
- **Nguồn:** [packages/shared/src/landing-page-lifecycle.ts:586](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-lifecycle.ts:586>).
- **Nguyên nhân:** Điều kiện kiểm owner dùng sectionIds.size>0 trước khi kiểm !sectionIds.has(sectionId). Trường hợp không có root bỏ qua bước này.
- **Hướng sửa sản phẩm:** Luôn kiểm owner phải tồn tại và là root hợp lệ, không miễn kiểm khi tập root rỗng.
- **Cần bổ sung Test Design/Test Case:** Bổ sung zero-root, xóa owner cuối và orphan trong import/recover; HTTP test xác minh draft không bị thay đổi.
- **Cleanup của lượt tái hiện:** PASS. **Trạng thái sửa:** CHƯA SỬA; lượt này chỉ kiểm tra.

### 3.5. LPB1-BUG-005 — P1: Reference explicit Column/Row không tồn tại vẫn qua validator

- **Case liên quan:** `LPB1-S07-TC007`, `LPB1-S07-TC006`.
- **Tái hiện:** LPB1-AUD-06. Có bằng chứng shared/handler; chưa kiểm biến thể này qua UI/HTTP đầy đủ.
- **Setup/input:** Section có lpRows hợp lệ; child dùng row.id='missing_row', colId='missing_col'.
- **Expected trước chạy:** Từ chối reference explicit không tồn tại; giữ legacy {id,c} theo contract riêng.
- **Actual:** Validator trả ok=true, rejected=false.
- **Nguồn:** [packages/shared/src/landing-page-lifecycle.ts:600](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-lifecycle.ts:600>).
- **Nguyên nhân:** Row/Column chỉ được kiểm ownership/colId bên trong if(owner); owner không tồn tại thì không sinh lỗi.
- **Hướng sửa sản phẩm:** Phân biệt legacy row ref với explicit colId; explicit ref phải có Row, Column đúng Section và c/colId nhất quán.
- **Cần bổ sung Test Design/Test Case:** Bổ sung missing row, missing column, c/colId lệch, colId sai kiểu; giữ positive legacy row không có lpRows để tránh phá tương thích.
- **Cleanup của lượt tái hiện:** PASS. **Trạng thái sửa:** CHƯA SỬA; lượt này chỉ kiểm tra.

### 3.6. LPB1-BUG-006 — P1: Duplicate Row chưa remap anchor giữa các child được copy

- **Case liên quan:** `LPB1-S07-TC005`, `LPB1-S08-TC004`, `LPB1-S08-TC008`.
- **Tái hiện:** LPB1-AUD-09. Có bằng chứng shared/handler; chưa kiểm biến thể này qua UI/HTTP đầy đủ.
- **Setup/input:** Một Row có Form và CTA; anchor của CTA trỏ submit của Form. Duplicate Row.
- **Expected trước chạy:** CTA copy tham chiếu Form copy, các ID/field/reference độc lập; bản gốc nguyên vẹn.
- **Actual:** copyAnchorPointsToCopyForm=false: anchor của CTA copy vẫn trỏ Form gốc. Probe dùng handler thực, chưa submit lead/CRM.
- **Nguồn:** [apps/web/src/components/landing-pages/landing-page-builder.tsx:4268](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-builder.tsx:4268>).
- **Nguyên nhân:** handleDuplicateRow remap Row/Column nhưng không xây map ID của tất cả child để remap anchor/action/meta chéo child như đường duplicate Section.
- **Hướng sửa sản phẩm:** Dùng chung một cơ chế clone graph: block/nested field/row/col IDs, anchor và metadata liên quan; không chỉ đổi row ref.
- **Cần bổ sung Test Design/Test Case:** Tách duplicateBlock, duplicate Row, duplicate Section, template clone thành biến thể riêng. Có Form+CTA+anchor+inline style; kiểm bản gốc và submit ở stack test.
- **Cleanup của lượt tái hiện:** PASS. **Trạng thái sửa:** CHƯA SỬA; lượt này chỉ kiểm tra.

### 3.7. LPB1-BUG-007 — P1: Mobile bỏ qua style override của Tablet khi không có Mobile override

- **Case liên quan:** `LPB1-S06-TC003`, `LPB1-S06-TC004`, `LPB1-S06-TC001`.
- **Tái hiện:** LPB1-AUD-03; LPB1-AUD-UI03. Có bằng chứng Chromium và shared/handler.
- **Setup/input:** Base gap24; Tablet gap0 và paddingTop12; chưa có Mobile override.
- **Expected trước chạy:** Theo contract cascade hiện tại, style Mobile kế thừa gap0/padding12. Quy tắc mặc định span Mobile12 cần ghi riêng.
- **Actual:** Browser: Tablet 0px, Mobile 24px. Shared resolver: gap24, paddingTop=null, hidden=false thay vì cấu hình Tablet.
- **Nguồn:** [packages/shared/src/landing-page-section-rows.ts:681](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-section-rows.ts:681>).
- **Nguyên nhân:** Resolver chọn Mobile override trực tiếp hoặc base; không merge Tablet vào Mobile. Các bucket padding/align/order/visibility có pattern tương tự.
- **Hướng sửa sản phẩm:** Chốt rõ cascade cho từng thuộc tính; dùng chung resolver đúng Base→Tablet→Mobile cho style cần kế thừa. Phân biệt span preset và visibility theo thiết bị trước khi mở rộng.
- **Cần bổ sung Test Design/Test Case:** Thêm matrix base-only/tablet-only/mobile-only/both và reset. Trường hợp gap0/padding12 phải có DOM và round trip; visibility độc lập hay cascade cần ghi quyết định rõ, không sửa expected sau run.
- **Cleanup của lượt tái hiện:** PASS. **Trạng thái sửa:** CHƯA SỬA; lượt này chỉ kiểm tra.

### 3.8. LPB1-BUG-008 — P1: Splitter bên trái vẫn sửa được Column bên phải đang khóa

- **Case liên quan:** `LPB1-S07-TC008`, `LPB1-S02-TC007`, `LPB1-S03-TC006`, `LPB1-S09-TC002`.
- **Tái hiện:** LPB1-AUD-07; LPB1-AUD-UI01. Có bằng chứng Chromium và shared/handler.
- **Setup/input:** Row6/6; cột trái mở, cột phải locked=true; focus splitter, ArrowRight.
- **Expected trước chạy:** Không được đổi kích thước cặp có một Column bị khóa.
- **Actual:** Browser đổi thành7/5; helper với delta2 đổi thành8/4.
- **Nguồn:** [apps/web/src/components/landing-pages/landing-page-section-elements.tsx:419](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-section-elements.tsx:419>), [packages/shared/src/landing-page-section-rows.ts:1243](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-section-rows.ts:1243>).
- **Nguyên nhân:** showSplitter chỉ kiểm khóa cột hiện tại, không kiểm cột kế tiếp; resizeRowColumnPair không kiểm locked của hai Column.
- **Hướng sửa sản phẩm:** Kiểm cả hai Column ở UI và command; áp dụng cho pointer, keyboard, numeric/stale callback và thay đổi lock giữa gesture.
- **Cần bổ sung Test Design/Test Case:** Ma trận lock trái/phải/cả hai/row/section; thử mouse+keyboard và lock trong lúc kéo. So spec/dirty/history không đổi khi bị chặn.
- **Cleanup của lượt tái hiện:** PASS. **Trạng thái sửa:** CHƯA SỬA; lượt này chỉ kiểm tra.

### 3.9. LPB1-BUG-009 — P1: Command Move chỉ kiểm target, bỏ qua lock của Row/Column nguồn

- **Case liên quan:** `LPB1-S03-TC007`, `LPB1-S04-TC008`, `LPB1-S07-TC008`.
- **Tái hiện:** LPB1-AUD-11. Có bằng chứng shared/handler; chưa kiểm biến thể này qua UI/HTTP đầy đủ.
- **Setup/input:** Element không khóa riêng nhưng thuộc Row nguồn locked=true; chuyển sang target Row mở.
- **Expected trước chạy:** Command từ chối vì lock tổ tiên nguồn; Element giữ owner cũ.
- **Actual:** Handler thực đổi sourceSection từ host sang target. UI tree có disable một số nút nên đây là bằng chứng ở command/stale-callback, chưa tái hiện thao tác browser trực tiếp.
- **Nguồn:** [apps/web/src/components/landing-pages/landing-page-builder.tsx:4413](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-builder.tsx:4413>).
- **Nguyên nhân:** handleMoveElementToTarget kiểm el.locked/targetHost.locked và khóa target; chưa resolve nguồn Section/Row/Column.
- **Hướng sửa sản phẩm:** Dùng guard lock tổ tiên cho cả source/target tại thời điểm commit; áp dụng mọi entry point, không chỉ disable nút.
- **Cần bổ sung Test Design/Test Case:** Thêm biến thể source locked, target locked, khóa sau khi mở menu và cross-section move; giữ ID/order khi move hợp lệ.
- **Cleanup của lượt tái hiện:** PASS. **Trạng thái sửa:** CHƯA SỬA; lượt này chỉ kiểm tra.

### 3.10. LPB1-BUG-010 — P1: Xóa một cột Chia đều không cập nhật equalCount

- **Case liên quan:** `LPB1-S02-TC005`, `LPB1-S05-TC004`.
- **Tái hiện:** LPB1-AUD-08; LPB1-AUD-UI02. Có bằng chứng Chromium và shared/handler.
- **Setup/input:** Row Equal3; xóa cột giữa để còn hai cột.
- **Expected trước chạy:** Còn hai track chia đều toàn Row, không chừa track rỗng không có Column.
- **Actual:** Còn2 Column nhưng desktop grid vẫn repeat(3,minmax(0,1fr)); browser đo3 track.
- **Nguồn:** [apps/web/src/components/landing-pages/landing-page-builder.tsx:4356](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-builder.tsx:4356>).
- **Nguyên nhân:** handleDeleteColumn chỉ thay columns; row.equalCount vẫn3 và sanitizer/resolver ưu tiên giá trị đó.
- **Hướng sửa sản phẩm:** Đồng bộ equalCount khi thêm/xóa/đổi preset hoặc derive từ columns; giữ empty Column được chủ động tạo, không nhầm với track thừa.
- **Cần bổ sung Test Design/Test Case:** Bổ sung Equal3→2 và5→4, xóa đầu/giữa/cuối; kiểm DOM geometry, model, save/reload và Undo/Redo. Đây là case thiếu trong bộ hiện tại.
- **Cleanup của lượt tái hiện:** PASS. **Trạng thái sửa:** CHƯA SỬA; lượt này chỉ kiểm tra.

### 3.11. LPB1-BUG-011 — P1: Cờ tắt chỉnh layout chưa chặn các control ngoài span/preset

**Phân loại: cần chốt contract/UI nhất quán.** Đã tái hiện control gap vẫn sửa được và banner báo tạm tắt chỉnh layout. D06 hiện tập trung bảo toàn dữ liệu/reader; nếu sản phẩm chủ ý cho sửa spacing khi chỉ đóng băng cấu trúc cột, cần ghi rõ phạm vi đó trước lượt test mới. Chưa khẳng định mọi thao tác spacing dưới flag là lỗi nghiệp vụ. Không đổi kết quả FAIL của AUD-10/UI04 đã chạy để thành PASS.

- **Case liên quan:** `LPB1-S08-TC006`, `LPB1-S06-TC006`.
- **Tái hiện:** LPB1-AUD-10; LPB1-AUD-UI04. Có bằng chứng Chromium và shared/handler.
- **Setup/input:** meta.rowLayoutDisabled=true; chọn Row và trường gap.
- **Expected trước chạy:** Contract editing-disabled phải nhất quán: giữ dữ liệu và chặn sửa layout, hoặc xác định rõ các thao tác được phép trước test.
- **Actual:** Browser gap input vẫn enabled; gọi updaterow trong chế độ disabled đổi gap24→0.
- **Nguồn:** [apps/web/src/components/landing-pages/landing-page-builder.tsx:4130](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-builder.tsx:4130>), [apps/web/src/components/landing-pages/landing-page-row-inspector.tsx:108](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-row-inspector.tsx:108>).
- **Nguyên nhân:** Một số handler có guard runtimeRowLayoutDisabled, nhưng updateRowConfig/updateColumnConfig và nhiều control chỉ kiểm lock.
- **Hướng sửa sản phẩm:** Chốt phạm vi flag; áp dụng guard tập trung và UI tương ứng cho gap/padding/visibility/rename/delete/duplicate theo phạm vi đã chọn.
- **Cần bổ sung Test Design/Test Case:** D06 cần hai gate riêng: flag trên reader mới và rollback reader cũ thật. Test đủ control/mutation, không chỉ kiểm flag được serialize và cột12 còn trong object.
- **Cleanup của lượt tái hiện:** PASS. **Trạng thái sửa:** CHƯA SỬA; lượt này chỉ kiểm tra.

### 3.12. Hình minh họa: xóa cột Chia đều nhưng còn track thừa

[Mở ảnh lỗi Equal3→2](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/55372fe55ae4/audit-equal-delete.png>). Row có hai Column, Inspector báo2cột nhưng vùng bên phải còn trống vì grid vẫn3track. Giá trị computed style và số cell được ghi trong assertion LPB1-AUD-UI02; ảnh không thay thế assertion.

[Mở ảnh flag tắt layout nhưng gap vẫn chỉnh được](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/55372fe55ae4/audit-disabled-inspector.png>). Banner thông báo tắt chỉnh layout, các control preset bị mờ nhưng gap/padding vẫn hoạt động. LPB1-AUD-UI04 ghi gapDisabled=false.

## 4. Hai thiếu sót phát hiện qua đọc code — chưa có case browser tái hiện riêng

### CR-01 — Tree chưa có lựa chọn native field/item và selection vẫn theo block

- Truy vết: LPB1-S03-TC002, TC003 và CAN-01/STR-03.
- [TreeElementLeaf](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-add-components-panel.tsx:1819>) chỉ có block-level leaf; callback `onSelectBlock(id)` không mang field/item target. [Builder nối selection](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-builder.tsx:8730>) gọi `selectCanvas({blockId:id, element:'section'})`.
- Chưa có projection đầy đủ headline/subheadline/native card title/body/form field thành node có selection riêng trong tree đã khảo sát.
- Đây là khoảng trống implementation so với case chọn CARD-BODY trong native card, cần bổ sung đường truyền `blockId/element/field` và reuse selection hiện hành.
- Chưa chạy lại case CARD-BODY bằng browser trong lượt này. Không đánh dấu S03-TC002 FAIL E2E hoặc PASS khi chưa chạy.

### CR-02 — Element leaf trong tree chưa có tương tác chọn bằng bàn phím rõ ràng

- Truy vết: LPB1-S09-TC001 và yêu cầu selection/keyboard của STR/CAN.
- Wrapper leaf là `div onClick`, chưa có `role/tabIndex/onKeyDown` cho hành động chọn node. Các nút Move/Duplicate/Delete bên trong không tương đương chọn field bằng bàn phím.
- Cần chốt keyboard contract cho tree và kiểm focus/Enter/Space/arrow/Escape thực tế. Dùng semantics tree hoặc nút chọn phù hợp; tránh Tab vô tình kích hoạt hành động phá dữ liệu.
- Đây là kết quả đọc code, chưa phải chứng nhận thất bại toàn bộ accessibility của ứng dụng.

## 5. Những điểm cần sửa trong Test Design, Test Cases và adapter

**Giữ expected bảo toàn dữ liệu, lock và tính nhất quán. Các thay đổi dưới đây bổ sung độ phủ/bằng chứng; không hạ yêu cầu để chấp nhận lỗi.**

| ID | Vấn đề kiểm thử | Bằng chứng | Cần sửa |
|---|---|---|---|
| TEST-01 | 72case chưa được ánh xạ theo execution đủ bước | Reporter dùng tên gộp TC001..TC003, 4nhómUI đại diện nhiều suite | Registry mapping tới từng case/iteration và trạng thái PARTIAL/FULL; không gán PASS đại trà. |
| TEST-02 | Oracle biên80 chỉ so count nên lọt mất dữ liệu | CasePERF so đúng80; AUD-UI05 cũng count80 nhưng mấtoriginal_78 | So manifest mọi ID/content/reference và dirty/history/save message, từng entrypoint. |
| TEST-03 | Chưa thiết kế biên40/41 Row | Sanitizer có slice40, strict validator không reject | Chốt giới hạnRow, thêm biên39/40/41, add/import/recover/clone/reload, Rowrỗng/cóchild. |
| TEST-04 | Chưa kiểm cascade Tablet-only→Mobile và guard hai phía splitter | Test dùng default responsive và gapDesktop0 | Matrixoverride/reset từngbucket; locktrái/phải/source/target/stalegesture. |
| TEST-05 | D08 chưa được đo theo thiết kế | UI PERF chỉ1open+5selection, threshold15s/1.5s | D08 cần baseline/candidate cùng môi trường,5warmup+20samples,P95 và thresholdchốttrước; thiếu thì BLOCKED. |
| TEST-06 | Tên/miêu tả rộng hơn assertion thực tế | “Empty Column after Reload” không có reload; “Leak Check” không đo listener/observer; “Lock/Hide” chưa có thao tác khóa/ẩn riêng | Tách case nhỏ, bổ sung đúng thao tác hoặc đổi tên đúng phạm vi; không gọi là nghiệm thu đủ các tính năng đó. |
| TEST-07 | Geometry UI dùng tolerance2px, khácdesign≤1px; seed trực tiếp và CSS override | ui-cases.cjs dùngnear(...,2.0),addStyleTag maxWidth/padding/border | Giữfixture số đo có contract; thêm chạy không overrideCSS ở renderer/public; mọi thay đổi tolerance phải có quyết định trước run mới. |
| TEST-08 | Unit “API integrity/rollback” chưa chứng minh HTTP persistence/reader cũ | Contract test importshared, không callLandingPagesService/HTTP; flag được thử bằng current sanitizer | Tách unit/API integration/old-reader rollback; kiểm DBtest draft không đổi khi reject và oldreader không truncate. |
| TEST-09 | Reporter không ghi input/expected/actual từngassert | phase1 reporter chỉ phát assertionsPass/pass/duration theo tên nhóm | Phát step/assert event với inputcụthể, expectedcốđịnh, actualvalues và iteration; giữ full raw test log. |
| TEST-10 | Cleanup recovery và provenance chưa đủ mạnh khi command lỗi hoặc source dirty | Contract worker baselinecatch trả[],cleanup-only không so websitebaseline; metadata sourceHashes không bao trùm product files | Bắt lỗi docker command, fail nếu baselineunknown; hash productsource/fixture/build; faultinject kiểm cleanupfail/recovery theo S09-TC008. |

Nguồn adapter: [PERF/limit](<D:/Backup VPS/Backup new/aibeego/scripts/test-lab/landing-page-phase1-ui-cases.cjs:548>), [Geometry](<D:/Backup VPS/Backup new/aibeego/scripts/test-lab/landing-page-phase1-ui-cases.cjs:255>), [Reporter](<D:/Backup VPS/Backup new/aibeego/scripts/test-lab/landing-page-phase1-reporter.cjs:14>), [Cleanup/baseline](<D:/Backup VPS/Backup new/aibeego/scripts/test-lab/landing-page-phase1-contract-worker.cjs:29>), [Contract test source](<D:/Backup VPS/Backup new/aibeego/tests/landing-page/phase1/LPB1-phase1-contract.test.ts:1>).

### 5.1. D04 và D06 cần phân định rõ trước khi sửa

- D04: ghi rõ thuộc tính nào cascade (gap/padding/style), thuộc tính nào có default theo preset thiết bị (span Mobile12), và visibility độc lập hay kế thừa. GapTablet0→Mobile24 đang trái cascade của thiết kế. Không âm thầm dùng defaultspan để giải thích thay đổigap.
- D06: flag disable trên reader mới chỉ là một phần. Rollback reader cũ phải giữ dữ liệu hoặc chặn lưu an toàn. Một flag được serialize không chứng minh toàn bộ old-reader roundtrip.
- Hạn mức Row: thiết kếv1 chỉ nêu80block, chưa quy định40Row. Expected an toàn đã cố định là không cắt âm thầm; quyết định hạn mức cụ thể phải được ghi trước lượt chạy tiếp.
- Sửa tên trạng thái tài liệuv1 mang ngày19/12 thành “snapshot thiết kế ban đầu”; liên kết sang báo cáo thực thi20/12, giữ các expected gốc và kết quả lịch sử.

## 6. Đối chiếu toàn bộ 72 Test Cases

[Tải bảng72case CSV](<D:/Backup VPS/Backup new/aibeego/docs/test case/landing-page-builder-upgrade-phase-1/COVERAGE-REVIEW.csv>) có từngcaseID, title, coverage, full_case_execution, lỗi liên quan, auditID và bước còn thiếu.

| Phân loại | Số case gốc |
|---|---:|
| Có bằng chứng kiểm một phần (PARTIAL) | 38 |
| Chưa có bằng chứng thực thi phù hợp để nghiệm thu case (NOT_COVERED) | 34 |
| Đủ bằng chứng FULL theo toàn bộ bước/expected của case gốc | 0 |
| Đã đối chiếu ID/nội dung/phạm vi trong đợt rà soát | 72 |

Không có nghĩa72tính năng đều hỏng. Đây là mức độ bằng chứng khi so đúng từng kịch bản gốc. Nhiều primitive/luồng cơ bản đang có và các suite hiện tại PASS; các casegốc còn thiếu từng bước, tham số, DB/public hoặc cleanup faultpath nên chưa được gọi FULL.

### 6.1. Ma trận tính năng giai đoạn1

| Nhóm tính năng | Đã có bằng chứng gì | Lỗi/khoảng trống còn lại |
|---|---|---|
| Add/target/search | ClickVideo đúngColumn, empty search, cancelMedia, browserTextclick | Text80 mất dữ liệu; Media/Form/Button happy-path chưa đủ; targetstale cần E2E. |
| Grid12/Equal/preset | Span helpers, preset seededDOM, split6/6→8/4, giảm3Text→2cột | Equaldelete trackthừa, row41truncation; chưa đầyđủ userinsert/12columnspan1/wrap1..12/roundtrip. |
| Tree/selection | Sectioncount, attached Element projection, renameColumn/XSS | Nativefield selection/keyboardleaf thiếu; canvas↔tree và giữscroll chưa nghiệmthuđủ. |
| Drag/drop | Nativeequal regression và splitterpointer | Explicitgrid12dropintent, zoom/scroll, ghostclick vàsource/targetlock còn thiếu. |
| Inspector/lock/hidden | Gap0, cơbảnRow/Column, keyboardsplitter | Lockedneighbor vẫnresize; flagdisablekhôngđủ; sourcelockmove command bỏlọt. |
| Save/history | SplitterUndo/Redo vàcác regression lưu hiệncó | EmptyColumnreload, lossnetwork/conflict/publishflush cho newlayout chưa E2Eđủ. |
| Validation/clone | Một số badspan/cross-section/cycle, cloneSpecIDs | DuplicateblockID/orphan0root/unknownexplicitrowlọt; duplicateRowanchorkhôngremap. |
| Responsive | Desktop/Tablet/Mobile sốhàng/span, tokenwrap | Tablet→Mobile styleinheritance lỗi; publicviewport/realmedia vàoverride/resetmatrix thiếu. |
| Compatibility/rollback | Sharedvalidatesystemtemplates, oldresize/equal regressions | Chưaoldreaderthật/HTMLpack/templateclone2pages/publicformCRM/tenant cho newlayoutđủ. |
| Performance/accessibility/cleanup | 80blockfixture,5selectiontimings, case-levelcontexts được đóng | ChưaD08baseline/P95; thiếufullkeyboard; cleanupfaultinject vàprovenancecầnhoànthiện. |

## 7. Backlog Test Cases cần bổ sung hoặc mở rộng

Các dòng dưới là đề xuất regression bám lỗi đã phát hiện, **không tự đổi tổng72casegốc thành đã chạy**. Dùng auditIDs để truy vết lượt tái hiện và gán case mới có ID ổn định nếu bổ sung vào bộ chính.

| Ưu tiên | Test cần có | Setup/thao tác | Expected |
|---|---|---|---|
| P0 | Biên80 cho mọi lối thêm | 80block, chọngiữa/đầuhàng, clickText/Image/Button/Form vàdrag/library | Rejectatomic, đủmọi ID/content/referencecũ; không báo success. |
| P0 | BiênRow39/40/41 | 1Section, metadataRowrỗng/cóElement; add/import/reload | Giữđủhoặcrejectrõ trướccommit; khôngtruncate. |
| P0 | DuplicateblockID | root-root/root-child/child-child,IDrỗng | Client/serverreject vàDBtestdraftnguyênvẹn. |
| P0 | Orphan/explicitref | roots0,missingparent,rowmissing,colmissing,c/colIdlệch | Rejectreferenceinvalid; positivelegacyrowgiữnguyêntươngthích. |
| P1 | DuplicateRowgraph | Form+CTA+anchor+inline styles,nestedfieldIDs | Copytargets đúngcopy,original khôngđổi,submitCRMđúngnguồn. |
| P1 | Cascadeoverride | Base24,Tablet0/padding12,Mobileunset/reset | Styleđúngcascade ởmodel/DOM/public/save-reload. |
| P1 | Lockmatrix | trái/phải/both,row/section,source/target,lockmidgesture | Khôngmutationkhibịkhóa,mộtgesturemộtUndo khiđượcphép. |
| P1 | Equaldelete | 3→2/5→4,xóađầu/giữa/cuối,cóchildvàrỗng | TracksbằngsốColumn,hìnhhọcđúng,Undo/reloadgiữdữliệu. |
| P1 | Flag/rollbackmatrix | flagofftrênreaderhiệncó vàoldreadercụthể | Disableđúngphạmvi,oldreaderkhôngsuygiảmdữliệu5..12. |
| P1 | Nativefield/keyboardtree | Featurescardtitle/body; Tab/Enter/Space/canvasclick | ChọnđúngfieldInspector,focusvisible vàkhôngnhầmSection. |
| P1 | Performance D08 | baseline+candidate,cùngfixture,5warmup+20samples | P95theothresholdđãchốt; thiếuđiềukiệnthìBLOCKED. |
| P0 gate | Integration/security/cleanup | API/DBtest,2tenant,version/publicform,faultrun | Đúngquyền/nguồn/atomicity; cleanupfailkhôngSUCCESS,khôngđụngDBwebsite. |

## 8. Bằng chứng và cách tái hiện audit

Các file audit đọc source thật qua mountreadonly và chỉ ghi artifact của test:

- [12 probes có expected cố định](<D:/Backup VPS/Backup new/aibeego/tmp/landing-phase1-audit/probes.ts>).
- [Docker worker và cleanup](<D:/Backup VPS/Backup new/aibeego/tmp/landing-phase1-audit/worker.cjs>).
- [5 browser case](<D:/Backup VPS/Backup new/aibeego/tmp/landing-phase1-audit/ui-cases.cjs>).
- [Browser adapter reuse harness hiện có](<D:/Backup VPS/Backup new/aibeego/tmp/landing-phase1-audit/ui-worker.cjs>).
- [Log input/expected/actual shared/handler](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-audit/6e28ec60685b/probes.log>).
- [Manifest IDs Text80 trước/sau](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/55372fe55ae4/audit-text-limit-actual.json>).
- [Hash source đầu lượt audit](<D:/Backup VPS/Backup new/aibeego/tmp/landing-phase1-audit/source-baseline.json>), [Kiểm hash cuối lượt audit](<D:/Backup VPS/Backup new/aibeego/tmp/landing-phase1-audit/source-verification.json>).

Đối chiếu hash cuối lượt: **599 file source/adapter so với đầu lượt, không có file thay đổi**. Artifact baseline lưu các hash trọng yếu cho review; phép so sánh đầy đủ thực hiện trên tập599file. Các file tài liệu và công cụ audit trong tmp được ghi riêng, không nằm trong kết luận “source sản phẩm không đổi”.

Nếu server audit chưa chạy ở phiên khác, mở `node tmp/landing-phase1-audit/server.cjs` cho4363 hoặc `node tmp/landing-phase1-audit/ui-server.cjs` cho4364. Sau đó chạy qua runner:

```powershell
$env:TEST_LAB_PORT='4363'
node scripts/test-lab/run.cjs landing-page-phase1-audit
# Bộbrowser: server ui-server.cjs cần hoạtđộng tại4364.
$env:TEST_LAB_PORT='4364'
node scripts/test-lab/run.cjs landing-page-phase1-audit-ui
```

Các lệnh dự kiến trảFAILED trên source chưa sửa; đây là tái hiện defect, không phải bộ green smoke. Kiểm cleanup từngrun, không rerun để che lượtFAIL trước. Công cụ nằm trong tmp và chưa được commit/push; khi nhận nhiệm vụ sửa có thể đưa adapter vào bộ test chính sau khi review.

## 9. Điều kiện tiếp tục nghiệm thu

1. Sửa các lỗi P0 bảo toàn dữ liệu/validator, giữ regression gâyFAIL trước sửa.
2. Sửa clone/lock/inheritance/equaldelete/flag và các khoảng trống tree theo phạmvi đã chốt.
3. Hoàn thiện mapping72case, kiểm tíchhợp thật cho API/save/publish/template/Form/tenant/rollback.
4. D08 có baselineđúngthiếtkế; mọiFAIL/BLOCKED/NOT_RUN được ghi rõ và cleanup được xácnhận.
5. Chỉ kết luận sẵn sàng phát hành khi có evidence phù hợp. Báo cáo này chưa xác nhận production/CI mới và không triển khai thay đổi.
