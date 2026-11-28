<?php

declare(strict_types=1);

namespace App\Auth;

use App\Database\Connection;
use App\Http\HttpException;

/**
 * Lockout and rate limiting based on the auth_attempts table.
 *
 * - Per identifier: after N failures (since the last success) within the window, further
 *   attempts are refused for the window. Works the same for unknown identifiers, so the
 *   response never reveals whether an account exists.
 * - Per IP: caps failures from one address across all identifiers.
 */
final class Throttle
{
    public static function record(string $action, string $identifier, string $ip, bool $succeeded): void
    {
        Connection::execute(
            'INSERT INTO auth_attempts (action, identifier, ip_address, succeeded) VALUES (?, ?, ?, ?)',
            [$action, self::normalise($identifier), $ip, (int) $succeeded]
        );
    }

    /** Failures for this identifier since its last success, within the window. */
    public static function identifierFailures(string $action, string $identifier, int $windowMinutes): int
    {
        $id = self::normalise($identifier);
        return (int) Connection::fetchValue(
            'SELECT COUNT(*) FROM auth_attempts
             WHERE action = ? AND identifier = ? AND succeeded = 0
               AND created_at > UTC_TIMESTAMP() - INTERVAL ? MINUTE
               AND created_at > COALESCE((SELECT MAX(s.created_at) FROM auth_attempts s
                                          WHERE s.action = ? AND s.identifier = ? AND s.succeeded = 1), \'1970-01-01\')',
            [$action, $id, $windowMinutes, $action, $id]
        );
    }

    public static function ipFailures(string $action, string $ip, int $windowMinutes): int
    {
        return (int) Connection::fetchValue(
            'SELECT COUNT(*) FROM auth_attempts
             WHERE action = ? AND ip_address = ? AND succeeded = 0 AND created_at > UTC_TIMESTAMP() - INTERVAL ? MINUTE',
            [$action, $ip, $windowMinutes]
        );
    }

    /** Throws 429 if either limit is reached. */
    public static function guard(string $action, string $identifier, string $ip, int $maxPerIdentifier, int $maxPerIp, int $windowMinutes): void
    {
        if (
            self::identifierFailures($action, $identifier, $windowMinutes) >= $maxPerIdentifier
            || self::ipFailures($action, $ip, $windowMinutes) >= $maxPerIp
        ) {
            throw new HttpException(
                429,
                "Too many attempts. Please wait {$windowMinutes} minutes and try again.",
                [],
                ['Retry-After' => (string) ($windowMinutes * 60)],
                'too_many_attempts'
            );
        }
    }

    public static function normalise(string $identifier): string
    {
        return substr(strtolower(trim($identifier)), 0, 190);
    }
}
