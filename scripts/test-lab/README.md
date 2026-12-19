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
