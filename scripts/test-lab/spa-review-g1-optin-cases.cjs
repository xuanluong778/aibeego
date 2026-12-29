const assert=require('node:assert/strict'),{isDeepStrictEqual}=require('node:util');
module.exports=async h=>{
 h.layer='Actual LandingPagesController/LandingPagesService/TenantGuard/PermissionsGuard/ValidationPipe + PG16 tmpfs + Redis7; G1 org-scoped LP Spa opt-in.';
 const{step,run}=await require('./landing-page-phase2-http-utils.cjs')(h);

 await run('SP1-G1-OPTIN-01','Mặc định tắt cho mọi tổ chức và không suy từ tên hoặc industry',{orgs:[h.ORG_A,h.ORG_B]},async()=>{
  await h.prisma.organization.update({where:{id:h.ORG_A},data:{name:'Thẩm mỹ viện Spa Luxury QA'}});
  const patchProf=await h.httpReq('PATCH','/landing-pages/business-profile',{actor:'ORG_A_OWNER',body:{industry:'spa',brandName:'Spa Luxury QA'}});
  const expA=await h.httpReq('GET','/landing-pages/spa-experience',{actor:'ORG_A_OWNER'});
  const expB=await h.httpReq('GET','/landing-pages/spa-experience',{actor:'ORG_B_OWNER'});
  const ovA=await h.httpReq('GET','/landing-pages/overview',{actor:'ORG_A_OWNER'});
  await step('Mặc định OFF kể cả khi tên Org hoặc BusinessProfile.industry = spa',{profileStatus:patchProf.status,industry:'spa'},{expAHttp:200,aEnabled:false,aMode:'ai',aCat:'',aScope:'landing-pages',expBHttp:200,bEnabled:false,ovFlag:false},()=>({
   expAHttp:expA.status,
   aEnabled:expA.body.spaExperienceEnabled,
   aMode:expA.body.defaultCreateMode,
   aCat:expA.body.defaultTemplateCategory,
   aScope:expA.body.scope,
   expBHttp:expB.status,
   bEnabled:expB.body.spaExperienceEnabled,
   ovFlag:ovA.body.spaExperienceEnabled
  }));
 });

 await run('SP1-G1-OPTIN-02','Quyền settings.manage, TenantGuard và validation DTO cho /landing-pages/spa-experience',{actors:['ORG_A_NONE','ORG_A_VIEWER','ORG_A_EDITOR','ORG_A_OWNER']},async()=>{
  const noneGet=await h.httpReq('GET','/landing-pages/spa-experience',{actor:'ORG_A_NONE'});
  const viewerPatch=await h.httpReq('PATCH','/landing-pages/spa-experience',{actor:'ORG_A_VIEWER',body:{enabled:true}});
  const editorPatch=await h.httpReq('PATCH','/landing-pages/spa-experience',{actor:'ORG_A_EDITOR',body:{enabled:true}});
  const crossTenantPatch=await h.httpReq('PATCH','/landing-pages/spa-experience?organizationId='+h.ORG_B,{actor:'ORG_A_OWNER',body:{enabled:true}});
  const invalidDto=await h.httpReq('PATCH','/landing-pages/spa-experience',{actor:'ORG_A_OWNER',body:{enabled:'yes'}});
  const aRow=await h.prisma.organization.findUnique({where:{id:h.ORG_A},select:{lpSpaExperienceEnabled:true}});
  const bRow=await h.prisma.organization.findUnique({where:{id:h.ORG_B},select:{lpSpaExperienceEnabled:true}});
  await step('Từ chối thiếu quyền (403), cross-tenant (403) và payload sai kiểu (400)',{checks:['noneGet','viewerPatch','editorPatch','crossTenant','invalidDto']},{noneGet:403,viewerPatch:403,editorPatch:403,crossTenant:403,invalidDto:400,aDb:false,bDb:false},()=>({
   noneGet:noneGet.status,
   viewerPatch:viewerPatch.status,
   editorPatch:editorPatch.status,
   crossTenant:crossTenantPatch.status,
   invalidDto:invalidDto.status,
   aDb:aRow?.lpSpaExperienceEnabled,
   bDb:bRow?.lpSpaExperienceEnabled
  }));
 });

 await run('SP1-G1-OPTIN-03','Bật/tắt chỉ tác động đúng Org A trong phạm vi LP, giữ nguyên trang cũ và Org B',{toggleSequence:[true,false]},async()=>{
  const pageA=await h.createAndSave('ORG_A_OWNER','LP-A-OLD native',true,'lp-a-old-g1');
  const pageB=await h.createAndSave('ORG_B_OWNER','LP-B-OLD html',true,'lp-b-old-g1');
  const beforeA=await h.prisma.landingPage.findUnique({where:{id:pageA.id}});
  const beforeB=await h.prisma.landingPage.findUnique({where:{id:pageB.id}});
  const leadA=await h.prisma.lead.create({data:{organizationId:h.ORG_A,name:'QA Lead G1',phone:'0900000011',landingPageId:pageA.id}});
  const roleBId='88888888-8888-4888-8888-8888888888b1';
  await h.prisma.role.create({data:{id:roleBId,organizationId:h.ORG_B,code:'OWNER',name:'QA Owner B'}});
  await h.prisma.user.create({data:{id:h.USER_B,organizationId:h.ORG_B,roleId:roleBId,name:'Reviewer B',email:'rev-b-g1@example.test',passwordHash:'$2a$04$qa',emailVerifiedAt:new Date()}});
  const fbConnB=await h.prisma.autoPostFacebookConnection.create({data:{userId:h.USER_B,organizationId:h.ORG_B,encryptedAccessToken:'enc-g1-b',facebookUserId:'880000000000001',facebookUserName:'Reviewer G1',status:'CONNECTED',scopes:['pages_manage_posts']}});

  const onRes=await h.httpReq('PATCH','/landing-pages/spa-experience',{actor:'ORG_A_OWNER',body:{enabled:true}});
  const expBAfterOn=await h.httpReq('GET','/landing-pages/spa-experience',{actor:'ORG_B_OWNER'});
  const ovAOn=await h.httpReq('GET','/landing-pages/overview',{actor:'ORG_A_OWNER'});
  // Create a new page while Spa opt-in is active, then turn opt-in back OFF
  const newPageA=await h.createAndSave('ORG_A_OWNER','LP-A-NEW spa',false,'lp-a-new-g1');
  const offRes=await h.httpReq('PATCH','/landing-pages/spa-experience',{actor:'ORG_A_OWNER',body:{enabled:false}});
  const newPageAfterOff=await h.prisma.landingPage.findUnique({where:{id:newPageA.id}});
  const leadAfterOff=await h.prisma.lead.findUnique({where:{id:leadA.id}});
  const fbConnAfterOff=await h.prisma.autoPostFacebookConnection.findUnique({where:{id:fbConnB.id}});

  await step('Opt-in chỉ đổi cờ Org A; Org B, trang cũ, lead và FB connection giữ nguyên kể cả sau khi tắt lại',{orgA:h.ORG_A,orgB:h.ORG_B},{onHttp:200,onEnabled:true,onMode:'template',onCat:'spa',ovASpa:true,bRemainsOff:true,oldAUnchanged:true,oldBUnchanged:true,offHttp:200,offEnabled:false,newPagePreserved:true,leadPreserved:true,fbConnPreserved:true},async()=>({
   onHttp:onRes.status,
   onEnabled:onRes.body.spaExperienceEnabled,
   onMode:onRes.body.defaultCreateMode,
   onCat:onRes.body.defaultTemplateCategory,
   ovASpa:ovAOn.body.spaExperienceEnabled,
   bRemainsOff:expBAfterOn.body.spaExperienceEnabled===false&&expBAfterOn.body.defaultCreateMode==='ai',
   oldAUnchanged:isDeepStrictEqual(beforeA,await h.prisma.landingPage.findUnique({where:{id:pageA.id}})),
   oldBUnchanged:isDeepStrictEqual(beforeB,await h.prisma.landingPage.findUnique({where:{id:pageB.id}})),
   offHttp:offRes.status,
   offEnabled:offRes.body.spaExperienceEnabled,
   newPagePreserved:Boolean(newPageAfterOff&&newPageAfterOff.id===newPageA.id),
   leadPreserved:Boolean(leadAfterOff&&leadAfterOff.id===leadA.id),
   fbConnPreserved:Boolean(fbConnAfterOff&&fbConnAfterOff.id===fbConnB.id&&fbConnAfterOff.status==='CONNECTED')
  }));

  await h.prisma.autoPostFacebookConnection.deleteMany({where:{id:fbConnB.id}});
  await h.prisma.user.deleteMany({where:{id:h.USER_B}});
  await h.prisma.role.deleteMany({where:{id:roleBId}});
  await h.prisma.businessProfile.deleteMany({where:{organizationId:h.ORG_A}});
 });
};
