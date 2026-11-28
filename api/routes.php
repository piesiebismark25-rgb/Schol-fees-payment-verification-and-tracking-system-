<?php

declare(strict_types=1);

use App\Controllers\AuthController;
use App\Controllers\SetupController;
use App\Controllers\SystemController;
use App\Http\Guard;
use App\Http\Router;

return static function (Router $r): void {
    // ── System (public) ────────────────────────────────────────────────
    $r->get('/health', [SystemController::class, 'health']);
    $r->get('/institution', [SystemController::class, 'institution']);
    $r->post('/probe/inbound', [SystemController::class, 'probe']);

    // ── First-run setup (token-protected; see SetupController) ─────────
    $r->get('/setup/status', [SetupController::class, 'status']);
    $r->post('/setup/migrate', [SetupController::class, 'migrate']);
    $r->post('/setup/admin', [SetupController::class, 'createAdmin']);

    // ── Authentication ─────────────────────────────────────────────────
    $r->get('/auth/csrf', [AuthController::class, 'csrf']);
    $r->post('/auth/login', [AuthController::class, 'login'], [Guard::csrf()]);
    $r->post('/auth/forgot-password', [AuthController::class, 'forgotPassword'], [Guard::csrf()]);
    $r->post('/auth/reset-password', [AuthController::class, 'resetPassword'], [Guard::csrf()]);
    $r->post('/auth/logout', [AuthController::class, 'logout'], [Guard::csrf(), Guard::auth(true)]);
    $r->get('/auth/me', [AuthController::class, 'me'], [Guard::auth(true)]);
    $r->post('/auth/change-password', [AuthController::class, 'changePassword'], [Guard::csrf(), Guard::auth(true)]);
};
