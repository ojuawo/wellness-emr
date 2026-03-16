<?php
require 'db.php';
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') { exit; }
$method = $_SERVER['REQUEST_METHOD'];

try {
    if ($method === 'GET') {
        $today = date('Y-m-d');
        $stmt = $pdo->prepare("
            SELECT s.id as schedule_id, s.patient_id, s.appointment_time, s.status, p.name as patient_name
            FROM schedule s
            JOIN patients p ON s.patient_id = p.id
            WHERE DATE(s.appointment_time) = ?
            ORDER BY s.appointment_time ASC
        ");
        $stmt->execute([$today]);
        echo json_encode(["success" => true, "schedule" => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
    } 
    
    elseif ($method === 'POST') {
        $data = json_decode(file_get_contents("php://input"));
        
        // ACTION: Update Status (Check-In)
        if (isset($data->action) && $data->action === 'update_status') {
            $stmt = $pdo->prepare("UPDATE schedule SET status = ? WHERE id = ?");
            $stmt->execute([$data->status, $data->schedule_id]);
            echo json_encode(["success" => true]);
            exit;
        }

        // ACTION: Create New Appointment
        if (isset($data->action) && $data->action === 'create') {
            $stmt = $pdo->prepare("INSERT INTO schedule (patient_id, appointment_time, status) VALUES (?, ?, 'scheduled')");
            $stmt->execute([$data->patient_id, $data->appointment_time]);
            echo json_encode(["success" => true]);
            exit;
        }
    }
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["error" => "Database error: " . $e->getMessage()]);
}
?>