# Test Case — chuyển đổi Spa đợt1

40 case thiết kế; tất cả NOT_RUN và cleanup NOT_RUN. Actual từng bước để CHƯA CHẠY.
Không coi case đã PASS từ source review hoặc các run lịch sử. Xem prerequisites,
manifest và cleanup profile trong TEST-DATA.md; mapping adapter trong REUSE-MATRIX.md.
Các iteration nêu trong input đều bắt buộc và phải có evidence riêng khi thực thi.

## SAFE — An toàn dữ liệu và quyền

### SP1-SAFE01 — Không rò tenant khi mở/sửa trang

- Ưu tiên: P0; contract: C07.
- Fixture: ORG-A, ORG-C, EDITOR-A, LP-C-DUP.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | GET page củaC: EDITOR-A gọi GET /api/v1/landing-pages/LP-C-DUP | HTTP404; không trả spec/CRM/asset riêng củaC | CHƯA CHẠY | NOT_RUN |
| 2 | PATCH trực tiếp: EDITOR-A gửi title=Chiếm trang C tới LP-C-DUP | HTTP404; hashes và owner của pageC giữ baseline; không ghiA/C | CHƯA CHẠY | NOT_RUN |

### SP1-SAFE02 — API thực thi quyền, không chỉ ẩn menu

- Ưu tiên: P0; contract: C07.
- Fixture: VIEWER-A, NONE-A, LP-A-OLD.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Kiểm cấu hình: Đọc cờ enforce sandbox và permission manifest trước request | Enforce không false; Viewer có lead.read, không lead.write; None không có cả hai | CHƯA CHẠY | NOT_RUN |
| 2 | Gọi API thiếu quyền: NONE-A GET LP-A-OLD; VIEWER-A PATCH giá399000 và gọi publish | Từng request HTTP403; không đổi draft/published/lead; không chỉ redirect UI | CHƯA CHẠY | NOT_RUN |

### SP1-SAFE03 — Giữ trang native cũ và bản public

- Ưu tiên: P0; contract: C08.
- Fixture: LP-A-OLD.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Chụp baseline: Lấy draft D1 và published P1 khác nhau, Form F1, Grid12/cột con, URL/asset | Manifest tách D1/P1, ID và references đủ để so semantic | CHƯA CHẠY | NOT_RUN |
| 2 | Bật trải nghiệm Spa rồi tải lại: Mở Builder và public LP-A-OLD, chưa sửa hoặc publish | D1 vẫn D1; public vẫn P1; Form/grid/CTA/CRM/URL không đổi; không tự áp mẫu Spa | CHƯA CHẠY | NOT_RUN |

### SP1-SAFE04 — Giữ HTML nhập và domain cũ

- Ưu tiên: P0; contract: C08.
- Fixture: ORG-B, LP-B-HTML.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Đọc baseline HTML: Mở LP-B-HTML trên public path và custom-domain fixture với CSS/ảnh riêng | Ghi nội dung, Form, style và asset references trước rollout | CHƯA CHẠY | NOT_RUN |
| 2 | Thử rollout một tổ chức khác: Bật Spa choA, mở lại HTML/pageB bằng quyềnB | Nội dung/CSS/domain/Form củaB giữ nguyên; không bị màu website hay Spa preset ghi đè | CHƯA CHẠY | NOT_RUN |

### SP1-SAFE05 — Slug trùng không chọn nhầm tổ chức

- Ưu tiên: P0; contract: C07.
- Fixture: LP-A-DUP, LP-C-DUP.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Mở thiếu scope: Public slug qa-spa-duplicate với cảA/C published, không truyền scope tin cậy | HTTP404; không chọn trang gần publish nhất hoặc tenant ngẫu nhiên | CHƯA CHẠY | NOT_RUN |
| 2 | Mở có scope: Resolve qua domain/scope fixture riêngA, gửi LEAD-1 vào F1 củaA | Hiển thị trangA; lead/attribution chỉA; không ghiC | CHƯA CHẠY | NOT_RUN |

