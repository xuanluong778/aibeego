const assert=require('node:assert/strict');
const {createRequire}=require('node:module');
const deps=createRequire('/app/packages/database/package.json');
const esbuild=createRequire(deps.resolve('tsx'))('esbuild');
module.exports=async S=>{
  let active;
  const emit=e=>console.log('P0_EVENT '+JSON.stringify({caseId:active,...e}));
  async function step(title,input,expected,fn){let actual;try{actual=await fn();assert.deepEqual(actual,expected);emit({type:'assertion',title,input,expected,actual,status:'PASS'});}catch(e){emit({type:'assertion',title,input,expected,actual:actual??e.message,status:'FAILED'});throw e;}}
  async function test(id,title,fn){active=id;emit({type:'case-start',id,title,input:{brand:'Sương Spa',service:'Điêu khắc chân mày 3D'},layer:'Actual shared and AI service, mock provider, network none'});try{await fn();emit({type:'case-end',status:'PASS'});}catch(e){emit({type:'case-end',status:'FAILED',error:e.stack});throw e;}}
  const brief=S.normalizeTemplateContentBrief({brandName:'Sương Spa',productName:'Điêu khắc chân mày 3D',description:'Tư vấn dáng chân mày hài hòa với khuôn mặt tại Sương Spa.',targetCustomer:'Khách tìm hiểu dáng chân mày.',goal:'consult',imageIds:[]});
  const slot={id:'hero::headline',blockId:'hero',blockType:'Hero',field:'headline',role:'headline',kind:'text',maxLength:90,current:'Học SEO',locked:false};
  const text='Tìm dáng chân mày phù hợp cùng Sương Spa';
  const validate=(p,b=brief,s=slot)=>S.validateTemplateContentProposals({proposals:[{slotId:s.id,status:'ready',text,...p}]},[s],b)[0];
  const bad=p=>validate(p).validationIssue==='AI_EVIDENCE_INVALID';
  await test('EVD-01','ID dữ kiện resolve exact quote, không có Outline làm chứng cứ',async()=>{
    await step('Catalog trường xác nhận và ID hợp lệ',{factIds:['brief.brandName','brief.description']},{catalogBrand:'Sương Spa',noOutline:true,source:'ai',evidence:['Sương Spa',brief.description]},()=>{
      const facts=S.templateContentEvidenceFacts(brief,slot);const r=validate({factIds:['brief.brandName','brief.description']});return{catalogBrand:facts.find(f=>f.id==='brief.brandName')?.text,noOutline:facts.every(f=>!/(?:goal|idea|question|outline)/i.test(f.id)),source:r.source,evidence:r.evidence};
    });
  });
  await test('EVD-02','Legacy quote vẫn strict, không strip label',async()=>{
    await step('Đúng/sai quote giữ nguyên oracle',{quotes:[brief.description,'description: '+brief.description,'Spa tư vấn dáng mày']},{exact:'ai',prefixRejected:true,paraphraseRejected:true,bothRejected:true},()=>({exact:validate({evidence:[brief.description]}).source,prefixRejected:bad({evidence:['description: '+brief.description]}),paraphraseRejected:bad({evidence:['Spa tư vấn dáng mày']}),bothRejected:bad({factIds:['brief.brandName'],evidence:['goal: consult']})}));
  });
  await test('EVD-03','Không nhận ID lạ, sai role hoặc schema',async()=>{
    await step('Danh tính và phạm vi dữ kiện',{ids:[['unknown'],['outline.idea'],[],[23],['brief.brandName','brief.brandName']]},{invalid:[true,true,true,true,true],courseBrandRejected:true,courseCurriculumAllowed:true},()=>{
      const course={...brief,productName:'Khóa học SEO',description:'Giới thiệu chương trình.',curriculum:'Nghiên cứu từ khóa'};const cs={...slot,blockType:'Features',role:'curriculum',field:'title',maxLength:80};
      return{invalid:[{factIds:['unknown']},{factIds:['outline.idea']},{factIds:[]},{factIds:[23]},{factIds:['brief.brandName','brief.brandName']}].map(bad),courseBrandRejected:validate({text:'Nghiên cứu từ khóa',factIds:['brief.brandName']},course,cs).source!=='ai',courseCurriculumAllowed:validate({text:'Nghiên cứu từ khóa',factIds:['brief.curriculum']},course,cs).source==='ai'};
    });
  });
  await test('EVD-04','ID thật không cho phép bịa claims/số hoặc đảo phủ định',async()=>{
    await step('Chống bịa không yếu đi',{texts:['Giảm 50% tại Sương Spa','Giá 800000đ','Chứng chỉ FDA','Cam kết không đau 100%']},{rejected:[true,true,true,true],negativeRejected:true},()=>({rejected:['Giảm 50% tại Sương Spa','Giá 800000đ','Chứng chỉ FDA','Cam kết không đau 100%'].map(text=>validate({text,factIds:['brief.description']}).source!=='ai'),negativeRejected:validate({text:'Có ưu đãi',factIds:['brief.description']},{...brief,description:'Không có ưu đãi.'}).source!=='ai'}));
  });
  await test('EVD-05','URL evidence đủ dài và role kiểm soát giữ nguyên',async()=>{
    const sourced={...brief,brandName:'Spa',sourceText:'Dịch vụ tư vấn dáng chân mày tại Spa theo nhu cầu khách hàng.'};
    await step('URL và readonly',{sourceText:sourced.sourceText},{sourceAllowed:true,shortRejected:true,legacyAllowed:true,lockedKept:true,controlled:true},()=>({sourceAllowed:validate({factIds:['brief.sourceText']},sourced).source==='ai',shortRejected:validate({factIds:['brief.brandName']},sourced).source!=='ai',legacyAllowed:validate({evidence:[sourced.sourceText]},sourced).source==='ai',lockedKept:validate({factIds:['brief.brandName']},brief,{...slot,locked:true}).source!=='ai',controlled:['price','policy','review','schedule','cta'].every(role=>validate({text:'Bịa giá 800000đ',factIds:['brief.brandName']},brief,{...slot,role}).source!=='ai')}));
  });
  await esbuild.build({entryPoints:['/workspace/apps/api/src/landing-pages/landing-page-ai.service.ts'],bundle:true,platform:'node',format:'cjs',outfile:'/output/evidence-service.cjs',nodePaths:['/app/apps/api/node_modules','/app/node_modules'],plugins:[{name:'evidence-source',setup(b){b.onResolve({filter:/^@marketingspa\/shared$/},()=>({path:'/output/shared.cjs',external:true}));b.onResolve({filter:/\.\.\/openai\/openai\.service/},()=>({path:'stub',namespace:'stub'}));b.onLoad({filter:/.*/,namespace:'stub'},()=>({contents:'exports.OpenAiService=class{};',loader:'js'}));}}],logLevel:'error'});
  const {LandingPageAiService}=require('/output/evidence-service.cjs');
  const other={...slot,id:'hero::subheadline',field:'subheadline',role:'description',maxLength:180};
  await test('EVD-06','Repair đúng slot evidence lỗi, giữ slot đã hợp lệ',async()=>{
    let calls=0;const prompts=[];
    const svc=new LandingPageAiService({isConfigured:()=>true,chatCompletion:async params=>{prompts.push(JSON.stringify(params.messages));calls++;return JSON.stringify({proposals:calls===1?[{slotId:slot.id,status:'ready',text,evidence:['description: '+brief.description]},{slotId:other.id,status:'ready',text:'Trao đổi mong muốn trước khi chọn dáng mày.',evidence:[brief.description]}]:[{slotId:slot.id,status:'ready',text,factIds:['brief.description']}]});}});
    const r=await svc.generateTemplateContent([slot,other],brief,[]);
    await step('Repair một lần, catalog có allowed IDs',{initialEvidence:'description: '+brief.description},{calls:2,repaired:true,validPreserved:true,catalogSent:true,repairIssueNamed:true},()=>({calls,repaired:r.proposals.find(p=>p.slotId===slot.id)?.source==='ai',validPreserved:r.proposals.find(p=>p.slotId===other.id)?.text==='Trao đổi mong muốn trước khi chọn dáng mày.',catalogSent:prompts[0].includes('brief.description')&&prompts[0].includes('allowedFactIds'),repairIssueNamed:prompts[1]?.includes('AI_EVIDENCE_INVALID')===true}));
  });
  await test('EVD-07','Repair sai/timeout không thành ai, schema và retry giới hạn',async()=>{
    let calls=0;const svc=new LandingPageAiService({isConfigured:()=>true,chatCompletion:async()=>{calls++;return JSON.stringify({proposals:[{slotId:slot.id,status:'ready',text,factIds:['outline.fake']}]});}});
    const r=await svc.generateTemplateContent([slot],brief,[]);
    let dup=false;try{S.validateTemplateContentProposals({proposals:[{slotId:slot.id},{slotId:slot.id}]},[slot,other],brief);}catch(e){dup=e.message==='AI_SLOT_ID';}
    let timeoutCalls=0;const tm=new LandingPageAiService({isConfigured:()=>true,chatCompletion:async()=>{timeoutCalls++;if(timeoutCalls===1)return JSON.stringify({proposals:[{slotId:slot.id,status:'ready',text,evidence:['idea: demo']}]});throw Error('timeout');}});
    const tr=await tm.generateTemplateContent([slot],brief,[]);
    await step('Fallback truthful, không retry vô hạn',{repair:'invalid-ID or timeout'},{calls:2,ai:false,diagnostic:'AI_EVIDENCE_INVALID',duplicateRejected:true,timeoutCalls:2,timeoutAi:false},()=>({calls,ai:r.proposals[0].source==='ai',diagnostic:r.proposals[0].validationIssue,duplicateRejected:dup,timeoutCalls,timeoutAi:tr.proposals[0].source==='ai'}));
    const many=Array.from({length:49},(_,i)=>({...slot,id:`block-${i}::headline`,blockId:`block-${i}`}));
    const realNow=Date.now;let clock=realNow(),budgetCalls=0;
    let budget;
    try {
      Date.now=()=>clock;
      const limited=new LandingPageAiService({isConfigured:()=>true,chatCompletion:async()=>{
        const start=budgetCalls++*24;clock+=80000;
        return JSON.stringify({proposals:many.slice(start,start+24).map(s=>({slotId:s.id,text,status:'ready',evidence:['idea: demo']}))});
      }});
      budget=await limited.generateTemplateContent(many,brief,[]);
    } finally {Date.now=realNow;}
    await step('Nhiều lô hết budget thì không repair hoặc gọi lô tiếp',{slots:49,budgetMs:85000,advancePerCallMs:80000,workers:2},{calls:2,lastBudgetExceeded:true,noAi:true},()=>({calls:budgetCalls,lastBudgetExceeded:budget.proposals.at(-1).validationIssue==='AI_TIME_BUDGET',noAi:budget.proposals.every(p=>p.source!=='ai')}));
    let diagnosticCalls=0;
    const diagnostic=new LandingPageAiService({isConfigured:()=>true,chatCompletion:async()=>{
      diagnosticCalls++;
      return JSON.stringify({proposals:[{slotId:slot.id,status:'ready',text:'Giảm giá 50%',...(diagnosticCalls===1?{evidence:['idea: demo']}:{factIds:['brief.description']})}]});
    }});
    const dr=await diagnostic.generateTemplateContent([slot],brief,[]);
    await step('Evidence được sửa nhưng claim sai phải báo lỗi text mới nhất',{initial:'AI_EVIDENCE_INVALID',repair:'valid fact ID with unsupported 50%'},{calls:2,ai:false,diagnostic:'AI_UNSUPPORTED_ASSERTION'},()=>({calls:diagnosticCalls,ai:dr.proposals[0].source==='ai',diagnostic:dr.proposals[0].validationIssue}));
  });
};
