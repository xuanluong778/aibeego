# Kết quả hoàn thiện lịch, CRO và Outline toàn trang

Hoàn tất bốn bước tuần tự. 66 case/nhóm được nhận PASS: 64 case chức năng và 2 case chuẩn bị tài liệu/baseline. Cleanup xác nhận riêng cho từng lượt. Không quy đổi kết quả này thành 618/688 case thiết kế của toàn Builder.

## 1. Chốt Test Design và Test Case — PASS

Contract revision1 được lập trước sửa code: không gia hạn lịch ngầm; cam kết CRO phải có dữ kiện xác nhận; Outline theo đúng cấu trúc/ID/hộp; giữ khóa, ẩn, CRM và public. 20 case bổ sung đều có input/expected/setup/cleanup. Expected được giữ trong TEST-CASES-FROZEN.json; kết quả thực thi được bổ sung ở TEST-CASES.json.

## 2. Lịch và CRO — PASS

- Bỏ hai nhánh tự tạo lịch mới: +72 giờ khi viết lại và +3 ngày khi sanitize dữ liệu sai. Giữ lịch còn hạn/đã hết hạn. Lịch sai/rỗng để trạng thái chưa có lịch; người dùng chọn calendar hoặc chế độ chỉ hiển thị ưu đãi.
- Calendar chọn ngày/tháng/năm và giờ Việt Nam, lưu đúng UTC. Apply ngày sai không ghi một phần nội dung.
- Bỏ mặc định tự hứa tư vấn 1:1, phác thảo, phản hồi nhanh/Zalo, bảo mật, không phụ phí và ưu tiên lịch. Prompt, fallback và gợi ý brief cùng dùng dữ kiện được cung cấp; chip quyền lợi là thao tác xác nhận rõ ràng của người dùng.
- Giữ guard số liệu/giá/giảm giá/review/chứng chỉ và phủ định. Nội dung khóa học vẫn cần dữ kiện giáo trình. Tên thương hiệu/dịch vụ được dùng làm ngữ cảnh cho Features dịch vụ; không lấy Outline làm chứng cứ.

## 3. Outline toàn trang — PASS

- AI nhận từng Section phù hợp, gồm phần không có hộp; giữ thứ tự, ID và số hộp writable. Tối đa 2 call đồng thời, timeout mỗi call không quá20 giây và ngân sách toàn trang85 giây. Phần lỗi giữ fallback; trả nguồn ai/mixed/fallback và thông báo phù hợp.
- Sidebar có accordion cho từng Section, sửa heading/ý theo từng hộp. Giữ dữ liệu khi đóng/mở; focus đưa preview tới phần/hộp. Phần khóa/ẩn và thông tin thương hiệu/SEO kế thừa không bị sửa qua editor này.
- Chặn ID lạ/trùng, số ý sai, ý rỗng/trùng, trạng thái khóa/ẩn giả và cấu trúc cũ. Khi đổi dịch vụ, Outline cũ mất hiệu lực; hủy request không nhận kết quả muộn.
- Hero/Gallery/FAQ và các Section nội dung dùng đúng Outline đã duyệt. Các ô nhập của Form không còn bị đếm thành hộp nội dung.

## 4. Hồi quy, bản sao Sương Spa, build và local — PASS

Trang gốc có17 khối. Bản sao tạo14 phần Outline (gồm metadata tìm kiếm),21 hộp có thể viết/158 slot; kết quả cuối21/21 hộp đủ đề xuất,0 hộp thiếu. Ba hộp đang ẩn được giữ. Hai đồng hồ đang ẩn trên trang gốc không bị tự hiện/gia hạn.

Copy: SELECT trong transaction READ ONLY rồi ROLLBACK. Sinh đề xuất/Apply/Undo/Redo/save/reload trong môi trường riêng. Sau deploy kiểm thêm bằng Next production thật và service API compiled thật: provider/auth/autosave là fixture, không gửi dữ liệu tới mô hình trả phí, Meta hay CRM thật. Builder deployed kiểm Outline nhiều Section, Apply, phím Undo/Redo và reload copy; hash draft/published/template/updatedAt của trang gốc giữ nguyên.

Đã build shared/database/API và shared/web theo Dockerfile hiện có, sau đó chỉ recreate API/web local. Build ID: **lpb-51bc27ee-8e14-4a43-900f-c56cee703cf3**. Image:

- API: sha256:738eac7d6f8b05e2c5003e9979d482a9ef4145013974eac15872d9619751ad6f
- Web: sha256:8ce6a33ee2294321a322efd33de753bda40ef416340977fcb1a03c1ad3fcc184

Full build hoàn tất với các cảnh báo ESLint không chặn build (giữ nguyên log).

Không sửa source Auth/Facebook, config/env được theo dõi; environment digest API/web giữ nguyên. Các container khác, gồm worker, DB, nginx và spa-home giữ ID/image/env; nginx chỉ reload process để nhận upstream mới. Không deploy marketingautoaz.com. HTTP health/ready/login/content/privacy/Facebook-integration/data-deletion được kiểm; đây không phải E2E Facebook App Review/OAuth/Meta thật.

## Bằng chứng Test Lab

