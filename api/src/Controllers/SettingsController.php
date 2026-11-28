<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Audit\AuditLogger;
use App\Auth\AuthService;
use App\Http\HttpException;
use App\Http\Request;
use App\Http\Response;
use App\Support\Settings;
use App\Support\Validator;

final class SettingsController
{
    private const LOGO_MAX_BYTES = 1_048_576; // 1 MB
    private const LOGO_TYPES = ['image/png' => 'png', 'image/jpeg' => 'jpg', 'image/webp' => 'webp'];

    public static function show(Request $request): Response
    {
        $i = Settings::group('institution');
        return Response::ok([
            'institution' => [
                'name' => (string) ($i['name'] ?? ''),
                'short_name' => (string) ($i['short_name'] ?? ''),
                'motto' => (string) ($i['motto'] ?? ''),
                'address' => (string) ($i['address'] ?? ''),
                'phone' => (string) ($i['phone'] ?? ''),
                'email' => (string) ($i['email'] ?? ''),
                'logo_url' => self::logoUrl(),
            ],
            'security' => [
                'session_idle_minutes' => Settings::int('security.session_idle_minutes', 30),
                'session_absolute_hours' => Settings::int('security.session_absolute_hours', 8),
                'lockout_threshold' => Settings::int('security.lockout_threshold', 5),
                'lockout_minutes' => Settings::int('security.lockout_minutes', 15),
            ],
        ]);
    }

    public static function updateInstitution(Request $request): Response
    {
        $v = new Validator($request->json());
        $data = [
            'name' => $v->string('name', true, 3, 150, 'Institution name'),
            'short_name' => (string) $v->string('short_name', false, 2, 20, 'Short name'),
            'motto' => (string) $v->string('motto', false, 0, 150, 'Motto'),
            'address' => (string) $v->string('address', false, 0, 255, 'Address'),
            'phone' => (string) $v->string('phone', false, 0, 60, 'Phone'),
            'email' => (string) ($v->email('email', false, 'Email address') ?? ''),
        ];
        $v->check();
        self::save('institution', $data, $request);
        return self::show($request);
    }

    public static function updateSecurity(Request $request): Response
    {
        $v = new Validator($request->json());
        $data = [
            'session_idle_minutes' => $v->int('session_idle_minutes', true, 5, 240, 'Idle timeout'),
            'session_absolute_hours' => $v->int('session_absolute_hours', true, 1, 24, 'Maximum session length'),
            'lockout_threshold' => $v->int('lockout_threshold', true, 3, 20, 'Failed attempts before lockout'),
            'lockout_minutes' => $v->int('lockout_minutes', true, 5, 1440, 'Lockout duration'),
        ];
        $v->check();
        self::save('security', $data, $request);
        return self::show($request);
    }

    public static function uploadLogo(Request $request): Response
    {
        $file = $request->files['logo'] ?? null;
        if (!is_array($file) || ($file['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
            throw HttpException::validation(['logo' => 'Choose an image file.']);
        }
        if ($file['error'] !== UPLOAD_ERR_OK) {
            throw HttpException::validation(['logo' => in_array($file['error'], [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true)
                ? 'The image is larger than 1 MB.'
                : 'The upload did not complete. Try again.']);
        }
        if ($file['size'] > self::LOGO_MAX_BYTES) {
            throw HttpException::validation(['logo' => 'The image is larger than 1 MB.']);
        }
        // Trust the file's content, not its name or the browser's claimed type.
        $mime = (new \finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
        $info = @getimagesize($file['tmp_name']);
        if (!isset(self::LOGO_TYPES[$mime]) || $info === false) {
            throw HttpException::validation(['logo' => 'Use a PNG, JPEG or WebP image.']);
        }
        if ($info[0] < 64 || $info[1] < 64 || $info[0] > 4000 || $info[1] > 4000) {
            throw HttpException::validation(['logo' => 'The image should be between 64 and 4000 pixels on each side.']);
        }

        $dir = API_ROOT . '/storage/uploads';
        if (!is_dir($dir) && !mkdir($dir, 0750, true) && !is_dir($dir)) {
            throw new \RuntimeException('Cannot create the uploads folder.');
        }
        $name = 'logo-' . bin2hex(random_bytes(8)) . '.' . self::LOGO_TYPES[$mime];
        if (!move_uploaded_file($file['tmp_name'], $dir . '/' . $name) && !rename($file['tmp_name'], $dir . '/' . $name)) {
            throw new \RuntimeException('Cannot store the uploaded logo.');
        }

        $previous = Settings::get('institution.logo_file');
        Settings::set('institution.logo_file', $name, (int) $request->user['id']);
        Settings::set('institution.logo_path', '/api/institution/logo?v=' . substr($name, 5, 8), (int) $request->user['id']);
        if (is_string($previous) && preg_match('/^logo-[a-f0-9]{16}\.(png|jpg|webp)$/', $previous)) {
            @unlink($dir . '/' . $previous);
        }

        AuditLogger::record('settings.logo_changed', AuthService::actor($request->user), $request, 'settings', 'institution.logo', [
            'type' => $mime,
            'width' => $info[0],
            'height' => $info[1],
            'bytes' => (int) $file['size'],
        ]);
        return self::show($request);
    }

    /** Serves the uploaded logo (storage/ is not web-accessible directly). */
    public static function logo(Request $request): Response
    {
        $name = Settings::get('institution.logo_file');
        $path = API_ROOT . '/storage/uploads/' . (is_string($name) ? basename($name) : '');
        if (!is_string($name) || !is_file($path)) {
            throw new HttpException(404, 'No logo has been uploaded.');
        }
        $type = array_search(pathinfo($path, PATHINFO_EXTENSION), self::LOGO_TYPES, true) ?: 'application/octet-stream';
        return Response::file($path, $type, 86400);
    }

    private static function logoUrl(): string
    {
        return (string) Settings::get('institution.logo_path', '/logo.png');
    }

    /** @param array<string, mixed> $data */
    private static function save(string $group, array $data, Request $request): void
    {
        $changes = [];
        foreach ($data as $key => $value) {
            $old = Settings::get("{$group}.{$key}");
            if ($old !== $value) {
                Settings::set("{$group}.{$key}", $value, (int) $request->user['id']);
                $changes[$key] = ['from' => $old, 'to' => $value];
            }
        }
        if ($changes !== []) {
            AuditLogger::record("settings.{$group}_updated", AuthService::actor($request->user), $request, 'settings', $group, $changes);
        }
    }
}
