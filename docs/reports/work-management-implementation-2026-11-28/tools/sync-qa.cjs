const fs=require('fs'),path=require('path');
for(const rel of ['apps/api/src/work-management','apps/api/src/events/events.gateway.ts','packages/database/prisma/schema.prisma','apps/api/src/common/interfaces','apps/web/src/hooks/use-work-management.ts','apps/web/src/hooks/use-work-inbox.ts','apps/web/src/types/work-management.ts','apps/web/src/lib/api-client.ts','apps/web/src/lib/work-context.ts','apps/web/src/providers/realtime-provider.tsx','apps/web/src/app/(app)/layout.tsx','apps/web/src/components/layout/subscription-gate.tsx','apps/web/src/components/work-management','apps/web/src/components/layout/messages-header-icon.tsx','apps/web/src/app/(app)/work-management']) {
 const src='/workspace/'+rel,dst='/qa/'+rel;if(fs.existsSync(src))fs.cpSync(src,dst,{recursive:true});
}