### SP1-SAFE06 — Đổi tổ chức trong khi dữ liệu cũ đang tải

- Ưu tiên: P0; contract: C01, C08.
- Fixture: ORG-A, ORG-B, T-A.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Tạo race: ỞA bật Spa, trì hoãn response pickerA2s rồi chuyển sangB legacy | UI hiệnB và permissionB; hủy/ignore responseA đến sau | CHƯA CHẠY | NOT_RUN |
| 2 | Tiếp tục tạo trang: Sau responseA về, chọn tạo trang ởB | Không dùng template/quyền/CRM mặc địnhA; không tạo bản ghi trongA từ thao tácB | CHƯA CHẠY | NOT_RUN |

## NAV — Menu ứng dụng Spa

### SP1-NAV01 — Nhóm menu Spa dẫn route đang có

- Ưu tiên: P1; contract: C01.
- Fixture: OWNER-A, ORG-A.
- Setup: Sandbox/profile CL-UI đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-UI trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Đăng nhập A Spa: Mở sidebar desktop1440 và từng nhóm trong bảng menu phạm vi | Có nhóm công việc Spa; không xuất hiện số liệu hoặc dashboard mới giả | CHƯA CHẠY | NOT_RUN |
| 2 | Bấm từng mục: Tổng quan→/overview; khách→/leads; lịch→/appointments; trang→/landing-pages; cài đặt→/settings | URL/query và active item đúng; mỗi mục mở module hiện có, không404 hoặc vòng redirect | CHƯA CHẠY | NOT_RUN |

### SP1-NAV02 — Menu và deep-link theo capability

- Ưu tiên: P0; contract: C07.
- Fixture: VIEWER-A, NONE-A.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | So hai permission sets: Mở menu bằng Viewer rồi None, giữ cùng tenantA | Viewer có lối xem LP nhưng không thao tác ghi; None không có mục LP được bảo vệ | CHƯA CHẠY | NOT_RUN |
| 2 | Bypass UI: None gõ URL LP trực tiếp; Viewer gửi create/publish bằng HTTP | Không lộ nội dung LP cho None; request ghi của Viewer403; dữ liệu unchanged | CHƯA CHẠY | NOT_RUN |

### SP1-NAV03 — Giữ mục admin riêng

- Ưu tiên: P0; contract: C07.
- Fixture: EDITOR-A, SUPER_ADMIN.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Đăng nhập Editor: Tìm quản lý template trong menu Spa/Chức năng khác và gọi API admin | Không thấy mục admin; API admin từ chối; không dựa vào chữ Owner trong tên user | CHƯA CHẠY | NOT_RUN |
| 2 | Đăng nhập SuperAdmin sandbox: Mở cùng route quản lý template | Mục admin giữ truy cập theo contract hiện có; không cấp capability admin choA1 | CHƯA CHẠY | NOT_RUN |

### SP1-NAV04 — Không mất module cũ và tab/query

- Ưu tiên: P1; contract: C08.
- Fixture: OWNER-A, ORG-B.
- Setup: Sandbox/profile CL-UI đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-UI trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Mở chức năng khác: Vào HRM/kho/finance qua entry đang có khi quyền/gói cho phép | Có đường truy cập; không xóa route hay nút vì đổi nhãn Spa | CHƯA CHẠY | NOT_RUN |
| 2 | Điều hướng automation: Mở /automation?tab=flows rồi ?tab=campaigns, Back/Forward | Tab, URL, active menu đúng; không bật flow hoặc gửi campaign | CHƯA CHẠY | NOT_RUN |

### SP1-NAV05 — Menu mobile và i18n

- Ưu tiên: P1; contract: C01.
- Fixture: EDITOR-A.
- Setup: Sandbox/profile CL-UI đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-UI trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Thao tác touch: 320 và390px: mở drawer, chọn Trang dịch vụ, đóng bằng Escape khi có bàn phím | Mục không bị cắt; tới đúng route; drawer đóng và focus về trigger hợp lệ | CHƯA CHẠY | NOT_RUN |
| 2 | Đổi ngôn ngữ: VI→locale đã hỗ trợ→VI; thu gọn rồi mở sidebar | Không lộ i18n key; href/quyền không đổi; không có hai active item sai | CHƯA CHẠY | NOT_RUN |

