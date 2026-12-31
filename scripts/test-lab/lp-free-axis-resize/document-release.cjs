const fs=require('fs'),path=require('path'),assert=require('assert/strict'),root=path.resolve(__dirname,'../../..');
const p=JSON.parse(fs.readFileSync(path.join(root,'docs/reports/landing-page-free-axis-resize/VERIFICATION.json')));assert.equal(p.status,'DEPLOYED_AND_VERIFIED');assert(p.latest.every(r=>r.status==='PASS'&&r.cleanup==='PASS'));
const text=`### Landing Page — resize độc lập rộng/hẹp/cao/thấp, chữ theo box (31/12/2026)

Đã cập nhật local8080, build \`${p.buildId}\`. Bốn góc thay đổi hai trục độc lập;
font co giãn theo kích thước box, hẹp cho phép xuống dòng tự nhiên. Text flow kéo cao
vượt chiều cao Section ban đầu được nở theo nội dung; giữ mép/collision guard và Undo/Redo.
Test Lab nguồn [4447](http://127.0.0.1:4447):
\`node scripts/test-lab/lp-free-axis-resize-server.cjs\`; đặt \`$env:TEST_LAB_PORT='4447'\`.
\`lp-axis-ui\`7, \`lp-axis-regression\`18 và \`lp-flatsome-typecheck\`1 đều PASS + cleanup PASS.
Test Lab production [4448](http://127.0.0.1:4448):
\`node scripts/test-lab/lp-free-axis-resize-deploy-server.cjs\`; đặt \`$env:TEST_LAB_PORT='4448'\`.
\`lp-axis-build\`1, \`lp-axis-candidate\`26, \`lp-axis-deploy\`1, \`lp-axis-local\`26
đều PASS + cleanup PASS. Dùng official CLI \`node scripts/test-lab/run.cjs <suite>\`.
Chỉ overlay hai module Builder lên snapshot đang được nghiệm thu. API và ${p.protectedServices} dịch vụ
khác, env/mount/port/network Web giữ nguyên. Không ghi/restore DB; UI dùng API/auth/autosave fixture.
Giữ nguyên lịch sử FAILED/hiệu chỉnh test draft. Không nhận các oracle cũ khóa tỷ lệ/giữ số dòng
CR03/04, WR01..04 là đã chạy/PASS theo contract mới; không nhận toàn bộ test design hoặc OAuth thật.
[Báo cáo, runID, input/expected/actual, giới hạn](../../docs/reports/landing-page-free-axis-resize/REPORT.md).

`;
const f=path.join(root,'scripts/test-lab/README.md'),s=fs.readFileSync(f,'utf8');assert(!s.includes('### Landing Page — resize độc lập rộng/hẹp/cao/thấp'));fs.writeFileSync(f,text+s);console.log('Added verified release to Test Lab README');
