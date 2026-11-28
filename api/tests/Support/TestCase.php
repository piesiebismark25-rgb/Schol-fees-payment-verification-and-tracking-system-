<?php

declare(strict_types=1);

namespace Tests\Support;

use RuntimeException;

/** Minimal assertion helpers (no PHPUnit dependency, so tests run on a bare XAMPP install). */
final class Assert
{
    public static function true(mixed $cond, string $message = 'Expected true'): void
    {
        if ($cond !== true) {
            throw new RuntimeException($message);
        }
    }

    public static function same(mixed $expected, mixed $actual, string $message = ''): void
    {
        if ($expected !== $actual) {
            throw new RuntimeException(($message ? $message . ': ' : '') . 'expected ' . var_export($expected, true) . ', got ' . var_export($actual, true));
        }
    }

    public static function status(int $expected, array $response, string $message = ''): void
    {
        if ($response['status'] !== $expected) {
            throw new RuntimeException(($message ? $message . ': ' : '') . "expected HTTP {$expected}, got {$response['status']} — " . substr($response['raw'], 0, 300));
        }
    }

    /** @param callable(): void $fn */
    public static function throws(callable $fn, string $message = 'Expected an exception'): void
    {
        try {
            $fn();
        } catch (\Throwable) {
            return;
        }
        throw new RuntimeException($message);
    }
}

/** A browser-like HTTP client: keeps its own cookie jar and CSRF token. */
final class Client
{
    private string $jar;
    public ?string $csrf = null;

    public function __construct(private readonly string $base)
    {
        $this->jar = tempnam(sys_get_temp_dir(), 'sfvt');
    }

    public function __destruct()
    {
        @unlink($this->jar);
    }

    /** Fetches a CSRF token for this client's session. */
    public function primeCsrf(): void
    {
        $this->csrf = $this->get('/auth/csrf')['json']['csrf_token'] ?? null;
    }

    public function get(string $path, array $headers = []): array
    {
        return $this->send('GET', $path, null, $headers);
    }

    /** multipart/form-data upload of one file. */
    public function upload(string $path, string $field, string $file, string $filename): array
    {
        $ch = curl_init($this->base . '/api' . $path);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => [$field => new \CURLFile($file, 'application/octet-stream', $filename)],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPHEADER => ['Accept: application/json', 'X-CSRF-Token: ' . $this->csrf],
            CURLOPT_COOKIEJAR => $this->jar,
            CURLOPT_COOKIEFILE => $this->jar,
        ]);
        $raw = (string) curl_exec($ch);
        $status = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        curl_close($ch);
        return ['status' => $status, 'headers' => [], 'json' => json_decode($raw, true), 'raw' => $raw];
    }

    public function getRaw(string $path): array
    {
        return $this->send('GET', $path, null, []);
    }

    public function put(string $path, array $body = []): array
    {
        return $this->post($path, $body, [], true, 'PUT');
    }

    public function post(string $path, array $body = [], array $headers = [], bool $withCsrf = true, string $method = 'POST'): array
    {
        if ($withCsrf && $this->csrf !== null) {
            $headers['X-CSRF-Token'] = $this->csrf;
        }
        $res = $this->send($method, $path, $body, $headers);
        if (isset($res['json']['csrf_token'])) {
            $this->csrf = $res['json']['csrf_token']; // the server rotates it on login / password change
        }
        return $res;
    }

    private function send(string $method, string $path, ?array $body, array $headers): array
    {
        $ch = curl_init($this->base . '/api' . $path);
        $lines = ['Accept: application/json'];
        foreach ($headers as $k => $v) {
            $lines[] = "{$k}: {$v}";
        }
        if ($body !== null) {
            $lines[] = 'Content-Type: application/json';
            curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body));
        }
        curl_setopt_array($ch, [
            CURLOPT_CUSTOMREQUEST => $method,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HEADER => true,
            CURLOPT_HTTPHEADER => $lines,
            CURLOPT_COOKIEJAR => $this->jar,
            CURLOPT_COOKIEFILE => $this->jar,
            CURLOPT_TIMEOUT => 20,
        ]);
        $raw = curl_exec($ch);
        if ($raw === false) {
            throw new RuntimeException('HTTP request failed: ' . curl_error($ch));
        }
        $status = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $headerSize = curl_getinfo($ch, CURLINFO_HEADER_SIZE);
        curl_close($ch);

        $rawHeaders = substr($raw, 0, $headerSize);
        $content = substr($raw, $headerSize);
        $parsed = [];
        foreach (preg_split('/\r\n/', $rawHeaders) as $line) {
            if (str_contains($line, ':')) {
                [$k, $v] = explode(':', $line, 2);
                $parsed[strtolower(trim($k))] = trim($v);
            }
        }
        return ['status' => $status, 'headers' => $parsed, 'json' => json_decode($content, true), 'raw' => $content];
    }
}
