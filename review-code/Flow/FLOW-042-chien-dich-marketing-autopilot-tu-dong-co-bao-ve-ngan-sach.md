# [FLOW-042] Chiến dịch Marketing Autopilot Tự động Có Bảo vệ Ngân sách (Missions & Guardrails)

> **Tầng nghiệp vụ**: TẦNG 10: QUẢNG CÁO AI, MARKETING AUTOPILOT & PHÂN BỔ (ATTRIBUTION)  
> **Mã định danh**: FLOW-042; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-007 (`BusinessProfile`), FLOW-011 (Credit AI), FLOW-013/014/015/016 (Các kênh đã kết nối).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Chủ doanh nghiệp / Marketer + Marketing Autopilot Engine

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/marketing-autopilot`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `MarketingAutopilotProject`, `MarketingAutopilotAnalysis`, `MarketingMission`, `MarketingMissionApproval`, `MarketingAutopilotGuardrail`, `MarketingAutopilotExecutionLog`, `MarketingAutopilotOutcomeLoop`, `MarketingAutopilotStopLossEvent`, `MarketingAutopilotBusinessLearning`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Hệ thống gom ngữ cảnh toàn doanh nghiệp (`MarketingContextSnapshot`) và điền tự động thông số chiến dịch (`autofill`).
2. Tạo dự án Autopilot (`POST /marketing-autopilot/projects`): AI phân tích và sinh bản kế hoạch (`plan`), ý tưởng nội dung (`content-ideas`), bản nháp phễu (`MarketingAutopilotFunnelSpec`) và email (`MarketingAutopilotEmailDraft`).
3. Người dùng xem xét và xác nhận (`confirm`) để khởi tạo `MarketingMission` kèm ngưỡng bảo vệ `MarketingAutopilotGuardrail`.
4. Phê duyệt thực thi (`missions/:missionId/approve`): hệ thống triển khai đồng bộ tài nguyên (`MarketingMissionAsset`) và bước vào vòng lặp theo dõi kết quả (`OutcomeLoop`).
5. Nếu hiệu quả thấp chạm ngưỡng rủi ro: kích hoạt `StopLossEvent` dừng lỗ; nếu có phương án tối ưu: tạo `OptimizationProposal` chờ duyệt và rút bài học (`BusinessLearning`).

Bổ sung quản lý project (lọc/list/detail/sửa/xóa theo API), missions/assets/logs, kế hoạch/content/funnel/email, budget simulation, outcome-loop/proposal/learning và các nhánh pause/resume/stop-loss theo controller. Phê duyệt ý tưởng không tự thay cho phê duyệt thao tác ngân sách provider.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Mục tiêu doanh thu/lead, ngân sách, khung thời gian dự án.
* **Đầu ra (Output)**: Chiến dịch đa kênh chạy khép kín từ Content -> Funnel -> Email -> Ads -> Outcome Loop.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Cơ chế khóa đột biến `OutcomeMutationLock`, `Guardrail` chống vượt ngân sách, `StopLossEvent` cắt lỗ tự động.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-043

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/marketing-autopilot`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/marketing-autopilot/context` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L45) |
| `POST /api/v1/marketing-autopilot/context/refresh` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L50) |
| `GET /api/v1/marketing-autopilot/status` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L55) |
| `GET /api/v1/marketing-autopilot/form-options` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L60) |
| `POST /api/v1/marketing-autopilot/autofill` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L66) |
| `GET /api/v1/marketing-autopilot/projects/filter-options` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L71) |
| `GET /api/v1/marketing-autopilot/projects` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L76) |
| `GET /api/v1/marketing-autopilot/projects/:id` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L81) |
| `POST /api/v1/marketing-autopilot/projects` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L86) |
| `PATCH /api/v1/marketing-autopilot/projects/:id` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L91) |
| `DELETE /api/v1/marketing-autopilot/projects/:id` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L100) |
| `GET /api/v1/marketing-autopilot/projects/:id/plan` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L105) |
| `POST /api/v1/marketing-autopilot/projects/:id/content-ideas/regenerate` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L111) |
| `POST /api/v1/marketing-autopilot/projects/:id/content-ideas/:ideaIndex/save-studio` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L120) |
| `GET /api/v1/marketing-autopilot/projects/:id/content-ideas` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L129) |
| `POST /api/v1/marketing-autopilot/projects/:id/confirm` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L134) |
| `GET /api/v1/marketing-autopilot/projects/:id/mission` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L146) |
| `GET /api/v1/marketing-autopilot/missions/:missionId` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L151) |
| `POST /api/v1/marketing-autopilot/missions/:missionId/resume` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L156) |
| `POST /api/v1/marketing-autopilot/missions/:missionId/approve` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L162) |
| `GET /api/v1/marketing-autopilot/business-learnings` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L167) |
| `GET /api/v1/marketing-autopilot/outcome-tracks` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L172) |
| `POST /api/v1/marketing-autopilot/outcome-tracks/evaluate-due` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L177) |
| `GET /api/v1/marketing-autopilot/missions/:missionId/outcome-loop` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L183) |
| `GET /api/v1/marketing-autopilot/missions/:missionId/optimization-proposals` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L188) |
| `POST /api/v1/marketing-autopilot/optimization-proposals/:proposalId/approve` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L194) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/worker/src/processors/marketing-autopilot-mission.ts](../../apps/worker/src/processors/marketing-autopilot-mission.ts)
- [apps/worker/src/processors/marketing-autopilot-outcome-scan.ts](../../apps/worker/src/processors/marketing-autopilot-outcome-scan.ts)
- [apps/worker/src/schedulers/register-jobs.ts](../../apps/worker/src/schedulers/register-jobs.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-042](../Test-Design/flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [Mục lục Flow](./README.md) | [FLOW-043 →](./FLOW-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md)
