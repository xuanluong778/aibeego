# Triển khai Phase 2 — nhật ký thực thi

## 1. Phạm vi và cách đọc

Triển khai tuần tự 9 cổng. Chỉ chuyển cổng khi kiểm thử và cleanup đều PASS. Expected D01/D05 đã được chủ dự án chốt trước khi chạy, lưu tại CONTRACT-DECISIONS.json và ORACLE-LOCK.json. Không đổi expected để đạt PASS.

315 case thiết kế chưa được quy đổi thành đã chạy. Các probe bên dưới có ID riêng và bằng chứng theo lớp; fixture API không chứng minh HTTP/DB, fixture auth không chứng minh JWT/permission thật. Trạng thái từng cổng xem PROGRESS.json.

Báo cáo web: http://127.0.0.1:4373. Kết quả machine-readable ở tmp/test-lab-phase2/<runId>.json; log/ảnh ở tmp/test-lab/<runId>/. Chưa cập nhật website local, chưa push/deploy trong đợt này.

## 2. Kết quả đã xác minh

| Cổng | Lượt chạy | Kiểm thử | Cleanup | Phạm vi thực tế |
|---|---|---|---|---|
| G01 | 516952f39bb7 | 4/4 PASS | PASS | PG tmpfs/Redis/network riêng; schema nguồn; rollback; HTTP Nest với auth/provider fixture; khóa expected |
| G02.1 | 723ed0a92fe9 | 6/6 PASS | PASS | Bộ hồi quy P0 ở source/service handler với fixture bộ nhớ |
| G02.2 source | ea6c30744175 | 3/3 PASS | PASS | Lưu đủ subtree; remap CTA/Form, giữ free layout; xóa metadata của nhánh bị xóa |
| G02.2 Chromium | 5edb0cb7b7b7 | 3/3 PASS | PASS | Lưu và dùng lại Section nhiều cấp hai lần; clone; xóa nhánh; kiểm DOM/model/autosave fixture |
| G02.3 source | 0b1512a68d31 | 3/3 PASS | PASS | Khóa tổ tiên; D01 gồm khoảng cách/thiết kế; guard lệnh sửa/xóa/move/paste/clone |

G02 đã PASS 26 kiểm tra/nhóm chọn lọc và cleanup PASS. Chromium đã chạy lại sau thay đổi điều hướng độc lập trong workspace: subtree 22adc705d0d8, khóa df6963f6542b; source subtree 20f7da7f11a9 và khóa fcc36dc475d5. G03 đã PASS 16 kiểm tra/nhóm (6 HTTP, 7 UI cơ bản, 3 UI bổ sung), cleanup PASS. G04–G06 đã PASS trong phạm vi adapter; G07 đang chạy, G08/G09 chưa chạy. Các mục dưới giữ lịch sử cả những lượt FAILED.

| G02.4 native HTTP | eed47af5b8aa | 4/4 PASS | PASS | Native roundtrip, duplicate, invalid raw atomic, 80 blocks/41 Rows |
| G02.4 ZIP/HTML HTTP | b1acbdfd36d5 | 4/4 PASS | PASS | Multipart native ZIP roundtrip, invalid pack atomic, HTML content/sanitization |
| G03.1 HTTP | 6d4f8e57caf8 | 6/6 PASS | PASS | Receipt retry, changed payload rejection, race, recovery/guard version, tenant scope |

## 3. Lỗi đã tái hiện và bản sửa đang kiểm chứng

