<?php
require 'db.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    // Fetch Single Patient
    if (isset($_GET['id'])) {
        $stmt = $pdo->prepare("SELECT * FROM patients WHERE id = ?");
        $stmt->execute([$_GET['id']]);
        $patient = $stmt->fetch();
        
        if ($patient) {
            // Decode JSON strings back to arrays for React
            $patient['conditions'] = json_decode($patient['conditions']);
            $patient['painAreas'] = json_decode($patient['painAreas']);
            echo json_encode($patient);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Patient not found']);
        }
    } 
    // Fetch All Patients (Directory)
    else {
        $stmt = $pdo->query("SELECT id, name, dob, gender FROM patients ORDER BY name ASC");
        $patients = $stmt->fetchAll();
        echo json_encode($patients);
    }
} 

elseif ($method === 'POST') {
    $data = json_decode(file_get_contents("php://input"), true);
    $id = generate_uuid();
    
    $stmt = $pdo->prepare("
        INSERT INTO patients (id, name, preferredName, dob, gender, cellPhone, majorComplaint, conditions, painAreas) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ");
    
    $conditions = json_encode($data['conditions'] ?? []);
    $painAreas = json_encode($data['painAreas'] ?? []);

    try {
        $stmt->execute([
            $id, 
            $data['name'], 
            $data['preferredName'] ?? null, 
            $data['dob'], 
            $data['gender'] ?? 'Male', 
            $data['cellPhone'] ?? null, 
            $data['majorComplaint'] ?? null, 
            $conditions, 
            $painAreas
        ]);
        echo json_encode(['success' => true, 'id' => $id]);
    } catch (\PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Failed to save patient', 'details' => $e->getMessage()]);
    }
}
?>