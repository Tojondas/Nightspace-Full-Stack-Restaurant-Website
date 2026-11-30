<?php
// NIGHTSPACE PHP Session & RBAC Authentication Guard

if (session_status() === PHP_SESSION_NONE) {
    $isHttps = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => $isHttps,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function isAllowedAdminEmail(string $email): bool {
    $raw = getenv('ADMIN_ALLOWED_EMAILS') ?: '';
    if (trim($raw) === '') {
        return true;
    }
    $allowed = array_filter(array_map(fn($v) => strtolower(trim($v)), explode(',', $raw)));
    return in_array(strtolower(trim($email)), $allowed, true);
}

function requireAdminAuth(array $allowedRoles = ['superadmin', 'manager']): array {
    if (empty($_SESSION['nightspace_admin']) || empty($_SESSION['nightspace_admin']['id'])) {
        sendJson([
            'success' => false,
            'message' => 'Authentication required. Please log in as administrator.',
        ], 401);
    }

    $admin = $_SESSION['nightspace_admin'];
    $role = $admin['role'] ?? '';
    $email = $admin['email'] ?? '';

    if (!in_array($role, $allowedRoles, true) || !isAllowedAdminEmail($email)) {
        sendJson([
            'success' => false,
            'message' => 'Forbidden: insufficient administrator privileges.',
        ], 403);
    }

    return $admin;
}
