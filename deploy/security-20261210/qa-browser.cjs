// Browser acceptance against disposable fixtures; external requests are blocked.
require('../../scripts/helpers/security-regression-harness.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const out=path.resolve(__dirname,'../../tmp/security-release-20261210');
const qa=JSON.parse(fs.readFileSync(path.join(out,'qa-state.json')));
const integration=JSON.parse(fs.readFileSync(path.join(out,'qa-integration-report.json')));
const origin=`http://localhost:${qa.webPort}`;
assert.equal(qa.webPort,18041);
const results=[], errors=[], blocked=[];
async function main(){
  const executablePath=path.join(process.env.LOCALAPPDATA,'ms-playwright/chromium-1217/chrome-win64/chrome.exe');
  const browser=await chromium.launch({headless:true,executablePath});
  try{
    const context=await browser.newContext({acceptDownloads:true});
    await context.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.origin===origin||['data:','blob:'].includes(url.protocol))return route.continue();
      blocked.push(url.origin);return route.abort('blockedbyclient');
    });
    const page=await context.newPage();
    page.on('pageerror',error=>errors.push(error.message));
    const lp=await page.goto(origin+'/p/'+integration.fixtures.slug,{waitUntil:'networkidle'});
    assert.equal(lp.status(),200);
    assert.match(await page.title(),/QA public page/);
    assert.match(await page.locator('body').innerText(),/Security release fixture/);
    results.push({name:'Public landing page renders through real Next server and QA API',status:'PASS'});
    const login=await page.goto(origin+'/login',{waitUntil:'networkidle'});assert.equal(login.status(),200);
    await page.locator('#email').fill(integration.fixtures.ownerEmail);
    await page.locator('#password').fill('Fixture-only-password-7!');
    const responsePromise=page.waitForResponse(r=>r.url()===origin+'/api/v1/auth/login'&&r.request().method()==='POST');
    await page.locator('form button[type=submit]').click();
    const response=await responsePromise;assert.ok(response.ok());
    await page.waitForURL('**/overview');
    await page.locator('main').waitFor({state:'visible'});
    results.push({name:'Real UI login reaches authenticated app',status:'PASS'});
    const detailPromise=page.waitForResponse(r=>r.url()===origin+'/api/v1/hrm/employees/'+integration.fixtures.employeeId);
    await page.goto(origin+'/hrm/employees/'+integration.fixtures.employeeId,{waitUntil:'networkidle'});
    const detail=await detailPromise;assert.equal(detail.status(),200);
    const body=await detail.json();assert.equal(body.user.passwordHash,undefined);assert.equal(body.user.googleSub,undefined);
    await page.getByRole('tab',{name:'Tài liệu',exact:true}).click();
    await page.getByText('QA browser document',{exact:true}).waitFor();
    const downloadPromise=page.waitForEvent('download');
    const fileResponsePromise=page.waitForResponse(r=>r.url()===origin+'/api/v1/hrm/documents/'+integration.fixtures.browserDocumentId+'/download');
    await page.getByRole('button',{name:'Tải file',exact:true}).click();
    const download=await downloadPromise;const fileResponse=await fileResponsePromise;
    assert.equal(fileResponse.status(),200);
    const filename=await download.path();assert.equal(fs.readFileSync(filename,'utf8'),'private browser fixture');
    results.push({name:'HR document downloads through authenticated UI with exact bytes',status:'PASS'});
    assert.deepEqual(errors,[]);
    results.push({name:'No uncaught browser errors on checked pages',status:'PASS'});
    await page.screenshot({path:path.join(out,'qa-browser.png'),fullPage:true});
    const web=JSON.parse(execFileSync('docker',['inspect',qa.containers.web],{encoding:'utf8'}))[0];
    const report={passed:results.length,results,webImageId:web.Image,externalRequestsBlocked:[...new Set(blocked)],productionDataUsed:false};
    fs.writeFileSync(path.join(out,'qa-browser-report.json'),JSON.stringify(report,null,2));
    console.log(JSON.stringify(report));
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error.stack);process.exitCode=1;});
