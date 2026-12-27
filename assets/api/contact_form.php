<?php
header('Content-Type: application/json');

$file = __DIR__ . "/../data/contacts.json";

// Create file if it doesn't exist
if (!file_exists($file)) {
    file_put_contents($file, json_encode([], JSON_PRETTY_PRINT));
}

// Read existing data
$content = file_get_contents($file);
$data = json_decode($content, true);
if (!is_array($data)) $data = [];

// Read JSON input
$input = json_decode(file_get_contents("php://input"), true);

if (!$input || empty($input['name']) || empty($input['email']) || empty($input['message'])) {
    echo json_encode(["status" => "error", "message" => "Invalid data"]);
    exit;
}

// Append enquiry
$data[] = [
    "id" => time(),
    "name" => trim($input['name']),
    "email" => trim($input['email']),
    "message" => trim($input['message']),
    "date" => date("Y-m-d H:i:s")
];

// 🔽 SAVE BACK TO JSON FILE
file_put_contents($file, json_encode($data, JSON_PRETTY_PRINT));

// 🔽 RETURN SUCCESS
echo json_encode(["status" => "success"]);
exit;
