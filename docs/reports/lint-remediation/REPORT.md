# Hoàn tất đợt xử lý lint trước giai đoạn 2

**PASS trên checkout cô lập: ba full lint 0 error, 5 full typecheck PASS; toàn bộ suite và cleanup bên dưới PASS.**

Test Lab: http://127.0.0.1:4318. Source đã kiểm: C:\Users\xuan Luong\.codex\worktrees\stage1-static-audit\aibeego. Chưa push hoặc deploy.

## Lưu ý đồng bộ source gốc

Sau khi gate static kết thúc 2026-12-19T02:21:54.343Z, khi đối chiếu cuối lượt phát hiện thay đổi mới ở workspace gốc:
- `apps/web/src/components/work-management/work-checklist-item-row.tsx`, mtime 2026-12-19T02:24:56.593775+00:00. File hiện dùng Textarea tự co giãn, khác snapshot đã test. Đã giữ nguyên ở D:, không ghi đè hoặc tự ghép vào bản lint.

Kết quả PASS áp dụng cho snapshot đã kiểm trong checkout cô lập. Thay đổi mới ở workspace gốc chưa được nghiệm thu bởi lượt test này; cần ghép và kiểm lại phần liên quan trước khi publish. Git index, trạng thái Git tổng thể và env gốc giữ nguyên; không tuyên bố toàn bộ source gốc không đổi ở thời điểm bàn giao.

## Kết quả kiểm chứng

| Suite | RunId | PASS | FAILED | Cleanup |
|---|---|---:|---:|---|
| lint-remediation-behavior | 5b93563bf2d3 | 6 | 0 | PASS |
| lint-remediation-static | 232454cffa9f | 14 | 0 | PASS |
| unit-1-4 | 10b4ffe876a0 | 11 | 0 | PASS |
| unit-5-9 | 9077807333a1 | 17 | 0 | PASS |
| studio-final-regression | c8a7e342e79a | 60 | 0 | PASS |
| flows-content-design-review | de8d2a843420 | 4 | 0 | PASS |

Các suite có phạm vi lặp nhau; không cộng thành case nghiệp vụ độc lập hoặc coi 717 mã thiết kế là đã chạy. flows-content-design-review chỉ kiểm inventory/tài liệu/planner và bảo toàn ID. Các run FAILED trước đây giữ nguyên.

## Lint đầy đủ

| Project | File | Error | Warning |
|---|---:|---:|---:|
| api | 659 | 0 | 130 |
| worker | 63 | 0 | 23 |
| web | 742 | 0 | 67 |

Trước sửa: 191.210 diagnostic mức error (189.879 CRLF, 1.313 format khác, 18 ngoài format). Sau sửa: 0 error. Còn 220 warning theo severity hiện tại: 170 no-explicit-any, 35 react-hooks/exhaustive-deps, 15 no-img-element. Không tắt rule, đổi severity hay thêm eslint-disable.

Build Shared/Database và full typecheck Shared/Database/API/Worker/Web đều PASS; typecheck dùng --noEmit --incremental false --noErrorTruncation. Toàn bộ stdout/stderr và từng message lint tại tmp/test-lab/232454cffa9f/.

## Những thay đổi thực hiện

- 600 file sửa format; API/Worker kiểm cấu trúc thực thi trước/sau. Web chỉ CRLF→LF; kiểm toàn bộ apps/web/src với snapshot giai đoạn 1 không có thay đổi khác.
- 10 file backend sửa rule ngoài format và 1 helper mới; có phần trùng nên ledger tổng 604 file ứng dụng. SHA256 từng file tại source-changes.json.
- Bỏ import/helper không dùng; giữ vị trí/số lượng tham số gọi, đánh dấu rõ tham số chưa dùng. Thay Function bằng kiểu findMany thật từ PrismaClient, không đổi runtime.
- Studio: chú thích fallback cache; lọc filename giữ nguyên C0/path separators và 200 UTF-16 units; media Promise dùng if/else với cùng resolve/reject/timeout.
- SEO preferences: clone kết quả và loại wpPluginConfigJson hoàn toàn khỏi response; không mutate bản ghi DB. Kiểm cả không lộ cấu hình và không cho DTO thường sửa cấu hình nội bộ. Không sửa thuật toán ký/xác minh entitlement.
- Thêm .gitattributes cho LF của source; không áp dụng quy tắc mới lên historical JSON baselines.
- Thêm hai adapter lint-remediation-static/behavior và README. Không sửa oracle/flag historical của các suite giai đoạn 2.

### Backend sửa ngoài format

- [apps/api/src/ai-ads-manager/ai-ads-manager.service.ts](../../../apps/api/src/ai-ads-manager/ai-ads-manager.service.ts)
- [apps/api/src/automation/post-purchase-care.service.ts](../../../apps/api/src/automation/post-purchase-care.service.ts)
- [apps/api/src/content-marketing/content-ads-studio/studio.service.ts](../../../apps/api/src/content-marketing/content-ads-studio/studio.service.ts)
- [apps/api/src/content-marketing/content-ads-studio/studio.video.ts](../../../apps/api/src/content-marketing/content-ads-studio/studio.video.ts)
- [apps/api/src/content-marketing/content-demand.service.ts](../../../apps/api/src/content-marketing/content-demand.service.ts)
- [apps/api/src/email-marketing/email-marketing.service.ts](../../../apps/api/src/email-marketing/email-marketing.service.ts)
- [apps/api/src/finance/finance.service.ts](../../../apps/api/src/finance/finance.service.ts)
- [apps/api/src/marketing-autopilot/orchestrator/approval-package-readiness.util.ts](../../../apps/api/src/marketing-autopilot/orchestrator/approval-package-readiness.util.ts)
- [apps/api/src/messaging/channel-connections.service.ts](../../../apps/api/src/messaging/channel-connections.service.ts)
- [apps/api/src/seo-settings/seo-settings.service.ts](../../../apps/api/src/seo-settings/seo-settings.service.ts)
- [apps/api/src/content-marketing/content-ads-studio/studio.filename.ts](../../../apps/api/src/content-marketing/content-ads-studio/studio.filename.ts)

## Đồng bộ Flow/Test Design

Formatter đổi số dòng source: Flow check phát hiện 18 file stale, Design check 19 file stale. Đã lưu impact plan và chạy sync-coverage.py --write/design.py build theo quy trình G1. Đối chiếu chứng minh giữ nguyên 717 ID/expected/các trường contract và 1.166 API dataset link; chỉ metadata số dòng cập nhật trong 17 case API. Proof tại tmp/lint-remediation/design-sync-proof.json.

## Setup và cleanup

DB/provider dùng fixture trong bộ nhớ; media/ffmpeg/child Node dùng thư mục tạm theo runId. Không migration/seed/restore/ghi DB website hoặc khởi chạy container. Các adapter đã kiểm chứng teardown riêng; toolchain/build outputs/bằng chứng là sản phẩm bàn giao được giữ lại.

Ở thời điểm gate static hoàn tất, kiểm nguồn gốc và index PASS. Thay đổi Work Management được phát hiện sau đó như mục lưu ý; không restore file này để ép baseline PASS. Những baseline lịch sử không được thay hash.

## Giới hạn và bước tiếp theo

Đợt lint riêng đã đạt trên snapshot đã kiểm. Cần giữ/ghép thay đổi mới ở workspace gốc khi tích hợp. Không tuyên bố zero-warning, full website E2E hay 717 case nghiệp vụ PASS. Chưa bắt đầu sửa expected của giai đoạn 2, chưa đổi image API sandbox, chưa push/deploy.
