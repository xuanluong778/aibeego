const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{isDeepStrictEqual:eq}=require('node:util');
const B=require('../spa-review-g0/baseline.cjs'),pageData=require('../lp-ai-finalize/page-data.cjs'),folder=path.join(B.root,'tmp/lp-ai-viewport'),docs=path.join(B.root,'docs/test case/landing-page-ai-preview-viewport');
const suites=['lp-ai-preview-viewport-source','lp-ai-viewport-typecheck','lp-ai-viewport-sidebar-regression','lp-ai-viewport-outline-regression','lp-ai-preview-viewport-local'];
const reports=fs.readdirSync(path.join(B.root,'tmp/test-lab-lp-ai-viewport')).filter(f=>f.endsWith('.json')).map(f=>JSON.parse(fs.readFileSync(path.join(B.root,'tmp/test-lab-lp-ai-viewport',f))));
const rows=suites.map(s=>{const r=reports.filter(r=>r.suite===s).sort((a,b)=>b.startedAt.localeCompare(a.startedAt))[0];assert(r&&r.status==='PASS'&&r.cleanup==='PASS','Incomplete '+s);return{suite:s,id:r.id,caseIds:r.events.filter(e=>e.type==='case-end'&&e.status==='PASS').map(e=>e.caseId),cases:r.events.filter(e=>e.type==='case-end'&&e.status==='PASS').length,assertions:r.events.filter(e=>e.type==='assertion'&&e.status==='PASS').length}});
const release=JSON.parse(fs.readFileSync(path.join(folder,'deployed.json'))),initial=JSON.parse(fs.readFileSync(path.join(folder,'baseline.json'))),pre=JSON.parse(fs.readFileSync(path.join(folder,'pre-deploy.json'))),source=B.source(),runtime=B.runtime();assert(eq(source,release.source));assert.equal(pageData().hash,release.pageHash);const changed=Object.keys({...initial.source,...source}).filter(p=>initial.source[p]!==source[p]);assert.equal(changed.length,2);assert(changed.every(p=>['apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx','apps/web/src/components/landing-pages/landing-page-template-content.css'].includes(p)));assert(pre.runtime.filter(c=>c.name!=='marketingspa-web').every(c=>runtime.some(n=>eq(n,c))));assert.equal(runtime.find(c=>c.name==='marketingspa-web').envDigest,pre.runtime.find(c=>c.name==='marketingspa-web').envDigest);
assert.equal(runtime.find(c=>c.name==='marketingspa-web').image,release.image);assert.equal(B.docker(['exec','marketingspa-web','cat','/app/apps/web/.next/BUILD_ID']),release.buildId);
const count=rows.reduce((n,r)=>n+r.cases,0),distinctCaseIds=new Set(rows.flatMap(r=>r.caseIds)).size;assert.equal(count,28);assert.equal(distinctCaseIds,24);const local=rows.find(r=>r.suite==='lp-ai-preview-viewport-local');
fs.writeFileSync(path.join(folder,'verification.json'),JSON.stringify({status:'PASS',count,caseExecutions:count,distinctCaseIds,functionalExecutions:27,typecheckExecutions:1,rows,buildId:release.buildId,changed,protectedSourceUnchanged:true,otherRuntimeUnchanged:true,originalPageUnchanged:true},null,2));
const md=`# Sửa preview AI bị tràn ngang — kết quả

Hoàn tất và cập nhật web local8080. **28 lượt thực thi case/nhóm PASS, cleanup PASS**: 27 lượt chức năng và 1 lượt typecheck. Có 24 ID case phân biệt; 4 case viewport được chạy cả source và production. Không tính thành toàn bộ618/688case Builder.

## 1. Nguyên nhân và phạm vi sửa

Đã tái hiện trên Next production với bản sao Sương Spa: ở viewport1440px, khung clientWidth849px nhưng page vẫn1080px, scrollWidth1100px và mép phải page vượt khung. Run277401a0f09b FAILED đúng expected, cleanup PASS.

Effect cũ đo preview khi Portal chưa gắn DOM và chỉ chạy lại theo step/thiết bị; ở bước Thông tin tỷ lệ có thể giữ1, ResizeObserver chưa được đăng ký. Sửa bằng callback ref để theo dõi đúng phần tử đã gắn, tính diện tích khả dụng theo clientWidth/padding/vùng scrollbar, rồi co cả trang Desktop1080 hoặc Mobile390 theo tỷ lệ phù hợp. Bỏ giới hạn tối thiểu20% để khung nhỏ vẫn vừa. Gutter cuộn dọc được giữ ổn định; cuộn dọc tiếp tục hoạt động.

Chỉ thay đổi hai file source:

- apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx
- apps/web/src/components/landing-pages/landing-page-template-content.css

Giữ cấu trúc/nội dung spec, ảnh, Row/Column và renderer dùng chung. Không thay global CSS, Auth/Facebook, API/shared hay config/env. Không triển khai domain marketingautoaz.com.

## 2. Kiểm thử

Expected đã chốt trước sửa tại TEST-DESIGN.md. Trình duyệt Chromium thật, source React/renderer/CSS thật hoặc Next production thật; dữ liệu Sương Spa lấy SELECT trong transaction READ ONLY/ROLLBACK. Auth/page/autosave fixture trong context riêng; không ghi DB website, không gọi LLM/Meta/CRM thật.

| Suite | Run | Case/nhóm | Assertions | Kết quả | Cleanup |
|---|---|---:|---:|---|---|
${rows.map(r=>`| ${r.suite} | ${r.id} | ${r.cases} | ${r.assertions} | PASS | PASS |`).join('\n')}

- VP01: Desktop1917/1440/1280/1024; scrollWidth không vượt clientWidth, page nằm đầy đủ trong khung, body không tràn.
- VP02:960/768/390/320; Desktop/Mobile, chuyển tab và resize đều vừa khung; trang dài vẫn cuộn dọc.
- VP03: đi tới Section, chờ native smooth-scroll hoàn tất và xác nhận Section hiện trong khung; không tràn ngang.
- VP04: mở/đóng lại trên Builder thật ở cùng viewport giữ canvas và toàn bộ spec; không lỗi JS hoặc write request ra website. Source harness xác nhận chưa Apply và spec giữ nguyên.
- Hồi quy sidebar17 và Outline2 giữ thao tác input/AI suggestion/Apply/cancel/stale/focus/viewport. Typecheck noEmit9file không có diagnostic; full web build hoàn tất (log giữ các warning không chặn build).

Lịch sử được giữ: source run a922e973c422 dừng do adapter tìm sai nhãn tab (Xem trước thay vì Xem vị trí); run091aeed81b5f dừng khi assertion chạy trước khi smooth-scroll dài hoàn tất. Sửa selector và chờ điều kiện hiển thị, giữ nguyên expected không cắt nội dung/đúng Section; không sửa dữ liệu để đạt PASS.

## 3. Triển khai và cleanup

Chỉ build/recreate **web**. Build ID: **${release.buildId}**. Image: ${release.image}.

API, worker, DB, nginx và các container khác giữ ID/image/env; nginx chỉ reload process. Environment web giữ nguyên. Source ngoài hai file trên đối chiếu không đổi. Hash trang gốc (draft/published/template/updatedAt) giữ nguyên sau test/deploy; không restore DB. Browser/context/server/container test đã được giải phóng, kết quả cleanup riêng trong mỗi run. Bản web mới được giữ theo yêu cầu triển khai.

## 4. Xem kết quả

[Test Lab](http://127.0.0.1:4403). Nếu server đã dừng, chạy node scripts/test-lab/lp-ai-preview-viewport-server.cjs. Đặt TEST_LAB_PORT=4403 rồi dùng node scripts/test-lab/run.cjs <suite>.

Report JSON: tmp/test-lab-lp-ai-viewport/<run>.json. Bằng chứng/cleanup/ảnh: tmp/test-lab/<run>/. Build log, baseline, backup và verification: tmp/lp-ai-viewport/.

Ảnh production trên bản sao: tmp/test-lab/${local.id}/viewport-after-desktop.png.

Mở lại trang local bằng Ctrl+F5 để nhận bundle mới. Nội dung trang cũ không tự bị viết lại/xuất bản. Chất lượng LLM thật, UAT người mới và toàn bộ luồng Facebook App Review không được nhận PASS từ bộ kiểm viewport này.

Rollback web: dùng docker-compose.yml + docker-compose.local-db.yml + deploy/local-lp-ai-preview-viewport-rollback.yml, up -d --no-deps --no-build web; khôi phục tmp/lp-ai-viewport/public-version-before.json vào apps/web/public/landing-page-builder-version.json rồi reload nginx. Không thao tác DB/API/worker.
`;
fs.writeFileSync(path.join(docs,'RESULTS.md'),md);console.log(JSON.stringify({status:'PASS',count,buildId:release.buildId,report:'docs/test case/landing-page-ai-preview-viewport/RESULTS.md'}));
