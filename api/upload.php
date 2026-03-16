<?php
// api/upload.php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') { 
    http_response_code(200); 
    exit(); 
}

// 1. Grab the metadata sent from React
$patient_id = $_POST['patient_id'] ?? 'unassigned';
$record_type = $_POST['record_type'] ?? 'misc';

// 2. Sanitize inputs to prevent directory traversal attacks (e.g., ../../)
$patient_id = preg_replace('/[^a-zA-Z0-9_-]/', '', $patient_id);
$record_type = preg_replace('/[^a-zA-Z0-9_-]/', '', $record_type);

// 3. Build the dynamic directory path: uploads/PATIENT_ID/RECORD_TYPE/
$target_dir = "uploads/" . $patient_id . "/" . $record_type . "/";

if (!file_exists($target_dir)) {
    // Create the nested directories securely
    mkdir($target_dir, 0755, true);
}

// 4. Look for 'clinical_file' instead of hardcoded 'xray'
if (isset($_FILES["clinical_file"])) {
    $file_extension = pathinfo($_FILES["clinical_file"]["name"], PATHINFO_EXTENSION);
    $new_filename = uniqid($record_type . '_', true) . '.' . $file_extension;
    $target_file = $target_dir . $new_filename;

    if (move_uploaded_file($_FILES["clinical_file"]["tmp_name"], $target_file)) {
        $protocol = isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? "https" : "http";
        $domain = $_SERVER['HTTP_HOST'];
        $url = $protocol . "://" . $domain . "/api/" . $target_file;
        
        echo json_encode(["success" => true, "url" => $url]);
    } else {
        http_response_code(500);
        echo json_encode(["error" => "Failed to write file to server directory."]);
    }
} else {
    http_response_code(400);
    echo json_encode(["error" => "No file payload received."]);
}
?>