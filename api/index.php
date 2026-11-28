<?php

declare(strict_types=1);

/*
 * Front controller. Every request under /api is rewritten here by .htaccess
 * (on Apache / InfinityFree) or by the PHP built-in server during local development.
 */

use App\Database\Connection;
use App\Http\Response;
use App\Http\Router;
use App\Support\Config;

require __DIR__ . '/src/bootstrap.php';

$router = new Router();

$router->get('/health', static function (): Response {
    $database = ['connected' => false];
    try {
        $version = Connection::get()->query('SELECT VERSION()')->fetchColumn();
        $database = ['connected' => true];
        if (Config::get('app.debug')) {
            $database['server_version'] = $version;
        }
    } catch (Throwable $e) {
        error_log('[health] database check failed: ' . $e->getMessage());
        if (Config::get('app.debug')) {
            $database['error'] = $e->getMessage();
        }
    }

    return Response::json([
        'success' => $database['connected'],
        'status' => $database['connected'] ? 'healthy' : 'degraded',
        'environment' => Config::get('app.env'),
        'database' => $database,
        'time' => gmdate('c'),
    ], $database['connected'] ? 200 : 503);
});

// Used once in Phase 0 to confirm whether InfinityFree lets non-browser POSTs
// (e.g. bank webhooks) reach PHP. Removed when Phase 8 adds the real webhook endpoint.
$router->post('/probe/inbound', static function (): Response {
    return Response::json([
        'success' => true,
        'message' => 'Inbound server-to-server request reached PHP.',
        'time' => gmdate('c'),
    ]);
});

// Resolve the request path relative to the /api prefix.
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$path = preg_replace('#^/api(?=/|$)#', '', $path) ?: '/';

$router->dispatch($_SERVER['REQUEST_METHOD'] ?? 'GET', $path)->send();
