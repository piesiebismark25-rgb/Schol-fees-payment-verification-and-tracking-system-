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

    public function int(string $field, bool $required = true, int $min = PHP_INT_MIN, int $max = PHP_INT_MAX, string $label = ''): ?int
    {
        $label = $label ?: self::label($field);
        $value = $this->data[$field] ?? null;
        if ($value === null || $value === '') {
            if ($required) {
                $this->fail($field, "{$label} is required.");
            }
            return null;
        }
        if (is_string($value) && preg_match('/^-?\d+$/', trim($value))) {
            $value = (int) trim($value);
        }
        if (!is_int($value)) {
            $this->fail($field, "{$label} must be a whole number.");
            return null;
        }
        if ($value < $min || $value > $max) {
            $this->fail($field, "{$label} must be between {$min} and {$max}.");
        }
        return $value;
    }

    /** @param string[] $allowed */
    public function in(string $field, array $allowed, bool $required = true, string $label = ''): ?string
    {
        $label = $label ?: self::label($field);
        $value = $this->data[$field] ?? null;
        if ($value === null || $value === '') {
            if ($required) {
                $this->fail($field, "{$label} is required.");
            }
            return null;
        }
        if (!is_string($value) || !in_array($value, $allowed, true)) {
            $this->fail($field, "Choose a valid {$label}.");
            return null;
        }
        return $value;
    }

    /** YYYY-MM-DD calendar date. */
    public function date(string $field, bool $required = true, string $label = ''): ?string
    {
        $label = $label ?: self::label($field);
        $value = $this->string($field, $required, 10, 10, $label);
        if ($value === null) {
            return null;
        }
        $d = \DateTimeImmutable::createFromFormat('!Y-m-d', $value);
        if ($d === false || $d->format('Y-m-d') !== $value) {
            $this->fail($field, "{$label} must be a valid date.");
            return null;
        }
        return $value;
    }

    public function bool(string $field, bool $default = false): bool
    {
        $value = $this->data[$field] ?? $default;
        return $value === true || $value === 1 || $value === '1' || $value === 'true';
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
