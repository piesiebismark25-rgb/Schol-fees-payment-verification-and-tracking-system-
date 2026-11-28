<?php

declare(strict_types=1);

namespace App\Auth;

use App\Audit\AuditLogger;
use App\Database\Connection;
use App\Http\HttpException;
use App\Http\Request;
use App\Repositories\UserRepository;
use App\Support\Settings;

final class AuthService
{
    private const IP_MAX_FAILURES = 50;
    private const RESET_TOKEN_TTL_HOURS = 24;

    /** @var array<string, mixed>|null cached for the current request */
    private static ?array $current = null;

    /** @return array<string, mixed> presented user */
    public static function login(string $identifier, string $password, Request $request): array
    {
        $threshold = Settings::int('security.lockout_threshold', 5);
        $window = Settings::int('security.lockout_minutes', 15);

        Throttle::guard('login', $identifier, $request->ip, $threshold, self::IP_MAX_FAILURES, $window);

        $user = UserRepository::findByIdentifier($identifier);
        // Always run a hash check so response time does not reveal whether the account exists.
        $valid = Password::verify($password, $user['password_hash'] ?? Password::dummyHash()) && $user !== null;

        if (!$valid) {
            Throttle::record('login', $identifier, $request->ip, false);
            $failures = Throttle::identifierFailures('login', $identifier, $window);
            AuditLogger::record('auth.login_failed', $user, $request, 'user', $user['id'] ?? null, [
                'identifier' => Throttle::normalise($identifier),
                'failures_in_window' => $failures,
            ]);
            if ($failures >= $threshold) {
                AuditLogger::record('auth.locked_out', $user, $request, 'user', $user['id'] ?? null, [
                    'identifier' => Throttle::normalise($identifier),
                    'minutes' => $window,
                ]);
            }
            throw new HttpException(401, 'The email address or password is incorrect.', [], [], 'invalid_credentials');
        }

        if ($user['status'] !== 'active') {
            Throttle::record('login', $identifier, $request->ip, false);
            AuditLogger::record('auth.login_inactive', $user, $request, 'user', $user['id']);
            throw new HttpException(403, 'This account has been deactivated. Contact the Accounts Office administrator.', [], [], 'account_inactive');
        }

        if (Password::needsRehash($user['password_hash'])) {
            UserRepository::rehash((int) $user['id'], Password::hash($password));
        }

        Throttle::record('login', $identifier, $request->ip, true);
        UserRepository::touchLogin((int) $user['id']);
        Session::login((int) $user['id']);
        AuditLogger::record('auth.login', $user, $request, 'user', $user['id']);

        self::$current = UserRepository::present(UserRepository::findById((int) $user['id']));
        return self::$current;
    }

    public static function logout(Request $request): void
    {
        $user = self::currentUser();
        if ($user !== null) {
            AuditLogger::record('auth.logout', self::actor($user), $request, 'user', $user['id']);
        }
        Session::destroy();
        self::$current = null;
    }

    /** @return array<string, mixed>|null presented user, or null if not signed in */
    public static function currentUser(): ?array
    {
        if (self::$current !== null) {
            return self::$current;
        }
        $userId = Session::userId();
        if ($userId === null) {
            return null;
        }
        $user = UserRepository::findById($userId);
        if ($user === null || $user['status'] !== 'active') {
            Session::destroy(); // deactivated accounts lose their session immediately
            return null;
        }
        return self::$current = UserRepository::present($user);
    }

    /** @param array<string, mixed> $user presented user */
    public static function changePassword(array $user, string $current, string $new, Request $request): void
    {
        $row = UserRepository::findById((int) $user['id']);
        if ($row === null || !Password::verify($current, $row['password_hash'])) {
            AuditLogger::record('auth.password_change_failed', self::actor($user), $request, 'user', $user['id']);
            throw HttpException::validation(['current_password' => 'Your current password is incorrect.']);
        }
        if (Password::verify($new, $row['password_hash'])) {
            throw HttpException::validation(['new_password' => 'Choose a password different from your current one.']);
        }
        if ($error = Password::policyError($new, [$row['full_name'], $row['email']])) {
            throw HttpException::validation(['new_password' => $error]);
        }

        UserRepository::updatePassword((int) $user['id'], Password::hash($new));
        Session::regenerate();
        self::$current = null;
        AuditLogger::record('auth.password_changed', self::actor($user), $request, 'user', $user['id']);
    }

