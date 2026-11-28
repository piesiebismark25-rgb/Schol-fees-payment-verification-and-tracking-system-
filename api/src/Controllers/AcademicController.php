<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Audit\AuditLogger;
use App\Auth\AuthService;
use App\Database\Connection;
use App\Http\HttpException;
use App\Http\Request;
use App\Http\Response;
use App\Support\AcademicPeriod;
use App\Support\Validator;
use PDOException;

/**
 * Departments, programmes, levels, academic years and semesters.
 * Nothing is deleted: records are deactivated (or years closed) so historical bills keep their references.
 */
final class AcademicController
{
    /** Everything the academic setup screens need, in one call. */
    public static function overview(Request $request): Response
    {
        $years = Connection::fetchAll(
            'SELECT id, name, starts_on, ends_on, status, is_current FROM academic_years ORDER BY starts_on DESC'
        );
        $semesters = Connection::fetchAll(
            'SELECT id, academic_year_id, sequence, name, starts_on, ends_on, is_current FROM semesters ORDER BY sequence'
        );
        $semByYear = [];
        foreach ($semesters as $s) {
            $semByYear[(int) $s['academic_year_id']][] = [
                'id' => (int) $s['id'],
                'sequence' => (int) $s['sequence'],
                'name' => $s['name'],
                'starts_on' => $s['starts_on'],
                'ends_on' => $s['ends_on'],
                'is_current' => (bool) $s['is_current'],
            ];
        }

        return Response::ok([
            'departments' => array_map(static fn (array $d) => [
                'id' => (int) $d['id'],
                'code' => $d['code'],
                'name' => $d['name'],
                'description' => $d['description'],
                'is_active' => (bool) $d['is_active'],
                'programme_count' => (int) $d['programme_count'],
            ], Connection::fetchAll(
                'SELECT d.*, (SELECT COUNT(*) FROM programmes p WHERE p.department_id = d.id) AS programme_count
                 FROM departments d ORDER BY d.is_active DESC, d.name'
            )),
            'programmes' => array_map(static fn (array $p) => [
                'id' => (int) $p['id'],
                'department_id' => (int) $p['department_id'],
                'department_name' => $p['department_name'],
                'code' => $p['code'],
                'name' => $p['name'],
                'award' => $p['award'],
                'duration_years' => (int) $p['duration_years'],
                'is_active' => (bool) $p['is_active'],
            ], Connection::fetchAll(
                'SELECT p.*, d.name AS department_name FROM programmes p JOIN departments d ON d.id = p.department_id
                 ORDER BY p.is_active DESC, p.name'
            )),
            'levels' => array_map(static fn (array $l) => [
                'id' => (int) $l['id'],
                'code' => (int) $l['code'],
                'name' => $l['name'],
                'is_active' => (bool) $l['is_active'],
            ], Connection::fetchAll('SELECT id, code, name, is_active FROM levels ORDER BY code')),
            'academic_years' => array_map(static fn (array $y) => [
                'id' => (int) $y['id'],
                'name' => $y['name'],
                'starts_on' => $y['starts_on'],
                'ends_on' => $y['ends_on'],
                'status' => $y['status'],
                'is_current' => (bool) $y['is_current'],
                'semesters' => $semByYear[(int) $y['id']] ?? [],
            ], $years),
        ]);
    }

    /** The current period, for the app header. Any signed-in user. */
    public static function current(Request $request): Response
    {
        return Response::ok(['period' => AcademicPeriod::current()]);
    }

    // ── Departments ──────────────────────────────────────────────────────

    public static function saveDepartment(Request $request): Response
    {
        $id = isset($request->params['id']) ? $request->intParam('id') : null;
        $v = new Validator($request->json());
        $code = strtoupper((string) $v->string('code', true, 2, 20, 'Code'));
        $name = $v->string('name', true, 3, 150, 'Name');
        $description = (string) $v->string('description', false, 0, 255, 'Description');
        $active = $v->bool('is_active', true);
        if ($code !== '' && !preg_match('/^[A-Z0-9-]+$/', $code)) {
            $v->fail('code', 'Use letters, numbers and hyphens only.');
        }
        $v->check();

        $id = self::upsert(
            'departments',
            $id,
            ['code' => $code, 'name' => $name, 'description' => $description, 'is_active' => (int) $active],
            ['uq_departments_code' => ['code', 'Another department already uses this code.'], 'uq_departments_name' => ['name', 'Another department already has this name.']],
            $request,
            'department'
        );
        return Response::ok(['id' => $id], isset($request->params['id']) ? 200 : 201);
    }