### SP1-NAV06 — Rollout chỉ tổ chức đã chọn

- Ưu tiên: P0; contract: C01, C08.
- Fixture: ORG-A, ORG-B.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Bật A, không bật B: Hai browser session riêngA/B cùng phiên bản code | A thấy menu Spa; B giữ trải nghiệm legacy và các route cũ | CHƯA CHẠY | NOT_RUN |
| 2 | Refresh và chuyển session: Tải lại cả hai, logout/login đổiA/B | Không rò flag/menu/cache giữa user/organization; không tự đổi ngànhB | CHƯA CHẠY | NOT_RUN |

## TPL — Mẫu Landing Page Spa

### SP1-TPL01 — Hai entry mặc định ưu tiên mẫu Spa

- Ưu tiên: P1; contract: C02, C03.
- Fixture: ORG-A, T-A, T-B, T-C.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Mở thư viện mới: Session sạch củaA → /landing-pages/templates | Nhóm Spa được chọn; chỉ mẫu published/được phép; slug/version khớp manifest3 mẫu | CHƯA CHẠY | NOT_RUN |
| 2 | Mở tạo mới: Đi /landing-pages/create không mode/query đã chọn | Mặc định tạo từ mẫu Spa, không tự chạy AI hay mất credit; chưa tạo page trước xác nhận | CHƯA CHẠY | NOT_RUN |

### SP1-TPL02 — Giữ lựa chọn chủ động và Tất cả mẫu

- Ưu tiên: P1; contract: C02, C08.
- Fixture: ORG-A, T-OTHER.
- Setup: Sandbox/profile CL-UI đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-UI trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Đổi filter: Spa→Tất cả mẫu→tìm tên chính xác T-OTHER | T-OTHER vẫn truy cập được theo quyền; không xóa/ngầm đổi category | CHƯA CHẠY | NOT_RUN |
| 2 | Chọn mode khác: Chọn URL/AI/Blank qua nâng cao hoặc query contract rồi quay lại bước trong session | Không bị default Spa tự ghi đè lựa chọn; AI chỉ chạy khi người dùng yêu cầu rõ | CHƯA CHẠY | NOT_RUN |

### SP1-TPL03 — Tạo nháp từ3 mẫu đã duyệt

- Ưu tiên: P0; contract: C03, C08.
- Fixture: ORG-A, T-A, T-B, T-C.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Lặp từng mẫu: Xem trước rồi tạo nháp mỗi T-A/T-B/T-C; title=SP1_<runId>_<alias> | Mỗi thao tác xác nhận có đúng1 pageA, ID mới; spec/asset/Form hợp lệ; chưa public | CHƯA CHẠY | NOT_RUN |
| 2 | Mở và tải lại: GET page mới và đối chiếu version nguồn | Dữ liệu khớp mẫu đã chọn; không mutate template gốc hoặc clone CRM owner của tenant khác | CHƯA CHẠY | NOT_RUN |

### SP1-TPL04 — Empty/error/preview không làm người mới lạc

- Ưu tiên: P1; contract: C02.
- Fixture: ORG-A, T-A.
- Setup: Sandbox/profile CL-UI đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-UI trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Giả lỗi tải: Templates API500 rồi retry200; iteration khác nhóm Spa rỗng | Có lỗi và Thử lại hoặc thông báo chưa có mẫu; không giả đã tải/đã tạo, không tự chọn ngành khác | CHƯA CHẠY | NOT_RUN |
| 2 | Preview race: Bấm xem T-A, trì hoãn response2s; bấmT-B rồi đóng preview | Chỉ template đang chọn được render nếu còn mở; response cũ không mở lại modal hoặc đổi lựa chọn | CHƯA CHẠY | NOT_RUN |

