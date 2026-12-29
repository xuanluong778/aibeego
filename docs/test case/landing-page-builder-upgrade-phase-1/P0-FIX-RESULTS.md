# Kết quả sửa 4 lỗi P0 — Landing Page Builder Phase 1

**Đã có đợt sửa tiếp theo:** [sáu lỗi P1 và kết quả regression P0](P1-FIX-RESULTS.md). Các mục “P1 chưa sửa” bên dưới là phạm vi của lượt P0 trước đó.

Ngày: 20/12/2026. Phạm vi: BUG-001…BUG-004 trong [báo cáo kiểm chứng](PHASE1-RECHECK.md). Bản sửa nằm trên source local; các lượt test có manifest SHA256 riêng. Không dùng HEAD của workspace có nhiều thay đổi chưa commit làm định danh duy nhất.

**Kết quả: bốn probe P0 cũ đều PASS; suite P0 bổ sung 6 nhóm/33 assertion PASS; regression contract 9, UI Phase 1 4, unit 57 và API 8 nhóm đều PASS. Cleanup của cả 7 lượt sau sửa PASS. Các probe P1/flag vẫn FAILED đúng phạm vi chưa sửa, nên toàn bộ Phase 1 chưa được nghiệm thu.**

## 1. Thay đổi và kết quả của từng lỗi

| Lỗi | Thay đổi | Bằng chứng sau sửa |
|---|---|---|
| P0 BUG-001: thêm Text ở mức 80 block làm rơi block cũ | Kiểm hạn mức **trước** tạo block, thêm metadata, sanitize hoặc ghi history. Áp dụng cho các đường preset, block, media và thư viện Section/Form. Hàm chèn trả `false` khi bị chặn; `consumeDropChoice` giữ kết quả từ chối thay vì xóa lỗi | AUD-01 PASS; AUD-UI05 PASS. Chromium: `missing=[]`, `added=[]`. P0-01/P0-02 kiểm 13 entrypoint và biên 79→80→từ chối lần tiếp theo |
| P0 BUG-002: sanitizer cắt Row thứ 41 âm thầm | Bỏ `.slice(0,40)` khi đọc/sanitize Row. Không tự đặt một hạn mức Row mới khi contract chưa quy định; các Row hợp lệ được giữ nguyên | AUD-02 PASS. P0-03 kiểm 39/40/41 Row qua draft/persist sanitize, ID Row/Column, nội dung và child trỏ hàng cuối; thêm Row từ 40 lên 41 giữ cả Row được trả về |
| P0 BUG-003: validator bỏ lọt block ID trùng | Kiểm block ID trên toàn trang trước khi phân loại root/child. So cả identity sau chuẩn hóa persist để không phát sinh trùng sau trim/strip/truncate 64 ký tự | AUD-04 PASS. P0-04 kiểm root/root, root/child, child/child, trim và 64-character collision; ID khác nhau hợp lệ vẫn được chấp nhận |
| P0 BUG-004: orphan được chấp nhận khi không có root Section | Bỏ điều kiện `sectionIds.size > 0`; Section cha luôn phải tồn tại trong tập Section gốc | AUD-05 PASS. P0-05 kiểm orphan ở trang có/không có root, trang rỗng hợp lệ và legacy row reference hợp lệ |

Source sản phẩm sửa trong lượt này:

- [landing-page-builder.tsx](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-builder.tsx:935>): preflight và truyền kết quả từ chối; có guard riêng ở fallback thêm Gallery khi không có selection phù hợp.
- [landing-page-lifecycle.ts](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-lifecycle.ts:512>): duplicate identity và orphan validation.
- [landing-page-section-rows.ts](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-section-rows.ts:515>): bảo toàn danh sách Row.

Service API đã gọi strict validator trước sanitize/write. Không sửa service; test P0-06 chạy method `update` thật được trích từ source với store fixture, xác nhận payload duplicate/orphan bị trả `400 / INVALID_LAYOUT_SPEC` và số lần gọi ghi bằng 0. Đây **không phải HTTP/DB E2E** của hai payload đó.

## 2. Giữ nguyên expected và bằng chứng trước/sau

- Hai file probe audit cũ, suite contract cũ và suite UI Phase 1 cũ giữ nguyên SHA256 trong lượt sửa. Đã so expected của 12 assertion shared và 5 assertion Chromium cũ/mới: **khớp toàn bộ**.
- Suite P0 mới được viết trước khi sửa sản phẩm. Lượt [a432f9eb0bf7](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p0/a432f9eb0bf7.json>) ghi nhận **6 nhóm FAILED**, cleanup PASS. Lượt sau sửa dùng nguyên test file đã đóng băng, SHA256 `b37622dfca13e3a18855a96add717ded4102f3c8905832a2e892a71434b695df`.
- Lượt thử reporter ban đầu [cd8eee28aace](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p0/cd8eee28aace.json>) cũng được giữ FAILED/cleanup PASS. Lượt này thiếu `caseId` ở event cuối; đã bổ sung metadata liên kết event trước lượt baseline `a432f9eb0bf7`. Không đổi input/expected để đạt PASS.
- Lượt sau sửa [41b4056cbcf5](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p0/41b4056cbcf5.json>): **6/6 nhóm PASS, 33 event assertion PASS**, cleanup PASS. Số assertion tăng so với baseline vì các case không còn dừng ở assertion lỗi đầu tiên.

