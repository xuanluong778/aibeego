# Build local Web và API — Phase 1 P0/P1

**Đã áp dụng image vào website local ở lượt tiếp theo:** xem [LOCAL-DEPLOY-RESULTS.md](LOCAL-DEPLOY-RESULTS.md), 8 nhóm/20 assertion PASS sau cập nhật. Nội dung “chưa áp dụng” bên dưới là snapshot khi mới build xong.

Ngày: 20/12/2026. **Web và API production image đã build thành công từ workspace local hiện tại.** Smoke test artifact/compiled package/Web HTTP: 3 nhóm, 8 assertion PASS; cleanup PASS. P1 và P0 chạy lại sau chỉnh format đều PASS.

## 1. Artifact đã tạo

| Thành phần | Image / Build ID |
|---|---|
| Web | `aibeego-web:phase1-p0-p1-20261220-144756-local` |
| API | `aibeego-api:phase1-p0-p1-20261220-144756-local` |
| Next Build ID | `lpb-ab1ef300-c408-4d56-ab46-b01d41318f50` |
| Web image ID | `sha256:7e222e0febe6a1d77d7a698eebefdd59d0bd81c56132898d34952b04c71f8655` |
| API image ID | `sha256:71fc875e4a876b67aeb781a637f6ac34422bf77378c54320a5e038b4af6d57ec` |

Build dùng Dockerfile Web/API hiện có, thêm manifest source vào artifact; Web có public URL local `http://localhost:8080`. Source gồm các thay đổi chưa commit hiện có trong workspace, không phải snapshot riêng của GitHub `dev`.

- Web: shared TypeScript, Next compile, lint/typecheck, **85/85 trang static**, standalone image đều thành công. Không tắt gate lint/typecheck.
- API: Prisma generate, shared/database TypeScript, Nest build và production packaging đều thành công. Không chạy migration trong lượt build.
- [Release metadata và đường dẫn log](<D:/Backup VPS/Backup new/aibeego/tmp/landing-phase1-local-build-20261220/release.json>).
- [Log Web](<D:/Backup VPS/Backup new/aibeego/tmp/landing-phase1-local-build-20261220/build-web.log>), [log API](<D:/Backup VPS/Backup new/aibeego/tmp/landing-phase1-local-build-20261220/build-api.log>).
- [Source manifest](<D:/Backup VPS/Backup new/aibeego/deploy/landing-phase1-local-20261220/source-manifest.json>): hash 7 file trọng yếu, cùng manifest được nhúng trong hai image. Không suy đây là hash toàn bộ repository.

## 2. Kết quả kiểm tra qua Test Lab

| Suite / report web | Run / JSON | Test | Cleanup |
|---|---|---|---|
| [P1 — 4367](http://127.0.0.1:4367) | [f97cab51da3a](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p1/f97cab51da3a.json>) | **6 nhóm / 34 assertion PASS** | PASS |
| [P0 — 4366](http://127.0.0.1:4366) | [fb1365349204](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-p0/fb1365349204.json>) | **6 nhóm / 33 assertion PASS** | PASS |
| [Build smoke — 4368](http://127.0.0.1:4368) | [8d6ad9dccd11](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-build/8d6ad9dccd11.json>) | **3 nhóm / 8 assertion PASS** | PASS |

Smoke test kiểm trực tiếp artifact:

1. Hai build exit 0, tag trỏ đúng image ID và source manifest nhúng khớp release.
2. Node chạy shared package **đã compile trong API image**: duplicate/orphan/explicit reference bị reject; giữ Row 41; Mobile gap kế thừa 0; khóa cột ngăn resize. Kiểm tồn tại entrypoint API. Không khởi động API kết nối DB website để chạy smoke.
3. Khởi động Web production trong container/network riêng: HTTP `/login` 200, public version khớp Next BUILD_ID và static asset được phục vụ 200. Candidate không dùng bind mount của website đang chạy.

Các suite chạy bằng `node scripts/test-lab/run.cjs <suite>`. Với build smoke đặt `TEST_LAB_PORT=4368`; adapter/server riêng nằm trong `tmp/landing-phase1-local-build-20261220/`. Các expected được xác định trước khi chạy; không đổi expected nghiệp vụ để PASS.

Đã dọn container/network/cổng của smoke, ghi `portClosed=true`, websiteWrites=false và errors rỗng. Các image build thành công được giữ làm kết quả bàn giao. Report server 4368 được giữ để xem báo cáo, không phải cổng candidate bị sót.

## 3. Các lượt lỗi được giữ để đối chiếu

- Build đầu compile thành công nhưng dừng ở **7 lỗi Prettier trong 2 file** vừa sửa. Chỉ chỉnh format `landing-page-builder.tsx` và `landing-page-row-inspector.tsx`, không đổi logic/expected; P0/P1 chạy lại PASS. [Log và metadata lần lỗi](<D:/Backup VPS/Backup new/aibeego/tmp/landing-phase1-local-build-20261220/attempt-1/build-web.log>), [diff format](<D:/Backup VPS/Backup new/aibeego/tmp/landing-phase1-local-build-20261220/format-delta.patch>).
- Smoke đầu [845afa2506e2](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-build/845afa2506e2.json>) FAILED, cleanup PASS: setup không lấy được HostPort ở network internal/port tự cấp. Đổi setup sang network riêng với cổng loopback được chọn trước; giữ expected Build ID/HTTP/compiled behavior. Lượt mới 8d6ad9dccd11 PASS. Không sửa hoặc xóa JSON lỗi.
- Các warning ESLint không chặn build được giữ trong log, không tự sửa lan sang tính năng khác.

## 4. Trạng thái website local và phạm vi

**Đây là build artifact; chưa thay Web/API container đang phục vụ `http://localhost:8080` bằng image mới.** Sáu container website giữ nguyên ID/image/trạng thái so baseline đầu build; không ghi/restore DB website, không push GitHub hay deploy VPS. Candidate dùng để smoke đã được dọn.

[Final verification](<D:/Backup VPS/Backup new/aibeego/tmp/landing-phase1-local-build-20261220/final-verification.json>) xác nhận 7 source hash khớp manifest sau build và baseline website không đổi.

Không coi 3 nhóm smoke hoặc các suite P0/P1 là nghiệm thu đủ 72 case, toàn bộ API HTTP/persistence, full performance D08 hay các thành phần khác của monorepo. Điểm feature flag và phần native card/keyboard còn theo phạm vi riêng trong [báo cáo P1](P1-FIX-RESULTS.md).
