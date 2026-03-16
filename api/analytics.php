<?php
// api/analytics.php
require 'db.php';
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");

try {
    // 1. Total Patients
    $pat_stmt = $pdo->query("SELECT COUNT(*) as total FROM patients");
    $total_patients = $pat_stmt->fetch()['total'];

    // 2. Global Financials
    $fin_stmt = $pdo->query("SELECT SUM(charge) as total_charge, SUM(paid) as total_paid FROM records");
    $fin = $fin_stmt->fetch();
    $total_charge = $fin['total_charge'] ?: 0;
    $total_paid = $fin['total_paid'] ?: 0;
    $total_outstanding = $total_charge - $total_paid;

    // 3. Recent Patients (for quick access)
    $rec_stmt = $pdo->query("SELECT id, name, created_at FROM patients ORDER BY created_at DESC LIMIT 5");
    $recent_patients = $rec_stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "totalPatients" => $total_patients,
        "totalRevenue" => $total_paid,
        "totalOutstanding" => $total_outstanding,
        "recentPatients" => $recent_patients
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["error" => "Database error: " . $e->getMessage()]);
}
?>