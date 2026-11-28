<?php

declare(strict_types=1);

namespace App\Http;

final class Response
{
    /** @param array<string, string> $headers */
    private function __construct(
        private readonly string $body,
        public readonly int $status,
        private readonly array $headers
    ) {
    }

    /**
     * @param array<string, mixed> $data
     * @param array<string, string> $headers
     */
    public static function json(array $data, int $status = 200, array $headers = []): self
    {
        return new self(
            json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
            $status,
            ['Content-Type' => 'application/json; charset=utf-8'] + $headers
        );
    }

    /** @param array<string, mixed> $data */
    public static function ok(array $data = [], int $status = 200): self
    {
        return self::json(['success' => true] + $data, $status);
    }

    public function send(): void
    {
        if (!headers_sent()) {
            http_response_code($this->status);
            foreach ($this->headers as $name => $value) {
                header($name . ': ' . $value);
            }
            header('X-Content-Type-Options: nosniff');
            header('X-Frame-Options: DENY');
            header('Referrer-Policy: same-origin');
            header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
            header('Cache-Control: no-store');
            if (($_SERVER['HTTPS'] ?? '') === 'on') {
                header('Strict-Transport-Security: max-age=31536000');
            }
        }
        echo $this->body;
    }
}
