# Test Design và Test Case sửa AI_EVIDENCE_INVALID — revision 1

Chốt 26/12/2026 trước sửa source sản phẩm. Capture `a8ace1e91a5b` tại Test Lab4396 chỉ là bằng chứng điều tra: 5 call provider thành công, 16 slot ai, 71 AI_EVIDENCE_INVALID. Ví dụ evidence trả về `description: ...`, `targetCustomer: ...`, `question: ...`, `idea: ...`, `goal: consult`. Nhãn/Outline không phải trích đoạn dữ kiện hợp lệ. Giữ nguyên run LOCAL-02 FAILED trước đó.

## Contract

- Catalog dữ kiện được server dựng từ brief/nguồn đã được phép, ID gắn đúng field, text giữ nguyên. Outline, goal, metadata mẫu không được đưa vào catalog làm chứng cứ.
- Mỗi slot chỉ nhận ID trong phạm vi dữ kiện được phép theo role. Curriculum khóa học chỉ nhận curriculum; khi là dịch vụ không khóa học có thể dùng description theo contract hiện có. Policy/review/price/schedule/CTA vẫn theo đường kiểm soát xác định hiện có.
- AI ưu tiên trả factIds. Server resolve ID thành quote gốc rồi chạy kiểm chứng text chống bịa như cũ. ID lạ/sai role, non-string, rỗng khi đã chọn schema ID phải bị từ chối. Không dùng fuzzy matching hoặc tự bỏ tiền tố để chấp nhận evidence sai.
- Legacy evidence exact quote hợp lệ tiếp tục được chấp nhận như trước; evidence có nhãn hoặc câu diễn đạt lại không được tự coi là đúng. Có cả IDs và quotes thì mọi bằng chứng được gửi phải hợp lệ.
- URL sourceText vẫn yêu cầu evidence có ít nhất một quote đủ dài theo contract cũ. Fact ID hợp lệ không cho phép bịa số/cam kết/nội dung khóa học, không đảo phủ định.
- AI_EVIDENCE_INVALID được repair có giới hạn một lần/lô, chỉ thay slot lỗi; giữ slot hợp lệ; repair lỗi/timeout/ID lạ vẫn dùng fallback có diagnostic, không đổi thành ai để làm xanh.
- Nếu evidence đã sửa đúng nhưng text vẫn không đạt guard nội dung, diagnostic phải phản ánh lỗi mới nhất (ví dụ AI_UNSUPPORTED_ASSERTION), không tiếp tục báo evidence sai từ lượt đầu. Bổ sung bước này trong EVD-07 trước chỉnh nhánh diagnostic; không nới guard hoặc đổi expected các bước cũ.
- Thêm thời gian kiểm soát repair theo thời gian còn lại thực, không mở fan-out vô hạn. Không bỏ bảo vệ khóa/ẩn/snapshot/provenance hay tenant.

## Các case source/service, expected chốt trước chạy

| ID | Input và bước | Expected |
|---|---|---|
| EVD-01 | Brief Sương Spa, Điêu khắc chân mày 3D, mô tả cố định; tạo catalog rồi gửi title/description với factIds thuộc brand/product/description | Server resolve về exact quote, source ai; catalog không có question/idea/goal hoặc chữ demo. |
| EVD-02 | Cùng text hợp lệ; lần lượt legacy quote đúng, quote có `description:`, quote diễn đạt lại và both IDs + quote sai | Chỉ legacy exact quote đúng được nhận; các evidence sai vẫn AI_EVIDENCE_INVALID, không tự strip label. |
| EVD-03 | ID unknown/Outline/role khác; curriculum course gắn brand; factIds rỗng/non-string; IDs duplicate | Các trường hợp không đúng phạm vi bị từ chối, không bỏ lọc value lỗi để coi thành evidence rỗng hợp lệ. |
| EVD-04 | ID hợp lệ nhưng text bịa 50%, 800000đ, chứng chỉ FDA, cam kết không đau 100%, đảo câu phủ định | Không nhận source ai chỉ vì ID hợp lệ; vẫn chặn theo contract số/claims/negation cũ. |
| EVD-05 | Brief có sourceText; ID nguồn dài hợp lệ vs chỉ brand ngắn; legacy quote8+ hợp lệ; slot khóa/role price/policy/review/CTA | Giữ yêu cầu evidence đủ dài; slot khóa/role kiểm soát không được model ghi đè; legacy tương thích. |
| EVD-06 | Mock provider đầu trả đúng text nhưng evidence có label, slot khác đúng; repair trả factIds đúng | Gọi đúng 2 lần cho lô nhỏ, chỉ repair slot lỗi; đúng catalog/allowed IDs trong prompt; slot hợp lệ không bị sửa; kết quả ai hợp lệ. |
| EVD-07 | Repair trả ID sai hoặc timeout; response duplicate slotId; có nhiều lô và budget giới hạn | Không đổi sai thành PASS/ai; fallback và validationIssue rõ; schema trùng ID bị reject theo contract; không retry vô hạn. |

Mỗi case ghi từng bước input/expected/actual/PASS-FAILED tại Test Lab4398. Setup source/runtime hash, container network none mount source readonly; teardown trong finally xóa container theo tên riêng và so baseline. Không DB website writes/restore, không provider thật trong 7 case này.

## Thứ tự thực thi và local

1. Capture đã xong và chưa coi là nghiệm thu AI. Chạy case mới trên source cũ để giữ bằng chứng FAILED rồi sửa.
2. 7 case source/service PASS + cleanup PASS; chạy lại 4 case LP-AI-UP01..04 giữ expected cũ; type/full build API phải đạt.
3. Build/deploy **API** vì validator/AI service chạy ở API; giữ image web P0 hiện tại, worker/nginx/PG/Redis, cấu hình env/Meta. Đây là mở rộng có chủ đích so với LOCAL-01 cũ chỉ deploy web. LOCAL-01 phải pin API image mới, so env/config và những container ngoài phạm vi với baseline trước sửa.
4. LOCAL-02 giữ expected phải có provider thành công và proposal nguồn ai, không lấy fallback toàn bộ làm PASS. Chỉ sau PASS mới chạy LOCAL-03/04 theo contract trước: real deployed web + real AI service, auth/autosave/credit fixture cô lập. Test lỗi thì dừng xử lý đúng case.

Lưu kết quả chức năng riêng cleanup; không cộng capture/type/build hoặc fixture thành case AI E2E thật; không đụng trang gốc, Facebook App Review hoặc source khác ngoài whitelist AI template.
