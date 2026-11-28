<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Audit\AuditLogger;
use App\Auth\AuthService;
use App\Database\Connection;
use App\Http\Request;
use App\Http\Response;
use App\Support\Paginator;

/** Read-only access to the audit trail (Head of Accounts, Auditor, Super Administrator). */
final class AuditController
{
    public static function index(Request $request): Response
    {
        $q = $request->query;
        $where = ['1 = 1'];
        $params = [];

        if (($action = (string) ($q['action'] ?? '')) !== '') {
            // "auth" matches every auth.* action; "auth.login" matches exactly.
            if (str_contains($action, '.')) {
                $where[] = 'action = ?';
                $params[] = $action;
            } else {
                $where[] = 'action LIKE ?';
                $params[] = addcslashes($action, '%_\\') . '.%';
            }
        }
        if (($actor = trim((string) ($q['actor'] ?? ''))) !== '') {
            $where[] = 'actor_name LIKE ?';
            $params[] = '%' . addcslashes($actor, '%_\\') . '%';
        }
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) ($q['from'] ?? ''))) {
            $where[] = 'occurred_at >= ?';
            $params[] = $q['from'] . ' 00:00:00';
        }
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) ($q['to'] ?? ''))) {
            $where[] = 'occurred_at < ? + INTERVAL 1 DAY';
            $params[] = $q['to'];
        }
        if (($entityType = (string) ($q['entity_type'] ?? '')) !== '' && ($entityId = (string) ($q['entity_id'] ?? '')) !== '') {
            $where[] = 'entity_type = ? AND entity_id = ?';
            array_push($params, $entityType, $entityId);
        }

        $page = Paginator::run(
            $request,
            'id, occurred_at, actor_user_id, actor_name, actor_role, action, entity_type, entity_id, ip_address, details_json',
            'FROM audit_logs WHERE ' . implode(' AND ', $where),
            'id DESC',
            $params,
            50
        );

        return Response::ok([
            'entries' => array_map(static fn (array $e) => [
                'id' => (int) $e['id'],
                'occurred_at' => substr((string) $e['occurred_at'], 0, 19),
                'actor' => ['id' => $e['actor_user_id'] === null ? null : (int) $e['actor_user_id'], 'name' => $e['actor_name'], 'role' => $e['actor_role']],
                'action' => $e['action'],
                'entity' => $e['entity_type'] === null ? null : ['type' => $e['entity_type'], 'id' => $e['entity_id']],
                'ip_address' => $e['ip_address'],
                'details' => $e['details_json'] === null ? null : json_decode((string) $e['details_json'], true),
            ], $page['items']),
            'meta' => $page['meta'],
            'action_groups' => array_column(
                Connection::fetchAll("SELECT DISTINCT SUBSTRING_INDEX(action, '.', 1) AS g FROM audit_logs ORDER BY g"),
                'g'
            ),
        ]);
    }

    /** Re-computes the whole hash chain. The check itself is recorded too. */
    public static function verify(Request $request): Response
    {
        $broken = AuditLogger::verify();
        $count = (int) Connection::fetchValue('SELECT COUNT(*) FROM audit_logs');
        AuditLogger::record('audit.verified', AuthService::actor($request->user), $request, null, null, [
            'entries_checked' => $count,
            'result' => $broken === null ? 'intact' : 'broken',
            'first_broken_id' => $broken,
        ]);
        return Response::ok(['intact' => $broken === null, 'first_broken_id' => $broken, 'entries_checked' => $count]);
    }
}
