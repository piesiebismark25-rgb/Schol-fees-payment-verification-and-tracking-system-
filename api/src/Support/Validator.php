<?php

declare(strict_types=1);

namespace App\Support;

use App\Http\HttpException;

/**
 * Small fluent validator. Collects one error per field, then throws a 422 with all of them.
 *
 *   $v = new Validator($request->json());
 *   $email = $v->email('email', required: true);
 *   $v->check();
 */
final class Validator
{
    /** @var array<string, string> */
    private array $errors = [];

    /** @param array<string, mixed> $data */
    public function __construct(private readonly array $data)
    {
    }

    public function string(string $field, bool $required = true, int $min = 0, int $max = 255, string $label = ''): ?string
    {
        $label = $label ?: self::label($field);
        $value = $this->data[$field] ?? null;

        if ($value === null || (is_string($value) && trim($value) === '')) {
            if ($required) {
                $this->fail($field, "{$label} is required.");
            }
            return null;
        }
        if (!is_string($value)) {
            $this->fail($field, "{$label} must be text.");
            return null;
        }
        $value = trim($value);
        $length = mb_strlen($value);
        if ($length < $min) {
            $this->fail($field, "{$label} must be at least {$min} characters.");
        } elseif ($length > $max) {
            $this->fail($field, "{$label} must be at most {$max} characters.");
        }
        return $value;
    }

    /** Like string() but without trimming — for passwords. */
    public function secret(string $field, bool $required = true, string $label = ''): ?string
    {
        $label = $label ?: self::label($field);
        $value = $this->data[$field] ?? null;
        if (!is_string($value) || $value === '') {
            if ($required) {
                $this->fail($field, "{$label} is required.");
            }
            return null;
        }
        if (strlen($value) > 200) {
            $this->fail($field, "{$label} is too long.");
            return null;
        }
        return $value;
    }

    public function email(string $field, bool $required = true, string $label = ''): ?string
    {
        $value = $this->string($field, $required, 3, 190, $label ?: 'Email address');
        if ($value !== null && filter_var($value, FILTER_VALIDATE_EMAIL) === false) {
            $this->fail($field, 'Enter a valid email address.');
        }
        return $value !== null ? strtolower($value) : null;
    }

    public function fail(string $field, string $message): void
    {
        $this->errors[$field] ??= $message;
    }

    public function hasErrors(): bool
    {
        return $this->errors !== [];
    }

    public function check(): void
    {
        if ($this->errors !== []) {
            throw HttpException::validation($this->errors);
        }
    }

    private static function label(string $field): string
    {
        return ucfirst(str_replace('_', ' ', $field));
    }
}
