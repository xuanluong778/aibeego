# [FLOW-026] Xuất bản Landing Page: Subdomain Nền tảng, Tên miền Riêng SSL & Public Cache

> **Tầng nghiệp vụ**: TẦNG 5: LANDING PAGE BUILDER, PHỄU & XUẤT BẢN  
> **Mã định danh**: FLOW-026; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-024 (Landing Page đã hoàn thiện thiết kế).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Người dùng / Nginx & Next.js Revalidation

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/landing-pages/domain`, `/landing-pages/builder/[id]`, `/p/[slug]`, `/p/preview/[token]`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `LandingPage`, `LandingPageDomainConnection`, `LandingPagePlatformDomain`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Kiểm tra tùy chọn xuất bản (`GET :id/publication-options`) gồm 3 hình thức: (1) Đường dẫn mặc định `/p/:slug`, (2) **Subdomain nền tảng** (`slug.aibeego.com` kiểm tra khả dụng qua `subdomain-availability`), (3) **Tên miền riêng** (`custom domain`).
2. Nếu dùng tên miền riêng: thêm domain (`POST :id/domain`), trỏ DNS CNAME -> xác minh (`domain/verify`). Reverse proxy hỏi `GET /landing-pages/public/domains/allow-certificate` để tự động cấp SSL.
3. Có thể tạo link xem trước riêng tư (`POST :id/preview-token`) trước khi công khai.
4. Bấm **Xuất bản** (`POST :id/publish`): tạo phiên bản live và gọi `landing-page-public-cache.service.ts` làm mới bộ nhớ đệm Next.js (`/api/landing-pages/revalidate`). Nếu lỗi đồng bộ cache có nút `retry-public-cache`.

Có lấy/tạo/thu hồi preview token, bỏ domain, unpublish và retry refresh public cache. Khi thay đổi xuất bản cần kiểm tra cả bản live, link xem trước và cache/domain, không chỉ thông báo thành công trên editor.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Lựa chọn slug / subdomain / custom domain, lệnh Publish.
* **Đầu ra (Output)**: Trang hoạt động công khai (HTTPS) trên đường dẫn/tên miền đã chọn.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Chống trùng slug/subdomain, verify quyền sở hữu DNS trước khi cấp SSL, tách cache scope theo domain.

Sau bản sửa bảo mật 5–9 ngày 10/12/2026, slug không có scope tổ chức chỉ được phân giải khi có đúng một trang PUBLISHED. Nhiều tổ chức trùng slug trả 404, không chọn trang mới publish nhất. Next kiểm tra scope bằng no-store trước khi dùng payload cache theo org/page. Xem [báo cáo và flow kiểm thử 5–9](../SECURITY-FIXES-5-9-2026-12-10.md).

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-027, FLOW-041 (Lấy URL chạy quảng cáo)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/landing-pages/domain`, `/p/[slug]`, `/p/preview/[token]`, `/api/landing-pages/revalidate (POST)`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/landing-pages/public/domains/resolve` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L38) |
| `GET /api/v1/landing-pages/public/domains/allow-certificate` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L48) |
| `GET /api/v1/landing-pages/public/preview/:token` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L82) |
| `GET /api/v1/landing-pages/public/:slug/cache-scope` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L87) |
| `GET /api/v1/landing-pages/domains` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L100) |
| `POST /api/v1/landing-pages/templates/:idOrSlug/publish` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L234) |
| `GET /api/v1/landing-pages/:id/preview-token` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L368) |
| `POST /api/v1/landing-pages/:id/preview-token` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L374) |
| `POST /api/v1/landing-pages/:id/preview-token/revoke` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L386) |
| `GET /api/v1/landing-pages/:id/publication-options` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L445) |
| `GET /api/v1/landing-pages/:id/subdomain-availability` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L451) |
| `POST /api/v1/landing-pages/:id/publish` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L461) |
| `POST /api/v1/landing-pages/:id/unpublish` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L471) |
| `POST /api/v1/landing-pages/:id/refresh-public-cache` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L477) |
| `POST /api/v1/landing-pages/actions/retry-public-cache` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L483) |
| `POST /api/v1/landing-pages/:id/domain` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L519) |
| `POST /api/v1/landing-pages/:id/domain/verify` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L529) |
| `DELETE /api/v1/landing-pages/:id/domain` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L534) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-026](../Test-Design/flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [Mục lục Flow](./README.md) | [FLOW-027 →](./FLOW-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md)
