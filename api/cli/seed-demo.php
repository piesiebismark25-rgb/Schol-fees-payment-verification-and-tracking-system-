<?php

declare(strict_types=1);

/*
 * DEVELOPMENT ONLY. Fills the local database with clearly labelled demonstration data so the
 * dashboard has something to show: DEMO staff in every role, DEMO departments and programmes,
 * an academic year with a running semester, and ~60 days of DEMO sign-in / change activity.
 *
 *   php cli/seed-demo.php
 *
 * Refused when APP_ENV=production (Spec Part 18: demo data must never reach production).
 * Safe to run more than once: existing DEMO records are reused, activity is only added once.
 */

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require __DIR__ . '/../src/bootstrap.php';

use App\Audit\AuditLogger;
use App\Auth\Password;
use App\Database\Connection;
use App\Repositories\UserRepository;
use App\Support\Config;

if (Config::get('app.env') === 'production') {
    fwrite(STDERR, "Refused: demo data cannot be loaded when APP_ENV=production.\n");
    exit(1);
}

mt_srand(2015); // repeatable

// ── Staff ───────────────────────────────────────────────────────────────
$staff = [
    ['DEMO Abena Owusu-Ansah', 'abena.demo@example.test', 'head_of_accounts'],
    ['DEMO Kwaku Boateng', 'kwaku.demo@example.test', 'accounts_officer'],
    ['DEMO Efua Mensah', 'efua.demo@example.test', 'accounts_officer'],
    ['DEMO Yaw Asante', 'yaw.demo@example.test', 'accounts_officer'],
    ['DEMO Akosua Darko', 'akosua.demo@example.test', 'bank_officer'],
    ['DEMO Kofi Agyeman', 'kofi.demo@example.test', 'auditor'],
];
$actors = [];
foreach ($staff as [$name, $email, $role]) {
    $user = UserRepository::findByIdentifier($email);
    if ($user === null) {
        $id = UserRepository::create([
            'role_id' => UserRepository::roleIdBySlug($role),
            'full_name' => $name,
            'email' => $email,
            'password_hash' => Password::hash('Demo-Password-2026'),
        ]);
        $user = UserRepository::findById($id);
    }
    $actors[] = $user;
}

// ── Academic structure ──────────────────────────────────────────────────
$departments = [
    ['DNUR', 'DEMO Department of Nursing', [['DRGN', 'DEMO Registered General Nursing'], ['DPHN', 'DEMO Public Health Nursing'], ['DRMN', 'DEMO Registered Mental Nursing']]],
    ['DMID', 'DEMO Department of Midwifery', [['DRM', 'DEMO Registered Midwifery']]],
    ['DGEN', 'DEMO General Studies', [['DNAC', 'DEMO Nurse Assistant Clinical']]],
];
foreach ($departments as [$code, $name, $programmes]) {
    $deptId = Connection::fetchValue('SELECT id FROM departments WHERE code = ? OR name = ?', [$code, $name]);
    if ($deptId === null) {
        Connection::execute('INSERT INTO departments (code, name, description) VALUES (?, ?, ?)', [$code, $name, 'Demonstration data']);
        $deptId = Connection::lastInsertId();
    }
    foreach ($programmes as [$pcode, $pname]) {
        if (Connection::fetchValue('SELECT id FROM programmes WHERE code = ?', [$pcode]) === null) {
            Connection::execute(
                'INSERT INTO programmes (department_id, code, name, award, duration_years) VALUES (?, ?, ?, ?, ?)',
                [$deptId, $pcode, $pname, 'diploma', 3]
            );
        }
    }
}

// A running semester around today, so the semester widgets have something live to show.
$yearName = '2026/2027';
$yearId = Connection::fetchValue('SELECT id FROM academic_years WHERE name = ?', [$yearName]);
if ($yearId === null) {
    Connection::execute("INSERT INTO academic_years (name, starts_on, ends_on, status) VALUES (?, '2026-09-01', '2027-08-31', 'open')", [$yearName]);
    $yearId = Connection::lastInsertId();
    Connection::execute(
        "INSERT INTO semesters (academic_year_id, sequence, name, starts_on, ends_on) VALUES (?, 1, 'First Semester', '2026-09-07', '2027-01-29'), (?, 2, 'Second Semester', '2027-02-08', '2027-07-30')",
        [$yearId, $yearId]
    );
}
$semesterId = (int) Connection::fetchValue('SELECT id FROM semesters WHERE academic_year_id = ? AND sequence = 1', [$yearId]);
Connection::transaction(static function () use ($semesterId, $yearId): void {
    Connection::execute('UPDATE semesters SET is_current = NULL WHERE is_current = 1');
    Connection::execute('UPDATE academic_years SET is_current = NULL WHERE is_current = 1');
    Connection::execute('UPDATE academic_years SET is_current = 1 WHERE id = ?', [$yearId]);
    Connection::execute('UPDATE semesters SET is_current = 1 WHERE id = ?', [$semesterId]);
});

// ── 60 days of activity (only once) ─────────────────────────────────────
$already = (int) Connection::fetchValue("SELECT COUNT(*) FROM audit_logs WHERE details_json LIKE '%\"demo\":true%'");
if ($already > 0) {
    echo "Demo activity already present ({$already} entries). Staff, programmes and semester refreshed.\n";
    exit(0);
}

$changes = ['student.updated', 'programme.updated', 'user.updated', 'settings.institution_updated', 'semester.updated', 'department.updated'];
$utc = new DateTimeZone('UTC');
$events = [];
for ($daysAgo = 60; $daysAgo >= 1; $daysAgo--) {
    $day = (new DateTimeImmutable('today', $utc))->modify("-{$daysAgo} days");
    $weekday = (int) $day->format('N');
    if ($weekday >= 6 && mt_rand(1, 4) > 1) {
        continue; // offices are mostly closed at weekends
    }
    $busy = $weekday === 1 ? 1.4 : ($weekday === 5 ? 0.8 : 1.0);
    $signIns = (int) round(mt_rand(4, 9) * $busy);
    for ($i = 0; $i < $signIns; $i++) {
        // Office hours, peaking mid-morning and after lunch.
        $hour = [8, 8, 9, 9, 9, 10, 10, 11, 12, 13, 14, 14, 15, 16][mt_rand(0, 13)];
        $at = $day->setTime($hour, mt_rand(0, 59), mt_rand(0, 59));
        $actor = $actors[mt_rand(0, count($actors) - 1)];
        $events[] = [$at, 'auth.login', $actor, 'user', $actor['id']];
        if (mt_rand(1, 3) === 1) {
            $events[] = [$at->modify('+' . mt_rand(5, 90) . ' minutes'), $changes[mt_rand(0, count($changes) - 1)], $actor, 'demo', null];
        }
        if (mt_rand(1, 18) === 1) {
            $events[] = [$at->modify('-2 minutes'), 'auth.login_failed', $actor, 'user', $actor['id']];
        }
    }
}
usort($events, static fn ($a, $b) => $a[0] <=> $b[0]);
foreach ($events as [$at, $action, $actor, $type, $entityId]) {
    AuditLogger::record($action, $actor, null, $type, $entityId, ['demo' => true], $at);
}

echo 'Demo data loaded: ' . count($actors) . ' DEMO staff, ' . count($events) . " DEMO activity entries over 60 days, running semester set.\n";
echo "All records are marked DEMO. Never run this against a production database.\n";
