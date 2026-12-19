# Phương án cập nhật marketingautoaz.com từ GitHub

**Ngày kiểm tra: 10/12/2026, giờ Việt Nam. Phạm vi: chỉ đọc và tư vấn. Chưa pull/fetch trên VPS, chưa tải code mới lên VPS, chưa thay cấu hình, chưa build/restart/reload, chưa chạy migration hoặc ghi dữ liệu nghiệp vụ.**

## 1. Kết luận

**Có thể chuẩn bị cập nhật, nhưng chưa nên pull trực tiếp vào thư mục website.** marketingautoaz.com chạy trên VPS và mô hình vận hành khác với aibeego.com. Bản đang phục vụ người dùng nằm trong một thư mục release **không có `.git`**; thư mục có Git cũ lại trỏ tới repository khác.

Khuyến nghị: lấy mã nguồn GitHub theo commit cố định vào **release mới riêng**, đối chiếu và giữ các tùy biến MarketingAutoAZ, giữ database/uploads/cấu hình hiện có, kiểm thử với DB/Redis riêng, sau đó mới chuyển Nginx/PM2 trong một đợt triển khai được duyệt. Giữ release hiện tại để khôi phục.

Nguồn đối chiếu là repository [xuanluong778/aibeego](https://github.com/xuanluong778/aibeego), nhánh `main`, commit [844028f07dea1e952d053b4305f07e00156374cc](https://github.com/xuanluong778/aibeego/commit/844028f07dea1e952d053b4305f07e00156374cc), vừa chứa các sửa bảo mật 1–9 và tài liệu kiểm thử. Đây là giả định nguồn cập nhật theo mạch yêu cầu hiện tại; repository cũ trên VPS là `marketingspa`, không phải repository này.

**GitHub cung cấp mã nguồn, không cung cấp database khách hàng, tài liệu HR, ảnh/video upload, token tích hợp hoặc `.env` production.** Cập nhật code cần giữ dữ liệu MarketingAutoAZ hiện có; không restore database của aibeego.com sang đây.

## 2. Hiện trạng đã kiểm tra

| Hạng mục | MarketingAutoAZ thực tế |
| --- | --- |
| Website | https://marketingautoaz.com và `www.marketingautoaz.com` |
| DNS/VPS | `160.22.122.33`; khác aibeego.com tại `116.118.45.72` |
| Release đang chạy | `/var/www/marketingaut_usr/data/releases/aibeego-merge-20261208` |
| Git của release đang chạy | Không có `.git`; chưa thể gán một Git commit chính xác chỉ từ tên thư mục |
| Web | PM2, Next.js `15.5.21`, loopback `127.0.0.1:3002` |
| API | Hai process PM2 dạng fork, loopback `4000` và `4001` |
| Worker | Hai nhóm PM2 `worker` và `worker-heavy` |
| Node | `22.22.3` |
| Nginx | API cân bằng qua hai cổng; Socket.IO có upstream riêng dùng hash để duy trì cùng điểm phục vụ |
| Database | PostgreSQL `16.14`, DB `marketingspa`; API đi qua PgBouncer `127.0.0.1:6432` |
| PostgreSQL nền | Container `marketingspa-postgres-dev`, cổng host `5434`; tên có `dev` nhưng DB này đang được website thật sử dụng |
| Redis | `127.0.0.1:6379` |
| Dung lượng DB quan sát | Khoảng 59,7 MiB; không tải dữ liệu nghiệp vụ về máy cục bộ |
| Tài nguyên VPS khi kiểm tra | Khoảng 91 GiB đĩa trống, khoảng 20 GiB RAM khả dụng |

Trên cùng VPS còn có stack Docker `aibeego9999` phục vụ cổng `9999` và các ứng dụng khác. **Stack cổng 9999 không phải tiến trình đang phục vụ marketingautoaz.com.** Kế hoạch này không cập nhật những stack đó.

Thư mục `/var/www/marketingaut_usr/data/www/marketingautoaz.com` có Git nhưng đang ở:

- Remote: `git@github.com:xuanluong778/marketingspa.git`.
- Nhánh: `backup/marketingautoaz-prod-20260916-1259`.
- HEAD: `6bd8768c67f99275e19ad1bf2093e646118cacf0`.
- Một file tracked đang sửa: `apps/api/src/auto-post/auto-post-facebook.service.ts`.
- Sáu file chưa track, gồm hồ sơ/hướng dẫn Meta/Facebook và script cấu hình deploy key.

Không dùng checkout cũ này làm bằng chứng rằng runtime đang ở commit `6bd8768`; PM2 thực tế trỏ sang release khác.

## 3. Các rủi ro cần xử lý trước, theo thứ tự ưu tiên

### 1. Rất cao — lịch sử migration lệch với cấu trúc database

- GitHub có **112 file migration**; release hiện tại có **117**.
- DB có **66 tên migration đã hoàn tất và chưa rollback**.
- **52 migration trong GitHub chưa có bản ghi hoàn tất tương ứng** trong DB; có **6 migration đã áp dụng trên DB không có file tương ứng trong GitHub**.
- Không thấy bản ghi migration đang dở chưa rollback tại thời điểm kiểm tra.

**52 migration chưa được ghi nhận không có nghĩa DB thiếu 52 phần cấu trúc.** Đối chiếu tên bảng/cột hiện tại với 257 model GitHub không phát hiện bảng thiếu; phát hiện **ít nhất một cột thiếu**: `business_goal_scenarios.planner`, kiểu JSONB, cho `BusinessGoalScenario.planner`.

Migration `20261208090000_business_goal_planner` trên GitHub bổ sung cột nullable bằng `ADD COLUMN IF NOT EXISTS`. Đây là thay đổi cụ thể cần xem xét, **chưa phải kết luận rằng chỉ chạy migration này là đủ cho toàn bộ bản cập nhật**.

**Cần làm:** đối chiếu SQL, catalog và lịch sử migration trên bản sao DB; phân biệt thay đổi đã có, thay đổi thiếu và dữ liệu cấu hình do migration chỉnh sửa. Lập baseline/migration tương thích có bằng chứng trước khi chạy production. Migration và backup kết nối PostgreSQL trực tiếp, không qua PgBouncer.

Không chạy hàng loạt `prisma migrate deploy`, `db push`, reset database hoặc đánh dấu migration đã áp dụng chỉ dựa vào tên. Các migration cũ có thể gặp bảng/cột đã tồn tại hoặc tác động giá gói/credit.

### 2. Rất cao — pull sai repository hoặc sai thư mục đang chạy

Release hiện tại không có Git; checkout cũ dùng `marketingspa`, còn nguồn người dùng vừa push là `aibeego`. Pull trong checkout cũ không tự làm PM2 phục vụ code mới. Đổi remote rồi reset/ghi đè có thể làm mất chỉnh sửa Facebook chưa commit và các file riêng.

**Cần làm:** giữ nguyên các thư mục hiện có; dùng checkout/release mới theo commit cố định của `aibeego`; lưu và đối chiếu riêng các thay đổi cục bộ. Ghi manifest liên kết commit, bản tùy biến, artifact build và cấu hình chạy. Chỉ chuyển tiến trình sau nghiệm thu.

### 3. Cao — mất tính năng riêng dù dữ liệu vẫn còn

Prisma source và Prisma Client của release hiện tại cùng có **260 model**, so với **257 model** trên GitHub. Release có ba model không có trong GitHub:

- `BusinessEvent`.
- `OrganizationOnboarding`.
- `OrganizationUsageMeter`.

Còn khác biệt ở 12 model chung, gồm `Organization`, `OrganizationActivationEvent`, `SubscriptionPlan`, `TrialSetting`, `AffiliateProfile`, `AffiliateSetting`, `AdCampaign`, `LeadSource`, `FunnelStage`, `ChatbotConversation`, `VideoTranscription`, `BusinessGoalScenario`.

Ví dụ trường riêng hiện tại: `creditGrant`, `customRenewalRate`, `renewalCommissionRate`, `conversationState`, `isLostStage`, `keepVideo`. Một số field đổi tên phía Prisma nhưng có thể dùng cùng tên cột DB, cần kiểm tra cả API/JSON và phía gọi.

**Cần làm:** lập danh sách tính năng phải giữ cho onboarding, usage, credit, affiliate, chatbot, pipeline và video; đối chiếu/port các phần cần thiết sang nhánh tích hợp. Không xóa bảng/cột dư để ép DB giống GitHub; không seed lại giá gói, credit hoặc cấu hình doanh nghiệp.

Trong 1.740 file source/config/migration được đối chiếu theo nội dung đã chuẩn hóa xuống dòng: **790 khớp, 934 khác, 16 chưa có trong release hiện tại**. Phạm vi cập nhật lớn hơn riêng 9 bản sửa bảo mật. Danh mục so sánh này không bao trùm mọi asset/file của hai hệ thống.

### 4. Cao — cấu hình PM2/Nginx/worker không tương đương

GitHub dùng API PM2 dạng **cluster hai instance cùng cổng 4000**. Website hiện tại dùng **hai process fork, hai cổng 4000/4001** và Nginx trỏ tới cả hai. GitHub có mục `worker` nhưng không có cấu hình `worker-heavy` như hệ thống đang chạy. Đường dẫn Node mặc định cũng khác đường dẫn NVM hiện tại.

**Cần làm:** tạo cấu hình triển khai riêng, trước mắt giữ topology hai API fork, sticky Socket.IO, `worker`/`worker-heavy`, đường dẫn Node và pool DB hiện tại; kiểm tra các queue/phạm vi xử lý trước khi chuyển worker. Không chép nguyên `ecosystem.config.cjs` rồi restart toàn bộ PM2.

Không cho worker, scheduler hoặc API thử nghiệm kết nối queue/provider production trong giai đoạn QA. Việc khởi chạy ứng dụng có thể tạo tác vụ nền dù chưa chuyển lưu lượng người dùng.

### 5. Cao — domain, OAuth và thương hiệu bị chuyển sang Ai Bee Go

Code GitHub có tiêu đề/logo mặc định **Ai Bee Go**. Bản web đã dựng cho aibeego.com có các giá trị `NEXT_PUBLIC_*` gắn vào JavaScript lúc build. Đưa nguyên bundle đó sang marketingautoaz.com có thể khiến trình duyệt gọi API hoặc chuyển hướng sai domain.

**Cần làm:** build riêng cho `https://marketingautoaz.com`, API cùng domain và `wss://marketingautoaz.com`; dùng internal API phù hợp với PM2. Giữ callback Meta/Facebook, Google, cookie/CORS và thông tin ứng dụng hiện có. Callback Auto Post quan sát được là `https://marketingautoaz.com/api/v1/auto-post/facebook/oauth/callback`.

Chốt yêu cầu giữ thương hiệu MarketingAutoAZ hay đổi sang Ai Bee Go trước khi hoàn thiện artifact. Việc đổi thương hiệu/domain không nằm trong phạm vi kiểm tra này.

### 6. Cao — trỏ sai uploads hoặc thay khóa khiến dữ liệu không đọc được

API đang dùng:

`/var/www/marketingaut_usr/data/releases/aibeego-merge-20261208/apps/api/uploads`

Đường dẫn này thực tế trỏ tới:

`/var/www/marketingaut_usr/data/releases/landing-page-graft-20260916/apps/api/uploads`.

Release còn có thư mục `uploads/video-transcriptions`. Thư mục uploads ở checkout site cũ là một thư mục khác, không phải bản tương đương của uploads API đang chạy.

**Cần làm:** ghi lại realpath, chủ sở hữu/quyền và mọi thư mục upload được dùng; giữ/chia sẻ đúng vị trí dữ liệu với release mới. Backup uploads và cấu hình R2/media. Giữ khóa mã hóa, JWT, SMTP và token tích hợp hiện tại; không thay bằng `.env.example` hoặc cấu hình aibeego.com. File HR cũ phải tải qua API có quyền theo bản sửa bảo mật mới.

### 7. Cao — dùng nhầm script triển khai của aibeego.com

`deploy-production.sh` và tài liệu deploy sẵn có hướng tới Docker tại `/opt/marketingaz`, checkout aibeego.com và mặc định domain aibeego.com. Đây không phải mô hình PM2 đang phục vụ marketingautoaz.com. Workflow CD GitHub cũng mặc định target aibeego.com.

**Cần làm:** chuẩn bị runbook riêng cho VPS `160.22.122.33`, PM2/Nginx và database hiện có. Không chạy script hoặc workflow CD mặc định để cập nhật website này. Không dùng thao tác restart/delete toàn bộ PM2 hoặc Compose làm ảnh hưởng ứng dụng khác/cổng 9999.

### 8. Cần hoàn tất trước chuyển — backup và khả năng khôi phục

Trạng thái backup ghi nhận thành công lúc khoảng **02:05 ngày 10/12/2026, giờ Việt Nam**. `last-offsite.json` cũng báo `ok=true`. Đây là bằng chứng trạng thái đã lưu; chưa kiểm chứng restore hoặc khả năng lấy bản sao ngoài VPS trong lượt đọc này.

**Cần làm:** tạo backup mới sát thời điểm triển khai, kiểm tra checksum và restore sang DB riêng; giữ bản ngoài VPS. Lưu cấu hình Nginx/PM2, artifact hiện tại, `.env` an toàn, symlink uploads và bản tùy biến chưa commit. Không đưa dump/secret vào GitHub.

## 4. So sánh các phương án

| Phương án | Đánh giá | Khuyến nghị |
| --- | --- | --- |
| Pull trong thư mục site cũ rồi restart | Sai nguồn/nhánh, không phải release đang chạy; dễ mất tùy biến | Không chọn |
| Chép đè toàn bộ GitHub vào release hiện tại | Lệch schema/config, khó khôi phục, dễ mất tính năng riêng | Không chọn |
| Release mới từ commit cố định, tích hợp tùy biến, kiểm thử riêng rồi chuyển | Giữ nguyên bản cũ; kiểm soát schema, domain, worker và dữ liệu | **Ưu tiên nếu muốn cập nhật đầy đủ từ GitHub** |
| Chỉ port các sửa bảo mật 1–9 vào nhánh riêng từ bản đang chạy | Phạm vi thay đổi nhỏ hơn; cần chỉnh theo source/schema hiện tại | Phương án thay thế nếu ưu tiên vá bảo mật trước, chưa muốn nhận toàn bộ tính năng mới |

Với mục tiêu cập nhật toàn bộ từ GitHub, chọn phương án release mới. Không đồng thời đổi PM2 sang Docker trong đợt đầu; việc đổi hạ tầng có thể được đánh giá riêng sau khi mã nguồn đã ổn định.

## 5. Trình tự đề xuất cho đợt triển khai sau

1. **Chốt phạm vi:** dùng commit `844028f` hoặc commit tích hợp phát sinh từ nó; giữ dữ liệu MarketingAutoAZ; quyết định thương hiệu và danh sách tính năng riêng cần giữ.
2. **Chuẩn bị bản dự phòng:** backup mới DB/uploads/config/release; thử restore độc lập; ghi lại các process và upstream hiện tại. Lưu riêng thay đổi Facebook và file chưa track.
3. **Dựng checkout/release mới:** đường dẫn riêng, manifest có commit và checksum; giữ Node 22 hiện có và kiểm thử artifact mới trên phiên bản đó, dùng `pnpm@9.15.0` theo package manager; cài theo lockfile, generate Prisma Client và build shared/database/API/web/worker. Build cho Linux/PM2 hiện tại; không dùng lại `node_modules` hoặc bundle cũ.
4. **Giải quyết tương thích:** port các tùy biến được giữ, tạo cấu hình PM2 phù hợp, build đúng domain, map uploads, giữ secret. Đối chiếu migration đầy đủ; chuẩn bị thay đổi bổ sung tương thích cho cột `planner` và các chênh lệch thực sự khác nếu có.
5. **Kiểm thử cô lập:** dùng DB được restore riêng và Redis riêng, tài khoản/provider thử nghiệm, không chạy tác vụ gửi tin/thanh toán/quảng cáo thật. Chạy test bảo mật và hồi quy nghiệp vụ trên đúng artifact sẽ chuyển.
6. **Chuyển có kiểm soát:** chọn thời điểm ít tải, áp dụng phần DB đã duyệt, khởi chạy process mới theo kế hoạch cổng loopback đã kiểm tra, chuyển upstream Nginx sau khi readiness đạt. Phối hợp dừng/nhận việc giữa hai nhóm worker để không nhân lịch chạy hoặc xử lý tác vụ ngoài kế hoạch.
7. **Nghiệm thu và giữ bản cũ:** kiểm tra website thật, log lỗi, Redis/quota, DB pool, upload và worker; giữ release trước và backup. Chỉ dọn khi hết thời gian theo dõi đã thống nhất.

Từng bước trên là **đề xuất chưa thực hiện**. Chưa tạo backup mới, chưa dựng checkout/staging và chưa chạy bất kỳ migration nào.

## 6. Điều kiện nghiệm thu trước khi chuyển

| Nhóm kiểm tra | Kết quả cần đạt |
| --- | --- |
| Nguồn/build | Commit/tùy biến được ghi rõ; shared/database/API/web/worker build và kiểm tra bắt buộc đạt |
| Database | Không thiếu bảng/cột cần dùng; giải thích được lịch sử migration; kiểm tra thêm index, FK, unique, enum/native type, dữ liệu và tương thích ngược |
| Authentication | Login, OTP, refresh, logout, reset mật khẩu; phiên cũ bị thu hồi đúng khi khóa tổ chức/ngừng nhân viên |
| Phân quyền | Chi nhánh/HRM/tài liệu đúng quyền và tổ chức; hồ sơ không trả trường bí mật |
| Hai API | Redis quota dùng chung, refresh đồng thời, Socket.IO sticky và thu hồi phiên hoạt động qua cả hai process |
| Landing Page | Trang cũ/slug/domain riêng, cache, upload, form/lead và chatbot hoạt động đúng tenant |
| File/media | HR tải qua API xác thực; file/ảnh/video cũ vẫn đúng đường dẫn; dữ liệu R2 đọc được bằng khóa hiện có |
| Tính năng riêng | Onboarding, usage, gói/trial/credit, affiliate renewal, chatbot state, pipeline và video giữ đúng yêu cầu |
| Worker/tích hợp | Hai nhóm worker nhận đúng queue; scheduler không chạy nhân đôi; kiểm tra callback/provider bằng tài khoản thử hoặc quy trình riêng |
| Domain/brand | Trình duyệt không gọi aibeego.com ngoài những liên kết được chủ động yêu cầu; callback/CORS/cookie và thương hiệu đúng quyết định |
| Backup/rollback | Restore thử đạt; có cấu hình/process/artifact cũ; có trình tự chuyển lại và tiêu chí kích hoạt |

Các kết quả QA 16/16 API và 4/4 trình duyệt của lần triển khai aibeego.com trước đó **không thay thế nghiệm thu trên MarketingAutoAZ**, vì source, DB và topology khác nhau.

## 7. Phương án khôi phục

- Giữ nguyên release `aibeego-merge-20261208` và artifact đang chạy, không build đè.
- Nếu API/web mới lỗi, chuyển Nginx về upstream cũ, khởi động đúng cấu hình PM2 cũ và kiểm tra health/ready/login.
- Phối hợp worker cũ/mới theo trạng thái queue; không bật cả hai bộ scheduler tùy tiện.
- Với thay đổi DB bổ sung tương thích như cột nullable, ưu tiên giữ dữ liệu và chạy lại ứng dụng cũ sau khi đã kiểm tra khả năng đọc cùng schema. Không tự xóa cột/tables khi rollback ứng dụng.
- Chỉ restore DB khi có hỏng dữ liệu và đã đánh giá phần ghi mới kể từ backup; restore có thể làm mất giao dịch phát sinh. Không coi restore DB là bước rollback mặc định.

## 8. Bằng chứng hiện tại và giới hạn

Kiểm tra HTTP đọc trên [website marketingautoaz.com](https://marketingautoaz.com) trong lượt này:

| Đường dẫn | Kết quả |
| --- | --- |
| `/` | 200 |
| `/login` | 200; HTML khai báo 16 script Next tĩnh |
| `/api/v1/health` | 200, `status=ok` |
| `/api/v1/ready` | 200; postgres, redis, worker đều `true` |
| `/api/v1/auth/me` không đăng nhập | 401 |
| `/privacy` | 200 |

Đã đọc cấu hình Nginx trên đĩa và đối chiếu listener/process đang chạy; đọc metadata Docker/PM2, đường dẫn môi trường/uploads và trạng thái backup. Truy vấn PostgreSQL chỉ đọc catalog/lịch sử migration trong transaction **READ ONLY**, không đọc nội dung bản ghi khách hàng.

Đối chiếu schema trong lượt này xác định khác biệt model và tên bảng/cột/type family/nullability; **chưa phải schema diff đầy đủ hoặc kiểm thử chuyển dữ liệu**. Không kiểm tra mọi index/FK/unique, không chạy migration thử, không kiểm chứng restore, không đăng nhập hoặc gửi yêu cầu ghi lên production. Không đưa secret hay dump DB vào báo cáo.

Metadata đối chiếu được giữ cục bộ trong `tmp/marketingautoaz-assessment-20261210/`, đã nằm ngoài phạm vi Git theo ignore hiện có. Báo cáo này là tài liệu phương án; không phải lệnh triển khai đã được thực thi.

## Phụ lục: migration riêng đã hoàn tất trên DB nhưng không có file trong GitHub đích

```text
20260828150000_business_events
20260828170000_onboarding_activation
20260828190000_organization_usage_meters
20260829120000_affiliate_renewal_rates
20260829150000_marketing_autopilot_guardrail_modes
20260916130000_landing_page_additive
```

Những mục này cần được giải thích trong kế hoạch baseline/tích hợp; không xóa bản ghi lịch sử migration để làm danh sách trông giống GitHub.
