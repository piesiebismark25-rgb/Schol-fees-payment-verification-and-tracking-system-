<?php

declare(strict_types=1);

namespace App\Auth;

/** Password hashing and policy. */
final class Password
{
    public const MIN_LENGTH = 10;

    /** A small list of passwords that are refused outright regardless of length. */
    private const COMMON = [
        'password12', 'password123', 'password1234', '1234567890', '0123456789', 'qwertyuiop',
        'administrator', 'welcome123', 'letmein123', 'iloveyou12', 'abcdefghij', '1111111111',
        'password@2025', 'password@2026', 'p@ssword123', 'changeme123',
    ];

    public static function hash(string $plain): string
    {
        return password_hash($plain, self::algorithm());
    }

    public static function verify(string $plain, string $hash): bool
    {
        return password_verify($plain, $hash);
    }

    public static function needsRehash(string $hash): bool
    {
        return password_needs_rehash($hash, self::algorithm());
    }

    /**
     * Returns an error message, or null if the password is acceptable.
     * @param string[] $personal values the password must not contain (name, email…)
     */
    public static function policyError(string $plain, array $personal = []): ?string
    {
        if (strlen($plain) < self::MIN_LENGTH) {
            return 'Use at least ' . self::MIN_LENGTH . ' characters.';
        }
        if (!preg_match('/[A-Za-z]/', $plain) || !preg_match('/\d/', $plain)) {
            return 'Use a mix of letters and numbers.';
        }
        if (in_array(strtolower($plain), self::COMMON, true)) {
            return 'This password is too common. Choose another.';
        }
        foreach ($personal as $value) {
            $value = strtolower(trim((string) $value));
            foreach (preg_split('/[\s@.]+/', $value) ?: [] as $part) {
                if (strlen($part) >= 4 && str_contains(strtolower($plain), $part)) {
                    return 'Do not include your name or email address in your password.';
                }
            }
        }
        return null;
    }

    /** A hash used to keep login timing equal when the account does not exist. */
    public static function dummyHash(): string
    {
        static $hash = null;
        return $hash ??= password_hash('timing-equaliser-not-a-real-password', self::algorithm());
    }

    private static function algorithm(): string|int
    {
        return defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_BCRYPT;
    }
}
