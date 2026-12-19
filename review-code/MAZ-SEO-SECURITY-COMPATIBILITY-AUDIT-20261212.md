# Audit MAZ SEO: bảo mật, tương thích và nhãn Plugin OK

Ngày rà soát: **12/12/2026**. Phạm vi: ZIP thực tế đang được API local cung cấp, source plugin tương ứng, backend SEO/WordPress và UI AiBeeGo. Không sửa code plugin/backend/web hoặc deploy trong lượt này.

**Kết luận:** chưa nên coi gói này đã được xác nhận an toàn và tương thích đầy đủ. Có lỗi contract chặn một nhánh đăng bài, phần AI chưa đủ backend, và các ranh giới quyền/URL/entitlement cần khắc phục. “Plugin OK” hiện không phải bằng chứng MAZ SEO đang được cài và hoạt động.

## 1. Gói đã kiểm tra và bằng chứng thực tế

| Hạng mục | Quan sát |
| --- | --- |
| Gói nguồn | `apps/api/assets/maz-seo.zip` |
| Gói người dùng yêu cầu | `maz-seo.zip` ở root: cùng SHA-256/kích thước/nội dung với gói nguồn |
| Bản được API local tải xuống | Cùng byte với gói nguồn |
| SHA-256 | `4c9e59d82c113e591f92d810e16f62765235388dbe2fd91138a5ef6e8684a6f4` |
| Kích thước | 190.322 byte |
| Nội dung | 102 file, gồm 96 PHP; root `maz-seo/` |
| Phiên bản trong plugin/readme | 1.5.0 |
| Đối chiếu source | 102 file trong ZIP khớp các file tương ứng dưới `packages/wp-plugin/maz-seo` |
| Header tương thích tự khai | WordPress tối thiểu 6.0, PHP tối thiểu 8.0; readme Tested up to 6.7 |

Đã đọc sâu các lớp REST bridge/HMAC, editor AJAX, ContentOps/restore, media/link checker, updater/entitlement, secret storage, pairing, adapter SEO và các nhánh backend/UI sử dụng chúng. Kiểm kê/lint toàn bộ file không đồng nghĩa mọi nhánh nghiệp vụ đã được kiểm thử.

Evidence local: `tmp/maz-seo-audit-20261212/package-manifest.json`, `served-package.json`, `site-status-observation.json`, bản ZIP đã tải và bản JS service đang chạy được đọc ra để đối chiếu. Không đưa secret, Application Password, HMAC key thật hoặc mã ghép nối vào báo cáo.

## 2. Tại sao chưa cài MAZ SEO nhưng báo Plugin OK?

Đã đọc metadata của đúng site `https://itsieuviet.com` trong hệ thống local, không gọi endpoint kiểm tra bảo mật trên website đó:

| Trường | Giá trị đang lưu |
| --- | --- |
| Trạng thái kết nối website | `connected` |
| `pluginInstalled` | `true` |
| `pluginVersion` | `1.4.0` |
| `seoAdapter` | `rankmath` |
| Thời điểm kiểm tra được lưu | 12/12/2026 21:30:57, Asia/Saigon |
| Ghép nối HMAC cho domain này | Không có trong cấu hình đã đọc |

Đây khớp nhãn trong ảnh: **Plugin OK v1.4.0 · rankmath**. ZIP hiện tại là **MAZ SEO 1.5.0**. Dữ liệu trên không xác nhận MAZ SEO 1.5.0 đang hoạt động; `rankmath` chỉ là adapter SEO được ghi nhận, không phải bằng chứng đã cài MAZ SEO.

Các nguyên nhân đã xác định trong code:

