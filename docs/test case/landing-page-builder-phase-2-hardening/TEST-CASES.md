# Test Cases — Giai đoạn 2: Builder hiện có

**315 case thiết kế /20 suite. Chưa chạy test. PASS=0; FAILED=0; NOT_RUN=315; cleanup NOT_RUN=315.** Không thêm tính năng hoặc sửa code. [Design](TEST-DESIGN.md) · [Dữ liệu](TEST-DATA.md) · [Ma trận xung đột](CONFLICT-MATRIX.md) · [CSV lọc case](CASE-INDEX.csv).

## Quy ước thực thi

- Setup/fixture/expected được chốt trước run, không thay oracle sau khi thấy actual. Case có OPEN_CONTRACT chưa được cho PASS assertion chính.
- Mọi hàng Actual/Status/Evidence đang để chưa chạy. Khi thực thi phải ghi giá trị thật và evidence; lỗi setup vẫn có kết quả riêng và finally cleanup.
- Các test function tham số phải ghi từng iteration; nghiên cứu UX/performance dùng quy tắc aggregate ở Design, giữ mọi sample thất bại.
- Candidate adapter là partial/unverified. Chưa có adapter đầy đủ cho các ID LPB2, không gọi ID case như suite có sẵn. Không suy PASS từ regression cũ hoặc validator tài liệu.
- Không thay nguồn dữ liệu hiện có bằng fake chỉ để PASS persistence; lớp ENV-UI chỉ chứng minh interaction. HTTP/DB/public/lead phải dùng môi trường test riêng theo case.

## Mục lục suite