    /**
     * "Forgot password": records a request for an administrator to action (no email until Phase 10).
     * Always returns normally, whether or not the account exists.
     */
    public static function requestReset(string $identifier, Request $request): void
    {
        Throttle::guard('password_forgot', $identifier, $request->ip, 3, 10, 60);
        Throttle::record('password_forgot', $identifier, $request->ip, false); // counts toward the limit either way

        $user = UserRepository::findByIdentifier($identifier);
        if ($user === null || $user['status'] !== 'active') {
            return;
        }
        $pending = Connection::fetchValue(
            "SELECT id FROM password_reset_requests WHERE user_id = ? AND status = 'pending'",
            [$user['id']]
        );
        if ($pending === null) {
            Connection::execute(
                'INSERT INTO password_reset_requests (user_id, ip_address) VALUES (?, ?)',
                [$user['id'], $request->ip]
            );
            AuditLogger::record('auth.password_reset_requested', $user, $request, 'user', $user['id']);
        }
    }

    /**
     * Issues a one-time reset token for a user (used by administrators in Phase 2).
     * Returns the plain token; only its hash is stored.
     */
    public static function issueResetToken(int $userId, ?int $issuedBy): string
    {
        $token = bin2hex(random_bytes(32));
        Connection::transaction(static function () use ($userId, $issuedBy, $token): void {
            // Invalidate earlier unused tokens for this user.
            Connection::execute('UPDATE password_resets SET used_at = UTC_TIMESTAMP() WHERE user_id = ? AND used_at IS NULL', [$userId]);
            Connection::execute(
                'INSERT INTO password_resets (user_id, token_hash, expires_at, issued_by)
                 VALUES (?, ?, UTC_TIMESTAMP() + INTERVAL ? HOUR, ?)',
                [$userId, hash('sha256', $token), self::RESET_TOKEN_TTL_HOURS, $issuedBy]
            );
        });
        return $token;
    }

    public static function resetWithToken(string $token, string $newPassword, Request $request): void
    {
        Throttle::guard('password_reset', 'token', $request->ip, PHP_INT_MAX, 10, 60);

        $reset = Connection::fetchOne(
            'SELECT id, user_id FROM password_resets
             WHERE token_hash = ? AND used_at IS NULL AND expires_at > UTC_TIMESTAMP()',
            [hash('sha256', $token)]
        );
        $user = $reset ? UserRepository::findById((int) $reset['user_id']) : null;
        if ($reset === null || $user === null || $user['status'] !== 'active') {
            Throttle::record('password_reset', 'token', $request->ip, false);
            throw new HttpException(400, 'This reset link is invalid or has expired. Ask the administrator for a new one.', [], [], 'invalid_reset_token');
        }
        if ($error = Password::policyError($newPassword, [$user['full_name'], $user['email']])) {
            throw HttpException::validation(['new_password' => $error]);
        }

        Connection::transaction(static function () use ($reset, $user, $newPassword): void {
            UserRepository::updatePassword((int) $user['id'], Password::hash($newPassword));
            Connection::execute('UPDATE password_resets SET used_at = UTC_TIMESTAMP() WHERE id = ?', [$reset['id']]);
            Connection::execute(
                "UPDATE password_reset_requests SET status = 'resolved', resolved_at = UTC_TIMESTAMP()
                 WHERE user_id = ? AND status = 'pending'",
                [$user['id']]
            );
        });
        Throttle::record('password_reset', 'token', $request->ip, true);
        AuditLogger::record('auth.password_reset', $user, $request, 'user', $user['id']);
    }

    /**
     * Audit actor shape from a presented user.
     * @param array<string, mixed> $user
     * @return array<string, mixed>
     */
    public static function actor(array $user): array
    {
        return ['id' => $user['id'], 'full_name' => $user['full_name'], 'role_slug' => $user['role']['slug'] ?? 'unknown'];
    }
}
