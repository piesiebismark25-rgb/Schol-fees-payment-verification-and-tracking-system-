<?php

declare(strict_types=1);

use App\Audit\AuditLogger;
use App\Auth\AuthService;
use App\Auth\Password;
use App\Database\Connection;
use App\Repositories\UserRepository;
use Tests\Support\Assert;
use Tests\Support\Client;

const ADMIN_EMAIL = 'demo.admin@example.test';
const ADMIN_PASSWORD = 'Ledger-7-Harmattan';

/** Creates a staff user directly in the test database. */
$makeUser = static function (string $email, string $role = 'accounts_officer', bool $mustChange = false, string $password = 'Volta-River-2031'): int {
    return UserRepository::create([
        'role_id' => UserRepository::roleIdBySlug($role),
        'full_name' => 'DEMO ' . ucfirst(strtok($email, '@')),
        'email' => $email,
        'password_hash' => Password::hash($password),
        'must_change_password' => $mustChange,
    ]);
};

$signedIn = static function (array $ctx, string $email, string $password): Client {
    $c = new Client($ctx['base']);
    $c->primeCsrf();
    $res = $c->post('/auth/login', ['identifier' => $email, 'password' => $password]);
    Assert::status(200, $res, "login as {$email}");
    return $c;
};

return [
    // ── Setup ────────────────────────────────────────────────────────
    'Setup status reports migrated database with no users' => static function (array $ctx): void {
        $res = (new Client($ctx['base']))->get('/setup/status');
        Assert::status(200, $res);
        Assert::same(0, $res['json']['pending_migrations']);
        Assert::same(false, $res['json']['has_users']);
        Assert::same(true, $res['json']['setup_enabled']);
    },

    'Setup actions reject a missing or wrong token' => static function (array $ctx): void {
        $c = new Client($ctx['base']);
        Assert::status(403, $c->post('/setup/migrate'));
        Assert::status(403, $c->post('/setup/migrate', [], ['X-Setup-Token' => str_repeat('a', 48)]));
    },

    'Setup creates the first administrator exactly once' => static function (array $ctx): void {
        $c = new Client($ctx['base']);
        $h = ['X-Setup-Token' => $ctx['setup_token']];
        Assert::status(422, $c->post('/setup/admin', ['full_name' => 'Demo Admin', 'email' => ADMIN_EMAIL, 'password' => 'weak'], $h), 'weak password');
        Assert::status(201, $c->post('/setup/admin', ['full_name' => 'Demo Admin', 'email' => ADMIN_EMAIL, 'password' => ADMIN_PASSWORD], $h));
        Assert::status(409, $c->post('/setup/admin', ['full_name' => 'Second', 'email' => 'x@example.test', 'password' => ADMIN_PASSWORD], $h), 'second admin');
    },

    // ── CSRF & origin ────────────────────────────────────────────────
    'Login without a CSRF token is refused' => static function (array $ctx): void {
        $c = new Client($ctx['base']);
        $res = $c->post('/auth/login', ['identifier' => ADMIN_EMAIL, 'password' => ADMIN_PASSWORD], [], false);
        Assert::status(419, $res);
    },

    'Cross-site Origin is refused even with a token' => static function (array $ctx): void {
        $c = new Client($ctx['base']);
        $c->primeCsrf();
        $res = $c->post('/auth/login', ['identifier' => ADMIN_EMAIL, 'password' => ADMIN_PASSWORD], ['Origin' => 'https://evil.example']);
        Assert::status(403, $res);
    },

    // ── Login ────────────────────────────────────────────────────────
    'Wrong password and unknown account give the same answer' => static function (array $ctx): void {
        $c = new Client($ctx['base']);
        $c->primeCsrf();
        $wrong = $c->post('/auth/login', ['identifier' => ADMIN_EMAIL, 'password' => 'Not-the-password-1']);
        $unknown = $c->post('/auth/login', ['identifier' => 'nobody@example.test', 'password' => 'Not-the-password-1']);
        Assert::status(401, $wrong);
        Assert::status(401, $unknown);
        Assert::same($wrong['json']['message'], $unknown['json']['message']);
    },

    'Successful login returns the user with permissions and no password hash' => static function (array $ctx) use ($signedIn): void {
        $c = $signedIn($ctx, ADMIN_EMAIL, ADMIN_PASSWORD);
        $me = $c->get('/auth/me');
        Assert::status(200, $me);
        Assert::same('super_admin', $me['json']['user']['role']['slug']);
        Assert::true(in_array('users.manage', $me['json']['user']['permissions'], true), 'has users.manage');
        Assert::true(!str_contains($me['raw'], 'password_hash') && !str_contains($me['raw'], '$argon') && !str_contains($me['raw'], '$2y$'), 'hash leaked');
    },

    'Session cookie is HttpOnly and SameSite' => static function (array $ctx): void {
        $c = new Client($ctx['base']);
        $res = $c->get('/auth/csrf');
        $cookie = $res['headers']['set-cookie'] ?? '';
        Assert::true(stripos($cookie, 'httponly') !== false, 'HttpOnly missing');
        Assert::true(stripos($cookie, 'samesite=lax') !== false, 'SameSite missing');
    },

    'CSRF token rotates on login (old token stops working)' => static function (array $ctx): void {
        $c = new Client($ctx['base']);
        $c->primeCsrf();
        $before = $c->csrf;
        Assert::status(200, $c->post('/auth/login', ['identifier' => ADMIN_EMAIL, 'password' => ADMIN_PASSWORD]));
        Assert::true($before !== $c->csrf, 'token did not rotate');
        $stale = $c->post('/auth/logout', [], ['X-CSRF-Token' => $before], false);
        Assert::status(419, $stale);
        Assert::status(200, $c->post('/auth/logout'));
        Assert::status(401, $c->get('/auth/me'), 'logged out session must be gone');
    },

    'Protected endpoint without a session returns 401' => static function (array $ctx): void {
        Assert::status(401, (new Client($ctx['base']))->get('/auth/me'));
    },

    // ── Lockout ──────────────────────────────────────────────────────
    'Account locks after 5 failures, even for the right password' => static function (array $ctx) use ($makeUser): void {
        $makeUser('lock.me@example.test');
        $c = new Client($ctx['base']);
        $c->primeCsrf();
        for ($i = 0; $i < 5; $i++) {
            Assert::status(401, $c->post('/auth/login', ['identifier' => 'lock.me@example.test', 'password' => 'Wrong-password-' . $i]));
        }
        $locked = $c->post('/auth/login', ['identifier' => 'lock.me@example.test', 'password' => 'Volta-River-2031']);
        Assert::status(429, $locked);
        Assert::true(isset($locked['headers']['retry-after']), 'Retry-After header');
    },

    'Unknown accounts lock the same way (no account enumeration)' => static function (array $ctx): void {
        $c = new Client($ctx['base']);
        $c->primeCsrf();
        for ($i = 0; $i < 5; $i++) {
            $c->post('/auth/login', ['identifier' => 'ghost@example.test', 'password' => 'Wrong-password-' . $i]);
        }
        Assert::status(429, $c->post('/auth/login', ['identifier' => 'ghost@example.test', 'password' => 'Wrong-password-x']));
    },

    'Lockout is recorded in the audit trail' => static function (): void {
        $count = (int) Connection::fetchValue("SELECT COUNT(*) FROM audit_logs WHERE action = 'auth.locked_out'");
        Assert::true($count >= 2, "expected lockout audit entries, found {$count}");
    },

    // ── Account status ───────────────────────────────────────────────
    'Deactivated user cannot sign in and loses an existing session' => static function (array $ctx) use ($makeUser, $signedIn): void {
        $id = $makeUser('leaver@example.test');
        $c = $signedIn($ctx, 'leaver@example.test', 'Volta-River-2031');
        Connection::execute("UPDATE users SET status = 'inactive' WHERE id = ?", [$id]);
        Assert::status(401, $c->get('/auth/me'), 'existing session must end');

        $fresh = new Client($ctx['base']);
        $fresh->primeCsrf();
        Assert::status(403, $fresh->post('/auth/login', ['identifier' => 'leaver@example.test', 'password' => 'Volta-River-2031']));
    },

    // ── Password change ──────────────────────────────────────────────
    'Forced password change: flagged at login, cleared after changing' => static function (array $ctx) use ($makeUser, $signedIn): void {
        $makeUser('newstaff@example.test', 'accounts_officer', true);
        $c = $signedIn($ctx, 'newstaff@example.test', 'Volta-River-2031');
        Assert::same(true, $c->get('/auth/me')['json']['user']['must_change_password']);

        Assert::status(422, $c->post('/auth/change-password', ['current_password' => 'nope-nope-1', 'new_password' => 'Kakum-Canopy-88']), 'wrong current');
        Assert::status(422, $c->post('/auth/change-password', ['current_password' => 'Volta-River-2031', 'new_password' => 'short1']), 'weak new');
        Assert::status(422, $c->post('/auth/change-password', ['current_password' => 'Volta-River-2031', 'new_password' => 'Volta-River-2031']), 'same as old');

        $ok = $c->post('/auth/change-password', ['current_password' => 'Volta-River-2031', 'new_password' => 'Kakum-Canopy-88']);
        Assert::status(200, $ok);
        Assert::same(false, $ok['json']['user']['must_change_password']);
        Assert::status(200, $c->get('/auth/me'), 'session survives the change');

        $again = new Client($ctx['base']);
        $again->primeCsrf();
        Assert::status(200, $again->post('/auth/login', ['identifier' => 'newstaff@example.test', 'password' => 'Kakum-Canopy-88']), 'new password works');
    },

    // ── Forgot / reset ───────────────────────────────────────────────
    'Forgot password answers identically and queues a request for real accounts' => static function (array $ctx) use ($makeUser): void {
        $id = $makeUser('forgetful@example.test');
        $c = new Client($ctx['base']);
        $c->primeCsrf();
        $known = $c->post('/auth/forgot-password', ['identifier' => 'forgetful@example.test']);
        $unknown = $c->post('/auth/forgot-password', ['identifier' => 'nobody2@example.test']);
        Assert::status(200, $known);
        Assert::status(200, $unknown);
        Assert::same($known['json']['message'], $unknown['json']['message']);
        Assert::same(1, (int) Connection::fetchValue("SELECT COUNT(*) FROM password_reset_requests WHERE user_id = ? AND status = 'pending'", [$id]));
    },

    'Reset token works once, then is refused' => static function (array $ctx) use ($makeUser): void {
        $id = $makeUser('resetme@example.test');
        $token = AuthService::issueResetToken($id, null);
        Assert::same(0, (int) Connection::fetchValue('SELECT COUNT(*) FROM password_resets WHERE token_hash = ?', [$token]), 'plain token stored');

        $c = new Client($ctx['base']);
        $c->primeCsrf();
        Assert::status(200, $c->post('/auth/reset-password', ['token' => $token, 'new_password' => 'Mole-Park-Elephant-4']));
        Assert::status(400, $c->post('/auth/reset-password', ['token' => $token, 'new_password' => 'Another-Pass-55']), 'reuse');
        Assert::status(200, $c->post('/auth/login', ['identifier' => 'resetme@example.test', 'password' => 'Mole-Park-Elephant-4']));
    },

    // ── Headers & trail ──────────────────────────────────────────────
    'API responses carry security headers' => static function (array $ctx): void {
        $res = (new Client($ctx['base']))->get('/health');
        Assert::same('nosniff', $res['headers']['x-content-type-options'] ?? null);
        Assert::same('DENY', $res['headers']['x-frame-options'] ?? null);
        Assert::same('no-store', $res['headers']['cache-control'] ?? null);
    },

    'Audit trail is intact after the whole suite' => static function (): void {
        Assert::true((int) Connection::fetchValue("SELECT COUNT(*) FROM audit_logs WHERE action = 'auth.login'") > 0, 'logins recorded');
        Assert::same(null, AuditLogger::verify());
    },
];
