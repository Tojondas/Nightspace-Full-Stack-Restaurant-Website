<?php
// Input sanitization and validation helpers

function cleanText(?string $value, int $maxLength = 255): string {
    $trimmed = trim((string)($value ?? ''));
    $stripped = strip_tags($trimmed);
    return mb_substr($stripped, 0, $maxLength, 'UTF-8');
}

function isValidEmail(string $email): bool {
    return (bool) filter_var($email, FILTER_VALIDATE_EMAIL);
}

function isValidDate(string $date): bool {
    $dt = DateTime::createFromFormat('Y-m-d', $date);
    return $dt && $dt->format('Y-m-d') === $date;
}
