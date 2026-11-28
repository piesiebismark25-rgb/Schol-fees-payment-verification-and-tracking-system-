<?php

declare(strict_types=1);

use App\Support\Env;

$env = Env::get('APP_ENV', 'production');

if (!in_array($env, ['local', 'testing', 'production'], true)) {
    throw new RuntimeException("APP_ENV must be local, testing or production (got '{$env}').");
}

$appKey = Env::required('APP_KEY');
if (strlen($appKey) < 32) {
    throw new RuntimeException('APP_KEY must be at least 32 characters. Generate one with: php -r "echo bin2hex(random_bytes(32));"');
}

return [
    'app' => [
        'env' => $env,
        // Debug output is never allowed in production, whatever the .env says.
        'debug' => $env !== 'production' && Env::bool('APP_DEBUG'),
        'url' => rtrim(Env::required('APP_URL'), '/'),
        'key' => $appKey,
        // Enables the browser installer (/setup). Leave empty except while installing or migrating.
        'setup_token' => (string) Env::get('SETUP_TOKEN', ''),
        'display_timezone' => Env::get('APP_DISPLAY_TIMEZONE', 'Africa/Accra'),
        'currency' => 'GHS',
    ],
    'db' => [
        'host' => Env::required('DB_HOST'),
        'port' => (int) Env::get('DB_PORT', '3306'),
        'name' => Env::required('DB_NAME'),
        'user' => Env::required('DB_USER'),
        'pass' => Env::get('DB_PASS', ''),
    ],
];
