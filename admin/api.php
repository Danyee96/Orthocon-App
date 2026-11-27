<?php
/** ORTHOCON Admin · JSON API (session + CSRF protected) */
declare(strict_types=1);
require __DIR__ . '/lib.php';
ensure_dirs();
start_session();

if (!is_logged_in()) json_out(['error' => 'Session expired. Please log in again.'], 401);
touch_session();

$action = $_GET['action'] ?? '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? ($_POST['csrf'] ?? '');
    if (!hash_equals(csrf(), (string) $token)) json_out(['error' => 'Security token mismatch. Reload the page.'], 403);
}

switch ($action) {
    case 'get':
        json_out(['content' => load_content(), 'saved' => file_exists(CONTENT_FILE)]);

    case 'save':
        $body = json_decode((string) file_get_contents('php://input'), true);
        if (!is_array($body) || !isset($body['content']['event']) || !is_array($body['content'])) json_out(['error' => 'Invalid content'], 422);
        $c = $body['content'];
        foreach (['sessions', 'speakers', 'abstracts', 'exhibitors', 'sponsors', 'announcements', 'faqs'] as $k) {
            if (isset($c[$k]) && !is_array($c[$k])) json_out(['error' => "Invalid $k"], 422);
            $c[$k] = array_values($c[$k] ?? []);
        }
        json_out(['ok' => true, 'updated' => save_content($c)]);

    case 'upload':
        if (empty($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) json_out(['error' => 'Upload failed. Max file size may be exceeded.'], 400);
        $f = $_FILES['file'];
        if ($f['size'] > MAX_UPLOAD_MB * 1024 * 1024) json_out(['error' => 'File is larger than ' . MAX_UPLOAD_MB . ' MB'], 400);
        $allowed = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif', 'application/pdf' => 'pdf'];
        $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);
        if (!isset($allowed[$mime])) json_out(['error' => 'Only JPG, PNG, WEBP, GIF or PDF files are allowed'], 400);
        $sub = date('Y/m');
        @mkdir(UPLOADS . '/' . $sub, 0755, true);
        $base = strtolower(preg_replace('/[^a-z0-9]+/i', '-', pathinfo($f['name'], PATHINFO_FILENAME)));
        $base = trim(substr($base, 0, 50), '-') ?: 'file';
        $name = $base . '-' . bin2hex(random_bytes(3)) . '.' . $allowed[$mime];
        if (!move_uploaded_file($f['tmp_name'], UPLOADS . "/$sub/$name")) json_out(['error' => 'Could not store the file'], 500);
        json_out(['ok' => true, 'url' => "uploads/$sub/$name", 'type' => $mime]);

    case 'backups':
        $files = glob(BACKUP_DIR . '/content-*.json') ?: [];
        rsort($files);
        json_out(['backups' => array_map(fn($f) => ['name' => basename($f), 'size' => filesize($f), 'time' => date('c', filemtime($f))], $files)]);

    case 'restore':
        $name = basename((string) ($_GET['name'] ?? ''));
        $path = BACKUP_DIR . '/' . $name;
        if (!preg_match('/^content-[\d-]+\.json$/', $name) || !file_exists($path)) json_out(['error' => 'Backup not found'], 404);
        $data = json_decode((string) file_get_contents($path), true);
        if (!is_array($data)) json_out(['error' => 'Backup is damaged'], 422);
        json_out(['ok' => true, 'updated' => save_content($data)]);

    case 'password':
        $b = json_decode((string) file_get_contents('php://input'), true) ?: [];
        $auth = auth_data();
        if (!$auth || !password_verify((string) ($b['current'] ?? ''), $auth['hash'])) json_out(['error' => 'Current password is incorrect'], 422);
        if (strlen((string) ($b['new'] ?? '')) < 8) json_out(['error' => 'New password must be at least 8 characters'], 422);
        set_password($auth['username'], (string) $b['new']);
        json_out(['ok' => true]);

    default:
        json_out(['error' => 'Unknown action'], 400);
}
