-- 003: academic structure (Spec Part 4): departments, programmes, levels, academic years, semesters.
-- Records are never deleted once created; they are deactivated (or closed) so history stays intact.

CREATE TABLE departments (
    id          SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
    code        VARCHAR(20)  NOT NULL,
    name        VARCHAR(150) NOT NULL,
    description VARCHAR(255) NOT NULL DEFAULT '',
    is_active   TINYINT(1)   NOT NULL DEFAULT 1,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_departments_code (code),
    UNIQUE KEY uq_departments_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE programmes (
    id             SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
    department_id  SMALLINT UNSIGNED NOT NULL,
    code           VARCHAR(20)  NOT NULL,
    name           VARCHAR(150) NOT NULL,
    award          ENUM('certificate','diploma','degree','other') NOT NULL DEFAULT 'diploma',
    duration_years TINYINT UNSIGNED NOT NULL DEFAULT 3,
    is_active      TINYINT(1)   NOT NULL DEFAULT 1,
    created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_programmes_code (code),
    KEY ix_programmes_department (department_id),
    CONSTRAINT fk_programmes_department FOREIGN KEY (department_id) REFERENCES departments (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE levels (
    id          SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
    code        SMALLINT UNSIGNED NOT NULL,           -- 100, 200, 300 …
    name        VARCHAR(60)  NOT NULL,
    is_active   TINYINT(1)   NOT NULL DEFAULT 1,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_levels_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- is_current is 1 for the current year and NULL otherwise; the UNIQUE key then allows
-- at most one current year (MariaDB/MySQL allow many NULLs in a unique index).
CREATE TABLE academic_years (
    id          SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
    name        VARCHAR(20)  NOT NULL,                -- "2025/2026"
    starts_on   DATE         NOT NULL,
    ends_on     DATE         NOT NULL,
    status      ENUM('planned','open','closed') NOT NULL DEFAULT 'planned',
    is_current  TINYINT(1)   NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_academic_years_name (name),
    UNIQUE KEY uq_academic_years_current (is_current),
    CONSTRAINT ck_academic_years_dates CHECK (ends_on > starts_on),
    CONSTRAINT ck_academic_years_current CHECK (is_current IS NULL OR is_current = 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE semesters (
    id               SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
    academic_year_id SMALLINT UNSIGNED NOT NULL,
    sequence         TINYINT UNSIGNED  NOT NULL,      -- 1, 2 (3 for a trimester system)
    name             VARCHAR(60)  NOT NULL,           -- "First Semester"
    starts_on        DATE         NOT NULL,
    ends_on          DATE         NOT NULL,
    is_current       TINYINT(1)   NULL,
    created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_semesters_year_sequence (academic_year_id, sequence),
    UNIQUE KEY uq_semesters_current (is_current),
    CONSTRAINT fk_semesters_year FOREIGN KEY (academic_year_id) REFERENCES academic_years (id),
    CONSTRAINT ck_semesters_dates CHECK (ends_on > starts_on),
    CONSTRAINT ck_semesters_current CHECK (is_current IS NULL OR is_current = 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Default levels for a three-year diploma. Add Level 400 in Academic setup if degree programmes run.
INSERT INTO levels (code, name) VALUES (100, 'Level 100'), (200, 'Level 200'), (300, 'Level 300');

-- Institution profile and logo settings used by the Settings page.
INSERT INTO settings (setting_key, value_json) VALUES
('institution.motto', '""'),
('institution.logo_file', 'null');
