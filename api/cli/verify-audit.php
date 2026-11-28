<?php

declare(strict_types=1);

// Usage: php cli/verify-audit.php — checks the audit trail hash chain end to end.

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require __DIR__ . '/../src/bootstrap.php';

use App\Audit\AuditLogger;

$broken = AuditLogger::verify();
if ($broken === null) {
    echo "Audit trail intact.\n";
    exit(0);
}
echo "AUDIT TRAIL BROKEN at row #{$broken}: that row or an earlier one was altered or deleted.\n";
exit(2);
