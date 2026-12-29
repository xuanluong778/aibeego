const fs=require('fs'),path=require('path');
const from=path.join(__dirname,'../content-ads-landing-route');
for(const file of ['unit-worker.cjs'])fs.writeFileSync(path.join(__dirname,file),fs.readFileSync(path.join(from,file),'utf8').replaceAll('ads-landing-','ads-repair-').replaceAll('aibeego-ads-landing-','aibeego-ads-repair-'));
fs.copyFileSync(path.join(__dirname,'../../../apps/api/src/content-marketing/content-ads-studio/studio.optimize.ts'),path.join(__dirname,'../../../tmp/content-ads-rewrite-repair-20261229/studio.optimize.before.ts'));