1. Lưu Section chỉ lưu root, thiếu phần tử con/Form/CTA. Tái hiện: 4521b4742555. Sửa snapshot giữ toàn nhánh, tách khỏi trang gốc; nối thao tác dùng lại trong Thư viện Section. Bản lưu mới tách khóa localStorage theo organization, giữ nguyên dữ liệu v1 không có owner và không tự hiển thị dữ liệu đó cho tenant khác.
2. Nhân bản Section/native spec giữ CTA trỏ Form cũ. Tái hiện: 520821d74178. Sửa remap liên kết nội bộ theo ID mới, giữ URL bên ngoài.
3. Nhân bản bỏ mất elementFreeLayouts. Tái hiện: 89f0b8175a69. Sửa sao chép cả metadata layout và nguồn field.
4. Xóa Row con còn metadata của phần tử bị xóa. Tái hiện: 382723da6109. Sửa dọn đúng map thuộc ID bị xóa, giữ metadata phần còn lại.
5. Target canvas không kế thừa khóa Column tổ tiên. Tái hiện: 5817cbe5b892. Sửa dùng guard chung cho đường dẫn block/Row/Column; guard cả clone/remove/update.
6. D01 chỉ chặn cấu trúc nhưng vẫn sửa gap/design. Tái hiện: bf3ff8874acd. Sửa guard toàn bộ command Row/Column, Inspector chỉ xem và menu/cơ chế đổi tên tương ứng; đang kiểm chứng Chromium.

7. Recovery chỉ dùng revision trong spec.meta, bỏ qua counter client mới hơn. Tái hiện: 9ab540ae9778. Sửa lấy max(server, spec.meta, dto.clientRevision)+1; 6d4f8e57caf8 PASS và cleanup PASS.

## 4. Lượt lỗi và giới hạn adapter

- 81a37de65779: probe tmpfs đọc sai metadata Docker. Sửa phép đo, không đổi expected; cleanup PASS.
- 520821d74178: có lỗi CTA thật; baseline fixture fontSize đã được chuẩn hóa giống Builder.load trước khi so sánh bản gốc. Không nới expected bảo toàn dữ liệu.
- 7b9c4028fab1: sandbox VM thiếu global structuredClone có trong trình duyệt; bổ sung global vào fixture. Expected giữ nguyên, cleanup PASS.
- f29862556bb1: 2 case UI PASS; case 3 thao tác nhầm đóng Section đã mở. Sửa điều hướng đọc trạng thái cây; không đổi expected xóa nhánh. Cleanup PASS.
- 686c4251f6cd: adapter unit chưa nhận runtime flag nên chạy nhầm 3 probe subtree. Dù Test Lab đếm PASS, **không chấp nhận làm bằng chứng khóa**. Đã chọn entry bằng suite ID, bổ sung kiểm tra đúng danh sách case ID. Cleanup PASS.
- 577f6deed37f: test chưa mở tab Thiết kế sau chọn Row trong cây; sửa điều hướng và bổ sung assert không thể đổi tên khi D01 bật. Không dùng lượt này làm PASS. Cleanup PASS.

## 5. Cô lập và dọn dữ liệu

Test source dùng container readonly/network none. Readiness dùng DB/Redis/network có nhãn sở hữu riêng, PG tmpfs, không mở cổng host. Browser dùng context/localStorage riêng và API fixture; đóng context/browser/cổng/container/thư mục build sau mỗi lượt. Không restore đè DB website. Cleanup và baseline website được ghi riêng cả khi assertion lỗi; chỉ các lượt có cleanup PASS mới được chấp nhận ở bảng kết quả.

### Bổ sung bằng chứng adapter

- b8d5435f7a4e/b7a178ca8972: phép so sánh user draft cần tách lastAutosaveRequestHash theo contract server-only và so JSON theo giá trị. Bổ sung assert riêng receipt có ở SQL, không trả về client; không bỏ field nội dung nào.
- b7a178ca8972: cleanup ban đầu FAILED vì thứ tự mảng mount Docker đổi, đã tái hiện trực tiếp và lưu website-baseline-diff.json. Chuyển sang so đầy đủ thuộc tính mount sau sort theo Destination, giữ ID/image/envHash/ports/networks; recovery cleanup PASS, test vẫn FAILED. Không restore website.
- 50502d9620ee/7559622ef2d2: export ZIP so giá trị JSON với object JS có optional undefined, không có khác biệt giá trị. Sửa phép đo theo JSON serialization, không lọc field người dùng.
- c47119b9317b: phân loại nhầm nút mở Inspector chỉ xem là mutation. Assert giữ toàn bộ mutation bị khóa, bổ sung assert điều hướng chỉ xem vẫn dùng được. Không nới expected chỉnh sửa Row/Column.

