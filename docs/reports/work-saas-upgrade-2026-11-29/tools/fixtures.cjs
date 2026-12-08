const {randomUUID}=require('crypto');
module.exports.fixture=async function(db){
 if(!process.env.DATABASE_URL?.includes('aibeego-work-qa-db-20261128'))throw Error('QA database required');
 const org=await db.organization.create({data:{name:'Work SaaS QA',slug:'work-saas-'+randomUUID()}});
 const plan=await db.subscriptionPlan.upsert({where:{code:'abg-pro-1m'},create:{code:'abg-pro-1m',name:'Pro QA',priceMonthly:0},update:{}});
 await db.subscription.create({data:{organizationId:org.id,planId:plan.id,status:'ACTIVE',currentPeriodStart:new Date(Date.now()-60000),currentPeriodEnd:new Date(Date.now()+86400000)}});
 const ownerRole=await db.role.create({data:{organizationId:org.id,code:'OWNER',name:'Owner'}}),memberRole=await db.role.create({data:{organizationId:org.id,code:'WORK_MEMBER',name:'Member'}});
 async function user(name,owner=false){const e=await db.employee.create({data:{organizationId:org.id,name,email:randomUUID()+'@qa.invalid'}}),u=await db.user.create({data:{organizationId:org.id,roleId:owner?ownerRole.id:memberRole.id,employeeId:e.id,name,email:e.email,emailVerifiedAt:new Date(),accountScope:owner?'FULL':'WORK_ONLY'}});if(!owner)await db.organizationMembership.create({data:{organizationId:org.id,userId:u.id,employeeId:e.id}});return {...u,role:owner?'OWNER':'WORK_MEMBER',permissions:['work.project.read','work.task.read','work.task.write']};}
 const owner=await user('Owner',true),editor=await user('Editor'),viewer=await user('Viewer'),reviewer=await user('Reviewer');
 const project=await db.workProject.create({data:{organizationId:org.id,name:'Work QA project',ownerUserId:owner.id,createdById:owner.employeeId,columns:{create:[['NEW',0],['ASSIGNED',1],['IN_PROGRESS',2],['PENDING_REVIEW',3],['NEEDS_FIX',4],['DONE',5],['PAUSED',6]].map(([key,sortOrder])=>({key,name:key,sortOrder}))}},include:{columns:true}});
 const task=await db.workTask.create({data:{organizationId:org.id,projectId:project.id,columnId:project.columns.find(c=>c.key==='IN_PROGRESS').id,title:'Work SaaS QA task',ownerUserId:owner.id,createdById:owner.employeeId,assignerId:owner.employeeId,assignees:{create:{employeeId:editor.employeeId}}}});
 await db.workTaskAccess.createMany({data:[{organizationId:org.id,taskId:task.id,userId:viewer.id,source:'MANUAL',level:'VIEW'},{organizationId:org.id,taskId:task.id,userId:editor.id,source:'MANUAL',level:'EDIT'}]});
 return {org,owner,editor,viewer,reviewer,project,task,user};
};
