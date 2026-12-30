// Executed in a short-lived isolated API image or in the authorized API process.
// N is the verified compiled pure normalizer; no service credentials are logged.
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const {PrismaClient}=require('@marketingspa/database');
const stable=value=>JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
const hash=v=>crypto.createHash('sha256').update(stable(v)).digest('hex');
const select={id:true,slug:true,name:true,definition:true,publishedDefinition:true,publishStatus:true,updatedAt:true,tags:true,isSystem:true};
const normalize=value=>{
 const spec=value?.spec||value;assert(Array.isArray(spec?.blocks),'Template is not a spec');
 const next=N.stampCanonicalTemplateLpRows(spec);
 for(const b of next.blocks.filter(b=>!b.sectionPlacement)){const rows=N.readSectionLpRows(b);assert(rows.length,'Missing hierarchy');assert(N.validateLpRowsStrict(rows).ok,'Invalid hierarchy: '+b.id);}
 const strip=p=>{const x=structuredClone(p);for(const b of x.blocks){if(b.style){delete b.style.lpRows;if(!Object.keys(b.style).length)delete b.style;}}return x;};
 assert.equal(hash(strip(spec)),hash(strip(next)),'Normalization changed content');
 assert.equal(hash(N.stampCanonicalTemplateLpRows(next)),hash(next),'Non-idempotent normalizer');
 return value?.spec?{...value,spec:next}:next;
};
const pages=async tx=>(await tx.$queryRawUnsafe(`SELECT count(*)::int AS count, md5(coalesce(string_agg(md5(to_jsonb(p)::text), '' ORDER BY id),'')) AS digest FROM landing_pages p`))[0];
const otherTemplates=async tx=>(await tx.$queryRawUnsafe(`SELECT count(*)::int AS count, md5(coalesce(string_agg(md5(to_jsonb(t)::text), '' ORDER BY id),'')) AS digest FROM landing_page_templates t WHERE NOT (is_system = true AND tags @> ARRAY['pack:managed']::text[])`))[0];
async function snapshot(p){return p.$transaction(async tx=>{const ro=await tx.$queryRawUnsafe("SELECT set_config('transaction_read_only','on',true) AS mode");assert.equal(ro[0].mode,'on','Backup transaction must be read only');return {at:new Date().toISOString(),templates:await tx.landingPageTemplate.findMany({where:{isSystem:true,tags:{has:'pack:managed'}},orderBy:{slug:'asc'},select}),protectedPages:await pages(tx),protectedTemplates:await otherTemplates(tx)};},{timeout:60000});}
module.exports=async function task(payload){const p=new PrismaClient();try{
 if(payload.mode==='seed'){
  await p.$executeRawUnsafe('CREATE TABLE landing_page_templates (id text PRIMARY KEY, slug text NOT NULL, name text NOT NULL, definition jsonb NOT NULL, published_definition jsonb, publish_status text NOT NULL, updated_at timestamp(3) NOT NULL, tags text[] NOT NULL, is_system boolean NOT NULL)');
  await p.$executeRawUnsafe('CREATE TABLE landing_pages (id text PRIMARY KEY, draft_spec jsonb, published_spec jsonb, status text, updated_at timestamp(3))');
  await p.$executeRawUnsafe('INSERT INTO landing_pages VALUES ($1,$2::jsonb,$3::jsonb,$4,now())','user-page-keep',JSON.stringify({headline:'Không đổi bản nháp'}),JSON.stringify({headline:'Không đổi trang public'}),'PUBLISHED');
  const seeded=await p.$executeRawUnsafe(`INSERT INTO landing_page_templates
    SELECT id,slug,name,definition,"publishedDefinition","publishStatus","updatedAt"::timestamp,
      ARRAY(SELECT jsonb_array_elements_text(tags)),true
    FROM jsonb_to_recordset($1::jsonb) AS x(id text,slug text,name text,definition jsonb,
      "publishedDefinition" jsonb,"publishStatus" text,"updatedAt" text,tags jsonb,"isSystem" boolean)`,JSON.stringify(payload.templates));
  assert.equal(seeded,payload.templates.length,'All fixture records must be seeded');
  await p.$executeRawUnsafe('INSERT INTO landing_page_templates VALUES ($1,$2,$3,$4::jsonb,$5::jsonb,$6,now(),$7::text[],$8)','tenant-template-keep','tenant-template-keep','Template khách giữ nguyên',JSON.stringify({version:1,blocks:[]}),null,'PUBLISHED',[],false);
  return await snapshot(p);
 }
 if(payload.mode==='backup')return await snapshot(p);
 assert(['apply','rollback'].includes(payload.mode));
 const backup=payload.backup;assert.equal(backup.templates.length,200,'Expected exactly200 managed templates');
 const current=await snapshot(p);assert.deepEqual(current.protectedPages,backup.protectedPages,'User pages changed before migration');
 assert.deepEqual(current.protectedTemplates,backup.protectedTemplates,'Non-managed templates changed before migration');
 const byId=new Map(current.templates.map(r=>[r.id,r]));
 await p.$transaction(async tx=>{
  for(const original of backup.templates){
   const live=byId.get(original.id);assert(live,'Managed template disappeared');
   const expected=payload.mode==='apply'?original:payload.after.templates.find(r=>r.id===original.id);assert(expected);
   assert.equal(hash(live.definition),hash(expected.definition),'Template changed concurrently: '+original.slug);
   assert.equal(hash(live.publishedDefinition),hash(expected.publishedDefinition),'Published template changed concurrently: '+original.slug);
   assert.equal(new Date(live.updatedAt).toISOString(),new Date(expected.updatedAt).toISOString(),'Template version changed: '+original.slug);
   const definition=payload.mode==='apply'?normalize(original.definition):original.definition;
   const published=original.publishedDefinition===null?null:payload.mode==='apply'?normalize(original.publishedDefinition):original.publishedDefinition;
   const data={definition,...(published===null?{}:{publishedDefinition:published}),...(payload.mode==='rollback'?{updatedAt:new Date(original.updatedAt)}:{})};
   const updated=await tx.landingPageTemplate.updateMany({where:{id:original.id,isSystem:true,tags:{has:'pack:managed'},updatedAt:new Date(expected.updatedAt),definition:{equals:expected.definition}},data});
   assert.equal(updated.count,1,'CAS failed: '+original.slug);
  }
  assert.deepEqual(await pages(tx),backup.protectedPages,'User pages changed in transaction');
  assert.deepEqual(await otherTemplates(tx),backup.protectedTemplates,'Non-managed templates changed in transaction');
 },{maxWait:10000,timeout:90000});
 const after=await snapshot(p);assert.deepEqual(after.protectedPages,backup.protectedPages,'User pages changed after migration');
 assert.deepEqual(after.protectedTemplates,backup.protectedTemplates,'Non-managed templates changed after migration');
 for(const original of backup.templates){const r=after.templates.find(t=>t.id===original.id);assert(r);assert.equal(hash(r.definition),hash(payload.mode==='apply'?normalize(original.definition):original.definition));assert.equal(hash(r.publishedDefinition),hash(original.publishedDefinition===null?null:payload.mode==='apply'?normalize(original.publishedDefinition):original.publishedDefinition));}
 return after;
}finally{await p.$disconnect();}};
