# Sửa tuần tự 6 lỗi P1 — Landing Page Builder Phase 1

**Website local đã cập nhật:** [kết quả kiểm trên production bundle tại localhost:8080](LOCAL-DEPLOY-RESULTS.md), 8 nhóm/20 assertion PASS, cleanup PASS. Các trạng thái chưa build/deploy ở những snapshot trước được giữ làm lịch sử.

**Đã build local sau lượt sửa:** [Web/API production build và smoke test](LOCAL-BUILD-RESULTS.md). Web lint/typecheck và API build đã qua; P0/P1 chạy lại PASS sau chỉnh format. Những mô tả “chưa build” bên dưới là trạng thái của lượt sửa trước build. Image mới chưa được áp dụng vào website đang chạy.

Ngày: 20/12/2026. Thứ tự theo yêu cầu: BUG-005 → BUG-006 → BUG-008 → BUG-009 → BUG-010 → BUG-007. Source local có nhiều thay đổi chưa commit từ trước; bản sửa này được đối chiếu với snapshot đầu lượt, không reset/stage các phần khác.

**Cả 6 mục đã có test riêng PASS và cleanup PASS trước khi sửa mục tiếp theo. Suite tổng hợp P1 cuối đợt: 6/6 nhóm, 34 assertion PASS. P0 chạy lại: 6/6 nhóm, 33 assertion PASS. Regression contract 9/9, UI Phase 1 4/4, unit 57/57 và API 8/8 nhóm đều PASS. Đây là kiểm chứng source/component/service fixture, chưa phải nghiệm thu đủ 72 case hay bản production đã deploy.**

## 1. Kết quả theo đúng thứ tự yêu cầu

| Mục | Lỗi và thay đổi | Run xác nhận PASS / cleanup PASS trước khi chuyển mục |
|---|---|---|
| **1 — BUG-005** | Strict validator chặn explicit `colId` thiếu Row, cột không tồn tại, mã Row/Column không hợp lệ hoặc chỉ số vượt Row. Giữ dạng legacy `{id,c}`; owner khác Section vẫn bị chặn | [d9254f9bdce4](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p1/d9254f9bdce4.json>): **8 assertion PASS**. Có kiểm service strict guard trả `INVALID_LAYOUT_SPEC` |
| **2 — BUG-006** | Clone các child cùng một nhóm để remap anchor giữa Form/CTA và nested field ID; remap URL fragment trỏ đúng block trong nhóm. Anchor ngoài nhóm được giữ. Row rỗng không tạo starter content | [fc9d1f3d6663](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p1/fc9d1f3d6663.json>): **3 assertion PASS**, gồm Row rỗng; một lần nhân bản là một history transaction |
| **3 — BUG-008** | Shared resize kiểm lock cả cột trái lẫn phải; renderer không hiển thị splitter khi cột kề phải khóa | [766bf9affca1](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p1/766bf9affca1.json>): **7 assertion PASS** cho khóa hai phía trên 3 viewport và positive control. [c62f04e49169](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p1/c62f04e49169.json>): **Chromium PASS**, expected cũ 6/6 giữ nguyên |
| **4 — BUG-009** | Move đọc lại ancestor nguồn từ live draft; chặn Section/Row/Column nguồn đang khóa trước khi thay placement/history. Giữ guard Element và đích | [8db34dbdc6e0](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p1/8db34dbdc6e0.json>): **8 assertion PASS** cho lock Element, host/row/col nguồn–đích và đường mở khóa. Đây là kiểm command/stale-callback ở lớp handler, chưa là browser E2E cho mọi menu |
| **5 — BUG-010** | Xóa cột trong Equal cập nhật `equalCount` theo số cột còn lại; giữ ID/ref của các phần tử còn sống, không xóa cột cuối | [78bb50b6077a](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p1/78bb50b6077a.json>): **5 assertion PASS** với Equal 2–5 cột và cột cuối. [48abdc7a411e](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p1/48abdc7a411e.json>): **Chromium PASS**, còn 2 cột/2 track |
| **6 — BUG-007** | Style cascade Base→Tablet→Mobile, padding kế thừa từng cạnh; giữ 0/false/transparent. Column kế thừa padding/align/order/visibility; default span vẫn theo thiết bị. Inspector hiển thị padding hiệu lực, chỉnh Row padding đúng viewport, xóa Mobile override trả lại Tablet | [9110bc3bc285](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p1/9110bc3bc285.json>): **3 assertion PASS**. [4807f3b573c0](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p1/4807f3b573c0.json>): **6 assertion Chromium PASS**, gồm probe gap cũ và Inspector/edit/reset padding |

