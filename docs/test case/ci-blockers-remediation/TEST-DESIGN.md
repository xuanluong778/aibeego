# CI blockers — dependency trước, lint sau

Baseline PR #1: `3654c290b7c5ad5e3de4bed8aa60fa56ce86d591`; DEV `578ff4ee`.
Chỉ sửa candidate PR, không merge/deploy trong quá trình test. Production `marketingautoaz.com`, Facebook App Review, OAuth configuration/redirect/scope và dữ liệu website giữ nguyên.

## Thứ tự bắt buộc

1. Dependency: giữ audit threshold high; không ignore advisory hoặc tắt gate. Giới hạn nâng version vào 3 thư viện bị audit, lock transitives cần thiết. Kiểm cả Node20/CommonJS/HTML và Socket.IO. Chỉ chuyển bước khi test và cleanup PASS.
2. Lint: chỉ sau bước1 PASS. Chạy lint hiện có, sửa formatter với token/AST đối chứng; lỗi logic/type phải phân tích riêng. Không tắt rule/ignore file hoặc sửa oracle. Build/regression và cleanup PASS mới qua bước3.
3. Push candidate vào PR #1 và chạy lại toàn bộ workflow CI, security acceptance và upload/DEV checks. Kiểm cả assertion và cleanup artifact. Không coi workflow xanh thay cho test chưa được thực thi.

## Gate dependency — expected xác định trước chạy

| ID     | Input                                                                                                               | Expected                                                                                                                                               |
| ------ | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| DEP-01 | `pnpm audit --audit-level=high` đúng lệnh CI; `pnpm audit --json` lấy diagnostic độc lập, registry thật             | Acceptance: lệnh CI exit0, critical=0, high=0; báo cáo đầy đủ low/moderate; baseline FAILED giữ nguyên                                                 |
| DEP-02 | `pnpm install --frozen-lockfile`, manifest/lock và dependency thực                                                  | exit0, lock không bị rewrite; `ws`>=8.23.4, `parse5`>=8.1.1, `domutils`>=4.1.0; source/CI gate protected không đổi                                     |
| DEP-03 | HTML tiếng Việt có title/meta/link/image, CSS selector, HTML5 table; XML/RSS thường; app RAG/product source helpers | Các giá trị đầu ra cụ thể khớp fixture; CommonJS nạp được, không ERR_REQUIRE_ESM; không gọi website ngoài                                              |
| DEP-04 | WebSocket và Socket.IO loopback, echo 3 message thường có Unicode/binary/compression                                | Gửi/nhận đúng thứ tự/byte, disconnect và close server sạch, không kết nối provider                                                                     |
| DEP-05 | Generate Prisma + build Shared/Database/API/Worker; Web typecheck                                                   | Tất cả exit0; DB URL fixture loopback closed, không migration/seed/app bootstrap                                                                       |
| DEP-06 | Existing security, Auto-Post/Meta source contracts và hash config/protected source                                  | Contract giữ nguyên PASS; OAuth/domain/scope/config không đổi; không gọi Meta thật                                                                     |
| DEP-07 | pnpm patch của domutils4.1.2; identity sáu export và Node floor                                                     | Chỉ thêm 4 dòng trong dist/index.js + dist/index.d.ts, không xóa dòng/đổi thuật toán; sáu hàm là re-export chính hàm domhandler; engines.node>=20.19.0 |

## Gate lint — áp dụng sau khi dependency và cleanup PASS

| ID      | Input                                                                                                       | Expected                                                                                                                                                   |
| ------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| LINT-01 | `pnpm exec eslint "packages/shared/src/**/*.ts"` đúng CI                                                    | exit0, không tắt rule/ignore; giữ run baseline FAILED                                                                                                      |
| LINT-02 | `pnpm exec eslint "packages/database/src/**/*.ts"` đúng CI                                                  | exit0                                                                                                                                                      |
| LINT-03 | `pnpm exec eslint "apps/api/src/**/*.ts"` đúng CI                                                           | exit0                                                                                                                                                      |
| LINT-04 | AST/JavaScript emit trước-sau của từng file source được sửa; config/OAuth/domain/schema/workflow deployment | Formatter không đổi cấu trúc chương trình/type; thay đổi xử lý unused phải giải thích và có đối chứng riêng. Config/redirect/scope/domain/schema không đổi |
| LINT-05 | Build/typecheck và regression hiện có sau sửa                                                               | Tất cả exit0 theo workflow gốc; không đổi assertions/data để PASS                                                                                          |
| LINT-06 | Ba validator xử lý C0/DEL: baseline f4b60564 đối chiếu từng mã UTF-16 và chuỗi Unicode/line-break           | 65.536/65.536 đơn vị cho mỗi validator khớp baseline, sample strings và maxLen khớp; không tắt no-control-regex                                            |
| LINT-07 | Chuẩn hóa phone: trống/null, chữ, +84, số nội địa9/10/11/12 chữ số                                          | Giữ nguyên kết quả contract trước prefer-const, không cập nhật dữ liệu identity/CRM                                                                        |
| LINT-08 | Cached remediation có getter và finding landing-consistency                                                 | Metadata cũ vẫn loại bỏ, getter đúng thứ tự/đúng một lần, finding gốc không bị sửa                                                                         |
| LINT-09 | Các reader HTML/video giả lập trong bộ nhớ, EOF và vượt cap                                                 | HTML đúng byte order/4 reads; video12.000B ghi1 lần sau3 reads; stream vượt20.000B cancel1 lần và0 writes                                                  |

