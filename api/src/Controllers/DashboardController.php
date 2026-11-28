<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Database\Connection;
use App\Http\Request;
use App\Http\Response;

/**
 * Overview numbers for the staff dashboard. Every figure comes from the database, and each
 * block is included only when the user's role may see the underlying records.
 * Fee, payment and collection figures join this response from Phases 4–5.
 */
final class DashboardController
{
    public static function overview(Request $request): Response
    {
        $can = static fn (string $p): bool => in_array($p, $request->user['permissions'] ?? [], true);
        $data = ['period' => self::currentPeriod()];

        if ($can('academic.view')) {
            $data['academic'] = [
                'programmes' => (int) Connection::fetchValue('SELECT COUNT(*) FROM programmes WHERE is_active = 1'),
                'departments' => (int) Connection::fetchValue('SELECT COUNT(*) FROM departments WHERE is_active = 1'),
                'levels' => (int) Connection::fetchValue('SELECT COUNT(*) FROM levels WHERE is_active = 1'),
            ];
        }

        if ($can('users.view')) {
            $data['staff'] = [
                'active' => (int) Connection::fetchValue(
                    "SELECT COUNT(*) FROM users u JOIN roles r ON r.id = u.role_id WHERE r.is_staff = 1 AND u.status = 'active'"
                ),
                'never_signed_in' => (int) Connection::fetchValue(
                    "SELECT COUNT(*) FROM users u JOIN roles r ON r.id = u.role_id
                     WHERE r.is_staff = 1 AND u.status = 'active' AND u.last_login_at IS NULL"
                ),
                'pending_reset_requests' => $can('users.manage')
                    ? (int) Connection::fetchValue("SELECT COUNT(*) FROM password_reset_requests WHERE status = 'pending'")
                    : null,
            ];
        }

        if ($can('audit.view')) {
            $data['activity'] = self::activity(14);
            $data['recent'] = array_map(static fn (array $e) => [
                'id' => (int) $e['id'],
                'occurred_at' => substr((string) $e['occurred_at'], 0, 19),
                'actor' => $e['actor_name'],
                'action' => $e['action'],
            ], Connection::fetchAll(
                "SELECT id, occurred_at, actor_name, action FROM audit_logs
                 WHERE action NOT IN ('audit.verified') ORDER BY id DESC LIMIT 7"
            ));
            $check = Connection::fetchOne(
                "SELECT occurred_at, details_json FROM audit_logs WHERE action = 'audit.verified' ORDER BY id DESC LIMIT 1"
            );
            $details = $check ? json_decode((string) $check['details_json'], true) : null;
            $data['integrity'] = $check === null ? null : [
                'checked_at' => substr((string) $check['occurred_at'], 0, 19),
                'intact' => ($details['result'] ?? null) === 'intact',
            ];
            $data['failed_sign_ins_7d'] = (int) Connection::fetchValue(
                "SELECT COUNT(*) FROM audit_logs WHERE action = 'auth.login_failed' AND occurred_at >= UTC_TIMESTAMP() - INTERVAL 7 DAY"
            );
        }

        return Response::ok($data);
    }

    /** @return array<string, mixed>|null */
    private static function currentPeriod(): ?array
    {
        $row = Connection::fetchOne(
            'SELECT y.name AS year, s.name AS semester, s.starts_on, s.ends_on
             FROM semesters s JOIN academic_years y ON y.id = s.academic_year_id WHERE s.is_current = 1'
        );
        if ($row === null) {
            return null;
        }
        $today = new \DateTimeImmutable('today', new \DateTimeZone('Africa/Accra'));
        $start = new \DateTimeImmutable($row['starts_on']);
        $end = new \DateTimeImmutable($row['ends_on']);
        $total = max(1, (int) $start->diff($end)->days);
        $elapsed = max(0, min($total, $today < $start ? 0 : (int) $start->diff($today)->days));
        return [
            'year' => $row['year'],
            'semester' => $row['semester'],
            'starts_on' => $row['starts_on'],
            'ends_on' => $row['ends_on'],
            'progress' => round($elapsed / $total, 3),
            'days_left' => $today > $end ? 0 : (int) $today->diff($end)->days,
        ];
    }

    /**
     * Audit entries per day for the last $days days (Accra dates; UTC+0, so the same as UTC),
     * split into sign-ins and other recorded actions. Days with no activity are included as zero.
     * @return array<int, array{date: string, sign_ins: int, changes: int}>
     */
    private static function activity(int $days): array
    {
        $rows = Connection::fetchAll(
            "SELECT DATE(occurred_at) AS d,
                    SUM(action = 'auth.login') AS sign_ins,
                    SUM(action NOT LIKE 'auth.%' AND action <> 'audit.verified') AS changes
             FROM audit_logs
             WHERE occurred_at >= UTC_DATE() - INTERVAL ? DAY
             GROUP BY DATE(occurred_at)",
            [$days - 1]
        );
        $byDay = [];
        foreach ($rows as $r) {
            $byDay[$r['d']] = ['sign_ins' => (int) $r['sign_ins'], 'changes' => (int) $r['changes']];
        }
        $out = [];
        $today = new \DateTimeImmutable('today', new \DateTimeZone('UTC'));
        for ($i = $days - 1; $i >= 0; $i--) {
            $d = $today->modify("-{$i} days")->format('Y-m-d');
            $out[] = ['date' => $d] + ($byDay[$d] ?? ['sign_ins' => 0, 'changes' => 0]);
        }
        return $out;
    }
}
