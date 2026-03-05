<?php
require 'db.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    if (isset($_GET['patient_id'])) {
        $stmt = $pdo->prepare("SELECT * FROM records WHERE patient_id = ? ORDER BY created_at DESC");
        $stmt->execute([$_GET['patient_id']]);
        $records = $stmt->fetchAll();
        
        // Decode the JSON treatment codes back to an array for the React table
        foreach($records as &$record) {
            $record['treatmentCodes'] = json_decode($record['treatmentCodes']);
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
        INSERT INTO records (id, patient_id, doctor_id, type, treatmentCodes, subluxations, notes, charge, paid, content_url) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ");
    
    $treatmentCodes = json_encode($data['treatmentCodes'] ?? []);

    try {
        $stmt->execute([
            $id,
            $data['patientId'],
            $data['doctorId'], // Will be passed from React AuthContext
            $data['type'] ?? 'treatment',
            $treatmentCodes,
            $data['subluxations'] ?? null,
            $data['notes'] ?? '',
            $data['charge'] ?? 0,
            $data['paid'] ?? 0,
            $data['content'] ?? null
        ]);
        echo json_encode(['success' => true, 'id' => $id]);
    } catch (\PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Failed to save record', 'details' => $e->getMessage()]);
    }
}
?>