# Đối chiếu code và những phần cần làm

Kết quả đọc source, không phải chạy thử. Những nhận xét dưới đây giới hạn ở file
đã đọc; không suy rằng thiếu trong toàn hệ thống hoặc đã có lỗi trên production.

| Ưu tiên | Bằng chứng trong source | Kết luận cho đợt1 |
|---|---|---|
| 1 — P0 | `apps/api/src/common/guards/permissions.guard.ts:48`: môi trường`HRM_PERMISSIONS_ENFORCE=false` cho phép shadow; OWNER/SUPER_ADMIN bypass có chủ đích | Phải ghi cấu hình thực tế và kiểm403/tenant trước phát hành. Chưa kiểm env đang chạy, chưa kết luận website đang bypass |
| 2 — P0 | `apps/web/src/components/layout/sidebar.tsx:40`: lọc `adminOnly` theo SUPER_ADMIN; `config/navigation.ts` có nhiều nhóm đa ngành | Chưa thấy cơ chế lọc capability đầy đủ ở nhánh dựng menu này; không coi ẩn menu là bảo vệ API. Cần mapping quyền thật, không chỉ đổi nhãn |
| 3 — P0 | `apps/api/src/landing-pages/landing-pages.service.ts:3012`,`:3130`: resolve tenant, Form đã publish, stale receipt, truyền pipeline/stage/assignedTo/autoAssign | Kế thừa luồng Form/CRM. Kiểm cấu hình cùng tenant và xuyên suốt từ mẫu→publish→CRM; không giả CRM bằng thông báo UI |
| 4 — P0 | `docs/test case/landing-page-builder-phase-2-hardening/execution-20261221/PROGRESS.json`: PAUSED_BY_USER; G08 còn nhóm chưa chạy, G09 NOT_RUN | Không gọi Builder đã nghiệm thu315case. Chọn dependency cho luồng mới, giữ trạng thái các case còn lại |
| 5 — P1 | `apps/web/src/app/(app)/landing-pages/create/page.tsx:125`: mode mặc định`ai`; template picker:132 lọc tìm kiếm, không preset Spa | Cần sửa default phù hợp trải nghiệm Spa ở cả đường tạo mới và thư viện; vẫn giữ AI/URL/Blank qua phần nâng cao |
| 6 — P1 | `apps/web/src/app/(app)/landing-pages/templates/page.tsx:121`: category ban đầu rỗng; API service:605 có lọc query.category | Filter cơ bản đã có, bổ sung preset Spa thay vì viết thư viện khác |
| 7 — P1 | `packages/shared/src/landing-page-category-architectures.ts:1378`:10 hướng Spa; `landing-page-spa-directions.ts`; `landing-page-category-directions.ts:1475` | Đã có vật liệu Spa trong source. Chọn3 hướng hiện có để kiểm trước; chưa truy vấn DB nên chưa xác nhận slug/version/asset mẫu đang được phát hành |
| 8 — P1 | `landing-page-template-content-dialog.tsx:68`: input sản phẩm/brand; tạo/duyệt proposal; builder:8514 mở dialog | Có tái sử dụng slot/content/preview/giá, nhưng chưa thể coi dialog AI là panel sửa thủ công đơn giản sẵn sàng. Cần entry rõ, edit không tốn credit, giữ metadata |
| 9 — Đã có, hồi quy | `docs/reports/aibeego-spa-home-implementation/BRAND-COLOR-RESULT.md`: local8080, image local-v2, header login; run67574238c21c 5 nhóm/29 assertions | Đây là bằng chứng lịch sử trang chủ. Không phải PASS của40 case chuyển đổi mới; không đồng nghĩa Form tư vấn website đã nhận lead qua backend |
| 10 — Cần adapter | `scripts/test-crm-appointment-automation.ts`: dùng Prisma và tìm tổ chức đầu tiên; script template-content-database có Prisma/local flag | Không chạy trực tiếp trên website. Chỉ tái sử dụng logic/assertion sau khi bọc DB/provider cô lập và cleanup được kiểm chứng |

Đường source nêu theo repo root. Snapshot hash các file đọc ở
`SOURCE-SNAPSHOT.json`; thay source sau này phải ghi diff và đối chiếu lại oracle.

Phân biệt hai Form: Form tư vấn trên website AiBeeGo hiện là mailto/tel;
LeadForm trong Landing Page của Spa mới thuộc pipeline/assignment của Spa.
Đợt1 không tự dùng lead endpoint của một tenant để nhận tư vấn cho AiBeeGo.
