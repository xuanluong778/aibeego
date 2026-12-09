// Executed inside the live API container. Test tokens never leave this process or get printed.
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {PrismaClient}=require('/app/node_modules/@marketingspa/database');
const planner=require('/app/node_modules/@marketingspa/shared/dist/business-goal-planner');
async function main(){
 const prisma=new PrismaClient();let scenarioId,organizationId;
 try{
  let user=await prisma.user.findFirst({where:{isActive:true,role:{code:'SUPER_ADMIN'}},select:{id:true,organizationId:true}});
  if(!user)user=await prisma.user.findFirst({where:{isActive:true,role:{code:'OWNER'}},select:{id:true,organizationId:true}});
  assert.ok(user,'An active administrator is needed for the authorized smoke test');organizationId=user.organizationId;
  const header=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url');
  const payload=Buffer.from(JSON.stringify({sub:user.id,iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+600})).toString('base64url');
  const body=header+'.'+payload;const token=body+'.'+crypto.createHmac('sha256',process.env.JWT_SECRET).update(body).digest('base64url');
  const request=async(endpoint,method='GET',data)=>{
   const response=await fetch('http://127.0.0.1:4000/api/v1'+endpoint,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(data===undefined?{}:{body:JSON.stringify(data)}),signal:AbortSignal.timeout(30000)});
   const result=await response.json();assert.ok(response.ok,endpoint+' HTTP '+response.status+': '+JSON.stringify(result).slice(0,300));return result;
  };
  await request('/auth/me');
  const plan=planner.sampleBusinessPlan('food','pho');
  const inputs={averageRevenuePerTransaction:50_000,currentTransactionCount:3_000,variableCostRate:40,fixedCost:60_000_000,leadConversionRate:0,targetProfit:30_000_000,planner:plan};
  const calc=await request('/business-goals/calculate','POST',inputs);
  assert.equal(calc.breakEvenRevenue,100_000_000);assert.equal(calc.netProfit,30_000_000);
  const saved=await request('/business-goals','POST',{...inputs,name:'[QA triển khai 20261208 — tự xóa]'});
  scenarioId=saved.id;assert.ok(scenarioId);assert.equal(saved.planner.industry,'pho');
  const loaded=await request('/business-goals/'+scenarioId);
  assert.equal(loaded.planner.dailyCapacity,120);assert.equal(Number(loaded.calculatedNetProfit),30_000_000);
  await request('/business-goals/'+scenarioId,'DELETE');scenarioId=null;
  const count=await prisma.businessGoalScenario.count();
  const report={status:'PASS',checks:['real JWT authentication','live calculation','save to VPS database','read planner metadata','delete test scenario'],scenarioCountAfter:count,token:'not persisted',testScenario:'removed'};
  fs.writeFileSync('/tmp/business-goals-live-smoke.json',JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));
 }finally{
  if(scenarioId)await prisma.businessGoalScenario.deleteMany({where:{id:scenarioId,organizationId}});
  await prisma.$disconnect();
 }
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
