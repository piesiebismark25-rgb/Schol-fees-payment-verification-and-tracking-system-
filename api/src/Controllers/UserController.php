<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Audit\AuditLogger;
use App\Auth\AuthService;
use App\Auth\Password;
use App\Database\Connection;
use App\Http\HttpException;
use App\Http\Request;
use App\Http\Response;
use App\Repositories\UserRepository;
use App\Support\Config;
use App\Support\Paginator;
use App\Support\Validator;
use PDOException;

/**
 * Staff account management. Student accounts are created from student records (Phase 3),
 * so the student role cannot be assigned here.
 */
final class UserController
{
    private const LIST_COLUMNS = 'u.id, u.full_name, u.email, u.phone, u.status, u.must_change_password,
        u.last_login_at, u.created_at, r.slug AS role_slug, r.name AS role_name';

    public static function index(Request $request): Response
    {
        $where = ['r.is_staff = 1'];
        $params = [];
        if (($search = trim((string) ($request->query['search'] ?? ''))) !== '') {
            $where[] = '(u.full_name LIKE ? OR u.email LIKE ?)';
            $like = '%' . addcslashes($search, '%_\\') . '%';
            array_push($params, $like, $like);
        }
        if (($role = (string) ($request->query['role'] ?? '')) !== '') {
            $where[] = 'r.slug = ?';
            $params[] = $role;
        }
        if (in_array($status = (string) ($request->query['status'] ?? ''), ['active', 'inactive'], true)) {
            $where[] = 'u.status = ?';
            $params[] = $status;
        }

        $page = Paginator::run(
            $request,
            self::LIST_COLUMNS,
            'FROM users u JOIN roles r ON r.id = u.role_id WHERE ' . implode(' AND ', $where),
            'u.status ASC, u.full_name ASC',
            $params
        );

        return Response::ok([
            'users' => array_map([self::class, 'listItem'], $page['items']),
            'meta' => $page['meta'],
            'pending_reset_requests' => (int) Connection::fetchValue("SELECT COUNT(*) FROM password_reset_requests WHERE status = 'pending'"),
        ]);
    }

    public static function show(Request $request): Response
    {
        $user = self::findStaff($request->intParam('id'));
        return Response::ok(['user' => self::listItem($user)]);
    }

    /**
     * Creates the account with an unusable random password and returns a one-time
     * "set your password" link for the administrator to hand to the new staff member.
     */
    public static function store(Request $request): Response
    {
        [$data, $roleId] = self::validated($request);

        try {
            $userId = UserRepository::create([
                'role_id' => $roleId,
                'full_name' => $data['full_name'],
                'email' => $data['email'],
                'phone' => $data['phone'],
                'password_hash' => Password::hash(bin2hex(random_bytes(32))),
                'created_by' => $request->user['id'],
            ]);
        } catch (PDOException $e) {
            throw self::duplicateEmail($e);
        }

        $token = AuthService::issueResetToken($userId, (int) $request->user['id']);
        AuditLogger::record('user.created', AuthService::actor($request->user), $request, 'user', $userId, [
            'email' => $data['email'],
            'role' => $data['role'],
        ]);

        return Response::ok([
            'user' => self::listItem(self::findStaff($userId)),
            'setup_link' => self::resetLink($token),
            'message' => 'Account created. Give the person the set-password link below; it works once and expires in 24 hours.',
        ], 201);
    }

    public static function update(Request $request): Response
    {
        $id = $request->intParam('id');
        $before = self::findStaff($id);
        [$data, $roleId] = self::validated($request);

        if ($id === (int) $request->user['id'] && $data['role'] !== $before['role_slug']) {
            throw HttpException::validation(['role' => 'You cannot change your own role. Ask another administrator.']);
        }
        if ($before['role_slug'] === 'super_admin' && $data['role'] !== 'super_admin') {
            self::guardLastSuperAdmin($id);
        }

        try {
            Connection::execute(
                'UPDATE users SET full_name = ?, email = ?, phone = ?, role_id = ? WHERE id = ?',
                [$data['full_name'], $data['email'], $data['phone'], $roleId, $id]
            );
        } catch (PDOException $e) {
            throw self::duplicateEmail($e);
        }

        $changes = [];
        foreach (['full_name', 'email', 'phone'] as $field) {
            if ((string) $before[$field] !== (string) $data[$field]) {
                $changes[$field] = ['from' => $before[$field], 'to' => $data[$field]];
            }
        }
        if ($before['role_slug'] !== $data['role']) {
            $changes['role'] = ['from' => $before['role_slug'], 'to' => $data['role']];
        }
        if ($changes !== []) {
            AuditLogger::record('user.updated', AuthService::actor($request->user), $request, 'user', $id, $changes);
        }

        return Response::ok(['user' => self::listItem(self::findStaff($id))]);
    }

    public static function setStatus(Request $request): Response
    {
        $id = $request->intParam('id');
        $user = self::findStaff($id);
        $v = new Validator($request->json());
        $status = $v->in('status', ['active', 'inactive']);
        $v->check();

        if ($status === $user['status']) {
            return Response::ok(['user' => self::listItem($user)]);
        }
        if ($status === 'inactive') {
            if ($id === (int) $request->user['id']) {
                throw new HttpException(422, 'You cannot deactivate your own account.');
            }
            if ($user['role_slug'] === 'super_admin') {
                self::guardLastSuperAdmin($id);
            }
        }

        Connection::execute('UPDATE users SET status = ? WHERE id = ?', [$status, $id]);
        AuditLogger::record(
            $status === 'active' ? 'user.activated' : 'user.deactivated',
            AuthService::actor($request->user),
            $request,
            'user',
            $id
        );

        return Response::ok(['user' => self::listItem(self::findStaff($id))]);
    }