[Ledger các lượt đã qua gate](<D:/Backup VPS/Backup new/aibeego/tmp/landing-phase1-p1-fix/gates.json>) có startedAt/finishedAt, kết quả test và cleanup riêng. Mục 3/5/6 phải chờ cả source test và Chromium PASS; không sửa mục kế tiếp trong lúc browser còn chạy.

## 2. Những file sản phẩm đã sửa

1. [landing-page-lifecycle.ts](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-lifecycle.ts>): explicit reference validation, tương thích positional legacy.
2. [landing-page-builder.tsx](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-builder.tsx>): Duplicate Row, Move ancestor lock, Delete Equal Column.
3. [landing-page-section-rows.ts](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-section-rows.ts>): guard resize hai phía, style inheritance và padding merge.
4. [landing-page-section-elements.tsx](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-section-elements.tsx>): điều kiện hiển thị splitter.
5. [landing-page-row-inspector.tsx](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-row-inspector.tsx>): giá trị padding/visibility theo inheritance; ghi padding Row vào đúng viewport.

Giữ shell giao diện hiện có. Không tạo một mô hình Row/Column khác, không đổi quy tắc Mobile một cột mặc định để làm test kế thừa style PASS.

## 3. Expected và các lượt FAILED được giữ lại

Hai file audit cũ (`probes.ts`, `ui-cases.cjs`), test P0, contract và UI Phase 1 cũ giữ nguyên SHA256 từ đầu lượt. Bản sao browser probe đưa vào `scripts/test-lab/landing-page-phase1-audit-ui-cases.cjs` có SHA256 khớp nguyên tệp cũ; wrapper chỉ chọn case cần chạy. Không hạ expected hoặc sửa JSON lịch sử.

| Mục | Run trước sửa, FAILED / cleanup PASS | Run sau sửa đủ gate |
|---|---|---|
| 1 | [0c66c5a0f9d2](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p1/0c66c5a0f9d2.json>) | d9254f9bdce4 |
| 2 | [5370fe6720cb](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p1/5370fe6720cb.json>) | fc9d1f3d6663 |
| 3 | [0e22472b97b0](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p1/0e22472b97b0.json>) | 766bf9affca1 + c62f04e49169 |
| 4 | [4e8004df1e6d](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p1/4e8004df1e6d.json>) | 8db34dbdc6e0 |
| 5 | [cdc51c863b56](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p1/cdc51c863b56.json>) | 78bb50b6077a + 48abdc7a411e |
| 6 | [95b22fc9039e](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p1/95b22fc9039e.json>) | 9110bc3bc285 + 4807f3b573c0 |

Hai bổ sung test có chủ đích, không đổi expected đã có:

- Mục 2: [5e6c38cdbf81](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p1/5e6c38cdbf81.json>) mới kiểm liên kết. Trước khi sang mục 3 đã thêm trường hợp Row rỗng; phát hiện group-clone gọi fallback starter khi input rỗng, giữ [ad4a4ef17069](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p1/ad4a4ef17069.json>) FAILED. Đã sửa và chạy lại đủ nhóm tại fc9d1f3d6663 mới qua gate.
- Trước lượt baseline của mục 5, fixture Equal 5 được dùng span nguyên 2 theo contract span1..12, thay cho phép chia 12/5 tạo span thập phân. Expected không đổi; baseline cdc51c863b56 vẫn FAILED trước sửa. Không điều chỉnh fixture sau khi chạy để chấp nhận actual lỗi. Các phiên bản hash test được giữ tại `tmp/landing-phase1-p1-fix/p1-test-frozen*.json`.

## 4. Hồi quy cuối đợt

