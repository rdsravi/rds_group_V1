<?php
require_once __DIR__ . '/../../api/bootstrap.php';
if($_SERVER['REQUEST_METHOD']!=='POST') json_out(['status'=>'error','message'=>'Method not allowed'],405);
$input=body_json();foreach(['name','email','message'] as $f)if(empty($input[$f]))json_out(['status'=>'error','message'=>'Please complete all required fields.'],422);
$email=filter_var($input['email'],FILTER_VALIDATE_EMAIL);if(!$email)json_out(['status'=>'error','message'=>'Please enter a valid email address.'],422);
$row=['id'=>bin2hex(random_bytes(8)),'name'=>safe_substr(trim($input['name']),0,160),'email'=>$email,'message'=>safe_substr(trim($input['message']),0,10000),'date'=>date('Y-m-d H:i:s'),'status'=>'new'];
foreach(['contacts','cms/enquiries'] as $rel){$file=dirname(__DIR__).'/data/'.$rel.'.json';$rows=read_json_file($file,[]);$rows[]=$row;if(!write_json_file($file,$rows))json_out(['status'=>'error','message'=>'Unable to save your message. Please try again.'],500);}
json_out(['status'=>'success','message'=>'Message received. Thank you.']);
