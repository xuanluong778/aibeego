# Kết quả sửa AI_EVIDENCE_INVALID — 26/12/2026

**Đã sửa source, build production và cập nhật API local8080. 7 case mới + 4 case hồi quy + 4 case local PASS; cleanup cả ba suite PASS.** Tổng 23 assertion thực chạy trong các run được nghiệm thu; không cộng capture hoặc các run lặp thành case chức năng mới.

## 1. Theo đúng thứ tự đã chốt

1. Capture trước sửa: a8ace1e91a5b, chụp bằng chứng thật nhưng chỉ tính là diagnostic. Xem [Chẩn đoán](./EVIDENCE-DIAGNOSIS.md).
2. [Test Design/Test Case](./EVIDENCE-TEST-DESIGN.md) chốt trước sửa; có run source cũ 83dc11262022 FAILED, cleanup PASS.
3. Dùng catalog fact ID do server cấp, không strip label hoặc tắt kiểm chứng; giữ legacy quote đúng và chặn ID sai/khác role, số/claims bịa, đảo phủ định. Thêm repair một lần/lô theo budget thực, diagnostic sau repair theo lỗi mới nhất.
4. Source/service và hồi quy PASS + cleanup PASS, sau đó build/deploy API; web giữ image P0.
5. LOCAL-02 AI thật PASS rồi mới Apply/save/reload/Undo/Redo/mobile; tất cả PASS trên bản API cuối.

## 2. Kết quả nghiệm thu

| Suite | Run ID | Case | Assertion PASS | Chức năng | Cleanup |
|---|---|---:|---:|---|---|
| lp-ai-evidence-logic | 911018300f55 | 7 | 9 | PASS | PASS |
| lp-ai-evidence-regression | e0425d82dd3f | 4 | 4 | PASS | PASS |
| lp-ai-p0-local | a4b202f66414 | 4 | 10 | PASS | PASS |

Test Lab source: http://127.0.0.1:4398. Test Lab local: http://127.0.0.1:4396.

LOCAL-01 kiểm health/readiness/image/config; LOCAL-02 gọi provider thật; LOCAL-03 dùng Builder production8080 với copy để kiểm Cancel/Apply/autosave/reload và Undo/Redo thật của Builder; LOCAL-04 kiểm 390/320 và các routes bảo vệ. Đã xem ảnh sau reload để đối chiếu H1 hiển thị mới theo Spa.

## 3. AI thật và phần còn phải rà soát

- Trước sửa: run b6f5c24c4c6b có 84 AI_EVIDENCE_INVALID, 0 slot ai, fallback toàn bộ.
- Sau sửa trên bản cuối: 7/7 provider calls thành công, **83 slot nguồn ai**, **0 AI_EVIDENCE_INVALID**.
- Còn **1 AI_UNSUPPORTED_ASSERTION** ở description của Features role curriculum: text nhắc 3D nhưng phạm vi dữ kiện của role này chỉ có description chưa chứa 3D. Slot vẫn missing/cần rà soát, không bị đổi thành ai để làm xanh. Model trả cả brand/product IDs ngoài allowed list ở lần đầu; repair đã dùng đúng ID nhưng text chưa đạt guard nên diagnostic hiện đúng lỗi nội dung.
- Không tuyên bố mọi nội dung đều được xác nhận hoặc trang đã sẵn sàng chạy quảng cáo. Thiếu dữ kiện/slot khóa vẫn cần duyệt, bổ sung hoặc ẩn theo UI.

## 4. Bản local và bảo vệ dữ liệu

API image: aibeego-api:lp-ai-evidence-20261226-v2-local, ID sha256:9f2cdeed18a9cf38aec9a0ed64a5d11fff85b847d275f3b884bef7d20c972bf9. Web giữ build P0 lpb-247585f5-6c60-42ce-9926-2d296b114620. Shared/database TypeScript và Nest production build hoàn tất, không bỏ type check. Xem build log tmp/lp-ai-evidence-release/build-final.log.

Có thể dùng lại release bằng Compose base + local-db + deploy/local-lp-ai-p0.yml + deploy/local-lp-ai-evidence.yml. Chỉ recreate API khi áp bản API; không tự recreate các service khác. Rollback API đã giữ tag aibeego-api:before-lp-ai-evidence-20261226 và compose.rollback.json trong thư mục release.

- Chỉ 3 file sản phẩm thay so baseline đầu sửa evidence; Auth/Sidebar/Meta/OAuth/callback/Pages/policies và config marketingautoaz.com không đổi.
- API env digest giữ nguyên; web/worker/nginx/DB/Redis và các container ngoài API giữ nguyên. Không migration/restore DB.
- Hash draft/published trang Sương Spa gốc không đổi. Copy nằm trong bộ nhớ/API fixture browser và đã dọn, không INSERT/PATCH trang test vào DB website.
- Provider thật qua compiled LandingPageAiService/OpenAiService; auth/autosave/credit ledger là fixture cô lập. Không tính đây là auth/billing/CRM/Meta E2E thật, không login reviewer thật hoặc gửi Form khách hàng.
- Browser/context được đóng trong finally; source/runtime trong run không đổi. Image API đã triển khai và Test Lab được giữ có chủ đích, không coi là tài nguyên test chưa cleanup.

[Đối chiếu cuối](./EVIDENCE-VERIFICATION.json). Artifacts trong tmp/test-lab/<runId>/, gồm response/evidence đã lọc, baseline, ảnh, stdout và cleanup.json. [Ảnh sau tải lại](../../../tmp/test-lab/a4b202f66414/local-copy-after-reload.png), [mobile320](../../../tmp/test-lab/a4b202f66414/local-mobile320.png).

## 5. Lịch sử lỗi giữ nguyên

- b6f5c24c4c6b: AI thật fallback toàn bộ; LOCAL-03/04 NOT_RUN; cleanup PASS.
- 83dc11262022: case catalog trên source cũ FAILED; cleanup PASS. Không nhận các case chưa tới lượt là đã chạy.
- daa2e607e96e: LOCAL-02 đã có 84 slot ai/0 evidence lỗi; LOCAL-03 FAILED do adapter copy thiếu templateId nên nút AI bị ẩn. Bổ sung đúng metadata kế thừa template gốc, không sửa sản phẩm/expected để ép hiện nút; cleanup PASS.
- c3e4c5e6a262: 4 local case PASS trước chốt diagnostic. Bản cuối a4b202f66414 mới là run được nhận cho image hiện tại.

Chưa push GitHub, chưa triển khai VPS/production hoặc nâng cấp Outline toàn trang trong đợt này.
