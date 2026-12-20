<?php
declare(strict_types=1);
session_name('RDS_ADMIN_SESSION');
$secure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
session_set_cookie_params(['lifetime'=>0,'path'=>'/','secure'=>$secure,'httponly'=>true,'samesite'=>'Lax']);
if (session_status() !== PHP_SESSION_ACTIVE) session_start();
header('X-Content-Type-Options: nosniff');
function json_out(array $data, int $status=200): never { http_response_code($status); header('Content-Type: application/json; charset=utf-8'); echo json_encode($data, JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES); exit; }
function body_json(): array { $v=json_decode(file_get_contents('php://input'),true); return is_array($v)?$v:[]; }
function safe_substr(string $value,int $start,int $length): string { return function_exists('mb_substr')?mb_substr($value,$start,$length):substr($value,$start,$length); }
function data_file(string $name): string { $allowed=['settings','services','blogs','careers','portfolio','clients','testimonials','pages','navigation','enquiries','applications']; if(!in_array($name,$allowed,true)) json_out(['ok'=>false,'message'=>'Unknown collection'],404); return dirname(__DIR__).'/assets/data/cms/'.$name.'.json'; }
function read_json_file(string $file, $fallback=[]) { if(!is_file($file)) return $fallback; $v=json_decode((string)file_get_contents($file),true); return is_array($v)?$v:$fallback; }
function write_json_file(string $file, $data): bool {
 $dir=dirname($file); if(!is_dir($dir) && !mkdir($dir,0755,true)) return false;
 $lock=fopen($file.'.lock','c'); if(!$lock) return false;
 if(!flock($lock,LOCK_EX)){fclose($lock);return false;}
 $tmp=$file.'.'.bin2hex(random_bytes(6)).'.tmp';
 $json=json_encode($data,JSON_PRETTY_PRINT|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);
 $ok=$json!==false && file_put_contents($tmp,$json,LOCK_EX)!==false;
 if($ok)$ok=rename($tmp,$file);
 if(!$ok && is_file($tmp))@unlink($tmp);
 flock($lock,LOCK_UN);fclose($lock);return $ok;
}
function require_admin(): void { if(empty($_SESSION['rds_admin'])) json_out(['ok'=>false,'message'=>'Authentication required'],401); }
function require_csrf(): void { $token=$_SERVER['HTTP_X_CSRF_TOKEN']??''; if(empty($_SESSION['csrf']) || !hash_equals($_SESSION['csrf'],$token)) json_out(['ok'=>false,'message'=>'Invalid security token. Refresh and try again.'],419); }
function admin_users_file(): string { return dirname(__DIR__).'/private/admin_users.json'; }
