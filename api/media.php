<?php
require __DIR__.'/bootstrap.php';
require_admin();
$dir=dirname(__DIR__).'/uploads';
if(!is_dir($dir))@mkdir($dir,0755,true);
if($_SERVER['REQUEST_METHOD']==='GET'){
 $items=[];foreach(scandir($dir)?:[] as $name){if($name==='.'||$name==='..'||$name==='.htaccess')continue;$path=$dir.'/'.$name;if(!is_file($path))continue;$mime=(new finfo(FILEINFO_MIME_TYPE))->file($path);if(!in_array($mime,['image/jpeg','image/png','image/webp','image/gif','image/svg+xml'],true))continue;$items[]=['name'=>$name,'url'=>'/uploads/'.$name,'size'=>filesize($path),'mime'=>$mime,'modified'=>filemtime($path)];}
 usort($items,fn($a,$b)=>$b['modified']<=>$a['modified']);json_out(['ok'=>true,'items'=>$items]);
}
if($_SERVER['REQUEST_METHOD']==='DELETE'){
 require_csrf();$b=body_json();$name=(string)($b['name']??'');if(!preg_match('/^[a-f0-9]{24}\\.(jpg|png|webp|gif|svg)$/',$name))json_out(['ok'=>false,'message'=>'Invalid media filename.'],422);$path=$dir.'/'.$name;if(!is_file($path))json_out(['ok'=>false,'message'=>'File not found.'],404);if(!unlink($path))json_out(['ok'=>false,'message'=>'Could not delete file.'],500);json_out(['ok'=>true,'message'=>'Image deleted.']);
}
if($_SERVER['REQUEST_METHOD']!=='POST')json_out(['ok'=>false,'message'=>'Method not allowed'],405);
require_csrf();
if(empty($_FILES['file'])||!is_uploaded_file($_FILES['file']['tmp_name']))json_out(['ok'=>false,'message'=>'Choose a file to upload.'],422);
$f=$_FILES['file'];if($f['error']!==UPLOAD_ERR_OK)json_out(['ok'=>false,'message'=>'Upload failed.'],422);if($f['size']>8*1024*1024)json_out(['ok'=>false,'message'=>'Maximum file size is 8 MB.'],413);
$mime=(new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);$allowed=['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp','image/gif'=>'gif','image/svg+xml'=>'svg'];if(!isset($allowed[$mime]))json_out(['ok'=>false,'message'=>'Only JPG, PNG, WebP, GIF and SVG images are allowed.'],415);
if($mime==='image/svg+xml'){$svg=file_get_contents($f['tmp_name']);if(preg_match('/<script|onload\\s*=|javascript:|<foreignObject/i',$svg))json_out(['ok'=>false,'message'=>'Unsafe SVG content.'],415);}
$name=bin2hex(random_bytes(12)).'.'.$allowed[$mime];if(!move_uploaded_file($f['tmp_name'],$dir.'/'.$name))json_out(['ok'=>false,'message'=>'Could not save uploaded file.'],500);
json_out(['ok'=>true,'url'=>'/uploads/'.$name,'name'=>$name,'size'=>$f['size'],'mime'=>$mime]);