### SP1-TPL05 — Preview mẫu đủ responsive và không gửi lead

- Ưu tiên: P1; contract: C03, C06.
- Fixture: T-A, T-B, T-C.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Xem từng mẫu: Desktop1440/tablet768/mobile390; kiểm ảnh, giá mẫu, CTA/Form | Không tràn hoặc chồng; ảnh tải đủ; giá chưa điền thật không bị giả là offer đã xác nhận | CHƯA CHẠY | NOT_RUN |
| 2 | Gửi trong preview: Điền LEAD-1 và submit từ preview của từng mẫu | Thông báo preview rõ;0 lead/appointment/provider writes, không thành công giả | CHƯA CHẠY | NOT_RUN |

### SP1-TPL06 — Mẫu thay phiên bản không ghi đè trang đã tạo

- Ưu tiên: P0; contract: C03, C08.
- Fixture: T-A versionV1, pageA từV1.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Sửa mẫu trong sandbox: Admin publishT-A V2 sau khi pageA đã được sửa giá399000 | PageA không bị cập nhật tự động; draft/published/CRM/page IDs giữ baseline | CHƯA CHẠY | NOT_RUN |
| 2 | Tạo mới từ template cập nhật: Tạo pageA2 từ manifestV2 và mở lạiA1 | A2 theoV2; A1 giữ nội dung riêng; metadata version phân biệt được | CHƯA CHẠY | NOT_RUN |

## EDIT — Sửa nội dung đơn giản

### SP1-EDIT01 — Sửa giá hợp lệ và giữ cấu trúc/Form

- Ưu tiên: P0; contract: C04, C05.
- Fixture: pageA từT-B, SERVICE-1.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Sửa đơn giản: Đặt giá gốc599000, giá ưu đãi399000 và tên Chăm sóc da QA; lưu | Hiển thị599.000đ/399.000đ theo format đã khóa; giá raw chính xác, không dùng giá mẫu cũ | CHƯA CHẠY | NOT_RUN |
| 2 | Reload và so diff: Đọc server snapshot và public sau publish có chủ đích | Chỉ slot đã chọn đổi; Form ID/CRM/row spans/section/metadata khác giữ nguyên; public đúng revision | CHƯA CHẠY | NOT_RUN |

### SP1-EDIT02 — Biên và lỗi giá không lưu âm/sai

- Ưu tiên: P1; contract: C05.
- Fixture: pageA, SERVICE-1.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Lặp dữ liệu sai: Giá gốc599000; sale lần lượt-1,abc,599001 | Từng iteration có lỗi rõ; không ghi giá sai vào draft/server/public, không báo lưu xong | CHƯA CHẠY | NOT_RUN |
| 2 | Lặp dữ liệu hợp lệ: sale0 rồi599000; mỗi lượt lưu/reload | 0 không biến thành rỗng/fallback;599000 được giữ; không lỗi precision hoặc ký tự VNĐ làm lệch số | CHƯA CHẠY | NOT_RUN |

### SP1-EDIT03 — Thay ảnh đúng tenant và lỗi upload

- Ưu tiên: P0; contract: C04, C07.
- Fixture: pageA, IMAGE-1/2, objectC.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Upload hợp lệ: Thay ảnh dịch vụ bằngIMAGE-2 và alt=Ảnh dịch vụ QA; lưu/reload | Preview và snapshot dùng đúng assetA, giữ tỷ lệ hợp lệ; không xóa file đang được page khác dùng | CHƯA CHẠY | NOT_RUN |
| 2 | Thử lỗi và tenant khác: Lặp file jpg hỏng, upload503, chọn objectC | Từng lượt báo lỗi; ảnh cũ còn nguyên; không attach assetC hoặc báo upload thành công giả | CHƯA CHẠY | NOT_RUN |

### SP1-EDIT04 — Sửa text tiếng Việt/CTA không chèn markup thực thi

