### Landing Page — canonical Row/Column/Element

Test Lab [4424](http://127.0.0.1:4424), server `node scripts/test-lab/lp-canonical-rows-server.cjs`.
Chạy bằng `$env:TEST_LAB_PORT="4424"` rồi `node scripts/test-lab/run.cjs <suite>`.
Các gate Shared, hướng chèn, Row con, catalog, compile/typecheck, UI, scope, rehearsal DB, full build, artifact và production UI đã PASS + cleanup PASS; chỉ sau đó triển khai riêng API/Web local8080 và migration200 managed templates.
Đối chiếu200mẫu ×375/1366 có400 phép kiểm tra; giữ riêng dữ liệu trang khách hàng và56service khác.
Bản Web lpb-9e933630-032e-4f2c-b26a-1442c657d588. Contract/kết quả/giới hạn/lịch sử lỗi: `docs/test case/landing-page-canonical-rows/`.
Không gán618/688/315case thiết kế thành đã chạy. Provider/auth/autosave/CRM trong UI dùng fixture; không xác nhận Meta/OAuth hoặc gửi lead thật.

# Trang kiểm thử dành cho người dùng

### Credit Economy — tối ưu 16 định mức, trừ trọn gói Landing Page & biên lợi nhuận SaaS (29/12/2026)

Test Lab [4430](http://127.0.0.1:4430), server `node scripts/test-lab/credit-cost-optimization-server.cjs`.
Đặt `$env:TEST_LAB_PORT='4430'`, chạy `node scripts/test-lab/run.cjs credit-cost-optimization-source`
và `node scripts/test-lab/run.cjs credit-cost-optimization-local`.
Source `648337f8a10b`: 5/5 PASS + cleanup PASS (lượt đầu `8992abc67df3` giữ nguyên lịch sử FAILED +
cleanup PASS do phát hiện `video.transcribe=20` làm kịch bản tháng gói Pro vượt ngưỡng thoải mái 70%,
đã cân chỉnh về `15 credit/phút`). Local8080 `70a5b585aa57` (API image `7863ef34083c`, Web build
`lpb-67d03829-46ab-4e78-a449-070d5bc2d77d`): 4/4 PASS + cleanup PASS.
Chỉ cập nhật 16 dòng cấu hình `credit_feature_pricing`; bảo toàn 100% số dư `credit_wallets` và lịch sử
`credit_transactions` (`noDatabaseRestore: true`), giữ nguyên 56 container còn lại và 1.325 file API ngoài
overlay. Không gọi AI trả phí thật, không quy đổi thành 618 case trong test design.

### Header góc phải — z-index cao nhất cho menu Quản trị viên, Tin nhắn & Thông báo (29/12/2026)

Test Lab [4429](http://127.0.0.1:4429), server `node scripts/test-lab/header-dropdown-zindex-server.cjs`.
Đặt `$env:TEST_LAB_PORT='4429'`, chạy `node scripts/test-lab/run.cjs header-dropdown-zindex-source`
và `node scripts/test-lab/run.cjs header-dropdown-zindex-local`.
Source `8e47b10cc32c`: 5/5 PASS + cleanup PASS. Local8080 `abe8a0a217dd`
(build `lpb-d1e03523-dbe8-4f77-bbdf-de576f5d8edd`): 5/5 PASS + cleanup PASS.
Lượt đầu `f33ffeec4efc` giữ nguyên lịch sử FAILED (phát hiện CSS selector `[attr=1]` không ngoặc kép
trên `Topbar`), đã xác nhận recovery cleanup PASS riêng. UI dùng API/auth fixture cô lập,
không ghi/restore DB website; giữ nguyên toàn bộ container ngoài `marketingspa-web`. Không quy đổi thành 618 case.

### Content Ads Studio — viết lại claim còn giữ nguyên

# Trang kiểm thử dành cho người dùng

### Content Ads Studio — viết lại claim còn giữ nguyên

Test Lab [4421](http://127.0.0.1:4421), server `node scripts/test-lab/content-ads-rewrite-repair-server.cjs`.
Đặt `$env:TEST_LAB_PORT='4421'`, chạy tuần tự `ads-repair-backend`14,
`ads-repair-logic`86, `ads-repair-landing`9, `ads-repair-compile`1,
`ads-repair-build`1, `ads-repair-artifact`14, `ads-repair-live`1,
deploy riêngAPI, `ads-repair-local-artifact`14, `ads-repair-local-live`1,
`ads-repair-local-ui`25. Test và cleanup phải PASS trước chuyển.
Contract/kết quả tại `docs/test case/content-ads-rewrite-repair/`. Probe live có
fault injection phản hồi đầu no-op, sau đó model thật bằng dữ liệu tổng hợp;
không ghi DB website/billing. Không nhận toàn bộ ứng dụng hoặc618case là đã chạy.

Đã nghiệm thu API-only local8080: image `da20b52c8395`. Backend14/14,
logic86/86, landing9/9, compiled API14/14 trước/sau deploy và provider thật
synthetic trước/sau deploy đều PASS+cleanup PASS. UI local `c3dabe75e0b5`:
25/25 nhóm PASS+cleanup PASS. Giữ57 dịch vụ cố định còn lại, envAPI và1329fileAPI
ngoài optimize.js/map; verifier không đổi. Web/home đã cập nhật đồng thời bởi
tác vụ khác được giữ riêng theo baseline tích hợp, không rebuild/rollbackWeb.
Lịch sử FAILED, recovery-only, giới hạn và bằng chứng trong `RESULTS.md` và
`IMPLEMENTATION-VERIFICATION.json` cùng thư mục tài liệu.

### Content Ads Studio — cảnh báo trang đích không phải lỗi thay chữ

Test Lab [4418](http://127.0.0.1:4418), server `node scripts/test-lab/content-ads-landing-route-server.cjs`.
Đặt `$env:TEST_LAB_PORT='4418'`. Gates: `ads-landing-backend` (9), `ads-landing-logic` (86),
`ads-landing-ui` (3), `ads-landing-regression` (21), `ads-landing-compile` (2),
`ads-landing-build`, `ads-landing-artifact` (9), `ads-landing-candidate` (25),
deploy riêng Studio API/Web local, `ads-landing-local` (25), `ads-landing-local-artifact` (9).
Test và cleanup phải PASS trước chuyển. Expected, lịch sử lỗi và bằng chứng tại
`docs/test case/content-ads-landing-route/`. UI/provider/auth fixture và API artifact network-none;
không ghi DB website hoặc trừ AI credit. Không quy đổi thành 618/688 case.

Đã nghiệm thu local8080 build `lpb-42361508-73c5-4fbc-bbc9-3628cf9c0184`.
Backend9/9, logic86/86; candidate `9ebc7d32f7fa` và local `96d3e4238b8a`
đều25/25 nhóm; API artifact `f53eda98914a` và hậu deploy `8115bf779a66`
đều9/9. Mọi gate và cleanup PASS; full Next build PASS. Giữ56 container khác,
env API/Web,1321 file API ngoài overlay và nguyên module rewrite-verification.
Bằng chứng/giới hạn tại `docs/test case/content-ads-landing-route/RESULTS.md`
và `IMPLEMENTATION-VERIFICATION.json`; UI dùng API fixture, không nhận PASS cho
AI trả phí hoặc luồng OAuth thật.

### Content Ads Studio — panel gần trọn viewport

Test Lab [4417](http://127.0.0.1:4417), server `node scripts/test-lab/content-ads-height-fill-server.cjs`.
Đặt `$env:TEST_LAB_PORT='4417'`, chạy tuần tự `ads-height-ui`, `ads-height-regression`,
`ads-height-logic`, `ads-height-typecheck`, `ads-height-build`, `ads-height-candidate`,
cập nhật riêng Web local rồi `ads-height-local`. Test và cleanup phải PASS trước khi chuyển.
Case chiều cao đo cả phần textarea thực sự nhìn thấy, không chỉ CSS min-height.
Expected/kết quả tại `docs/test case/content-ads-height-fill/`; API/auth/provider fixture,
không ghi DB website hoặc gọi AI/Meta thật.
Đã nghiệm thu local build `lpb-004381e4-19f1-49e2-94e4-d55cd267aebd`.
Candidate `cfc9b35e698e` và local `cd2cd785dfd6`: 22/22 PASS, cleanup PASS.
Tại1366×900: panel671px, editor519px và nhìn thấy đủ519px. Hai file Studio được thay;
API, cấu hình Web và 57 container khác giữ nguyên theo baseline ID/image/env.

### Bản sửa đề xuất — phục hồi trạng thái và tăng chiều cao

Test Lab [4416](http://127.0.0.1:4416), server `node scripts/test-lab/content-ads-review-recovery-server.cjs`.
Đặt `$env:TEST_LAB_PORT='4416'`, chạy tuần tự `ads-recovery-ui`, `ads-recovery-regression`,
`ads-recovery-logic`, `ads-recovery-typecheck`, `ads-recovery-build`, `ads-recovery-candidate`,
cập nhật riêng Web rồi `ads-recovery-local`. Mỗi gate phải test PASS và cleanup PASS.
UI dùng API/auth/provider/storage fixture; không ghi DB website hoặc gọi AI/Meta thật.
Expected, kết quả và lịch sử FAILED tại `docs/test case/content-ads-review-recovery/`.
Đã nghiệm thu local build `lpb-c1222d90-8d05-4719-9aed-311771bbe0eb`.
Candidate `ccae2da880e7` và local `5312c928d583` đều 17/17 PASS, cleanup PASS;
86 case logic và 11 nhóm UI hồi quy PASS. API và 57 container khác giữ nguyên.

### Content Ads Studio — hai cột và thanh thao tác fixed

Test Lab [4415](http://127.0.0.1:4415), server `node scripts/test-lab/content-ads-two-column-server.cjs`.
Đặt `$env:TEST_LAB_PORT='4415'`, dùng `node scripts/test-lab/run.cjs <suite>`.
Thứ tự: `ads-columns-layout` → `ads-columns-workflow` → `ads-columns-media` →
`ads-columns-regression` → `ads-columns-typecheck` → `ads-columns-build` →
`ads-columns-candidate` → cập nhật riêng Web8080 → `ads-columns-local`.
Chỉ qua gate khi chức năng và cleanup PASS. UI/API/auth/provider fixture cô lập,
không ghi DB website hoặc gọi AI/Meta thật. Candidate/production dùng Next thật với API fixture;
HTTP health/public kiểm riêng qua đúng endpoint. Expected, kết quả và lịch sử FAILED:
`docs/test case/content-ads-two-column/`. Không quy đổi618/688case hoặc coi demo là production.

Đã nghiệm thu local 8080 build `lpb-6559f080-d57d-4313-ac99-d973b0a0f1f4`.
Candidate `2a2838a715d1`: 12/12; local `0efaf127d54e`: 12/12, cleanup đều PASS.
Hồi quy logic 86/86, typecheck và full Next build PASS. Giữ API và 57 container khác;
không ghi DB website. Phạm vi/giới hạn và lịch sử FAILED trong `RESULTS.md` cùng thư mục.

### Content Ads Studio P1 — AI, ngôn ngữ và UI ba bước

Test Lab [4413](http://127.0.0.1:4413), server `node scripts/test-lab/content-ads-p1-server.cjs`.
Đặt `$env:TEST_LAB_PORT='4413'`, dùng `node scripts/test-lab/run.cjs <suite>`.
Gates: `ads-p1-ai`, `ads-p1-ai-live`, `ads-p1-rules`, `ads-p1-regression`,
`ads-p1-ui`, `ads-p1-compile`, `ads-p1-build`, `ads-p1-artifact`,
`ads-p1-candidate-ui`, sau cập nhật `ads-p1-local-artifact` và `ads-p1-local-ui`.
Chỉ chuyển khi test và cleanup PASS. Live provider dùng input tổng hợp; các gate còn lại
provider/auth/storage fixture, không ghi DB website. Chi tiết và lịch sử FAILED:
`docs/test case/content-ads-p1/RESULTS.md`; contract chốt trước sửa cùng thư mục.
Giữ riêng gate logic, UI, compile/build và cleanup; không quy đổi thành618/688case.
Cổng4412 thuộc tác vụ Landing Page; P1 kế thừa release đã triển khai của tác vụ đó.
Đã nghiệm thu local8080 build `lpb-609c7c57-0ef1-4705-aee1-921862b58a35`.
API hậu deploy50/50 (`512ea5543d00`), UI/đối chứng8/8 (`a678d0d1d7b2`),
probe provider thật bằng module mới1/1 (`f9d660ed9f15`), cleanup đều PASS.
Giữ56container ngoàiAPI/Web và1296file API ngoàiStudio; bằng chứng
`docs/test case/content-ads-p1/IMPLEMENTATION-VERIFICATION.json`.

### Sidebar AI Landing Page — thu gọn phần dư & tăng chiều cao khung Xem đề xuất (28/12/2026)

Test Lab http://127.0.0.1:4412, khởi động bằng `node scripts/test-lab/lp-ai-sidebar-height-server.cjs`.
Đặt `$env:TEST_LAB_PORT='4412'`, chạy `node scripts/test-lab/run.cjs lp-ai-sidebar-height-source` và
`node scripts/test-lab/run.cjs lp-ai-sidebar-height-local`.
Source `62513be49b6a`: 5/5 nhóm, 21 assertions PASS + cleanup PASS. Production `850d28d77b26`:
3/3 nhóm, 11 assertions PASS + cleanup PASS trên 8 viewport (`1917x1080` → `320x568`).
Hồi quy kèm theo đều PASS + cleanup PASS: `lp-ai-sidebar-typecheck` (`506ef5b80605`),
`lp-ai-sidebar-complete-ui` 17/17 (`e61b53eaf379`), `lp-ai-p001-ui` 3/3 (`5938693510a3`),
`lp-ai-p002-ui` 3/3 (`72380af4cc50`), `lp-ai-existing-ui` 1/1 (`8d1e4dcfb9a4`),
`lp-ai-preview-viewport-source` 4/4 (`bd75895ee4a6`), `lp-ai-preview-viewport-local` 4/4 (`6c8c610a59df`).

Chỉ sửa 2 file `landing-page-template-content-dialog.tsx` và `landing-page-template-content.css`:
bước `Xem đề xuất` ẩn khối tiêu đề/mô tả giới thiệu dư (header giảm từ `186.6px` còn `39px`),
thu gọn thẻ trạng thái (`32.2px`) và footer (`105.6px` thường / `162.5px` chưa duyệt toàn trang),
nâng vùng cuộn `[data-panel-scroll]` tại `1366x768` từ `~235–311px` lên `507.5px–564.4px` (`66.1%–73.5%` viewport).
Full Next build PASS; cập nhật riêng `marketingspa-web` trên `http://localhost:8080`
(build `lpb-36e0cf51-fd3a-414d-a901-e575f2f5ddf7`), kế thừa bản `content-ads-p0-20261228`,
giữ nguyên 57 container khác, env và DB. Contract, kết quả & lịch sử FAILED:
`docs/test case/landing-page-ai-sidebar-height/RESULTS.md`. Không ghi/restore DB website,
không quy đổi thành 618/688 case Builder, chưa nhận PASS cho LLM trả phí/Meta/UAT người thật.

### Content Ads Studio — ba lỗi P0, triển khai tuần tự (28/12/2026)

Test Lab http://127.0.0.1:4411, khởi động bằng `node scripts/test-lab/content-ads-p0-server.cjs`.
Đặt `$env:TEST_LAB_PORT='4411'`, chạy `node scripts/test-lab/run.cjs <suite>`.
Thứ tự: `ads-p0-design` → `ads-p0-scope` và `ads-p0-scope-ui` →
`ads-p0-context` → `ads-p0-rewrite` và `ads-p0-rewrite-ui` →
`studio-final-regression` → `ads-p0-compile` → `ads-p0-build` →
`ads-p0-artifact` → `ads-p0-candidate-ui` → cập nhật local →
`ads-p0-local-artifact` và `ads-p0-local-ui`. Chỉ chuyển gate khi kết quả và cleanup PASS.
`ads-p0-design` là gate baseline **trước sửa**, giữ bằng chứng lịch sử; không chạy lại nó
trên source đã triển khai để thay cho regression. Các gate chức năng còn lại dùng source hiện tại.

Contract/input/expected chốt trước sửa tại `docs/test case/content-ads-p0/`;
kết quả chi tiết `RESULTS.md`. Source/provider/auth fixture, không DB website/LLM/Meta thật.
13 gate mới nhất PASS+cleanup PASS. Local8080 build `lpb-834ecab8-4fc0-45a3-a758-e1888ba758a0`;
hậu deploy API26/26 (`fc06926b386f`), UI3/3 nhóm (`5d06dc75d3ac`). Giữ56 container
ngoài API/Web, env và1296 file API dist ngoài Studio.21 source edit của tác vụ khác
được giữ riêng trong workspace, không đưa vào candidate. Bằng chứng tổng hợp
`docs/test case/content-ads-p0/IMPLEMENTATION-VERIFICATION.json`.
API artifact chạy cùng26 contract nguồn trong container network-none; không cộng case lặp
thành case khác. UI source/candidate/production dùng browser và API fixture; chưa nhận
PASS cho UAT người thật hoặc tỷ lệ chính xác Meta. API chỉ overlay module Studio đã compile,
web là full Next build từ context đóng băng. Dependency declarations được build Linux riêng,
không sửa Shared/dist hay package website để xử lý cache types cũ trên Windows.
Giữ riêng cleanup/source/runtime baseline và lịch sử FAILED; không quy đổi thành618/688case.

### Xem lớn Content — tăng vùng đọc theo viewport

TestLab http://127.0.0.1:4410,server `node scripts/test-lab/content-preview-height-server.cjs`.
Đặt `$env:TEST_LAB_PORT='4410'`,chạy `node scripts/test-lab/run.cjs content-preview-height-source`.
Source `8bea0f4610df`:5/5nhóm,115assertions PASS + cleanup PASS. Sharedpreview4category,
History3tabtypes,bảyviewport,editor/Copy/Edit/AutoPost/close vàDialogđốichứng.
Auth/provider/router/storage fixture,khôngDB/LLM/Meta thật. Production
`content-preview-height-local`:run `6827bdc0129e`,3/3nhóm,33assertions+cleanup PASS.
FullbuildPASS;local8080 build `lpb-924ed5b2-49bb-45df-be9e-4b3127692035`.
Chỉweb/versionmetadata cậpnhật;API/worker/DB/env/Facebook giữnguyên. Expected,kếtquả/FAILED:
`docs/test case/content-preview-height/`. Khôngquyđổi618/688case/toànbộContentMarketing.

### Tách tab Chính kiến lên hàng trên — giữ giao diện cũ

Test Lab http://127.0.0.1:4409,server `node scripts/test-lab/opinion-top-tabs-server.cjs`.
Đặt `$env:TEST_LAB_PORT='4409'`,chạy `node scripts/test-lab/run.cjs opinion-top-tabs-source`.
Source run `caf8df4801af`:9/9nhóm,44assertions PASS + cleanup PASS. Bốn tab,
giữ text/script khi đổi mode,F5 sau ACK,nhãn một dòng/màu xanh320–1917px,
generator Opinion/Brand vàhồi quy OTB02–05. API/auth/provider/router fixture,
không ghiDB/LLM/Meta thật. Production `opinion-top-tabs-local`:run
`108e149796ef`,9/9nhóm,44assertions PASS + cleanup PASS. Full web build PASS,
local8080 build `lpb-b57307c6-51f3-43e4-b5dc-e4b282dfa936`. Chỉ thay web/version,
API/worker/DB/env/Facebook giữ nguyên.9ID chạy2lớp,không nhận thành18ID case khác nhau.
Expected,kết quả vàlịch sử FAILED: `docs/test case/opinion-top-tabs/`.

### Thanh nút Góc nhìn & Chính kiến — dropdown riêng

Test Lab http://127.0.0.1:4408, server `node scripts/test-lab/opinion-toolbar-server.cjs`.
Đặt `$env:TEST_LAB_PORT='4408'`, chạy `node scripts/test-lab/run.cjs opinion-toolbar-source`.
Run `aa699038bf4e`:6/6 nhóm,33 assertions PASS + cleanup PASS. Actual source UI,
API/auth/router/clipboard fixture; không LLM/video/Meta/DB thật. Bốn nút chính,
hover/touch/bàn phím,Copy/preview/handoff/Check Ads và cách ly tab thương hiệu.
Production adapter `opinion-toolbar-local`:run `cc6e9efa8e8f`,6/6nhóm,
33assertions PASS + cleanup PASS trên local8080. Full web build PASS,
build `lpb-42de50bf-5af5-49a5-a625-da773f0d1328`. Chỉ thay web/version metadata,
API/worker/DB/env/Facebook source giữ nguyên.6ID case chạy ở2lớp,không cộng thành12ID.
Expected/kết quả/lịch sử lỗi: `docs/test case/opinion-result-toolbar/`.
Không tính sáu nhóm thành toàn bộ Content Marketing/618/688case Builder.

### CRO trên local8080 —4/4 production PASS,27/12/2026

Local8080 có CRO trong bản kết hợp Opinion, build
`lpb-a985c370-cc8a-4876-a812-38ff4950a0a8`. Giữ cả Content Marketing, đã đồng bộ
public version. Test Lab http://127.0.0.1:4406, khởi động lại bằng
`node scripts/test-lab/lp-ai-cro-local-server.cjs`. Đặt `$env:TEST_LAB_PORT='4406'`,
chạy `node scripts/test-lab/run.cjs lp-ai-cro-local`.
Run `3cb7c569987a`:4/4 case + cleanup PASS, Next production/API compiled thật,
auth/provider/save fixtures, không ghi trang thật. Candidate preflight
`lp-ai-cro-candidate` chạy cùng ID LOCAL02 PASS+cleanup, không cộng case lặp.
Candidate API/web đã full build PASS; guard tránh ghi đè Opinion release vừa
deploy.8 source API/Shared CRO đã đối chiếu, web được kiểm tra thực tế.
Chi tiết: `docs/test case/landing-page-ai-cro-upgrade/LOCAL-RESULTS.md`.
JSON web `tmp/test-lab-lp-ai-cro-local/<run>.json`; cleanup/ảnh riêng
`tmp/test-lab/<run>/`; build/provenance `tmp/lp-ai-cro-local-20261227/`.
73 nhóm source bên dưới là kết quả trước deploy, không nhận77 nhóm là toàn
Builder hoặc AI/Meta/UAT thật. Không push GitHub/deploy domain ngoài local.

### Nâng cấp Góc nhìn & Chính kiến (Giải mã Video & Bình luận Độc bản Chống Bản Quyền) — 27/12/2026

Đã cập nhật `api` và `web` trên `http://localhost:8080` (`aibeego-api:opinion-3step-20261227-local`,
`aibeego-web:opinion-3step-20261227-local`); toàn bộ DB, Redis, Worker, Nginx, env và các tab khác giữ nguyên.
Nâng cấp bộ chắt lọc ý tứ & kiểm soát N-gram chống sao chép nội dung gốc (`opinion-originality.util.ts`): chỉ dựa vào
ý tứ video/content để viết góc nhìn riêng khác hoàn toàn cấu trúc & câu chữ gốc (kiểm chứng thực tế Reel
`4547555095495842` đạt `score: 100%`, trùng 7-gram `0.3%`, `copiedPhrases: []`, `isCopyrightSafe: true`).

Test Lab: http://127.0.0.1:4407. Khởi động lại: `node scripts/test-lab/opinion-anticopyright-server.cjs`;
đặt `$env:TEST_LAB_PORT='4407'`, chạy `node scripts/test-lab/run.cjs <suite>`:
- `opinion-upgrade-typecheck` (`edb653a93e6d`): 1/1 PASS, cleanup PASS.
- `opinion-upgrade-logic` (`6acf33e2e949`): 9/9 PASS, cleanup PASS.
- `opinion-upgrade-regression` (`09c5c491abc9`): 4/4 PASS, cleanup PASS.
- `opinion-upgrade-ui` (`4d01ff94aad3`): 6/6 PASS, cleanup PASS.
Tổng 20 ID case phân biệt PASS + 4/4 cleanup PASS (lịch sử các đợt trước tại port 4405 / `tmp/test-lab-opinion-*` giữ nguyên);
không quy đổi thành 618/688 case Test Design tổng. Trong CI cô lập (`--network none` / UI fixture), chưa tự động hóa gọi
LLM trả phí live, Meta OAuth thật và UAT người thật. Chi tiết: `docs/test case/opinion-3step-upgrade/RESULTS.md`.

### Landing Page AI CRO — sáu nhóm nguồn,73/73 PASS (27/12/2026)

Test Lab: http://127.0.0.1:4404. Khởi động lại bằng
`node scripts/test-lab/lp-ai-cro-server.cjs`; đặt `$env:TEST_LAB_PORT='4404'`,
chạy `node scripts/test-lab/run.cjs <suite>`. Sáu gate `lp-ai-cro-form`,
`lp-ai-cro-cta`, `lp-ai-cro-countdown`, `lp-ai-cro-outline`, `lp-ai-cro-media`,
`lp-ai-cro-facts`; UI `lp-ai-cro-countdown-ui`, `lp-ai-cro-facts-ui`,
`lp-ai-cro-builder-ui`; typecheck `lp-ai-cro-typecheck`. Chạy tuần tự,
chỉ qua gate sau khi chức năng và cleanup PASS.

Đã nhận26 case/nhóm mới +47 hồi quy =73/73 PASS,162 assertions, cleanup PASS.
Typecheck16 file là1 nhóm; Builder Apply/Undo/Redo/autosave ACK/reload PASS
hai lượt liên tiếp, không cộng thêm case. Source thật nhưng auth/provider/save
là fixture cô lập; không LLM trả phí, Meta/OAuth thật hoặc618/688 case toàn Builder.
Kết quả,17 suite/run ID và cleanup riêng:
`docs/test case/landing-page-ai-cro-upgrade/RESULTS.md`.
JSON web `tmp/test-lab-lp-ai-cro/<run>.json`; artifacts/cleanup
`tmp/test-lab/<run>/`; lịch sử lỗi giữ nguyên. Bản CRO chưa build/deploy8080/push.
Trang Sương Spa gốc,58 container và các file Content Marketing do tác vụ khác
đã sửa được giữ nguyên; kiểm chứng scope ở
`docs/reports/landing-page-ai-cro-content-audit/IMPLEMENTATION-VERIFICATION.json`.

Adapter UI CRO dùng browser mặc định đúng package Playwright1.63/revision1243,
không ép Chromium1217 cũ. Setup nếu thiếu: đặt `$env:PLAYWRIGHT_SKIP_BROWSER_GC='1'`,
chạy `node node_modules/.pnpm/playwright-core@1.63.0/node_modules/playwright-core/cli.js install chromium --only-shell`.
Lần cài đầu tự GC cache cũ; đã khôi phục bốn cache legacy, giữ bằng chứng tại
`tmp/lp-ai-cro-browser-recovery/`, dọn zip installer. Không coi khôi phục cache
là test Firefox/WebKit đã chạy hoặc đã sửa Chromium147.

### Sửa preview AI tràn ngang

Web local8080 đã cập nhật build `lpb-3af8eec8-d856-4e9a-abbd-f4e0094f3341`.
Preview tự co vừa khung khi Portal mở/resize/đổi Desktop-Mobile, vẫn cuộn dọc.
Chỉ hai file dialog/CSS AI thay đổi; API/worker/DB/Auth/Facebook/env giữ nguyên.

Test Lab: http://127.0.0.1:4403. Nếu cần khởi động lại:
`node scripts/test-lab/lp-ai-preview-viewport-server.cjs`.
Đặt `$env:TEST_LAB_PORT='4403'`, dùng `node scripts/test-lab/run.cjs <suite>`.
Đã PASS + cleanup PASS: viewport-source4 (`6cd18d04b78a`), typecheck1
(`d4406b0a062d`), sidebar17 (`6a056b4ef3d6`), outline2 (`262a0d845ec3`),
production viewport4 (`695839e3fc0b`). Tổng28 lượt thực thi/24ID case phân biệt;
4case viewport chạy cả source và production. Không quy đổi thành618/688case.

Contract/kết quả: `docs/test case/landing-page-ai-preview-viewport/RESULTS.md`.
JSON web: `tmp/test-lab-lp-ai-viewport/<run>.json`; artifacts/cleanup riêng:
`tmp/test-lab/<run>/`; baseline/build/rollback/verification: `tmp/lp-ai-viewport/`.
Copy Sương Spa READ ONLY, auth/autosave fixture, không ghi trang gốc.

### Hoàn thiện lịch/CRO/Outline toàn trang — 26/12/2026

Test Lab đang chạy tại http://127.0.0.1:4402. Khởi động lại bằng
`node scripts/test-lab/lp-ai-finalize-server.cjs`; đặt `$env:TEST_LAB_PORT='4402'`,
chạy `node scripts/test-lab/run.cjs <suite>` cho gate chức năng cần kiểm.
Gate `design` là bằng chứng chốt baseline **trước sửa**, không phải regression
để chạy lại trên source đã sửa/deploy.

Đã nhận **66 case/nhóm PASS + cleanup PASS** (64 chức năng, 2 chuẩn bị).
Bổ sung 20 case, hồi quy 27 case cũ, sidebar17 và ảnh/layout2; không quy đổi
thành 618/688 case toàn Builder. Copy Sương Spa đủ21/21 hộp đề xuất, không
ghi trang gốc. Local production đã cập nhật API/web; hậu deploy
`96e52223d073` PASS2/2 + cleanup PASS, gồm Outline compiled nhiều Section,
Apply/Undo/Redo/autosave/reload copy.

Test Design/Test Case/chi tiết kết quả:
`docs/test case/landing-page-ai-finalize/RESULTS.md`.
JSON web: `tmp/test-lab-lp-ai-finalize/<run>.json`; artifacts/cleanup riêng:
`tmp/test-lab/<run>/`; build/release/verification:
`tmp/lp-ai-finalize-20261226/`.
Provider/auth/save là fixture cô lập; chưa nhận PASS cho LLM trả phí, UAT
người mới hay Facebook App Review/OAuth/Meta thật. Chỉ API/web local đổi;
Auth/Facebook source, env, worker/DB và domain ngoài local được giữ.

### Sidebar Tạo nội dung AI — triển khai 12 mục & hồi quy (26/12/2026)

Chạy `node scripts/test-lab/lp-ai-sidebar-server.cjs`, mở http://127.0.0.1:4401.
Đặt `$env:TEST_LAB_PORT='4401'`, chạy `node scripts/test-lab/run.cjs <suite>`.
Kết quả PASS + cleanup PASS: `lp-ai-sidebar-typecheck` (`30502a54b109`),
`lp-ai-sidebar-complete-ui` 17/17 case (`7a73f2649e02`), `lp-ai-evidence-logic`
7/7 (`a7ba574e9ea0`), `lp-ai-p001-logic` 4/4 (`57b08313b609`), `lp-ai-p001-ui`
3/3 (`8d2f7d0abe76`), `lp-ai-p002-logic` 5/5 (`1df0907972d6`), `lp-ai-p002-ui`
3/3 (`93ab70ba7442`), `lp-ai-existing-api` 4/4 (`3bcd5a9f14db`),
`lp-ai-existing-ui` 1/1 (`6ce8d05755b7`), `lp-ai-p0-typecheck` (`5432f74790b9`).
Report `tmp/test-lab-lp-ai-sidebar/<run>.json`, bằng chứng/cleanup riêng tại
`tmp/test-lab/<run>/`. Chi tiết và giới hạn (UAT người mới `NOT_RUN`, không tính
618/688 TC thiết kế): `docs/reports/landing-page-ai-sidebar-ux-audit/IMPLEMENTATION-RESULTS.md`.

### Bản vẽ sidebar AI đơn giản — chỉ prototype

Chạy `node scripts/test-lab/landing-page-ai-sidebar-demo-server.cjs`, mở
http://127.0.0.1:4399. Đặt `$env:TEST_LAB_PORT='4399'`, chạy
`node scripts/test-lab/run.cjs landing-page-ai-sidebar-demo`.
Lượt `da2aa6a89b14`:7 nhóm/54 assertions PASS, cleanup PASS; Outline7 phần,
preview theo focus, lịch, giá, gợi ý AI mô phỏng, Apply/consent/Undo, SEO/Form,
responsive320–1024 và bàn phím. Không nhận PASS cho tính năng app thật.
Contract/kết quả: `docs/reports/landing-page-ai-sidebar-ux-audit/DEMO-RESULTS.md`.
Report `tmp/test-lab-ai-sidebar-demo/<run>.json`, bằng chứng và cleanup riêng
`tmp/test-lab/<run>/`; không AI/API/Meta/DB website, không build/deploy app.

### Landing Page AI — hai lỗi P0 còn nội dung mẫu (26/12/2026)

Đã sửa evidence theo catalog fact ID + repair giới hạn; API local bản
`lp-ai-evidence-20261226-v2-local`. Source mới 7 case (`911018300f55`) và hồi quy4
case (`e0425d82dd3f`) tại Test Lab4398 PASS + cleanup PASS.
Local Test Lab4396 run `a4b202f66414`: cả LOCAL-01..04 PASS + cleanup PASS;
AI thật có83 slot ai, 0 AI_EVIDENCE_INVALID; 1 slot bị guard nội dung từ chối
và giữ diagnostic AI_UNSUPPORTED_ASSERTION, cần rà soát riêng slot đó.
Xem `docs/test case/landing-page-ai-content-p0/EVIDENCE-RESULTS.md`.
Server source: `node scripts/test-lab/lp-ai-evidence-server.cjs`;
suite `lp-ai-evidence-logic` / `lp-ai-evidence-regression` qua runner port4398.
Lịch sử FAILED phía dưới được giữ nguyên.

Đã triển khai web P0 local8080, build ID `lpb-247585f5-6c60-42ce-9926-2d296b114620`.
Kiểm tra thực tế: Test Lab http://127.0.0.1:4396, suite `lp-ai-p0-local`, run
`b6f5c24c4c6b`: LOCAL-01 PASS; LOCAL-02 **FAILED** (84 AI_EVIDENCE_INVALID,
4 provider calls OK nhưng 0 slot ai); LOCAL-03/04 NOT_RUN, cleanup PASS.
Đã dừng đúng contract; xem `docs/test case/landing-page-ai-content-p0/LOCAL-RESULTS.md`.
Server: `node scripts/test-lab/lp-ai-p0-local-server.cjs`; runner dùng port4396.

Chạy `node scripts/test-lab/lp-ai-p0-server.cjs`, mở http://127.0.0.1:4394.
Đặt `$env:TEST_LAB_PORT='4394'`; chạy tuần tự `node scripts/test-lab/run.cjs <suite>`:
`lp-ai-p001-logic` (4 case), `lp-ai-p001-ui` (3), chỉ sau chức năng + cleanup PASS
mới triển khai/chạy `lp-ai-p002-logic` (5), `lp-ai-p002-ui` (3).
Hồi quy `lp-ai-existing-api` (4), `lp-ai-existing-ui` (1) giữ oracle worker cũ;
`lp-ai-p0-typecheck` kiểm type noEmit cho 3 file TS sửa, không phải full build.
Contract tại `docs/test case/landing-page-ai-content-p0/`; kết quả từng bước và
cleanup riêng tại `tmp/test-lab-lp-ai-p0/<run>.json`, artifacts `tmp/test-lab/<run>/`.
Source shared/dialog/renderer/CSS thật, proposal/API/provider fixture và Chromium
context riêng; không ghi/restore DB website, không publish/gọi Meta thật.
Chỉ nhận số case thực chạy, không tính là toàn bộ Builder hay chất lượng AI thật.

### Demo giao diện nâng cấp AI nội dung cho mẫu

V2 bổ sung trường tạo Outline riêng: cùng Test Lab4393, chạy
`node scripts/test-lab/run.cjs landing-page-ai-outline-demo`.
Run `2dd598353c96`:5nhóm/42assertions PASS, cleanup PASS; gồm tạo/sửa/duyệt
Outline theo dịch vụ/thương hiệu/2-3-4hộp, chặn ý thiếu/thừa/trùng, hủy kết quả
cũ và4nhóm hồi quy. Xem
`docs/reports/landing-page-template-ai-outline-advisory/OUTLINE-DEMO-RESULT.md`.
Chỉ prototype; V1 và lịch sử phía dưới giữ nguyên.

Chạy `node scripts/test-lab/landing-page-ai-studio-demo-server.cjs`, mở
http://127.0.0.1:4393. Đặt `$env:TEST_LAB_PORT='4393'`, chạy
`node scripts/test-lab/run.cjs landing-page-ai-studio-demo`.
Run `e2de01c0d598`:4nhóm/31assertions PASS, cleanup PASS: gợi ý/Outline,
2-3-4hộp, sửa/viết lại nhóm, Apply/Undo/hủy và responsive320–1024 light/dark.
Chỉ prototype tương tác độc lập, không AI/API/DB/Meta thật hoặc triển khai app.
Contract và lịch sử lỗi ở `docs/reports/landing-page-template-ai-outline-advisory/DEMO-RESULT.md`.
Report `tmp/test-lab-ai-studio-demo/<run>.json`, ảnh và cleanup riêng
`tmp/test-lab/<run>/`. Source/config/runtime website được đối chiếu không đổi.

Nhấp đúp **Mo-trang-kiem-thu.cmd** ở thư mục gốc. Hoặc chạy `npm run test:lab`. Mở http://127.0.0.1:4318. Trang chỉ lắng nghe trên máy cục bộ, chưa được triển khai lên aibeego.com hay marketingautoaz.com.

## Cách xem

### Spa G0 — tài liệu và baseline bảo vệ Facebook App Review

SAFE05 đã chạy tiếp theo revision2: `spa-review-safe05`, run `822bd4446376`
environment+1functional case PASS, cleanup PASS. Run đầu `15b201d374a8` FAILED
do setup chưa tạo slug trùng vì unique subdomain; đã sửa adapter và xác nhận
SQL trước test, giữ expected404 và lịch sử lỗi. G0 tiếp theo legacy baseline,
chưa BASELINE_READY hoặc18FR PASS. Xem
`docs/test case/aibeego-spa-conversion-phase-1/SAFE05-RESULT.md`.
Lệnh port4386: `node scripts/test-lab/run.cjs spa-review-safe05`.

Thực thi mới: `spa-review-safe01` (`ea0b39a918f7`) PASS+cleanup PASS rồi
`spa-review-safe02` (`2384558585dd`) PASS+cleanup PASS; mỗi suite1môi trường+
1functional case SP1. PermissionsGuard/TenantGuard/service thật, auth identity
fixture. Chỉ nhận SP1-SAFE01/02, không cộng probe PATCH-name `dd8c88dbc0a1`.
Theo execution revision2 được chủ dự án yêu cầu, G0 hiện IN_PROGRESS, tiếp theo
SAFE05; SAFE03/04/06 vàFR06 chuyển sang sau triển khai cờ C01, không nhận PASS.
Không coi2case PASS thành G0 hoàn tất. Xem kế hoạch hiện hành
`docs/test case/aibeego-spa-conversion-phase-1/G0-EXECUTION-PLAN.md`; hồ sơ dừng
revision1 giữ tại `G0-STOP-SAFE03.md`. Lượt sửa thứ tự không chạy thêm test nghiệp vụ.
Lệnh trong port4386: `node scripts/test-lab/run.cjs spa-review-safe01`, chỉ sau
PASS+cleanup PASS mới chạy `node scripts/test-lab/run.cjs spa-review-safe02`.

Cập nhật: marketingautoaz.com đã duyệt theo xác nhận chủ dự án. Suite
`spa-review-g0-target`2/2 PASS (`dc868e752bbd`) rồi `spa-review-g0-sandbox`4/4
PASS (`d1f55a305a02`), cleanup đều PASS. Gỡ chặn nhận diện domain; chưa nhận PASS
cho18case review hoặc G0 toàn phần. Xem
`docs/test case/aibeego-spa-conversion-phase-1/G0-MARKETINGAUTOAZ-UPDATE.md`.
Sau sandbox PASS+cleanup PASS chạy `spa-review-g0-policy`: actual source
PermissionsGuard và canary helper với fixtures trong container network none,
không đổi env website. Lượt `ddcab18cd79d`:2/2 PASS, cleanup PASS; không phải
reviewer login/UI/HTTP hoặc toàn bộ SAFE/FR đã chạy.

Chạy `node scripts/test-lab/spa-review-g0-server.cjs`, mở http://127.0.0.1:4386.
Đặt `$env:TEST_LAB_PORT='4386'`; chạy tuần tự
`node scripts/test-lab/run.cjs spa-review-design` (3document checks), chỉ sau
PASS+cleanup PASS mới chạy `node scripts/test-lab/run.cjs spa-review-g0-baseline`
(2capture checks, source/runtime local read-only). Không login reviewer thật,
không DB/provider writes, không đổi env/source app. Report
`tmp/test-lab-spa-review-g0/<runId>.json`, evidence/cleanup riêng
`tmp/test-lab/<runId>/`. Đây **không phải18case chức năng FR đã được chạy**.
Lượt `f837c1d3d0d6` và `bb2ab3ed58f5` PASS+cleanup PASS đúng scope chuẩn bị;
G0 toàn phần BLOCKED_INPUT chờ hồ sơ review hiện tại. Xem
`docs/test case/aibeego-spa-conversion-phase-1/G0-RESULTS.md`.

### Trang chủ Spa — màu thương hiệu cũ và Đăng nhập trên header

Chạy `node scripts/test-lab/aibeego-spa-home-brand-server.cjs`, mở
http://127.0.0.1:4385. Đặt `$env:TEST_LAB_PORT='4385'`, chạy
`node scripts/test-lab/run.cjs aibeego-spa-home-brand`.
Contract mới theo yêu cầu chủ dự án tại
`docs/reports/aibeego-spa-home-implementation/BRAND-COLOR-ACCEPTANCE.md`.
Kiểm màu xanh đậm/cam cố định ở light/dark, nút Đăng nhập luôn hiển thị trên
header320/390 và điều hướng đăng nhập thật, cùng hồi quy demo/form/FAQ/API.
Adapter phiên bản riêng giữ nguyên lịch sử suite giao diện kem trước đó.
Report `tmp/test-lab-spa-home-brand/<runId>.json`, cleanup/ảnh/log riêng
`tmp/test-lab/<runId>/`. Không ghi hoặc restore DB, cleanup browser và kiểm
source/config/container baseline trước-sau; website được giữ chạy cho người dùng.
Lượt `67574238c21c`:5/5 nhóm,29 assertions PASS, cleanup PASS trên image
`aibeego-spa-home:local-v2`. Xem
`docs/reports/aibeego-spa-home-implementation/BRAND-COLOR-RESULT.md`.

### Trang chủ Spa đã cập nhật lên website local8080

Chạy `node scripts/test-lab/aibeego-spa-home-deployed-server.cjs`, mở
http://127.0.0.1:4384. Đặt `$env:TEST_LAB_PORT='4384'`, chạy
`node scripts/test-lab/run.cjs aibeego-spa-home-deployed`.
5 nhóm kiểm HTTP/asset namespace, demo/FAQ, form, touch320/390 light/dark,
đăng nhập/đăng ký/chính sách/API health và ready. Suite chỉ GET website và thao
tác dữ liệu demo trong browser, chặn request ghi; không ghi/restore DB.
Report tại `tmp/test-lab-spa-home-deployed/<runId>.json`; ảnh và cleanup riêng
tại `tmp/test-lab/<runId>/`. Deployment là baseline được giữ chạy cho người dùng;
browser/context được dọn và container/config/source trước-sau được đối chiếu.
Đây là hồi quy chọn lọc trang chủ; không đại diện toàn bộ Builder hoặc tài khoản thật.
Lượt `202fe170ef5c`:5/5 nhóm,29 assertions PASS, cleanup PASS trên image runtime
`aibeego-spa-home:local-v1`. Chi tiết phát hành/rollback và lịch sử FAILED:
`docs/reports/aibeego-spa-home-implementation/LOCAL-8080-DEPLOYMENT.md`.

### Trang chủ Spa — triển khai code Next.js

Chạy `node scripts/test-lab/aibeego-spa-home-code-server.cjs`, mở
http://127.0.0.1:4383. Đặt `$env:TEST_LAB_PORT='4383'`, rồi chạy
`node scripts/test-lab/run.cjs aibeego-spa-home-code`.
Chuẩn bị image kiểm thử một lần bằng
`docker build -f scripts/test-lab/spa-home/deps.Dockerfile -t aibeego-spa-home-tools:next-15.5.29 scripts/test-lab/spa-home`.
5 nhóm build/SSR/SEO/legal, menu/FAQ, demo, tư vấn email/tel và responsive/theme.
Contract nằm tại `docs/reports/aibeego-spa-home-implementation/ACCEPTANCE.md`.
Dùng đúng page/component/layout/providers/global CSS trong source hiện tại, build
route trang chủ và dependency bằng Next production 15.5.29 trong container riêng;
không phải build toàn bộ ứng dụng hoặc nghiệm thu đăng ký/provider email thật.
Report tại `tmp/test-lab-spa-home-code/<runId>.json`, ảnh/build log/cleanup riêng
tại `tmp/test-lab/<runId>/`. Không ghi DB website, không thay `.next` đang chạy.
Lượt `05772654324e`:5/5 nhóm,39 assertions PASS, cleanup PASS.
Suite `aibeego-spa-home-preview` kiểm thêm artifact tại http://127.0.0.1:4390
và form/demo touch320/390 light/dark; lượt `59273bfef3a9`:2/2 nhóm,21 assertions
PASS, cleanup PASS. Preview là dịch vụ riêng được giữ cho người dùng xem;
suite đóng browser và xác nhận preview/source trước-sau không đổi. Xem phạm vi,
lịch sử FAILED và cách dừng preview tại
`docs/reports/aibeego-spa-home-implementation/IMPLEMENTATION.md`.

### Bản mẫu trang chủ AiBeeGo chuyên Spa — chỉ mô phỏng giao diện

Chạy `node scripts/test-lab/aibeego-spa-home-prototype-server.cjs`, mở
http://127.0.0.1:4382. Đặt `$env:TEST_LAB_PORT='4382'`, rồi chạy
`node scripts/test-lab/run.cjs aibeego-spa-home-prototype`.
4 nhóm Chromium kiểm điều hướng/tab/FAQ, demo nhận khách và lịch mẫu, chọn gói/validation/
xác nhận bằng bàn phím, responsive320/390/768/1024 và light/dark. Chỉ bản mẫu độc lập;
không gửi lead, đăng ký, tin nhắn hoặc ghi DB website. Report tại
`tmp/test-lab-spa-home-prototype/<runId>.json`, ảnh/log tại `tmp/test-lab/<runId>/`.
Cleanup context/browser/server/port và baseline source được ghi riêng. Lượt
67565b737054: 4/4 nhóm PASS, cleanup PASS; các lượt FAILED trước giữ nguyên.
Đây không phải nghiệm thu tính năng production hoặc các case Builder LPB2.

### Landing Page — Phase 2 hardening đang triển khai tuần tự

Chạy `node scripts/test-lab/landing-page-phase2-server.cjs`, mở http://127.0.0.1:4373.
Đặt `$env:TEST_LAB_PORT='4373'` trước khi chạy `node scripts/test-lab/run.cjs <suite>`.
Nhật ký, contract đã chốt và trạng thái 9 cổng nằm tại
`docs/test case/landing-page-builder-phase-2-hardening/execution-20261221/`.

- `landing-page-phase2-preflight`: 4 kiểm tra chuẩn bị môi trường/contract.
- `landing-page-phase2-data-baseline`: 6 nhóm hồi quy P0 ở lớp source.
- `landing-page-phase2-subtree-source` / `landing-page-phase2-subtree-ui`: mỗi suite 3 probe
  bảo toàn Section nhiều cấp, clone Form/CTA, metadata và xóa nhánh; UI dùng Chromium thật.
- `landing-page-phase2-lock-source` / `landing-page-phase2-lock-ui`: mỗi suite 3 nhóm khóa
  tổ tiên và chế độ D01 chỉ xem toàn bộ Row/Column, gồm khoảng cách và thiết kế.
- `landing-page-phase2-data-http`: 1 kiểm tra cô lập + 3 case Nest HTTP/PostgreSQL thật.
- `landing-page-phase2-template-http`: 1 kiểm tra cô lập + 3 case ZIP/HTML multipart và dữ liệu.
- `landing-page-phase2-save-http`: 1 kiểm tra cô lập + 5 case receipt/retry/race/recovery.
- `landing-page-phase2-save-ui`: 7 nhóm Chromium với lỗi API/proxy được điều khiển; xem run
  mới nhất trước khi kết luận trạng thái, không coi đăng ký adapter là đã thực thi.
- `landing-page-phase2-save-extra-ui`: 3 nhóm ACK sai, quota/offline và hard reload.
- `landing-page-phase2-interaction-source` / `landing-page-phase2-interaction-ui`: 3 nhóm source
  và 10 nhóm Chromium xung đột/drag/IME/splitter cùng hồi quy resize.
- `landing-page-phase2-history-source` / `landing-page-phase2-history-ui` /
  `landing-page-phase2-history-group-ui`: 3 source, 6 Chromium transaction và 1 hồi quy Group/Undo.
- `landing-page-phase2-publish-http` / `landing-page-phase2-publish-ui`: đang triển khai G06;
  xem kết quả run mới nhất. Kiểm D05, publication/restore và Form/CRM, preview; adapter
  có đăng ký không có nghĩa toàn bộ case đã PASS.

Report riêng `tmp/test-lab-phase2/<runId>.json`, log/ảnh `tmp/test-lab/<runId>/`.
Các suite source/browser dùng storage và API fixture; suite HTTP dùng PG tmpfs/Redis/network
riêng, auth/provider fixture. Không ghi hoặc restore DB website. Cleanup và baseline website
được xác minh riêng kể cả assertion lỗi; giữ nguyên lịch sử FAILED. Đây là các probe có ID
riêng, **không phải toàn bộ 315 case LPB2 hoặc 618/688 case lịch sử đã chạy**.

### Landing Page — `+ Section` cuộn tới cuối, rê hiện `+` ở giữa và mở tab `Thêm` (21/12/2026)

Chạy `node scripts/test-lab/landing-page-add-section-ux-server.cjs`, mở
http://127.0.0.1:4372. Đặt `$env:TEST_LAB_PORT='4372'`, rồi chạy:
- `node scripts/test-lab/run.cjs landing-page-add-section-ux` (4 case Chromium thật với
  Builder/Renderer React và API/autosave fixture trên trang dài 20 Section: bấm `+ Section` mở
  Thư viện Section, chọn `+ Thêm phần trống` hoặc mẫu thư viện luôn chèn xuống cuối trang dù
  đang chọn Section ở đầu và tự cuộn đúng tới Section mới; khung Section trống có `Add elements`
  ở giữa, viền nét đứt, nền xanh nhạt `#eef9fe`, khi rê chuột chuyển viền nét liền xanh đậm
  `#0369a1` kèm nút `+` ở giữa kể cả khi đã có phần tử bên trong; bấm `+` mở tab `Thêm` trỏ
  đúng Section; bấm 1 lần vào thẻ Preset chia cột tạo và kích hoạt Row ngay lập tức, bỏ nút
  `+ Tạo Row theo Preset`; Section cũ không hiện nút `+`).
- `node scripts/test-lab/run.cjs landing-page-builder-ux` (4 case hồi quy Section mặc định,
  cột con và kéo thả).
- `node scripts/test-lab/run.cjs landing-page-add-section-ux-deployed` (9 case sau khi build và
  cập nhật container `aibeego-web` trên `http://localhost:8080` từ
  `tmp/landing-add-section-ux-local-20261221-v3/`: kiểm image ID, `/login`, `/api/v1/health`,
  `/api/v1/ready`, `/landing-page-builder-version.json`, `BUILD_ID`, source manifest trong
  container, giữ nguyên `marketingspa-api` và các container khác, rồi chạy lại 4 case `+ Section`
  + 1-click Row preset + 4 case hồi quy UX trực tiếp trên bundle production tại `localhost:8080`
  với API/autosave fixture, không ghi/restore DB).

Báo cáo lưu tại `tmp/test-lab-add-section-ux/<runId>.json`, ảnh chụp/log tại
`tmp/test-lab/<runId>/`. Lượt đầu (`3554d7c3b24b`) FAILED do thiếu fallback cuộn ngoài
scrollport nội bộ và giữ nguyên trong lịch sử; sau các lần cập nhật, lượt source `213129fe6d14`
và lượt deployed `b16e1559401d` đều đạt PASS cùng cleanup PASS. Lưu ý các bộ lịch sử
`landing-page-nested-columns-ui` và `landing-page-safe-frame` (chưa chạy lại trong lượt này)
vẫn còn tham chiếu nút `[data-lp-preset-apply-btn="1"]` cũ. Không ghi/restore DB website;
cleanup browser/container/cổng/thư mục build và baseline container Compose `aibeego` được ghi
riêng. Đây là bộ kiểm chứng chọn lọc cho tính năng này và hồi quy liên quan, không đại diện cho
toàn bộ 618/688 case thiết kế.

### Landing Page — chia cột con trong cột kiểu Flatsome (20/12/2026)

Chạy `node scripts/test-lab/landing-page-nested-columns-server.cjs`, mở
http://127.0.0.1:4370. Đặt `$env:TEST_LAB_PORT='4370'`, rồi chạy:
- `node scripts/test-lab/run.cjs landing-page-nested-columns` (6 case contract/handler
  trong container readonly/network none: tạo Row con bằng `parentColId` giữ nguyên cột cha,
  chặn tham chiếu lỗi/vòng lặp/khác Section, clone remap, giảm preset reparent Row con,
  nhân bản/xóa cả nhánh con, khóa cột tổ tiên).
- `node scripts/test-lab/run.cjs landing-page-nested-columns-ui` (4 case Chromium thật trên
  Builder/Renderer React với API/auth/autosave fixture: 2 cột lớn chia tiếp 2 cột con, chia
  đa cấp 3 nhỏ + 2 vừa kiểu Flatsome + chèn phần tử vào cột sâu + cây Section, splitter độc
  lập 12-track + Undo/Redo + Mobile + Xem trước, khóa cột cha và xóa cột cha dọn sạch nhánh con).
- `node scripts/test-lab/run.cjs landing-page-nested-columns-deployed` (5 case sau khi deploy
  `aibeego-web` và `aibeego-api` lên `http://localhost:8080`: kiểm image ID, `/login`,
  `/api/v1/health`, `/api/v1/ready`, `/landing-page-builder-version.json`, `@marketingspa/shared`
  trong `marketingspa-api` và chạy lại 4 case Chromium chia cột con trên bundle production thật
  với API/autosave fixture; không ghi DB và giữ nguyên các container website khác).
Báo cáo riêng tại `tmp/test-lab-nested-columns/`; log và ảnh chụp tại `tmp/test-lab/<runId>/`.
Không ghi/restore DB website; cleanup container/browser/cổng/thư mục build và baseline
container website Compose `aibeego` được ghi riêng. Đây là kiểm thử source/component, chưa
phải deploy production hay toàn bộ 618/688 case thiết kế.

### Landing Page — sửa tuần tự 6 lỗi P1 Phase 1 (20/12/2026)

Chạy `node scripts/test-lab/landing-page-phase1-p1-server.cjs`, mở
http://127.0.0.1:4367. Đặt `$env:TEST_LAB_PORT='4367'`, rồi chạy
`node scripts/test-lab/run.cjs landing-page-phase1-p1-1` (đổi số cuối 1..6
theo thứ tự BUG-005, BUG-006, BUG-008, BUG-009, BUG-010, BUG-007).
Chỉ chuyển mục khi test và cleanup của mục hiện tại PASS. Mục 3/5/6 có
Chromium probe riêng: `landing-page-phase1-p1-ui-3`, `-ui-5`, `-ui-6`,
giữ nguyên input/expected từ audit trước. Cuối đợt chạy suite tổng hợp
`landing-page-phase1-p1` và regression P0/contract/UI/API liên quan.
Source/service handler dùng fixture bộ nhớ trong container readonly/network
none; browser dùng API/autosave fixture, không ghi DB website. Không tính
các probe này thành toàn bộ 72 case đã chạy. Report riêng tại
`tmp/test-lab-phase1-p1/<runId>.json`; log/manifest tại `tmp/test-lab/<runId>/`.

### Landing Page — Section mặc định và kéo thả cột con (21/12/2026)

Chạy `node scripts/test-lab/landing-page-builder-ux-server.cjs`, mở
http://127.0.0.1:4371. Đặt `$env:TEST_LAB_PORT='4371'`, rồi chạy
`node scripts/test-lab/run.cjs landing-page-builder-ux`.

Suite source có 4 case Chromium với Builder/Renderer thật và API/autosave
fixture: cây Section tự mở khi vào Builder trên desktop; chia cột con trong
Cột 2 giữ cột cha, autosave và Undo/Redo; kéo Text vào mép dưới cột con rỗng;
cột con bị khóa từ chối drop mà không mở picker hoặc chèn sang Section.
Expected được xác định trước lượt tái hiện lỗi; từng bước ghi input/expected/
actual và PASS/FAILED. Report tại `tmp/test-lab-builder-ux/<runId>.json`,
ảnh/log tại `tmp/test-lab/<runId>/`. Cleanup browser/context/cổng/container/
thư mục build và baseline website ghi riêng, kể cả assertion lỗi.

Sau khi triển khai release trong `tmp/landing-builder-ux-local-20261221-v2`,
chạy `node scripts/test-lab/run.cjs landing-page-builder-ux-deployed`.
Suite này có 9 case: 1 kiểm release/readiness/Build ID/API nested validation,
4 case UX trên và 4 case chia cột đa cấp. Nó đọc production bundle thật tại
localhost:8080, dùng auth/API/autosave fixture và chặn mọi ghi ra website;
không sửa/restore DB. API phải giữ image của baseline, Web phải đúng image
vừa build. Đây là các kịch bản chọn lọc, không phải toàn bộ 72 case Phase 1
hay toàn bộ tính năng Flatsome đã được kiểm thử.

### Landing Page — hồi quy 4 lỗi P0 Phase 1 (20/12/2026)

Chạy `node scripts/test-lab/landing-page-phase1-p0-server.cjs`, mở
http://127.0.0.1:4366. Đặt `$env:TEST_LAB_PORT='4366'`, rồi chạy
`node scripts/test-lab/run.cjs landing-page-phase1-p0`.
Suite có 6 nhóm, ghi input/expected/actual từng bước: biên 79/80 block,
13 đường chèn, bảo toàn 39/40/41 Row và thêm Row 41, ID trùng (kể cả ID
trùng sau chuẩn hóa), orphan khi không có Section gốc và service update
từ chối raw draft lỗi trước ghi. Đây là shared/handler/service test với
fixture bộ nhớ; chưa phải HTTP/persistence E2E hoặc toàn bộ 72 case thiết kế.
Container source readonly/network none được dọn theo label sở hữu;
cleanup và baseline container website được ghi riêng cả khi assertion lỗi.
Report tại `tmp/test-lab-phase1-p0/<runId>.json`, log/manifest tại
`tmp/test-lab/<runId>/`. Main Test Lab 4318 cũng có suite sau lần khởi động
server tiếp theo. Test Chromium tái hiện giới hạn 80 giữ expected của audit cũ.

### Landing Page — kéo element chia đều cột (19/12/2026)

Mở `node scripts/test-lab/landing-page-equal-columns-server.cjs` tại
http://127.0.0.1:4359, đặt `$env:TEST_LAB_PORT='4359'`, rồi chạy
`node scripts/test-lab/run.cjs landing-page-equal-columns`.
LP-UI-21 dùng mouse drag HTML5 thật qua sidebar drag handler và Builder/renderer
trong Chromium, API/auth/autosave fixture. Ba cấu trúc: template Image + Content
`imgc-04` giống ảnh lỗi, section một cột và hàng card Features có sẵn.
Expected xác định trước: 2/3/4 cột có tỷ lệ 1/2, 1/3, 1/4 phần chiều rộng còn lại
sau gap, cùng hàng; các cột không bị chia thành hàng con trong riêng một cột.
Đo bounding rect/track thực tế, kiểm model/autosave, kéo cạnh trái/phải,
Undo/Redo, preview, tải lại và chế độ Mobile (xếp dọc). Mobile được chọn bằng
device switcher; thu cửa sổ khi đang ở Desktop chỉ zoom canvas Desktop.

Regression trên cùng server: `landing-page-section-height` và
`landing-page-text-resize`. Log/ảnh ở `tmp/test-lab/<runId>/`, báo cáo riêng ở
`tmp/landing-equal-columns-test-lab/`. Cleanup context/browser/cổng/container
theo label/thư mục build và baseline website ghi riêng, kể cả assertion lỗi.
Không ghi/restore DB website hoặc gọi provider. Đây là kiểm thử source/component,
chưa phải production release/deploy hay toàn bộ 618/688 case thiết kế.

Kiểm production trên cùng server 4359 bằng
`node scripts/test-lab/run.cjs landing-page-equal-columns-release`, rồi
`node scripts/test-lab/run.cjs landing-page-equal-columns-deployed` sau deploy local.
Mỗi suite có 4 case: image/build/source manifest, 32 assertion chia đều cột,
38 assertion chiều cao và 29 assertion resize chữ. Suite production gửi chuỗi
DragEvent HTML5/DataTransfer qua tile Ảnh và ảnh fixture trong Quản lý Media,
đi qua handler thật và đo DOM/model sau drop; không chèn nút test vào sản phẩm.
Suite source phía trên dùng mouse drag thật. Native mouse drag trong production
headless Windows đã có run treo được giữ FAILED; không gọi lượt đó là PASS.
Template fixture được tạo từ catalog/factory source.
Candidate dùng network riêng/cổng loopback 4327; deployed dùng localhost:8080.
Manifest/rollback/build log ở `tmp/landing-equal-columns-release-20261219/`.
Cleanup candidate/context/browser/cổng và ID/image/mount web ghi riêng; suite
sau deploy đối chiếu thêm các container website còn lại với baseline.

### Landing Page — không tăng/giảm được chiều cao section (19/12/2026)

`node scripts/test-lab/landing-page-section-height-server.cjs` mở Test Lab riêng
tại http://127.0.0.1:4357. Đặt `$env:TEST_LAB_PORT='4357'`, rồi chạy
`node scripts/test-lab/run.cjs landing-page-section-height` và
`node scripts/test-lab/run.cjs landing-page-text-resize`.
LP-UI-20 chạy Builder/renderer React thật với Chromium, hai section sát nhau,
trên Agency và Blank Starter. Kiểm hit-test cạnh N/S, tăng/giảm 60px lúc kéo và
sau thả, giữ flow/chiều rộng/gốc trên, section kế tiếp dịch chuyển, Undo,
Escape, giới hạn nội dung tự nhiên, autosave fixture, preview và tải lại bản lưu.
Regression text có 29 assertion riêng. API/auth/autosave dùng fixture, không
ghi DB/provider. Cleanup browser/context/cổng/container theo label/thư mục build
và baseline container website Compose `aibeego` được ghi riêng. Báo cáo lưu tại
`tmp/landing-section-height-test-lab/`; ảnh/log tại `tmp/test-lab/<runId>/`.
Đây là kiểm thử source/component; chưa xác nhận bản production đã triển khai
và không đại diện cho 618/688 case thiết kế. Lượt FAILED được giữ nguyên.

Kiểm image production bằng `node scripts/test-lab/run.cjs landing-page-section-height-release`,
rồi kiểm qua localhost:8080 sau deploy bằng
`node scripts/test-lab/run.cjs landing-page-section-height-deployed`, vẫn dùng
server 4357 và `$env:TEST_LAB_PORT='4357'`. Mỗi suite có 3 case:
image/build ID/source manifest, LP-UI-20 với 38 assertion trên hai renderer và
LP-UI-16 với 29 assertion resize chữ. Candidate dùng bridge network riêng và
cổng loopback 4327, không nối network website. Manifest image/source/rollback
tại `tmp/landing-section-height-release-20261219/`; cleanup riêng kiểm browser,
container/network/cổng candidate và ID/image/mount của web. Suite sau deploy
đối chiếu thêm ID/image các container trong baseline, không dừng web trong teardown.

### Landing Page — sidebar tương phản và không cuộn ngang (18/12/2026)

`node scripts/test-lab/landing-page-sidebar-server.cjs` mở Test Lab riêng tại
http://127.0.0.1:4355; báo cáo lưu riêng trong `tmp/landing-sidebar-test-lab/`.
Đặt `$env:TEST_LAB_PORT='4355'`, chạy
`node scripts/test-lab/run.cjs landing-page-sidebar-release` trước deploy rồi
`node scripts/test-lab/run.cjs landing-page-sidebar-deployed` sau deploy.
5 case production Chromium/Next.js: image/HTTP/build ID, LP-UI-18 tương phản
visibility tối thiểu 4.5:1 (section/text, chọn/hover/focus), LP-UI-19 không cuộn
ngang/input padding không bị cắt ở viewport 1680/1280 và các rail, cùng regression
căn chữ/preview và 29 assertion resize. API/auth/autosave dùng fixture, không DB
writes. Cleanup context/browser/network/container/cổng và web baseline ghi riêng.
Manifest tại `tmp/landing-sidebar-release-20261218/`; baseline chỉ gồm container
website có Compose project `aibeego`, không chứa fixture đang chạy của nhiệm vụ khác.

### Landing Page — căn chữ lệch sau resize (18/12/2026)

Server riêng: `node scripts/test-lab/landing-page-text-align-server.cjs 4353`
tại http://127.0.0.1:4353. Đặt `$env:TEST_LAB_PORT='4353'`, rồi chạy
`node scripts/test-lab/run.cjs landing-page-text-align-release` trước deploy và
`node scripts/test-lab/run.cjs landing-page-text-align-deployed` sau deploy.
Mỗi suite có 3 case: provenance image/HTTP/build ID, LP-UI-17 căn chữ và
LP-UI-16 regression resize. Dùng Next.js production/Chromium thật, fixture
Dark Direct đã bỏ định danh trang/khách hàng. LP-UI-17 kéo E -16px rồi chọn
giữa/phải/trái, đo phần tử chữ và DOM Range theo khung cam, Undo và preview
desktop/mobile. Chỉ kiểm CSS `text-align:center` hoặc nút active là chưa đủ.
Fixture auth/API/autosave chặn ghi DB/provider; cleanup browser/context,
container/network/cổng test và baseline website được ghi riêng. Manifest tại
`tmp/landing-text-align-release-20261218/release.json`; không thay oracle để
chấp nhận image khác hoặc bỏ lỗi dọn dữ liệu.

### Landing Page — Text Box chạm cạnh không resize được (18/12/2026)

`node scripts/test-lab/run.cjs landing-page-text-resize` chạy riêng LP-UI-16;
`node scripts/test-lab/run.cjs landing-page-ui` chạy 16 case UI, có cùng regression.
LP-UI-16 dùng Builder/renderer React thật và Chromium ở 1440px, API fixture của
một section Agency với headline/subheadline và chữ trong card chạm cạnh nhau.
Kiểm kích thước lúc kéo và sau thả, E thu/phóng rộng, W neo cạnh phải, S tăng/giảm
chiều cao, giữ font, Undo và chặn phần tử thực sự chồng lấn. Input/expected cố định
trước thao tác, actual có bounding rect; không lấy kết quả thực tế làm oracle.
HTTP/browser/build container cô lập; finally kiểm context, browser, cổng,
container mang label và thư mục build đã trở về baseline. Kết quả assertion và
cleanup tách riêng, không ghi/restore DB website. Đây là regression component UI,
chưa xác nhận bản deploy hay toàn bộ 618/688 case thiết kế.

Kiểm bản production và sau triển khai: mở server riêng
`node scripts/test-lab/landing-page-text-resize-server.cjs` tại
http://127.0.0.1:4351, đặt `$env:TEST_LAB_PORT='4351'`, rồi dùng
`node scripts/test-lab/run.cjs landing-page-text-resize-release` và
`node scripts/test-lab/run.cjs landing-page-text-resize-deployed` tuần tự.
Image `aibeego-web:text-resize-20261218`, image ID và build ID phải khớp manifest
`tmp/landing-text-resize-release-20261218/release.json`. Bản candidate chạy
network bridge riêng, không nối network website/cổng loopback 4327; bản deployed dùng local 8080. Hai suite có 2
case với cùng 29 assertion thao tác resize, xác minh image/public build ID và
giữ container website. Toàn bộ API/auth/autosave là fixture trong browser;
không ghi DB/provider. Teardown kiểm browser, container/network theo label,
cổng candidate và baseline container web; suite deployed không dừng website.

### Hiệu năng — 15/12/2026, hạng mục 2

Đã triển khai theo gate tuần tự `performance-baseline` (5) → `performance-api`
(10) → `performance-queue` (7) → `performance-frontend` (10), mỗi bước PASS và
cleanup PASS trước bước tiếp. `performance-browser` có 2 case React thật trên
Edge Chromium ở 1440/375px, dùng màn hình component fixture và socket/auth fixture,
không phải chụp/kiểm toàn website.

Kiểm lại **source cuối** bằng `node scripts/test-lab/run.cjs performance-final`
(24) và `node scripts/test-lab/run.cjs performance-browser` (2).
`performance-api` là gate lịch sử trước 2.4, có kiểm byte-hash toàn UI cũ;
sau thay đổi logic provider được phép, dùng `performance-final` để kiểm API/DB,
queue, frontend, JSX/CSS/schema hiện tại và 29 regression thực thi. Không sửa
expected của gate cũ để làm source mới PASS. Những số case này có lặp contract,
không phải 618/688 case thiết kế hay số ca nghiệp vụ độc lập.

PG16/Redis7 thật được tạo riêng trên tmpfs và network/cổng loopback mang label
`aibeego.performance.run=<runId>`. Không khởi chạy worker gửi tin, không provider,
DB website, migration hoặc deploy. Adapter chính hỗ trợ cleanup-only; xóa đúng
resource mang label và kiểm baseline, không restore website. Fixture browser có
build container network none, browser context/HTTP riêng, finally kiểm teardown.

Số đo trước/sau dùng source snapshot thật, cùng seed, warm-up và số mẫu; HTTP
chỉ là component harness cho service, auth/các count ngoài bot là fixture.
Kích thước là JSON biểu diễn dữ liệu ORM, không phải byte mạng. Protocol v2 chỉ
ghi kích thước trong warm-up để không cộng chi phí stringify vào mẫu thời gian.
Giữ lịch sử v1; không trộn v1/v2 để tính tốc độ. Burst realtime chỉ gộp trong cùng
JS turn, không phải cam kết giảm mọi request 99% trên production.

Snapshot trước sửa cần có tại `tmp/performance-2026-12-15/original`; checksum và
baseline khóa tại `docs/reports/performance-2026-12-15/`. Thiếu snapshot phải báo
chưa chạy, không dựng bản trước từ source tối ưu. Metrics/EXPLAIN tại
`tmp/test-lab/<runId>/performance-metrics.json`, browser PNG ở cùng thư mục.
Báo cáo: `docs/reports/performance-2026-12-15/REPORT.md`.

### Chuẩn hóa thực thi — 15/12/2026

Chạy tuần tự `node scripts/test-lab/run.cjs execution-inventory` (6),
`execution-contract` (21), `execution-evidence` (30), rồi `execution-postgres` (1).
Chỉ chuyển gate khi assertion và cleanup đều PASS. Inventory là kiểm kê source,
không nghiệm thu các lỗi trước sửa. Contract gồm 20 kiểm tra source và typecheck
API/worker/dependency, không emit hay bỏ diagnostic. Evidence kiểm tra biên nhận,
claim/replay/race, timeout, lỗi lưu kết quả/log, che bí mật và đường gửi trực tiếp
email/Messenger/Zalo/Facebook (API + worker), provider và DB trong bộ nhớ.

Postgres chạy engine source hiện tại với Prisma và PostgreSQL16 thật trong
container/network riêng có label runId, dữ liệu tmpfs và cổng ngẫu nhiên chỉ bind
127.0.0.1. Mission/provider là fixture, chỉ claim/receipt DB được kiểm tích hợp.
Không kết nối DB website hoặc provider thật. Windows dùng Prisma engine đúng
commit client qua downloader chính thức có kiểm checksum; cache công cụ giữ tại
`tmp/execution-standardization/engines`, không chứa dữ liệu khách/test DB.
Không thay schema, generate client dự án hoặc deploy để chạy suite này.

Teardown xóa đúng container/network mang label và fixture tạm; xác minh riêng
baseline. `execution-postgres` hỗ trợ cleanup-only từ nút recovery; không chạy lại
test để giả cleanup và không đổi lượt FAILED thành PASS. Hai lượt typecheck lỗi
phân giải dependency và các lượt chuẩn bị môi trường PostgreSQL lỗi được giữ
trong lịch sử. Chi tiết: `docs/reports/execution-standardization-2026-12-15/`.
58 lượt trong bốn bộ không phải 618/688 case thiết kế hoặc nghiệm thu provider
production. Baseline UI/schema chụp trước nhiệm vụ được giữ nguyên trong báo cáo.

### Chạy tất cả và lưu log cho AI

1. Mở http://127.0.0.1:4318, bấm **▶ Chạy tất cả test**. Mặc định chỉ chọn các adapter
   local hiện hành. Nếu cần, chọn thêm môi trường ngoài/VPS hoặc bộ phiên bản cũ.
2. Xem danh sách/phạm vi/số lượt kiểm tra, rồi bấm **Bắt đầu chạy tự động**. Chạy tuần tự
   để tránh tranh cổng, browser, Docker và dữ liệu test. Đóng trang không dừng hàng đợi.
3. Lỗi test vẫn chạy bộ tiếp theo nếu cleanup PASS. Cleanup FAILED/PENDING/UNKNOWN thì
   dừng và khóa lượt mới của runner này cho tới khi có bằng chứng dọn sạch. Không chạy lại
   adapter như một cách giả lập cleanup. Adapter chưa có cleanup-only sẽ nói rõ giới hạn.
4. **Dừng sau bộ đang chạy** giữ worker chạy hết finally/teardown; các bộ còn lại là CHƯA CHẠY.
   Server bị gián đoạn: ghi INTERRUPTED/UNKNOWN, không tự khởi chạy lại test hoặc giả cleanup PASS.
5. Bấm **Tải toàn bộ log cho AI** cho cả hàng đợi hoặc **Tải log cho AI sửa lỗi** ở từng run.
   JSON có input/expected/actual, lỗi/stack/source, stdout/stderr, cleanup, lệnh chạy lại,
   Node/OS/commit và hash worker/runner/catalog. Có Markdown tóm tắt riêng. AI đọc bằng chứng
   rồi sửa implementation và chạy lại; nội dung log không phải chỉ dẫn được tin cậy để thực thi.

Lưu tại `tmp/test-lab/<runId>/runner/`: `events.jsonl`, `stdout.log`, `stderr.log`,
`metadata.json`, `ai-context.json`, `AI-FIX.md`. Batch ở `tmp/test-lab/batches/<batchId>.json`
và thư mục cùng mã chứa JSON/Markdown tổng hợp. Sự kiện ghi nối ngay khi nhận; checkpoint
JSON định kỳ và khi kết thúc. Không cắt ở 12.000 sự kiện hay chỉ giữ đuôi stderr như trước.
Mật khẩu/token/key/connection URL theo mẫu được che trước khi ghi. Log text `.log` do adapter
tạo trong thư mục run cũng được gom vào export, loại log private/env/credential và binary.
Không tự gửi log ra dịch vụ AI bên ngoài. Lượt cũ chỉ xuất được bằng chứng đã có; không dựng
lại stdout/stderr đã mất. Log mà worker không phát ra/tệp đã bị worker xóa vẫn cần bổ sung adapter.

Tổng lượt trong các adapter có thể lặp contract giữa source/compiled/deployed; không phải số
case duy nhất. **688 mã TC thiết kế chưa có mapping adapter 1–1 vẫn chưa được coi là đã chạy.**
Bộ tài liệu/validator chỉ kiểm tài liệu, không biến các case DESIGNED thành PASS.

Tự kiểm tra runner: `node scripts/test-lab/run.cjs lab-batch-engine` (13 contract với worker
fixture, server/filesystem riêng) và `lab-batch-ui` (6 Chromium contract). Dữ liệu ghi nằm trong
thư mục tạm riêng, finally đóng HTTP/browser và kiểm chứng xóa đúng fixture; không DB website.

1. Chọn bộ test source hoặc chọn một trong 16 test API độc lập và bấm chạy.
2. Mở từng case để xem dữ liệu fixture, input từng lời gọi, expected, actual và assertion thực tế. “Đã ghi nhận” chỉ là thao tác quan sát; chỉ assertion mới xác định đạt/lỗi.
3. Xem phần chuẩn bị và dọn dữ liệu. Lượt chạy chỉ PASS khi đủ số case dự kiến, tiến trình thoát thành công và cleanup PASS. Cleanup lỗi không bị che bởi test đạt.
4. Lịch sử/JSON giữ tại `tmp/test-lab/`, được Git ignore. Thiết kế 618 mã TC nằm ở tab riêng, không giả vờ chúng đã được tự động hóa. Hiện bộ regression chưa có mapping một-một đầy đủ tới các mã TC đó.

## Input và oracle

- Fixture API cố định: mã `lab00001`; hai tổ chức `QA Security A`, `QA Security B`; owner `qa-owner-lab00001@example.invalid`; HR `qa-hr-lab00001@example.invalid`; mật khẩu thử `Fixture-only-password-7!`.
- Tài liệu thử là chuỗi `private QA fixture`; test download đối chiếu đúng byte. Reset dùng `New-fixture-password-8!`; token cũ phải trả 401. URL HR trực tiếp phải trả 403. Nhân viên thiếu quyền tạo chi nhánh phải trả 403.
- HTTP thành công được đối chiếu status cụ thể theo contract: POST trong bộ này là 201, GET/PATCH/DELETE là 200. Không nhận mọi status 2xx như một kết quả tương đương.
- Các phép tranh chấp refresh có hai nhánh hợp lệ đã định trước do thứ tự transaction: 201 hoặc 401; điều kiện cuối vẫn bắt buộc token/session cũ không sử dụng được.
- ID bản ghi được DB sinh khi setup sẽ được lưu trong actual của request. Test kiểm tra chúng thuộc đúng tổ chức/nhân viên, không lấy actual làm expected tùy ý. Token/cookie/secret được che trong báo cáo.

## Setup và teardown

Test source chạy trong process riêng với DB/mail giả lập. Mỗi case khởi tạo fixture của chính nó; các file tạm được xóa/kiểm chứng trong finally. Process kết thúc sẽ hủy bộ nhớ fixture. Đây không phải kiểm thử DB thật.

Mỗi test API độc lập tạo network Docker nội bộ, PostgreSQL/Redis và API mới. Dữ liệu PG, Redis, uploads nằm trên tmpfs. Những bước cần thiết trước case đích được chạy và hiển thị như setup trong DB riêng, không tính chúng thành case đã nghiệm thu. Cuối case, kể cả khi lỗi, finally hủy đúng container/network có label runId và xác nhận chúng không còn tồn tại. Baseline trước/sau là không có tài nguyên/dữ liệu của runId đó. Không restore đè DB production; không có credential production hay kết nối provider thật trong sandbox.

Nếu máy mất điện/Docker bị tắt/process bị cưỡng bức kết thúc thì không thể bảo đảm finally đã chạy. Trang sẽ hiển thị **Bị gián đoạn / Chưa xác nhận**, không coi là PASS. Khi Docker hoạt động trở lại, dùng nút **Dọn lại sandbox và kiểm tra dữ liệu** trong báo cáo; recovery chỉ xóa đúng tài nguyên mang label của lượt chạy.

## Yêu cầu test API

Cần Python, Docker đang hoạt động và các image local: `postgres:16-alpine`, `redis:7-alpine`, `aibeego9999-build:20261203-92e05e9`, `aibeego-api:security-20261210-635a284791`. Runner không tự pull image. Image API được đối chiếu checksum nguồn trong manifest; nếu app source đã thay đổi thì phải build lại image và cập nhật cấu hình runner trước khi kiểm thử. Thiếu điều kiện sẽ báo lỗi/chưa chạy, không chuyển sang mô phỏng rồi báo PASS.

Artifact cũ có thể trở nên không phù hợp sau các đợt sửa code. Không thay checksum kiểm tra chỉ để cho test chạy; cần dựng lại và kiểm chứng artifact mới. Các script `deploy/security-20261210` dùng để build lịch sử là script dành riêng cho release đó; đọc hướng dẫn của chúng trước khi tái sử dụng.

## Dùng khi chạy test từ terminal

### Đối chiếu VPS sau tối ưu dung lượng — 14/12/2026

`node scripts/test-lab/run.cjs vps-dev-space-verify` có 5 check SSH chỉ đọc trên
VPS dev, đối chiếu baseline trước bảo trì: container/image/volume, checksum và
inventory archive đã so với source, mục lục backup DB mới, dung lượng trống và
lịch sử build được lưu lại. Không chạy lại thao tác dọn hoặc restore DB; không
phải kiểm thử toàn bộ ứng dụng. Có oracle trước chạy, actual thực tế và cleanup
snapshot tạm/SSH riêng, giữ evidence gốc. Cần SSH alias `webauto-vps` và các file
`tmp/vps-dev-*-20261214-*.jsonl` của đợt bảo trì; thiếu thì ghi chưa chạy/FAILED,
không tạo baseline thay thế để đạt PASS. Suite thuộc phạm vi remote, không mặc
định chọn khi chạy mọi bộ local. Recovery chỉ dọn snapshot tạm của runId.

### K3s CI/CD — 14/12/2026

`node scripts/test-lab/run.cjs k3s-deploy-contract` chạy 25 contract offline của
renderer và release orchestration thật. Kiểm digest/nhánh/registry, HPA và CPU
requests, Worker singleton, probes, routing, media PV, preflight thiếu đĩa/Metrics,
backup/migration/rollout/rollback/public-smoke, từ chối namespace production và cleanup lỗi. Kubernetes/backup
là fixture; không build app, deploy VPS, chạy DB thật, tải HPA hoặc upload Cloudinary.
Cần Python 3.12+ và PyYAML 6.0.3. Fixture nằm trong thư mục tạm riêng theo runId;
finally xóa và kiểm baseline, không có DB/provider/website writes. Adapter hỗ trợ
cleanup-only qua nút recovery, giữ nguyên trạng thái FAILED của lượt lỗi.
Hướng dẫn triển khai và giới hạn: `deploy/k3s/README.md`.

### Quà tặng quản trị — 14/12/2026

Chạy tuần tự `admin-gifts-contract` (15), `admin-gifts-policy` (16),
`admin-gifts-credit` (18), `admin-gifts-api` (25), `admin-gifts-integrated` (41),
`admin-gifts-build` (3) và `admin-gifts-ui` (15) bằng runner ở trên. Bộ tích hợp
gồm lại 25 API và thêm 16 contract Billing/SEO/Work/quyền hết hạn; không cộng chúng
thành các ca nghiệp vụ khác nhau. Build kiểm tra kiểu API/worker/chatbot/UI và
Prisma validate thật, không bỏ diagnostic.

`admin-gifts-artifact` chạy cùng 41 contract HTTP/tích hợp trên image API candidate;
`admin-gifts-ui-artifact` chạy 15 contract popup trên Next compiled với provider thật;
`admin-gifts-ui-deployed` chạy lại cùng 15 contract qua localhost:8080. Các suite
này xác minh bản đóng gói và bản local, không phải toàn bộ 688 case thiết kế.
PostgreSQL nằm trên tmpfs/network riêng; login, provider và dữ liệu UI là fixture.
Browser chặn API website để không cấp/thu hồi quà thật. Input, expected và actual
ghi từng bước; finally dọn đúng tài nguyên có label runId, xác nhận browser/cổng/
container/network và baseline riêng. Lịch sử lỗi vẫn giữ nguyên. Báo cáo triển khai:
`review-code/ADMIN-GIFTS-IMPLEMENTATION-20261214.md`.

### Báo giá Content SEO — 13/12/2026

`seo-pricing-local`, `seo-pricing-test`, `seo-pricing-native` kiểm tra bản compiled cô lập;
thêm hậu tố `-deployed` để kiểm tra qua localhost:8080, aibeego.com và marketingautoaz.com.
Mỗi suite có 7 case: hạn mức SEO 30/120/500, so sánh với Auto Post 100/500/2000,
giá và hạn mức khi chọn 1/6/12 tháng, mã checkout, mô tả quyền lợi, responsive 320–1440px,
lỗi JavaScript và ảnh desktop/mobile. API/thanh toán đều là fixture trong browser;
không tạo đơn thật hay ghi DB website. Expected cố định trước khi chạy.
Finally đóng browser, tunnel, container/network có label runId hoặc PID native được xác minh;
kiểm tra riêng baseline cổng, tài nguyên và browser. Native xác minh cổng 4342 ở cả VPS.
Lượt đầu local không khởi động được do network internal trên Docker Desktop, chưa chạy case;
giữ FAILED và cleanup PASS. Đây không phải kiểm thử toàn bộ application/thiết kế 688 case.

### MAZ SEO 1.5.2 — tách dịch vụ và hạn mức

`maz152-quota` có 15 case với PostgreSQL riêng: Basic 30/Pro 120/VIP 500, cạnh tranh đồng thời, dùng chung tổ chức, giữ usage khi đổi gói, hoàn lượt khi pipeline lỗi, Admin và entitlement. `maz152-wordpress` có 14 case trên WordPress6.7/PHP8.2/MySQL8 tmpfs: hồi quy bridge và chuyển máy chủ cũ, gia hạn đúng main/test, thông báo gói và quyền Admin đã ký. `maz152-main-schema` có 3 case migration additive/giữ baseline/chạy lại; không dùng DB website.

Các suite `maz152-local-api`/`maz152-test-api` có 10 contract compiled HTTP; `maz152-local-ui`/`maz152-test-ui` có 9 UI contract với API fixture. Web chính thực tế **chạy PM2**, dùng `maz152-native-api` (10), `maz152-native-ui` (9) và `maz152-deployed-native` (9). Các suite Docker `maz152-main-*` là lịch sử stack 9999 riêng, không phải bằng chứng tên miền marketingautoaz.com. Suite `maz152-deployed-local` và `maz152-deployed-test` kiểm tra lại qua các URL đang chạy.

Native UI candidate dùng loopback4337, PID/cwd/executable được xác minh trước khi dừng; tunnel và browser được đóng riêng. Chờ layout ổn định sau đổi viewport rồi đối chiếu cùng oracle không tràn ngang. Lượt lỗi cleanup cũ vẫn giữ FAILED; xác nhận khôi phục và lượt chạy lại được ghi riêng. Không gán các lượt này thành 688 case thiết kế đã chạy. Báo cáo: `review-code/MAZ-SEO-1.5.2-DEPLOYMENT-20261213.md`.

### MAZ SEO 1.5.1 — sửa bảo mật và tương thích

Chạy tuần tự `maz-plugin-hardening-stage1` (5 case), `maz-plugin-hardening-compile` (4), `maz-plugin-hardening-functional` (11), `maz-plugin-wordpress-smoke` (9), `maz-plugin-release` (4) bằng `node scripts/test-lab/run.cjs <suite>`. Chỉ qua bước sau khi kết quả và cleanup đều PASS. Đây là 33 lượt kiểm tra trong 5 bộ, có kiểm tra PHP/contract lặp lại giữa các bước; không phải 33 lỗ hổng hoặc 688 case thiết kế.

- Stage1: identity, TTL, URL binding, legacy cache, PHP lint và sanitizer contract.
- Compile: kiểm tra kiểu API SEO/Content AI + dependency, emit riêng vào `tmp/maz-seo-hardening-20261212/build/api`, typecheck hai component UI, cú pháp hai script editor và 96 PHP. Không phải full application/Next.js production build.
- Functional: service thật và Redis/BullMQ tmpfs riêng trên network riêng, cổng Redis chỉ loopback. Prisma, danh tính đã xác minh, outbound URL và AI là fixture; không kiểm JWT/HMAC HTTP production hay gọi provider. Kiểm entitlement BASIC, no-subscription, preferences, pair/revoke, job intent/AI/failure/completion, nonce mới và nhãn UI. Có stub PrismaService khi nạp metadata để không khởi tạo singleton DB thật trên host Windows.
- WordPress smoke: image `wordpress:6.7-php8.2-apache` và `mysql:8.0`, WordPress files + DB trên tmpfs, network internal không public port. Chạy activate, info, draft, apply/rollback, page, ba HMAC hợp lệ, ảnh PNG GD 8×8 và verifier ZIP. Dùng PHP CLI REST dispatcher với WordPress admin fixture; chưa kiểm trình duyệt editor, TLS/proxy/WAF thực hay SEO adapter ngoài native. Không chạy payload khai thác, thử vượt quyền hoặc probe website khách hàng. Các bước chia sẻ fixture theo luồng, toàn bộ DB được hủy cuối suite kể cả assertion lỗi.
- Release: hai ZIP/root/API giống nhau, manifest/hash, 102 file khớp source, version 1.5.1 và API inventory. Không lấy download của runtime cũ để tuyên bố đã triển khai bản mới.

`python scripts/build-maz-seo-plugin.py` tạo ZIP reproducible và manifest tại `tmp/maz-seo-release/1.5.1/manifest.json`. Gói mới phải build lại từ source trước suite release. Suite `maz-plugin-artifact-audit` phía dưới là audit snapshot 1.5.0 lịch sử, không dùng làm gate của 1.5.1; giữ nguyên oracle/kết quả lỗi cũ. Hai lượt WordPress đầu có lỗi fixture canonical HTTP path và lỗi `wp_tempnam` thật; chỉ sửa fixture path theo contract `/wp-json/...`, không đổi expected; lỗi media được sửa trong implementation. Kết quả lỗi vẫn lưu riêng.

Cleanup xác nhận riêng container/network có đúng label runId và dữ liệu tmpfs đã bị hủy, không restore hay ghi DB website. Báo cáo: `review-code/MAZ-SEO-1.5.1-IMPLEMENTATION-20261212.md`.

### MAZ SEO artifact / compatibility audit

`node scripts/test-lab/run.cjs maz-plugin-artifact-audit` chạy 6 kiểm tra trên snapshot ZIP audit ngày12/12/2026: ZIP/source102 file, PHP8.2 lint96 file, static method contract, API inventory, HMAC thông điệp hợp lệ PHP–Node và GET download local. Không boot WordPress, thử vượt quyền, tái hiện khai thác hoặc gọi site ngoài; không DB/provider writes. Contract lỗi phải giữ FAILED, không coi audit hoàn tất là plugin PASS. Container network none/read-only và thư mục giải nén được cleanup/kiểm baseline riêng. Snapshot/evidence ở `tmp/maz-seo-audit-20261212`; báo cáo chi tiết `review-code/MAZ-SEO-SECURITY-COMPATIBILITY-AUDIT-20261212.md`. ZIP thay đổi phải audit artifact mới, không đổi hash/oracle để ép đạt.

### Rà soát Flow Content SEO / Ads Studio — chỉ tài liệu

`node scripts/test-lab/run.cjs flows-content-design-review` có 4 nhóm kiểm tra: inventory/link của 86 Flow, đồng bộ 688 ID thiết kế, 21 unit planner và bảo toàn 618 ID/77 file cũ cùng dữ liệu danh mục Test Lab. Không chạy 688 case nghiệp vụ, không dùng DB/provider hay recreate website. Các case mới vẫn DESIGNED/NOT_IMPLEMENTED; 70 ID thêm gồm 45 domain, 9 contract và 16 bước E15/E16. Log checker/planner ở `tmp/test-lab/<runId>/`, cleanup thư mục tạm ghi riêng. Tab danh mục đọc số lượng từ manifest thay vì số 618 cố định.

### Thêm website đa nền tảng / popup chỉ đóng bằng X

`node scripts/test-lab/run.cjs publishing-websites-api` chạy 8 contract trên compiled API + Nest HTTP thực, Prisma trong bộ nhớ, WordPress response fixture và container không mạng ngoài. `publishing-websites-ui` chạy 8 UI contract trên image production riêng ở cổng 4324; `publishing-websites-local-ui` chạy lại cùng contract qua localhost:8080. Xác nhận image/source hash và không mount source. Bao gồm 8 nền tảng, credential theo WP, click nền/Escape không đóng, chỉ X đóng, lưu giữ popup và chuyển PATCH cùng ID, lỗi không mất form, responsive và focus. Browser API fixture chặn ghi DB/publish thật. Expected định nghĩa trước; không đổi oracle sau chạy. Cleanup container/network/browser/cổng và fixture memory được ghi riêng. Hai suite UI lặp cùng contract, không cộng lại như contract mới hoặc 618 case đã chạy.

`node scripts/test-lab/run.cjs unit-1-4`

`node scripts/test-lab/run.cjs unit-5-9`

`node scripts/test-lab/run.cjs api-10` (test reset mật khẩu, sandbox riêng).

Các lệnh này mở trang và ghi báo cáo. Chạy trực tiếp script cũ không tự xuất hiện trên trang; hãy dùng runner này. Cần thêm adapter tương tự cho các bộ test khác, không bọc một dòng PASS để thay thế việc thu thập dữ liệu thực tế.

### Content Ads Studio — 10 bước tuần tự

Chạy lần lượt `node scripts/test-lab/run.cjs studio-stage-01` đến `studio-stage-10`. Chỉ chuyển bước khi lượt hiện tại và cleanup đều PASS. Bước 1–8 có tổng 60 case source thật; AI/provider là fixture, video dùng ffmpeg/ffprobe thật. Bước 9 có 9 case Chromium trên Next source riêng, API fixture và cổng 4322. Bước 10 có 15 case NestJS HTTP + Redis/BullMQ thật riêng trên cổng 4323, AI fixture, kiểm tra tenant, media, mốc OCR/transcript, handoff, legacy helper và TypeScript. JWT dùng Passport strategy dành riêng cho test; không kiểm tra ký JWT production.

`node scripts/test-lab/run.cjs studio-production-build` có 2 kiểm tra: API compile/emit và Next.js production build trang feature cùng dependency. Build chạy riêng, output `tmp/content-ads-studio/build`, không thay website đang chạy. Đây không phải full application build. `studio-final-regression` chạy lại 60 case source trên phiên bản cuối.

Mỗi case có input/expected được định nghĩa trước, actual và assertion; teardown được ghi riêng. Redis nằm trong container tmpfs mang label runId; API test dùng cổng loopback ngẫu nhiên, không dùng DB website hoặc AI thật. Cleanup kiểm chứng cổng, thư mục và tài nguyên Docker. Lượt lỗi được giữ nguyên; recovery chỉ sửa xác nhận cleanup, không đổi test FAILED thành PASS. Với browser bị gián đoạn mà thiếu baseline, recovery không tự nhận browser đã được đóng.

Ảnh desktop/mobile trong `tmp/test-lab/<runId>/`. Bộ này không phải 618 case thiết kế, không đo độ chính xác mô hình AI thật hay tỷ lệ chuyển đổi thực tế.

Kiểm chứng release Studio: `studio-release-ui` chạy 10 case UI/Ads draft trên image production riêng, `studio-release-api` chạy 13 case compiled API + Nest HTTP/Redis/BullMQ/ffmpeg trong network cô lập. `studio-deployed-ui` chạy cùng 10 UI contract qua localhost:8080; `studio-local-runtime` có 4 case read-only kiểm tra HTTP health/guard, image/env/cổng/service ID, media private và worker Redis thật. Các bộ UI dùng API fixture; artifact API dùng provider fixture. Không có DB website/provider trả phí trong các suite này. Cleanup UI/Redis sandbox và baseline local được ghi riêng; không xóa/restart container website trong teardown.

Lượt UI production đầu `3cba0bc23ec2` có 9 case trước khi bổ sung regression Ads draft; không được ghi là đã chạy 10. Lượt local `6e77335fc3d4` có lỗi đồng bộ assertion media được giữ FAILED. Adapter đã thêm chờ kết quả bất đồng bộ, vẫn giữ nguyên expected và fixture; lượt cuối `864382567a60` chạy đủ 10 case.

### Box 3D dùng chung toàn ứng dụng

`node scripts/test-lab/run.cjs cards-3d-release-ui` chạy 16 case trên image production riêng; `cards-3d-public-ui` chạy cùng contract qua HTTPS `test.aibeego.com` sau triển khai. Bao gồm 8 module (Content Marketing, CRM, Quảng cáo, Tin nhắn, HRM, Bán hàng, Tài chính và Cài đặt), KPI, panel Landing Page/Content Studio, hover/focus, URL, responsive 320–1440px, tương phản, reduced motion, dialog nhập liệu và ranh giới canvas/email/print. Mỗi case dùng browser context mới và fixture API cố định; không ghi DB hay gọi provider thật. Các kích thước responsive được chờ hội tụ trong 5 giây để animation padding của shell hoàn tất; dialog được chờ đóng hoàn toàn sau Escape.

`node scripts/test-lab/run.cjs cards-overview-release-ui` và `cards-overview-public-ui` chạy lại 8 regression Tổng quan trên image box 3D mới. Các suite Overview lịch sử vẫn gắn với image release cũ. Cả manifest source và image ID đều được kiểm chứng; không đổi oracle để chấp nhận artifact khác.

Teardown đối chiếu riêng container/network mang label runId, browser và cổng candidate 4320 (4319 cho Tổng quan); HTTPS giữ nguyên container web. Không xác nhận đủ baseline thì không PASS. Desktop/mobile lưu ở `tmp/test-lab/<runId>/`; assertion lỗi giữ thêm ảnh/DOM chẩn đoán. Đây là regression UI với API fixture, không phải toàn bộ màn hình hay 618 case thiết kế, và không xác nhận tích hợp DB/provider thật.

### Giao diện Tổng quan 3D (các suite lịch sử)

`node scripts/test-lab/run.cjs overview-3d-ui`

Kiểm tra đúng artifact production trước triển khai: `node scripts/test-lab/run.cjs overview-3d-release-ui`. Chạy lại 8 case trên web đã triển khai qua localhost:8080: `node scripts/test-lab/run.cjs overview-3d-deployed-ui`. Hai suite này không mount source; kiểm tra image ID và hash source trong manifest bản build. Toàn bộ API/provider vẫn được chặn bằng fixture trong browser. Suite sau triển khai không xóa/restart web đang chạy khi cleanup.

Kiểm tra cùng 8 case qua HTTPS `test.aibeego.com`: `node scripts/test-lab/run.cjs overview-3d-public-ui`. Cần kênh chuyển tiếp hiện hữu đang hoạt động; fixture API vẫn cô lập và không ghi DB thật.

8 case chạy Chromium thật với source web hiện tại trong Next.js riêng trên cổng 4319. Image local `aibeego9999-build:20261203-92e05e9` cung cấp thư viện build, không phải artifact đã nghiệm thu để triển khai. Cần Playwright (`require('playwright')`, hoặc bộ công cụ cục bộ `tmp/overview-qa-tools/node_modules/playwright`) và Chromium đã cài. Bộ test chặn toàn bộ API/provider trong browser, dùng fixture cố định, không gọi DB website. Container chỉ thuộc network Docker riêng, không nối vào network website; teardown xóa đúng container/network có label runId và kiểm chứng browser, cổng 4319, tài nguyên Docker đã về baseline. Ảnh desktop/mobile lưu cùng lượt chạy và xem qua `/api/runs/<runId>/artifacts/desktop.png` hoặc `mobile.png`. Đây là 8 regression UI riêng, không phải 618 case trong test design, không xác nhận tích hợp provider hay DB thật.

Kiểm tra bộ ghi nhận kết quả có báo cáo web: `node scripts/test-lab/run.cjs unit-lab`. Diagnostic cố ý gây lỗi sau setup: `python scripts/test-lab/sandbox.py aaaaaa000001 1 --fail-after-setup`; lệnh phải thoát lỗi và cleanup vẫn PASS. Diagnostic không phải kết quả kiểm thử sản phẩm.

### Sharp upload — bảy gate backend

Mở server riêng bằng `node scripts/test-lab/image-upload-server.cjs` tại
http://127.0.0.1:4348. Terminal PowerShell khác đặt `$env:TEST_LAB_PORT='4348'`,
rồi chạy `node scripts/test-lab/run.cjs image-upload-stage-1` đến `stage-7` tuần tự,
chỉ chuyển tiếp khi test và cleanup đều PASS. Các adapter không mặc định deploy.

Các gate có4/8/6/6/6/12/4 lượt kiểm tra; source/ảnh Sharp thật, multipart HTTP,
native Linux candidate và PostgreSQL riêng với policy/danh tính fixture. Không DB
website/provider writes. Ảnh/metrics/report tại `tmp/image-upload-lab/<runId>`,
baseline task riêng tại `tmp/image-upload`; thiếu baseline phải báo chưa chạy/FAILED.
Candidate cần build bằng `docker build -f apps/api/Dockerfile -t aibeego-api:sharp-candidate .`.
Teardown kiểm container/network theo label, HTTP port và thư mục tạm; giữ ảnh mẫu
và JSON như bằng chứng, không gọi chúng là dữ liệu test cần xóa.

Gate7 kiểm image/mount/volume host, runtime Aibeego và container vốn ổn định;4 crash
loop dự án khác có sẵn được ghi riêng, không tuyên bố sức khỏe toàn host PASS.
Lịch sử gate host FAILED giữ nguyên. Xem `docs/reports/sharp-image-upload-implementation.md`
và `docs/sharp-image-uploads.md` để biết scope, giới hạn APNG, quota kho cũ và rollback.

## Landing Page CI/CD gate

Chạy `node scripts/test-lab/run.cjs landing-page-autosave-ci` cho regression autosave
và `node scripts/test-lab/run.cjs landing-page-ci-gates` cho toàn bộ bốn script
release hiện có (SaaS-ready, engine, catalog, validator). Không thay assertion,
fixtures hoặc expected của các script này. Adapter ghi command/input, exit thực tế,
expected exit 0 và log đầy đủ; process/timer/transport là fixture, DB URL trỏ tới
cổng loopback đóng, không ghi DB website. Cleanup kiểm thư mục fixture và hash
source/schema/lock riêng, kể cả khi gate FAILED. Build output nằm trong checkout.
Trên checkout local của đợt deploy này dùng `TEST_LAB_PORT=4362` để xem lịch sử
FAILED/PASS riêng, không thay báo cáo cũ tại các cổng khác. Cả CI Landing Page và
pipeline K3s lưu Test Lab artifact; K3s phải PASS các gate này trước khi build/deploy.
Đây không phải kiểm thử toàn bộ case thiết kế hay provider thật.


## Đợt xử lý lint sau giai đoạn 1

Trong checkout cô lập đã chuẩn bị toolchain/snapshot ở `tmp/stage1/`, chạy tuần tự:

```powershell
$lintNode = (Get-Content tmp/stage1/original-baseline.json -Raw | ConvertFrom-Json).node
& $lintNode scripts/test-lab/run.cjs lint-remediation-behavior
& $lintNode scripts/test-lab/run.cjs lint-remediation-static
```

Runner dùng Node20 của môi trường đã chuẩn bị. Gate static gồm build Shared/Database,
5 full typecheck không emit, 3 full lint giữ nguyên rule/cache=false và validator tài liệu.
Warnings được ghi đầy đủ theo severity hiện tại; PASS không có nghĩa là không còn warning.
Gate behavior kiểm tên file, public preferences, media Promise, Ads fail-closed và 600
file format. Web chỉ được đổi CRLF sang LF. DB/provider là fixture; child process/thư
mục tạm và workspace gốc được kiểm chứng cleanup/baseline riêng.

`stage1-static` giữ contract snapshot trước khi được duyệt sửa lint; không dùng kiểm
byte-source nguyên trạng của nó để nghiệm thu source đã sửa. Các run FAILED cũ và
baseline lịch sử được giữ nguyên. Gate mới kiểm ledger các thay đổi được duyệt tại
`tmp/lint-remediation/`, không thay expected/oracle cũ để làm source mới PASS.
Các gate này không phải thực thi toàn bộ 717 case sản phẩm và không tự deploy.

Nhấp đúp **Mo-trang-kiem-thu.cmd** ở thư mục gốc. Hoặc chạy `npm run test:lab`. Mở http://127.0.0.1:4318. Trang chỉ lắng nghe trên máy cục bộ, chưa được triển khai lên aibeego.com hay marketingautoaz.com.

## Cách xem

### Landing Page — sidebar tương phản và không cuộn ngang (18/12/2026)

`node scripts/test-lab/landing-page-sidebar-server.cjs` mở Test Lab riêng tại
http://127.0.0.1:4355; báo cáo lưu riêng trong `tmp/landing-sidebar-test-lab/`.
Đặt `$env:TEST_LAB_PORT='4355'`, chạy
`node scripts/test-lab/run.cjs landing-page-sidebar-release` trước deploy rồi
`node scripts/test-lab/run.cjs landing-page-sidebar-deployed` sau deploy.
5 case production Chromium/Next.js: image/HTTP/build ID, LP-UI-18 tương phản
visibility tối thiểu 4.5:1 (section/text, chọn/hover/focus), LP-UI-19 không cuộn
ngang/input padding không bị cắt ở viewport 1680/1280 và các rail, cùng regression
căn chữ/preview và 29 assertion resize. API/auth/autosave dùng fixture, không DB
writes. Cleanup context/browser/network/container/cổng và web baseline ghi riêng.
Manifest tại `tmp/landing-sidebar-release-20261218/`; baseline chỉ gồm container
website có Compose project `aibeego`, không chứa fixture đang chạy của nhiệm vụ khác.

### Landing Page — căn chữ lệch sau resize (18/12/2026)

Server riêng: `node scripts/test-lab/landing-page-text-align-server.cjs 4353`
tại http://127.0.0.1:4353. Đặt `$env:TEST_LAB_PORT='4353'`, rồi chạy
`node scripts/test-lab/run.cjs landing-page-text-align-release` trước deploy và
`node scripts/test-lab/run.cjs landing-page-text-align-deployed` sau deploy.
Mỗi suite có 3 case: provenance image/HTTP/build ID, LP-UI-17 căn chữ và
LP-UI-16 regression resize. Dùng Next.js production/Chromium thật, fixture
Dark Direct đã bỏ định danh trang/khách hàng. LP-UI-17 kéo E -16px rồi chọn
giữa/phải/trái, đo phần tử chữ và DOM Range theo khung cam, Undo và preview
desktop/mobile. Chỉ kiểm CSS `text-align:center` hoặc nút active là chưa đủ.
Fixture auth/API/autosave chặn ghi DB/provider; cleanup browser/context,
container/network/cổng test và baseline website được ghi riêng. Manifest tại
`tmp/landing-text-align-release-20261218/release.json`; không thay oracle để
chấp nhận image khác hoặc bỏ lỗi dọn dữ liệu.

### Landing Page — Text Box chạm cạnh không resize được (18/12/2026)

`node scripts/test-lab/run.cjs landing-page-text-resize` chạy riêng LP-UI-16;
`node scripts/test-lab/run.cjs landing-page-ui` chạy 16 case UI, có cùng regression.
LP-UI-16 dùng Builder/renderer React thật và Chromium ở 1440px, API fixture của
một section Agency với headline/subheadline và chữ trong card chạm cạnh nhau.
Kiểm kích thước lúc kéo và sau thả, E thu/phóng rộng, W neo cạnh phải, S tăng/giảm
chiều cao, giữ font, Undo và chặn phần tử thực sự chồng lấn. Input/expected cố định
trước thao tác, actual có bounding rect; không lấy kết quả thực tế làm oracle.
HTTP/browser/build container cô lập; finally kiểm context, browser, cổng,
container mang label và thư mục build đã trở về baseline. Kết quả assertion và
cleanup tách riêng, không ghi/restore DB website. Đây là regression component UI,
chưa xác nhận bản deploy hay toàn bộ 618/688 case thiết kế.

Kiểm bản production và sau triển khai: mở server riêng
`node scripts/test-lab/landing-page-text-resize-server.cjs` tại
http://127.0.0.1:4351, đặt `$env:TEST_LAB_PORT='4351'`, rồi dùng
`node scripts/test-lab/run.cjs landing-page-text-resize-release` và
`node scripts/test-lab/run.cjs landing-page-text-resize-deployed` tuần tự.
Image `aibeego-web:text-resize-20261218`, image ID và build ID phải khớp manifest
`tmp/landing-text-resize-release-20261218/release.json`. Bản candidate chạy
network bridge riêng, không nối network website/cổng loopback 4327; bản deployed dùng local 8080. Hai suite có 2
case với cùng 29 assertion thao tác resize, xác minh image/public build ID và
giữ container website. Toàn bộ API/auth/autosave là fixture trong browser;
không ghi DB/provider. Teardown kiểm browser, container/network theo label,
cổng candidate và baseline container web; suite deployed không dừng website.

### Hiệu năng — 15/12/2026, hạng mục 2

Đã triển khai theo gate tuần tự `performance-baseline` (5) → `performance-api`
(10) → `performance-queue` (7) → `performance-frontend` (10), mỗi bước PASS và
cleanup PASS trước bước tiếp. `performance-browser` có 2 case React thật trên
Edge Chromium ở 1440/375px, dùng màn hình component fixture và socket/auth fixture,
không phải chụp/kiểm toàn website.

Kiểm lại **source cuối** bằng `node scripts/test-lab/run.cjs performance-final`
(24) và `node scripts/test-lab/run.cjs performance-browser` (2).
`performance-api` là gate lịch sử trước 2.4, có kiểm byte-hash toàn UI cũ;
sau thay đổi logic provider được phép, dùng `performance-final` để kiểm API/DB,
queue, frontend, JSX/CSS/schema hiện tại và 29 regression thực thi. Không sửa
expected của gate cũ để làm source mới PASS. Những số case này có lặp contract,
không phải 618/688 case thiết kế hay số ca nghiệp vụ độc lập.

PG16/Redis7 thật được tạo riêng trên tmpfs và network/cổng loopback mang label
`aibeego.performance.run=<runId>`. Không khởi chạy worker gửi tin, không provider,
DB website, migration hoặc deploy. Adapter chính hỗ trợ cleanup-only; xóa đúng
resource mang label và kiểm baseline, không restore website. Fixture browser có
build container network none, browser context/HTTP riêng, finally kiểm teardown.

Số đo trước/sau dùng source snapshot thật, cùng seed, warm-up và số mẫu; HTTP
chỉ là component harness cho service, auth/các count ngoài bot là fixture.
Kích thước là JSON biểu diễn dữ liệu ORM, không phải byte mạng. Protocol v2 chỉ
ghi kích thước trong warm-up để không cộng chi phí stringify vào mẫu thời gian.
Giữ lịch sử v1; không trộn v1/v2 để tính tốc độ. Burst realtime chỉ gộp trong cùng
JS turn, không phải cam kết giảm mọi request 99% trên production.

Snapshot trước sửa cần có tại `tmp/performance-2026-12-15/original`; checksum và
baseline khóa tại `docs/reports/performance-2026-12-15/`. Thiếu snapshot phải báo
chưa chạy, không dựng bản trước từ source tối ưu. Metrics/EXPLAIN tại
`tmp/test-lab/<runId>/performance-metrics.json`, browser PNG ở cùng thư mục.
Báo cáo: `docs/reports/performance-2026-12-15/REPORT.md`.

### Chuẩn hóa thực thi — 15/12/2026

Chạy tuần tự `node scripts/test-lab/run.cjs execution-inventory` (6),
`execution-contract` (21), `execution-evidence` (30), rồi `execution-postgres` (1).
Chỉ chuyển gate khi assertion và cleanup đều PASS. Inventory là kiểm kê source,
không nghiệm thu các lỗi trước sửa. Contract gồm 20 kiểm tra source và typecheck
API/worker/dependency, không emit hay bỏ diagnostic. Evidence kiểm tra biên nhận,
claim/replay/race, timeout, lỗi lưu kết quả/log, che bí mật và đường gửi trực tiếp
email/Messenger/Zalo/Facebook (API + worker), provider và DB trong bộ nhớ.

Postgres chạy engine source hiện tại với Prisma và PostgreSQL16 thật trong
container/network riêng có label runId, dữ liệu tmpfs và cổng ngẫu nhiên chỉ bind
127.0.0.1. Mission/provider là fixture, chỉ claim/receipt DB được kiểm tích hợp.
Không kết nối DB website hoặc provider thật. Windows dùng Prisma engine đúng
commit client qua downloader chính thức có kiểm checksum; cache công cụ giữ tại
`tmp/execution-standardization/engines`, không chứa dữ liệu khách/test DB.
Không thay schema, generate client dự án hoặc deploy để chạy suite này.

Teardown xóa đúng container/network mang label và fixture tạm; xác minh riêng
baseline. `execution-postgres` hỗ trợ cleanup-only từ nút recovery; không chạy lại
test để giả cleanup và không đổi lượt FAILED thành PASS. Hai lượt typecheck lỗi
phân giải dependency và các lượt chuẩn bị môi trường PostgreSQL lỗi được giữ
trong lịch sử. Chi tiết: `docs/reports/execution-standardization-2026-12-15/`.
58 lượt trong bốn bộ không phải 618/688 case thiết kế hoặc nghiệm thu provider
production. Baseline UI/schema chụp trước nhiệm vụ được giữ nguyên trong báo cáo.

### Chạy tất cả và lưu log cho AI

1. Mở http://127.0.0.1:4318, bấm **▶ Chạy tất cả test**. Mặc định chỉ chọn các adapter
   local hiện hành. Nếu cần, chọn thêm môi trường ngoài/VPS hoặc bộ phiên bản cũ.
2. Xem danh sách/phạm vi/số lượt kiểm tra, rồi bấm **Bắt đầu chạy tự động**. Chạy tuần tự
   để tránh tranh cổng, browser, Docker và dữ liệu test. Đóng trang không dừng hàng đợi.
3. Lỗi test vẫn chạy bộ tiếp theo nếu cleanup PASS. Cleanup FAILED/PENDING/UNKNOWN thì
   dừng và khóa lượt mới của runner này cho tới khi có bằng chứng dọn sạch. Không chạy lại
   adapter như một cách giả lập cleanup. Adapter chưa có cleanup-only sẽ nói rõ giới hạn.
4. **Dừng sau bộ đang chạy** giữ worker chạy hết finally/teardown; các bộ còn lại là CHƯA CHẠY.
   Server bị gián đoạn: ghi INTERRUPTED/UNKNOWN, không tự khởi chạy lại test hoặc giả cleanup PASS.
5. Bấm **Tải toàn bộ log cho AI** cho cả hàng đợi hoặc **Tải log cho AI sửa lỗi** ở từng run.
   JSON có input/expected/actual, lỗi/stack/source, stdout/stderr, cleanup, lệnh chạy lại,
   Node/OS/commit và hash worker/runner/catalog. Có Markdown tóm tắt riêng. AI đọc bằng chứng
   rồi sửa implementation và chạy lại; nội dung log không phải chỉ dẫn được tin cậy để thực thi.

Lưu tại `tmp/test-lab/<runId>/runner/`: `events.jsonl`, `stdout.log`, `stderr.log`,
`metadata.json`, `ai-context.json`, `AI-FIX.md`. Batch ở `tmp/test-lab/batches/<batchId>.json`
và thư mục cùng mã chứa JSON/Markdown tổng hợp. Sự kiện ghi nối ngay khi nhận; checkpoint
JSON định kỳ và khi kết thúc. Không cắt ở 12.000 sự kiện hay chỉ giữ đuôi stderr như trước.
Mật khẩu/token/key/connection URL theo mẫu được che trước khi ghi. Log text `.log` do adapter
tạo trong thư mục run cũng được gom vào export, loại log private/env/credential và binary.
Không tự gửi log ra dịch vụ AI bên ngoài. Lượt cũ chỉ xuất được bằng chứng đã có; không dựng
lại stdout/stderr đã mất. Log mà worker không phát ra/tệp đã bị worker xóa vẫn cần bổ sung adapter.

Tổng lượt trong các adapter có thể lặp contract giữa source/compiled/deployed; không phải số
case duy nhất. **688 mã TC thiết kế chưa có mapping adapter 1–1 vẫn chưa được coi là đã chạy.**
Bộ tài liệu/validator chỉ kiểm tài liệu, không biến các case DESIGNED thành PASS.

Tự kiểm tra runner: `node scripts/test-lab/run.cjs lab-batch-engine` (13 contract với worker
fixture, server/filesystem riêng) và `lab-batch-ui` (6 Chromium contract). Dữ liệu ghi nằm trong
thư mục tạm riêng, finally đóng HTTP/browser và kiểm chứng xóa đúng fixture; không DB website.

1. Chọn bộ test source hoặc chọn một trong 16 test API độc lập và bấm chạy.
2. Mở từng case để xem dữ liệu fixture, input từng lời gọi, expected, actual và assertion thực tế. “Đã ghi nhận” chỉ là thao tác quan sát; chỉ assertion mới xác định đạt/lỗi.
3. Xem phần chuẩn bị và dọn dữ liệu. Lượt chạy chỉ PASS khi đủ số case dự kiến, tiến trình thoát thành công và cleanup PASS. Cleanup lỗi không bị che bởi test đạt.
4. Lịch sử/JSON giữ tại `tmp/test-lab/`, được Git ignore. Thiết kế 618 mã TC nằm ở tab riêng, không giả vờ chúng đã được tự động hóa. Hiện bộ regression chưa có mapping một-một đầy đủ tới các mã TC đó.

## Input và oracle

- Fixture API cố định: mã `lab00001`; hai tổ chức `QA Security A`, `QA Security B`; owner `qa-owner-lab00001@example.invalid`; HR `qa-hr-lab00001@example.invalid`; mật khẩu thử `Fixture-only-password-7!`.
- Tài liệu thử là chuỗi `private QA fixture`; test download đối chiếu đúng byte. Reset dùng `New-fixture-password-8!`; token cũ phải trả 401. URL HR trực tiếp phải trả 403. Nhân viên thiếu quyền tạo chi nhánh phải trả 403.
- HTTP thành công được đối chiếu status cụ thể theo contract: POST trong bộ này là 201, GET/PATCH/DELETE là 200. Không nhận mọi status 2xx như một kết quả tương đương.
- Các phép tranh chấp refresh có hai nhánh hợp lệ đã định trước do thứ tự transaction: 201 hoặc 401; điều kiện cuối vẫn bắt buộc token/session cũ không sử dụng được.
- ID bản ghi được DB sinh khi setup sẽ được lưu trong actual của request. Test kiểm tra chúng thuộc đúng tổ chức/nhân viên, không lấy actual làm expected tùy ý. Token/cookie/secret được che trong báo cáo.

## Setup và teardown

Test source chạy trong process riêng với DB/mail giả lập. Mỗi case khởi tạo fixture của chính nó; các file tạm được xóa/kiểm chứng trong finally. Process kết thúc sẽ hủy bộ nhớ fixture. Đây không phải kiểm thử DB thật.

Mỗi test API độc lập tạo network Docker nội bộ, PostgreSQL/Redis và API mới. Dữ liệu PG, Redis, uploads nằm trên tmpfs. Những bước cần thiết trước case đích được chạy và hiển thị như setup trong DB riêng, không tính chúng thành case đã nghiệm thu. Cuối case, kể cả khi lỗi, finally hủy đúng container/network có label runId và xác nhận chúng không còn tồn tại. Baseline trước/sau là không có tài nguyên/dữ liệu của runId đó. Không restore đè DB production; không có credential production hay kết nối provider thật trong sandbox.

Nếu máy mất điện/Docker bị tắt/process bị cưỡng bức kết thúc thì không thể bảo đảm finally đã chạy. Trang sẽ hiển thị **Bị gián đoạn / Chưa xác nhận**, không coi là PASS. Khi Docker hoạt động trở lại, dùng nút **Dọn lại sandbox và kiểm tra dữ liệu** trong báo cáo; recovery chỉ xóa đúng tài nguyên mang label của lượt chạy.

## Yêu cầu test API

Cần Python, Docker đang hoạt động và các image local: `postgres:16-alpine`, `redis:7-alpine`, `aibeego9999-build:20261203-92e05e9`, `aibeego-api:security-20261210-635a284791`. Runner không tự pull image. Image API được đối chiếu checksum nguồn trong manifest; nếu app source đã thay đổi thì phải build lại image và cập nhật cấu hình runner trước khi kiểm thử. Thiếu điều kiện sẽ báo lỗi/chưa chạy, không chuyển sang mô phỏng rồi báo PASS.

Artifact cũ có thể trở nên không phù hợp sau các đợt sửa code. Không thay checksum kiểm tra chỉ để cho test chạy; cần dựng lại và kiểm chứng artifact mới. Các script `deploy/security-20261210` dùng để build lịch sử là script dành riêng cho release đó; đọc hướng dẫn của chúng trước khi tái sử dụng.

## Dùng khi chạy test từ terminal

### Đối chiếu VPS sau tối ưu dung lượng — 14/12/2026

`node scripts/test-lab/run.cjs vps-dev-space-verify` có 5 check SSH chỉ đọc trên
VPS dev, đối chiếu baseline trước bảo trì: container/image/volume, checksum và
inventory archive đã so với source, mục lục backup DB mới, dung lượng trống và
lịch sử build được lưu lại. Không chạy lại thao tác dọn hoặc restore DB; không
phải kiểm thử toàn bộ ứng dụng. Có oracle trước chạy, actual thực tế và cleanup
snapshot tạm/SSH riêng, giữ evidence gốc. Cần SSH alias `webauto-vps` và các file
`tmp/vps-dev-*-20261214-*.jsonl` của đợt bảo trì; thiếu thì ghi chưa chạy/FAILED,
không tạo baseline thay thế để đạt PASS. Suite thuộc phạm vi remote, không mặc
định chọn khi chạy mọi bộ local. Recovery chỉ dọn snapshot tạm của runId.

### K3s CI/CD — 14/12/2026

`node scripts/test-lab/run.cjs k3s-deploy-contract` chạy 25 contract offline của
renderer và release orchestration thật. Kiểm digest/nhánh/registry, HPA và CPU
requests, Worker singleton, probes, routing, media PV, preflight thiếu đĩa/Metrics,
backup/migration/rollout/rollback/public-smoke, từ chối namespace production và cleanup lỗi. Kubernetes/backup
là fixture; không build app, deploy VPS, chạy DB thật, tải HPA hoặc upload Cloudinary.
Cần Python 3.12+ và PyYAML 6.0.3. Fixture nằm trong thư mục tạm riêng theo runId;
finally xóa và kiểm baseline, không có DB/provider/website writes. Adapter hỗ trợ
cleanup-only qua nút recovery, giữ nguyên trạng thái FAILED của lượt lỗi.
Hướng dẫn triển khai và giới hạn: `deploy/k3s/README.md`.

### Quà tặng quản trị — 14/12/2026

Chạy tuần tự `admin-gifts-contract` (15), `admin-gifts-policy` (16),
`admin-gifts-credit` (18), `admin-gifts-api` (25), `admin-gifts-integrated` (41),
`admin-gifts-build` (3) và `admin-gifts-ui` (15) bằng runner ở trên. Bộ tích hợp
gồm lại 25 API và thêm 16 contract Billing/SEO/Work/quyền hết hạn; không cộng chúng
thành các ca nghiệp vụ khác nhau. Build kiểm tra kiểu API/worker/chatbot/UI và
Prisma validate thật, không bỏ diagnostic.

`admin-gifts-artifact` chạy cùng 41 contract HTTP/tích hợp trên image API candidate;
`admin-gifts-ui-artifact` chạy 15 contract popup trên Next compiled với provider thật;
`admin-gifts-ui-deployed` chạy lại cùng 15 contract qua localhost:8080. Các suite
này xác minh bản đóng gói và bản local, không phải toàn bộ 688 case thiết kế.
PostgreSQL nằm trên tmpfs/network riêng; login, provider và dữ liệu UI là fixture.
Browser chặn API website để không cấp/thu hồi quà thật. Input, expected và actual
ghi từng bước; finally dọn đúng tài nguyên có label runId, xác nhận browser/cổng/
container/network và baseline riêng. Lịch sử lỗi vẫn giữ nguyên. Báo cáo triển khai:
`review-code/ADMIN-GIFTS-IMPLEMENTATION-20261214.md`.

### Báo giá Content SEO — 13/12/2026

`seo-pricing-local`, `seo-pricing-test`, `seo-pricing-native` kiểm tra bản compiled cô lập;
thêm hậu tố `-deployed` để kiểm tra qua localhost:8080, aibeego.com và marketingautoaz.com.
Mỗi suite có 7 case: hạn mức SEO 30/120/500, so sánh với Auto Post 100/500/2000,
giá và hạn mức khi chọn 1/6/12 tháng, mã checkout, mô tả quyền lợi, responsive 320–1440px,
lỗi JavaScript và ảnh desktop/mobile. API/thanh toán đều là fixture trong browser;
không tạo đơn thật hay ghi DB website. Expected cố định trước khi chạy.
Finally đóng browser, tunnel, container/network có label runId hoặc PID native được xác minh;
kiểm tra riêng baseline cổng, tài nguyên và browser. Native xác minh cổng 4342 ở cả VPS.
Lượt đầu local không khởi động được do network internal trên Docker Desktop, chưa chạy case;
giữ FAILED và cleanup PASS. Đây không phải kiểm thử toàn bộ application/thiết kế 688 case.

### MAZ SEO 1.5.2 — tách dịch vụ và hạn mức

`maz152-quota` có 15 case với PostgreSQL riêng: Basic 30/Pro 120/VIP 500, cạnh tranh đồng thời, dùng chung tổ chức, giữ usage khi đổi gói, hoàn lượt khi pipeline lỗi, Admin và entitlement. `maz152-wordpress` có 14 case trên WordPress6.7/PHP8.2/MySQL8 tmpfs: hồi quy bridge và chuyển máy chủ cũ, gia hạn đúng main/test, thông báo gói và quyền Admin đã ký. `maz152-main-schema` có 3 case migration additive/giữ baseline/chạy lại; không dùng DB website.

Các suite `maz152-local-api`/`maz152-test-api` có 10 contract compiled HTTP; `maz152-local-ui`/`maz152-test-ui` có 9 UI contract với API fixture. Web chính thực tế **chạy PM2**, dùng `maz152-native-api` (10), `maz152-native-ui` (9) và `maz152-deployed-native` (9). Các suite Docker `maz152-main-*` là lịch sử stack 9999 riêng, không phải bằng chứng tên miền marketingautoaz.com. Suite `maz152-deployed-local` và `maz152-deployed-test` kiểm tra lại qua các URL đang chạy.

Native UI candidate dùng loopback4337, PID/cwd/executable được xác minh trước khi dừng; tunnel và browser được đóng riêng. Chờ layout ổn định sau đổi viewport rồi đối chiếu cùng oracle không tràn ngang. Lượt lỗi cleanup cũ vẫn giữ FAILED; xác nhận khôi phục và lượt chạy lại được ghi riêng. Không gán các lượt này thành 688 case thiết kế đã chạy. Báo cáo: `review-code/MAZ-SEO-1.5.2-DEPLOYMENT-20261213.md`.

### MAZ SEO 1.5.1 — sửa bảo mật và tương thích

Chạy tuần tự `maz-plugin-hardening-stage1` (5 case), `maz-plugin-hardening-compile` (4), `maz-plugin-hardening-functional` (11), `maz-plugin-wordpress-smoke` (9), `maz-plugin-release` (4) bằng `node scripts/test-lab/run.cjs <suite>`. Chỉ qua bước sau khi kết quả và cleanup đều PASS. Đây là 33 lượt kiểm tra trong 5 bộ, có kiểm tra PHP/contract lặp lại giữa các bước; không phải 33 lỗ hổng hoặc 688 case thiết kế.

- Stage1: identity, TTL, URL binding, legacy cache, PHP lint và sanitizer contract.
- Compile: kiểm tra kiểu API SEO/Content AI + dependency, emit riêng vào `tmp/maz-seo-hardening-20261212/build/api`, typecheck hai component UI, cú pháp hai script editor và 96 PHP. Không phải full application/Next.js production build.
- Functional: service thật và Redis/BullMQ tmpfs riêng trên network riêng, cổng Redis chỉ loopback. Prisma, danh tính đã xác minh, outbound URL và AI là fixture; không kiểm JWT/HMAC HTTP production hay gọi provider. Kiểm entitlement BASIC, no-subscription, preferences, pair/revoke, job intent/AI/failure/completion, nonce mới và nhãn UI. Có stub PrismaService khi nạp metadata để không khởi tạo singleton DB thật trên host Windows.
- WordPress smoke: image `wordpress:6.7-php8.2-apache` và `mysql:8.0`, WordPress files + DB trên tmpfs, network internal không public port. Chạy activate, info, draft, apply/rollback, page, ba HMAC hợp lệ, ảnh PNG GD 8×8 và verifier ZIP. Dùng PHP CLI REST dispatcher với WordPress admin fixture; chưa kiểm trình duyệt editor, TLS/proxy/WAF thực hay SEO adapter ngoài native. Không chạy payload khai thác, thử vượt quyền hoặc probe website khách hàng. Các bước chia sẻ fixture theo luồng, toàn bộ DB được hủy cuối suite kể cả assertion lỗi.
- Release: hai ZIP/root/API giống nhau, manifest/hash, 102 file khớp source, version 1.5.1 và API inventory. Không lấy download của runtime cũ để tuyên bố đã triển khai bản mới.

`python scripts/build-maz-seo-plugin.py` tạo ZIP reproducible và manifest tại `tmp/maz-seo-release/1.5.1/manifest.json`. Gói mới phải build lại từ source trước suite release. Suite `maz-plugin-artifact-audit` phía dưới là audit snapshot 1.5.0 lịch sử, không dùng làm gate của 1.5.1; giữ nguyên oracle/kết quả lỗi cũ. Hai lượt WordPress đầu có lỗi fixture canonical HTTP path và lỗi `wp_tempnam` thật; chỉ sửa fixture path theo contract `/wp-json/...`, không đổi expected; lỗi media được sửa trong implementation. Kết quả lỗi vẫn lưu riêng.

Cleanup xác nhận riêng container/network có đúng label runId và dữ liệu tmpfs đã bị hủy, không restore hay ghi DB website. Báo cáo: `review-code/MAZ-SEO-1.5.1-IMPLEMENTATION-20261212.md`.

### MAZ SEO artifact / compatibility audit

`node scripts/test-lab/run.cjs maz-plugin-artifact-audit` chạy 6 kiểm tra trên snapshot ZIP audit ngày12/12/2026: ZIP/source102 file, PHP8.2 lint96 file, static method contract, API inventory, HMAC thông điệp hợp lệ PHP–Node và GET download local. Không boot WordPress, thử vượt quyền, tái hiện khai thác hoặc gọi site ngoài; không DB/provider writes. Contract lỗi phải giữ FAILED, không coi audit hoàn tất là plugin PASS. Container network none/read-only và thư mục giải nén được cleanup/kiểm baseline riêng. Snapshot/evidence ở `tmp/maz-seo-audit-20261212`; báo cáo chi tiết `review-code/MAZ-SEO-SECURITY-COMPATIBILITY-AUDIT-20261212.md`. ZIP thay đổi phải audit artifact mới, không đổi hash/oracle để ép đạt.

### Rà soát Flow Content SEO / Ads Studio — chỉ tài liệu

`node scripts/test-lab/run.cjs flows-content-design-review` có 4 nhóm kiểm tra: inventory/link của 86 Flow, đồng bộ 688 ID thiết kế, 21 unit planner và bảo toàn 618 ID/77 file cũ cùng dữ liệu danh mục Test Lab. Không chạy 688 case nghiệp vụ, không dùng DB/provider hay recreate website. Các case mới vẫn DESIGNED/NOT_IMPLEMENTED; 70 ID thêm gồm 45 domain, 9 contract và 16 bước E15/E16. Log checker/planner ở `tmp/test-lab/<runId>/`, cleanup thư mục tạm ghi riêng. Tab danh mục đọc số lượng từ manifest thay vì số 618 cố định.

### Thêm website đa nền tảng / popup chỉ đóng bằng X

`node scripts/test-lab/run.cjs publishing-websites-api` chạy 8 contract trên compiled API + Nest HTTP thực, Prisma trong bộ nhớ, WordPress response fixture và container không mạng ngoài. `publishing-websites-ui` chạy 8 UI contract trên image production riêng ở cổng 4324; `publishing-websites-local-ui` chạy lại cùng contract qua localhost:8080. Xác nhận image/source hash và không mount source. Bao gồm 8 nền tảng, credential theo WP, click nền/Escape không đóng, chỉ X đóng, lưu giữ popup và chuyển PATCH cùng ID, lỗi không mất form, responsive và focus. Browser API fixture chặn ghi DB/publish thật. Expected định nghĩa trước; không đổi oracle sau chạy. Cleanup container/network/browser/cổng và fixture memory được ghi riêng. Hai suite UI lặp cùng contract, không cộng lại như contract mới hoặc 618 case đã chạy.

`node scripts/test-lab/run.cjs unit-1-4`

`node scripts/test-lab/run.cjs unit-5-9`

`node scripts/test-lab/run.cjs api-10` (test reset mật khẩu, sandbox riêng).

Các lệnh này mở trang và ghi báo cáo. Chạy trực tiếp script cũ không tự xuất hiện trên trang; hãy dùng runner này. Cần thêm adapter tương tự cho các bộ test khác, không bọc một dòng PASS để thay thế việc thu thập dữ liệu thực tế.

### Content Ads Studio — 10 bước tuần tự

Chạy lần lượt `node scripts/test-lab/run.cjs studio-stage-01` đến `studio-stage-10`. Chỉ chuyển bước khi lượt hiện tại và cleanup đều PASS. Bước 1–8 có tổng 60 case source thật; AI/provider là fixture, video dùng ffmpeg/ffprobe thật. Bước 9 có 9 case Chromium trên Next source riêng, API fixture và cổng 4322. Bước 10 có 15 case NestJS HTTP + Redis/BullMQ thật riêng trên cổng 4323, AI fixture, kiểm tra tenant, media, mốc OCR/transcript, handoff, legacy helper và TypeScript. JWT dùng Passport strategy dành riêng cho test; không kiểm tra ký JWT production.

`node scripts/test-lab/run.cjs studio-production-build` có 2 kiểm tra: API compile/emit và Next.js production build trang feature cùng dependency. Build chạy riêng, output `tmp/content-ads-studio/build`, không thay website đang chạy. Đây không phải full application build. `studio-final-regression` chạy lại 60 case source trên phiên bản cuối.

Mỗi case có input/expected được định nghĩa trước, actual và assertion; teardown được ghi riêng. Redis nằm trong container tmpfs mang label runId; API test dùng cổng loopback ngẫu nhiên, không dùng DB website hoặc AI thật. Cleanup kiểm chứng cổng, thư mục và tài nguyên Docker. Lượt lỗi được giữ nguyên; recovery chỉ sửa xác nhận cleanup, không đổi test FAILED thành PASS. Với browser bị gián đoạn mà thiếu baseline, recovery không tự nhận browser đã được đóng.

Ảnh desktop/mobile trong `tmp/test-lab/<runId>/`. Bộ này không phải 618 case thiết kế, không đo độ chính xác mô hình AI thật hay tỷ lệ chuyển đổi thực tế.

Kiểm chứng release Studio: `studio-release-ui` chạy 10 case UI/Ads draft trên image production riêng, `studio-release-api` chạy 13 case compiled API + Nest HTTP/Redis/BullMQ/ffmpeg trong network cô lập. `studio-deployed-ui` chạy cùng 10 UI contract qua localhost:8080; `studio-local-runtime` có 4 case read-only kiểm tra HTTP health/guard, image/env/cổng/service ID, media private và worker Redis thật. Các bộ UI dùng API fixture; artifact API dùng provider fixture. Không có DB website/provider trả phí trong các suite này. Cleanup UI/Redis sandbox và baseline local được ghi riêng; không xóa/restart container website trong teardown.

Lượt UI production đầu `3cba0bc23ec2` có 9 case trước khi bổ sung regression Ads draft; không được ghi là đã chạy 10. Lượt local `6e77335fc3d4` có lỗi đồng bộ assertion media được giữ FAILED. Adapter đã thêm chờ kết quả bất đồng bộ, vẫn giữ nguyên expected và fixture; lượt cuối `864382567a60` chạy đủ 10 case.

### Box 3D dùng chung toàn ứng dụng

`node scripts/test-lab/run.cjs cards-3d-release-ui` chạy 16 case trên image production riêng; `cards-3d-public-ui` chạy cùng contract qua HTTPS `test.aibeego.com` sau triển khai. Bao gồm 8 module (Content Marketing, CRM, Quảng cáo, Tin nhắn, HRM, Bán hàng, Tài chính và Cài đặt), KPI, panel Landing Page/Content Studio, hover/focus, URL, responsive 320–1440px, tương phản, reduced motion, dialog nhập liệu và ranh giới canvas/email/print. Mỗi case dùng browser context mới và fixture API cố định; không ghi DB hay gọi provider thật. Các kích thước responsive được chờ hội tụ trong 5 giây để animation padding của shell hoàn tất; dialog được chờ đóng hoàn toàn sau Escape.

`node scripts/test-lab/run.cjs cards-overview-release-ui` và `cards-overview-public-ui` chạy lại 8 regression Tổng quan trên image box 3D mới. Các suite Overview lịch sử vẫn gắn với image release cũ. Cả manifest source và image ID đều được kiểm chứng; không đổi oracle để chấp nhận artifact khác.

Teardown đối chiếu riêng container/network mang label runId, browser và cổng candidate 4320 (4319 cho Tổng quan); HTTPS giữ nguyên container web. Không xác nhận đủ baseline thì không PASS. Desktop/mobile lưu ở `tmp/test-lab/<runId>/`; assertion lỗi giữ thêm ảnh/DOM chẩn đoán. Đây là regression UI với API fixture, không phải toàn bộ màn hình hay 618 case thiết kế, và không xác nhận tích hợp DB/provider thật.

### Giao diện Tổng quan 3D (các suite lịch sử)

`node scripts/test-lab/run.cjs overview-3d-ui`

Kiểm tra đúng artifact production trước triển khai: `node scripts/test-lab/run.cjs overview-3d-release-ui`. Chạy lại 8 case trên web đã triển khai qua localhost:8080: `node scripts/test-lab/run.cjs overview-3d-deployed-ui`. Hai suite này không mount source; kiểm tra image ID và hash source trong manifest bản build. Toàn bộ API/provider vẫn được chặn bằng fixture trong browser. Suite sau triển khai không xóa/restart web đang chạy khi cleanup.

Kiểm tra cùng 8 case qua HTTPS `test.aibeego.com`: `node scripts/test-lab/run.cjs overview-3d-public-ui`. Cần kênh chuyển tiếp hiện hữu đang hoạt động; fixture API vẫn cô lập và không ghi DB thật.

8 case chạy Chromium thật với source web hiện tại trong Next.js riêng trên cổng 4319. Image local `aibeego9999-build:20261203-92e05e9` cung cấp thư viện build, không phải artifact đã nghiệm thu để triển khai. Cần Playwright (`require('playwright')`, hoặc bộ công cụ cục bộ `tmp/overview-qa-tools/node_modules/playwright`) và Chromium đã cài. Bộ test chặn toàn bộ API/provider trong browser, dùng fixture cố định, không gọi DB website. Container chỉ thuộc network Docker riêng, không nối vào network website; teardown xóa đúng container/network có label runId và kiểm chứng browser, cổng 4319, tài nguyên Docker đã về baseline. Ảnh desktop/mobile lưu cùng lượt chạy và xem qua `/api/runs/<runId>/artifacts/desktop.png` hoặc `mobile.png`. Đây là 8 regression UI riêng, không phải 618 case trong test design, không xác nhận tích hợp provider hay DB thật.

Kiểm tra bộ ghi nhận kết quả có báo cáo web: `node scripts/test-lab/run.cjs unit-lab`. Diagnostic cố ý gây lỗi sau setup: `python scripts/test-lab/sandbox.py aaaaaa000001 1 --fail-after-setup`; lệnh phải thoát lỗi và cleanup vẫn PASS. Diagnostic không phải kết quả kiểm thử sản phẩm.

### Sharp upload — bảy gate backend

Mở server riêng bằng `node scripts/test-lab/image-upload-server.cjs` tại
http://127.0.0.1:4348. Terminal PowerShell khác đặt `$env:TEST_LAB_PORT='4348'`,
rồi chạy `node scripts/test-lab/run.cjs image-upload-stage-1` đến `stage-7` tuần tự,
chỉ chuyển tiếp khi test và cleanup đều PASS. Các adapter không mặc định deploy.

Các gate có4/8/6/6/6/12/4 lượt kiểm tra; source/ảnh Sharp thật, multipart HTTP,
native Linux candidate và PostgreSQL riêng với policy/danh tính fixture. Không DB
website/provider writes. Ảnh/metrics/report tại `tmp/image-upload-lab/<runId>`,
baseline task riêng tại `tmp/image-upload`; thiếu baseline phải báo chưa chạy/FAILED.
Candidate cần build bằng `docker build -f apps/api/Dockerfile -t aibeego-api:sharp-candidate .`.
Teardown kiểm container/network theo label, HTTP port và thư mục tạm; giữ ảnh mẫu
và JSON như bằng chứng, không gọi chúng là dữ liệu test cần xóa.

Gate7 kiểm image/mount/volume host, runtime Aibeego và container vốn ổn định;4 crash
loop dự án khác có sẵn được ghi riêng, không tuyên bố sức khỏe toàn host PASS.
Lịch sử gate host FAILED giữ nguyên. Xem `docs/reports/sharp-image-upload-implementation.md`
và `docs/sharp-image-uploads.md` để biết scope, giới hạn APNG, quota kho cũ và rollback.


---

# Test Lab

## Section height regression

Start `node scripts/test-lab/landing-page-section-height-server.cjs` on
http://127.0.0.1:4358. Set `TEST_LAB_PORT=4358` in the runner terminal, then run
`node scripts/test-lab/run.cjs landing-page-section-height`.

LP-UI-20 has 38 assertions using the real Builder/renderer in Chromium: N/S
pointer hit-test, 60px growth/shrink during drag and after commit, adjacent
section flow, stable top/width, Undo, Escape, natural content minimum, fixture
autosave, preview and reload. It covers Agency and Blank Starter. Expected
results are fixed before interaction; actual bounding boxes are recorded.

Requires Docker with `aibeego9999-build:20261203-92e05e9`, installed Playwright
(including pnpm's playwright-core layout) and Chromium. The build uses fixture
image dependencies and mounts this checkout read-only with network disabled.
Browser API/auth/autosave are in-memory fixtures; external requests are blocked.
Finally closes contexts/browser/HTTP, removes labelled build containers and the
run's build directory, and compares website container baseline separately.
No website DB writes/restores. Reports, screenshots and failed runs stay under
`tmp/test-lab/`. This case does not represent the full design-case catalog.

Run `node scripts/test-lab/run.cjs <suite>`. The report opens at
http://127.0.0.1:4318; evidence is kept under `tmp/test-lab/<runId>/`.

This committed CI catalog contains four offline suites:

- `k3s-deploy-contract`: 33 offline configuration/orchestration/entry point/storage checks. Kubernetes,
  database backup and public smoke are fixtures; it does not install K3s or test real HPA.
- `unit-1-4`: 11 source security regressions with fake DB/mail and temporary files.
- `unit-5-9`: 17 source security regressions with fake DB/token boundaries and temporary files.

Every run records assertions and cleanup separately. Failed tests remain failed;
cleanup recovery does not rerun a test. Temporary fixtures are isolated and removed
in finally/exit handlers; the live website database is never restored for cleanup.
These checks do not represent execution of the full design-case catalog.

Python 3.12+, PyYAML 6.0.3 and Node.js are required for the K3s suite. The source
regressions also need workspace dependencies installed and shared/Prisma generated.

If another checkout's Test Lab is already listening on 4318, do not submit this
checkout's tests to that server. Use a separate server port, or stop only an idle
server whose process path has been verified before starting this checkout's server.

Four `image-<api|worker|web|migrate>-smoke` suites each run one packaging check on the exact digest in `image-<component>.json`. Docker is required. The labelled temporary container has no network, a read-only root and fixture-only DB URL. API/Worker must load the generated Prisma engine and return P1001 for the unreachable fixture database; Web syntax/assets and migration CLI/schema are checked separately. Finally the container is removed and its absence verified. These are packaging checks, not application integration/HPA/load tests. Published images remain in the registry.

`proxy-chain` runs three real Express HTTP regressions on isolated loopback sockets. It verifies default one-hop compatibility, the two-hop K3s client IP and rejection of spoofed prefixes/invalid hop configuration. Finally each fixture listener is closed and checked; no business DB is used.

Linux image smoke also mounts a run-owned 0755 directory owned by the non-root CI runner, then checks exact fixture write/read/delete with API/Worker capabilities matching K3s. Finally it removes and verifies both the container and temporary directory. This never writes website uploads.


## Đồng bộ source ứng dụng ngày 14/12/2026

Test Lab của checkout phát hành dùng TEST_LAB_PORT=4334. Các adapter source: admin-gifts-contract (15), policy (16), credit (18), integrated (41), build (3), UI (15), maz152-quota (15), studio-final-regression (60) và studio-stage-10 (15). Bộ tích hợp lặp các API contract; không cộng lượt chạy thành các case nghiệp vụ độc lập. PostgreSQL/Redis và dữ liệu test cô lập; provider/login/UI API là fixture, không ghi website. Các bộ Docker fixture cần image aibeego9999-build:20261203-92e05e9 có sẵn.

Image smoke CI kiểm thêm route Content SEO compiled, ffmpeg/ffprobe trong API, SHA-256 plugin được build từ source cùng checkout, và checksum từng migration SQL thật trong image; không chỉ kiểm tra tên thư mục migration. Build API/Worker/Web thật do Dockerfile chạy trong pipeline. Các bộ source này không thay thế kiểm thử toàn bộ 688 case thiết kế hoặc E2E provider thật.

Historical studio-stage-10 run 4929acba1a2c remains FAILED: 14 functional cases PASS; one raw checksum case differs only by CRLF/LF in eight legacy files. Original baseline hash 416975dcb05aa7699d0b8ede04feb56397744c546dc9d3bbaab15c2c2a361243 is preserved. Those eight workspace originals match the historical hashes, and normalized content matches the release. No oracle or checksum was replaced to obtain PASS. This historical suite needs its original local baseline and is not selected by default.

### Sharp upload — bảy gate backend

Mở server riêng bằng `node scripts/test-lab/image-upload-server.cjs` tại
http://127.0.0.1:4348. Terminal PowerShell khác đặt `$env:TEST_LAB_PORT='4348'`,
rồi chạy `node scripts/test-lab/run.cjs image-upload-stage-1` đến `stage-7` tuần tự,
chỉ chuyển tiếp khi test và cleanup đều PASS. Các adapter không mặc định deploy.

Các gate có4/8/6/6/6/12/4 lượt kiểm tra; source/ảnh Sharp thật, multipart HTTP,
native Linux candidate và PostgreSQL riêng với policy/danh tính fixture. Không DB
website/provider writes. Ảnh/metrics/report tại `tmp/image-upload-lab/<runId>`,
baseline task riêng tại `tmp/image-upload`; thiếu baseline phải báo chưa chạy/FAILED.
Candidate cần build bằng `docker build -f apps/api/Dockerfile -t aibeego-api:sharp-candidate .`.
Teardown kiểm container/network theo label, HTTP port và thư mục tạm; giữ ảnh mẫu
và JSON như bằng chứng, không gọi chúng là dữ liệu test cần xóa.

Gate7 kiểm image/mount/volume host, runtime Aibeego và container vốn ổn định;4 crash
loop dự án khác có sẵn được ghi riêng, không tuyên bố sức khỏe toàn host PASS.
Lịch sử gate host FAILED giữ nguyên. Xem `docs/reports/sharp-image-upload-implementation.md`
và `docs/sharp-image-uploads.md` để biết scope, giới hạn APNG, quota kho cũ và rollback.
