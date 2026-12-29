# Rà soát source và inventory tính năng — LPB2

Chỉ đọc source. Không chạy test hoặc xác nhận lỗi runtime trong lượt này. Danh sách644 file trong snapshot là tập bảo vệ hash, không có nghĩa đã đọc từng dòng của644 file. Khảo sát tập trung vào contract/handler/renderer và các điểm nối dưới đây; nội dung/preset cần manifest iteration khi execution.

## 1. Nguồn và bằng chứng code

| Ref | File/vị trí tìm được | Phạm vi đối chiếu |
| --- | --- | --- |
| E01 | [landing-page-builder.tsx:620](../../../apps/web/src/components/landing-pages/landing-page-builder.tsx#L620) | Điều phối selection, command, history, save/publish và lifecycle |
| E02 | [landing-page-builder-toolbar.tsx:114](../../../apps/web/src/components/landing-pages/landing-page-builder-toolbar.tsx#L114) | Toolbar/device/preview/save; kết hợp inspector rail hiện có |
| E03 | [landing-page-add-components-panel.tsx:384](../../../apps/web/src/components/landing-pages/landing-page-add-components-panel.tsx#L384) | Tab Thêm/Section, click/picker, tree/context và catalog |
| E04 | [landing-page-section-tree-helpers.tsx:61](../../../apps/web/src/components/landing-pages/landing-page-section-tree-helpers.tsx#L61) | Projection native field/item và nhãn node cây |
| E05 | [landing-page-section-rows.ts:45](../../../packages/shared/src/landing-page-section-rows.ts#L45) | Grid12/equal, parentColId, subtree, lock path và remap |
| E06 | [landing-page-row-inspector.tsx:105](../../../apps/web/src/components/landing-pages/landing-page-row-inspector.tsx#L105) | Control Row/Column hiện hữu, override/reset và preset |
| E07 | [landing-page-section-elements.tsx:197](../../../apps/web/src/components/landing-pages/landing-page-section-elements.tsx#L197) | Renderer Row nhiều cấp/Column/Element và native projection |
| E08 | [landing-page-section-insert-target.ts:646](../../../apps/web/src/components/landing-pages/landing-page-section-insert-target.ts#L646) | Đích drop, geometry, cạnh/tâm Row/Column và guard khóa |
| E09 | [landing-page-canvas-ux.tsx:369](../../../apps/web/src/components/landing-pages/landing-page-canvas-ux.tsx#L369) | Selection/edit/drag/resize/item reorder và event ownership |
| E10 | [landing-page-free-drag.tsx:1086](../../../apps/web/src/components/landing-pages/landing-page-free-drag.tsx#L1086) | Coordinate/scale, pointer capture/cancel, guides, reserve và resize |
| E11 | [landing-page-title-presets.tsx:51](../../../apps/web/src/components/landing-pages/landing-page-title-presets.tsx#L51) | Text/paragraph/list composition và preset typography |
| E12 | [landing-page-text-box.ts:183](../../../packages/shared/src/landing-page-text-box.ts#L183) | Text box nền, viền, radius, shadow và CSS normalize |
| E13 | [landing-page-media-modal.tsx:16](../../../apps/web/src/components/landing-pages/landing-page-media-modal.tsx#L16) | Media mine/free/illustration, MIME10MiB, upload/select/drag |
| E14 | [landing-page-photo-presets.tsx:164](../../../apps/web/src/components/landing-pages/landing-page-photo-presets.tsx#L164) | Photo/frame composition; reuse Box/Icon/Graphics cùng pipeline |
| E15 | [landing-page-types.ts:12](../../../packages/shared/src/landing-page-types.ts#L12) | 17 block types, style, Form field và cấu hình hiện hành |
| E16 | [landing-page-renderer.tsx:2907](../../../apps/web/src/components/landing-pages/landing-page-renderer.tsx#L2907) | Render family/type, native fields, public/preview và placeholder rules |
| E17 | [landing-page-section-settings.ts:201](../../../apps/web/src/components/landing-pages/landing-page-section-settings.ts#L201) | Section height/nền/opacity/viền/radius/shadow/visibility hiện có |
| E18 | [landing-page-motion.ts:2](../../../packages/shared/src/landing-page-motion.ts#L2) | 11 entrance preset, duration150..1200,delay0..400, trigger normalization |
| E19 | [landing-page-preview-viewport.tsx:162](../../../apps/web/src/components/landing-pages/landing-page-preview-viewport.tsx#L162) | Khung preview; kết hợp safe-frame và fixed header renderer |
| E20 | [landing-page-canvas-groups.ts:27](../../../apps/web/src/components/landing-pages/landing-page-canvas-groups.ts#L27) | Group/member/context lock và move/clipboard compatibility |
| E21 | [landing-page-canvas-context-menu.tsx:57](../../../apps/web/src/components/landing-pages/landing-page-canvas-context-menu.tsx#L57) | Menu chọn/copy/paste/group/layer/lock và hành động hiện hữu |
| E22 | [landing-page-canvas-selection.ts:16](../../../apps/web/src/components/landing-pages/landing-page-canvas-selection.ts#L16) | Selection key/field normalization và multi-select |
| E23 | [landing-page-draft-recovery.ts:73](../../../apps/web/src/components/landing-pages/landing-page-draft-recovery.ts#L73) | Server/local content+revision recovery; storage lỗi/quota |
| E24 | [landing-page-autosave-request.ts:2](../../../apps/web/src/components/landing-pages/landing-page-autosave-request.ts#L2) | Identity của một operation autosave; kiểm chức năng receipt, không phân tích mật mã |
| E25 | [landing-pages.service.ts:963](../../../apps/api/src/landing-pages/landing-pages.service.ts#L963) | Tenant/strict validation, transaction/revision, recovery, publish, version, lead/media |
| E26 | [landing-pages.dto.ts:182](../../../apps/api/src/landing-pages/dto/landing-pages.dto.ts#L182) | DTO các route Builder; optional fields và mutation payload |
| E27 | [landing-page-builder.tsx:5216](../../../apps/web/src/components/landing-pages/landing-page-builder.tsx#L5216) | Khối đã lưu localStorage: nhánh hiện tại clone block được chọn |
| E28 | [landing-page-template-pack.service.ts:207](../../../apps/api/src/landing-pages/landing-page-template-pack.service.ts#L207) | Admin import/export/update/session/save/publish/restore template, bulk partial results |
| E29 | [landing-page-html-import.ts:110](../../../packages/shared/src/landing-page-html-import.ts#L110) | Import HTML sanitizer, notes, max section/CSS và conversion |
| E30 | [landing-page-html-document.tsx:162](../../../apps/web/src/components/landing-pages/landing-page-html-document.tsx#L162) | HTML ShadowRoot, node selection/edit, scoped CSS và cleanup |
| E31 | [landing-page-publish-dialog.tsx:28](../../../apps/web/src/components/landing-pages/landing-page-publish-dialog.tsx#L28) | Path/subdomain, availability debounce350ms, busy/errors |
| E32 | [landing-page-version-history.tsx:83](../../../apps/web/src/components/landing-pages/landing-page-version-history.tsx#L83) | Version preview/restore và issue/revoke draft preview |
| E33 | [public-landing-page-client.tsx:86](../../../apps/web/src/components/landing-pages/public-landing-page-client.tsx#L86) | Public vs draft preview; analytics/lead guard; thêm metadata route /p/[slug] |
| E34 | [landing-page-lead-form-fields-inspector.tsx:36](../../../apps/web/src/components/landing-pages/landing-page-lead-form-fields-inspector.tsx#L36) | Form field schema/editor/option layouts hiện hữu |
| E35 | [lead-form-crm-inspector.tsx:17](../../../apps/web/src/components/landing-pages/lead-form-crm-inspector.tsx#L17) | Pipeline/stage/owner/tags/autoAssign/webhook config |
| E36 | [landing-page-public-lead.ts:2](../../../apps/web/src/components/landing-pages/landing-page-public-lead.ts#L2) | Success banner theo HTTP/body; API submitPublicLead là nguồn persistence/routing |
| E37 | [landing-page-chatbot-widget.tsx:22](../../../apps/web/src/components/landing-pages/landing-page-chatbot-widget.tsx#L22) | Chatbot preview/public session và message/lead boundary; inspector có knowledge gate |
| E38 | [landing-page-inline-ai-field.tsx:94](../../../apps/web/src/components/landing-pages/landing-page-inline-ai-field.tsx#L94) | Inline AI stale snapshot, apply và target lifecycle |
| E39 | [landing-page-template-content-dialog.tsx:76](../../../apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx#L76) | Template AI brief/media/URL/proposal/select/apply/conflict hiện hữu |
| E40 | [landing-page-page-doctor.ts:90](../../../packages/shared/src/landing-page-page-doctor.ts#L90) | Page Doctor findings/patches; Builder có apply/retry/Undo |
| E41 | [landing-page-lifecycle.ts:470](../../../packages/shared/src/landing-page-lifecycle.ts#L470) | Hạn80, strict integrity, sanitize/persist, clone ID/ref và legacy |
| E42 | [upload-policy.ts:129](../../../apps/api/src/common/uploads/upload-policy.ts#L129) | Image10MiB, background25MiB; template-pack.ts có policy ZIP riêng |
| E43 | [landing-page-phase1-ui-cases.cjs:634](../../../scripts/test-lab/landing-page-phase1-ui-cases.cjs#L634) | Adapter cũ có phép đo chọn/mởF80 một phần; không chứng minh chỉ tiêu smooth LPB2 |
| E44 | [landing-page-inspector-rail.tsx:18](../../../apps/web/src/components/landing-pages/landing-page-inspector-rail.tsx#L18) | Control rail/label/focus; kết hợp inspector CSS và shell |
| E45 | [landing-page-inspector-design-tab.tsx:1453](../../../apps/web/src/components/landing-pages/landing-page-inspector-design-tab.tsx#L1453) | Text box chrome, opacity/rotate/numeric input và Custom CSS debounce/blur theo target |
| E46 | [landing-page-block-design-style.ts:406](../../../apps/web/src/components/landing-pages/landing-page-block-design-style.ts#L406) | Custom class/CSS được gắn và scope theo Section/Element |

Các vị trí thay đổi khi source tiếp tục được sửa. Đối chiếu hash trước khi dùng line làm evidence. Source/controller còn có list/create/archive/domain/analytics; trong LPB2 chỉ kiểm phần mở/nhập/xuất/phát hành và ranh giới được Builder sử dụng, không kiểm toàn dashboard ngoài phạm vi.

## 2. Inventory tính năng và coverage thiết kế

| Suite | Tính năng đã có cần kiểm | Case | Automation LPB2 |
| --- | --- | ---: | --- |
| S01 | Vào Builder, shell và điều hướng | 12 | Chưa có adapter đầy đủ, chưa chạy |
| S02 | Section, thư viện thêm và cây cấu trúc | 12 | Chưa có adapter đầy đủ, chưa chạy |
| S03 | Row/Column/Grid12 và cột con nhiều cấp | 18 | Chưa có adapter đầy đủ, chưa chạy |
| S04 | Kéo thả và phân giải đích | 20 | Chưa có adapter đầy đủ, chưa chạy |
| S05 | Chọn, sửa chữ và resize text | 17 | Chưa có adapter đầy đủ, chưa chạy |
| S06 | Ảnh, Media, Icon và khung đồ họa | 15 | Chưa có adapter đầy đủ, chưa chạy |
| S07 | Catalog 17 loại block hiện có | 17 | Chưa có adapter đầy đủ, chưa chạy |
| S08 | Thiết kế Section/Row/Column và hiệu ứng | 17 | Chưa có adapter đầy đủ, chưa chạy |
| S09 | Responsive, khung an toàn và parity | 14 | Chưa có adapter đầy đủ, chưa chạy |
| S10 | Nhóm, clipboard, lớp, ẩn và khóa | 19 | Chưa có adapter đầy đủ, chưa chạy |
| S11 | Undo/Redo và transaction | 12 | Chưa có adapter đầy đủ, chưa chạy |
| S12 | Autosave, concurrency và phục hồi nháp | 18 | Chưa có adapter đầy đủ, chưa chạy |
| S13 | Khối đã lưu, template, HTML và import/export | 18 | Chưa có adapter đầy đủ, chưa chạy |
| S14 | Xuất bản, version, preview và cache | 18 | Chưa có adapter đầy đủ, chưa chạy |
| S15 | Form, CRM, tracking và chatbot tại ranh giới Builder | 16 | Chưa có adapter đầy đủ, chưa chạy |
| S16 | AI, nội dung mẫu và Page Doctor hiện có | 12 | Chưa có adapter đầy đủ, chưa chạy |
| S17 | Validation, quyền và giới hạn dữ liệu | 14 | Chưa có adapter đầy đủ, chưa chạy |
| S18 | Độ mượt, hiệu năng và session ổn định | 14 | Chưa có adapter đầy đủ, chưa chạy |
| S19 | UX, khả năng truy cập và người ít quen công nghệ | 14 | Chưa có adapter đầy đủ, chưa chạy |
| S20 | Xung đột chéo tính năng và race | 18 | Chưa có adapter đầy đủ, chưa chạy |

17 block type hiện hành được liệt kê trong TEST-DATA và có17 case type riêng ở S07. Text/Image/Button/Icon là entry/composition của type hiện hữu, không tự thêm type mới. Row/Column có nested parentColId, span/padding/align/order/hidden, nền/radius cơ bản. Sao chép thiết kế Section/Element đã có; Row/Column copy style, Tabs/Slider/Lottie tổng quát hoặc cloud block mới không được coi là feature bắt buộc trong bộ này.

## 3. Rủi ro cần tái hiện — chưa phải bug đã xác nhận

| Ưu tiên | Rủi ro và căn cứ | Case chính |
| --- | --- | --- |
| P0 | E27 lấy một block khi lưu library; cần chứng minh nút lưu Section không báo thành công với mẫu thiếu child. Không suy runtime bug chỉ từ đoạn này. | S13-TC001/002; S20-TC018 |
| P0 | E20 helper targetIsLocked nhìn block/Section/element; cần kiểm các guard cuối của group/move/align/delete có bao gồm Row/Column tổ tiên. | S10-TC005; S20-TC007 |
| P0 | Drop resolver có nhiều fallback và ba họ MIME; rủi ro nhầm free/flow/native hoặc root/cột con khi edge/lock/empty. | S04; S20-TC001..006 |
| P0 | Picker, upload và AI giữ target/snapshot bất đồng bộ; xóa/chọn/khóa sau request có thể tạo callback stale nếu một đường guard thiếu. | S02-TC009; S06-TC009; S16; S20-TC006/008/011 |
| P0 | Autosave queue, uncertain write, request receipt, local recovery và nhiều tab phải được kiểm qua HTTP/DB thật, không chỉ fixture. | S12; S20-TC010/013 |
| P0 | Publish/restore cần revision nhất quán và phân tách draft/public; Xem live mở luồng publish hiện có nên người mới phải hiểu khác preview. | S14; S19-TC014 |
| P0 | Form DOM public cũ có thể submit sau khi published Form/schema/CRM đổi. Contract version của submit cần chốtD05, không tự lấy route hiện tại làm expected. | S20-TC014 |
| P1 | Native renderer có portal/observer, free drag có scale/capture/reserve. DOM ownership và frame latency cần trace thật. | S09; S18; S20-TC002/003/004/017 |
| P1 | Breakpoint layout767/1023 khác shell1280; device switch, browser resize và canvas zoom không thay thế nhau. | S01-TC007; S04-TC012; S09 |
| P1 | HTML import có MAX_SECTIONS40/CSS20000; Row native41 không được áp nhầm limit. Export pack không đồng nghĩa export HTML độc lập mọi native page. | S03-TC013; S13-TC013/015..018 |
| P1 | Nhiều dòng native tree dùng click/div và control nhỏ; khả năng thao tác/focus/nhãn cho người ít quen công nghệ cần quan sát thật. | S19; S01-TC008/011 |
| P1 | Code hiện tại Column ID tối đa60; tránh dùng limit64 từ trao đổi/snapshot cũ. | S17-TC004 |
| OPEN | rowLayoutDisabled: cấm cấu trúc đã rõ, phạm vi gap/style còn D01 từ audit cũ. | S20-TC016 |

Không có issue nào ở bảng này được gán FAILED/PASS runtime trong tài liệu mới. Các bug/run lịch sử có evidence riêng vẫn giữ nguyên trạng thái và không được đổi thành kết quả LPB2.

## 4. Adapter có thể tái sử dụng

CASE-INDEX ghi adapterCandidates theo suite; đây là ứng viên partial, chưa mapping đầy đủ assertion và chưa gắn ID LPB2. Các adapter cũ có thể pin image/manifest/deployDir lịch sử, vì vậy phải review trước khi thực thi trên bản mới. Không chạy lại adapter deployed đang pin release cũ rồi đổi expected theo image đang chạy.

- Contract: landing-page-phase1-contract, phase1-p0, phase1-p1, nested-columns.
- UI: phase1-ui, builder-ux, add-section-ux, nested-columns-ui, equal-columns, text-resize, text-align-release.
- Production/parity: nested-columns server có safe-frame, column-images, section-width, preview-fixed-header; port và release binding xem README hiện hành.
- HTTP/DB: landing-page-api worker tạo Postgres/Redis/network riêng; phải kiểm lại fixture/provider/cleanup và coverage trước khi nhận case LPB2.
- UX người mới, metrics pointer/frame/heap, soak và phần lớn conflict matrix chưa có adapter đầy đủ.

## 5. Thay đổi của lượt tài liệu

Chỉ tạo tài liệu trong thư mục này. Không sửa code ứng dụng/shared/API/test harness, không chạy adapter, không build/deploy/push. Kết quả bảo vệ source trước/sau được ghi ở DOCUMENT-REVIEW.json; nếu có thay đổi nguồn ngoài lượt tài liệu sẽ phải ghi nhận thay vì tuyên bố baseline không đổi.

## 6. Biến động source trong thời gian lập tài liệu

Đối chiếu snapshot đầu phát hiện5 file thay đổi ngoài các thao tác ghi tài liệu của lượt này: Builder, Add Components panel, Canvas UX, shared landing-page-canvas.ts và scripts/test-lab/README.md. Không ghi đè hoặc rollback các file đó. Đã đọc lại đường chèn Section/lưu library, projection image/style và README cập nhật; refresh46 vị trí source theo bản cuối. SOURCE-SNAPSHOT-AFTER.json và DOCUMENT-REVIEW.json ghi hash/cỡ file và biến động, không tuyên bố toàn workspace trước/sau bất biến. Snapshot đầu vẫn được giữ nguyên.
