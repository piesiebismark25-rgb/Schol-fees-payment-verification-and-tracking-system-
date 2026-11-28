<?php

declare(strict_types=1);

namespace App\Auth;

use App\Support\Config;
use App\Support\Settings;

/**
 * Cookie-based PHP session, hardened:
 *  - HttpOnly, SameSite=Lax, Secure when the site runs on HTTPS
 *  - strict mode (rejects session IDs the server did not create)
 *  - idle and absolute timeouts
 *  - ID regenerated on login and on password change
 */
final class Session
{
    private static bool $started = false;

    public static function start(): void
    {
        if (self::$started || session_status() === PHP_SESSION_ACTIVE) {
            self::$started = true;
            return;
        }

        $secure = str_starts_with((string) Config::get('app.url'), 'https://');

        ini_set('session.use_strict_mode', '1');
        ini_set('session.use_only_cookies', '1');
        ini_set('session.use_trans_sid', '0');
        ini_set('session.gc_maxlifetime', (string) (self::absoluteSeconds() + 300));

        session_name($secure ? '__Host-sfvt' : 'sfvt');
        session_set_cookie_params([
            'lifetime' => 0,
            'path' => '/',
            'secure' => $secure,
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        session_start();
        self::$started = true;
    }

    public static function login(int $userId): void
    {
        self::start();
        session_regenerate_id(true);
        $now = time();
        $_SESSION = [
            'user_id' => $userId,
            'authenticated_at' => $now,
            'last_seen_at' => $now,
            'csrf' => bin2hex(random_bytes(32)),
        ];
    }

    /** Returns the logged-in user id, or null if there is none or the session has expired. */
    public static function userId(): ?int
    {
        self::start();
        $userId = $_SESSION['user_id'] ?? null;
        if (!is_int($userId)) {
            return null;
        }

        $now = time();
        $idleExpired = $now - (int) ($_SESSION['last_seen_at'] ?? 0) > self::idleSeconds();
        $absoluteExpired = $now - (int) ($_SESSION['authenticated_at'] ?? 0) > self::absoluteSeconds();
        if ($idleExpired || $absoluteExpired) {
            self::destroy();
            return null;
        }

        $_SESSION['last_seen_at'] = $now;
        return $userId;
    }

    public static function regenerate(): void
    {
        self::start();
        session_regenerate_id(true);
    }

    public static function csrfToken(): string
    {
        self::start();
        if (!isset($_SESSION['csrf']) || !is_string($_SESSION['csrf'])) {
            $_SESSION['csrf'] = bin2hex(random_bytes(32));
        }
        return $_SESSION['csrf'];
    }

    public static function destroy(): void
    {
        self::start();
        $_SESSION = [];
        $params = session_get_cookie_params();
        setcookie(session_name(), '', [
            'expires' => time() - 3600,
            'path' => $params['path'],
            'secure' => $params['secure'],
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        session_destroy();
        self::$started = false;
    }

    public static function idleSeconds(): int
    {
        return max(5, Settings::int('security.session_idle_minutes', 30)) * 60;
    }

    public static function absoluteSeconds(): int
    {
        return max(1, Settings::int('security.session_absolute_hours', 8)) * 3600;
    }
}
