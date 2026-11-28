<?php

declare(strict_types=1);

namespace App\Http;

use App\Auth\AuthService;
use App\Auth\Session;
use App\Support\Config;

/**
 * Route middleware factories.
 *
 *   $router->post('/x', $handler, [Guard::csrf(), Guard::auth(), Guard::can('users.manage')]);
 */
final class Guard
{
    /** Requires the X-CSRF-Token header (and a same-site Origin, when sent) on state-changing requests. */
    public static function csrf(): callable
    {
        return static function (Request $request, callable $next): Response {
            if ($request->isStateChanging()) {
                $origin = $request->header('origin');
                if ($origin !== null && !self::sameOrigin($origin)) {
                    throw new HttpException(403, 'Request origin not allowed.', [], [], 'bad_origin');
                }
                $sent = (string) $request->header('x-csrf-token');
                if ($sent === '' || !hash_equals(Session::csrfToken(), $sent)) {
                    throw new HttpException(419, 'Your session security token is missing or expired. Refresh the page and try again.', [], [], 'csrf_mismatch');
                }
            }
            return $next($request);
        };
    }

    /**
     * Requires a signed-in, active user. While a password change is pending, only routes
     * that pass $allowPendingPasswordChange = true are reachable.
     */
    public static function auth(bool $allowPendingPasswordChange = false): callable
    {
        return static function (Request $request, callable $next) use ($allowPendingPasswordChange): Response {
            $user = AuthService::currentUser();
            if ($user === null) {
                throw new HttpException(401, 'Please sign in to continue.', [], [], 'unauthenticated');
            }
            if ($user['must_change_password'] && !$allowPendingPasswordChange) {
                throw new HttpException(403, 'You must change your password before continuing.', [], [], 'password_change_required');
            }
            $request->user = $user;
            return $next($request);
        };
    }

    /** Requires every listed permission. Must run after auth(). */
    public static function can(string ...$permissions): callable
    {
        return static function (Request $request, callable $next) use ($permissions): Response {
            $granted = $request->user['permissions'] ?? [];
            foreach ($permissions as $permission) {
                if (!in_array($permission, $granted, true)) {
                    throw new HttpException(403, 'You do not have permission to perform this action.', [], [], 'forbidden');
                }
            }
            return $next($request);
        };
    }

    private static function sameOrigin(string $origin): bool
    {
        $app = parse_url((string) Config::get('app.url'));
        $got = parse_url($origin);
        if (!is_array($app) || !is_array($got)) {
            return false;
        }
        $port = static fn (array $u) => $u['port'] ?? (($u['scheme'] ?? '') === 'https' ? 443 : 80);
        return ($app['scheme'] ?? '') === ($got['scheme'] ?? '')
            && strtolower($app['host'] ?? '') === strtolower($got['host'] ?? '')
            && $port($app) === $port($got);
    }
}
