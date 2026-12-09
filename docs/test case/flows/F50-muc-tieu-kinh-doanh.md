# F50: Mục tiêu kinh doanh

- **Nhóm:** K. Tài chính
- **Mức ưu tiên:** P2
- **Route giao diện:** `/business-goals`
- **API chính:**
  - `GET /business-goals`
  - `POST /business-goals/calculate`
  - `POST /business-goals`
  - `GET /business-goals/:id`
  - `DELETE /business-goals/:id`

## Điều kiện trước khi test

- Dữ liệu doanh thu và lead để đối chiếu

## Sơ đồ sequence

```mermaid
sequenceDiagram
    participant U as Người dùng
    participant W as Web (Next.js)
    participant A as API (NestJS)
    participant D as Database
    U->>W: Nhập mục tiêu (doanh thu, lợi nhuận, kỳ)
    W->>A: POST /business-goals/calculate
    A->>A: Tính ngược số lead, chi phí cần có
    A-->>W: Kết quả tính
    U->>W: Lưu mục tiêu
    W->>A: POST /business-goals
    A->>D: Lưu, theo dõi tiến độ
```

## Các bước test

| # | Bước thực hiện | Kết quả mong đợi | Test tự động |
|---|---|---|---|
| 1 | Tính chỉ số mục tiêu | Công thức đúng | `test-business-goal-metrics.ts` |
| 2 | Lưu và xem tiến độ | Số liệu đối chiếu đúng | Thủ công |
| 3 | Xóa mục tiêu | Không ảnh hưởng dữ liệu gốc | Thủ công |
| 4 | Mục tiêu bất hợp lý (âm, bằng 0) | Báo lỗi | Thủ công |

## Trường hợp biên và lỗi cần thử

- Chu kỳ đổi giữa chừng
- Dữ liệu thực tế chưa có

## Ghi chú

### Mở rộng mục tiêu theo ngành dịch vụ (2026-12-08)

- Bốn mô hình: bán hàng, quán ăn/cà phê, dịch vụ lịch hẹn, dự án/hợp đồng. Chỉ thay đổi tab **Tính mục tiêu**; hai tab quảng cáo giữ nguyên.
- Mẫu ngành chỉ thay nhãn; người dùng bấm **Dùng dữ liệu mẫu** mới thay số liệu.
- Bộ tính dùng chung: `packages/shared/src/business-goal-planner.ts`. Không làm tròn tỷ lệ trung gian. Mục tiêu ngày làm tròn lên được phân biệt với tổng mục tiêu tháng.
- Công suất quán ăn chịu giới hạn chung của bếp/nhân sự. Lịch hẹn so số lịch cần đặt với số chỗ đặt lịch và chỉ áp dụng tỷ lệ hoàn thành một lần.
- Với hợp đồng nhiều tháng, người dùng nhập phần doanh thu, biến phí và giờ công thuộc tháng đang tính; không tự ghi nhận toàn bộ hợp đồng trong tháng.
- Kế hoạch khách mới là phần thu gọn trong tab Tính mục tiêu. Không đổi tất cả đơn hàng thành khách mới và không tự cộng trùng ngân sách quảng cáo.
- Bản nháp dùng khóa có tài khoản + doanh nghiệp. Bản nháp cũ không xác định chủ sở hữu chỉ được nạp khi người dùng chủ động chọn; không xóa dữ liệu gốc.
- Kịch bản lưu JSON phiên bản trong cột nullable `planner` của bảng hiện có. API tự tính lại số liệu và kiểm tra organization/branch như trước. Kịch bản cũ có `planner = NULL` vẫn mở được, không bịa số ngày hoạt động.

Kiểm tra tự động:

| Phạm vi | Tệp kiểm tra |
|---|---|
| Cấu hình, công thức, công suất, chuyển đổi, trường hợp biên, tất cả mẫu ngành | `scripts/test-business-goal-planner.ts` |
| Nhập tiền Việt Nam, chuyển dữ liệu cũ, nháp theo tài khoản, lỗi storage | `scripts/test-business-goal-plan-form.ts` |
| API HTTP + PostgreSQL, lưu/mở lại, dữ liệu cũ, truy cập chéo tenant, branch, migration | `scripts/test-business-goal-api.ts` |
| Trình duyệt desktop/390px/320px, đổi mô hình, nhập liệu, cảnh báo, nháp, kịch bản, lỗi lưu và hai tab quảng cáo | `scripts/test-business-goals-ui.cjs` |
| Hồi quy bộ tính quảng cáo thực tế | `scripts/test-business-goals-regression.ts`, `scripts/test-ad-goal-calculator.ts` |
| Tương thích bộ tính cũ | `scripts/test-business-goal-metrics.ts` |

Chạy các script TypeScript bằng `tsx` của workspace. UI dùng `BG_QA_BASE_URL` (mặc định `http://127.0.0.1:3100`), `BG_QA_STAGE=final`; cần chạy stage `baseline` trên bản cũ trước để đối chiếu hai tab quảng cáo. API integration chỉ cho phép `BG_QA_DATABASE_URL` trỏ đến database `business_goals_qa` trên hostname `codex-business-goals-db`, không chạy trên database ứng dụng đang dùng. Dữ liệu đăng nhập và danh sách kịch bản của UI là fixture; kiểm tra lưu thực tế được thực hiện riêng qua HTTP và PostgreSQL.

Trước triển khai: build shared/API/web theo quy trình hiện có và áp dụng migration additive `20261208090000_business_goal_planner`. Không chạy migration này lên database đang dùng trong quá trình QA. Migration đã được thử trên PostgreSQL riêng, bao gồm giữ dòng cũ và chạy lại không mất dữ liệu.

Lưu ý kiểm tra TypeScript: cấu hình API của tính năng kiểm tra riêng bằng `scripts/business-goals-api.tsconfig.json`; frontend bằng `scripts/business-goals.tsconfig.json`. Frontend kéo theo 10 lỗi TS1117 có sẵn ở `i18n/dictionaries/en.ts` và `vi.ts`; các tệp dịch này được giữ nguyên để tránh tác động phần khác.

- Cột "Thủ công" nghĩa là chưa thấy test tự động tương ứng. Cần kiểm tra bằng tay hoặc viết test mới.
- Việc ghép test với bước dựa trên tên file, chưa mở đọc từng test. Chưa chạy lại để lấy baseline.
- Test có hậu tố `-live` hoặc `-e2e` gọi dịch vụ ngoài, chỉ chạy khi chủ động.
- Cách chạy và ma trận: `docs/test case/REGRESSION_MATRIX.md`.
