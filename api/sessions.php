<?php
// api/sessions.php
require 'db.php';
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') { exit; }

$method = $_SERVER['REQUEST_METHOD'];

try {
    if ($method === 'GET') {
        if (isset($_GET['patient_id'])) {
            $stmt = $pdo->prepare("SELECT * FROM sessions WHERE patient_id = ? AND status = 'open' ORDER BY created_at DESC LIMIT 1");
            $stmt->execute([$_GET['patient_id']]);
            $session = $stmt->fetch(PDO::FETCH_ASSOC);
            echo json_encode($session ?: ["no_active_session" => true]);
        } else {
            http_response_code(400);
            echo json_encode(['error' => 'patient_id is required']);
        }
    } 
    
    elseif ($method === 'POST') {
        $data = json_decode(file_get_contents("php://input"));
        
        // IF ACTION IS UPDATE (Bypassing PATCH block)
        if (isset($data->action) && $data->action === 'update') {
            $stmt = $pdo->prepare("UPDATE sessions SET status = ?, total_charge = ?, total_paid = ? WHERE id = ?");
            $stmt->execute([
                $data->status, 
                $data->total_charge ?? 0, 
                $data->total_paid ?? 0, 
                $data->id
            ]);
            echo json_encode(["success" => true]);
            exit;
        }

        // OTHERWISE, CREATE NEW SESSION
        $id = generate_uuid(); 
        $stmt = $pdo->prepare("INSERT INTO sessions (id, patient_id, doctor_id, status) VALUES (?, ?, ?, 'open')");
        $stmt->execute([$id, $data->patient_id, $data->doctor_id]);
        
        echo json_encode(["success" => true, "session_id" => $id]);
    }
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["error" => "Database error: " . $e->getMessage()]);
}
?>