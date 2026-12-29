# Chẩn đoán AI_EVIDENCE_INVALID và nguyên tắc sửa

Capture trước sửa: `a8ace1e91a5b` (Test Lab4396), chức năng capture PASS, cleanup PASS. Đây không phải nghiệm thu chất lượng AI.

## Quan sát thực

5/5 call provider thành công, source mixed, 16 slot được nhận là ai; 71 lỗi AI_EVIDENCE_INVALID và 1 unsupported assertion. So với run LOCAL cũ có 0 slot ai/84 lỗi, kết quả model có biến thiên nhưng cùng vấn đề dẫn chứng.

Ví dụ provider trả:

- `description: Tư vấn dáng chân mày hài hòa với khuôn mặt tại Sương Spa.`
- `targetCustomer: Khách muốn tìm hiểu dáng chân mày trước khi lựa chọn dịch vụ.`
- `question: Những điều cần lưu ý trước khi lựa chọn`
- `idea: Nhu cầu bạn đang quan tâm`
- `goal: consult`

Dữ liệu gốc chỉ có giá trị description/targetCustomer không có tiền tố nhãn. Question/idea thuộc kế hoạch biên tập, không phải dữ kiện được khách xác nhận. Validator exact-quote từ chối là đúng; lỗi ở contract đầu ra của prompt và thiếu repair cho trường hợp evidence sai, không phải lý do bỏ validator.

## Sửa sản phẩm

1. Catalog do server dựng từ các field đã được phép, ví dụ `brief.brandName`, `brief.description`; text là nguyên văn brief. Không có goal/Outline/question/idea.
2. Gửi catalog một lần/lô và danh sách allowedFactIds theo từng slot. AI dùng factIds thay vì tự gắn nhãn vào quote.
3. Validator resolve ID từ Map được server cấp, kiểm role/ID/schema rồi vẫn chạy kiểm chứng text chống bịa số, ưu đãi, review, lịch, cam kết và đảo phủ định. Không thực thi path từ model, không fuzzy match/strip tiền tố.
4. Legacy exact quote hợp lệ vẫn hoạt động; quote sai hoặc vừa có ID đúng vừa gửi quote sai vẫn không được nhận. Nhánh editorial URL hiện có giữ nguyên contract riêng.
5. AI_EVIDENCE_INVALID được repair tối đa một lần cho slot lỗi. Budget repair tính lại sau call đầu; slot đã hợp lệ được giữ nguyên; hết budget/repair sai vẫn fallback có diagnostic.

Các case trước/sau sửa và expected nằm tại EVIDENCE-TEST-DESIGN.md; raw evidence đã lọc tại `tmp/test-lab/a8ace1e91a5b/real-ai-response.json`. Không lưu API key/header hay CRM thật trong capture.
