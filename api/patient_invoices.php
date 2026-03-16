<?php
// api/patient_invoices.php
require 'db.php';
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");

$patient_id = $_GET['patient_id'] ?? '';

try {
    // Fetch all sessions that are NOT open (i.e., they have been billed or are pending billing)
    $stmt = $pdo->prepare("SELECT * FROM sessions WHERE patient_id = ? AND status != 'open' ORDER BY created_at DESC");
    $stmt->execute([$patient_id]);
    $sessions = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Fetch the nested records just to get the names of the services provided
    foreach ($sessions as &$session) {
        $rStmt = $pdo->prepare("SELECT type, treatmentCodes FROM records WHERE session_id = ?");
        $rStmt->execute([$session['id']]);
        $records = $rStmt->fetchAll(PDO::FETCH_ASSOC);
        
        foreach ($records as &$rec) {
            $rec['treatmentCodes'] = json_decode($rec['treatmentCodes']);
        }
        $session['records'] = $records;
    }

    echo json_encode(["success" => true, "sessions" => $sessions]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["error" => $e->getMessage()]);
}
?>