33 event assertion không phải 33 case trong thiết kế gốc. Không đánh dấu toàn bộ 72 case, hoặc các bộ 618/688 case, là đã chạy.

## 3. Báo cáo Test Lab và regression

| Suite / trang web | Run / JSON | Kết quả test | Cleanup |
|---|---|---|---|
| [P0 regression — 4366](http://127.0.0.1:4366) | [41b4056cbcf5](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p0/41b4056cbcf5.json>) | **6 nhóm / 33 assertion PASS** | PASS |
| [Audit shared cũ — 4363](http://127.0.0.1:4363) | [196fd776dd38](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-audit/196fd776dd38.json>) | **5 PASS, 7 FAILED**. Bốn probe P0 và control PASS; bảy probe P1/flag ngoài phạm vi vẫn FAILED | PASS |
| [Audit Chromium cũ — 4364](http://127.0.0.1:4364) | [17c8a2384a45](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-audit-ui/17c8a2384a45.json>) | **1 PASS, 4 FAILED**. AUD-UI05 P0 PASS; bốn probe P1/flag vẫn FAILED | PASS |
| [Phase1 contract — 4318](http://127.0.0.1:4318) | [5a27943cf8db](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/5a27943cf8db.json>) | **9/9 nhóm PASS** | PASS |
| [Phase1 UI — 4318](http://127.0.0.1:4318) | [6e8a48064350](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/6e8a48064350.json>) | **4/4 nhóm, 20 event assertion PASS** | PASS |
| [Landing Page unit — 4318](http://127.0.0.1:4318) | [b26068882022](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/b26068882022.json>) | **57/57 nhóm PASS** | PASS |
| [Landing Page API — 4318](http://127.0.0.1:4318) | [6a5412c0d2c3](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/6a5412c0d2c3.json>) | **8/8 nhóm PASS** | PASS |

Các suite được chạy bằng `node scripts/test-lab/run.cjs <suite>` theo README. Chưa chạy lại generic UI 18 nhóm, equal-columns/height/text release suites hoặc kiểm bản deployed trong lượt sửa này.

Cleanup tách riêng khỏi assertion: cả 7 lượt sau sửa ghi PASS, kể cả hai suite audit có assertion FAILED. API regression dùng tài nguyên DB/network cô lập, đã dọn container/network theo label. Kiểm cuối lượt so 6 container website với baseline đầu lượt: ID/image/trạng thái giữ nguyên; source hash của ba file sản phẩm, service API và test P0 khớp source đã chạy. Xem [final-verification.json](<D:/Backup VPS/Backup new/aibeego/tmp/landing-phase1-p0-fix/final-verification.json>). Không ghi hoặc restore DB website.

Ảnh sau sửa: [thao tác thêm Text bị chặn và hiển thị giới hạn 80 block](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/17c8a2384a45/audit-text-limit.png>). Assertion so đầy đủ ID nằm trong JSON, không suy PASS chỉ từ ảnh.

## 4. Cách chạy lại suite P0

```powershell
node scripts/test-lab/landing-page-phase1-p0-server.cjs
# Terminal khác:
$env:TEST_LAB_PORT='4366'
node scripts/test-lab/run.cjs landing-page-phase1-p0
```

Suite đã đăng ký trong catalog Test Lab; main server 4318 nhận suite mới sau lần khởi động tiếp theo. Server report được giữ để xem kết quả, không tính là tài nguyên fixture bị sót.

- [Test mới](<D:/Backup VPS/Backup new/aibeego/tests/landing-page/phase1/LPB1-phase1-p0.test.ts>): input/expected/actual từng bước, fixture bộ nhớ mới, teardown cả khi assertion lỗi.
- [Worker](<D:/Backup VPS/Backup new/aibeego/scripts/test-lab/landing-page-phase1-p0-worker.cjs>): source readonly, network none, container sở hữu theo label; đối chiếu website baseline và ghi cleanup riêng. Docker command lỗi hoặc baseline không đọc được không được đổi thành cleanup PASS.
- [README](<D:/Backup VPS/Backup new/aibeego/scripts/test-lab/README.md>): hướng dẫn/phạm vi.

## 5. Phạm vi chưa nghiệm thu

BUG-005…BUG-010, phạm vi flag BUG-011 và các thiếu sót native card/keyboard chưa được sửa trong lượt P0 này. Không chuyển các kết quả FAILED đó thành PASS. Coverage CSV và Actual/NOT_RUN của case đầy đủ được giữ nguyên vì chưa thực thi đủ mọi bước.

Kết quả áp dụng cho source/component/service fixture đã kiểm; chưa build bản phát hành, deploy, push GitHub hay chạy CI/CD cho bản sửa này. Full-project TypeScript check chưa được xác nhận: lần gọi CLI ở đường dẫn node_modules gốc không chạy được; compiler có trong pnpm store nhưng liên kết `packages/shared/node_modules/@marketingspa/config` không có trong workspace backup. Không tính đây là một lượt typecheck PASS.

Snapshot và diff riêng của ba file sản phẩm trước/sau nằm tại `tmp/landing-phase1-p0-fix/`, để phân biệt bản sửa này với những thay đổi khác có sẵn trong workspace. Bản sửa ngăn mất dữ liệu ở các đường đã kiểm; không tự phục hồi nội dung đã bị cắt ở các lượt lưu trước đó.
