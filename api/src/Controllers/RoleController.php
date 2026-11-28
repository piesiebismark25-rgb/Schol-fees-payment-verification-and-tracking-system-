<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Database\Connection;
use App\Http\Request;
use App\Http\Response;

/** Read-only view of roles and what each may do (the matrix is defined in migrations). */
final class RoleController
{
    public static function index(Request $request): Response
    {
        $roles = Connection::fetchAll(
            "SELECT r.id, r.slug, r.name, r.description, r.is_staff,
                    (SELECT COUNT(*) FROM users u WHERE u.role_id = r.id AND u.status = 'active') AS active_users
             FROM roles r ORDER BY r.id"
        );
        $grants = Connection::fetchAll(
            'SELECT rp.role_id, p.slug FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id'
        );
        $byRole = [];
        foreach ($grants as $g) {
            $byRole[(int) $g['role_id']][] = $g['slug'];
        }

        return Response::ok([
            'roles' => array_map(static fn (array $r) => [
                'slug' => $r['slug'],
                'name' => $r['name'],
                'description' => $r['description'],
                'is_staff' => (bool) $r['is_staff'],
                'active_users' => (int) $r['active_users'],
                'permissions' => $byRole[(int) $r['id']] ?? [],
            ], $roles),
            'permissions' => Connection::fetchAll('SELECT slug, module, description FROM permissions ORDER BY id'),
        ]);
    }
}
