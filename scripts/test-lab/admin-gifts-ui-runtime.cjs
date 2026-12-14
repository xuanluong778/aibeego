const {execFileSync}=require('child_process'),assert=require('assert/strict');
const docker=args=>execFileSync('docker',args,{encoding:'utf8',windowsHide:true,timeout:60000,stdio:['ignore','pipe','pipe']}).trim();
module.exports=async function(id,deployed){
 const label='aibeego.gift-ui-runtime='+id,name='gift-ui-'+id,origin=deployed?'http://127.0.0.1:8080':'http://127.0.0.1:4343';
 const alive=async()=>{try{return(await fetch(origin+'/login',{signal:AbortSignal.timeout(1000)})).status===200}catch{return false}};
 const baseline=await alive();assert.equal(baseline,deployed,'Candidate port must be unused / deployed URL must be available');
 async function close(){const ids=docker(['ps','-aq','--filter','label='+label]).split(/\s+/).filter(Boolean);if(ids.length)docker(['rm','-f',...ids]);const nets=docker(['network','ls','-q','--filter','label='+label]).split(/\s+/).filter(Boolean);if(nets.length)docker(['network','rm',...nets]);const actual={containers:docker(['ps','-aq','--filter','label='+label]),networks:docker(['network','ls','-q','--filter','label='+label]),portOpen:await alive()};assert.deepEqual(actual,{containers:'',networks:'',portOpen:baseline});return actual}
 try{if(!deployed){docker(['network','create','--label',label,name]);docker(['run','-d','--name',name,'--label',label,'--network',name,'-p','127.0.0.1:4343:3000','-e','API_INTERNAL_URL=http://127.0.0.1:9','aibeego-web:admin-gifts-20261214-local'])}let ready=false;for(let i=0;i<40;i++){if(await alive()){ready=true;break}await new Promise(r=>setTimeout(r,500))}assert.ok(ready,'Compiled UI not ready');return{origin,close}}catch(e){await close();throw e}
};
