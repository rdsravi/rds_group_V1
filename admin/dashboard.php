<?php
header('Content-Type: application/json');

$input = json_decode(file_get_contents("php://input"), true);
$admin = json_decode(file_get_contents("admin.json"), true);

if (
  $input["u"] === $admin["username"] &&
  $input["p"] === $admin["password"]
) {
  echo json_encode(["status" => "ok"]);
} else {
  echo json_encode(["status" => "fail"]);
}
