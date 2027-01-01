# CI blockers — dependency trước, lint sau

Baseline PR #1: `3654c290b7c5ad5e3de4bed8aa60fa56ce86d591`; DEV `578ff4ee`.
Chỉ sửa candidate PR, không merge/deploy trong quá trình test. Production `marketingautoaz.com`, Facebook App Review, OAuth configuration/redirect/scope và dữ liệu website giữ nguyên.

## Thứ tự bắt buộc

1. Dependency: giữ audit threshold high; không ignore advisory hoặc tắt gate. Giới hạn nâng version vào 3 thư viện bị audit, lock transitives cần thiết. Kiểm cả Node20/CommonJS/HTML và Socket.IO. Chỉ chuyển bước khi test và cleanup PASS.
2. Lint: chỉ sau bước1 PASS. Chạy lint hiện có, sửa formatter với token/AST đối chứng; lỗi logic/type phải phân tích riêng. Không tắt rule/ignore file hoặc sửa oracle. Build/regression và cleanup PASS mới qua bước3.
3. Push candidate vào PR #1 và chạy lại toàn bộ workflow CI, security acceptance và upload/DEV checks. Kiểm cả assertion và cleanup artifact. Không coi workflow xanh thay cho test chưa được thực thi.

## Gate dependency — expected xác định trước chạy

| ID | Input | Expected |
|---|---|---|
| DEP-01 | `pnpm audit --audit-level=high` đúng lệnh CI; `pnpm audit --json` lấy diagnostic độc lập, registry thật | Acceptance: lệnh CI exit0, critical=0, high=0; báo cáo đầy đủ low/moderate; baseline FAILED giữ nguyên |
| DEP-02 | `pnpm install --frozen-lockfile`, manifest/lock và dependency thực | exit0, lock không bị rewrite; `ws`>=8.23.4, `parse5`>=8.1.1, `domutils`>=4.1.0; source/CI gate protected không đổi |
| DEP-03 | HTML tiếng Việt có title/meta/link/image, CSS selector, HTML5 table; XML/RSS thường; app RAG/product source helpers | Các giá trị đầu ra cụ thể khớp fixture; CommonJS nạp được, không ERR_REQUIRE_ESM; không gọi website ngoài |
| DEP-04 | WebSocket và Socket.IO loopback, echo 3 message thường có Unicode/binary/compression | Gửi/nhận đúng thứ tự/byte, disconnect và close server sạch, không kết nối provider |
| DEP-05 | Generate Prisma + build Shared/Database/API/Worker; Web typecheck | Tất cả exit0; DB URL fixture loopback closed, không migration/seed/app bootstrap |
| DEP-06 | Existing security, Auto-Post/Meta source contracts và hash config/protected source | Contract giữ nguyên PASS; OAuth/domain/scope/config không đổi; không gọi Meta thật |
| DEP-07 | pnpm patch của domutils4.1.2; identity sáu export và Node floor | Chỉ thêm 4 dòng trong dist/index.js + dist/index.d.ts, không xóa dòng/đổi thuật toán; sáu hàm là re-export chính hàm domhandler; engines.node>=20.19.0 |

## Gate lint — áp dụng sau khi dependency và cleanup PASS

| ID | Input | Expected |
|---|---|---|
| LINT-01 | `pnpm exec eslint "packages/shared/src/**/*.ts"` đúng CI | exit0, không tắt rule/ignore; giữ run baseline FAILED |
| LINT-02 | `pnpm exec eslint "packages/database/src/**/*.ts"` đúng CI | exit0 |
| LINT-03 | `pnpm exec eslint "apps/api/src/**/*.ts"` đúng CI | exit0 |
| LINT-04 | AST/JavaScript emit trước-sau của từng file source được sửa; config/OAuth/domain/schema/workflow deployment | Formatter không đổi cấu trúc chương trình/type; thay đổi xử lý unused phải giải thích và có đối chứng riêng. Config/redirect/scope/domain/schema không đổi |
| LINT-05 | Build/typecheck và regression hiện có sau sửa | Tất cả exit0 theo workflow gốc; không đổi assertions/data để PASS |

## Cô lập và cleanup (áp dụng mọi gate)

Toàn bộ dependency install/build/test trong Docker container riêng, source snapshot từ commit PR; không dùng node_modules/env/DB/uploads website, không mount Docker socket. Audit/install được ra registry; các behavior fixture chạy loopback/network none khi phù hợp. New fixture file/socket nằm trong sandbox và được đóng trong finally.

Snapshot runtime hiện tại trước test, không dùng baseline runtime cũ đã drift ở lượt trước. Không rollback/recreate container website khi phát hiện thay đổi do công việc khác. Xác nhận source/env và runtime baseline riêng với cleanup tài nguyên sở hữu. Không restore DB để dọn test.

Test Lab cung cấp input, expected, actual, PASS/FAILED và cleanup tách riêng. Không đổi expected sau failure để đạt PASS. Build output và evidence là artifact có chủ đích; container test phải xóa trước khi chốt bước1, có thể giữ image snapshot cô lập làm đầu vào bước2 rồi xóa sau hoàn tất.

Hiệu chỉnh adapter có bằng chứng: run `13655d7f9c8e` dùng thêm `--json` và nhận exit1 dù high/critical=0. Giữ FAILED; expected exit0 của gate CI không đổi. Lượt tiếp theo chạy nguyên lệnh CI để quyết định, JSON chỉ cung cấp chi tiết tất cả severity, không dùng mã thoát của JSON thay cho gate. Run này còn phát hiện ba file header được chỉnh ngoài task; cleanup-only phải xác nhận tài nguyên sở hữu và bảo toàn các chỉnh sửa đó, không restore chúng để đạt baseline cũ.

Run `02a80938bb61`: frozen install/version và cả sáu bước compile đều PASS, source nguyên, nhưng cleanup FAILED do API/Web local được triển khai lại ngoài task. Giữ FAILED và cleanup-only riêng. Baseline các lượt tiếp theo kiểm source candidate cô lập, env/config website và no host mounts; source/runtime workspace chung được ghi riêng và bảo toàn, không coi là fixture sở hữu hoặc chứng nhận đã test. Không loại file khỏi kiểm tra candidate, không đổi expected chức năng, không restore source/container ngoài task để ép baseline cũ. Cleanup-only xác minh giữ nguyên trạng thái bên ngoài tại thời điểm dọn, đồng thời lưu drift so với baseline đầu. Đây là hiệu chỉnh phạm vi teardown theo quyền sở hữu cho môi trường làm việc đồng thời.

Run `4435e8eebbde` giữ FAILED: domutils4 bỏ các export phân loại Node mà cheerio-select2 đang dùng (`adapter.isTag is not a function`). Không sửa expected HTML. Thêm pnpm patch khôi phục đúng sáu re-export từ domhandler trong index JS/types; giữ nguyên các implementation/algorithm v4 đã vá và kiểm identity tại DEP-07. Node tối thiểu của dependency graph là20.19.0, manifest được khai báo rõ; không đổi Node/runtime trên website.
