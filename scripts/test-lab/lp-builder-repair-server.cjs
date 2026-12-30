const fs=require('fs'),path=require('path'),root=path.resolve(__dirname,'../..');const evidence=require('./evidence.cjs');evidence.atomic=require('./lp-canonical-rows/atomic.cjs')(evidence.atomic,path.join(root,'tmp/test-lab-lp-builder-repair'));const suites=[
{id:'lp-fix1-source',title:'Builder lỗi1 · Cột khóa',kind:'ui',count:4,worker:'lp-builder-repair-123/source-worker.cjs',runtime:'--fix=1'},
{id:'lp-fix1-ui',title:'Builder lỗi1 · UI preset/Undo',kind:'ui',count:2,worker:'lp-builder-repair-123/ui-worker.cjs',runtime:'--fix=1'},
{id:'lp-fix2-source',title:'Builder lỗi2 · Merge order',kind:'ui',count:3,worker:'lp-builder-repair-123/source-worker.cjs',runtime:'--fix=2'},
{id:'lp-fix2-ui',title:'Builder lỗi2 · Merge/Undo/reload UI',kind:'ui',count:1,worker:'lp-builder-repair-123/ui-worker.cjs',runtime:'--fix=2'},
{id:'lp-fix3-ui',title:'Builder lỗi3 · Resize original oracle',kind:'ui',count:1,worker:'lp-builder-repair-123/ui-worker.cjs',runtime:'--fix=3'},
{id:'lp-flatsome-typecheck',title:'TypeScript noEmit Builder/Shared',kind:'unit',count:1,worker:'lp-flatsome-ux-typecheck-worker.cjs'},
...['compile','directional'].map((id,i)=>({id:'lp-rows-'+id,title:'Shared '+id,kind:'unit',count:i?8:1,worker:'lp-canonical-rows/worker.cjs'})),
...['flatsome','layout','native'].map((id,i)=>({id:'lp-repair-'+id+'-ui',title:'Hồi quy '+id,kind:'ui',count:[8,7,4][i],worker:'lp-canonical-rows/ui-worker.cjs',runtime:id})),
{id:'lp-rows-catalog',title:'Catalog200/100/Blank',kind:'ui',count:4,worker:'lp-canonical-rows/catalog-worker.cjs'}];
require('./lab-server.cjs').createLab({root,port:4440,output:path.join(root,'tmp/test-lab-lp-builder-repair'),suites}).listen().then(console.log).catch(e=>{console.error(e.message);process.exitCode=1;});
