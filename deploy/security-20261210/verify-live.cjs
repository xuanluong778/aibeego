// Read-only verification of the public release. No login or business writes.
require('../../scripts/helpers/security-regression-harness.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const out=path.resolve(__dirname,'../../tmp/security-release-20261210');
async function main(){
  const state=JSON.parse(fs.readFileSync(path.join(out,'deployment-status.json')));
  assert.equal(state.phase,'complete');
  const browser=await chromium.launch({headless:true,executablePath:path.join(process.env.LOCALAPPDATA,'ms-playwright/chromium-1217/chrome-win64/chrome.exe')});
  try{
    const context=await browser.newContext();
    await context.route('**/*',route=>{
      const u=new URL(route.request().url());
      return u.origin==='https://aibeego.com'||['data:','blob:'].includes(u.protocol)?route.continue():route.abort('blockedbyclient');
    });
    const page=await context.newPage(),errors=[],assetFailures=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.url().includes('/_next/static/')&&r.status()!==200)assetFailures.push({url:r.url(),status:r.status()});});
    const response=await page.goto('https://aibeego.com/login',{waitUntil:'networkidle'});
    assert.equal(response.status(),200);
    await page.locator('#email:enabled').waitFor();
    await page.locator('#password:enabled').waitFor();
    const assets=await page.locator('script[src*="/_next/static/"]').evaluateAll(nodes=>nodes.map(n=>n.src));
    assert.ok(assets.length>=5);assert.deepEqual(assetFailures,[]);assert.deepEqual(errors,[]);
    await page.screenshot({path:path.join(out,'live-login.png'),fullPage:true});
    const report={release:state.release,loginStatus:response.status(),hydratedLoginForm:true,staticScriptCount:assets.length,staticAssetFailures:assetFailures,uncaughtBrowserErrors:errors,credentialsSubmitted:false};
    fs.writeFileSync(path.join(out,'live-browser-report.json'),JSON.stringify(report,null,2));
    console.log(JSON.stringify(report));
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
