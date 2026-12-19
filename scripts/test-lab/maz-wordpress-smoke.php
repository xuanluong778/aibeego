<?php
// Normal, authorized operations on a disposable WordPress/MySQL fixture only.
declare(strict_types=1);
$mode=$argv[1]??'';
define('WP_INSTALLING',$mode==='setup');
$_SERVER['HTTPS']='on'; $_SERVER['SERVER_PORT']='443'; $_SERVER['HTTP_HOST']='example.test';
try {
    require '/var/www/html/wp-load.php';
    require_once ABSPATH.'wp-admin/includes/plugin.php';
    if($mode==='setup') {
        require_once ABSPATH.'wp-admin/includes/upgrade.php';
        wp_install('MAZ QA','qa-admin','qa@example.invalid',true,'','Fixture-only-wordpress-2026!');
        update_option('home','https://example.test');update_option('siteurl','https://example.test');
        $active=activate_plugin('maz-seo/maz-seo.php');
        if(is_wp_error($active)) throw new RuntimeException($active->get_error_message());
        $result=['active'=>is_plugin_active('maz-seo/maz-seo.php'),'version'=>MAZ_SEO_VERSION,
          'wordpress67'=>str_starts_with(get_bloginfo('version'),'6.7'),'curl'=>function_exists('curl_init'),'zip'=>class_exists('ZipArchive')];
    } else {
        $admin=get_user_by('login','qa-admin');wp_set_current_user($admin->ID);
        $plugin=\SEOAuto\SEOHelper\Plugin::instance();
        $request=function(string $path,array $body=[],bool $hmac=false,string $method='POST')use($plugin){
            // Represent the actual HTTP transport path; the REST dispatcher itself
            // receives only the namespace route, whereas HMAC signs /wp-json/... .
            $http_path='/wp-json'.$path;$_SERVER['REQUEST_URI']=$http_path;
            $r=new WP_REST_Request($method,$path);
            if($method!=='GET'){$r->set_header('content-type','application/json');$r->set_body(wp_json_encode($body));}
            if($hmac){
                $c=$plugin->connection();
                $headers=\SEOAuto\SEOHelper\Auth\Hmac_Signer::build_headers($c->site_id(),1001,$c->site_secret(),$method,$http_path,$method==='GET'?'':$r->get_body());
                foreach($headers as $k=>$v)$r->set_header($k,$v);
            }
            $response=rest_do_request($r);if($response->is_error())throw new RuntimeException(wp_json_encode($response->get_data()));
            return [$response->get_status(),$response->get_data()];
        };
        if($mode==='info') {
            [$status,$data]=$request('/maz-seo/v1/info',[],false,'GET');
            $result=['status'=>$status,'slug'=>$data['plugin'],'version'=>$data['version'],'adapter'=>$data['seo_adapter']];
        } elseif($mode==='draft') {
            [$status,$data]=$request('/maz-seo/v1/publish',['title'=>'Bình giữ nhiệt QA','content'=>'<p>Thông tin sản phẩm QA.</p>','status'=>'draft','post_type'=>'post']);
            update_option('qa_maz_post',(int)$data['post_id']);$post=get_post((int)$data['post_id']);
            $result=['status'=>$status,'draft'=>$post->post_status==='draft','title'=>$post->post_title,'body'=>$post->post_content,'excerpt'=>$post->post_excerpt];
        } elseif($mode==='apply') {
            $c=$plugin->connection();
            foreach(['connection_id'=>1001,'site_id'=>'sa_fixture_wp','status'=>'connected','domain'=>'example.test'] as $k=>$v)$c->update_option($k,$v);
            $c->update_option('site_secret',\SEOAuto\SEOHelper\Security\Secret_Store::encrypt('synthetic-wp-fixture-key'));
            $ent=['allowed'=>true,'reason'=>'active','plan_code'=>'abg-basic-1m','subscription_status'=>'active',
              'issued_at'=>time(),'expires_at'=>gmdate('c',time()+3600),'grace_until'=>gmdate('c',time()+3600),
              'network_grace_until'=>gmdate('c',time()+3600),'max_sites'=>1,
              'enabled_features'=>['seo_helper','content_ops','ai_seo_assistant','publish_guard','yoast_sync','rankmath_sync','seo_audit']];
            $ent['signature']=\SEOAuto\SEOHelper\Entitlement\Entitlement_Verifier::sign($ent,$c->site_secret());
            if(!$plugin->entitlement()->store($ent))throw new RuntimeException('Fixture entitlement not accepted.');
            $property=new ReflectionProperty($plugin,'ai_seo');$property->setAccessible(true);$ai=$property->getValue($plugin);
            $id=(int)get_option('qa_maz_post');
            $applied=$ai->apply($id,['title'=>'Tiêu đề SEO QA','meta_description'=>'Mô tả SEO QA','excerpt'=>'Tóm tắt QA'],'qa-normal-apply');
            if(is_wp_error($applied))throw new RuntimeException($applied->get_error_code().': '.$applied->get_error_message());
            update_option('qa_maz_batch',(int)$applied['batch_id']);
            $post=get_post($id);$result=['batchCreated'=>$applied['batch_id']>0,'excerpt'=>$post->post_excerpt,'body'=>$post->post_content];
        } elseif($mode==='rollback') {
            $property=new ReflectionProperty($plugin,'ai_seo');$property->setAccessible(true);$ai=$property->getValue($plugin);
            $r=$ai->rollback((int)get_option('qa_maz_batch'));
            if(is_wp_error($r))throw new RuntimeException($r->get_error_code().': '.$r->get_error_message());
            $post=get_post((int)get_option('qa_maz_post'));$result=['excerpt'=>$post->post_excerpt,'body'=>$post->post_content];
        } elseif($mode==='page') {
            (new \SEOAuto\SEOHelper\Post\Publishing_Settings())->save_allowed_post_types(['post','page']);
            [$status,$data]=$request('/maz-seo/v1/publish',['title'=>'Trang QA','content'=>'<p>Nội dung trang QA.</p>','status'=>'draft','post_type'=>'page']);
            $result=['status'=>$status,'type'=>get_post_type((int)$data['post_id']),'draft'=>get_post_status((int)$data['post_id'])==='draft'];
        } elseif($mode==='hmac') {
            $statuses=[];for($i=0;$i<3;$i++){[$status,$data]=$request('/seoauto/v1/status',[],true,'GET');$statuses[]=$status;}
            global $wpdb;
            $nonces=(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM {$wpdb->options} WHERE option_name LIKE %s AND CAST(option_value AS UNSIGNED)>%d",$wpdb->esc_like(SEOAUTO_HELPER_PREFIX.'n_').'%',time()));
            $result=['statuses'=>$statuses,'liveNonces'=>$nonces,'identity'=>$data['plugin']];
        } elseif($mode==='media') {
            $image=imagecreatetruecolor(8,8);imagefill($image,0,0,imagecolorallocate($image,255,122,20));ob_start();imagepng($image);$png=ob_get_clean();imagedestroy($image);
            [$status,$data]=$request('/seoauto/v1/media',['file_base64'=>base64_encode($png),'filename'=>'qa-image.png','post_id'=>(int)get_option('qa_maz_post'),'set_featured'=>true],true);
            $attachment=(int)($data['attachment_id']??0);$result=['status'=>$status,'mime'=>get_post_mime_type($attachment),'featured'=>get_post_thumbnail_id((int)get_option('qa_maz_post'))===$attachment,'created'=>$attachment>0];
        } elseif($mode==='updater') {
            $verifier=new \SEOAuto\SEOHelper\Updater\Package_Verifier();
            $hash=hash_file('sha256','/artifact/maz-seo.zip');$expires=gmdate('c',time()+3600);
            $sig=hash_hmac('sha256','1.5.1|'.$hash.'|'.$expires,'synthetic-wp-fixture-key');
            $result=['structure'=>$verifier->assert_zip_structure('/artifact/maz-seo.zip')===true,
              'checksum'=>$verifier->assert_sha256_file('/artifact/maz-seo.zip',$hash)===true,
              'signature'=>$verifier->assert_release_signature($sig,'synthetic-wp-fixture-key','1.5.1',$hash,$expires)===true];
        } else {throw new RuntimeException('Unknown mode.');}
    }
    echo 'QA_RESULT '.json_encode($result,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES).PHP_EOL;
} catch(Throwable $e) {echo 'QA_RESULT '.json_encode(['error'=>$e->getMessage()],JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES).PHP_EOL;exit(1);}
