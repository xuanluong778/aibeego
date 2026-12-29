# Kiểm chứng lại báo cáo Phase 1 sau khi code thay đổi

**Sau đợt P1:** xem [P1-FIX-RESULTS.md](P1-FIX-RESULTS.md) để đọc trạng thái mới nhất của BUG-005/006/008/009/010/007 theo sáu gate. Giữ dữ liệu trước sửa bên dưới làm đối chiếu.

**Cập nhật sau khi sửa P0:** xem [P0-FIX-RESULTS.md](P0-FIX-RESULTS.md). Bốn lỗi P0 đã có bằng chứng PASS sau sửa; các kết quả “còn lỗi” bên dưới là snapshot trước bản sửa P0, được giữ nguyên để đối chiếu.

Ngày kiểm tra: 20/12/2026, lượt chạy 13:47–13:54 UTC. Đối tượng: source local tại `D:\Backup VPS\Backup new\aibeego`, HEAD `844028f07dea1e952d053b4305f07e00156374cc`, có thay đổi chưa commit. HEAD không đại diện đầy đủ cho source đã kiểm tra; xem manifest SHA256 ở mục 6.

## 1. Kết luận về độ chính xác của báo cáo cũ

**Báo cáo cũ vẫn đúng về 10 nhóm lỗi đã tái hiện: cả 10 còn xuất hiện trên code được kiểm tra lại. Điểm feature flag vẫn có cùng hành vi, nhưng chưa đủ contract để gọi là lỗi nghiệp vụ chắc chắn. Nhận xét CR-01 về cây native cần sửa vì code hiện tại đã bổ sung một phần chức năng.**

- Không có căn cứ đóng BUG-001…BUG-010 trong lượt này.
- Không được diễn giải “11 assertion FAILED” thành “11 lỗi nghiệp vụ chắc chắn”: BUG-011 liên quan phạm vi `rowLayoutDisabled` cần quyết định sản phẩm.
- Câu cũ “Tree chưa có lựa chọn native field/item và selection vẫn theo block” đã quá rộng so với code hiện tại. Native headline đã chọn đúng field trên canvas. Native item wrapper đã có node, nhưng chưa có node riêng cho mô tả `CARD-BODY`.
- CR-02 về chọn trực tiếp Element leaf bằng bàn phím còn đúng; đã bổ sung bằng chứng Chromium cho đường focus + Enter.
- Các con số lịch sử trong [PHASE1-REVIEW.md](PHASE1-REVIEW.md) vẫn là kết quả của source/lượt chạy khi đó. Không dùng chúng làm số đo mới của source hiện tại. Đặc biệt, suite UI mới có **20 event assertion**, thay vì 16 ở lượt cũ.
- `38 PARTIAL / 34 NOT_COVERED` trong [COVERAGE-REVIEW.csv](COVERAGE-REVIEW.csv) là snapshot lần rà soát trước. Lượt này chưa đánh giá lại toàn bộ 72 case để công bố một phân bố độ phủ mới.

Đây là kiểm chứng source và báo cáo; không sửa sản phẩm, không build/restart/deploy/push website, không ghi hoặc restore DB website. UI harness có bước bundle riêng phục vụ fixture, không phải build phát hành.

## 2. Các lỗi còn đúng, xếp theo ưu tiên

Expected của 12 probe shared/handler và 5 probe browser được giữ nguyên so với lần trước. Đã so sánh trực tiếp các event `expected` trong JSON cũ/mới: tất cả khớp. Những test FAILED và actual cũ được giữ riêng, không ghi đè.

