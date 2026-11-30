<?php
require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_guard.php';
require_once __DIR__ . '/../includes/validation.php';

$method = $_SERVER['REQUEST_METHOD'];

try {
    $pdo = Database::getConnection();

    if ($method === 'GET') {
        $categorySlug = cleanText($_GET['category'] ?? '', 100);
        $sql = 'SELECT m.*, c.name AS category_name, c.slug AS category_slug
                FROM menu_items m
                INNER JOIN categories c ON m.category_id = c.id';
        $params = [];
        if ($categorySlug !== '' && $categorySlug !== 'all') {
            $sql .= ' WHERE c.slug = ?';
            $params[] = $categorySlug;
        }
        $sql .= ' ORDER BY m.is_featured DESC, c.sort_order ASC, m.id ASC';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $items = $stmt->fetchAll();
        sendJson(['success' => true, 'data' => $items]);
    }

    requireAdminAuth();
    $body = getJsonBody();

    if ($method === 'POST') {
        $categoryId = (int)($body['category_id'] ?? 0);
        $name = cleanText($body['name'] ?? '', 140);
        $description = cleanText($body['description'] ?? '', 800);
        $price = (float)($body['price'] ?? 0);
        $imageUrl = cleanText($body['image_url'] ?? '/images/drink-nebula-martini.jpg', 255);
        $badge = cleanText($body['badge'] ?? '', 60);
        $ingredients = cleanText($body['ingredients'] ?? '', 255);
        $tasteProfile = cleanText($body['taste_profile'] ?? '', 140);
        $isFeatured = !empty($body['is_featured']) ? 1 : 0;

        if ($categoryId <= 0 || $name === '' || $description === '' || $price <= 0) {
            sendJson(['success' => false, 'message' => 'Category, name, description, and positive price are required.'], 422);
        }

        $stmt = $pdo->prepare(
            'INSERT INTO menu_items (category_id, name, description, price, image_url, badge, ingredients, taste_profile, is_featured)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([$categoryId, $name, $description, $price, $imageUrl, $badge ?: null, $ingredients ?: null, $tasteProfile ?: null, $isFeatured]);

        sendJson([
            'success' => true,
            'message' => 'Menu item created successfully.',
            'id' => (int)$pdo->lastInsertId(),
        ], 201);
    }

    if ($method === 'PUT') {
        $id = (int)($body['id'] ?? 0);
        $categoryId = (int)($body['category_id'] ?? 0);
        $name = cleanText($body['name'] ?? '', 140);
        $description = cleanText($body['description'] ?? '', 800);
        $price = (float)($body['price'] ?? 0);
        $imageUrl = cleanText($body['image_url'] ?? '', 255);
        $badge = cleanText($body['badge'] ?? '', 60);
        $ingredients = cleanText($body['ingredients'] ?? '', 255);
        $tasteProfile = cleanText($body['taste_profile'] ?? '', 140);
        $isFeatured = !empty($body['is_featured']) ? 1 : 0;
        $isAvailable = isset($body['is_available']) ? ((int)$body['is_available'] ? 1 : 0) : 1;

        if ($id <= 0 || $categoryId <= 0 || $name === '' || $price <= 0) {
            sendJson(['success' => false, 'message' => 'Valid item ID, category, name, and price are required.'], 422);
        }

        $stmt = $pdo->prepare(
            'UPDATE menu_items
             SET category_id = ?, name = ?, description = ?, price = ?, image_url = ?, badge = ?, ingredients = ?, taste_profile = ?, is_featured = ?, is_available = ?
             WHERE id = ?'
        );
        $stmt->execute([$categoryId, $name, $description, $price, $imageUrl, $badge ?: null, $ingredients ?: null, $tasteProfile ?: null, $isFeatured, $isAvailable, $id]);

        sendJson(['success' => true, 'message' => 'Menu item updated successfully.']);
    }

    if ($method === 'DELETE') {
        $id = (int)($_GET['id'] ?? $body['id'] ?? 0);
        if ($id <= 0) {
            sendJson(['success' => false, 'message' => 'Valid menu item ID is required.'], 422);
        }
        $stmt = $pdo->prepare('DELETE FROM menu_items WHERE id = ?');
        $stmt->execute([$id]);
        sendJson(['success' => true, 'message' => 'Menu item deleted.']);
    }

    sendJson(['success' => false, 'message' => 'Method not allowed.'], 405);
} catch (Throwable $e) {
    sendJson(['success' => false, 'message' => 'Menu API error: ' . $e->getMessage()], 500);
}
