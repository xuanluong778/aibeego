# Thanh điều hướng module fixed sát dưới header (toàn web app)

## Yêu cầu & Contract
- Áp dụng cho `ModuleContextSubNav` / `FixedModuleSubNav` dùng chung toàn web app (`body > ... > main > div.mb-4.min-w-0 > div > nav`).
- `position: fixed`, nằm **sát ngay dưới header** (`Math.abs(nav.top - header.bottom) < 1`), **không có khoảng trống** phía trên, hai bên trái/phải hay xuyên nền khi cuộn.
- Phủ toàn chiều rộng cột `main` (`Math.abs(nav.left - main.left) < 1`, `Math.abs(nav.width - main.width) < 1`), padding ngang trong `<nav>` khớp `main` để các nút thẳng hàng với nội dung trang, nền đặc `#0A3D30`, `border-b border-white/10`.
- Spacer giữ chỗ bù đúng phần chiều cao vượt `main.paddingTop` (`max(0, dockHeight - mainPaddingTop)`) kèm `mb-4`, giữ nội dung đầu trang không bị che ở `scrollY = 0`.
- Xuất biến `--app-fixed-top-offset` khi mounted (gỡ khi unmount) để các thanh sticky/fixed phụ thuộc (`/content-seo`, `/landing-pages/pages`, `/business-goals`) bám dưới thanh nav, không bị che.
- Bảo toàn Content Studio (`/content` inline 2 hàng cố định sát header), các hub/exclusions (`/crm`, `/overview`, `/messages`, `/landing-pages/builder/*`, `data-lp-preview-mode="1"`), `workspaceId`, `WORK_ONLY`, modal và dropdown header.

## Danh sách Test Case (Expected xác định trước khi chạy)

| Suite | ID | Input / Bước kiểm | Expected trước chạy |
|---|---|---|---|
| `module-subnav-flush-source` | `FLUSH01` | Desktop `1440x900`, `/work-management`; kiểm lúc `scrollY=0` và `scrollY=900`, bấm chuyển qua `Nhân sự` / `Danh sách nhân viên` / `Ca làm việc` / `Bảng công` / `Phép & OT` / `Công việc & Dự án` | `position='fixed'`, `nav.top == header.bottom` (`<1px`), `nav.left == main.left`, `nav.width == main.width`, nền đặc `rgb(10, 61, 48)`, nội dung đầu không bị che (`top >= nav.bottom + 12`), cuộn `900px` không trôi, 6 route con + hub đều điều hướng đúng và cập nhật `aria-current="page"` |
| `module-subnav-flush-source` | `FLUSH02` | Desktop `1440x900` co/giãn sidebar `240 -> 64 -> 240`; Mobile `375x812` & `320x720`, cuộn `800px`, mở dropdown, chọn route, `Escape` | Mép trái & rộng bám `main` sau co/giãn sidebar; trên mobile trigger/menu hoạt động, `Escape` đóng menu, `scrollWidth <= innerWidth + 1` |
| `module-subnav-flush-source` | `FLUSH03` | 10 route đại diện 9 nhóm module + `hubBackOnly` (`/settings?tab=account`), `/content?tab=create`, và 5 route ẩn (`/crm`, `/landing-pages`, `/messages`, `/landing-pages/builder/qa`, `/overview`) | Cả 10 route con (kể cả `hubBackOnly`) đều fixed sát dưới header & full width `main`, `--app-fixed-top-offset` có giá trị; Content Studio fixed 2 hàng sát header; 5 route ẩn không render nav và gỡ `--app-fixed-top-offset` |
| `module-subnav-flush-source` | `FLUSH04` | `/sales/products` ở `768x900`, `fontSize=20px`, `header=80px`; bấm nút header & mở `<dialog>` | `nav.top == 80` (`<1px`), nội dung đầu không bị che (`top >= nav.bottom + 12`), header bấm được, modal nằm trên nav |
| `module-subnav-flush-quality` | `FLUSH-QA` | 4 file sửa trong Docker `--network none` | ESLint `0`, Prettier `0`, TypeScript `tsc --noEmit` `0` |
| `module-subnav-flush-local-build` | `FLUSH-BLD` | Build `@marketingspa/web` từ source hiện tại, deploy scoped chỉ `web` trên `localhost:8080`, giữ nguyên DB/API/Worker/Nginx config | Health `/login`, `/api/v1/health`, `/api/v1/ready` = `200`, DB counts & các container khác giữ nguyên, có rollback image + YAML |
| `module-subnav-flush-local-ui` | `FLUSH-LOC-01..03` | Browser thật trên `http://127.0.0.1:8080` (API GET/auth fixture đọc, chặn mọi ghi/external): `/work-management`, `/hrm/*`, 9 nhóm module, `/content-seo`, `/landing-pages/pages`, `/business-goals`, `/content`, `/settings?tab=account`, `/crm`, `/overview`, `/messages` ở `1440x900` và `375x812` | Mọi route module cố định sát dưới header (`<1px`), full width `main`, không che heading đầu, không chồng sticky bar `/content-seo` & `/landing-pages/pages`, `0` pageerror, DB counts giữ nguyên |

## Setup / Teardown & Giới hạn
- Môi trường kiểm source/UI dùng fixture DOM/auth/API cô lập, không ghi dữ liệu vào PostgreSQL/Redis website.
- Bản build local chỉ recreate container `marketingspa-web`; mọi container khác và DB counts được chụp baseline trước và đối chiếu sau khi chạy, kể cả khi có lỗi.
- Chưa đụng tới DEV (`aibeego.com`) hay Production (`marketingautoaz.com`).
