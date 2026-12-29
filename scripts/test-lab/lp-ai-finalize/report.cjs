const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{isDeepStrictEqual:eq}=require('node:util');
const B=require('../spa-review-g0/baseline.cjs'),pageData=require('./page-data.cjs'),folder=path.join(B.root,'tmp/lp-ai-finalize-20261226'),docs=path.join(B.root,'docs/test case/landing-page-ai-finalize');
const suites=['lp-ai-finalize-design','lp-ai-finalize-p0','lp-ai-finalize-p0-ui','lp-ai-finalize-outline','lp-ai-finalize-outline-ui','lp-ai-finalize-copy','lp-ai-finalize-local','lp-ai-p001-logic','lp-ai-p002-logic','lp-ai-evidence-logic','lp-ai-existing-api','lp-ai-existing-ui','lp-ai-p001-ui','lp-ai-p002-ui','lp-ai-sidebar-complete-ui','lp-ai-media-countdown-ui'];
const all=fs.readdirSync(path.join(B.root,'tmp/test-lab-lp-ai-finalize')).filter(f=>f.endsWith('.json')).map(f=>{try{return JSON.parse(fs.readFileSync(path.join(B.root,'tmp/test-lab-lp-ai-finalize',f)))}catch{return null}}).filter(Boolean);
const selected=suites.map(s=>all.filter(r=>r.suite===s).sort((a,b)=>b.startedAt.localeCompare(a.startedAt))[0]);
for(const r of selected){assert(r,'Missing report');assert.equal(r.status,'PASS',r.suite);assert.equal(r.cleanup,'PASS',r.suite)}
const release=JSON.parse(fs.readFileSync(path.join(folder,'deployed.json'))),pre=JSON.parse(fs.readFileSync(path.join(folder,'pre-deploy.json'))),initial=JSON.parse(fs.readFileSync(path.join(folder,'baseline.json'))),allow=JSON.parse(fs.readFileSync(path.join(folder,'changed-source.json'))),source=B.source(),runtime=B.runtime();
assert(eq(source,release.source),'Source changed after deployment');assert.equal(pageData().hash,release.pageHash,'Original page changed');
const changed=Object.keys({...initial.source,...source}).filter(p=>initial.source[p]!==source[p]);assert(changed.every(p=>allow.includes(p)),'Protected source changed');assert(pre.runtime.filter(c=>!['marketingspa-api','marketingspa-web'].includes(c.name)).every(c=>runtime.some(n=>eq(c,n))),'Other runtime changed');
const cases=JSON.parse(fs.readFileSync(path.join(docs,'TEST-CASES.json')));if(!fs.existsSync(path.join(docs,'TEST-CASES-FROZEN.json')))fs.copyFileSync(path.join(docs,'TEST-CASES.json'),path.join(docs,'TEST-CASES-FROZEN.json'));
for(const c of cases.cases){const r=selected.find(r=>r.events.some(e=>e.type==='case-end'&&e.caseId===c.id&&e.status==='PASS'));assert(r,'Not executed '+c.id);c.execution={status:'PASS',cleanup:'PASS',runId:r.id};}cases.status='PASS';fs.writeFileSync(path.join(docs,'TEST-CASES.json'),JSON.stringify(cases,null,2)+'\n');
const rows=selected.map(r=>({suite:r.suite,runId:r.id,cases:r.events.filter(e=>e.type==='case-end'&&e.status==='PASS').length,assertions:r.events.filter(e=>e.type==='assertion'&&e.status==='PASS').length,cleanup:r.cleanup})),count=rows.reduce((n,r)=>n+r.cases,0);assert.equal(count,66);
const verification={status:'PASS',caseGroups:count,functionalCases:64,preparationCases:2,rows,buildId:release.buildId,changed,protectedSourceUnchanged:true,originalPageUnchanged:true,unrelatedRuntimeUnchanged:true,createdAt:new Date().toISOString()};fs.writeFileSync(path.join(folder,'verification.json'),JSON.stringify(verification,null,2));
const table=rows.map(r=>`| ${r.suite} | ${r.runId} | ${r.cases} | ${r.assertions} | PASS | PASS |`).join('\n');
const md=`# Kết quả hoàn thiện lịch, CRO và Outline toàn trang

Hoàn tất bốn bước tuần tự. ${count} case/nhóm được nhận PASS: 64 case chức năng và 2 case chuẩn bị tài liệu/baseline. Cleanup xác nhận riêng cho từng lượt. Không quy đổi kết quả này thành 618/688 case thiết kế của toàn Builder.

## 1. Chốt Test Design và Test Case — PASS

Contract revision1 được lập trước sửa code: không gia hạn lịch ngầm; cam kết CRO phải có dữ kiện xác nhận; Outline theo đúng cấu trúc/ID/hộp; giữ khóa, ẩn, CRM và public. 20 case bổ sung đều có input/expected/setup/cleanup. Expected được giữ trong TEST-CASES-FROZEN.json; kết quả thực thi được bổ sung ở TEST-CASES.json.

## 2. Lịch và CRO — PASS

- Bỏ hai nhánh tự tạo lịch mới: +72 giờ khi viết lại và +3 ngày khi sanitize dữ liệu sai. Giữ lịch còn hạn/đã hết hạn. Lịch sai/rỗng để trạng thái chưa có lịch; người dùng chọn calendar hoặc chế độ chỉ hiển thị ưu đãi.
- Calendar chọn ngày/tháng/năm và giờ Việt Nam, lưu đúng UTC. Apply ngày sai không ghi một phần nội dung.
- Bỏ mặc định tự hứa tư vấn 1:1, phác thảo, phản hồi nhanh/Zalo, bảo mật, không phụ phí và ưu tiên lịch. Prompt, fallback và gợi ý brief cùng dùng dữ kiện được cung cấp; chip quyền lợi là thao tác xác nhận rõ ràng của người dùng.
- Giữ guard số liệu/giá/giảm giá/review/chứng chỉ và phủ định. Nội dung khóa học vẫn cần dữ kiện giáo trình. Tên thương hiệu/dịch vụ được dùng làm ngữ cảnh cho Features dịch vụ; không lấy Outline làm chứng cứ.

## 3. Outline toàn trang — PASS

- AI nhận từng Section phù hợp, gồm phần không có hộp; giữ thứ tự, ID và số hộp writable. Tối đa 2 call đồng thời, timeout mỗi call không quá20giây và ngân sách toàn trang85giây. Phần lỗi giữ fallback; trả nguồn ai/mixed/fallback và thông báo phù hợp.
- Sidebar có accordion cho từng Section, sửa heading/ý theo từng hộp. Giữ dữ liệu khi đóng/mở; focus đưa preview tới phần/hộp. Phần khóa/ẩn và thông tin thương hiệu/SEO kế thừa không bị sửa qua editor này.
- Chặn ID lạ/trùng, số ý sai, ý rỗng/trùng, trạng thái khóa/ẩn giả và cấu trúc cũ. Khi đổi dịch vụ, Outline cũ mất hiệu lực; hủy request không nhận kết quả muộn.
- Hero/Gallery/FAQ và các Section nội dung dùng đúng Outline đã duyệt. Các ô nhập của Form không còn bị đếm thành hộp nội dung.

## 4. Hồi quy, bản sao Sương Spa, build và local — PASS

Trang gốc có17khối. Bản sao tạo14phần Outline (gồm metadata tìm kiếm),21hộp có thể viết/158slot; kết quả cuối21/21hộp đủ đề xuất,0hộp thiếu. Ba hộp đang ẩn được giữ. Hai đồng hồ đang ẩn trên trang gốc không bị tự hiện/gia hạn.

Copy: SELECT trong transaction READ ONLY rồi ROLLBACK. Sinh đề xuất/Apply/Undo/Redo/save/reload trong môi trường riêng. Sau deploy kiểm thêm bằng Next production thật và service API compiled thật: provider/auth/autosave là fixture, không gửi dữ liệu tới mô hình trả phí, Meta hay CRM thật. Builder deployed kiểm Outline nhiều Section, Apply, phím Undo/Redo và reload copy; hash draft/published/template/updatedAt của trang gốc giữ nguyên.

Đã build shared/database/API và shared/web theo Dockerfile hiện có, sau đó chỉ recreate API/web local. Build ID: **${release.buildId}**. Image:

- API: ${release.apiImage}
- Web: ${release.webImage}

Không sửa source Auth/Facebook, config/env được theo dõi; environment digest API/web giữ nguyên. Các container khác, gồm worker, DB, nginx và spa-home giữ ID/image/env; nginx chỉ reload process để nhận upstream mới. Không deploy marketingautoaz.com. HTTP health/ready/login/content/privacy/Facebook-integration/data-deletion được kiểm; đây không phải E2E Facebook App Review/OAuth/Meta thật.

## Bằng chứng Test Lab

Mở [Test Lab local](http://127.0.0.1:4402). Chạy lại suite bằng node scripts/test-lab/run.cjs <suite> với TEST_LAB_PORT=4402.

| Suite | Run ID | Case/nhóm | Assertions | Chức năng/chuẩn bị | Cleanup |
|---|---|---:|---:|---|---|
${table}

Hai lượt noEmit focused đã chạy riêng trước sửa ngữ cảnh Features/FAQ; không cộng vào66case trên. Full build cuối kiểm source đã chốt.

Report JSON: tmp/test-lab-lp-ai-finalize/<run>.json. Artifacts và cleanup: tmp/test-lab/<run>/. Bằng chứng release/build log/baseline/verification: tmp/lp-ai-finalize-20261226/.

## Lỗi phát hiện trong quá trình kiểm

1. Run25fefbbc25b6 FAILED do adapter gửi dư key field vào schema strict; sửa setup, giữ expected. Run842aa189b9b9 FAILED do selector nút Sửa thông tin sai; sửa adapter, không đổi expected. Cả hai cleanup PASS, lịch sử giữ nguyên.
2. Runcc0fd3f654a4 FAILED vì planner đếm4field Form thành4hộp trong khi manifest là0. Sửa planner dùng manifest kể cả danh sách hộp rỗng, loại collection fields ở fallback không có manifest.
3. Đối chiếu coverage copy phát hiện3mô tả Features bị chặn vì tên dịch vụ3D chưa được đưa vào ngữ cảnh, và1FAQ bị nhận thành cam kết chăm sóc. Bổ sung ngữ cảnh thương hiệu/tên dịch vụ thật cho dịch vụ (giữ riêng guard giáo trình), đổi câu hỏi fallback về lưu ý chung; không nới guard cam kết. Bổ sung assertion đủ mọi hộp; run86aae8601249 xác nhận21/21. Các PASS copy trước đó không được dùng để nhận đủ nội dung.

## Phạm vi và vận hành

Chỉ12file source thay đổi, đều phục vụ Landing Page (bao gồm export guard shared). Luồng Tạo trang mới bằng AI, UAT người mới, chất lượng LLM trả phí và gửi Meta/lead thật chưa chạy trong đợt này. Không coi fixture là xác nhận các phạm vi đó.

Trang cũ không tự bị viết lại/xuất bản. Để sử dụng nâng cấp, mở Builder → Tạo nội dung cho mẫu bằng AI → tạo/duyệt Outline → xem và áp dụng đề xuất vào bản nháp. Dữ kiện/ảnh/lịch đang ẩn hoặc thiếu vẫn cần người dùng xác nhận.

Rollback local: dùng docker-compose.yml + docker-compose.local-db.yml + deploy/local-lp-ai-finalize-rollback.yml, up -d --no-deps --no-build api web; khôi phục public-version-before.json vào apps/web/public/landing-page-builder-version.json rồi reload nginx. Chỉ dùng image backup trước đợt này; không thao tác DB. Bản đang chạy được giữ sau cleanup theo yêu cầu triển khai.

Các file source thay đổi:

${changed.map(p=>'- '+p).join('\n')}
`;
fs.writeFileSync(path.join(docs,'RESULTS.md'),md);console.log(JSON.stringify({status:'PASS',groups:count,buildId:release.buildId,report:'docs/test case/landing-page-ai-finalize/RESULTS.md'}));
