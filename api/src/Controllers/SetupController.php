<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Audit\AuditLogger;
use App\Auth\Password;
use App\Database\Connection;
use App\Database\Migrator;
use App\Http\HttpException;
use App\Http\Request;
use App\Http\Response;
use App\Repositories\UserRepository;
use App\Support\Config;
use App\Support\Validator;
use Throwable;

/**
 * Browser-based installer, because InfinityFree has no command line.
 *
 * Protected by SETUP_TOKEN from .env (≥ 32 chars). If SETUP_TOKEN is empty, every setup
 * action is disabled. Creating the first administrator only works while no users exist.
 */
final class SetupController
{
    public static function status(Request $request): Response
    {
        $enabled = self::enabled();
        $pending = null;
        $hasUsers = false;
        try {
            $pending = count((new Migrator(API_ROOT . '/database/migrations'))->pending());
            $hasUsers = self::usersTableExists() && UserRepository::count() > 0;
        } catch (Throwable $e) {
            error_log('[setup] status check failed: ' . $e->getMessage());
        }

        return Response::ok([
            'setup_enabled' => $enabled,
            'pending_migrations' => $pending,
            'has_users' => $hasUsers,
        ]);
    }

    public static function migrate(Request $request): Response
    {
        self::requireToken($request);
        $applied = (new Migrator(API_ROOT . '/database/migrations'))->migrate();
        if ($applied !== []) {
            AuditLogger::record('system.migrated', null, $request, null, null, ['applied' => $applied]);
        }
        return Response::ok(['applied' => $applied]);
    }

    public static function createAdmin(Request $request): Response
    {
        self::requireToken($request);

        if ((new Migrator(API_ROOT . '/database/migrations'))->pending() !== []) {
            throw new HttpException(409, 'Run the database migrations first.', [], [], 'migrations_pending');
        }

        $v = new Validator($request->json());
        $name = $v->string('full_name', true, 3, 150, 'Full name');
        $email = $v->email('email');
        $password = $v->secret('password');
        $v->check();
        if ($error = Password::policyError((string) $password, [(string) $name, (string) $email])) {
            throw HttpException::validation(['password' => $error]);
        }

        $userId = Connection::transaction(static function () use ($name, $email, $password): int {
            // Lock the users table range so two concurrent setup calls cannot both pass the check.
            if ((int) Connection::fetchValue('SELECT COUNT(*) FROM users FOR UPDATE') > 0) {
                throw new HttpException(409, 'An administrator already exists. Setup is complete.', [], [], 'already_installed');
            }
            return UserRepository::create([
                'role_id' => UserRepository::roleIdBySlug('super_admin'),
                'full_name' => $name,
                'email' => $email,
                'password_hash' => Password::hash((string) $password),
            ]);
        });

        $user = UserRepository::findById($userId);
        AuditLogger::record('system.admin_created', null, $request, 'user', $userId, ['email' => $email]);
        AuditLogger::record('user.created', $user, $request, 'user', $userId, ['role' => 'super_admin', 'via' => 'setup']);

        return Response::ok([
            'message' => 'Administrator account created. Remove SETUP_TOKEN from the server .env file now.',
        ], 201);
    }

    private static function enabled(): bool
    {
        return strlen((string) Config::get('app.setup_token')) >= 32;
    }

    private static function requireToken(Request $request): void
    {
        if (!self::enabled()) {
            throw new HttpException(403, 'Setup is disabled on this server.', [], [], 'setup_disabled');
        }
        $sent = (string) $request->header('x-setup-token');
        if ($sent === '' || !hash_equals((string) Config::get('app.setup_token'), $sent)) {
            error_log('[setup] rejected setup token from ' . $request->ip);
            throw new HttpException(403, 'The setup token is not correct.', [], [], 'bad_setup_token');
        }
    }

    private static function usersTableExists(): bool
    {
        return Connection::fetchValue("SHOW TABLES LIKE 'users'") !== null;
    }
}