    // ── Programmes ───────────────────────────────────────────────────────

    public static function saveProgramme(Request $request): Response
    {
        $id = isset($request->params['id']) ? $request->intParam('id') : null;
        $v = new Validator($request->json());
        $departmentId = $v->int('department_id', true, 1, 65535, 'Department');
        $code = strtoupper((string) $v->string('code', true, 2, 20, 'Code'));
        $name = $v->string('name', true, 3, 150, 'Name');
        $award = $v->in('award', ['certificate', 'diploma', 'degree', 'other'], true, 'award');
        $duration = $v->int('duration_years', true, 1, 6, 'Duration');
        $active = $v->bool('is_active', true);
        if ($code !== '' && !preg_match('/^[A-Z0-9-]+$/', $code)) {
            $v->fail('code', 'Use letters, numbers and hyphens only.');
        }
        if ($departmentId !== null && Connection::fetchValue('SELECT id FROM departments WHERE id = ?', [$departmentId]) === null) {
            $v->fail('department_id', 'Choose a department.');
        }
        $v->check();

        $id = self::upsert(
            'programmes',
            $id,
            ['department_id' => $departmentId, 'code' => $code, 'name' => $name, 'award' => $award, 'duration_years' => $duration, 'is_active' => (int) $active],
            ['uq_programmes_code' => ['code', 'Another programme already uses this code.']],
            $request,
            'programme'
        );
        return Response::ok(['id' => $id], isset($request->params['id']) ? 200 : 201);
    }

    // ── Levels ───────────────────────────────────────────────────────────

    public static function saveLevel(Request $request): Response
    {
        $id = isset($request->params['id']) ? $request->intParam('id') : null;
        $v = new Validator($request->json());
        $code = $v->int('code', true, 100, 900, 'Level');
        $name = $v->string('name', false, 3, 60, 'Name') ?? ($code !== null ? "Level {$code}" : null);
        $active = $v->bool('is_active', true);
        if ($code !== null && $code % 100 !== 0) {
            $v->fail('code', 'Levels go in hundreds: 100, 200, 300…');
        }
        $v->check();

        $id = self::upsert(
            'levels',
            $id,
            ['code' => $code, 'name' => $name, 'is_active' => (int) $active],
            ['uq_levels_code' => ['code', 'This level already exists.']],
            $request,
            'level'
        );
        return Response::ok(['id' => $id], isset($request->params['id']) ? 200 : 201);
    }

    // ── Academic years & semesters ───────────────────────────────────────

    public static function saveAcademicYear(Request $request): Response
    {
        $id = isset($request->params['id']) ? $request->intParam('id') : null;
        $v = new Validator($request->json());
        $name = $v->string('name', true, 9, 9, 'Academic year');
        $startsOn = $v->date('starts_on', true, 'Start date');
        $endsOn = $v->date('ends_on', true, 'End date');
        $status = $v->in('status', ['planned', 'open', 'closed'], false, 'status') ?? 'planned';
        if ($name !== null && !preg_match('/^(\d{4})\/(\d{4})$/', $name, $m)) {
            $v->fail('name', 'Write the year as 2025/2026.');
        } elseif ($name !== null && (int) $m[2] !== (int) $m[1] + 1) {
            $v->fail('name', 'The second year must follow the first, e.g. 2025/2026.');
        }
        if ($startsOn && $endsOn && $endsOn <= $startsOn) {
            $v->fail('ends_on', 'The end date must be after the start date.');
        }
        $v->check();

        if ($id !== null && $status === 'closed' && (bool) Connection::fetchValue('SELECT is_current FROM academic_years WHERE id = ?', [$id])) {
            throw HttpException::validation(['status' => 'Make another year current before closing this one.']);
        }

        $id = self::upsert(
            'academic_years',
            $id,
            ['name' => $name, 'starts_on' => $startsOn, 'ends_on' => $endsOn, 'status' => $status],
            ['uq_academic_years_name' => ['name', 'This academic year already exists.']],
            $request,
            'academic_year'
        );
        return Response::ok(['id' => $id], isset($request->params['id']) ? 200 : 201);
    }

