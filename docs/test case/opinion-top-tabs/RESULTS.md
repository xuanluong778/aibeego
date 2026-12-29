# Tách tab Góc nhìn & Chính kiến

Đợt sửa giữ giao diện hiện tại,giới hạn3file product: `content-create-panel.tsx`, `personal-post-studio.tsx`, `personal-opinion-form.tsx`.

1. Thêm tab Chính kiến cạnh Xây dựng thương hiệu; bỏ hai tab xanh bên trong form. Một instance PersonalPostStudio cho hai mode,khi đổi mode không remount/ghi đè bản nháp. Dùng storage key và form.creationMode cũ. Chờ auth hydrate đúng user trước khi đồng bộ mode lên header.
2. Nhãn Bài viết chuyên sâu một dòng,màu xanh đậm/chữ trắng giống nút Copy. Trạng thái được chọn phân biệt bằng viền. Mobile bố trí hai hàng trong toolbar để giữ đầy đủ nhãn,không thêm cuộn ngang.
3. Nút chính Opinion vàhelper đổi thành Tạo bài viết & Kịch bản; giữ generator/callback/API cũ.
4. Bỏ box AI-ready/model; giữ cảnh báo khi AI chưa cấu hình. Không sửa API/auth/Facebook/global CSS hoặc các form nội dung khác.

## Kiểm thử nguồn

Test Lab http://127.0.0.1:4409. Khởi động `node scripts/test-lab/opinion-top-tabs-server.cjs`,đặt `$env:TEST_LAB_PORT='4409'`,chạy `node scripts/test-lab/run.cjs opinion-top-tabs-source`.

Run `caf8df4801af`: **9/9nhóm,44assertions PASS + cleanup PASS**:

| ID | Đã chạy |
|---|---|
| TOP01 | Bốn tab đúng thứ tự,hydrate draft Opinion với auth trì hoãn250ms,không còn hai nút xanh/box model |
| TOP02 | Chuyển Brand/Opinion giữ cùng node article,text/script vừa sửa;F5 sau ACK lưu nháp đúng cả hai mode |
| TOP03 |320/390/768/1024/1440/1917px,cả post/video;nhãn một dòng,màu giốngCopy,đủ5control,không tràn/cắt nhãn |
| TOP04 | Nhãn nút mới;Opinion gọi opinion/generate nhậnarticle+script;Brand gọi content-marketing/generate như hook cũ |
| OTB02 | Hover/click ngoài giữ nội dung,state |
| OTB03 | Enter/arrows/Home/End/Escape/focus/touch390px |
| OTB04 | Copy đúng post/script,chỉnh sửa/chuyển view vàpreviewarticle giữ contract |
| OTB05 | AutoPost/teleprompter handoff,CheckAds Drawer/prefill/focus khi dropdown ẩn |
| TOP06 | Keyboard qua Brand,năm action Brand cũ,Ads/Advanced chọn được,cảnh báo thiếuAI vẫn có;source ngoài3file giữ hash,không JS errors/outside writes |

OTB02–05 tái dùng bước vàexpected từ adapter thanh nút trước; OTB01/06 cũ không được nhận PASS trên UI đã đổi yêu cầu. Không sửa oracle cũ để hợp giao diện mới.

Auth/API/provider/router/clipboard/storage dùng fixture trongbrowsercontext riêng;UI thật gồm ContentCreatePanel và ba studio. Không gọi LLM,đọcvideo thật/Meta hoặc ghiDB. Setup/teardown finally,source/runtime baseline vàcleanup tách riêng trong `tmp/test-lab/<run>/`. JSON web `tmp/test-lab-opinion-top-tabs/<run>.json`.

## Lịch sử lỗi adapter

Giữ nguyên FAILED trong TestLab,tất cả cleanup PASS:

- `055671a1489a`, `aa8b9e8233ad`: chưa chạy case vì server harness thiếu charset UTF8 khiến regex có ký tự tiếng Việt trong module dùng chung bị đọc sai. Sửa Content-Type/meta của adapter,không sửa regex product.
- `6c5783ca7e22`: đọc màu lúc chuột đang hover sau resize. Bổ sung đưa chuột ra ngoài và chờ trạng thái màu nghỉ trướcassert;expected màu giốngCopy giữ nguyên.
- `9684afcb87e5`: fixture Brand nhầm endpoint personal/generate. Đối chiếu hook cũ dùng BASE/generate,sửa routefixture thành content-marketing/generate;không sửa endpoint product.
- `8185d8f95d6b`: F5 trước debounce lưu mode400ms. Bổ sung chờ UI Opinion vàACK mode mới trước tải lại như contract TOP02;không set/ghi đè draft để đạt PASS.

## Build / triển khai

**Full Next build PASS**: compile,lint/typecheck và85trang; còn warning lint có sẵn,không bỏ qua lỗi type/build. Web local8080 đã cập nhật build `lpb-b57307c6-51f3-43e4-b5dc-e4b282dfa936`,image `aibeego-web:opinion-tabs-20261228-local`.

Run production `108e149796ef`: **9/9nhóm,44assertions PASS + cleanup PASS** trên Next production thật,với cùng expected vàfixture như source.9ID phân biệt được chạy trên2lớp,không tính thành18tính năng độc lập. Header bốn tab,đổi mode/F5,toolbar một dòng/màu xanh,đúng generator vàcác action hiện có đã kiểm sau deploy.

Chỉ thay web vàđồng bộ metadata public version với BUILD_ID;57container còn lại giữ ID/image/env,web giữ env. Nginx chỉ reload process,không đổi config.1656file source/config ngoài3file product giữ hash. Không migration/ghiDB/restoreDB hoặc triển khai domain ngoài local.

Evidence production: `tmp/test-lab-opinion-top-tabs/108e149796ef.json`;baseline/screenshots/cleanup riêng tại `tmp/test-lab/108e149796ef/`. Snapshot,logs,candidate,verification vàscope-verification tại `tmp/opinion-tabs-20261228/`. Bản rollback giữ image `aibeego-web:before-opinion-tabs-20261228` vàversion metadata cũ;`node scripts/test-lab/opinion-top-tabs/local-release.cjs rollback` chỉ khôi phục web/version,không động DB. Chạy lại adapter production qua `node scripts/test-lab/run.cjs opinion-top-tabs-local`,port4409.

## Giới hạn

9ID case phân biệt,không phải toàn bộ ContentMarketing/618/688case Builder. Không chạy UAT người thật,LLM/Meta live. Chưa tự động hóa thao tác mở lịch sử từ thư viện vàcác luồng biên tập sâu Ads/Advanced;chỉ kiểm chuyển tab vàđối chiếu component/source ngoài phạm vi. Không chạy suite noEmit riêng3file;full Next build đã kiểm type của web,ghi riêng,không cộng thêm IDcase nghiệp vụ.
