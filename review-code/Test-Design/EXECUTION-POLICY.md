# Quy tắc phụ thuộc và cô lập kiểm thử

Khởi tạo thiết kế: 03/12/2026; bổ sung ngày 10/12 và 12/12/2026. Áp dụng cho bộ FLOW-001–086. Đây là hợp đồng để viết/chạy test sau này, chưa phải runner thực thi ứng dụng. Dữ liệu biên/bảng quyết định ở [DESIGN-MATRICES](./DESIGN-MATRICES.md), flow thực hiện và tra cứu ở [TEST-CASE-FLOWS](../Flow/TEST-CASE-FLOWS.md).

## 1. Hai loại phụ thuộc

| Trường | Ý nghĩa | Nếu case nguồn FAILED |
| --- | --- | --- |
| `logicalDependsOn` | Quan hệ nghiệp vụ để truy vết và chọn regression; không truyền ID/dữ liệu giữa các case độc lập | Case đích vẫn tự dựng fixture rồi chạy; không kế thừa trạng thái FAILED |
| `requiresPass` | Phụ thuộc thực thi cứng giữa các bước cùng một kịch bản E2E có dữ liệu nối tiếp | Case đích BLOCKED, ghi root cause; không gọi ứng dụng, không tạo thêm assertion failure |
| `fixtures` | Factory dữ liệu/hạ tầng của chính case, không phải kết quả case nghiệp vụ khác | Fixture không dựng được → BLOCKED với mã fixture/root error, vẫn báo lỗi setup riêng |

Ví dụ: `TC-067-001 (phụ thuộc nghiệp vụ TC-065-001, TC-058-001; requiresPass = [])`. Case nghiệm thu tự seed task/checklist/ACL đúng trạng thái. Không gọi case giao việc/checklist khác để lấy dữ liệu.

Ví dụ chuỗi thật: `TC-E04-003 (phụ thuộc thực thi TC-E04-002)`. Nếu gửi lời mời thất bại ở bước 002, bước chấp nhận 003 bị BLOCKED. Chỉ suite E04 dùng chung các artifact của chuỗi này; những case độc lập của FLOW-064 vẫn chạy trên fixture riêng.

Không thể bảo đảm một lỗi sản phẩm không ảnh hưởng đến các chức năng thực sự dùng chung logic đó. Mục tiêu là loại bỏ lỗi dây chuyền do test dùng chung dữ liệu/thứ tự. Nếu case độc lập chạy được nhưng assertion thực tế sai, case đó vẫn phải FAILED; không đổi thành BLOCKED để che hồi quy.

## 2. Hợp đồng fixture

- Mỗi case độc lập dùng namespace `runId/workerId/caseId/attempt`. Mỗi E2E scenario dùng `runId/workerId/scenarioId/attempt`, không chia sẻ sang scenario/case khác.
- Dữ liệu tham chiếu global chỉ đọc: permission catalog, role code, template hệ thống. Mọi sửa gói/pricing/global flag phải chạy trong DB/container riêng hoặc nhóm có khóa độc quyền; không sửa snapshot dùng chung rồi kỳ vọng cleanup khôi phục được sau crash.
- Factory tạo trạng thái cần kiểm thử trực tiếp qua test repository/seed hợp lệ trong DB test, hoặc fixture API chuyên dụng ngoài code production. Factory không gọi tính năng đang kiểm thử để tự chuẩn bị đầu vào của chính nó.
- Ví dụ test approve: seed một task PENDING_REVIEW trực tiếp, không gọi submit-review trong beforeEach. Test submit-review dùng task IN_PROGRESS khác. E2E nghiệm thu mới chạy cả hai bước nối tiếp.
- Factory xác thực phải tạo User, membership, AuthSession và chữ ký token hợp lệ với guard thật của môi trường test; không mock bỏ ACL trong test quyền/tích hợp.
- Factory có `assertReady`: kiểm tra FK, tenant, role, trạng thái, phiên bản, tổng tiền/số dư cần thiết. Lưu recipe/version và lỗi setup để phân biệt lỗi factory với lỗi sản phẩm.
- Thiếu hạ tầng/schema/provider giả lập → báo SETUP_ERROR/BLOCKED, không trả PASS và không bỏ qua im lặng. Lỗi schema mới làm factory không tương thích phải được báo thành finding thiết lập rõ ràng.

## 3. Quy trình một case

1. Tạo context mới; kiểm tra cấu hình chỉ trỏ đến test stack được chỉ định.
2. Dựng fixture riêng và kiểm tra invariants; nếu không đạt thì không chạy bước nghiệp vụ.
3. Lưu snapshot đầu: version, số bản ghi, trạng thái, ledger/movement/job/event theo mục tiêu case.
4. Chạy đúng hành động trong case bằng API/UI/service thật theo layer; các biến thể trong case phải được tách thành invocation riêng có suffix dữ liệu, không để lần biến thể trước làm đầu vào lần sau.
5. So sánh phản hồi và trạng thái lưu trữ/side effect; phép tính expected độc lập với hàm implementation đang kiểm thử. Rejection hợp lệ không được để lại thay đổi nghiệp vụ ngoài các log bảo mật được thiết kế.
6. Trong finally, dừng worker/timer của context, drain hoặc hủy đúng job test, đóng browser, dọn theo namespace và thứ tự FK. Không truncate DB dùng chung, không xóa tenant không thuộc manifest của lượt chạy.
7. Lỗi cleanup được ghi CLEANUP_ERROR riêng và khiến kiểm tra hạ tầng/release gate không đạt; giữ kết quả assertion gốc, không biến các case sau thành FAILED. Namespace bẩn bị cách ly, không tái sử dụng.

