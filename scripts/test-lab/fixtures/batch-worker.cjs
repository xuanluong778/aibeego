// Only used by Test Lab self-tests, with an isolated output directory and loopback server.
const mode=process.argv[2],delay=Number(process.argv[3]||0),emit=e=>process.stdout.write('LAB_EVENT '+JSON.stringify(e)+'\n');
if(mode==='logs'){
 process.stdout.write('ordinary output kept in full\npassword=never-save-this\npostgresql://qa:sensitive@fixture.invalid/qa\n');
 process.stderr.write('Error: Fixture failure\n'+('diagnostic line\n'.repeat(1000))+'FINAL-STACK-FRAME\nAuthorization: Bearer never-save-bearer\n');
 process.stdout.write('LAB_EVENT '+JSON.stringify({type:'observation',actual:{accessToken:'never-save-token',password:'never-save-password',safe:'quoted "text" password=private-part'},source:'fixture.ts:7:4'})+'\n');
}
if(mode==='malformed')process.stdout.write('LAB_EVENT {broken json\n');
setTimeout(()=>{
 emit({type:'case-start',id:'FIXTURE-1',title:'Fixture worker contract',input:{mode},expected:{status:200}});
 if(mode==='many')for(let i=0;i<12050;i++)emit({type:'observation',caseId:'FIXTURE-1',input:i,actual:i,expected:i});
 if(mode!=='no-assertion')emit({type:'assertion',caseId:'FIXTURE-1',status:mode==='fail'?'FAILED':'PASS',input:{mode},expected:200,actual:mode==='fail'?403:200,source:'fixture.ts:12:3'});
 emit({type:'case-end',caseId:'FIXTURE-1',status:mode==='fail'?'FAILED':'PASS'});
 // Deliberately no trailing newline: the runner must flush the last partial line.
 process.stdout.write('LAB_EVENT '+JSON.stringify({type:'cleanup',status:mode==='cleanup-fail'?'FAILED':'PASS',input:{fixture:'memory-only'},expected:{ownedResources:0},actual:{ownedResources:mode==='cleanup-fail'?1:0}}));
 if(mode==='logs'||mode==='fail')process.exitCode=1;
},delay);
