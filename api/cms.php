<?php
require __DIR__.'/bootstrap.php';
$publicCollections=['services','blogs','careers','portfolio','clients','testimonials','pages','navigation','settings'];
$adminCollections=array_merge($publicCollections,['enquiries','applications']);
$publicSettingKeys=['siteName','tagline','logo','email','phone','address','primaryColor','accentColor','navyColor','themeDefault','metaTitle','metaDescription','ogImage','linkedin','facebook','instagram','x'];
function public_settings(array $settings,array $allowed): array { return array_intersect_key($settings,array_flip($allowed)); }
if($_SERVER['REQUEST_METHOD']==='GET'){
 $name=(string)($_GET['collection']??'');
 if($name===''){
  $out=[]; foreach($publicCollections as $n){$v=read_json_file(data_file($n),$n==='settings'?[]:[]); if(in_array($n,['services','blogs','careers','portfolio','clients','testimonials'],true))$v=array_values(array_filter($v,fn($x)=>is_array($x)&&($x['active']??true)===true)); if($n==='settings'&&empty($_SESSION['rds_admin']))$v=public_settings($v,$publicSettingKeys); $out[$n]=$v;} json_out(['ok'=>true,'data'=>$out]);
 }
 if(!in_array($name,$adminCollections,true))json_out(['ok'=>false,'message'=>'Unknown collection'],404);
 if(in_array($name,['enquiries','applications'],true))require_admin();
 $v=read_json_file(data_file($name),$name==='settings'?[]:[]);
 if(empty($_SESSION['rds_admin']) && in_array($name,['services','blogs','careers','portfolio','clients','testimonials'],true))$v=array_values(array_filter($v,fn($x)=>is_array($x)&&($x['active']??true)===true));
 if($name==='settings'&&empty($_SESSION['rds_admin']))$v=public_settings($v,$publicSettingKeys);
 json_out(['ok'=>true,'data'=>$v]);
}
if($_SERVER['REQUEST_METHOD']!=='POST')json_out(['ok'=>false,'message'=>'Method not allowed'],405);
require_admin();require_csrf();$b=body_json();$name=(string)($b['collection']??'');$data=$b['data']??null;
$editable=['settings','services','blogs','careers','portfolio','clients','testimonials','pages','navigation','enquiries','applications'];
if(!in_array($name,$editable,true))json_out(['ok'=>false,'message'=>'This collection cannot be edited here.'],403);
if(!is_array($data))json_out(['ok'=>false,'message'=>'Invalid data.'],422);
if($name==='settings' && array_is_list($data))json_out(['ok'=>false,'message'=>'Settings must be an object.'],422);
if($name!=='settings' && !array_is_list($data))json_out(['ok'=>false,'message'=>'Collection must be a list.'],422);
if(count($data)>2000)json_out(['ok'=>false,'message'=>'Too many records.'],413);
if(!write_json_file(data_file($name),$data))json_out(['ok'=>false,'message'=>'Unable to save data. Check folder permissions.'],500);
$legacyMap=['blogs'=>'blogs.json','careers'=>'careers.json'];if(isset($legacyMap[$name]))write_json_file(dirname(__DIR__).'/assets/data/'.$legacyMap[$name],$data);
json_out(['ok'=>true,'message'=>'Saved successfully.']);
