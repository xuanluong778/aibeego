# Kết quả thanh nút Góc nhìn & Chính kiến

Phạm vi product: `personal-post-studio.tsx` và component mới `opinion-result-more-actions.tsx`. Không đổi form sinh nội dung, API, shared action components, global CSS, authentication/Facebook hoặc toolbar Chủ đề thương hiệu.

## Kiểm thử source

Test Lab: http://127.0.0.1:4408. Server `node scripts/test-lab/opinion-toolbar-server.cjs`; đặt `TEST_LAB_PORT=4408`, chạy `node scripts/test-lab/run.cjs opinion-toolbar-source`.

Run `aa699038bf4e`: **6/6 nhóm, 33 assertions PASS; cleanup PASS** trên source cuối cùng sau sửa TypeScript. Source UI thật được bundle cô lập; auth/API/router/clipboard/storage là fixture, Chromium153 đúng package Playwright1.63. Không gọi AI, lấy video, đăng Facebook hoặc ghi DB thật.

1. **OTB01:** bốn nút + mũi tên, ba thao tác ẩn, không tràn ngang tại320/390/768/1024/1440/1917px, cả bài viết và kịch bản.
2. **OTB02:** hover từ mũi tên xuống panel, rời vùng và click ngoài; nội dung/selection giữ nguyên.
3. **OTB03:** Enter, mũi tên, Home/End/Escape, không tab vào menu ẩn; touch390px.
4. **OTB04:** sửa/chuyển bài viết và kịch bản, Copy đúng nội dung; Xem lớn giữ contract article hiện có.
5. **OTB05:** AutoPost nhận bài viết, Làm video nhận script đã chỉnh; Check Ads có nội dung điền sẵn và không bị unmount khi dropdown đóng, đóng Drawer trả focus về mũi tên.
6. **OTB06:** Chủ đề thương hiệu giữ năm hành động cũ; ngoài hai file product, source protected không đổi; không JS error/request ghi ngoài fixture.

Evidence JSON: `tmp/test-lab-opinion-toolbar/aa699038bf4e.json`. Baseline, screenshots desktop/mobile, cleanup độc lập: `tmp/test-lab/aa699038bf4e/`. Fixture browser context riêng được đóng; server/container test riêng được dọn; không restore DB.

## Lịch sử lỗi và xử lý

Giữ toàn bộ lượt FAILED trong Test Lab, không ghi đè kết quả:

- `4d0097d2fcce`: adapter chưa cấu hình đường dẫn Playwright cho fixture legacy;0case chạy,cleanup PASS.
- `9ca5fe0b084c`: adapter đọc focus trước animation frame; sửa chờ đúng trạng thái,expected không đổi;cleanup PASS.
- `f60ea82770c0`: adapter chưa truyền text vào browser evaluate;cleanup PASS.
- `0484b98a6847`: phát hiện lỗi thật focus sau đóng Check Ads; sửa tại disclosure Opinion,không sửa shared Drawer;cleanup PASS.
- `62cc8a1b00c5`: adapter dùng role button cho tab có role tab;cleanup ban đầu FAILED vì worker test riêng của tác vụ khác kết thúc. Đã kiểm chứng mọi container website giữ ID/image/env; lưu observation và recovery riêng,cleanup xác nhận PASS. Kết quả chức năng của lượt vẫn FAILED.
- `12d59f88db75`: adapter đọc nhãn Copy trong lúc đang hiển thị “Đã copy!”; bổ sung chờ trạng thái kết thúc thông báo,expected không đổi. Cleanup có cùng xung đột worker ngoài; recovery đối chiếu báo cáo sở hữu và container website,cleanup PASS. Không nhận kết quả test của tác vụ ngoài là của suite này.
- `9c9ba542ae92` và `71cfc7ee38e6`:6/6 source PASS + cleanup PASS trước sửa type; không cộng thêm ID case phân biệt. Full build lần1 dừng ở kiểm tra TypeScript vì `buttons[next]` có thể undefined theo cấu hình strict; thêm optional focus guard,rồi chạy source cuối cùng như trên. Website chưa được thay ở lần build lỗi; log giữ trong `tmp/opinion-toolbar-20261227/build-web-attempt1.err.log`.

## Build và local8080

**Đã build và cập nhật local8080 thành công**, build `lpb-42de50bf-5af5-49a5-a625-da773f0d1328`, image `aibeego-web:opinion-toolbar-20261227-local`. Full Next build gồm compile,lint/typecheck và85trang PASS; còn warning lint có sẵn trong source khác,không bỏ qua lỗi build/typecheck.

Run production `cc6e9efa8e8f`: **6/6nhóm,33assertions PASS; cleanup PASS**, cùng expected OTB01–06 trên Next production thật tại `/content?tab=create&section=personal`. Auth/API/storage vẫn là fixture trong browser context riêng; không ghi dữ liệu tài khoản thật. Tổng6ID case phân biệt,thực chạy ở2lớp source vàproduction; không cộng thành12tính năng khác nhau.

Chỉ thay container web.57container còn lại giữ ID/image/env,web giữ env; API/worker/DB/Redis/nginx config giữ nguyên. Reload tiến trình nginx để nhận upstream web mới. Metadata public version được đồng bộ với BUILD_ID. Ngoài2file product UI của đợt sửa,**1657file source/config được đối chiếu giữ nguyên**; không deploy domain ngoài local hoặc pushGitHub.

JSON production: `tmp/test-lab-opinion-toolbar/cc6e9efa8e8f.json`; ảnh desktop/mobile,baseline vàcleanup riêng: `tmp/test-lab/cc6e9efa8e8f/`. Snapshot,build logs,scope/provenance/verification tại `tmp/opinion-toolbar-20261227/`,file `verification.json` và `scope-verification.json`.

Rollback đã chuẩn bị image `aibeego-web:before-opinion-toolbar-20261227`; chạy `node scripts/test-lab/opinion-toolbar/local-release.cjs rollback` nếu cần khôi phục riêng web/version metadata. Không rollback hoặc restore DB. Adapter production chạy bằng `node scripts/test-lab/run.cjs opinion-toolbar-local`,port4408.

Không quy đổi6nhóm thành toàn bộ test Content Marketing hoặc618/688case Builder. Chưa chạy LLM trả phí, Meta OAuth thật hoặc UAT người dùng mới.
