<?php
// api/seed_users.php
require 'db.php';

$raw_password = 'password123';
$hashed_password = password_hash($raw_password, PASSWORD_DEFAULT);

$users = [
    ['email' => 'admin@wellness.com', 'role' => 'admin'],
    ['email' => 'doctor1@wellness.com', 'role' => 'doctor'],
    ['email' => 'frontdesk@wellness.com', 'role' => 'receptionist']
];

try {
    foreach ($users as $u) {
        // Using UUID() or a standard unique ID generator for the user ID
        $stmt = $pdo->prepare("INSERT INTO users (id, email, password, role) VALUES (UUID(), ?, ?, ?)");
        $stmt->execute([$u['email'], $hashed_password, $u['role']]);
    }
    echo "Successfully generated Admin, Doctor, and Receptionist accounts.";
} catch (PDOException $e) {
    echo "Error: " . $e->getMessage() . " (Note: If emails already exist, you may need to delete them first).";
}
?>