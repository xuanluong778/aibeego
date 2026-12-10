# [FLOW-002] Migration Database Schema & Seed Dữ liệu Hệ thống Gốc

> **Tầng nghiệp vụ**: TẦNG 0: HẠ TẦNG & KHỞI TẠO NỀN TẢNG (INFRASTRUCTURE & SYSTEM SEED)  
> **Mã định danh**: FLOW-002; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-001 (PostgreSQL đang hoạt động).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Prisma CLI / Database Seed Script

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

- **Schema**: [schema.prisma](../../packages/database/prisma/schema.prisma); không dùng số lượng model cố định làm điều kiện triển khai.
- **Seed**: [seed.ts](../../packages/database/prisma/seed.ts) và các helper được import; đối chiếu vai trò chuẩn tại [roles.ts](../../apps/api/src/common/constants/roles.ts).
- **Dữ liệu gốc**: quyền/vai trò, gói cước, credit pricing, trial và platform domain theo seed hiện hành.
- **Work mới**: membership/ACL/session challenge và các migration responsibility, durable jobs, lifecycle, templates, automation, AI, plans, assignment, business events, reports, operations trong thư mục migrations.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Chạy `prisma migrate deploy` áp dụng toàn bộ migrations (bao gồm các migration mới như `work_checklist_item_assignee_dates`) vào PostgreSQL.
2. Seed danh mục quyền chuẩn (`Permission`) phân nhóm theo module (`leads`, `sales`, `hrm`, `finance`, `landing_pages`, `ads`, `admin`...).
3. Seed các vai trò gốc (`Role`: `OWNER`, `MANAGER`, `MARKETING`, `SALE`, `TECHNICIAN`, `HR` và nhánh quản trị `SUPER_ADMIN`; alias legacy được chuẩn hóa theo code) và ánh xạ `RolePermission`.
4. Seed gói cước (`SubscriptionPlan`), cấu hình dùng thử (`TrialSetting`), bảng giá tiêu hao AI (`CreditFeaturePricing`), và cấu hình domain/subdomain nền tảng.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Prisma schema & migration files trong `packages/database/prisma/`.
* **Đầu ra (Output)**: CSDL đầy đủ bảng, quan hệ khóa ngoại, chỉ mục và dữ liệu hạt giống sẵn sàng phục vụ.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Seed chạy idempotent (`upsert`), không ghi đè dữ liệu vận hành đang có.

Trước khi áp dụng lên môi trường chạy phải kiểm tra migration đã tồn tại/chưa áp dụng và tương thích dữ liệu. Lần cập nhật Flow này không chạy migration, seed hoặc thay đổi database.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-003, FLOW-004

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Điểm vào**: API, hạ tầng hoặc kiểm soát dùng chung; không có trang độc lập được ánh xạ.

Không có API độc lập được ánh xạ; xem các file nền tảng được dẫn ở mục 3.

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-002](../Test-Design/flows/TD-002-migration-database-schema-seed-du-lieu-he-thong-goc.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-001](./FLOW-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md) | [Mục lục Flow](./README.md) | [FLOW-003 →](./FLOW-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md)
