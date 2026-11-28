<?php

declare(strict_types=1);

namespace App\Http;

final class Request
{
    /** @var array<string, mixed>|null */
    private ?array $json = null;

    /** Route parameters, filled in by the router. @var array<string, string> */
    public array $params = [];

    /** Authenticated user (set by the auth middleware). @var array<string, mixed>|null */
    public ?array $user = null;

    /** Uploaded files, as in $_FILES. @var array<string, array<string, mixed>> */
    public array $files = [];

    /**
     * @param array<string, string> $query
     * @param array<string, string> $headers lower-cased header names
     */
    public function __construct(
        public readonly string $method,
        public readonly string $path,
        public readonly array $query,
        public readonly array $headers,
        public readonly string $rawBody,
        public readonly string $ip,
        public readonly string $userAgent,
    ) {
    }

    public static function fromGlobals(): self
    {
        $path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
        $path = preg_replace('#^/api(?=/|$)#', '', $path) ?: '/';

        $headers = [];
        foreach ($_SERVER as $key => $value) {
            if (str_starts_with($key, 'HTTP_')) {
                $headers[strtolower(str_replace('_', '-', substr($key, 5)))] = (string) $value;
            }
        }
        if (isset($_SERVER['CONTENT_TYPE'])) {
            $headers['content-type'] = (string) $_SERVER['CONTENT_TYPE'];
        }

        $request = new self(
            strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET'),
            $path,
            array_map('strval', $_GET),
            $headers,
            (string) file_get_contents('php://input'),
            // REMOTE_ADDR only: forwarded headers are client-controlled and would let attackers dodge rate limits.
            (string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'),
            substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 255),
        );
        $request->files = $_FILES;
        return $request;
    }

    /** Positive integer route parameter, or 404. */
    public function intParam(string $name): int
    {
        $value = $this->params[$name] ?? '';
        if (!ctype_digit($value) || (int) $value < 1) {
            throw new HttpException(404, 'Record not found.');
        }
        return (int) $value;
    }

    public function header(string $name): ?string
    {
        return $this->headers[strtolower($name)] ?? null;
    }

    /** @return array<string, mixed> */
    public function json(): array
    {
        if ($this->json === null) {
            if (trim($this->rawBody) === '') {
                $this->json = [];
            } else {
                $decoded = json_decode($this->rawBody, true);
                if (!is_array($decoded)) {
                    throw new HttpException(400, 'Request body must be valid JSON.');
                }
                $this->json = $decoded;
            }
        }
        return $this->json;
    }

    public function input(string $key, mixed $default = null): mixed
    {
        return $this->json()[$key] ?? $default;
    }

    public function isStateChanging(): bool
    {
        return !in_array($this->method, ['GET', 'HEAD', 'OPTIONS'], true);
    }
}
