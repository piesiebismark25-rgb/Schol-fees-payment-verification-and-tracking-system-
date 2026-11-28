<?php

declare(strict_types=1);

namespace App\Support;

use InvalidArgumentException;

/**
 * Money is always an integer number of pesewas (1 GHS = 100 pesewas).
 * Never use floats for amounts. Convert only at the edges (input parsing, display).
 */
final class Money
{
    /** Parses "1,250.50", "1250.5", "1250" or an int into pesewas. Rejects more than 2 decimals. */
    public static function parse(string|int $input): int
    {
        if (is_int($input)) {
            return $input * 100;
        }
        $clean = str_replace([',', ' ', 'GHS', 'GH₵'], '', trim($input));
        if (!preg_match('/^(-?)(\d+)(?:\.(\d{1,2}))?$/', $clean, $m)) {
            throw new InvalidArgumentException('Enter an amount like 1250.00 (at most two decimal places).');
        }
        $pesewas = ((int) $m[2]) * 100 + (int) str_pad($m[3] ?? '0', 2, '0');
        return $m[1] === '-' ? -$pesewas : $pesewas;
    }

    /** 125050 → "1,250.50" */
    public static function format(int $pesewas): string
    {
        $sign = $pesewas < 0 ? '-' : '';
        $abs = abs($pesewas);
        return $sign . number_format(intdiv($abs, 100)) . '.' . str_pad((string) ($abs % 100), 2, '0', STR_PAD_LEFT);
    }

    /** 125050 → "GH₵ 1,250.50" */
    public static function display(int $pesewas): string
    {
        return 'GH₵ ' . self::format($pesewas);
    }
}
