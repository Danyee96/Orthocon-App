<?php
/**
 * Public read-only content endpoint used by the app.
 * Returns /storage/content.json (edited in /admin), or the bundled demo data.
 */
declare(strict_types=1);
require dirname(__DIR__) . '/admin/lib.php';

header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-cache, must-revalidate');
header('X-Content-Type-Options: nosniff');

$file = file_exists(CONTENT_FILE) ? CONTENT_FILE : DEMO_FILE;
$etag = '"' . md5_file($file) . '"';
header('ETag: ' . $etag);
if (trim($_SERVER['HTTP_IF_NONE_MATCH'] ?? '') === $etag) { http_response_code(304); exit; }

readfile($file);
