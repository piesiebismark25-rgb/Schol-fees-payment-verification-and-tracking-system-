<?php

declare(strict_types=1);

use App\Audit\AuditLogger;
use App\Auth\Password;
use App\Database\Connection;
use App\Http\Guard;
use App\Http\HttpException;
use App\Http\Request;
use App\Http\Response;
use App\Http\Router;
use App\Support\Money;
use App\Support\Validator;
use Tests\Support\Assert;

$request = static fn (string $method = 'GET', string $path = '/', string $body = '') =>
    new Request($method, $path, [], [], $body, '127.0.0.1', 'test');

return [
    'Money parses cedi strings into integer pesewas' => static function (): void {
        Assert::same(125050, Money::parse('1,250.50'));
        Assert::same(125050, Money::parse('1250.5'));
        Assert::same(100000, Money::parse('1000'));
        Assert::same(7, Money::parse('0.07'));
        Assert::same(-250, Money::parse('-2.50'));
        Assert::same(50000, Money::parse(500));
        Assert::throws(fn () => Money::parse('12.345'), 'three decimals must be rejected');
        Assert::throws(fn () => Money::parse('abc'), 'text must be rejected');
    },

    'Money formats pesewas for display without float error' => static function (): void {
        Assert::same('1,250.50', Money::format(125050));
        Assert::same('0.07', Money::format(7));
        Assert::same('-2.50', Money::format(-250));
        Assert::same('GH₵ 10,000,000.01', Money::display(1000000001));
        // 0.1 + 0.2 style errors cannot happen with integers
        Assert::same('0.30', Money::format(Money::parse('0.10') + Money::parse('0.20')));
    },

    'Password policy rejects short, letter-only, common and personal passwords' => static function (): void {
        Assert::true(Password::policyError('short1') !== null, 'too short');
        Assert::true(Password::policyError('onlyletterspassword') !== null, 'no digits');
        Assert::true(Password::policyError('Password@2025') !== null, 'common');
        Assert::true(Password::policyError('Mensah2026!x', ['Kofi Mensah', 'kofi@x.com']) !== null, 'contains surname');
        Assert::same(null, Password::policyError('Ledger-7-Harmattan'));
    },

    'Password hashes verify and never store plain text' => static function (): void {
        $hash = Password::hash('Ledger-7-Harmattan');
        Assert::true(!str_contains($hash, 'Ledger'), 'hash contains plain text');
        Assert::true(Password::verify('Ledger-7-Harmattan', $hash));
        Assert::true(!Password::verify('ledger-7-harmattan', $hash), 'case-insensitive match');
    },

    'Validator collects field errors into a 422' => static function (): void {
        $v = new Validator(['email' => 'not-an-email', 'name' => '  ']);
        $v->email('email');
        $v->string('name');
        try {
            $v->check();
            throw new RuntimeException('expected validation failure');
        } catch (HttpException $e) {
            Assert::same(422, $e->status);
            Assert::true(isset($e->errors['email'], $e->errors['name']), 'both fields reported');
        }
    },

    'Router matches params and returns 404 / 405' => static function () use ($request): void {
        $router = new Router();
        $router->get('/things/{id}', static fn (Request $r) => Response::ok(['id' => $r->params['id']]));
        Assert::same(200, $router->dispatch($request('GET', '/things/KNTC%2F2025%2F001'))->status);
        Assert::same(404, $router->dispatch($request('GET', '/nothing'))->status);
        Assert::same(405, $router->dispatch($request('POST', '/things/1'))->status);
    },

    'Permission guard allows granted and blocks missing permissions' => static function () use ($request): void {
        $router = new Router();
        $setUser = static function (Request $r, callable $next): Response {
            $r->user = ['permissions' => ['students.view']];
            return $next($r);
        };
        $ok = static fn () => Response::ok();
        $router->get('/allowed', $ok, [$setUser, Guard::can('students.view')]);
        $router->get('/denied', $ok, [$setUser, Guard::can('payments.verify')]);
        Assert::same(200, $router->dispatch($request('GET', '/allowed'))->status);
        Assert::same(403, $router->dispatch($request('GET', '/denied'))->status);
    },

    'Audit chain detects an edited row' => static function (): void {
        AuditLogger::record('test.one', null, null, 'test', 1, ['n' => 1]);
        AuditLogger::record('test.two', null, null, 'test', 2, ['n' => 2]);
        Assert::same(null, AuditLogger::verify(), 'chain should be intact');

        $id = (int) Connection::fetchValue("SELECT id FROM audit_logs WHERE action = 'test.one' ORDER BY id DESC LIMIT 1");
        Connection::execute("UPDATE audit_logs SET details_json = '{\"n\":999}' WHERE id = ?", [$id]);
        Assert::same($id, AuditLogger::verify(), 'tampered row should be reported');

        Connection::execute("UPDATE audit_logs SET details_json = '{\"n\":1}' WHERE id = ?", [$id]);
        Assert::same(null, AuditLogger::verify(), 'restored chain should verify again');
    },
];