    /** Issues a fresh one-time reset link and closes any pending "forgot password" request. */
    public static function issueResetLink(Request $request): Response
    {
        $id = $request->intParam('id');
        $user = self::findStaff($id);
        if ($user['status'] !== 'active') {
            throw new HttpException(422, 'Activate the account before issuing a reset link.');
        }

        $token = AuthService::issueResetToken($id, (int) $request->user['id']);
        Connection::execute(
            "UPDATE password_reset_requests SET status = 'resolved', resolved_by = ?, resolved_at = UTC_TIMESTAMP()
             WHERE user_id = ? AND status = 'pending'",
            [$request->user['id'], $id]
        );
        AuditLogger::record('user.reset_link_issued', AuthService::actor($request->user), $request, 'user', $id);

        return Response::ok([
            'reset_link' => self::resetLink($token),
            'message' => 'Give this link to ' . $user['full_name'] . ' in person or by a trusted channel. It works once and expires in 24 hours.',
        ]);
    }

    public static function resetRequests(Request $request): Response
    {
        $rows = Connection::fetchAll(
            "SELECT prr.id, prr.created_at, prr.ip_address, u.id AS user_id, u.full_name, u.email, r.name AS role_name
             FROM password_reset_requests prr
             JOIN users u ON u.id = prr.user_id JOIN roles r ON r.id = u.role_id
             WHERE prr.status = 'pending' ORDER BY prr.created_at ASC"
        );
        return Response::ok(['requests' => array_map(static fn (array $r) => [
            'id' => (int) $r['id'],
            'requested_at' => $r['created_at'],
            'ip_address' => $r['ip_address'],
            'user' => ['id' => (int) $r['user_id'], 'full_name' => $r['full_name'], 'email' => $r['email'], 'role_name' => $r['role_name']],
        ], $rows)]);
    }

    public static function dismissResetRequest(Request $request): Response
    {
        $id = $request->intParam('id');
        $updated = Connection::execute(
            "UPDATE password_reset_requests SET status = 'dismissed', resolved_by = ?, resolved_at = UTC_TIMESTAMP()
             WHERE id = ? AND status = 'pending'",
            [$request->user['id'], $id]
        );
        if ($updated === 0) {
            throw new HttpException(404, 'That request is no longer pending.');
        }
        AuditLogger::record('user.reset_request_dismissed', AuthService::actor($request->user), $request, 'password_reset_request', $id);
        return Response::ok();
    }

    /** @return array{0: array<string, string|null>, 1: int} */
    private static function validated(Request $request): array
    {
        $v = new Validator($request->json());
        $data = [
            'full_name' => $v->string('full_name', true, 3, 150, 'Full name'),
            'email' => $v->email('email'),
            'phone' => $v->string('phone', false, 7, 30, 'Phone number'),
            'role' => $v->string('role', true, 2, 40, 'Role'),
        ];
        $roleId = null;
        if ($data['role'] !== null) {
            $role = Connection::fetchOne('SELECT id, is_staff FROM roles WHERE slug = ?', [$data['role']]);
            if ($role === null || !(int) $role['is_staff']) {
                $v->fail('role', 'Choose a staff role. Student accounts are created from student records.');
            } else {
                $roleId = (int) $role['id'];
            }
        }
        if ($data['phone'] !== null && !preg_match('/^\+?[0-9 ()-]{7,30}$/', $data['phone'])) {
            $v->fail('phone', 'Enter a phone number using digits, spaces and an optional leading +.');
        }
        $v->check();
        return [$data, (int) $roleId];
    }

    /** @return array<string, mixed> */
    private static function findStaff(int $id): array
    {
        $user = UserRepository::findById($id);
        if ($user === null || !(int) $user['is_staff']) {
            throw new HttpException(404, 'User not found.');
        }
        return $user;
    }

    private static function guardLastSuperAdmin(int $exceptUserId): void
    {
        $others = (int) Connection::fetchValue(
            "SELECT COUNT(*) FROM users u JOIN roles r ON r.id = u.role_id
             WHERE r.slug = 'super_admin' AND u.status = 'active' AND u.id <> ?",
            [$exceptUserId]
        );
        if ($others === 0) {
            throw new HttpException(422, 'This is the only active Super Administrator. Make someone else a Super Administrator first.');
        }
    }

    private static function duplicateEmail(PDOException $e): HttpException|PDOException
    {
        return ($e->errorInfo[1] ?? null) === 1062
            ? HttpException::validation(['email' => 'Another account already uses this email address.'])
            : $e;
    }

    private static function resetLink(string $token): string
    {
        return Config::get('app.url') . '/reset-password?token=' . $token;
    }

    /** @param array<string, mixed> $u */
    private static function listItem(array $u): array
    {
        return [
            'id' => (int) $u['id'],
            'full_name' => $u['full_name'],
            'email' => $u['email'],
            'phone' => $u['phone'],
            'status' => $u['status'],
            'role' => ['slug' => $u['role_slug'], 'name' => $u['role_name']],
            'must_change_password' => (bool) $u['must_change_password'],
            'last_login_at' => $u['last_login_at'],
            'created_at' => $u['created_at'],
        ];
    }
}
