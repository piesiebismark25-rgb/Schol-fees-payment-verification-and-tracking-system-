<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Database\Connection;
use App\Http\Request;
use App\Http\Response;
use App\Support\Config;
use App\Support\Settings;
use Throwable;

final class SystemController
{
    public static function health(Request $request): Response
    {
        $connected = false;
        $detail = [];
        try {
            $version = Connection::fetchValue('SELECT VERSION()');
            $connected = true;
            if (Config::get('app.debug')) {
                $detail['server_version'] = $version;
            }
        } catch (Throwable $e) {
            error_log('[health] database check failed: ' . $e->getMessage());
            if (Config::get('app.debug')) {
                $detail['error'] = $e->getMessage();
            }
        }

        return Response::json([
            'success' => $connected,
            'status' => $connected ? 'healthy' : 'degraded',
            'environment' => Config::get('app.env'),
            'database' => ['connected' => $connected] + $detail,
            'time' => gmdate('c'),
        ], $connected ? 200 : 503);
    }

    /** Public institution branding for the sign-in page and receipts. */
    public static function institution(Request $request): Response
    {
        $i = Settings::group('institution');
        return Response::ok(['institution' => [
            'name' => (string) ($i['name'] ?? ''),
            'short_name' => (string) ($i['short_name'] ?? ''),
            'logo_path' => (string) ($i['logo_path'] ?? '/crest.png'),
            'motto' => (string) ($i['motto'] ?? ''),
            // Public Accounts Office contacts, shown on the sign-in page.
            'phone' => (string) ($i['phone'] ?? ''),
            'email' => (string) ($i['email'] ?? ''),
        ]]);
    }

    /**
     * Phase 0 hosting check: shows whether non-browser POSTs (bank webhooks) reach PHP,
     * and which client IP PHP sees (rate limiting depends on it). Removed in Phase 8.
     */
    public static function probe(Request $request): Response
    {
        return Response::ok([
            'message' => 'Inbound server-to-server request reached PHP.',
            'client_ip_seen' => $request->ip,
            'time' => gmdate('c'),
        ]);
    }
}
