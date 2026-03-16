<?php
require 'db.php';

// Handle CORS if needed
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') { exit; }

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    if (isset($_GET['patient_id'])) {
        $stmt = $pdo->prepare("SELECT * FROM records WHERE patient_id = ? ORDER BY created_at DESC");
        $stmt->execute([$_GET['patient_id']]);
        $records = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Decode the JSON fields back to arrays/objects for the React frontend
        foreach($records as &$record) {
            $record['treatmentCodes'] = json_decode($record['treatmentCodes']);
            if ($record['form_data']) {
                $record['form_data'] = json_decode($record['form_data']);
            }
        }
        
        echo json_encode($records);
    } else {
        http_response_code(400);
        echo json_encode(['error' => 'patient_id is required']);
    }
} 

elseif ($method === 'POST') {
    $data = json_decode(file_get_contents("php://input"), true);
    $id = generate_uuid();
    
    $stmt = $pdo->prepare("
        INSERT INTO records (id, patient_id, doctor_id, session_id, type, treatmentCodes, subluxations, notes, charge, paid, content_url, form_data) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ");
    
    $treatmentCodes = json_encode($data['treatmentCodes'] ?? []);
    $formData = isset($data['form_data']) ? json_encode($data['form_data']) : null;

    try {
        $stmt->execute([
            $id,
            $data['patientId'],
            $data['doctorId'],
            $data['sessionId'] ?? null, // Link to the active session container
            $data['type'] ?? 'treatment',
            $treatmentCodes,
            $data['subluxations'] ?? null,
            $data['notes'] ?? '',
            $data['charge'] ?? 0,
            $data['paid'] ?? 0,
            $data['content'] ?? null,
            $formData // Store the Gym Rehab JSON
        ]);
        echo json_encode(['success' => true, 'id' => $id]);
    } catch (\PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Failed to save record', 'details' => $e->getMessage()]);
    }
}
?>