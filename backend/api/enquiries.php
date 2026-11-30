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
        $name = cleanText($body['name'] ?? '', 120);
        $email = cleanText($body['email'] ?? '', 140);
        $phone = cleanText($body['phone'] ?? '', 40);
        $subject = cleanText($body['subject'] ?? 'General Enquiry', 160);
        $eventId = !empty($body['event_id']) ? (int)$body['event_id'] : null;
        $message = cleanText($body['message'] ?? '', 1500);

        if (mb_strlen($name) < 2 || !isValidEmail($email) || mb_strlen($message) < 5) {
            sendJson(['success' => false, 'message' => 'Name, valid email, and a message (min 5 chars) are required.'], 422);
        }

        $stmt = $pdo->prepare(
            'INSERT INTO enquiries (name, email, phone, subject, event_id, message, status)
             VALUES (?, ?, ?, ?, ?, ?, "new")'
        );
        $stmt->execute([$name, $email, $phone ?: null, $subject, $eventId, $message]);

        sendJson([
            'success' => true,
            'message' => 'Thank you! Your enquiry has been logged with NIGHTSPACE concierge.',
            'id' => (int)$pdo->lastInsertId(),
        ], 201);
    }

    requireAdminAuth();

    if ($method === 'GET') {
        $stmt = $pdo->query(
            'SELECT e.*, ev.title AS event_title
             FROM enquiries e
             LEFT JOIN events ev ON e.event_id = ev.id
             ORDER BY e.created_at DESC'
        );
        sendJson(['success' => true, 'data' => $stmt->fetchAll()]);
    }

    $body = getJsonBody();

    if ($method === 'PUT') {
        $id = (int)($body['id'] ?? 0);
        $status = in_array($body['status'] ?? '', ['new', 'replied', 'closed'], true) ? $body['status'] : '';
        if ($id <= 0 || $status === '') {
            sendJson(['success' => false, 'message' => 'Valid enquiry ID and status are required.'], 422);
        }
        $stmt = $pdo->prepare('UPDATE enquiries SET status = ? WHERE id = ?');
        $stmt->execute([$status, $id]);
        sendJson(['success' => true, 'message' => 'Enquiry status updated.']);
    }

    if ($method === 'DELETE') {
        $id = (int)($_GET['id'] ?? $body['id'] ?? 0);
        if ($id <= 0) {
            sendJson(['success' => false, 'message' => 'Valid enquiry ID is required.'], 422);
        }
        $stmt = $pdo->prepare('DELETE FROM enquiries WHERE id = ?');
        $stmt->execute([$id]);
        sendJson(['success' => true, 'message' => 'Enquiry deleted.']);
    }

    sendJson(['success' => false, 'message' => 'Method not allowed.'], 405);
} catch (Throwable $e) {
    sendJson(['success' => false, 'message' => 'Enquiries API error: ' . $e->getMessage()], 500);
}
