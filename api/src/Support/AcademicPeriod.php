<?php

declare(strict_types=1);

namespace App\Support;

use App\Database\Connection;
use DateTimeImmutable;
use DateTimeZone;

/** The current academic year + semester (at most one of each is marked current). */
final class AcademicPeriod
{
    /** @return array<string, mixed>|null */
    public static function current(): ?array
    {
        $row = Connection::fetchOne(
            'SELECT y.name AS year, s.name AS semester, s.starts_on, s.ends_on
             FROM semesters s JOIN academic_years y ON y.id = s.academic_year_id WHERE s.is_current = 1'
        );
        if ($row === null) {
            return null;
        }
        $today = new DateTimeImmutable('today', new DateTimeZone('Africa/Accra'));
        $start = new DateTimeImmutable($row['starts_on']);
        $end = new DateTimeImmutable($row['ends_on']);
        $total = max(1, (int) $start->diff($end)->days);
        $elapsed = max(0, min($total, $today < $start ? 0 : (int) $start->diff($today)->days));

        return [
            'year' => $row['year'],
            'semester' => $row['semester'],
            'starts_on' => $row['starts_on'],
            'ends_on' => $row['ends_on'],
            'progress' => round($elapsed / $total, 3),
            'days_left' => $today > $end ? 0 : (int) $today->diff($end)->days,
        ];
    }
}
