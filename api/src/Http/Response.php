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

    /** A file from disk (e.g. the uploaded logo), with optional public caching. */
    public static function file(string $path, string $contentType, int $maxAgeSeconds = 0): self
    {
        $headers = ['Content-Type' => $contentType, 'Content-Length' => (string) filesize($path)];
        if ($maxAgeSeconds > 0) {
            $headers['Cache-Control'] = "public, max-age={$maxAgeSeconds}";
        }
        return new self((string) file_get_contents($path), 200, $headers);
    }

    public function send(): void
    {
        if (!headers_sent()) {
            http_response_code($this->status);
            header('X-Content-Type-Options: nosniff');
            header('X-Frame-Options: DENY');
            header('Referrer-Policy: same-origin');
            header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
            header('Cache-Control: no-store');
            foreach ($this->headers as $name => $value) {
                header($name . ': ' . $value); // may override the defaults above (e.g. Cache-Control)
            }
            if (($_SERVER['HTTPS'] ?? '') === 'on') {
                header('Strict-Transport-Security: max-age=31536000');
            }
        }
        echo $this->body;
    }
}