## 4. Trạng thái và báo cáo

| Trạng thái | Khi nào sử dụng |
| --- | --- |
| DESIGNED | Có thiết kế; chưa có chứng cứ tự động hóa/thực thi |
| READY | Fixture/prerequisite đã sẵn sàng để bắt đầu; không có nghĩa PASS |
| WAITING | Prerequisite thực thi chưa có kết quả; chưa được chạy |
| PASSED | Tất cả assertion của chính case đã chạy và đạt |
| FAILED | Assertion sản phẩm của chính case sai hoặc gặp lỗi ứng dụng cần kiểm tra |
| BLOCKED | Không thể thực thi vì fixture/setup hỏng hoặc prerequisite thực thi FAILED/BLOCKED |
| SKIPPED | Chủ động không chọn chạy/không áp dụng, có lý do; khác BLOCKED |
| SETUP_ERROR / CLEANUP_ERROR | Sự cố fixture/hạ tầng được báo riêng cùng case/scenario bị ảnh hưởng |

`blockedBy` ghi case/fixture gần nhất; `rootCauses` ghi lỗi gốc theo chuỗi; không tạo bug riêng cho từng BLOCKED. Tổng số FAILED không cộng BLOCKED, nhưng release gate vẫn không đạt nếu các P0 bắt buộc bị BLOCKED/chưa chạy. Báo cáo phải có denominator: selected/executed/passed/failed/blocked/skipped/not implemented; không công bố pass rate cao nhờ loại BLOCKED khỏi phạm vi cần đạt.

## 5. Chạy song song, retry và bất đồng bộ

- Không dùng biến global chứa projectId/token/pageId/clock để case sau đọc lại. Browser context, session, file tạm, storage/cookie và Redis prefix riêng cho mỗi context.
- Queue payload mang organizationId/correlationId/namespace của fixture. Worker không quét hoặc xử lý job ngoài test context; test scheduler/lease có instance và DB riêng khi cần quét toàn hệ thống.
- Test thời gian dùng clock được inject hoặc process riêng; không chỉnh giờ máy chung. DNS/HTTP provider dùng stub local có kịch bản response/error/retry xác định.
- Chờ điều kiện hữu hạn: ví dụ job terminal với timeout thiết kế 30 giây và poll 100–500 ms trong stub test; timer/lease/backoff dùng virtual clock. Timeout fixture trước hành động là setup; timeout sau hành động là failure ứng dụng/async cần điều tra.
- Retry cần context/attempt mới, không dùng lại DB bị case trước để dở. E2E có dữ liệu nối tiếp retry lại toàn scenario; không retry bước giữa với artifact không được xác minh.
- Không tự retry lỗi quyền, sai số tiền, duplicate side effect, conflict sai hoặc assertion nghiệp vụ. Network flake phải được ghi nhận, giữ kết quả lần đầu, không chỉ báo lần cuối xanh.
- Tắt suite-wide fail-fast cho regression độc lập. Chỉ dừng nhánh E2E bị mất điều kiện; các scenario/case không liên quan tiếp tục chạy.

## 6. Nhà cung cấp và side effect

Regression mặc định dùng stub Meta/Google/Zalo/email/OpenAI/SePAY, mail sink, DNS giả lập và file mẫu cục bộ. Không dùng khách hàng thật, tiền thật, tin nhắn thật hoặc ngân sách quảng cáo thật. Kiểm tra logic chữ ký bằng secret test xác định, không bỏ verify.

Live provider smoke cần môi trường sandbox/test account và cấu hình riêng. Thiếu cấu hình là BLOCKED/SKIPPED có lý do theo phạm vi đã chọn; không hạ expected để chấp nhận mọi status. Trong test webhook, mã 2xx chỉ là một assertion: phải đối chiếu ledger/subscription/event và chống xử lý hai lần.

Những chức năng chưa có trong source (CRUD danh mục spa độc lập) được ghi như kiểm tra contract/giới hạn hiện tại, không tạo các happy-path CRUD hư cấu. Nhánh giả lập nhắc lịch/Campaign legacy không được ghi nhận như gửi provider thành công.

## 7. Áp dụng cho bộ test cũ

Bộ `tests/landing-page` và `scripts/test-*` đang tồn tại. Thiết kế này không tự chứng nhận chúng đã tuân thủ isolation/dependency; không sửa chúng trong yêu cầu lập design này. Trước khi nối vào CI, cần đọc adapter của từng case, chuyển ID/dữ liệu dùng chung sang fixture/context, nối trạng thái BLOCKED và giữ mapping mã LP/F cũ với TC mới.

Các file được liệt kê trong Flow là source của sản phẩm, không phải bằng chứng case đã có code. Manifest mới luôn đánh dấu `automationStatus: NOT_IMPLEMENTED`, `executionStatus: DESIGNED` cho đến khi có adapter và kết quả chạy thật.
