<?php

declare(strict_types=1);

namespace App\Repositories;

use App\Database\Connection;

final class UserRepository
{
    private const SELECT = 'SELECT u.id, u.role_id, u.full_name, u.email, u.phone, u.password_hash, u.status,
            u.must_change_password, u.last_login_at, u.password_changed_at, u.created_at,
            r.slug AS role_slug, r.name AS role_name, r.is_staff
        FROM users u JOIN roles r ON r.id = u.role_id';

    /** @return array<string, mixed>|null */
    public static function findById(int $id): ?array
    {
        return Connection::fetchOne(self::SELECT . ' WHERE u.id = ?', [$id]);
    }

    /**
     * Finds a user by login identifier. Staff sign in with email; student index numbers
     * are added to this lookup in Phase 3.
     * @return array<string, mixed>|null
     */
    public static function findByIdentifier(string $identifier): ?array
    {
        return Connection::fetchOne(self::SELECT . ' WHERE u.email = ?', [strtolower(trim($identifier))]);
    }

    /** @return string[] permission slugs for a role */
    public static function permissionsForRole(int $roleId): array
    {
        return array_column(Connection::fetchAll(
            'SELECT p.slug FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id
             WHERE rp.role_id = ? ORDER BY p.slug',
            [$roleId]
        ), 'slug');
    }

    public static function count(): int
    {
        return (int) Connection::fetchValue('SELECT COUNT(*) FROM users');
    }

    public static function roleIdBySlug(string $slug): ?int
    {
        $id = Connection::fetchValue('SELECT id FROM roles WHERE slug = ?', [$slug]);
        return $id === null ? null : (int) $id;
    }

    public static function create(array $data): int
    {
        Connection::execute(
            'INSERT INTO users (role_id, full_name, email, phone, password_hash, status, must_change_password, password_changed_at, created_by)
             VALUES (:role_id, :full_name, :email, :phone, :password_hash, :status, :must_change_password, UTC_TIMESTAMP(), :created_by)',
            [
                'role_id' => $data['role_id'],
                'full_name' => $data['full_name'],
                'email' => $data['email'] ?? null,
                'phone' => $data['phone'] ?? null,
                'password_hash' => $data['password_hash'],
                'status' => $data['status'] ?? 'active',
                'must_change_password' => (int) ($data['must_change_password'] ?? 0),
                'created_by' => $data['created_by'] ?? null,
            ]
        );
        return Connection::lastInsertId();
    }

    public static function updatePassword(int $id, string $hash, bool $mustChange = false): void
    {
        Connection::execute(
            'UPDATE users SET password_hash = ?, must_change_password = ?, password_changed_at = UTC_TIMESTAMP() WHERE id = ?',
            [$hash, (int) $mustChange, $id]
        );
    }

    /** Silent re-hash (algorithm upgrade). Does not count as a password change. */
    public static function rehash(int $id, string $hash): void
    {
        Connection::execute('UPDATE users SET password_hash = ? WHERE id = ?', [$hash, $id]);
    }

    public static function touchLogin(int $id): void
    {
        Connection::execute('UPDATE users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?', [$id]);
    }

    /**
     * Public shape of a user. Never includes the password hash.
     * @param array<string, mixed> $user
     * @return array<string, mixed>
     */
    public static function present(array $user): array
    {
        return [
            'id' => (int) $user['id'],
            'full_name' => $user['full_name'],
            'email' => $user['email'],
            'phone' => $user['phone'],
            'status' => $user['status'],
            'role' => ['slug' => $user['role_slug'], 'name' => $user['role_name'], 'is_staff' => (bool) $user['is_staff']],
            'permissions' => self::permissionsForRole((int) $user['role_id']),
            'must_change_password' => (bool) $user['must_change_password'],
            'last_login_at' => $user['last_login_at'],
        ];
    }
}
