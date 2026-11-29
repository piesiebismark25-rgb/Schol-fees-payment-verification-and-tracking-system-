<?php

declare(strict_types=1);

namespace App\Audit;

use App\Database\Connection;
use App\Http\Request;
use DateTimeImmutable;
use DateTimeZone;

/**
 * Append-only, hash-chained audit trail.
 *
 * hash = SHA-256(prev_hash | occurred_at | actor | action | entity | details)
 * Changing or deleting any past row breaks every hash after it, which verify() detects.
 */
final class AuditLogger
{
    private const GENESIS = '0000000000000000000000000000000000000000000000000000000000000000';

    /**
     * @param array<string, mixed>|null $actor user row with id, full_name, role_slug (null = system/anonymous)
     * @param array<string, mixed> $details never include passwords, tokens or secrets
     */
    public static function record(
        string $action,
        ?array $actor,
        ?Request $request = null,
        ?string $entityType = null,
        string|int|null $entityId = null,
        array $details = [],
        /** Development seeding only (cli/seed-demo.php); live code always records "now". */
        ?DateTimeImmutable $at = null,
    ): void {
        $occurredAt = ($at ?? new DateTimeImmutable('now', new DateTimeZone('UTC')))->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d H:i:s.u');
        $row = [
            'occurred_at' => $occurredAt,
            'actor_user_id' => isset($actor['id']) ? (int) $actor['id'] : null,
            'actor_name' => (string) ($actor['full_name'] ?? 'System'),
            'actor_role' => (string) ($actor['role_slug'] ?? ($actor === null ? 'anonymous' : 'system')),
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId === null ? null : (string) $entityId,
            'ip_address' => $request?->ip,
            'user_agent' => $request?->userAgent,
            'details_json' => $details === [] ? null : json_encode($details, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
        ];

        Connection::transaction(static function () use ($row): void {
            // Lock the newest row so concurrent writers chain in a strict order.
            $prev = Connection::fetchValue('SELECT hash FROM audit_logs ORDER BY id DESC LIMIT 1 FOR UPDATE');
            $row['prev_hash'] = is_string($prev) ? $prev : self::GENESIS;
            $row['hash'] = self::hashRow($row);

            Connection::execute(
                'INSERT INTO audit_logs (occurred_at, actor_user_id, actor_name, actor_role, action, entity_type, entity_id,
                    ip_address, user_agent, details_json, prev_hash, hash)
                 VALUES (:occurred_at, :actor_user_id, :actor_name, :actor_role, :action, :entity_type, :entity_id,
                    :ip_address, :user_agent, :details_json, :prev_hash, :hash)',
                $row
            );
        });
    }

    /**
     * Walks the whole chain. Returns null if intact, or the id of the first broken row.
     */
    public static function verify(): ?int
    {
        $expectedPrev = self::GENESIS;
        $stmt = Connection::get()->query(
            'SELECT id, occurred_at, actor_user_id, actor_name, actor_role, action, entity_type, entity_id,
                    details_json, prev_hash, hash FROM audit_logs ORDER BY id'
        );
        while ($row = $stmt->fetch()) {
            if ($row['prev_hash'] !== $expectedPrev || self::hashRow($row) !== $row['hash']) {
                return (int) $row['id'];
            }
            $expectedPrev = $row['hash'];
        }
        return null;
    }

    /** @param array<string, mixed> $row */
    private static function hashRow(array $row): string
    {
        // occurred_at is normalised to 6 fractional digits so DB round-trips hash identically.
        $occurred = (new DateTimeImmutable((string) $row['occurred_at'], new DateTimeZone('UTC')))->format('Y-m-d H:i:s.u');
        return hash('sha256', implode('|', [
            $row['prev_hash'],
            $occurred,
            (string) ($row['actor_user_id'] ?? ''),
            (string) $row['actor_name'],
            (string) $row['actor_role'],
            (string) $row['action'],
            (string) ($row['entity_type'] ?? ''),
            (string) ($row['entity_id'] ?? ''),
            (string) ($row['details_json'] ?? ''),
        ]));
    }
}