- Ưu tiên: P1; contract: C04.
- Fixture: pageA.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Nhập có dấu bằng IME: Tên=An Nhiên Spa QA; mô tả=Liệu trình chăm sóc da dịu nhẹ; hotline0900000001; CTA=Nhận tư vấn | IME không commit kép/mất chữ; preview đúng slot; CTA trỏ đúng Form/đích đã chọn | CHƯA CHẠY | NOT_RUN |
| 2 | Kiểm chuỗi và reload: Nhập chuỗi literal <img src=x onerror=alert(1)> trong text đơn giản; lưu/reload | Không thực thi script hoặc tạo ảnh không chủ đích; xử lý text/sanitize theo contract slot, không hỏng layout | CHƯA CHẠY | NOT_RUN |

### SP1-EDIT05 — Lỗi lưu/retry không mất dữ liệu

- Ưu tiên: P0; contract: C04, C08.
- Fixture: pageA, draftD1.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Chặn save ACK: Sửa tên thành An Nhiên QA2; trả save503/timeout trong hai iteration | Hiện lỗi/chưa lưu, nội dung nhập còn; server vẫnD1, không nhãn Đã lưu sai | CHƯA CHẠY | NOT_RUN |
| 2 | Khôi phục và reload: Retry một lần khi API hoạt động; đợi ACK revision hợp lệ | Server và UI cùngQA2, không tạo page phụ; refresh không quay vềD1 sau khi đã xác nhận lưu | CHƯA CHẠY | NOT_RUN |

### SP1-EDIT06 — Publish không vượt qua nháp đang save hoặc tab mới

- Ưu tiên: P0; contract: C04, C08.
- Fixture: pageA, draftD1, publishedP1.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Publish khi save đang chờ: Sửa giá399000, trì hoãn ACK2s rồi bấm Publish | Không publish giá cũ dưới nhãn bản mới; chờ save/ACK đúng revision hoặc báo chưa sẵn sàng | CHƯA CHẠY | NOT_RUN |
| 2 | Tab khác cập nhật: Tab2 đổi draft trước request tab1; tab1 retry publish | Conflict rõ, không ghi đè âm thầm; public chỉ bản revision đã xác nhận, không publish dữ liệu tab cũ | CHƯA CHẠY | NOT_RUN |

### SP1-EDIT07 — Simple mode không lách khóa hoặc sửa CRM

- Ưu tiên: P0; contract: C04, C07.
- Fixture: pageA, ancestor locked, crmF1.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Mở slot dưới khóa: Ancestor locked=true; mở sửa đơn giản rồi thử sửa giá/text/ảnh con | Không thay nội dung nhánh bị khóa; giữ cùng policy khóa với editor cũ | CHƯA CHẠY | NOT_RUN |
| 2 | Kiểm điều khiển cấu trúc: rowLayoutDisabled=true; tìm chia cột/spacing/design Row/CRM trong panel đơn giản | Không có đường sửa Row/Column kể cả spacing/design hoặc CRM; đổi mode không tự tắt flag/lock; server quyền vẫn áp dụng | CHƯA CHẠY | NOT_RUN |

### SP1-EDIT08 — Chuyển simple/advanced và Hủy bảo toàn draft

- Ưu tiên: P1; contract: C04.
- Fixture: pageA, EDITOR-A.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Đổi mode: Sửa mô tảQA2 trong simple, sang nâng cao rồi trở về | Không mất nháp hoặc reset cấu trúc; không tự publish/áp AI; chuyển mode không cấp thêm quyền | CHƯA CHẠY | NOT_RUN |
| 2 | Hủy thay đổi đang xét: Mở lượt sửaQA3 chưa commit; bấm Hủy theo UI contract | Không applyQA3; snapshot đã lưuQA2 giữ; không báo Đã lưu cho thay đổi bị hủy | CHƯA CHẠY | NOT_RUN |

## LEAD — Form và CRM

### SP1-LEAD01 — Lead từ trang Spa vào đúng CRM/người phụ trách

