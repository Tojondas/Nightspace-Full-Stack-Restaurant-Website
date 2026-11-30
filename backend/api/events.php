<?php
require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_guard.php';
require_once __DIR__ . '/../includes/validation.php';

$method = $_SERVER['REQUEST_METHOD'];

try {
    $pdo = Database::getConnection();

    if ($method === 'GET') {
        $stmt = $pdo->query('SELECT * FROM events ORDER BY event_date ASC, id ASC');
        sendJson(['success' => true, 'data' => $stmt->fetchAll()]);
    }

    requireAdminAuth();
    $body = getJsonBody();

    if ($method === 'POST') {
        $title = cleanText($body['title'] ?? '', 160);
        $eventDate = cleanText($body['event_date'] ?? '', 20);
        $eventTime = cleanText($body['event_time'] ?? '', 40);
        $category = cleanText($body['category'] ?? '', 80);
        $djOrAct = cleanText($body['dj_or_act'] ?? '', 120);
        $description = cleanText($body['description'] ?? '', 1000);
        $imageUrl = cleanText($body['image_url'] ?? '/images/exp-dj-nights.jpg', 255);
        $status = in_array($body['status'] ?? '', ['upcoming', 'featured', 'past'], true) ? $body['status'] : 'upcoming';

        if ($title === '' || !isValidDate($eventDate) || $eventTime === '' || $category === '' || $description === '') {
            sendJson(['success' => false, 'message' => 'Title, valid YYYY-MM-DD date, time, category, and description are required.'], 422);
        }

        $stmt = $pdo->prepare(
            'INSERT INTO events (title, event_date, event_time, category, dj_or_act, description, image_url, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([$title, $eventDate, $eventTime, $category, $djOrAct ?: null, $description, $imageUrl, $status]);

        sendJson([
            'success' => true,
            'message' => 'Event published successfully.',
            'id' => (int)$pdo->lastInsertId(),
        ], 201);
    }

    if ($method === 'PUT') {
        $id = (int)($body['id'] ?? 0);
        $title = cleanText($body['title'] ?? '', 160);
        $eventDate = cleanText($body['event_date'] ?? '', 20);
        $eventTime = cleanText($body['event_time'] ?? '', 40);
        $category = cleanText($body['category'] ?? '', 80);
        $djOrAct = cleanText($body['dj_or_act'] ?? '', 120);
        $description = cleanText($body['description'] ?? '', 1000);
        $imageUrl = cleanText($body['image_url'] ?? '/images/exp-dj-nights.jpg', 255);
        $status = in_array($body['status'] ?? '', ['upcoming', 'featured', 'past'], true) ? $body['status'] : 'upcoming';

        if ($id <= 0 || $title === '' || !isValidDate($eventDate)) {
            sendJson(['success' => false, 'message' => 'Valid event ID, title, and date are required.'], 422);
        }

        $stmt = $pdo->prepare(
            'UPDATE events
             SET title = ?, event_date = ?, event_time = ?, category = ?, dj_or_act = ?, description = ?, image_url = ?, status = ?
             WHERE id = ?'
        );
        $stmt->execute([$title, $eventDate, $eventTime, $category, $djOrAct ?: null, $description, $imageUrl, $status, $id]);

        sendJson(['success' => true, 'message' => 'Event updated successfully.']);
    }

    if ($method === 'DELETE') {
        $id = (int)($_GET['id'] ?? $body['id'] ?? 0);
        if ($id <= 0) {
            sendJson(['success' => false, 'message' => 'Valid event ID is required.'], 422);
        }
        $stmt = $pdo->prepare('DELETE FROM events WHERE id = ?');
        $stmt->execute([$id]);
        sendJson(['success' => true, 'message' => 'Event removed.']);
    }

    sendJson(['success' => false, 'message' => 'Method not allowed.'], 405);
} catch (Throwable $e) {
    sendJson(['success' => false, 'message' => 'Events API error: ' . $e->getMessage()], 500);
}
