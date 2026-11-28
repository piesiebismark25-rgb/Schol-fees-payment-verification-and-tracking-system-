<?php

declare(strict_types=1);

namespace App\Database;

use RuntimeException;
use Throwable;

/**
 * Applies database/migrations/NNN_name.sql files in order and records each in schema_migrations.
 *
 * Migration files must contain plain statements separated by ";" at the end of a line
 * (no stored procedures / custom delimiters). MySQL auto-commits DDL, so a failing file
 * may be partially applied: keep each migration small and fix forward.
 */
final class Migrator
{
    public function __construct(private readonly string $directory)
    {
    }

    /** @return string[] versions not yet applied, in order */
    public function pending(): array
    {
        $this->ensureTable();
        $applied = array_flip(array_column(
            Connection::fetchAll('SELECT version FROM schema_migrations'),
            'version'
        ));
        return array_values(array_filter($this->available(), static fn (string $v) => !isset($applied[$v])));
    }

    /** @return string[] versions applied by this call */
    public function migrate(): array
    {
        $done = [];
        foreach ($this->pending() as $version) {
            $sql = (string) file_get_contents($this->directory . '/' . $version . '.sql');
            $pdo = Connection::get();
            foreach ($this->split($sql) as $i => $statement) {
                try {
                    $pdo->exec($statement);
                } catch (Throwable $e) {
                    throw new RuntimeException(sprintf(
                        'Migration %s failed at statement %d: %s',
                        $version,
                        $i + 1,
                        $e->getMessage()
                    ), 0, $e);
                }
            }
            Connection::execute('INSERT INTO schema_migrations (version) VALUES (?)', [$version]);
            $done[] = $version;
        }
        return $done;
    }

    /** @return string[] */
    private function available(): array
    {
        $files = glob($this->directory . '/[0-9][0-9][0-9]_*.sql') ?: [];
        $versions = array_map(static fn (string $f) => basename($f, '.sql'), $files);
        sort($versions, SORT_STRING);
        return $versions;
    }

    private function ensureTable(): void
    {
        Connection::get()->exec(
            'CREATE TABLE IF NOT EXISTS schema_migrations (
                version    VARCHAR(120) NOT NULL PRIMARY KEY,
                applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
        );
    }

    /** @return string[] */
    private function split(string $sql): array
    {
        // Drop full-line comments, then split on ";" at end of line.
        $lines = array_filter(
            preg_split('/\R/', $sql) ?: [],
            static fn (string $line) => !preg_match('/^\s*--/', $line)
        );
        $statements = preg_split('/;\s*(?:\R|$)/', implode("\n", $lines)) ?: [];
        return array_values(array_filter(array_map('trim', $statements), static fn (string $s) => $s !== ''));
    }
}
