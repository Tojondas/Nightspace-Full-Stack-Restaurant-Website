<?php
require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_guard.php';
require_once __DIR__ . '/../includes/validation.php';

$method = $_SERVER['REQUEST_METHOD'];

try {
    $pdo = Database::getConnection();

    if ($method === 'POST') {
        $body = getJsonBody();
        $fullName = cleanText($body['full_name'] ?? '', 120);
        $email = cleanText($body['email'] ?? '', 140);
        $phone = cleanText($body['phone'] ?? '', 40);
        $date = cleanText($body['reservation_date'] ?? '', 20);
        $time = cleanText($body['reservation_time'] ?? '', 20);
        $guests = (int)($body['guests'] ?? 0);
        $requests = cleanText($body['special_requests'] ?? '', 1000);

        $errors = [];
        if (mb_strlen($fullName) < 2) $errors[] = 'Please provide your full name.';
        if (!isValidEmail($email)) $errors[] = 'Please provide a valid email address.';
        if (mb_strlen($phone) < 6) $errors[] = 'Please provide a valid phone number.';
        if (!isValidDate($date)) $errors[] = 'Please select a valid reservation date.';
        if ($time === '') $errors[] = 'Please select a reservation time.';
        if ($guests < 1 || $guests > 30) $errors[] = 'Number of guests must be between 1 and 30.';

        if (!empty($errors)) {
            sendJson(['success' => false, 'message' => implode(' ', $errors)], 422);
        }

        $stmt = $pdo->prepare(
            'INSERT INTO reservations (full_name, email, phone, reservation_date, reservation_time, guests, special_requests, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, "pending")'
        );
        $stmt->execute([$fullName, $email, $phone, $date, $time, $guests, $requests ?: null]);

        sendJson([
            'success' => true,
            'message' => 'Demo table reservation enquiry saved! Note: This is a portfolio demo enquiry system, not a live confirmed booking.',
            'id' => (int)$pdo->lastInsertId(),
        ], 201);
    }

    requireAdminAuth();

    if ($method === 'GET') {
        $stmt = $pdo->query('SELECT * FROM reservations ORDER BY created_at DESC');
        sendJson(['success' => true, 'data' => $stmt->fetchAll()]);
    }

    $body = getJsonBody();

    if ($method === 'PUT') {
        $id = (int)($body['id'] ?? 0);
        $status = in_array($body['status'] ?? '', ['pending', 'reviewed', 'archived'], true) ? $body['status'] : '';
        if ($id <= 0 || $status === '') {
            sendJson(['success' => false, 'message' => 'Valid reservation ID and status are required.'], 422);
        }
        $stmt = $pdo->prepare('UPDATE reservations SET status = ? WHERE id = ?');
        $stmt->execute([$status, $id]);
        sendJson(['success' => true, 'message' => 'Reservation status updated.']);
    }

    if ($method === 'DELETE') {
        $id = (int)($_GET['id'] ?? $body['id'] ?? 0);
        if ($id <= 0) {
            sendJson(['success' => false, 'message' => 'Valid reservation ID is required.'], 422);
        }
        $stmt = $pdo->prepare('DELETE FROM reservations WHERE id = ?');
        $stmt->execute([$id]);
        sendJson(['success' => true, 'message' => 'Reservation deleted.']);
    }

    sendJson(['success' => false, 'message' => 'Method not allowed.'], 405);
} catch (Throwable $e) {
    sendJson(['success' => false, 'message' => 'Reservation API error: ' . $e->getMessage()], 500);
}
