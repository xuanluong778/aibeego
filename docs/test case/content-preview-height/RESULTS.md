# Vùng đọc Xem lớn Content

Phạm vi2file product:content-preview-dialog.tsx vàcontent-history-modal.tsx. Không đổi shared ui/dialog.tsx/globalCSS/API/storage/callbacks/form sinh nội dung. Brand/Opinion/Ads/Advanced dùng chungContentPreviewDialog;thư viện dùngContentHistoryModal.

Dialog cao viewport trừ16px,không còn padding ngoài mặc địnhsm:p-6. Desktop giữ80vw,mobile rộng viewport trừ16px. Header/footer gọn hơn,phần giữa lấy hết chiều cao còn lại. Editor đầy vùng giữa,min-height0,không còn giới hạn50vh. Header dài có thể cuộn riêng;URL/từ dài được wrap. History footer mobile2cột/hai hàng thay vì ba hàng chiếm vùng đọc. Copy/Edit/AutoPost/đóng giữ callback vàpayload cũ.

## Source

TestLab http://127.0.0.1:4410. `node scripts/test-lab/content-preview-height-server.cjs`; đặt `$env:TEST_LAB_PORT='4410'`,chạy `node scripts/test-lab/run.cjs content-preview-height-source`.

Run `8bea0f4610df`: **5/5nhóm,115assertions PASS + cleanup PASS**.

| ID | Đã thực chạy |
|---|---|
| CPH01 | Shared preview4category,bảyviewport;dialog nằm trongviewport,body đạt ngưỡng trongTD,footer/buttons nhìn thấy,padding0,không trànngang,cuộncuốibài |
| CPH02 | Bài ngắn/editorđầyvùnggiữa,nhậpsửa/copyraw/toggleđọc,cảdesktop vàmobile;readonlykhôngthêmSửa |
| CPH03 | History3tabtypes,bảyviewport;Copyraw/Editcallback/AutoPosthandoff đúng,không đăngthật |
| CPH04 | Escape/Đóng/X,reopenvềđọc;Dialogđốichứngkhông bịmởrộngtheo |
| CPH05 | Hashsource ngoài2file giữnguyên,khôngJSerror/request ghi ngoàifixture |

Viewport320x568,390x844,1024x768,1366x768,1917x1080,844x390,667x320. Expected giữ nguyên trước khi sửa:dialog>=h-18px,body>=65%hởdesktop768+,>=55%hởportrait568+,>=30%hởlandscape nhỏ. Dữliệu24đoạn cómốccuối;browser riêng,fixtureauth/API/router/storage/clipboard;khôngDB/LLM/Meta. Sourceharness rendercomponent thật,với category của các tab;không nhận làđã chạy hết workflow tạoAIở từngtab.

JSON `tmp/test-lab-content-preview-height/8bea0f4610df.json`;baseline/geometryJSON/screenshots/cleanup riêng `tmp/test-lab/8bea0f4610df/`. Teardown finally kểcảkhiassertionlỗi,khôngrestoreDBwebsite.

## Lịch sử FAILED

Giữ đầyđủlượtFAILED trongTestLab,cleanup đềuPASS:

- `609fe75fe597`,`cbb89146b20d`,`abef585cefa1`:adapter đo ngay sau resize trong lúcCSStransition kíchthước200ms chưa kếtthúc. Diagnostic ghi rect,viewport,transform vàanimations xácđịnh nguyênnhân. Bổsung chờ animation/resize ổnđịnh trước đo;không đổi ngưỡngexpected.
- `f397107a9b9e`:lỗi thực bodyHistory quá thấp trên320x568 vì4nútfooter xếp3hàng. Sửa bốtrí2cột mobile,nútgọnhơn;giữnguyênpayload vàexpectedbody.

## Build/local

**Full Next build PASS**,gồmcompile/lint/typecheck/85trang;warninglintcũ vẫn được ghi tronglog,không bỏqua lỗibuild/type. Local8080 đã cậpnhật build `lpb-924ed5b2-49bb-45df-be9e-4b3127692035`,image `aibeego-web:content-preview-height-20261228-local`.

Production run `6827bdc0129e`: **3/3nhóm,33assertions PASS + cleanup PASS**. CPH-P01 mởXemlớn từBrand/Opinion thật trênNextproduction,bảyviewport,mép8px/chiềucao/body/footer/scroll;CPH-P02 copy/edit/close/reopen giữtext;CPH-P03 scope/errors. API/auth/browserstorage fixture,khôngghi dữliệu accountthật.

Runproduction trước `65c957a41843` cũng3/3+cleanupPASS. Ảnhởlượtđó chụpngay khiresetviewport nênlàframe trongtransition;kếtquảgeometry đã đo sau ổnđịnh. Lượtcuối bổsungchờtransition trước chụpảnh,giữnguyênexpected. Khôngcộnghai lượtthành6nhóm mới;giữlog/ảnhcũ riêng.

Chỉthay containerweb/versionmetadata đồngbộBUILD_ID;57containerkhác giữID/image/env,web giữenv.1657file source/config ngoài2file product giữhash. Nginx chỉreloadprocess,khôngđổi config;khôngmigration/DBrestore/GitHubpush/domainngoàilocal.

JSONproduction `tmp/test-lab-content-preview-height/6827bdc0129e.json`;baseline/geometry/screenshot/cleanup riêng `tmp/test-lab/6827bdc0129e/`. Buildlogs,scope vàruntimeverification tại `tmp/content-preview-height-20261228/`. Rollback: `node scripts/test-lab/content-preview-height/local-release.cjs rollback`,khôi phục riêngweb/image/versionmetadata cũ,khôngDB. Chạyadapterproduction:`node scripts/test-lab/run.cjs content-preview-height-local`,port4410.

## Giới hạn

Không coi5nhómnguồn/3nhómproduction là618/688case Builder hoặc toànbộContentMarketing. KhôngUATngườithật/AI trảphí/MetaOAuth. Integrationproduction kiểmBrand/Opinion quaXemlớn;History/Ads/Advanced kiểm sharedcomponent/sourcecallsite vàfullbuild,không nhậnđã kiểm từngluồngtạo/lưulịchsử production.
