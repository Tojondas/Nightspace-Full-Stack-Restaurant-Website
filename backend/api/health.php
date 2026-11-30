<?php
require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';

try {
    $pdo = Database::getConnection();
    $pdo->query('SELECT 1');
    sendJson([
        'success' => true,
        'service' => 'NIGHTSPACE PHP/MySQL API',
        'database' => 'connected',
        'timestamp' => date(DATE_ATOM),
    ]);
} catch (Throwable $e) {
    sendJson([
        'success' => false,
        'service' => 'NIGHTSPACE PHP/MySQL API',
        'database' => 'disconnected',
        'message' => 'Database connection failed: ' . $e->getMessage(),
    ], 500);
}
