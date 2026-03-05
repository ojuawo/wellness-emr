<?php
// api/upload.php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') { 
    http_response_code(200); 
    exit(); 
}

// Create an uploads directory if it doesn't exist
$target_dir = "uploads/";
if (!file_exists($target_dir)) {
    mkdir($target_dir, 0777, true);
}

if (isset($_FILES["xray"])) {
    // Generate a secure, unique filename
    $file_extension = pathinfo($_FILES["xray"]["name"], PATHINFO_EXTENSION);
    $new_filename = uniqid('xray_', true) . '.' . $file_extension;
    $target_file = $target_dir . $new_filename;

    if (move_uploaded_file($_FILES["xray"]["tmp_name"], $target_file)) {
        // Build the public URL to return to React
        $protocol = isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? "https" : "http";
        $domain = $_SERVER['HTTP_HOST'];
        $url = $protocol . "://" . $domain . "/api/uploads/" . $new_filename;
        
        echo json_encode(["success" => true, "url" => $url]);
    } else {
        http_response_code(500);
        echo json_encode(["error" => "Failed to save file to server."]);
    }
} else {
    http_response_code(400);
    echo json_encode(["error" => "No file payload received."]);
}
?>