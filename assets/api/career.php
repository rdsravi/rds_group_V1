<?php
require_once __DIR__ . '/../../api/bootstrap.php';
header('Content-Type: application/json');
if ($_SERVER['REQUEST_METHOD'] !== 'GET') { require_admin(); require_csrf(); }

/* ========= CONFIG ========= */

$file = __DIR__ . "/../data/careers.json";

/* ========= HELPERS ========= */

function readData($file) {
  if (!file_exists($file)) {
    file_put_contents($file, "[]");
  }

  $raw = file_get_contents($file);
  $data = json_decode($raw, true);
  return is_array($data) ? $data : [];
}

function saveData($file, $data) {
  $dir = dirname($file);
  if (!is_dir($dir)) {
    mkdir($dir, 0777, true);
  }

  $fp = fopen($file, "c+");
  if (!$fp) {
    echo json_encode(["status"=>"error","msg"=>"Cannot open file"]);
    exit;
  }

  flock($fp, LOCK_EX);
  ftruncate($fp, 0);
  fwrite($fp, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
  fflush($fp);
  flock($fp, LOCK_UN);
  fclose($fp);
}

function respond($arr) {
  echo json_encode($arr);
  exit;
}

/* ========= INPUT ========= */

$input = json_decode(file_get_contents("php://input"), true);

if (!$input || !isset($input["action"])) {
  respond(["status"=>"error","msg"=>"No action"]);
}

$action = $input["action"];
$data = readData($file);

/* ========= ACTIONS ========= */


/* ================= ADD ================= */

if ($action === "add") {

  $required = ["role","location","type","experience","description","requirements"];
  foreach ($required as $f) {
    if (empty($input[$f])) {
      respond(["status"=>"error","msg"=>"Missing field: $f"]);
    }
  }

  $new = [
    "id" => time(),
    "role" => trim($input["role"]),
    "location" => trim($input["location"]),
    "type" => trim($input["type"]),
    "experience" => trim($input["experience"]),
    "description" => $input["description"],
    "requirements" => array_values($input["requirements"]),
    "active" => true
  ];

  $data[] = $new;
  saveData($file, $data);

  respond(["status"=>"ok","item"=>$new]);
}


/* ================= UPDATE ================= */

if ($action === "update") {

  if (empty($input["id"])) {
    respond(["status"=>"error","msg"=>"Missing id"]);
  }

  $found = false;

  foreach ($data as &$c) {
    if ($c["id"] == $input["id"]) {
      $found = true;

      $c["role"] = trim($input["role"]);
      $c["location"] = trim($input["location"]);
      $c["type"] = trim($input["type"]);
      $c["experience"] = trim($input["experience"]);
      $c["description"] = $input["description"];
      $c["requirements"] = array_values($input["requirements"]);
    }
  }

  if (!$found) {
    respond(["status"=>"error","msg"=>"Not found"]);
  }

  saveData($file, $data);
  respond(["status"=>"ok"]);
}


/* ================= DELETE ================= */

if ($action === "delete") {

  if (empty($input["id"])) {
    respond(["status"=>"error","msg"=>"Missing id"]);
  }

  $data = array_values(array_filter(
    $data,
    fn($c) => $c["id"] != $input["id"]
  ));

  saveData($file, $data);
  respond(["status"=>"ok"]);
}


/* ================= TOGGLE ================= */

if ($action === "toggle") {

  if (empty($input["id"])) {
    respond(["status"=>"error","msg"=>"Missing id"]);
  }

  foreach ($data as &$c) {
    if ($c["id"] == $input["id"]) {
      $c["active"] = !($c["active"] ?? true);
    }
  }

  saveData($file, $data);
  respond(["status"=>"ok"]);
}


/* ================= FALLBACK ================= */

respond(["status"=>"error","msg"=>"Unknown action"]);