- Ưu tiên: P0; contract: C06, C07.
- Fixture: pageA, F1, PIPE-A, STAGE-A, USER-A1, LEAD-1.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Cấu hình và publish fixture: F1 manual assignedTo=USER-A1, pipelinePIPE-A/stageSTAGE-A; publish và mở publicA | Form config lấy từ published revision; không dùng draft hoặc CRM công khai do client tự truyền | CHƯA CHẠY | NOT_RUN |
| 2 | Submit và kiểm DB/API: Gửi LEAD-1 + UTM qa_spa/test/SP1_<runId> | Có đúng1 leadA mới với page/F1/pipeline/stage/A1/UTM đúng; CRM userA1 nhìn thấy theo quyền;0 leadC và0 lịch xác nhận tự tạo | CHƯA CHẠY | NOT_RUN |

### SP1-LEAD02 — Chặn CRM/assignee khác tenant

- Ưu tiên: P0; contract: C06, C07.
- Fixture: pageA, PIPE-C, STAGE-C, USER-C1.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Thử cấu hình sai: EDITOR-A lưu F1 với pipelineC/stageC/assigneeC qua UI và request trực tiếp | API từ chối theo validation contract400; không lưu liên kếtC, không publish Form định tuyến sangC | CHƯA CHẠY | NOT_RUN |
| 2 | Gửi sau lỗi cấu hình: Mở bản public cũ đã hợp lệ và gửi LEAD-2 | Routing cũA vẫn đúng; không fallback sangC hoặc đổi owner ngầm vì cấu hình bị từ chối | CHƯA CHẠY | NOT_RUN |

### SP1-LEAD03 — AutoAssign dùng policy cùng tenant

- Ưu tiên: P0; contract: C06.
- Fixture: pageA, F1, USER-A2 eligible duy nhất, LEAD-2.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Khóa policy trước test: Seed autoAssign=true, chỉA2 active/eligible, publishF1 | Manifest ghi rõ eligible set={A2}; không dùng trạng thái user website thật | CHƯA CHẠY | NOT_RUN |
| 2 | Submit lead mới: Gửi LEAD-2 chưa trùng phone/email trong sandbox | LeadA có assignedTo=A2 theo policy; không chọnA1 không eligible/C1; không gửi provider thật | CHƯA CHẠY | NOT_RUN |

### SP1-LEAD04 — Form stale khác với sửa text ngoài Form

- Ưu tiên: P0; contract: C06.
- Fixture: pageA, F1, LEAD-1.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Đổi CRM sau khi khách mở: Mở public và giữ formVersion; tab2 publishF1 với CRM/fields khác rồi submit bản đang mở | HTTP409 LANDING_PAGE_FORM_CHANGED; yêu cầu reload;0 lead/appointment cho submit stale | CHƯA CHẠY | NOT_RUN |
| 2 | Đổi text ngoài Form trong iteration độc lập: Reset; chỉ đổi title ngoàiF1 và publish, gửi Form cũ mà contractF1 không đổi | Không từ chối chỉ vì page revision đổi; lead đi đúng CRM của F1 không đổi | CHƯA CHẠY | NOT_RUN |

### SP1-LEAD05 — Double-submit không nhân đôi khách và phản hồi trung thực

- Ưu tiên: P0; contract: C06.
- Fixture: pageA, F1, LEAD-1.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Gửi hai lần sát nhau: LEAD-1 cùng phone/email, hai request trong12s, published formVersion hợp lệ | Chỉ1 lead mới của lượt; lượt lặp bị chặn theo rate-limit429; không tạo2 lịch hoặc gửi2 tin | CHƯA CHẠY | NOT_RUN |
| 2 | Kiểm UI khi CRM lỗi: Iteration sạch: CRM trả500 trước khi tạo lead | UI hiện lỗi/thử lại; không Cảm ơn/đã nhận sai; dữ liệu fixture xác minh không có lead mới | CHƯA CHẠY | NOT_RUN |

### SP1-LEAD06 — Preview và yêu cầu hẹn không giả lịch xác nhận