| Suite | Nội dung | Case |
| --- | --- | ---: |
| [S01](#s01) | Vào Builder, shell và điều hướng | 12 |
| [S02](#s02) | Section, thư viện thêm và cây cấu trúc | 12 |
| [S03](#s03) | Row/Column/Grid12 và cột con nhiều cấp | 18 |
| [S04](#s04) | Kéo thả và phân giải đích | 20 |
| [S05](#s05) | Chọn, sửa chữ và resize text | 17 |
| [S06](#s06) | Ảnh, Media, Icon và khung đồ họa | 15 |
| [S07](#s07) | Catalog 17 loại block hiện có | 17 |
| [S08](#s08) | Thiết kế Section/Row/Column và hiệu ứng | 17 |
| [S09](#s09) | Responsive, khung an toàn và parity | 14 |
| [S10](#s10) | Nhóm, clipboard, lớp, ẩn và khóa | 19 |
| [S11](#s11) | Undo/Redo và transaction | 12 |
| [S12](#s12) | Autosave, concurrency và phục hồi nháp | 18 |
| [S13](#s13) | Khối đã lưu, template, HTML và import/export | 18 |
| [S14](#s14) | Xuất bản, version, preview và cache | 18 |
| [S15](#s15) | Form, CRM, tracking và chatbot tại ranh giới Builder | 16 |
| [S16](#s16) | AI, nội dung mẫu và Page Doctor hiện có | 12 |
| [S17](#s17) | Validation, quyền và giới hạn dữ liệu | 14 |
| [S18](#s18) | Độ mượt, hiệu năng và session ổn định | 14 |
| [S19](#s19) | UX, khả năng truy cập và người ít quen công nghệ | 14 |
| [S20](#s20) | Xung đột chéo tính năng và race | 18 |

<a id="s01"></a>
## S01 — Vào Builder, shell và điều hướng

Nguồn: E01, E02 trong [SOURCE-REVIEW](SOURCE-REVIEW.md) + [SOURCE-INDEX](SOURCE-INDEX.json).

<a id="lpb2-s01-tc001"></a>
### LPB2-S01-TC001 — Mở Builder mặc định ở Section

- Ưu tiên: **P1**; yêu cầu `R01`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Mở URL Builder của page A bằng navigation mới tại 1720×1050, không click canvas | Panel Section hiển thị 2 Section gốc, không tự mở Inspector của block đầu, không mutation | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: tab active, section count, selection, content key/revision S0/S1. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s01-tc002"></a>
### LPB2-S01-TC002 — Trang trống có đường bắt đầu rõ

- Ưu tiên: **P1**; yêu cầu `R01`; fixture **F0**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed F0 theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 0 block/0 Section, revision10; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Mở trang0 block rồi tìm và bấm + Section hiện có | Có entry thêm Section dùng được; không màn trắng hoặc bắt phải chọn node không tồn tại | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: ảnh empty state, focus, request và block count. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s01-tc003"></a>
### LPB2-S01-TC003 — Đổi page không dùng selection cũ

- Ưu tiên: **P0**; yêu cầu `R01`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Mở A, chọn tA rồi đi sang B; mở picker ở B | Selection/insert target của A không được dùng để ghi B; dữ liệu A không đổi | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: pageId payload, selected target, A/B spec key. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s01-tc004"></a>
### LPB2-S01-TC004 — Nút cộng rail mở palette Thêm

- Ưu tiên: **P1**; yêu cầu `R01`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từ tab Section và từ Inspector Text, bấm dấu + trên rail mỗi trạng thái một lần | Mở tab Thêm đúng palette, không giữ tab Section hoặc preset con cũ ngoài ý định | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: rootMode, active tab, visible quick cards. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s01-tc005"></a>
### LPB2-S01-TC005 — Đóng và mở panel không đổi dữ liệu

- Ưu tiên: **P1**; yêu cầu `R01`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Bấm X panel rồi mở lại bằng rail; lặp10 lần | Panel mở lại đúng luồng nút đã bấm; canvas không co sai, spec/revision không đổi | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: panel rect, canvas width, content key. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s01-tc006"></a>
### LPB2-S01-TC006 — Docked và floating hoạt động trong màn hình

- Ưu tiên: **P1**; yêu cầu `R01`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Bật floating, kéo panel tới4 góc rồi thu cửa sổ 1366×768 | Panel được clamp trong viewport; handle và nút đóng luôn dùng được; không kéo canvas theo | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: panel rect, viewport, listener và spec diff. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s01-tc007"></a>
### LPB2-S01-TC007 — Ngưỡng shell1279/1280 không phá canvas

- Ưu tiên: **P1**; yêu cầu `R01`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Resize cửa sổ 1279→1280→1279px, giữ device mode đang chọn | Drawer/desktop rail theo shell; không nhân đôi panel/focus trap hoặc tự ghi bố cục | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: DOM panel count, focus, device mode, save requests. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s01-tc008"></a>
### LPB2-S01-TC008 — Drawer màn hẹp đóng đúng tầng

- Ưu tiên: **P1**; yêu cầu `R01`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Tại 390 px mở drawer, dùng Tab/Shift+Tab và Escape rồi mở lại | Focus giữ trong drawer khi mở và trả về trigger khi đóng; không xóa selection/nội dung bằng Escape | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: activeElement, overlay count, content key. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s01-tc009"></a>
### LPB2-S01-TC009 — Loading và lỗi tải trang có thể phục hồi

- Ưu tiên: **P1**; yêu cầu `R01`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | GET page delay2s rồi lần khác trả 500; bấm retry/navigation lại | Có loading/error rõ, không render nháp trống rồi autosave đè; retry thành công lấy đúng5 block | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: GET/POST log, visible state, restored block IDs. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s01-tc010"></a>
### LPB2-S01-TC010 — Lỗi xác thực không làm mất nháp

- Ưu tiên: **P0**; yêu cầu `R01`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Cho GET hoặc autosave trả 401 ở context test đang có edit chưa ACK | Luồng xác thực xử lý rõ; không báo Đã lưu và không ghi page/tenant khác; nháp chưa ACK có evidence | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: HTTP/body, local draft, dirty state, subsequent target. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s01-tc011"></a>
### LPB2-S01-TC011 — Toolbar nằm trong khung sau zoom browser

- Ưu tiên: **P1**; yêu cầu `R01`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đặt browser zoom100/125/150%, window1366×768; chọn Section/Text | Nút lưu/Undo/device/menu chính có thể bấm; không che text hoặc tràn viewport ngoài sai số1px | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: toolbar/panel rect, screenshots và hit targets. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s01-tc012"></a>
### LPB2-S01-TC012 — Vào ra Builder không nhân đôi handler

- Ưu tiên: **P1**; yêu cầu `R01`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Navigation vào/ra cùng page20 lần rồi thêm một Text | Chỉ một Element và một transaction được tạo cho một click; không lỗi unmounted/duplicate listener | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: event/POST count, DOM nodes và console. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |


<a id="s02"></a>
## S02 — Section, thư viện thêm và cây cấu trúc

Nguồn: E01, E03, E04 trong [SOURCE-REVIEW](SOURCE-REVIEW.md) + [SOURCE-INDEX](SOURCE-INDEX.json).

<a id="lpb2-s02-tc001"></a>
### LPB2-S02-TC001 — Thêm Section trống đầu tiên

- Ưu tiên: **P0**; yêu cầu `R02`; fixture **F0**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-D, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-add-section-ux, landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed F0 theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 0 block/0 Section, revision10; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Trong tab Section bấm + Section rồi + Thêm phần trống một lần | Tạo đúng1 Section gốc, chọn/cuộn tới Section mới, có đường thêm nội dung | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: root IDs, count=1, scroll position, selected section. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s02-tc002"></a>
### LPB2-S02-TC002 — Thêm Section cuối trang dù đang chọn đầu

- Ưu tiên: **P0**; yêu cầu `R02`; fixture **F80**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-D, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-add-section-ux, landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed F80 theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 80 block/20 Section/20 Row/60 child; nếu action chỉ định F79 phải seed đúng79; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Dùng biến thể F79, chọn s00, bấm + Section rồi chọn một mẫu hợp lệ | Tạo block thứ80 ở cuối; không chèn vào s00; cuộn tới mới; các79 block cũ giữ nguyên | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: array order, final ID, last section rect, autosave spec. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s02-tc003"></a>
### LPB2-S02-TC003 — Hover cộng giữa Section vừa tạo

- Ưu tiên: **P1**; yêu cầu `R02`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-D, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-add-section-ux, landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Thêm Section mới, rê vào phần giữa trước/sau khi thêm Text rồi rê ra | Cộng giữa chỉ hiện theo cơ chế Section mới hiện có; bấm trỏ đúng Section đó; gợi ý nền không chồng chữ | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: hover state, target sectionId, overlay hit test. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s02-tc004"></a>
### LPB2-S02-TC004 — Section cũ không mang trạng thái hover mới

- Ưu tiên: **P1**; yêu cầu `R02`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-D, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-add-section-ux, landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Reload FBASE rồi rê vào sA/sB và so với Section mới tạo trong session | Không xuất hiện cộng giữa dành cho Section mới ở Section cũ; đường Add hiện có vẫn dùng được | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: session/new-section marker, controls visible. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s02-tc005"></a>
### LPB2-S02-TC005 — Click Text chèn vào đúng cột

- Ưu tiên: **P0**; yêu cầu `R02`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-D, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-add-section-ux, landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Bấm + trong cA2 → Text → chọn preset đầu tiên | Tổng6 block; Text mới nằm cuối cA2, cA1=[tA, bA] giữ nguyên; không tạo Column | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: rowRef, colId, ordering, count và selected field. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s02-tc006"></a>
### LPB2-S02-TC006 — Nút cuối tab giữ đích chèn đã chọn

- Ưu tiên: **P0**; yêu cầu `R02`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-D, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-add-section-ux, landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Chọn cA1 trong cây, dùng + Thêm phần tử cuối tab rồi chọn Button | Thêm đúng vào cA1 và ghi rõ đích, không dùng tọa độ drag cũ | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: insert target label, sectionPlacement và counts. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s02-tc007"></a>
### LPB2-S02-TC007 — Tìm kiếm và nhóm thư viện

- Ưu tiên: **P1**; yêu cầu `R02`; fixture **FCATALOG**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-D, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-add-section-ux, landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FCATALOG theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Một specimen từ type/preset/variant manifest hiện hành, ID alias đã remap và validation hợp lệ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Tìm Text/Ảnh/row và chuỗi zzz-lpb2; chọn các category rồi xóa query | Kết quả đúng nhãn/tags contract, empty có thông tin và quay lại được; không mutation khi search | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: catalog IDs trước/sau filter, empty state, save requests. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s02-tc008"></a>
### LPB2-S02-TC008 — Hủy picker không thay đổi nháp

- Ưu tiên: **P0**; yêu cầu `R02`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-D, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-add-section-ux, landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Mở từng picker Text/Button/Form/Media/Section rồi đóng bằng X/Escape | Spec/revision/history giữ S0; không còn overlay chặn canvas hoặc request mutation | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: content key, overlay/pointer target và history. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s02-tc009"></a>
### LPB2-S02-TC009 — Target biến mất khi picker đang mở

- Ưu tiên: **P0**; yêu cầu `R02`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-D, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-add-section-ux, landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Mở picker từ cA2; qua thao tác test hợp lệ xóa hoặc khóa target trước khi chọn preset | Không chèn vào đích khác; báo đích không còn hợp lệ/đã khóa; dữ liệu ngoài thao tác xóa/khóa giữ nguyên | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: target validity, no fallback block, error UI. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s02-tc010"></a>
### LPB2-S02-TC010 — Tree phản ánh native và cấu trúc thật

- Ưu tiên: **P1**; yêu cầu `R02`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-D, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-add-section-ux, landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Mở hết/thu gọn cây; chọn headline, native item, rA, cA2, tB lần lượt | Node chọn đúng Inspector/field; Section count=2, child không tăng tổng Section; tổ tiên đúng | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: tree labels/IDs, selected key, Inspector context. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s02-tc011"></a>
### LPB2-S02-TC011 — Đổi tên và reorder Section giữ ownership

- Ưu tiên: **P0**; yêu cầu `R02`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-D, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-add-section-ux, landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đổi sA thành Giới thiệu QA rồi kéo Section sB lên trước sA | Đổi nhãn không đổi ID; thứ tự root B, A, child của A vẫn thuộc A, form/link không lệch | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: root order, ID set, ownership/reference diff. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s02-tc012"></a>
### LPB2-S02-TC012 — Sweep toàn bộ preset hiện có

- Ưu tiên: **P1**; yêu cầu `R02`; fixture **FCATALOG**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-D, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-add-section-ux, landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FCATALOG theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Một specimen từ type/preset/variant manifest hiện hành, ID alias đã remap và validation hợp lệ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Freeze VCATALOG; từng preset chèn vào fixture mới, chỉnh một field rồi save/reload/preview | Mọi entry hiển thị có insert/edit/save/render; không tile chết, ID trùng hay ảnh thumbnail khác bố cục live ngoài dữ liệu mẫu | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: iteration manifest, preset IDs, resulting type/variant, snapshots. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |


<a id="s03"></a>
## S03 — Row/Column/Grid12 và cột con nhiều cấp

Nguồn: E05, E06, E07 trong [SOURCE-REVIEW](SOURCE-REVIEW.md) + [SOURCE-INDEX](SOURCE-INDEX.json).

<a id="lpb2-s03-tc001"></a>
### LPB2-S03-TC001 — Mười preset Row theo contract

- Ưu tiên: **P0**; yêu cầu `R03`; fixture **FGRID**; môi trường `ENV-UI`; lớp `CONTRACT+UI`.
- Oracle: O-I, O-G, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-nested-columns, landing-page-nested-columns-ui, landing-page-phase1-contract (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FGRID theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 1 Section/6 Row, W1200,gap24; các Column rỗng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từng VROW10 tạo Row mới trong Section sạch | Đúng mode/spans/count của preset; equal5 giữ20% sau gap, không ép về span nguyên | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: mode, spans, actual widths và Row IDs. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-G, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s03-tc002"></a>
### LPB2-S03-TC002 — Hình học lưới 12 và gap

- Ưu tiên: **P0**; yêu cầu `R03`; fixture **FGRID**; môi trường `ENV-UI`; lớp `CONTRACT+UI`.
- Oracle: O-I, O-G, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-nested-columns, landing-page-nested-columns-ui, landing-page-phase1-contract (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FGRID theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 1 Section/6 Row, W1200,gap24; các Column rỗng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đo r66, r444, r3333, r84, rEq5 tại W1200 gap24 | Lần lượt 588;384;282;792/384;220.8px theo O-G, sai số≤2px | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: column bounding rect, computed gap, inner W. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-G, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s03-tc003"></a>
### LPB2-S03-TC003 — Span1..12 và wrap có thứ tự

- Ưu tiên: **P0**; yêu cầu `R03`; fixture **FGRID**; môi trường `ENV-UI`; lớp `CONTRACT+UI`.
- Oracle: O-I, O-G, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-nested-columns, landing-page-nested-columns-ui, landing-page-phase1-contract (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FGRID theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 1 Section/6 Row, W1200,gap24; các Column rỗng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đặt VSPAN hợp lệ, rồi row3 cột6/6/6 | Span đúng; cột thứ3 xuống dòng đúng thứ tự; không tràn/làm mất Element | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: span/model, row/column rect và order. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-G, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s03-tc004"></a>
### LPB2-S03-TC004 — Từ chối span và count không hợp lệ

- Ưu tiên: **P0**; yêu cầu `R03`; fixture **FGRID**; môi trường `ENV-UI`; lớp `CONTRACT+UI`.
- Oracle: O-I, O-G, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-nested-columns, landing-page-nested-columns-ui, landing-page-phase1-contract (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FGRID theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 1 Section/6 Row, W1200,gap24; các Column rỗng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Nhập0,13, -1,2.5 và chuỗi abc qua control; thử thêm cột13 vào row12 | Giữ cấu hình trước; thông báo hợp lệ rõ; không âm/NaN, không cắt cột âm thầm | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: validation UI, column IDs/count, persisted payload. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-G, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s03-tc005"></a>
### LPB2-S03-TC005 — Thêm Element không tự thêm Column

- Ưu tiên: **P0**; yêu cầu `R03`; fixture **FBASE**; môi trường `ENV-UI`; lớp `CONTRACT+UI`.
- Oracle: O-I, O-G, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-nested-columns, landing-page-nested-columns-ui, landing-page-phase1-contract (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Thêm2 Text liên tiếp bằng + cA2 | Row vẫn2 Column6/6; cA2 có tB và2 Text xếp dọc | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: column count, IDs, order và rect. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-G, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s03-tc006"></a>
### LPB2-S03-TC006 — Chia đôi một cột lớn

- Ưu tiên: **P0**; yêu cầu `R03`; fixture **FBASE**; môi trường `ENV-UI`; lớp `CONTRACT+UI`.
- Oracle: O-I, O-G, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-nested-columns, landing-page-nested-columns-ui, landing-page-phase1-contract (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từ + cA2 mở Row preset two-col và áp dụng | Row cha vẫn2 cột; đúng1 Row con parentColId=cA2 có2 cột bằng nhau; tA/bA/tB giữ nguyên | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: parent/child row graph, content IDs và geometry. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-G, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s03-tc007"></a>
### LPB2-S03-TC007 — Chia tiếp ở cột cháu

- Ưu tiên: **P0**; yêu cầu `R03`; fixture **FNEST**; môi trường `ENV-UI`; lớp `CONTRACT+UI`.
- Oracle: O-I, O-G, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-nested-columns, landing-page-nested-columns-ui, landing-page-phase1-contract (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FNEST theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/1 Section/3 Row nhiều cấp, parent/reference đúng TEST-DATA; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Trong cN2B tạo Row 2 cột rồi thêm Text vào cột con thứ2 | Tạo đúng cấp thứ4 tại cN2B; lưới tính trên width cN2B; cha không đổi span | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: parentColId chain, rowRef, width và depth. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-G, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s03-tc008"></a>
### LPB2-S03-TC008 — Giảm cột có Row con không làm rơi nhánh

- Ưu tiên: **P0**; yêu cầu `R03`; fixture **FNEST**; môi trường `ENV-UI`; lớp `CONTRACT+UI`.
- Oracle: O-I, O-G, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-nested-columns, landing-page-nested-columns-ui, landing-page-phase1-contract (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FNEST theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/1 Section/3 Row nhiều cấp, parent/reference đúng TEST-DATA; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Ở rN1 đổi preset2→1, xem preview rồi Apply | Preview mô tả phần chuyển; rN2 và toàn bộ child được giữ/reparent hợp lệ; một Undo trả S0 | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: preview moved IDs, graph before/after, Undo. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-G, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s03-tc009"></a>
### LPB2-S03-TC009 — Hủy giảm preset giữ nguyên dữ liệu

- Ưu tiên: **P0**; yêu cầu `R03`; fixture **FBASE**; môi trường `ENV-UI`; lớp `CONTRACT+UI`.
- Oracle: O-I, O-G, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-nested-columns, landing-page-nested-columns-ui, landing-page-phase1-contract (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đổi rA2→1 nhưng Hủy ở xác nhận | Không thay span/columns/content/history; không autosave thay đổi do preview | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: S0/S1 keys, history entries, save requests. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-G, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s03-tc010"></a>
### LPB2-S03-TC010 — Nhân bản Row gồm toàn bộ hậu duệ

- Ưu tiên: **P0**; yêu cầu `R03`; fixture **FNEST**; môi trường `ENV-UI`; lớp `CONTRACT+UI`.
- Oracle: O-I, O-G, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-nested-columns, landing-page-nested-columns-ui, landing-page-phase1-contract (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FNEST theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/1 Section/3 Row nhiều cấp, parent/reference đúng TEST-DATA; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Duplicate rN1 chứa rN2, tMid, tDeep, bDeep | Bản sao có ID Row/Column/block mới, parent và anchor nội bộ được remap; bản gốc nguyên | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: old→new map, subtree counts, unresolved refs=0. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-G, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s03-tc011"></a>
### LPB2-S03-TC011 — Xóa Row dọn nhánh và Undo

- Ưu tiên: **P0**; yêu cầu `R03`; fixture **FNEST**; môi trường `ENV-UI`; lớp `CONTRACT+UI`.
- Oracle: O-I, O-G, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-nested-columns, landing-page-nested-columns-ui, landing-page-phase1-contract (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FNEST theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/1 Section/3 Row nhiều cấp, parent/reference đúng TEST-DATA; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Xóa rN1 rồi Undo | Xóa đúng subtree rN1/rN2 và child; không ảnh hưởng tL/root; Undo khôi phục đủ ID/reference | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: subtree ID sets, orphan count, restored spec. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-G, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s03-tc012"></a>
### LPB2-S03-TC012 — Xóa Column có Row con

- Ưu tiên: **P0**; yêu cầu `R03`; fixture **FNEST**; môi trường `ENV-UI`; lớp `CONTRACT+UI`.
- Oracle: O-I, O-G, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-nested-columns, landing-page-nested-columns-ui, landing-page-phase1-contract (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FNEST theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/1 Section/3 Row nhiều cấp, parent/reference đúng TEST-DATA; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Xóa cN0R rồi Undo | Dọn Row con và các phần tử đúng nhánh; không orphan; Undo khôi phục cấu trúc nhiều cấp | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: removed/restored IDs, root columns, references. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-G, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s03-tc013"></a>
### LPB2-S03-TC013 — Giữ41 Row sau lưu và reload

- Ưu tiên: **P0**; yêu cầu `R03`; fixture **FROWS41**; môi trường `ENV-UI`; lớp `CONTRACT+UI`.
- Oracle: O-I, O-G, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-nested-columns, landing-page-nested-columns-ui, landing-page-phase1-contract (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FROWS41 theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 1 block/41 Row rỗng có Column ID ổn định; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Lưu toàn bộ41 Row rỗng, GET lại, reload | Còn đủ41 Row/Column ổn định; không bị slice40 hoặc nhập nhằng limit HTML | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: row IDs/count S0/S2/S3, payload. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-G, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s03-tc014"></a>
### LPB2-S03-TC014 — Cột rỗng tồn tại độc lập

- Ưu tiên: **P0**; yêu cầu `R03`; fixture **FGRID**; môi trường `ENV-UI`; lớp `CONTRACT+UI`.
- Oracle: O-I, O-G, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-nested-columns, landing-page-nested-columns-ui, landing-page-phase1-contract (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FGRID theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 1 Section/6 Row, W1200,gap24; các Column rỗng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Tạo Row4 cột rỗng; thêm rồi xóa Element duy nhất ở cột3; save/reload | Row vẫn4 cột, có placeholder editor; public không có nút Add | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: metadata columns, editor/public DOM. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-G, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s03-tc015"></a>
### LPB2-S03-TC015 — Khóa tổ tiên chặn mutation cấu trúc

- Ưu tiên: **P0**; yêu cầu `R03`; fixture **FLOCK**; môi trường `ENV-UI`; lớp `CONTRACT+UI`.
- Oracle: O-I, O-G, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-nested-columns, landing-page-nested-columns-ui, landing-page-phase1-contract (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FLOCK theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FNEST với đúng một cấp lock được ghi trong input từng iteration; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Mỗi cấp lock riêng; thử thêm Row/cột, đổi span, preset và xóa nhánh con | Tất cả mutation trong nhánh bị khóa bị chặn, spec chỉ khác flag lock chủ đích | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: guard result, mutation count, row graph diff. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-G, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s03-tc016"></a>
### LPB2-S03-TC016 — Không chấp nhận parent thiếu/cycle/khác Section

- Ưu tiên: **P0**; yêu cầu `R03`; fixture **FNEST**; môi trường `ENV-DB`; lớp `CONTRACT+UI`.
- Oracle: O-I, O-G, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-nested-columns, landing-page-nested-columns-ui, landing-page-phase1-contract (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FNEST theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/1 Section/3 Row nhiều cấp, parent/reference đúng TEST-DATA; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Gửi3 raw payload: parent=missing; root parent=cN2A tạo cycle; parent thuộc sB | Validation từ chối atomic; bản hợp lệ cũ giữ nguyên; không normalize thành graph khác | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: validation errors, HTTP/body và stored spec. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-G, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s03-tc017"></a>
### LPB2-S03-TC017 — Legacy row không metadata vẫn đọc đúng

- Ưu tiên: **P0**; yêu cầu `R03`; fixture **FBASE**; môi trường `ENV-UI`; lớp `CONTRACT+UI`.
- Oracle: O-I, O-G, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-nested-columns, landing-page-nested-columns-ui, landing-page-phase1-contract (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Load FLEGACY row:{id, c}, thêm nội dung theo luồng hỗ trợ rồi save/reload | Layout cũ không tự đổi khi mở; thao tác mới giữ nội dung và reference tương thích | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: legacy fields, resulting model, baseline rect. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-G, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s03-tc018"></a>
### LPB2-S03-TC018 — Splitter hai phía khóa

- Ưu tiên: **P0**; yêu cầu `R03`; fixture **FGRID**; môi trường `ENV-UI`; lớp `CONTRACT+UI`.
- Oracle: O-I, O-G, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-nested-columns, landing-page-nested-columns-ui, landing-page-phase1-contract (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FGRID theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 1 Section/6 Row, W1200,gap24; các Column rỗng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Ở r66 khóa cột trái rồi riêng cột phải; kéo handle và dùng phím Arrow | Không thay span ở cả hai iteration; không transaction resize lọt guard | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: span before/after, handler/key log. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-G, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |


<a id="s04"></a>
## S04 — Kéo thả và phân giải đích

Nguồn: E08, E09, E10 trong [SOURCE-REVIEW](SOURCE-REVIEW.md) + [SOURCE-INDEX](SOURCE-INDEX.json).

<a id="lpb2-s04-tc001"></a>
### LPB2-S04-TC001 — Drop Text vào tâm cột có nội dung

- Ưu tiên: **P0**; yêu cầu `R04`; fixture **FBASE**; môi trường `ENV-UI`; lớp `NATIVE-DRAG+UI`.
- Oracle: O-I, O-D, O-G; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux, landing-page-equal-columns (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Native drag tile Text tới tâm cA2, chọn preset | Thêm1 Text vào cA2 dạng stack; không tự thêm cột/Row/Section | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: indicator, drop target, rowRef và counts. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-G; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s04-tc002"></a>
### LPB2-S04-TC002 — Drop ở mép cột con rỗng

- Ưu tiên: **P0**; yêu cầu `R04`; fixture **FNEST**; môi trường `ENV-UI`; lớp `NATIVE-DRAG+UI`.
- Oracle: O-I, O-D, O-G; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux, landing-page-equal-columns (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FNEST theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/1 Section/3 Row nhiều cấp, parent/reference đúng TEST-DATA; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Native Text drag vào cN2B cách mép dưới 3px rồi chọn preset | Text thuộc rN2/cN2B; không rơi ra Section hay cột cha; root giữ6/6 | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: drop rect/target, parent chain, inserted ID. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-G; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s04-tc003"></a>
### LPB2-S04-TC003 — Cột con khóa không fallback

- Ưu tiên: **P0**; yêu cầu `R04`; fixture **FLOCK**; môi trường `ENV-UI`; lớp `NATIVE-DRAG+UI`.
- Oracle: O-I, O-D, O-G; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux, landing-page-equal-columns (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FLOCK theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FNEST với đúng một cấp lock được ghi trong input từng iteration; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Khóa cN1R rồi native drag Text/Image vào vùng nhánh đó | Không mở picker/chèn phần tử ở bất kỳ đích dự phòng; model chỉ có lock change | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: picker count, insert count, target path. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-G; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s04-tc004"></a>
### LPB2-S04-TC004 — Chèn giữa hai Element

- Ưu tiên: **P0**; yêu cầu `R04`; fixture **FSTACK**; môi trường `ENV-UI`; lớp `NATIVE-DRAG+UI`.
- Oracle: O-I, O-D, O-G; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux, landing-page-equal-columns (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FSTACK theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 6 block, cA1=[tA,bA,tC], cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Kéo Button tới khoảng giữa tA và bA trong cA1 | Thứ tự tA, newButton, bA, tC; giữ cùng Row/Column; một insertion | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: element order, rowRef và indicator. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-G; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s04-tc005"></a>
### LPB2-S04-TC005 — Side drop chia đều đúng toàn hàng

- Ưu tiên: **P0**; yêu cầu `R04`; fixture **FLEGACY**; môi trường `ENV-UI`; lớp `NATIVE-DRAG+UI`.
- Oracle: O-I, O-D, O-G; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux, landing-page-equal-columns (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FLEGACY theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Spec/ảnh baseline riêng từng family và định dạng legacy trong manifest; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Ở template ảnh+copy native, kéo ảnh mới vào cạnh trái/phải với indicator thêm cột | Hàng2→3→4 cột chia đều sau gap; không chỉ chia cột cuối; giữ nội dung native | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: native indices, effective widths và ownership. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-G; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s04-tc006"></a>
### LPB2-S04-TC006 — Drop trước và sau Row

- Ưu tiên: **P0**; yêu cầu `R04`; fixture **FBASE**; môi trường `ENV-UI`; lớp `NATIVE-DRAG+UI`.
- Oracle: O-I, O-D, O-G; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux, landing-page-equal-columns (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đặt Text ở vùng indicator Row mới trên/dưới rA, từng fixture mới | Tạo đúng Row trước/sau theo indicator; cột rA và child giữ nguyên | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: row order/anchor, newRow ID và original columns. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-G; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s04-tc007"></a>
### LPB2-S04-TC007 — Drop ngoài Section đúng phía

- Ưu tiên: **P0**; yêu cầu `R04`; fixture **FBASE**; môi trường `ENV-UI`; lớp `NATIVE-DRAG+UI`.
- Oracle: O-I, O-D, O-G; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux, landing-page-equal-columns (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Kéo Section-library/preset ra trước sA rồi sau sB | Section mới đúng vị trí root, không sectionPlacement vào cột; các Section khác giữ thứ tự | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: root array order, preset payload và placement. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-G; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s04-tc008"></a>
### LPB2-S04-TC008 — Drag bị hủy bằng Escape

- Ưu tiên: **P0**; yêu cầu `R04`; fixture **FBASE**; môi trường `ENV-UI`; lớp `NATIVE-DRAG+UI`.
- Oracle: O-I, O-D, O-G; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux, landing-page-equal-columns (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Bắt đầu native drag Text, di chuột lên canvas rồi Escape trước drop | Không mutation/picker/history mới; indicator/ghost/cursor trở về idle | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: content key, overlay count, next click behavior. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-G; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s04-tc009"></a>
### LPB2-S04-TC009 — Thả ngoài canvas không dùng đích cũ

- Ưu tiên: **P0**; yêu cầu `R04`; fixture **FBASE**; môi trường `ENV-UI`; lớp `NATIVE-DRAG+UI`.
- Oracle: O-I, O-D, O-G; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux, landing-page-equal-columns (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Drag vào cA2 rồi di ra ngoài canvas và thả; sau đó click thêm tại cA1 | Lần ngoài không chèn; click sau chỉ chèn1 vào cA1, không dùng target cA2 cũ | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: event sequence, stale target, final placements. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-G; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s04-tc010"></a>
### LPB2-S04-TC010 — Ghost click sau drag không thêm hai lần

- Ưu tiên: **P0**; yêu cầu `R04`; fixture **FBASE**; môi trường `ENV-UI`; lớp `NATIVE-DRAG+UI`.
- Oracle: O-I, O-D, O-G; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux, landing-page-equal-columns (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Drag Text thành công rồi để pointerup/click tự nhiên xảy ra trên tile | Chỉ1 picker hoặc1 insert theo payload; không nhân đôi Element/undo transaction | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: native event log, insert IDs, history. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-G; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s04-tc011"></a>
### LPB2-S04-TC011 — Tự scroll khi kéo trên trang dài

- Ưu tiên: **P1**; yêu cầu `R04`; fixture **F79**; môi trường `ENV-UI`; lớp `NATIVE-DRAG+UI`.
- Oracle: O-I, O-D, O-G; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux, landing-page-equal-columns (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed F79 theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 79 block hợp lệ, ID set cũ được lưu; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Drag từ palette tới Section cuối, đi qua scrollport trong và window fallback | Indicator bám đúng Section dưới con trỏ sau scroll; không nhảy đích hoặc kẹt kéo | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: scrollTop/windowY, pointer/rect trace, final target. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-G; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s04-tc012"></a>
### LPB2-S04-TC012 — Scale không làm lệch đích drop

- Ưu tiên: **P0**; yêu cầu `R04`; fixture **FBASE**; môi trường `ENV-UI`; lớp `NATIVE-DRAG+UI`.
- Oracle: O-I, O-D, O-G; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux, landing-page-equal-columns (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Lặp drop vào cA2 tại canvas50/75/100% và browser125% | Cùng ý định cho cùng điểm visual; tọa độ quy về CSS đúng; không chèn hàng xóm | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: scale, client/canvas point, resolver/model target. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-G; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s04-tc013"></a>
### LPB2-S04-TC013 — Phân biệt payload sidebar và block

- Ưu tiên: **P0**; yêu cầu `R04`; fixture **FBASE**; môi trường `ENV-UI`; lớp `NATIVE-DRAG+UI`.
- Oracle: O-I, O-D, O-G; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux, landing-page-equal-columns (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Drag Section sB để reorder, sau đó sidebar Text, cuối cùng item native | Mỗi payload gọi đúng command; không mở picker khi reorder hoặc thêm block do item drag | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: MIME types, command logs, block/item counts. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-G; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s04-tc014"></a>
### LPB2-S04-TC014 — Move Element vào cột con giữ ID

- Ưu tiên: **P0**; yêu cầu `R04`; fixture **FBASE**; môi trường `ENV-UI`; lớp `NATIVE-DRAG+UI`.
- Oracle: O-I, O-D, O-G; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux, landing-page-equal-columns (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Dùng handle hỗ trợ kéo tA từ cA1 sang cột con tạo trong cA2 | tA giữ ID/nội dung/style; chỉ placement đổi; source không còn bản sao; Undo hồi phục | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: ID cardinality, source/destination refs và Undo. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-G; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s04-tc015"></a>
### LPB2-S04-TC015 — Reorder item không kéo cả Section

- Ưu tiên: **P0**; yêu cầu `R04`; fixture **FLEGACY**; môi trường `ENV-UI`; lớp `NATIVE-DRAG+UI`.
- Oracle: O-I, O-D, O-G; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux, landing-page-equal-columns (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FLEGACY theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Spec/ảnh baseline riêng từng family và định dạng legacy trong manifest; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Kéo item thứ3 lên đầu trong Features/Gallery theo từng iteration | Chỉ items order đổi; Section/root order và ID item giữ nguyên | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: item order, root order và native MIME. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-G; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s04-tc016"></a>
### LPB2-S04-TC016 — Target bị khóa lúc đang drag

- Ưu tiên: **P0**; yêu cầu `R04`; fixture **FBASE**; môi trường `ENV-UI`; lớp `NATIVE-DRAG+UI`.
- Oracle: O-I, O-D, O-G; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux, landing-page-equal-columns (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Drag Text vào cA2, trước drop khóa cA2 qua action test của cùng session | Drop bị từ chối theo trạng thái mới nhất, không mở picker/fallback | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: timed lock snapshot, final model, picker count. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-G; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s04-tc017"></a>
### LPB2-S04-TC017 — Target bị xóa lúc đang drag

- Ưu tiên: **P0**; yêu cầu `R04`; fixture **FBASE**; môi trường `ENV-UI`; lớp `NATIVE-DRAG+UI`.
- Oracle: O-I, O-D, O-G; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux, landing-page-equal-columns (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Bắt drag Button, xóa target Column qua action test rồi thả ở rect cũ | Không gắn vào ID mất, không tạo orphan hoặc chèn đích khác ngoài ý định | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: target validity, placement graph, errors. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-G; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s04-tc018"></a>
### LPB2-S04-TC018 — Overlay toolbar không nuốt đích

- Ưu tiên: **P1**; yêu cầu `R04`; fixture **FBASE**; môi trường `ENV-UI`; lớp `NATIVE-DRAG+UI`.
- Oracle: O-I, O-D, O-G; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux, landing-page-equal-columns (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Drag qua toolbar Section, handle resize và mép Inspector trước khi thả vào cA2 | Control chỉ xử lý đúng nhiệm vụ; drop hợp lệ một lần; indicator không nằm sau panel che khuất | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: hit-test path, overlay z-order, event log. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-G; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s04-tc019"></a>
### LPB2-S04-TC019 — Malformed/không hỗ trợ payload

- Ưu tiên: **P0**; yêu cầu `R04`; fixture **FBASE**; môi trường `ENV-UI`; lớp `NATIVE-DRAG+UI`.
- Oracle: O-I, O-D, O-G; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux, landing-page-equal-columns (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Gửi payload thiếu kind, JSON lỗi và một file kéo từ desktop vào canvas không phải Media upload | Không crash/mutation hoặc mở picker sai; luồng được hỗ trợ khác vẫn hoạt động sau đó | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: console, model key, next valid drop. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-G; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s04-tc020"></a>
### LPB2-S04-TC020 — Kéo nhanh liên tiếp không kẹt session

- Ưu tiên: **P1**; yêu cầu `R04`; fixture **FBASE**; môi trường `ENV-UI`; lớp `NATIVE-DRAG+UI`.
- Oracle: O-I, O-D, O-G; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-builder-ux, landing-page-equal-columns (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Thực hiện 20 native drag Text/Button xen kẽ, mỗi lần commit xong mới bắt đầu tiếp; xen1 lần cancel | Mỗi drop hợp lệ có đúng1 insert; cancel0; không ghost/listener/cursor tồn đọng | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: operation ledger, IDs, drag session state và console. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-G; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |


<a id="s05"></a>
## S05 — Chọn, sửa chữ và resize text

Nguồn: E09, E11, E12, E45 trong [SOURCE-REVIEW](SOURCE-REVIEW.md) + [SOURCE-INDEX](SOURCE-INDEX.json).

<a id="lpb2-s05-tc001"></a>
### LPB2-S05-TC001 — Chọn đúng field khi click chữ

- Ưu tiên: **P1**; yêu cầu `R05`; fixture **FTEXT**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-M, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-text-resize, landing-page-text-align-release (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FTEXT theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FBASE với T1..T5 và style/size/field baseline cụ thể; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Click tA rồi text native trong item Features và kicker của Hero từng fixture | Mở đúng field/Inspector; không chọn Section thay field hoặc sửa item khác | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: selection key, field path, Inspector value. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s05-tc002"></a>
### LPB2-S05-TC002 — Gõ tiếng Việt bằng IME không mất chữ

- Ưu tiên: **P0**; yêu cầu `R05`; fixture **FTEXT**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-M, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-text-resize, landing-page-text-align-release (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FTEXT theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FBASE với T1..T5 và style/size/field baseline cụ thể; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Nhập T1 bằng IME thật, kết thúc composition rồi click ngoài | Text đúng dấu, không ký tự lặp/mất hoặc ghost drag; một phiên sửa có Undo hợp lý | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: composition/input events, field raw/rich, saved text. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s05-tc003"></a>
### LPB2-S05-TC003 — Bôi đen text không kéo phần tử

- Ưu tiên: **P0**; yêu cầu `R05`; fixture **FTEXT**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-M, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-text-resize, landing-page-text-align-release (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FTEXT theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FBASE với T1..T5 và style/size/field baseline cụ thể; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Trong inline edit kéo chuột bôi từ AiBeeGo đến cuối T1 | Có selection text; không đổi x/y/width, không reorder Element hoặc Section | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: Selection range, layout before/after, drag events. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s05-tc004"></a>
### LPB2-S05-TC004 — Caret theo vị trí click

- Ưu tiên: **P1**; yêu cầu `R05`; fixture **FTEXT**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-M, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-text-resize, landing-page-text-align-release (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FTEXT theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FBASE với T1..T5 và style/size/field baseline cụ thể; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Click giữa từ AiBeeGo rồi gõ QA; lặp ở dòng2 T2 | Chèn đúng caret, không nhảy đầu/cuối hoặc đổi field | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: caret offset, resulting string, field path. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s05-tc005"></a>
### LPB2-S05-TC005 — Delete trong input chỉ xóa ký tự

- Ưu tiên: **P0**; yêu cầu `R05`; fixture **FTEXT**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-M, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-text-resize, landing-page-text-align-release (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FTEXT theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FBASE với T1..T5 và style/size/field baseline cụ thể; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Focus Inspector headline, xóa3 ký tự bằng Backspace/Delete rồi blur | Chỉ text field đổi; Section/Element count và ID không đổi | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: text value, input focus, deleted block IDs=0. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s05-tc006"></a>
### LPB2-S05-TC006 — Escape trong edit không xóa phần tử

- Ưu tiên: **P0**; yêu cầu `R05`; fixture **FTEXT**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-M, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-text-resize, landing-page-text-align-release (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FTEXT theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FBASE với T1..T5 và style/size/field baseline cụ thể; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đang inline edit mở menu/tooltip rồi Escape theo từng tầng | Đóng đúng lớp, không xóa Section hay commit text cũ đè text mới | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: focus, overlays, selected field, field value. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s05-tc007"></a>
### LPB2-S05-TC007 — Inspector và canvas cập nhật hai chiều

- Ưu tiên: **P1**; yêu cầu `R05`; fixture **FTEXT**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-M, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-text-resize, landing-page-text-align-release (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FTEXT theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FBASE với T1..T5 và style/size/field baseline cụ thể; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đổi tA qua Inspector thành QA-A, sau đó inline thành QA-B | Cả hai nơi và autosave dùng QA-B; không stale blur callback đè lại QA-A | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: canvas/Inspector/payload text and sequence. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s05-tc008"></a>
### LPB2-S05-TC008 — Typography dùng đúng owner

- Ưu tiên: **P1**; yêu cầu `R05`; fixture **FTEXT**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-M, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-text-resize, landing-page-text-align-release (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FTEXT theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FBASE với T1..T5 và style/size/field baseline cụ thể; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đặt font24px, weight700, line-height1.6, color#123456 cho tA | Chỉ tA có style đã chọn; tB và body/Section không bị đổi; text không bị cắt | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: computed styles, owner keys, text rect. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s05-tc009"></a>
### LPB2-S05-TC009 — Căn trái giữa phải theo toàn khung text

- Ưu tiên: **P1**; yêu cầu `R05`; fixture **FTEXT**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-M, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-text-resize, landing-page-text-align-release (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FTEXT theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FBASE với T1..T5 và style/size/field baseline cụ thể; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Ở tA width400px lần lượt left/center/right rồi justify cho paragraph | Rect/Range khớp căn chỉnh trong khung400px, không căn theo wrapper w-fit sai | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: Range rect vs parent rect, computed textAlign. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s05-tc010"></a>
### LPB2-S05-TC010 — Resize width text không scale font

- Ưu tiên: **P0**; yêu cầu `R05`; fixture **FTEXT**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-M, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-text-resize, landing-page-text-align-release (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FTEXT theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FBASE với T1..T5 và style/size/field baseline cụ thể; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Kéo tay nắm e của tA từ400→240px, giữ font24px | Width giảm đúng, chữ wrap, font vẫn 24 px; không kéo Section hoặc đổi col span | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: width, fontSize, line count, Row span. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s05-tc011"></a>
### LPB2-S05-TC011 — Resize chiều cao text độc lập

- Ưu tiên: **P0**; yêu cầu `R05`; fixture **FTEXT**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-M, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-text-resize, landing-page-text-align-release (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FTEXT theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FBASE với T1..T5 và style/size/field baseline cụ thể; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Khóa/đặt text box height120px, kéo s tăng 180 rồi giảm 100 px | Chiều cao theo thao tác và contract overflow; không bị observer reset sau idle/reload | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: height locks, rect immediately/after500ms/reload. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s05-tc012"></a>
### LPB2-S05-TC012 — Tám hướng resize không làm nhảy chữ

- Ưu tiên: **P0**; yêu cầu `R05`; fixture **FTEXT**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-M, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-text-resize, landing-page-text-align-release (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FTEXT theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FBASE với T1..T5 và style/size/field baseline cụ thể; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từng handle n/s/e/w/ne/nw/se/sw từ baseline riêng, delta40px | Rect thay đúng hướng theo anchor, không NaN/âm; font giữ nguyên nếu không chọn scale | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: rect corners, x/y, font and history. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s05-tc013"></a>
### LPB2-S05-TC013 — Paste nội dung và newline an toàn

- Ưu tiên: **P1**; yêu cầu `R05`; fixture **FTEXT**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-M, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-text-resize, landing-page-text-align-release (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FTEXT theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FBASE với T1..T5 và style/size/field baseline cụ thể; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Paste T2, T3, T5 và đoạn rich text do test sở hữu qua đường hiện có | Giữ text/newline hỗ trợ, không chèn script/markup không được phép hoặc phá DOM | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: plain/rich values, node structure, saved content. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s05-tc014"></a>
### LPB2-S05-TC014 — Link text giữ nội dung và đích

- Ưu tiên: **P0**; yêu cầu `R05`; fixture **FTEXT**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-M, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-text-resize, landing-page-text-align-release (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FTEXT theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FBASE với T1..T5 và style/size/field baseline cụ thể; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Gán link https://example.test/lpb2/info cho từ AiBeeGo rồi sửa text kế bên | Link chỉ phạm vi chọn và giữ sau save/reload; click trong editor sửa, preview điều hướng stub | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: anchor href/range, field text, navigation ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s05-tc015"></a>
### LPB2-S05-TC015 — Text khóa chặn cả inline và Inspector

- Ưu tiên: **P0**; yêu cầu `R05`; fixture **FLOCK**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-M, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-text-resize, landing-page-text-align-release (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FLOCK theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FNEST với đúng một cấp lock được ghi trong input từng iteration; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Khóa tDeep rồi thử gõ, đổi font, resize và menu sửa | Không sửa được tDeep qua đường nào; chọn/nhìn vẫn được theo UI; không ảnh hưởng anh em | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: text/style/layout diff and denied controls. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s05-tc016"></a>
### LPB2-S05-TC016 — Nội dung dài không làm Inspector tràn

- Ưu tiên: **P1**; yêu cầu `R05`; fixture **FTEXT**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-M, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-text-resize, landing-page-text-align-release (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FTEXT theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FBASE với T1..T5 và style/size/field baseline cụ thể; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Nhập T5 vào body, T4 vào title, xem tại 360px và panel320px | Đọc/sửa được, textarea và toolbar không cắt nút; không kéo ngang cả editor | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: scrollWidth/clientWidth, wrapping, control rects. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |


<a id="lpb2-s05-tc017"></a>
### LPB2-S05-TC017 — Text box nền viền bo góc và shadow

- Ưu tiên: **P1**; yêu cầu `R05`; fixture **FTEXT**; môi trường `ENV-UI`; lớp `UI`.
- Oracle: O-I, O-M, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-text-resize, landing-page-text-align-release (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FTEXT theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FBASE với T1..T5 và style/size/field baseline cụ thể; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Chọn tA: padding0/8/24/48, border2px, radius16px, shadow; thử nền màu/gradient/ảnh fixture rồi tắt chrome | Chrome thuộc đúng text box; chữ/caret vẫn sửa được; tB/Section không đổi. Toggle off, Undo và reload không mất nội dung hoặc cấu hình | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: textBoxChrome, computed styles, caret và owner diff. Đối chiếu S0 và checkpoint; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |


<a id="s06"></a>
## S06 — Ảnh, Media, Icon và khung đồ họa

Nguồn: E13, E14 trong [SOURCE-REVIEW](SOURCE-REVIEW.md) + [SOURCE-INDEX](SOURCE-INDEX.json).

<a id="lpb2-s06-tc001"></a>
### LPB2-S06-TC001 — Thêm ảnh thuần đúng cột

- Ưu tiên: **P0**; yêu cầu `R06`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+HTTP`.
- Oracle: O-I, O-M, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-column-images (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Bấm + cA2 → Image, dùng FMEDIA landscape1200×400 | Một ảnh trong cA2; không card UUID hoặc tiêu đề mặc định che ảnh; root giữ2 cột | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: block style/composition, placement, DOM image/card. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s06-tc002"></a>
### LPB2-S06-TC002 — Ảnh tự vừa cột lớn vừa nhỏ

- Ưu tiên: **P1**; yêu cầu `R06`; fixture **FMEDIA**; môi trường `ENV-UI`; lớp `UI+HTTP`.
- Oracle: O-I, O-M, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-column-images (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FMEDIA theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Asset hash/MIME/dimensions/byte theo TEST-DATA; page/target hợp lệ trong mỗi iteration; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Chèn landscape/square/portrait vào root6/12, nested4/12 và cột 1 track | Tỷ lệ tự nhiên sai≤3% khi không chọn crop; maxWidth không tràn vùng cột | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: naturalWidth/Height, decoded rect, parent width. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s06-tc003"></a>
### LPB2-S06-TC003 — Cover và contain được phân biệt

- Ưu tiên: **P1**; yêu cầu `R06`; fixture **FMEDIA**; môi trường `ENV-UI`; lớp `UI+HTTP`.
- Oracle: O-I, O-M, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-column-images (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FMEDIA theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Asset hash/MIME/dimensions/byte theo TEST-DATA; page/target hợp lệ trong mỗi iteration; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Trong frame300×200 dùng ảnh 1200×400, lần lượt cover và contain | Cover lấp khung theo crop hợp lệ; contain giữ đầy đủ ảnh và matte; control/save thống nhất | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: objectFit/position, frame/image rect, payload. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s06-tc004"></a>
### LPB2-S06-TC004 — Thay ảnh giữ nội dung khác

- Ưu tiên: **P0**; yêu cầu `R06`; fixture **FMEDIA**; môi trường `ENV-UI`; lớp `UI+HTTP`.
- Oracle: O-I, O-M, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-column-images (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FMEDIA theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Asset hash/MIME/dimensions/byte theo TEST-DATA; page/target hợp lệ trong mỗi iteration; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Chọn ảnh tạm trong cột sâu rồi Replace bằng portrait | Chỉ URL/style ảnh mục tiêu đổi; không thay ảnh của Section/nền/card khác | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: selected target, URL map, before/after diff. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s06-tc005"></a>
### LPB2-S06-TC005 — Kéo Media vào đúng image target

- Ưu tiên: **P0**; yêu cầu `R06`; fixture **FMEDIA**; môi trường `ENV-UI`; lớp `UI+HTTP`.
- Oracle: O-I, O-M, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-column-images (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FMEDIA theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Asset hash/MIME/dimensions/byte theo TEST-DATA; page/target hợp lệ trong mỗi iteration; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Native drag ảnh Media vào ảnh hiện có rồi vào Column trống ở iteration khác | Lần1 replace đúng ảnh; lần2 insert1 ảnh tại Column; không gọi cả2 command | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: image-target vs section-element, URL/count ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s06-tc006"></a>
### LPB2-S06-TC006 — Tab Mine/Free/Illustration và search

- Ưu tiên: **P1**; yêu cầu `R06`; fixture **FMEDIA**; môi trường `ENV-UI`; lớp `UI+HTTP`.
- Oracle: O-I, O-M, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-column-images (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FMEDIA theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Asset hash/MIME/dimensions/byte theo TEST-DATA; page/target hợp lệ trong mỗi iteration; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đổi3 tab, tìm anh-thu và zzz-lpb2, quay về Mine | Kết quả theo scope/query; empty rõ; không tự chọn ảnh cũ hoặc mutation | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: tab/query/request scope và selected asset. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s06-tc007"></a>
### LPB2-S06-TC007 — Upload thành công không chèn hai lần

- Ưu tiên: **P0**; yêu cầu `R06`; fixture **FMEDIA**; môi trường `ENV-DB`; lớp `UI+HTTP`.
- Oracle: O-I, O-M, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-column-images (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FMEDIA theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Asset hash/MIME/dimensions/byte theo TEST-DATA; page/target hợp lệ trong mỗi iteration; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Upload PNG hợp lệ rồi bấm dùng1 lần, lặp double-click ở fixture khác | Upload thuộc đúng page/tenant; một action dùng tạo1 ảnh; không duplicate do callback chậm | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: upload receipt, asset owner, inserted IDs. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s06-tc008"></a>
### LPB2-S06-TC008 — Từ chối file không hợp lệ

- Ưu tiên: **P0**; yêu cầu `R06`; fixture **FMEDIA**; môi trường `ENV-DB`; lớp `UI+HTTP`.
- Oracle: O-I, O-M, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-column-images (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FMEDIA theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Asset hash/MIME/dimensions/byte theo TEST-DATA; page/target hợp lệ trong mỗi iteration; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Upload0byte, fake.jpg nội dung text, MIME không hỗ trợ và 10MiB+1 qua Media | Frontend/API từ chối theo contract; thông báo rõ, không asset/spec sai được báo thành công | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: file bytes/MIME, UI errors, stored assets/payload. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s06-tc009"></a>
### LPB2-S06-TC009 — Upload hoặc decode chậm vẫn có thể hủy

- Ưu tiên: **P1**; yêu cầu `R06`; fixture **FMEDIA**; môi trường `ENV-DB`; lớp `UI+HTTP`.
- Oracle: O-I, O-M, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-column-images (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FMEDIA theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Asset hash/MIME/dimensions/byte theo TEST-DATA; page/target hợp lệ trong mỗi iteration; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Delay upload/decode2s, đóng modal rồi chọn Element khác trước response | Response không thay ảnh selection mới; loading/abort kết thúc; tài nguyên thuộc run được ghi để cleanup | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: request lifecycle, target capture, final URL map. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s06-tc010"></a>
### LPB2-S06-TC010 — Ảnh 404 có fallback không phá layout

- Ưu tiên: **P1**; yêu cầu `R06`; fixture **FMEDIA**; môi trường `ENV-UI`; lớp `UI+HTTP`.
- Oracle: O-I, O-M, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-column-images (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FMEDIA theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Asset hash/MIME/dimensions/byte theo TEST-DATA; page/target hợp lệ trong mỗi iteration; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Thay URL bằng ảnh 404 rồi preview/mobile/reload | Không crash hoặc collapse toàn Section; lỗi/fallback rõ và có đường thay ảnh | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: img error, reserved rect, console, replace control. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s06-tc011"></a>
### LPB2-S06-TC011 — Alt link flip và radius ảnh

- Ưu tiên: **P1**; yêu cầu `R06`; fixture **FMEDIA**; môi trường `ENV-UI`; lớp `UI+HTTP`.
- Oracle: O-I, O-M, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-column-images (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FMEDIA theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Asset hash/MIME/dimensions/byte theo TEST-DATA; page/target hợp lệ trong mỗi iteration; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đặt alt=Ảnh kiểm thử, href example.test, flipx rồi radius16px | Ảnh đích giữ các giá trị sau reload; link không kích hoạt khi đang chỉnh trong canvas | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: alt/href/style, click behavior, saved imageStyle. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s06-tc012"></a>
### LPB2-S06-TC012 — Icon và khung Box đúng loại đích

- Ưu tiên: **P0**; yêu cầu `R06`; fixture **FMEDIA**; môi trường `ENV-UI`; lớp `UI+HTTP`.
- Oracle: O-I, O-M, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-column-images (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FMEDIA theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Asset hash/MIME/dimensions/byte theo TEST-DATA; page/target hợp lệ trong mỗi iteration; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Dùng picker Icon/Graphics chèn vào cA1; sửa icon rồi thêm ảnh vào frame có hỗ trợ | Đúng target và1 composition/preset; không biến thành Section root ngoài ý định | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: payload kind, box/icon keys, placement và count. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s06-tc013"></a>
### LPB2-S06-TC013 — Lưới ảnh và item native giữ thứ tự

- Ưu tiên: **P1**; yêu cầu `R06`; fixture **FMEDIA**; môi trường `ENV-UI`; lớp `UI+HTTP`.
- Oracle: O-I, O-M, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-column-images (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FMEDIA theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Asset hash/MIME/dimensions/byte theo TEST-DATA; page/target hợp lệ trong mỗi iteration; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Gallery3 ảnh, thay ảnh ô2 rồi reorder ô3 lên đầu bằng handle hiện có | Chỉ ô2 đổi URL; reorder giữ ID và thứ tự [3,1,2], không swap nội dung nhầm | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: grid/item index→ID map, URLs before/after. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s06-tc014"></a>
### LPB2-S06-TC014 — Metadata và tên ảnh dài không phá thẻ

- Ưu tiên: **P1**; yêu cầu `R06`; fixture **FMEDIA**; môi trường `ENV-UI`; lớp `UI+HTTP`.
- Oracle: O-I, O-M, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-column-images (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FMEDIA theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Asset hash/MIME/dimensions/byte theo TEST-DATA; page/target hợp lệ trong mỗi iteration; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Tên ảnh UUID 64 ký tự và tên tiếng Việt dài, xem Media card và Gallery cũ | Nhãn có thể đọc/rút gọn hợp lý, không ép ảnh nhỏ thành cột chữ hoặc tràn control | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: card rect, label overflow, image ratio. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s06-tc015"></a>
### LPB2-S06-TC015 — Upload/nền dùng đúng hạn mức và ownership

- Ưu tiên: **P0**; yêu cầu `R06`; fixture **FMEDIA**; môi trường `ENV-DB`; lớp `UI+HTTP`.
- Oracle: O-I, O-M, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-column-images (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FMEDIA theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Asset hash/MIME/dimensions/byte theo TEST-DATA; page/target hợp lệ trong mỗi iteration; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Thử VMEDIA-LIMIT ở Media, API image và Section background theo policy tương ứng | Áp limit của đúng endpoint/plan; lỗi không ghi dữ liệu; asset luôn ở tenant/page được phép | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: policy version, HTTP/body, asset path/count và spec. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |


<a id="s07"></a>
## S07 — Catalog 17 loại block hiện có

Nguồn: E15, E16 trong [SOURCE-REVIEW](SOURCE-REVIEW.md) + [SOURCE-INDEX](SOURCE-INDEX.json).

<a id="lpb2-s07-tc001"></a>
### LPB2-S07-TC001 — Block Header: insert/edit/save/render

- Ưu tiên: **P0**; yêu cầu `R07`; fixture **FCATALOG**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-M, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FCATALOG theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Một specimen từ type/preset/variant manifest hiện hành, ID alias đã remap và validation hợp lệ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từng variant Header trong manifest, fixture mới: Đặt brand=LPB2 QA, logo test, hai menu link tới sA/fA; mở menu Mobile, thêm Row con, kiểm fixed header chuẩn và minHeight695; save/reload và preview/public test | Brand/menu/anchor đúng; header chuẩn fixed theo contract, header mở rộng có Row/height695 không che trang; menu Mobile đóng/mở dùng được | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: type/variant manifest, field/ID snapshot, editor/preview/public DOM và action ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s07-tc002"></a>
### LPB2-S07-TC002 — Block Hero: insert/edit/save/render

- Ưu tiên: **P1**; yêu cầu `R07`; fixture **FCATALOG**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-M, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FCATALOG theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Một specimen từ type/preset/variant manifest hiện hành, ID alias đã remap và validation hợp lệ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từng variant Hero trong manifest, fixture mới: Đổi headline=T1, subheadline=T2, CTA tới fA, ảnh landscape; chỉnh ảnh/copy qua tree; save/reload và preview/public test | Text/CTA/ảnh đúng owner; ảnh+copy không co lệch trái; chỉnh field không kéo cả Hero; save/reload/preview đồng nhất | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: type/variant manifest, field/ID snapshot, editor/preview/public DOM và action ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s07-tc003"></a>
### LPB2-S07-TC003 — Block Benefits: insert/edit/save/render

- Ưu tiên: **P1**; yêu cầu `R07`; fixture **FCATALOG**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-M, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FCATALOG theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Một specimen từ type/preset/variant manifest hiện hành, ID alias đã remap và validation hợp lệ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từng variant Benefits trong manifest, fixture mới: Tạo3 item A/B/C, sửa mô tả B, đổi icon rồi reorder C lên đầu; save/reload và preview/public test | Item order C/A/B và ID giữ nguyên; text/icon đúng item; count3, responsive không tràn | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: type/variant manifest, field/ID snapshot, editor/preview/public DOM và action ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s07-tc004"></a>
### LPB2-S07-TC004 — Block Features: insert/edit/save/render

- Ưu tiên: **P1**; yêu cầu `R07`; fixture **FCATALOG**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-M, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FCATALOG theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Một specimen từ type/preset/variant manifest hiện hành, ID alias đã remap và validation hợp lệ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từng variant Features trong manifest, fixture mới: Tạo3 card, sửa headline card2, thêm ảnh rồi resize nội dung/card bằng control hiện có; save/reload và preview/public test | Chỉ card2 đổi; ảnh và text không lấn cột; nội dung còn sau reload; native item tree trỏ đúng | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: type/variant manifest, field/ID snapshot, editor/preview/public DOM và action ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s07-tc005"></a>
### LPB2-S07-TC005 — Block Product: insert/edit/save/render

- Ưu tiên: **P1**; yêu cầu `R07`; fixture **FCATALOG**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-M, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FCATALOG theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Một specimen từ type/preset/variant manifest hiện hành, ID alias đã remap và validation hợp lệ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từng variant Product trong manifest, fixture mới: Đặt tên Sản phẩm QA, mô tả T2, ảnh portrait và link test qua các field đang có; save/reload và preview/public test | Card giữ đủ text/ảnh/link và tỷ lệ theo style; không tự tạo field/giá chưa nhập; chỉnh native không sai owner | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: type/variant manifest, field/ID snapshot, editor/preview/public DOM và action ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s07-tc006"></a>
### LPB2-S07-TC006 — Block Pricing: insert/edit/save/render

- Ưu tiên: **P1**; yêu cầu `R07`; fixture **FCATALOG**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-M, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FCATALOG theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Một specimen từ type/preset/variant manifest hiện hành, ID alias đã remap và validation hợp lệ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từng variant Pricing trong manifest, fixture mới: Plan tên Gói QA, price=1.234.000đ, period=tháng,3 feature, CTA tới fA; duplicate plan; save/reload và preview/public test | Format và text do người dùng nhập được giữ; CTA đúng target; plan duplicate có ID mới và nội dung đủ | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: type/variant manifest, field/ID snapshot, editor/preview/public DOM và action ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s07-tc007"></a>
### LPB2-S07-TC007 — Block Testimonials: insert/edit/save/render

- Ưu tiên: **P1**; yêu cầu `R07`; fixture **FCATALOG**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-M, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FCATALOG theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Một specimen từ type/preset/variant manifest hiện hành, ID alias đã remap và validation hợp lệ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từng variant Testimonials trong manifest, fixture mới: Quote=Phản hồi kiểm thử, author=Người thử QA, role=Nhóm QA; thêm2 quote và ảnh fixture; save/reload và preview/public test | Đúng quote/author/avatar, không tự thay bằng số liệu/chứng thực khác;3 item render đúng trên mobile | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: type/variant manifest, field/ID snapshot, editor/preview/public DOM và action ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s07-tc008"></a>
### LPB2-S07-TC008 — Block Gallery: insert/edit/save/render

- Ưu tiên: **P1**; yêu cầu `R07`; fixture **FCATALOG**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-M, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FCATALOG theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Một specimen từ type/preset/variant manifest hiện hành, ID alias đã remap và validation hợp lệ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từng variant Gallery trong manifest, fixture mới: Tạo3 ảnh landscape/square/portrait có alt; sửa ảnh2 rồi reorder ảnh3; save/reload và preview/public test | Ảnh/ID/thứ tự đúng; không tên UUID ép cột quá hẹp; Gallery cũ và image composition giữ style riêng | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: type/variant manifest, field/ID snapshot, editor/preview/public DOM và action ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s07-tc009"></a>
### LPB2-S07-TC009 — Block Video: insert/edit/save/render

- Ưu tiên: **P1**; yêu cầu `R07`; fixture **FCATALOG**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-M, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FCATALOG theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Một specimen từ type/preset/variant manifest hiện hành, ID alias đã remap và validation hợp lệ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từng variant Video trong manifest, fixture mới: Dùng URL embed video hợp lệ qua stub, rồi URL rỗng/sai ở fixture khác; resize khung; save/reload và preview/public test | Video responsive và có fallback hợp lệ; iframe/video không chạy trong editor ngoài contract; không autoplay audio ngoài ý định; sai URL không crash | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: type/variant manifest, field/ID snapshot, editor/preview/public DOM và action ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s07-tc010"></a>
### LPB2-S07-TC010 — Block Process: insert/edit/save/render

- Ưu tiên: **P1**; yêu cầu `R07`; fixture **FCATALOG**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-M, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FCATALOG theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Một specimen từ type/preset/variant manifest hiện hành, ID alias đã remap và validation hợp lệ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từng variant Process trong manifest, fixture mới: Tạo3 bước Một/Hai/Ba; reorder Ba lên đầu, đổi mô tả bước Hai; save/reload và preview/public test | Đúng3 bước, đánh số/thứ tự cập nhật nhất quán, ID/nội dung không hoán đổi; save/reload đúng | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: type/variant manifest, field/ID snapshot, editor/preview/public DOM và action ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s07-tc011"></a>
### LPB2-S07-TC011 — Block Speaker: insert/edit/save/render

- Ưu tiên: **P1**; yêu cầu `R07`; fixture **FCATALOG**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-M, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FCATALOG theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Một specimen từ type/preset/variant manifest hiện hành, ID alias đã remap và validation hợp lệ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từng variant Speaker trong manifest, fixture mới: Nhập tên Người thử LPB2, role Nhóm QA, bio Thông tin kiểm thử; iteration khác giữ placeholder mặc định; save/reload và preview/public test | Nội dung QA hợp lệ hiện đúng; placeholder có thể thấy trong editor/preview theo contract nhưng bị lọc trên public, không lộ tên mẫu giả | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: type/variant manifest, field/ID snapshot, editor/preview/public DOM và action ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s07-tc012"></a>
### LPB2-S07-TC012 — Block Guarantee: insert/edit/save/render

- Ưu tiên: **P1**; yêu cầu `R07`; fixture **FCATALOG**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-M, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FCATALOG theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Một specimen từ type/preset/variant manifest hiện hành, ID alias đã remap và validation hợp lệ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từng variant Guarantee trong manifest, fixture mới: Sửa headline=Cam kết QA, body=T2, CTA label=Liên hệ QA và anchor fA; save/reload và preview/public test | Giữ đầy đủ headline/body/CTA sau edit/save/render; không xóa hoặc nhân bản block do sửa inline | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: type/variant manifest, field/ID snapshot, editor/preview/public DOM và action ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s07-tc013"></a>
### LPB2-S07-TC013 — Block FAQ: insert/edit/save/render

- Ưu tiên: **P1**; yêu cầu `R07`; fixture **FCATALOG**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-M, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FCATALOG theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Một specimen từ type/preset/variant manifest hiện hành, ID alias đã remap và validation hợp lệ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từng variant FAQ trong manifest, fixture mới: Tạo3 question/answer, sửa câu2, mở/đóng bằng click rồi bàn phím; save/reload và preview/public test | Đúng nội dung/thứ tự3 mục; disclosure hoạt động trong preview/public; editor chọn/sửa không kích hoạt kéo nhầm | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: type/variant manifest, field/ID snapshot, editor/preview/public DOM và action ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s07-tc014"></a>
### LPB2-S07-TC014 — Block LeadForm: insert/edit/save/render

- Ưu tiên: **P0**; yêu cầu `R07`; fixture **FCATALOG**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-M, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FCATALOG theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Một specimen từ type/preset/variant manifest hiện hành, ID alias đã remap và validation hợp lệ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từng variant LeadForm trong manifest, fixture mới: Dùng FFORM, sửa label submit=Gửi QA; thêm các fieldType hiện có và đổi theme; save/reload và preview/public test | Schema/field IDs/name/required/options/theme giữ sau save; editor không tạo lead thật; submit kiểm riêng S15 | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: type/variant manifest, field/ID snapshot, editor/preview/public DOM và action ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s07-tc015"></a>
### LPB2-S07-TC015 — Block CTA: insert/edit/save/render

- Ưu tiên: **P0**; yêu cầu `R07`; fixture **FCATALOG**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-M, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FCATALOG theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Một specimen từ type/preset/variant manifest hiện hành, ID alias đã remap và validation hợp lệ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từng variant CTA trong manifest, fixture mới: Đổi label=Nhận tư vấn, url=#lead-form; thử CTA độc lập và Button chèn trong Column; save/reload và preview/public test | Text/link đúng; CTA độc lập compact theo style, Section chứa child giữ fullwidth; edit click không điều hướng khỏi Builder | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: type/variant manifest, field/ID snapshot, editor/preview/public DOM và action ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s07-tc016"></a>
### LPB2-S07-TC016 — Block Footer: insert/edit/save/render

- Ưu tiên: **P1**; yêu cầu `R07`; fixture **FCATALOG**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-M, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FCATALOG theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Một specimen từ type/preset/variant manifest hiện hành, ID alias đã remap và validation hợp lệ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từng variant Footer trong manifest, fixture mới: Đặt brand=LPB2 QA, body=T2, contact/link test; xem cuối trang dài trên Mobile; save/reload và preview/public test | Footer đủ text/link, không bị reserveHeight hoặc fixed CTA che; không editor chrome trong public | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: type/variant manifest, field/ID snapshot, editor/preview/public DOM và action ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s07-tc017"></a>
### LPB2-S07-TC017 — Block Countdown: insert/edit/save/render

- Ưu tiên: **P1**; yêu cầu `R07`; fixture **FCATALOG**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-M, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FCATALOG theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Một specimen từ type/preset/variant manifest hiện hành, ID alias đã remap và validation hợp lệ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từng variant Countdown trong manifest, fixture mới: Freeze clock2030, endsAt+10s rồi hết hạn; thử4 expireBehavior và các style hiện có; save/reload và preview/public test | Đếm đúng mốc/timezone; zero/hide/message/cta đúng cấu hình, không negative/NaN; URL hết hạn trỏ stub đúng | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: type/variant manifest, field/ID snapshot, editor/preview/public DOM và action ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-M, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |


<a id="s08"></a>
## S08 — Thiết kế Section/Row/Column và hiệu ứng

Nguồn: E06, E17, E18, E45, E46 trong [SOURCE-REVIEW](SOURCE-REVIEW.md) + [SOURCE-INDEX](SOURCE-INDEX.json).

<a id="lpb2-s08-tc001"></a>
### LPB2-S08-TC001 — Chiều cao Section tăng giảm ổn định

- Ưu tiên: **P1**; yêu cầu `R08`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-R, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-section-height (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Kéo đáy sA tăng 600→800px rồi giảm 500 px; kiểm sau idle và reload | Chiều cao theo thao tác trong giới hạn nội dung hợp lệ; không snap về800 hoặc kéo giãn nội dung khác | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: Section rect/minHeight, observer mutations, saved style. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-R, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s08-tc002"></a>
### LPB2-S08-TC002 — Section fit theo nội dung nhiều cấp

- Ưu tiên: **P1**; yêu cầu `R08`; fixture **FNEST**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-R, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-section-height (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FNEST theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/1 Section/3 Row nhiều cấp, parent/reference đúng TEST-DATA; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Thêm Text dài vào cột cháu rồi dùng Fit theo nội dung hiện có | Section bao trọn nội dung, không giữ khoảng trống khổng lồ hoặc cắt Row con; không đổi font/span | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: paint bounds, Section rect/reserve, style diff. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-R, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s08-tc003"></a>
### LPB2-S08-TC003 — Padding Section bốn phía

- Ưu tiên: **P1**; yêu cầu `R08`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-R, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-section-height (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đặt top/right/bottom/left=0/8/24/48 rồi reset từng control đang có | Đúng các phía và đơn vị;0 không thành default; child không tràn khung | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: computed padding, stored style and child rect. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-R, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s08-tc004"></a>
### LPB2-S08-TC004 — Nền màu gradient ảnh video Section

- Ưu tiên: **P1**; yêu cầu `R08`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-R, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-section-height (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từng kiểu nền hiện có; dùng color#123456, gradient2stop, image fixture và video stub | Chỉ lớp nền thay đổi; nội dung đủ tương phản và vẫn chọn/sửa; source media đúng | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: background layer styles, media URL, text opacity. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-R, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s08-tc005"></a>
### LPB2-S08-TC005 — Opacity nền không làm mờ chữ

- Ưu tiên: **P1**; yêu cầu `R08`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-R, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-section-height (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đặt opacity nền30% rồi0% với text tA | Nền đổi opacity tương ứng; chữ/CTA opacity giữ nguyên;0 được giữ qua save | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: computed opacity nền vs content và payload. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-R, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s08-tc006"></a>
### LPB2-S08-TC006 — Nền full/frame và position repeat

- Ưu tiên: **P1**; yêu cầu `R08`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-R, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-section-height (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Chọn khung chuẩn/tràn viền, center/top-right và repeat theo control | Ảnh nền bám đúng vùng, child flow không bị đổi width/parent; lựa chọn giữ sau reload | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: background bounds/position/repeat, child safe frame. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-R, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s08-tc007"></a>
### LPB2-S08-TC007 — Border radius shadow Section

- Ưu tiên: **P1**; yêu cầu `R08`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-R, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-section-height (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đặt border2px dashed#123456, radius 4 góc 0/8/16/24 và shadow hiện có | Viền/góc/bóng đúng Section, toggle off không xóa nội dung hoặc style khác | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: computed border/radius/shadow và style keys. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-R, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s08-tc008"></a>
### LPB2-S08-TC008 — Row gap0/24 và style cột hiện có

- Ưu tiên: **P1**; yêu cầu `R08`; fixture **FGRID**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-R, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-section-height (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FGRID theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 1 Section/6 Row, W1200,gap24; các Column rỗng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đổi gapX0/24, gapY0/16; normal/divided/dashed/shadow | Hình học theo O-G; style cột theo Row hiện có, không áp nhầm Section khác | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: gap, widths, classes/computed border/shadow. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-R, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s08-tc009"></a>
### LPB2-S08-TC009 — Row width container/full/custom

- Ưu tiên: **P1**; yêu cầu `R08`; fixture **FGRID**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-R, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-section-height (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FGRID theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 1 Section/6 Row, W1200,gap24; các Column rỗng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đổi widthMode container→full→custom maxWidth900px | Container trong safe frame; full theo lựa chọn; custom900 đúng khi cha đủ rộng; không double-gutter | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: inner/outer rect, maxWidth và mode. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-R, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s08-tc010"></a>
### LPB2-S08-TC010 — Column padding và căn chỉnh riêng

- Ưu tiên: **P1**; yêu cầu `R08`; fixture **FNEST**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-R, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-section-height (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FNEST theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/1 Section/3 Row nhiều cấp, parent/reference đúng TEST-DATA; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Chọn cN1L, padding0/8/24/48, align center và vAlign end | Chỉ Column đích đổi; Row con tính trên content width mới; anh em và text khác giữ nguyên | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: column config, computed alignment/padding, nested widths. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-R, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s08-tc011"></a>
### LPB2-S08-TC011 — Column nền và bo góc hiện có

- Ưu tiên: **P1**; yêu cầu `R08`; fixture **FNEST**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-R, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-section-height (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FNEST theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/1 Section/3 Row nhiều cấp, parent/reference đúng TEST-DATA; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đặt cN1L bg=color#123456 rồi gradient và radius16 | Nền/góc đúng Column, không giả lập bằng block riêng hoặc ghi lên Row cha | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: Column config and computed style owner. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-R, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s08-tc012"></a>
### LPB2-S08-TC012 — Ẩn theo thiết bị ở Section Row Column Element

- Ưu tiên: **P1**; yêu cầu `R08`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-R, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-section-height (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Mỗi cấp riêng ẩn Desktop/Tablet/Mobile theo control đang có | Chỉ viewport chọn bị ẩn; node trong tree phản ánh trạng thái thật, editor vẫn có đường tìm/sửa | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: visibility flags, DOM presence/display by viewport. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-R, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s08-tc013"></a>
### LPB2-S08-TC013 — Custom class ID giữ anchor

- Ưu tiên: **P1**; yêu cầu `R08`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-R, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-section-height (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đặt Section id=qa-section-a và class=qa-highlight, CTA tới #qa-section-a | Giữ giá trị hợp lệ sau save; anchor đến đúng Section; không đổi block.id hoặc form reference | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: DOM id/class, persisted block IDs and navigation. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-R, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s08-tc014"></a>
### LPB2-S08-TC014 — Motion11 preset và reduced motion

- Ưu tiên: **P1**; yêu cầu `R08`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-R, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-section-height (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Lặp VMOTION11, duration150/1200 delay0/400; bật reduced-motion ở iteration riêng | Hiệu ứng đúng target, không che nội dung vĩnh viễn; chế độ giảm chuyển động theo runtime contract; giá trị sanitize không vượt giới hạn | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: animation/visibility computed, motion payload, timing trace. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-R, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s08-tc015"></a>
### LPB2-S08-TC015 — Global theme không xóa override riêng

- Ưu tiên: **P1**; yêu cầu `R08`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-R, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-section-height (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đổi themeTokens font/màu/radius rồi giữ tA có override#123456 | Phần kế thừa cập nhật; tA giữ override rõ ràng; page/SEO/form IDs không đổi | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: theme tokens, per-element styles and rendered values. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-R, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |


<a id="lpb2-s08-tc016"></a>
### LPB2-S08-TC016 — Opacity Element độc lập opacity nền

- Ưu tiên: **P1**; yêu cầu `R08`; fixture **FTEXT**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-R, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-section-height (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FTEXT theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FBASE với T1..T5 và style/size/field baseline cụ thể; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đặt opacity toàn Element tA=50% rồi100%; riêng opacity nền Section30% | Opacity Element đúng tA và khôi phục100%; opacity nền chỉ ảnh hưởng lớp nền; tB không đổi, DOM live không stale sau reload | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: computed opacity các lớp, persisted style và reset. Đối chiếu S0 và checkpoint; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-R, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s08-tc017"></a>
### LPB2-S08-TC017 — Custom CSS class đúng target và debounce

- Ưu tiên: **P0**; yêu cầu `R08`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-I, O-R, O-H; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-section-height (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đặt class qa-highlight và CSS border:2px solid #123456 cho tA; trong450ms chuyển tB và nhập CSS khác, blur, Save rồi reload | CSS/class gắn đúng target đã chỉnh; debounce/blur không ghi nhầm tA/tB; scope không ảnh hưởng shell/Section khác, không eval JS | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: selectionKey, delayed commit, scoped CSS và computed borders. Đối chiếu S0 và checkpoint; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-R, O-H; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |


<a id="s09"></a>
## S09 — Responsive, khung an toàn và parity

Nguồn: E07, E16, E19 trong [SOURCE-REVIEW](SOURCE-REVIEW.md) + [SOURCE-INDEX](SOURCE-INDEX.json).

<a id="lpb2-s09-tc001"></a>
### LPB2-S09-TC001 — Device switch không tự sửa nháp

- Ưu tiên: **P1**; yêu cầu `R09`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-R, O-G, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-safe-frame, landing-page-section-width, landing-page-preview-fixed-header (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Desktop→Tablet→Mobile→Desktop10 vòng không edit | Nội dung/style/revision S0 giữ nguyên; không autosave chỉ vì switch | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: device state, content key, POST count. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-R, O-G, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s09-tc002"></a>
### LPB2-S09-TC002 — Biên breakpoint layout

- Ưu tiên: **P1**; yêu cầu `R09`; fixture **FGRID**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-R, O-G, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-safe-frame, landing-page-section-width, landing-page-preview-fixed-header (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FGRID theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 1 Section/6 Row, W1200,gap24; các Column rỗng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đo cùng spec tại effective767/768/1023/1024px | Chuyển layout đúng biên 767 và 1023 theo O-R, không lấy ngưỡng shell1280 làm layout | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: effective container width, computed spans và rect. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-R, O-G, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s09-tc003"></a>
### LPB2-S09-TC003 — Mobile cột con mặc định xếp dọc

- Ưu tiên: **P1**; yêu cầu `R09`; fixture **FNEST**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-R, O-G, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-safe-frame, landing-page-section-width, landing-page-preview-fixed-header (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FNEST theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/1 Section/3 Row nhiều cấp, parent/reference đúng TEST-DATA; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | FNEST không override Mobile, chọn Mobile390px | Các Row root/con/cháu theo default mobile12/12, không tràn; cấu trúc/ID giữ nguyên | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: viewport spans, nested rect, horizontal overflow. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-R, O-G, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s09-tc004"></a>
### LPB2-S09-TC004 — Override span độc lập ba thiết bị

- Ưu tiên: **P1**; yêu cầu `R09`; fixture **FGRID**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-R, O-G, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-safe-frame, landing-page-section-width, landing-page-preview-fixed-header (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FGRID theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 1 Section/6 Row, W1200,gap24; các Column rỗng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Cột thử đặt Desktop6, Tablet4, Mobile12 rồi đổi thiết bị | Từng mode hiện đúng span; edit Mobile không ghi đè Desktop/Tablet | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: spanDesktop/Tablet/Mobile và measured rect. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-R, O-G, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s09-tc005"></a>
### LPB2-S09-TC005 — Reset span xóa override

- Ưu tiên: **P1**; yêu cầu `R09`; fixture **FGRID**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-R, O-G, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-safe-frame, landing-page-section-width, landing-page-preview-fixed-header (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FGRID theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 1 Section/6 Row, W1200,gap24; các Column rỗng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đặt Mobile6 rồi bấm reset về kế thừa/default hiện có | Xóa spanMobile, không sao chép Desktop vào mọi bucket; render theo default mobile contract | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: column config keys and computed span. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-R, O-G, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s09-tc006"></a>
### LPB2-S09-TC006 — Cascade style giữ0 false transparent

- Ưu tiên: **P0**; yêu cầu `R09`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-R, O-G, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-safe-frame, landing-page-section-width, landing-page-preview-fixed-header (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Base padding top24 left16;Tablet top8;Mobile bottom0; nền transparent/hiddenfalse theo control | Mobile top8, left16, bottom0;0/false/transparent không bị fallback sang base sai | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: resolved style buckets and computed values. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-R, O-G, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s09-tc007"></a>
### LPB2-S09-TC007 — Reset padding từng viewport

- Ưu tiên: **P1**; yêu cầu `R09`; fixture **FNEST**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-R, O-G, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-safe-frame, landing-page-section-width, landing-page-preview-fixed-header (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FNEST theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/1 Section/3 Row nhiều cấp, parent/reference đúng TEST-DATA; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đặt Column padding riêng Desktop/Tablet/Mobile rồi reset Mobile | Chỉ override Mobile mất; các bucket khác còn; computed Mobile kế thừa đúng | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: padding keys và CSS4 phía. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-R, O-G, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s09-tc008"></a>
### LPB2-S09-TC008 — Thứ tự cột riêng Mobile

- Ưu tiên: **P1**; yêu cầu `R09`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-R, O-G, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-safe-frame, landing-page-section-width, landing-page-preview-fixed-header (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đặt cA2 lên trước trên Mobile bằng control hiện có; quay Desktop | Mobile thứ tự thị giác B, A;Desktop A, B; ID/field/focus không mất; ghi nhận thứ tự DOM và focus để đánh giá UX | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: order fields, visual/DOM/tab order. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-R, O-G, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s09-tc009"></a>
### LPB2-S09-TC009 — Ẩn một cấp không xóa nội dung

- Ưu tiên: **P1**; yêu cầu `R09`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-R, O-G, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-safe-frame, landing-page-section-width, landing-page-preview-fixed-header (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Ẩn cA2 chỉ Mobile, lưu rồi mở Desktop | Mobile không render phần bị ẩn theo contract;Desktop còn tB; metadata không bị xóa | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: hidden flags, DOM visibility, saved blocks. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-R, O-G, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s09-tc010"></a>
### LPB2-S09-TC010 — Canvas Preview Public cùng viewport

- Ưu tiên: **P1**; yêu cầu `R09`; fixture **FBASE**; môi trường `ENV-DB`; lớp `UI+RENDER`.
- Oracle: O-R, O-G, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-safe-frame, landing-page-section-width, landing-page-preview-fixed-header (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Dùng ENV-DB publish fixture, so Desktop1200/Tablet768/Mobile390 giữa3 chế độ | Nội dung/style/geometry tương đương trong sai số; chỉ editor chrome bị bỏ khỏi preview/public | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: three render snapshots, rect/style diffs. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-R, O-G, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s09-tc011"></a>
### LPB2-S09-TC011 — Khung chuẩn 1200 px không double gutter

- Ưu tiên: **P1**; yêu cầu `R09`; fixture **FNEST**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-R, O-G, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-safe-frame, landing-page-section-width, landing-page-preview-fixed-header (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FNEST theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/1 Section/3 Row nhiều cấp, parent/reference đúng TEST-DATA; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đo root và Row con2 cấp tại Desktop; thêm ảnh/Form vào cột cháu | Mọi Row trong safe content frame; padding không cộng hai lần; ảnh/Form không vượt cột | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: safe frame edges, row/child bounds, computed padding. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-R, O-G, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s09-tc012"></a>
### LPB2-S09-TC012 — Header Section chứa child giữ full width

- Ưu tiên: **P1**; yêu cầu `R09`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-R, O-G, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-safe-frame, landing-page-section-width, landing-page-preview-fixed-header (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Header chứa Form/Gallery trong Row và Benefits chứa Button con | Section chiếm 100%canvas theo mode; không bị button-shell w-fit làm co trái | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: section width/canvas width, class/style ownership. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-R, O-G, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s09-tc013"></a>
### LPB2-S09-TC013 — Chống hồi quy CTA độc lập compact

- Ưu tiên: **P1**; yêu cầu `R09`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-R, O-G, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-safe-frame, landing-page-section-width, landing-page-preview-fixed-header (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | CTA Button độc lập cấp trang theo composition hiện có, rồi Section có child | Button compact đúng thiết kế; thay đổi fullwidth Section không ép Button chiếm toàn canvas | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: composition, rendered widths and selector matching. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-R, O-G, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s09-tc014"></a>
### LPB2-S09-TC014 — Header chuẩn và Header mở rộng khi scroll

- Ưu tiên: **P1**; yêu cầu `R09`; fixture **FLEGACY**; môi trường `ENV-UI`; lớp `UI+RENDER`.
- Oracle: O-R, O-G, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-safe-frame, landing-page-section-width, landing-page-preview-fixed-header (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FLEGACY theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Spec/ảnh baseline riêng từng family và định dạng legacy trong manifest; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từng rendererfamily, header chuẩn và header minHeight695 có child, scroll Desktop/Mobile | Header chuẩn theo fixed contract; header mở rộng không che phần còn lại; menuMobile dùng được | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: position/top/height, overlap, menu and viewport. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-R, O-G, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |


<a id="s10"></a>
## S10 — Nhóm, clipboard, lớp, ẩn và khóa

Nguồn: E20, E21, E22, E45 trong [SOURCE-REVIEW](SOURCE-REVIEW.md) + [SOURCE-INDEX](SOURCE-INDEX.json).

<a id="lpb2-s10-tc001"></a>
### LPB2-S10-TC001 — Multi-select trong cùng box

- Ưu tiên: **P1**; yêu cầu `R10`; fixture **FFREE**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-I, O-H, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FFREE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 8 block, flow và3 free Element có rect/owner đã đóng băng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Shift-click hai text free cùng owner rồi click thường một text | Multi-select đúng2, primary đúng; click thường trở1; không chọn ancestor dư | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: selection IDs/primary, DOM highlight and spec. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-H, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s10-tc002"></a>
### LPB2-S10-TC002 — Group và ungroup giữ content IDs

- Ưu tiên: **P0**; yêu cầu `R10`; fixture **FFREE**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-I, O-H, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FFREE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 8 block, flow và3 free Element có rect/owner đã đóng băng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Chọn2 text cùng box→Group→Ungroup | Group metadata đúng members/owner; ungroup chỉ bỏ nhóm; text/style/layout/ID giữ | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: group metadata, member IDs and rendered positions. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-H, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s10-tc003"></a>
### LPB2-S10-TC003 — Không group khác owner không hợp lệ

- Ưu tiên: **P0**; yêu cầu `R10`; fixture **FFREE**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-I, O-H, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FFREE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 8 block, flow và3 free Element có rect/owner đã đóng băng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Chọn Element ở 2 Section/2box không tương thích rồi mở menu Group | Tùy chọn bị chặn hoặc thông báo; không tạo group có owner sai | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: menu enabled state, group metadata, spec diff. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-H, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s10-tc004"></a>
### LPB2-S10-TC004 — Kéo group giữ khoảng cách tương đối

- Ưu tiên: **P0**; yêu cầu `R10`; fixture **FFREE**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-I, O-H, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FFREE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 8 block, flow và3 free Element có rect/owner đã đóng băng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Group2 text rồi drag dx120, dy60 | Cả2 dịch đúng vector theo scale; khoảng cách tương đối giữ; một Undo khôi phục cả2 | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: member rect delta, freeLayout and history. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-H, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s10-tc005"></a>
### LPB2-S10-TC005 — Group không vượt khóa Row Column tổ tiên

- Ưu tiên: **P0**; yêu cầu `R10`; fixture **FLOCK**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-I, O-H, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FLOCK theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FNEST với đúng một cấp lock được ghi trong input từng iteration; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Tạo selection có tDeep trong nhánh cN1R locked, thử Group/Move/Align/Delete/Paste style | Mọi mutation tác động tDeep bị chặn; không chỉ guard block.locked; phần không khóa không bị sửa ngoài hợp đồng | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: ancestor path, action guards, group/member diff. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-H, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s10-tc006"></a>
### LPB2-S10-TC006 — Copy paste selection remap đầy đủ

- Ưu tiên: **P0**; yêu cầu `R10`; fixture **FFREE**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-I, O-H, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FFREE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 8 block, flow và3 free Element có rect/owner đã đóng băng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Copy2 Element hỗ trợ qua menu rồi Paste cùng box | Có 2 bản mới ID khác, style/nội dung đúng, reference hợp lệ; bản gốc còn | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: ID remap, clipboard compatibility, count delta. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-H, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s10-tc007"></a>
### LPB2-S10-TC007 — Clipboard không tương thích không chèn sai

- Ưu tiên: **P0**; yêu cầu `R10`; fixture **FFREE**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-I, O-H, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FFREE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 8 block, flow và3 free Element có rect/owner đã đóng băng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Copy bundle tại boxA rồi Paste vào context/owner khác không hỗ trợ | Chặn rõ hoặc dùng luồng hợp lệ đãcó; không dính owner A hay orphan | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: canPaste, target owner, payload refs. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-H, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s10-tc008"></a>
### LPB2-S10-TC008 — Duplicate Section gồm child

- Ưu tiên: **P0**; yêu cầu `R10`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-I, O-H, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Nhân bản sA chứa Row/cột/tA/bA/tB | Đủ subtree tương ứng, IDmới cho mỗi node; anchor/Form nội bộ remap, link ngoài giữ | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: subtree graph, old/new ID sets and links. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-H, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s10-tc009"></a>
### LPB2-S10-TC009 — Copy dán thiết kế không đổi nội dung

- Ưu tiên: **P0**; yêu cầu `R10`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-I, O-H, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Copy style tA rồi Paste style tB bằng menu hiện có | Chỉ thuộc tính thiết kế tương thích đổi; text/ID/placement/link/Form không bị copy nhầm | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: style diff vs content/reference diff. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-H, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s10-tc010"></a>
### LPB2-S10-TC010 — Bring forward/back theo context

- Ưu tiên: **P1**; yêu cầu `R10`; fixture **FFREE**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-I, O-H, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FFREE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 8 block, flow và3 free Element có rect/owner đã đóng băng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Hai freeElement chồng nhau, lần lượt lên/xuống lớp bằng menu | Đúng thứ tự vẽ và hit target; không reorder rootSection hoặc phá flow | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: z-index/layer rank, hit test, root order. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-H, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s10-tc011"></a>
### LPB2-S10-TC011 — Khóa selection và mở khóa

- Ưu tiên: **P0**; yêu cầu `R10`; fixture **FFREE**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-I, O-H, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FFREE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 8 block, flow và3 free Element có rect/owner đã đóng băng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Lock nhóm/Element hỗ trợ rồi thử drag/resize/delete/inline; Unlock qua menu | Lock chặn mọi mutation nêu trên; unlock khôi phục khả năng sửa; không mất selection/content | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: lock flags, guards and post-unlock valid action. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-H, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s10-tc012"></a>
### LPB2-S10-TC012 — Ẩn Element cuối giữ container

- Ưu tiên: **P1**; yêu cầu `R10`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-I, O-H, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Ẩn tB rồi hiện lại qua cây/Inspector hiện có | ColumncA2 tồn tại; public ẩn đúng phần tử; hiện lại giữ text/ID | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: hidden metadata, columns, DOM visibility. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-H, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s10-tc013"></a>
### LPB2-S10-TC013 — Delete nested không xóa Section

- Ưu tiên: **P0**; yêu cầu `R10`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-I, O-H, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Chọn kicker/icon/text native rồi Delete; iteration riêng xóa Section | Nested chỉ hide/delete phần chọn theo contract; Sectiondelete mới xóa cả nhánh | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: selected target normalization, remaining IDs and hidden map. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-H, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s10-tc014"></a>
### LPB2-S10-TC014 — Selection cũ không xóa nhầm cha

- Ưu tiên: **P0**; yêu cầu `R10`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-I, O-H, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Chọn tA, xóa nó bằng menu rồi nh ấn Delete một lần nữa | Không escalatesang sA do ref cũ; dữ liệu còn lại giữ nguyên | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: live selection ref, deleted IDs and remaining children. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-H, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s10-tc015"></a>
### LPB2-S10-TC015 — Context menu ở mép màn hình

- Ưu tiên: **P1**; yêu cầu `R10`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-I, O-H, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Mở right-clickmenu tại 4 góc canvas trên 1366×768 và 390 px | Menu nằm trong viewport/scroll được, có focus/đóng được; không che toàn bộ đường quay lại | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: menu rect, focus, escape and click-away. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-H, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s10-tc016"></a>
### LPB2-S10-TC016 — Copy nội bộ khác copy text khi đang edit

- Ưu tiên: **P1**; yêu cầu `R10`; fixture **FFREE**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-I, O-H, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FFREE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 8 block, flow và3 free Element có rect/owner đã đóng băng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Bôi đen từ trong text rồi copy/paste bằng thao tác text; sau đó dùng menuCopyElement | Copytext chỉ đổi text theo caret; menuCopyElement tạo bundle khi được chọn; hai luồng không tranh nhau | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: clipboard route, content vs block counts. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-H, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |


<a id="lpb2-s10-tc017"></a>
### LPB2-S10-TC017 — Xoay bằng handle và nhập số nhất quán

- Ưu tiên: **P1**; yêu cầu `R10`; fixture **FFREE**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-I, O-H, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FFREE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 8 block, flow và3 free Element có rect/owner đã đóng băng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Text free280×90px scale100%: kéo rotate handle tới30 độ, nhập0 độ trong Inspector rồi Undo/Redo | Rotate commit đúng; không đổi font/content hoặc x/y ngoài pivot. Tại30 độ visual bounds≈287.5×217.9px khi transform-origin giữa, không có scale bổ sung | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: rotate/freeLayout, transform-origin, bounds và history. Đối chiếu S0 và checkpoint; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-H, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s10-tc018"></a>
### LPB2-S10-TC018 — Nhập tọa độ và kích thước tự do

- Ưu tiên: **P1**; yêu cầu `R10`; fixture **FFREE**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-I, O-H, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FFREE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 8 block, flow và3 free Element có rect/owner đã đóng băng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Node absolute được hỗ trợ: nhập x240,y120,width320,height180,rotate30; xóa width/height/rotate tùy chọn, thử số ngoài bounds | Model/DOM nhất quán, không NaN/size âm; numeric clamp/validate theo absolute bounds source. Clear optional trả auto/undefined; không tự chuyển flow/mất nội dung | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: numeric input, freeLayout validity/style, saved optional fields. Đối chiếu S0 và checkpoint; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-H, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s10-tc019"></a>
### LPB2-S10-TC019 — Căn trái giữa phải multi-selection

- Ưu tiên: **P1**; yêu cầu `R10`; fixture **FFREE**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-I, O-H, O-D; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FFREE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 8 block, flow và3 free Element có rect/owner đã đóng băng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Chọn2 Element cùng box; Align Left/Center/Right ở baseline riêng tại canvas scale50/100% | Cạnh trái/tâm/cạnh phải trùng union tương ứng trong sai số2px; y/content/ID/owner giữ nguyên; một Undo khôi phục | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: union/member rect, scale, CanvasMove và Undo. Đối chiếu S0 và checkpoint; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-H, O-D; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |


<a id="s11"></a>
## S11 — Undo/Redo và transaction

Nguồn: E01, E09 trong [SOURCE-REVIEW](SOURCE-REVIEW.md) + [SOURCE-INDEX](SOURCE-INDEX.json).

<a id="lpb2-s11-tc001"></a>
### LPB2-S11-TC001 — Một lần thêm tương ứng một Undo

- Ưu tiên: **P0**; yêu cầu `R11`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-H, O-I, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-phase1-p1 (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Thêm một Text vào cA2, bấm Undo rồi Redo | Undo trả đúng5 block/S0;Redo khôi phục đúng Text mới cùng ID/style/placement | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: history size, content keys and ID sets. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-H, O-I, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s11-tc002"></a>
### LPB2-S11-TC002 — Một gesture splitter một transaction

- Ưu tiên: **P0**; yêu cầu `R11`; fixture **FGRID**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-H, O-I, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-phase1-p1 (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FGRID theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 1 Section/6 Row, W1200,gap24; các Column rỗng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Kéo r66 từ6/6→8/4 qua nhiều pointermove, Undo/Redo | Một Undo về6/6, một Redo về8/4; không cần Undo từng frame | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: span timeline, history entries and endpoints. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-H, O-I, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s11-tc003"></a>
### LPB2-S11-TC003 — Resize Section không tạo lịch sử từng frame

- Ưu tiên: **P0**; yêu cầu `R11`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-H, O-I, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-phase1-p1 (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Kéo chiều cao500→800 trong2s rồi Undo | Chỉ 1 gesture mutation; Undo trả chiều cao500 và layout cũ | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: pointerframe count vs history count, Section rect. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-H, O-I, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s11-tc004"></a>
### LPB2-S11-TC004 — Flush inline edit trước Undo

- Ưu tiên: **P0**; yêu cầu `R11`; fixture **FTEXT**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-H, O-I, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-phase1-p1 (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FTEXT theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FBASE với T1..T5 và style/size/field baseline cụ thể; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Gõ QA mới chưa blur rồi Ctrl+Z, sau đó Redo | Không mất transaction cuối hoặc khôi phục nhầm field; text/spec/Inspector nhất quán | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: input/flush/history events, three text values. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-H, O-I, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s11-tc005"></a>
### LPB2-S11-TC005 — Undo trong Inspector theo Builder contract

- Ưu tiên: **P0**; yêu cầu `R11`; fixture **FTEXT**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-H, O-I, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-phase1-p1 (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FTEXT theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FBASE với T1..T5 và style/size/field baseline cụ thể; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Trong inputfont/text thay 2 giá trị rồi Ctrl+Z/Shift+Z/Ctrl+Y theo tổ hợp được hỗ trợ | Lịch sử Builder và canvas đồng bộ; không native undo input làm spec stale | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: input value vs stored style/content after each key. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-H, O-I, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s11-tc006"></a>
### LPB2-S11-TC006 — Undo xóa nhánh khôi phục đủ cấu trúc

- Ưu tiên: **P0**; yêu cầu `R11`; fixture **FNEST**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-H, O-I, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-phase1-p1 (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FNEST theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/1 Section/3 Row nhiều cấp, parent/reference đúng TEST-DATA; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Delete cN0R có2 Row con và 3 Element rồi Undo/Redo | Khôi phục/xóa đúng toàn subtree, ID/Form/anchor đầy đủ; không orphan | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: subtree diff and reference integrity each step. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-H, O-I, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s11-tc007"></a>
### LPB2-S11-TC007 — Undo sau thao tác clone remap

- Ưu tiên: **P0**; yêu cầu `R11`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-H, O-I, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-phase1-p1 (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Duplicate sA hoặc rA rồi Undo/Redo | Clone không đổi ID qua Redo; chỉ bản clone bị xóa/khôi phục; không đổi bản gốc | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: original vs clone IDs/refs and counts. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-H, O-I, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s11-tc008"></a>
### LPB2-S11-TC008 — Undo move group trả cả nhóm

- Ưu tiên: **P0**; yêu cầu `R11`; fixture **FFREE**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-H, O-I, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-phase1-p1 (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FFREE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 8 block, flow và3 free Element có rect/owner đã đóng băng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Movegroup2 phần tử dx80dy40 rồi Undo | Cả2 về tọa độ cũ cùng lúc; group metadata và tương quan giữ nguyên | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: per-member coordinates and group key. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-H, O-I, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s11-tc009"></a>
### LPB2-S11-TC009 — Cancel và no-op không thêm mutation history

- Ưu tiên: **P1**; yêu cầu `R11`; fixture **FGRID**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-H, O-I, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-phase1-p1 (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FGRID theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 1 Section/6 Row, W1200,gap24; các Column rỗng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Bắt splitter rồi Escape; clickpreset hiện tại; blur input không đổi giá trị | Không thêm transaction làm mất Redo hoặc dirty nháp; S0 giữ nguyên | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: history/redo state and content key. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-H, O-I, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s11-tc010"></a>
### LPB2-S11-TC010 — Edit mới sau Undo vô hiệu Redo cũ

- Ưu tiên: **P0**; yêu cầu `R11`; fixture **FBASE**; môi trường `ENV-UI`; lớp `UI+CONTRACT`.
- Oracle: O-H, O-I, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-phase1-p1 (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UI; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đổi tA=A1→A2, Undo vềA1, rồi đổi tB=B2 và bấm Redo | Không áp A2 cũ sau nhánh mới; tB=B2 và cấu trúc đúng | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: history branch, redo enabled, final text values. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-H, O-I, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UI.** Đóng context/browser và fixture server/port; dọn tài nguyên test có ownership; website/runtime baseline không đổi.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s11-tc011"></a>
### LPB2-S11-TC011 — Undo khi autosave đang bay

- Ưu tiên: **P0**; yêu cầu `R11`; fixture **FNET**; môi trường `ENV-DB`; lớp `UI+CONTRACT`.
- Oracle: O-H, O-I, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-phase1-p1 (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FNET theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Serverrev10, local/remote edit và receipt/barrier đúng kịch bản; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | NET2: edit tA rồi Undo trước ACK, đợi save queue xong và reload | Bản cuối trên server theo trạng thái sau Undo, ACK cũ không khôi phục edit đã Undo | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: request order/revisions, GET draft and UI state. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-H, O-I, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s11-tc012"></a>
### LPB2-S11-TC012 — Undo không đảo dữ liệu đã publish ngoài ý định

- Ưu tiên: **P0**; yêu cầu `R11`; fixture **FBASE**; môi trường `ENV-DB`; lớp `UI+CONTRACT`.
- Oracle: O-H, O-I, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui, landing-page-phase1-p1 (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Publish snapshotP, editdraftD rồi Undo | Undo chỉ khôi phục draft; public vẫnP cho tới publish mới; version không bị xóa | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: draft/public keys, version count and history. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-H, O-I, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |


<a id="s12"></a>
## S12 — Autosave, concurrency và phục hồi nháp

Nguồn: E23, E24, E25, E26 trong [SOURCE-REVIEW](SOURCE-REVIEW.md) + [SOURCE-INDEX](SOURCE-INDEX.json).

<a id="lpb2-s12-tc001"></a>
### LPB2-S12-TC001 — Manual save giữ toàn bộ spec

- Ưu tiên: **P0**; yêu cầu `R12`; fixture **FBASE**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-S, O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Sửa tA=T1 và padding Column, bấm Lưu, GET lại rồi reload | Mọi field/layout/ID tương ứng bản đã ACK; không chỉ lưu field cuối | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: HTTP payload/ACK, DB draft and reloaded spec. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-S, O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s12-tc002"></a>
### LPB2-S12-TC002 — Autosave debounce gom edit liên tiếp

- Ưu tiên: **P0**; yêu cầu `R12`; fixture **FNET**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-S, O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FNET theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Serverrev10, local/remote edit và receipt/barrier đúng kịch bản; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Gõ A1, A2, A3 cách 100ms, chờ queue idle | Bản cuối A3 được lưu, không treo Đang lưu hoặc responseA1 đèA3 | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: requests/timestamps/body, ACK matching and final GET. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-S, O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s12-tc003"></a>
### LPB2-S12-TC003 — Lỗi 500 không báo lưu thành công

- Ưu tiên: **P0**; yêu cầu `R12`; fixture **FNET**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-S, O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FNET theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Serverrev10, local/remote edit và receipt/barrier đúng kịch bản; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Hai lần gửi đầu trả 500, giữ edit, sau đó cho retry hợp lệ | UI giữ dirty/nháp và thông báo lỗi thật; khi ACK hợp lệ mới báo đã lưu | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: error state, local draft and successful receipt. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-S, O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s12-tc004"></a>
### LPB2-S12-TC004 — Timeout20s không mất bản sửa

- Ưu tiên: **P0**; yêu cầu `R12`; fixture **FNET**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-S, O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FNET theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Serverrev10, local/remote edit và receipt/barrier đúng kịch bản; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | NET20 giữ response>20s, thêm edit khác rồi reconnect | Timeout thoát trạng thái bận, chưa báo đã lưu; dữ liệu chưa ACK còn để retry/recovery | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: abort/timer, dirty state, pending body and final draft. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-S, O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s12-tc005"></a>
### LPB2-S12-TC005 — Mất ACK retry giữ nguyên receipt

- Ưu tiên: **P0**; yêu cầu `R12`; fixture **FNET**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-S, O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FNET theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Serverrev10, local/remote edit và receipt/barrier đúng kịch bản; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Server commit requestA nhưng proxy cắt ACK; retry trước khi gửi edit mới | Cùng requestId/body/revision được retry; server không tạo mutation/version trùng; UI nhận đúng receipt | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: raw body bytes, requestId and DB revision ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-S, O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s12-tc006"></a>
### LPB2-S12-TC006 — Edit mới đợi uncertain-write cũ

- Ưu tiên: **P0**; yêu cầu `R12`; fixture **FNET**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-S, O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FNET theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Serverrev10, local/remote edit và receipt/barrier đúng kịch bản; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Trong NET-ACKLOST nhập A2 khi requestA1 chưa rõ; sau đó trả ACK A1 | RetryA1 byte-identical, sau ACK mới gửiA2 dựa base mới; cuối cùng A2 được giữ | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: serialized queue, base/client revisions and stored content. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-S, O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s12-tc007"></a>
### LPB2-S12-TC007 — Response đảo thứ tự không ghi đè nháp mới

- Ưu tiên: **P0**; yêu cầu `R12`; fixture **FNET**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-S, O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FNET theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Serverrev10, local/remote edit và receipt/barrier đúng kịch bản; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Điều khiển proxy trả response cũ sau state mới hoặc ACK mới của tác vụ khác | Response không khớp requestId/revision không được coi là save thành công cho state hiện tại | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: receipt matching, dirty/conflict flag, final content. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-S, O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s12-tc008"></a>
### LPB2-S12-TC008 — Hai tab cạnh tranh cùng base

- Ưu tiên: **P0**; yêu cầu `R12`; fixture **FNET**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-S, O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FNET theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Serverrev10, local/remote edit và receipt/barrier đúng kịch bản; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | TabA vàB cùng loadrev10;A lưu A11, B gửi B11 dựa base 10 | B bị rejected/STALE_REVISION, không tự bump đèA; UIB báo conflict; DB giữ A11 | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: two request bodies, rejected JSON and DB key. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-S, O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s12-tc009"></a>
### LPB2-S12-TC009 — HTTP200 rejected không phải PASS save

- Ưu tiên: **P0**; yêu cầu `R12`; fixture **FNET**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-S, O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FNET theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Serverrev10, local/remote edit và receipt/barrier đúng kịch bản; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Stub hoặc API thật trả 200 với rejectedtrue, reasonSTALE_REVISION | Client pause autosave, không Đã lưu, không publish stale; nháp local còn | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: status/body, conflict control, subsequent request count. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-S, O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s12-tc010"></a>
### LPB2-S12-TC010 — Tải bản mới nhất giải quyết conflict rõ

- Ưu tiên: **P0**; yêu cầu `R12`; fixture **FNET**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-S, O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FNET theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Serverrev10, local/remote edit và receipt/barrier đúng kịch bản; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Sau conflictB, chọn Tải bản mới nhất, đợi GET thành công rồi editB12 | Lấy đúng A11, reset receipt/base theo server; edit mới B12 lưu được; không tự discard trước GET thành công | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: GET/POST revisions, loaded content and local draft clear timing. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-S, O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s12-tc011"></a>
### LPB2-S12-TC011 — GET giải quyết conflict thất bại

- Ưu tiên: **P0**; yêu cầu `R12`; fixture **FNET**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-S, O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FNET theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Serverrev10, local/remote edit và receipt/barrier đúng kịch bản; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | ConflictB rồi GET latest500; sau đó retry GET thành công | Giữ conflict/nháp khi GET lỗi, không xóa local để rồi mất dữ liệu; recovery thành công có evidence | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: localStorage before/after, save gate, loaded spec. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-S, O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s12-tc012"></a>
### LPB2-S12-TC012 — Local draft mới hơn với base đúng

- Ưu tiên: **P0**; yêu cầu `R12`; fixture **FNET**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-S, O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FNET theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Serverrev10, local/remote edit và receipt/barrier đúng kịch bản; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Local base 10/client 11 nội dungLOCAL-11;server rev10; đóng/mở lại context giữ storage | Khôi phục local theo cơ chế hiện có, không mất edit; autosave tiếp từ base 10 hợp lệ | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: recovery decision, local/server revisions, resulting payload. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-S, O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s12-tc013"></a>
### LPB2-S12-TC013 — Lost ACK có nội dung giống server không conflict giả

- Ưu tiên: **P0**; yêu cầu `R12`; fixture **FNET**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-S, O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FNET theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Serverrev10, local/remote edit và receipt/barrier đúng kịch bản; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Serverrev11 nội dungLOCAL-11;local base 10/client 11 nội dung y hệt | Dùng server đã commit, không tạo conflict giả hoặc viết lặp không cần thiết | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: normalized content key, recovery decision and request count. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-S, O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s12-tc014"></a>
### LPB2-S12-TC014 — Local draft khác server mới hơn cần quyết định rõ

- Ưu tiên: **P0**; yêu cầu `R12`; fixture **FNET**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-S, O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FNET theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Serverrev10, local/remote edit và receipt/barrier đúng kịch bản; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Serverrev11=SERVER-11, local base 10/client 12=LOCAL-12 | Không tự overwrite; hiển thị lựa chọn recovery/conflict theo UI; phục hồi rõ ràng giữ snapshot server | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: recovery UI, version guard snapshot and final draft/public. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-S, O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s12-tc015"></a>
### LPB2-S12-TC015 — Storage hỏng hoặc quota không làm crash

- Ưu tiên: **P1**; yêu cầu `R12`; fixture **FNET**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-S, O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FNET theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Serverrev10, local/remote edit và receipt/barrier đúng kịch bản; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Local JSON lỗi, pageId khác, quota exceeded và private-mode từng iteration | Bỏ qua local không hợp lệ an toàn; server save còn hoạt động; không đưa nháp page khác vào page này | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: storage exception, loaded pageId, autosave outcome. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-S, O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s12-tc016"></a>
### LPB2-S12-TC016 — Reload giữ cột rỗng Row con và ID

- Ưu tiên: **P0**; yêu cầu `R12`; fixture **FBASE**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-S, O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Lưu FNEST có một cột cháu rỗng rồi hard reload | Toàn graph, emptyColumn và owner/reference giữ nguyên; không remap ID khi chỉ load | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: S1/S2/S3 normalized spec and row/column IDs. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-S, O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s12-tc017"></a>
### LPB2-S12-TC017 — Không gửi draft rỗng khi tải chưa xong

- Ưu tiên: **P0**; yêu cầu `R12`; fixture **FBASE**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-S, O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Delay GETpage2s rồi gây lỗi tải, ghi request mutation; sau đó tải lại | Không autosave spec khởi tạo rỗng đè 5 block server; GET thành công mới cho edit đúng | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: request ledger, DB content key and load state. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-S, O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s12-tc018"></a>
### LPB2-S12-TC018 — Rời trang/reload khi còn unsaved

- Ưu tiên: **P0**; yêu cầu `R12`; fixture **FNET**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-S, O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FNET theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Serverrev10, local/remote edit và receipt/barrier đúng kịch bản; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đang NET-OFF chỉnh LOCAL-11 rồi navigation/đóng mở theo browser hỗ trợ | Có cơ chế giữ nháp/cảnh báo hiện hành; lần mở lại nhận ra edit chưa ACK; không tuyên bố save nếu chưa có receipt | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: lifecycle events, local recovery artifact and final data. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-S, O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |


<a id="s13"></a>
## S13 — Khối đã lưu, template, HTML và import/export

Nguồn: E27, E28, E29, E30 trong [SOURCE-REVIEW](SOURCE-REVIEW.md) + [SOURCE-INDEX](SOURCE-INDEX.json).

<a id="lpb2-s13-tc001"></a>
### LPB2-S13-TC001 — Lưu Section phức hợp không thành công giả

- Ưu tiên: **P0**; yêu cầu `R13`; fixture **FBASE**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Lưu làm mẫu sA có rA và tA/bA/tB, rồi chèn lại từ Khối đã lưu ở fixture mới | Luồng công bố lưu Section phải giữ cả nội dung con/refs; nếu không hỗ trợ phải chặn và thông báo rõ trước success, không chèn mẫu thiếu con âm thầm | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: saved record, materialized subtree/counts, user message. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s13-tc002"></a>
### LPB2-S13-TC002 — Khối đã lưu giữ cột nhiều cấp

- Ưu tiên: **P0**; yêu cầu `R13`; fixture **FNEST**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FNEST theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/1 Section/3 Row nhiều cấp, parent/reference đúng TEST-DATA; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Lưu nA có rN0/rN1/rN2 rồi dùng lại2 lần | Các bản dùng lại có đủ nội dung và cấu trúc nếu được hỗ trợ, ID mới không đụng nhau; không orphan hoặc ghi đè bản gốc | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: stored schema, old/new maps, row graph and child IDs. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s13-tc003"></a>
### LPB2-S13-TC003 — Lưu và chèn lại Text asset

- Ưu tiên: **P1**; yêu cầu `R13`; fixture **FTEXT**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FTEXT theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FBASE với T1..T5 và style/size/field baseline cụ thể; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Lưu tA có T1 và font24px rồi chèn asset vào cA2 | Giữ nội dung/style được công bố hỗ trợ, đúng cột và ID mới; không lấy nhầm field cũ | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: asset record, inserted field/style and rowRef. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s13-tc004"></a>
### LPB2-S13-TC004 — Giới hạn40 Khối đã lưu

- Ưu tiên: **P1**; yêu cầu `R13`; fixture **FBASE**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Trong storage test tạo40 entry hợp lệ rồi lưu entry41 theo UI | Danh sách giữ40 entry mới nhất theo contract hiện có; không sửa/xóa nội dung page; UI không crash | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: saved list order/count, page spec key. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s13-tc005"></a>
### LPB2-S13-TC005 — Storage thư viện hỏng hoặc đầy

- Ưu tiên: **P1**; yêu cầu `R13`; fixture **FBASE**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Cho JSON Khối đã lưu lỗi và quota exceeded rồi bấm Lưu làm mẫu | Thông báo thất bại/empty an toàn; không báo đã lưu giả hoặc phá bản nháp | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: storage errors, visible message, content key. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s13-tc006"></a>
### LPB2-S13-TC006 — Khối lưu cục bộ có phạm vi rõ

- Ưu tiên: **P1**; yêu cầu `R13`; fixture **FBASE**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Lưu mẫu ở profileA, mở profileB không copy storage; quay lạiA | Không giả định đã đồng bộ cloud; A đọc được dữ liệu đã lưu khi storage còn; không lộ dữ liệu tenant qua import không được phép | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: storage/profile boundary, list entries and owner context. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s13-tc007"></a>
### LPB2-S13-TC007 — Template copy giữ toàn bộ layout Form CTA

- Ưu tiên: **P0**; yêu cầu `R13`; fixture **FPACK**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPACK theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Pack/HTML tự sở hữu, archive manifest/hash; template/tenant admin test riêng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Tạo page từ template có Row con/Form/CTA rồi duplicate page | ID/ref nội bộ được remap, liên kết Form/anchor đúng bản mới; template/page gốc không đổi | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: clone graph, published/draft refs and original hash. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s13-tc008"></a>
### LPB2-S13-TC008 — Lưu mẫu gốc đợi autosave

- Ưu tiên: **P0**; yêu cầu `R13`; fixture **FPACK**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPACK theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Pack/HTML tự sở hữu, archive manifest/hash; template/tenant admin test riêng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Mở edit session mẫu bằng admin; sửa text khi autosave delay2s rồi Lưu vào mẫu | Đợi draft ACK mới copy vào template; template draft mới, mẫu public chưa đổi nếu không chọn publish | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: session/template snapshots, revision and endpoint order. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s13-tc009"></a>
### LPB2-S13-TC009 — Lưu và xuất bản mẫu phân quyền đúng

- Ưu tiên: **P0**; yêu cầu `R13`; fixture **FPACK**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPACK theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Pack/HTML tự sở hữu, archive manifest/hash; template/tenant admin test riêng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Admin sửa và Lưu & xuất bản mẫu; user thường thử cùng endpoint | Admin cập nhật đúng mẫu; user không có quyền nhận 403 theo service, mẫu không đổi | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: role/permission, HTTP, template versions/publication. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s13-tc010"></a>
### LPB2-S13-TC010 — Template import ZIP hợp lệ

- Ưu tiên: **P0**; yêu cầu `R13`; fixture **FPACK**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPACK theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Pack/HTML tự sở hữu, archive manifest/hash; template/tenant admin test riêng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Import pack manifest/template/assets có Row con bằng admin test | Đủ layout/content/assets, URL asset được ánh xạ đúng; không duplicate ID; không dùng file website | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: pack manifest, imported template graph and asset map. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s13-tc011"></a>
### LPB2-S13-TC011 — Template ZIP hỏng hoặc vượt giới hạn

- Ưu tiên: **P0**; yêu cầu `R13`; fixture **FPACK**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPACK theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Pack/HTML tự sở hữu, archive manifest/hash; template/tenant admin test riêng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | ZIP thiếu manifest/template, vượt 20MiB, unpacked40MiB, filecount40 hoặc asset8MiB ở từng iteration | Từ chối theo contract trước ghi thành công; không partial record/assets bỏ quên và không ảnh hưởng template khác | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: HTTP/errors, DB/files before/after and cleanup ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s13-tc012"></a>
### LPB2-S13-TC012 — Bulk import có báo cáo từng file

- Ưu tiên: **P0**; yêu cầu `R13`; fixture **FPACK**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPACK theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Pack/HTML tự sở hữu, archive manifest/hash; template/tenant admin test riêng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Gửi một pack hợp lệ và một pack lỗi trong bulk hiện có | Kết quả từng file và tổng đúng; thành công/thất bại theo contract partial của API, không báo tất cả PASS; không đụng mẫu ngoài run | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: per-file result, imported/failed counts, DB/assets ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s13-tc013"></a>
### LPB2-S13-TC013 — Export và import lại pack giữ dữ liệu

- Ưu tiên: **P0**; yêu cầu `R13`; fixture **FPACK**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPACK theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Pack/HTML tự sở hữu, archive manifest/hash; template/tenant admin test riêng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Export template có Row con/Form/CTA rồi import lại trong tenant/template test riêng | Content/layout/assets và reference tương đương sau remap hợp lệ; export có manifest/template, HTML khi source có HTML | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: archive entries, content/reference comparison, imported IDs. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s13-tc014"></a>
### LPB2-S13-TC014 — Update restore version template bảo toàn bản cũ

- Ưu tiên: **P0**; yêu cầu `R13`; fixture **FPACK**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPACK theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Pack/HTML tự sở hữu, archive manifest/hash; template/tenant admin test riêng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Import-update mẫu đang có version, xem version cũ rồi Restore bằng admin | Version được xác định đúng; restore không mất assets tham chiếu; không sửa page đã tạo nếu contract là copy | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: template history/snapshots, assets and independent page key. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s13-tc015"></a>
### LPB2-S13-TC015 — Import HTML và CSS không rò ra dashboard

- Ưu tiên: **P0**; yêu cầu `R13`; fixture **FPACK**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPACK theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Pack/HTML tự sở hữu, archive manifest/hash; template/tenant admin test riêng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Import HTML2 Section có CSS màu riêng, mở Inspector và sửa text node thứ2 | Nội dung được hỗ trợ sửa/lưu/render đúng; CSS trong phạm vi HTML, không đổi shell/toolbar/Section khác | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: ShadowRoot/scoped styles, node owner and saved HTML. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s13-tc016"></a>
### LPB2-S13-TC016 — HTML không thực thi script/frame bị cấm

- Ưu tiên: **P0**; yêu cầu `R13`; fixture **FPACK**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPACK theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Pack/HTML tự sở hữu, archive manifest/hash; template/tenant admin test riêng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Import file có script marker harmless và iframe test, đọc ghi chú import rồi preview/public | Script marker không chạy, thành phần cấm bị loại theo sanitizer, notes phản ánh giới hạn; không hứa JS tùy ý hoạt động | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: sanitized HTML, marker count=0, frame/network ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s13-tc017"></a>
### LPB2-S13-TC017 — Sửa HTML node không ghi nhầm Section

- Ưu tiên: **P0**; yêu cầu `R13`; fixture **FPACK**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPACK theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Pack/HTML tự sở hữu, archive manifest/hash; template/tenant admin test riêng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Chọn node text/ảnh ở SectionHTML2, sửa rồi Undo/save/reload | Chỉ SectionHTML2 đổi; htmlSource/htmlSections nhất quán; không observer ghi đè hoặc mất node khác | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: node path, source/sections diff and reload DOM. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s13-tc018"></a>
### LPB2-S13-TC018 — Giới hạn HTML import không lẫn giới hạn Row

- Ưu tiên: **P1**; yêu cầu `R13`; fixture **FPACK**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPACK theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Pack/HTML tự sở hữu, archive manifest/hash; template/tenant admin test riêng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | HTML có41 section hoặc CSS>20000 ký tự, so với FROWS41 native | Import theo giới hạn HTML có notes/diagnostic phù hợp; native41 Row không bị cắt theo limit HTML; không coi hai đường dữ liệu giống nhau | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: import notes/counts, native row count and saved model. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |


<a id="s14"></a>
## S14 — Xuất bản, version, preview và cache

Nguồn: E31, E32, E33 trong [SOURCE-REVIEW](SOURCE-REVIEW.md) + [SOURCE-INDEX](SOURCE-INDEX.json).

<a id="lpb2-s14-tc001"></a>
### LPB2-S14-TC001 — Publish flush text chưa blur

- Ưu tiên: **P0**; yêu cầu `R14`; fixture **FPUB**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-P, O-S, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPUB theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Draft DRAFT-11, public PUBLIC-10, version1/2 và revision baseline rõ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đang sửa tA=DRAFT-11 chưa blur, bấm Publish path test | Inline flush và autosave ACK trước publish; public mới là DRAFT-11, không PUBLIC-10 hoặc nội dung trước caret | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: event order, autosave body/ACK, publishedSpec and public DOM. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-P, O-S, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s14-tc002"></a>
### LPB2-S14-TC002 — Publish chờ autosave in-flight

- Ưu tiên: **P0**; yêu cầu `R14`; fixture **FPUB**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-P, O-S, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPUB theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Draft DRAFT-11, public PUBLIC-10, version1/2 và revision baseline rõ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | NET2 autosaveA đang chạy, sửaB rồi bấm Publish | ĐợiA và flushB tới ACK rồi publish đúngB; không mở trang public cũ như thể mới | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: request/revision timeline, popup target and final public key. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-P, O-S, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s14-tc003"></a>
### LPB2-S14-TC003 — Save thất bại chặn publish

- Ưu tiên: **P0**; yêu cầu `R14`; fixture **FPUB**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-P, O-S, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPUB theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Draft DRAFT-11, public PUBLIC-10, version1/2 và revision baseline rõ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Autosave trả 500/timeout hoặc conflict rồi bấm Publish | Không gọi publish stale; thông báo hành động được; public cũ giữ PUBLIC-10 | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: publish POST count=0, errors and public snapshot. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-P, O-S, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s14-tc004"></a>
### LPB2-S14-TC004 — Double-click Publish không nhân đôi mutation

- Ưu tiên: **P0**; yêu cầu `R14`; fixture **FPUB**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-P, O-S, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPUB theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Draft DRAFT-11, public PUBLIC-10, version1/2 và revision baseline rõ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Bấm Publish 2 lần nhanh khi endpoint delay2s | Một luồng xuất bản có kết quả rõ; không version/request trùng do UI busy bị bỏ qua | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: publish requests, version count, UI button state. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-P, O-S, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s14-tc005"></a>
### LPB2-S14-TC005 — Draft edit chưa publish không đổi public

- Ưu tiên: **P0**; yêu cầu `R14`; fixture **FPUB**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-P, O-S, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPUB theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Draft DRAFT-11, public PUBLIC-10, version1/2 và revision baseline rõ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Sửa/lưu tA=DRAFT-11, mở public ở context mới trước publish | Draft là DRAFT-11, public vẫn PUBLIC-10; public không đọc lẫn draftSpec | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: GET draft/public, DB two snapshots and no-store check. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-P, O-S, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s14-tc006"></a>
### LPB2-S14-TC006 — Xem live mở đúng URL sau publish

- Ưu tiên: **P1**; yêu cầu `R14`; fixture **FPUB**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-P, O-S, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPUB theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Draft DRAFT-11, public PUBLIC-10, version1/2 và revision baseline rõ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Bấm Xem live, chọn path, để publish hoàn tất; iteration khác block popup | Khi mở được đi đúng publicPath/URL và bản mới; popupblocked có thông tin/đường truy cập, không mất dữ liệu | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: window/popup lifecycle, URL, public text. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-P, O-S, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s14-tc007"></a>
### LPB2-S14-TC007 — Đường dẫn và subdomain hợp lệ

- Ưu tiên: **P0**; yêu cầu `R14`; fixture **FPUB**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-P, O-S, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPUB theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Draft DRAFT-11, public PUBLIC-10, version1/2 và revision baseline rõ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Chọn path rồi iteration riêng chọn subdomainqa-lpb2 theo optionssandbox | Body publicationTarget đúng, label normalized đúng; URL trả về ứng với lựa chọn và tenant | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: options, POST body, returned URL and route resolution. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-P, O-S, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s14-tc008"></a>
### LPB2-S14-TC008 — Availability response cũ không cấp quyền publish

- Ưu tiên: **P0**; yêu cầu `R14`; fixture **FPUB**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-P, O-S, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPUB theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Draft DRAFT-11, public PUBLIC-10, version1/2 và revision baseline rõ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Nhập qa-one rồi qa-two trong 350ms; trả response qa-one sau qa-two | Chỉ kết quả khớp label hiện tại được dùng; không enabled Publish dựa availability cũ | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: request cancel/order, normalized label and canPublish. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-P, O-S, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s14-tc009"></a>
### LPB2-S14-TC009 — Subdomain không hợp lệ/reserved/taken

- Ưu tiên: **P0**; yêu cầu `R14`; fixture **FPUB**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-P, O-S, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPUB theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Draft DRAFT-11, public PUBLIC-10, version1/2 và revision baseline rõ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Nhập 2 ký tự,64 ký tự, xn--qa, labelreserved và qa taken; sandbox race đã taken sauavailabilitytrue | Chặn hoặc báo lỗi theoAPI; không báo thành công hay đổi URL public cũ khi server từ chối | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: format errors, SUBDOMAIN_TAKEN/RESERVED, stored publication state. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-P, O-S, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s14-tc010"></a>
### LPB2-S14-TC010 — Publish commit nhưng cache refresh lỗi

- Ưu tiên: **P1**; yêu cầu `R14`; fixture **FPUB**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-P, O-S, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPUB theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Draft DRAFT-11, public PUBLIC-10, version1/2 và revision baseline rõ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Cho publish transaction thành công, cache revalidate thất bại rồi retry hợp lệ | UI nói đã publish nhưng cache chưa mới; retry không tạo versionpublish lặp hoặc sửa draft; public cuối cập nhật | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: commit record, cache response/retry and version ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-P, O-S, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s14-tc011"></a>
### LPB2-S14-TC011 — Xem danh sách và preview version

- Ưu tiên: **P1**; yêu cầu `R14`; fixture **FPUB**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-P, O-S, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPUB theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Draft DRAFT-11, public PUBLIC-10, version1/2 và revision baseline rõ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Mở history version1/2, preview lần lượt rồi đóng | Đúng snapshot từng version; chỉ đọc, không mutation draft hoặc public; không mất selection/editorstate ngoài ý định | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: version JSON, preview DOM, GET/POST ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-P, O-S, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s14-tc012"></a>
### LPB2-S14-TC012 — Restore version chỉ đổi nháp và có guard

- Ưu tiên: **P0**; yêu cầu `R14`; fixture **FPUB**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-P, O-S, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPUB theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Draft DRAFT-11, public PUBLIC-10, version1/2 và revision baseline rõ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Khôi phục version1 qua xác nhận hiện có | Tạo guardversion chứa draft trước restore; revision tăng max(current, snapshot)+1; published/domain/status/tracking giữ nguyên | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: guard snapshot, next revision and unchanged public/config. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-P, O-S, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s14-tc013"></a>
### LPB2-S14-TC013 — Link preview nháp hợp lệ và hết hạn

- Ưu tiên: **P0**; yêu cầu `R14`; fixture **FPUB**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-P, O-S, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPUB theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Draft DRAFT-11, public PUBLIC-10, version1/2 và revision baseline rõ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Tạo link preview 1 giờ trongsandbox, mở trước hạn rồi clock+2giờ | Trước hạn thấy draft/noindex; sau hạn bị từ chối theo contract; không phát sinh lead/analytics | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: redacted token receipt, status, preview content and counters. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-P, O-S, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s14-tc014"></a>
### LPB2-S14-TC014 — Thu hồi preview có hiệu lực

- Ưu tiên: **P0**; yêu cầu `R14`; fixture **FPUB**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-P, O-S, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPUB theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Draft DRAFT-11, public PUBLIC-10, version1/2 và revision baseline rõ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Tạo link, mở thành công, rồi Revoke và mởlại ở context mới | Link đãthu hồi không truy cập được; draft/public/history giữ nguyên | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: revocation state, HTTP response and data keys. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-P, O-S, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s14-tc015"></a>
### LPB2-S14-TC015 — Unpublish không xóa bản nháp

- Ưu tiên: **P0**; yêu cầu `R14`; fixture **FPUB**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-P, O-S, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPUB theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Draft DRAFT-11, public PUBLIC-10, version1/2 và revision baseline rõ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Unpublish pagePublished trongENV-DB rồi vào Builder | Public không tiếp tục phục vụ như page Published; draft/nội dung/IDs còn để chỉnh; UIstatus đúng | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: page status, public route outcome, draft ID set. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-P, O-S, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s14-tc016"></a>
### LPB2-S14-TC016 — Public không còn công cụ editor

- Ưu tiên: **P1**; yêu cầu `R14`; fixture **FNEST**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-P, O-S, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FNEST theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/1 Section/3 Row nhiều cấp, parent/reference đúng TEST-DATA; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Publish fixture có cột rỗng/free/group, mở context public mới | Không dấu+, handle, tree, outline editor; nội dung/flow/reserve/visibility đúng bố cục đã publish | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: editor selector count=0, public layout and console. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-P, O-S, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s14-tc017"></a>
### LPB2-S14-TC017 — SEO metadata đúng bản công khai

- Ưu tiên: **P1**; yêu cầu `R14`; fixture **FPUB**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-P, O-S, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPUB theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Draft DRAFT-11, public PUBLIC-10, version1/2 và revision baseline rõ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đặt SEOtitle=LPB2 QA SEO, description=T1, canonicalexample.test, ogimagefixture, robotsfalse rồi publish | Head metadata theo cấu hình hỗ trợ, robotsnoindex; sửa draft chưa publish không đổi publicSEO ngoài contract | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: HTML head tags, public API seo and draft/published snapshots. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-P, O-S, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s14-tc018"></a>
### LPB2-S14-TC018 — Resolve public đúng domain và tenant

- Ưu tiên: **P0**; yêu cầu `R14`; fixture **FSEC**; môi trường `ENV-DB`; lớp `HTTP+DB+UI`.
- Oracle: O-P, O-S, O-I; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FSEC theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Tenant/user/page/media/form A/B, quyền và archived status theo manifest; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Hai tenant có slug test giống nhau, requestqua path/scope/domain sandbox đãgán từng tenant | Nội dung và cachekey đúng tenant; domain/scope không trỏ nhầm page hoặc lộ draft | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: host/scope→page map, public JSON and cache key. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-P, O-S, O-I; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |


<a id="s15"></a>
## S15 — Form, CRM, tracking và chatbot tại ranh giới Builder

Nguồn: E34, E35, E36, E37 trong [SOURCE-REVIEW](SOURCE-REVIEW.md) + [SOURCE-INDEX](SOURCE-INDEX.json).

<a id="lpb2-s15-tc001"></a>
### LPB2-S15-TC001 — Bảy fieldType Form edit save render

- Ưu tiên: **P0**; yêu cầu `R15`; fixture **FFORM**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-P, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FFORM theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | LeadForm fA, 3 field gốc, CTA bForm→#lead-form, CRM tenant A; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từng text/email/tel/textarea/select/checkbox/radio, đặt label QA, requiredtrue và optionsA/B khi áp dụng | Đúng schema/fieldId/name/order; value và required render đúng; không bị đổi fieldType khi reload | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: field definitions, DOM input types, stored spec. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-P, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s15-tc002"></a>
### LPB2-S15-TC002 — Sáu optionsLayout hiện có

- Ưu tiên: **P1**; yêu cầu `R15`; fixture **FFORM**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-P, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FFORM theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | LeadForm fA, 3 field gốc, CTA bForm→#lead-form, CRM tenant A; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từng select/buttons/checkboxes/emoji/scale/stars trên field tương thích, chọn giá trịB | UI và giá trị submit tương ứng, keyboard/focus dùng được; không gửi nhãn hiển thị khác value ngoài contract | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: options layout, selected value and form body. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-P, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s15-tc003"></a>
### LPB2-S15-TC003 — Form required và email lỗi

- Ưu tiên: **P0**; yêu cầu `R15`; fixture **FFORM**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-P, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FFORM theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | LeadForm fA, 3 field gốc, CTA bForm→#lead-form, CRM tenant A; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Public test: để trống name/phone rồi email=sai-email; submit từng bước | Báo đúng field, focus/lỗi dễ hiểu; không gửi lead khi clientvalidation chưa hợp lệ; text người dùng đã nhập còn | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: invalid states, focus and POST count. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-P, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s15-tc004"></a>
### LPB2-S15-TC004 — Submit lead thật trong DB test

- Ưu tiên: **P0**; yêu cầu `R15`; fixture **FFORM**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-P, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FFORM theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | LeadForm fA, 3 field gốc, CTA bForm→#lead-form, CRM tenant A; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Publish FFORM, điền dữ liệu QA, UTMqa-source/qa-campaign rồi Submit | Đúng 1 lead tenantA với landingPageId/blockId/fieldvalues/source/UTM/device; kết quả thành công hiển thị khi server xác nhận | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: HTTP response, lead DB row, routing/attribution. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-P, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s15-tc005"></a>
### LPB2-S15-TC005 — Double-submit không tạo lead đôi

- Ưu tiên: **P0**; yêu cầu `R15`; fixture **FFORM**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-P, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FFORM theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | LeadForm fA, 3 field gốc, CTA bForm→#lead-form, CRM tenant A; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Double-click Gửi khi response delay2s; lặp submit cùng contact trong12s theo policy | Client in-flight và server dedupe/rate limit ngăn duplicate; lỗi/trạng thái không khiến người dùng gửi lặp mù | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: POST sequence, rate-limit keys and lead count. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-P, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s15-tc006"></a>
### LPB2-S15-TC006 — Success banner đòi response thành công thật

- Ưu tiên: **P0**; yêu cầu `R15`; fixture **FFORM**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-P, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FFORM theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | LeadForm fA, 3 field gốc, CTA bForm→#lead-form, CRM tenant A; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Trả 500,2xx bodyokfalse, body không JSON hoặc mất mạng ở từng iteration | Không hiện thành công giả; giữ dữ liệu form để thử lại; không gửi lại vô hạn | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: interpret response, visible messages, field values. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-P, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s15-tc007"></a>
### LPB2-S15-TC007 — Đổi pipeline reset stage không tương thích

- Ưu tiên: **P0**; yêu cầu `R15`; fixture **FFORM**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-P, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FFORM theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | LeadForm fA, 3 field gốc, CTA bForm→#lead-form, CRM tenant A; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Chọn pipeline A/stageA rồi đổi sangpipelineB trongInspector | stageA được bỏ, chỉ chọn stage thuộc B; lưu/mởlại không chứa quan hệ sai | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: pipeline/stage fields, available options and saved crm. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-P, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s15-tc008"></a>
### LPB2-S15-TC008 — Owner tags và autoAssign có hiệu lực

- Ưu tiên: **P0**; yêu cầu `R15`; fixture **FFORM**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-P, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FFORM theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | LeadForm fA, 3 field gốc, CTA bForm→#lead-form, CRM tenant A; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đặt ownerQA, tagqa-lpb2; iteration khác bỏ owner và autoAssign false; submit sandbox | Lead đúng owner/tags; autoAssignfalse không tựgán khi không chọn; không dùng owner tenant khác | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: CRM config and created lead fields. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-P, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s15-tc009"></a>
### LPB2-S15-TC009 — Move clone Form giữ CTA reference

- Ưu tiên: **P0**; yêu cầu `R15`; fixture **FFORM**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-P, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FFORM theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | LeadForm fA, 3 field gốc, CTA bForm→#lead-form, CRM tenant A; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Move fA sangColumncon rồi Duplicate Section chứa Form/CTA và publish bản sao | CTA/Form target trong bản sao remap đúng; submit ghi đúng page/block, không form gốc | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: form/field/anchor map and lead source IDs. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-P, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s15-tc010"></a>
### LPB2-S15-TC010 — CRM reference khác tenant không được route

- Ưu tiên: **P0**; yêu cầu `R15`; fixture **FSEC**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-P, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FSEC theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Tenant/user/page/media/form A/B, quyền và archived status theo manifest; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Trong DBtest gửi config pipeline/stage/owner thuộc tenantB trên pageA rồi submit theo luồng được phép | Không tạo/assignlead vào tenantB; validation hoặc fallback an toàn có evidence theo contract; không rò list CRM B | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: request/config validation, lead organization and owner. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-P, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s15-tc011"></a>
### LPB2-S15-TC011 — Webhook stub thất bại không mất lead

- Ưu tiên: **P0**; yêu cầu `R15`; fixture **FFORM**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-P, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FFORM theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | LeadForm fA, 3 field gốc, CTA bForm→#lead-form, CRM tenant A; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Webhook tới endpointtestdo run sởhữu, trả 200 rồi 500 ở iteration riêng | Lead đã commit không mất; báo/log webhook theo contract, không nhân đôi lead vì retry; secret không xuất public | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: lead DB, webhook count/body redacted and retry ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-P, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s15-tc012"></a>
### LPB2-S15-TC012 — Tracking public khác draft preview

- Ưu tiên: **P0**; yêu cầu `R15`; fixture **FPUB**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-P, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FPUB theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Draft DRAFT-11, public PUBLIC-10, version1/2 và revision baseline rõ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Mở public test một lần, clickCTA một lần; sauđó draftpreview và submitpreview | Public ghiPAGE_VIEW/CTA_CLICK đúng scope;preview0analytics/lead/pixel side effect, có thông báo preview | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: event counters, lead count, pixel stub requests. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-P, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s15-tc013"></a>
### LPB2-S15-TC013 — Public không lộ cấu hình nhạy cảm

- Ưu tiên: **P0**; yêu cầu `R15`; fixture **FFORM**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-P, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FFORM theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | LeadForm fA, 3 field gốc, CTA bForm→#lead-form, CRM tenant A; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đặt webhookSecret và config quản trị rồi đọc publicJSON/HTML và console | Không lộ secret/quyền nội bộ không được công bố; form vẫn submit qua server đúng config | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: redacted public payload/head/DOM and server config. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-P, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s15-tc014"></a>
### LPB2-S15-TC014 — Honeypot và hạn mức submit

- Ưu tiên: **P0**; yêu cầu `R15`; fixture **FFORM**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-P, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FFORM theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | LeadForm fA, 3 field gốc, CTA bForm→#lead-form, CRM tenant A; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Trên DBtest honeypot website filled, rồi test ngưỡng 8 lead/10 phút từng page với clock/Redis riêng | Honeypot trả skipped không tạo lead; rate limit đúng policy, không ảnh hưởng sentinel hay người dùng khác | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: response, Redis TTL/key ownership and lead counts. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-P, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s15-tc015"></a>
### LPB2-S15-TC015 — Chatbot cấu hình và knowledge hợp lệ

- Ưu tiên: **P1**; yêu cầu `R15`; fixture **FSEC**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-P, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FSEC theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Tenant/user/page/media/form A/B, quyền và archived status theo manifest; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | TrongInspector bật bot QA có knowledge ready, rồi iteration bot không knowledge/khác quyền | Config hợplệ giữ save/reload; cấu hình thiếu/khác quyền bị báo/chặn theo gate hiện có; không xóa nội dungpage | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: chatbot config, local/API validation, visible errors. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-P, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s15-tc016"></a>
### LPB2-S15-TC016 — Chatbot preview không tạo lead thật

- Ưu tiên: **P0**; yêu cầu `R15`; fixture **FPUB**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `HTTP+DB+UI`.
- Oracle: O-I, O-P, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FPUB theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Draft DRAFT-11, public PUBLIC-10, version1/2 và revision baseline rõ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Với provider stub, mở bot preview và public, gửi tinQA, thử contact ở hai mode và lỗi 500 | Phiên preview/pub tách scope; preview không create lead; public xử lý receipt đúng, lỗi có thể retry không lộ secret | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: session keys, request routes, lead/provider counters. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-P, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |


<a id="s16"></a>
## S16 — AI, nội dung mẫu và Page Doctor hiện có

Nguồn: E38, E39, E40 trong [SOURCE-REVIEW](SOURCE-REVIEW.md) + [SOURCE-INDEX](SOURCE-INDEX.json).

<a id="lpb2-s16-tc001"></a>
### LPB2-S16-TC001 — Inline AI apply vào đúng field

- Ưu tiên: **P0**; yêu cầu `R16`; fixture **FAI**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `UI+HTTP+STUB`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FAI theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Brief QA, provider stub ba gợi ý, snapshot/usage/credit test baseline; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Request ba gợiý A-QA/B-QA/C-QA cho tA, chọnB rồi Apply | Chỉ field tA đổiB-QA; chưa Apply không mutation; một Undo trả text cũ | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: request snapshot, selected proposal, field diff/history. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s16-tc002"></a>
### LPB2-S16-TC002 — AI stale khi người dùng sửa trong lúc chờ

- Ưu tiên: **P0**; yêu cầu `R16`; fixture **FAI**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `UI+HTTP+STUB`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FAI theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Brief QA, provider stub ba gợi ý, snapshot/usage/credit test baseline; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Delay2s, gõtA=MANUAL trước response rồi chọn Apply | Đánh dấu stale/cảnh báo theo UI hiện có, không âm thầm đè MANUAL; quyết định Apply rõ ràng | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: captured/current value, stale UI, confirm choice. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s16-tc003"></a>
### LPB2-S16-TC003 — Đổi target không nhận response AI cũ

- Ưu tiên: **P0**; yêu cầu `R16`; fixture **FAI**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `UI+HTTP+STUB`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FAI theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Brief QA, provider stub ba gợi ý, snapshot/usage/credit test baseline; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Request tA rồi chuyển chọn tB trước response, hoặc request mới thay request cũ | Response cũ không ghi tB/field khác; chỉ request còn hiệu lực được áp dụng | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: requestKey/snapshot, target IDs and final text map. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s16-tc004"></a>
### LPB2-S16-TC004 — AI lỗi timeout 429 hoặc hết credit

- Ưu tiên: **P1**; yêu cầu `R16`; fixture **FAI**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `UI+HTTP+STUB`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FAI theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Brief QA, provider stub ba gợi ý, snapshot/usage/credit test baseline; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Providerstub timeout/429/500 và credit test không đủ, thử request | Thông báo cóthể hiểu/retry, nút th ô i busy; không đổi draft hoặc charge trùng do callback | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: request/usage ledger, credit before/after and errors. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s16-tc005"></a>
### LPB2-S16-TC005 — Hủy AI và double-click không mutation ngoài ý định

- Ưu tiên: **P1**; yêu cầu `R16`; fixture **FAI**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `UI+HTTP+STUB`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FAI theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Brief QA, provider stub ba gợi ý, snapshot/usage/credit test baseline; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Mở AI, requestdelay2s, double-clickGenerate rồi đóng trước response | Không apply tự động/sai context; busyguard ngăn yêu cầu lặp ngoài contract; counters và chi phí test được ghi | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: network count, cancellation, draft and stub usage. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s16-tc006"></a>
### LPB2-S16-TC006 — AI nội dung mẫu giữ cấu trúc layout

- Ưu tiên: **P0**; yêu cầu `R16`; fixture **FAI**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `UI+HTTP+STUB`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FAI theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Brief QA, provider stub ba gợi ý, snapshot/usage/credit test baseline; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Tạo proposal cho fixtureFNEST, chọn 2 slot text/SEO và Apply | Chỉ slot chọn đổi;Row/Column/ElementID/Form/media giữ trừ đề xuất ảnh được chọn;1Undo khôi phục | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: applied/conflicts arrays, spec subtree and history. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s16-tc007"></a>
### LPB2-S16-TC007 — AI mẫu xử lý slot xung đột từng phần

- Ưu tiên: **P0**; yêu cầu `R16`; fixture **FAI**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `UI+HTTP+STUB`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FAI theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Brief QA, provider stub ba gợi ý, snapshot/usage/credit test baseline; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Tạo proposal, sauđó sửa thủ công 1 slot trước Apply và giữ 1 slot không đổi | Slot stale được báo conflict/xác nhận theo contract, không đè im lặng; slot hợp lệ áp dụng đúng | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: source snapshot, selected/confirmed slots, applied/conflicts. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s16-tc008"></a>
### LPB2-S16-TC008 — AI ảnh chỉ dùng asset được phép

- Ưu tiên: **P1**; yêu cầu `R16`; fixture **FAI**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `UI+HTTP+STUB`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FAI theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Brief QA, provider stub ba gợi ý, snapshot/usage/credit test baseline; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Chọn imageIds tenantA trongdialog; iteration gửi id B hoặc asset đã xóa | Không dùng ảnh trái tenant/không tồn tại; lỗi không xóa ảnh hiện có; preview/apply khớp selection | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: media validation, proposal image map, final URLs. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s16-tc009"></a>
### LPB2-S16-TC009 — Đọc URL nội dung có fallback và giới hạn

- Ưu tiên: **P1**; yêu cầu `R16`; fixture **FAI**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `UI+HTTP+STUB`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FAI theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Brief QA, provider stub ba gợi ý, snapshot/usage/credit test baseline; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Dùng HTTPstub thuộc run trả nội dung hợp lệ,404 và timeout; Generate từ brief QA | Thông tin nguồn/ảnh được giải thích, fallback dùng brief không bịa đã đọc thành công; không đổi layout khi chỉ đọc | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: URL result, import notes, brief/proposal and unchanged draft. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s16-tc010"></a>
### LPB2-S16-TC010 — Page Doctor xem báo cáo không sửa nháp

- Ưu tiên: **P0**; yêu cầu `R16`; fixture **FBASE**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `UI+HTTP+STUB`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Chạy Doctor với stub findings rồi chỉ xem/đóng | Không apply patch khi chưa chọn Apply;spec/revision/history giữS0 | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: doctor findings, zero mutation and stored spec. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s16-tc011"></a>
### LPB2-S16-TC011 — Page Doctor Apply có Undo và đúng scope

- Ưu tiên: **P0**; yêu cầu `R16`; fixture **FBASE**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `UI+HTTP+STUB`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Chọn patch được UI hỗ trợ, từ báo cáo baseline, Apply rồi Undo | Chỉ field/patch được chọn thay đổi, không đổi Form/tenant/ID;Undo trả bản trước Apply | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: patch ledger, before/after spec and Undo key. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s16-tc012"></a>
### LPB2-S16-TC012 — Doctor Apply gặp stale draft

- Ưu tiên: **P0**; yêu cầu `R16`; fixture **FNET**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `UI+HTTP+STUB`.
- Oracle: O-I, O-S, O-X; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-api, landing-page-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FNET theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Serverrev10, local/remote edit và receipt/barrier đúng kịch bản; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Chạy Doctor ở revision 10; sửa draft thành revision 11 rồi Apply findings cũ qua luồng hiện có | Không đè nháp mới; báo conflict/retry/review theo contract, không loop request vô hạn | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: base/current revision, HTTPerrors/retry count and final data. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-X; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |


<a id="s17"></a>
## S17 — Validation, quyền và giới hạn dữ liệu

Nguồn: E25, E26, E41, E42 trong [SOURCE-REVIEW](SOURCE-REVIEW.md) + [SOURCE-INDEX](SOURCE-INDEX.json).

<a id="lpb2-s17-tc001"></a>
### LPB2-S17-TC001 — Biên 79/80 ở mọi đường chèn hiện có

- Ưu tiên: **P0**; yêu cầu `R17`; fixture **F79**; môi trường `ENV-DB`; lớp `CONTRACT+HTTP+DB`.
- Oracle: O-I, O-X, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-p0, landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed F79 theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 79 block hợp lệ, ID set cũ được lưu; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từng Title/Paragraph/List/Button/Group/Box/Form/Media/Block/Section/Paste/Duplicate; thêm1 ở79 rồi thử81 ở80 | Lần hợp lệ đến80 giữ toàn bộ ID cũ; vượt 80 từ chối atomic, không slice mất nội dung phía cuối | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: per-command IDs/counts, error and unchanged old block hash. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-X, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s17-tc002"></a>
### LPB2-S17-TC002 — Thao tác nhiều block vượt limit phải nguyên tử

- Ưu tiên: **P0**; yêu cầu `R17`; fixture **F79**; môi trường `ENV-DB`; lớp `CONTRACT+HTTP+DB`.
- Oracle: O-I, O-X, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-p0, landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed F79 theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 79 block hợp lệ, ID set cũ được lưu; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Ở79 thử duplicate/import/paste bundle có2 hoặc 3 block | Từ chối toàn transaction, vẫn79; không chèn một phần hoặc cắt block cũ để đủ80 | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: command delta, old ID set and payload. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-X, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s17-tc003"></a>
### LPB2-S17-TC003 — ID block Row Column trùng bị từ chối

- Ưu tiên: **P0**; yêu cầu `R17`; fixture **FBASE**; môi trường `ENV-DB`; lớp `CONTRACT+HTTP+DB`.
- Oracle: O-I, O-X, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-p0, landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Raw draft chứa duplicate block ID, Row ID, Column ID; iteration trùng sau sanitize | INVALID_LAYOUT_SPEC/validation rõ trước ghi; không đổi ID âm thầm làm sai reference | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: validation errors, HTTP/body and stored graph. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-X, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s17-tc004"></a>
### LPB2-S17-TC004 — Biên độ dài ID40 và60

- Ưu tiên: **P0**; yêu cầu `R17`; fixture **FBASE**; môi trường `ENV-DB`; lớp `CONTRACT+HTTP+DB`.
- Oracle: O-I, O-X, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-p0, landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Unit/HTTP thử Row ID40/41, Column ID60/61 và ký tự không hợp lệ | Trong biên hợp lệ và refs đúng được giữ; vượt biên bị validation từ chối trước ghi, không tạo collision bằng truncate | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: raw/normalized IDs, integrity result, DB key. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-X, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s17-tc005"></a>
### LPB2-S17-TC005 — Dangling và tham chiếu khác Section

- Ưu tiên: **P0**; yêu cầu `R17`; fixture **FNEST**; môi trường `ENV-DB`; lớp `CONTRACT+HTTP+DB`.
- Oracle: O-I, O-X, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-p0, landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FNEST theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/1 Section/3 Row nhiều cấp, parent/reference đúng TEST-DATA; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Gửi sectionId, rowId, colId thiếu hoặc thuộc Section khác với fixture hợp lệ giữ ở server | Không chấp nhận orphan/cross-owner; bản gốc giữ nguyên và có lỗi định vị field | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: validation paths, HTTP and persisted references. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-X, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s17-tc006"></a>
### LPB2-S17-TC006 — Cycle trong Row con không treo renderer

- Ưu tiên: **P0**; yêu cầu `R17`; fixture **FNEST**; môi trường `ENV-DB`; lớp `CONTRACT+HTTP+DB`.
- Oracle: O-I, O-X, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-p0, landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FNEST theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/1 Section/3 Row nhiều cấp, parent/reference đúng TEST-DATA; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Unitfixture parentColId tạo vòng2/3 Row; thử load/API theo lớp phù hợp | API từ chối graph lỗi; renderer có guard không stackoverflow/treo nếu fixture lỗi lọt tới UI | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: validation, recursion guard, render error and timeout. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-X, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s17-tc007"></a>
### LPB2-S17-TC007 — Draft thiếu blocks không xóa dữ liệu

- Ưu tiên: **P0**; yêu cầu `R17`; fixture **FBASE**; môi trường `ENV-DB`; lớp `CONTRACT+HTTP+DB`.
- Oracle: O-I, O-X, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-p0, landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | POST autosave draftSpec={} trên page có 5 block, và payload thiếu draftSpec | 400DRAFT_SPEC_INCOMPLETE hoặc DTOvalidation tương ứng;5 block cũ còn | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: HTTP/code, DB snapshot and page reload. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-X, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s17-tc008"></a>
### LPB2-S17-TC008 — Không đăng nhập không đọc ghi page

- Ưu tiên: **P0**; yêu cầu `R17`; fixture **FSEC**; môi trường `ENV-DB`; lớp `CONTRACT+HTTP+DB`.
- Oracle: O-I, O-X, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-p0, landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FSEC theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Tenant/user/page/media/form A/B, quyền và archived status theo manifest; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | GET/UPDATE/AUTOSAVE/PUBLISH/VERSION/MEDIA không có session trong ENV-DB | 401 từ auth guard; không dữ liệu hoặc mutation được thực hiện | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: HTTP responses, side-effect counters and DB diff. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-X, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s17-tc009"></a>
### LPB2-S17-TC009 — Không đọc ghi page tenant khác

- Ưu tiên: **P0**; yêu cầu `R17`; fixture **FSEC**; môi trường `ENV-DB`; lớp `CONTRACT+HTTP+DB`.
- Oracle: O-I, O-X, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-p0, landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FSEC theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Tenant/user/page/media/form A/B, quyền và archived status theo manifest; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | UserB gọi pageA qua các route Builder với ID thật của A trong DBtest | 404 theo assertPage/owner contract, không lộ spec/media/history hoặc ghi vàoA | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: request identity, response payload and tenant baselines. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-X, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s17-tc010"></a>
### LPB2-S17-TC010 — Permission theo vai trò editor/admin

- Ưu tiên: **P0**; yêu cầu `R17`; fixture **FSEC**; môi trường `ENV-DB`; lớp `CONTRACT+HTTP+DB`.
- Oracle: O-I, O-X, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-p0, landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FSEC theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Tenant/user/page/media/form A/B, quyền và archived status theo manifest; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | User thiếu quyền sửa thử mutation; user thường thử upload/publish/restore template hệ thống | Bị từ chối theo guard/service; admin hợp lệ vẫn làm được trên fixtures của run | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: permission matrix, HTTP and unchanged records. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-X, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s17-tc011"></a>
### LPB2-S17-TC011 — Archived chỉ xem hoặc duplicate để sửa

- Ưu tiên: **P0**; yêu cầu `R17`; fixture **FSEC**; môi trường `ENV-DB`; lớp `CONTRACT+HTTP+DB`.
- Oracle: O-I, O-X, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-p0, landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FSEC theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Tenant/user/page/media/form A/B, quyền và archived status theo manifest; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Mở page Archived rồi directupdate/autosave/publish | Mutation400 theo assertMutable; duplicate hợp lệ tạo bản độc lập nếu UI cho phép, bản archived giữ nguyên | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: status, HTTP messages and duplicate source integrity. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-X, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s17-tc012"></a>
### LPB2-S17-TC012 — API upload policy không chỉ tin frontend

- Ưu tiên: **P0**; yêu cầu `R17`; fixture **FMEDIA**; môi trường `ENV-DB`; lớp `CONTRACT+HTTP+DB`.
- Oracle: O-I, O-X, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-p0, landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FMEDIA theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Asset hash/MIME/dimensions/byte theo TEST-DATA; page/target hợp lệ trong mỗi iteration; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | DirectAPI upload bytes/MIME sai,10MiB+1 image và 25 MiB+1background khi quota đủ | Validation từ chối đúng profile; không URL thành công hoặc file/job/quota thất thoát | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: policy version, HTTP, upload paths and usage counts. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-X, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s17-tc013"></a>
### LPB2-S17-TC013 — Nội dung HTML URL CSS chỉ trong phạm vi cho phép

- Ưu tiên: **P0**; yêu cầu `R17`; fixture **FPACK**; môi trường `ENV-DB`; lớp `CONTRACT+HTTP+DB`.
- Oracle: O-I, O-X, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-p0, landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPACK theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Pack/HTML tự sở hữu, archive manifest/hash; template/tenant admin test riêng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Dùng script marker, URL scheme bị cấm, CSS gây tràn trongfixture test qua import/control hiện có | Sanitizer/scope hiện hành giữ an toàn, không code tùyý chạy trong dashboard; text hợp lệ còn | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: sanitized output, marker/network counters and shell CSS. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-X, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s17-tc014"></a>
### LPB2-S17-TC014 — Serialize giữ trường hiện có cần thiết

- Ưu tiên: **P0**; yêu cầu `R17`; fixture **FBASE**; môi trường `ENV-DB`; lớp `CONTRACT+HTTP+DB`.
- Oracle: O-I, O-X, O-S; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-p0, landing-page-api (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Round-trip spec có Row con, responsive, group, TextBox, FormCRM, chatbot, motion, SEO và HTML tương ứng | Các trường được contract hiện tại hỗ trợ giữ đúng; không strip layout/IDs vì editor/API dùng version khác | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: field-by-field normalized snapshots, schema/version/source hashes. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-X, O-S; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |


<a id="s18"></a>
## S18 — Độ mượt, hiệu năng và session ổn định

Nguồn: E09, E10, E43 trong [SOURCE-REVIEW](SOURCE-REVIEW.md) + [SOURCE-INDEX](SOURCE-INDEX.json).

<a id="lpb2-s18-tc001"></a>
### LPB2-S18-TC001 — Đo pointer đến visual khi drag

- Ưu tiên: **P1**; yêu cầu `R18`; fixture **FBASE**; môi trường `ENV-RELEASE+ISOLATED-API`; lớp `PERF+SOAK`.
- Oracle: O-I, O-S, O-C, O-PERF; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-RELEASE+ISOLATED-API; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Theo O-PERF tại TEST-DESIGN:30 gesture×2s, máy chuẩn, nativepointer | p95≤50ms và không freeze >200ms; rect/model cuối đúng đích | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: timestamped pointer/frame/rect trace, p50/p95/max. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-C, O-PERF; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-PERF.** Dừng trace/rAF/listener/observer/instrumentation; đóng tài nguyên test; đối chiếu runtime/heap/listener baseline.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s18-tc002"></a>
### LPB2-S18-TC002 — Frame interval khi kéo trên trang80 block

- Ưu tiên: **P1**; yêu cầu `R18`; fixture **F80**; môi trường `ENV-RELEASE+ISOLATED-API`; lớp `PERF+SOAK`.
- Oracle: O-I, O-S, O-C, O-PERF; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-RELEASE+ISOLATED-API; seed F80 theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 80 block/20 Section/20 Row/60 child; nếu action chỉ định F79 phải seed đúng79; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Sauwarmup đo 30 drag tại F80, giữ tải nền theo profile đã chốt | p95 frame≤50ms, không stall>200ms hoặc missdrop; không gọi ảnh tĩnh là smooth evidence | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: rAF intervals, long tasks, trace and final IDs. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-C, O-PERF; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-PERF.** Dừng trace/rAF/listener/observer/instrumentation; đóng tài nguyên test; đối chiếu runtime/heap/listener baseline.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s18-tc003"></a>
### LPB2-S18-TC003 — Commit sau pointerup

- Ưu tiên: **P1**; yêu cầu `R18`; fixture **FBASE**; môi trường `ENV-RELEASE+ISOLATED-API`; lớp `PERF+SOAK`.
- Oracle: O-I, O-S, O-C, O-PERF; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-RELEASE+ISOLATED-API; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đo 30 lần move/resize/splitter từ pointerup đến DOM/spec ổn định | p95≤200ms, mỗi gesture1commit mutation và đúng endpoint | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: pointerup/commit marks, transaction IDs and final rect. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-C, O-PERF; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-PERF.** Dừng trace/rAF/listener/observer/instrumentation; đóng tài nguyên test; đối chiếu runtime/heap/listener baseline.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s18-tc004"></a>
### LPB2-S18-TC004 — Selection latency trên cây lớn

- Ưu tiên: **P1**; yêu cầu `R18`; fixture **F80**; môi trường `ENV-RELEASE+ISOLATED-API`; lớp `PERF+SOAK`.
- Oracle: O-I, O-S, O-C, O-PERF; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-RELEASE+ISOLATED-API; seed F80 theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 80 block/20 Section/20 Row/60 child; nếu action chỉ định F79 phải seed đúng79; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Sauwarmup chọn 30 node ở đầu/giữa/cuối page80 block | p95≤300ms, không mẫu>1500ms; Inspector chọn đúng field | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: selection timestamps, visible target and latency samples. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-C, O-PERF; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-PERF.** Dừng trace/rAF/listener/observer/instrumentation; đóng tài nguyên test; đối chiếu runtime/heap/listener baseline.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s18-tc005"></a>
### LPB2-S18-TC005 — Cold và warm open tách riêng

- Ưu tiên: **P1**; yêu cầu `R18`; fixture **F80**; môi trường `ENV-RELEASE+ISOLATED-API`; lớp `PERF+SOAK`.
- Oracle: O-I, O-S, O-C, O-PERF; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-RELEASE+ISOLATED-API; seed F80 theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 80 block/20 Section/20 Row/60 child; nếu action chỉ định F79 phải seed đúng79; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | 10 lần cold,10 lần warm với API≤200ms, media/fonts localfixture | Warm≤3s;coldF80≤15s theo mục tiêu; không trao đổi dữ liệu cũ giữa lầnmở | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: navigation/render marks, network, dataset and browser cache state. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-C, O-PERF; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-PERF.** Dừng trace/rAF/listener/observer/instrumentation; đóng tài nguyên test; đối chiếu runtime/heap/listener baseline.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s18-tc006"></a>
### LPB2-S18-TC006 — Drag trên máy CPU chậm

- Ưu tiên: **P1**; yêu cầu `R18`; fixture **FNEST**; môi trường `ENV-RELEASE+ISOLATED-API`; lớp `PERF+SOAK`.
- Oracle: O-I, O-S, O-C, O-PERF; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-RELEASE+ISOLATED-API; seed FNEST theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/1 Section/3 Row nhiều cấp, parent/reference đúng TEST-DATA; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | CPUthrottle×4 cùng dataset/profile,30 gesture | p95 pointer→visual≤100ms; không crash hoặc sai cấu trúc; ghi rõ mô phỏng không phải máy vật lý | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: throttle setting, frame/latency and model validation. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-C, O-PERF; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-PERF.** Dừng trace/rAF/listener/observer/instrumentation; đóng tài nguyên test; đối chiếu runtime/heap/listener baseline.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s18-tc007"></a>
### LPB2-S18-TC007 — Soak200 mutation không sai dữ liệu

- Ưu tiên: **P0**; yêu cầu `R18`; fixture **FBASE**; môi trường `ENV-RELEASE+ISOLATED-API`; lớp `PERF+SOAK`.
- Oracle: O-I, O-S, O-C, O-PERF; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-RELEASE+ISOLATED-API; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Ledger200add/edit/move/resize/undo/delete theo chuỗi xác định, giữ dưới 80 block | Mỗi checkpoint khớp expected ledger;0 mất ID/orphan/consoleerror/crash, cleanup được xác minh | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: operation ledger, checkpoint spec hashes and error log. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-C, O-PERF; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-PERF.** Dừng trace/rAF/listener/observer/instrumentation; đóng tài nguyên test; đối chiếu runtime/heap/listener baseline.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s18-tc008"></a>
### LPB2-S18-TC008 — Rò handler sau vào ra editor

- Ưu tiên: **P1**; yêu cầu `R18`; fixture **FBASE**; môi trường `ENV-RELEASE+ISOLATED-API`; lớp `PERF+SOAK`.
- Oracle: O-I, O-S, O-C, O-PERF; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-RELEASE+ISOLATED-API; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Vào/ra 20 lần, mở/đóng panel/modal 50 lần rồi thực hiện 1 drag+1click | Không duplicatehandler/action; listener/observer/DOM tạm về baseline phù hợp sau idle | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: handler/action counts, observer/listener baselines. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-C, O-PERF; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-PERF.** Dừng trace/rAF/listener/observer/instrumentation; đóng tài nguyên test; đối chiếu runtime/heap/listener baseline.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s18-tc009"></a>
### LPB2-S18-TC009 — Heap sau session dài

- Ưu tiên: **P1**; yêu cầu `R18`; fixture **F80**; môi trường `ENV-RELEASE+ISOLATED-API`; lớp `PERF+SOAK`.
- Oracle: O-I, O-S, O-C, O-PERF; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-RELEASE+ISOLATED-API; seed F80 theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 80 block/20 Section/20 Row/60 child; nếu action chỉ định F79 phải seed đúng79; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Lặp 200 mutation, idle vàGC theo công cụ hỗ trợ; soheap sauwarmup | Delta≤max20%/20MiB theo thiết kế; nếu không đo được thì BLOCKED_METRIC, không PASS suy đoán | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: heap snapshots, GC availability and measurement window. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-C, O-PERF; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-PERF.** Dừng trace/rAF/listener/observer/instrumentation; đóng tài nguyên test; đối chiếu runtime/heap/listener baseline.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s18-tc010"></a>
### LPB2-S18-TC010 — Chỉnh tiếp khi mạng 2s và offline

- Ưu tiên: **P0**; yêu cầu `R18`; fixture **FNET**; môi trường `ENV-RELEASE+ISOLATED-API`; lớp `PERF+SOAK`.
- Oracle: O-I, O-S, O-C, O-PERF; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-RELEASE+ISOLATED-API; seed FNET theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Serverrev10, local/remote edit và receipt/barrier đúng kịch bản; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Tạo 50 edit xenNET2/NET-OFF rồi reconnect, chờ queue ACK | UIcòn dùng được; bản cuối lưu đúng ledger, không treo vô hạn/ghiđè; không backlog request không giới hạn | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: edit/save queue timeline, final GET and errors. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-C, O-PERF; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-PERF.** Dừng trace/rAF/listener/observer/instrumentation; đóng tài nguyên test; đối chiếu runtime/heap/listener baseline.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s18-tc011"></a>
### LPB2-S18-TC011 — Scroll zoom panel không tạo layout thrash

- Ưu tiên: **P1**; yêu cầu `R18`; fixture **FBASE**; môi trường `ENV-RELEASE+ISOLATED-API`; lớp `PERF+SOAK`.
- Oracle: O-I, O-S, O-C, O-PERF; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-RELEASE+ISOLATED-API; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Scroll 10 vòng trang dài, xen đổi device/panelmode theo luồng hợp lệ | Không observerloop/forcedlayoutstorm gây freeze; spec chỉ đổi ở mutation chủ đích | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: long-task/layout trace, observer errors and spec diffs. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-C, O-PERF; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-PERF.** Dừng trace/rAF/listener/observer/instrumentation; đóng tài nguyên test; đối chiếu runtime/heap/listener baseline.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s18-tc012"></a>
### LPB2-S18-TC012 — Cancel pointer và unmount dọn sạch

- Ưu tiên: **P0**; yêu cầu `R18`; fixture **FNEST**; môi trường `ENV-RELEASE+ISOLATED-API`; lớp `PERF+SOAK`.
- Oracle: O-I, O-S, O-C, O-PERF; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-RELEASE+ISOLATED-API; seed FNEST theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/1 Section/3 Row nhiều cấp, parent/reference đúng TEST-DATA; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Trongfree drag/splitter/resize, phát pointercancel/lostcapture hoặc rời trang có kiểm soát | Không kẹt global drag/cursor; không latecommit vào page khác; listeners/capture được giải phóng | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: global attributes, capture state, post-unmount errors. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-C, O-PERF; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-PERF.** Dừng trace/rAF/listener/observer/instrumentation; đóng tài nguyên test; đối chiếu runtime/heap/listener baseline.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s18-tc013"></a>
### LPB2-S18-TC013 — Ảnh tải chậm không làm jump sai đích

- Ưu tiên: **P1**; yêu cầu `R18`; fixture **FMEDIA**; môi trường `ENV-RELEASE+ISOLATED-API`; lớp `PERF+SOAK`.
- Oracle: O-I, O-S, O-C, O-PERF; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-RELEASE+ISOLATED-API; seed FMEDIA theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Asset hash/MIME/dimensions/byte theo TEST-DATA; page/target hợp lệ trong mỗi iteration; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Ảnh decode 2s trongRow con; bắt drag trước decode rồi thả saudecode | Geometry/target cập nhật hợp lệ hoặc cancel rõ; không drop sang Column khác vì rect cache cũ | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: decode/layout shifts, pointer/target trace and saved placement. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-C, O-PERF; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-PERF.** Dừng trace/rAF/listener/observer/instrumentation; đóng tài nguyên test; đối chiếu runtime/heap/listener baseline.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s18-tc014"></a>
### LPB2-S18-TC014 — Hiệu ứng không cản input hay kéo

- Ưu tiên: **P1**; yêu cầu `R18`; fixture **FBASE**; môi trường `ENV-RELEASE+ISOLATED-API`; lớp `PERF+SOAK`.
- Oracle: O-I, O-S, O-C, O-PERF; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: landing-page-phase1-ui (`CANDIDATE_PARTIAL_UNVERIFIED`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-RELEASE+ISOLATED-API; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Bật motion 11 theo manifest, cuộn/replay rồi sửa text/drag ở phần vừa hiện | Không lớp tương tác vô hình hoặc transformscale sai target; metrics đạt profile đã chốt; mode giảm chuyển động đọc được | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: computed transforms, hit testing, timing and input/drag outcomes. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-S, O-C, O-PERF; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-PERF.** Dừng trace/rAF/listener/observer/instrumentation; đóng tài nguyên test; đối chiếu runtime/heap/listener baseline.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |


<a id="s19"></a>
## S19 — UX, khả năng truy cập và người ít quen công nghệ

Nguồn: E02, E03, E44 trong [SOURCE-REVIEW](SOURCE-REVIEW.md) + [SOURCE-INDEX](SOURCE-INDEX.json).

<a id="lpb2-s19-tc001"></a>
### LPB2-S19-TC001 — Người mới tìm và chọn đúng Section

- Ưu tiên: **P1**; yêu cầu `R19`; fixture **FUX**; môi trường `ENV-UX`; lớp `MANUAL-UX`.
- Oracle: O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UX; seed FUX theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | P01..P05, context/fixture độc lập, task giống nhau và chưa trợ giúp; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | 5 người P01..P05 làm U01, chỉ đọc mục tiêu Chọn phần Giới thiệu để sửa | Ít nhất4/5 tự hoàn thành đúng Section không trợ giúp; không click nhầm gây mất dữ liệu | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: success/time/misclick/help per participant và video. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UX.** Lưu evidence vô danh; dọn context và dữ liệu test theo CL-UI/CL-DB tương ứng; không dữ liệu người thật.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s19-tc002"></a>
### LPB2-S19-TC002 — Người mới tạo Section và hai cột

- Ưu tiên: **P1**; yêu cầu `R19`; fixture **FUX**; môi trường `ENV-UX`; lớp `MANUAL-UX`.
- Oracle: O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UX; seed FUX theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | P01..P05, context/fixture độc lập, task giống nhau và chưa trợ giúp; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | U02: Tạo một phần mới có2 cột bằng nhau từ trang trống | Ít nhất4/5 tự hoàn thành; không phải hiểu CSS/JSON; tổng thời gian và số bước được đo theo mục tiêu UX | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: task completion, selected Row/counts and time. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UX.** Lưu evidence vô danh; dọn context và dữ liệu test theo CL-UI/CL-DB tương ứng; không dữ liệu người thật.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s19-tc003"></a>
### LPB2-S19-TC003 — Người mới thêm chữ trái ảnh phải

- Ưu tiên: **P1**; yêu cầu `R19`; fixture **FUX**; môi trường `ENV-UX`; lớp `MANUAL-UX`.
- Oracle: O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UX; seed FUX theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | P01..P05, context/fixture độc lập, task giống nhau và chưa trợ giúp; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | U03: Đặt T1 bên trái và ảnh fixture bên phải, không đọc hộ đường bấm | Ít nhất4/5 chèn đúng cột bằng controls hiện có; không phải kéo chính xác mới làm được | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: target/IDs, assistance count, video and final screenshot. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UX.** Lưu evidence vô danh; dọn context và dữ liệu test theo CL-UI/CL-DB tương ứng; không dữ liệu người thật.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s19-tc004"></a>
### LPB2-S19-TC004 — Người mới chia nhỏ cột đã có

- Ưu tiên: **P1**; yêu cầu `R19`; fixture **FUX**; môi trường `ENV-UX`; lớp `MANUAL-UX`.
- Oracle: O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UX; seed FUX theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | P01..P05, context/fixture độc lập, task giống nhau và chưa trợ giúp; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | U04: Chia cột phải thành 2 ô nhỏ rồi thêm Text vào ô thứ 2 | Ít nhất4/5 hiểu đúng chia trong cột, không phá 2 cột cha; không mất ảnh/nội dung | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: parent/child structure, errors, time/help. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UX.** Lưu evidence vô danh; dọn context và dữ liệu test theo CL-UI/CL-DB tương ứng; không dữ liệu người thật.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s19-tc005"></a>
### LPB2-S19-TC005 — Người mới sửa text và thay ảnh

- Ưu tiên: **P1**; yêu cầu `R19`; fixture **FUX**; môi trường `ENV-UX`; lớp `MANUAL-UX`.
- Oracle: O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UX; seed FUX theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | P01..P05, context/fixture độc lập, task giống nhau và chưa trợ giúp; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | U05: Đổi T1 thành QA, thay ảnh đích thành portrait bằng click/menu | Ít nhất4/5 chọn đúng field/ảnh; không kéo Element vì muốn sửa chữ; target khác giữ nguyên | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: caret/selection, image map, participant error log. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UX.** Lưu evidence vô danh; dọn context và dữ liệu test theo CL-UI/CL-DB tương ứng; không dữ liệu người thật.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s19-tc006"></a>
### LPB2-S19-TC006 — Người mới phục hồi xóa nhầm

- Ưu tiên: **P0**; yêu cầu `R19`; fixture **FUX**; môi trường `ENV-UX+ENV-DB`; lớp `MANUAL-UX`.
- Oracle: O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UX+ENV-DB; seed FUX theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | P01..P05, context/fixture độc lập, task giống nhau và chưa trợ giúp; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | U06: Xóa một Element được chỉ định rồi tìm cách phục hồi bằng Undo | 100% không mất dữ liệu sau phục hồi; ghi số người tự tìm được và thời gian; không nhờ restore DB | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: before/deleted/restored IDs, task success/help. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UX.** Lưu evidence vô danh; dọn context và dữ liệu test theo CL-UI/CL-DB tương ứng; không dữ liệu người thật.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s19-tc007"></a>
### LPB2-S19-TC007 — Người mới hiểu chỉnh Mobile riêng

- Ưu tiên: **P1**; yêu cầu `R19`; fixture **FUX**; môi trường `ENV-UX`; lớp `MANUAL-UX`.
- Oracle: O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UX; seed FUX theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | P01..P05, context/fixture độc lập, task giống nhau và chưa trợ giúp; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | U07: XemMobile, chỉnh thuộc tính override được hỗtrợ, quayDesktop | Ít nhất4/5 tự làm được; Desktop không bị đổi ngoài ý định; biết mode đang xem | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: device/override state, before/after Desktop, task metrics. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UX.** Lưu evidence vô danh; dọn context và dữ liệu test theo CL-UI/CL-DB tương ứng; không dữ liệu người thật.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s19-tc008"></a>
### LPB2-S19-TC008 — Người mới lưu mở lại và publish test

- Ưu tiên: **P0**; yêu cầu `R19`; fixture **FUX**; môi trường `ENV-UX+ENV-DB`; lớp `MANUAL-UX`.
- Oracle: O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UX+ENV-DB; seed FUX theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | P01..P05, context/fixture độc lập, task giống nhau và chưa trợ giúp; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | U08: Lưu, mởlại, Publishpath sandbox rồi mở trang công khai | 100% không đánh đồng lỗi lưu với thành công; dữ liệu khớp; ít nhất4/5 tự hoàn thành luồng | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: ACK, public content, task completion and comprehension. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UX.** Lưu evidence vô danh; dọn context và dữ liệu test theo CL-UI/CL-DB tương ứng; không dữ liệu người thật.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s19-tc009"></a>
### LPB2-S19-TC009 — Nút chính và nội dung không bị cắt

- Ưu tiên: **P1**; yêu cầu `R19`; fixture **FBASE**; môi trường `ENV-UX`; lớp `MANUAL-UX`.
- Oracle: O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UX; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Panel320px, window1366×768, browserzoom100/125/150%; kiểm nhãn, nút Lưu/Add/đóng | Không horizontaloverflow>1px hoặc nút chính bị che; hitarea mục tiêu≥44×44px hoặc ghiUXissue | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: rect/scroll sizes, hit areas and screenshots. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UX.** Lưu evidence vô danh; dọn context và dữ liệu test theo CL-UI/CL-DB tương ứng; không dữ liệu người thật.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s19-tc010"></a>
### LPB2-S19-TC010 — Dùng bàn phím trên control hiện có

- Ưu tiên: **P1**; yêu cầu `R19`; fixture **FBASE**; môi trường `ENV-UX`; lớp `MANUAL-UX`.
- Oracle: O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UX; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Tab/ShiftTab/Enter/Space/Escape qua rail, treebuttons, picker, Inspector và dialog | Mọi control tương tác hiện có có focus/nhãn và kích hoạt được; không trap mất đường thoát; không yêu cầu tính năng mới | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: focus order, accessible names and keyboard effects. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UX.** Lưu evidence vô danh; dọn context và dữ liệu test theo CL-UI/CL-DB tương ứng; không dữ liệu người thật.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s19-tc011"></a>
### LPB2-S19-TC011 — Thông báo lỗi dễ hiểu có hướng xử lý

- Ưu tiên: **P1**; yêu cầu `R19`; fixture **FNET**; môi trường `ENV-UX`; lớp `MANUAL-UX`.
- Oracle: O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UX; seed FNET theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Serverrev10, local/remote edit và receipt/barrier đúng kịch bản; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Cho401/500/offline/conflict/target khóa, hỏi5 người bước tiếp theo | Ít nhất4/5 nhận ra lưu chưa thành công và chọn đúng retry/tải bản mới/đổi đích; không raw stack trace cheUI | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: message text, choices, comprehension score and video. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UX.** Lưu evidence vô danh; dọn context và dữ liệu test theo CL-UI/CL-DB tương ứng; không dữ liệu người thật.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s19-tc012"></a>
### LPB2-S19-TC012 — Touch và click thay cho kéo khó

- Ưu tiên: **P1**; yêu cầu `R19`; fixture **FUX**; môi trường `ENV-UX`; lớp `MANUAL-UX`.
- Oracle: O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UX; seed FUX theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | P01..P05, context/fixture độc lập, task giống nhau và chưa trợ giúp; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Trên điện thoại/drawer, U03 bằng + và picker; thử pointer gesture đã hỗ trợ | Hoàn thành được bằng click/menu hiện có; không bắt HTML5 drag desktop trên mobile nếu chưa hỗtrợ; không cuộn trang vô ý khi bấm | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: device input, action count, touch/scroll trace. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UX.** Lưu evidence vô danh; dọn context và dữ liệu test theo CL-UI/CL-DB tương ứng; không dữ liệu người thật.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s19-tc013"></a>
### LPB2-S19-TC013 — Nhãn icon và đích chèn được hiểu

- Ưu tiên: **P1**; yêu cầu `R19`; fixture **FUX**; môi trường `ENV-UX`; lớp `MANUAL-UX`.
- Oracle: O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UX; seed FUX theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | P01..P05, context/fixture độc lập, task giống nhau và chưa trợ giúp; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Không hướng dẫn, yêu cầu 5 người nói đích của +Section, +Row, +Column và các icon đang hiện | Ít nhất4/5 hiểu đúng mỗi hành động chính; tooltip/focus giúp nhận biết, menu kỹ thuật không bắt buộc cho task cơ bản | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: participant answers, labels/tooltips and wrong-target count. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UX.** Lưu evidence vô danh; dọn context và dữ liệu test theo CL-UI/CL-DB tương ứng; không dữ liệu người thật.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s19-tc014"></a>
### LPB2-S19-TC014 — Phân biệt nháp preview và public

- Ưu tiên: **P1**; yêu cầu `R19`; fixture **FPUB**; môi trường `ENV-UX+ENV-DB`; lớp `MANUAL-UX`.
- Oracle: O-I, O-C; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-UX+ENV-DB; seed FPUB theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Draft DRAFT-11, public PUBLIC-10, version1/2 và revision baseline rõ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Hiện DRAFT-11trongBuilder/preview, PUBLIC-10 ở live, hỏi người dùng bản khách đang thấy | Ít nhất4/5 phân biệt đúng trước Publish; chỉ thao tác Publish mới đổi bản công khai; không false-success | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: answers, UI labels, draft/public snapshots. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-C; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-UX.** Lưu evidence vô danh; dọn context và dữ liệu test theo CL-UI/CL-DB tương ứng; không dữ liệu người thật.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |


<a id="s20"></a>
## S20 — Xung đột chéo tính năng và race

Nguồn: E01, E08, E20, E23, E25 trong [SOURCE-REVIEW](SOURCE-REVIEW.md) + [SOURCE-INDEX](SOURCE-INDEX.json).

<a id="lpb2-s20-tc001"></a>
### LPB2-S20-TC001 — C01 Inline-edit đối đầu drag-armed

- Ưu tiên: **P0**; yêu cầu `R20`; fixture **FTEXT**; môi trường `ENV-DB`; lớp `UI+HTTP+DB+FAULT`.
- Oracle: O-I, O-D, O-H, O-S, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FTEXT theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FBASE với T1..T5 và style/size/field baseline cụ thể; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Pointerdown vào text để đặt caret, di3px, gõIME, rồi chọn handle kéo trong lần riêng | Click/gõ không move; chỉ handle/gesture hợp lệ khởi động drag; mỗi event chain một ý định | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: input/drag state timeline, rect and text diffs. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H, O-S, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s20-tc002"></a>
### LPB2-S20-TC002 — C02 Resize text đối đầu Section resize

- Ưu tiên: **P0**; yêu cầu `R20`; fixture **FTEXT**; môi trường `ENV-DB`; lớp `UI+HTTP+DB+FAULT`.
- Oracle: O-I, O-D, O-H, O-S, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FTEXT theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FBASE với T1..T5 và style/size/field baseline cụ thể; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Text nằm sát đáy Section, kéo Text s-handle40px rồi Section đáy 60 px | Mỗi gesture chỉ đổi đúng height target, không doublecommit/tăng font hoặc kéo ancestor | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: event target/capture, two rect deltas and history. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H, O-S, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s20-tc003"></a>
### LPB2-S20-TC003 — C03 Splitter đối đầu free transform

- Ưu tiên: **P0**; yêu cầu `R20`; fixture **FNEST**; môi trường `ENV-DB`; lớp `UI+HTTP+DB+FAULT`.
- Oracle: O-I, O-D, O-H, O-S, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FNEST theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/1 Section/3 Row nhiều cấp, parent/reference đúng TEST-DATA; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | FreeElement sát đường splitter, thử drag từng handle từ rect riêng | Splitter sửa spanpair; freehandle sửa tọađộ free; không đồng thời sửa cả2 | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: gesture owner, spans/freeLayout and commits. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H, O-S, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s20-tc004"></a>
### LPB2-S20-TC004 — C04 Đổi panel và scale giữa drag

- Ưu tiên: **P0**; yêu cầu `R20`; fixture **FBASE**; môi trường `ENV-DB`; lớp `UI+HTTP+DB+FAULT`.
- Oracle: O-I, O-D, O-H, O-S, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Đang drag qua cA2, mở/đóng panel hoặc resizewindow làm canvasrefit rồi tiếp tục thả | Recompute tọađộ theo scale hiện tại hoặc cancel rõ; không silent drop sang Column khác | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: scale timeline, pointer→canvas mapping and final target. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H, O-S, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s20-tc005"></a>
### LPB2-S20-TC005 — C05 Drop mở picker đối đầu focus trap

- Ưu tiên: **P0**; yêu cầu `R20`; fixture **FBASE**; môi trường `ENV-DB`; lớp `UI+HTTP+DB+FAULT`.
- Oracle: O-I, O-D, O-H, O-S, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FBASE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/2 Section, rA6/6, cA1=[tA,bA],cA2=[tB]; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Drag Text/Form từ drawer, mở picker sauDrop rồi nh ấn Escape/chọn preset | Đúng 1 picker, drawerreleasefocus đúng; không ghost click/nhiều overlay hoặc chặn canvas sauclose | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: focus/overlay/event sequence and insert count. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H, O-S, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s20-tc006"></a>
### LPB2-S20-TC006 — C06 Upload response sau khi xóa target

- Ưu tiên: **P0**; yêu cầu `R20`; fixture **FMEDIA**; môi trường `ENV-DB`; lớp `UI+HTTP+DB+FAULT`.
- Oracle: O-I, O-D, O-H, O-S, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FMEDIA theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Asset hash/MIME/dimensions/byte theo TEST-DATA; page/target hợp lệ trong mỗi iteration; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Bắt Replace Image upload2s, xóa ảnh đích rồi chọn ảnh khác trước response | Response cũ không thay ảnh mới/khôi phụ cảnh đã xóa; cleanup assetpending theoownership | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: captured target, late callback, image/asset ledger. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H, O-S, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s20-tc007"></a>
### LPB2-S20-TC007 — C07 Khóa tổ tiên khi group đang di chuyển

- Ưu tiên: **P0**; yêu cầu `R20`; fixture **FLOCK**; môi trường `ENV-DB`; lớp `UI+HTTP+DB+FAULT`.
- Oracle: O-I, O-D, O-H, O-S, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FLOCK theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FNEST với đúng một cấp lock được ghi trong input từng iteration; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Bắt move group chứa tDeep, trước commit khóa cN1R bằng actiontest rồi pointerup | Guard trạng thái mới nhất chặn mutation ở nhánh khóa; không bypass qua group path | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: lock timing, commit guard, per-member layout diff. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H, O-S, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s20-tc008"></a>
### LPB2-S20-TC008 — C08 Xóa Section khi AI và autosave pending

- Ưu tiên: **P0**; yêu cầu `R20`; fixture **FAI**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `UI+HTTP+DB+FAULT`.
- Oracle: O-I, O-D, O-H, O-S, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FAI theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Brief QA, provider stub ba gợi ý, snapshot/usage/credit test baseline; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | NET2 request AI cho tA trong sA, autosave đang bay rồi Delete sA; trả response cũ | Không res ur rect sA hoặc applyAI vào phần khác; bản cuối đã ACK phản ánh Delete; refs không orphan | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: AI/save/delete timeline, final GET and ID set. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H, O-S, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s20-tc009"></a>
### LPB2-S20-TC009 — C09 Undo khi gesture chưa kết thúc

- Ưu tiên: **P0**; yêu cầu `R20`; fixture **FFREE**; môi trường `ENV-DB`; lớp `UI+HTTP+DB+FAULT`.
- Oracle: O-I, O-D, O-H, O-S, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FFREE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 8 block, flow và3 free Element có rect/owner đã đóng băng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Bắt free drag/resize/splitter, nh ấn Ctrl Z trước pointerup rồi nhả chuột | Cancel/flush theo transaction contract một cách nhất quán; latepointerup không áp lại state đã Undo | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: capture/history timeline, final spec and cursor state. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H, O-S, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s20-tc010"></a>
### LPB2-S20-TC010 — C10 Redo sau xử lý conflict không đè server

- Ưu tiên: **P0**; yêu cầu `R20`; fixture **FNET**; môi trường `ENV-DB`; lớp `UI+HTTP+DB+FAULT`.
- Oracle: O-I, O-D, O-H, O-S, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FNET theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Serverrev10, local/remote edit và receipt/barrier đúng kịch bản; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Có history local, remote A11 gây conflict; tải bản mới rồi Redo/các phím cũ | Không dùng base/receipt cũ ghi đè A11; history/dirty theo load mới; mutation kế tiếp hợp lệ | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: history reset, revisions/request IDs and final DB. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H, O-S, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s20-tc011"></a>
### LPB2-S20-TC011 — C11 Giảm preset khi Form picker mở

- Ưu tiên: **P0**; yêu cầu `R20`; fixture **FNEST**; môi trường `ENV-DB`; lớp `UI+HTTP+DB+FAULT`.
- Oracle: O-I, O-D, O-H, O-S, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FNEST theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 5 block/1 Section/3 Row nhiều cấp, parent/reference đúng TEST-DATA; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Mở Form picker từcột sắp bị loại, rồi Apply giảm Row, picker chọn mẫu cũ | Không insert vào ID đã mất; chặn/review đích lại rõ ràng; nội dung đã reparent giữ đủ | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: pending target, reduce preview, picker result and references. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H, O-S, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s20-tc012"></a>
### LPB2-S20-TC012 — C12 Bật preview khi splitter đang kéo

- Ưu tiên: **P0**; yêu cầu `R20`; fixture **FGRID**; môi trường `ENV-DB`; lớp `UI+HTTP+DB+FAULT`.
- Oracle: O-I, O-D, O-H, O-S, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FGRID theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 1 Section/6 Row, W1200,gap24; các Column rỗng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Bắt kéo6/6→8/4, rồi trigger preview qua luồng test trước pointerup | Preview không có gesture/handle active; state commit/cancel rõ một transaction; thoát preview không nhả muộn đè state | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: mode/gesture/history timeline and rendered spans. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H, O-S, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s20-tc013"></a>
### LPB2-S20-TC013 — C13 Autosave cũ gặp restore/publish tab khác

- Ưu tiên: **P0**; yêu cầu `R20`; fixture **FPUB**; môi trường `ENV-DB`; lớp `UI+HTTP+DB+FAULT`.
- Oracle: O-I, O-D, O-H, O-S, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FPUB theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | Draft DRAFT-11, public PUBLIC-10, version1/2 và revision baseline rõ; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | TabArestoreversion hoặc Publish ởbase mới trongkhiTabB giữ autosave cũ; trả response B muộn | Revision/lock đảm bảoB không đè nháp đã restore; public chỉ theo publish hợp lệ; lỗi/conflict rõ | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: transaction/revision order, guard/public snapshots and rejected receipt. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H, O-S, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s20-tc014"></a>
### LPB2-S20-TC014 — C14 Submit Form DOM cũ khi public vừa đổi

- Ưu tiên: **P0**; yêu cầu `R20`; fixture **FFORM**; môi trường `ENV-DB+PROVIDER-STUB`; lớp `UI+HTTP+DB+FAULT`.
- Oracle: O-I, O-D, O-H, O-S, O-P; trạng thái oracle `RESOLVED_BY_USER`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).
- Expected đã được chủ dự án chốt trước execution; xem execution-20261221/CONTRACT-DECISIONS.json.

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB+PROVIDER-STUB; seed FFORM theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | LeadForm fA, 3 field gốc, CTA bForm→#lead-form, CRM tenant A; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Mở public Form version P1, Publish P2 đổi/xóa Form rồi Submit DOMP1 trên DBtest | Nếu Form hoặc cấu hình CRM của Form đã thay đổi so với bản công khai khách đang mở, từ chối gửi và hiển thị yêu cầu tải lại trước khi gửi; không tạo lead/webhook/event thành công hoặc route theo cấu hình mới âm thầm. Form chưa đổi vẫn gửi theo contract hợp lệ. | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: payload blockId/version, published schema, chosen CRM route and lead row. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H, O-S, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-EXT.** CL-DB + dọn provider/webhook/mail/pixel/AI sandbox receipts/queues; đối chiếu counter/egress, che secret.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s20-tc015"></a>
### LPB2-S20-TC015 — C15 Context menu và blur cùng text mới

- Ưu tiên: **P0**; yêu cầu `R20`; fixture **FTEXT**; môi trường `ENV-DB`; lớp `UI+HTTP+DB+FAULT`.
- Oracle: O-I, O-D, O-H, O-S, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FTEXT theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | FBASE với T1..T5 và style/size/field baseline cụ thể; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Sử aT1 chưa blur, rightclickCopy/Paste style, rồi Escape và Undo | Blur giữ text mới theo ýđịnh, menu action không dán nội dung cũ hoặc xóa Section; focus/Undo đúng tầng | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: blur/menu/key event order, text/style diff and focus. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H, O-S, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s20-tc016"></a>
### LPB2-S20-TC016 — C16 Feature flag và gap contract chưa thống nhất

- Ưu tiên: **P0**; yêu cầu `R20`; fixture **FGRID**; môi trường `ENV-DB`; lớp `UI+HTTP+DB+FAULT`.
- Oracle: O-I, O-D, O-H, O-S, O-P; trạng thái oracle `RESOLVED_BY_USER`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).
- Expected đã được chủ dự án chốt trước execution; xem execution-20261221/CONTRACT-DECISIONS.json.

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FGRID theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 1 Section/6 Row, W1200,gap24; các Column rỗng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Bật rowLayoutDisabled với Row hiện có, thử Add Column/Resize và gapX 24→40 | Khi rowLayoutDisabled bật, từ chối toàn bộ chỉnh sửa Row/Column: thêm/xóa/chia cột, span, preset, gap, padding, căn chỉnh, nền, bo góc, order/visibility và thiết kế khác; spec không đổi. Gỡ cờ mới chỉnh được theo quyền/lock còn lại. | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: flag, enabled controls, span/gap diff and contract disposition. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H, O-S, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s20-tc017"></a>
### LPB2-S20-TC017 — C17 Đổi flow/free sau resize và Undo

- Ưu tiên: **P0**; yêu cầu `R20`; fixture **FFREE**; môi trường `ENV-DB`; lớp `UI+HTTP+DB+FAULT`.
- Oracle: O-I, O-D, O-H, O-S, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed FFREE theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 8 block, flow và3 free Element có rect/owner đã đóng băng; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Trên node hỗ trợ toggleflow/free, kéo/resize một lần rồi Undo và save/reload | Không mất vịtrí/size/reserve/nội dung; không vừa absolute vừa tạo Row/Column ngoài ý định | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: mode/freeLayout/reserve/placement snapshots and history. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H, O-S, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

<a id="lpb2-s20-tc018"></a>
### LPB2-S20-TC018 — C18 Chuỗi công việc đầy đủ người mới

- Ưu tiên: **P0**; yêu cầu `R20`; fixture **F0**; môi trường `ENV-DB`; lớp `UI+HTTP+DB+FAULT`.
- Oracle: O-I, O-D, O-H, O-S, O-P; trạng thái oracle `DEFINED`.
- Automation: `NOT_AUTOMATED_LPB2`; candidate: chưa có (`NONE`).

| Bước | Input/thao tác cụ thể | Expected trước run | Actual thực tế | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Setup ENV-DB; seed F0 theo TEST-DATA; đóng băng S0, alias map và manifest iteration; nếu input chỉ định biến thể thì seed biến thể đó trước mutation | 0 block/0 Section, revision10; validation fixture đạt; tài nguyên thuộc run, không ghi website | Chưa chạy | NOT_RUN | — |
| 2 | Từ F0: tạo Section, Row hai cột; chia cột phải thành hai cột con. Thêm Text và Button bên trái; ảnh ở cột con 1, Form ở cột con 2. Duplicate Section, xóa clone rồi Undo; xem Mobile, Save, Publish và reload | Sau duplicate đầy đủ: 10 block/2 Section; sau xóa clone: 5 block; sau Undo: 10 block. Mọi reference Form/anchor hợp lệ, public khớp bản đã ACK; không mất nội dung hoặc xung đột thao tác | Chưa chạy | NOT_RUN | — |
| 3 | Quan sát/đọc thực tế: operation ledger with checkpoints, clone maps, revisions, public DOM and console. Đối chiếu S0 và checkpoint sau thao tác; không tự thêm Save/Publish để che state chưa ACK | Các giá trị quan sát chứng minh expected bước2 và O-I, O-D, O-H, O-S, O-P; chỉ mutation/side effect được nêu trong kịch bản. Không lỗi console/unhandled ngoài lỗi được fault chủ đích | Chưa chạy | NOT_RUN | — |

**Teardown (finally, kể cả assertion lỗi): CL-DB.** Xóa row/asset/job/cache thuộc run trong môi trường riêng; sentinel/hash baseline không đổi; không restore DB website.

| Test result | Cleanup result | Actual cleanup | RunId/build/browser/fixture revision |
| --- | --- | --- | --- |
| NOT_RUN | NOT_RUN | Chưa chạy | Chưa có |

