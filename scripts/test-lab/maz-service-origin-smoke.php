<?php
declare(strict_types=1);
$mode=$argv[1]??'';
if(!str_starts_with($mode,'origin-')) { require __DIR__.'/maz152-wordpress-smoke.php'; exit; }
$_SERVER['HTTPS']='on';$_SERVER['SERVER_PORT']='443';$_SERVER['HTTP_HOST']='example.test';
try {
 require '/var/www/html/wp-load.php';
 $c=new \SEOAuto\SEOHelper\Connection\Connection_Manager();
 $e=new \SEOAuto\SEOHelper\Entitlement\Entitlement_Manager($c);
 if($mode==='origin-main'||$mode==='origin-test') {
  $origin=$mode==='origin-main'?'https://marketingautoaz.com':'https://aibeego.com';
  $c->update_option('api_base',$origin);$c->migrate_service_origin();
  $result=['base'=>$c->api_base(),'pricing'=>$e->upgrade_url()];
 }elseif($mode==='origin-legacy') {
  $post=wp_insert_post(['post_title'=>'Giữ bài QA','post_content'=>'Nội dung QA','post_status'=>'draft']);
  $c->update_option('api_base','https://seoauto.vn');$c->update_option('site_id','legacy-fixture');$c->update_option('site_secret','fixture-old-key');$c->update_option('entitlement_json','{"allowed":false}');$c->update_option('status','locked');
  $c->migrate_service_origin();$c->migrate_service_origin();
  $result=['base'=>$c->api_base(),'pricing'=>$e->upgrade_url(),'credentials'=>$c->has_credentials(),'locked'=>$e->is_locked(),'repair'=>(bool)$c->option('service_repair_required'),'postKept'=>get_post($post)->post_content==='Nội dung QA'];
 }elseif($mode==='origin-notice') {
  ob_start();\SEOAuto\SEOHelper\Admin\Admin_View::render_status_notices(true,false,['lock_reason'=>'entitlement_denied'],$e->upgrade_url());$unverified=ob_get_clean();
  ob_start();\SEOAuto\SEOHelper\Admin\Admin_View::render_status_notices(true,false,['lock_reason'=>'expired'],$e->upgrade_url());$expired=ob_get_clean();
  $result=['unverifiedTitle'=>str_contains($unverified,'Cần xác minh quyền sử dụng'),'falseExpiredTitle'=>str_contains($unverified,'<strong>Gói đã hết hạn</strong>'),'expiredTitle'=>str_contains($expired,'<strong>Gói đã hết hạn</strong>'),'mainPricing'=>str_contains($expired,'https://marketingautoaz.com/pricing')];
 }elseif($mode==='origin-quota') {
  $payload=['site_id'=>'qa_152','connection_id'=>1001,'site_secret'=>'fixture-only-key','entitlement'=>[]];unset($payload['entitlement']);$c->store_pairing($payload);
  $ent=['allowed'=>true,'reason'=>'active','plan_code'=>'ADMIN','subscription_status'=>'admin','issued_at'=>time(),'expires_at'=>gmdate('c',time()+3600),'grace_until'=>gmdate('c',time()+3600),'enabled_features'=>['seo_helper','seo_audit','content_ops','publish_guard','ai_seo_assistant'],'article_quota'=>['admin'=>true,'allowed'=>true,'plan'=>'ADMIN','limit'=>null,'used'=>0]];
  $sort=function($x)use(&$sort){if(!is_array($x))return $x;if(array_is_list($x))return array_map($sort,$x);ksort($x);return array_map($sort,$x);};
  $ent['signature']=hash_hmac('sha256',wp_json_encode($sort($ent),JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE),'fixture-only-key');
  $stored=$e->store($ent);$caps=$e->capabilities();
  $result=['stored'=>$stored,'locked'=>$e->is_locked(),'audit'=>$e->has_feature('seo_audit'),'ai'=>$e->has_feature('ai_seo_assistant'),'admin'=>$caps['article_quota']['admin'],'limit'=>$caps['article_quota']['limit']];
 }else {throw new RuntimeException('Unknown mode');}
 echo 'QA_RESULT '.wp_json_encode($result,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES).PHP_EOL;
}catch(Throwable $error){fwrite(STDERR,$error->getMessage());exit(1);}
