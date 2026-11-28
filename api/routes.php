<?php

declare(strict_types=1);

use App\Controllers\AcademicController;
use App\Controllers\AuditController;
use App\Controllers\AuthController;
use App\Controllers\DashboardController;
use App\Controllers\RoleController;
use App\Controllers\SettingsController;
use App\Controllers\SetupController;
use App\Controllers\SystemController;
use App\Controllers\UserController;
use App\Http\Guard;
use App\Http\Router;

return static function (Router $r): void {
    // Shorthands: read = signed in + permission; write = also CSRF.
    $read = static fn (string ...$p): array => [Guard::auth(), Guard::can(...$p)];
    $write = static fn (string ...$p): array => [Guard::csrf(), Guard::auth(), Guard::can(...$p)];

    // ── System (public) ────────────────────────────────────────────────
    $r->get('/health', [SystemController::class, 'health']);
    $r->get('/institution', [SystemController::class, 'institution']);
    $r->get('/institution/logo', [SettingsController::class, 'logo']);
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

    // ── Dashboard ──────────────────────────────────────────────────────
    $r->get('/dashboard/overview', [DashboardController::class, 'overview'], $read('dashboard.view'));

    // ── Users & roles ──────────────────────────────────────────────────
    $r->get('/users', [UserController::class, 'index'], $read('users.view'));
    $r->post('/users', [UserController::class, 'store'], $write('users.manage'));
    $r->get('/users/{id}', [UserController::class, 'show'], $read('users.view'));
    $r->put('/users/{id}', [UserController::class, 'update'], $write('users.manage'));
    $r->post('/users/{id}/status', [UserController::class, 'setStatus'], $write('users.manage'));
    $r->post('/users/{id}/reset-link', [UserController::class, 'issueResetLink'], $write('users.manage'));
    $r->get('/password-reset-requests', [UserController::class, 'resetRequests'], $read('users.manage'));
    $r->post('/password-reset-requests/{id}/dismiss', [UserController::class, 'dismissResetRequest'], $write('users.manage'));
    $r->get('/roles', [RoleController::class, 'index'], $read('roles.view'));

    // ── Academic structure ─────────────────────────────────────────────
    $r->get('/academic/current', [AcademicController::class, 'current'], [Guard::auth()]);
    $r->get('/academic', [AcademicController::class, 'overview'], $read('academic.view'));
    $r->post('/academic/departments', [AcademicController::class, 'saveDepartment'], $write('academic.manage'));
    $r->put('/academic/departments/{id}', [AcademicController::class, 'saveDepartment'], $write('academic.manage'));
    $r->post('/academic/programmes', [AcademicController::class, 'saveProgramme'], $write('academic.manage'));
    $r->put('/academic/programmes/{id}', [AcademicController::class, 'saveProgramme'], $write('academic.manage'));
    $r->post('/academic/levels', [AcademicController::class, 'saveLevel'], $write('academic.manage'));
    $r->put('/academic/levels/{id}', [AcademicController::class, 'saveLevel'], $write('academic.manage'));
    $r->post('/academic/years', [AcademicController::class, 'saveAcademicYear'], $write('academic.manage'));
    $r->put('/academic/years/{id}', [AcademicController::class, 'saveAcademicYear'], $write('academic.manage'));
    $r->post('/academic/semesters', [AcademicController::class, 'saveSemester'], $write('academic.manage'));
    $r->put('/academic/semesters/{id}', [AcademicController::class, 'saveSemester'], $write('academic.manage'));
    $r->post('/academic/semesters/{id}/make-current', [AcademicController::class, 'makeSemesterCurrent'], $write('academic.manage'));

    // ── Settings ───────────────────────────────────────────────────────
    $r->get('/settings', [SettingsController::class, 'show'], $read('settings.view'));
    $r->put('/settings/institution', [SettingsController::class, 'updateInstitution'], $write('settings.manage'));
    $r->put('/settings/security', [SettingsController::class, 'updateSecurity'], $write('settings.manage'));
    $r->post('/settings/logo', [SettingsController::class, 'uploadLogo'], $write('settings.manage'));

    // ── Audit trail ────────────────────────────────────────────────────
    $r->get('/audit-logs', [AuditController::class, 'index'], $read('audit.view'));
    $r->post('/audit-logs/verify', [AuditController::class, 'verify'], $write('audit.view'));
};
