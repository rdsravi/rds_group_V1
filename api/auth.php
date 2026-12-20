<?php
require __DIR__.'/bootstrap.php';
$action=$_GET['action']??'';
if($action==='status'){json_out(['ok'=>true,'authenticated'=>!empty($_SESSION['rds_admin']),'csrf'=>$_SESSION['csrf']??null,'username'=>$_SESSION['rds_admin']['username']??null]);}
if($action==='setup'){
 if($_SERVER['REQUEST_METHOD']!=='POST') json_out(['ok'=>false,'message'=>'Method not allowed'],405);
 $users=read_json_file(admin_users_file(),[]); if(count($users)>0) json_out(['ok'=>false,'message'=>'Admin setup has already been completed.'],409);
 $b=body_json(); $u=trim((string)($b['username']??'')); $p=(string)($b['password']??'');
 if(!preg_match('/^[A-Za-z0-9._-]{4,40}$/',$u) || strlen($p)<12) json_out(['ok'=>false,'message'=>'Use a 4–40 character user ID and a password of at least 12 characters.'],422);
 $users[]=['username'=>$u,'password'=>password_hash($p,PASSWORD_DEFAULT),'created_at'=>date(DATE_ATOM)];
 if(!write_json_file(admin_users_file(),$users)) json_out(['ok'=>false,'message'=>'Could not save admin account.'],500);
 session_regenerate_id(true); $_SESSION['rds_admin']=['username'=>$u]; $_SESSION['csrf']=bin2hex(random_bytes(32)); json_out(['ok'=>true,'csrf'=>$_SESSION['csrf']]);
}
if($action==='login'){
 if($_SERVER['REQUEST_METHOD']!=='POST') json_out(['ok'=>false,'message'=>'Method not allowed'],405);
 if(!empty($_SESSION['login_lock_until']) && time()<$_SESSION['login_lock_until']) json_out(['ok'=>false,'message'=>'Too many attempts. Please wait and try again.'],429);
 $b=body_json(); $u=trim((string)($b['username']??'')); $p=(string)($b['password']??''); $users=read_json_file(admin_users_file(),[]); $found=null;
 foreach($users as $user) if(($user['username']??'')===$u){$found=$user;break;}
 if(!$found || !password_verify($p,$found['password']??'')){$_SESSION['login_attempts']=($_SESSION['login_attempts']??0)+1;if($_SESSION['login_attempts']>=6){$_SESSION['login_lock_until']=time()+300;$_SESSION['login_attempts']=0;}json_out(['ok'=>false,'message'=>'Incorrect user ID or password.'],401);}
 session_regenerate_id(true); $_SESSION['rds_admin']=['username'=>$u]; $_SESSION['csrf']=bin2hex(random_bytes(32)); $_SESSION['login_attempts']=0; json_out(['ok'=>true,'csrf'=>$_SESSION['csrf'],'username'=>$u]);
}
if($action==='logout'){require_admin();require_csrf();$_SESSION=[];session_regenerate_id(true);json_out(['ok'=>true]);}
if($action==='change-password'){require_admin();require_csrf();$b=body_json();$old=(string)($b['oldPassword']??'');$new=(string)($b['newPassword']??'');$users=read_json_file(admin_users_file(),[]);foreach($users as &$user){if($user['username']===($_SESSION['rds_admin']['username']??'')){if(!password_verify($old,$user['password']))json_out(['ok'=>false,'message'=>'Current password is incorrect.'],422);if(strlen($new)<12)json_out(['ok'=>false,'message'=>'New password must contain at least 12 characters.'],422);$user['password']=password_hash($new,PASSWORD_DEFAULT);}}unset($user);if(!write_json_file(admin_users_file(),$users))json_out(['ok'=>false,'message'=>'Could not save the new password.'],500);session_regenerate_id(true);$_SESSION['csrf']=bin2hex(random_bytes(32));json_out(['ok'=>true,'csrf'=>$_SESSION['csrf']]);}
json_out(['ok'=>false,'message'=>'Unknown action'],404);
