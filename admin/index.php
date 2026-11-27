<?php
/** ORTHOCON Admin · login / first-time setup / dashboard shell */
declare(strict_types=1);
require __DIR__ . '/lib.php';
ensure_dirs();
start_session();
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
header('Cache-Control: no-store');

$error = '';
$mode = is_setup() ? 'login' : 'setup';

if (isset($_GET['logout'])) {
    $_SESSION = [];
    session_destroy();
    header('Location: ./');
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!hash_equals(csrf(), (string) ($_POST['csrf'] ?? ''))) {
        $error = 'Your session expired. Please try again.';
    } elseif ($mode === 'setup') {
        $u = trim((string) ($_POST['username'] ?? ''));
        $p = (string) ($_POST['password'] ?? '');
        if (!hash_equals(SETUP_CODE, (string) ($_POST['setup_code'] ?? ''))) $error = 'Setup code is incorrect (see admin/config.php).';
        elseif ($u === '' || strlen($p) < 8) $error = 'Choose a username and a password of at least 8 characters.';
        elseif ($p !== ($_POST['password2'] ?? '')) $error = 'Passwords do not match.';
        else {
            set_password($u, $p);
            session_regenerate_id(true);
            $_SESSION['admin'] = $u; touch_session();
            header('Location: ./'); exit;
        }
    } else {
        if (is_throttled()) $error = 'Too many attempts. Try again in 15 minutes.';
        else {
            $a = auth_data();
            $u = trim((string) ($_POST['username'] ?? ''));
            if ($a && hash_equals($a['username'], $u) && password_verify((string) ($_POST['password'] ?? ''), $a['hash'])) {
                clear_fails();
                session_regenerate_id(true);
                $_SESSION['admin'] = $u; touch_session();
                header('Location: ./'); exit;
            }
            record_fail();
            $error = 'Incorrect username or password.';
        }
    }
}

$h = fn($s) => htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8');
$v = @filemtime(__DIR__ . '/assets/admin.js') ?: 1;
?><!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>ORTHOCON Admin</title>
<link rel="icon" href="../assets/icons/favicon.png">
<link rel="stylesheet" href="assets/admin.css?v=<?= $v ?>">
</head>
<body>
<?php if (is_logged_in()): touch_session(); ?>
  <div id="admin" data-csrf="<?= $h(csrf()) ?>" data-user="<?= $h($_SESSION['admin']) ?>" data-base="../"></div>
  <script src="assets/admin.js?v=<?= $v ?>"></script>
<?php else: ?>
  <main class="auth">
    <form method="post" class="auth-card" autocomplete="on">
      <img src="../assets/icons/icon-192.png" alt="" width="56" height="56">
      <h1>ORTHOCON Admin</h1>
      <p><?= $mode === 'setup' ? 'First-time setup: create the admin login for the content dashboard.' : 'Sign in to edit the conference app content.' ?></p>
      <?php if ($error): ?><div class="alert"><?= $h($error) ?></div><?php endif; ?>
      <input type="hidden" name="csrf" value="<?= $h(csrf()) ?>">
      <?php if ($mode === 'setup'): ?><label>Setup code<input name="setup_code" required autocomplete="off" placeholder="From admin/config.php"></label><?php endif; ?>
      <label>Username<input name="username" required autocomplete="username" value="<?= $h($_POST['username'] ?? '') ?>"></label>
      <label>Password<input name="password" type="password" required minlength="<?= $mode === 'setup' ? 8 : 1 ?>" autocomplete="<?= $mode === 'setup' ? 'new-password' : 'current-password' ?>"></label>
      <?php if ($mode === 'setup'): ?><label>Confirm password<input name="password2" type="password" required minlength="8" autocomplete="new-password"></label><?php endif; ?>
      <button class="btn primary block"><?= $mode === 'setup' ? 'Create admin & continue' : 'Sign in' ?></button>
      <a class="back-link" href="../">← Back to app</a>
    </form>
  </main>
<?php endif; ?>
</body>
</html>
