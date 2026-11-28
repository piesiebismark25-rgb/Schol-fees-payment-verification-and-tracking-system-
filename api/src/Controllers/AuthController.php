<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Auth\AuthService;
use App\Auth\Session;
use App\Http\Request;
use App\Http\Response;
use App\Support\Validator;

final class AuthController
{
    /** Issues the CSRF token the browser must echo back in X-CSRF-Token. */
    public static function csrf(Request $request): Response
    {
        return Response::ok(['csrf_token' => Session::csrfToken()]);
    }

    public static function login(Request $request): Response
    {
        $v = new Validator($request->json());
        $identifier = $v->string('identifier', true, 3, 190, 'Email address');
        $password = $v->secret('password');
        $v->check();

        $user = AuthService::login((string) $identifier, (string) $password, $request);

        return Response::ok([
            'user' => $user,
            // the session ID changed, so the CSRF token did too
            'csrf_token' => Session::csrfToken(),
        ]);
    }

    public static function logout(Request $request): Response
    {
        AuthService::logout($request);
        return Response::ok(['message' => 'You have been signed out.']);
    }

    public static function me(Request $request): Response
    {
        return Response::ok(['user' => $request->user, 'csrf_token' => Session::csrfToken()]);
    }

    public static function changePassword(Request $request): Response
    {
        $v = new Validator($request->json());
        $current = $v->secret('current_password', true, 'Current password');
        $new = $v->secret('new_password', true, 'New password');
        $v->check();

        AuthService::changePassword($request->user, (string) $current, (string) $new, $request);

        return Response::ok([
            'message' => 'Your password has been changed.',
            'user' => AuthService::currentUser(),
            'csrf_token' => Session::csrfToken(),
        ]);
    }

    public static function forgotPassword(Request $request): Response
    {
        $v = new Validator($request->json());
        $identifier = $v->string('identifier', true, 3, 190, 'Email address');
        $v->check();

        AuthService::requestReset((string) $identifier, $request);

        return Response::ok([
            'message' => 'If an account matches, your request has been sent to the system administrator, '
                . 'who will give you a password reset link. For urgent help, visit the Accounts Office.',
        ]);
    }

    public static function resetPassword(Request $request): Response
    {
        $v = new Validator($request->json());
        $token = $v->string('token', true, 64, 64, 'Reset link');
        $new = $v->secret('new_password', true, 'New password');
        $v->check();

        AuthService::resetWithToken((string) $token, (string) $new, $request);

        return Response::ok(['message' => 'Your password has been reset. You can now sign in.']);
    }
}
