<?php

declare(strict_types=1);

use App\Http\Response;
use App\Support\Config;
use App\Support\Env;

define('API_ROOT', dirname(__DIR__));

// PSR-4 style autoloader for the App\ namespace (no Composer needed on the host).
spl_autoload_register(static function (string $class): void {
    $prefix = 'App\\';
    if (strncmp($class, $prefix, strlen($prefix)) !== 0) {
        return;
    }
    $file = __DIR__ . '/' . str_replace('\\', '/', substr($class, strlen($prefix))) . '.php';
    if (is_file($file)) {
        require $file;
    }
});

// The test runner points this at .env.testing (a separate database). Only a bare file name is accepted.
$envFile = getenv('APP_ENV_FILE');
Env::load(API_ROOT . '/' . (is_string($envFile) && preg_match('/^\.env(\.[a-z]+)?$/', $envFile) ? $envFile : '.env'));
Config::load(require API_ROOT . '/config/app.php');

date_default_timezone_set('UTC'); // store and compute in UTC; display in Africa/Accra

$debug = Config::get('app.debug');
ini_set('display_errors', '0');
error_reporting(E_ALL);

set_error_handler(static function (int $severity, string $message, string $file, int $line): bool {
    if (!(error_reporting() & $severity)) {
        return false;
    }
    if ($severity === E_DEPRECATED || $severity === E_USER_DEPRECATED) {
        error_log("[api] deprecated: {$message} in {$file}:{$line}");
        return true; // a host PHP upgrade must not take the system down
    }
    throw new ErrorException($message, 0, $severity, $file, $line);
});

set_exception_handler(static function (Throwable $e) use ($debug): void {
    error_log('[api] ' . $e::class . ': ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
    $body = ['success' => false, 'message' => 'An unexpected error occurred.'];
    if ($debug) {
        $body['debug'] = [
            'type' => $e::class,
            'message' => $e->getMessage(),
            'at' => $e->getFile() . ':' . $e->getLine(),
        ];
    }
    Response::json($body, 500)->send();
});
