<?php
/**
 * ORTHOCON Admin · shared helpers
 * Content lives in /storage/content.json (ignored by Git, so deploys never overwrite it).
 */
declare(strict_types=1);
require_once __DIR__ . '/config.php';

define('ROOT', dirname(__DIR__));
define('STORAGE', ROOT . '/storage');
define('UPLOADS', ROOT . '/uploads');
define('CONTENT_FILE', STORAGE . '/content.json');
define('AUTH_FILE', STORAGE . '/admin.json');
define('BACKUP_DIR', STORAGE . '/backups');
define('OFFICIAL_FILE', ROOT . '/data/official.json');
define('MAX_BACKUPS', 40);
define('MAX_UPLOAD_MB', 20);

function ensure_dirs(): void {
    foreach ([STORAGE, BACKUP_DIR, UPLOADS] as $d) {
        if (!is_dir($d)) @mkdir($d, 0755, true);
    }
    // Safety nets in case the committed .htaccess files are missing.
    if (!file_exists(STORAGE . '/.htaccess')) @file_put_contents(STORAGE . '/.htaccess', "Require all denied\nDeny from all\n");
    if (!file_exists(UPLOADS . '/.htaccess')) @file_put_contents(UPLOADS . '/.htaccess', "<FilesMatch \"\\.(php|phtml|phar|pl|py|cgi|sh)$\">\n  Require all denied\n</FilesMatch>\nOptions -Indexes -ExecCGI\n");
}

function start_session(): void {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    $secure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    session_name('orthocon_admin');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => $secure, 'httponly' => true, 'samesite' => 'Strict']);
    session_start();
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(24));
}

function csrf(): string { return $_SESSION['csrf'] ?? ''; }

function auth_data(): ?array {
    if (!file_exists(AUTH_FILE)) return null;
    $j = json_decode((string) file_get_contents(AUTH_FILE), true);
    return is_array($j) ? $j : null;
}

function is_setup(): bool { return auth_data() !== null; }

function is_logged_in(): bool {
    return !empty($_SESSION['admin']) && ($_SESSION['admin_until'] ?? 0) > time();
}

function touch_session(): void { $_SESSION['admin_until'] = time() + 60 * 60 * 8; } // 8h idle timeout

function set_password(string $username, string $password): void {
    $data = ['username' => $username, 'hash' => password_hash($password, PASSWORD_DEFAULT), 'updated' => date('c')];
    file_put_contents(AUTH_FILE, json_encode($data, JSON_PRETTY_PRINT), LOCK_EX);
    @chmod(AUTH_FILE, 0600);
}

/** Simple brute-force protection: 8 failed attempts per IP → 15 min lock. */
function throttle_file(): string { return STORAGE . '/throttle-' . md5($_SERVER['REMOTE_ADDR'] ?? 'x') . '.json'; }
function is_throttled(): bool {
    $f = throttle_file();
    if (!file_exists($f)) return false;
    $t = json_decode((string) file_get_contents($f), true) ?: [];
    return ($t['count'] ?? 0) >= 8 && ($t['since'] ?? 0) > time() - 900;
}
function record_fail(): void {
    $f = throttle_file();
    $t = file_exists($f) ? (json_decode((string) file_get_contents($f), true) ?: []) : [];
    if (($t['since'] ?? 0) < time() - 900) $t = ['count' => 0, 'since' => time()];
    $t['count']++;
    file_put_contents($f, json_encode($t));
}
function clear_fails(): void { @unlink(throttle_file()); }

function load_content(): array {
    if (is_file(CONTENT_FILE)) {
        $content = json_decode((string) file_get_contents(CONTENT_FILE), true);
        if (is_array($content['event'] ?? null) && empty($content['isDemo'])) {
            $fees = $content['event']['registration']['fees'] ?? [];
            $previousFees = [
                'POA member' => 'PKR 20,000',
                'Non-POA member' => 'PKR 25,000',
                'PGs / RMO' => 'PKR 10,000',
                'Foreign delegates' => 'USD 300',
                'Allied health' => 'PKR 10,000',
                'Exhibitor' => 'PKR 15,000',
            ];
            $refreshFees = !$fees || (is_array($fees) && array_column($fees, 'amount', 'category') == $previousFees);
            if (empty($content['event']['floorPlans']) || $refreshFees) {
                $official = json_decode((string) file_get_contents(OFFICIAL_FILE), true);
                if (empty($content['event']['floorPlans'])) {
                    $content['event']['floorPlans'] = $official['event']['floorPlans'] ?? [];
                }
                if ($refreshFees) {
                    $content['event']['registration']['fees'] = $official['event']['registration']['fees'] ?? [];
                }
            }
            return update_sponsor_roster(update_international_roster(update_bundled_programme($content)));
        }
    }
    return json_decode((string) file_get_contents(OFFICIAL_FILE), true) ?? ['event' => []];
}

