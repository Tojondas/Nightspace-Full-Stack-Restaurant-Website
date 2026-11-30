<?php
require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_guard.php';
require_once __DIR__ . '/../includes/validation.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    if (!empty($_SESSION['nightspace_admin'])) {
        sendJson([
            'success' => true,
            'authenticated' => true,
            'admin' => $_SESSION['nightspace_admin'],
        ]);
    }
    sendJson([
        'success' => true,
        'authenticated' => false,
        'admin' => null,
    ]);
}

if ($method === 'POST') {
    $body = getJsonBody();
    $action = cleanText($body['action'] ?? 'login', 30);

    if ($action === 'logout') {
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
        }
        session_destroy();
        sendJson(['success' => true, 'message' => 'Logged out successfully.']);
    }

    $identifier = cleanText($body['username'] ?? '', 120);
    $password = (string)($body['password'] ?? '');

    if ($identifier === '' || $password === '') {
        sendJson(['success' => false, 'message' => 'Username/email and password are required.'], 422);
    }

    try {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('SELECT id, username, email, password_hash, full_name, role FROM admins WHERE username = ? OR email = ? LIMIT 1');
        $stmt->execute([$identifier, $identifier]);
        $admin = $stmt->fetch();

        if (!$admin || !password_verify($password, $admin['password_hash'])) {
            sendJson(['success' => false, 'message' => 'Invalid administrator credentials.'], 401);
        }

        if (!in_array($admin['role'] ?? '', ['superadmin', 'manager'], true) || !isAllowedAdminEmail($admin['email'] ?? '')) {
            sendJson(['success' => false, 'message' => 'Access denied: account does not have authorized admin privileges.'], 403);
        }

        session_regenerate_id(true);
        $_SESSION['nightspace_admin'] = [
            'id' => (int)$admin['id'],
            'username' => $admin['username'],
            'email' => $admin['email'],
            'full_name' => $admin['full_name'],
            'role' => $admin['role'],
        ];

        sendJson([
            'success' => true,
            'message' => 'Welcome back to NIGHTSPACE Control.',
            'admin' => $_SESSION['nightspace_admin'],
        ]);
    } catch (Throwable $e) {
        sendJson(['success' => false, 'message' => 'Authentication service error: ' . $e->getMessage()], 500);
    }
}

sendJson(['success' => false, 'message' => 'Method not allowed.'], 405);
