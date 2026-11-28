<?php

declare(strict_types=1);

// Usage: php cli/migrate.php [--status]

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require __DIR__ . '/../src/bootstrap.php';

use App\Audit\AuditLogger;
use App\Database\Migrator;

$migrator = new Migrator(API_ROOT . '/database/migrations');

if (in_array('--status', $argv, true)) {
    $pending = $migrator->pending();
    echo $pending === [] ? "Database is up to date.\n" : "Pending:\n  " . implode("\n  ", $pending) . "\n";
    exit(0);
}

$applied = $migrator->migrate();
if ($applied === []) {
    echo "Nothing to migrate. Database is up to date.\n";
    exit(0);
}
AuditLogger::record('system.migrated', null, null, null, null, ['applied' => $applied, 'via' => 'cli']);
echo "Applied:\n  " . implode("\n  ", $applied) . "\n";
