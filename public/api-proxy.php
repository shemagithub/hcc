<?php
/**
 * Same-origin API proxy for Hostinger static frontend.
 * Browser calls /api/... on management.hccafrica.com → this script → backend.hccafrica.com
 */
declare(strict_types=1);

$backendBase = getenv('HCC_API_ORIGIN') ?: 'https://backend.hccafrica.com';
$backendBase = rtrim($backendBase, '/');

$path = $_GET['__path'] ?? '';
$path = ltrim((string)$path, '/');
$path = preg_replace('#^api/#', '', $path);
$target = $backendBase . '/api/' . $path;

$query = $_GET;
unset($query['__path']);
if (!empty($query)) {
    $target .= '?' . http_build_query($query);
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

$incomingHeaders = [];
if (function_exists('getallheaders')) {
    $incomingHeaders = getallheaders() ?: [];
} else {
    foreach ($_SERVER as $key => $value) {
        if (str_starts_with($key, 'HTTP_')) {
            $name = str_replace(' ', '-', ucwords(strtolower(str_replace('_', ' ', substr($key, 5)))));
            $incomingHeaders[$name] = $value;
        }
    }
    if (!empty($_SERVER['CONTENT_TYPE'])) {
        $incomingHeaders['Content-Type'] = $_SERVER['CONTENT_TYPE'];
    }
}

// Hostinger/Apache may only expose Authorization via these CGI vars
$auth =
    ($incomingHeaders['Authorization'] ?? null)
    ?: ($incomingHeaders['authorization'] ?? null)
    ?: ($_SERVER['HTTP_AUTHORIZATION'] ?? null)
    ?: ($_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? null)
    ?: ($_SERVER['Authorization'] ?? null);

if ($auth) {
    $incomingHeaders['Authorization'] = $auth;
}

$headers = [];
foreach ($incomingHeaders as $name => $value) {
    $lower = strtolower((string)$name);
    if (in_array($lower, ['host', 'content-length', 'connection', 'accept-encoding'], true)) {
        continue;
    }
    $headers[] = $name . ': ' . $value;
}

$body = null;
if (!in_array($method, ['GET', 'HEAD'], true)) {
    $body = file_get_contents('php://input');
}

$ch = curl_init($target);
curl_setopt_array($ch, [
    CURLOPT_CUSTOMREQUEST => $method,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => false,
    CURLOPT_HEADER => true,
    CURLOPT_HTTPHEADER => $headers,
    CURLOPT_TIMEOUT => 120,
    CURLOPT_SSL_VERIFYPEER => true,
]);

if ($body !== null && $body !== false) {
    curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
}

$response = curl_exec($ch);
if ($response === false) {
    http_response_code(502);
    header('Content-Type: application/json');
    echo json_encode([
        'success' => false,
        'message' => 'API proxy failed: ' . curl_error($ch),
    ]);
    exit;
}

$status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
$headerSize = (int) curl_getinfo($ch, CURLINFO_HEADER_SIZE);
curl_close($ch);

$rawHeaders = substr($response, 0, $headerSize);
$rawBody = substr($response, $headerSize);

// Hostinger CDN HTML challenge → clearer JSON for the SPA
if (
    $status === 403
    && is_string($rawBody)
    && (stripos($rawBody, '<html') !== false || stripos($rawBody, 'Just a moment') !== false || stripos($rawBody, 'Checking your browser') !== false)
) {
    http_response_code(503);
    header('Content-Type: application/json');
    echo json_encode([
        'success' => false,
        'code' => 'ERR_HOSTINGER_CDN',
        'message' => 'Hostinger CDN blocked the API request. In hPanel for backend.hccafrica.com set CDN Security to Essentially Off (or disable CDN), then retry.',
    ]);
    exit;
}

http_response_code($status);

foreach (explode("\r\n", $rawHeaders) as $line) {
    if ($line === '' || stripos($line, 'HTTP/') === 0) {
        continue;
    }
    $lower = strtolower($line);
    if (
        str_starts_with($lower, 'transfer-encoding:') ||
        str_starts_with($lower, 'connection:') ||
        str_starts_with($lower, 'content-encoding:') ||
        str_starts_with($lower, 'content-length:')
    ) {
        continue;
    }
    header($line, false);
}

echo $rawBody;
