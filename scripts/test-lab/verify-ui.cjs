require('../helpers/security-regression-harness.cjs');
const {chromium}=require('playwright');const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const origin='http://127.0.0.1:4318';
async function main(){
 const browser=await chromium.launch({headless:true,executablePath:path.join(process.env.LOCALAPPDATA,'ms-playwright/chromium-1217/chrome-win64/chrome.exe')});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1050}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin);await page.getByRole('heading',{name:'Nhìn rõ từng bước kiểm thử.'}).waitFor();
  await page.locator('[data-suite="unit-5-9"]').click();
  let report;
  for(let i=0;i<120;i++){const s=await page.request.get(origin+'/api/state').then(r=>r.json());const r=s.runs.find(r=>r.suite==='unit-5-9');if(r&&r.status!=='RUNNING'){report=await page.request.get(origin+'/api/runs/'+r.id).then(r=>r.json());break;}await page.waitForTimeout(500);}
  assert.equal(report?.status,'PASS');assert.equal(report.cleanup,'PASS');assert.equal(report.events.filter(e=>e.type==='case-end').length,17);
  await page.getByRole('button',{name:'Danh mục 618 case thiết kế'}).click();await page.locator('#designList > details').first().waitFor();assert.equal(await page.locator('#designList > details').count(),618);
  await page.locator('#search').fill('TC-003-001');assert.ok(await page.locator('#designList > details').count()>0);
  await page.getByRole('button',{name:'Chạy và xem kết quả'}).click();
  const first=page.locator('details[data-case]').first();await first.locator(':scope > summary').click();await first.locator('.columns').first().waitFor();
  await page.screenshot({path:path.resolve('tmp/test-lab-preview.png')});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({browserErrors:errors,designCases:618,unitCases:17,status:report.status,cleanup:report.cleanup,screenshot:'tmp/test-lab-preview.png'}));
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