- Ưu tiên: P0; contract: C06.
- Fixture: pageA, LEAD-2.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Gửi trong draft preview: Điền LEAD-2, nhu cầu15:00 ngày fixture, submitpreview | Hiện đang xem thử;0 lead/analytics production/provider/appointment được ghi ngoài fixture preview | CHƯA CHẠY | NOT_RUN |
| 2 | Gửi yêu cầu trên public sandbox: Gửi cùng nhu cầu vào F1 published | Ghi nhu cầu liên hệ/lịch mong muốn đúng; không nhãn lịch đã xác nhận hoặc appointment CONFIRMED nếu nhân viên chưa thực hiện bước xác nhận | CHƯA CHẠY | NOT_RUN |

## HOME — Website AiBeeGo

### SP1-HOME01 — Giữ website AiBeeGo chuyên Spa và màu cũ

- Ưu tiên: P1; contract: C01.
- Fixture: guest.
- Setup: Sandbox/profile CL-UI đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-UI trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Mở trang chủ: / ở1440,768,390,320; OS light/dark | Nội dung nói cho chủSpa, palette #072c23/#f97316, header login hiện; không quay về thông điệp đa ngành cũ | CHƯA CHẠY | NOT_RUN |
| 2 | Bấm các CTA: Xem demo, chọn gói, FAQ, Đăng nhập | Đúng view/plan hoặc /login; không404; thao tác mẫu có nhãn minh họa | CHƯA CHẠY | NOT_RUN |

### SP1-HOME02 — Website không làm hỏng route app và trang khách

- Ưu tiên: P1; contract: C08.
- Fixture: guest, LP-A-OLD.
- Setup: Sandbox/profile CL-DATA đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-DATA trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Mở app qua login: /login,/register và liên kết chính sách hiện có | Route cũ hoạt động, không vòngredirect hoặc trộn chunk homepage/app | CHƯA CHẠY | NOT_RUN |
| 2 | Mở page/domain Spa củaA: Truy cập public LP-A-OLD, so nội dung/ảnh/theme trước thay menu | Không lấy CSS xanh/cam của website AiBeeGo để ghi đè thiết kế trang khách; URL vẫn đúng | CHƯA CHẠY | NOT_RUN |

### SP1-HOME03 — Form tư vấn website không giả backend Lead

- Ưu tiên: P0; contract: C06.
- Fixture: guest.
- Setup: Sandbox/profile CL-UI đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-UI trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Điền tư vấn website: Spa=An Nhiên QA, phone0900000001, chọn Spa Khởi động rồi Enter | Bước kiểm thông tin ghi chưa gửi; mailto/tel hỗ trợ đúng; không gọi endpointLead của một tenant Spa | CHƯA CHẠY | NOT_RUN |
| 2 | Kiểm lưu thông tin: Reload và quan sát storage/query/network | Không lưu tên/phone vào URL/localStorage hoặc gửi lead/tin nhắn thật; không tự đặt lịch hướng dẫn | CHƯA CHẠY | NOT_RUN |

## UAT — Dễ dùng cho người mới

### SP1-UAT01 — Người ít quen công nghệ tạo/sửa được trang

- Ưu tiên: P1; contract: C02, C04.
- Fixture: 5 người mới,  mỗi người org sandbox riêng.
- Setup: Sandbox/profile CL-UAT đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-UAT trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Giao cùng nhiệm vụ: Không hướng dẫn vị trí nút: chọn mẫuSpa, tênAn NhiênQA, giá399000, ảnhIMAGE-2, lưu/reload; giới hạn10phút/người | Ít nhất4/5 tự hoàn thành đủ tác vụ; ghi thời gian/lần trợ giúp thực tế, không giả số đo | CHƯA CHẠY | NOT_RUN |
| 2 | Kiểm hiểu trạng thái: Mỗi người chỉ ra bản draft/public và ai nhận Lead | 5/5 không đánh đồng đã lưu với đã publish hoặc lịch xác nhận; phần sai ghi lỗi UAT, không che bằng hướng dẫn trước | CHƯA CHẠY | NOT_RUN |

### SP1-UAT02 — Keyboard/mobile dùng được lối sửa đơn giản

