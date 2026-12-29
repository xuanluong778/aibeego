const {spawnSync}=require('node:child_process'),B=require('../spa-review-g0/baseline.cjs');
module.exports=()=>{
 const sql="BEGIN READ ONLY; SET LOCAL statement_timeout='5s'; SELECT json_build_object('draft',p.draft_spec,'published',p.published_spec,'templateId',p.template_id,'template',coalesce(t.published_definition,t.definition),'updatedAt',p.updated_at) FROM landing_pages p LEFT JOIN landing_page_templates t ON p.template_id=t.id WHERE p.id='2a68892a-e811-4647-a29c-600827b46cc8'; ROLLBACK;";
 const p=spawnSync('docker',['exec','-i','marketingspa-postgres','sh','-c','exec psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -X -qAt'],{input:sql,encoding:'utf8',windowsHide:true,timeout:15000});
 if(p.status!==0)throw Error('Read-only page query failed');const data=JSON.parse(p.stdout.trim());return{data,hash:B.sha(JSON.stringify(data))};
};