    public static function saveSemester(Request $request): Response
    {
        $id = isset($request->params['id']) ? $request->intParam('id') : null;
        $v = new Validator($request->json());
        $yearId = $v->int('academic_year_id', true, 1, 65535, 'Academic year');
        $sequence = $v->int('sequence', true, 1, 3, 'Order');
        $name = $v->string('name', true, 3, 60, 'Name');
        $startsOn = $v->date('starts_on', true, 'Start date');
        $endsOn = $v->date('ends_on', true, 'End date');
        if ($startsOn && $endsOn && $endsOn <= $startsOn) {
            $v->fail('ends_on', 'The end date must be after the start date.');
        }
        $year = $yearId ? Connection::fetchOne('SELECT starts_on, ends_on, status FROM academic_years WHERE id = ?', [$yearId]) : null;
        if ($yearId !== null && $year === null) {
            $v->fail('academic_year_id', 'Choose an academic year.');
        }
        if ($year && $startsOn && $endsOn && ($startsOn < $year['starts_on'] || $endsOn > $year['ends_on'])) {
            $v->fail('starts_on', 'Semester dates must fall within the academic year (' . $year['starts_on'] . ' to ' . $year['ends_on'] . ').');
        }
        $v->check();

        $id = self::upsert(
            'semesters',
            $id,
            ['academic_year_id' => $yearId, 'sequence' => $sequence, 'name' => $name, 'starts_on' => $startsOn, 'ends_on' => $endsOn],
            ['uq_semesters_year_sequence' => ['sequence', 'This academic year already has a semester in that position.']],
            $request,
            'semester'
        );
        return Response::ok(['id' => $id], isset($request->params['id']) ? 200 : 201);
    }

    /** Makes a semester (and its academic year) the current period. */
    public static function makeSemesterCurrent(Request $request): Response
    {
        $id = $request->intParam('id');
        $semester = Connection::fetchOne(
            'SELECT s.id, s.name, s.academic_year_id, y.name AS year_name, y.status FROM semesters s
             JOIN academic_years y ON y.id = s.academic_year_id WHERE s.id = ?',
            [$id]
        );
        if ($semester === null) {
            throw new HttpException(404, 'Semester not found.');
        }
        if ($semester['status'] === 'closed') {
            throw new HttpException(422, 'That academic year is closed. Reopen it before making one of its semesters current.');
        }

        Connection::transaction(static function () use ($semester): void {
            Connection::execute('UPDATE semesters SET is_current = NULL WHERE is_current = 1');
            Connection::execute('UPDATE academic_years SET is_current = NULL WHERE is_current = 1');
            Connection::execute("UPDATE academic_years SET is_current = 1, status = 'open' WHERE id = ?", [$semester['academic_year_id']]);
            Connection::execute('UPDATE semesters SET is_current = 1 WHERE id = ?', [$semester['id']]);
        });

        AuditLogger::record('academic.current_period_set', AuthService::actor($request->user), $request, 'semester', $id, [
            'academic_year' => $semester['year_name'],
            'semester' => $semester['name'],
        ]);
        return Response::ok();
    }

    /**
     * Inserts or updates a row, translating unique-key violations into field errors, and audits the change.
     * @param array<string, mixed> $data
     * @param array<string, array{0: string, 1: string}> $uniqueErrors index name => [field, message]
     */
    private static function upsert(string $table, ?int $id, array $data, array $uniqueErrors, Request $request, string $entity): int
    {
        $before = null;
        if ($id !== null) {
            $before = Connection::fetchOne("SELECT * FROM {$table} WHERE id = ?", [$id]);
            if ($before === null) {
                throw new HttpException(404, 'Record not found.');
            }
        }

        try {
            if ($id === null) {
                $cols = array_keys($data);
                Connection::execute(
                    "INSERT INTO {$table} (" . implode(', ', $cols) . ') VALUES (' . implode(', ', array_fill(0, count($cols), '?')) . ')',
                    array_values($data)
                );
                $id = Connection::lastInsertId();
            } else {
                $set = implode(', ', array_map(static fn (string $c) => "{$c} = ?", array_keys($data)));
                Connection::execute("UPDATE {$table} SET {$set} WHERE id = ?", [...array_values($data), $id]);
            }
        } catch (PDOException $e) {
            if (($e->errorInfo[1] ?? null) === 1062) {
                foreach ($uniqueErrors as $index => [$field, $message]) {
                    if (str_contains($e->getMessage(), $index)) {
                        throw HttpException::validation([$field => $message]);
                    }
                }
                throw new HttpException(422, 'A record with these details already exists.');
            }
            throw $e;
        }

        $changes = [];
        foreach ($data as $field => $value) {
            if ($before === null || (string) $before[$field] !== (string) $value) {
                $changes[$field] = $before === null ? $value : ['from' => $before[$field], 'to' => $value];
            }
        }
        if ($changes !== []) {
            AuditLogger::record(
                $entity . ($before === null ? '.created' : '.updated'),
                AuthService::actor($request->user),
                $request,
                $entity,
                $id,
                $changes
            );
        }
        return $id;
    }
}
