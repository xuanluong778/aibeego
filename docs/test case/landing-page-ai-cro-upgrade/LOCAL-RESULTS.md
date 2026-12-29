# Triển khai CRO lên local8080

Trạng thái: **PASS — local8080 đã có CRO mới, giữ cả nâng cấp Content Marketing**. Build `lpb-a985c370-cc8a-4876-a812-38ff4950a0a8`. Bốn case production và cleanup PASS, run `3cb7c569987a`.

Tổng hợp máy đọc: [LOCAL-CURRENT-RESULTS.json](./LOCAL-CURRENT-RESULTS.json).

Contract trước triển khai: [LOCAL-TEST-DESIGN.md](./LOCAL-TEST-DESIGN.md). Test Lab nghiệm thu production: http://127.0.0.1:4406, suite `lp-ai-cro-local` (4 nhóm). Kết quả73 nhóm source trước đó được giữ riêng, không coi đã chạy lại trên production.

## Phạm vi artifact

Context riêng tại `tmp/lp-ai-cro-local-20261227/context`. Hash baseline source web đang chạy bằng baseline trước CRO. Context chỉ khác ở đúng10 file CRO;11 thay đổi Content Marketing của tác vụ khác được loại khỏi artifact bằng source trước sửa khớp hash từ Git/runtime. Workspace và dữ liệu của tác vụ kia được giữ nguyên. [Manifest context](../../../tmp/lp-ai-cro-local-20261227/context-manifest.json).

Không migrate/seed/restore DB, không update worker hoặc domain ngoài local. Chỉ API/web sẽ được recreate, giữ env; nginx chỉ reload. Image/version rollback được giữ trước build.

## Các lần dừng và sửa build

- Preflight hai lần dừng khi worker Opinion Test Lab tạm xuất hiện. Không có website mutation. Bổ sung phân biệt helper network-none có report đúng runId với58 container website cần bảo vệ; không dừng/xóa test của tác vụ khác.
- API build đầu PASS. Web webpack compile PASS nhưng lint FAILED vì tên utility `useTemplateServiceFacts` bị nhận là React Hook và code CRO thiếu Prettier. [Log FAILED](../../../tmp/lp-ai-cro-local-20261227/failed-first-build-web.err.log) giữ nguyên, website vẫn dùng image cũ.
- Canonical utility đổi thành `applyTemplateServiceFacts`, giữ alias cũ cùng tham chiếu. Định dạng đúng file CRO, không tắt lint/Hooks. [Source trước/sau](../../../tmp/lp-ai-cro-local-20261227/build-fix-source.json) ghi8 file đổi hash trong10 file thuộc scope; các file khác không đổi.
- Sau sửa, chạy lại nguyên expected: facts3 `d4c6b2b706a4` PASS + cleanup PASS; facts UI3 `6b41b2e429a3` PASS + cleanup PASS. Đây là lượt lặp của3+3 case đã có, không cộng thành case phân biệt mới. Full API/web đang build lại.

## Bản đang chạy và triển khai đồng thời

Cả hai candidate riêng đã full build PASS sau sửa lint. Khi chuẩn bị deploy, guard phát hiện tác vụ Opinion đã thay API/web bằng `opinion-3step-20261227-local`. Không ghi đè bằng candidate chỉ CRO vì sẽ mất nâng cấp Content Marketing. Đối chiếu8 file CRO API/Shared trong image mới khớp source đã sửa, rồi xác minh hai phần web qua Next production thật. Đã giữ image kết hợp, đồng bộ public version cũ với .next/BUILD_ID thực tế và kiểm thử trên bản này. Không tuyên bố candidate riêng đã deploy.

- API đang chạy: `sha256:d2d645fddad03462b520a2e685dc8b0d4a13c7c29609a8689c5ed7d0d93f1835`.
- Web đang chạy: `sha256:407c8eb9c001ddf607afdbcebf7b01775da3e28336338b3867ff68a90642c78d`.
- [Release/provenance](../../../tmp/lp-ai-cro-local-20261227/deployed.json), [kiểm chứng cuối](../../reports/landing-page-ai-cro-content-audit/LOCAL-DEPLOYMENT-VERIFICATION.json).
- Tác vụ kia tiếp tục đổi10 trong11 path Content Marketing đã phân định; hash ghi riêng, giữ nguyên. Source protected (CRO/Auth/Facebook và mọi source ngoài11 path) không đổi ngoài bản sửa build được ghi trước đó. Không gán thay đổi kia cho task này hoặc nhận cleanup hộ.

## Nghiệm thu production

| Case | Nội dung đã chạy | Kết quả |
|---|---|---|
| CRO-LOCAL01 | Image/env/buildId/public version;7 route health/ready/login/home/privacy/Facebook integration/data-deletion200;56 container protected và trang gốc | PASS |
| CRO-LOCAL02 | API compiled: Form/keys,CTA,Countdown,Outline21 hộp,ảnh/catalog,alias tương thích,full pagePlan | PASS |
| CRO-LOCAL03 | Next production + compiled API fixtures: Outline duyệt,Apply,autosave ACK,Undo,Redo,reload; Form/lịch/public,không nhãn Timezone kỹ thuật | PASS |
| CRO-LOCAL04 | Catalog900000/60; đổi/quay lại dịch vụ; calendar15/01/2030 lúc20:00 VN; đổi purpose hủy consent; viewport390 | PASS |

[Report input/expected/actual từng bước](../../../tmp/test-lab-lp-ai-cro-local/3cb7c569987a.json), [cleanup riêng](../../../tmp/test-lab/3cb7c569987a/cleanup.json), [Builder sau reload](../../../tmp/test-lab/3cb7c569987a/builder-cro-reload.png), [mobile](../../../tmp/test-lab/3cb7c569987a/local-cro-mobile.png). Browser/context đã đóng; không request ghi ra website hoặc tạo lead/trang thật. Trang Sương Spa gốc giữ digest `0b0a0672065b3bd8bd4745f9d92384f919c5df17c01420c896b555188f042d5b` qua READ ONLY/ROLLBACK. Env API/web không đổi;56 container khác giữ ID/image/env/running. Không migrate/seed/restore DB hoặc đổi domain marketingautoaz.com.

Candidate preflight chạy cùng ID LOCAL02: `bd7ef83b9086`, rồi bổ sung gọi compiled LandingPagesService tạo đủ21 hộp tại `3a06ba972241`; đều PASS + cleanup PASS. Đây là lượt lặp, không tính case phân biệt mới. Source73 nhóm và6 lượt facts sau sửa build được giữ riêng; chỉ nhận4 ID case production mới, không coi đã chạy lại73 nhóm hay618/688 Builder.

## Xem website và phục hồi

Mở http://localhost:8080, nhấn Ctrl+F5, vào Builder → Tạo nội dung cho mẫu bằng AI. Kiểm thử không tự viết lại hoặc xuất bản trang gốc.

Backup bản kết hợp: `aibeego-api:before-cro-local-adoption-20261227`, `aibeego-web:before-cro-local-adoption-20261227`. Không dùng rollback trước Opinion release để xóa nâng cấp tác vụ kia; public version phải khớp build phục hồi. Task CRO chỉ đồng bộ metadata và kiểm chứng bản kết hợp, không recreate container do tác vụ kia đã deploy.

LLM trả phí, OAuth/Meta thật, UAT và A/B conversion chưa được nghiệm thu. Không push GitHub hoặc deploy domain ngoài local.
