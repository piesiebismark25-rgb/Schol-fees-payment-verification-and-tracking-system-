<?php

declare(strict_types=1);

namespace App\Support;

use App\Database\Connection;
use Throwable;

/** Key/value settings stored as JSON in the `settings` table, cached per request. */
final class Settings
{
    /** @var array<string, mixed>|null */
    private static ?array $cache = null;

    public static function get(string $key, mixed $default = null): mixed
    {
        self::load();
        return array_key_exists($key, self::$cache) ? self::$cache[$key] : $default;
    }

    public static function int(string $key, int $default): int
    {
        $value = self::get($key, $default);
        return is_numeric($value) ? (int) $value : $default;
    }

    /** @return array<string, mixed> all settings whose key starts with $prefix */
    public static function group(string $prefix): array
    {
        self::load();
        $out = [];
        foreach (self::$cache as $key => $value) {
            if (str_starts_with($key, $prefix . '.')) {
                $out[substr($key, strlen($prefix) + 1)] = $value;
            }
        }
        return $out;
    }

    /** Saves one setting (JSON-encoded). Callers are responsible for validation and auditing. */
    public static function set(string $key, mixed $value, ?int $userId): void
    {
        Connection::execute(
            'INSERT INTO settings (setting_key, value_json, updated_by) VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE value_json = VALUES(value_json), updated_by = VALUES(updated_by)',
            [$key, json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR), $userId]
        );
        self::$cache = null;
    }

    public static function flush(): void
    {
        self::$cache = null;
    }

    private static function load(): void
    {
        if (self::$cache !== null) {
            return;
        }
        self::$cache = [];
        try {
            foreach (Connection::fetchAll('SELECT setting_key, value_json FROM settings') as $row) {
                self::$cache[$row['setting_key']] = json_decode($row['value_json'], true);
            }
        } catch (Throwable) {
            // Table missing before the first migration: fall back to defaults.
        }
    }
}