function update_sponsor_roster(array $content): array {
    if (($content['sponsorRosterVersion'] ?? 0) >= 1) {
        return $content;
    }
    $official = json_decode((string) file_get_contents(OFFICIAL_FILE), true);
    $sponsors = array_column($content['sponsors'] ?? [], null, 'id');
    unset($sponsors['rifa-life-sciences']);
    foreach ($official['sponsors'] as $sponsor) {
        $id = $sponsor['id'];
        $sponsors[$id] = array_replace($sponsor, $sponsors[$id] ?? [], ['name' => $sponsor['name']]);
    }
    $content['sponsors'] = array_values($sponsors);
    $content['event']['sponsorPoster'] = $official['event']['sponsorPoster'];
    $content['sponsorRosterVersion'] = 1;
    return $content;
}

function update_international_roster(array $content): array {
    if (($content['internationalRosterVersion'] ?? 0) >= 1) {
        return $content;
    }

    $official = json_decode((string) file_get_contents(OFFICIAL_FILE), true);
    $speakers = array_column($content['speakers'] ?? [], null, 'id');
    $aliases = ['faisal-butt-2' => 'faisal-butt', 'margret-fok' => 'margaret-fok'];
    foreach ($aliases as $old => $id) {
        if (isset($speakers[$old])) {
            $speakers[$id] = array_replace($speakers[$id] ?? [], $speakers[$old], ['id' => $id]);
            unset($speakers[$old]);
        }
    }
    foreach ($official['speakers'] as $person) {
        if ($person['category'] === 'International') {
            $id = $person['id'];
            $identity = array_intersect_key($person, array_flip(['name', 'country', 'category', 'photo']));
            $speakers[$id] = array_replace($person, $speakers[$id] ?? [], $identity);
        }
    }
    $canonical = static fn ($id) => $aliases[$id] ?? $id;
    $remap = static fn (array $ids): array => array_values(array_unique(array_map($canonical, $ids)));
    foreach ($content['sessions'] ?? [] as $index => $session) {
        $session['speakers'] = $remap($session['speakers'] ?? []);
        foreach ($session['faculty'] ?? [] as $i => $entry) {
            $session['faculty'][$i]['speaker'] = $canonical($entry['speaker']);
        }
        foreach ($session['presentations'] ?? [] as $i => $item) {
            $session['presentations'][$i]['speakers'] = $remap($item['speakers'] ?? []);
            if (isset($item['moderator'])) {
                $session['presentations'][$i]['moderator'] = $canonical($item['moderator']);
            }
        }
        $content['sessions'][$index] = $session;
    }
    $content['speakers'] = array_values($speakers);
    $content['internationalRosterVersion'] = 1;
    return $content;
}

function update_bundled_programme(array $content): array {
    // Replace earlier bundled timetables only when the saved copy is intact.
    $old = json_encode($content['sessions'] ?? null, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $previous = [
        'd99cdd7861eb1999763afe29baa20e4f7673690fc0c783259ecaf88005c1dc62',
        '2ed93bcb3176ab673e455ebabdbb7de223410700f054d6d9826872962a474336',
    ];
    if (!in_array(hash('sha256', $old), $previous, true)) {
        return $content;
    }

    $official = json_decode((string) file_get_contents(OFFICIAL_FILE), true);
    $speakers = array_column($official['speakers'], null, 'id');
    foreach ($content['speakers'] ?? [] as $speaker) {
        $id = $speaker['id'];
        $speakers[$id] = array_replace($speakers[$id] ?? [], $speaker);
    }
    foreach ($speakers as &$speaker) {
        if (($speaker['category'] ?? '') === 'International') {
            $speaker['photo'] = '';
        }
    }
    unset($speaker);
    $content['speakers'] = array_values($speakers);
    $content['sessions'] = $official['sessions'];
    $content['event']['programmePdf'] = $official['event']['programmePdf'];
    if (empty($content['sponsors'])) {
        $content['sponsors'] = $official['sponsors'];
        $content['event']['sponsorPoster'] = $official['event']['sponsorPoster'];
    }
    return $content;
}

function save_content(array $data): string {
    ensure_dirs();
    if (file_exists(CONTENT_FILE)) {
        copy(CONTENT_FILE, BACKUP_DIR . '/content-' . date('Ymd-His') . '.json');
        $files = glob(BACKUP_DIR . '/content-*.json') ?: [];
        rsort($files);
        foreach (array_slice($files, MAX_BACKUPS) as $old) @unlink($old);
    }
    $data['updated'] = gmdate('c');
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $tmp = CONTENT_FILE . '.tmp';
    file_put_contents($tmp, $json, LOCK_EX);
    rename($tmp, CONTENT_FILE); // atomic swap → app never reads a half-written file
    return $data['updated'];
}

function json_out($data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function base_url(): string {
    // URL path of the app root, e.g. "/" or "/app/"
    $script = str_replace('\\', '/', $_SERVER['SCRIPT_NAME'] ?? '/admin/index.php');
    return rtrim(dirname(dirname($script)), '/') . '/';
}
