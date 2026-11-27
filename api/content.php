<?php
/**
 * Public read-only content endpoint used by the app.
 * Returns /storage/content.json (edited in /admin), or the bundled official conference data.
 */
declare(strict_types=1);
require dirname(__DIR__) . '/admin/lib.php';

header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-cache, must-revalidate');
header('X-Content-Type-Options: nosniff');

$json = json_encode(load_content(), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
$etag = '"' . md5($json) . '"';
header('ETag: ' . $etag);
if (trim($_SERVER['HTTP_IF_NONE_MATCH'] ?? '') === $etag) { http_response_code(304); exit; }

echo $json;
