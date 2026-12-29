# SAFE05 — kết quả kiểm public slug và tenant scope

Lượt cuối `822bd4446376`, suite `spa-review-safe05`: environment PASS,
**SP1-SAFE05 PASS**, cleanup **PASS**. Coverage là1case SP1 với2bước chính;
assertion setup SQL không phải case SP1 thứ hai.

## Thực tế đã kiểm

1. Tạo2page của tổ chức A/C trong PG sandbox, slug/subdomain ban đầu khác nhau;
   PATCH page.slug về `qa-spa-duplicate`, publish qua source API. SQL xác nhận
   đúng2page PUBLISHED,2organization và2subdomain khác nhau.
2. Public thiếu scope trả404, không có spec và chưa tạo lead.
3. Public có scopeA trả đúng pageA và Form receipt củaA. Gửi Khách QA01,
   0900000001, qa01@example.test cùng UTMqa_spa/test/SP1_<runId>: HTTP201,
   đúng1leadA,0leadC; page/Form references và attribution boundary đúng;
   events chỉA, pageC giữ nguyên.

API/controller/service/guard/public Form contract và SQL/Redis là source thật.
JWT identity, LeadsService và automation/provider là fixtures; đây không phải
nghiệm thu full CRM assignment hoặc JWT/reviewer login/live Meta.

## Lịch sử lỗi và cách xử lý

Lượt `15b201d374a8` FAILED ở expected404, actual200; cleanup PASS. Adapter
đã tạo2page cùng slug ngay từ bướccreate; source uniqueSlug tránh trùng
subdomain toàn cục nên page thứ2 bị đổi slug, chưa có fixture đúng điều kiện.

Đã sửa riêng setup adapter qua các API hiện có, thêm đối chiếu SQL trước bước
chính, giữ expected404/scopeA và inputcase. Không đổi source ứng dụng hoặc
overrideDB để lách validation. Lịch sử FAILED được giữ nguyên.

## Cleanup và giới hạn

Đóng Nest/PG/Redis, reset dữ liệu fixture và sentinel, dọn container/network/
volume sở hữurun; baseline website trước/sau không đổi theo cleanup report.
Không ghi hoặc restore DB website, không login reviewer hoặc gọi Meta thật.

G0.2 hiện có SAFE01/02/05 PASS và cleanup PASS theo từng run. **G0 vẫn đang
IN_PROGRESS**, chưa BASELINE_READY. Mục tiếp theo là G0.3 legacy baseline;
11case review sandbox chưa chạy đủ. SAFE03/04/06 vàFR06 vẫn chờ giai đoạn sau
rollout, không nhận PASS từ SAFE05.

Test Lab: http://127.0.0.1:4386.

- `tmp/test-lab-spa-review-g0/15b201d374a8.json` — FAILED lịch sử.
- `tmp/test-lab-spa-review-g0/822bd4446376.json` — PASS cuối.
- `tmp/test-lab/822bd4446376/phase2-api.log`, `phase2-baseline.json`,
  `phase2-website-after.json`; case/runtime teardown và cleanup trong eventlog.