| Ưu tiên / mã | Input và expected chính | Actual trên source hiện tại | Kết luận / bằng chứng |
|---|---|---|---|
| P0 BUG-001 | 80 block; thêm preset Text phải từ chối nguyên thao tác, giữ mọi ID cũ | Handler: count=80, mất ID cũ, có Text mới. Browser mất `original_78`, thêm `benefits_xy69j74r` | **Còn lỗi**. AUD-01, AUD-UI05. Đường chèn ở [builder:2549](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-builder.tsx:2549>) |
| P0 BUG-002 | 41 Row explicit; validator phải reject hoặc sanitizer phải bảo toàn, không cắt âm thầm | Validator không reject, sanitizer chỉ giữ 40 Row | **Còn lỗi**. AUD-02. [slice40:519](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-section-rows.ts:519>) |
| P0 BUG-003 | Hai block cùng ID phải bị strict validator từ chối | `rejected=false` | **Còn lỗi validator**. AUD-04. Chưa chứng minh payload qua HTTP/persistence |
| P0 BUG-004 | Orphan Element, không có root Section; phải reject | `rejected=false`; guard owner vẫn phụ thuộc `sectionIds.size > 0` | **Còn lỗi validator**. AUD-05. [lifecycle:586](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-lifecycle.ts:586>) |
| P1 BUG-005 | Explicit `colId` tham chiếu Row/Column không tồn tại phải reject | `rejected=false` | **Còn lỗi validator**. AUD-06. Không đồng nhất với fallback hợp lệ của legacy `{id,c}` |
| P1 BUG-006 | Duplicate Row gồm Form và CTA; anchor nội bộ của bản sao phải trỏ Form sao | `copyAnchorPointsToCopyForm=false` | **Còn lỗi command**. AUD-09. [duplicate:4272](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-builder.tsx:4272>). Chưa test gửi lead |
| P1 BUG-007 | Tablet gap=0/paddingTop=12; không có Mobile override thì kế thừa style theo O-RESP | Mobile gap=24, paddingTop=null. Browser Tablet `0px`, Mobile `24px` | **Còn lỗi kế thừa style**. AUD-03, AUD-UI03. [resolver:715](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-section-rows.ts:715>) |
| P1 BUG-008 | Hai cột 6/6, cột phải khóa; splitter không được đổi cả cặp | Handler delta2 thành 8/4; browser ArrowRight thành 7/5 | **Còn lỗi**. AUD-07, AUD-UI01. [splitter:435](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-section-elements.tsx:435>) |
| P1 BUG-009 | Move child từ Row nguồn đang khóa sang đích mở phải bị chặn | `sourceSection='target'` | **Còn lỗi guard của command**. AUD-11. [move:4417](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-builder.tsx:4417>). Chưa tái hiện đường stale-callback bằng browser |
| P1 BUG-010 | Equal 3 cột; xóa cột giữa phải còn 2 track bằng nhau | Còn 2 Column nhưng 3 track; `equalCount` chưa được cập nhật | **Còn lỗi**. AUD-08, AUD-UI02. [delete:4360](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-builder.tsx:4360>) |
| Cần chốt BUG-011 | Probe đặt expected: flag tắt layout chặn cả gap | Gap vẫn sửa được; handler nhận 0; UI `gapDisabled=false` | **Hành vi được xác nhận, chưa chốt lỗi nghiệp vụ**. AUD-10, AUD-UI04. D06 chỉ cam kết an toàn reader/bảo toàn dữ liệu; cần xác định flag có cho phép chỉnh spacing hay không |

Lưu ý về độ chính xác của kết luận:

1. BUG-002 chứng minh **cắt metadata âm thầm**, chưa chứng minh nội dung child bị xóa trong mọi đường lưu.
2. BUG-003…005 là phát hiện tại validator shared. Không đổi nhãn thành “API production đã lưu dữ liệu hỏng” khi chưa có test HTTP/persist tương ứng.
3. BUG-007 được xác nhận chắc chắn cho gap/padding. Probe còn chứa `hidden`; quy tắc visibility từng thiết bị cần được phân biệt với cascade spacing và default span.
4. BUG-009 được xác nhận tại command; một số nút UI mới có guard không thay thế việc kiểm guard ở command. Không suy rằng mọi thao tác chuột từ cây mới đều vượt khóa.
5. Năm FAIL browser kiểm lại bốn lỗi đã có và một điểm feature flag; không cộng chúng thành năm lỗi độc lập ngoài bảng.

## 3. Những phần đã bổ sung và cách sửa kết luận về cây cấu trúc

So với 16 file trọng yếu có SHA256 từ lượt cũ, **7 file thay đổi: 5 file sản phẩm và 2 file test**. Đây không phải tổng số file thay đổi của toàn workspace.

Các phần đã đọc lại:

- `landing-page-add-components-panel.tsx`: dựng native node, menu chỉnh sửa, callback `onSelectNativeElement`.
- `landing-page-builder.tsx`: nối native target vào `selectCanvas(target, ...)`.
- `landing-page-section-tree-helpers.tsx`: projection headline/subheadline/body/image/CTA và item wrapper; file này chưa nằm trong danh sách 16 hash cũ nên không kết luận thời điểm nó được tạo.
- Row Inspector/renderer/shared: có tùy chọn như `hiddenDesktop`, `widthMode`, `colStyle`, `borderRadius`. Contract test có thêm kiểm round trip một số thuộc tính. Không suy toàn bộ hành vi runtime của từng thuộc tính đã được nghiệm thu.

| Nhận xét cũ | Kết quả kiểm lại | Cách ghi nhận hiện tại |
|---|---|---|
| CR-01: chưa có native field/item, selection chỉ theo block | Click native headline: treeSelected=true, canvasHeadlineSelected=true. Item wrapper hiện trong tree | **Đã giải quyết một phần**; phải bỏ kết luận phủ định toàn bộ native selection |
| CR-01: chưa chọn được mô tả riêng trong native card | Mở items group của fixture Benefits có `CARD-TITLE/CARD-BODY`: có card node, không có body node | **Còn thiếu field con trong card**. Helper chỉ tạo `target.element='item:<id>'`, không tạo title/body child riêng |
| CR-02: Element leaf chưa chọn trực tiếp bằng bàn phím | Gọi focus trên leaf rồi Enter: tabFocusable=false, focused=false, selected=false | **Còn thiếu tại leaf đã kiểm**; không suy toàn ứng dụng thiếu accessibility hoặc mọi menu đều không dùng bàn phím được |

Ba probe mới có expected xác định trong `tmp/landing-phase1-audit/recheck-tree-cases.cjs` trước khi chạy. Fixture native card dùng Benefits, không phải toàn bộ fixture Features FLEGACY của S03-TC002. Do đó kết quả này là bằng chứng bổ sung có phạm vi, **không thay cho chạy đủ ba bước của S03-TC002**. S03-TC003 canvas→tree tự mở tổ tiên cũng chưa được chạy đầy đủ trong lượt này.

Ảnh thực tế: [headline đã chọn đúng](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/ea90dc1e044f/recheck-native-headline.png>), [card chưa có node body](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/ea90dc1e044f/recheck-card-fields.png>), [kiểm keyboard leaf](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/ea90dc1e044f/recheck-tree-keyboard.png>).

## 4. Kết quả thực thi mới và cleanup riêng

Đã đọc `scripts/test-lab/README.md`; tất cả suite bên dưới được chạy qua `node scripts/test-lab/run.cjs <suite>` trên Test Lab tương ứng.

