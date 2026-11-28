<?php

declare(strict_types=1);

// Usage: php cli/create-admin.php "Full Name" admin@example.com
// The password is read from standard input (one line) so it never appears in shell history:
//   php cli/create-admin.php "Ama Mensah" ama@college.edu.gh < password.txt

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require __DIR__ . '/../src/bootstrap.php';

use App\Audit\AuditLogger;
use App\Auth\Password;
use App\Repositories\UserRepository;

[$script, $name, $email] = $argv + [null, null, null];
if (!$name || !$email || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    fwrite(STDERR, "Usage: php cli/create-admin.php \"Full Name\" email@example.com  (password on stdin)\n");
    exit(1);
}

fwrite(STDERR, 'Password: ');
$password = rtrim((string) fgets(STDIN), "\r\n");
if ($error = Password::policyError($password, [$name, $email])) {
    fwrite(STDERR, "\nRejected: {$error}\n");
    exit(1);
}
if (UserRepository::findByIdentifier($email) !== null) {
    fwrite(STDERR, "\nA user with that email already exists.\n");
    exit(1);
}

$id = UserRepository::create([
    'role_id' => UserRepository::roleIdBySlug('super_admin'),
    'full_name' => $name,
    'email' => strtolower($email),
    'password_hash' => Password::hash($password),
]);
AuditLogger::record('user.created', null, null, 'user', $id, ['role' => 'super_admin', 'via' => 'cli']);
fwrite(STDERR, "\n");
echo "Super administrator created (user #{$id}).\n";