1. **Dùng cache không có hạn xác minh.** [Bootstrap service](../apps/api/src/seo-settings/seo-settings.service.ts#L240) lấy `siteStatuses[siteId]`, ép cờ thành boolean rồi trả thẳng. Có `checkedAt` nhưng không áp TTL hoặc chuyển sang trạng thái chưa xác minh khi cũ. [UI](../apps/web/src/components/seo-settings/wordpress-plugin-section.tsx#L232) chỉ cần cờ true là tô xanh.
2. **Gộp plugin cũ và MAZ SEO mới.** [Probe](../apps/api/src/seo-settings/seo-settings.service.ts#L1732) chấp nhận header helper/adapter legacy, hoặc đường info legacy. Không lưu identity/source đủ để UI phân biệt MAZ SEO 1.5.0 với plugin 1.4.0 trước đây.
3. **Xác minh JSON quá lỏng.** Nếu HTTP thành công, điều kiện `info && info.ok !== false` coi cả object không có dấu nhận diện là đã cài plugin; JSON lỗi được thay bằng object rỗng. Version thiếu còn được thay bằng version của backend. Đây là lỗi logic được xác nhận bằng đọc source, không phải kết quả probe website thật.
4. **Nhánh HMAC chỉ nhìn HTTP status.** [Kiểm tra site đã lưu](../apps/api/src/seo-settings/seo-settings.service.ts#L1605) dùng `statusRes.ok` làm `pluginInstalled`, không xác thực schema/identity/version của response; nhánh này không phải nguyên nhân trực tiếp của record hiện tại vì site không có paired entry.
5. **Có chỗ coi “đã ghép nối” là “Plugin OK”.** [Danh sách HMAC trong UI](../apps/web/src/components/seo-settings/wordpress-plugin-section.tsx#L316) luôn in Plugin OK từ paired entry, không cần heartbeat mới. Backend pair cũng đặt installed=true từ thông tin đăng ký, chưa phải kiểm tra sức khỏe plugin hiện thời.

`Verified` và `Plugin OK` là hai việc khác nhau. Verified hiện bám trạng thái kết nối/REST; xác thực WordPress hoặc đọc được danh mục không chứng minh MAZ SEO đang cài. Không có detectionSource lưu lại nên không thể xác định chỉ từ DB lần positive 1.4.0 cụ thể đến từ header hay response legacy nào. Chưa kiểm kê plugin thực sự đang cài trên itsieuviet.com.

```mermaid
flowchart LR
  A[Kết nối WordPress / REST] --> V[Verified]
  B[Header hoặc response legacy / probe lỏng] --> C[Cache pluginInstalled=true]
  C --> D[UI Plugin OK]
  E[Paired entry tồn tại] --> D
  F[MAZ SEO hiện tại có hoạt động?] -. chưa được xác minh đủ .-> D
```

**Hướng sửa:** tách identity/version của `maz-seo` và legacy; chỉ positive khi response đúng schema có slug/version/capability rõ ràng; không fallback version để giả như đã phát hiện. Lưu `detectionSource`, `checkedAt`, `expiresAt`, `lastError`, phiên bản protocol và bằng chứng xác minh. UI nên có: Chưa kiểm tra / MAZ SEO đang hoạt động / Plugin cũ / Không phát hiện / Không xác minh được. Lỗi auth, WAF, timeout khác với chưa cài. Cache cũ không tiếp tục tô xanh như kết quả mới.

## 3. Các vấn đề bảo mật cần khắc phục

Mức độ dưới đây là đánh giá rủi ro từ code và điều kiện sử dụng, không phải CVSS/CVE hay xác nhận đã khai thác. Không có payload, thử vượt quyền hoặc gửi yêu cầu khai thác trong đợt này.

### S01 — Cao: editor AJAX thiếu kiểm tra quyền theo từng bài/batch

Nguồn: [Editor_Features](../packages/wp-plugin/maz-seo/includes/Admin/Editor_Features.php#L179), [guard_ajax](../packages/wp-plugin/maz-seo/includes/Admin/Editor_Features.php#L206), [ContentOps ownership](../packages/wp-plugin/maz-seo/includes/ContentOps/ContentOps_Service.php#L822), [Ai_Apply_Service](../packages/wp-plugin/maz-seo/includes/AiSeo/Ai_Apply_Service.php).

Guard editor chỉ kiểm `edit_posts` và nonce. Nhánh apply nhận post ID, rollback nhận batch ID rồi đi vào ContentOps; service kiểm feature/entitlement và connection ID, chưa kiểm quyền WordPress của actor trên từng bài. Batch “cùng connection” không có nghĩa user hiện tại được sửa mọi bài trong batch. Khi feature bật, đây là nguy cơ sửa SEO/khôi phục nội dung vượt quyền của contributor/author hoặc custom role.

**Cần sửa:** quyền `edit_post` trên từng đối tượng trước preview/apply/rollback; kiểm quyền đọc job/snapshot/batch theo principal; rollback kiểm tất cả bài thuộc batch. Tách quyền connector HMAC khỏi quyền người dùng WordPress trong AJAX. Nonce chỉ chống CSRF, không thay kiểm quyền. [WordPress hướng dẫn kiểm quyền đối tượng](https://developer.wordpress.org/reference/functions/current_user_can/), [giới hạn của nonce](https://developer.wordpress.org/apis/security/nonces/).

### S02 — Cao: SEO Audit có nhánh tải link chưa bảo vệ SSRF nhất quán

Nguồn: [Broken_Link_Checker](../packages/wp-plugin/maz-seo/includes/SeoAudit/Checkers/Broken_Link_Checker.php#L245).

Checker lấy link từ nội dung, gọi `wp_remote_head/get`, theo redirect. Nhánh này không dùng Url_Safety của media hoặc safe HTTP API; không có kiểm tra dải địa chỉ/đích redirect tương ứng. Nếu nội dung chứa URL không đáng tin rồi được scan, server có thể truy cập đích ngoài phạm vi mong muốn. Không thử truy cập mạng nội bộ để tái hiện.

**Cần sửa:** chung một outbound policy cho URL ban đầu và mọi redirect, chặn địa chỉ nội bộ/reserved theo môi trường, giới hạn response thực tế và egress. Header Range không thay giới hạn dung lượng tải. [Safe HTTP API của WordPress](https://developer.wordpress.org/reference/functions/wp_safe_remote_request/) hỗ trợ kiểm URL và redirect; vẫn cần policy phù hợp hệ thống.

### S03 — Cao, có điều kiện: media kiểm DNS và kết nối chưa gắn cùng kết quả

Nguồn: [download_to_temp](../packages/wp-plugin/maz-seo/includes/Media/Url_Safety.php#L85), [remote_get_pinned](../packages/wp-plugin/maz-seo/includes/Media/Url_Safety.php#L312).

Code kiểm IP ở một lần resolve rồi resolve lại để chọn pin IP mà không kiểm lại chính tập kết quả đó. Khi không dùng được cơ chế pin, nó quay về `wp_remote_get`. Có bảo vệ tốt ở scheme/userinfo/MIME/size, nhưng không đủ để cam kết DNS rebinding bị chặn trên mọi transport.

**Cần sửa:** resolve/validate một lần rồi dùng đúng tập IP đã kiểm tra; fail closed nếu không bảo đảm binding; kiểm tra đích mỗi redirect, IPv6 và các dải đặc biệt. Đây là kết luận thiết kế có điều kiện, chưa xác nhận khả năng khai thác trên hosting cụ thể.

### S04 — Cao: SaaS cấp entitlement PRO/active cố định

Nguồn: [buildSignedEntitlement](../apps/api/src/seo-settings/seo-settings.service.ts#L1829), [pair](../apps/api/src/seo-settings/seo-settings.service.ts#L1907), [entitlement refresh](../apps/api/src/seo-settings/seo-settings.service.ts#L2104).

Payload hiện đặt allowed=true, active, PRO, thời hạn một năm và bật mọi feature. Pair/refresh không lấy quyết định này từ subscription thực trong chính các nhánh được đọc. Ký HMAC đúng chỉ xác nhận bên phát hành payload; không làm quyết định cấp quyền sai trở thành đúng. Đây là rủi ro phân quyền gói/feature ở backend đồng hành, không phải lỗi mật mã của plugin.

**Cần sửa:** cấp quyền từ nguồn billing/tenant/user đang hoạt động, quota site và feature thực; TTL/grace rõ ràng, kiểm lại khi refresh và mutation. Đặc biệt không để cấu hình development “all features” trở thành mặc định production.

### S05 — Trung bình: preference cho phép ghi đè trạng thái do server quản lý

Nguồn: [DTO](../apps/api/src/seo-settings/dto/seo-settings.dto.ts#L301), [updatePreferences](../apps/api/src/seo-settings/seo-settings.service.ts#L1679).

Client gửi được object `wpPluginConfigJson` và service merge rộng vào cấu hình chứa cache status, pending code và paired records. Điều này trộn tùy chọn hiển thị với trạng thái kết nối/xác minh; cờ Plugin OK có thể không còn là dữ liệu do verifier làm chủ. Owner scope của row không khắc phục ranh giới tin cậy này.

**Cần sửa:** DTO whitelist riêng các tùy chọn được phép; cache xác minh, mã ghép nối, identity/secret và dữ liệu thu hồi chỉ được service chuyên trách ghi. Response preference cũng chỉ trả field cần thiết, không toàn bộ dữ liệu kết nối nội bộ. Chưa xác nhận đọc chéo tài khoản qua nhánh này.

### S06 — Cao khi secret cũ đã lộ: thiếu vòng đời thu hồi kết nối từ plugin tới SaaS

Nguồn: [Connection_Manager::disconnect](../packages/wp-plugin/maz-seo/includes/Connection/Connection_Manager.php#L188), [HMAC verifier backend](../apps/api/src/seo-settings/seo-settings.service.ts#L2044), [controller WordPress](../apps/api/src/seo-settings/wordpress-plugin.controller.ts).

Ngắt kết nối xóa trạng thái/secret cục bộ WordPress; trong contract đã đọc chưa có cơ chế thu hồi tương ứng để vô hiệu paired key tại SaaS. Backend tìm paired record và kiểm HMAC, chưa có trường revoked của connection để kiểm ở đây. Nếu credential cũ bị sao chép, “disconnect” phía WordPress không đủ bảo đảm credential đó mất hiệu lực phía server.

**Cần sửa:** connection record có trạng thái revoked/rotated, endpoint thu hồi có xác thực, kiểm trạng thái ở mọi HMAC request; revoke từ SaaS và xoay key khi ghép lại. Phân biệt ngắt UI, xóa plugin và thu hồi khóa server. Không thử dùng khóa cũ của khách hàng.

### S07 — Trung bình: mã ghép nối chưa được consume nguyên tử

Nguồn: [pairWordpressPlugin](../apps/api/src/seo-settings/seo-settings.service.ts#L1865).

Đọc pending codes từ JSON, tính remaining và ghi setting/site thành nhiều thao tác; chưa có conditional consume/transaction bảo đảm một lần trong chính flow này. Quét toàn bộ setting để tìm code cũng không phù hợp khi dữ liệu lớn. Site/version do request khai báo được dùng để đánh dấu installed trước một kiểm tra sức khỏe độc lập.

**Cần sửa:** mã hash có TTL và unique index, consume bằng thao tác nguyên tử; giới hạn thử ghép nối theo IP/code/user, ràng buộc chủ thể và site chuẩn hóa; trạng thái sau đăng ký là đã ghép nối, chưa tự đồng nhất với đang hoạt động. Chưa chạy thử đồng thời hoặc dò mã.

### S08 — Trung bình: rate limit và anti-replay có nhánh chỉ ở process

Nguồn: [Rate_Limiter](../packages/wp-plugin/maz-seo/includes/Auth/Rate_Limiter.php#L24), [Nonce_Store](../packages/wp-plugin/maz-seo/includes/Auth/Nonce_Store.php), [consumePluginHmacNonce](../apps/api/src/seo-settings/seo-settings.service.ts#L1986).

WP transient counter dùng read/modify/write nên không nguyên tử. Backend khi Redis lỗi có fallback Map trong process, không bảo đảm phát hiện replay giữa nhiều replica. Cache nonce WordPress còn xóa entry theo trần dung lượng; cần bảo đảm không bỏ nonce vẫn trong cửa sổ hợp lệ. Không khẳng định đã vượt rate/replay trong môi trường thật.

**Cần sửa:** counter/nonce atomic dùng chung, TTL tối thiểu phủ cửa sổ timestamp; với mutation nhạy cảm cần fail closed hoặc degraded mode rõ ràng khi kho nonce lỗi. Không xóa nonce còn hiệu lực chỉ để nhường chỗ; tách rate limit request sai chữ ký khỏi quota request hợp lệ.

### S09 — Trung bình, nhánh updater: xác minh release chưa bắt buộc đầy đủ

Nguồn: [Update_Manager::pre_download](../packages/wp-plugin/maz-seo/includes/Updater/Update_Manager.php#L345), [Package_Verifier](../packages/wp-plugin/maz-seo/includes/Updater/Package_Verifier.php#L144).

Có kiểm hash và version, nhưng release signature chỉ kiểm khi metadata có signature. Thiếu ZipArchive thì bỏ qua kiểm cấu trúc riêng. HTTP localhost được cho phép trong bộ verifier. Backend hiện chưa phát hành metadata update hoàn chỉnh, nên đây là rủi ro của đường cập nhật khi được bật, không phải bằng chứng đang có gói độc hại.

**Cần sửa:** signature bắt buộc với trust anchor phù hợp nhà phát hành, metadata hết hạn hợp lệ, ràng buộc URL/hash/version/plugin slug và kiểm redirect, không bỏ xác minh cấu trúc vì thiếu extension. Đường local/development phải được chặn khỏi policy production. Không kết luận có ZIP traversal thực tế: ZIP đang đọc không có tên file bất thường.

### S10 — Trung bình, tiềm ẩn: quyền publish chưa dựa trên loại nội dung

Nguồn: [can_publish_or_draft](../packages/wp-plugin/maz-seo/includes/Rest/MazSeo_Bridge_Controller.php#L141), [publish_post](../packages/wp-plugin/maz-seo/includes/Rest/MazSeo_Bridge_Controller.php#L266).

Bridge kiểm các capability chung `edit_posts/publish_posts`, trong khi admin có thể cho phép thêm page/custom post type. Cần capability create/edit/publish của chính post type, kể cả draft. Nhánh update đã có `edit_post` theo ID và SEO-meta route đã có kiểm target; không nên báo sai rằng mọi route bridge đều thiếu kiểm quyền.

**Cần sửa:** lấy post type object và kiểm đúng capability, quyền taxonomy/media, loại bài/status được phép. Lưu ý lỗi hàm C01 bên dưới hiện chặn publish trước phần ghi, nên không coi đường này đã khai thác được trong ZIP hiện tại; phải kiểm quyền cùng lúc sửa lỗi hàm.

## 4. Tương thích với AiBeeGo: lỗi đã xác nhận và phần chưa chứng minh

| Mã / hạng mục | Kết luận | Việc cần làm |
| --- | --- | --- |
| C01 — Bridge publish | **FAILED, xác nhận trong ZIP:** gọi `Content_Sanitizer::sanitize_html`, class chỉ có sanitize_content/sanitize_excerpt/strip_dangerous_shortcodes | Dùng đúng hàm có contract tương ứng, test create/update/draft/publish. PHP lint không bắt được lời gọi method không tồn tại. Không quy kết mọi nhánh WP REST/HMAC đều hỏng vì lỗi này. |
| C02 — AI suggestions | **FAILED static API contract:** plugin yêu cầu POST/GET job suggestions nhưng controller backend hiện không có hai operation đó | Hoàn thiện backend có owner/job/payload/rate/credit contract hoặc ẩn/khóa feature chưa hỗ trợ. Không trả thông báo như AI đang sẵn sàng chỉ từ entitlement. |
| C03 — Publish Guard job | **Không phải job checker hoàn chỉnh:** enqueue có kết quả đối chiếu keyword, nhưng GET status không đọc job và trả completed/low/0 matches cố định | Persist kết quả theo connection/job, unknown trả lỗi đúng; poll phải giữ cùng kết quả. Không dùng response mặc định làm dấu an toàn. |
| C04 — Auto updater | API hiện luôn update_available=false, thiếu bộ download/hash/signature khi cần phát hành | Chưa đủ chứng cứ tuyên bố auto-update hoạt động; legacy khác slug cần đường migration chủ động, không đổi root ZIP tự động. |
| C05 — Multisite/subdirectory | `siteUrlNorm` dùng hostname, paired lookup theo domain; hai site cùng host khác path có thể trùng nhận diện | Cần canonical origin/path hoặc blog/site identifier, test subdirectory và network activation; chưa test WordPress multisite thật. |
| HMAC và canonical JSON | **PASS với mẫu hợp lệ offline PHP–Node**; main.ts có rawBody phục vụ xác minh | Chưa thay thế integration HTTPS/proxy/subdirectory/clock/rotation thực tế. |
| REST publish/SEO fields | Có hook wp/v2 post/page và hỗ trợ payload MAZ/legacy, adapter Rank Math/Yoast/AIOSEO/native | Đã đối chiếu source, chưa publish E2E lên WordPress hoặc các phiên bản SEO plugin thật. Không bảo đảm mọi metadata được đồng bộ chỉ vì trả ok. |
| WordPress/PHP | Metadata khai tối thiểu WP6.0/PHP8.0, Tested up to6.7; lint chỉ chạy PHP8.2 | Cần ma trận runtime, extension, WordPress và SEO plugin đang dùng; thống nhất minimum PHP trong header/readme/update metadata. |
| Media | Trần media mặc định 5 MiB nhưng body HMAC JSON mặc định 2 MiB | Upload base64 phải có trần hiệu dụng riêng; URL sideload là nhánh khác. Test không nên hứa mọi ảnh5 MiB đều gửi được dưới dạng JSON. |
| Chuyển từ plugin cũ | Có migration và chặn boot kép nếu legacy còn hoạt động | Cần test activate/deactivate/rollback, bảo toàn secret và data; không xem version1.4 legacy là MAZ1.5. |

Nguồn C01: [bridge](../packages/wp-plugin/maz-seo/includes/Rest/MazSeo_Bridge_Controller.php#L269), [sanitizer](../packages/wp-plugin/maz-seo/includes/Security/Content_Sanitizer.php#L43).

Nguồn C02: [AI client](../packages/wp-plugin/maz-seo/includes/AiSeo/Ai_Suggest_Client.php#L22), [SaaS controller](../apps/api/src/seo-settings/wordpress-plugin.controller.ts).

Nguồn C03: [Intent client](../packages/wp-plugin/maz-seo/includes/PublishGuard/Intent_Client.php), [job status backend](../apps/api/src/seo-settings/seo-settings.service.ts#L2172).

WordPress khuyến nghị PHP8.3 trở lên; PHP8.0 đã hết hỗ trợ từ dự án PHP. Đây là thông tin môi trường, không phải xác nhận hosting của site đang dùng PHP8.0. [WordPress requirements](https://wordpress.org/about/requirements/), [PHP EOL](https://www.php.net/eol.php).

## 5. Những biện pháp tốt đã có

- HMAC có method/path/body hash, timestamp, nonce, so sánh hằng thời gian và kiểm site/connection; response entitlement có chữ ký.
- Secret cục bộ được mã hóa AES-256-GCM theo WP salts; mã backend có cơ chế mã hóa riêng. Không dùng thuật ngữ “mã hóa” để thay cho kiểm quyền/billing.
- Admin settings/update có capability + nonce; editor cũng có nonce nhưng còn thiếu object authorization như S01.
- SEO-meta bridge đã kiểm edit_post của target; publish update cũng kiểm target ID.
- Media có MIME thực, giới hạn dung lượng, chặn loại thực thi và SVG mặc định; Content Sanitizer lọc HTML bằng wp_kses_post trên đường gọi đúng hàm.
- ContentOps có backup/checksum/conflict/lock; Seo_Facade chọn một adapter để hạn chế head tags trùng.

Những điểm tốt này không phủ định các thiếu sót cụ thể ở nhánh khác.

## 6. Kiểm tra đã chạy

Test Lab suite `maz-plugin-artifact-audit`, lượt **6b0e461785a8**. Tổng **4 PASS, 2 FAILED; cleanup PASS**. Giữ nguyên expected và lỗi; không sửa implementation để làm suite xanh.

| Kiểm tra | Expected | Actual | Kết quả |
| --- | --- | --- | --- |
| ZIP/source | 102 file, không path bất thường, source khớp | Khớp | PASS |
| Cú pháp PHP | 96 file, không syntax error | Không syntax error trên PHP8.2 | PASS |
| Method bridge | Không có lời gọi sanitizer thiếu định nghĩa | Thiếu Content_Sanitizer::sanitize_html | **FAILED** |
| API client/server | Đủ operation plugin cần | Thiếu POST/GET AI suggestions | **FAILED** |
| HMAC mẫu hợp lệ | Request HMAC và entitlement canonical khớp | Cả hai khớp PHP–Node | PASS |
| Download local | HTTP200, SHA/190322 byte đúng artifact | Khớp | PASS |

Các PHP check chạy trong container network none, mount package read-only; chỉ nạp class thuần để kiểm syntax/method availability và thông điệp HMAC hợp lệ. Không boot WordPress, không gọi handler để thử vượt quyền, không dựng payload khai thác hoặc gửi yêu cầu bảo mật đến site ngoài. GET local download và đọc metadata site là thao tác đọc; không viết DB website/provider.

Cleanup kiểm riêng container mang label runId và thư mục giải nén đã về baseline. Evidence: `tmp/test-lab/6b0e461785a8.json`; tổng hợp xem [Test Lab](http://127.0.0.1:4318). Không gán các security finding tĩnh S01–S10 thành “đã khai thác thành công”, cũng không gọi cả plugin PASS.

## 7. Thứ tự khắc phục đề xuất

1. **Trước khi mở rộng sử dụng:** sửa nhãn/trạng thái xác minh, C01/C02/C03 và kiểm quyền S01. Có bài/feature chưa kiểm tra phải hiển thị đúng chưa xác minh hoặc chưa hỗ trợ.
2. **Trước phát hành production rộng:** thống nhất outbound SSRF policy, entitlement theo billing, thu hồi key server và whitelist state/tùy chọn.
3. **Hoàn thiện vận hành:** mã ghép nối consume nguyên tử, nonce/rate dùng chung/fail-closed, updater bắt buộc xác minh, identity multisite và ma trận WP/PHP/SEO plugin.

Nghiệm thu sau sửa cần môi trường WordPress disposable có nhiều role, WP REST và HMAC, các adapter SEO thật cùng mock SaaS/billing/outbound riêng. Khoá expected và dữ liệu trước khi chạy; có teardown kể cả assertion lỗi. Không dùng website khách hàng hay restore đè DB website để dọn test. Đợt audit này chưa thực hiện các integration/security scenario đó.