Đối chiếu JS emit LINT-04 chuẩn hóa riêng regex có grammar chỉ gồm CharacterClass hoặc OR của CharacterClass, flags rỗng/g. Cả hai dạng khớp đúng một đơn vị UTF-16; tập nhận được tính đủ 65.536 mã và flags phải giống nhau. Không chuẩn hóa nhóm, lượng từ, lookaround hay regex tổng quát. Self-check bắt được thay đổi toán tử/hằng, off-by-one của class và thay đổi flags; LINT-06 độc lập đối chiếu validator thật. Expected giữ hành vi cũ, không chỉ so hình thức literal.

`prefer-const` đối với binding không gán lại được đối chiếu bằng eslint-scope trên JS emit: chỉ chuẩn hóa let/const có initializer, mọi reference write chỉ là initializer, không dùng eval/with; còn binding có gán lại hoặc dynamic scope giữ khác biệt để phát hiện lỗi. Self-check phân biệt trường hợp gán lại/eval và LINT-07 kiểm tra hợp đồng phone thực. Mọi lần cập nhật comparator dựng lại baseline từ Git f4b60564 và xác nhận raw SHA của đủ1.745 file vẫn đúng snapshot đầu, không lấy source sửa làm expected.

API có hai đổi biểu đạt: while(true) → for(;;) (không initializer/condition/update) và void đọc binding local đã khởi tạo để ghi rõ discard. Comparator chỉ chuẩn hóa hai vòng lặp vô hạn có body y hệt và void Identifier được eslint-scope resolve trong cùng scope, sau declarator, không eval/with; không bỏ getter/property read, global chưa định nghĩa hoặc TDZ. Self-check bắt được loop có update/condition false và đọc global/TDZ. LINT-08/09 độc lập kiểm getter routing và stream thật với dependency fixture, giữ oracle trước sửa.

## Cô lập và cleanup (áp dụng mọi gate)

Toàn bộ dependency install/build/test trong Docker container riêng, source snapshot từ commit PR; không dùng node_modules/env/DB/uploads website, không mount Docker socket. Audit/install được ra registry; các behavior fixture chạy loopback/network none khi phù hợp. New fixture file/socket nằm trong sandbox và được đóng trong finally.

Snapshot runtime hiện tại trước test, không dùng baseline runtime cũ đã drift ở lượt trước. Không rollback/recreate container website khi phát hiện thay đổi do công việc khác. Xác nhận source/env và runtime baseline riêng với cleanup tài nguyên sở hữu. Không restore DB để dọn test.

Test Lab cung cấp input, expected, actual, PASS/FAILED và cleanup tách riêng. Không đổi expected sau failure để đạt PASS. Build output và evidence là artifact có chủ đích; container test phải xóa trước khi chốt bước1, có thể giữ image snapshot cô lập làm đầu vào bước2 rồi xóa sau hoàn tất.

Hiệu chỉnh adapter có bằng chứng: run `13655d7f9c8e` dùng thêm `--json` và nhận exit1 dù high/critical=0. Giữ FAILED; expected exit0 của gate CI không đổi. Lượt tiếp theo chạy nguyên lệnh CI để quyết định, JSON chỉ cung cấp chi tiết tất cả severity, không dùng mã thoát của JSON thay cho gate. Run này còn phát hiện ba file header được chỉnh ngoài task; cleanup-only phải xác nhận tài nguyên sở hữu và bảo toàn các chỉnh sửa đó, không restore chúng để đạt baseline cũ.

Run `02a80938bb61`: frozen install/version và cả sáu bước compile đều PASS, source nguyên, nhưng cleanup FAILED do API/Web local được triển khai lại ngoài task. Giữ FAILED và cleanup-only riêng. Baseline các lượt tiếp theo kiểm source candidate cô lập, env/config website và no host mounts; source/runtime workspace chung được ghi riêng và bảo toàn, không coi là fixture sở hữu hoặc chứng nhận đã test. Không loại file khỏi kiểm tra candidate, không đổi expected chức năng, không restore source/container ngoài task để ép baseline cũ. Cleanup-only xác minh giữ nguyên trạng thái bên ngoài tại thời điểm dọn, đồng thời lưu drift so với baseline đầu. Đây là hiệu chỉnh phạm vi teardown theo quyền sở hữu cho môi trường làm việc đồng thời.

Run `4435e8eebbde` giữ FAILED: domutils4 bỏ các export phân loại Node mà cheerio-select2 đang dùng (`adapter.isTag is not a function`). Không sửa expected HTML. Thêm pnpm patch khôi phục đúng sáu re-export từ domhandler trong index JS/types; giữ nguyên các implementation/algorithm v4 đã vá và kiểm identity tại DEP-07. Node tối thiểu của dependency graph là20.19.0, manifest được khai báo rõ; không đổi Node/runtime trên website.
