<?php

declare(strict_types=1);

namespace App\Support;

use App\Database\Connection;
use App\Http\Request;

/** Offset pagination with a hard cap on page size. */
final class Paginator
{
    public const MAX_PER_PAGE = 100;

    /**
     * Runs "$select FROM ... $where ORDER BY ..." with LIMIT/OFFSET plus a matching COUNT.
     *
     * @param string $from     everything after SELECT columns and before ORDER BY, e.g. "FROM users u JOIN … WHERE …"
     * @param array<string|int, mixed> $params
     * @return array{items: array<int, array<string, mixed>>, meta: array<string, int>}
     */
    public static function run(Request $request, string $columns, string $from, string $orderBy, array $params = [], int $defaultPerPage = 25): array
    {
        $perPage = max(1, min(self::MAX_PER_PAGE, (int) ($request->query['per_page'] ?? $defaultPerPage)));
        $page = max(1, (int) ($request->query['page'] ?? 1));

        $total = (int) Connection::fetchValue("SELECT COUNT(*) {$from}", $params);
        $pages = max(1, (int) ceil($total / $perPage));
        $page = min($page, $pages);
        $offset = ($page - 1) * $perPage;

        $items = Connection::fetchAll("SELECT {$columns} {$from} ORDER BY {$orderBy} LIMIT {$perPage} OFFSET {$offset}", $params);

        return ['items' => $items, 'meta' => ['page' => $page, 'per_page' => $perPage, 'total' => $total, 'pages' => $pages]];
    }
}
