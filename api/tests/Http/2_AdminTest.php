<?php

declare(strict_types=1);

use App\Audit\AuditLogger;
use App\Auth\Password;
use App\Database\Connection;
use App\Repositories\UserRepository;
use Tests\Support\Assert;
use Tests\Support\Client;

/*
 * Phase 2: users, roles, academic structure, settings and the audit viewer.
 * Runs after 1_AuthTest (files run in name order) and creates its own accounts.
 */

$staff = static function (string $email, string $role): void {
    if (UserRepository::findByIdentifier($email) === null) {
        UserRepository::create([
            'role_id' => UserRepository::roleIdBySlug($role),
            'full_name' => 'DEMO ' . ucfirst($role),
            'email' => $email,
            'password_hash' => Password::hash('Volta-River-2031'),
        ]);
    }
};

$as = static function (array $ctx, string $email): Client {
    $c = new Client($ctx['base']);
    $c->primeCsrf();
    Assert::status(200, $c->post('/auth/login', ['identifier' => $email, 'password' => 'Volta-River-2031']), "login {$email}");
    return $c;
};

return [
    'Setup: test accounts for each staff role' => static function () use ($staff): void {
        $staff('p2.admin@example.test', 'super_admin');
        $staff('p2.head@example.test', 'head_of_accounts');
        $staff('p2.officer@example.test', 'accounts_officer');
        $staff('p2.auditor@example.test', 'auditor');
        $staff('p2.bank@example.test', 'bank_officer');
    },

    // ── Permissions ──────────────────────────────────────────────────
    'Role matrix: who can reach which admin endpoints' => static function (array $ctx) use ($as): void {
        $expect = [
            // email => [GET /users, GET /academic, GET /settings, GET /audit-logs, GET /roles]
            'p2.admin@example.test' => [200, 200, 200, 200, 200],
            'p2.head@example.test' => [200, 200, 200, 200, 200],
            'p2.officer@example.test' => [403, 200, 403, 403, 403],
            'p2.auditor@example.test' => [200, 200, 200, 200, 200],
            'p2.bank@example.test' => [403, 403, 403, 403, 403],
        ];
        foreach ($expect as $email => $codes) {
            $c = $as($ctx, $email);
            foreach (['/users', '/academic', '/settings', '/audit-logs', '/roles'] as $i => $path) {
                Assert::status($codes[$i], $c->get($path), "{$email} GET {$path}");
            }
        }
    },

    'Read-only roles cannot change anything' => static function (array $ctx) use ($as): void {
        $auditor = $as($ctx, 'p2.auditor@example.test');
        Assert::status(403, $auditor->post('/users', ['full_name' => 'X Person', 'email' => 'x@example.test', 'role' => 'auditor']));
        Assert::status(403, $auditor->post('/academic/departments', ['code' => 'NUR', 'name' => 'Nursing']));
        $officer = $as($ctx, 'p2.officer@example.test');
        Assert::status(403, $officer->post('/academic/levels', ['code' => 400]), 'officer has academic.view only');
    },

    // ── Users ────────────────────────────────────────────────────────
    'Admin creates a staff account and gets a one-time set-password link' => static function (array $ctx) use ($as): void {
        $admin = $as($ctx, 'p2.admin@example.test');
        $res = $admin->post('/users', ['full_name' => 'Efua Demo Officer', 'email' => 'Efua.Officer@Example.test', 'role' => 'accounts_officer', 'phone' => '+233 24 000 0001']);
        Assert::status(201, $res);
        Assert::same('efua.officer@example.test', $res['json']['user']['email'], 'email normalised');
        Assert::true((bool) preg_match('#/reset-password\?token=[a-f0-9]{64}$#', $res['json']['setup_link']), 'setup link');

        parse_str((string) parse_url($res['json']['setup_link'], PHP_URL_QUERY), $q);
        $guest = new Client($ctx['base']);
        $guest->primeCsrf();
        Assert::status(200, $guest->post('/auth/reset-password', ['token' => $q['token'], 'new_password' => 'Bosomtwe-Lake-77']));
        Assert::status(200, $guest->post('/auth/login', ['identifier' => 'efua.officer@example.test', 'password' => 'Bosomtwe-Lake-77']));
    },

    'Duplicate email and student role are refused' => static function (array $ctx) use ($as): void {
        $admin = $as($ctx, 'p2.admin@example.test');
        $dup = $admin->post('/users', ['full_name' => 'Someone Else', 'email' => 'efua.officer@example.test', 'role' => 'auditor']);
        Assert::status(422, $dup);
        Assert::true(isset($dup['json']['errors']['email']), 'email error');
        $student = $admin->post('/users', ['full_name' => 'A Student', 'email' => 'stud@example.test', 'role' => 'student']);
        Assert::status(422, $student);
        Assert::true(isset($student['json']['errors']['role']), 'role error');
    },

    'Admin cannot deactivate self or remove the last Super Administrator' => static function (array $ctx) use ($as): void {
        $admin = $as($ctx, 'p2.admin@example.test');
        $me = $admin->get('/auth/me')['json']['user'];
        Assert::status(422, $admin->post("/users/{$me['id']}/status", ['status' => 'inactive']), 'self-deactivate');

        // Make every other super admin inactive, then try to demote the last one via another admin path.
        Connection::execute(
            "UPDATE users u JOIN roles r ON r.id = u.role_id SET u.status = 'inactive'
             WHERE r.slug = 'super_admin' AND u.id <> ?",
            [$me['id']]
        );
        $res = $admin->put("/users/{$me['id']}", ['full_name' => $me['full_name'], 'email' => $me['email'], 'role' => 'auditor']);
        Assert::status(422, $res, 'own role change / last super admin');
        Connection::execute("UPDATE users SET status = 'active' WHERE email LIKE '%@example.test'");
    },

    'Deactivating a user ends their session immediately' => static function (array $ctx) use ($as): void {
        $officer = $as($ctx, 'p2.officer@example.test');
        $admin = $as($ctx, 'p2.admin@example.test');
        $id = (int) Connection::fetchValue("SELECT id FROM users WHERE email = 'p2.officer@example.test'");
        Assert::status(200, $admin->post("/users/{$id}/status", ['status' => 'inactive']));
        Assert::status(401, $officer->get('/auth/me'));
        Assert::status(200, $admin->post("/users/{$id}/status", ['status' => 'active']));
    },

    'Reset link from admin resolves the forgot-password request' => static function (array $ctx) use ($as): void {
        $guest = new Client($ctx['base']);
        $guest->primeCsrf();
        $guest->post('/auth/forgot-password', ['identifier' => 'p2.head@example.test']);
        $admin = $as($ctx, 'p2.admin@example.test');
        $requests = $admin->get('/password-reset-requests')['json']['requests'];
        $req = array_values(array_filter($requests, static fn ($r) => $r['user']['email'] === 'p2.head@example.test'))[0] ?? null;
        Assert::true($req !== null, 'request listed');
        $link = $admin->post("/users/{$req['user']['id']}/reset-link");
        Assert::status(200, $link);
        Assert::same(0, count(array_filter($admin->get('/password-reset-requests')['json']['requests'], static fn ($r) => $r['id'] === $req['id'])), 'request resolved');
    },

    'User list supports search and hides students' => static function (array $ctx) use ($as): void {
        $admin = $as($ctx, 'p2.admin@example.test');
        $res = $admin->get('/users?search=efua');
        Assert::status(200, $res);
        Assert::same(1, $res['json']['meta']['total']);
        Assert::true(!str_contains($admin->get('/users?per_page=100')['raw'], '"slug":"student"'), 'student listed');
    },

    // ── Academic ─────────────────────────────────────────────────────
    'Departments and programmes: create, validate, duplicate codes refused' => static function (array $ctx) use ($as): void {
        $admin = $as($ctx, 'p2.admin@example.test');
        $dep = $admin->post('/academic/departments', ['code' => 'nur', 'name' => 'Department of Nursing']);
        Assert::status(201, $dep);
        Assert::status(422, $admin->post('/academic/departments', ['code' => 'NUR', 'name' => 'Another']), 'duplicate code');
        Assert::status(422, $admin->post('/academic/departments', ['code' => 'b@d', 'name' => 'Bad code']), 'invalid code');

        $prog = $admin->post('/academic/programmes', ['department_id' => $dep['json']['id'], 'code' => 'RGN', 'name' => 'Registered General Nursing', 'award' => 'diploma', 'duration_years' => 3]);
        Assert::status(201, $prog);
        Assert::status(422, $admin->post('/academic/programmes', ['department_id' => 9999, 'code' => 'RM', 'name' => 'Midwifery', 'award' => 'diploma', 'duration_years' => 3]), 'unknown department');

        $overview = $admin->get('/academic')['json'];
        Assert::same('NUR', $overview['departments'][0]['code'], 'code upper-cased');
        Assert::same(3, count($overview['levels']), 'default levels 100-300');
    },

    'Only one current academic year and semester at a time' => static function (array $ctx) use ($as): void {
        $admin = $as($ctx, 'p2.admin@example.test');
        Assert::status(422, $admin->post('/academic/years', ['name' => '2025/2027', 'starts_on' => '2025-09-01', 'ends_on' => '2026-08-31']), 'bad year name');
        $y1 = $admin->post('/academic/years', ['name' => '2025/2026', 'starts_on' => '2025-09-01', 'ends_on' => '2026-08-31'])['json']['id'];
        $y2 = $admin->post('/academic/years', ['name' => '2026/2027', 'starts_on' => '2026-09-01', 'ends_on' => '2027-08-31'])['json']['id'];
        Assert::status(422, $admin->post('/academic/semesters', ['academic_year_id' => $y1, 'sequence' => 1, 'name' => 'First Semester', 'starts_on' => '2025-08-01', 'ends_on' => '2026-01-31']), 'outside year');
        $s1 = $admin->post('/academic/semesters', ['academic_year_id' => $y1, 'sequence' => 1, 'name' => 'First Semester', 'starts_on' => '2025-09-01', 'ends_on' => '2026-01-31'])['json']['id'];
        $s2 = $admin->post('/academic/semesters', ['academic_year_id' => $y2, 'sequence' => 1, 'name' => 'First Semester', 'starts_on' => '2026-09-01', 'ends_on' => '2027-01-31'])['json']['id'];
        Assert::status(422, $admin->post('/academic/semesters', ['academic_year_id' => $y1, 'sequence' => 1, 'name' => 'Duplicate', 'starts_on' => '2026-02-01', 'ends_on' => '2026-06-30']), 'duplicate sequence');

        Assert::status(200, $admin->post("/academic/semesters/{$s1}/make-current"));
        Assert::status(200, $admin->post("/academic/semesters/{$s2}/make-current"));
        Assert::same(1, (int) Connection::fetchValue('SELECT COUNT(*) FROM semesters WHERE is_current = 1'));
        Assert::same(1, (int) Connection::fetchValue('SELECT COUNT(*) FROM academic_years WHERE is_current = 1'));
        Assert::same($y2, (int) Connection::fetchValue('SELECT id FROM academic_years WHERE is_current = 1'));
        Assert::status(422, $admin->put("/academic/years/{$y2}", ['name' => '2026/2027', 'starts_on' => '2026-09-01', 'ends_on' => '2027-08-31', 'status' => 'closed']), 'cannot close current');
    },

    // ── Settings ─────────────────────────────────────────────────────
    'Institution settings save, validate and appear publicly' => static function (array $ctx) use ($as): void {
        $admin = $as($ctx, 'p2.admin@example.test');
        Assert::status(422, $admin->put('/settings/institution', ['name' => 'X', 'email' => 'not-email']));
        $res = $admin->put('/settings/institution', ['name' => 'DEMO Nursing and Midwifery Training College', 'short_name' => 'DNMTC', 'email' => 'accounts@example.test']);
        Assert::status(200, $res);
        Assert::same('DNMTC', (new Client($ctx['base']))->get('/institution')['json']['institution']['short_name']);
        Assert::status(403, $as($ctx, 'p2.head@example.test')->put('/settings/institution', ['name' => 'Head cannot']), 'head has view only');
    },

    'Security settings are bounded' => static function (array $ctx) use ($as): void {
        $admin = $as($ctx, 'p2.admin@example.test');
        Assert::status(422, $admin->put('/settings/security', ['session_idle_minutes' => 1, 'session_absolute_hours' => 8, 'lockout_threshold' => 5, 'lockout_minutes' => 15]));
        Assert::status(200, $admin->put('/settings/security', ['session_idle_minutes' => 45, 'session_absolute_hours' => 8, 'lockout_threshold' => 5, 'lockout_minutes' => 15]));
    },

    'Logo upload accepts real images and rejects disguised files' => static function (array $ctx) use ($as): void {
        $admin = $as($ctx, 'p2.admin@example.test');
        $png = tempnam(sys_get_temp_dir(), 'logo');
        $img = imagecreatetruecolor(128, 128);
        imagefill($img, 0, 0, imagecolorallocate($img, 39, 72, 127));
        imagepng($img, $png);

        $fake = tempnam(sys_get_temp_dir(), 'fake');
        file_put_contents($fake, '<?php echo "pwned";');

        Assert::status(422, $admin->upload('/settings/logo', 'logo', $fake, 'logo.png'), 'PHP disguised as PNG');
        $ok = $admin->upload('/settings/logo', 'logo', $png, 'crest.png');
        Assert::status(200, $ok);
        Assert::true(str_starts_with($ok['json']['institution']['logo_url'], '/api/institution/logo?v='), 'logo url');

        $served = (new Client($ctx['base']))->getRaw('/institution/logo');
        Assert::status(200, $served);
        Assert::same('image/png', $served['headers']['content-type'] ?? null);
        Assert::status(403, $as($ctx, 'p2.auditor@example.test')->upload('/settings/logo', 'logo', $png, 'crest.png'), 'auditor');
        @unlink($png);
        @unlink($fake);
    },

    'Dashboard shows only what each role may see' => static function (array $ctx) use ($as): void {
        $admin = $as($ctx, 'p2.admin@example.test')->get('/dashboard/overview');
        Assert::status(200, $admin);
        Assert::true(isset($admin['json']['staff'], $admin['json']['activity'], $admin['json']['academic']), 'admin sees all blocks');
        Assert::same(84, count($admin['json']['activity']), '84 days (12 weeks), zero-filled');
        Assert::true($admin['json']['period'] !== null, 'current period set earlier in this suite');

        $officer = $as($ctx, 'p2.officer@example.test')->get('/dashboard/overview');
        Assert::status(200, $officer);
        Assert::true(!isset($officer['json']['staff']) && !isset($officer['json']['activity']), 'officer sees no staff or audit data');

        Assert::status(403, $as($ctx, 'p2.bank@example.test')->get('/dashboard/overview'), 'bank officer has no dashboard');
    },

    // ── Audit ────────────────────────────────────────────────────────
    'Audit viewer filters by action group and the chain verifies' => static function (array $ctx) use ($as): void {
        $auditor = $as($ctx, 'p2.auditor@example.test');
        $res = $auditor->get('/audit-logs?action=user&per_page=100');
        Assert::status(200, $res);
        Assert::true($res['json']['meta']['total'] > 0, 'user.* entries exist');
        foreach ($res['json']['entries'] as $e) {
            Assert::true(str_starts_with($e['action'], 'user.'), 'filter leak: ' . $e['action']);
        }
        $verify = $auditor->post('/audit-logs/verify');
        Assert::status(200, $verify);
        Assert::same(true, $verify['json']['intact']);
        Assert::same(null, AuditLogger::verify());
    },
];