## 6. Bổ sung mục 3 và mục 4

- 7057d7336b5b: 7/7 nhóm UI lưu cơ bản PASS, cleanup PASS; timeout20s được thực thi thật trên browser, API/proxy vẫn là fixture.
- 61c546f65c3a: 3/3 nhóm UI bổ sung PASS, cleanup PASS; ACK lệch request/revision; quota và offline reload; sửa text + Column padding42 rồi hard reload giữ Column rỗng, IDs và parentRow.
- Lỗi parser sidebar nhận title thiếu preset: f459dc0bba4f FAILED và cleanup PASS. Sửa kiểm cấu trúc preset và loại block trong section-preset. 618a61bb8cca PASS, sau đó d01bd3d95396 PASS với thêm toàn bộ 7 catalog preset thật vẫn được parser chấp nhận. Đây là source probes, chưa là drag Chromium.

### Mục 4: sửa phép đo hình học trước chạy lại

6afd35a95242: probe dùng Escape làm mất selection nên không tìm thấy Move handle; chuyển sang Tab để kết thúc editing và giữ selection, expected chức năng không đổi. c3d30891ac45/7b88d68e8a42: probe giả định inline offset legacy chưa accepted đã được paint. Code visibleStoredLayout có contract project offset đó về flow; dữ liệu fixture không đổi. Giữ nguyên adapter cũ trong G04-ADAPTER-BEFORE-GEOMETRY-RECHECK.cjs và chốt lại phép đo từ DOM trước pointerdown trong G04-GEOMETRY-MEASUREMENT-REVISION.json. Kiểm tra displacement50/25 CSS px với dung sai hút căn/nudge8px, width giữ nguyên, tọa độ saved khớp transform, spans7/5 và nội dung không đổi. Lượt chẩn đoán c8e1bcb06273 PASS và cleanup PASS; đang chạy lại đủ 10 case, không quy đổi 1 probe thành cả suite.

## 7. Tiếp tục sau ngày 24/12 và mục 5

- 2d611c601c18: Docker daemon tắt, lỗi ngay phép đọc baseline đầu tiên; 0/10 case chạy. Giữ FAILED. Đã mở lại Docker Desktop; xác minh không có container mang nhãn run và build-dir rỗng. Baseline job của c8e1bcb06273 khớp nguyên ID/image/state sau khởi động lại; proof trong G04-PARTIAL-SETUP-RECOVERY.json. Cleanup phục hồi PASS, ghi rõ dùng baseline job, không giả tạo snapshot đầu của run lỗi và không ghi/restore DB website.
- b31ad26bff81: 10/10 Chromium PASS và cleanup PASS. App cập nhật trong lúc chạy nhưng worker tiếp tục và đã xác minh kết quả trước khi thử lại. G04 source 3/3 và UI10/10 đã PASS; không quy đổi thành toàn bộ 36 conflict scenarios.
- 617a6588ccf8: source tái hiện clone Section giữ ID/member/owner của group gốc. Sửa remap JSON group/layers và nested reference IDs; b7b2ba26b0fa 3/3 PASS, cleanup PASS.
- da772352ea3b: HUI01/02 PASS; HUI03 thất bại vì Ctrl+Z khi đang giữ splitter vẫn để 8/4. Sửa đăng ký Row splitter vào cùng cơ chế hủy canvas gesture; 0f625bf9edb6 HUI01–04 PASS, cleanup PASS.
- 0f625bf9edb6/a542cf582767: HUI05 lỗi DOM vẫn EDIT-A2 sau Ctrl+Z, đã đợi100ms và xác nhận editing=0, active=false; sửa sync khi thoát editing. Lượt riêng 90394e08b217 PASS. Expected vẫn trả về left.
- 1013007ad95f: HUI01–05 PASS, HUI06 FAILED vì clone Row bỏ metadata font24/free offset24 và group của nhánh. Sửa sao chép đúng metadata thuộc block mới, group IDs/member references độc lập. 07ed0aff0890: 6/6 Chromium PASS, cleanup PASS. 63752b9160bb: 3/3 source PASS, cleanup PASS. b9eb61f9432a: hồi quy Group/move/Undo LP-UI-14 PASS, cleanup PASS. G05 hoàn tất 10 kiểm tra/nhóm chọn lọc, không thay toàn bộ case S10/S11.

