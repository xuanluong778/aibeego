const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{spawn}=require('child_process'),{context,emit}=require('./events.cjs');
const root=path.resolve(__dirname,'../..'),id=process.argv[2];assert.match(id,/^[a-f0-9]{12}$/);
const label='aibeego.maz-wp152='+id,network='maz-wp-'+id,db='maz-wp-db-'+id,wp='maz-wp-app-'+id;
let failed=false;const pause=ms=>new Promise(r=>setTimeout(r,ms));
function docker(args,allow=false){return new Promise((resolve,reject)=>{const c=spawn('docker',args,{cwd:root,windowsHide:true,stdio:['ignore','pipe','pipe']});let stdout='',stderr='';const timer=setTimeout(()=>{c.kill();reject(Error('Docker operation timeout'));},90000);c.stdout.on('data',b=>stdout+=b);c.stderr.on('data',b=>stderr+=b);c.once('error',e=>{clearTimeout(timer);reject(e);});c.once('close',code=>{clearTimeout(timer);if(code&&!allow)reject(Error(stderr||stdout));else resolve({code,stdout,stderr});});});}
const cases=[
 ['setup','Cài WordPress và kích hoạt MAZ SEO 1.5.2',{active:true,version:'1.5.2',wordpress67:true,curl:true,zip:true}],
 ['info','REST info nhận đúng MAZ SEO và native adapter',{status:200,slug:'maz-seo',version:'1.5.2',adapter:'native'}],
 ['draft','Bridge tạo bản nháp với HTML bình thường',{status:201,draft:true,title:'Bình giữ nhiệt QA',body:'<p>Thông tin sản phẩm QA.</p>',excerpt:''}],
 ['apply','AI apply qua backup/ContentOps, giữ nguyên thân bài',{batchCreated:true,excerpt:'Tóm tắt QA',body:'<p>Thông tin sản phẩm QA.</p>'}],
 ['rollback','Rollback khôi phục tóm tắt và giữ thân bài',{excerpt:'',body:'<p>Thông tin sản phẩm QA.</p>'}],
 ['page','Admin tạo page draft khi đã cho phép loại page',{status:201,type:'page',draft:true}],
 ['hmac','Ba request HMAC hợp lệ và nonce MySQL thật',{statuses:[200,200,200],liveNonces:3,identity:'maz-seo'}],
 ['media','Ảnh PNG hợp lệ vào Media Library và featured image',{status:201,mime:'image/png',featured:true,created:true}],
 ['updater','ZIP và metadata release hợp lệ qua verifier thật',{structure:true,checksum:true,signature:true}],
];
cases.push(
 ['origin-main','Gia hạn web chính',{base:'https://marketingautoaz.com',pricing:'https://marketingautoaz.com/pricing'}],
 ['origin-test','Gia hạn web test độc lập',{base:'https://aibeego.com',pricing:'https://aibeego.com/pricing'}],
 ['origin-legacy','Bỏ kết nối dịch vụ cũ, giữ bài viết',{base:'https://marketingautoaz.com',pricing:'https://marketingautoaz.com/pricing',credentials:false,locked:false,repair:true,postKept:true}],
 ['origin-notice','Phân biệt hết hạn và chưa xác minh',{unverifiedTitle:true,falseExpiredTitle:false,expiredTitle:true,mainPricing:true}],
 ['origin-quota','WordPress nhận quyền Admin đã ký',{stored:true,locked:false,audit:true,ai:true,admin:true,limit:null}]
);
const inputs={
 setup:{wordpress:'6.7/php8.2',mysql:'8.0',admin:'qa-admin',email:'qa@example.invalid',site:'https://example.test',plugin:'maz-seo/maz-seo.php'},
 info:{method:'GET',route:'/maz-seo/v1/info'},
 draft:{method:'POST',route:'/maz-seo/v1/publish',body:{title:'Bình giữ nhiệt QA',content:'<p>Thông tin sản phẩm QA.</p>',status:'draft',post_type:'post'}},
 apply:{target:'post created by draft step',request_id:'qa-normal-apply',suggestions:{title:'Tiêu đề SEO QA',meta_description:'Mô tả SEO QA',excerpt:'Tóm tắt QA'},entitlement:{plan:'abg-basic-1m',ttlSeconds:3600,content_ops:true,ai_seo_assistant:true}},
 rollback:{target:'batch created by apply step',expectedOriginalExcerpt:'',expectedOriginalBody:'<p>Thông tin sản phẩm QA.</p>'},
 page:{allowedTypes:['post','page'],method:'POST',route:'/maz-seo/v1/publish',body:{title:'Trang QA',content:'<p>Nội dung trang QA.</p>',status:'draft',post_type:'page'}},
 hmac:{method:'GET',httpPath:'/wp-json/seoauto/v1/status',requests:3,canonical:'method/path/timestamp/nonce/requestId/SHA256(rawBody)',timestamp:'current per request',nonce:'fresh 128-bit random per request',connectionId:1001,siteId:'sa_fixture_wp'},
 media:{method:'POST',httpPath:'/wp-json/seoauto/v1/media',image:{generator:'PHP GD imagecreatetruecolor + imagepng',width:8,height:8,rgb:[255,122,20]},filename:'qa-image.png',encoding:'base64',target:'post created by draft step',set_featured:true},
 updater:{zip:'apps/api/assets/maz-seo.zip',version:'1.5.2',expiry:'current time + 3600 seconds',checksum:'SHA256 of release ZIP',signature:'valid HMAC with synthetic fixture key'},
};
(async()=>{
 await docker(['network','create','--internal','--label',label,network]);
 await docker(['run','-d','--name',db,'--label',label,'--network',network,'--tmpfs','/var/lib/mysql','-e','MYSQL_RANDOM_ROOT_PASSWORD=yes','-e','MYSQL_DATABASE=qa_maz','-e','MYSQL_USER=qa','-e','MYSQL_PASSWORD=Fixture-only-db-2026!','mysql:8.0']);
 await docker(['run','-d','--name',wp,'--label',label,'--network',network,'--tmpfs','/var/www/html','-e','WORDPRESS_DB_HOST='+db,'-e','WORDPRESS_DB_NAME=qa_maz','-e','WORDPRESS_DB_USER=qa','-e','WORDPRESS_DB_PASSWORD=Fixture-only-db-2026!',
  '-e',"WORDPRESS_CONFIG_EXTRA=define('DISABLE_WP_CRON',true); define('WP_HTTP_BLOCK_EXTERNAL',true); define('WP_ENVIRONMENT_TYPE','local');",
  '--mount',`type=bind,source=${path.join(root,'packages/wp-plugin/maz-seo')},target=/var/www/html/wp-content/plugins/maz-seo,readonly`,
  '--mount',`type=bind,source=${__dirname},target=/qa,readonly`,'--mount',`type=bind,source=${path.join(root,'apps/api/assets')},target=/artifact,readonly`,'wordpress:6.7-php8.2-apache']);
 let ready=false;
 for(let i=0;i<60;i++){
  const ping=await docker(['exec',db,'mysql','-h127.0.0.1','-uqa','-pFixture-only-db-2026!','qa_maz','--execute','SELECT 1'],true);
  const config=await docker(['exec',wp,'test','-f','/var/www/html/wp-config.php'],true);
  if(!ping.code&&!config.code){ready=true;break;}await pause(500);
 }
 if(!ready)throw Error('Disposable WordPress/MySQL did not become ready.');
 emit({type:'setup',status:'PASS',input:{wordpress:'6.7/php8.2',mysql:'8.0',storage:'tmpfs',network:'internal; no published ports'},expected:{websiteWrites:false},actual:{websiteWrites:false}});
 for(const [i,[mode,title,expected]] of cases.entries())await context.run('MAZ-WP-'+(i+1),async()=>{
  const input={mode,...inputs[mode],actor:'fixture WordPress administrator',operation:'normal authorized input; no security exploit probes'};
  emit({type:'case-start',id:context.getStore(),title,input,expected,layer:'Real WordPress/MySQL, PHP CLI REST dispatcher and approved fixture actor; not public HTTPS/browser E2E'});
  let actual,error;try{const r=await docker(['exec',wp,'php','/qa/maz-service-origin-smoke.php',mode],true);
   const line=r.stdout.split(/\r?\n/).findLast(s=>s.startsWith('QA_RESULT '));actual=line?JSON.parse(line.slice(10)):{exit:r.code,error:r.stderr.slice(-2500)||r.stdout.slice(-2500)};
   assert.equal(r.code,0);assert.deepEqual(actual,expected);emit({type:'assertion',title,input,expected,actual,status:'PASS'});
  }catch(e){failed=true;error=e;emit({type:'assertion',title,input,expected,actual:actual??e.message,status:'FAILED'});}
  emit({type:'case-end',status:error?'FAILED':'PASS',error:error?.message});
 });
})().catch(e=>{failed=true;emit({type:'error',status:'FAILED',actual:e.message});}).finally(async()=>{
 const errors=[];let containers='UNKNOWN',networks='UNKNOWN';
 try{const list=(await docker(['ps','-aq','--filter','label='+label])).stdout.trim().split(/\s+/).filter(Boolean);if(list.length)await docker(['rm','-fv',...list]);const nets=(await docker(['network','ls','-q','--filter','label='+label])).stdout.trim().split(/\s+/).filter(Boolean);if(nets.length)await docker(['network','rm',...nets]);
  containers=(await docker(['ps','-aq','--filter','label='+label])).stdout.trim();networks=(await docker(['network','ls','-q','--filter','label='+label])).stdout.trim();
 }catch(e){errors.push(e.message);}
 const clean=!containers&&!networks&&!errors.length;
 emit({type:'cleanup',status:clean?'PASS':'FAILED',expected:{containers:'',networks:'',websiteWrites:false},actual:{containers,networks,websiteWrites:false,storage:'tmpfs removed with owned containers',errors}});
 process.exitCode=failed||!clean?1:0;
});
