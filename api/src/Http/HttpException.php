<?php

declare(strict_types=1);

namespace App\Http;

use RuntimeException;

/** An error that is safe to show to the client, with an HTTP status. */
final class HttpException extends RuntimeException
{
    /**
     * @param array<string, string> $errors field => message (validation errors)
     * @param array<string, string> $headers extra response headers
     */
    public function __construct(
        public readonly int $status,
        string $message,
        public readonly array $errors = [],
        public readonly array $headers = [],
        public readonly ?string $errorCode = null,
    ) {
        parent::__construct($message);
    }

    public static function validation(array $errors): self
    {
        return new self(422, 'Please correct the highlighted fields.', $errors);
    }

    public function toResponse(): Response
    {
        $body = ['success' => false, 'message' => $this->getMessage()];
        if ($this->errorCode !== null) {
            $body['code'] = $this->errorCode;
        }
        if ($this->errors !== []) {
            $body['errors'] = $this->errors;
        }
        return Response::json($body, $this->status, $this->headers);
    }
}