## 8. Mục 6 — xuất bản và D05 (đang thực thi)

- ad713aaa33a0: tái hiện D05, Form đã thay đổi nhưng submission cũ trả201, có side effects thay vì409/reload. Test FAILED; case teardown và cleanup PASS. Expected đã khóa trước chạy trong G06-BEFORE-EXECUTION.json.
- Bản sửa đang kiểm chứng: public payload cấp receipt riêng theo Form + CRM private và page ID; submit so receipt trước rate-limit/dedupe/LeadSource/Lead/events/provider. Không dùng revision toàn trang nên sửa nội dung khác không làm Form nguyên trạng bị vô hiệu. Public và draft-preview loại CRM private khỏi JSON trả về.
- 5eb3b3d093dd: 1 cô lập + 5 nhóm HTTP/PG PASS, cleanup PASS: D05, publish/restore, hai Form tách routing, target không hợp lệ, private CRM redaction. Chưa gồm Form HTML. Auth/Leads/provider boundary là fixture; không xác nhận CRM provider thật.
- 8194973f4753: UI chưa có assertion vì selector lỗi strict mode: native Form và trang đều có vùng data-lp-form-error. Chọn vùng đầu để kiểm nội dung, không đổi expected. d96c0c30e469: UI01/02 PASS; UI03 thất bại ở selector giả định CTA là link. Điều chỉnh thao tác theo nhãn CTA thực tế. Cả hai cleanup PASS; không quy đổi thành UI suite PASS.
- Mở rộng regression cho Form HTML đã có (document và editable sections) trước khi chốt G06; không được làm mất khả năng submit khi thêm D05.
- c8a1dc4ae8c3: 5 nhóm chức năng cũ PASS nhưng HTML Form FAILED (409 thay vì201). Bổ sung receipt theo Form markup và CRM mặc định đã có, giữ ID document/section của renderer. Text ngoài Form không làm receipt đổi. 1c8b06811012: 1 cô lập + 6 nhóm HTTP/PG PASS, cleanup PASS, gồm cả hai đường HTML.
- b8f4515a8c23: UI01–03 PASS; UI04 tái hiện rejected Promise không được bắt trong HTML Form handler khi server trả409. Sửa chứa callback Promise (kể cả lỗi đồng bộ), giữ input và khả năng retry; thông báo lỗi do public shell quản lý. 8414781a0151: 4/4 Chromium PASS, cleanup PASS.
- cce1d0409d03: 2/2 nhóm Builder Chromium PASS, cleanup PASS. Inline được flush vào bản lưu, publish chờ đúng revision ACK; save500 không phát request publish và giữ local recovery; cache503 sau publish có cảnh báo riêng về cache, không phủ nhận publication. G06 hoàn tất 13 kiểm tra/nhóm chọn lọc (7 HTTP +4 public/preview UI +2 Builder UI), cleanup PASS. Không quy đổi thành toàn bộ case S15/S20 đã chạy.

Lưu ý khi phát hành D05: Web và API cần được cập nhật cùng đợt vì submit mới mang receipt từ public payload. Khách đang giữ trang/bundle cũ không có receipt được yêu cầu tải lại; không âm thầm nhận theo cấu hình mới. Chưa build/deploy website local trong đợt này. Không dùng receipt như cơ chế xác thực người dùng.

## 9. Mục 7 — responsive và render parity

