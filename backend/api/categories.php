<?php
require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';

try {
    $pdo = Database::getConnection();
    $stmt = $pdo->query('SELECT id, name, slug, description, sort_order FROM categories ORDER BY sort_order ASC, id ASC');
    $categories = $stmt->fetchAll();
    sendJson(['success' => true, 'data' => $categories]);
} catch (Throwable $e) {
    sendJson(['success' => false, 'message' => 'Unable to load categories: ' . $e->getMessage()], 500);
}
