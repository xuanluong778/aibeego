# Tái sử dụng kiểm thử hiện có — không viết lại toàn bộ

| Case mới/nhóm | Tài liệu và adapter ứng viên | Tái sử dụng gì / phần còn thiếu |
|---|---|---|
| HOME01–03 | `aibeego-spa-home-brand` tại4385; BRAND-COLOR-RESULT.md | Palette, header login, demo/form email/tel và responsive đã có probe; chưa ánh xạ từng ID mới nên case mới vẫn NOT_RUN |
| SAFE01–06 | LPB2 S17/S20; `landing-page-phase2-data-http`, `...template-http` | Cô lập tenant/validation/roundtrip; cần fixture opt-in Spa, permission matrix, legacy native+HTML, public scope trùng |
| NAV01–06 | `config/navigation.ts`, sidebar và permission guard | Chưa phát hiện adapter đủ cho menu Spa/capability; cần adapter mới. Không gọi source review là RBAC test |
| TPL01–06 | LPB2 S02/S16; `landing-page-phase2-template-http` | Catalog/import/clone cơ bản; thêm default Spa ở2 entry, slug/version3 mẫu thật, filter/empty/race |
| EDIT01–08 | LPB2 S05/S06/S12/S16/S20; `landing-page-phase2-save-ui`, `...save-extra-ui`, `...lock-ui`, `...history-ui`, `...responsive-ui` | Save/ACK/recovery/lock/history/parity; bổ sung panel đơn giản và slot invariants. Không suy tất cả case LPB2 tương ứng đã chạy |
| EDIT giá/content | `scripts/test-landing-page-template-content.ts`, `...v2.ts`, `...service.cjs`, `...database.cjs` | Tái dùng assertion giá/apply/slot/conflict. Cần kiểm runner/env/DB isolation trước chạy, không mặc định script đủ an toàn |
| LEAD01–06 | LPB2 S14/S15/S17; `landing-page-phase2-publish-http`, `...publish-ui`, `...publish-builder-ui` | Tenant/Form stale/publish receipt/preview và CRM; thêm hành trình tạo từ mẫu Spa, sửa đơn giản, xem lead/assignee thật trong sandbox |
| LEAD request hẹn | `scripts/test-crm-appointment-automation.ts` | Chỉ tham khảo logic CRM/lịch; có Prisma/findFirst organization nên chưa được chạy nguyên script vào DB website. Bọc adapter isolated rồi mới xét dùng |
| Public Form UI | `scripts/test-landing-page-public-lead.ts` | Unit diễn giải response; không chứng minh lead vào CRM, assignment hoặc lịch thật |
| UAT01–03 | LPB2 S19, G09 NOT_RUN | Tái dùng task/protocol novice; cần người thử thật và evidence. Không thay bằng Playwright rồi ghi nghiệm thu novice PASS |
| REL01–02 | Release/rollback docs homepage, LPB2 G01/G06 | Tái dùng snapshot/check cleanup; cần rollout theo organization và rollback giữ dữ liệu, chưa có adapter đầy đủ |

Lệnh suite đã đăng ký khi thực thi: đọc `scripts/test-lab/README.md`, khởi động
đúng server/port, dùng `node scripts/test-lab/run.cjs <suite>`. Các tên rút gọn
`...` trong bảng là mô tả cùng họ suite, không copy làm lệnh. LPB2 ID trong
tài liệu là test case, không phải tên CLI suite. Chưa chạy lệnh nào ở lượt thiết kế.

Sau từng gate: ghi mapping ID mới→case/assertion/iteration/run/evidence chính
xác rồi mới nhận coverage. Không auto-mark PASS toàn bộ40 case từ5 nhóm homepage,
không chạy lại toàn bộ315case chỉ để tăng số nếu không có ảnh hưởng cần kiểm.
G08/G09 hardening còn thiếu vẫn giữ trạng thái riêng và dependency có liên quan.