- 956ac9e0713c: tại1023px, gap/padding Tablet đúng nhưng font24 thay vì20; test FAILED, cleanup PASS. Responsive inline metadata đã có schema và được Builder ghi nhưng reader bị giới hạn theo nhóm mẫu. Dùng override rõ ràng khi có metadata, giữ trang không có override theo base; kế thừa Desktop→Tablet→Mobile theo thuộc tính.
- ba513a1b8185 vẫn FAILED font24/26 thay vì20/19. Bổ sung assertion kế thừa Tablet19 sang Mobile trước lượt này, không nới expected font20. G07-INITIAL-ADAPTER.cjs giữ adapter ban đầu. 8b0dfbfc2047 ghi chẩn đoán DOM: viewport=tablet, inline20px/19px nhưng computed24px/26px. CSS buildInlineTextStyleCss dùng base với !important đang đè giá trị React. Sửa CSS và provider cùng dùng renderMeta đã resolve theo thiết bị.
- e3d38b0ffe26: 4/4 Chromium PASS, cleanup PASS (breakpoint1023/1024,767/768,390/360; gap0/padding0; kế thừa font; Builder/preview; HTML CSS isolation và container breakpoint; shell1279/1280). fe1944f9e087: hồi quy LP-UI-15 Cream parity PASS, cleanup PASS.
- Thêm probe xung đột hai renderer có cùng block IDs: 3f6954ce398e có4 nhóm cũ PASS nhưng nhóm mới FAILED, Desktop bị font20/19 của Tablet đè lên24/26. Sửa scope CSS theo React instance ID thay vì selector toàn trang.
- 9cefb26d1451: 5/5 Chromium PASS, cleanup PASS. 6e1500a5b562 chạy lại LP-UI-15 sau sửa scope CSS PASS, cleanup PASS. G07 hoàn tất trong phạm vi adapter. Chưa kiểm điện thoại/touch hoặc browser khác bằng thiết bị thật.

## 10. Mục 8 — trạng thái khi tạm dừng theo yêu cầu tư vấn mới

- 70e72e50d2b2: LIB01 tái hiện lưu HTML báo thành công dù local reuse chưa có contract giữ đầy đủ HTML/CSS; test FAILED, cleanup PASS. Chặn lưu/dùng lại khối HTML cục bộ bằng thông báo chưa hỗ trợ trước success, theo nhánh unsupported đã cho phép trong S13-TC001. Không tuyên bố đã triển khai HTML reusable blocks.
- 9f50c48d3d54 và 498c5ee36c12: fixture source thiếu/mapping sai helper elementStyleKey; giữ FAILED, cleanup PASS. Sửa fixture lấy đúng function trong Builder, expected giữ nguyên.
- 1e059e10eaa7: LIB01 PASS, LIB02 FAILED: Save Text Assets ghi vào v1 cũ, thiếu record có đầy đủ nội dung để dùng lại. Sửa lưu record native text vào thư viện scoped hiện có, giữ nội dung/style; giới hạn hỗ trợ được báo rõ trước success.
- 50def4d757c7: 3/3 source probes PASS, cleanup PASS: chặn HTML unsupported; Text record; JSON lỗi/quota/giới hạn40. Đây là source/storage fixture, chưa chứng minh UI dùng lại đúng Column.
- Adapter `landing-page-phase2-library-ui` có 2 probe mới nhưng **chưa chạy**. Luồng dùng lại Text vào Column chưa được nghiệm thu; chưa build/typecheck/deploy ứng viên Phase2. Các phép đo performance/soak và nghiệm thu người dùng chưa chạy.

Chủ dự án chuyển yêu cầu sang tư vấn giao diện/tính năng chuyên Spa và yêu cầu chưa sửa code. Đã tạm dừng thực thi Builder tại G08; không tự chuyển G09 hoặc triển khai phương án Spa. Báo cáo tư vấn riêng tại `docs/reports/aibeego-spa-focus-20261224/SPA-FOCUS-STRATEGY.md`. Các thay đổi Builder đã làm trước yêu cầu mới được giữ nguyên để tiếp tục kiểm chứng khi được giao lại.
