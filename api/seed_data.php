<?php
// api/seed_dummy_data.php
require 'db.php';

echo "<h2>Wellness EMR Mass Seeder Started...</h2>";

try {
    // 1. Get a valid Doctor ID to assign the records to
    $stmt = $pdo->query("SELECT id FROM users WHERE role = 'doctor' LIMIT 1");
    $doctor = $stmt->fetch();
    if (!$doctor) {
        die("<b>Error:</b> No doctor account found. Please run the user seeder or register a doctor first.");
    }
    $doctor_id = $doctor['id'];

    // --- HELPER ARRAYS FOR REALISTIC DATA ---
    $firstNames = ['Adebayo', 'Chidi', 'Ngozi', 'Olamide', 'Fatima', 'Emeka', 'Amira', 'Tunde', 'Zainab', 'Kemi', 'Bolanle', 'Ibrahim', 'Samuel', 'Joy', 'Grace'];
    $lastNames = ['Okafor', 'Adeyemi', 'Nwosu', 'Danladi', 'Ogunleye', 'Abubakar', 'Eze', 'Okoro', 'Lawal', 'Balogun'];
    $complaints = ['Lower back pain radiating to leg', 'Chronic neck stiffness', 'Shoulder impingement from gym', 'Migraines associated with neck tension', 'Sciatica', 'Post-accident whiplash', 'General spinal maintenance'];
    $conditionsList = ['Hypertension', 'Diabetes Type 2', 'None', 'Asthma', 'Arthritis', 'Previous spinal surgery'];
    $painAreasList = ['Lumbar', 'Cervical', 'Thoracic', 'Right Shoulder', 'Left Knee', 'Pelvis'];
    $subluxations = ['C1, C2', 'T4, T5, L5', 'L4, L5, Sacrum', 'Atlas', 'C5, C6, T1'];
    
    $rehabGoals = ['Return to powerlifting safely', 'Sit at desk without pain', 'Regain full neck mobility', 'Walk 5km without sciatic pain'];

    $patientsCreated = 0;
    $sessionsCreated = 0;
    $recordsCreated = 0;

    // 2. Generate 15 Patients
    for ($i = 0; $i < 15; $i++) {
        $patient_id = generate_uuid();
        $name = $firstNames[array_rand($firstNames)] . ' ' . $lastNames[array_rand($lastNames)];
        $gender = (rand(0, 1) == 0) ? 'Male' : 'Female';
        $dob = date('Y-m-d', strtotime('-' . rand(20, 65) . ' years'));
        $phone = '080' . rand(10000000, 99999999);
        
        $complaint = $complaints[array_rand($complaints)];
        
        // Randomly pick 1-2 conditions and pain areas
        $conds = json_encode([$conditionsList[array_rand($conditionsList)]]);
        $areas = json_encode([$painAreasList[array_rand($painAreasList)], $painAreasList[array_rand($painAreasList)]]);

        $stmt = $pdo->prepare("INSERT INTO patients (id, name, dob, gender, cellPhone, majorComplaint, conditions, painAreas) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
        $stmt->execute([$patient_id, $name, $dob, $gender, $phone, $complaint, $conds, $areas]);
        $patientsCreated++;

        // 3. Generate 1 to 3 Sessions per Patient
        $num_sessions = rand(1, 3);
        for ($s = 0; $s < $num_sessions; $s++) {
            $session_id = generate_uuid();
            
            // Randomize status: Mostly completed, some pending_billing, rarely open
            $randStatus = rand(1, 10);
            $status = 'completed';
            if ($randStatus > 7) $status = 'pending_billing';
            if ($randStatus == 10) $status = 'open';

            // Randomize dates (past 3 months up to today)
            $daysAgo = rand(0, 90);
            $createdAt = date('Y-m-d H:i:s', strtotime("-$daysAgo days"));

            // If completed, add charges. If pending/open, charges are 0.
            $charge = 0; $paid = 0;
            if ($status == 'completed') {
                $charge = rand(15, 50) * 1000; // e.g. 15,000 to 50,000
                $paid = (rand(0, 1) == 0) ? $charge : $charge / 2; // Sometimes paid in full, sometimes half (debt)
            }

            $stmt = $pdo->prepare("INSERT INTO sessions (id, patient_id, doctor_id, status, total_charge, total_paid, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([$session_id, $patient_id, $doctor_id, $status, $charge, $paid, $createdAt]);
            $sessionsCreated++;

            // 4. Generate 1 to 3 Records per Session
            $num_records = rand(1, 3);
            for ($r = 0; $r < $num_records; $r++) {
                $record_id = generate_uuid();
                $type = (rand(1, 4) == 4) ? 'rehab' : 'treatment'; // 25% chance of being a rehab form
                
                $codes = json_encode(['98940', '97140']);
                $sub = $subluxations[array_rand($subluxations)];
                $notes = "Patient reported improvement. Adjusted " . $sub . ".";
                $formData = null;

                if ($type == 'rehab') {
                    $notes = "Completed Gym Rehab protocol.";
                    $formData = json_encode([
                        'painScale' => rand(2, 8),
                        'mobility' => rand(4, 9),
                        'strength' => rand(3, 8),
                        'goals' => $rehabGoals[array_rand($rehabGoals)]
                    ]);
                }

                $stmt = $pdo->prepare("INSERT INTO records (id, patient_id, doctor_id, session_id, type, treatmentCodes, subluxations, notes, created_at, form_data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
                $stmt->execute([$record_id, $patient_id, $doctor_id, $session_id, $type, $codes, $sub, $notes, $createdAt, $formData]);
                $recordsCreated++;
            }
        }

        // 5. Generate a Schedule Entry for "Today" for about half the patients
        if (rand(0, 1) == 1) {
            $appointmentTime = date('Y-m-d') . ' ' . str_pad(rand(9, 16), 2, '0', STR_PAD_LEFT) . ':00:00';
            $schedStatus = (rand(0, 1) == 1) ? 'scheduled' : 'checked_in';
            
            $stmt = $pdo->prepare("INSERT INTO schedule (patient_id, appointment_time, status) VALUES (?, ?, ?)");
            $stmt->execute([$patient_id, $appointmentTime, $schedStatus]);
        }
    }

    echo "<h3 style='color:green;'>Seed Complete!</h3>";
    echo "<ul>";
    echo "<li><b>Patients generated:</b> $patientsCreated</li>";
    echo "<li><b>Sessions generated:</b> $sessionsCreated</li>";
    echo "<li><b>Clinical Records generated:</b> $recordsCreated</li>";
    echo "</ul>";
    echo "<p><i>Please delete this file from your server now for security.</i></p>";

} catch (PDOException $e) {
    echo "<b style='color:red;'>Database Error:</b> " . $e->getMessage();
}
?>