| Suite | Run | Test | Cleanup |
|---|---|---|---|
| [P1 tổng hợp — 4367](http://127.0.0.1:4367) | [42fbe19ba87b](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p1/42fbe19ba87b.json>) | **6 nhóm / 34 assertion PASS** | PASS |
| [P0 — 4366](http://127.0.0.1:4366) | [a0f1d47d9d69](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p0/a0f1d47d9d69.json>) | **6 nhóm / 33 assertion PASS** | PASS |
| [Audit shared cũ — 4363](http://127.0.0.1:4363) | [45c53d5673c7](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-audit/45c53d5673c7.json>) | **11 PASS, 1 FAILED**: còn AUD-10 feature flag | PASS |
| [Audit Chromium cũ — 4364](http://127.0.0.1:4364) | [a0dc06b76fa0](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-audit-ui/a0dc06b76fa0.json>) | **4 PASS, 1 FAILED**: còn UI04 feature flag | PASS |
| [Contract — 4318](http://127.0.0.1:4318) | [759eb8143fe5](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/759eb8143fe5.json>) | **9/9 nhóm PASS** | PASS |
| [UI Phase 1 — 4318](http://127.0.0.1:4318) | [862b554ba903](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/862b554ba903.json>) | **4/4 nhóm, 20 assertion PASS** | PASS |
| [Unit — 4318](http://127.0.0.1:4318) | [1af4fb6cc204](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/1af4fb6cc204.json>) | **57/57 nhóm PASS** | PASS |
| [API — 4318](http://127.0.0.1:4318) | [a4343ab8ea57](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/a4343ab8ea57.json>) | **8/8 nhóm PASS** | PASS |

Audit vẫn FAILED vì phạm vi `rowLayoutDisabled` chưa được quyết định; điểm này không thuộc sáu mục được giao, không sửa oracle để tô xanh toàn bộ suite. Native card title/body và keyboard tree còn là phần riêng. Không công bố toàn bộ Phase 1 đạt nghiệm thu từ kết quả này.

Ảnh thật: [splitter khi cột bên phải khóa](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/c62f04e49169/audit-locked-splitter.png>), [xóa cột Equal còn hai track](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/48abdc7a411e/audit-equal-delete.png>), [Inspector kế thừa/reset padding Mobile](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/4807f3b573c0/p1-inherited-padding-inspector.png>). JSON từng step là bằng chứng PASS/FAILED; ảnh dùng đối chiếu giao diện.

Các lượt đều chạy qua `node scripts/test-lab/run.cjs <suite>` theo README. Suite mới dùng source readonly/network none và fixture bộ nhớ; browser chạy React/renderer thật với auth/API/autosave fixture. Không ghi hoặc restore DB website. Service guard test không thay cho HTTP/persist E2E của payload explicit reference mới.

**Cleanup:** cả 9 lượt gate PASS và cả 8 lượt hồi quy cuối đợt có cleanup PASS, kể cả hai suite audit còn assertion FAILED về feature flag. API regression dọn đúng container/network DB cô lập. Kiểm cuối lượt: 6 container website giữ nguyên ID/image/trạng thái so baseline đầu lượt; 5 file sản phẩm và hai file test/fixture trong manifest cuối lượt không đổi hash khi chạy hồi quy; 5 file test cũ giữ nguyên hash. Xem [final-verification.json](<D:/Backup VPS/Backup new/aibeego/tmp/landing-phase1-p1-fix/final-verification.json>). Baseline và cleanup được đối chiếu riêng, không suy từ assertion PASS.

Chưa chạy lại generic UI 18 nhóm, các release/deployed suite equal-columns/height/text, hoặc full performance D08 trong đợt này. Suite PASS không thay cho các bước/case chưa thực thi đó.

## 5. Chạy lại và phạm vi bàn giao

```powershell
node scripts/test-lab/landing-page-phase1-p1-server.cjs
# Terminal khác:
$env:TEST_LAB_PORT='4367'
node scripts/test-lab/run.cjs landing-page-phase1-p1-1
# Thay số cuối bằng 2..6 cho từng gate.
node scripts/test-lab/run.cjs landing-page-phase1-p1-ui-3
node scripts/test-lab/run.cjs landing-page-phase1-p1-ui-5
node scripts/test-lab/run.cjs landing-page-phase1-p1-ui-6
node scripts/test-lab/run.cjs landing-page-phase1-p1
```

Test mới: [LPB1-phase1-p1.test.ts](<D:/Backup VPS/Backup new/aibeego/tests/landing-page/phase1/LPB1-phase1-p1.test.ts>), [probe Inspector inheritance](<D:/Backup VPS/Backup new/aibeego/scripts/test-lab/landing-page-phase1-p1-inheritance-ui.cjs>), [worker source](<D:/Backup VPS/Backup new/aibeego/scripts/test-lab/landing-page-phase1-p1-worker.cjs>), [worker Chromium](<D:/Backup VPS/Backup new/aibeego/scripts/test-lab/landing-page-phase1-p1-ui-worker.cjs>). Đã đăng ký adapter trong catalog Test Lab; main server nhận catalog mới khi khởi động lần tiếp theo.

Giữ riêng bằng chứng test/cleanup, ảnh và baseline. Report server 4367 được giữ để xem kết quả, không phải cổng fixture sót. Snapshot/diff riêng của 5 file sản phẩm ở `tmp/landing-phase1-p1-fix/`; coverage CSV/Actual NOT_RUN của các case chưa chạy đủ bước không được chuyển thành PASS hàng loạt.

Chưa build bản phát hành, deploy, push GitHub hoặc chạy CI/CD cho bản sửa này. Chưa xác nhận full-project typecheck trong workspace backup thiếu liên kết package; các lượt bundle Chromium và test source không thay cho full production build/typecheck.
