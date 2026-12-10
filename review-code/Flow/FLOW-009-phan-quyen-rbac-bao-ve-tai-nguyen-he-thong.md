# [FLOW-009] Phân quyền RBAC & Bảo vệ Tài nguyên Hệ thống

> **Tầng nghiệp vụ**: TẦNG 2: TỔ CHỨC, CHI NHÁNH, RBAC & GÓI CƯỚC / CREDIT  
> **Mã định danh**: FLOW-009; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-007 (Đã có Tổ chức và bảng `Permission` từ FLOW-002).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Quản trị viên tổ chức / Hệ thống Guards

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **Backend Security**: `PermissionsGuard`, `@RequirePermissions()`, `hrm-role.rbac.ts`, `finance.rbac.ts`, `AuthenticatedUploadsMiddleware`, `plan-storage.ts`.
* **Models**: `Role`, `Permission`, `RolePermission`, `User`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Request có xác thực đi qua guard/middleware phù hợp với từng controller; các endpoint public/OAuth/webhook dùng cơ chế riêng. Không phải mọi API đều gắn `@RequirePermissions`.
2. Đối chiếu vai trò chuẩn OWNER/MANAGER/MARKETING/SALE/TECHNICIAN/HR và SUPER_ADMIN, quyền module cùng tenant ownership. Finance/HRM/Sales có kiểm tra và che trường nhạy cảm riêng trong service/interceptor.
3. Work Management còn có ngữ cảnh `x-work-workspace`, membership và ACL theo task/dự án. Vai trò toàn tổ chức hoặc EDIT không tự có mọi quyền quản lý nội dung; xem FLOW-064/065.
4. File tải lên dùng middleware và chính sách lưu trữ theo gói. Download file task phải đi qua kiểm tra quyền task, không suy quyền từ việc biết file ID.
5. Tách accountScope FULL/WORK_ONLY và entitlement theo gói khỏi RBAC; API được bỏ kiểm tra subscription không đồng nghĩa bỏ xác thực hay ACL.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: JWT user payload + vai trò + ma trận `RolePermission`.
* **Đầu ra (Output)**: Cho phép (`200`) hoặc từ chối truy cập (`403 Forbidden`) chuẩn xác ở cấp endpoint & bản ghi.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Chống leo thang đặc quyền (privilege escalation) và chống truy cập chéo tenant (`organizationId` mismatch).

Sau bản sửa bảo mật 5–9 ngày 10/12/2026, rate limiter dùng Redis Lua có TTL, quota dùng chung và trần số bucket/lượt. Redis lỗi trả 503, không hạ sang local; chế độ local ngoài production cũng có cleanup/trần bộ nhớ. Các caller chờ quyết định quota trước bước ghi/gửi tiếp. Xem [báo cáo và flow kiểm thử 5–9](../SECURITY-FIXES-5-9-2026-12-10.md).

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-029 (Phân bổ Lead), FLOW-054 (Tạo tài khoản nhân viên)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Điểm vào**: API, hạ tầng hoặc kiểm soát dùng chung; không có trang độc lập được ánh xạ.

Không có API độc lập được ánh xạ; xem các file nền tảng được dẫn ở mục 3.

**Xử lý nền / điểm vào dùng chung**:

- [apps/api/src/main.ts](../../apps/api/src/main.ts)
- [apps/api/src/events/events.gateway.ts](../../apps/api/src/events/events.gateway.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-009](../Test-Design/flows/TD-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-008](./FLOW-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md) | [Mục lục Flow](./README.md) | [FLOW-010 →](./FLOW-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md)