Mở [Test Lab local](http://127.0.0.1:4402). Chạy lại gate chức năng bằng node scripts/test-lab/run.cjs <suite> với TEST_LAB_PORT=4402. Gate design lưu bằng chứng trước sửa, không dùng làm regression trên source đã triển khai.

| Suite | Run ID | Case/nhóm | Assertions | Chức năng/chuẩn bị | Cleanup |
|---|---|---:|---:|---|---|
| lp-ai-finalize-design | 9df455fe333d | 2 | 2 | PASS | PASS |
| lp-ai-finalize-p0 | 6b7a99aa4a00 | 6 | 18 | PASS | PASS |
| lp-ai-finalize-p0-ui | bd3f330f0c7d | 2 | 7 | PASS | PASS |
| lp-ai-finalize-outline | 58297fdcedf1 | 4 | 8 | PASS | PASS |
| lp-ai-finalize-outline-ui | c037008e99ec | 2 | 8 | PASS | PASS |
| lp-ai-finalize-copy | 86aae8601249 | 2 | 5 | PASS | PASS |
| lp-ai-finalize-local | 96e52223d073 | 2 | 8 | PASS | PASS |
| lp-ai-p001-logic | f2ec908c67e7 | 4 | 4 | PASS | PASS |
| lp-ai-p002-logic | 6027bd4b0bcf | 5 | 5 | PASS | PASS |
| lp-ai-evidence-logic | de867a56c90a | 7 | 9 | PASS | PASS |
| lp-ai-existing-api | ccf86abf8111 | 4 | 4 | PASS | PASS |
| lp-ai-existing-ui | 8d850aa6bb76 | 1 | 7 | PASS | PASS |
| lp-ai-p001-ui | a73c93b6c8f5 | 3 | 9 | PASS | PASS |
| lp-ai-p002-ui | 2360673a5a94 | 3 | 6 | PASS | PASS |
| lp-ai-sidebar-complete-ui | 18d23619f830 | 17 | 51 | PASS | PASS |
| lp-ai-media-countdown-ui | 259b3bd24831 | 2 | 5 | PASS | PASS |

Hai lượt noEmit focused đã chạy riêng trước sửa ngữ cảnh Features/FAQ; không cộng vào66 case trên. Full build cuối kiểm source đã chốt.

Report JSON: tmp/test-lab-lp-ai-finalize/<run>.json. Artifacts và cleanup: tmp/test-lab/<run>/. Bằng chứng release/build log/baseline/verification: tmp/lp-ai-finalize-20261226/.

## Lỗi phát hiện trong quá trình kiểm

1. Run25fefbbc25b6 FAILED do adapter gửi dư key field vào schema strict; sửa setup, giữ expected. Run842aa189b9b9 FAILED do selector nút Sửa thông tin sai; sửa adapter, không đổi expected. Cả hai cleanup PASS, lịch sử giữ nguyên.
2. Runcc0fd3f654a4 FAILED vì planner đếm4 field Form thành4 hộp trong khi manifest là0. Sửa planner dùng manifest kể cả danh sách hộp rỗng, loại collection fields ở fallback không có manifest.
3. Đối chiếu coverage copy phát hiện3 mô tả Features bị chặn vì tên dịch vụ 3D chưa được đưa vào ngữ cảnh, và1 FAQ bị nhận thành cam kết chăm sóc. Bổ sung ngữ cảnh thương hiệu/tên dịch vụ thật cho dịch vụ (giữ riêng guard giáo trình), đổi câu hỏi fallback về lưu ý chung; không nới guard cam kết. Bổ sung assertion đủ mọi hộp; run 86aae8601249 xác nhận21/21. Các PASS copy trước đó không được dùng để nhận đủ nội dung.

## Phạm vi và vận hành

Chỉ12 file source thay đổi, đều phục vụ Landing Page (bao gồm export guard shared). Luồng Tạo trang mới bằng AI, UAT người mới, chất lượng LLM trả phí và gửi Meta/lead thật chưa chạy trong đợt này. Không coi fixture là xác nhận các phạm vi đó.

Trang cũ không tự bị viết lại/xuất bản. Để sử dụng nâng cấp, mở Builder → Tạo nội dung cho mẫu bằng AI → tạo/duyệt Outline → xem và áp dụng đề xuất vào bản nháp. Dữ kiện/ảnh/lịch đang ẩn hoặc thiếu vẫn cần người dùng xác nhận.

Rollback local: dùng docker-compose.yml + docker-compose.local-db.yml + deploy/local-lp-ai-finalize-rollback.yml, up -d --no-deps --no-build api web; khôi phục public-version-before.json vào apps/web/public/landing-page-builder-version.json rồi reload nginx. Chỉ dùng image backup trước đợt này; không thao tác DB. Bản đang chạy được giữ sau cleanup theo yêu cầu triển khai.

Các file source thay đổi:

- apps/api/src/landing-pages/landing-page-ai.service.ts
- apps/web/src/components/landing-pages/landing-page-agency-portfolio-blocks.tsx
- apps/web/src/components/landing-pages/landing-page-renderer.tsx
- apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx
- apps/web/src/components/landing-pages/landing-page-template-content.css
- apps/web/src/components/landing-pages/landing-page-template-schedule-input.tsx
- packages/shared/src/index.ts
- packages/shared/src/landing-page-ai-brief-suggest.ts
- packages/shared/src/landing-page-lifecycle.ts
- packages/shared/src/landing-page-template-content-plan.ts
- packages/shared/src/landing-page-template-content.ts
- packages/shared/src/landing-page-template-claims.ts
