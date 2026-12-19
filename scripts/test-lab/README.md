# Trang kiểm thử dành cho người dùng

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