| Suite / report web | Run mới / JSON bằng chứng | Kết quả kiểm thử | Cleanup |
|---|---|---|---|
| [Shared/handler audit — 4363](http://127.0.0.1:4363) | [7a64793c9a24](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-audit/7a64793c9a24.json>) | 12 probe: **11 FAILED, 1 PASS**; gồm 10 lỗi + 1 flag contract | **PASS** |
| [Chromium audit — 4364](http://127.0.0.1:4364) | [6a82f9d8a553](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-audit-ui/6a82f9d8a553.json>) | 5 probe: **5 FAILED**; không lỗi harness | **PASS** |
| [Native tree recheck — 4365](http://127.0.0.1:4365) | [ea90dc1e044f](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-recheck-tree/ea90dc1e044f.json>) | 3 probe: **1 PASS, 2 FAILED** | **PASS** |
| [Phase1 contract — 4318](http://127.0.0.1:4318) | [a0123100ae50](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/a0123100ae50.json>) | **9/9 nhóm PASS**, 9 event assertion | **PASS** |
| [Phase1 UI — 4318](http://127.0.0.1:4318) | [580e2cbae928](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/580e2cbae928.json>) | **4/4 nhóm PASS**, 20 event assertion | **PASS** |

Kết quả suite PASS và audit FAILED không mâu thuẫn: các suite có input/assertion khác nhau. Ví dụ suite hiện có kiểm count=80, còn audit kiểm đủ ID cũ nên phát hiện mất phần tử dù count vẫn 80. Kiểm native tree mới trong suite UI hiện có xác nhận sự hiện diện headline/items group, chưa kiểm đầy đủ chọn/chỉnh từng field card.

Cleanup của **cả 5 lượt** được kiểm riêng: websiteWrites=false, websiteBaselineUnchanged=true, errors rỗng; UI có browserClosed/portClosed=true, không còn container/build directory fixture theo manifest. Shared contract/audit dọn container sở hữu riêng. Assertion FAIL không làm bỏ qua teardown.

Các cổng 4318/4363/4364/4365 là **report server được giữ để xem báo cáo**, không phải cổng fixture còn sót. Không dừng container website để dọn test. Lượt này không chạy lại sáu suite regression cũ còn lại hoặc candidate/deployed production; kết quả lịch sử của chúng không được đổi nhãn thành kiểm chứng source hiện tại.

## 5. Cập nhật cần thực hiện trong test design/test case

1. **Giữ P0 bảo toàn dữ liệu ở đầu danh sách:** thêm preset tại 79/80/81, so manifest ID/nội dung/reference và atomic rollback, không chỉ count. Thêm biên 39/40/41 Row để kiểm đường import/sanitize/save.
2. Thêm payload duplicate/orphan/explicit reference vào test HTTP/persistence cô lập; các probe shared hiện tại chưa thay cho lớp này.
3. Bổ sung matrix lock trái/phải của splitter, lock source/target của move và reference nội bộ của duplicate Row.
4. Tách test responsive gap/padding inheritance khỏi visibility/default-span. Giữ oracle cascade của O-RESP; không sửa expected theo actual để cho PASS.
5. CR-01 đổi thành “native selection đã có một phần; thiếu field con title/body của card”. Giữ các bước S03-TC002; bổ sung fixture Features đúng thiết kế, edit/Undo/ID, không chỉ kiểm node có mặt.
6. CR-02 thêm keyboard leaf selection thực tế; phân biệt focus node, mở menu và chọn qua menu. Không dùng các `onKeyDown` của input đổi tên làm bằng chứng leaf đã keyboard-accessible.
7. Chốt phạm vi feature flag trước lượt kiểm tiếp theo. Giữ kết quả FAIL cũ; nếu contract thay đổi, version hóa contract/oracle mới và chạy lượt mới, không sửa JSON lịch sử.
8. Suite UI tăng từ 16 lên 20 event assertion, nhưng vẫn là 4 nhóm. Reporter contract vẫn phát kết quả tổng hợp. Chưa có bằng chứng chạy đủ mọi bước của 72 case; không đánh dấu toàn bộ PASS hoặc sửa các ô NOT_RUN thành PASS hàng loạt.
9. Performance vẫn chưa đáp ứng D08: suite đo 1 lần open + 5 selection, dùng ngưỡng tuyệt đối, chưa có 5 warmup + 20 samples/P95/baseline. Tolerance geometry của suite vẫn 2px so với thiết kế 1px. Hai khoảng trống này chưa được đóng bởi việc suite PASS.

## 6. Nguồn và khả năng tái kiểm chứng

- [Manifest đầu lượt](<D:/Backup VPS/Backup new/aibeego/tmp/landing-phase1-audit/recheck-source-baseline.json>): 16 hash trọng yếu chụp trước UI recheck; hash helper chụp trước native-tree recheck.
- [Đối chiếu cuối lượt](<D:/Backup VPS/Backup new/aibeego/tmp/landing-phase1-audit/recheck-source-verification.json>): **17/17 hash giữ nguyên** trong phạm vi trên. Không tuyên bố so lại toàn bộ 599 file của lượt trước.
- Audit shared/browser cũ được chạy lại bằng nguyên probe cũ. Hai JSON run cũ `6e28ec60685b`/`55372fe55ae4` vẫn được giữ, expected không đổi ở hai lượt mới.
- Probe native mới nằm trong `tmp/landing-phase1-audit/recheck-tree-{cases,worker,server}.cjs`; Test Lab giữ từng input/expected/actual/PASS/FAILED và cleanup độc lập.
- Source có thay đổi chưa commit; kết quả này gắn với các hash trên, không chứng nhận bản đang deploy hoặc nhánh GitHub `dev` đã có cùng nội dung.
