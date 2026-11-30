<?php
require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_guard.php';
require_once __DIR__ . '/../includes/validation.php';

$method = $_SERVER['REQUEST_METHOD'];

try {
    $pdo = Database::getConnection();

    if ($method === 'GET') {
        $stmt = $pdo->query('SELECT * FROM gallery ORDER BY sort_order ASC, id DESC');
        sendJson(['success' => true, 'data' => $stmt->fetchAll()]);
    }

    requireAdminAuth();
    $body = getJsonBody();

    if ($method === 'POST') {
        $title = cleanText($body['title'] ?? '', 140);
        $category = cleanText($body['category'] ?? 'Nightlife', 80);
        $imageUrl = cleanText($body['image_url'] ?? '', 255);
        $caption = cleanText($body['caption'] ?? '', 255);
        $aspect = in_array($body['aspect_ratio'] ?? '', ['tall', 'wide', 'square'], true) ? $body['aspect_ratio'] : 'square';

        if ($title === '' || $imageUrl === '') {
            sendJson(['success' => false, 'message' => 'Title and image URL are required.'], 422);
        }

        $stmt = $pdo->prepare(
            'INSERT INTO gallery (title, category, image_url, caption, aspect_ratio, sort_order)
             VALUES (?, ?, ?, ?, ?, 0)'
        );
        $stmt->execute([$title, $category, $imageUrl, $caption ?: null, $aspect]);

        sendJson([
            'success' => true,
            'message' => 'Gallery image added successfully.',
            'id' => (int)$pdo->lastInsertId(),
        ], 201);
    }

    if ($method === 'DELETE') {
        $id = (int)($_GET['id'] ?? $body['id'] ?? 0);
        if ($id <= 0) {
            sendJson(['success' => false, 'message' => 'Valid gallery ID is required.'], 422);
        }
        $stmt = $pdo->prepare('DELETE FROM gallery WHERE id = ?');
        $stmt->execute([$id]);
        sendJson(['success' => true, 'message' => 'Gallery image deleted.']);
    }

    sendJson(['success' => false, 'message' => 'Method not allowed.'], 405);
} catch (Throwable $e) {
    sendJson(['success' => false, 'message' => 'Gallery API error: ' . $e->getMessage()], 500);
}
