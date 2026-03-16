<?php
// api/billing_queue.php
require 'db.php';

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') { exit; }

try {
    // 1. Fetch sessions awaiting billing, joined with Patient names
    $stmt = $pdo->query("
        SELECT s.id, s.patient_id, s.status, s.created_at, p.name as patient_name 
        FROM sessions s 
        JOIN patients p ON s.patient_id = p.id 
        WHERE s.status = 'pending_billing' 
        ORDER BY s.created_at ASC
    ");
    $sessions = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // 2. Nest the clinical records inside each session so the Admin knows what to bill
    foreach ($sessions as &$session) {
        $rStmt = $pdo->prepare("SELECT type, treatmentCodes, notes, form_data FROM records WHERE session_id = ?");
        $rStmt->execute([$session['id']]);
        $records = $rStmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Decode JSON fields for React
        foreach ($records as &$rec) {
            $rec['treatmentCodes'] = json_decode($rec['treatmentCodes']);
            if ($rec['form_data']) {
                $rec['form_data'] = json_decode($rec['form_data']);
            }
        }
        $session['records'] = $records;
    }

    echo json_encode(['success' => true, 'sessions' => $sessions]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}
?>