- Ưu tiên: P1; contract: C04.
- Fixture: EDITOR-A, pageA.
- Setup: Sandbox/profile CL-UI đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-UI trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Đi chỉ bằng bàn phím: Tab/ShiftTab/Enter/Escape mở panel, sửa text/giá, lưu | Focus thấy được, không trap sai lớp hoặc mất IME; lỗi gắn trường; đóng trả focus hợp lệ | CHƯA CHẠY | NOT_RUN |
| 2 | Touch ở320/390: Mở panel, chọn ảnh, đổi giá và xem preview | Trường/nút chính không bị bàn phím hoặc drawer che không thể truy cập; không tràn; vùng bấm chính44px | CHƯA CHẠY | NOT_RUN |

### SP1-UAT03 — Người mới nhận biết lỗi lưu/gửi

- Ưu tiên: P0; contract: C04, C06.
- Fixture: 5 người mới,  sandbox lỗi có kiểm soát.
- Setup: Sandbox/profile CL-UAT đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-UAT trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Gây lỗi hợp lệ: Save503 hoặc CRM500 trong từng session riêng sau khi người dùng sửa/gửi | 5/5 nhận biết chưa hoàn tất, không thấy thông báo thành công giả; dữ liệu nhập không mất âm thầm | CHƯA CHẠY | NOT_RUN |
| 2 | Cho phục hồi: Bật lại fixture API, người dùng thử lại và tải lại kết quả | Tác vụ thành công được đối chiếu server; không cần người thử sửa code, restoreDB hoặc tạo dữ liệu trùng | CHƯA CHẠY | NOT_RUN |

## REL — Phát hành và rollback

### SP1-REL01 — Bật thử có giới hạn và không provider write

- Ưu tiên: P0; contract: C01, C08.
- Fixture: ORG-A bật, ORG-B tắt.
- Setup: Sandbox/profile CL-RELEASE đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-RELEASE trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Pin release/config: Ghi image/source/feature/permission manifest; bậtA duy nhất; giữB legacy | Phạm vi rollout đúng; DB schema/role/slug của cảA/B không bị migration ngoài phạm vi | CHƯA CHẠY | NOT_RUN |
| 2 | Chạy hành trình đầu-cuối: T-A→sửaSERVICE-1→save/reload→publish→Form→LeadA1; quan sátB | A hoàn thành, B không đổi;0 ghi provider quảng cáo/tin nhắn thật; chỉ qua gate khi test/cleanup đềuPASS | CHƯA CHẠY | NOT_RUN |

### SP1-REL02 — Rollback trải nghiệm giữ page/lead đã tạo

- Ưu tiên: P0; contract: C01, C08.
- Fixture: ORG-A, releaseSpa, LP-A-NEW, LeadA-NEW.
- Setup: Sandbox/profile CL-RELEASE đã setup theo TEST-DATA.md; contract và permission/template manifest đã khóa; các thao tác là fixture, không website DB.
- Cleanup: CL-RELEASE trong finally, kể cả assertion lỗi; kiểm invariant và canary trước/sau.
- Status: **NOT_RUN**; cleanup: **NOT_RUN**; automation: **NOT_MAPPED_OR_NOT_AUTOMATED**.

| Bước | Thao tác / input cụ thể | Expected | Actual | Kết quả |
|---|---|---|---|---|
| 1 | Tạo dữ liệu trước rollback: Seed A có page/lead hợp lệ mới trong trải nghiệmSpa; lưu semantic snapshot | Manifest đủpage/spec/lead/assignee/asset refs và ID trước khi tắt cờ | CHƯA CHẠY | NOT_RUN |
| 2 | Tắt rollout/rollback UI: Trở về config/menu legacy tương thích rồi mở URL/page/Lead mới | Giữ mọi dữ liệu mới và trạng thái đã lưu/publish;0 DB restore/xóalead; permission/API đúng; có đường sửa bằng editor tương thích | CHƯA CHẠY | NOT_RUN |

