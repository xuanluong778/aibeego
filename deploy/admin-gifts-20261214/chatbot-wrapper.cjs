(()=>{const C=exports.ChatbotCskhService,d=require('@marketingspa/database'),{ForbiddenException}=require('@nestjs/common');const find=C.prototype.findBotPublic,usage=C.prototype.getUsageSnapshot;
async function check(self,org){try{await d.assertGiftProductFeature(self.prisma,org,'chatbot_cskh')}catch(e){if(e instanceof d.PlanPolicyError)throw new ForbiddenException({code:e.code,message:e.message});throw e}}
C.prototype.findBotPublic=async function(){const bot=await find.apply(this,arguments);if(bot)await check(this,bot.organizationId);return bot};
C.prototype.getUsageSnapshot=async function(org){await check(this,org);return usage.apply(this,arguments)};})();
